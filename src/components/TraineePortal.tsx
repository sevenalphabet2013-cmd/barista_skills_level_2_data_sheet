import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  Printer,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type {
  AnySheetData,
  PublicTraineeWorkbook,
  SheetId,
  SheetPayloadMap,
} from '../types/barista';
import {
  createEmptySheet,
  SHEET_IDS,
  SHEET_METADATA,
  sheetNumber,
  sheetCount,
} from '../data/datasheets';
import { api } from '../services/api';
import { toPersianDigits } from '../utils/baristaMath';
import {
  getExerciseStatus,
  getNextUnlockedSheetId,
  getSubmittedSheetIds,
  isContinuingPreviousEdition,
  validateSubmissionMinimum,
} from '../utils/workflowRules';
import { ExerciseFormRenderer } from './forms/ExerciseFormRenderer';

const sectionStarts: Partial<Record<SheetId, string>> = {
  1: 'جلسهٔ اول · عصاره‌گیری اسپرسو',
  3: 'جلسهٔ دوم · ارزیابی حسی و کالیبراسیون',
  9: 'جلسهٔ سوم · شیر و مدیریت بار',
};

interface TraineePortalProps {
  initialEmail?: string;
  initialCode?: string;
  onNotify: (msg: string) => void;
  onOpenPrintView: (workbook: PublicTraineeWorkbook) => void;
}

export function TraineePortal({
  initialEmail = '',
  initialCode = '',
  onNotify,
  onOpenPrintView,
}: TraineePortalProps) {
  const [authTab, setAuthTab] = useState<'request' | 'code'>(
    initialCode ? 'code' : 'request',
  );
  // Request Access form state
  const [reqFullName, setReqFullName] = useState('');
  const [reqEmail, setReqEmail] = useState(initialEmail);
  const [reqGroup, setReqGroup] = useState('');
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  // Code Login state
  const [loginEmail, setLoginEmail] = useState(initialEmail);
  const [loginCode, setLoginCode] = useState(initialCode);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Authenticated Trainee session (token kept strictly in React memory)
  const [token, setToken] = useState<string | null>(null);
  const [workbook, setWorkbook] = useState<PublicTraineeWorkbook | null>(null);

  // Active Exercise View state
  const [selectedSheetId, setSelectedSheetId] = useState<SheetId | null>(null);
  const [activeDraft, setActiveDraft] = useState<AnySheetData | null>(null);
  const [draftSaveState, setDraftSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const draftTimerRef = useRef<number | null>(null);

  // Auto-verify if opened via direct email link with both email & 6-digit code
  useEffect(() => {
    if (initialEmail && /^\d{6}$/.test(initialCode) && !token) {
      setAuthTab('code');
      setLoginEmail(initialEmail);
      setLoginCode(initialCode);
      void handleVerifyLogin(initialEmail, initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEmail, initialCode]);

  useEffect(() => {
    return () => {
      if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    };
  }, []);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await api.requestTraineeAccess({
        fullName: reqFullName,
        email: reqEmail,
        groupName: reqGroup,
      });
      setRequestSubmitted(true);
      setLoginEmail(reqEmail.trim().toLowerCase());
      if (res.status === 'approved') {
        onNotify('درخواست شما قبلاً تایید شده است؛ می‌توانید کد ۶ رقمی خود را وارد کنید.');
        setAuthTab('code');
      } else {
        onNotify('درخواست ورود ثبت شد. پس از تایید مدرس، کد ۶ رقمی را وارد کنید.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در ثبت درخواست.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyLogin = async (emailVal = loginEmail, codeVal = loginCode) => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await api.verifyTraineeCode(emailVal, codeVal);
      setToken(res.token);
      setWorkbook(res.workbook);
      setSelectedSheetId(null);
      onNotify(`خوش آمدید ${res.workbook.fullName}! کاربرگ شما آماده است.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
    } finally {
      setAuthLoading(false);
    }
  };

  const openExercise = (sheetId: SheetId) => {
    if (!workbook) return;
    const submittedIds = getSubmittedSheetIds(workbook.submissions);
    const status = getExerciseStatus(sheetId, submittedIds, workbook.drafts);
    if (status === 'locked') {
      onNotify('ابتدا باید تمرین قبلی را تکمیل و ثبت نهایی کنید.');
      return;
    }
    setSubmitError('');
    setSelectedSheetId(sheetId);
    if (status === 'completed' && workbook.submissions[sheetId]) {
      setActiveDraft(workbook.submissions[sheetId]!.data);
    } else {
      const existingDraft = workbook.drafts[sheetId];
      setActiveDraft(existingDraft ?? createEmptySheet(sheetId, workbook.fullName));
    }
    setDraftSaveState('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDraftChange = (nextData: AnySheetData) => {
    if (!token || !workbook || !selectedSheetId) return;
    const submittedIds = getSubmittedSheetIds(workbook.submissions);
    if (getExerciseStatus(selectedSheetId, submittedIds, workbook.drafts) !== 'active') return;

    setActiveDraft(nextData);
    setSubmitError('');
    setDraftSaveState('saving');

    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
    }
    const sheetToSave = selectedSheetId;
    draftTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await api.saveTraineeDraft(
          token,
          sheetToSave,
          nextData as SheetPayloadMap[typeof sheetToSave],
        );
        setWorkbook(res.workbook);
        setDraftSaveState('saved');
      } catch {
        setDraftSaveState('idle');
      }
    }, 900);
  };

  const handleRequestFinalSubmit = () => {
    if (!selectedSheetId || !activeDraft) return;
    const check = validateSubmissionMinimum(selectedSheetId, activeDraft);
    if (!check.valid) {
      setSubmitError(check.error || 'لطفاً فیلدهای آزمایش را تکمیل کنید.');
      return;
    }
    setSubmitError('');
    setConfirmSubmitOpen(true);
  };

  const handleConfirmFinalSubmit = async () => {
    if (!token || !selectedSheetId || !activeDraft) return;
    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
    }
    setSubmitLoading(true);
    setSubmitError('');
    try {
      const res = await api.submitTraineeSheet(
        token,
        selectedSheetId,
        activeDraft as SheetPayloadMap[typeof selectedSheetId],
      );
      setWorkbook(res.workbook);
      setConfirmSubmitOpen(false);
      onNotify(
        `تمرین ${sheetNumber(selectedSheetId)} با موفقیت ثبت نهایی و قفل شد.`,
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'خطا در ثبت نهایی.');
      setConfirmSubmitOpen(false);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setWorkbook(null);
    setSelectedSheetId(null);
    setActiveDraft(null);
    setLoginCode('');
  };

  /* ==================== UNAUTHENTICATED ENTRY VIEW ==================== */
  if (!token || !workbook) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Editorial Intro Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-amber-700">
                کیا آکادمی · مهارت‌های باریستا · سطح ۲
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E293B] leading-tight [text-wrap:balance]">
                دیتاشیت‌های تمرینی باریستا
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                درخواست ورود خود را ثبت کنید تا مدرس کد ۶ رقمی ورود را برای شما صادر کند. در سه جلسه، {sheetCount} تمرین از آزمایش تکرارپذیری بستر تا تحویل شیفت انجام می‌دهید. پس از ثبت نهایی، پاسخ‌ها فقط برای مرور با مدرس در دسترس‌اند.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3 text-xs sm:text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <span className="font-extrabold text-[#1E293B] tabular-nums-fa">۰۱.</span>
                <span>ثبت نام و ایمیل برای دریافت تاییدیه و کد ۶ رقمی از مدرس</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-extrabold text-[#1E293B] tabular-nums-fa">۰۲.</span>
                <span>تکمیل ترتیبی تمرین‌های سه جلسه روی گوشی با ذخیرهٔ خودکار پیش‌نویس</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-extrabold text-[#1E293B] tabular-nums-fa">۰۳.</span>
                <span>مرور نتیجه با مدرس و چاپ برگه‌های خام یا ثبت‌شده در اندازهٔ A4</span>
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('request');
                  setAuthError('');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  authTab === 'request'
                    ? 'bg-white text-[#1E293B] shadow-sm'
                    : 'text-slate-600 hover:text-[#1E293B]'
                }`}
              >
                درخواست ورود جدید
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('code');
                  setAuthError('');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  authTab === 'code'
                    ? 'bg-white text-[#1E293B] shadow-sm'
                    : 'text-slate-600 hover:text-[#1E293B]'
                }`}
              >
                ورود با کد ۶ رقمی
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium"
              >
                {authError}
              </div>
            )}

            {authTab === 'request' ? (
              requestSubmitted ? (
                <div className="py-4 space-y-4 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                    <MailCheck className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base font-extrabold text-[#1E293B]">
                      درخواست ورود شما ثبت شد
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                      درخواست شما برای مدرس ارسال شده است. پس از تایید مدرس و دریافت کد ۶ رقمی در ایمیل{' '}
                      <strong dir="ltr">{reqEmail}</strong>، کد را در بخش ورود وارد کنید.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setAuthTab('code')}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
                    >
                      کد ۶ رقمی را دریافت کردم
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestSubmitted(false)}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                    >
                      ثبت درخواست دیگر
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRequestSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="req-fullname" className="text-xs font-bold text-slate-700">
                      نام و نام خانوادگی
                    </label>
                    <input
                      id="req-fullname"
                      type="text"
                      required
                      value={reqFullName}
                      onChange={(e) => setReqFullName(e.target.value)}
                      placeholder="مثلاً سارا محمدی"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-email" className="text-xs font-bold text-slate-700">
                      ایمیل (برای دریافت کد تایید مدرس)
                    </label>
                    <input
                      id="req-email"
                      type="email"
                      dir="ltr"
                      required
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-left focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-group" className="text-xs font-bold text-slate-700">
                      گروه یا ایستگاه کاری (اختیاری)
                    </label>
                    <input
                      id="req-group"
                      type="text"
                      value={reqGroup}
                      onChange={(e) => setReqGroup(e.target.value)}
                      placeholder="مثلاً گروه الف — ایستگاه ۱"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1E293B] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {authLoading ? 'در حال ارسال درخواست...' : 'ارسال درخواست ورود به مدرس'}
                  </button>
                </form>
              )
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleVerifyLogin();
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="text-xs font-bold text-slate-700">
                    ایمیل ثبت‌شده
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    dir="ltr"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-left focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-code" className="text-xs font-bold text-slate-700">
                    کد تایید ۶ رقمی مدرس
                  </label>
                  <input
                    id="login-code"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={6}
                    required
                    value={loginCode}
                    onChange={(e) => setLoginCode(e.target.value)}
                    placeholder="482917"
                    className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 text-lg font-extrabold tracking-[0.35em] text-center focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70 tabular-nums-fa"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1E293B] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <KeyRound className="w-4 h-4" />
                  {authLoading ? 'در حال بررسی کد...' : 'ورود به کاربرگ تمرینی'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== AUTHENTICATED WORKBOOK ==================== */
  const submittedIds = getSubmittedSheetIds(workbook.submissions);
  const nextUnlocked = getNextUnlockedSheetId(submittedIds, workbook.drafts);
  const completedCount = submittedIds.length;

  /* ---- Active / Read-only Exercise Detail View ---- */
  if (selectedSheetId && activeDraft) {
    const meta = SHEET_METADATA[selectedSheetId];
    const status = getExerciseStatus(selectedSheetId, submittedIds, workbook.drafts);
    const isReadOnly = status === 'completed';
    const submissionRecord = workbook.submissions[selectedSheetId];
    const instructorNote = workbook.instructorNotes?.[selectedSheetId];

    return (
      <div className="max-w-5xl mx-auto px-4 pt-5 pb-28 sm:pb-16 space-y-5">
        {/* Top Back & Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedSheetId(null)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#1E293B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            فهرست تمرین‌های سه جلسه
          </button>

          <div className="text-xs text-slate-600 flex items-center gap-2">
            <span>{meta.code}</span>
            <span aria-hidden="true">·</span>
            {isReadOnly ? (
              <span className="font-bold text-emerald-800 inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                ثبت نهایی شده · فقط خواندنی
              </span>
            ) : (
              <span className="font-semibold text-amber-800">
                {draftSaveState === 'saving'
                  ? 'در حال ذخیره پیش‌نویس...'
                  : draftSaveState === 'saved'
                    ? 'پیش‌نویس ذخیره شد'
                    : 'در حال تکمیل (قابل ویرایش تا پیش از ثبت نهایی)'}
              </span>
            )}
          </div>
        </div>

        {/* Exercise Title Block */}
        <div className="bg-[#1E293B] text-white rounded-2xl p-5 space-y-1.5">
          <div className="text-xs text-[#FACC15] font-semibold">
            دورهٔ {sheetCount} تمرینی · {meta.sessionLabel} · {meta.slideRef}
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold leading-snug">دیتاشیت {sheetNumber(selectedSheetId)}: {meta.fullTitle}</h1>
          {isReadOnly && submissionRecord && (
            <p className="text-xs text-slate-300 pt-1">
              این تمرین ثبت نهایی شده است. می‌توانید پاسخ‌ها را با مدرس مرور کنید.
            </p>
          )}
        </div>

        {/* Optional Instructor Discussion Note */}
        {instructorNote && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-[#1E293B]">
            <div className="text-xs font-extrabold text-amber-900 mb-1">
              یادداشت مدرس برای این تمرین:
            </div>
            <p className="leading-relaxed">{instructorNote}</p>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium"
          >
            {submitError}
          </div>
        )}

        {/* The Datasheet Form */}
        <ExerciseFormRenderer
          sheetId={selectedSheetId}
          data={activeDraft}
          onChange={handleDraftChange}
          readOnly={isReadOnly}
        />

        {/* Sticky Bottom Action Bar (Editable) or Next/Print Action (Read-Only) */}
        {!isReadOnly ? (
          <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="hidden sm:block text-xs text-slate-600">
                پس از اطمینان از داده‌ها، ثبت نهایی را بزنید. امکان ویرایش مجدد وجود نخواهد داشت.
              </div>
              <button
                type="button"
                onClick={handleRequestFinalSubmit}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4 text-[#FACC15]" />
                ثبت نهایی و قفل تمرین {sheetNumber(selectedSheetId)}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSelectedSheetId(null)}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold text-[#1E293B] hover:bg-slate-50 cursor-pointer"
            >
              بازگشت به فهرست تمرین‌ها
            </button>
            {nextUnlocked && (
              <button
                type="button"
                onClick={() => openExercise(nextUnlocked)}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                رفتن به تمرین بعدی (تمرین {sheetNumber(nextUnlocked)})
              </button>
            )}
          </div>
        )}

        {/* Irreversible Lock Confirmation Modal */}
        {confirmSubmitOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-lock-title"
          >
            <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="confirm-lock-title" className="text-base font-extrabold text-[#1E293B]">
                    ثبت نهایی و قفل تمرین {sheetNumber(selectedSheetId)}؟
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    پس از ثبت نهایی، <strong>امکان بازگشت برای اصلاح و ویرایش داده‌های این تمرین وجود نخواهد داشت</strong>. شما فقط می‌توانید داده‌های ثبت‌شده را برای مرور و گفتگو با مدرس مشاهده کنید و تمرین بعدی باز می‌شود.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitLoading}
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  بازگشت و بازبینی
                </button>
                <button
                  type="button"
                  disabled={submitLoading}
                  onClick={handleConfirmFinalSubmit}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
                >
                  {submitLoading ? 'در حال ثبت...' : 'بله، مطمئنم و ثبت نهایی کن'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ---- Course progress ---- */
  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Trainee Progress Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-500">
            {workbook.academyName} {workbook.groupName ? `· ${workbook.groupName}` : ''}
          </div>
          <h1 className="text-xl font-extrabold text-[#1E293B]">{workbook.fullName}</h1>
          <div className="text-xs sm:text-sm text-slate-600 tabular-nums-fa">
            پیشرفت شما: <strong className="text-[#1E293B]">{toPersianDigits(completedCount)} از {sheetCount} تمرین</strong> ثبت نهایی شده است
            {nextUnlocked
              ? ` · تمرین فعال فعلی: تمرین ${sheetNumber(nextUnlocked)}`
              : ' · تمام تمرین‌های دوره تکمیل شدند!'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
              type="button"
              onClick={() => onOpenPrintView(workbook)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-[#FACC15]" />
              چاپ / ذخیره PDF (نسخه A4)
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            خروج
          </button>
        </div>
      </div>

      {isContinuingPreviousEdition(submittedIds, workbook.drafts) && (
        <p className="text-sm leading-7 text-slate-700 bg-amber-50 rounded-xl p-3">
          ادامهٔ تمرین‌های قبلی شما باز است. پس از تکمیل آن‌ها چهار تمرین تازه هم به ترتیب فعال می‌شوند.
        </p>
      )}

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#1E293B] transition-all duration-300"
          style={{ width: `${Math.round((completedCount / SHEET_IDS.length) * 100)}%` }}
        />
      </div>

      {/* Course exercises in presentation order */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {SHEET_IDS.map((sheetId) => {
          const meta = SHEET_METADATA[sheetId];
          const status = getExerciseStatus(sheetId, submittedIds, workbook.drafts);
          const isLocked = status === 'locked';
          const isCompleted = status === 'completed';

          return (
            <React.Fragment key={sheetId}>
            {sectionStarts[sheetId] && (
              <h2 className="md:col-span-2 text-base font-extrabold border-r-4 border-[#FACC15] pr-3 mt-4">
                {sectionStarts[sheetId]}
              </h2>
            )}
            <button
              type="button"
              disabled={isLocked}
              onClick={() => openExercise(sheetId)}
              className={`text-right rounded-2xl p-4 sm:p-5 border transition-colors flex flex-col justify-between gap-3 ${
                isCompleted
                  ? 'bg-white border-emerald-200 hover:border-emerald-400 cursor-pointer'
                  : status === 'active'
                    ? 'bg-white border-[#1E293B] shadow-sm hover:bg-amber-50/20 cursor-pointer'
                    : 'bg-slate-50 border-slate-200 opacity-65 cursor-not-allowed'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-500">
                    دیتاشیت {sheetNumber(sheetId)} · <bdi dir="ltr">{meta.code}</bdi>
                  </span>
                  {isCompleted ? (
                    <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      ثبت شده · فقط خواندنی
                    </span>
                  ) : status === 'active' ? (
                    <span className="font-bold text-amber-700">در دست انجام</span>
                  ) : (
                    <span className="font-semibold text-slate-500 inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      قفل
                    </span>
                  )}
                </div>

                <h2 className="text-sm sm:text-base font-extrabold text-[#1E293B] leading-snug">
                  {meta.shortTitle}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {meta.fullTitle}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-bold">
                <span className="text-slate-500 font-normal">{meta.slideRef}</span>
                {isCompleted ? (
                  <span className="text-[#1E293B] inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    مشاهده برای گفتگو
                  </span>
                ) : status === 'active' ? (
                  <span className="text-amber-700">شروع و تکمیل تمرین ←</span>
                ) : (
                  <span className="text-slate-400 font-normal">
                    ابتدا تمرین فعال را کامل کنید
                  </span>
                )}
              </div>
            </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
