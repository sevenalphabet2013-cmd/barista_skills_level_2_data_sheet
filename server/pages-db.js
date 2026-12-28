// Only the Pages API imports this file. It has no filesystem or Node dependency.
import { assignedEntries, DEFAULT_ACADEMY_NAME } from '../src/data/datasheets.ts';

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
  return {
    ...fields, academyName,
    drafts: assignedEntries(fields.drafts),
    submissions: assignedEntries(fields.submissions),
    instructorNotes: assignedEntries(fields.instructorNotes),
  };
}

export async function dashboard(db, academyName) {
  const { results } = await db.prepare('SELECT * FROM b2_trainees ORDER BY requestedAt DESC').all();
  return { academyName, trainees: results.map(unpack) };
}

export async function saveSheet(db, user, sheetId, data, submit, submittedCount) {
  // A single conditional UPDATE enforces the order and lock even for racing devices.
  // Submissions are append-only. Check their count against the snapshot used to
  // select the active exercise. Keep the 1..8 legacy cursor for keys 1..7 only,
  // so an existing classroom database needs no migration or table rewrite.
  const change = submit
    ? `submissions=json_set(submissions,?1,json(?2)), drafts=json_remove(drafts,?1), nextSheet=CASE WHEN ?6 BETWEEN 1 AND 7 THEN ?6 + 1 ELSE nextSheet END`
    : 'drafts=json_set(drafts,?1,json(?2))';
  const entry = submit ? { sheetId, data, submittedAt: new Date().toISOString() } : data;
  return db.prepare(`UPDATE b2_trainees SET ${change}
    WHERE id=?3 AND generation=?4 AND status='approved'
      AND (SELECT count(*) FROM json_each(submissions))=?5
      AND json_type(submissions,?1) IS NULL RETURNING *`)
    .bind('$.' + sheetId, JSON.stringify(entry), user.id, user.generation, submittedCount, ...(submit ? [sheetId] : [])).first();
}
