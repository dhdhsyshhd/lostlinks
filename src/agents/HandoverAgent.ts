import { generateNonce, signQrPayload, verifyQrSerialized } from '../lib/crypto.ts';
import type {
  AgentTraceStep,
  QrTokenPayload,
  SignedQrToken,
} from '../lib/types.ts';

export interface IssueQrInput {
  itemId: string;
  claimId: string;
  nowMs?: number;
}

export interface IssueQrOutput {
  token: SignedQrToken;
  trace: AgentTraceStep;
}

export interface ValidateHandoverInput {
  serializedToken: string;
  usedNonces: string[];
  nowMs?: number;
}

export type ValidateHandoverOutput =
  | {
      valid: true;
      payload: QrTokenPayload;
      trace: AgentTraceStep;
    }
  | {
      valid: false;
      reason: string;
      trace: AgentTraceStep;
    };

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export async function issueHandoverQr(input: IssueQrInput): Promise<IssueQrOutput> {
  const issuedAt = input.nowMs ?? Date.now();
  const expiresAt = issuedAt + FIFTEEN_MINUTES_MS;
  const payload: QrTokenPayload = {
    itemId: input.itemId,
    claimId: input.claimId,
    issuedAt,
    expiresAt,
    nonce: generateNonce(),
  };

  const token = await signQrPayload(payload);

  return {
    token,
    trace: {
      agent: 'HandoverAgent',
      summary: `Signed single-use QR token (HMAC-SHA256) expiring in 15 minutes (nonce ${payload.nonce.slice(0, 6)}...).`,
      timestamp: new Date().toISOString(),
    },
  };
}

export async function validateHandoverQr(
  input: ValidateHandoverInput
): Promise<ValidateHandoverOutput> {
  const nowMs = input.nowMs ?? Date.now();
  const verification = await verifyQrSerialized(input.serializedToken);

  if (!verification.valid) {
    return {
      valid: false,
      reason: verification.reason,
      trace: {
        agent: 'HandoverAgent',
        summary: `Rejected QR scan: ${verification.reason}`,
        timestamp: new Date().toISOString(),
      },
    };
  }

  const { payload } = verification;

  if (input.usedNonces.includes(payload.nonce)) {
    const reason = 'Token rejected: this single-use QR code has already been used.';
    return {
      valid: false,
      reason,
      trace: {
        agent: 'HandoverAgent',
        summary: reason,
        timestamp: new Date().toISOString(),
      },
    };
  }

  if (nowMs > payload.expiresAt) {
    const reason = 'Token rejected: QR code has expired (15-minute window elapsed).';
    return {
      valid: false,
      reason,
      trace: {
        agent: 'HandoverAgent',
        summary: reason,
        timestamp: new Date().toISOString(),
      },
    };
  }

  return {
    valid: true,
    payload,
    trace: {
      agent: 'HandoverAgent',
      summary: `Validated HMAC-SHA256 QR token for claim ${payload.claimId}; marking nonce used & status Returned.`,
      timestamp: new Date().toISOString(),
    },
  };
}
