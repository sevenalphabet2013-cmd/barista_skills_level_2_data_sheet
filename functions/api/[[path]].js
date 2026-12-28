import { settings, workbook, dashboard, saveSheet, unpack } from '../../server/pages-db.js';
import { approvalCode, equal, hashPassword, issueToken, readToken, throttle } from '../../server/pages-auth.js';
import { isValidEmailFormat, validateSubmissionMinimum, getNextUnlockedSheetId, getSubmittedSheetIds } from '../../src/utils/workflowRules.ts';
import { createEmptySheet, isAssignedSheet, isSheetId } from '../../src/data/datasheets.ts';

const json = (body, status=200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' },
});
const fail = (code, error) => json({ error }, code);
const clean = value => typeof value === 'string' ? value.trim() : '';
const now = () => new Date().toISOString();
const limited = () => fail(429, 'تعداد تلاش‌ها زیاد است. چند دقیقه بعد دوباره امتحان کنید.');
const missing = () => fail(404, 'پیدا نشد.');
const denied = () => fail(401, 'لطفاً دوباره وارد شوید.');
const invalid = () => fail(400, 'اطلاعات ارسالی معتبر نیست.');
const pendingSetup = () => fail(503, 'پنل مدرس هنوز راه‌اندازی نشده است. لطفاً با مدرس تماس بگیرید.');

function matches(data, shape) {
  if (typeof shape !== 'object') return typeof data === typeof shape;
  return data !== null && typeof data === 'object'
    && Array.isArray(shape) === Array.isArray(data)
    && Object.keys(data).length === Object.keys(shape).length
    && Object.keys(shape).every(k => Object.hasOwn(data,k) && matches(data[k],shape[k]));
}

async function route(request, env) {
  const db = env.DB;
  if (!db) return fail(503, 'پایگاه دادهٔ کلاس متصل نیست.');
  const url = new URL(request.url);
  const method = request.method;
  const path = url.pathname.slice(4);
  const route = method + ' ' + path;
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return fail(403, 'مبدأ درخواست معتبر نیست.');
  const config = await settings(db);
  const { academyName, signingKey } = config;
  const password = clean(env.INSTRUCTOR_PASSCODE);
  const configuredViaEnv = password.length >= 12;
  if (password && (!configuredViaEnv || password.length > 128)) return fail(503, 'رمز مدرس در تنظیمات سرور باید حداقل ۱۲ نویسه باشد.');
  const needsInitialSetup = !configuredViaEnv && !config.passwordHash;
  if (route === 'GET /health') return json({ ok: true, database: 'ready', instructorReady: !needsInitialSetup });
  if (route === 'GET /instructor/status') {
    return json({ academyName, configuredViaEnv, needsInitialSetup, requiresSetupKey: needsInitialSetup });
  }
  const address = request.headers.get('CF-Connecting-IP') || 'local';
  const action = /^POST \/instructor\/requests\/([a-f\d-]+)\/(approve|reject)$/.exec(route);
  let body = {};
  if (request.body) {
    const isJson = request.headers.get('content-type')?.startsWith('application/json');
    if (!isJson && !action) return invalid();
    if (Number(request.headers.get('content-length')) > 131072) return fail(413,'درخواست بیش از حد بزرگ است.');
    try {
      const raw = await request.arrayBuffer();
      if (raw.byteLength > 131072) return fail(413,'درخواست بیش از حد بزرگ است.');
      // Pages may expose an empty POST as a stream. Only these two URL actions need no payload.
      if (raw.byteLength > 0 || !action) {
        if (!isJson) return invalid();
        body = JSON.parse(new TextDecoder().decode(raw));
        if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid();
      }
    } catch { return invalid(); }
  }
  const adminKey = () => signingKey + ':' + (configuredViaEnv ? 'env:' + password : config.passwordHash);
  if (route === 'POST /instructor/claim' || route === 'POST /instructor/login') {
    if (await throttle(db, signingKey, 'staff:' + address, 10)) return limited();
    const pass = clean(body.passcode);
    const setup = path === '/instructor/claim';
    if (setup) {
      if (!needsInitialSetup) return fail(409,'رمز قبلاً تعیین شده است.');
      if (!config.setupKey || !await equal(signingKey,config.setupKey,clean(body.setupKey))) {
        return fail(403,'کلید راه‌اندازی معتبر نیست.');
      }
      if (pass.length < 12 || pass.length > 128) return fail(400,'رمز عبور باید بین ۱۲ و ۱۲۸ نویسه باشد.');
      const salt = crypto.randomUUID();
      const hash = await hashPassword(pass,salt);
      const result = await db.prepare(`UPDATE b2_settings SET passwordHash=?1, salt=?2, setupKey=NULL
        WHERE id=1 AND passwordHash IS NULL AND setupKey=?3 RETURNING id`).bind(hash,salt,config.setupKey).first();
      if (!result) return fail(409,'رمز قبلاً تعیین شده است.');
      config.passwordHash = hash;
    } else {
      if (needsInitialSetup) return pendingSetup();
      if (!pass || pass.length > 128 || !await equal(signingKey, password || config.passwordHash,
        configuredViaEnv ? pass : await hashPassword(pass,config.salt))) {
        return fail(401,'رمز عبور مدرس نادرست است.');
      }
    }
    return json({token: await issueToken(adminKey(),{role:'instructor'}), dashboard: await dashboard(db,academyName)},setup ? 201 : 200);
  }
  if (needsInitialSetup) return pendingSetup();

  const email = clean(body.email).toLowerCase();
  if (route === 'POST /requests') {
    const name = clean(body.fullName);
    const group = clean(body.groupName);
    if (name.length < 2 || name.length > 80 || group.length > 60) return fail(400,'نام و گروه را بررسی کنید.');
    if (!isValidEmailFormat(email) || email.length > 120 || /[,;<>]/.test(email)) return fail(400,'ایمیل معتبر نیست.');
    if (await throttle(db,signingKey,'request:' + address,80)) return limited();
    // Do not let an anonymous duplicate request overwrite an approved record.
    await db.prepare(`INSERT INTO b2_trainees (id,fullName,email,groupName,requestedAt)
      VALUES(?1,?2,?3,?4,?5) ON CONFLICT(email) DO UPDATE SET
      status='pending',requestedAt=excluded.requestedAt,fullName=excluded.fullName,groupName=excluded.groupName
      WHERE status='rejected' AND nextSheet=1 AND drafts='{}'`)
      .bind(crypto.randomUUID(),name,email,group,now()).run();
    return json({ok:true,status:'pending'},201);
  }
  if (route === 'POST /trainee/verify') {
    const code = clean(body.code).replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) & 15)).replace(/\s/g,'');
    if (email.length > 120 || !isValidEmailFormat(email) || !/^\d{6}$/.test(code)) return invalid();
    if (await throttle(db,signingKey,'verify-ip:' + address,160) ||
        await throttle(db,signingKey,'verify-email:' + email,12)) return limited();
    const trainee = await db.prepare("SELECT * FROM b2_trainees WHERE email=?1 AND status='approved'").bind(email).first();
    if (!trainee?.approvalCode || !await equal(signingKey, trainee.approvalCode,code)) {
      return fail(401,'ایمیل یا کد صحیح نیست یا درخواست هنوز تأیید نشده است.');
    }
    const token = await issueToken(signingKey,{role:'trainee',id:trainee.id,generation:trainee.generation});
    return json({token,workbook:workbook(trainee,academyName)});
  }

  if (path.startsWith('/trainee/')) {
    const user = await readToken(signingKey,request);
    if (user?.role !== 'trainee') return denied();
    const row = await db.prepare("SELECT * FROM b2_trainees WHERE id=?1 AND generation=?2 AND status='approved'")
      .bind(user.id,user.generation).first();
    if (!row) return denied();
    if (route === 'GET /trainee/workbook') return json({workbook:workbook(row,academyName)});
    const sheet = /^(PUT \/trainee\/draft|POST \/trainee\/submit)\/([1-9]\d?)$/.exec(route);
    if (!sheet || !isAssignedSheet(Number(sheet[2]))) return missing();
    const id = Number(sheet[2]);
    const all = JSON.parse(row.submissions);
    const submitted = getSubmittedSheetIds(all);
    if (submitted.includes(id)) return fail(409,'تمرین قبلاً ثبت نهایی شده است.');
    if (getNextUnlockedSheetId(submitted, JSON.parse(row.drafts)) !== id)
      return fail(403,'ابتدا تمرین فعال را ثبت نهایی کنید.');
    const { data } = body;
    if (!matches(data,createEmptySheet(id))) return invalid();
    if (new TextEncoder().encode(JSON.stringify(data)).length > 65536) return fail(413,'حجم فرم بیش از حد مجاز است.');
    const submit = method === 'POST';
    if (submit) {
      const result = validateSubmissionMinimum(id,data);
      if (!result.valid) return fail(400,result.error);
    }
    const saved = await saveSheet(db,user,id,data,submit,Object.keys(all).length);
    if (!saved) return fail(409,'وضعیت تمرین تغییر کرده است. دوباره وارد شوید.');
    return json({workbook:workbook(saved,academyName)});
  }

  if (!path.startsWith('/instructor/')) return missing();
  const teacher = await readToken(adminKey(),request);
  if (teacher?.role !== 'instructor') return denied();
  if (route === 'GET /instructor/dashboard') return json(await dashboard(db,academyName));
  if (route === 'PUT /instructor/settings') {
    const name = clean(body.academyName);
    if (name.length < 2 || name.length > 120) return fail(400,'نام آموزشگاه باید بین ۲ تا ۱۲۰ نویسه باشد.');
    await db.prepare('UPDATE b2_settings SET academyName=?1 WHERE id=1').bind(name).run();
    return json({academyName:name,dashboard:await dashboard(db,name)});
  }
  const note = /^PUT \/instructor\/trainees\/([a-f\d-]+)\/note\/([1-9]\d?)$/.exec(route);
  let changed;
  if (action) {
    const approve = action[2] === 'approve';
    const target = approve ? 'approved' : 'rejected';
    changed = await db.prepare(`UPDATE b2_trainees SET status=?1, approvalCode=?2, approvedAt=?3,
        generation=generation+1 WHERE id=?4 AND status<>?1 RETURNING *`)
      .bind(target,approve?approvalCode():null,approve?now():null,action[1]).first();
    // A duplicate click or retry must not rotate an issued code or invalidate a student session.
    if (!changed) changed = await db.prepare('SELECT * FROM b2_trainees WHERE id=?1 AND status=?2')
      .bind(action[1],target).first();
  } else if (note && isSheetId(Number(note[2]))) {
    changed = await db.prepare('UPDATE b2_trainees SET instructorNotes=json_set(instructorNotes,?1,?2) WHERE id=?3 RETURNING *')
      .bind('$.' + note[2],clean(body.note).slice(0,1000),note[1]).first();
  } else return missing();
  return changed ? json({trainee:unpack(changed),dashboard:await dashboard(db,academyName)}) : missing();
}

export async function onRequest({request,env}) {
  try {
    return await route(request,env);
  } catch {
    return fail(500,'ارتباط با پایگاه داده برقرار نشد. لطفاً دوباره تلاش کنید.');
  }
}
