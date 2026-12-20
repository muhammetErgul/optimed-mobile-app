export type HospitalBranchCode = 'cerkezkoy' | 'corlu' | 'kapakli';

/**
 * Verified branch directory from https://optimed.com.tr/ (Çerkezköy, Çorlu, Kapaklı).
 * Coordinates/Maps short links open native Apple/Google Maps safely without tracking SDKs.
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
  email: string;
  websiteUrl: string;
  clinicHours: string;
  hasEmergency247: boolean;
  areaLabel: string;
  bedsCount: number;
  accreditation?: string;
  mapsUrl: string;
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
    title: 'Optimed Çerkezköy Hastanesi',
    district: 'Çerkezköy',
    city: 'Tekirdağ',
    address: 'G.M.K.P. Mah. Atatürk Cad. No: 118, 59500 Çerkezköy / Tekirdağ',
    phoneDisplay: '+90 (282) 726 05 55',
    phoneTel: 'tel:+902827260555',
    email: 'info@optimed.com.tr',
    websiteUrl: 'https://optimed.com.tr/',
    clinicHours: '08:30 – 18:00',
    hasEmergency247: true,
    areaLabel: '17.000 m²',
    bedsCount: 179,
    mapsUrl: 'https://maps.app.goo.gl/UwG5L7KZEftKMBRq7',
    mapsQuery:
      'Optimed Çerkezköy Hastanesi G.M.K.P. Mah. Atatürk Cad. No 118 Çerkezköy Tekirdağ',
  },
  {
    code: 'corlu',
    title: 'Optimed International Çorlu Hastanesi',
    district: 'Çorlu',
    city: 'Tekirdağ',
    address: 'Alipaşa Mah. Kılıç Ali Paşa Cad. No: 36/1, 59850 Çorlu / Tekirdağ',
    phoneDisplay: '+90 (282) 726 05 55',
    phoneTel: 'tel:+902827260555',
    email: 'info@optimed.com.tr',
    websiteUrl: 'https://optimed.com.tr/',
    clinicHours: '08:30 – 18:00',
    hasEmergency247: true,
    areaLabel: '8.000 m²',
    bedsCount: 75,
    accreditation: 'TÜSKA Altın Akreditasyon · AACI',
    mapsUrl: 'https://maps.app.goo.gl/fXtEygJgNgVvmcA89',
    mapsQuery:
      'Optimed International Çorlu Hastanesi Alipaşa Mah. Kılıç Ali Paşa Cad. No 36/1 Çorlu Tekirdağ',
  },
  {
    code: 'kapakli',
    title: 'Optimed Kapaklı Hastanesi',
    district: 'Kapaklı',
    city: 'Tekirdağ',
    address: 'Cumhuriyet Mah. Mithatpaşa Cad. No: 15, 59510 Kapaklı / Tekirdağ',
    phoneDisplay: '+90 (282) 726 05 55',
    phoneTel: 'tel:+902827260555',
    email: 'info@optimed.com.tr',
    websiteUrl: 'https://optimed.com.tr/',
    clinicHours: '08:30 – 18:00',
    hasEmergency247: true,
    areaLabel: '9.000 m²',
    bedsCount: 75,
    mapsUrl: 'https://maps.app.goo.gl/oG8iwWGaPue3XFnQ9',
    mapsQuery:
      'Optimed Kapaklı Hastanesi Cumhuriyet Mah. Mithatpaşa Cad. No 15 Kapaklı Tekirdağ',
  },
] as const;

export function buildHospitalMapsUrl(hospitalCodeOrName: string): string {
  const branch = HOSPITAL_BRANCH_DIRECTORY.find((item) => item.code === hospitalCodeOrName);
  if (branch) return branch.mapsUrl;
  const query = encodeURIComponent(`Optimed ${hospitalCodeOrName}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
