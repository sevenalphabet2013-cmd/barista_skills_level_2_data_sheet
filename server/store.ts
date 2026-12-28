import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  PublicTraineeWorkbook,
  Sheet1Data,
  Sheet2Data,
  Sheet3Data,
  Sheet4Data,
  Sheet5Data,
  Sheet6Data,
  Sheet7Data,
  SheetId,
  SheetPayloadMap,
  TraineeRecord,
} from '../src/types/barista.ts';
import { assignedEntries, DEFAULT_ACADEMY_NAME } from '../src/data/datasheets.ts';
import {
  getNextUnlockedSheetId,
  getSubmittedSheetIds,
  isValidEmailFormat,
  validateSubmissionMinimum,
} from '../src/utils/workflowRules.ts';

interface PersistedStore {
  academyName: string;
  instructorPasscodeHash: string | null;
  instructorPasscodeSalt: string | null;
  trainees: TraineeRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'barista-store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface SessionPayload {
  role: 'instructor' | 'trainee';
  traineeId?: string;
  exp: number;
}

function buildSeededTrainees(): TraineeRecord[] {
  const now = Date.now();
  const sheet1: Sheet1Data = {
    traineeOrGroup: 'مهسا رضایی — گروه الف',
    date: '۱۴۰۵/۱۰/۰۵',
    coffeeAndRoastDate: 'اتیوپی گوجی شسته — رُست ۱۴ روز پیش',
    grinderAndSetting: 'Mythos One — درجه ۲٫۴',
    basketTypeAndSize: 'VST 18g / 58mm',
    targetTemp: '۹۳°C',
    targetDose: '۱۸٫۰',
    targetYield: '۴۰٫۰',
    methodADesc: 'ضربه افقی ملایم + لولر چرخشی',
    methodBDepth: 'تا کف بسکت',
    methodBPattern: 'دایره‌ای پیوسته از پایین به بالا (۱۰ ثانیه)',
    shots: [
      { dose: '18.0', yieldWeight: '40.2', time: '26', flowNotes: 'چنلینگ خفیف حاشیه در ثانیه ۱۵', tds: '9.1', ey: '20.32', outlierNote: 'کمی سریع‌تر از هدف' },
      { dose: '18.0', yieldWeight: '40.0', time: '28', flowNotes: 'جریان مرکزی یکنواخت و کریمای منسجم', tds: '9.5', ey: '21.11', outlierNote: '—' },
      { dose: '18.1', yieldWeight: '40.1', time: '31', flowNotes: 'شروع کند و پاشش خفیف سمت چپ', tds: '9.3', ey: '20.60', outlierNote: 'تراکم نابرابر در گوشه' },
      { dose: '18.0', yieldWeight: '39.9', time: '29', flowNotes: 'بسیار آرام و متقارن بدون پاشش', tds: '9.6', ey: '21.28', outlierNote: '—' },
      { dose: '17.9', yieldWeight: '40.3', time: '25', flowNotes: 'پاشش لحظه‌ای و روشن‌شدن سریع جریان', tds: '8.9', ey: '20.04', outlierNote: 'کاهش جزئی دوز + کلوخه' },
      { dose: '18.0', yieldWeight: '40.1', time: '28', flowNotes: 'یکنواخت تا پایان، کریمای طلایی یکدست', tds: '9.55', ey: '21.28', outlierNote: '—' },
    ],
    summary: {
      avgTimeA: '27.33',
      avgTimeB: '28.33',
      minMaxTimeA: '25 / 31',
      minMaxTimeB: '28 / 29',
      rangeTimeA: '6',
      rangeTimeB: '1',
      avgEyA: '20.32',
      avgEyB: '21.22',
      rangeEyA: '0.56',
      rangeEyB: '0.17',
      blindTasteA: 'اسیدیته نامنظم و کمی خشکی در پایان',
      blindTasteB: 'شیرینی واضح، اسیدیته مرکباتی تمیز و پس‌مزه یکدست',
    },
    selectedMethod: 'B',
    conclusionReason:
      'روش WDT دامنه نوسان زمان را از ۶ ثانیه به ۱ ثانیه کاهش داد و میانگین EY را ۰٫۹ واحد بالا برد؛ در چشیدن کور نیز شیرینی و شفافیت بالاتری داشت.',
  };

  const sheet2: Sheet2Data = {
    comparisonTypeSingleVar: true,
    comparisonTypeTwoRecipes: false,
    coffee: 'کلمبیا هویلا — رُست متوسط روشن',
    fixedDose: '۱۸ گرم',
    targetTemp: '۹۳°C',
    basketAndGrinder: 'VST 18g / EK43',
    modernProfileLever: true,
    modernProfileBlooming: false,
    modernProfileTurbo: false,
    modernProfileRaoAllonge: false,
    checklistZeroDistilled: true,
    checklistWeighStir: true,
    checklistSyringeFilter: true,
    syringeFilterMode: 'always',
    checklistStableTemp: true,
    shots: [
      { blindCode: '418', grindSetting: '2.2', dose: '18.0', yieldWeight: '40.0', ratio: '1:2.22', timeAndPause: '28s / 0', flowRate: '1.4', tdsReadings: '9.3 / 9.4 -> 9.35', ey: '20.78' },
      { blindCode: '752', grindSetting: '2.1', dose: '18.0', yieldWeight: '40.2', ratio: '1:2.23', timeAndPause: '31s / 4s', flowRate: '1.3', tdsReadings: '9.6 / 9.6 -> 9.60', ey: '21.44' },
      { blindCode: '309', grindSetting: '2.2', dose: '18.0', yieldWeight: '40.1', ratio: '1:2.23', timeAndPause: '29s / 0', flowRate: '1.4', tdsReadings: '9.4 / 9.4 -> 9.40', ey: '20.94' },
      { blindCode: '614', grindSetting: '2.1', dose: '18.0', yieldWeight: '40.0', ratio: '1:2.22', timeAndPause: '32s / 4s', flowRate: '1.25', tdsReadings: '9.65 / 9.7 -> 9.68', ey: '21.51' },
      { blindCode: '890', grindSetting: '2.1', dose: '18.0', yieldWeight: '40.0', ratio: '1:2.22', timeAndPause: '31s / 4s', flowRate: '1.3', tdsReadings: '9.6 / 9.7 -> 9.65', ey: '21.44' },
    ],
    blindTasting: [
      { blindCode: '418', perceivedStrength: 'متوسط رو به بالا', flavorIntensity: 'کاکائو و پرتقال، کمی تلخی پایانی', bodyAndTexture: 'متوسط و کمی خشک در انتها', clarityAndAftertaste: 'شفافیت خوب، پس‌مزه کمی تند' },
      { blindCode: '752', perceivedStrength: 'بالا و یکپارچه', flavorIntensity: 'کارامل و هلوی رسیده، بدون تیزی', bodyAndTexture: 'ابریشمی و متراکم', clarityAndAftertaste: 'بسیار تمیز و شیرین' },
      { blindCode: '309', perceivedStrength: 'متوسط', flavorIntensity: 'مرکباتی همراه با تلخی ملایم', bodyAndTexture: 'متوسط', clarityAndAftertaste: 'پس‌مزه کوتاه‌تر از ۷۵۲' },
      { blindCode: '614', perceivedStrength: 'بالا و گرد', flavorIntensity: 'شیرینی قوی و اسیدیته متعادل', bodyAndTexture: 'نرم و کرمی', clarityAndAftertaste: 'شفافیت بالا و ماندگار' },
    ],
    inconsistentDataNotes: 'در شات‌های پایه با وجود TDS نزدیک به مدرن، تلخی انتهایی بیشتر احساس شد که به فشار ثابت ۹ بار در نیمه دوم مربوط است.',
    confirmationChangeNotes: 'تکرار پروفایل کاهشی با همان درجه ۲٫۱ بدون تغییر دیگر، EY را روی ۲۱٫۴۴٪ و طعم را کاملاً تکرارپذیر نگه داشت.',
    selectedProfile: 'modern',
    day2Question: 'تأثیر کاهش قلیائیت آب از ۷۵ به ۴۵ ppm روی شفافیت همین پروفایل کاهشی چقدر است؟',
  };

  const sheet3: Sheet3Data = {
    monitoringDate: '۱۴۰۵/۱۰/۰۶',
    lastFilterChange: '۱۴۰۵/۰۸/۲۰',
    machineModel: 'La Marzocco Linea PB',
    params: {
      tds: { measured: '118', compliant: 'yes' },
      totalHardness: { measured: '82', compliant: 'yes' },
      alkalinity: { measured: '52', compliant: 'yes' },
      chloride: { measured: '16', compliant: 'yes' },
      freeChlorine: { measured: '0', compliant: 'yes' },
    },
    correctiveAction: 'کلیه شاخص‌ها در بازه استاندارد است؛ پایش بعدی ۳۰ روز آینده.',
    water1: { blindCode: '214', tds: '120', totalHardness: '80', alkalinity: '35' },
    water2: { blindCode: '589', tds: '120', totalHardness: '80', alkalinity: '95' },
    sensoryHypothesis: 'آب با قلیائیت بالاتر (۵۸۹) اسیدیته را خنثی کرده و فنجان را تخت‌تر و گچی‌تر نشان می‌دهد، در حالی که ۲۱۴ اسیدیته روشن‌تری خواهد داشت.',
    blindResultComparison: 'در چشیدن کور نمونه ۲۱۴ اسیدیته مرکباتی زنده و شیرینی شفاف داشت؛ نمونه ۵۸۹ با وجود TDS برابر، کاملاً تخت، کم‌رمق و با پس‌مزه سنگین بود. فرضیه تأیید شد.',
  };

  const sheet4: Sheet4Data = {
    evaluatorName: 'مهسا رضایی',
    date: '۱۴۰۵/۱۰/۰۶',
    menuTarget: 'اسپرسوی تک‌خاستگاه شیرین، متعادل و با پایان تمیز',
    sample1: {
      code: '341',
      aroma1: 'پوست پرتقال تازه',
      aroma2: 'شکلات شیری',
      acidityIntensity: '9',
      acidityDesc: 'مرکباتی و زنده',
      sweetnessIntensity: '10',
      sweetnessDesc: 'کارامل و شکر قهوه‌ای',
      bitternessIntensity: '4',
      bitternessDesc: 'کاکائو ملایم و کوتاه',
      bodyIntensity: '8',
      bodyDesc: 'متوسط و منسجم',
      textureDesc: 'ابریشمی و نرم',
      astringencyDesc: 'بسیار ناچیز',
      aftertasteDesc: 'شیرین و پرتقالی، ماندگاری متوسط',
      secondTasteCool: 'شیرینی بیشتر نمایان شد و اسیدیته لطیف‌تر شد',
      menuQualityAssessment: 'کاملاً منطبق بر هدف منو؛ تعادل عالی بین شیرینی و اسیدیته بدون خشکی.',
    },
    sample2: {
      code: '672',
      aroma1: 'فندق برشته',
      aroma2: 'کاکائو تیره',
      acidityIntensity: '5',
      acidityDesc: 'ملایم و کم‌رمق',
      sweetnessIntensity: '6',
      sweetnessDesc: 'ملاس ملایم',
      bitternessIntensity: '9',
      bitternessDesc: 'تیره و ماندگار در انتها',
      bodyIntensity: '10',
      bodyDesc: 'سنگین',
      textureDesc: 'کمی زبر در پایان',
      astringencyDesc: 'خشکی محسوس روی زبان',
      aftertasteDesc: 'تلخ و کمی دودی',
      secondTasteCool: 'خشکی و تلخی با خنک‌شدن برجسته‌تر شد',
      menuQualityAssessment: 'برای اسپرسوی تک‌خاستگاه کمی بیش‌ازحد تلخ و خشک است؛ مناسب نوشیدنی‌های شیری.',
    },
    betterForMenu: '1',
    selectionReason: 'نمونه ۳۴۱ شفافیت، شیرینی بالاتر و پایان کاملاً تمیزتر و منطبق با هدف منو دارد.',
  };

  const sheet5: Sheet5Data = {
    evaluatorName: 'مهسا رضایی',
    date: '۱۴۰۵/۱۰/۰۶',
    round1: {
      codeLeft: '112',
      codeMid: '485',
      codeRight: '793',
      oddCup: 'mid',
      result: 'correct',
      sensoryCue: 'اسیدیته روشن‌تر و تن‌واری سبک‌تر در فنجان وسط',
    },
    round2: {
      codeLeft: '620',
      codeMid: '248',
      codeRight: '901',
      oddCup: 'right',
      result: 'correct',
      sensoryCue: 'تلخی انتهایی و خشکی بیشتر در فنجان راست',
    },
    postTestPreference: 'پس از بازگشایی کدها، رسپی با نسبت ۱:۲٫۲ به دلیل شیرینی و پایان تمیزتر برای منو انتخاب شد.',
    troubleEquipmentChecked: true,
    troubleEquipmentNotes: 'گروپ ۲ دمای ۳ درجه بالاتر و شاور اسکرین کثیف داشت؛ بک‌فلاش و سرویس انجام شد.',
    troubleWaterChecked: false,
    troubleWaterNotes: 'آب در بازه استاندارد بررسی شد.',
    troubleBeanChecked: false,
    troubleBeanNotes: 'در دم‌آوری V60 طعم کاملاً سالم و بدون عیب بود.',
    reportRefSample: 'اتیوپی گوجی — بچ ۲۴',
    reportBatchDate: '۱۴۰۵/۰۹/۲۱',
    reportTestConditions: 'دمای ۹۳°C، دوز ۱۸g، مقایسه گروپ ۱ و ۲',
    reportSensoryDescription: 'طعم کهنه و سوخته فقط در گروپ ۲ مشاهده شد که پس از تمیزکاری شاور اسکرین و واشر کاملاً برطرف شد.',
  };

  const sheet6: Sheet6Data = {
    baristaName: 'مهسا رضایی',
    dateAndShift: '۱۴۰۵/۱۰/۰۶ — شیفت صبح',
    coffee: 'بلند اختصاصی بار (برزیل + کلمبیا)',
    grinderAndGroup: 'Mythos One / گروپ ۱',
    grind: { yesterdayRef: '2.5', todayTarget: '2.4', toleranceRange: 'ثابت پس از تثبیت' },
    dose: { yesterdayRef: '18.0', todayTarget: '18.0', toleranceRange: '17.8 تا 18.2' },
    yieldWeight: { yesterdayRef: '40.0', todayTarget: '40.0', toleranceRange: '39 تا 41' },
    time: { yesterdayRef: '28', todayTarget: '28', toleranceRange: '25 تا 31' },
    menuSensoryTarget: 'شیرینی شکلاتی مشخص، تن‌واری متوسط و پایان تمیز بدون خشکی',
    shots: [
      { grindSetting: '2.5', dose: '18.0', yieldWeight: '40.2', time: '23', observation: 'جریان کمی سریع؛ اسیدیته تیز و بدن سبک', nextChangeAndExpected: 'ریزتر کردن آسیاب به ۲٫۴ برای افزایش زمان به ~۲۸ ثانیه و افزایش شیرینی' },
      { grindSetting: '2.4', dose: '18.0', yieldWeight: '40.0', time: '28', observation: 'جریان یکدست؛ شیرینی فندقی و تعادل عالی', nextChangeAndExpected: 'تکرار بدون تغییر برای اطمینان از تکرارپذیری' },
      { grindSetting: '', dose: '', yieldWeight: '', time: '', observation: '', nextChangeAndExpected: '' },
      { grindSetting: '', dose: '', yieldWeight: '', time: '', observation: '', nextChangeAndExpected: '' },
    ],
    confirmShot: {
      grindSetting: '2.4',
      dose: '18.0',
      yieldWeight: '39.9',
      time: '29',
      observation: 'کاملاً منطبق بر شات ۲؛ شیرین، متعادل و تمیز',
      confirmed: 'yes',
    },
    teamHandoffNotes: 'آسیاب یک پله ریزتر (۲٫۴) تنظیم شد؛ دامنه پذیرش ۱۸±0.2g و ۴۰±1g در ۲۵–۳۱ ثانیه.',
  };

  const sheet7: Sheet7Data = {
    groupMembers: 'مهسا رضایی، کیانوش مرادی',
    stationAndGroup: 'ایستگاه ۱ — گروپ ۱',
    date: '۱۴۰۵/۱۰/۰۶',
    sensoryTarget: 'اسپرسوی شیرین، متعادل با اسیدیته ملایم و پایان بدون گسی',
    shots: [
      { changeDesc: '', predictionDesc: '', grindSetting: '1.8', dose: '18.0', yieldWeight: '36.0', time: '39', observation: 'بسیار کند، تلخ و خشک با پایان گس (بیش‌عصاره‌گیری)' },
      { changeDesc: 'درشت‌تر کردن آسیاب به ۲٫۳', predictionDesc: 'زمان حدود ۲۸ ثانیه و کاهش شدید تلخی و گسی', grindSetting: '2.3', dose: '18.0', yieldWeight: '36.2', time: '27', observation: 'گسی برطرف شد اما کمی متراکم و هنوز اسیدیته جمع‌شده' },
      { changeDesc: 'افزایش خروجی از ۳۶ به ۴۰ گرم (نسبت ۱:۲٫۲)', predictionDesc: 'باز شدن طعم، افزایش شیرینی و شفافیت بیشتر', grindSetting: '2.3', dose: '18.0', yieldWeight: '40.0', time: '29', observation: 'دقیقاً مطابق هدف حسی؛ شیرینی کاراملی و پایان بسیار تمیز' },
      { changeDesc: '', predictionDesc: '', grindSetting: '2.3', dose: '18.0', yieldWeight: '40.1', time: '29', observation: 'تکرارپذیری کامل در جریان و طعم' },
      { changeDesc: '', predictionDesc: '', grindSetting: '2.3', dose: '18.0', yieldWeight: '39.8', time: '28', observation: 'کاملاً یکدست و تأییدشده توسط هر دو عضو گروه' },
    ],
    finalRecipe: {
      grindSetting: '2.3',
      dose: '18.0',
      yieldWeight: '40.0',
      brewRatio: '1:2.22',
      time: '29',
      temp: '93',
    },
    observation1: 'شیرینی واضح کارامل و شکلات شیری همراه با اسیدیته ملایم و دلپذیر.',
    observation2: 'بافت ابریشمی، تن‌واری متوسط و پس‌مزه تمیز بدون هیچ‌گونه خشکی یا گسی.',
    totalCoffeeWasteGrams: '104',
  };

  return [
    {
      id: 'trn-demo-mahsa',
      fullName: 'مهسا رضایی',
      email: 'mahsa.rezaei@baristalab.ir',
      groupName: 'گروه الف — ایستگاه ۱',
      status: 'approved',
      approvalCode: '482917',
      requestedAt: new Date(now - 1000 * 60 * 180).toISOString(),
      approvedAt: new Date(now - 1000 * 60 * 170).toISOString(),
      drafts: {},
      submissions: {
        1: { sheetId: 1, data: sheet1, submittedAt: new Date(now - 1000 * 60 * 150).toISOString() },
        2: { sheetId: 2, data: sheet2, submittedAt: new Date(now - 1000 * 60 * 125).toISOString() },
        3: { sheetId: 3, data: sheet3, submittedAt: new Date(now - 1000 * 60 * 95).toISOString() },
        4: { sheetId: 4, data: sheet4, submittedAt: new Date(now - 1000 * 60 * 70).toISOString() },
        5: { sheetId: 5, data: sheet5, submittedAt: new Date(now - 1000 * 60 * 50).toISOString() },
        6: { sheetId: 6, data: sheet6, submittedAt: new Date(now - 1000 * 60 * 30).toISOString() },
        7: { sheetId: 7, data: sheet7, submittedAt: new Date(now - 1000 * 60 * 12).toISOString() },
      },
      instructorNotes: {
        1: 'تحلیل نوسان زمان عالی بود؛ در چشیدن کور تفاوت WDT به‌خوبی تفکیک شد.',
        7: 'مدیریت دورریز ۱۰۴ گرم بسیار حرفه‌ای است.',
      },
    },
    {
      id: 'trn-demo-amir',
      fullName: 'امیرحسین کریمی',
      email: 'amir.karimi@baristalab.ir',
      groupName: 'گروه ب — ایستگاه ۲',
      status: 'pending',
      requestedAt: new Date(now - 1000 * 60 * 8).toISOString(),
      drafts: {},
      submissions: {},
      instructorNotes: {},
    },
  ];
}

function loadStore(): PersistedStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedStore;
      if (parsed && Array.isArray(parsed.trainees)) {
        return {
          academyName: parsed.academyName || DEFAULT_ACADEMY_NAME,
          instructorPasscodeHash: parsed.instructorPasscodeHash ?? null,
          instructorPasscodeSalt: parsed.instructorPasscodeSalt ?? null,
          trainees: parsed.trainees,
        };
      }
    }
  } catch {
    // Fall back to fresh seeded store if corrupt
  }

  const fresh: PersistedStore = {
    academyName: DEFAULT_ACADEMY_NAME,
    instructorPasscodeHash: null,
    instructorPasscodeSalt: null,
    trainees: buildSeededTrainees(),
  };
  saveStore(fresh);
  return fresh;
}

function saveStore(store: PersistedStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tempPath, STORE_PATH);
}

let state: PersistedStore = loadStore();

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getEnvInstructorPasscode(): string {
  return (process.env.INSTRUCTOR_PASSCODE || '').trim();
}

export function getInstructorAuthStatus() {
  const envPass = getEnvInstructorPasscode();
  return {
    configuredViaEnv: envPass.length >= 4,
    needsInitialSetup: envPass.length < 4 && !state.instructorPasscodeHash,
    academyName: state.academyName,
  };
}

export function claimInitialInstructorPasscode(passcode: string): { ok: boolean; error?: string } {
  const envPass = getEnvInstructorPasscode();
  if (envPass.length >= 4) {
    return { ok: false, error: 'رمز مدرس از طریق تنظیمات سرور تعیین شده است.' };
  }
  if (state.instructorPasscodeHash) {
    return { ok: false, error: 'رمز مدرس قبلاً ثبت شده است. لطفاً وارد شوید.' };
  }
  const clean = passcode.trim();
  if (clean.length < 4 || clean.length > 128) {
    return { ok: false, error: 'رمز عبور مدرس باید حداقل ۴ کاراکتر باشد.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  state.instructorPasscodeSalt = salt;
  state.instructorPasscodeHash = hashPasscode(clean, salt);
  saveStore(state);
  return { ok: true };
}

export function verifyInstructorPasscode(passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean) return false;
  const envPass = getEnvInstructorPasscode();
  if (envPass.length >= 4) {
    return safeEqualStrings(clean, envPass);
  }
  if (!state.instructorPasscodeHash || !state.instructorPasscodeSalt) {
    return false;
  }
  const derived = hashPasscode(clean, state.instructorPasscodeSalt);
  return safeEqualStrings(derived, state.instructorPasscodeHash);
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8'),
    ) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function submitAccessRequest(input: {
  fullName: string;
  email: string;
  groupName?: string;
}): { ok: boolean; status?: string; error?: string } {
  const fullName = String(input.fullName || '').trim().slice(0, 80);
  const email = String(input.email || '').trim().toLowerCase().slice(0, 120);
  const groupName = String(input.groupName || '').trim().slice(0, 60);

  if (fullName.length < 2) {
    return { ok: false, error: 'لطفاً نام و نام خانوادگی خود را کامل وارد کنید.' };
  }
  if (!isValidEmailFormat(email)) {
    return { ok: false, error: 'فرمت ایمیل واردشده معتبر نیست.' };
  }

  const existing = state.trainees.find((t) => t.email === email);
  if (existing) {
    existing.fullName = fullName;
    if (groupName) existing.groupName = groupName;
    if (existing.status === 'rejected') {
      existing.status = 'pending';
      existing.requestedAt = new Date().toISOString();
    }
    saveStore(state);
    return { ok: true, status: existing.status };
  }

  const newRecord: TraineeRecord = {
    id: `trn-${crypto.randomBytes(6).toString('hex')}`,
    fullName,
    email,
    groupName,
    status: 'pending',
    requestedAt: new Date().toISOString(),
    drafts: {},
    submissions: {},
    instructorNotes: {},
  };
  state.trainees.unshift(newRecord);
  saveStore(state);
  return { ok: true, status: 'pending' };
}

export function verifyTraineeLogin(
  emailInput: string,
  codeInput: string,
): { ok: boolean; trainee?: TraineeRecord; error?: string } {
  const email = String(emailInput || '').trim().toLowerCase();
  const code = String(codeInput || '')
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, '');

  if (!isValidEmailFormat(email)) {
    return { ok: false, error: 'لطفاً ایمیل ثبت‌شده خود را وارد کنید.' };
  }
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: 'کد ورود باید ۶ رقم باشد.' };
  }

  const trainee = state.trainees.find((t) => t.email === email);
  if (!trainee) {
    return { ok: false, error: 'اطلاعات ورود معتبر نیست یا هنوز درخواست ثبت نشده است.' };
  }
  if (trainee.status === 'pending') {
    return { ok: false, error: 'درخواست شما هنوز در انتظار تایید مدرس است.' };
  }
  if (trainee.status === 'rejected' || !trainee.approvalCode) {
    return { ok: false, error: 'دسترسی برای این ایمیل تایید نشده است.' };
  }
  if (!safeEqualStrings(code, trainee.approvalCode)) {
    return { ok: false, error: 'کد ورود ۶ رقمی نادرست است.' };
  }
  return { ok: true, trainee };
}

export function toPublicWorkbook(trainee: TraineeRecord): PublicTraineeWorkbook {
  return {
    id: trainee.id,
    fullName: trainee.fullName,
    email: trainee.email,
    groupName: trainee.groupName,
    academyName: state.academyName,
    approvedAt: trainee.approvedAt,
    drafts: assignedEntries(trainee.drafts),
    submissions: assignedEntries(trainee.submissions),
    instructorNotes: assignedEntries(trainee.instructorNotes || {}),
  };
}

export function getTraineeById(id: string): TraineeRecord | undefined {
  return state.trainees.find((t) => t.id === id);
}

export function saveTraineeDraft(
  traineeId: string,
  sheetId: SheetId,
  data: SheetPayloadMap[SheetId],
): { ok: boolean; statusCode?: number; error?: string; workbook?: PublicTraineeWorkbook } {
  const trainee = getTraineeById(traineeId);
  if (!trainee || trainee.status !== 'approved') {
    return { ok: false, statusCode: 403, error: 'دسترسی مهارت‌جو معتبر نیست.' };
  }
  if (trainee.submissions[sheetId]) {
    return {
      ok: false,
      statusCode: 409,
      error: 'این تمرین قبلاً ثبت نهایی شده و غیرقابل ویرایش است.',
    };
  }
  const submittedIds = getSubmittedSheetIds(trainee.submissions);
  const nextUnlocked = getNextUnlockedSheetId(submittedIds, trainee.drafts);
  if (nextUnlocked !== sheetId) {
    return {
      ok: false,
      statusCode: 403,
      error: 'ابتدا باید تمرین قبلی را تکمیل و ثبت نهایی کنید.',
    };
  }
  const serializedSize = Buffer.byteLength(JSON.stringify(data || {}), 'utf-8');
  if (serializedSize > 65536) {
    return { ok: false, statusCode: 413, error: 'حجم داده‌های فرم بیش از حد مجاز است.' };
  }

  (trainee.drafts as Record<number, unknown>)[sheetId] = data;
  saveStore(state);
  return { ok: true, workbook: toPublicWorkbook(trainee) };
}

export function submitTraineeSheet(
  traineeId: string,
  sheetId: SheetId,
  data: SheetPayloadMap[SheetId],
): { ok: boolean; statusCode?: number; error?: string; workbook?: PublicTraineeWorkbook } {
  const trainee = getTraineeById(traineeId);
  if (!trainee || trainee.status !== 'approved') {
    return { ok: false, statusCode: 403, error: 'دسترسی مهارت‌جو معتبر نیست.' };
  }
  if (trainee.submissions[sheetId]) {
    return {
      ok: false,
      statusCode: 409,
      error: 'این تمرین قبلاً ثبت نهایی شده و امکان بازگشت برای ویرایش آن وجود ندارد.',
    };
  }
  const submittedIds = getSubmittedSheetIds(trainee.submissions);
  const nextUnlocked = getNextUnlockedSheetId(submittedIds, trainee.drafts);
  if (nextUnlocked !== sheetId) {
    return {
      ok: false,
      statusCode: 403,
      error: 'ابتدا تمرین فعال در کاربرگ را تکمیل کنید.',
    };
  }
  const serializedSize = Buffer.byteLength(JSON.stringify(data || {}), 'utf-8');
  if (serializedSize > 65536) {
    return { ok: false, statusCode: 413, error: 'حجم داده‌های فرم بیش از حد مجاز است.' };
  }
  const validation = validateSubmissionMinimum(sheetId, data);
  if (!validation.valid) {
    return { ok: false, statusCode: 400, error: validation.error };
  }

  (trainee.submissions as Record<number, unknown>)[sheetId] = {
    sheetId,
    data,
    submittedAt: new Date().toISOString(),
  };
  delete (trainee.drafts as Record<number, unknown>)[sheetId];
  saveStore(state);
  return { ok: true, workbook: toPublicWorkbook(trainee) };
}

export function getInstructorDashboard() {
  return {
    academyName: state.academyName,
    trainees: state.trainees,
  };
}

export function approveTraineeRequest(traineeId: string): TraineeRecord | null {
  const trainee = getTraineeById(traineeId);
  if (!trainee) return null;
  trainee.status = 'approved';
  trainee.approvalCode = String(crypto.randomInt(100000, 999999));
  trainee.approvedAt = new Date().toISOString();
  saveStore(state);
  return trainee;
}

export function rejectTraineeRequest(traineeId: string): TraineeRecord | null {
  const trainee = getTraineeById(traineeId);
  if (!trainee) return null;
  trainee.status = 'rejected';
  delete trainee.approvalCode;
  saveStore(state);
  return trainee;
}

export function saveInstructorNote(
  traineeId: string,
  sheetId: SheetId,
  note: string,
): TraineeRecord | null {
  const trainee = getTraineeById(traineeId);
  if (!trainee) return null;
  if (!trainee.instructorNotes) {
    trainee.instructorNotes = {};
  }
  trainee.instructorNotes[sheetId] = String(note || '').trim().slice(0, 1000);
  saveStore(state);
  return trainee;
}

export function updateAcademyName(academyName: string): { ok: boolean; academyName?: string; error?: string } {
  const clean = String(academyName || '').trim().slice(0, 120);
  if (clean.length < 2) {
    return { ok: false, error: 'نام سربرگ آموزشگاه نمی‌تواند خالی باشد.' };
  }
  state.academyName = clean;
  saveStore(state);
  return { ok: true, academyName: clean };
}
