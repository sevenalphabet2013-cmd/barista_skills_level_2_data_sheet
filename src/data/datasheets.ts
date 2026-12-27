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

export const SHEET_IDS: SheetId[] = [1, 2, 3, 4, 5, 6, 7];

export const SHEET_METADATA: Record<SheetId, SheetMetadata> = {
  1: {
    id: 1,
    code: 'DS-01',
    shortTitle: 'تکرارپذیری بستر قهوه',
    fullTitle: 'آزمایش تکرارپذیری آماده‌سازی بستر قهوه (روش معمول در برابر WDT)',
    sessionLabel: 'جلسه اول / فصل ۲: آسیاب و آماده‌سازی بستر قهوه',
    slideRef: 'اسلایدهای ۱۸، ۱۹، ۲۵، ۲۷',
    questionOrGoal:
      'کدام روش توزیع روی همین آسیاب و بسکت، تکرارپذیری بهتر (دامنه نوسان کمتر)، بازده استخراج (EY) بالاتر و طعم نزدیک‌تر به هدف ایجاد می‌کند؟',
  },
  2: {
    id: 2,
    code: 'DS-02',
    shortTitle: 'پروفایل و رفراکتومتر',
    fullTitle: 'آزمایش مقایسه پروفایل‌های عصاره‌گیری با رفراکتومتر',
    sessionLabel: 'جلسه اول / فصل ۳: پروفایل و رفراکتومتری',
    slideRef: 'اسلایدهای ۲۸ تا ۳۵',
    questionOrGoal:
      'مقایسه پروفایل پایه ۹ بار تخت با یک پروفایل مدرن همراه با پروتکل رفراکتومتری و چشیدن کور.',
  },
  3: {
    id: 3,
    code: 'DS-03',
    shortTitle: 'ارزیابی کیفیت آب',
    fullTitle: 'ارزیابی آب ورودی دستگاه و مقایسه حسی دو آب با TDS یکسان',
    sessionLabel: 'جلسه دوم / فصل ۵: آب و تأثیر آن بر کیفیت اسپرسو',
    slideRef: 'اسلایدهای ۳۹ تا ۴۱',
    questionOrGoal:
      'سنجش تطابق آب ورودی با مشخصات مرجع دستگاه و آزمایش حسی تفاوت قلیائیت در دو آب با TDS برابر.',
  },
  4: {
    id: 4,
    code: 'DS-04',
    shortTitle: 'ارزیابی حسی CVA',
    fullTitle: 'فرم ارزیابی حسی کور دو اسپرسو (تفکیک توصیف و قضاوت — چارچوب CVA)',
    sessionLabel: 'جلسه دوم / فصل ۶: ارزیابی حسی تخصصی اسپرسو',
    slideRef: 'اسلایدهای ۴۲ تا ۴۸',
    questionOrGoal:
      'ثبت شدت و توصیف حسی دو نمونه کور روی مقیاس ۰ تا ۱۵ جدا از قضاوت کیفیت و انتخاب برای منو.',
  },
  5: {
    id: 5,
    code: 'DS-05',
    shortTitle: 'آزمون مثلثی و عیب‌یابی',
    fullTitle: 'آزمون مثلثی (Triangulation) و فرم عیب‌یابی خارج از رسپی',
    sessionLabel: 'جلسه دوم / فصل ۷: تشریح شات و عیب‌یابی حسی',
    slideRef: 'اسلایدهای ۴۹ تا ۵۱',
    questionOrGoal:
      'تشخیص فنجان متفاوت در دو راند آزمون مثلثی و ثبت چک‌لیست و گزارش ایرادهای خارج از رسپی.',
  },
  6: {
    id: 6,
    code: 'DS-06',
    shortTitle: 'کالیبراسیون صبح‌گاهی',
    fullTitle: 'برگه کالیبراسیون صبح‌گاهی و دامنه پذیرش رسپی (Tolerance)',
    sessionLabel: 'جلسه دوم / فصل ۸: کالیبراسیون حرفه‌ای اسپرسو',
    slideRef: 'اسلایدهای ۵۲ تا ۵۴ و ۳۳',
    questionOrGoal:
      'تنظیم صبح‌گاهی بر اساس مرجع دیروز، دامنه پذیرش تیم و اصلاح تک‌متغیره با ثبت پیش‌بینی پیش از هر تغییر.',
  },
  7: {
    id: 7,
    code: 'DS-07',
    shortTitle: 'چالش ۵ شات',
    fullTitle: 'چالش کالیبراسیون در پنج شات (ارزیابی گروهی)',
    sessionLabel: 'جلسه دوم / فصل ۸: ارزیابی عملی پایانی',
    slideRef: 'اسلاید ۵۵',
    questionOrGoal:
      'تشخیص ایراد در شات ۱، اصلاح تک‌متغیره در شات‌های ۲ و ۳، تکرار و تأیید در شات‌های ۴ و ۵ و ثبت کل دورریز قهوه.',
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
