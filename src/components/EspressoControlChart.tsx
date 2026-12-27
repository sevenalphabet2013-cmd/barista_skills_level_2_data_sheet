import React, { useId, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Crosshair,
} from 'lucide-react';
import { toPersianDigits } from '../utils/baristaMath';
import {
  BREW_RATIO_LINES,
  CHART_BOUNDS,
  TYPICAL_ESPRESSO_ZONE,
  computeRatioRayGeometry,
  createClassroomDemoShots,
  evaluateEspressoShot,
  formatFaDecimal,
  mapEyToSvgX,
  mapTdsToSvgY,
  type PlottedShot,
} from '../utils/controlChartMath';

const EY_TICKS = [14, 16, 18, 20, 22, 24];
const TDS_TICKS = [6, 8, 10, 12, 14, 16];

export const EspressoControlChart: React.FC = () => {
  const doseId = useId();
  const beverageId = useId();
  const tdsId = useId();
  const labelId = useId();

  const [doseInput, setDoseInput] = useState('20');
  const [beverageInput, setBeverageInput] = useState('40');
  const [tdsInput, setTdsInput] = useState('9.8');
  const [shotLabel, setShotLabel] = useState('');
  const [pinnedShots, setPinnedShots] = useState<PlottedShot[]>([]);
  const [showPathArrows, setShowPathArrows] = useState(true);

  const liveShot = useMemo(
    () => evaluateEspressoShot(doseInput, beverageInput, tdsInput),
    [doseInput, beverageInput, tdsInput],
  );

  const liveRatioRay = useMemo(
    () => (liveShot ? computeRatioRayGeometry(liveShot.ratio) : null),
    [liveShot],
  );

  const zoneBox = useMemo(() => {
    const x1 = mapEyToSvgX(TYPICAL_ESPRESSO_ZONE.eyMin);
    const x2 = mapEyToSvgX(TYPICAL_ESPRESSO_ZONE.eyMax);
    const yTop = mapTdsToSvgY(TYPICAL_ESPRESSO_ZONE.tdsMax);
    const yBottom = mapTdsToSvgY(TYPICAL_ESPRESSO_ZONE.tdsMin);
    return {
      x: x1,
      y: yTop,
      width: x2 - x1,
      height: yBottom - yTop,
    };
  }, []);

  const handlePinShot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveShot) return;
    const nextNumber = pinnedShots.length + 1;
    const customLabel =
      shotLabel.trim() || `شات ${toPersianDigits(nextNumber)} (${liveShot.ratioLabel})`;
    const newShot: PlottedShot = {
      ...liveShot,
      id: `shot-${Date.now()}-${nextNumber}`,
      label: customLabel,
    };
    setPinnedShots((prev) => [...prev, newShot]);
    setShotLabel('');
  };

  const handleLoadDemo = () => {
    const demo = createClassroomDemoShots();
    setPinnedShots(demo);
    setDoseInput('20');
    setBeverageInput('40');
    setTdsInput('9.65');
    setShotLabel('');
  };

  const handleClearPinned = () => {
    setPinnedShots([]);
  };

  const handleRemoveShot = (id: string) => {
    setPinnedShots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSelectShot = (shot: PlottedShot) => {
    setDoseInput(String(shot.dose));
    setBeverageInput(String(shot.beverage));
    setTdsInput(String(shot.tds));
  };

  // Compute smart non-overlapping callout placement matching the reference chart
  const calloutPositions = useMemo(() => {
    const boxW = 132;
    const boxH = 38;
    const placed: Array<{ x: number; y: number }> = [];

    return pinnedShots.map((shot) => {
      // Reference-inspired placement:
      // Upper-left (ristretto): below the dot
      // Mid-zone (espresso): to the right of the dot
      // Lower-right (lungo): to the right/below the dot
      let rawX = shot.svgX + 16;
      let rawY = shot.svgY - boxH / 2;

      if (shot.ey < 17) {
        rawX = shot.svgX - 18;
        rawY = shot.svgY + 18;
      } else if (shot.tds < 8) {
        rawX = shot.svgX + 16;
        rawY = shot.svgY + 8;
      }

      let x = Math.max(
        CHART_BOUNDS.plotLeft + 8,
        Math.min(CHART_BOUNDS.plotRight - boxW - 6, rawX),
      );
      let y = Math.max(
        CHART_BOUNDS.plotTop + 8,
        Math.min(CHART_BOUNDS.plotBottom - boxH - 8, rawY),
      );

      // Iteratively nudge vertically if overlapping an already-placed callout box
      for (let attempt = 0; attempt < 6; attempt++) {
        const collides = placed.some(
          (p) =>
            Math.abs(p.x - x) < boxW + 6 &&
            Math.abs(p.y - y) < boxH + 6,
        );
        if (!collides) break;
        y =
          y + boxH + 10 <= CHART_BOUNDS.plotBottom - boxH - 8
            ? y + boxH + 10
            : Math.max(CHART_BOUNDS.plotTop + 8, y - (boxH + 10));
      }

      const pos = { x, y };
      placed.push(pos);
      return pos;
    });
  }, [pinnedShots]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-6">
      {/* Section Header */}
      <div className="bg-[#1E293B] text-white rounded-2xl p-5 sm:p-6 shadow-md border-b-4 border-[#FACC15] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] sm:text-xs font-bold text-[#FACC15]">
            ابزار محاسبه و تحلیل عصاره‌گیری · دوره باریستا سطح ۲
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            کنترل چارت اسپرسو (Espresso Brewing Control Chart)
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            دوز قهوه، وزن نوشیدنی و درصد غلظت (TDS) را وارد کنید تا بازده عصاره‌گیری (EY) به‌صورت
            خودکار محاسبه شده و جایگاه دقیق نوشیدنی روی نمودار و نسبت‌های دم‌آوری مشخص شود.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLoadDemo}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-yellow-300 text-[#1E293B] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            نمونه کلاسی (۱:۱ تا ۱:۳)
          </button>
          {pinnedShots.length > 0 && (
            <button
              type="button"
              onClick={handleClearPinned}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              پاک‌کردن نقاط
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Calculator + Interactive SVG Control Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Right Column: Inputs & Automatic Calculation */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#1E293B]">
                ورود داده‌های شات اسپرسو
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                محاسبه آنی EY و نمایش زنده روی نمودار
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-500 tabular-nums-fa" dir="ltr">
              EY = (TDS × Yield) ÷ Dose
            </span>
          </div>

          <form onSubmit={handlePinShot} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={doseId}
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  دوز قهوه (گرم)
                </label>
                <input
                  id={doseId}
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={doseInput}
                  onChange={(e) => setDoseInput(e.target.value)}
                  placeholder="20"
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1E293B] focus:outline-none text-base font-bold text-[#1E293B] text-center tabular-nums-fa transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor={beverageId}
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  وزن نوشیدنی / خروجی (گرم)
                </label>
                <input
                  id={beverageId}
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={beverageInput}
                  onChange={(e) => setBeverageInput(e.target.value)}
                  placeholder="40"
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1E293B] focus:outline-none text-base font-bold text-[#1E293B] text-center tabular-nums-fa transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={tdsId}
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  غلظت / TDS (%)
                </label>
                <input
                  id={tdsId}
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={tdsInput}
                  onChange={(e) => setTdsInput(e.target.value)}
                  placeholder="9.8"
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border-2 border-amber-400/80 bg-amber-50/40 focus:bg-white focus:border-[#D97706] focus:outline-none text-base font-extrabold text-[#1E293B] text-center tabular-nums-fa transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor={labelId}
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  نام یا برچسب شات (اختیاری)
                </label>
                <input
                  id={labelId}
                  type="text"
                  value={shotLabel}
                  onChange={(e) => setShotLabel(e.target.value)}
                  placeholder="مثلاً شات ۱ یا اتیوپی"
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1E293B] focus:outline-none text-sm font-medium text-[#1E293B] transition-colors"
                />
              </div>
            </div>

            {/* Live Automatic Readout */}
            {liveShot ? (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-[#1E293B] text-white p-3 text-center">
                    <div className="text-[11px] text-slate-300 font-medium">
                      بازده عصاره‌گیری (EY)
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold text-[#FACC15] mt-1">
                      {formatFaDecimal(liveShot.ey)}٪
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
                    <div className="text-[11px] text-slate-500 font-medium">نسبت دم‌آوری</div>
                    <div
                      className="text-lg sm:text-xl font-extrabold text-[#1E293B] mt-1"
                      dir="ltr"
                    >
                      {liveShot.ratioLabel}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
                    <div className="text-[11px] text-slate-500 font-medium">غلظت (TDS)</div>
                    <div className="text-lg sm:text-xl font-extrabold text-[#D97706] mt-1">
                      {formatFaDecimal(liveShot.tds)}٪
                    </div>
                  </div>
                </div>

                {/* Zone Diagnosis Box */}
                <div
                  className={`rounded-xl p-3.5 border text-xs leading-relaxed ${
                    liveShot.inTypicalZone
                      ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50/80 border-amber-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-extrabold inline-flex items-center gap-1.5 text-sm">
                      {liveShot.inTypicalZone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      {liveShot.zoneTitleFa}
                    </span>
                    <span className="text-[11px] font-bold text-slate-600 shrink-0">
                      {liveShot.styleLabelFa}
                    </span>
                  </div>
                  <p className="text-slate-700">{liveShot.guidanceFa}</p>
                  {liveShot.isOutOfBounds && (
                    <p className="mt-1.5 text-[11px] font-bold text-amber-800">
                      توجه: این نقطه خارج از بازه نمایش نمودار (EY ۱۴–۲۵٪ و TDS ۴٫۵–۱۷٪) است و روی
                      مرز نمودار نشان داده شده است.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#FACC15]" />
                  ثبت این نقطه روی نمودار برای مقایسه
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                مقادیر معتبر بزرگ‌تر از صفر برای دوز، وزن نوشیدنی و TDS وارد کنید تا بازده
                عصاره‌گیری (EY) و موقعیت نقطه روی نمودار محاسبه شود.
              </div>
            )}
          </form>
        </section>

        {/* Chart Column: Interactive Espresso Brewing Control Chart SVG */}
        <section className="lg:col-span-7 bg-[#FAF9F6] rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#1E293B]">
                نمودار کنترل دم‌آوری اسپرسو
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                رابطه غلظت (TDS)، بازده عصاره‌گیری (EY) و نسبت دم‌آوری (Brew Ratio)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#1E293B] ring-2 ring-[#FACC15] inline-block" />
                نقطه فعلی
              </span>
              {pinnedShots.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#EA580C] border-2 border-[#1E293B] inline-block" />
                  نقاط ثبت‌شده ({toPersianDigits(pinnedShots.length)})
                </span>
              )}
              {pinnedShots.length > 1 && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showPathArrows}
                    onChange={(e) => setShowPathArrows(e.target.checked)}
                    className="accent-[#1E293B] rounded"
                  />
                  مسیر مقایسه
                </label>
              )}
            </div>
          </div>

          {/* Responsive High-Precision SVG Control Chart (LTR coordinate space for crisp axis alignment) */}
          <div
            dir="ltr"
            className="w-full overflow-hidden rounded-xl bg-white border border-slate-200/80 p-1.5 sm:p-2"
          >
            <svg
              direction="ltr"
              viewBox={`0 0 ${CHART_BOUNDS.svgWidth} ${CHART_BOUNDS.svgHeight}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label="نمودار کنترل چارت اسپرسو شامل خطوط نسبت دم‌آوری، ناحیه استاندارد اسپرسو و موقعیت شات محاسبه‌شده"
            >
              <defs>
                <marker
                  id="espresso-path-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E293B" />
                </marker>
                <filter id="shot-label-shadow" x="-10%" y="-10%" width="120%" height="130%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.1" />
                </filter>
              </defs>

              {/* Soft paper plot background */}
              <rect
                x={CHART_BOUNDS.plotLeft}
                y={CHART_BOUNDS.plotTop}
                width={CHART_BOUNDS.plotRight - CHART_BOUNDS.plotLeft}
                height={CHART_BOUNDS.plotBottom - CHART_BOUNDS.plotTop}
                fill="#FDFCFA"
              />

              {/* Vertical Gridlines (EY %) */}
              <g stroke="#E2E8F0" strokeWidth="1">
                {EY_TICKS.map((ey) => {
                  const x = mapEyToSvgX(ey);
                  return (
                    <line
                      key={`ey-grid-${ey}`}
                      x1={x}
                      y1={CHART_BOUNDS.plotTop}
                      x2={x}
                      y2={CHART_BOUNDS.plotBottom}
                    />
                  );
                })}
              </g>

              {/* Horizontal Gridlines (TDS %) */}
              <g stroke="#E2E8F0" strokeWidth="1">
                {TDS_TICKS.map((tds) => {
                  const y = mapTdsToSvgY(tds);
                  return (
                    <line
                      key={`tds-grid-${tds}`}
                      x1={CHART_BOUNDS.plotLeft}
                      y1={y}
                      x2={CHART_BOUNDS.plotRight}
                      y2={y}
                    />
                  );
                })}
              </g>

              {/* Typical Espresso Zone Highlight (EY 18-22%, TDS 8-12%) */}
              <g>
                <rect
                  x={zoneBox.x}
                  y={zoneBox.y}
                  width={zoneBox.width}
                  height={zoneBox.height}
                  rx="10"
                  fill="#FEF3C7"
                  fillOpacity="0.72"
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeDasharray="6,4"
                />
                <text
                  x={zoneBox.x + zoneBox.width / 2}
                  y={zoneBox.y + 22}
                  textAnchor="middle"
                  fill="#92400E"
                  fontSize="12.5"
                  fontWeight="800"
                >
                  ناحیه استاندارد اسپرسو
                </text>
                <text
                  x={zoneBox.x + zoneBox.width / 2}
                  y={zoneBox.y + 39}
                  textAnchor="middle"
                  fill="#B45309"
                  fontSize="10.5"
                  fontWeight="600"
                >
                  TDS: ۸٪ تا ۱۲٪ · EY: ۱۸٪ تا ۲۲٪
                </text>
              </g>

              {/* Brew Ratio Diagonal Rays (exact TDS = EY / R) */}
              <g>
                {BREW_RATIO_LINES.map((spec) => {
                  const geom = computeRatioRayGeometry(spec.ratio);
                  if (!geom) return null;
                  return (
                    <g key={spec.code}>
                      <line
                        x1={geom.x1}
                        y1={geom.y1}
                        x2={geom.x2}
                        y2={geom.y2}
                        stroke={spec.emphasized ? '#475569' : '#94A3B8'}
                        strokeWidth={spec.emphasized ? '2' : '1.3'}
                      />
                      {geom.exitsTop ? (
                        <g>
                          <text
                            x={geom.x2 + 6}
                            y={geom.y2 + 12}
                            fill="#1E293B"
                            fontSize="12.5"
                            fontWeight="800"
                            textAnchor="start"
                            direction="ltr"
                          >
                            {spec.code}
                          </text>
                          {spec.subLabelFa && (
                            <text
                              x={geom.x2 + 6}
                              y={geom.y2 + 27}
                              fill="#64748B"
                              fontSize="10.5"
                              fontWeight="600"
                              textAnchor="start"
                            >
                              ({spec.subLabelFa})
                            </text>
                          )}
                        </g>
                      ) : (
                        <g>
                          <text
                            x={CHART_BOUNDS.plotRight + 10}
                            y={geom.y2 + 4}
                            fill="#1E293B"
                            fontSize="12.5"
                            fontWeight="800"
                            textAnchor="start"
                            direction="ltr"
                          >
                            {spec.code}
                          </text>
                          {spec.subLabelFa && (
                            <text
                              x={CHART_BOUNDS.plotRight + 10}
                              y={geom.y2 + 19}
                              fill="#64748B"
                              fontSize="10.5"
                              fontWeight="600"
                              textAnchor="start"
                            >
                              ({spec.subLabelFa})
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
                {/* Right-side ratio legend header */}
                <text
                  x={CHART_BOUNDS.plotRight + 46}
                  y={CHART_BOUNDS.plotTop + 72}
                  fill="#475569"
                  fontSize="10.5"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  نسبت دم‌آوری
                </text>
                <text
                  x={CHART_BOUNDS.plotRight + 46}
                  y={CHART_BOUNDS.plotTop + 87}
                  fill="#64748B"
                  fontSize="9.5"
                  fontWeight="500"
                  textAnchor="middle"
                >
                  (قهوه به نوشیدنی)
                </text>
              </g>

              {/* Dynamic Live Ratio Ray (if user ratio differs from standard lines) */}
              {liveShot && liveRatioRay && (
                <line
                  x1={liveRatioRay.x1}
                  y1={liveRatioRay.y1}
                  x2={liveRatioRay.x2}
                  y2={liveRatioRay.y2}
                  stroke="#D97706"
                  strokeWidth="1.5"
                  strokeDasharray="4,4"
                  opacity="0.7"
                />
              )}

              {/* Axes Lines */}
              <g stroke="#334155" strokeWidth="1.8">
                <line
                  x1={CHART_BOUNDS.plotLeft}
                  y1={CHART_BOUNDS.plotTop}
                  x2={CHART_BOUNDS.plotLeft}
                  y2={CHART_BOUNDS.plotBottom}
                />
                <line
                  x1={CHART_BOUNDS.plotLeft}
                  y1={CHART_BOUNDS.plotBottom}
                  x2={CHART_BOUNDS.plotRight}
                  y2={CHART_BOUNDS.plotBottom}
                />
              </g>

              {/* X-Axis Ticks & Labels */}
              <g>
                {EY_TICKS.map((ey) => {
                  const x = mapEyToSvgX(ey);
                  return (
                    <g key={`x-tick-${ey}`}>
                      <line
                        x1={x}
                        y1={CHART_BOUNDS.plotBottom}
                        x2={x}
                        y2={CHART_BOUNDS.plotBottom + 6}
                        stroke="#334155"
                        strokeWidth="1.5"
                      />
                      <text
                        x={x}
                        y={CHART_BOUNDS.plotBottom + 23}
                        textAnchor="middle"
                        fill="#1E293B"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {toPersianDigits(ey)}٪
                      </text>
                    </g>
                  );
                })}
                <text
                  x={(CHART_BOUNDS.plotLeft + CHART_BOUNDS.plotRight) / 2}
                  y={CHART_BOUNDS.svgHeight - 18}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="13.5"
                  fontWeight="800"
                >
                  بازده عصاره‌گیری — Extraction Yield, EY (%)
                </text>
              </g>

              {/* Y-Axis Ticks & Labels */}
              <g>
                {TDS_TICKS.map((tds) => {
                  const y = mapTdsToSvgY(tds);
                  return (
                    <g key={`y-tick-${tds}`}>
                      <line
                        x1={CHART_BOUNDS.plotLeft - 6}
                        y1={y}
                        x2={CHART_BOUNDS.plotLeft}
                        y2={y}
                        stroke="#334155"
                        strokeWidth="1.5"
                      />
                      <text
                        x={CHART_BOUNDS.plotLeft - 12}
                        y={y + 4}
                        textAnchor="end"
                        fill="#1E293B"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {toPersianDigits(tds)}٪
                      </text>
                    </g>
                  );
                })}
                <text
                  x="22"
                  y={(CHART_BOUNDS.plotTop + CHART_BOUNDS.plotBottom) / 2}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="13.5"
                  fontWeight="800"
                  transform={`rotate(-90 22 ${(CHART_BOUNDS.plotTop + CHART_BOUNDS.plotBottom) / 2})`}
                >
                  غلظت نوشیدنی — Strength / TDS (%)
                </text>
              </g>

              {/* Progression Dashed Arrows Between Pinned Shots */}
              {showPathArrows && pinnedShots.length > 1 && (
                <g>
                  {pinnedShots.slice(0, -1).map((from, idx) => {
                    const to = pinnedShots[idx + 1];
                    const dx = to.svgX - from.svgX;
                    const dy = to.svgY - from.svgY;
                    const dist = Math.hypot(dx, dy);
                    if (dist < 22) return null;
                    const shrinkStart = 12 / dist;
                    const shrinkEnd = 15 / dist;
                    return (
                      <line
                        key={`arrow-${from.id}-${to.id}`}
                        x1={from.svgX + dx * shrinkStart}
                        y1={from.svgY + dy * shrinkStart}
                        x2={to.svgX - dx * shrinkEnd}
                        y2={to.svgY - dy * shrinkEnd}
                        stroke="#1E293B"
                        strokeWidth="2.4"
                        strokeDasharray="7,5"
                        markerEnd="url(#espresso-path-arrow)"
                      />
                    );
                  })}
                </g>
              )}

              {/* Pinned Shot Markers & Callout Boxes */}
              {pinnedShots.map((shot, idx) => {
                const pos = calloutPositions[idx];
                return (
                  <g
                    key={shot.id}
                    onClick={() => handleSelectShot(shot)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={shot.svgX}
                      cy={shot.svgY}
                      r="9.5"
                      fill="#EA580C"
                      stroke="#1E293B"
                      strokeWidth="2.5"
                    />
                    <g filter="url(#shot-label-shadow)">
                      <rect
                        x={pos.x}
                        y={pos.y}
                        width="132"
                        height="38"
                        rx="7"
                        fill="#FFFFFF"
                        stroke="#CBD5E1"
                        strokeWidth="1.2"
                      />
                      <text
                        x={pos.x + 66}
                        y={pos.y + 16}
                        textAnchor="middle"
                        fill="#0F172A"
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {formatFaDecimal(shot.beverage, 1)}g · {shot.label.slice(0, 12)}
                      </text>
                      <text
                        x={pos.x + 66}
                        y={pos.y + 31}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="9.5"
                        fontWeight="600"
                      >
                        EY {formatFaDecimal(shot.ey, 1)}٪ | TDS {formatFaDecimal(shot.tds, 1)}٪
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Live Current Shot Crosshairs + Active Dot */}
              {liveShot && (
                <g>
                  <line
                    x1={liveShot.svgX}
                    y1={liveShot.svgY}
                    x2={liveShot.svgX}
                    y2={CHART_BOUNDS.plotBottom}
                    stroke="#D97706"
                    strokeWidth="1.3"
                    strokeDasharray="3,3"
                  />
                  <line
                    x1={CHART_BOUNDS.plotLeft}
                    y1={liveShot.svgY}
                    x2={liveShot.svgX}
                    y2={liveShot.svgY}
                    stroke="#D97706"
                    strokeWidth="1.3"
                    strokeDasharray="3,3"
                  />
                  {/* Outer halo */}
                  <circle
                    cx={liveShot.svgX}
                    cy={liveShot.svgY}
                    r="15"
                    fill="#FACC15"
                    fillOpacity="0.32"
                  />
                  {/* Core marker */}
                  <circle
                    cx={liveShot.svgX}
                    cy={liveShot.svgY}
                    r="7.5"
                    fill="#1E293B"
                    stroke="#FACC15"
                    strokeWidth="2.8"
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Bottom Chart Note */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-600 bg-white border border-slate-200/80 rounded-xl px-3.5 py-2.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E293B]">
              <Crosshair className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              قانون کلیدی: با دوز ثابت، افزایش وزن نوشیدنی ← کاهش TDS و افزایش EY
            </span>
            <span className="text-slate-500">
              ناحیه استاندارد SCA: بازده ۱۸ تا ۲۲٪ و غلظت ۸ تا ۱۲٪
            </span>
          </div>
        </section>
      </div>

      {/* Pinned Shots Comparison Table */}
      {pinnedShots.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E293B]">
                جدول مقایسه نقاط ثبت‌شده روی نمودار
              </h3>
              <p className="text-xs text-slate-500">
                روی هر ردیف بزنید تا مقادیر آن دوباره در ماشین‌حساب بارگذاری شود.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500 tabular-nums-fa">
              {toPersianDigits(pinnedShots.length)} شات
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs">
                  <th className="py-2.5 px-2 font-bold">شات</th>
                  <th className="py-2.5 px-2 font-bold">دوز (g)</th>
                  <th className="py-2.5 px-2 font-bold">نوشیدنی (g)</th>
                  <th className="py-2.5 px-2 font-bold">نسبت</th>
                  <th className="py-2.5 px-2 font-bold">TDS (%)</th>
                  <th className="py-2.5 px-2 font-bold">EY (%)</th>
                  <th className="py-2.5 px-2 font-bold">وضعیت</th>
                  <th className="py-2.5 px-2 font-bold text-center">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pinnedShots.map((shot) => (
                  <tr
                    key={shot.id}
                    onClick={() => handleSelectShot(shot)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-2 font-bold text-[#1E293B] whitespace-nowrap">
                      {shot.label}
                    </td>
                    <td className="py-2.5 px-2">{formatFaDecimal(shot.dose, 1)}</td>
                    <td className="py-2.5 px-2">{formatFaDecimal(shot.beverage, 1)}</td>
                    <td className="py-2.5 px-2 font-semibold" dir="ltr">
                      {shot.ratioLabel}
                    </td>
                    <td className="py-2.5 px-2 font-bold text-[#D97706]">
                      {formatFaDecimal(shot.tds)}٪
                    </td>
                    <td className="py-2.5 px-2 font-extrabold text-[#1E293B]">
                      {formatFaDecimal(shot.ey)}٪
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          shot.inTypicalZone ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {shot.inTypicalZone ? 'استاندارد' : shot.zoneTitleFa}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        aria-label={`حذف ${shot.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveShot(shot.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
