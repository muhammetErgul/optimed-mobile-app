import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOSPITAL_BRANCH_DIRECTORY } from '@/constants/hospitals';
import { findHospitalBranch } from './findHospitalBranch';

test('findHospitalBranch returns matching branch details for a known code', () => {
  assert.equal(findHospitalBranch('corlu'), HOSPITAL_BRANCH_DIRECTORY[1]);
});

test('findHospitalBranch returns null for missing or unknown codes', () => {
  assert.equal(findHospitalBranch(undefined), null);
  assert.equal(findHospitalBranch('unknown'), null);
});
