import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Lock,
  LogOut,
  Mail,
  Printer,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';
import type {
  InstructorDashboardResponse,
  InstructorStatusResponse,
  PublicTraineeWorkbook,
  SheetId,
  TraineeRecord,
} from '../types/barista';
import { ORIGINAL_SHEET_IDS, SHEET_IDS, SHEET_METADATA, sheetCount, sheetCode, sheetNumber } from '../data/datasheets';
import { api } from '../services/api';
import { toPersianDigits } from '../utils/baristaMath';
import {
  buildApprovalEmailHref,
  buildTraineeDirectLink,
  getSubmittedSheetIds,
} from '../utils/workflowRules';
import { ExerciseFormRenderer } from './forms/ExerciseFormRenderer';

interface InstructorPortalProps {
  onNotify: (msg: string) => void;
  onOpenPrintView: (workbook: PublicTraineeWorkbook, original?: boolean) => void;
}

export function InstructorPortal({
  onNotify,
  onOpenPrintView,
}: InstructorPortalProps) {
  const [statusInfo, setStatusInfo] = useState<InstructorStatusResponse | null>(null);
  const [passcode, setPasscode] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  // Authenticated instructor token kept strictly in React memory
  const [token, setToken] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<InstructorDashboardResponse | null>(null);

  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [academyDraft, setAcademyDraft] = useState('');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [reviewSheetId, setReviewSheetId] = useState<SheetId | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    void api
      .getInstructorStatus()
      .then((info) => {
        setStatusInfo(info);
        setAcademyDraft(info.academyName);
      })
      .catch((err) => {
        setAuthError(err instanceof Error ? err.message : 'امکان بررسی وضعیت سرور وجود ندارد.');
      });
  }, []);

  const refreshDashboard = async (activeToken = token) => {
    if (!activeToken) return;
    try {
      const data = await api.getInstructorDashboard(activeToken);
      setDashboard(data);
      setAcademyDraft(data.academyName);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در بروزرسانی لیست.');
    }
  };

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (statusInfo?.needsInitialSetup) {
      if (passcode.trim().length < 12) {
        setAuthError('رمز عبور مدرس باید حداقل ۱۲ کاراکتر باشد.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('رمز عبور و تکرار آن یکسان نیستند.');
        return;
      }
    }
    setLoading(true);
    try {
      const res = statusInfo?.needsInitialSetup
        ? await api.claimInstructorPasscode(passcode, setupKey)
        : await api.loginInstructor(passcode);
      setToken(res.token);
      setDashboard(res.dashboard);
      setAcademyDraft(res.dashboard.academyName);
      setPasscode('');
      setStatusInfo(info => info ? { ...info, needsInitialSetup: false, requiresSetupKey: false } : info);
      setSetupKey('');
      setConfirmPasscode('');
      onNotify('وارد پنل مدیریت مدرس شدید.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (trainee: TraineeRecord) => {
    if (!token) return;
    try {
      const res = await api.approveTrainee(token, trainee.id);
      setDashboard(res.dashboard);
      onNotify(
        `ورود ${trainee.fullName} تایید شد. کد ۶ رقمی: ${res.trainee.approvalCode}`,
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در تایید درخواست.');
    }
  };

  const handleReject = async (trainee: TraineeRecord) => {
    if (!token) return;
    try {
      const res = await api.rejectTrainee(token, trainee.id);
      setDashboard(res.dashboard);
      onNotify(`درخواست ${trainee.fullName} رد شد.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در تغییر وضعیت.');
    }
  };

  const handleCopyInvite = async (trainee: TraineeRecord) => {
    if (!trainee.approvalCode) return;
    const directUrl = buildTraineeDirectLink(
      window.location.origin,
      trainee.email,
      trainee.approvalCode,
    );
    const text = `کد ورود دیتاشیت باریستا سطح ۲ (${trainee.fullName}):\nکد ۶ رقمی: ${trainee.approvalCode}\nایمیل: ${trainee.email}\nلینک مستقیم: ${directUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      onNotify('کد ورود و لینک مستقیم در کلیپ‌بورد کپی شد.');
    } catch {
      onNotify(`کد ورود: ${trainee.approvalCode}`);
    }
  };

  const handleSaveAcademy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await api.updateAcademyName(token, academyDraft);
      setDashboard(res.dashboard);
      onNotify('سربرگ آموزشگاه برای همه برگه‌های A4 ذخیره شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در ذخیره سربرگ.');
    }
  };

  const handleSaveInstructorNote = async () => {
    if (!token || !selectedTraineeId || !reviewSheetId) return;
    setSavingNote(true);
    try {
      const res = await api.saveInstructorNote(
        token,
        selectedTraineeId,
        reviewSheetId,
        noteText,
      );
      setDashboard(res.dashboard);
      onNotify('یادداشت گفتگو برای این تمرین ذخیره شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در ذخیره یادداشت.');
    } finally {
      setSavingNote(false);
    }
  };

  /* ==================== INSTRUCTOR AUTH / FIRST-RUN SETUP ==================== */
  if (!token || !dashboard) {
    const isFirstSetup = Boolean(statusInfo?.needsInitialSetup);
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#1E293B] text-[#FACC15] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#1E293B]">
                {isFirstSetup ? 'تنظیم اولیه رمز پنل مدرس' : 'ورود به پنل مدرس'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {isFirstSetup
                  ? 'برای اولین بار یک رمز عبور برای پنل مدرس انتخاب کنید تا درخواست‌های مهارت‌جویان را تایید و تمرین‌های آن‌ها را بررسی کنید.'
                  : 'رمز عبور مدرس را برای مدیریت درخواست‌های ورود، مشاهده تمرین‌های ثبت‌شده و چاپ PDF وارد کنید.'}
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {isFirstSetup && statusInfo?.requiresSetupKey && (
              <div className="space-y-1.5">
                <label htmlFor="setup-key" className="text-xs font-bold">کلید یک‌بارمصرف راه‌اندازی</label>
                <input id="setup-key" type="password" autoComplete="off" dir="ltr" required
                  value={setupKey} onChange={e => setSetupKey(e.target.value.trim())}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm" />
                <p className="text-xs text-slate-600">این کلید را فقط مدیر دامنه از پنل Cloudflare دریافت می‌کند.</p>
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="instructor-pass" className="text-xs font-bold text-slate-700">
                {isFirstSetup ? 'انتخاب رمز عبور مدرس (حداقل ۱۲ کاراکتر)' : 'رمز عبور مدرس'}
              </label>
              <input
                id="instructor-pass"
                type="password"
                required
                minLength={isFirstSetup ? 12 : 4}
                maxLength={128}
                autoComplete={isFirstSetup ? 'new-password' : 'current-password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70"
              />
            </div>

            {isFirstSetup && (
              <div className="space-y-1.5">
                <label htmlFor="instructor-pass-confirm" className="text-xs font-bold text-slate-700">
                  تکرار رمز عبور مدرس
                </label>
                <input
                  id="instructor-pass-confirm"
                  type="password"
                  required
                  minLength={isFirstSetup ? 12 : 4}
                  maxLength={128}
                  autoComplete={isFirstSetup ? 'new-password' : 'current-password'}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="••••••"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !statusInfo}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1E293B] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer transition-colors"
            >
              {loading
                ? 'لطفاً صبر کنید...'
                : isFirstSetup
                  ? 'ثبت رمز و ورود به پنل مدرس'
                  : 'ورود به پنل مدرس'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const selectedTrainee =
    dashboard.trainees.find((t) => t.id === selectedTraineeId) || null;

  /* ==================== TRAINEE DETAIL & DISCUSSION VIEW ==================== */
  if (selectedTrainee) {
    const edition = showOriginal ? ORIGINAL_SHEET_IDS : SHEET_IDS;
    const submittedIds = edition.filter(id => selectedTrainee.submissions[id]);
    const activeReviewSubmission = reviewSheetId
      ? selectedTrainee.submissions[reviewSheetId]
      : undefined;

    const traineeWorkbookForPrint: PublicTraineeWorkbook = {
      id: selectedTrainee.id,
      fullName: selectedTrainee.fullName,
      email: selectedTrainee.email,
      groupName: selectedTrainee.groupName,
      academyName: dashboard.academyName,
      approvedAt: selectedTrainee.approvedAt,
      drafts: selectedTrainee.drafts,
      submissions: selectedTrainee.submissions,
      instructorNotes: selectedTrainee.instructorNotes,
    };

    return (
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (reviewSheetId) {
                setReviewSheetId(null);
              } else {
                setSelectedTraineeId(null);
              }
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#1E293B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            {reviewSheetId ? `بازگشت به تمرین‌های ${selectedTrainee.fullName}` : 'بازگشت به فهرست مهارت‌جویان'}
          </button>

          <button
            type="button"
            onClick={() => onOpenPrintView(traineeWorkbookForPrint, showOriginal)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-[#FACC15]" />
            چاپ / خروجی PDF ({showOriginal ? 'نسخهٔ قبلی' : 'نسخهٔ مهارت‌جو'})
          </button>
        </div>

        {!reviewSheetId && (
          <div className="flex flex-wrap gap-2">
            {[false, true].map(original => (
              <button key={String(original)} type="button" aria-pressed={showOriginal === original}
                onClick={() => setShowOriginal(original)}
                className={'px-4 py-3 text-sm font-bold rounded-xl cursor-pointer ' +
                  (showOriginal === original ? 'bg-slate-800 text-white' : 'bg-white border border-slate-300')}>
                {original ? 'نسخهٔ قبلی (۱۱ تمرین)' : 'نسخهٔ مهارت‌جو (۷ تمرین)'}
              </button>
            ))}
          </div>
        )}

        {/* Trainee Banner */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-lg font-extrabold text-[#1E293B]">
              {selectedTrainee.fullName}
            </h1>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span dir="ltr">{selectedTrainee.email}</span>
              {selectedTrainee.groupName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{selectedTrainee.groupName}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#1E293B] tabular-nums-fa">
                {toPersianDigits(submittedIds.length)} از {toPersianDigits(edition.length)} تمرین ثبت نهایی شده
              </span>
            </div>
          </div>

          {selectedTrainee.approvalCode && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-600">
                کد ورود:{' '}
                <strong className="tabular-nums-fa text-sm text-[#1E293B] tracking-wider">
                  {selectedTrainee.approvalCode}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => handleCopyInvite(selectedTrainee)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                کپی کد و لینک
              </button>
              <a
                href={buildApprovalEmailHref({
                  traineeName: selectedTrainee.fullName,
                  email: selectedTrainee.email,
                  approvalCode: selectedTrainee.approvalCode,
                  baseUrl: window.location.origin,
                  academyName: dashboard.academyName,
                })}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                ارسال به ایمیل
              </a>
            </div>
          )}
        </div>

        {/* Either inspecting one submitted sheet OR showing all exercises */}
        {reviewSheetId && activeReviewSubmission ? (
          <div className="space-y-5">
            <div className="bg-[#1E293B] text-white rounded-2xl p-4 sm:p-5">
              <div className="text-xs text-[#FACC15] font-semibold">
                حالت مرور و گفتگو با مهارت‌جو · {sheetCode(reviewSheetId, showOriginal)} · غیرقابل تغییر
              </div>
              <h2 className="text-base sm:text-lg font-extrabold mt-1">
                {SHEET_METADATA[reviewSheetId].fullTitle}
              </h2>
            </div>

            {/* Instructor Discussion Note Box (Does not alter trainee's locked answers) */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
              <label
                htmlFor="instructor-discussion-note"
                className="text-xs font-extrabold text-amber-900 block"
              >
                یادداشت مدرس پس از گفتگو (برای مهارت‌جو نیز نمایش داده می‌شود)
              </label>
              <textarea
                id="instructor-discussion-note"
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="نکات کلیدی گفتگو، بازخورد حسی یا پیشنهاد اصلاح برای تمرین بعدی..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-sm focus:outline-none focus:border-[#D97706]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingNote}
                  onClick={handleSaveInstructorNote}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  {savingNote ? 'در حال ذخیره...' : 'ذخیره یادداشت مدرس'}
                </button>
              </div>
            </div>

            <ExerciseFormRenderer
              sheetId={reviewSheetId}
              data={activeReviewSubmission.data}
              onChange={() => {}}
              readOnly={true}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {edition.map((sheetId) => {
              const meta = SHEET_METADATA[sheetId];
              const sub = selectedTrainee.submissions[sheetId];
              return (
                <button
                  key={sheetId}
                  type="button"
                  disabled={!sub}
                  onClick={() => {
                    if (!sub) return;
                    setReviewSheetId(sheetId);
                    setNoteText(selectedTrainee.instructorNotes?.[sheetId] || '');
                  }}
                  className={`text-right rounded-2xl p-4 border flex flex-col justify-between gap-2.5 ${
                    sub
                      ? 'bg-white border-emerald-200 hover:border-emerald-400 cursor-pointer'
                      : 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">
                      دیتاشیت {sheetNumber(sheetId, showOriginal)} · <bdi dir="ltr">{sheetCode(sheetId, showOriginal)}</bdi>
                    </span>
                    {sub ? (
                      <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        ثبت نهایی شده
                      </span>
                    ) : (
                      <span className="text-slate-400">هنوز ثبت نشده</span>
                    )}
                  </div>
                  <div className="text-sm font-extrabold text-[#1E293B]">
                    {meta.shortTitle}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
                    <span>{meta.slideRef}</span>
                    {sub && (
                      <span className="font-bold text-[#1E293B] inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        مشاهده و گفتگو
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* ==================== MAIN INSTRUCTOR DASHBOARD ==================== */
  const pendingCount = dashboard.trainees.filter((t) => t.status === 'pending').length;
  const approvedCount = dashboard.trainees.filter((t) => t.status === 'approved').length;
  const filteredTrainees = dashboard.trainees.filter((t) => {
    if (filter === 'pending') return t.status === 'pending';
    if (filter === 'approved') return t.status === 'approved';
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header Controls & Academy Customizer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#1E293B]">
              پنل مدیریت مدرس — تایید ورود و پایش تمرین‌ها
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 tabular-nums-fa">
              {toPersianDigits(pendingCount)} درخواست در انتظار تایید ·{' '}
              {toPersianDigits(approvedCount)} مهارت‌جوی تاییدشده
            </p>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenPrintView({
                id: '', fullName: '', email: '', groupName: '', academyName: dashboard.academyName,
                drafts: {}, submissions: {},
              })}
              className="min-h-11 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#FACC15]" />
              چاپ ۷ دیتاشیت خام مهارت‌جو
            </button>
            <button type="button"
              onClick={() => onOpenPrintView({
                id: '', fullName: '', email: '', groupName: '', academyName: dashboard.academyName,
                drafts: {}, submissions: {},
              }, true)}
              className="min-h-11 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer">
              <Printer className="w-4 h-4" />
              چاپ نسخهٔ قبلی (۱۱ دیتاشیت)
            </button>
            <button
              type="button"
              onClick={() => refreshDashboard()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#1E293B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              بروزرسانی لیست
            </button>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setDashboard(null);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              خروج
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveAcademy}
          className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-slate-100"
        >
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="academy-header-input"
              className="text-xs font-bold text-slate-600 whitespace-nowrap"
            >
              سربرگ آموزشگاه (در چاپ A4):
            </label>
            <input
              id="academy-header-input"
              type="text"
              value={academyDraft}
              onChange={(e) => setAcademyDraft(e.target.value)}
              className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#D97706]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            ذخیره سربرگ
          </button>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {[
            { id: 'all' as const, label: `همه (${toPersianDigits(dashboard.trainees.length)})` },
            { id: 'pending' as const, label: `در انتظار تایید (${toPersianDigits(pendingCount)})` },
            { id: 'approved' as const, label: `تاییدشده (${toPersianDigits(approvedCount)})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Trainees & Requests List */}
      {filteredTrainees.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          موردی در این دسته‌بندی ثبت نشده است.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredTrainees.map((trainee) => {
            const completed = getSubmittedSheetIds(trainee.submissions).length;
            const isPending = trainee.status === 'pending';
            const isApproved = trainee.status === 'approved';

            return (
              <div
                key={trainee.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">
                      {trainee.groupName || 'بدون گروه'}
                    </span>
                    <span
                      className={`font-bold ${
                        isPending
                          ? 'text-amber-700'
                          : isApproved
                            ? 'text-emerald-700'
                            : 'text-red-700'
                      }`}
                    >
                      {isPending
                        ? 'در انتظار تایید مدرس'
                        : isApproved
                          ? `تاییدشده · ${toPersianDigits(completed)} از ${sheetCount} تمرین`
                          : 'رد شده'}
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold text-[#1E293B]">
                    {trainee.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 text-right">
                    <span dir="ltr" className="inline-block">
                      {trainee.email}
                    </span>
                  </p>
                </div>

                {isApproved && trainee.approvalCode && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      کد ورود ۶ رقمی:{' '}
                      <strong className="tabular-nums-fa text-sm text-[#1E293B] tracking-widest">
                        {trainee.approvalCode}
                      </strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(trainee)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[#1E293B] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        کپی
                      </button>
                      <a
                        href={buildApprovalEmailHref({
                          traineeName: trainee.fullName,
                          email: trainee.email,
                          approvalCode: trainee.approvalCode,
                          baseUrl: window.location.origin,
                          academyName: dashboard.academyName,
                        })}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold inline-flex items-center gap-1"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        ایمیل کد
                      </a>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApprove(trainee)}
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4 text-[#FACC15]" />
                        تایید و صدور کد ۶ رقمی
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReject(trainee)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserX className="w-4 h-4" />
                        رد
                      </button>
                    </>
                  ) : isApproved ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowOriginal(false);
                          setSelectedTraineeId(trainee.id);
                          setReviewSheetId(null);
                        }}
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-4 h-4 text-[#FACC15]" />
                        مشاهده تمرین‌ها و گفتگو
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPrintView({
                            id: trainee.id,
                            fullName: trainee.fullName,
                            email: trainee.email,
                            groupName: trainee.groupName,
                            academyName: dashboard.academyName,
                            approvedAt: trainee.approvedAt,
                            drafts: trainee.drafts,
                            submissions: trainee.submissions,
                            instructorNotes: trainee.instructorNotes,
                          })
                        }
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-4 h-4" />
                        PDF A4
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApprove(trainee)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#1E293B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      تایید مجدد
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
