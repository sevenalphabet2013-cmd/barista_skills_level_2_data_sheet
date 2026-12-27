import React from 'react';
import { Calculator } from 'lucide-react';
import type { Sheet1Data, Sheet2Data } from '../../types/barista';
import {
  calculateBrewRatio,
  calculateEY,
  computeRepeatabilityStats,
  mapTimeToSvgY,
  parseAverageTdsFromReadings,
  parseNumericInput,
  toPersianDigits,
} from '../../utils/baristaMath';
import {
  FieldCheckbox,
  FieldInput,
  FieldTextarea,
  SectionBlock,
  SegmentedChoice,
} from './FormPrimitives';

/* ==================== DS-01: PUCK PREP REPEATABILITY ==================== */

const SHOT_LABELS_S1 = [
  { label: 'شات ۱ — روش A (تکرار ۱)', method: 'A' as const },
  { label: 'شات ۲ — روش B (تکرار ۱)', method: 'B' as const },
  { label: 'شات ۳ — روش A (تکرار ۲)', method: 'A' as const },
  { label: 'شات ۴ — روش B (تکرار ۲)', method: 'B' as const },
  { label: 'شات ۵ — روش A (تکرار ۳)', method: 'A' as const },
  { label: 'شات ۶ — روش B (تکرار ۳)', method: 'B' as const },
];

export function TimeVarianceSvgChart({ shots }: { shots: Sheet1Data['shots'] }) {
  const trialX = [65, 130, 195];
  const pointsA = [shots[0].time, shots[2].time, shots[4].time]
    .map((t, idx) => {
      const n = parseNumericInput(t);
      return n !== null ? { x: trialX[idx], y: mapTimeToSvgY(n), val: n } : null;
    })
    .filter((p): p is { x: number; y: number; val: number } => p !== null);

  const pointsB = [shots[1].time, shots[3].time, shots[5].time]
    .map((t, idx) => {
      const n = parseNumericInput(t);
      return n !== null ? { x: trialX[idx], y: mapTimeToSvgY(n), val: n } : null;
    })
    .filter((p): p is { x: number; y: number; val: number } => p !== null);

  return (
    <div className="border border-slate-200 rounded-xl p-3 bg-white">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-[#1E293B]">
          نمودار ترسیمی نوسان زمان (ثانیه)
        </span>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1E293B] inline-block" />
            روش A
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] inline-block" />
            روش B (WDT)
          </span>
        </div>
      </div>
      <svg viewBox="0 0 245 140" className="w-full h-auto max-h-48 font-sans">
        <g stroke="#E2E8F0" strokeWidth="1">
          {[15, 32, 49, 66, 83, 100, 117].map((y, idx) => (
            <line
              key={y}
              x1="32"
              y1={y}
              x2="232"
              y2={y}
              stroke={idx === 6 ? '#94A3B8' : '#E2E8F0'}
            />
          ))}
        </g>
        <g stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3,3">
          {trialX.map((x) => (
            <line key={x} x1={x} y1="15" x2={x} y2="117" />
          ))}
        </g>
        <g fill="#475569" fontSize="9" textAnchor="end" fontFamily="'Estedad Variable', 'Estedad', sans-serif">
          {[34, 32, 30, 28, 26, 24, 22].map((sec, idx) => (
            <text key={sec} x="25" y={18 + idx * 17}>
              {toPersianDigits(sec)}
            </text>
          ))}
        </g>
        <g
          fill="#1E293B"
          fontSize="9.5"
          fontWeight="700"
          textAnchor="middle"
          fontFamily="'Estedad Variable', 'Estedad', sans-serif"
        >
          <text x="65" y="133">تکرار ۱</text>
          <text x="130" y="133">تکرار ۲</text>
          <text x="195" y="133">تکرار ۳</text>
        </g>

        {pointsA.length > 1 && (
          <polyline
            fill="none"
            stroke="#1E293B"
            strokeWidth="2.2"
            points={pointsA.map((p) => `${p.x},${p.y}`).join(' ')}
          />
        )}
        {pointsA.map((p, i) => (
          <circle key={`a-${i}`} cx={p.x} cy={p.y} r="4" fill="#1E293B" />
        ))}

        {pointsB.length > 1 && (
          <polyline
            fill="none"
            stroke="#D97706"
            strokeWidth="2.2"
            points={pointsB.map((p) => `${p.x},${p.y}`).join(' ')}
          />
        )}
        {pointsB.map((p, i) => (
          <circle
            key={`b-${i}`}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
}

interface Sheet1FormProps {
  data: Sheet1Data;
  onChange: (next: Sheet1Data) => void;
  readOnly: boolean;
}

export function Sheet1Form({ data, onChange, readOnly }: Sheet1FormProps) {
  const updateShot = (
    index: number,
    field: keyof Sheet1Data['shots'][number],
    value: string,
  ) => {
    const nextShots = [...data.shots] as Sheet1Data['shots'];
    nextShots[index] = { ...nextShots[index], [field]: value };
    onChange({ ...data, shots: nextShots });
  };

  const handleAutoCalculate = () => {
    const nextShots = data.shots.map((shot) => {
      const computedEy = calculateEY(shot.tds, shot.yieldWeight, shot.dose);
      return computedEy !== null && !shot.ey.trim()
        ? { ...shot, ey: String(computedEy) }
        : shot;
    }) as Sheet1Data['shots'];

    const timesA = computeRepeatabilityStats([
      nextShots[0].time,
      nextShots[2].time,
      nextShots[4].time,
    ]);
    const timesB = computeRepeatabilityStats([
      nextShots[1].time,
      nextShots[3].time,
      nextShots[5].time,
    ]);
    const eyA = computeRepeatabilityStats([
      nextShots[0].ey,
      nextShots[2].ey,
      nextShots[4].ey,
    ]);
    const eyB = computeRepeatabilityStats([
      nextShots[1].ey,
      nextShots[3].ey,
      nextShots[5].ey,
    ]);

    onChange({
      ...data,
      shots: nextShots,
      summary: {
        ...data.summary,
        avgTimeA: timesA ? String(timesA.avg) : data.summary.avgTimeA,
        avgTimeB: timesB ? String(timesB.avg) : data.summary.avgTimeB,
        minMaxTimeA: timesA ? `${timesA.min} / ${timesA.max}` : data.summary.minMaxTimeA,
        minMaxTimeB: timesB ? `${timesB.min} / ${timesB.max}` : data.summary.minMaxTimeB,
        rangeTimeA: timesA ? String(timesA.range) : data.summary.rangeTimeA,
        rangeTimeB: timesB ? String(timesB.range) : data.summary.rangeTimeB,
        avgEyA: eyA ? String(eyA.avg) : data.summary.avgEyA,
        avgEyB: eyB ? String(eyB.avg) : data.summary.avgEyB,
        rangeEyA: eyA ? String(eyA.range) : data.summary.rangeEyA,
        rangeEyB: eyB ? String(eyB.range) : data.summary.rangeEyB,
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FEF9C3]/70 border border-amber-200 rounded-2xl p-4 text-xs sm:text-sm text-[#1E293B] leading-relaxed">
        <span className="font-bold">پرسش آزمون: </span>
        کدام روش توزیع روی همین آسیاب و بسکت، تکرارپذیری بهتر (دامنه نوسان کمتر)، بازده استخراج (EY) بالاتر و طعم نزدیک‌تر به هدف ایجاد می‌کند؟
      </div>

      <SectionBlock
        title="اطلاعات پایه و متغیرهای ثابت آزمون"
        subtitle="این مقادیر باید در هر ۶ شات ثابت بمانند."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <FieldInput
            label="هنرجو / گروه"
            value={data.traineeOrGroup}
            onChange={(v) => onChange({ ...data, traineeOrGroup: v })}
            readOnly={readOnly}
            placeholder="نام و گروه..."
          />
          <FieldInput
            label="تاریخ"
            value={data.date}
            onChange={(v) => onChange({ ...data, date: v })}
            readOnly={readOnly}
            placeholder="۱۴۰۵/۱۰/۰۵"
          />
          <FieldInput
            label="قهوه و تاریخ رُست"
            value={data.coffeeAndRoastDate}
            onChange={(v) => onChange({ ...data, coffeeAndRoastDate: v })}
            readOnly={readOnly}
            placeholder="خاستگاه و تاریخ رُست"
          />
          <FieldInput
            label="آسیاب و درجه"
            value={data.grinderAndSetting}
            onChange={(v) => onChange({ ...data, grinderAndSetting: v })}
            readOnly={readOnly}
            placeholder="مدل / درجه"
          />
          <FieldInput
            label="نوع و سایز بسکت"
            value={data.basketTypeAndSize}
            onChange={(v) => onChange({ ...data, basketTypeAndSize: v })}
            readOnly={readOnly}
            placeholder="مثلاً 58mm / 18g"
          />
          <FieldInput
            label="دمای هدف"
            value={data.targetTemp}
            onChange={(v) => onChange({ ...data, targetTemp: v })}
            readOnly={readOnly}
            placeholder="مثلاً ۹۳°C"
          />
          <FieldInput
            label="دوز هدف (تلورانس ≤0.25g)"
            value={data.targetDose}
            onChange={(v) => onChange({ ...data, targetDose: v })}
            readOnly={readOnly}
            inputMode="decimal"
            placeholder="گرم"
          />
          <FieldInput
            label="وزن خروجی هدف"
            value={data.targetYield}
            onChange={(v) => onChange({ ...data, targetYield: v })}
            readOnly={readOnly}
            inputMode="decimal"
            placeholder="گرم"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100">
          <FieldInput
            label="روش A (معمول بار)"
            value={data.methodADesc}
            onChange={(v) => onChange({ ...data, methodADesc: v })}
            readOnly={readOnly}
            placeholder="مثلاً ضربه افقی / گرومر..."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldInput
              label="روش B (WDT) — عمق سوزن"
              value={data.methodBDepth}
              onChange={(v) => onChange({ ...data, methodBDepth: v })}
              readOnly={readOnly}
              placeholder="تا کف بسکت..."
            />
            <FieldInput
              label="روش B (WDT) — الگو و دور"
              value={data.methodBPattern}
              onChange={(v) => onChange({ ...data, methodBPattern: v })}
              readOnly={readOnly}
              placeholder="دایره‌ای از پایین به بالا..."
            />
          </div>
        </div>
      </SectionBlock>

      <SectionBlock
        title="جدول ثبت ۶ شات با ترتیب درهم (A, B, A, B, A, B)"
        subtitle="فقط روش توزیع را تغییر دهید. تمپ، بسکت، درجهٔ آسیاب، دوز و وزن خروجی هدف را ثابت نگه دارید."
        action={
          !readOnly && (
            <button
              type="button"
              onClick={handleAutoCalculate}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Calculator className="w-3.5 h-3.5" />
              محاسبه خودکار آمار و EY
            </button>
          )
        }
      >
        <div className="space-y-3.5">
          {data.shots.map((shot, idx) => {
            const meta = SHOT_LABELS_S1[idx];
            return (
              <div
                key={idx}
                className={`rounded-xl p-3.5 border ${
                  meta.method === 'B'
                    ? 'bg-amber-50/35 border-amber-200/80'
                    : 'bg-slate-50/60 border-slate-200'
                }`}
              >
                <div className="text-xs font-bold text-[#1E293B] mb-3">{meta.label}</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <FieldInput
                    label="دوز (g)"
                    value={shot.dose}
                    onChange={(v) => updateShot(idx, 'dose', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                    placeholder="18.0"
                  />
                  <FieldInput
                    label="خروجی (g)"
                    value={shot.yieldWeight}
                    onChange={(v) => updateShot(idx, 'yieldWeight', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                    placeholder="40.0"
                  />
                  <FieldInput
                    label="زمان (s)"
                    value={shot.time}
                    onChange={(v) => updateShot(idx, 'time', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                    placeholder="28"
                  />
                  <FieldInput
                    label="TDS (%)"
                    value={shot.tds}
                    onChange={(v) => updateShot(idx, 'tds', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                    placeholder="9.4"
                  />
                  <FieldInput
                    label="EY (%)"
                    value={shot.ey}
                    onChange={(v) => updateShot(idx, 'ey', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                    placeholder="20.9"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <FieldInput
                    label="نشانه‌های جریان و پاشش (چنلینگ ماکرو / یکنواختی / کریما)"
                    value={shot.flowNotes}
                    onChange={(v) => updateShot(idx, 'flowNotes', v)}
                    readOnly={readOnly}
                  />
                  <FieldInput
                    label="یادداشت / علت شات پرت"
                    value={shot.outlierNote}
                    onChange={(v) => updateShot(idx, 'outlierNote', v)}
                    readOnly={readOnly}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div
          className="bg-slate-100 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2"
          dir="ltr"
        >
          <span className="font-bold text-[#1E293B] tabular-nums-fa">
            EY (%) = [ TDS (%) × Beverage (g) ] ÷ Dose (g)
          </span>
          <span dir="rtl" className="text-slate-600 font-sans">
            فرمول بازده استخراج:
          </span>
        </div>
      </SectionBlock>

      <SectionBlock title="تحلیل تکرارپذیری، نمودار نوسان زمان و چشیدن کور" subtitle="شات پرت را حذف نکنید و علت احتمالی را بنویسید. با سه تکرار، انتخاب روش موقت است.">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-3">
            {[
              { label: 'میانگین زمان شات (ثانیه)', keyA: 'avgTimeA', keyB: 'avgTimeB' },
              { label: 'کمینه / بیشینه زمان (ثانیه)', keyA: 'minMaxTimeA', keyB: 'minMaxTimeB' },
              { label: 'دامنه نوسان زمان (Max − Min)', keyA: 'rangeTimeA', keyB: 'rangeTimeB' },
              { label: 'میانگین EY (%)', keyA: 'avgEyA', keyB: 'avgEyB' },
              { label: 'دامنه نوسان EY (%) — اختیاری', keyA: 'rangeEyA', keyB: 'rangeEyB' },
              { label: 'نتیجه چشیدن کور (طعم هدف)', keyA: 'blindTasteA', keyB: 'blindTasteB' },
            ].map((row) => (
              <div
                key={row.keyA}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end pb-3 border-b border-slate-100 last:border-b-0"
              >
                <div className="text-xs font-bold text-[#1E293B] sm:pb-2.5">{row.label}</div>
                <FieldInput
                  label="روش A (معمول)"
                  value={data.summary[row.keyA as keyof Sheet1Data['summary']]}
                  onChange={(v) =>
                    onChange({
                      ...data,
                      summary: { ...data.summary, [row.keyA]: v },
                    })
                  }
                  readOnly={readOnly}
                />
                <FieldInput
                  label="روش B (WDT)"
                  value={data.summary[row.keyB as keyof Sheet1Data['summary']]}
                  onChange={(v) =>
                    onChange({
                      ...data,
                      summary: { ...data.summary, [row.keyB]: v },
                    })
                  }
                  readOnly={readOnly}
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <TimeVarianceSvgChart shots={data.shots} />
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              نقاط روی نمودار به‌صورت خودکار بر اساس زمان ثبت‌شده در جدول ۶ شات رسم می‌شوند و در خروجی چاپی A4 نیز نمایش داده خواهند شد.
            </p>
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="نتیجه‌گیری و انتخاب روش موقت برای بار">
        <SegmentedChoice
          label="روش منتخب برای ادامه کار در بار:"
          value={data.selectedMethod}
          options={[
            { value: 'A', label: 'روش A (معمول بار)' },
            { value: 'B', label: 'روش B (توزیع سوزنی WDT)' },
          ]}
          onChange={(v) => onChange({ ...data, selectedMethod: v })}
          readOnly={readOnly}
        />
        <FieldTextarea
          label="دلیل انتخاب (ترکیب نوسان کمتر، EY بالاتر و نزدیکی به طعم هدف)"
          value={data.conclusionReason}
          onChange={(v) => onChange({ ...data, conclusionReason: v })}
          readOnly={readOnly}
          placeholder="توضیحات تحلیلی خود را بنویسید..."
        />
      </SectionBlock>
    </div>
  );
}

/* ==================== DS-02: PROFILES & REFRACTOMETRY ==================== */

const SHOT_LABELS_S2 = [
  'پروفایل پایه — شات ۱',
  'پروفایل مدرن — شات ۱',
  'پروفایل پایه — شات ۲',
  'پروفایل مدرن — شات ۲',
  'شات تأییدی ★',
];

interface Sheet2FormProps {
  data: Sheet2Data;
  onChange: (next: Sheet2Data) => void;
  readOnly: boolean;
}

export function Sheet2Form({ data, onChange, readOnly }: Sheet2FormProps) {
  const updateShot = (
    idx: number,
    field: keyof Sheet2Data['shots'][number],
    value: string,
  ) => {
    const next = [...data.shots] as Sheet2Data['shots'];
    next[idx] = { ...next[idx], [field]: value };
    onChange({ ...data, shots: next });
  };

  const updateBlind = (
    idx: number,
    field: keyof Sheet2Data['blindTasting'][number],
    value: string,
  ) => {
    const next = [...data.blindTasting] as Sheet2Data['blindTasting'];
    next[idx] = { ...next[idx], [field]: value };
    onChange({ ...data, blindTasting: next });
  };

  const autoCalcShots = () => {
    const next = data.shots.map((shot) => {
      const ratio = calculateBrewRatio(shot.dose, shot.yieldWeight) || shot.ratio;
      const avgTds = parseAverageTdsFromReadings(shot.tdsReadings);
      const ey =
        avgTds !== null
          ? calculateEY(avgTds, shot.yieldWeight, shot.dose)
          : null;
      return {
        ...shot,
        ratio: shot.ratio.trim() ? shot.ratio : ratio,
        ey: shot.ey.trim() ? shot.ey : ey !== null ? String(ey) : shot.ey,
      };
    }) as Sheet2Data['shots'];
    onChange({ ...data, shots: next });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <SectionBlock title="۱. طراحی آزمون و متغیرهای ثابت">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <FieldCheckbox
                label="مقایسه تک‌متغیره (علت‌یابی)"
                checked={data.comparisonTypeSingleVar}
                onChange={(v) => onChange({ ...data, comparisonTypeSingleVar: v })}
                readOnly={readOnly}
              />
              <FieldCheckbox
                label="دو رسپی کامل (انتخاب منو)"
                checked={data.comparisonTypeTwoRecipes}
                onChange={(v) => onChange({ ...data, comparisonTypeTwoRecipes: v })}
                readOnly={readOnly}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldInput
                label="قهوه"
                value={data.coffee}
                onChange={(v) => onChange({ ...data, coffee: v })}
                readOnly={readOnly}
              />
              <FieldInput
                label="دوز ثابت (g)"
                value={data.fixedDose}
                onChange={(v) => onChange({ ...data, fixedDose: v })}
                readOnly={readOnly}
              />
              <FieldInput
                label="دمای هدف (°C)"
                value={data.targetTemp}
                onChange={(v) => onChange({ ...data, targetTemp: v })}
                readOnly={readOnly}
              />
              <FieldInput
                label="بسکت و آسیاب"
                value={data.basketAndGrinder}
                onChange={(v) => onChange({ ...data, basketAndGrinder: v })}
                readOnly={readOnly}
              />
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="text-xs font-bold text-[#1E293B] mb-2">
                پروفایل مدرن انتخابی در مقابل ۹ بار تخت:
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FieldCheckbox
                  label="اهرمی / کاهشی"
                  checked={data.modernProfileLever}
                  onChange={(v) => onChange({ ...data, modernProfileLever: v })}
                  readOnly={readOnly}
                />
                <FieldCheckbox
                  label="شکوفه‌زدن (Blooming)"
                  checked={data.modernProfileBlooming}
                  onChange={(v) => onChange({ ...data, modernProfileBlooming: v })}
                  readOnly={readOnly}
                />
                <FieldCheckbox
                  label="توربو (Turbo)"
                  checked={data.modernProfileTurbo}
                  onChange={(v) => onChange({ ...data, modernProfileTurbo: v })}
                  readOnly={readOnly}
                />
                <FieldCheckbox
                  label="آلونژه رائو"
                  checked={data.modernProfileRaoAllonge}
                  onChange={(v) => onChange({ ...data, modernProfileRaoAllonge: v })}
                  readOnly={readOnly}
                />
              </div>
            </div>
          </SectionBlock>
        </div>

        <div className="lg:col-span-5">
          <SectionBlock
            title="چک‌لیست الزامی پروتکل رفراکتومتری"
            subtitle="پیش از ثبت خوانش‌های TDS رعایت این ۴ مورد الزامی است."
          >
            <div className="space-y-2.5">
              <FieldCheckbox
                label="صفر کردن با آب مقطر در دمای پایدار"
                checked={data.checklistZeroDistilled}
                onChange={(v) => onChange({ ...data, checklistZeroDistilled: v })}
                readOnly={readOnly}
              />
              <FieldCheckbox
                label="وزن کردن کل شات و هم‌زدن کامل (یکنواختی کریما و مایع)"
                checked={data.checklistWeighStir}
                onChange={(v) => onChange({ ...data, checklistWeighStir: v })}
                readOnly={readOnly}
              />
              <FieldCheckbox
                label="استفاده یکسان از فیلتر سرنگی در همه نمونه‌ها"
                checked={data.checklistSyringeFilter}
                onChange={(v) => onChange({ ...data, checklistSyringeFilter: v })}
                readOnly={readOnly}
              />
              <SegmentedChoice
                label="روش فیلتر سرنگی:"
                value={data.syringeFilterMode}
                options={[
                  { value: 'always', label: 'همیشه فیلتر' },
                  { value: 'never', label: 'هرگز فیلتر' },
                ]}
                onChange={(v) => onChange({ ...data, syringeFilterMode: v })}
                readOnly={readOnly}
              />
              <FieldCheckbox
                label="دمای پایدار نمونه، منشور تمیز/خشک و میانگین ۲–۳ خوانش"
                checked={data.checklistStableTemp}
                onChange={(v) => onChange({ ...data, checklistStableTemp: v })}
                readOnly={readOnly}
              />
            </div>
          </SectionBlock>
        </div>
      </div>

      <SectionBlock
        title="۲. جدول اجرای آزمون (ترتیب متوازن + شات تأییدی)"
        subtitle="حساسیت: خطای ۰٫۲ واحد در TDS در نسبت ۱:۲٫۲، مقدار EY را حدود ۰٫۴۴ واحد جابه‌جا می‌کند."
        action={
          !readOnly && (
            <button
              type="button"
              onClick={autoCalcShots}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Calculator className="w-3.5 h-3.5" />
              محاسبه نسبت و EY
            </button>
          )
        }
      >
        <div className="space-y-3.5">
          {data.shots.map((shot, idx) => (
            <div
              key={idx}
              className={`rounded-xl p-3.5 border ${
                idx === 4
                  ? 'bg-[#FEF9C3]/50 border-amber-300'
                  : idx % 2 === 1
                    ? 'bg-amber-50/30 border-amber-200/70'
                    : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <div className="text-xs font-bold text-[#1E293B] mb-3">
                {SHOT_LABELS_S2[idx]}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <FieldInput
                  label="کد کور ۳ رقمی"
                  value={shot.blindCode}
                  onChange={(v) => updateShot(idx, 'blindCode', v)}
                  readOnly={readOnly}
                  inputMode="numeric"
                />
                <FieldInput
                  label="درجه آسیاب"
                  value={shot.grindSetting}
                  onChange={(v) => updateShot(idx, 'grindSetting', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="دوز (g)"
                  value={shot.dose}
                  onChange={(v) => updateShot(idx, 'dose', v)}
                  readOnly={readOnly}
                  inputMode="decimal"
                />
                <FieldInput
                  label="خروجی (g)"
                  value={shot.yieldWeight}
                  onChange={(v) => updateShot(idx, 'yieldWeight', v)}
                  readOnly={readOnly}
                  inputMode="decimal"
                />
                <FieldInput
                  label="نسبت دم‌آوری"
                  value={shot.ratio}
                  onChange={(v) => updateShot(idx, 'ratio', v)}
                  readOnly={readOnly}
                  dir="ltr"
                  placeholder="1:2.2"
                />
                <FieldInput
                  label="زمان کل / مکث (s)"
                  value={shot.timeAndPause}
                  onChange={(v) => updateShot(idx, 'timeAndPause', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="دبی تقریبی (ml/s)"
                  value={shot.flowRate}
                  onChange={(v) => updateShot(idx, 'flowRate', v)}
                  readOnly={readOnly}
                  inputMode="decimal"
                />
                <div className="col-span-2">
                  <FieldInput
                    label="خوانش‌های TDS و میانگین (%)"
                    value={shot.tdsReadings}
                    onChange={(v) => updateShot(idx, 'tdsReadings', v)}
                    readOnly={readOnly}
                    placeholder="9.1 / 9.2 -> 9.15"
                  />
                </div>
                <FieldInput
                  label="بازده EY (%)"
                  value={shot.ey}
                  onChange={(v) => updateShot(idx, 'ey', v)}
                  readOnly={readOnly}
                  inputMode="decimal"
                />
              </div>
            </div>
          ))}
        </div>
      </SectionBlock>

      <SectionBlock
        title="۳. چشیدن کور و تفکیک سه ویژگی فنجان (در دمای نزدیک)"
        subtitle="از کدهای سه‌رقمی استفاده کنید. غلظت، شدت طعم و تن‌واری را جدا ثبت کنید. انتخاب موقت خود را با طعم هدف بسنجید."
      >
        <div className="space-y-3">
          {data.blindTasting.map((row, idx) => (
            <div key={idx} className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <FieldInput
                  label={`کد ۳ رقمی (نمونه ${toPersianDigits(idx + 1)})`}
                  value={row.blindCode}
                  onChange={(v) => updateBlind(idx, 'blindCode', v)}
                  readOnly={readOnly}
                  inputMode="numeric"
                />
                <FieldInput
                  label="غلظت ادراک‌شده (جدا از تلخی)"
                  value={row.perceivedStrength}
                  onChange={(v) => updateBlind(idx, 'perceivedStrength', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="شدت طعم (اسیدیته، تلخی، رایحه)"
                  value={row.flavorIntensity}
                  onChange={(v) => updateBlind(idx, 'flavorIntensity', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="تن‌واری و بافت (وزن / نرمی)"
                  value={row.bodyAndTexture}
                  onChange={(v) => updateBlind(idx, 'bodyAndTexture', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="شفافیت و پس‌مزه"
                  value={row.clarityAndAftertaste}
                  onChange={(v) => updateBlind(idx, 'clarityAndAftertaste', v)}
                  readOnly={readOnly}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Compact Reference Guide Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2">
          {[
            { t: 'سنتی ۹ بار تخت', d: 'دبی: ۰٫۵–۱٫۵ | ~۱:۲ | ۲۶–۳۰s' },
            { t: 'اهرمی / کاهشی', d: 'اوج ۹ بار و افت؛ پس‌مزه تلخ کمتر' },
            { t: 'شکوفه‌زدن', d: 'مکث تا ۳۰s؛ آسیاب ریز؛ EY بالا' },
            { t: 'توربو (Turbo)', d: 'دبی ۲–۵ | ۱:۲–۱:۳ | آسیاب درشت' },
            { t: 'آلونژه رائو', d: 'دبی ثابت ~۴ | ۱:۵ | ~۳۰s تمیز' },
          ].map((ref) => (
            <div
              key={ref.t}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px]"
            >
              <div className="font-bold text-[#1E293B]">{ref.t}</div>
              <div className="text-slate-600 mt-0.5">{ref.d}</div>
            </div>
          ))}
        </div>
      </SectionBlock>

      <SectionBlock title="۴. تحلیل داده، شات تأییدی و جمع‌بندی">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldTextarea
            label="بررسی موارد ناسازگار (TDS بالا اما EY پایین / داده پایدار اما طعم نامرتبط)"
            value={data.inconsistentDataNotes}
            onChange={(v) => onChange({ ...data, inconsistentDataNotes: v })}
            readOnly={readOnly}
          />
          <FieldTextarea
            label="تغییر ثبت‌شده برای شات تأییدی و نتیجه آن"
            value={data.confirmationChangeNotes}
            onChange={(v) => onChange({ ...data, confirmationChangeNotes: v })}
            readOnly={readOnly}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <SegmentedChoice
            label="انتخاب موقت پروفایل:"
            value={data.selectedProfile}
            options={[
              { value: 'base', label: 'پروفایل پایه (۹ بار تخت)' },
              { value: 'modern', label: 'پروفایل مدرن' },
            ]}
            onChange={(v) => onChange({ ...data, selectedProfile: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="پرسش آزمون روز دوم"
            value={data.day2Question}
            onChange={(v) => onChange({ ...data, day2Question: v })}
            readOnly={readOnly}
          />
        </div>
      </SectionBlock>
    </div>
  );
}
