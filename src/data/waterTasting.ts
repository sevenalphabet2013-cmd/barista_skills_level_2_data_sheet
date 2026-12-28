import { normalizeDigitsToAscii } from '../utils/baristaMath.ts';

export const intensities = [
  ['acidity','اسیدیته'], ['sweetness','شیرینی'], ['bitterness','تلخی'], ['body','تن‌واری (بادی)'],
] as const;
export const descriptors = [
  ['aroma1','توصیف عطری اول'], ['aroma2','توصیف عطری دوم'], ['texture','توصیف بافت'],
] as const;
export const preferenceOptions = [
  {value:'first', label:'فنجان اول'}, {value:'second', label:'فنجان دوم'},
  {value:'neither', label:'ترجیحی ندارم'},
];
export const tastingIntro = 'یک قهوه را با دو آب متفاوت و دستور عصاره‌گیری یکسان آماده کنید. کد سه‌رقمی هر فنجان را بنویسید و هر دو اسپرسو را پیش از گفت‌وگو با گروه، کور و مستقل ارزیابی کنید.';
export const scaleLabel = 'شدت را از ۰ (احساس نمی‌شود) تا ۱۵ (بسیار شدید) ثبت کنید.';
export const differenceLabel = 'اگر تفاوتی حس کردید، واضح‌ترین تفاوت چه بود؟';
export const menuLabel = 'برای منوی کافه کدام فنجان را انتخاب می‌کنید؟';
export const cupKeys = ['first','second'] as const;

export function createWaterTasting(name = '') {
  const cup = () => ({
    code:'', acidity:'', sweetness:'', bitterness:'', body:'', aroma1:'', aroma2:'', texture:'',
  });
  return { name, first:cup(), second:cup(), preference:'', reason:'', difference:'' };
}
export type WaterTasting = ReturnType<typeof createWaterTasting>;

export function waterSubmissionError(input: unknown): string | undefined {
  const data = input as Partial<WaterTasting>;
  const filled = (s: unknown) => typeof s === 'string' && s.trim().length > 0;
  if (!filled(data?.name)) return 'نام یا شناسهٔ خود را وارد کنید.';
  let previous = '';
  for (const [i,key] of cupKeys.entries()) {
    const cup = data[key];
    const label = preferenceOptions[i].label;
    const code = typeof cup?.code === 'string' ? normalizeDigitsToAscii(cup.code) : '';
    if (!/^\d{3}$/.test(code)) return 'کد ' + label + ' باید سه‌رقمی باشد.';
    if (previous === code) return 'کد دو فنجان باید متفاوت باشد.';
    previous = code;
    for (const [field,title] of intensities) {
      const score = typeof cup[field] === 'string' ? normalizeDigitsToAscii(cup[field]) : '';
      if (!/^\d+(\.\d+)?$/.test(score) || Number(score) > 15)
        return 'شدت ' + title + ' در ' + label + ' باید عددی از ۰ تا ۱۵ باشد.';
    }
    for (const [field,title] of descriptors) {
      if (!filled(cup[field])) return title + ' را برای ' + label + ' بنویسید.';
    }
  }
  if (!preferenceOptions.some(o => o.value === data.preference)) return 'انتخاب خود را برای منو مشخص کنید.';
  if (!filled(data.reason)) return 'دلیل انتخاب خود را بنویسید.';
}
