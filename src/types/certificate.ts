export type CertificateStatus = 'active' | 'completed' | 'expired' | 'revoked';

export type VerificationSource = 'qr_scan' | 'manual_search';

export interface CertificateRecord {
  recordId: string;
  referenceNumber: string;
  fullName: string;
  email: string;
  position: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD or ""
  expiryDate: string; // YYYY-MM-DD, default 2032-12-31
  status: CertificateStatus;
  createdBy: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CertificateFormInput {
  referenceNumber: string;
  fullName: string;
  email: string;
  position: string;
  startDate: string;
  endDate: string;
  expiryDate: string;
  status: CertificateStatus;
}

export interface VerificationLog {
  id: string;
  referenceNumber: string;
  candidateName: string;
  source: VerificationSource;
  outcome: CertificateStatus;
  verifiedAt: Date | null;
}

// Validation constraints synchronized verbatim with firebase-blueprint.json & firestore.rules
export const DEFAULT_EXPIRY_DATE = '2032-12-31';
export const REF_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,47}$/;
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 120;
export const MIN_EMAIL_LENGTH = 5;
export const MAX_EMAIL_LENGTH = 160;
export const MIN_POSITION_LENGTH = 2;
export const MAX_POSITION_LENGTH = 140;

export function normalizeReferenceNumber(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidReferenceFormat(ref: string): boolean {
  const normalized = normalizeReferenceNumber(ref);
  return normalized.length >= 3 && normalized.length <= 48 && REF_PATTERN.test(normalized);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isRecordExpired(expiryDate: string): boolean {
  if (!DATE_PATTERN.test(expiryDate)) return false;
  return expiryDate < getTodayIsoDate();
}

export function getEffectiveStatus(
  record: Pick<CertificateRecord, 'status' | 'expiryDate'>
): CertificateStatus {
  if (record.status === 'revoked') {
    return 'revoked';
  }
  if (record.status === 'expired' || isRecordExpired(record.expiryDate)) {
    return 'expired';
  }
  return record.status;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !DATE_PATTERN.test(isoDate)) {
    return 'Not applicable';
  }
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatTimestamp(date: Date | null): string {
  if (!date) return 'Pending timestamp';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function buildVerificationUrl(referenceNumber: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://internship-verification-demo.example';
  return `${origin}/verify/${encodeURIComponent(normalizeReferenceNumber(referenceNumber))}`;
}

export function generateRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `rec-${crypto.randomUUID()}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `rec-${Date.now().toString(36)}-${randomPart}`;
}

export function generateNextReferenceNumber(existingRefs: string[]): string {
  const year = new Date().getFullYear();
  const prefix = `DEMO-${year}-`;
  const existingSet = new Set(existingRefs.map((r) => r.toUpperCase()));
  let seq = 1;
  while (seq < 9999) {
    const candidate = `${prefix}${String(seq).padStart(3, '0')}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
    seq += 1;
  }
  return `${prefix}${Date.now().toString().slice(-4)}`;
}

export function validateCertificateInput(input: CertificateFormInput): string | null {
  const ref = normalizeReferenceNumber(input.referenceNumber);
  if (!isValidReferenceFormat(ref)) {
    return 'Reference number must be 3–48 characters using uppercase letters, numbers, hyphens, or underscores (e.g., DEMO-2026-001).';
  }

  const fullName = input.fullName.trim();
  if (fullName.length < MIN_NAME_LENGTH || fullName.length > MAX_NAME_LENGTH) {
    return `Full name must be between ${MIN_NAME_LENGTH} and ${MAX_NAME_LENGTH} characters.`;
  }

  const email = input.email.trim();
  if (
    email.length < MIN_EMAIL_LENGTH ||
    email.length > MAX_EMAIL_LENGTH ||
    !EMAIL_PATTERN.test(email)
  ) {
    return 'Enter a valid candidate email address.';
  }

  const position = input.position.trim();
  if (position.length < MIN_POSITION_LENGTH || position.length > MAX_POSITION_LENGTH) {
    return `Internship position must be between ${MIN_POSITION_LENGTH} and ${MAX_POSITION_LENGTH} characters.`;
  }

  if (!DATE_PATTERN.test(input.startDate)) {
    return 'Start date is required in YYYY-MM-DD format.';
  }

  if (input.endDate.trim() !== '') {
    if (!DATE_PATTERN.test(input.endDate.trim())) {
      return 'Completion date must be in YYYY-MM-DD format or left blank.';
    }
    if (input.endDate.trim() < input.startDate) {
      return 'Completion date cannot be earlier than the internship start date.';
    }
  }

  if (!DATE_PATTERN.test(input.expiryDate)) {
    return 'Record expiry date is required in YYYY-MM-DD format.';
  }

  if (!['active', 'completed', 'expired', 'revoked'].includes(input.status)) {
    return 'Select a valid record status.';
  }

  return null;
}
