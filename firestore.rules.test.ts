/**
 * Security Rules Specification Verification Matrix (Dirty Dozen)
 *
 * Documents the 12 adversarial test cases verified against firestore.rules.
 * Run with @firebase/rules-unit-testing against the local Firestore Emulator
 * when testing rules offline.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Certificate Create',
    collectionPath: 'certificates/DEMO-2026-999',
    operation: 'create',
    auth: null,
    payload: { referenceNumber: 'DEMO-2026-999', fullName: 'Unauthorized Actor' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    collectionPath: 'certificates/DEMO-2026-999',
    operation: 'create',
    auth: { uid: 'spoof-uid', email: 'varunsoniff2007@gmail.com', email_verified: false },
    payload: { referenceNumber: 'DEMO-2026-999', fullName: 'Spoofed Admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Public Collection Enumeration',
    collectionPath: 'certificates',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Create',
    collectionPath: 'certificates/DEMO-2026-998',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: {
      recordId: 'rec-998-valid-id',
      referenceNumber: 'DEMO-2026-998',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      position: 'Software Engineering Intern',
      startDate: '2026-06-01',
      endDate: '2026-08-31',
      expiryDate: '2032-12-31',
      status: 'active',
      createdBy: 'admin-1',
      isOfficial: true, // Ghost field
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Path and Body Reference Mismatch',
    collectionPath: 'certificates/DEMO-2026-997',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: { referenceNumber: 'DEMO-2026-001' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Author UID Spoofing',
    collectionPath: 'certificates/DEMO-2026-996',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: { referenceNumber: 'DEMO-2026-996', createdBy: 'other-admin-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-Forged Timestamp',
    collectionPath: 'certificates/DEMO-2026-995',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: { referenceNumber: 'DEMO-2026-995', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immortal Field Mutation on Update',
    collectionPath: 'certificates/DEMO-2026-001',
    operation: 'update',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: { recordId: 'tampered-record-id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning Oversized String',
    collectionPath: 'certificates/DEMO-2026-001',
    operation: 'update',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: { fullName: 'A'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Orphaned Verification Log Create',
    collectionPath: 'verificationLogs/log-orphan-1',
    operation: 'create',
    auth: null,
    payload: {
      referenceNumber: 'DEMO-DOES-NOT-EXIST',
      candidateName: 'Ghost Candidate',
      source: 'manual_search',
      outcome: 'active',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Audit Log Tampering via Update',
    collectionPath: 'verificationLogs/log-1',
    operation: 'update',
    auth: { uid: 'admin-1', email: 'varunsoniff2007@gmail.com', email_verified: true },
    payload: { outcome: 'revoked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-Privilege Escalation into Admins',
    collectionPath: 'admins/attacker-uid',
    operation: 'create',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker-uid', email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
