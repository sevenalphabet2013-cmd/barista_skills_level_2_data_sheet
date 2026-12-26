import React from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import type {
  Sheet1Data,
  Sheet2Data,
  Sheet3Data,
  Sheet4Data,
  Sheet5Data,
  Sheet6Data,
  Sheet7Data,
  SheetId,
  SubmittedSheetRecord,
} from '../../types/barista';
import {
  createEmptySheet1,
  createEmptySheet2,
  createEmptySheet3,
  createEmptySheet4,
  createEmptySheet5,
  createEmptySheet6,
  createEmptySheet7,
  DEFAULT_ACADEMY_NAME,
} from '../../data/datasheets';
import {
  mapTimeToSvgY,
  parseNumericInput,
  toPersianDigits,
} from '../../utils/baristaMath';

interface A4PrintViewProps {
  traineeName: string;
  traineeEmail: string;
  academyName: string;
  submissions: Partial<{ [K in SheetId]: SubmittedSheetRecord<K> }>;
  onClose: () => void;
}

function PrintBox({ checked }: { checked: boolean }) {
  return (
    <span className={`print-check-box ${checked ? 'checked' : ''}`}>
      {checked ? '✓' : ''}
    </span>
  );
}

function Val({ v, fallback = '' }: { v?: string; fallback?: string }) {
  return <span className="text-[#0F172A]">{v?.trim() || fallback}</span>;
}

export function A4PrintView({
  traineeName,
  traineeEmail,
  academyName,
  submissions,
  onClose,
}: A4PrintViewProps) {
  const headerLabel = academyName.trim() || DEFAULT_ACADEMY_NAME;

  const s1: Sheet1Data =
    (submissions[1]?.data as Sheet1Data | undefined) || createEmptySheet1(traineeName);
  const s2: Sheet2Data =
    (submissions[2]?.data as Sheet2Data | undefined) || createEmptySheet2();
  const s3: Sheet3Data =
    (submissions[3]?.data as Sheet3Data | undefined) || createEmptySheet3();
  const s4: Sheet4Data =
    (submissions[4]?.data as Sheet4Data | undefined) || createEmptySheet4(traineeName);
  const s5: Sheet5Data =
    (submissions[5]?.data as Sheet5Data | undefined) || createEmptySheet5(traineeName);
  const s6: Sheet6Data =
    (submissions[6]?.data as Sheet6Data | undefined) || createEmptySheet6(traineeName);
  const s7: Sheet7Data =
    (submissions[7]?.data as Sheet7Data | undefined) || createEmptySheet7(traineeName);

  const printAll = () => {
    document.body.classList.remove('print-single-mode');
    document
      .querySelectorAll('.a4-sheet-container')
      .forEach((el) => el.classList.remove('print-target'));
    window.print();
  };

  const printSingle = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    document
      .querySelectorAll('.a4-sheet-container')
      .forEach((el) => el.classList.remove('print-target'));
    target.classList.add('print-target');
    document.body.classList.add('print-single-mode');
    const cleanup = () => {
      document.body.classList.remove('print-single-mode');
      target.classList.remove('print-target');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  const trialX = [65, 130, 195];
  const s1PointsA = [s1.shots[0].time, s1.shots[2].time, s1.shots[4].time]
    .map((t, idx) => {
      const n = parseNumericInput(t);
      return n !== null ? { x: trialX[idx], y: mapTimeToSvgY(n) } : null;
    })
    .filter((p): p is { x: number; y: number } => p !== null);

  const s1PointsB = [s1.shots[1].time, s1.shots[3].time, s1.shots[5].time]
    .map((t, idx) => {
      const n = parseNumericInput(t);
      return n !== null ? { x: trialX[idx], y: mapTimeToSvgY(n) } : null;
    })
    .filter((p): p is { x: number; y: number } => p !== null);

  return (
    <div className="min-h-screen bg-[#E2E8F0]">
      {/* Print Preview Toolbar (Screen Only) */}
      <div className="no-print sticky top-0 z-40 bg-[#131C2E] text-white border-b border-slate-700 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              بازگشت به برنامه
            </button>
            <div>
              <div className="text-sm font-bold">
                نسخه چاپی A4 — {traineeName}
              </div>
              <div className="text-[11px] text-slate-300">
                {traineeEmail} · {toPersianDigits(Object.keys(submissions).length)} از ۷ تمرین ثبت‌شده
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={printAll}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-yellow-300 text-[#131C2E] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            چاپ / ذخیره PDF (همه ۷ صفحه A4)
          </button>
        </div>
      </div>

      {/* 7 A4 Sheets */}
      <div className="a4-sheets-wrapper">
        {/* ==================== SHEET 1 ==================== */}
        <section id="print-sheet-1" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۱ از ۷ — دیتاشیت ۱ {submissions[1] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-1')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-3">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه اول / فصل ۲: آسیاب و آماده‌سازی بستر قهوه</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۱: آزمایش تکرارپذیری آماده‌سازی بستر قهوه (روش معمول در برابر WDT)
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">کد برگه</div>
                  <div className="text-sm font-black">DS-01</div>
                </div>
              </div>

              <div className="bg-[#FEF9C3] border-r-4 border-[#FACC15] rounded-lg px-3 py-1.5 text-[11px] text-[#1E293B] flex items-center justify-between gap-2">
                <div>
                  <span className="font-extrabold">پرسش آزمون: </span>
                  کدام روش توزیع روی همین آسیاب و بسکت، تکرارپذیری بهتر، بازده استخراج (EY) بالاتر و طعم نزدیک‌تر به هدف ایجاد می‌کند؟
                </div>
                <span className="text-[9.5px] font-bold bg-white/80 px-2 py-0.5 rounded border border-amber-300 whitespace-nowrap">
                  اسلایدهای ۱۸، ۱۹، ۲۵، ۲۷
                </span>
              </div>

              <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50/70 text-[10.5px]">
                <div className="font-extrabold text-[#1E293B] mb-2">
                  اطلاعات پایه و متغیرهای ثابت آزمون (در هر ۶ شات ثابت بمانند)
                </div>
                <div className="grid grid-cols-4 gap-x-3 gap-y-2">
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">هنرجو/گروه: </span>
                    <Val v={s1.traineeOrGroup} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">تاریخ: </span>
                    <Val v={s1.date} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">قهوه/رُست: </span>
                    <Val v={s1.coffeeAndRoastDate} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">آسیاب/درجه: </span>
                    <Val v={s1.grinderAndSetting} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">بسکت: </span>
                    <Val v={s1.basketTypeAndSize} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">دمای هدف: </span>
                    <Val v={s1.targetTemp} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">دوز هدف: </span>
                    <Val v={s1.targetDose} />
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5">
                    <span className="font-semibold text-slate-600">خروجی هدف: </span>
                    <Val v={s1.targetYield} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-2 pt-2 border-t border-slate-200">
                  <div className="bg-white border border-slate-200 rounded-md px-2.5 py-1.5">
                    <span className="font-bold">روش A (معمول بار): </span>
                    <Val v={s1.methodADesc} />
                  </div>
                  <div className="bg-white border border-amber-300 rounded-md px-2.5 py-1.5">
                    <span className="font-bold">روش B (WDT): </span>
                    <span className="text-slate-500">عمق: </span>
                    <Val v={s1.methodBDepth} /> · <span className="text-slate-500">الگو: </span>
                    <Val v={s1.methodBPattern} />
                  </div>
                </div>
              </div>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '5%' }}>#</th>
                    <th style={{ width: '14%' }}>روش و تکرار</th>
                    <th style={{ width: '8%' }}>دوز (g)</th>
                    <th style={{ width: '9%' }}>خروجی (g)</th>
                    <th style={{ width: '9%' }}>زمان (s)</th>
                    <th style={{ width: '22%' }}>نشانه‌های جریان و پاشش</th>
                    <th style={{ width: '8%' }}>TDS (%)</th>
                    <th style={{ width: '8%' }}>EY (%)</th>
                    <th style={{ width: '17%' }}>یادداشت / شات پرت</th>
                  </tr>
                </thead>
                <tbody>
                  {s1.shots.map((shot, idx) => (
                    <tr key={idx}>
                      <td className="text-center font-bold">{toPersianDigits(idx + 1)}</td>
                      <td className={`font-bold ${idx % 2 === 1 ? 'text-amber-800' : 'text-[#1E293B]'}`}>
                        {idx % 2 === 0
                          ? `روش A — تکرار ${toPersianDigits(Math.floor(idx / 2) + 1)}`
                          : `روش B — تکرار ${toPersianDigits(Math.floor(idx / 2) + 1)}`}
                      </td>
                      <td className="text-center tabular-nums-fa">{shot.dose}</td>
                      <td className="text-center tabular-nums-fa">{shot.yieldWeight}</td>
                      <td className="text-center tabular-nums-fa font-semibold">{shot.time}</td>
                      <td>{shot.flowNotes}</td>
                      <td className="text-center tabular-nums-fa">{shot.tds}</td>
                      <td className="text-center tabular-nums-fa font-semibold">{shot.ey}</td>
                      <td>{shot.outlierNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-12 gap-3 items-stretch">
                <div className="col-span-7 flex flex-col justify-between">
                  <table className="ds-table">
                    <thead>
                      <tr>
                        <th style={{ width: '44%' }}>شاخص مقایسه</th>
                        <th style={{ width: '28%' }}>روش A (معمول)</th>
                        <th style={{ width: '28%' }}>روش B (WDT)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="font-semibold">میانگین زمان شات (ثانیه)</td>
                        <td className="text-center">{s1.summary.avgTimeA}</td>
                        <td className="text-center">{s1.summary.avgTimeB}</td>
                      </tr>
                      <tr>
                        <td className="font-semibold">کمینه / بیشینه زمان</td>
                        <td className="text-center">{s1.summary.minMaxTimeA}</td>
                        <td className="text-center">{s1.summary.minMaxTimeB}</td>
                      </tr>
                      <tr className="bg-amber-50/70">
                        <td className="font-extrabold text-[#1E293B]">دامنه نوسان زمان</td>
                        <td className="text-center font-bold">{s1.summary.rangeTimeA}</td>
                        <td className="text-center font-bold">{s1.summary.rangeTimeB}</td>
                      </tr>
                      <tr>
                        <td className="font-semibold">میانگین EY (%)</td>
                        <td className="text-center">{s1.summary.avgEyA}</td>
                        <td className="text-center">{s1.summary.avgEyB}</td>
                      </tr>
                      <tr>
                        <td className="font-semibold">دامنه نوسان EY (%)</td>
                        <td className="text-center">{s1.summary.rangeEyA}</td>
                        <td className="text-center">{s1.summary.rangeEyB}</td>
                      </tr>
                      <tr>
                        <td className="font-semibold">نتیجه چشیدن کور</td>
                        <td>{s1.summary.blindTasteA}</td>
                        <td>{s1.summary.blindTasteB}</td>
                      </tr>
                    </tbody>
                  </table>
                  <div
                    className="mt-1.5 bg-slate-100 rounded-md px-2.5 py-1 text-[9.5px] text-slate-700 flex items-center justify-between"
                    dir="ltr"
                  >
                    <span className="font-bold text-[#1E293B]">
                      EY (%) = [ TDS (%) × Beverage (g) ] ÷ Dose (g)
                    </span>
                    <span dir="rtl" className="text-slate-500">فرمول بازده استخراج:</span>
                  </div>
                </div>

                <div className="col-span-5 border border-slate-300 rounded-lg p-2.5 flex flex-col justify-between bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10.5px] font-extrabold text-[#1E293B]">
                      نمودار ترسیمی نوسان زمان (ثانیه)
                    </span>
                    <div className="flex items-center gap-2 text-[9px]">
                      <span>A (سرمه‌ای)</span>
                      <span>B (طلایی)</span>
                    </div>
                  </div>
                  <svg viewBox="0 0 240 135" className="w-full h-auto">
                    <g stroke="#E2E8F0" strokeWidth="1">
                      {[15, 32, 49, 66, 83, 100, 117].map((y, i) => (
                        <line key={y} x1="30" y1={y} x2="230" y2={y} stroke={i === 6 ? '#94A3B8' : '#E2E8F0'} />
                      ))}
                    </g>
                    <g stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3,3">
                      <line x1="65" y1="15" x2="65" y2="117" />
                      <line x1="130" y1="15" x2="130" y2="117" />
                      <line x1="195" y1="15" x2="195" y2="117" />
                    </g>
                    <g fill="#475569" fontSize="8.5" textAnchor="end" fontFamily="'Estedad Variable', 'Estedad', sans-serif">
                      {[34, 32, 30, 28, 26, 24, 22].map((sec, i) => (
                        <text key={sec} x="24" y={18 + i * 17}>{toPersianDigits(sec)}</text>
                      ))}
                    </g>
                    <g fill="#1E293B" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="'Estedad Variable', 'Estedad', sans-serif">
                      <text x="65" y="131">تکرار ۱</text>
                      <text x="130" y="131">تکرار ۲</text>
                      <text x="195" y="131">تکرار ۳</text>
                    </g>
                    {s1PointsA.length > 1 && (
                      <polyline fill="none" stroke="#1E293B" strokeWidth="2" points={s1PointsA.map((p) => `${p.x},${p.y}`).join(' ')} />
                    )}
                    {s1PointsA.map((p, i) => <circle key={`pa-${i}`} cx={p.x} cy={p.y} r="3.5" fill="#1E293B" />)}
                    {s1PointsB.length > 1 && (
                      <polyline fill="none" stroke="#D97706" strokeWidth="2" points={s1PointsB.map((p) => `${p.x},${p.y}`).join(' ')} />
                    )}
                    {s1PointsB.map((p, i) => <circle key={`pb-${i}`} cx={p.x} cy={p.y} r="3.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />)}
                  </svg>
                </div>
              </div>

              <div className="border-2 border-[#1E293B] rounded-lg p-2.5 bg-[#FAF9F6] text-[10.5px]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-extrabold text-[#1E293B]">نتیجه‌گیری و انتخاب روش موقت برای بار:</span>
                  <div className="flex items-center gap-4 font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <PrintBox checked={s1.selectedMethod === 'A'} /> روش A (معمول بار)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <PrintBox checked={s1.selectedMethod === 'B'} /> روش B (توزیع سوزنی WDT)
                    </span>
                  </div>
                </div>
                <div className="min-h-[38px] bg-white border border-slate-200 rounded p-2 text-[10px] leading-relaxed">
                  {s1.conclusionReason}
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>سه تکرار برای مشاهده نوسان کافی است نه نتیجه آماری قطعی؛ در شرایط ثابت، EY بالاتر و پراکندگی کمتر نشانه جریان یکنواخت‌تر است.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۱ از ۷</span>
            </footer>
          </article>
        </section>

        {/* ==================== SHEET 2 ==================== */}
        <section id="print-sheet-2" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۲ از ۷ — دیتاشیت ۲ {submissions[2] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-2')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-2.5">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه اول / فصل ۳: پروفایل و رفراکتومتری</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۲: آزمایش مقایسه پروفایل‌های عصاره‌گیری با رفراکتومتر
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">کد برگه</div>
                  <div className="text-sm font-black">DS-02</div>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2.5 text-[10px]">
                <div className="col-span-7 border border-slate-300 rounded-lg p-2.5 bg-slate-50/70 space-y-1.5">
                  <div className="font-extrabold text-[#1E293B]">۱. طراحی آزمون و متغیرهای ثابت</div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold text-slate-600">نوع مقایسه:</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.comparisonTypeSingleVar} /> تک‌متغیره</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.comparisonTypeTwoRecipes} /> دو رسپی کامل</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    <div><strong>قهوه:</strong> {s2.coffee}</div>
                    <div><strong>دوز ثابت:</strong> {s2.fixedDose}</div>
                    <div><strong>دمای هدف:</strong> {s2.targetTemp}</div>
                    <div><strong>بسکت/آسیاب:</strong> {s2.basketAndGrinder}</div>
                  </div>
                  <div className="pt-1 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
                    <span className="font-bold text-[#1E293B]">پروفایل مدرن:</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.modernProfileLever} /> اهرمی/کاهشی</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.modernProfileBlooming} /> شکوفه‌زدن</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.modernProfileTurbo} /> توربو</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.modernProfileRaoAllonge} /> آلونژه رائو</span>
                  </div>
                </div>

                <div className="col-span-5 bg-[#FEF9C3] border border-amber-300 rounded-lg p-2.5 text-[9.5px] space-y-1">
                  <div className="font-extrabold text-[#1E293B] text-[10.5px]">چک‌لیست پروتکل رفراکتومتری</div>
                  <div className="flex items-center gap-1.5"><PrintBox checked={s2.checklistZeroDistilled} /> صفر کردن با آب مقطر در دمای پایدار</div>
                  <div className="flex items-center gap-1.5"><PrintBox checked={s2.checklistWeighStir} /> وزن کردن کل شات و هم‌زدن کامل</div>
                  <div className="flex items-center gap-1.5">
                    <PrintBox checked={s2.checklistSyringeFilter} /> فیلتر سرنگی یکسان ({s2.syringeFilterMode === 'always' ? 'همیشه فیلتر' : s2.syringeFilterMode === 'never' ? 'هرگز فیلتر' : '—'})
                  </div>
                  <div className="flex items-center gap-1.5"><PrintBox checked={s2.checklistStableTemp} /> دمای پایدار نمونه و میانگین ۲–۳ خوانش</div>
                </div>
              </div>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '13%' }}>پروفایل / شات</th>
                    <th style={{ width: '8%' }}>کد کور</th>
                    <th style={{ width: '8%' }}>آسیاب</th>
                    <th style={{ width: '7%' }}>دوز</th>
                    <th style={{ width: '8%' }}>خروجی</th>
                    <th style={{ width: '8%' }}>نسبت</th>
                    <th style={{ width: '10%' }}>زمان/مکث</th>
                    <th style={{ width: '9%' }}>دبی</th>
                    <th style={{ width: '19%' }}>خوانش TDS و میانگین</th>
                    <th style={{ width: '10%' }}>EY (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {['پایه — شات ۱', 'مدرن — شات ۱', 'پایه — شات ۲', 'مدرن — شات ۲', 'شات تأییدی ★'].map((lbl, idx) => {
                    const row = s2.shots[idx];
                    return (
                      <tr key={lbl} className={idx === 4 ? 'bg-amber-50' : ''}>
                        <td className="font-bold">{lbl}</td>
                        <td className="text-center font-bold">{row.blindCode}</td>
                        <td className="text-center">{row.grindSetting}</td>
                        <td className="text-center">{row.dose}</td>
                        <td className="text-center">{row.yieldWeight}</td>
                        <td className="text-center" dir="ltr">{row.ratio}</td>
                        <td className="text-center">{row.timeAndPause}</td>
                        <td className="text-center">{row.flowRate}</td>
                        <td className="text-center">{row.tdsReadings}</td>
                        <td className="text-center font-bold">{row.ey}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '11%' }}>کد ۳ رقمی</th>
                    <th style={{ width: '21%' }}>غلظت ادراک‌شده</th>
                    <th style={{ width: '24%' }}>شدت طعم</th>
                    <th style={{ width: '24%' }}>تن‌واری و بافت</th>
                    <th style={{ width: '20%' }}>شفافیت و پس‌مزه</th>
                  </tr>
                </thead>
                <tbody>
                  {s2.blindTasting.map((row, idx) => (
                    <tr key={idx}>
                      <td className="text-center font-bold">{row.blindCode}</td>
                      <td>{row.perceivedStrength}</td>
                      <td>{row.flavorIntensity}</td>
                      <td>{row.bodyAndTexture}</td>
                      <td>{row.clarityAndAftertaste}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-2 border-[#1E293B] rounded-lg p-2.5 bg-[#FAF9F6] space-y-2 text-[10px]">
                <div className="font-extrabold text-[#1E293B]">۴. تحلیل داده، شات تأییدی و جمع‌بندی</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white border border-slate-200 rounded p-2 min-h-[44px]">
                    <div className="font-bold text-slate-600 mb-0.5">بررسی موارد ناسازگار:</div>
                    {s2.inconsistentDataNotes}
                  </div>
                  <div className="bg-white border border-slate-200 rounded p-2 min-h-[44px]">
                    <div className="font-bold text-slate-600 mb-0.5">تغییر شات تأییدی و نتیجه:</div>
                    {s2.confirmationChangeNotes}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-3 font-bold">
                    <span>انتخاب موقت:</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.selectedProfile === 'base'} /> پروفایل پایه</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s2.selectedProfile === 'modern'} /> پروفایل مدرن</span>
                  </div>
                  <div className="flex-1 text-left">
                    <strong>پرسش روز دوم: </strong>
                    {s2.day2Question}
                  </div>
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>EY میانگین کل کیک است و تضمین طعم نیست؛ داور نهایی فنجان است.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۲ از ۷</span>
            </footer>
          </article>
        </section>

        {/* ==================== SHEET 3 ==================== */}
        <section id="print-sheet-3" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۳ از ۷ — دیتاشیت ۳ {submissions[3] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-3')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-3.5">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه دوم / فصل ۵: آب و تأثیر آن بر کیفیت اسپرسو</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۳: ارزیابی آب ورودی دستگاه و مقایسه حسی دو آب با TDS یکسان
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">کد برگه</div>
                  <div className="text-sm font-black">DS-03</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border border-slate-300 rounded-lg p-2.5 bg-slate-50/70 text-[10.5px]">
                <div><strong>تاریخ پایش: </strong>{s3.monitoringDate}</div>
                <div><strong>آخرین تعویض فیلتر: </strong>{s3.lastFilterChange}</div>
                <div><strong>مدل دستگاه: </strong>{s3.machineModel}</div>
              </div>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '20%' }}>پارامتر</th>
                    <th style={{ width: '12%' }}>عدد شما (ppm)</th>
                    <th style={{ width: '15%' }}>بازه مرجع</th>
                    <th style={{ width: '20%' }}>نمای بازه (۰ تا ۱۵۰)</th>
                    <th style={{ width: '20%' }}>کاربرد</th>
                    <th style={{ width: '13%' }}>تطابق</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { k: 'tds' as const, t: 'مواد محلول (TDS)', r: '۹۰ تا ۱۵۰', u: 'مقدار تقریبی املاح', l: '60%', w: '40%', c: '#1E293B' },
                    { k: 'totalHardness' as const, t: 'سختی کل (CaCO₃)', r: '۷۰ تا ۱۰۰', u: 'احتمال رسوب کنار قلیائیت', l: '46.6%', w: '20%', c: '#1E293B' },
                    { k: 'alkalinity' as const, t: 'قلیائیت (CaCO₃)', r: '۴۰ تا ۸۰', u: 'ظرفیت بافری و اسیدیته', l: '26.6%', w: '26.7%', c: '#FACC15' },
                    { k: 'chloride' as const, t: 'کلرید (Cl⁻)', r: 'تا ۳۰', u: 'خطر خوردگی دستگاه', l: '0%', w: '20%', c: '#D97706' },
                    { k: 'freeChlorine' as const, t: 'کلر آزاد', r: '۰ (عدم حضور)', u: 'طعم و بوی نامطلوب' },
                  ].map((p) => (
                    <tr key={p.k}>
                      <td className="font-bold text-[#1E293B]">{p.t}</td>
                      <td className="text-center font-bold">{s3.params[p.k].measured}</td>
                      <td className="text-center font-semibold">{p.r}</td>
                      <td className="px-2">
                        {p.w ? (
                          <div className="w-full h-3 bg-slate-200 rounded relative overflow-hidden" dir="ltr">
                            <div className="absolute top-0 bottom-0 rounded" style={{ left: p.l, width: p.w, backgroundColor: p.c }} />
                          </div>
                        ) : (
                          <span className="text-[9px] text-slate-500">باید کاملاً حذف شده باشد</span>
                        )}
                      </td>
                      <td className="text-[9.5px]">{p.u}</td>
                      <td className="text-center text-[9.5px]">
                        <span className="inline-flex items-center gap-1 ml-1.5"><PrintBox checked={s3.params[p.k].compliant === 'yes'} /> بله</span>
                        <span className="inline-flex items-center gap-1"><PrintBox checked={s3.params[p.k].compliant === 'no'} /> خیر</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="text-[10.5px] border-b border-dashed border-slate-400 pb-1">
                <strong className="text-[#1E293B]">اقدام اصلاحی مورد نیاز: </strong>
                {s3.correctiveAction}
              </div>

              <div className="border-2 border-[#1E293B] rounded-xl p-3.5 bg-[#FAF9F6] space-y-3">
                <h3 className="text-xs font-extrabold text-[#1E293B]">
                  بخش ۲: آزمون مقایسه حسی دو آب (TDS مشابه، قلیائیت متفاوت)
                </h3>
                <div className="grid grid-cols-2 gap-3.5 text-[10px]">
                  {[
                    { title: 'نمونه آب اول', sample: s3.water1 },
                    { title: 'نمونه آب دوم', sample: s3.water2 },
                  ].map(({ title, sample }) => (
                    <div key={title} className="bg-white border border-slate-300 rounded-lg p-3 space-y-2">
                      <div className="flex justify-between border-b border-slate-200 pb-1">
                        <span className="font-extrabold text-[#1E293B]">{title}</span>
                        <span>کد کور: <strong>{sample.blindCode}</strong></span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-slate-50 p-1.5 rounded border border-slate-200">
                          <div className="text-[9px] text-slate-500">TDS</div>
                          <div className="font-bold">{sample.tds}</div>
                        </div>
                        <div className="bg-slate-50 p-1.5 rounded border border-slate-200">
                          <div className="text-[9px] text-slate-500">سختی کل</div>
                          <div className="font-bold">{sample.totalHardness}</div>
                        </div>
                        <div className="bg-amber-50 p-1.5 rounded border border-amber-300">
                          <div className="text-[9px] text-amber-800 font-bold">قلیائیت</div>
                          <div className="font-bold">{sample.alkalinity}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 text-[10px]">
                  <div className="bg-white border border-slate-200 rounded p-2.5 min-h-[54px]">
                    <div className="font-bold text-[#1E293B] mb-1">فرضیه حسی (پیش از چشیدن):</div>
                    {s3.sensoryHypothesis}
                  </div>
                  <div className="bg-white border border-slate-200 rounded p-2.5 min-h-[68px]">
                    <div className="font-bold text-[#1E293B] mb-1">نتیجه چشیدن کور و تطبیق با فرضیه:</div>
                    {s3.blindResultComparison}
                  </div>
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>اسلایدهای ۳۹ تا ۴۱ — سختی و قلیائیت بر حسب ppm CaCO₃ ثبت می‌شوند.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۳ از ۷</span>
            </footer>
          </article>
        </section>

        {/* ==================== SHEET 4 ==================== */}
        <section id="print-sheet-4" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۴ از ۷ — دیتاشیت ۴ {submissions[4] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-4')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-2.5">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه دوم / فصل ۶: ارزیابی حسی تخصصی اسپرسو</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۴: فرم ارزیابی حسی کور دو اسپرسو (چارچوب CVA)
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">کد برگه</div>
                  <div className="text-sm font-black">DS-04</div>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 border border-slate-300 rounded-lg p-2 bg-slate-50/70 text-[10.5px]">
                <div className="col-span-4"><strong>نام ارزیاب: </strong>{s4.evaluatorName}</div>
                <div className="col-span-3"><strong>تاریخ: </strong>{s4.date}</div>
                <div className="col-span-5"><strong>هدف منو: </strong>{s4.menuTarget}</div>
              </div>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '26%' }}>مرحله و ویژگی حسی</th>
                    <th style={{ width: '37%' }}>نمونه اول — کد: {s4.sample1.code || '---'}</th>
                    <th style={{ width: '37%' }}>نمونه دوم — کد: {s4.sample2.code || '---'}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold bg-slate-50">۱. عطر و بو</td>
                    <td>۱) {s4.sample1.aroma1}<br />۲) {s4.sample1.aroma2}</td>
                    <td>۱) {s4.sample2.aroma1}<br />۲) {s4.sample2.aroma2}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۲. اسیدیته (۰–۱۵)</td>
                    <td><strong>{s4.sample1.acidityIntensity || '—'} / ۱۵</strong> · {s4.sample1.acidityDesc}</td>
                    <td><strong>{s4.sample2.acidityIntensity || '—'} / ۱۵</strong> · {s4.sample2.acidityDesc}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۳. شیرینی (۰–۱۵)</td>
                    <td><strong>{s4.sample1.sweetnessIntensity || '—'} / ۱۵</strong> · {s4.sample1.sweetnessDesc}</td>
                    <td><strong>{s4.sample2.sweetnessIntensity || '—'} / ۱۵</strong> · {s4.sample2.sweetnessDesc}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۴. تلخی (۰–۱۵)</td>
                    <td><strong>{s4.sample1.bitternessIntensity || '—'} / ۱۵</strong> · {s4.sample1.bitternessDesc}</td>
                    <td><strong>{s4.sample2.bitternessIntensity || '—'} / ۱۵</strong> · {s4.sample2.bitternessDesc}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۵. تن‌واری (۰–۱۵)</td>
                    <td><strong>{s4.sample1.bodyIntensity || '—'} / ۱۵</strong> · {s4.sample1.bodyDesc}</td>
                    <td><strong>{s4.sample2.bodyIntensity || '—'} / ۱۵</strong> · {s4.sample2.bodyDesc}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۶. کیفیت سطح و گسی</td>
                    <td>بافت: {s4.sample1.textureDesc}<br />گسی: {s4.sample1.astringencyDesc}</td>
                    <td>بافت: {s4.sample2.textureDesc}<br />گسی: {s4.sample2.astringencyDesc}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۷. پس‌مزه و بازدم بینی</td>
                    <td>{s4.sample1.aftertasteDesc}</td>
                    <td>{s4.sample2.aftertasteDesc}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-slate-50">۸. چشیدن دوم (خنک‌تر)</td>
                    <td>{s4.sample1.secondTasteCool}</td>
                    <td>{s4.sample2.secondTasteCool}</td>
                  </tr>
                </tbody>
              </table>

              <div className="border-2 border-[#FACC15] rounded-xl p-3 bg-amber-50/40 space-y-2 text-[10px]">
                <div className="font-extrabold text-[#1E293B]">بخش ب: قضاوت درباره کیفیت و انتخاب برای منو</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white border border-slate-200 rounded p-2 min-h-[48px]">
                    <div className="font-bold text-slate-600 mb-0.5">ارزیابی کیفیت نمونه اول:</div>
                    {s4.sample1.menuQualityAssessment}
                  </div>
                  <div className="bg-white border border-slate-200 rounded p-2 min-h-[48px]">
                    <div className="font-bold text-slate-600 mb-0.5">ارزیابی کیفیت نمونه دوم:</div>
                    {s4.sample2.menuQualityAssessment}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3 font-bold">
                    <span>نمونه مناسب‌تر:</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s4.betterForMenu === '1'} /> نمونه اول</span>
                    <span className="inline-flex items-center gap-1"><PrintBox checked={s4.betterForMenu === '2'} /> نمونه دوم</span>
                  </div>
                  <div className="flex-1"><strong>دلیل انتخاب: </strong>{s4.selectionReason}</div>
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>این فرم در چارچوب تفکیک توصیف/قضاوت CVA تنظیم شده است.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۴ از ۷</span>
            </footer>
          </article>
        </section>

        {/* ==================== SHEET 5 ==================== */}
        <section id="print-sheet-5" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۵ از ۷ — دیتاشیت ۵ {submissions[5] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-5')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-3">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه دوم / فصل ۷: تشریح شات و عیب‌یابی حسی</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۵: آزمون مثلثی (Triangulation) و فرم عیب‌یابی خارج از رسپی
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">کد برگه</div>
                  <div className="text-sm font-black">DS-05</div>
                </div>
              </div>

              <div className="border border-slate-300 rounded-xl p-3 bg-slate-50/50 space-y-2.5 text-[10px]">
                <div className="flex justify-between font-bold text-[#1E293B]">
                  <span>بخش ۱: آزمون مثلثی برای تشخیص تفاوت</span>
                  <span>ارزیاب: {s5.evaluatorName} · تاریخ: {s5.date}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { title: 'راند اول آزمون', r: s5.round1 },
                    { title: 'راند دوم آزمون', r: s5.round2 },
                  ].map(({ title, r }) => (
                    <div key={title} className="bg-white border border-slate-300 rounded-lg p-2.5 space-y-2">
                      <div className="flex justify-between border-b border-slate-200 pb-1">
                        <span className="font-extrabold text-[#1E293B]">{title}</span>
                        <div className="flex gap-2">
                          <span className="inline-flex items-center gap-1"><PrintBox checked={r.result === 'correct'} /> صحیح</span>
                          <span className="inline-flex items-center gap-1"><PrintBox checked={r.result === 'incorrect'} /> نادرست</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center" dir="ltr">
                        {[
                          { lbl: 'چپ (۱)', code: r.codeLeft, key: 'left' },
                          { lbl: 'وسط (۲)', code: r.codeMid, key: 'mid' },
                          { lbl: 'راست (۳)', code: r.codeRight, key: 'right' },
                        ].map((cup) => (
                          <div key={cup.key} className="border border-slate-200 rounded p-1.5 bg-slate-50">
                            <div className="text-[8.5px] text-slate-500">{cup.lbl}</div>
                            <div className="font-black text-[#1E293B] text-xs">{cup.code || '—'}</div>
                            <div className="text-[8.5px] mt-0.5 inline-flex items-center gap-1" dir="rtl">
                              <PrintBox checked={r.oddCup === cup.key} /> متفاوت
                            </div>
                          </div>
                        ))}
                      </div>
                      <div><strong>نشانه حسی تفاوت: </strong>{r.sensoryCue}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <strong>مقایسه ترجیحی پس از بازگشایی کدها: </strong>
                  {s5.postTestPreference}
                </div>
              </div>

              <div className="border-2 border-[#1E293B] rounded-xl p-3 bg-white space-y-2.5 text-[10px]">
                <div className="font-extrabold text-[#1E293B]">
                  بخش ۲: چک‌لیست و گزارش عیب‌یابی علت‌های خارج از رسپی
                </div>
                <table className="ds-table">
                  <thead>
                    <tr>
                      <th style={{ width: '20%' }}>محل احتمالی ایراد</th>
                      <th style={{ width: '36%' }}>نشانه کلیدی</th>
                      <th style={{ width: '44%' }}>اقدام بررسی و نتیجه مشاهده‌شده</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="font-bold"><span className="inline-flex items-center gap-1.5"><PrintBox checked={s5.troubleEquipmentChecked} /> تجهیزات</span></td>
                      <td className="text-[9.5px]">طعم کهنه یا سوخته فقط در یک گروپ</td>
                      <td>{s5.troubleEquipmentNotes}</td>
                    </tr>
                    <tr>
                      <td className="font-bold"><span className="inline-flex items-center gap-1.5"><PrintBox checked={s5.troubleWaterChecked} /> آب</span></td>
                      <td className="text-[9.5px]">چند قهوه هم‌زمان تخت شده‌اند</td>
                      <td>{s5.troubleWaterNotes}</td>
                    </tr>
                    <tr>
                      <td className="font-bold"><span className="inline-flex items-center gap-1.5"><PrintBox checked={s5.troubleBeanChecked} /> دانه و برشته‌کاری</span></td>
                      <td className="text-[9.5px]">تداوم ایراد در دم‌آوری مستقل</td>
                      <td>{s5.troubleBeanNotes}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="bg-[#FAF9F6] border border-slate-300 rounded-lg p-2.5 space-y-1.5">
                  <div className="font-extrabold text-[#1E293B]">فرم رسمی ثبت گزارش ایراد</div>
                  <div className="grid grid-cols-3 gap-2">
                    <div><strong>نمونه مرجع: </strong>{s5.reportRefSample}</div>
                    <div><strong>تاریخ محموله: </strong>{s5.reportBatchDate}</div>
                    <div><strong>شرایط آزمون: </strong>{s5.reportTestConditions}</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded p-2 min-h-[44px]">
                    <strong>توصیف حسی ایراد: </strong>{s5.reportSensoryDescription}
                  </div>
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>اسلایدهای ۴۹ تا ۵۱ — نمونه مرجع، تاریخ محموله، شرایط آزمون و توصیف حسی را کنار هم ثبت کنید.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۵ از ۷</span>
            </footer>
          </article>
        </section>

        {/* ==================== SHEET 6 ==================== */}
        <section id="print-sheet-6" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۶ از ۷ — دیتاشیت ۶ {submissions[6] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-6')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-2.5">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه دوم / فصل ۸: کالیبراسیون حرفه‌ای اسپرسو</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۶: برگه کالیبراسیون صبح‌گاهی و دامنه پذیرش رسپی (Tolerance)
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">کد برگه</div>
                  <div className="text-sm font-black">DS-06</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 border border-slate-300 rounded-lg p-2 bg-slate-50/70 text-[10px]">
                <div><strong>باریستا: </strong>{s6.baristaName}</div>
                <div><strong>تاریخ/شیفت: </strong>{s6.dateAndShift}</div>
                <div><strong>قهوه: </strong>{s6.coffee}</div>
                <div><strong>آسیاب/گروپ: </strong>{s6.grinderAndGroup}</div>
              </div>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '24%' }}>متغیر رسپی</th>
                    <th style={{ width: '18%' }}>مرجع دیروز</th>
                    <th style={{ width: '18%' }}>هدف امروز</th>
                    <th style={{ width: '22%' }}>دامنه پذیرش</th>
                    <th style={{ width: '18%' }}>بازه کلاس</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">درجه آسیاب</td>
                    <td className="text-center">{s6.grind.yesterdayRef}</td>
                    <td className="text-center">{s6.grind.todayTarget}</td>
                    <td className="text-center">{s6.grind.toleranceRange}</td>
                    <td className="text-center text-[9px] text-slate-500">ثابت در شرایط پایدار</td>
                  </tr>
                  <tr>
                    <td className="font-bold">دوز خشک (g)</td>
                    <td className="text-center">{s6.dose.yesterdayRef}</td>
                    <td className="text-center">{s6.dose.todayTarget}</td>
                    <td className="text-center">{s6.dose.toleranceRange}</td>
                    <td className="text-center text-[9px]">۱۷٫۸ — ۱۸ — ۱۸٫۲</td>
                  </tr>
                  <tr>
                    <td className="font-bold">وزن خروجی (g)</td>
                    <td className="text-center">{s6.yieldWeight.yesterdayRef}</td>
                    <td className="text-center">{s6.yieldWeight.todayTarget}</td>
                    <td className="text-center">{s6.yieldWeight.toleranceRange}</td>
                    <td className="text-center text-[9px]">۳۹ — ۴۰ — ۴۱</td>
                  </tr>
                  <tr>
                    <td className="font-bold">زمان (s)</td>
                    <td className="text-center">{s6.time.yesterdayRef}</td>
                    <td className="text-center">{s6.time.todayTarget}</td>
                    <td className="text-center">{s6.time.toleranceRange}</td>
                    <td className="text-center text-[9px]">۲۵ — ۲۸ — ۳۱</td>
                  </tr>
                  <tr className="bg-amber-50/70">
                    <td className="font-bold">هدف حسی منو</td>
                    <td colSpan={4}>{s6.menuSensoryTarget}</td>
                  </tr>
                </tbody>
              </table>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '13%' }}>مرحله</th>
                    <th style={{ width: '8%' }}>آسیاب</th>
                    <th style={{ width: '7%' }}>دوز</th>
                    <th style={{ width: '8%' }}>خروجی</th>
                    <th style={{ width: '7%' }}>زمان</th>
                    <th style={{ width: '28%' }}>مشاهده جریان و توصیف حسی</th>
                    <th style={{ width: '29%' }}>تک‌تغییر بعدی و نتیجه مورد انتظار</th>
                  </tr>
                </thead>
                <tbody>
                  {['شات ۱ (مرجع)', 'شات ۲ (اصلاح ۱)', 'شات ۳ (اصلاح ۲)', 'شات ۴ (اصلاح ۳)'].map((lbl, idx) => {
                    const row = s6.shots[idx];
                    return (
                      <tr key={lbl} style={{ height: '38px' }}>
                        <td className="font-bold">{lbl}</td>
                        <td className="text-center">{row.grindSetting}</td>
                        <td className="text-center">{row.dose}</td>
                        <td className="text-center">{row.yieldWeight}</td>
                        <td className="text-center">{row.time}</td>
                        <td>{row.observation}</td>
                        <td>{row.nextChangeAndExpected}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-amber-50" style={{ height: '38px' }}>
                    <td className="font-extrabold">شات تأیید ★</td>
                    <td className="text-center font-bold">{s6.confirmShot.grindSetting}</td>
                    <td className="text-center font-bold">{s6.confirmShot.dose}</td>
                    <td className="text-center font-bold">{s6.confirmShot.yieldWeight}</td>
                    <td className="text-center font-bold">{s6.confirmShot.time}</td>
                    <td>{s6.confirmShot.observation}</td>
                    <td className="text-center font-bold">
                      تأیید شد؟{' '}
                      <span className="inline-flex items-center gap-1 ml-2"><PrintBox checked={s6.confirmShot.confirmed === 'yes'} /> بله</span>
                      <span className="inline-flex items-center gap-1"><PrintBox checked={s6.confirmShot.confirmed === 'no'} /> خیر</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="border-2 border-[#1E293B] rounded-lg p-2.5 bg-[#FAF9F6] text-[10px]">
                <div className="flex justify-between mb-1">
                  <span className="font-extrabold text-[#1E293B]">یادداشت تحویل به تیم بار:</span>
                  <span className="text-[9px] text-slate-500">امضا / تأیید سرپرست بار: ........................</span>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2 min-h-[38px]">
                  {s6.teamHandoffNotes}
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>اسلایدهای ۵۲ تا ۵۴ و ۳۳ — تنظیم صبح‌گاهی را همیشه با طعم هدف و مرجع دیروز آغاز کنید.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۶ از ۷</span>
            </footer>
          </article>
        </section>

        {/* ==================== SHEET 7 ==================== */}
        <section id="print-sheet-7" className="a4-sheet-container">
          <div className="no-print flex justify-between items-center mb-1.5 px-1">
            <span className="text-xs font-bold text-slate-700">
              صفحه ۷ از ۷ — دیتاشیت ۷ {submissions[7] ? '(ثبت‌شده)' : '(خام)'}
            </span>
            <button
              type="button"
              onClick={() => printSingle('print-sheet-7')}
              className="text-xs font-bold text-[#1E293B] bg-white hover:bg-[#FEF9C3] border border-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              چاپ فقط همین برگه (A4)
            </button>
          </div>
          <article className="a4-sheet">
            <div className="flex flex-col gap-3">
              <div className="bg-[#1E293B] text-white rounded-xl px-4 py-3 flex items-center justify-between border-b-4 border-[#FACC15]">
                <div>
                  <div className="flex items-center gap-2 text-[10px] text-[#FACC15] font-semibold mb-0.5">
                    <span>{headerLabel}</span>
                    <span>•</span>
                    <span>جلسه دوم / فصل ۸: ارزیابی عملی پایانی</span>
                  </div>
                  <h2 className="text-base font-extrabold">
                    دیتاشیت ۷: چالش کالیبراسیون در پنج شات (ارزیابی گروهی)
                  </h2>
                </div>
                <div className="bg-[#FACC15] text-[#131C2E] rounded-lg px-2.5 py-1.5 text-center leading-tight shrink-0 mr-2">
                  <div className="text-[9px] font-bold">سقف شات</div>
                  <div className="text-sm font-black">۵ شات</div>
                </div>
              </div>

              <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50/70 grid grid-cols-12 gap-2 text-[10.5px]">
                <div className="col-span-6"><strong>اعضای گروه: </strong>{s7.groupMembers}</div>
                <div className="col-span-3"><strong>ایستگاه: </strong>{s7.stationAndGroup}</div>
                <div className="col-span-3"><strong>تاریخ: </strong>{s7.date}</div>
                <div className="col-span-12 pt-1 border-t border-slate-200">
                  <strong>هدف حسی تعیین‌شده: </strong>{s7.sensoryTarget}
                </div>
              </div>

              <table className="ds-table">
                <thead>
                  <tr>
                    <th style={{ width: '13%' }}>شات و فاز</th>
                    <th style={{ width: '28%' }}>تغییر (فقط ۱ مورد) و پیش‌بینی</th>
                    <th style={{ width: '8%' }}>آسیاب</th>
                    <th style={{ width: '7%' }}>دوز</th>
                    <th style={{ width: '8%' }}>خروجی</th>
                    <th style={{ width: '7%' }}>زمان</th>
                    <th style={{ width: '29%' }}>مشاهده جریان و حسی / ایراد</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { lbl: 'شات ۱ (تشخیص)', fixed: 'اجرای تنظیم اولیه تحویل‌گرفته‌شده' },
                    { lbl: 'شات ۲ (اصلاح ۱)' },
                    { lbl: 'شات ۳ (اصلاح ۲)' },
                    { lbl: 'شات ۴ (تکرار ۱)', fixed: 'اجرای رسپی منتخب بدون تغییر' },
                    { lbl: 'شات ۵ (تکرار ۲)', fixed: 'اجرای مجدد رسپی منتخب بدون تغییر' },
                  ].map((meta, idx) => {
                    const row = s7.shots[idx];
                    return (
                      <tr key={meta.lbl} style={{ height: '46px' }}>
                        <td className="font-bold text-center">{meta.lbl}</td>
                        <td>
                          {meta.fixed ? (
                            <span className="text-[9.5px] text-slate-600">{meta.fixed}</span>
                          ) : (
                            <div className="text-[9.5px]">
                              <div><strong>تغییر: </strong>{row.changeDesc}</div>
                              <div><strong>پیش‌بینی: </strong>{row.predictionDesc}</div>
                            </div>
                          )}
                        </td>
                        <td className="text-center">{row.grindSetting}</td>
                        <td className="text-center">{row.dose}</td>
                        <td className="text-center">{row.yieldWeight}</td>
                        <td className="text-center">{row.time}</td>
                        <td>{row.observation}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="border-2 border-[#1E293B] rounded-xl p-3 bg-[#FAF9F6] space-y-2.5 text-[10px]">
                <div className="font-extrabold text-[#1E293B] border-b border-slate-300 pb-1">
                  خروجی نهایی گروه (الزامی برای ارزیابی مدرس)
                </div>
                <div className="grid grid-cols-6 gap-2 text-center">
                  {[
                    { l: 'آسیاب', v: s7.finalRecipe.grindSetting },
                    { l: 'دوز (g)', v: s7.finalRecipe.dose },
                    { l: 'خروجی (g)', v: s7.finalRecipe.yieldWeight },
                    { l: 'نسبت', v: s7.finalRecipe.brewRatio },
                    { l: 'زمان (s)', v: s7.finalRecipe.time },
                    { l: 'دما (°C)', v: s7.finalRecipe.temp },
                  ].map((item) => (
                    <div key={item.l} className="bg-white border border-slate-300 rounded-lg p-1.5">
                      <div className="text-[9px] text-slate-500">{item.l}</div>
                      <div className="font-black text-[#1E293B] text-xs mt-0.5">{item.v || '—'}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-12 gap-3 items-stretch">
                  <div className="col-span-8 space-y-1.5">
                    <div className="font-bold text-[#1E293B]">دو مشاهده حسی کلیدی از شات تأییدشده:</div>
                    <div className="bg-white border border-slate-200 rounded px-2.5 py-1.5">
                      <strong>۱) </strong>{s7.observation1}
                    </div>
                    <div className="bg-white border border-slate-200 rounded px-2.5 py-1.5">
                      <strong>۲) </strong>{s7.observation2}
                    </div>
                  </div>
                  <div className="col-span-4 bg-[#1E293B] text-white rounded-xl p-2.5 flex flex-col justify-between text-center border-2 border-[#FACC15]">
                    <div className="text-[10px] font-bold text-[#FACC15]">وزن کل دورریز قهوه</div>
                    <div className="text-xl font-black text-white">
                      {s7.totalCoffeeWasteGrams || '---'} <span className="text-xs text-[#FACC15]">گرم</span>
                    </div>
                    <div className="text-[8.5px] text-slate-300">شامل پرژ آسیاب + کل شات‌های تنظیم</div>
                  </div>
                </div>
              </div>
            </div>
            <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>اسلاید ۵۵ — ارزیابی بر اساس دقت تشخیص، تغییر تک‌متغیره، تکرارپذیری شات‌های ۴ و ۵ و مدیریت دورریز.</span>
              <span className="font-bold text-[#1E293B]">صفحه ۷ از ۷</span>
            </footer>
          </article>
        </section>
      </div>
    </div>
  );
}
