export type UserRole = 'student' | 'staff' | 'admin';

export interface DemoUser {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  phone: string;
  department: string;
}

export type CampusZone =
  | 'Library'
  | 'Hostel A'
  | 'Hostel B'
  | 'Cafeteria'
  | 'Sports Ground'
  | 'Academic Block'
  | 'Parking'
  | 'Admin Block';

export type HeldAtDesk = 'Security Desk' | 'Library Desk' | 'Cafeteria Desk';

export type ItemCategory =
  | 'Wallet'
  | 'ID Card'
  | 'Water Bottle'
  | 'Umbrella'
  | 'Electronics'
  | 'Keys'
  | 'Apparel'
  | 'Book'
  | 'Phone Accessory'
  | 'Eyewear'
  | 'Other';

export interface VisionAttributes {
  category: ItemCategory;
  colors: string[];
  brand: string | null;
  visible_marks: string[];
  condition: string;
}

export interface HiddenDetail {
  id: string;
  /** Staff-only factual detail, never sent to student verification UI */
  fact: string;
  /** Category of clue used by VerificationAgent to phrase a non-hinting question */
  promptType: 'contents' | 'inside_mark' | 'outer_mark' | 'condition' | 'brand_detail' | 'accessory' | 'serial_last4';
  /** Expected keywords/tokens for scoring (kept in agent/store server-side logic, never rendered to student) */
  expectedKeywords: string[];
  /** Custom non-hinting question text */
  question: string;
}

export interface LostReport {
  id: string;
  reporterId: string;
  reporterName: string;
  photoDataUrl: string;
  exifStripped: boolean;
  title: string;
  description: string;
  category: ItemCategory;
  timeLost: string; // ISO string
  zone: CampusZone;
  /** Optional private mark — visible ONLY to staff/admin during verification, never public */
  privateUniqueMark?: string;
  vision: VisionAttributes;
  createdAt: string; // ISO string
  isDemoPrepared?: boolean;
}

export interface FoundItem {
  id: string;
  finderId: string;
  finderName: string;
  photoDataUrl: string;
  exifStripped: boolean;
  title: string;
  description: string;
  category: ItemCategory;
  timeFound: string; // ISO string
  zone: CampusZone;
  /** Held desk + editable storage location, staff/admin only */
  heldAt: HeldAtDesk;
  storageLocation: string;
  /** 2-3 hidden details not visible in photo — staff/admin only */
  hiddenDetails: HiddenDetail[];
  vision: VisionAttributes;
  /** Category-only privacy flag for sensitive items like Student ID cards */
  privacyRedacted?: boolean;
  archived?: boolean;
  createdAt: string; // ISO string
}

export type CaseStatus =
  | 'Reported'
  | 'Matched'
  | 'Claimed'
  | 'Verifying'
  | 'Pending Review'
  | 'Approved'
  | 'Returned'
  | 'Rejected'
  | 'Archived';

export interface MatchCandidate {
  foundItemId: string;
  score: number; // 0-100
  reasons: string[];
  breakdown: {
    visual: number;
    text: number;
    zone: number;
    time: number;
    marks: number;
  };
}

export interface VerificationQuestionPublic {
  id: string;
  question: string;
}

export type AnswerVerdict = 'correct' | 'partial' | 'wrong';

export interface VerificationAnswerRecord {
  questionId: string;
  question: string;
  studentAnswer: string;
  verdict: AnswerVerdict;
}

export interface FraudFlag {
  ruleId: string;
  severity: 'medium' | 'high';
  message: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: UserRole | 'system';
  actorName: string;
  action: string;
  details: string;
}

export interface QrTokenPayload {
  itemId: string;
  claimId: string;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
}

export interface SignedQrToken {
  payload: QrTokenPayload;
  signature: string;
  /** Compact serialized string encoded in QR and copy-paste field */
  serialized: string;
}

export interface ClaimCase {
  id: string;
  lostReportId: string;
  foundItemId: string;
  claimantId: string;
  claimantName: string;
  claimantEmail: string;
  status: CaseStatus;
  matchScore: number;
  matchReasons: string[];
  verificationAnswers: VerificationAnswerRecord[];
  verificationCounts: {
    correct: number;
    partial: number;
    wrong: number;
  };
  fraudFlags: FraudFlag[];
  adminDecisionReason?: string;
  qrToken?: SignedQrToken;
  auditLog: AuditLogEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationMessage {
  id: string;
  recipientUserId: string;
  recipientRole: UserRole;
  channel: 'email' | 'sms';
  subject: string;
  body: string;
  relatedCaseId?: string;
  createdAt: string;
  read: boolean;
}

export interface AgentTraceStep {
  agent: 'VisionPipeline' | 'MatchAgent' | 'VerificationAgent' | 'FraudAgent' | 'NotificationAgent' | 'HandoverAgent';
  summary: string;
  timestamp: string;
}
