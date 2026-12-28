import React from 'react';
import { WaterTastingForm } from './WaterTastingForm';
import type { WaterTasting } from '../../data/waterTasting';
import { PracticalForm } from './PracticalForm';
import type { Answers } from '../../data/practicals';
import type {
  AnySheetData,
  Sheet1Data,
  Sheet2Data,
  Sheet3Data,
  Sheet4Data,
  Sheet5Data,
  Sheet6Data,
  Sheet7Data,
  SheetId,
} from '../../types/barista';
import { Sheet1Form, Sheet2Form } from './Sheet1And2Forms';
import { Sheet3Form, Sheet4Form } from './Sheet3And4Forms';
import { Sheet5Form, Sheet6Form, Sheet7Form } from './Sheet5To7Forms';

interface ExerciseFormRendererProps {
  sheetId: SheetId;
  data: AnySheetData;
  onChange: (next: AnySheetData) => void;
  readOnly: boolean;
}

export function ExerciseFormRenderer({
  sheetId,
  data,
  onChange,
  readOnly,
}: ExerciseFormRendererProps) {
  switch (sheetId) {
    case 12:
      return <WaterTastingForm data={data as WaterTasting} onChange={onChange} readOnly={readOnly} />;
    case 8: case 9: case 10: case 11:
      return <PracticalForm id={sheetId} data={data as Answers} onChange={onChange} readOnly={readOnly} />;
    case 1:
      return (
        <Sheet1Form
          data={data as Sheet1Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case 2:
      return (
        <Sheet2Form
          data={data as Sheet2Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case 3:
      return (
        <Sheet3Form
          data={data as Sheet3Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case 4:
      return (
        <Sheet4Form
          data={data as Sheet4Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case 5:
      return (
        <Sheet5Form
          data={data as Sheet5Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case 6:
      return (
        <Sheet6Form
          data={data as Sheet6Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
    case 7:
      return (
        <Sheet7Form
          data={data as Sheet7Data}
          onChange={onChange}
          readOnly={readOnly}
        />
      );
  }
}
