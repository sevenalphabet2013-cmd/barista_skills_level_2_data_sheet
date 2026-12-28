import test from 'node:test';
import { PRACTICALS, createPractical } from '../data/practicals.ts';
import assert from 'node:assert/strict';
import {
  calculateBrewRatio,
  calculateEY,
  computeRepeatabilityStats,
  parseAverageTdsFromReadings,
  parseNumericInput,
  toPersianDigits,
} from './baristaMath.ts';
import {
  buildApprovalEmailHref,
  canEditExercise,
  canViewExercise,
  getExerciseStatus,
  getNextUnlockedSheetId,
  isValidEmailFormat,
  validateSubmissionMinimum,
} from './workflowRules.ts';
import { ORIGINAL_SHEET_IDS, SHEET_IDS, SHEET_METADATA, createEmptySheet1, sheetCode, sheetNumber } from '../data/datasheets.ts';
import {
  CHART_BOUNDS,
  computeRatioRayGeometry,
  createClassroomDemoShots,
  evaluateEspressoShot,
  mapEyToSvgX,
  mapTdsToSvgY,
} from './controlChartMath.ts';

test('baristaMath parses Persian, Arabic, and ASCII numbers accurately', () => {
  assert.equal(parseNumericInput('۱۸٫۵'), 18.5);
  assert.equal(parseNumericInput('28.4 s'), 28.4);
  assert.equal(parseNumericInput('٩٫٢'), 9.2);
  assert.equal(parseNumericInput(''), null);
  assert.equal(toPersianDigits('20.4%'), '۲۰.۴%');
});

test('calculateEY computes extraction yield accurately', () => {
  // EY = (9.5 * 40) / 18 = 21.11%
  assert.equal(calculateEY('9.5', '40', '18'), 21.11);
  assert.equal(calculateEY('۹٫۵', '۴۰', '۱۸'), 21.11);
  assert.equal(calculateEY('9.5', '40', '0'), null);
});

test('calculateBrewRatio formats espresso brew ratios cleanly', () => {
  assert.equal(calculateBrewRatio(18, 36), '1:2');
  assert.equal(calculateBrewRatio('18', '40'), '1:2.22');
  assert.equal(calculateBrewRatio('0', '40'), null);
});

test('computeRepeatabilityStats calculates avg, min, max, and range', () => {
  const stats = computeRepeatabilityStats(['27', '29', '28']);
  assert.deepEqual(stats, {
    count: 3,
    avg: 28,
    min: 27,
    max: 29,
    range: 2,
  });
  assert.equal(computeRepeatabilityStats(['', '']), null);
});

test('parseAverageTdsFromReadings extracts explicit arrow average or computes mean', () => {
  assert.equal(parseAverageTdsFromReadings('9.1 / 9.2 -> 9.15'), 9.15);
  assert.equal(parseAverageTdsFromReadings('9.0 / 9.4'), 9.2);
});

test('sequential workflow rules lock future sheets and prevent editing completed sheets', () => {
  assert.equal(getNextUnlockedSheetId([]), 1);
  assert.equal(getExerciseStatus(8, []), 'locked');
  assert.equal(getExerciseStatus(1, []), 'active');
  assert.equal(getExerciseStatus(1, [], {1:createEmptySheet1()}), 'active');
  for (const [index, id] of SHEET_IDS.entries()) {
    assert.equal(getNextUnlockedSheetId(SHEET_IDS.slice(0,index)), id);
    assert.equal(SHEET_METADATA[id].code, 'DS-'+String(index+1).padStart(2,'0'));
  }
  assert.equal(getNextUnlockedSheetId(SHEET_IDS), null);
  assert.equal(getExerciseStatus(2, []), 'locked');
  assert.equal(canEditExercise(1, []), true);
  assert.equal(canEditExercise(2, []), false);
  assert.equal(canViewExercise(2, []), false);

  // After submitting sheet 1: sheet 1 is read-only completed, sheet 2 is active, sheet 3 is locked
  assert.equal(getNextUnlockedSheetId([1]), 2);
  assert.equal(getExerciseStatus(1, [1]), 'completed');
  assert.equal(canEditExercise(1, [1]), false);
  assert.equal(canViewExercise(1, [1]), true);
  assert.equal(getExerciseStatus(2, [1]), 'active');
  assert.equal(canEditExercise(2, [1]), true);
  assert.equal(getExerciseStatus(3, [1]), 'locked');

  // Legacy submissions do not bypass the new individual tastings.
  assert.equal(getNextUnlockedSheetId([1, 2, 3, 4, 5, 6, 7]), 8);
  assert.equal(canEditExercise(7, [1, 2, 3, 4, 5, 6, 7]), false);
  assert.equal(canViewExercise(7, [1, 2, 3, 4, 5, 6, 7]), false);
});

test('Milk keeps key 9 while its page and code follow the selected edition', () => {
  assert.equal(getNextUnlockedSheetId([1,2,8,12,4,5]), 9);
  assert.equal(sheetNumber(9), '۷');
  assert.equal(sheetCode(9), 'DS-07');
  assert.equal(sheetNumber(9, true), '۹');
  assert.equal(sheetCode(9, true), 'DS-09');
  for (const [index, id] of ORIGINAL_SHEET_IDS.entries()) {
    assert.equal(sheetNumber(id, true), toPersianDigits(index+1));
    assert.equal(sheetCode(id, true), 'DS-'+String(index+1).padStart(2,'0'));
  }
});

test('validateSubmissionMinimum blocks blank sheets and accepts filled sheets', () => {
  const blank = createEmptySheet1();
  assert.equal(validateSubmissionMinimum(1, blank).valid, false);

  const filled = createEmptySheet1('سارا محمدی');
  filled.date = '۱۴۰۵/۱۰/۰۵';
  filled.coffeeAndRoastDate = 'اتیوپی گوجی';
  assert.equal(validateSubmissionMinimum(1, filled).valid, true);
});

test('email validation and approval mailto builder work safely', () => {
  assert.equal(isValidEmailFormat('barista@example.com'), true);
  assert.equal(isValidEmailFormat('not-an-email'), false);

  const href = buildApprovalEmailHref({
    traineeName: 'امیرحسین',
    email: 'amir@example.com',
    approvalCode: '482917',
    baseUrl: 'https://example.com',
    academyName: 'آکادمی قهوه',
  });
  assert.ok(href.startsWith('mailto:amir%40example.com?subject='));
  assert.ok(href.includes('482917'));
});

test('evaluateEspressoShot computes EY, brew ratio, and zone diagnosis accurately', () => {
  // Standard espresso right inside 18-22% EY and 8-12% TDS
  const standard = evaluateEspressoShot('۲۰', '۴۰', '۹٫۸');
  assert.ok(standard);
  assert.equal(standard.ey, 19.6);
  assert.equal(standard.ratio, 2);
  assert.equal(standard.ratioLabel, '1:2');
  assert.equal(standard.inTypicalZone, true);
  assert.equal(standard.extractionStatus, 'optimal');
  assert.equal(standard.strengthStatus, 'optimal');
  assert.equal(standard.isOutOfBounds, false);

  // Ristretto: 20g dose, 20g bev, 15% TDS -> EY 15% (under-extracted, strong)
  const ristretto = evaluateEspressoShot(20, 20, 15);
  assert.ok(ristretto);
  assert.equal(ristretto.ey, 15);
  assert.equal(ristretto.ratioLabel, '1:1');
  assert.equal(ristretto.inTypicalZone, false);
  assert.equal(ristretto.extractionStatus, 'under');
  assert.equal(ristretto.strengthStatus, 'strong');

  // Lungo: 20g dose, 60g bev, 7% TDS -> EY 21% (optimal EY, weak TDS)
  const lungo = evaluateEspressoShot(20, 60, 7);
  assert.ok(lungo);
  assert.equal(lungo.ey, 21);
  assert.equal(lungo.ratioLabel, '1:3');
  assert.equal(lungo.inTypicalZone, false);
  assert.equal(lungo.extractionStatus, 'optimal');
  assert.equal(lungo.strengthStatus, 'weak');

  // Invalid inputs return null
  assert.equal(evaluateEspressoShot(0, 40, 10), null);
  assert.equal(evaluateEspressoShot(18, -5, 10), null);
  assert.equal(evaluateEspressoShot(18, 36, ''), null);
});

test('computeRatioRayGeometry satisfies TDS = EY / ratio and stays within chart bounds', () => {
  const ray2 = computeRatioRayGeometry(2);
  assert.ok(ray2);
  assert.equal(ray2.x1, mapEyToSvgX(14));
  assert.equal(ray2.y1, mapTdsToSvgY(7));
  assert.equal(ray2.x2, mapEyToSvgX(25));
  assert.equal(ray2.y2, mapTdsToSvgY(12.5));
  assert.equal(ray2.exitsTop, false);

  const ray1 = computeRatioRayGeometry(1);
  assert.ok(ray1);
  assert.equal(ray1.endEy, CHART_BOUNDS.tdsMax);
  assert.equal(ray1.endTds, CHART_BOUNDS.tdsMax);
  assert.equal(ray1.exitsTop, true);

  const demo = createClassroomDemoShots();
  assert.equal(demo.length, 3);
  assert.equal(demo[1].inTypicalZone, true);
});


test('WDT starts the revised edition. Every practical cell has a unique storage key', () => {
  assert.equal(SHEET_IDS[0],1);
  assert.equal(SHEET_METADATA[1].fullTitle,'آزمایش تکرارپذیری آماده‌سازی بستر قهوه (روش معمول در برابر WDT)');
  assert.deepEqual(SHEET_IDS, [1,2,8,12,4,5,9]);
  assert.equal(getNextUnlockedSheetId([1,2,3,4,5,6,7,8,9,10,11]),12);
  assert.equal(SHEET_METADATA[12].shortTitle, 'یک قهوه، دو آب');
  for (const id of [8,9,10,11] as const) {
    const blank = createPractical(id);
    const keys = ['name','date'];
    for (const section of PRACTICALS[id].blocks) {
      for (const [prefix] of section.rows) {
        for (const column of section.columns) {
          if (column.derive) assert.equal(column.derive(blank,prefix),'');
          else keys.push(prefix+column.key);
        }
      }
    }
    assert.deepEqual(Object.keys(blank),keys);
    assert.equal(validateSubmissionMinimum(id,blank).valid,false);
  }
});

test('Derived measurements work with Persian digits and are not saved as manual answers', () => {
  const shots = createPractical(8);
  Object.assign(shots,{r1dose:'۱۸',r1out:'۴۰',r1tds:'۸٫۹ / ۹٫۱'});
  const metrics = PRACTICALS[8].blocks[1].columns.filter(c=>c.derive);
  assert.deepEqual(metrics.map(c=>c.derive!(shots,'r1')),['1:2.22','9','20']);
  const milk = createPractical(9);
  Object.assign(milk,{cupbefore:'۱۹۹٫۵',cupafter:'۳۱۲'});
  const consumed = PRACTICALS[9].blocks[2].columns.find(c=>c.derive)!.derive!;
  assert.equal(consumed(milk,'cup'),'112.5');
  assert.equal(consumed({...milk,cupafter:''},'cup'),'');
  assert.equal(consumed({...milk,cupafter:'۱۵۰'},'cup'),'');
});
