import type { ExpoConfig } from 'expo/config';
import { buildExpoConfig } from './src/constants/expoConfig';

export default (): ExpoConfig => buildExpoConfig(process.env);
