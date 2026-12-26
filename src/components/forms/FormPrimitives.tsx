import React, { useId } from 'react';
import { Check } from 'lucide-react';

interface SectionBlockProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function SectionBlock({ title, subtitle, action, children }: SectionBlockProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#1E293B]">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

interface FieldInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  readOnly: boolean;
  placeholder?: string;
  inputMode?: 'text' | 'decimal' | 'numeric';
  dir?: 'rtl' | 'ltr';
  id?: string;
}

export function FieldInput({
  label,
  value,
  onChange,
  readOnly,
  placeholder,
  inputMode = 'text',
  dir,
  id,
}: FieldInputProps) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-semibold text-slate-600">
        {label}
      </label>
      {readOnly ? (
        <div
          dir={dir}
          className="min-h-[42px] px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-[#1E293B] font-medium tabular-nums-fa flex items-center"
        >
          {value.trim() ? value : <span className="text-slate-400 font-normal">ثبت نشده</span>}
        </div>
      ) : (
        <input
          id={inputId}
          type="text"
          inputMode={inputMode}
          dir={dir}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70 transition-colors tabular-nums-fa"
        />
      )}
    </div>
  );
}

interface FieldTextareaProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  readOnly: boolean;
  placeholder?: string;
  rows?: number;
}

export function FieldTextarea({
  label,
  value,
  onChange,
  readOnly,
  placeholder,
  rows = 3,
}: FieldTextareaProps) {
  const textareaId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={textareaId} className="text-xs font-semibold text-slate-600">
        {label}
      </label>
      {readOnly ? (
        <div className="min-h-[68px] px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-[#1E293B] leading-relaxed whitespace-pre-wrap">
          {value.trim() ? value : <span className="text-slate-400">ثبت نشده</span>}
        </div>
      ) : (
        <textarea
          id={textareaId}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-[#1E293B] leading-relaxed placeholder:text-slate-400 focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-amber-200/70 transition-colors resize-y"
        />
      )}
    </div>
  );
}

interface FieldCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  readOnly: boolean;
}

export function FieldCheckbox({ label, checked, onChange, readOnly }: FieldCheckboxProps) {
  if (readOnly) {
    return (
      <div className="flex items-start gap-2.5 py-1.5 text-sm text-[#1E293B]">
        <span
          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
            checked
              ? 'bg-[#1E293B] border-[#1E293B] text-[#FACC15]'
              : 'bg-slate-50 border-slate-300 text-transparent'
          }`}
          aria-hidden="true"
        >
          <Check className="w-3.5 h-3.5 stroke-[3]" />
        </span>
        <span className={checked ? 'font-semibold text-[#1E293B]' : 'text-slate-500'}>
          {label}
        </span>
      </div>
    );
  }

  return (
    <label className="flex items-start gap-2.5 min-h-[44px] py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-5 h-5 rounded accent-[#1E293B] cursor-pointer shrink-0"
      />
      <span className="text-sm text-[#1E293B] leading-snug">{label}</span>
    </label>
  );
}

interface OptionChoice<T extends string> {
  value: T;
  label: string;
}

interface SegmentedChoiceProps<T extends string> {
  label?: string;
  value: T | '';
  options: OptionChoice<T>[];
  onChange: (val: T) => void;
  readOnly: boolean;
}

export function SegmentedChoice<T extends string>({
  label,
  value,
  options,
  onChange,
  readOnly,
}: SegmentedChoiceProps<T>) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-xs font-semibold text-slate-600">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          if (readOnly) {
            return (
              <span
                key={opt.value}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                  active
                    ? 'bg-[#1E293B] text-white border-[#1E293B]'
                    : 'bg-slate-50 text-slate-400 border-slate-200'
                }`}
              >
                {opt.label}
              </span>
            );
          }
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#1E293B] text-white border-[#1E293B]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
