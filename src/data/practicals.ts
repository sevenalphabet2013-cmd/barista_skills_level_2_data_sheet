import { calculateBrewRatio, calculateEY, normalizeDigitsToAscii, parseAverageTdsFromReadings } from '../utils/baristaMath.ts';

export type PracticalId = 8 | 9 | 10 | 11;
export type Answers = Record<string, string>;
type Derive = (data: Answers, row: string) => string;
export interface Column {
  key: string;
  label: string;
  width: number;
  kind?: 'number' | 'code' | 'notes';
  derive?: Derive;
}
export interface Block {
  title: string;
  help?: string;
  rows: [string, string][];
  columns: Column[];
}
export interface Practical {
  intro: string;
  blocks: Block[];
  reminder: string;
}

const field = (key: string, label: string, width: number, kind?: Column['kind']): Column => ({ key, label, width, kind });
const number = (key: string, label: string, width: number) => field(key, label, width, 'number');
const computed = (label: string, width: number, derive: Derive): Column => ({ key: '', label, width, derive });
const note = (key: string, label: string, width: number) => field(key, label, width, 'notes');
const single = (key: string): Block['rows'] => [[key, '']];
const trials: Block['rows'] = [['first', '۱'], ['second', '۲']];
const dose = number('dose', 'دوز (g)', 9);
const weight = number('out', 'خروجی (g)', 10);
const seconds = number('sec', 'زمان (s)', 9);
const code = field('code', 'کد سه‌رقمی', 14, 'code');
const ratio = computed('نسبت', 11, (a, r) => calculateBrewRatio(a[r+'dose'], a[r+'out']) ?? '');
const meanTds = (a: Answers, row: string) => parseAverageTdsFromReadings(a[row+'tds']);
const mean = computed('میانگین ٪', 11, (a, r) => meanTds(a, r)?.toString() ?? '');
const ey = computed('EY ٪', 10, (a, r) => {
  const tds = meanTds(a,r);
  return tds === null ? '' : calculateEY(tds, a[r+'out'], a[r+'dose'])?.toString() ?? '';
});
function difference(a: string, b: string) {
  const values = [a,b].map(v => normalizeDigitsToAscii(v ?? ''));
  if (!values.every(v => /^\d+(?:\.\d+)?$/.test(v) && Number.isFinite(Number(v)))) return '';
  const grams = Number(values[0]) - Number(values[1]);
  return grams < 0 ? '' : String(Number(grams.toFixed(2)));
}
const cups: Block['rows'] = [['pure', 'خالص'], ['milky', 'با شیر']];
const shots: Block['rows'] = [['r1','۱'],['r2','۲'],['r3','۳'],['r4','۴']];

// Each row/column pair maps to exactly one stored answer. Computed cells are
// derived for entry, review and print alike and never count as user input.
export const PRACTICALS: Record<PracticalId, Practical> = {
  8: {
    intro: 'چهار خروجی متفاوت را با دوز و درجهٔ آسیاب ثابت مقایسه کنید. نسبت‌ها را با مدرس تعیین کنید و انتخاب نهایی را با چشیدن توضیح دهید.',
    blocks: [
      { title: 'شرایط ثابت آزمون', rows: single('base'),
        columns: [field('coffee','قهوه و تاریخ برشت',23),field('grinder','آسیاب و درجه',20),field('basket','بسکت',14),
          number('temp','دما (°C)',12),field('target','طعم هدف برای منو',31)] },
      { title: 'چهار شات و ثبت غلظت و بازده', rows: shots,
        help: 'وزن واقعی خروجی را بنویسید. کل شات را هم بزنید و دو یا سه خوانش TDS را با / جدا کنید. بازده برابر است با میانگین TDS ضربدر خروجی تقسیم بر دوز.',
        columns: [field('code','کد',9,'code'),dose,weight,ratio,seconds,field('tds','خوانش‌های TDS ٪',23),mean,ey] },
      { title: 'چشیدن در دمای نزدیک و مقایسه با کنترل‌چارت', rows: shots,
        columns: [field('strength','غلظت ادراک‌شده',18), field('taste','شدت طعم و ویژگی غالب',25),field('body','تن‌واری و بافت',23),field('end','تعادل و پس‌مزه',26)] },
      { title: 'بررسی کرما روی یک شات', rows: single('crema'),
        columns: [field('code','کد شات',13), note('look','پیش از هم زدن، رنگ، ضخامت و سرعت فرونشستن',41),
          note('taste','پس از هم زدن، شیرینی، تلخی و خشکی پایان',46)] },
      { title: 'انتخاب رسپی و آزمون بعدی', rows: single('pick'),
        columns: [field('ratio','کد و نسبت منتخب',20),note('why','کدام مشاهدهٔ حسی انتخاب شما را توضیح می‌دهد؟',42),
          note('change','یک تغییر بعدی و نتیجهٔ مورد انتظار',38)] },
    ],
    reminder: 'روی کنترل‌چارت، محور افقی بازده استخراج و محور عمودی غلظت است. شدت طعم و تن‌واری را جدا از این دو عدد بسنجید.',
  },
  9: {
    intro: 'دو شات مشابه بگیرید. یکی را خالص و دیگری را با وزن مشخصی از شیر، در اندازهٔ واقعی سرو، بچشید.',
    blocks: [
      { title: 'اطلاعات روی بستهٔ شیر', rows: single('milk'),
        help: 'همهٔ عبارت‌های روی بسته را ثبت کنید. پاستوریزه، فرادما، ESL و هموژنیزه را از هم تفکیک کنید.',
        columns: [field('brand','نام محصول',19),field('process','نوع پردازش',22),number('fat','چربی ٪',10),number('protein','پروتئین ٪',12),
          field('sugar','قند یا لاکتوز',14),field('storage','شرایط نگهداری',23)] },
      { title: 'کنترل شباهت دو شات', rows: cups,
        columns: [field('coffee','قهوه و درجهٔ آسیاب',23),dose,weight,seconds,number('temp','دما (°C)',12),field('flow','جریان و تفاوت احتمالی',23)] },
      { title: 'وزن شیر مصرفی در فنجان', rows: single('cup'),
        help: 'وزن ظرف را در هر دو اندازه‌گیری یکسان در نظر بگیرید. وزن فنجان با شات را از وزن همان فنجان پس از ریختن شیر کم کنید.',
        columns: [number('size','ظرفیت فنجان (ml)',20),number('before','فنجان با شات (g)',20),number('after','فنجان با نوشیدنی (g)',22),
          computed('شیر واقعی (g)',16,a => difference(a.cupafter,a.cupbefore)),field('texture','بافت در پیچر',22)] },
      { title: 'ارزیابی حسی در اندازهٔ سرو', rows: cups,
        columns: [field('acid','تیزی اسیدیته',15),field('bitter','شدت تلخی',14),field('sweet','شیرینی',13),
          field('feel','نرمی و پوشانندگی',21),field('clarity','وضوح عطر قهوه',23)] },
      { title: 'تصمیم برای منو', rows: single('pick'),
        columns: [note('aroma','کدام عطر پس از افزودن شیر باقی ماند؟',33),note('balance','اثر شیر بر تعادل و بافت چه بود؟',32),
          note('next','چه چیزی را در تکرار بعدی می‌سنجید؟',35)] },
    ],
    reminder: 'اگر عطر قهوه کم‌رنگ شد، وزن واقعی شیر مصرفی را پیش از تغییر درجهٔ آسیاب بررسی کنید.',
  },
  10: {
    intro: 'یک نوشیدنی شیری از منو انتخاب کنید. با دو اجرای قابل مقایسه، کیفیت میکروفوم، کنترل ریزش و وضوح قهوه را بسنجید.',
    blocks: [
      { title: 'تعریف نوشیدنی هدف', rows: single('goal'),
        columns: [field('drink','نام نوشیدنی',21),number('size','حجم فنجان (ml)',18),field('milk','نوع شیر',16),field('texture','بافت مطلوب',22),field('taste','طعم مورد انتظار',23)] },
      { title: 'بخاردهی و کیفیت میکروفوم', rows: trials,
        columns: [number('milk','شیر اولیه (g)',14),number('start','دمای آغاز (°C)',15),number('end','دمای پایان (°C)',15),
          field('air','هوادهی و گردش شیر',22),field('foam','براقیت، حباب و پایداری',26)] },
      { title: 'ریزش و لاته‌آرت', rows: trials,
        columns: [field('design','طرح انتخابی',17),field('flow','ارتفاع و سرعت ریزش',23),field('pattern','تقارن و وضوح طرح',23),
          field('issue','مشاهدهٔ حین ریزش و اصلاح',29)] },
      { title: 'کالیبراسیون رسپی در فنجان', rows: trials,
        help: 'بین دو اجرا یک عامل را تغییر دهید. وزن شیری را بنویسید که واقعاً وارد فنجان شده است.',
        columns: [dose,weight,seconds,number('poured','شیر واقعی (g)',15),field('change','عامل تغییر',19),field('taste','وضوح قهوه، شیرینی و بافت',30)] },
      { title: 'رسپی منتخب برای اجرای مستقل', rows: single('final'),
        columns: [note('recipe','دوز، خروجی، زمان و وزن شیر',32),note('pour','نشانهٔ پایان بخاردهی و روش ریزش',32),
          note('reason','دلیل انتخاب و معیار پذیرش فنجان',36)] },
    ],
    reminder: 'پیش از سرو، بافت شیر در پیچر و طعم نوشیدنی در فنجان را جداگانه بررسی کنید.',
  },
  11: {
    intro: 'سفارش‌های تعیین‌شده را مستقل اجرا کنید. در پایان، اطلاعات لازم برای تکرار رسپی و اولین کنترل شیفت بعد را تحویل دهید.',
    blocks: [
      { title: 'برنامهٔ اجرای مستقل سفارش‌ها', rows: single('service'),
        columns: [field('station','ایستگاه و شیفت',22),note('sequence','ترتیب کار و آماده‌سازی ایستگاه',43),note('check','معیار پذیرش پیش از تحویل',35)] },
      { title: 'ثبت سفارش‌ها و کنترل سرو', rows: [['order1','۱'],['order2','۲'],['order3','۳']],
        columns: [field('drink','نوشیدنی و اندازه',20),field('recipe','رسپی اجراشده',21),field('time','آغاز و تحویل',16),
          field('result','طعم و بافت',17),field('fix','تأیید یا اصلاح',18)] },
      { title: 'اطلاعات تحویل شیفت', rows: single('handover'),
        columns: [field('barista','نام باریستا',23),field('time','تاریخ و ساعت ثبت',22),field('batch','قهوه، بسته و تاریخ برشت',30),field('gear','آسیاب، گروپ و بسکت',25)] },
      { title: 'رسپی مرجع اسپرسوی خالص', rows: single('ref'),
        columns: [field('grind','تنظیم دقیق آسیاب',23),dose,weight,ratio,seconds,number('temp','دما (°C)',13), field('taste','طعم مرجع و پایان جرعه',25)] },
      { title: 'گزارش شیفت و اقدام نفر بعد', rows: [['gear','قهوه و تجهیزات'],['recipe','رسپی'],['taste','طعم مرجع'],['next','کنترل بعدی']],
        help: 'آنچه اتفاق افتاد را از کاری که نفر بعد باید انجام دهد جدا کنید. زمان یا نشانهٔ تکرار کنترل را هم بنویسید.',
        columns: [field('log','مشاهدهٔ ثبت‌شده در این شیفت',39),field('action','اقدام نفر بعد و زمان کنترل',39)] },
    ],
    reminder: 'با خواندن برگه بررسی کنید که نفر بعد بتواند یک شات تأییدی بگیرد، آن را با مرجع بچشد و دربارهٔ تغییر تصمیم بگیرد.',
  },
};

export function createPractical(id: PracticalId, traineeName = ''): Answers {
  const values: Answers = { name: traineeName, date: '' };
  for (const block of PRACTICALS[id].blocks) {
    for (const [prefix] of block.rows) {
      for (const col of block.columns) if (!col.derive) values[prefix + col.key] = '';
    }
  }
  return values;
}
