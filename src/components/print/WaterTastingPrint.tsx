import React from 'react';
import { cupKeys, descriptors, differenceLabel, intensities, menuLabel, preferenceOptions,
  scaleLabel, tastingIntro, type WaterTasting } from '../../data/waterTasting';

export function WaterTastingPrint({ data }: { data: WaterTasting }) {
  return <>
    <div className="print-overview">{tastingIntro}</div>
    <div className="text-xs font-semibold flex items-center gap-3">
      نام یا شناسهٔ مهارت‌جو
      <span className="grow border-b border-dashed border-slate-400 min-h-6">{data.name}</span>
    </div>
    <section className="print-practical">
      <h3><span>۱</span> ارزیابی فردی دو فنجان</h3>
      <p>{scaleLabel} برای هر فنجان دو توصیف عطری و یک توصیف برای بافت بنویسید.</p>
      <table className="ds-table text-center">
        <thead><tr>
          <th style={{width:'26%'}}>ویژگی</th><th>فنجان اول</th><th>فنجان دوم</th>
        </tr></thead>
        <tbody>
          {([['code','کد سه‌رقمی فنجان'], ...intensities, ...descriptors] as const).map(([field,label]) => (
            <tr key={field}>
              <td className="font-bold">{label}</td>
              {cupKeys.map(k => <td key={k} className={field === 'code' ? 'font-bold bg-amber-50' : ''}>
                {data[k][field]}
              </td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    <section className="print-practical">
      <h3><span>۲</span> {menuLabel}</h3>
      <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-5 py-3 text-xs">
        {preferenceOptions.map(({value,label}) => (
          <div className="flex items-center gap-2" key={value}>
            <span className={'print-check-box '+(data.preference===value ? 'checked' : '')}>
              {data.preference===value ? '✓' : ''}
            </span>
            {label}
          </div>
        ))}
      </div>
      <div className="text-xs font-semibold mt-3">دلیل انتخاب</div>
      <div className="min-h-16 border-b border-dashed border-slate-400 text-xs py-2 whitespace-pre-wrap">{data.reason}</div>
    </section>
    <section className="print-practical">
      <h3><span>۳</span> {differenceLabel}</h3>
      <div className="min-h-16 border-b border-dashed border-slate-400 text-xs py-2 whitespace-pre-wrap">{data.difference}</div>
    </section>
  </>;
}
