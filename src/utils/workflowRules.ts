import type { ExerciseStatus, SheetId } from '../types/barista';
import { SHEET_IDS, sheetNumber } from '../data/datasheets.ts';

export function getSubmittedSheetIds(
  submissions: Partial<Record<SheetId, unknown>> | undefined,
): SheetId[] {
  if (!submissions) return [];
  return SHEET_IDS.filter((id) => Boolean(submissions[id]));
}

type Drafts = Partial<Record<SheetId, unknown>>;

// Keep existing students on the exercise they were doing. Once the original
// sequence is complete, the four new exercises are available in course order.
export function isContinuingPreviousEdition(submitted: SheetId[], drafts?: Drafts) {
  return !submitted.includes(8) && !submitted.includes(7) &&
    (submitted.includes(3) || Boolean(drafts?.[3]));
}

export function getNextUnlockedSheetId(submittedIds: SheetId[], drafts?: Drafts): SheetId | null {
  const continuing = isContinuingPreviousEdition(submittedIds, drafts);
  return SHEET_IDS.find(id => (!continuing || id <= 7) && !submittedIds.includes(id)) ?? null;
}

export function getExerciseStatus(
  sheetId: SheetId,
  submittedIds: SheetId[],
  drafts?: Drafts,
): ExerciseStatus {
  if (submittedIds.includes(sheetId)) {
    return 'completed';
  }
  const nextUnlocked = getNextUnlockedSheetId(submittedIds, drafts);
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
      error: `پیش از ثبت نهایی تمرین ${sheetNumber(sheetId)}، لطفاً حداقل ۳ فیلد از داده‌های آزمایش را تکمیل کنید.`,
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
  // Keep credentials in the fragment so HTTP requests and referrers omit them.
  const link = new URL('/', baseUrl);
  link.hash = new URLSearchParams({
    email: email.trim().toLowerCase(),
    code: approvalCode.trim(),
  }).toString();
  return link.href;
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
    'لطفاً از تمرین فعال در کاربرگ شروع کنید و برگه‌ها را به ترتیب ثبت نهایی کنید.',
  ].join('\n');

  return `mailto:${encodeURIComponent(params.email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
