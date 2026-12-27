import React from 'react';
import { Calculator } from 'lucide-react';
import type { Sheet5Data, Sheet5Round, Sheet6Data, Sheet7Data } from '../../types/barista';
import { calculateBrewRatio } from '../../utils/baristaMath';
import {
  FieldCheckbox,
  FieldInput,
  FieldTextarea,
  SectionBlock,
  SegmentedChoice,
} from './FormPrimitives';

/* ==================== DS-05: TRIANGULATION & TROUBLESHOOTING ==================== */

interface Sheet5FormProps {
  data: Sheet5Data;
  onChange: (next: Sheet5Data) => void;
  readOnly: boolean;
}

export function Sheet5Form({ data, onChange, readOnly }: Sheet5FormProps) {
  const updateRound = (
    roundKey: 'round1' | 'round2',
    field: keyof Sheet5Round,
    value: string,
  ) => {
    onChange({
      ...data,
      [roundKey]: { ...data[roundKey], [field]: value },
    });
  };

  return (
    <div className="space-y-5">
      <SectionBlock
        title="بخش ۱: آزمون مثلثی (Triangulation) برای تشخیص تفاوت"
        subtitle="دو فنجان از یک رسپی و فنجان سوم از رسپی دیگر است. از چپ به راست بچشید و فقط نمونه متفاوت را پیدا کنید (شانس حدس: ۱ از ۳)."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {([
            { key: 'round1' as const, title: 'راند اول آزمون' },
            { key: 'round2' as const, title: 'راند دوم آزمون' },
          ]).map(({ key, title }) => {
            const r = data[key];
            return (
              <div
                key={key}
                className="rounded-2xl p-4 bg-slate-50/70 border border-slate-200 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <span className="text-sm font-bold text-[#1E293B]">{title}</span>
                  <SegmentedChoice
                    value={r.result}
                    options={[
                      { value: 'correct', label: 'صحیح' },
                      { value: 'incorrect', label: 'نادرست' },
                    ]}
                    onChange={(v) => updateRound(key, 'result', v)}
                    readOnly={readOnly}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5" dir="ltr">
                  <FieldInput
                    label="چپ (۱)"
                    value={r.codeLeft}
                    onChange={(v) => updateRound(key, 'codeLeft', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                    placeholder="کد"
                  />
                  <FieldInput
                    label="وسط (۲)"
                    value={r.codeMid}
                    onChange={(v) => updateRound(key, 'codeMid', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                    placeholder="کد"
                  />
                  <FieldInput
                    label="راست (۳)"
                    value={r.codeRight}
                    onChange={(v) => updateRound(key, 'codeRight', v)}
                    readOnly={readOnly}
                    inputMode="numeric"
                    placeholder="کد"
                  />
                </div>

                <SegmentedChoice
                  label="فنجان متفاوت کدام بود؟"
                  value={r.oddCup}
                  options={[
                    { value: 'left', label: 'چپ (۱)' },
                    { value: 'mid', label: 'وسط (۲)' },
                    { value: 'right', label: 'راست (۳)' },
                  ]}
                  onChange={(v) => updateRound(key, 'oddCup', v)}
                  readOnly={readOnly}
                />

                <FieldInput
                  label="نشانه حسی تفاوت (عطر / اسیدیته / بافت...)"
                  value={r.sensoryCue}
                  onChange={(v) => updateRound(key, 'sensoryCue', v)}
                  readOnly={readOnly}
                />
              </div>
            );
          })}
        </div>

        <FieldTextarea
          label="پس از آزمون هر دو رسپی را بدون برچسب دوباره بچشید. کدام را برای منو ترجیح می‌دهید؟"
          value={data.postTestPreference}
          onChange={(v) => onChange({ ...data, postTestPreference: v })}
          readOnly={readOnly}
          rows={2}
          placeholder="پس از چشیدن مجدد هر دو رسپی، کدام گزینه برای منو انتخاب شد و چرا؟"
        />
      </SectionBlock>

      <SectionBlock
        title="بخش ۲: چک‌لیست و گزارش عیب‌یابی علت‌های خارج از رسپی"
        subtitle="هنگامی که یک طعم نامطلوب با چند رسپی تکرار می‌شود."
      >
        <div className="space-y-3">
          {[
            {
              checkKey: 'troubleEquipmentChecked' as const,
              noteKey: 'troubleEquipmentNotes' as const,
              title: 'تجهیزات',
              hint: 'طعم کهنه یا سوخته فقط در یک گروپ دیده می‌شود ← بررسی نظافت و عملکرد همان گروپ',
            },
            {
              checkKey: 'troubleWaterChecked' as const,
              noteKey: 'troubleWaterNotes' as const,
              title: 'آب',
              hint: 'چند قهوه هم‌زمان تخت شده‌اند ← سنجش آب ورودی، قلیائیت و تاریخ تعویض فیلتر',
            },
            {
              checkKey: 'troubleBeanChecked' as const,
              noteKey: 'troubleBeanNotes' as const,
              title: 'دانه و برشته‌کاری',
              hint: 'تداوم ایراد در دم‌آوری نمونه محموله با روش مستقل ← مقایسه با برشته‌کار',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200 space-y-2.5"
            >
              <FieldCheckbox
                label={`${item.title} — ${item.hint}`}
                checked={data[item.checkKey]}
                onChange={(v) => onChange({ ...data, [item.checkKey]: v })}
                readOnly={readOnly}
              />
              <FieldInput
                label="اقدام بررسی و نتیجه مشاهده‌شده"
                value={data[item.noteKey]}
                onChange={(v) => onChange({ ...data, [item.noteKey]: v })}
                readOnly={readOnly}
              />
            </div>
          ))}
        </div>

        <div className="rounded-xl p-4 bg-[#FAF9F6] border border-slate-200 space-y-3 mt-2">
          <div className="text-xs font-bold text-[#1E293B]">
            فرم رسمی ثبت گزارش ایراد (برای ارسال به تیم فنی یا برشته‌کار)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldInput
              label="نمونه مرجع"
              value={data.reportRefSample}
              onChange={(v) => onChange({ ...data, reportRefSample: v })}
              readOnly={readOnly}
            />
            <FieldInput
              label="تاریخ محموله / رُست"
              value={data.reportBatchDate}
              onChange={(v) => onChange({ ...data, reportBatchDate: v })}
              readOnly={readOnly}
            />
            <FieldInput
              label="شرایط آزمون"
              value={data.reportTestConditions}
              onChange={(v) => onChange({ ...data, reportTestConditions: v })}
              readOnly={readOnly}
            />
          </div>
          <FieldTextarea
            label="توصیف حسی دقیق ایراد و جمع‌بندی نهایی"
            value={data.reportSensoryDescription}
            onChange={(v) => onChange({ ...data, reportSensoryDescription: v })}
            readOnly={readOnly}
          />
        </div>
      </SectionBlock>
    </div>
  );
}

/* ==================== DS-06: MORNING CALIBRATION & TOLERANCE ==================== */

interface Sheet6FormProps {
  data: Sheet6Data;
  onChange: (next: Sheet6Data) => void;
  readOnly: boolean;
}

export function Sheet6Form({ data, onChange, readOnly }: Sheet6FormProps) {
  const updateTol = (
    key: 'grind' | 'dose' | 'yieldWeight' | 'time',
    field: 'yesterdayRef' | 'todayTarget' | 'toleranceRange',
    value: string,
  ) => {
    onChange({
      ...data,
      [key]: { ...data[key], [field]: value },
    });
  };

  const updateShot = (
    idx: number,
    field: keyof Sheet6Data['shots'][number],
    value: string,
  ) => {
    const next = [...data.shots] as Sheet6Data['shots'];
    next[idx] = { ...next[idx], [field]: value };
    onChange({ ...data, shots: next });
  };

  return (
    <div className="space-y-5">
      <SectionBlock title="اطلاعات شیفت و ایستگاه">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <FieldInput
            label="باریستا"
            value={data.baristaName}
            onChange={(v) => onChange({ ...data, baristaName: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="تاریخ و شیفت"
            value={data.dateAndShift}
            onChange={(v) => onChange({ ...data, dateAndShift: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="قهوه"
            value={data.coffee}
            onChange={(v) => onChange({ ...data, coffee: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="آسیاب / گروپ"
            value={data.grinderAndGroup}
            onChange={(v) => onChange({ ...data, grinderAndGroup: v })}
            readOnly={readOnly}
          />
        </div>
      </SectionBlock>

      <SectionBlock
        title="۱. مرجع تأییدشده دیروز و دامنه پذیرش توافقی تیم"
        subtitle="زمان را از شروع پمپ بگیرید. دامنه‌ها را با تیم تعیین کنید. اگر طعم و اعداد پذیرفتنی‌اند، همان رسپی را تکرار کنید."
      >
        <div className="space-y-3">
          {[
            { key: 'grind' as const, label: 'درجه آسیاب', refHint: 'ثابت در شرایط پایدار' },
            { key: 'dose' as const, label: 'دوز خشک (گرم)', refHint: 'مرجع کلاس: ۱۷٫۸ — ۱۸ — ۱۸٫۲ g' },
            { key: 'yieldWeight' as const, label: 'وزن خروجی (گرم)', refHint: 'مرجع کلاس: ۳۹ — ۴۰ — ۴۱ g' },
            { key: 'time' as const, label: 'زمان از شروع پمپ (ثانیه)', refHint: 'مرجع کلاس: ۲۵ — ۲۸ — ۳۱ s' },
          ].map((row) => (
            <div
              key={row.key}
              className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1E293B]">{row.label}</span>
                <span className="text-[11px] text-slate-500">{row.refHint}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <FieldInput
                  label="مرجع دیروز"
                  value={data[row.key].yesterdayRef}
                  onChange={(v) => updateTol(row.key, 'yesterdayRef', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="هدف امروز"
                  value={data[row.key].todayTarget}
                  onChange={(v) => updateTol(row.key, 'todayTarget', v)}
                  readOnly={readOnly}
                />
                <FieldInput
                  label="دامنه پذیرش تیم"
                  value={data[row.key].toleranceRange}
                  onChange={(v) => updateTol(row.key, 'toleranceRange', v)}
                  readOnly={readOnly}
                />
              </div>
            </div>
          ))}
        </div>

        <FieldInput
          label="هدف حسی منو"
          value={data.menuSensoryTarget}
          onChange={(v) => onChange({ ...data, menuSensoryTarget: v })}
          readOnly={readOnly}
          placeholder="نمونه: شیرینی مشخص، تن‌واری متوسط، پایان تمیز بدون خشکی آزاردهنده"
        />
      </SectionBlock>

      {/* Decision Flowchart + Levers Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-slate-100/80 border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-[#1E293B]">راهنمای تصمیم‌گیری سریع (اسلاید ۵۰)</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-white border border-slate-200 rounded-xl p-2.5">
              <div className="font-bold text-[#1E293B]">۱. وزن و جریان تکرار می‌شوند؟</div>
              <div className="text-slate-600 mt-1 text-[11px]">خیر ← بستر و دوز را بازبینی کنید</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-2.5">
              <div className="font-bold text-[#1E293B]">۲. طعم مطابق هدف است؟</div>
              <div className="text-slate-600 mt-1 text-[11px]">خیر ← با چشیدن، نسبت را اصلاح کنید</div>
            </div>
            <div className="bg-[#1E293B] text-white rounded-xl p-2.5">
              <div className="font-bold text-[#FACC15]">۳. بله، تأیید شد!</div>
              <div className="text-slate-200 mt-1 text-[11px]">رسپی را تکرار و ثبت نهایی کنید</div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 bg-[#FEF9C3]/70 border border-amber-200 rounded-2xl p-4 space-y-2 text-xs">
          <div className="font-bold text-[#1E293B]">اگر جریان پیوسته تند یا کند بود، درجهٔ آسیاب را بررسی کنید. در هر آزمون فقط یک عامل را تغییر دهید.</div>
          <p className="text-slate-700 leading-relaxed">
            <strong>ترشی کمتر:</strong> نسبت بلندتر · زمان بیشتر (آسیاب ریزتر) · دمای بالاتر · پیش‌خیساندن طولانی‌تر
          </p>
          <p className="text-slate-700 leading-relaxed pt-1 border-t border-amber-200">
            <strong>تلخی کمتر:</strong> نسبت کوتاه‌تر · زمان کمتر (آسیاب درشت‌تر) · دمای پایین‌تر · فشار کاهشی
          </p>
        </div>
      </div>

      <SectionBlock title="۲. جدول اجرای کالیبراسیون صبح‌گاهی (ثبت پیش‌بینی پیش از هر تغییر)">
        <div className="space-y-3.5">
          {[
            'شات ۱ — اجرای مرجع',
            'شات ۲ — اصلاح ۱',
            'شات ۳ — اصلاح ۲',
            'شات ۴ — اصلاح ۳ (اختیاری)',
          ].map((stageLabel, idx) => {
            const shot = data.shots[idx];
            return (
              <div
                key={idx}
                className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200 space-y-3"
              >
                <div className="text-xs font-bold text-[#1E293B]">{stageLabel}</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
                    label="زمان (s)"
                    value={shot.time}
                    onChange={(v) => updateShot(idx, 'time', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <FieldTextarea
                    label="مشاهده جریان و توصیف حسی فنجان"
                    value={shot.observation}
                    onChange={(v) => updateShot(idx, 'observation', v)}
                    readOnly={readOnly}
                    rows={2}
                  />
                  <FieldTextarea
                    label="تک‌تغییر بعدی و نتیجه مورد انتظار"
                    value={shot.nextChangeAndExpected}
                    onChange={(v) => updateShot(idx, 'nextChangeAndExpected', v)}
                    readOnly={readOnly}
                    rows={2}
                  />
                </div>
              </div>
            );
          })}

          {/* Confirmation Shot */}
          <div className="rounded-xl p-4 bg-[#FEF9C3]/55 border border-amber-300 space-y-3">
            <div className="text-xs font-extrabold text-[#1E293B]">
              شات تأیید ★ — تکرار رسپی منتخب
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <FieldInput
                label="درجه آسیاب"
                value={data.confirmShot.grindSetting}
                onChange={(v) =>
                  onChange({ ...data, confirmShot: { ...data.confirmShot, grindSetting: v } })
                }
                readOnly={readOnly}
              />
              <FieldInput
                label="دوز (g)"
                value={data.confirmShot.dose}
                onChange={(v) =>
                  onChange({ ...data, confirmShot: { ...data.confirmShot, dose: v } })
                }
                readOnly={readOnly}
                inputMode="decimal"
              />
              <FieldInput
                label="خروجی (g)"
                value={data.confirmShot.yieldWeight}
                onChange={(v) =>
                  onChange({ ...data, confirmShot: { ...data.confirmShot, yieldWeight: v } })
                }
                readOnly={readOnly}
                inputMode="decimal"
              />
              <FieldInput
                label="زمان (s)"
                value={data.confirmShot.time}
                onChange={(v) =>
                  onChange({ ...data, confirmShot: { ...data.confirmShot, time: v } })
                }
                readOnly={readOnly}
                inputMode="decimal"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
              <FieldTextarea
                label="مشاهده جریان و توصیف حسی شات تأیید"
                value={data.confirmShot.observation}
                onChange={(v) =>
                  onChange({ ...data, confirmShot: { ...data.confirmShot, observation: v } })
                }
                readOnly={readOnly}
                rows={2}
              />
              <SegmentedChoice
                label="آیا رسپی تأیید شد؟"
                value={data.confirmShot.confirmed}
                options={[
                  { value: 'yes', label: 'بله، تأیید شد' },
                  { value: 'no', label: 'خیر، نیاز به بازبینی' },
                ]}
                onChange={(v) =>
                  onChange({ ...data, confirmShot: { ...data.confirmShot, confirmed: v } })
                }
                readOnly={readOnly}
              />
            </div>
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="یادداشت تحویل به تیم بار">
        <FieldTextarea
          label="تغییر انجام‌شده و شرایط پذیرش امروز"
          value={data.teamHandoffNotes}
          onChange={(v) => onChange({ ...data, teamHandoffNotes: v })}
          readOnly={readOnly}
          rows={2}
        />
      </SectionBlock>
    </div>
  );
}

/* ==================== DS-07: 5-SHOT CALIBRATION CHALLENGE ==================== */

const SHOT_META_S7 = [
  { title: 'شات ۱ — فاز ۱: تشخیص ایراد', editableChange: false, fixedNote: 'اجرای تنظیم اولیه تحویل‌گرفته‌شده (بدون تغییر)' },
  { title: 'شات ۲ — فاز ۲: آزمون و اصلاح ۱ (فقط ۱ متغیر)', editableChange: true },
  { title: 'شات ۳ — فاز ۲: آزمون و اصلاح ۲ (فقط ۱ متغیر)', editableChange: true },
  { title: 'شات ۴ — فاز ۳: تکرار و تأیید ۱', editableChange: false, fixedNote: 'اجرای رسپی منتخب بدون تغییر' },
  { title: 'شات ۵ — فاز ۳: تکرار و تأیید ۲', editableChange: false, fixedNote: 'اجرای مجدد رسپی منتخب بدون تغییر' },
];

interface Sheet7FormProps {
  data: Sheet7Data;
  onChange: (next: Sheet7Data) => void;
  readOnly: boolean;
}

export function Sheet7Form({ data, onChange, readOnly }: Sheet7FormProps) {
  const updateShot = (
    idx: number,
    field: keyof Sheet7Data['shots'][number],
    value: string,
  ) => {
    const next = [...data.shots] as Sheet7Data['shots'];
    next[idx] = { ...next[idx], [field]: value };
    onChange({ ...data, shots: next });
  };

  const calcFinalRatio = () => {
    const ratio = calculateBrewRatio(data.finalRecipe.dose, data.finalRecipe.yieldWeight);
    if (ratio) {
      onChange({
        ...data,
        finalRecipe: { ...data.finalRecipe, brewRatio: ratio },
      });
    }
  };

  return (
    <div className="space-y-5">
      <SectionBlock title="اطلاعات گروه و هدف حسی چالش">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FieldInput
            label="اعضای گروه"
            value={data.groupMembers}
            onChange={(v) => onChange({ ...data, groupMembers: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="ایستگاه / گروپ"
            value={data.stationAndGroup}
            onChange={(v) => onChange({ ...data, stationAndGroup: v })}
            readOnly={readOnly}
          />
          <FieldInput
            label="تاریخ"
            value={data.date}
            onChange={(v) => onChange({ ...data, date: v })}
            readOnly={readOnly}
          />
        </div>
        <FieldInput
          label="هدف حسی تعیین‌شده برای گروه توسط مدرس"
          value={data.sensoryTarget}
          onChange={(v) => onChange({ ...data, sensoryTarget: v })}
          readOnly={readOnly}
          placeholder="توصیف دقیق هدف منو که مدرس اعلام کرده است..."
        />
      </SectionBlock>

      {/* 3-Phase Guide */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-slate-100 border border-slate-200 rounded-xl p-3">
          <div className="font-bold text-[#1E293B]">فاز ۱ · شات ۱ — تشخیص ایراد</div>
          <p className="text-slate-600 mt-1">تنظیم نامناسب را تحویل بگیرید و مهم‌ترین ایراد را ثبت کنید.</p>
        </div>
        <div className="bg-[#FEF9C3]/70 border border-amber-200 rounded-xl p-3">
          <div className="font-bold text-[#1E293B]">فاز ۲ · شات ۲ و ۳ — اصلاح تک‌متغیره</div>
          <p className="text-slate-700 mt-1">هر بار فقط یک تغییر را با یک پیش‌بینی مشخص امتحان کنید.</p>
        </div>
        <div className="bg-slate-100 border border-slate-200 rounded-xl p-3">
          <div className="font-bold text-[#1E293B]">فاز ۳ · شات ۴ و ۵ — تکرار و تأیید</div>
          <p className="text-slate-600 mt-1">رسپی منتخب را دو بار بدون تغییر اجرا و تکرارپذیری را بسنجید.</p>
        </div>
      </div>

      <SectionBlock title="ثبت ۵ شات چالش کالیبراسیون">
        <div className="space-y-3.5">
          {data.shots.map((shot, idx) => {
            const meta = SHOT_META_S7[idx];
            return (
              <div
                key={idx}
                className={`rounded-xl p-3.5 border space-y-3 ${
                  meta.editableChange
                    ? 'bg-amber-50/40 border-amber-200'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E293B]">{meta.title}</span>
                  {meta.fixedNote && (
                    <span className="text-[11px] text-slate-500">{meta.fixedNote}</span>
                  )}
                </div>

                {meta.editableChange && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FieldInput
                      label="متغیر تغییریافته (فقط ۱ مورد)"
                      value={shot.changeDesc}
                      onChange={(v) => updateShot(idx, 'changeDesc', v)}
                      readOnly={readOnly}
                    />
                    <FieldInput
                      label="پیش‌بینی پیش از عصاره‌گیری"
                      value={shot.predictionDesc}
                      onChange={(v) => updateShot(idx, 'predictionDesc', v)}
                      readOnly={readOnly}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
                    label="زمان (s)"
                    value={shot.time}
                    onChange={(v) => updateShot(idx, 'time', v)}
                    readOnly={readOnly}
                    inputMode="decimal"
                  />
                </div>

                <FieldTextarea
                  label="نشانه‌های جریان و مهم‌ترین مشاهده حسی / ایراد"
                  value={shot.observation}
                  onChange={(v) => updateShot(idx, 'observation', v)}
                  readOnly={readOnly}
                  rows={2}
                />
              </div>
            );
          })}
        </div>
      </SectionBlock>

      <SectionBlock
        title="خروجی نهایی گروه (الزامی برای ارزیابی مدرس)"
        subtitle="رسپی نهایی + ۲ مشاهده حسی + وزن کل دورریز قهوه"
        action={
          !readOnly && (
            <button
              type="button"
              onClick={calcFinalRatio}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Calculator className="w-3.5 h-3.5" />
              محاسبه نسبت نهایی
            </button>
          )
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <FieldInput
            label="درجه آسیاب"
            value={data.finalRecipe.grindSetting}
            onChange={(v) =>
              onChange({ ...data, finalRecipe: { ...data.finalRecipe, grindSetting: v } })
            }
            readOnly={readOnly}
          />
          <FieldInput
            label="دوز (g)"
            value={data.finalRecipe.dose}
            onChange={(v) =>
              onChange({ ...data, finalRecipe: { ...data.finalRecipe, dose: v } })
            }
            readOnly={readOnly}
            inputMode="decimal"
          />
          <FieldInput
            label="خروجی (g)"
            value={data.finalRecipe.yieldWeight}
            onChange={(v) =>
              onChange({ ...data, finalRecipe: { ...data.finalRecipe, yieldWeight: v } })
            }
            readOnly={readOnly}
            inputMode="decimal"
          />
          <FieldInput
            label="نسبت دم‌آوری"
            value={data.finalRecipe.brewRatio}
            onChange={(v) =>
              onChange({ ...data, finalRecipe: { ...data.finalRecipe, brewRatio: v } })
            }
            readOnly={readOnly}
            dir="ltr"
            placeholder="1:2.2"
          />
          <FieldInput
            label="زمان (s)"
            value={data.finalRecipe.time}
            onChange={(v) =>
              onChange({ ...data, finalRecipe: { ...data.finalRecipe, time: v } })
            }
            readOnly={readOnly}
            inputMode="decimal"
          />
          <FieldInput
            label="دما (°C)"
            value={data.finalRecipe.temp}
            onChange={(v) =>
              onChange({ ...data, finalRecipe: { ...data.finalRecipe, temp: v } })
            }
            readOnly={readOnly}
            inputMode="decimal"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
          <div className="lg:col-span-8 space-y-3">
            <FieldInput
              label="مشاهده حسی اول از شات تأییدشده (طعم، تعادل، شیرینی، اسیدیته)"
              value={data.observation1}
              onChange={(v) => onChange({ ...data, observation1: v })}
              readOnly={readOnly}
            />
            <FieldInput
              label="مشاهده حسی دوم از شات تأییدشده (بافت، تن‌واری، پس‌مزه)"
              value={data.observation2}
              onChange={(v) => onChange({ ...data, observation2: v })}
              readOnly={readOnly}
            />
          </div>

          <div className="lg:col-span-4 bg-[#1E293B] text-white rounded-2xl p-4 flex flex-col justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#FACC15]">وزن کل دورریز قهوه (گرم)</div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                شامل پرژ آسیاب + کل شات‌های تنظیم
              </p>
            </div>
            {readOnly ? (
              <div className="text-2xl font-black text-white tabular-nums-fa py-1">
                {data.totalCoffeeWasteGrams.trim()
                  ? `${data.totalCoffeeWasteGrams} گرم`
                  : 'ثبت نشده'}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={data.totalCoffeeWasteGrams}
                  onChange={(e) =>
                    onChange({ ...data, totalCoffeeWasteGrams: e.target.value })
                  }
                  placeholder="مثلاً 105"
                  aria-label="وزن کل دورریز قهوه بر حسب گرم"
                  className="w-full min-h-[44px] bg-white/10 text-white font-bold text-lg text-center rounded-xl px-3 border border-[#FACC15]/50 focus:outline-none focus:border-[#FACC15] tabular-nums-fa"
                />
                <span className="text-xs font-bold text-[#FACC15] shrink-0">گرم</span>
              </div>
            )}
          </div>
        </div>
      </SectionBlock>
    </div>
  );
}
