import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  CertificateFormInput,
  CertificateRecord,
  DEFAULT_EXPIRY_DATE,
  generateRecordId,
  getEffectiveStatus,
  isValidReferenceFormat,
  normalizeReferenceNumber,
  validateCertificateInput,
  VerificationLog,
  VerificationSource,
} from '../types/certificate';

const CERTIFICATES_COLLECTION = 'certificates';
const VERIFICATION_LOGS_COLLECTION = 'verificationLogs';
const ADMINS_COLLECTION = 'admins';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  return null;
}

function mapCertificateDoc(id: string, data: Record<string, unknown>): CertificateRecord {
  return {
    recordId: String(data.recordId ?? id),
    referenceNumber: String(data.referenceNumber ?? id),
    fullName: String(data.fullName ?? ''),
    email: String(data.email ?? ''),
    position: String(data.position ?? ''),
    startDate: String(data.startDate ?? ''),
    endDate: String(data.endDate ?? ''),
    expiryDate: String(data.expiryDate ?? DEFAULT_EXPIRY_DATE),
    status: (data.status as CertificateRecord['status']) ?? 'active',
    createdBy: String(data.createdBy ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function checkIsAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getCertificateByReference(
  rawReference: string
): Promise<CertificateRecord | null> {
  const ref = normalizeReferenceNumber(rawReference);
  if (!isValidReferenceFormat(ref)) {
    return null;
  }
  const path = `${CERTIFICATES_COLLECTION}/${ref}`;
  try {
    const snap = await getDoc(doc(db, CERTIFICATES_COLLECTION, ref));
    if (!snap.exists()) {
      return null;
    }
    return mapCertificateDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listCertificates(maxItems = 200): Promise<CertificateRecord[]> {
  try {
    const q = query(
      collection(db, CERTIFICATES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCertificateDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CERTIFICATES_COLLECTION);
  }
}

export async function createCertificate(
  input: CertificateFormInput,
  adminUid: string
): Promise<CertificateRecord> {
  const validationError = validateCertificateInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const referenceNumber = normalizeReferenceNumber(input.referenceNumber);
  const docRef = doc(db, CERTIFICATES_COLLECTION, referenceNumber);
  const path = `${CERTIFICATES_COLLECTION}/${referenceNumber}`;

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      throw new Error(
        `Reference number ${referenceNumber} is already assigned to another candidate. Every candidate must have a unique reference number.`
      );
    }

    const recordId = generateRecordId();
    const payload = {
      recordId,
      referenceNumber,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      position: input.position.trim(),
      startDate: input.startDate.trim(),
      endDate: input.endDate.trim(),
      expiryDate: input.expiryDate.trim() || DEFAULT_EXPIRY_DATE,
      status: input.status,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, payload);

    const createdSnap = await getDoc(docRef);
    if (createdSnap.exists()) {
      return mapCertificateDoc(createdSnap.id, createdSnap.data() as Record<string, unknown>);
    }

    return {
      ...payload,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already assigned')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCertificate(
  referenceNumber: string,
  input: Omit<CertificateFormInput, 'referenceNumber'>
): Promise<void> {
  const normalizedRef = normalizeReferenceNumber(referenceNumber);
  const validationError = validateCertificateInput({
    ...input,
    referenceNumber: normalizedRef,
  });
  if (validationError) {
    throw new Error(validationError);
  }

  const docRef = doc(db, CERTIFICATES_COLLECTION, normalizedRef);
  const path = `${CERTIFICATES_COLLECTION}/${normalizedRef}`;

  try {
    await updateDoc(docRef, {
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      position: input.position.trim(),
      startDate: input.startDate.trim(),
      endDate: input.endDate.trim(),
      expiryDate: input.expiryDate.trim() || DEFAULT_EXPIRY_DATE,
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCertificate(referenceNumber: string): Promise<void> {
  const normalizedRef = normalizeReferenceNumber(referenceNumber);
  const docRef = doc(db, CERTIFICATES_COLLECTION, normalizedRef);
  const path = `${CERTIFICATES_COLLECTION}/${normalizedRef}`;

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function logVerificationActivity(
  record: CertificateRecord,
  source: VerificationSource
): Promise<void> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const path = `${VERIFICATION_LOGS_COLLECTION}/${logId}`;
  try {
    await setDoc(doc(db, VERIFICATION_LOGS_COLLECTION, logId), {
      referenceNumber: record.referenceNumber,
      candidateName: record.fullName.slice(0, 120),
      source,
      outcome: getEffectiveStatus(record),
      verifiedAt: serverTimestamp(),
    });
  } catch (error) {
    // Do not block public verification display if logging encounters a transient failure
    console.warn('Verification activity log skipped:', path, error);
  }
}

export async function listVerificationLogs(maxItems = 100): Promise<VerificationLog[]> {
  try {
    const q = query(
      collection(db, VERIFICATION_LOGS_COLLECTION),
      orderBy('verifiedAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        referenceNumber: String(data.referenceNumber ?? ''),
        candidateName: String(data.candidateName ?? ''),
        source: (data.source as VerificationSource) ?? 'qr_scan',
        outcome: (data.outcome as CertificateRecord['status']) ?? 'active',
        verifiedAt: toDate(data.verifiedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, VERIFICATION_LOGS_COLLECTION);
  }
}

export async function seedSampleDemoRecords(adminUid: string): Promise<number> {
  const samples: CertificateFormInput[] = [
    {
      referenceNumber: 'DEMO-2026-001',
      fullName: 'Aarav Mehta',
      email: 'aarav.mehta@demo-interns.example',
      position: 'Data Intelligence & Analytics Intern',
      startDate: '2026-01-12',
      endDate: '2026-06-30',
      expiryDate: DEFAULT_EXPIRY_DATE,
      status: 'completed',
    },
    {
      referenceNumber: 'DEMO-2026-002',
      fullName: 'Elena Rostova',
      email: 'elena.rostova@demo-interns.example',
      position: 'Cloud Security Engineering Intern',
      startDate: '2026-06-01',
      endDate: '',
      expiryDate: DEFAULT_EXPIRY_DATE,
      status: 'active',
    },
    {
      referenceNumber: 'DEMO-2026-003',
      fullName: 'Marcus Vance',
      email: 'marcus.vance@demo-interns.example',
      position: 'Applied Machine Learning Intern',
      startDate: '2024-05-15',
      endDate: '2024-08-15',
      expiryDate: '2025-12-31',
      status: 'expired',
    },
    {
      referenceNumber: 'DEMO-2026-004',
      fullName: 'Priya Nair',
      email: 'priya.nair@demo-interns.example',
      position: 'Product Systems Intern',
      startDate: '2026-02-01',
      endDate: '2026-04-15',
      expiryDate: DEFAULT_EXPIRY_DATE,
      status: 'revoked',
    },
  ];

  let createdCount = 0;
  for (const sample of samples) {
    const existing = await getCertificateByReference(sample.referenceNumber);
    if (!existing) {
      await createCertificate(sample, adminUid);
      createdCount += 1;
    }
  }
  return createdCount;
}
