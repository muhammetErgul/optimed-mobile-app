import { create } from 'zustand';

interface PatientContextState {
  /** `null` represents the signed-in user's own profile; UUID selects an authorized relative. */
  selectedPatientId: string | null;
  selectPatient: (patientId: string | null) => void;
}

export const usePatientContextStore = create<PatientContextState>((set) => ({
  selectedPatientId: null,
  selectPatient: (patientId) => set({ selectedPatientId: patientId }),
}));
