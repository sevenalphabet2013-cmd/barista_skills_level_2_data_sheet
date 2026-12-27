import React from 'react';
import { type Answers, type PracticalId, PRACTICALS } from '../../data/practicals';
import { toPersianDigits } from '../../utils/baristaMath';
import { RatioPlot } from '../RatioPlot';

export function PracticalPrint({ id, data }: { id: PracticalId; data: Answers }) {
  const page = PRACTICALS[id];
  return (
    <>
      <div className="print-overview">
        <p>{page.intro}</p>
        <div className="flex gap-6 mt-1.5">
          <div className="flex-1 border-b border-dotted border-slate-400">مهارت‌جو یا گروه　{data.name}</div>
          <div className="w-1/3 border-b border-dotted border-slate-400">تاریخ تمرین　{data.date}</div>
        </div>
      </div>
      {page.blocks.map((block, i) => {
        const labels = !!block.rows[0][1];
        return (
          <React.Fragment key={block.title}>
            <div className="print-practical">
              <h3><span>{toPersianDigits(i+1)}</span> {block.title}</h3>
              {block.help && <p>{block.help}</p>}
              <table className="ds-table">
                <thead><tr>
                  {labels && <th>{id === 11 && i === 4 ? 'موضوع' : 'ردیف'}</th>}
                  {block.columns.map(col => <th key={col.label} style={{width:col.width+'%'}}>{col.label}</th>)}
                </tr></thead>
                <tbody>
                  {block.rows.map(([row, label]) => (
                    <tr key={row}>
                      {labels && <td className="text-center font-bold bg-slate-100">{label}</td>}
                      {block.columns.map(col => (
                        <td key={col.label} dir={col.derive || col.kind === 'number' || col.key === 'tds' ? 'ltr' : 'auto'}
                          className={col.derive ? 'text-center bg-amber-50 font-bold' : 'whitespace-pre-wrap'}>
                          {col.derive ? toPersianDigits(col.derive(data,row)) : data[row+col.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {id === 8 && i === 1 && <RatioPlot data={data} />}
          </React.Fragment>
        );
      })}
    </>
  );
}
