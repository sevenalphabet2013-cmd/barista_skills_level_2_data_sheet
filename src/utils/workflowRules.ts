import type { ExerciseStatus, SheetId } from '../types/barista';
import { SHEET_IDS } from '../data/datasheets';

export function getSubmittedSheetIds(
  submissions: Partial<Record<SheetId, unknown>> | undefined,
): SheetId[] {
  if (!submissions) return [];
  return SHEET_IDS.filter((id) => Boolean(submissions[id]));
}

export function getNextUnlockedSheetId(submittedIds: SheetId[]): SheetId | null {
  for (const id of SHEET_IDS) {
    if (!submittedIds.includes(id)) {
      return id;
    }
  }
  return null;
}

export function getExerciseStatus(
  sheetId: SheetId,
  submittedIds: SheetId[],
): ExerciseStatus {
  if (submittedIds.includes(sheetId)) {
    return 'completed';
  }
  const nextUnlocked = getNextUnlockedSheetId(submittedIds);
  if (nextUnlocked === sheetId) {
    return 'active';
  }
  return 'locked';
}

export function canEditExercise(sheetId: SheetId, submittedIds: SheetId[]): boolean {
  return getExerciseStatus(sheetId, submittedIds) === 'active';
}

export function canViewExercise(sheetId: SheetId, submittedIds: SheetId[]): boolean {
  const status = getExerciseStatus(sheetId, submittedIds);
  return status === 'completed' || status === 'active';
}

export function countFilledPrimitiveFields(value: unknown): number {
  if (typeof value === 'string') {
    return value.trim().length > 0 ? 1 : 0;
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + countFilledPrimitiveFields(item), 0);
  }
  if (value && typeof value === 'object') {
    return Object.values(value).reduce(
      (sum, item) => sum + countFilledPrimitiveFields(item),
      0,
    );
  }
  return 0;
}

export interface SubmissionValidationResult {
  valid: boolean;
  filledCount: number;
  error?: string;
}

export function validateSubmissionMinimum(
  sheetId: SheetId,
  data: unknown,
): SubmissionValidationResult {
  const filledCount = countFilledPrimitiveFields(data);
  if (filledCount < 3) {
    return {
      valid: false,
      filledCount,
      error: `پیش از ثبت نهایی تمرین ${sheetId}، لطفاً حداقل ۳ فیلد از داده‌های آزمایش را تکمیل کنید.`,
    };
  }
  return { valid: true, filledCount };
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function buildTraineeDirectLink(
  baseUrl: string,
  email: string,
  approvalCode: string,
): string {
  try {
    const url = new URL(baseUrl);
    url.searchParams.set('email', email.trim().toLowerCase());
    url.searchParams.set('code', approvalCode.trim());
    return url.toString();
  } catch {
    const cleanBase = baseUrl.replace(/\?.*$/, '');
    return `${cleanBase}?email=${encodeURIComponent(email.trim().toLowerCase())}&code=${encodeURIComponent(approvalCode.trim())}`;
  }
}

export function buildApprovalEmailHref(params: {
  traineeName: string;
  email: string;
  approvalCode: string;
  baseUrl: string;
  academyName: string;
}): string {
  const directLink = buildTraineeDirectLink(
    params.baseUrl,
    params.email,
    params.approvalCode,
  );
  const subject = `کد ورود به دیتاشیت تمرینی — ${params.academyName}`;
  const body = [
    `سلام ${params.traineeName} عزیز،`,
    '',
    `درخواست ورود شما به کاربرگ دیجیتال «${params.academyName}» توسط مدرس تایید شد.`,
    '',
    `کد ورود ۶ رقمی شما: ${params.approvalCode}`,
    `ایمیل ثبت‌شده: ${params.email}`,
    '',
    `لینک ورود مستقیم:`,
    directLink,
    '',
    'لطفاً تمرین‌ها را به ترتیب از تمرین ۱ تا ۷ تکمیل و ثبت نهایی کنید.',
  ].join('\n');

  return `mailto:${encodeURIComponent(params.email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
