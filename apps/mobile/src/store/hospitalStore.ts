import { create } from 'zustand';
import { HOSPITALS } from '@/constants/hospitals';

interface HospitalState {
  selectedCode: string;
  selectedId: string | null;
  select: (code: string, id?: string | null) => void;
}

export const useHospitalStore = create<HospitalState>((set) => ({
  selectedCode: HOSPITALS[0]?.code ?? '',
  selectedId: null,
  select: (code, id = null) => set({ selectedCode: code, selectedId: id }),
}));
