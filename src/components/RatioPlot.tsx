import React from 'react';
import { PRACTICALS, type Answers } from '../data/practicals';
import { parseAverageTdsFromReadings, toPersianDigits } from '../utils/baristaMath';
import {
  BREW_RATIO_LINES, CHART_BOUNDS as bounds, TYPICAL_ESPRESSO_ZONE as zone,
  computeRatioRayGeometry, evaluateEspressoShot, mapEyToSvgX as x, mapTdsToSvgY as y,
} from '../utils/controlChartMath';

const colors = ['#1e293b', '#a5430a', '#006960', '#6742a3'];

export function RatioPlot({ data }: { data: Answers }) {
  const samples = PRACTICALS[8].blocks[1].rows.map(([r, label], index) => {
    const value = parseAverageTdsFromReadings(data[r+'tds']);
    const shot = value === null ? null : evaluateEspressoShot(data[r+'dose'], data[r+'out'], value);
    return { label, shot, color: colors[index] };
  });
  const { plotLeft: l, plotRight: r, plotTop: t, plotBottom: b } = bounds;
  return (
    <div className="ratio-plot rounded-xl p-3 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
      <svg style={{direction:"ltr"}} role="img" aria-label="کنترل‌چارت چهار شات بر حسب بازده استخراج و غلظت"
        viewBox="0 0 740 490" className="w-full sm:w-3/5" fontSize="22" fill="#334155">
        <rect x={x(zone.eyMin)} y={y(zone.tdsMax)} width={x(zone.eyMax)-x(zone.eyMin)}
          height={y(zone.tdsMin)-y(zone.tdsMax)} fill="#fff5c3" stroke="#d99c00" strokeDasharray="7 5"/>
        {[14,16,18,20,22,24,25].map(n => <g key={n}>
          <line x1={x(n)} x2={x(n)} y1={t} y2={b} stroke="#cbd5e1"/>
          <text x={x(n)} y={b+28} textAnchor="middle">{n}</text></g>)}
        {[5,7,9,11,13,15,17].map(n => <g key={n}>
          <line x1={l} x2={r} y1={y(n)} y2={y(n)} stroke="#cbd5e1"/>
          <text x={l-12} y={y(n)+7} textAnchor="end">{n}</text></g>)}
        <text transform="translate(24,225) rotate(-90)" textAnchor="middle">TDS (%)</text>
        <text x={(l+r)/2} y={482} textAnchor="middle">EY (%)</text>
        {BREW_RATIO_LINES.map(spec => {
          const ray = computeRatioRayGeometry(spec.ratio);
          return ray && <g key={spec.code}>
            <line x1={ray.x1} x2={ray.x2} y1={ray.y1} y2={ray.y2} stroke="#64748b" strokeWidth="2"/>
            <text x={ray.x2+9} y={ray.y2+5}>{spec.code}</text>
          </g>;
        })}
        {samples.map(({label,shot,color}) => shot && !shot.isOutOfBounds && (
          <g key={label} transform={'translate('+shot.svgX+','+shot.svgY+')'}>
            <circle r="17" fill={color} stroke="white" strokeWidth="2"/>
            <text fill="white" textAnchor="middle" y="7" fontWeight="bold">{label}</text>
          </g>
        ))}
      </svg>
      <div className="space-y-2 text-xs w-full sm:flex-1">
        <strong>کنترل‌چارت چهار شات</strong>
        <p className="text-slate-600 leading-relaxed">هر نقطه با شمارهٔ ردیف مشخص می‌شود. ناحیهٔ زرد محدودهٔ رایج اسپرسو را نشان می‌دهد.</p>
        {samples.map(({label,shot,color}) => shot && <div key={label} style={{color}} className="font-bold">
          {label} · <bdi dir="ltr">{toPersianDigits('EY '+shot.ey+'% · TDS '+shot.tds+'%')}</bdi>
          {shot.isOutOfBounds && ' (بیرون نمودار)'}
        </div>)}
      </div>
    </div>
  );
}
