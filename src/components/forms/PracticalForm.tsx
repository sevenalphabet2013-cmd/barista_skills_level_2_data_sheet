import React from 'react';
import { PRACTICALS, type Answers, type Column, type PracticalId } from '../../data/practicals';
import { toPersianDigits } from '../../utils/baristaMath';
import { FieldInput, FieldTextarea, SectionBlock } from './FormPrimitives';
import { RatioPlot } from '../RatioPlot';

interface Props {
  id: PracticalId;
  data: Answers;
  onChange: (data: Answers) => void;
  readOnly: boolean;
}

export function PracticalForm({ id, data, onChange, readOnly }: Props) {
  const page = PRACTICALS[id];
  function renderField(row: string, col: Column) {
    if (col.derive) {
      const result = col.derive(data, row);
      return (
        <div key={col.label} className="min-w-0 flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-slate-600">{col.label} · خودکار</span>
          <output dir="ltr" className="rounded-xl bg-amber-50 border border-amber-200 font-bold px-3 py-2 text-sm min-h-11 flex items-center justify-center">
            {result ? toPersianDigits(result) : '—'}
          </output>
        </div>
      );
    }
    const key = row + col.key;
    const props = {
      label: col.label, readOnly, value: data[key] ?? '',
      onChange: (v: string) => onChange({ ...data, [key]: v }),
    };
    const numeric = col.kind === 'number' || col.kind === 'code';
    return (
      <div key={key} className={col.kind === 'notes' ? 'col-span-full' :
        numeric ? 'min-w-0' : 'min-w-0 col-span-2'}>
        {col.kind === 'notes'
          ? <FieldTextarea {...props} rows={2} />
          : <FieldInput {...props} dir={numeric || col.key === 'tds' ? 'ltr' : 'rtl'}
              inputMode={col.kind === 'number' ? 'decimal' : col.kind === 'code' ? 'numeric' : 'text'}
              placeholder={col.key === 'tds' ? '9.1 / 9.3' : undefined} />}
      </div>
    );
  }
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <div className="rounded-xl border-r-4 border-[#FACC15] bg-amber-50 px-4 py-3 text-sm leading-7">
        {page.intro}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {renderBasic('name', 'نام مهارت‌جو یا گروه')}
        {renderBasic('date', 'تاریخ تمرین')}
      </div>
      {page.blocks.map((block, i) => (
        <SectionBlock key={block.title} title={toPersianDigits(i+1) + '. ' + block.title} subtitle={block.help}>
          {block.rows.map(([prefix, rowLabel], rowIndex) => (
            <fieldset key={prefix} className={'min-w-0 ' + (rowIndex ? 'border-t border-slate-200 pt-3' : '')}>
              {rowLabel && <legend className="text-xs font-bold bg-slate-800 text-white px-3 py-1 mb-3 rounded-lg">
                {/^\d|^[۰-۹]/.test(rowLabel) ? 'ردیف ' : ''}{rowLabel}
                {id === 8 && i === 2 && data[prefix+'code'] && ' · کد ' + data[prefix+'code']}
              </legend>}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 items-end">
                {block.columns.map(col => renderField(prefix, col))}
              </div>
            </fieldset>
          ))}
          {id === 8 && i === 1 && <RatioPlot data={data} />}
          {id === 9 && i === 2 && data.cupbefore && data.cupafter && !block.columns[3].derive?.(data,'cup') && (
            <p role="alert" className="text-sm text-red-700">وزن‌ها را به گرم بازبینی کنید. فنجان با شیر باید سنگین‌تر از فنجان با شات خالص باشد.</p>
          )}
        </SectionBlock>
      ))}
      <p className="text-sm leading-7 text-slate-600 px-2">{page.reminder}</p>
    </div>
  );

  function renderBasic(key: string, label: string) {
    return <FieldInput label={label} value={data[key]} readOnly={readOnly} onChange={v => onChange({...data, [key]:v})} />;
  }
}
