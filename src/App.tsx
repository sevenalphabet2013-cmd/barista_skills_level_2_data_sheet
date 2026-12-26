import React, { useRef, useState } from 'react';
import type { PublicTraineeWorkbook } from './types/barista';
import { TraineePortal } from './components/TraineePortal';
import { InstructorPortal } from './components/InstructorPortal';
import { A4PrintView } from './components/print/A4PrintView';

export default function App() {
  const [initialQuery, setInitialQuery] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    return {
      email: fragment.get('email') || params.get('email') || '',
      code: fragment.get('code') || params.get('code') || '',
      role: params.get('role') === 'instructor' ? ('instructor' as const) : ('trainee' as const),
    };
  });

  React.useEffect(() => {
    if (initialQuery.email || initialQuery.code) {
      window.history.replaceState(null, '', window.location.pathname);
      setInitialQuery((q) => ({ ...q, email: '', code: '' }));
    }
  }, []);

  const [role, setRole] = useState<'trainee' | 'instructor'>(initialQuery.role);
  const [printWorkbook, setPrintWorkbook] = useState<PublicTraineeWorkbook | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  };

  const printView = printWorkbook ? (
      <A4PrintView
        traineeName={printWorkbook.fullName}
        traineeEmail={printWorkbook.email}
        academyName={printWorkbook.academyName}
        submissions={printWorkbook.submissions}
        onClose={() => setPrintWorkbook(null)}
      />
  ) : null;

  return (
    <>
    {printView}
    <div hidden={!!printWorkbook} className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 min-h-14 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <span className="hidden sm:block text-sm sm:text-base font-extrabold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0">
            باریستا سطح ۲
          </span>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav
            aria-label="ناوبری اصلی"
            className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold"
          >
            <button
              type="button"
              onClick={() => setRole('trainee')}
              className={`min-h-[44px] inline-flex items-center border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                role === 'trainee'
                  ? 'border-[#1E293B] text-[#1E293B]'
                  : 'border-transparent text-slate-500 hover:text-[#1E293B]'
              }`}
            >
              ورود مهارت‌جو
            </button>
            <button
              type="button"
              onClick={() => setRole('instructor')}
              className={`min-h-[44px] inline-flex items-center border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                role === 'instructor'
                  ? 'border-[#1E293B] text-[#1E293B]'
                  : 'border-transparent text-slate-500 hover:text-[#1E293B]'
              }`}
            >
              پنل مدرس
            </button>
          </nav>

          {/* Zone 3: Single Utility Action (Copy Trainee Portal Link) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.origin);
                  showToast('لینک ورود مهارت‌جویان در کلیپ‌بورد کپی شد.');
                } catch {
                  showToast('لینک صفحه فعلی را برای مهارت‌جویان ارسال کنید.');
                }
              }}
              className="min-h-[38px] px-2 sm:px-3.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              کپی لینک جلسه
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {role === 'trainee' ? (
          <TraineePortal
            initialEmail={initialQuery.email}
            initialCode={initialQuery.code}
            onNotify={showToast}
            onOpenPrintView={(wb) => setPrintWorkbook(wb)}
          />
        ) : (
          <InstructorPortal
            onNotify={showToast}
            onOpenPrintView={(wb) => setPrintWorkbook(wb)}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 sm:bottom-5 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-[#131C2E] text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-[#FACC15]/50"
        >
          {toast}
        </div>
      )}
    </div>
    </>
  );
}
