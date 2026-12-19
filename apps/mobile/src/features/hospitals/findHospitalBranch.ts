import { HOSPITAL_BRANCH_DIRECTORY, type HospitalBranchInfo } from '@/constants/hospitals';

export function findHospitalBranch(code: string | undefined): HospitalBranchInfo | null {
  return HOSPITAL_BRANCH_DIRECTORY.find((branch) => branch.code === code) ?? null;
}
