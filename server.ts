import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import { isAssignedSheet, isSheetId } from './src/data/datasheets.ts';
import type { SheetId } from './src/types/barista.ts';
import {
  approveTraineeRequest,
  claimInitialInstructorPasscode,
  getInstructorAuthStatus,
  getInstructorDashboard,
  getTraineeById,
  rejectTraineeRequest,
  saveInstructorNote,
  saveTraineeDraft,
  signSessionToken,
  submitAccessRequest,
  submitTraineeSheet,
  toPublicWorkbook,
  updateAcademyName,
  verifyInstructorPasscode,
  verifySessionToken,
  verifyTraineeLogin,
} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function extractBearerToken(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return undefined;
  return auth.slice('Bearer '.length).trim();
}

function parseSheetIdParam(raw: string, includeArchive = false): SheetId | null {
  const n = Number(raw);
  return (includeArchive ? isSheetId : isAssignedSheet)(n) ? n as SheetId : null;
}

function requireInstructor(req: Request, res: Response, next: NextFunction): void {
  const payload = verifySessionToken(extractBearerToken(req));
  if (!payload || payload.role !== 'instructor') {
    res.status(401).json({ error: 'لطفاً ابتدا وارد پنل مدرس شوید.' });
    return;
  }
  next();
}

function requireTrainee(req: Request, res: Response, next: NextFunction): void {
  const payload = verifySessionToken(extractBearerToken(req));
  if (!payload || payload.role !== 'trainee' || !payload.traineeId) {
    res.status(401).json({ error: 'نشست شما منقضی شده است؛ لطفاً با کد ۶ رقمی وارد شوید.' });
    return;
  }
  res.locals.traineeId = payload.traineeId;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  /* ==================== PUBLIC ROUTES ==================== */
  app.get('/api/instructor/status', (_req, res) => {
    res.json(getInstructorAuthStatus());
  });

  app.post('/api/requests', (req, res) => {
    const { fullName, email, groupName } = req.body || {};
    const result = submitAccessRequest({ fullName, email, groupName });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ ok: true, status: result.status });
  });

  app.post('/api/trainee/verify', (req, res) => {
    const { email, code } = req.body || {};
    const result = verifyTraineeLogin(email, code);
    if (!result.ok || !result.trainee) {
      res.status(401).json({ error: result.error });
      return;
    }
    const token = signSessionToken({ role: 'trainee', traineeId: result.trainee.id });
    res.json({
      token,
      workbook: toPublicWorkbook(result.trainee),
    });
  });

  app.post('/api/instructor/claim', (req, res) => {
    const { passcode } = req.body || {};
    const result = claimInitialInstructorPasscode(String(passcode || ''));
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }
    const token = signSessionToken({ role: 'instructor' });
    res.status(201).json({ token, dashboard: getInstructorDashboard() });
  });

  app.post('/api/instructor/login', (req, res) => {
    const { passcode } = req.body || {};
    if (!verifyInstructorPasscode(String(passcode || ''))) {
      res.status(401).json({ error: 'رمز عبور مدرس نادرست است.' });
      return;
    }
    const token = signSessionToken({ role: 'instructor' });
    res.json({ token, dashboard: getInstructorDashboard() });
  });

  /* ==================== TRAINEE PROTECTED ROUTES ==================== */
  app.get('/api/trainee/workbook', requireTrainee, (_req, res) => {
    const trainee = getTraineeById(res.locals.traineeId as string);
    if (!trainee || trainee.status !== 'approved') {
      res.status(403).json({ error: 'دسترسی شما فعال نیست.' });
      return;
    }
    res.json({ workbook: toPublicWorkbook(trainee) });
  });

  app.put('/api/trainee/draft/:sheetId', requireTrainee, (req, res) => {
    const sheetId = parseSheetIdParam(String(req.params.sheetId));
    if (!sheetId) {
      res.status(400).json({ error: 'شماره تمرین نامعتبر است.' });
      return;
    }
    const result = saveTraineeDraft(
      res.locals.traineeId as string,
      sheetId,
      req.body?.data,
    );
    if (!result.ok) {
      res.status(result.statusCode || 400).json({ error: result.error });
      return;
    }
    res.json({ workbook: result.workbook });
  });

  app.post('/api/trainee/submit/:sheetId', requireTrainee, (req, res) => {
    const sheetId = parseSheetIdParam(String(req.params.sheetId));
    if (!sheetId) {
      res.status(400).json({ error: 'شماره تمرین نامعتبر است.' });
      return;
    }
    const result = submitTraineeSheet(
      res.locals.traineeId as string,
      sheetId,
      req.body?.data,
    );
    if (!result.ok) {
      res.status(result.statusCode || 400).json({ error: result.error });
      return;
    }
    res.json({ workbook: result.workbook });
  });

  /* ==================== INSTRUCTOR PROTECTED ROUTES ==================== */
  app.get('/api/instructor/dashboard', requireInstructor, (_req, res) => {
    res.json(getInstructorDashboard());
  });

  app.post('/api/instructor/requests/:id/approve', requireInstructor, (req, res) => {
    const updated = approveTraineeRequest(String(req.params.id));
    if (!updated) {
      res.status(404).json({ error: 'درخواست مورد نظر پیدا نشد.' });
      return;
    }
    res.json({ trainee: updated, dashboard: getInstructorDashboard() });
  });

  app.post('/api/instructor/requests/:id/reject', requireInstructor, (req, res) => {
    const updated = rejectTraineeRequest(String(req.params.id));
    if (!updated) {
      res.status(404).json({ error: 'درخواست مورد نظر پیدا نشد.' });
      return;
    }
    res.json({ trainee: updated, dashboard: getInstructorDashboard() });
  });

  app.put('/api/instructor/trainees/:id/note/:sheetId', requireInstructor, (req, res) => {
    const sheetId = parseSheetIdParam(String(req.params.sheetId), true);
    if (!sheetId) {
      res.status(400).json({ error: 'شماره تمرین نامعتبر است.' });
      return;
    }
    const updated = saveInstructorNote(
      String(req.params.id),
      sheetId,
      String(req.body?.note || ''),
    );
    if (!updated) {
      res.status(404).json({ error: 'مهارت‌جو پیدا نشد.' });
      return;
    }
    res.json({ trainee: updated, dashboard: getInstructorDashboard() });
  });

  app.put('/api/instructor/settings', requireInstructor, (req, res) => {
    const result = updateAcademyName(String(req.body?.academyName || ''));
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ academyName: result.academyName, dashboard: getInstructorDashboard() });
  });

  /* ==================== VITE / STATIC ASSETS ==================== */
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Barista Level 2 Workbook server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
