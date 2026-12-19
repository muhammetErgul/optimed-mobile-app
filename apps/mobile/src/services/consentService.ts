import {
  consentRecordSchema,
  type ConsentDocument,
  type ConsentRecord,
  type GrantConsentInput,
  consentTypeSchema,
} from '@optimed/shared';
import { z } from 'zod';
import { api } from './api';

const documentSchema = z.object({
  type: consentTypeSchema,
  version: z.string(),
  title: z.string(),
  required: z.boolean(),
  text: z.string(),
});

export function fetchConsentDocuments(): Promise<ConsentDocument[]> {
  return api.get('/v1/consents/documents', { auth: false, schema: z.array(documentSchema) });
}

export function fetchConsents(): Promise<ConsentRecord[]> {
  return api.get('/v1/consents', { schema: z.array(consentRecordSchema) });
}

export function recordConsent(input: GrantConsentInput): Promise<ConsentRecord> {
  return api.post('/v1/consents', { body: input, schema: consentRecordSchema });
}
