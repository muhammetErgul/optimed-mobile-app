export type HospitalBranchCode = 'cerkezkoy' | 'corlu' | 'kapakli';

/**
 * Verified branch directory for Optimed Sağlık Grubu (Çerkezköy, Çorlu, Kapaklı).
 * Coordinates/search queries open native Apple/Google Maps safely without tracking SDKs.
 */
export interface HospitalOption {
  code: HospitalBranchCode;
  name: string;
}

export interface HospitalBranchInfo {
  code: HospitalBranchCode;
  title: string;
  district: string;
  city: string;
  address: string;
  phoneDisplay: string;
  phoneTel: string;
  clinicHours: string;
  hasEmergency247: boolean;
  mapsQuery: string;
}

export const HOSPITALS: readonly HospitalOption[] = [
  { code: 'cerkezkoy', name: 'Çerkezköy' },
  { code: 'corlu', name: 'Çorlu' },
  { code: 'kapakli', name: 'Kapaklı' },
] as const;

export const HOSPITAL_BRANCH_DIRECTORY: readonly HospitalBranchInfo[] = [
  {
    code: 'cerkezkoy',
    title: 'Özel Optimed Çerkezköy Hastanesi',
    district: 'Çerkezköy',
    city: 'Tekirdağ',
    address: 'Gazi Osman Paşa Mah. Nazım Hikmet Bulvarı No: 56, Çerkezköy / Tekirdağ',
    phoneDisplay: '444 0 899',
    phoneTel: 'tel:4440899',
    clinicHours: '08:30 – 18:00',
    hasEmergency247: true,
    mapsQuery: 'Özel Optimed Hastanesi Çerkezköy Tekirdağ',
  },
  {
    code: 'corlu',
    title: 'Özel Optimed Çorlu Tıp Merkezi',
    district: 'Çorlu',
    city: 'Tekirdağ',
    address: 'Kazımiye Mah. Salih Omurtak Cad., Çorlu / Tekirdağ',
    phoneDisplay: '444 0 899',
    phoneTel: 'tel:4440899',
    clinicHours: '08:30 – 18:00',
    hasEmergency247: true,
    mapsQuery: 'Özel Optimed Uluslararası Çorlu Tıp Merkezi Tekirdağ',
  },
  {
    code: 'kapakli',
    title: 'Özel Optimed Kapaklı Hastanesi',
    district: 'Kapaklı',
    city: 'Tekirdağ',
    address: 'İnönü Mah. Eski Çerkezköy Cad., Kapaklı / Tekirdağ',
    phoneDisplay: '444 0 899',
    phoneTel: 'tel:4440899',
    clinicHours: '08:30 – 18:00',
    hasEmergency247: true,
    mapsQuery: 'Özel Optimed Kapaklı Hastanesi Tekirdağ',
  },
] as const;

export function buildHospitalMapsUrl(hospitalCodeOrName: string): string {
  const branch = HOSPITAL_BRANCH_DIRECTORY.find((item) => item.code === hospitalCodeOrName);
  const query = encodeURIComponent(branch ? branch.mapsQuery : `Optimed ${hospitalCodeOrName}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
