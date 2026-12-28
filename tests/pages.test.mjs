import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/[[path]].js';
import { buildTraineeDirectLink } from '../src/utils/workflowRules.ts';
import { createEmptySheet, SHEET_IDS } from '../src/data/datasheets.ts';

function fixture() {
  const sql = new DatabaseSync(':memory:');
  const DB = {
    prepare(query) {
      const statement = () => sql.prepare(query);
      const bindings = () => args.length ? [Object.fromEntries(args.map((arg,i)=>['?' + (i+1),arg]))] : [];
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        first() { return statement().get(...bindings()) || null; },
        all() { return {results:statement().all(...bindings())}; },
        run() { return statement().run(...bindings()); },
      };
    },
    batch(queries) { return queries.map(q=>q.all()); },
  };
  const env = { DB };
  async function call(path, method='GET', data, token, expected=200) {
    const request = new Request('https://example.org/api/' + path, {
      method, body: JSON.stringify(data), headers:{
        'Content-Type':'application/json', ...(token && {Authorization:'Bearer ' + token}),
      },
    });
    const response = await onRequest({request,env});
    const body = await response.json();
    assert.equal(response.status,expected,path + ' ' + (body.error || 'unexpected response'));
    assert.match(response.headers.get('cache-control'),/no-store/);
    return body;
  }
  return {sql,env,call};
}

function waterResponse() {
  const cup = code => ({code, acidity:'۰', sweetness:'۱۵', bitterness:'9.5', body:'۸٫۵',
    aroma1:'فندق', aroma2:'کاکائو', texture:'نرم'});
  return { name:'هنرجو', first:cup('۰۲۱'), second:cup('٧٨٦'), preference:'neither',
    reason:'هر دو مناسب‌اند', difference:'' };
}

test('Setup requires the private D1 key, consumes it once and gates registrations', async () => {
  const {sql,call} = fixture();
  const status = await call('instructor/status');
  assert.equal(status.needsInitialSetup,true);
  assert.equal(status.setupKey,undefined);
  await call('requests','POST',{},null,503);
  const passcode = crypto.randomUUID();
  await call('instructor/claim','POST',{passcode},null,403);
  const {setupKey} = sql.prepare('SELECT setupKey FROM b2_settings').get();
  const login = await call('instructor/claim','POST',{passcode,setupKey},null,201);
  assert.equal(login.dashboard.trainees.length,0);
  assert.equal(sql.prepare('SELECT setupKey FROM b2_settings').get().setupKey,null);
  await call('instructor/claim','POST',{passcode,setupKey},null,409);
  await call('instructor/login','POST',{passcode:'wrong'},null,401);
  const {token} = await call('instructor/login','POST',{passcode});
  await call('instructor/dashboard','GET',undefined,token);
  await call('instructor/dashboard','GET',undefined,token+'x',401);
});

test('Two students, notes, draft recovery, seven assigned submissions, race-safe locking and revocation', async () => {
  const {call,env} = fixture();
  env.INSTRUCTOR_PASSCODE = crypto.randomUUID();
  const {token:staff} = await call('instructor/login','POST',{passcode:env.INSTRUCTOR_PASSCODE});
  const dashboard = () => call('instructor/dashboard','GET',undefined,staff);
  const approve = async email => {
    const {id} = (await dashboard()).trainees.find(t=>t.email===email);
    const {trainee} = await call('instructor/requests/'+id+'/approve','POST',undefined,staff);
    assert.match(trainee.approvalCode,/^\d{6}$/);
    const code = trainee.approvalCode.replace(/\d/g,n=>'۰۱۲۳۴۵۶۷۸۹'[n]);
    const {token,workbook} = await call('trainee/verify','POST',{email,code});
    assert.equal(workbook.approvalCode,undefined);
    return {id,token};
  };
  const email = 'one@example.org', other = 'two@example.org';
  for (const address of [email,other]) {
    await call('requests','POST',{fullName:'هنرجوی تست', email:address},null,201);
    await call('trainee/verify','POST',{email:address,code:'111111'},null,401);
  }
  const {id,token} = await approve(email);
  const second = await approve(other);
  await call('requests','POST',{fullName:'تغییر نام',email},null,201);
  await call('instructor/dashboard','GET',undefined,token,401);
  await call('trainee/workbook','GET',undefined,staff,401);
  await call('trainee/submit/2','POST',{},token,403);
  await call('trainee/draft/2','PUT',{},token,403);
  await call('trainee/submit/8','POST',{data:createEmptySheet(8)},token,403);
  for (const hidden of [3,6,7,10,11,13]) {
    await call('trainee/submit/'+hidden,'POST',{},token,404);
    await call('trainee/draft/'+hidden,'PUT',{},token,404);
  }
  await call('trainee/submit/1','POST',{data:createEmptySheet(1)},token,400);
  await call('trainee/submit/1','POST',{data:{x:'x',y:'y',z:'z'}},token,400);
  await call('instructor/settings','PUT',{academyName:'کیا آکادمی'},staff);
  const read = async (t=token)=>(await call('trainee/workbook','GET',undefined,t)).workbook;
  for (const i of SHEET_IDS) {
    const data = createEmptySheet(i);
    for(const k in data) if(typeof data[k]==='string') data[k]='نتیجه';
    if (i===12) {
      const bad = waterResponse();
      bad.second.code = '021';
      await call('trainee/submit/12','POST',{data:bad},token,400);
      for (const invalid of ['-1','16','۱۲الف','']) {
        const sample = waterResponse();
        sample.first.acidity = invalid;
        await call('trainee/submit/12','POST',{data:sample},token,400);
      }
      Object.assign(data, waterResponse());
    }
    await call('trainee/draft/'+i,'PUT',{data},token);
    assert.deepEqual((await read()).drafts[i],data);
    const results = await Promise.allSettled([1,2].map(()=>call('trainee/submit/'+i,'POST',{data},token)));
    assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
    assert.equal(results.find(x=>x.status==='rejected').reason.actual,409);
    await call('trainee/draft/'+i,'PUT',{data},token,409);
    const wb = await read();
    assert.equal(wb.drafts[i],undefined);
    assert.deepEqual(wb.submissions[i].data,data);
  }
  await call('instructor/trainees/'+id+'/note/1','PUT',{note:'تمرین خوب'},staff);
  await call('instructor/trainees/'+id+'/note/11','PUT',{note:'گزارش شیفت'},staff);
  await call('instructor/trainees/'+id+'/note/13','PUT',{note:'نادرست'},staff,404);
  const wb = await read();
  assert.equal(wb.instructorNotes[11],undefined);
  assert.equal((await dashboard()).trainees.find(t=>t.id===id).instructorNotes[11],'گزارش شیفت');
  assert.equal(wb.instructorNotes[1],'تمرین خوب');
  assert.equal(wb.fullName,'هنرجوی تست');
  assert.equal(wb.academyName,'کیا آکادمی');
  assert.equal(Object.keys(wb.submissions).length,7);
  assert.deepEqual((await read(second.token)).submissions,{});
  assert.deepEqual((await read(second.token)).instructorNotes,{});
  await call('instructor/requests/'+id+'/reject','POST',undefined,staff);
  await call('trainee/workbook','GET',undefined,token,401);
  await approve(email);
  await call('trainee/workbook','GET',undefined,token,401);
  env.INSTRUCTOR_PASSCODE = crypto.randomUUID();
  await call('instructor/dashboard','GET',undefined,staff,401);
});

test('Login attempts are bounded and direct links omit credentials from the HTTP URL', async () => {
  const {call,env} = fixture();
  env.INSTRUCTOR_PASSCODE = crypto.randomUUID();
  for (let i=0;i<11;i++) await call('instructor/login','POST',{passcode:'test'},null,i===10?429:401);
  const link = new URL(buildTraineeDirectLink('https://example.org','A+test@example.org','123456'));
  assert.equal(link.search,'');
  assert.equal(new URLSearchParams(link.hash.slice(1)).get('email'),'a+test@example.org');
});

test('Instructor actions accept zero-byte POST streams and JSON objects, without accepting malformed requests', async () => {
  const {call,env} = fixture();
  env.INSTRUCTOR_PASSCODE = crypto.randomUUID();
  const {token} = await call('instructor/login','POST',{passcode:env.INSTRUCTOR_PASSCODE});
  await call('requests','POST',{fullName:'Test Student',email:'student@example.org'},null,201);
  const {trainees:[{id}]} = await call('instructor/dashboard','GET',undefined,token);
  const action = async (choice, payload, expected, auth=token) => {
    // An empty stream has a non-null Request.body, unlike an omitted body in Node.
    const request = new Request('https://example.org/api/instructor/requests/'+id+'/'+choice,{
      method:'POST', body:payload, headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+auth},
    });
    assert.ok(request.body);
    const response = await onRequest({request,env});
    const result = await response.json();
    assert.equal(response.status,expected,choice+' '+(result.error || 'unexpected response'));
    return result;
  };
  const empty = new Uint8Array(0);
  const approved = await action('approve', empty, 200);
  assert.equal(approved.trainee.status, 'approved');
  assert.match(approved.trainee.approvalCode, /^\d{6}$/);
  const login = await call('trainee/verify','POST',{email:'student@example.org',code:approved.trainee.approvalCode});
  const retried = await action('approve', '{}', 200);
  assert.equal(retried.trainee.approvalCode, approved.trainee.approvalCode);
  assert.equal(retried.trainee.approvedAt, approved.trainee.approvedAt);
  await call('trainee/workbook','GET',undefined,login.token);
  await action('reject', empty, 401, 'invalid');
  await action('reject', '{', 400);
  await action('reject', 'null', 400);
  assert.equal((await action('reject', empty, 200)).trainee.status, 'rejected');
  assert.equal((await action('approve', '{}', 200)).dashboard.trainees[0].status, 'approved');
  assert.equal((await action('reject', '{}', 200)).trainee.status, 'rejected');
});

test('Existing D1 drafts, locked sheets and teacher notes remain available without blocking new water test', async () => {
  const {sql,call,env} = fixture();
  env.INSTRUCTOR_PASSCODE = crypto.randomUUID();
  const {token:staff} = await call('instructor/login','POST',{passcode:env.INSTRUCTOR_PASSCODE});
  const email = 'earlier-class@example.org';
  await call('requests','POST',{fullName:'هنرجوی دوره قبل',email},null,201);
  const {trainees:[{id}]} = await call('instructor/dashboard','GET',undefined,staff);
  const {trainee} = await call('instructor/requests/'+id+'/approve','POST',undefined,staff);
  const {token} = await call('trainee/verify','POST',{email,code:trainee.approvalCode});
  const old = {};
  for (const i of [1,2]) {
    old[i] = { sheetId:i, data:createEmptySheet(i,'هنرجوی دوره قبل'), submittedAt:'2026-12-10T12:30:00Z' };
  }
  const water = createEmptySheet(3);
  water.machineModel='مدل آزمایشی';
  const notes = {1:'یادداشت قبلی',3:'آب قبلی'};
  old[6] = { sheetId:6, data:createEmptySheet(6), submittedAt:'2026-12-10T12:30:00Z' };
  const save = sql.prepare('UPDATE b2_trainees SET nextSheet=3, drafts=?, submissions=?, instructorNotes=? WHERE id=?');
  save.run(JSON.stringify({3:water}), JSON.stringify(old), JSON.stringify(notes),id);
  const read = async () => (await call('trainee/workbook','GET',undefined,token)).workbook;
  const archive = async () => (await call('instructor/dashboard','GET',undefined,staff)).trainees[0];
  assert.deepEqual((await archive()).drafts[3],water);
  assert.deepEqual((await read()).drafts,{});
  assert.deepEqual((await read()).instructorNotes,{1:notes[1]});
  old[3] = {sheetId:3,data:water,submittedAt:'2026-12-10T12:30:00Z'};
  save.run('{}',JSON.stringify(old),JSON.stringify(notes),id);
  for (const i of [8,12,4,5,9]) {
    const data = createEmptySheet(i);
    for (const key of Object.keys(data)) if(data[key]==='') data[key]='تست';
    if (i===12) Object.assign(data, waterResponse());
    await call('trainee/draft/'+i,'PUT',{data},token);
    await call('trainee/submit/'+i,'POST',{data},token);
  }
  await call('instructor/trainees/'+id+'/note/12','PUT',{note:'آزمون جدید'},staff);
  const wb = await read(), staffRecord = await archive();
  assert.deepEqual(staffRecord.submissions[3],old[3]);
  assert.equal(staffRecord.instructorNotes[3],notes[3]);
  assert.equal(wb.submissions[3],undefined);
  assert.equal(wb.submissions[6],undefined);
  assert.deepEqual(wb.submissions[12].data,waterResponse());
  assert.deepEqual(wb.submissions[1],old[1]);
  assert.deepEqual(wb.submissions[2],old[2]);
  assert.deepEqual(wb.instructorNotes,{1:notes[1],12:'آزمون جدید'});
  assert.equal(Object.keys(wb.submissions).length,7);
  await call('trainee/submit/1','POST',{data:old[1].data},token,409);
});
