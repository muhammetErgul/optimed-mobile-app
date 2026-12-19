import type { ConsentDocument, ConsentRecord } from '@optimed/shared';

/**
 * True when every required document has a currently valid grant for the published version.
 * A newer document version forces the user to accept again.
 */
export function hasRequiredConsents(
  documents: ConsentDocument[],
  records: ConsentRecord[],
): boolean {
  return documents
    .filter((document) => document.required)
    .every((document) =>
      records.some(
        (record) =>
          record.type === document.type &&
          record.granted &&
          record.revokedAt === null &&
          record.version === document.version,
      ),
    );
}
