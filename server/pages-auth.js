const encoder = new TextEncoder();
const bytes = s => encoder.encode(s);
const encode = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer)))
  .replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const decode = str => Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
const hmac = key => crypto.subtle.importKey('raw', bytes(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']);

export async function equal(key, expected, supplied) {
  const k = await hmac(key);
  const mac = await crypto.subtle.sign('HMAC', k, bytes(expected));
  return crypto.subtle.verify('HMAC', k, mac, bytes(supplied));
}

export async function hashPassword(pass, salt) {
  const key = await crypto.subtle.importKey('raw', bytes(pass), 'PBKDF2', false, ['deriveBits']);
  return encode(await crypto.subtle.deriveBits({
    name: 'PBKDF2', iterations: 100000, hash: 'SHA-256', salt: bytes(salt)
  }, key, 256));
}

export async function issueToken(key, fields) {
  const data = encode(bytes(JSON.stringify({ ...fields, exp: Date.now() + 86400000 })));
  return data + '.' + encode(await crypto.subtle.sign('HMAC', await hmac(key), bytes(data)));
}

export async function readToken(key, request) {
  try {
    const match = /^Bearer ([A-Za-z0-9_-]{1,768})\.([A-Za-z0-9_-]{43})$/.exec(request.headers.get('Authorization') || '');
    if (!match) return null;
    const [, data, signature] = match;
    if (!await crypto.subtle.verify('HMAC', await hmac(key), decode(signature), bytes(data))) return null;
    const payload = JSON.parse(new TextDecoder().decode(decode(data)));
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export function approvalCode() {
  const value = new Uint32Array(1);
  do { crypto.getRandomValues(value); } while (value[0] >= Math.floor(2 ** 32 / 900000) * 900000);
  return String(100000 + (value[0] % 900000));
}

export async function throttle(db, key, name, limit, windowSeconds = 300) {
  const now = Math.floor(Date.now()/1000);
  const bucket = encode(await crypto.subtle.sign('HMAC', await hmac(key), bytes(name)));
  const [, result] = await db.batch([
    db.prepare('DELETE FROM b2_attempts WHERE expires<=?1').bind(now),
    db.prepare(`INSERT INTO b2_attempts(bucket,total,expires) VALUES(?1,1,?2)
      ON CONFLICT(bucket) DO UPDATE SET total=total+1 RETURNING total`)
      .bind(bucket, now + windowSeconds),
  ]);
  return result.results[0].total > limit;
}
