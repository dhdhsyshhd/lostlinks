import React, { createContext, useContext, useEffect, useState } from 'react';
import { runFraudAgent } from '../agents/FraudAgent';
import { issueHandoverQr, validateHandoverQr } from '../agents/HandoverAgent';
import { runMatchAgent } from '../agents/MatchAgent';
import { runNotificationAgent } from '../agents/NotificationAgent';
import {
  generateVerificationQuestions,
  scoreVerificationAnswers,
} from '../agents/VerificationAgent';
import {
  createPreparedDemoLostReport,
  createSeedFoundItems,
  DEMO_USERS,
} from '../data/seedData';
import type {
  AgentTraceStep,
  AuditLogEntry,
  CaseStatus,
  ClaimCase,
  FoundItem,
  LostReport,
  MatchCandidate,
  NotificationMessage,
  UserRole,
  VerificationQuestionPublic,
} from './types';

export type AppPage =
  | 'home'
  | 'report-lost'
  | 'report-found'
  | 'matches'
  | 'verification'
  | 'admin'
  | 'handover'
  | 'notifications';

interface PersistedState {
  currentRole: UserRole;
  activeLostReportId: string | null;
  activeFoundItemIdForClaim: string | null;
  activeClaimId: string | null;
  lostReports: LostReport[];
  foundItems: FoundItem[];
  claims: ClaimCase[];
  notifications: NotificationMessage[];
  usedNonces: string[];
  remindedItemIds: string[];
  agentTrace: AgentTraceStep[];
  lastMatches: MatchCandidate[];
  demoPrefillTrigger: number;
}

const STORAGE_KEY = 'lostlink_app_state_v1';

function createInitialState(): PersistedState {
  const now = Date.now();
  return {
    currentRole: 'student',
    activeLostReportId: null,
    activeFoundItemIdForClaim: null,
    activeClaimId: null,
    lostReports: [],
    foundItems: createSeedFoundItems(now),
    claims: [],
    notifications: [],
    usedNonces: [],
    remindedItemIds: [],
    agentTrace: [],
    lastMatches: [],
    demoPrefillTrigger: 0,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = createInitialState();
    const seededKeys = base.foundItems.find((f) => f.id === 'found-keys-06');
    const mergedFound =
      parsed.foundItems && parsed.foundItems.length > 0
        ? parsed.foundItems.map((item) =>
            item.id === 'found-keys-06' &&
            seededKeys &&
            item.photoDataUrl.startsWith('data:image/svg+xml')
              ? seededKeys
              : item
          )
        : base.foundItems;

    return {
      ...base,
      ...parsed,
      foundItems: mergedFound,
    };
  } catch {
    return createInitialState();
  }
}

interface StoreContextValue {
  state: PersistedState;
  currentPage: AppPage;
  setCurrentPage: (page: AppPage) => void;
  setRole: (role: UserRole) => void;
  currentUser: typeof DEMO_USERS.student;
  runDemo: () => void;
  submitLostReport: (
    report: Omit<LostReport, 'id' | 'reporterId' | 'reporterName' | 'createdAt'> & {
      createdAtOverride?: string;
    },
    options?: { redirectTo?: 'home' | 'matches' }
  ) => LostReport;
  submitFoundItem: (
    item: Omit<FoundItem, 'id' | 'finderId' | 'finderName' | 'createdAt'>
  ) => FoundItem;
  findMatchesForReport: (lostReportId: string) => MatchCandidate[];
  startClaimVerification: (foundItemId: string) => void;
  getQuestionsForFoundItem: (foundItemId: string) => VerificationQuestionPublic[];
  submitVerificationClaim: (
    foundItemId: string,
    answers: Array<{ questionId: string; studentAnswer: string }>
  ) => ClaimCase | null;
  approveClaim: (claimId: string) => Promise<void>;
  rejectClaim: (claimId: string, reason: string) => void;
  requestMoreInfo: (claimId: string, note: string) => void;
  updateStorageLocation: (foundItemId: string, location: string) => void;
  runExpiryCheck: () => { archivedCount: number; reminderCount: number };
  verifyAndCompleteHandover: (
    serializedToken: string
  ) => Promise<{ ok: true; claimId: string; itemTitle: string } | { ok: false; reason: string }>;
  recordCaseViewed: (claimId: string) => void;
  markNotificationRead: (msgId: string) => void;
  markAllNotificationsRead: () => void;
  resetAllDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function makeAuditEntry(
  actorRole: UserRole | 'system',
  actorName: string,
  action: string,
  details: string
): AuditLogEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actorRole,
    actorName,
    action,
    details,
  };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [currentPage, setCurrentPage] = useState<AppPage>('home');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in constrained browsers
    }
  }, [state]);

  const currentUser = DEMO_USERS[state.currentRole];

  const setRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, currentRole: role }));
  };

  const runDemo = () => {
    const now = Date.now();
    const seedFound = createSeedFoundItems(now);
    const preparedLost = createPreparedDemoLostReport(now);
    const matchOut = runMatchAgent({ lostReport: preparedLost, foundItems: seedFound });

    const initialNotifs =
      matchOut.candidates.length > 0
        ? runNotificationAgent({
            event: 'MATCH_FOUND',
            itemTitle: preparedLost.title,
            ownerUserId: DEMO_USERS.student.id,
            matchScore: matchOut.candidates[0].score,
          }).messages
        : [];

    setState({
      currentRole: 'student',
      activeLostReportId: preparedLost.id,
      activeFoundItemIdForClaim: null,
      activeClaimId: null,
      lostReports: [preparedLost],
      foundItems: seedFound,
      claims: [],
      notifications: initialNotifs,
      usedNonces: [],
      remindedItemIds: [],
      agentTrace: [
        {
          agent: 'VisionPipeline',
          summary: 'Loaded 12 precomputed seed vision profiles (EXIF/GPS stripped).',
          timestamp: new Date(now).toISOString(),
        },
        matchOut.trace,
      ],
      lastMatches: matchOut.candidates,
      demoPrefillTrigger: Date.now(),
    });
    setCurrentPage('report-lost');
  };

  const submitLostReport: StoreContextValue['submitLostReport'] = (input, options) => {
    const newReport: LostReport = {
      ...input,
      id: `lost-${Date.now()}`,
      reporterId: DEMO_USERS.student.id,
      reporterName: DEMO_USERS.student.name,
      createdAt: input.createdAtOverride ?? new Date().toISOString(),
    };

    const matchOut = runMatchAgent({
      lostReport: newReport,
      foundItems: state.foundItems,
    });

    const newNotifs =
      matchOut.candidates.length > 0
        ? runNotificationAgent({
            event: 'MATCH_FOUND',
            itemTitle: newReport.title,
            ownerUserId: newReport.reporterId,
            matchScore: matchOut.candidates[0].score,
          }).messages
        : [];

    const visionTrace: AgentTraceStep = {
      agent: 'VisionPipeline',
      summary: `Processed photo (EXIF/GPS stripped=${newReport.exifStripped}); extracted colors [${newReport.vision.colors.join(', ')}] & marks [${newReport.vision.visible_marks.join(', ') || 'none'}].`,
      timestamp: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      activeLostReportId: newReport.id,
      lostReports: [
        newReport,
        ...prev.lostReports.filter(
          (r) =>
            r.id !== newReport.id &&
            !(input.isDemoPrepared && r.id === 'lost-demo-wallet')
        ),
      ],
      lastMatches: matchOut.candidates,
      notifications: [...newNotifs, ...prev.notifications],
      agentTrace: [visionTrace, matchOut.trace],
    }));

    setCurrentPage(options?.redirectTo ?? 'home');
    return newReport;
  };

  const submitFoundItem: StoreContextValue['submitFoundItem'] = (input) => {
    const newItem: FoundItem = {
      ...input,
      id: `found-${Date.now()}`,
      finderId: DEMO_USERS.staff.id,
      finderName: DEMO_USERS.staff.name,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      foundItems: [newItem, ...prev.foundItems],
      agentTrace: [
        {
          agent: 'VisionPipeline',
          summary: `Logged found item "${newItem.title}" at ${newItem.heldAt} with ${newItem.hiddenDetails.length} staff-only verification clues (EXIF stripped).`,
          timestamp: new Date().toISOString(),
        },
        ...prev.agentTrace,
      ],
    }));

    return newItem;
  };

  const findMatchesForReport = (lostReportId: string): MatchCandidate[] => {
    const report = state.lostReports.find((r) => r.id === lostReportId);
    if (!report) return [];
    const matchOut = runMatchAgent({
      lostReport: report,
      foundItems: state.foundItems,
    });
    setState((prev) => ({
      ...prev,
      activeLostReportId: lostReportId,
      lastMatches: matchOut.candidates,
      agentTrace: [matchOut.trace, ...prev.agentTrace.slice(0, 5)],
    }));
    return matchOut.candidates;
  };

  const startClaimVerification = (foundItemId: string) => {
    setState((prev) => ({
      ...prev,
      activeFoundItemIdForClaim: foundItemId,
    }));
    setCurrentPage('verification');
  };

  const getQuestionsForFoundItem = (foundItemId: string): VerificationQuestionPublic[] => {
    const item = state.foundItems.find((f) => f.id === foundItemId);
    if (!item) return [];
    return generateVerificationQuestions(item).questions;
  };

  const submitVerificationClaim: StoreContextValue['submitVerificationClaim'] = (
    foundItemId,
    answers
  ) => {
    const foundItem = state.foundItems.find((f) => f.id === foundItemId);
    const lostReport =
      state.lostReports.find((r) => r.id === state.activeLostReportId) ??
      state.lostReports[0];

    if (!foundItem || !lostReport) return null;

    const scoreOut = scoreVerificationAnswers({ foundItem, answers });
    const nowIso = new Date().toISOString();
    const claimId = `claim-${Date.now()}`;

    const fraudOut = runFraudAgent({
      candidateClaim: {
        claimantId: DEMO_USERS.student.id,
        lostReportId: lostReport.id,
        foundItemId: foundItem.id,
        wrongAnswersCount: scoreOut.counts.wrong,
        createdAtIso: nowIso,
      },
      lostReport,
      existingClaims: state.claims,
    });

    const matchEntry = state.lastMatches.find((m) => m.foundItemId === foundItem.id);
    const notifOut = runNotificationAgent({
      event: 'CLAIM_SUBMITTED',
      caseId: claimId,
      itemTitle: foundItem.title,
      ownerUserId: lostReport.reporterId,
      staffUserId: foundItem.finderId,
      adminUserId: DEMO_USERS.admin.id,
    });

    const newClaim: ClaimCase = {
      id: claimId,
      lostReportId: lostReport.id,
      foundItemId: foundItem.id,
      claimantId: DEMO_USERS.student.id,
      claimantName: DEMO_USERS.student.name,
      claimantEmail: DEMO_USERS.student.email,
      status: 'Pending Review',
      matchScore: matchEntry?.score ?? 91,
      matchReasons: matchEntry?.reasons ?? ['Category match', `Zone: ${foundItem.zone}`],
      verificationAnswers: scoreOut.records,
      verificationCounts: scoreOut.counts,
      fraudFlags: fraudOut.flags,
      auditLog: [
        makeAuditEntry('student', DEMO_USERS.student.name, 'Claim & Verification Submitted', 'Completed ownership questions; moved to Pending Review.'),
        makeAuditEntry(
          'system',
          'FraudAgent',
          'Automated Fraud Check',
          fraudOut.flags.length === 0
            ? '0 fraud flags triggered.'
            : `${fraudOut.flags.length} advisory flag(s) attached.`
        ),
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      activeClaimId: newClaim.id,
      claims: [newClaim, ...prev.claims],
      notifications: [...notifOut.messages, ...prev.notifications],
      agentTrace: [scoreOut.trace, fraudOut.trace, notifOut.trace, ...prev.agentTrace],
    }));

    return newClaim;
  };

  const approveClaim = async (claimId: string) => {
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) return;
    const foundItem = state.foundItems.find((f) => f.id === claim.foundItemId);
    if (!foundItem) return;

    const qrOut = await issueHandoverQr({ itemId: foundItem.id, claimId: claim.id });
    const notifOut = runNotificationAgent({
      event: 'CLAIM_APPROVED',
      caseId: claim.id,
      itemTitle: foundItem.title,
      ownerUserId: claim.claimantId,
      staffUserId: foundItem.finderId,
      qrExpiresAtIso: new Date(qrOut.token.payload.expiresAt).toISOString(),
    });

    setState((prev) => ({
      ...prev,
      activeClaimId: claim.id,
      claims: prev.claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: 'Approved',
              qrToken: qrOut.token,
              updatedAt: new Date().toISOString(),
              auditLog: [
                ...c.auditLog,
                makeAuditEntry(
                  'admin',
                  DEMO_USERS.admin.name,
                  'Approved Handover',
                  `Issued single-use QR token expiring in 15m (nonce ${qrOut.token.payload.nonce.slice(0, 6)}...).`
                ),
              ],
            }
          : c
      ),
      notifications: [...notifOut.messages, ...prev.notifications],
      agentTrace: [qrOut.trace, notifOut.trace, ...prev.agentTrace],
    }));
  };

  const rejectClaim = (claimId: string, reason: string) => {
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) return;
    const foundItem = state.foundItems.find((f) => f.id === claim.foundItemId);
    const notifOut = runNotificationAgent({
      event: 'CLAIM_REJECTED',
      caseId: claim.id,
      itemTitle: foundItem?.title ?? 'Item',
      ownerUserId: claim.claimantId,
      reason,
    });

    setState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: 'Rejected',
              adminDecisionReason: reason,
              updatedAt: new Date().toISOString(),
              auditLog: [
                ...c.auditLog,
                makeAuditEntry('admin', DEMO_USERS.admin.name, 'Rejected Claim', reason),
              ],
            }
          : c
      ),
      notifications: [...notifOut.messages, ...prev.notifications],
      agentTrace: [notifOut.trace, ...prev.agentTrace],
    }));
  };

  const requestMoreInfo = (claimId: string, note: string) => {
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) return;
    const foundItem = state.foundItems.find((f) => f.id === claim.foundItemId);
    const notifOut = runNotificationAgent({
      event: 'INFO_REQUESTED',
      caseId: claim.id,
      itemTitle: foundItem?.title ?? 'Item',
      ownerUserId: claim.claimantId,
      reason: note,
    });

    setState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              auditLog: [
                ...c.auditLog,
                makeAuditEntry('admin', DEMO_USERS.admin.name, 'Requested More Info', note),
              ],
            }
          : c
      ),
      notifications: [...notifOut.messages, ...prev.notifications],
      agentTrace: [notifOut.trace, ...prev.agentTrace],
    }));
  };

  const updateStorageLocation = (foundItemId: string, location: string) => {
    setState((prev) => ({
      ...prev,
      foundItems: prev.foundItems.map((f) =>
        f.id === foundItemId ? { ...f, storageLocation: location } : f
      ),
      claims: prev.claims.map((c) =>
        c.foundItemId === foundItemId
          ? {
              ...c,
              auditLog: [
                ...c.auditLog,
                makeAuditEntry(
                  prev.currentRole,
                  DEMO_USERS[prev.currentRole].name,
                  'Updated Storage Location',
                  `Moved to "${location}"`
                ),
              ],
            }
          : c
      ),
    }));
  };

  const runExpiryCheck = (): { archivedCount: number; reminderCount: number } => {
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 3600 * 1000;
    const thirtyDaysMs = 30 * 24 * 3600 * 1000;

    let archivedCount = 0;
    let reminderCount = 0;
    const newNotifs: NotificationMessage[] = [];
    const newRemindedIds = new Set(state.remindedItemIds);

    const activeClaimItemIds = new Set(
      state.claims
        .filter((c) => c.status === 'Approved' || c.status === 'Returned')
        .map((c) => c.foundItemId)
    );

    const updatedItems = state.foundItems.map((item) => {
      if (item.archived || activeClaimItemIds.has(item.id)) return item;
      const ageMs = nowMs - new Date(item.timeFound).getTime();

      if (ageMs > thirtyDaysMs) {
        archivedCount++;
        return { ...item, archived: true };
      }

      if (ageMs > sevenDaysMs && !newRemindedIds.has(item.id)) {
        reminderCount++;
        newRemindedIds.add(item.id);
        const notifOut = runNotificationAgent({
          event: 'UNCLAIMED_REMINDER',
          itemTitle: item.title,
          staffUserId: item.finderId,
        });
        newNotifs.push(...notifOut.messages);
      }

      return item;
    });

    setState((prev) => ({
      ...prev,
      foundItems: updatedItems,
      remindedItemIds: Array.from(newRemindedIds),
      notifications: [...newNotifs, ...prev.notifications],
      agentTrace: [
        {
          agent: 'NotificationAgent',
          summary: `Expiry check complete: archived ${archivedCount} item(s) >30d, sent ${reminderCount} reminder(s) >7d.`,
          timestamp: new Date().toISOString(),
        },
        ...prev.agentTrace,
      ],
    }));

    return { archivedCount, reminderCount };
  };

  const verifyAndCompleteHandover: StoreContextValue['verifyAndCompleteHandover'] = async (
    serializedToken
  ) => {
    const validation = await validateHandoverQr({
      serializedToken,
      usedNonces: state.usedNonces,
    });

    if (!validation.valid) {
      setState((prev) => ({
        ...prev,
        agentTrace: [validation.trace, ...prev.agentTrace],
      }));
      return { ok: false, reason: validation.reason };
    }

    const { payload } = validation;
    const claim = state.claims.find((c) => c.id === payload.claimId);
    if (!claim) {
      return { ok: false, reason: 'Claim record for this token was not found.' };
    }
    if (claim.status !== 'Approved') {
      return {
        ok: false,
        reason: `Claim is currently "${claim.status}" and cannot be handed over.`,
      };
    }

    const foundItem = state.foundItems.find((f) => f.id === claim.foundItemId);
    const notifOut = runNotificationAgent({
      event: 'ITEM_RETURNED',
      caseId: claim.id,
      itemTitle: foundItem?.title ?? 'Item',
      ownerUserId: claim.claimantId,
      staffUserId: foundItem?.finderId ?? DEMO_USERS.staff.id,
    });

    setState((prev) => ({
      ...prev,
      usedNonces: [...prev.usedNonces, payload.nonce],
      claims: prev.claims.map((c) =>
        c.id === claim.id
          ? {
              ...c,
              status: 'Returned',
              updatedAt: new Date().toISOString(),
              auditLog: [
                ...c.auditLog,
                makeAuditEntry(
                  'staff',
                  DEMO_USERS.staff.name,
                  'QR Handover Completed',
                  `Verified signed token & retired single-use nonce ${payload.nonce.slice(0, 6)}...`
                ),
              ],
            }
          : c
      ),
      notifications: [...notifOut.messages, ...prev.notifications],
      agentTrace: [validation.trace, notifOut.trace, ...prev.agentTrace],
    }));

    return {
      ok: true,
      claimId: claim.id,
      itemTitle: foundItem?.title ?? 'Item',
    };
  };

  const recordCaseViewed = (claimId: string) => {
    const actor = DEMO_USERS[state.currentRole];
    setState((prev) => {
      const target = prev.claims.find((c) => c.id === claimId);
      if (!target) return prev;
      const last = target.auditLog[target.auditLog.length - 1];
      if (
        last &&
        last.action === 'Case Viewed' &&
        last.actorRole === actor.role &&
        Date.now() - new Date(last.timestamp).getTime() < 60_000
      ) {
        return prev;
      }
      return {
        ...prev,
        claims: prev.claims.map((c) =>
          c.id === claimId
            ? {
                ...c,
                auditLog: [
                  ...c.auditLog,
                  makeAuditEntry(actor.role, actor.name, 'Case Viewed', 'Inspected case details.'),
                ],
              }
            : c
        ),
      };
    });
  };

  const markNotificationRead = (msgId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === msgId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientRole === prev.currentRole ? { ...n, read: true } : n
      ),
    }));
  };

  const resetAllDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    setCurrentPage('home');
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        currentPage,
        setCurrentPage,
        setRole,
        currentUser,
        runDemo,
        submitLostReport,
        submitFoundItem,
        findMatchesForReport,
        startClaimVerification,
        getQuestionsForFoundItem,
        submitVerificationClaim,
        approveClaim,
        rejectClaim,
        requestMoreInfo,
        updateStorageLocation,
        runExpiryCheck,
        verifyAndCompleteHandover,
        recordCaseViewed,
        markNotificationRead,
        markAllNotificationsRead,
        resetAllDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function getLostReportStatus(
  report: LostReport,
  claims: ClaimCase[],
  foundItems: FoundItem[]
): CaseStatus {
  const related = claims.filter((c) => c.lostReportId === report.id);
  if (related.length > 0) {
    const priority: CaseStatus[] = ['Returned', 'Approved', 'Pending Review', 'Verifying', 'Claimed', 'Rejected', 'Archived'];
    for (const s of priority) {
      if (related.some((c) => c.status === s)) return s;
    }
    return related[0].status;
  }
  const matchOut = runMatchAgent({ lostReport: report, foundItems });
  return matchOut.candidates.length > 0 ? 'Matched' : 'Reported';
}

export function useLostLinkStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useLostLinkStore must be used inside StoreProvider');
  }
  return ctx;
}
