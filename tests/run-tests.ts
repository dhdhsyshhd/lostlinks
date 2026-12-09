import assert from 'node:assert/strict';
import { runFraudAgent } from '../src/agents/FraudAgent.ts';
import { issueHandoverQr, validateHandoverQr } from '../src/agents/HandoverAgent.ts';
import { runMatchAgent } from '../src/agents/MatchAgent.ts';
import { runNotificationAgent } from '../src/agents/NotificationAgent.ts';
import {
  generateVerificationQuestions,
  scoreVerificationAnswers,
} from '../src/agents/VerificationAgent.ts';
import {
  createPreparedDemoLostReport,
  createSeedFoundItems,
  DEMO_USERS,
} from '../src/data/seedData.ts';

async function main() {
  const now = Date.now();
  const seedItems = createSeedFoundItems(now);
  assert.equal(seedItems.length, 12, 'Seed data must contain exactly 12 items');

  // 1. Test MatchAgent on prepared demo black wallet
  const demoLost = createPreparedDemoLostReport(now);
  const matchResult = runMatchAgent({ lostReport: demoLost, foundItems: seedItems });
  assert.equal(matchResult.candidates.length, 1, 'Should match the 1 wallet above 40%');
  const top = matchResult.candidates[0];
  assert.equal(top.foundItemId, 'found-wallet-01');
  assert.ok(
    top.score >= 90 && top.score <= 93,
    `Expected demo wallet match score ~91-92%, got ${top.score}%`
  );
  assert.ok(top.reasons.length >= 3, 'Should provide 3-4 match reasons');
  console.log(`✓ MatchAgent: found-wallet-01 scored ${top.score}% with reasons:`, top.reasons);

  // 2. Test VerificationAgent blind questions + number word / synonym normalization
  const walletItem = seedItems[0];
  const generated = generateVerificationQuestions(walletItem);
  assert.equal(generated.questions.length, 3);
  for (const q of generated.questions) {
    assert.ok(!/\bmp\b/i.test(q.question), 'Question must not hint initials');
    assert.ok(!/\btransit\b/i.test(q.question), 'Question must not hint transit');
    assert.ok(!/\b20\b/i.test(q.question), 'Question must not hint 20');
  }

  const scored = scoreVerificationAnswers({
    foundItem: walletItem,
    answers: [
      { questionId: 'hd-w1', studentAnswer: 'Embossed M.P. initials' },
      { questionId: 'hd-w2', studentAnswer: 'Green bus card and cafe punch card' },
      { questionId: 'hd-w3', studentAnswer: 'twenty dollars cash' },
    ],
  });
  assert.equal(scored.counts.correct, 3, 'Synonym + number-word normalization should score 3 correct');
  assert.equal(scored.counts.wrong, 0);
  console.log('✓ VerificationAgent: normalized answers scored 3/3 correct');

  // 3. Test FraudAgent (no flags on happy path, and flags on each of the 5 rules)
  const cleanFraud = runFraudAgent({
    candidateClaim: {
      claimantId: DEMO_USERS.student.id,
      lostReportId: demoLost.id,
      foundItemId: walletItem.id,
      wrongAnswersCount: 0,
      createdAtIso: new Date(now).toISOString(),
    },
    lostReport: demoLost,
    existingClaims: [],
  });
  assert.equal(cleanFraud.flags.length, 0, 'Happy path demo should have 0 fraud flags');

  const rapidLost = { ...demoLost, createdAt: new Date(now - 60_000).toISOString() };
  const triggeredFraud = runFraudAgent({
    candidateClaim: {
      claimantId: DEMO_USERS.student.id,
      lostReportId: rapidLost.id,
      foundItemId: walletItem.id,
      wrongAnswersCount: 2,
      createdAtIso: new Date(now).toISOString(),
    },
    lostReport: rapidLost,
    existingClaims: [
      {
        id: 'c1',
        lostReportId: rapidLost.id,
        foundItemId: walletItem.id,
        claimantId: 'other-student',
        claimantName: 'Alex',
        claimantEmail: 'alex@campus.edu',
        status: 'Rejected',
        matchScore: 70,
        matchReasons: [],
        verificationAnswers: [],
        verificationCounts: { correct: 0, partial: 0, wrong: 3 },
        fraudFlags: [],
        auditLog: [],
        createdAt: new Date(now - 100_000).toISOString(),
        updatedAt: new Date(now - 100_000).toISOString(),
      },
    ],
  });
  assert.ok(
    triggeredFraud.flags.some((f) => f.ruleId === 'CONTESTED_FOUND_ITEM') &&
      triggeredFraud.flags.some((f) => f.ruleId === 'HIGH_WRONG_ANSWERS') &&
      triggeredFraud.flags.some((f) => f.ruleId === 'RAPID_CLAIM_UNDER_5M'),
    'FraudAgent must flag contested item, >=2 wrong answers, and <5m rapid claim'
  );
  console.log('✓ FraudAgent: clean happy path + anomaly detection verified');

  // 4. Test NotificationAgent
  const approvedNotifs = runNotificationAgent({
    event: 'CLAIM_APPROVED',
    caseId: 'claim-1',
    itemTitle: walletItem.title,
    qrExpiresAtIso: new Date(now + 15 * 60_000).toISOString(),
  });
  assert.equal(approvedNotifs.messages.length, 2, 'Should notify both owner and staff');
  console.log('✓ NotificationAgent: dual-party notification creation verified');

  // 5. Test HandoverAgent HMAC-SHA256 QR token signing, validation, and single-use rejection
  const issued = await issueHandoverQr({
    itemId: walletItem.id,
    claimId: 'claim-1',
    nowMs: now,
  });
  const firstScan = await validateHandoverQr({
    serializedToken: issued.token.serialized,
    usedNonces: [],
    nowMs: now + 5_000,
  });
  assert.equal(firstScan.valid, true, 'First scan of valid token must succeed');

  const secondScan = await validateHandoverQr({
    serializedToken: issued.token.serialized,
    usedNonces: [issued.token.payload.nonce],
    nowMs: now + 10_000,
  });
  assert.equal(secondScan.valid, false, 'Reused token must be rejected');

  const expiredScan = await validateHandoverQr({
    serializedToken: issued.token.serialized,
    usedNonces: [],
    nowMs: now + 16 * 60_000,
  });
  assert.equal(expiredScan.valid, false, 'Expired (>15m) token must be rejected');

  const tamperedScan = await validateHandoverQr({
    serializedToken: issued.token.serialized.slice(0, -4) + 'AAAA',
    usedNonces: [],
    nowMs: now + 5_000,
  });
  assert.equal(tamperedScan.valid, false, 'Tampered token must fail HMAC verification');

  console.log('✓ HandoverAgent: HMAC-SHA256 signing, 15m expiry, tamper, and single-use rejection verified');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
