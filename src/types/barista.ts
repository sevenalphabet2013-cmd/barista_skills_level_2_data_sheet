import type { WaterTasting } from '../data/waterTasting.ts';
import type { Answers, PracticalId } from '../data/practicals.ts';

export type SheetId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 12 | PracticalId;

export type ExerciseStatus = 'completed' | 'active' | 'locked';

export interface SheetMetadata {
  id: SheetId;
  code: string;
  shortTitle: string;
  fullTitle: string;
  sessionLabel: string;
  slideRef: string;
  questionOrGoal: string;
}

/* ==================== DS-01: Puck Prep Repeatability ==================== */
export interface Sheet1ShotRow {
  dose: string;
  yieldWeight: string;
  time: string;
  flowNotes: string;
  tds: string;
  ey: string;
  outlierNote: string;
}

export interface Sheet1Data {
  traineeOrGroup: string;
  date: string;
  coffeeAndRoastDate: string;
  grinderAndSetting: string;
  basketTypeAndSize: string;
  targetTemp: string;
  targetDose: string;
  targetYield: string;
  methodADesc: string;
  methodBDepth: string;
  methodBPattern: string;
  shots: [
    Sheet1ShotRow,
    Sheet1ShotRow,
    Sheet1ShotRow,
    Sheet1ShotRow,
    Sheet1ShotRow,
    Sheet1ShotRow,
  ];
  summary: {
    avgTimeA: string;
    avgTimeB: string;
    minMaxTimeA: string;
    minMaxTimeB: string;
    rangeTimeA: string;
    rangeTimeB: string;
    avgEyA: string;
    avgEyB: string;
    rangeEyA: string;
    rangeEyB: string;
    blindTasteA: string;
    blindTasteB: string;
  };
  selectedMethod: '' | 'A' | 'B';
  conclusionReason: string;
}

/* ==================== DS-02: Profiles & Refractometry ==================== */
export interface Sheet2ShotRow {
  blindCode: string;
  grindSetting: string;
  dose: string;
  yieldWeight: string;
  ratio: string;
  timeAndPause: string;
  flowRate: string;
  tdsReadings: string;
  ey: string;
}

export interface Sheet2BlindRow {
  blindCode: string;
  perceivedStrength: string;
  flavorIntensity: string;
  bodyAndTexture: string;
  clarityAndAftertaste: string;
}

export interface Sheet2Data {
  comparisonTypeSingleVar: boolean;
  comparisonTypeTwoRecipes: boolean;
  coffee: string;
  fixedDose: string;
  targetTemp: string;
  basketAndGrinder: string;
  modernProfileLever: boolean;
  modernProfileBlooming: boolean;
  modernProfileTurbo: boolean;
  modernProfileRaoAllonge: boolean;
  checklistZeroDistilled: boolean;
  checklistWeighStir: boolean;
  checklistSyringeFilter: boolean;
  syringeFilterMode: '' | 'always' | 'never';
  checklistStableTemp: boolean;
  shots: [
    Sheet2ShotRow,
    Sheet2ShotRow,
    Sheet2ShotRow,
    Sheet2ShotRow,
    Sheet2ShotRow,
  ];
  blindTasting: [
    Sheet2BlindRow,
    Sheet2BlindRow,
    Sheet2BlindRow,
    Sheet2BlindRow,
  ];
  inconsistentDataNotes: string;
  confirmationChangeNotes: string;
  selectedProfile: '' | 'base' | 'modern';
  day2Question: string;
}

/* ==================== DS-03: Water Quality & Sensory ==================== */
export interface Sheet3ParamRow {
  measured: string;
  compliant: '' | 'yes' | 'no';
}

export interface Sheet3WaterSample {
  blindCode: string;
  tds: string;
  totalHardness: string;
  alkalinity: string;
}

export interface Sheet3Data {
  monitoringDate: string;
  lastFilterChange: string;
  machineModel: string;
  params: {
    tds: Sheet3ParamRow;
    totalHardness: Sheet3ParamRow;
    alkalinity: Sheet3ParamRow;
    chloride: Sheet3ParamRow;
    freeChlorine: Sheet3ParamRow;
  };
  correctiveAction: string;
  water1: Sheet3WaterSample;
  water2: Sheet3WaterSample;
  sensoryHypothesis: string;
  blindResultComparison: string;
}

/* ==================== DS-04: Blind Sensory Evaluation (CVA) ==================== */
export interface Sheet4SampleDesc {
  code: string;
  aroma1: string;
  aroma2: string;
  acidityIntensity: string;
  acidityDesc: string;
  sweetnessIntensity: string;
  sweetnessDesc: string;
  bitternessIntensity: string;
  bitternessDesc: string;
  bodyIntensity: string;
  bodyDesc: string;
  textureDesc: string;
  astringencyDesc: string;
  aftertasteDesc: string;
  secondTasteCool: string;
  menuQualityAssessment: string;
}

export interface Sheet4Data {
  evaluatorName: string;
  date: string;
  menuTarget: string;
  sample1: Sheet4SampleDesc;
  sample2: Sheet4SampleDesc;
  betterForMenu: '' | '1' | '2';
  selectionReason: string;
}

/* ==================== DS-05: Triangulation & Troubleshooting ==================== */
export interface Sheet5Round {
  codeLeft: string;
  codeMid: string;
  codeRight: string;
  oddCup: '' | 'left' | 'mid' | 'right';
  result: '' | 'correct' | 'incorrect';
  sensoryCue: string;
}

export interface Sheet5Data {
  evaluatorName: string;
  date: string;
  round1: Sheet5Round;
  round2: Sheet5Round;
  postTestPreference: string;
  troubleEquipmentChecked: boolean;
  troubleEquipmentNotes: string;
  troubleWaterChecked: boolean;
  troubleWaterNotes: string;
  troubleBeanChecked: boolean;
  troubleBeanNotes: string;
  reportRefSample: string;
  reportBatchDate: string;
  reportTestConditions: string;
  reportSensoryDescription: string;
}

/* ==================== DS-06: Morning Calibration & Tolerance ==================== */
export interface Sheet6ToleranceRow {
  yesterdayRef: string;
  todayTarget: string;
  toleranceRange: string;
}

export interface Sheet6ShotRow {
  grindSetting: string;
  dose: string;
  yieldWeight: string;
  time: string;
  observation: string;
  nextChangeAndExpected: string;
}

export interface Sheet6Data {
  baristaName: string;
  dateAndShift: string;
  coffee: string;
  grinderAndGroup: string;
  grind: Sheet6ToleranceRow;
  dose: Sheet6ToleranceRow;
  yieldWeight: Sheet6ToleranceRow;
  time: Sheet6ToleranceRow;
  menuSensoryTarget: string;
  shots: [
    Sheet6ShotRow,
    Sheet6ShotRow,
    Sheet6ShotRow,
    Sheet6ShotRow,
  ];
  confirmShot: {
    grindSetting: string;
    dose: string;
    yieldWeight: string;
    time: string;
    observation: string;
    confirmed: '' | 'yes' | 'no';
  };
  teamHandoffNotes: string;
}

/* ==================== DS-07: 5-Shot Calibration Challenge ==================== */
export interface Sheet7ShotRow {
  changeDesc: string;
  predictionDesc: string;
  grindSetting: string;
  dose: string;
  yieldWeight: string;
  time: string;
  observation: string;
}

export interface Sheet7Data {
  groupMembers: string;
  stationAndGroup: string;
  date: string;
  sensoryTarget: string;
  shots: [
    Sheet7ShotRow,
    Sheet7ShotRow,
    Sheet7ShotRow,
    Sheet7ShotRow,
    Sheet7ShotRow,
  ];
  finalRecipe: {
    grindSetting: string;
    dose: string;
    yieldWeight: string;
    brewRatio: string;
    time: string;
    temp: string;
  };
  observation1: string;
  observation2: string;
  totalCoffeeWasteGrams: string;
}

export interface SheetPayloadMap extends Record<PracticalId, Answers> {
  1: Sheet1Data;
  2: Sheet2Data;
  3: Sheet3Data;
  4: Sheet4Data;
  5: Sheet5Data;
  6: Sheet6Data;
  7: Sheet7Data;
  12: WaterTasting;
}

export type AnySheetData = SheetPayloadMap[SheetId];

export interface SubmittedSheetRecord<K extends SheetId = SheetId> {
  sheetId: K;
  data: SheetPayloadMap[K];
  submittedAt: string;
}

export type TraineeRequestStatus = 'pending' | 'approved' | 'rejected';

export interface TraineeRecord {
  id: string;
  fullName: string;
  email: string;
  groupName: string;
  status: TraineeRequestStatus;
  approvalCode?: string;
  requestedAt: string;
  approvedAt?: string;
  drafts: Partial<{ [K in SheetId]: SheetPayloadMap[K] }>;
  submissions: Partial<{ [K in SheetId]: SubmittedSheetRecord<K> }>;
  instructorNotes?: Partial<Record<SheetId, string>>;
}

export interface PublicTraineeWorkbook {
  id: string;
  fullName: string;
  email: string;
  groupName: string;
  academyName: string;
  approvedAt?: string;
  drafts: Partial<{ [K in SheetId]: SheetPayloadMap[K] }>;
  submissions: Partial<{ [K in SheetId]: SubmittedSheetRecord<K> }>;
  instructorNotes?: Partial<Record<SheetId, string>>;
}

export interface InstructorStatusResponse {
  configuredViaEnv: boolean;
  needsInitialSetup: boolean;
  requiresSetupKey?: boolean;
  academyName: string;
}

export interface InstructorDashboardResponse {
  academyName: string;
  trainees: TraineeRecord[];
}
