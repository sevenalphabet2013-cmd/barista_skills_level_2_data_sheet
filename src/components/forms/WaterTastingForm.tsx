import React from 'react';
import { cupKeys, descriptors, differenceLabel, intensities, menuLabel, preferenceOptions,
  scaleLabel, tastingIntro, type WaterTasting } from '../../data/waterTasting';
import { FieldInput, FieldTextarea, SectionBlock, SegmentedChoice } from './FormPrimitives';

interface Props {
  data: WaterTasting;
  onChange: (data: WaterTasting) => void;
  readOnly: boolean;
}

export function WaterTastingForm({ data, onChange, readOnly }: Props) {
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <p className="rounded-xl border-r-4 border-[#FACC15] bg-amber-50 px-4 py-3 text-sm leading-7">
        {tastingIntro}
      </p>
      <FieldInput label="نام یا شناسهٔ مهارت‌جو" value={data.name} readOnly={readOnly}
        onChange={name => onChange({...data,name})} />
      {cupKeys.map((key,i) => {
        const cup = data[key];
        function field(id: keyof typeof cup, label: string, inputMode: 'text'|'numeric'|'decimal' = 'text') {
          return <FieldInput key={id} id={'water-'+key+'-'+id} label={label}
            value={cup[id]} readOnly={readOnly} inputMode={inputMode} dir={inputMode === 'text' ? 'rtl' : 'ltr'}
            onChange={v => onChange({...data,[key]:{...cup,[id]:v}})} />;
        }
        return (
          <SectionBlock key={key} title={preferenceOptions[i].label} subtitle={scaleLabel}>
            {field('code','کد سه‌رقمی فنجان','numeric')}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {intensities.map(([id,label]) => field(id, label, 'decimal'))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {descriptors.map(([id,label]) => field(id,label))}
            </div>
          </SectionBlock>
        );
      })}
      <SectionBlock title="مقایسه و انتخاب برای منو">
        <SegmentedChoice label={menuLabel} options={preferenceOptions.map((option,i) => {
          const code = i < 2 && data[cupKeys[i]].code.trim();
          return code && code.length === 3 ? {...option, label:option.label+' · '+code} : option;
        })} value={data.preference} readOnly={readOnly}
          onChange={preference => onChange({...data,preference})} />
        <FieldTextarea rows={2} label="دلیل انتخاب" value={data.reason} readOnly={readOnly}
          onChange={reason => onChange({...data,reason})} />
        <FieldTextarea rows={2} label={differenceLabel} value={data.difference} readOnly={readOnly}
          onChange={difference => onChange({...data,difference})} />
      </SectionBlock>
    </div>
  );
}
