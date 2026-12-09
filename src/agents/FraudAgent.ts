import type {
  AgentTraceStep,
  ClaimCase,
  FraudFlag,
  LostReport,
} from '../lib/types.ts';

export interface FraudAgentInput {
  candidateClaim: {
    claimantId: string;
    lostReportId: string;
    foundItemId: string;
    wrongAnswersCount: number;
    createdAtIso: string;
  };
  lostReport: LostReport;
  existingClaims: ClaimCase[];
}

export interface FraudAgentOutput {
  flags: FraudFlag[];
  trace: AgentTraceStep;
}

/**
 * Rules-only FraudAgent (no ML). Never auto-rejects; emits advisory flags for Admin review.
 */
export function runFraudAgent(input: FraudAgentInput): FraudAgentOutput {
  const { candidateClaim, lostReport, existingClaims } = input;
  const flags: FraudFlag[] = [];
  const nowMs = new Date(candidateClaim.createdAtIso).getTime();

  // Rule 1: One user files 3 or more claims within 24 hours
  const twentyFourHoursMs = 24 * 3600 * 1000;
  const recentUserClaims = existingClaims.filter(
    (c) =>
      c.claimantId === candidateClaim.claimantId &&
      nowMs - new Date(c.createdAt).getTime() <= twentyFourHoursMs
  );
  if (recentUserClaims.length + 1 >= 3) {
    flags.push({
      ruleId: 'USER_CLAIM_VELOCITY_24H',
      severity: 'high',
      message: `Claimant has filed ${recentUserClaims.length + 1} claims within the last 24 hours.`,
    });
  }

  // Rule 2: One found item is claimed by 2 or more different users
  const otherClaimantsForItem = new Set(
    existingClaims
      .filter(
        (c) =>
          c.foundItemId === candidateClaim.foundItemId &&
          c.claimantId !== candidateClaim.claimantId
      )
      .map((c) => c.claimantId)
  );
  if (otherClaimantsForItem.size >= 1) {
    flags.push({
      ruleId: 'CONTESTED_FOUND_ITEM',
      severity: 'high',
      message: `Found item has been claimed by ${otherClaimantsForItem.size + 1} different users.`,
    });
  }

  // Rule 3: A verification has 2 or more wrong answers
  if (candidateClaim.wrongAnswersCount >= 2) {
    flags.push({
      ruleId: 'HIGH_WRONG_ANSWERS',
      severity: 'high',
      message: `Verification had ${candidateClaim.wrongAnswersCount} wrong answers.`,
    });
  }

  // Rule 4: A claim is filed within 5 minutes of the lost report
  const fiveMinutesMs = 5 * 60 * 1000;
  const reportCreatedMs = new Date(lostReport.createdAt).getTime();
  if (nowMs - reportCreatedMs < fiveMinutesMs) {
    flags.push({
      ruleId: 'RAPID_CLAIM_UNDER_5M',
      severity: 'medium',
      message: 'Claim was filed within 5 minutes of the lost report submission.',
    });
  }

  // Rule 5: A lost report has 3 or more rejected claims
  const rejectedForLostReport = existingClaims.filter(
    (c) => c.lostReportId === candidateClaim.lostReportId && c.status === 'Rejected'
  );
  if (rejectedForLostReport.length >= 3) {
    flags.push({
      ruleId: 'REPEAT_REJECTED_REPORT',
      severity: 'medium',
      message: `Lost report already has ${rejectedForLostReport.length} rejected claims.`,
    });
  }

  return {
    flags,
    trace: {
      agent: 'FraudAgent',
      summary:
        flags.length === 0
          ? '5 deterministic fraud rules evaluated: 0 flags raised.'
          : `5 deterministic fraud rules evaluated: ${flags.length} flag(s) sent to Admin (no auto-reject).`,
      timestamp: new Date().toISOString(),
    },
  };
}
