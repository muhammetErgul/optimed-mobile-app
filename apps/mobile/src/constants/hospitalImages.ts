import type { ImageSourcePropType } from 'react-native';
import type { HospitalBranchCode } from './hospitals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const cerkezkoyImage: ImageSourcePropType = require('../../assets/images/hospital-cerkezkoy.png');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const corluImage: ImageSourcePropType = require('../../assets/images/hospital-corlu.png');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const kapakliImage: ImageSourcePropType = require('../../assets/images/hospital-kapakli.png');

export const HOSPITAL_IMAGES: Record<HospitalBranchCode, ImageSourcePropType> = {
  cerkezkoy: cerkezkoyImage,
  corlu: corluImage,
  kapakli: kapakliImage,
};
