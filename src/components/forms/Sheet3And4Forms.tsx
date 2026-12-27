import React from 'react';
import type { Sheet3Data, Sheet4Data, Sheet4SampleDesc } from '../../types/barista';
import {
  FieldInput,
  FieldTextarea,
  SectionBlock,
  SegmentedChoice,
} from './FormPrimitives';

/* ==================== DS-03: WATER QUALITY & SENSORY ==================== */

const WATER_PARAMS: Array<{
  key: keyof Sheet3Data['params'];
  title: string;
  rangeLabel: string;
  usage: string;
  barLeft?: string;
  barWidth?: string;
  barColor?: string;
}> = [
  {
    key: 'tds',
    title: 'مواد محلول (TDS)',
    rangeLabel: '۹۰ تا ۱۵۰ ppm',
    usage: 'مقدار تقریبی املاح (نوع یون را مشخص نمی‌کند)',
    barLeft: '60%',
    barWidth: '40%',
    barColor: '#1E293B',
  },
  {
    key: 'totalHardness',
    title: 'سختی کل (CaCO₃)',
    rangeLabel: '۷۰ تا ۱۰۰ ppm',
    usage: 'کلسیم و منیزیم؛ احتمال رسوب کنار قلیائیت',
    barLeft: '46.6%',
    barWidth: '20%',
    barColor: '#1E293B',
  },
  {
    key: 'alkalinity',
    title: 'قلیائیت (CaCO₃)',
    rangeLabel: '۴۰ تا ۸۰ ppm',
    usage: 'ظرفیت بافری و تأثیر مستقیم بر ادراک اسیدیته',
    barLeft: '26.6%',
    barWidth: '26.7%',
    barColor: '#FACC15',
  },
  {
    key: 'chloride',
    title: 'کلرید (Cl⁻)',
    rangeLabel: 'تا ۳۰ ppm',
    usage: 'خطر خوردگی قطعات داخلی دستگاه اسپرسو',
    barLeft: '0%',
    barWidth: '20%',
    barColor: '#D97706',
  },
  {
    key: 'freeChlorine',
    title: 'کلر آزاد (کیت سنجش)',
    rangeLabel: 'طبق راهنمای مدل',
    usage: 'نبود بو برای تشخیص کافی نیست',
  },
];

interface Sheet3FormProps {
  data: Sheet3Data;
  onChange: (next: Sheet3Data) => void;
  readOnly: boolean;
}

export function Sheet3Form({ data, onChange, readOnly }: Sheet3FormProps) {
  const updateParam = (
    key: keyof Sheet3Data['params'],
    field: 'measured' | 'compliant',
    value: string,
  ) => {
    onChange({
      ...data,
      params: {
        ...data.params,
        [key]: { ...data.params[key], [field]: value },
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FEF9C3]/70 border border-amber-200 rounded-2xl p-4 text-xs sm:text-sm text-[#1E293B] leading-relaxed">
        <span className="font-bold">نکته کلیدی: </span>
        دو آب با عدد <strong>TDS یکسان</strong> ممکن است سختی و قلیائیت کاملاً متفاوتی داشته باشند. همچنین <strong>کلرید</strong> و <strong>کلر آزاد</strong> دو شاخص جداگانه‌اند؛ حذف بوی کلر، ایمنی آب برای دستگاه را تضمین نمی‌کند.
      </div>

      <SectionBlock title="اطلاعات پایش آب دستگاه">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FieldInput
            label="تاریخ پایش"
            value={data.monitoringDate}
            onChange={(v) => onChange({ ...data, monitoringDate: v })}
            readOnly={readOnly}
            placeholder="۱۴۰۵/۱۰/۰۶"
          />
          <FieldInput
            label="آخرین تعویض فیلتر"
            value={data.lastFilterChange}
            onChange={(v) => onChange({ ...data, lastFilterChange: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="مدل دستگاه اسپرسو"
            value={data.machineModel}
            onChange={(v) => onChange({ ...data, machineModel: v })}
            readOnly={readOnly}
            placeholder="مثلاً La Marzocco Linea PB"
          />
        </div>
      </SectionBlock>

      <SectionBlock
        title="بخش ۱: مقایسه آب ورودی با مشخصات مرجع دستگاه (بر حسب ppm)"
        subtitle="بازه مرجع نمونه لامارزوکو؛ برای هر دستگاه راهنمای همان مدل بررسی شود."
      >
        <div className="space-y-3">
          {WATER_PARAMS.map((param) => {
            const row = data.params[param.key];
            return (
              <div
                key={param.key}
                className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#1E293B]">{param.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      بازه مرجع: {param.rangeLabel} · {param.usage}
                    </div>
                  </div>
                  {param.barWidth && (
                    <div className="w-36 sm:w-44">
                      <div className="text-[10px] text-slate-400 flex justify-between mb-1" dir="ltr">
                        <span>0</span>
                        <span>150 ppm</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-200 rounded relative overflow-hidden" dir="ltr">
                        <div
                          className="absolute top-0 bottom-0 rounded"
                          style={{
                            left: param.barLeft,
                            width: param.barWidth,
                            backgroundColor: param.barColor,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <FieldInput
                    label="عدد اندازه‌گیری‌شده (ppm)"
                    value={row.measured}
                    onChange={(v) => updateParam(param.key, 'measured', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                  />
                  <SegmentedChoice
                    label="تطابق با بازه مرجع:"
                    value={row.compliant}
                    options={[
                      { value: 'yes', label: 'مطابق (بله)' },
                      { value: 'no', label: 'نامطابق (خیر)' },
                    ]}
                    onChange={(v) => updateParam(param.key, 'compliant', v)}
                    readOnly={readOnly}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <FieldInput
          label="اقدام اصلاحی مورد نیاز (فیلتر / بای‌پس / سرویس)"
          value={data.correctiveAction}
          onChange={(v) => onChange({ ...data, correctiveAction: v })}
          readOnly={readOnly}
        />
      </SectionBlock>

      <SectionBlock
        title="بخش ۲: آزمون مقایسه حسی دو آب (TDS مشابه، قلیائیت متفاوت)"
        subtitle="ارزیابی کور روی قهوه یکسان"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { key: 'water1' as const, title: 'نمونه آب اول' },
            { key: 'water2' as const, title: 'نمونه آب دوم' },
          ].map(({ key, title }) => {
            const sample = data[key];
            return (
              <div key={key} className="rounded-xl p-4 bg-[#FAF9F6] border border-slate-200 space-y-3">
                <div className="text-sm font-bold text-[#1E293B]">{title}</div>
                <div className="grid grid-cols-2 gap-3">
                  <FieldInput
                    label="کد کور"
                    value={sample.blindCode}
                    onChange={(v) => onChange({ ...data, [key]: { ...sample, blindCode: v } })}
                    readOnly={readOnly}
                    inputMode="numeric"
                  />
                  <FieldInput
                    label="TDS (ppm)"
                    value={sample.tds}
                    onChange={(v) => onChange({ ...data, [key]: { ...sample, tds: v } })}
                    readOnly={readOnly}
                    inputMode="decimal"
                  />
                  <FieldInput
                    label="سختی کل (ppm)"
                    value={sample.totalHardness}
                    onChange={(v) =>
                      onChange({ ...data, [key]: { ...sample, totalHardness: v } })
                    }
                    readOnly={readOnly}
                    inputMode="decimal"
                  />
                  <FieldInput
                    label="قلیائیت (ppm)"
                    value={sample.alkalinity}
                    onChange={(v) => onChange({ ...data, [key]: { ...sample, alkalinity: v } })}
                    readOnly={readOnly}
                    inputMode="decimal"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <FieldTextarea
          label="فرضیه حسی (پیش از چشیدن بنویسید: پیش‌بینی تیزی اسیدیته و شفافیت با توجه به قلیائیت)"
          value={data.sensoryHypothesis}
          onChange={(v) => onChange({ ...data, sensoryHypothesis: v })}
          readOnly={readOnly}
        />
        <FieldTextarea
          label="نتیجه چشیدن کور و تطبیق با فرضیه (مقایسه اسیدیته، شیرینی، تعادل و پس‌مزه)"
          value={data.blindResultComparison}
          onChange={(v) => onChange({ ...data, blindResultComparison: v })}
          readOnly={readOnly}
        />
      </SectionBlock>
    </div>
  );
}

/* ==================== DS-04: BLIND SENSORY EVALUATION (CVA) ==================== */

interface Sheet4FormProps {
  data: Sheet4Data;
  onChange: (next: Sheet4Data) => void;
  readOnly: boolean;
}

export function Sheet4Form({ data, onChange, readOnly }: Sheet4FormProps) {
  const updateSample = (
    sampleKey: 'sample1' | 'sample2',
    field: keyof Sheet4SampleDesc,
    value: string,
  ) => {
    onChange({
      ...data,
      [sampleKey]: { ...data[sampleKey], [field]: value },
    });
  };

  return (
    <div className="space-y-5">
      <SectionBlock title="اطلاعات ارزیاب و هدف منو">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FieldInput
            label="نام ارزیاب"
            value={data.evaluatorName}
            onChange={(v) => onChange({ ...data, evaluatorName: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="تاریخ"
            value={data.date}
            onChange={(v) => onChange({ ...data, date: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="هدف منو"
            value={data.menuTarget}
            onChange={(v) => onChange({ ...data, menuTarget: v })}
            readOnly={readOnly}
            placeholder="مثلاً اسپرسوی میوه‌ای / شیرین و متعادل"
          />
        </div>
      </SectionBlock>

      {/* 0-15 Intensity Scale Reference */}
      <div className="bg-[#FEF9C3]/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#1E293B]">مقیاس شدت حسی (۰ تا ۱۵)</span>
          <span className="text-slate-700">
            شات را هم بزنید و دو نمونه را در دمای نزدیک بچشید. با خنک شدن دوباره بچشید. پیش از بحث گروهی، ارزیابی فردی را ثبت کنید.
          </span>
        </div>
        <div dir="ltr">
          <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-slate-200 via-amber-300 to-[#1E293B]" />
          <div className="flex justify-between text-[11px] font-bold text-[#1E293B] mt-1.5">
            <span>0 (حس نشد)</span>
            <span>5 (ضعیف تا متوسط)</span>
            <span>10 (متوسط تا قوی)</span>
            <span>15 (بسیار شدید)</span>
          </div>
        </div>
      </div>

      <SectionBlock
        title="بخش الف: توصیف و شدت حسی (بدون قضاوت خوب یا بد)"
        subtitle="برای هر کد سه‌رقمی، دو توصیف عطری و یک ویژگی پس‌مزه ثبت کنید. صفر یعنی حس نشد و ۱۵ یعنی بسیار شدید. این برگه برای تمرین کلاسی طراحی شده است."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(['sample1', 'sample2'] as const).map((sampleKey, sIdx) => {
            const sample = data[sampleKey];
            return (
              <div
                key={sampleKey}
                className={`rounded-2xl p-4 border space-y-3.5 ${
                  sIdx === 1
                    ? 'bg-amber-50/30 border-amber-200'
                    : 'bg-slate-50/60 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200">
                  <span className="text-sm font-bold text-[#1E293B]">
                    {sIdx === 0 ? 'نمونه اول' : 'نمونه دوم'}
                  </span>
                  <div className="w-32">
                    <FieldInput
                      label="کد ۳ رقمی"
                      value={sample.code}
                      onChange={(v) => updateSample(sampleKey, 'code', v)}
                      readOnly={readOnly}
                      inputMode="numeric"
                      placeholder="---"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldInput
                    label="۱. عطر و بو — توصیف اول"
                    value={sample.aroma1}
                    onChange={(v) => updateSample(sampleKey, 'aroma1', v)}
                    readOnly={readOnly}
                  />
                  <FieldInput
                    label="۱. عطر و بو — توصیف دوم"
                    value={sample.aroma2}
                    onChange={(v) => updateSample(sampleKey, 'aroma2', v)}
                    readOnly={readOnly}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <FieldInput
                    label="۲. شدت اسیدیته (۰–۱۵)"
                    value={sample.acidityIntensity}
                    onChange={(v) => updateSample(sampleKey, 'acidityIntensity', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                  />
                  <div className="col-span-2">
                    <FieldInput
                      label="توصیف اسیدیته"
                      value={sample.acidityDesc}
                      onChange={(v) => updateSample(sampleKey, 'acidityDesc', v)}
                      readOnly={readOnly}
                      placeholder="مثلاً مرکباتی..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <FieldInput
                    label="۳. شدت شیرینی (۰–۱۵)"
                    value={sample.sweetnessIntensity}
                    onChange={(v) => updateSample(sampleKey, 'sweetnessIntensity', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                  />
                  <div className="col-span-2">
                    <FieldInput
                      label="توصیف شیرینی"
                      value={sample.sweetnessDesc}
                      onChange={(v) => updateSample(sampleKey, 'sweetnessDesc', v)}
                      readOnly={readOnly}
                      placeholder="کارامل / شکر قهوه‌ای..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <FieldInput
                    label="۴. شدت تلخی (۰–۱۵)"
                    value={sample.bitternessIntensity}
                    onChange={(v) => updateSample(sampleKey, 'bitternessIntensity', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                  />
                  <div className="col-span-2">
                    <FieldInput
                      label="توصیف تلخی و ماندگاری"
                      value={sample.bitternessDesc}
                      onChange={(v) => updateSample(sampleKey, 'bitternessDesc', v)}
                      readOnly={readOnly}
                      placeholder="کاکائو / زمان ظهور..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <FieldInput
                    label="۵. تن‌واری (۰–۱۵)"
                    value={sample.bodyIntensity}
                    onChange={(v) => updateSample(sampleKey, 'bodyIntensity', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                  />
                  <div className="col-span-2">
                    <FieldInput
                      label="وزن روی زبان"
                      value={sample.bodyDesc}
                      onChange={(v) => updateSample(sampleKey, 'bodyDesc', v)}
                      readOnly={readOnly}
                      placeholder="سبک / متوسط / سنگین"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldInput
                    label="۶. کیفیت سطح و بافت"
                    value={sample.textureDesc}
                    onChange={(v) => updateSample(sampleKey, 'textureDesc', v)}
                    readOnly={readOnly}
                    placeholder="ابریشمی / خامه‌ای / زبر"
                  />
                  <FieldInput
                    label="۶. گسی و خشکی (جدا از تلخی)"
                    value={sample.astringencyDesc}
                    onChange={(v) => updateSample(sampleKey, 'astringencyDesc', v)}
                    readOnly={readOnly}
                  />
                </div>

                <FieldInput
                  label="۷. پس‌مزه و بازدم بینی (۱ ویژگی + مدت ماندگاری)"
                  value={sample.aftertasteDesc}
                  onChange={(v) => updateSample(sampleKey, 'aftertasteDesc', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="۸. چشیدن دوم در دمای خنک‌تر (تغییر رایحه، اسیدیته و خشکی)"
                  value={sample.secondTasteCool}
                  onChange={(v) => updateSample(sampleKey, 'secondTasteCool', v)}
                  readOnly={readOnly}
                />
              </div>
            );
          })}
        </div>
      </SectionBlock>

      <SectionBlock
        title="بخش ب: قضاوت درباره کیفیت و انتخاب برای منو (کاملاً جدا از توصیف)"
        subtitle="ابتدا هدف منو را در نظر بگیرید، سپس کیفیت هر نمونه را ارزیابی کنید."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldTextarea
            label={`ارزیابی کیفیت نمونه اول (${data.sample1.code || 'کد ۱'}) برای منو`}
            value={data.sample1.menuQualityAssessment}
            onChange={(v) => updateSample('sample1', 'menuQualityAssessment', v)}
            readOnly={readOnly}
          />
          <FieldTextarea
            label={`ارزیابی کیفیت نمونه دوم (${data.sample2.code || 'کد ۲'}) برای منو`}
            value={data.sample2.menuQualityAssessment}
            onChange={(v) => updateSample('sample2', 'menuQualityAssessment', v)}
            readOnly={readOnly}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <SegmentedChoice
            label="نمونه مناسب‌تر برای سرو در منو:"
            value={data.betterForMenu}
            options={[
              { value: '1', label: `نمونه اول${data.sample1.code ? ` (${data.sample1.code})` : ''}` },
              { value: '2', label: `نمونه دوم${data.sample2.code ? ` (${data.sample2.code})` : ''}` },
            ]}
            onChange={(v) => onChange({ ...data, betterForMenu: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="دلیل انتخاب"
            value={data.selectionReason}
            onChange={(v) => onChange({ ...data, selectionReason: v })}
            readOnly={readOnly}
          />
        </div>
      </SectionBlock>
    </div>
  );
}
