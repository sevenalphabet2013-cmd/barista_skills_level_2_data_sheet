import { parseNumericInput, toPersianDigits } from './baristaMath.ts';

export const CHART_BOUNDS = {
  eyMin: 14,
  eyMax: 25,
  tdsMin: 4.5,
  tdsMax: 17,
  svgWidth: 740,
  svgHeight: 490,
  plotLeft: 78,
  plotRight: 636,
  plotTop: 34,
  plotBottom: 418,
} as const;

export const TYPICAL_ESPRESSO_ZONE = {
  eyMin: 18,
  eyMax: 22,
  tdsMin: 8,
  tdsMax: 12,
} as const;

export interface RatioLineSpec {
  ratio: number;
  code: string;
  subLabelEn: string;
  subLabelFa: string;
  emphasized: boolean;
}

export const BREW_RATIO_LINES: RatioLineSpec[] = [
  { ratio: 1, code: '1:1', subLabelEn: 'Ristretto', subLabelFa: 'ریسترتو', emphasized: true },
  { ratio: 1.5, code: '1:1.5', subLabelEn: '', subLabelFa: '', emphasized: false },
  { ratio: 2, code: '1:2', subLabelEn: 'Espresso', subLabelFa: 'اسپرسو', emphasized: true },
  { ratio: 2.5, code: '1:2.5', subLabelEn: '', subLabelFa: '', emphasized: false },
  { ratio: 3, code: '1:3', subLabelEn: 'Lungo', subLabelFa: 'لونگو', emphasized: true },
];

export type ExtractionStatus = 'under' | 'optimal' | 'over';
export type StrengthStatus = 'weak' | 'optimal' | 'strong';

export interface EvaluatedShot {
  dose: number;
  beverage: number;
  tds: number;
  ey: number;
  ratio: number;
  ratioLabel: string;
  styleLabelFa: string;
  inTypicalZone: boolean;
  extractionStatus: ExtractionStatus;
  strengthStatus: StrengthStatus;
  zoneTitleFa: string;
  guidanceFa: string;
  isOutOfBounds: boolean;
  svgX: number;
  svgY: number;
}

export interface PlottedShot extends EvaluatedShot {
  id: string;
  label: string;
}

export function mapEyToSvgX(ey: number): number {
  const { eyMin, eyMax, plotLeft, plotRight } = CHART_BOUNDS;
  const clamped = Math.max(eyMin, Math.min(eyMax, ey));
  const t = (clamped - eyMin) / (eyMax - eyMin);
  return Number((plotLeft + t * (plotRight - plotLeft)).toFixed(2));
}

export function mapTdsToSvgY(tds: number): number {
  const { tdsMin, tdsMax, plotTop, plotBottom } = CHART_BOUNDS;
  const clamped = Math.max(tdsMin, Math.min(tdsMax, tds));
  const t = (clamped - tdsMin) / (tdsMax - tdsMin);
  return Number((plotBottom - t * (plotBottom - plotTop)).toFixed(2));
}

export interface RatioRayGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  endEy: number;
  endTds: number;
  exitsTop: boolean;
}

/**
 * Computes exact clipped line segment for TDS = EY / ratio inside CHART_BOUNDS.
 */
export function computeRatioRayGeometry(ratio: number): RatioRayGeometry | null {
  if (!Number.isFinite(ratio) || ratio <= 0) return null;
  const { eyMin, eyMax, tdsMin, tdsMax } = CHART_BOUNDS;
  const eyStart = Math.max(eyMin, tdsMin * ratio);
  const eyEnd = Math.min(eyMax, tdsMax * ratio);
  if (eyStart >= eyEnd) return null;

  const tdsStart = eyStart / ratio;
  const tdsEnd = eyEnd / ratio;
  const exitsTop = tdsEnd >= tdsMax - 0.001;

  return {
    x1: mapEyToSvgX(eyStart),
    y1: mapTdsToSvgY(tdsStart),
    x2: mapEyToSvgX(eyEnd),
    y2: mapTdsToSvgY(tdsEnd),
    endEy: Number(eyEnd.toFixed(2)),
    endTds: Number(tdsEnd.toFixed(2)),
    exitsTop,
  };
}

export function formatBrewRatio(ratio: number): string {
  const fixed = ratio.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  return `1:${fixed}`;
}

export function getEspressoStyleLabel(ratio: number): string {
  if (ratio <= 1.35) return 'ریسترتو (Ristretto)';
  if (ratio <= 2.35) return 'اسپرسو استاندارد (Espresso)';
  if (ratio <= 3.25) return 'لونگو (Lungo)';
  return 'آلونژه / بسیار رقیق';
}

export function evaluateEspressoShot(
  doseInput: string | number,
  beverageInput: string | number,
  tdsInput: string | number,
): EvaluatedShot | null {
  const dose = parseNumericInput(doseInput);
  const beverage = parseNumericInput(beverageInput);
  const tds = parseNumericInput(tdsInput);

  if (
    dose === null ||
    beverage === null ||
    tds === null ||
    dose <= 0 ||
    beverage <= 0 ||
    tds <= 0 ||
    tds > 40
  ) {
    return null;
  }

  const ey = Number(((tds * beverage) / dose).toFixed(2));
  const ratio = Number((beverage / dose).toFixed(2));
  const ratioLabel = formatBrewRatio(ratio);
  const styleLabelFa = getEspressoStyleLabel(ratio);

  const extractionStatus: ExtractionStatus =
    ey < TYPICAL_ESPRESSO_ZONE.eyMin
      ? 'under'
      : ey > TYPICAL_ESPRESSO_ZONE.eyMax
        ? 'over'
        : 'optimal';

  const strengthStatus: StrengthStatus =
    tds < TYPICAL_ESPRESSO_ZONE.tdsMin
      ? 'weak'
      : tds > TYPICAL_ESPRESSO_ZONE.tdsMax
        ? 'strong'
        : 'optimal';

  const inTypicalZone = extractionStatus === 'optimal' && strengthStatus === 'optimal';

  let zoneTitleFa = 'در ناحیه استاندارد اسپرسو';
  let guidanceFa =
    'تعادل مطلوب بین بازده عصاره‌گیری (۱۸ تا ۲۲٪) و غلظت (۸ تا ۱۲٪). برای ریزتنظیم طعم، فقط یک متغیر را اندکی تغییر دهید.';

  if (!inTypicalZone) {
    if (extractionStatus === 'under' && strengthStatus === 'strong') {
      zoneTitleFa = 'غلیظ و کم‌عصاره (محدوده ریسترتو)';
      guidanceFa =
        'بازده عصاره‌گیری پایین و غلظت بالا است؛ ممکن است طعم تیز و ترش شود. افزایش وزن نوشیدنی (نسبت بازتر) هم EY را بالا می‌برد و هم غلظت را متعادل می‌کند.';
    } else if (extractionStatus === 'under' && strengthStatus === 'weak') {
      zoneTitleFa = 'رقیق و کم‌عصاره';
      guidanceFa =
        'هم غلظت و هم بازده پایین است (احتمال آسیاب بیش‌ازحد درشت یا چنلینگ). آسیاب را ریزتر کنید و توزیع/تمپ را بررسی کنید.';
    } else if (extractionStatus === 'under') {
      zoneTitleFa = 'کم‌عصاره (Under-Extracted)';
      guidanceFa =
        'بازده عصاره‌گیری کمتر از ۱۸٪ است. آسیاب را کمی ریزتر کنید یا زمان تماس/نسبت خروجی را کمی افزایش دهید تا شیرینی آزاد شود.';
    } else if (extractionStatus === 'over' && strengthStatus === 'strong') {
      zoneTitleFa = 'غلیظ و بیش‌عصاره';
      guidanceFa =
        'بازده بالای ۲۲٪ و غلظت بالای ۱۲٪ می‌تواند تلخی و گسی ایجاد کند. آسیاب را درشت‌تر کنید و نسبت را کمی متعادل‌تر تنظیم کنید.';
    } else if (extractionStatus === 'over' && strengthStatus === 'weak') {
      zoneTitleFa = 'رقیق و بیش‌عصاره (محدوده لونگو)';
      guidanceFa =
        'خروجی بالا باعث افت غلظت و افزایش بیش‌ازحد استخراج شده است. وزن نوشیدنی را کاهش دهید یا آسیاب را کمی درشت‌تر کنید.';
    } else if (extractionStatus === 'over') {
      zoneTitleFa = 'بیش‌عصاره (Over-Extracted)';
      guidanceFa =
        'بازده عصاره‌گیری بالاتر از ۲۲٪ است و احتمال تلخی یا خشکی پس‌مزه دارد. آسیاب را کمی درشت‌تر کنید یا خروجی را کاهش دهید.';
    } else if (strengthStatus === 'strong') {
      zoneTitleFa = 'بازده متعادل · غلظت بالا';
      guidanceFa =
        'عصاره‌گیری در بازه مطلوب ۱۸ تا ۲۲٪ است اما نوشیدنی بسیار غلیظ است. برای اسپرسوی کلاسیک، کمی نسبت دم‌آوری را بازتر کنید.';
    } else {
      zoneTitleFa = 'بازده متعادل · غلظت پایین (لونگو)';
      guidanceFa =
        'عصاره‌گیری در بازه ۱۸ تا ۲۲٪ است اما بافت نوشیدنی رقیق‌تر از اسپرسوی استاندارد است. برای تن‌واری بیشتر، وزن خروجی را کاهش دهید.';
    }
  }

  const isOutOfBounds =
    ey < CHART_BOUNDS.eyMin ||
    ey > CHART_BOUNDS.eyMax ||
    tds < CHART_BOUNDS.tdsMin ||
    tds > CHART_BOUNDS.tdsMax;

  return {
    dose,
    beverage,
    tds,
    ey,
    ratio,
    ratioLabel,
    styleLabelFa,
    inTypicalZone,
    extractionStatus,
    strengthStatus,
    zoneTitleFa,
    guidanceFa,
    isOutOfBounds,
    svgX: mapEyToSvgX(ey),
    svgY: mapTdsToSvgY(tds),
  };
}

export function createClassroomDemoShots(): PlottedShot[] {
  const presets = [
    { id: 'demo-ristretto', label: 'ریسترتو ۱:۱', dose: 20, beverage: 20, tds: 15.0 },
    { id: 'demo-espresso', label: 'اسپرسو ۱:۲', dose: 20, beverage: 40, tds: 9.65 },
    { id: 'demo-lungo', label: 'لونگو ۱:۳', dose: 20, beverage: 60, tds: 6.95 },
  ];
  return presets
    .map((p) => {
      const evaluated = evaluateEspressoShot(p.dose, p.beverage, p.tds);
      if (!evaluated) return null;
      return {
        ...evaluated,
        id: p.id,
        label: p.label,
      };
    })
    .filter((item): item is PlottedShot => item !== null);
}

export function formatFaDecimal(value: number, maxDecimals = 2): string {
  const rounded = Number(value.toFixed(maxDecimals));
  return toPersianDigits(String(rounded).replace('.', '٫'));
}
