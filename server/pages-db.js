// Only the Pages API imports this file. It has no filesystem or Node dependency.
import { DEFAULT_ACADEMY_NAME } from '../src/data/datasheets.ts';

const schema = [
  `CREATE TABLE IF NOT EXISTS b2_settings (
    id INTEGER PRIMARY KEY CHECK(id=1), academyName TEXT NOT NULL,
    signingKey TEXT NOT NULL, setupKey TEXT, passwordHash TEXT, salt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS b2_trainees (
    id TEXT PRIMARY KEY, fullName TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    groupName TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending'
      CHECK(status IN ('pending','approved','rejected')),
    approvalCode TEXT, requestedAt TEXT NOT NULL, approvedAt TEXT,
    generation INTEGER NOT NULL DEFAULT 0,
    nextSheet INTEGER NOT NULL DEFAULT 1 CHECK(nextSheet BETWEEN 1 AND 8),
    drafts TEXT NOT NULL DEFAULT '{}', submissions TEXT NOT NULL DEFAULT '{}',
    instructorNotes TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS b2_attempts (
    bucket TEXT PRIMARY KEY, total INTEGER NOT NULL, expires INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS b2_expiry ON b2_attempts(expires)',
];

export async function settings(db) {
  const read = 'SELECT * FROM b2_settings WHERE id=1';
  try {
    const row = await db.prepare(read).first();
    if (row) return row;
  } catch (err) {
    if (!String(err).includes('no such table')) throw err;
  }
  await db.batch([
    ...schema.map(sql => db.prepare(sql)),
    db.prepare(`INSERT OR IGNORE INTO b2_settings(id,academyName,signingKey,setupKey)
      VALUES (1,?1,lower(hex(randomblob(32))),lower(hex(randomblob(16))))`)
      .bind(DEFAULT_ACADEMY_NAME),
  ]);
  return db.prepare(read).first();
}

export function unpack(row) {
  const { drafts, submissions, instructorNotes, nextSheet, generation, ...profile } = row;
  return {
    ...profile, drafts: JSON.parse(drafts), submissions: JSON.parse(submissions),
    instructorNotes: JSON.parse(instructorNotes),
  };
}

export function workbook(row, academyName) {
  const { approvalCode, requestedAt, status, ...fields } = unpack(row);
  return { ...fields, academyName };
}

export async function dashboard(db, academyName) {
  const { results } = await db.prepare('SELECT * FROM b2_trainees ORDER BY requestedAt DESC').all();
  return { academyName, trainees: results.map(unpack) };
}

export async function saveSheet(db, user, sheetId, data, submit) {
  // A single conditional UPDATE enforces the order and lock even for racing devices.
  // Use the current DB values so instructor notes and simultaneous writes are preserved.
  const change = submit
    ? `submissions=json_set(submissions,?1,json(?2)), drafts=json_remove(drafts,?1), nextSheet=nextSheet+1`
    : 'drafts=json_set(drafts,?1,json(?2))';
  const entry = submit ? { sheetId, data, submittedAt: new Date().toISOString() } : data;
  return db.prepare(`UPDATE b2_trainees SET ${change}
    WHERE id=?3 AND generation=?4 AND status='approved' AND nextSheet=?5
      AND json_type(submissions,?1) IS NULL RETURNING *`)
    .bind('$.' + sheetId, JSON.stringify(entry), user.id, user.generation, sheetId).first();
}
