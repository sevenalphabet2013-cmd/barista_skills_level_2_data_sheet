import { createWaterTasting } from './waterTasting.ts';
import { createPractical } from './practicals.ts';
import { toPersianDigits } from '../utils/baristaMath.ts';
import type {
  Sheet1Data,
  Sheet2Data,
  Sheet3Data,
  Sheet4Data,
  Sheet5Data,
  Sheet6Data,
  Sheet7Data,
  SheetId,
  SheetMetadata,
  SheetPayloadMap,
} from '../types/barista';

export const DEFAULT_ACADEMY_NAME = 'کیا آکادمی | مهارت‌های باریستا (سطح ۲)';

// Keys follow the database, not the printed numbers. Key 3 is the old DS-04.
export const ORIGINAL_SHEET_IDS: SheetId[] = [1, 2, 8, 3, 4, 5, 6, 7, 9, 10, 11];
export const SHEET_IDS: SheetId[] = [1, 2, 8, 12, 4, 5, 9];
// The same stored response can appear on different pages in the two editions.
function displayNumber(id: SheetId, original: boolean) {
  const preferred = original ? ORIGINAL_SHEET_IDS : SHEET_IDS;
  const fallback = original ? SHEET_IDS : ORIGINAL_SHEET_IDS;
  return (preferred.includes(id) ? preferred : fallback).indexOf(id) + 1;
}
export const sheetNumber = (id: SheetId, original = false) => toPersianDigits(displayNumber(id, original));
export const sheetCount = toPersianDigits(SHEET_IDS.length);
export const isSheetId = (id: number): id is SheetId => id === 12 || ORIGINAL_SHEET_IDS.includes(id as SheetId);
export const isAssignedSheet = (id: number): id is SheetId => SHEET_IDS.includes(id as SheetId);
export const sheetCode = (id: SheetId, original = false) => 'DS-' + String(displayNumber(id, original)).padStart(2, '0');

export function assignedEntries<T extends object>(entries: T) {
  return Object.fromEntries(Object.entries(entries).filter(([id]) => isAssignedSheet(Number(id))));
}

export const SHEET_METADATA: Record<SheetId, SheetMetadata> = {
  1: {
    id: 1,
    code: sheetCode(1),
    shortTitle: 'تکرارپذیری آماده‌سازی بستر قهوه',
    fullTitle: 'آزمایش تکرارپذیری آماده‌سازی بستر قهوه (روش معمول در برابر WDT)',
    sessionLabel: 'جلسهٔ اول · آسیاب و آماده‌سازی بستر قهوه',
    slideRef: 'اسلایدهای ۱۵ تا ۱۹ و ۲۵ تا ۲۷',
    questionOrGoal:
      'کدام روش توزیع روی همین آسیاب و بسکت، تکرارپذیری بهتر (دامنه نوسان کمتر)، بازده استخراج (EY) بالاتر و طعم نزدیک‌تر به هدف ایجاد می‌کند؟',
  },
  2: {
    id: 2,
    code: sheetCode(2),
    shortTitle: 'پروفایل و رفراکتومتر',
    fullTitle: 'آزمایش مقایسه پروفایل‌های عصاره‌گیری با رفراکتومتر',
    sessionLabel: 'جلسهٔ اول · پروفایل و رفراکتومتری',
    slideRef: 'اسلایدهای ۲۸ تا ۳۵',
    questionOrGoal:
      'مقایسه پروفایل پایه ۹ بار تخت با یک پروفایل مدرن همراه با پروتکل رفراکتومتری و چشیدن کور.',
  },
  8: {
    id: 8, code: sheetCode(8),
    shortTitle: 'چهار نسبت دم‌آوری و کنترل‌چارت',
    fullTitle: 'مقایسهٔ چهار نسبت، تحلیل غلظت و بازده و بررسی کرما',
    sessionLabel: 'جلسهٔ اول · سازوکار عصاره‌گیری',
    slideRef: 'اسلایدهای ۲، ۳۱ تا ۳۴ و ۳۶ تا ۳۷',
    questionOrGoal: 'کدام نسبت با طعم هدف سازگارتر است؟',
  },
  12: {
    id: 12, code: sheetCode(12),
    shortTitle: 'یک قهوه، دو آب',
    fullTitle: 'یک قهوه، دو آب | ارزیابی کور دو اسپرسو',
    sessionLabel: 'جلسهٔ دوم · تأثیر آب بر طعم اسپرسو',
    slideRef: 'فرم فردی مهارت‌جو',
    questionOrGoal: 'تغییر آب چه اثری بر طعم و بافت اسپرسو دارد؟',
  },
  3: {
    id: 3,
    code: sheetCode(3),
    shortTitle: 'ارزیابی کیفیت آب',
    fullTitle: 'ارزیابی آب ورودی دستگاه و مقایسهٔ دو آب با TDS مشابه',
    sessionLabel: 'جلسهٔ دوم · آب و تأثیر آن بر کیفیت اسپرسو',
    slideRef: 'اسلایدهای ۳۹ و ۴۰',
    questionOrGoal:
      'سنجش تطابق آب ورودی با مشخصات مرجع دستگاه و آزمایش حسی تفاوت قلیائیت در دو آب با TDS برابر.',
  },
  4: {
    id: 4,
    code: sheetCode(4),
    shortTitle: 'ارزیابی حسی CVA',
    fullTitle: 'ارزیابی کور دو اسپرسو و تفکیک توصیف از قضاوت (CVA)',
    sessionLabel: 'جلسهٔ دوم · ارزیابی حسی تخصصی اسپرسو',
    slideRef: 'اسلایدهای ۴۱ تا ۴۶',
    questionOrGoal:
      'ثبت شدت و توصیف حسی دو نمونه کور روی مقیاس ۰ تا ۱۵ جدا از قضاوت کیفیت و انتخاب برای منو.',
  },
  5: {
    id: 5,
    code: sheetCode(5),
    shortTitle: 'آزمون مثلثی و عیب‌یابی',
    fullTitle: 'آزمون مثلثی و عیب‌یابی خارج از رسپی',
    sessionLabel: 'جلسهٔ دوم · تشریح شات و عیب‌یابی حسی',
    slideRef: 'اسلایدهای ۴۷ و ۴۸',
    questionOrGoal:
      'تشخیص فنجان متفاوت در دو راند آزمون مثلثی و ثبت چک‌لیست و گزارش ایرادهای خارج از رسپی.',
  },
  6: {
    id: 6,
    code: sheetCode(6),
    shortTitle: 'کالیبراسیون صبحگاهی',
    fullTitle: 'کالیبراسیون صبحگاهی و دامنهٔ پذیرش رسپی',
    sessionLabel: 'جلسهٔ دوم · کالیبراسیون حرفه‌ای اسپرسو',
    slideRef: 'اسلایدهای ۳۳ و ۴۹ تا ۵۱',
    questionOrGoal:
      'تنظیم صبح‌گاهی بر اساس مرجع دیروز، دامنه پذیرش تیم و اصلاح تک‌متغیره با ثبت پیش‌بینی پیش از هر تغییر.',
  },
  7: {
    id: 7,
    code: sheetCode(7),
    shortTitle: 'چالش ۵ شات',
    fullTitle: 'چالش کالیبراسیون در پنج شات (ارزیابی گروهی)',
    sessionLabel: 'جلسهٔ دوم · چالش کالیبراسیون',
    slideRef: 'اسلایدهای ۲ و ۴۹ تا ۵۱',
    questionOrGoal:
      'تشخیص ایراد در شات ۱، اصلاح تک‌متغیره در شات‌های ۲ و ۳، تکرار و تأیید در شات‌های ۴ و ۵ و ثبت کل دورریز قهوه.',
  },
  9: {
    id: 9, code: sheetCode(9),
    shortTitle: 'اسپرسوی خالص و اسپرسو با شیر',
    fullTitle: 'خواندن برچسب شیر و مقایسهٔ یک رسپی با شیر و بدون شیر',
    sessionLabel: 'جلسهٔ سوم · شناخت کاربردی شیر',
    slideRef: 'اسلایدهای ۵۳ تا ۵۵',
    questionOrGoal: 'شیر چه تغییری در طعم، بافت و وضوح قهوه ایجاد کرد؟',
  },
  10: {
    id: 10, code: sheetCode(10),
    shortTitle: 'میکروفوم، لاته‌آرت و رسپی شیری',
    fullTitle: 'تمرین بخاردهی، ریزش و کالیبراسیون نوشیدنی شیری',
    sessionLabel: 'جلسهٔ سوم · طراحی نوشیدنی شیری',
    slideRef: 'بر پایهٔ سرفصل اسلاید ۵۲ و تمرین ۵۵',
    questionOrGoal: 'کدام ترکیب از وزن شیر، رسپی اسپرسو و بافت فوم برای سرو مناسب است؟',
  },
  11: {
    id: 11, code: sheetCode(11),
    shortTitle: 'اجرای سفارش و تحویل شیفت',
    fullTitle: 'چالش مستقل بار و ثبت اطلاعات برای شیفت بعد',
    sessionLabel: 'جلسهٔ سوم · مدیریت بار',
    slideRef: 'اسلایدهای ۲، ۵۲ و ۵۶',
    questionOrGoal: 'نفر بعد برای تکرار همین فنجان به چه اطلاعاتی نیاز دارد؟',
  },
};

export function createEmptySheet1(traineeName = ''): Sheet1Data {
  const emptyShot = () => ({
    dose: '',
    yieldWeight: '',
    time: '',
    flowNotes: '',
    tds: '',
    ey: '',
    outlierNote: '',
  });
  return {
    traineeOrGroup: traineeName,
    date: '',
    coffeeAndRoastDate: '',
    grinderAndSetting: '',
    basketTypeAndSize: '',
    targetTemp: '',
    targetDose: '',
    targetYield: '',
    methodADesc: '',
    methodBDepth: '',
    methodBPattern: '',
    shots: [
      emptyShot(),
      emptyShot(),
      emptyShot(),
      emptyShot(),
      emptyShot(),
      emptyShot(),
    ],
    summary: {
      avgTimeA: '',
      avgTimeB: '',
      minMaxTimeA: '',
      minMaxTimeB: '',
      rangeTimeA: '',
      rangeTimeB: '',
      avgEyA: '',
      avgEyB: '',
      rangeEyA: '',
      rangeEyB: '',
      blindTasteA: '',
      blindTasteB: '',
    },
    selectedMethod: '',
    conclusionReason: '',
  };
}

export function createEmptySheet2(): Sheet2Data {
  const emptyShot = () => ({
    blindCode: '',
    grindSetting: '',
    dose: '',
    yieldWeight: '',
    ratio: '',
    timeAndPause: '',
    flowRate: '',
    tdsReadings: '',
    ey: '',
  });
  const emptyBlind = () => ({
    blindCode: '',
    perceivedStrength: '',
    flavorIntensity: '',
    bodyAndTexture: '',
    clarityAndAftertaste: '',
  });
  return {
    comparisonTypeSingleVar: false,
    comparisonTypeTwoRecipes: false,
    coffee: '',
    fixedDose: '',
    targetTemp: '',
    basketAndGrinder: '',
    modernProfileLever: false,
    modernProfileBlooming: false,
    modernProfileTurbo: false,
    modernProfileRaoAllonge: false,
    checklistZeroDistilled: false,
    checklistWeighStir: false,
    checklistSyringeFilter: false,
    syringeFilterMode: '',
    checklistStableTemp: false,
    shots: [emptyShot(), emptyShot(), emptyShot(), emptyShot(), emptyShot()],
    blindTasting: [emptyBlind(), emptyBlind(), emptyBlind(), emptyBlind()],
    inconsistentDataNotes: '',
    confirmationChangeNotes: '',
    selectedProfile: '',
    day2Question: '',
  };
}

export function createEmptySheet3(): Sheet3Data {
  const emptyParam = () => ({ measured: '', compliant: '' as const });
  const emptyWater = () => ({
    blindCode: '',
    tds: '',
    totalHardness: '',
    alkalinity: '',
  });
  return {
    monitoringDate: '',
    lastFilterChange: '',
    machineModel: '',
    params: {
      tds: emptyParam(),
      totalHardness: emptyParam(),
      alkalinity: emptyParam(),
      chloride: emptyParam(),
      freeChlorine: emptyParam(),
    },
    correctiveAction: '',
    water1: emptyWater(),
    water2: emptyWater(),
    sensoryHypothesis: '',
    blindResultComparison: '',
  };
}

export function createEmptySheet4(traineeName = ''): Sheet4Data {
  const emptySample = () => ({
    code: '',
    aroma1: '',
    aroma2: '',
    acidityIntensity: '',
    acidityDesc: '',
    sweetnessIntensity: '',
    sweetnessDesc: '',
    bitternessIntensity: '',
    bitternessDesc: '',
    bodyIntensity: '',
    bodyDesc: '',
    textureDesc: '',
    astringencyDesc: '',
    aftertasteDesc: '',
    secondTasteCool: '',
    menuQualityAssessment: '',
  });
  return {
    evaluatorName: traineeName,
    date: '',
    menuTarget: '',
    sample1: emptySample(),
    sample2: emptySample(),
    betterForMenu: '',
    selectionReason: '',
  };
}

export function createEmptySheet5(traineeName = ''): Sheet5Data {
  const emptyRound = () => ({
    codeLeft: '',
    codeMid: '',
    codeRight: '',
    oddCup: '' as const,
    result: '' as const,
    sensoryCue: '',
  });
  return {
    evaluatorName: traineeName,
    date: '',
    round1: emptyRound(),
    round2: emptyRound(),
    postTestPreference: '',
    troubleEquipmentChecked: false,
    troubleEquipmentNotes: '',
    troubleWaterChecked: false,
    troubleWaterNotes: '',
    troubleBeanChecked: false,
    troubleBeanNotes: '',
    reportRefSample: '',
    reportBatchDate: '',
    reportTestConditions: '',
    reportSensoryDescription: '',
  };
}

export function createEmptySheet6(traineeName = ''): Sheet6Data {
  const emptyTol = () => ({ yesterdayRef: '', todayTarget: '', toleranceRange: '' });
  const emptyShot = () => ({
    grindSetting: '',
    dose: '',
    yieldWeight: '',
    time: '',
    observation: '',
    nextChangeAndExpected: '',
  });
  return {
    baristaName: traineeName,
    dateAndShift: '',
    coffee: '',
    grinderAndGroup: '',
    grind: emptyTol(),
    dose: emptyTol(),
    yieldWeight: emptyTol(),
    time: emptyTol(),
    menuSensoryTarget: '',
    shots: [emptyShot(), emptyShot(), emptyShot(), emptyShot()],
    confirmShot: {
      grindSetting: '',
      dose: '',
      yieldWeight: '',
      time: '',
      observation: '',
      confirmed: '',
    },
    teamHandoffNotes: '',
  };
}

export function createEmptySheet7(traineeName = ''): Sheet7Data {
  const emptyShot = () => ({
    changeDesc: '',
    predictionDesc: '',
    grindSetting: '',
    dose: '',
    yieldWeight: '',
    time: '',
    observation: '',
  });
  return {
    groupMembers: traineeName,
    stationAndGroup: '',
    date: '',
    sensoryTarget: '',
    shots: [emptyShot(), emptyShot(), emptyShot(), emptyShot(), emptyShot()],
    finalRecipe: {
      grindSetting: '',
      dose: '',
      yieldWeight: '',
      brewRatio: '',
      time: '',
      temp: '',
    },
    observation1: '',
    observation2: '',
    totalCoffeeWasteGrams: '',
  };
}

export function createEmptySheet<K extends SheetId>(
  sheetId: K,
  traineeName = '',
): SheetPayloadMap[K] {
  switch (sheetId) {
    case 12:
      return createWaterTasting(traineeName) as SheetPayloadMap[K];
    case 8: case 9: case 10: case 11:
      return createPractical(sheetId, traineeName) as SheetPayloadMap[K];
    case 1:
      return createEmptySheet1(traineeName) as SheetPayloadMap[K];
    case 2:
      return createEmptySheet2() as SheetPayloadMap[K];
    case 3:
      return createEmptySheet3() as SheetPayloadMap[K];
    case 4:
      return createEmptySheet4(traineeName) as SheetPayloadMap[K];
    case 5:
      return createEmptySheet5(traineeName) as SheetPayloadMap[K];
    case 6:
      return createEmptySheet6(traineeName) as SheetPayloadMap[K];
    case 7:
      return createEmptySheet7(traineeName) as SheetPayloadMap[K];
  }
}
