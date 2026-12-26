import test from 'node:test';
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
import { createEmptySheet1 } from '../data/datasheets.ts';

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
  assert.equal(getExerciseStatus(1, []), 'active');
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

  // After submitting all 7 sheets
  assert.equal(getNextUnlockedSheetId([1, 2, 3, 4, 5, 6, 7]), null);
  assert.equal(canEditExercise(7, [1, 2, 3, 4, 5, 6, 7]), false);
  assert.equal(canViewExercise(7, [1, 2, 3, 4, 5, 6, 7]), true);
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
