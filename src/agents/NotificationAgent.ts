import type {
  AgentTraceStep,
  NotificationMessage,
  UserRole,
} from '../lib/types.ts';

export type NotificationEventType =
  | 'MATCH_FOUND'
  | 'CLAIM_SUBMITTED'
  | 'CLAIM_APPROVED'
  | 'CLAIM_REJECTED'
  | 'INFO_REQUESTED'
  | 'ITEM_RETURNED'
  | 'UNCLAIMED_REMINDER';

export interface CreateNotificationsInput {
  event: NotificationEventType;
  caseId?: string;
  itemTitle: string;
  ownerUserId?: string;
  staffUserId?: string;
  adminUserId?: string;
  matchScore?: number;
  reason?: string;
  qrExpiresAtIso?: string;
}

export interface CreateNotificationsOutput {
  messages: NotificationMessage[];
  trace: AgentTraceStep;
}

function makeMsg(params: {
  recipientUserId: string;
  recipientRole: UserRole;
  channel: 'email' | 'sms';
  subject: string;
  body: string;
  relatedCaseId?: string;
}): NotificationMessage {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recipientUserId: params.recipientUserId,
    recipientRole: params.recipientRole,
    channel: params.channel,
    subject: params.subject,
    body: params.body,
    relatedCaseId: params.relatedCaseId,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

export function runNotificationAgent(input: CreateNotificationsInput): CreateNotificationsOutput {
  const {
    event,
    caseId,
    itemTitle,
    ownerUserId = 'student-1',
    staffUserId = 'staff-1',
    adminUserId = 'admin-1',
    matchScore,
    reason,
    qrExpiresAtIso,
  } = input;

  const messages: NotificationMessage[] = [];

  switch (event) {
    case 'MATCH_FOUND':
      messages.push(
        makeMsg({
          recipientUserId: ownerUserId,
          recipientRole: 'student',
          channel: 'email',
          subject: `Potential Match Found: ${itemTitle}`,
          body: `LostLink AI found a ${matchScore ?? 90}% estimated match for "${itemTitle}". Open Matches to verify ownership.`,
          relatedCaseId: caseId,
        })
      );
      break;

    case 'CLAIM_SUBMITTED':
      messages.push(
        makeMsg({
          recipientUserId: adminUserId,
          recipientRole: 'admin',
          channel: 'email',
          subject: `Claim Pending Review: ${itemTitle}`,
          body: `A student completed ownership verification for "${itemTitle}". Please review verification scores and fraud checks.`,
          relatedCaseId: caseId,
        }),
        makeMsg({
          recipientUserId: staffUserId,
          recipientRole: 'staff',
          channel: 'sms',
          subject: `Claim Filed for Desk Item: ${itemTitle}`,
          body: `Claimant submitted verification for "${itemTitle}". Awaiting Admin approval before handover.`,
          relatedCaseId: caseId,
        })
      );
      break;

    case 'CLAIM_APPROVED':
      messages.push(
        makeMsg({
          recipientUserId: ownerUserId,
          recipientRole: 'student',
          channel: 'sms',
          subject: `Claim Approved — QR Handover Ready`,
          body: `Your claim for "${itemTitle}" is approved! Your single-use QR handover pass is ready (valid 15 mins${qrExpiresAtIso ? ` until ${new Date(qrExpiresAtIso).toLocaleTimeString()}` : ''}).`,
          relatedCaseId: caseId,
        }),
        makeMsg({
          recipientUserId: staffUserId,
          recipientRole: 'staff',
          channel: 'email',
          subject: `Approved for Handover: ${itemTitle}`,
          body: `Admin approved handover for "${itemTitle}". Verify the owner's QR code or pasted token on the Handover screen.`,
          relatedCaseId: caseId,
        })
      );
      break;

    case 'CLAIM_REJECTED':
      messages.push(
        makeMsg({
          recipientUserId: ownerUserId,
          recipientRole: 'student',
          channel: 'email',
          subject: `Claim Update: ${itemTitle}`,
          body: `Your claim for "${itemTitle}" could not be approved. Reason: ${reason || 'Ownership details did not match.'}`,
          relatedCaseId: caseId,
        })
      );
      break;

    case 'INFO_REQUESTED':
      messages.push(
        makeMsg({
          recipientUserId: ownerUserId,
          recipientRole: 'student',
          channel: 'email',
          subject: `More Info Needed: ${itemTitle}`,
          body: `Campus Lost & Found Admin requested additional details for "${itemTitle}": ${reason || 'Please clarify distinguishing marks or contents.'}`,
          relatedCaseId: caseId,
        })
      );
      break;

    case 'ITEM_RETURNED':
      messages.push(
        makeMsg({
          recipientUserId: ownerUserId,
          recipientRole: 'student',
          channel: 'sms',
          subject: `Handover Complete: ${itemTitle}`,
          body: `"${itemTitle}" has been marked Returned. Thank you for using LostLink!`,
          relatedCaseId: caseId,
        }),
        makeMsg({
          recipientUserId: staffUserId,
          recipientRole: 'staff',
          channel: 'email',
          subject: `Return Logged: ${itemTitle}`,
          body: `QR handover completed and single-use nonce retired for "${itemTitle}". Case status: Returned.`,
          relatedCaseId: caseId,
        })
      );
      break;

    case 'UNCLAIMED_REMINDER':
      messages.push(
        makeMsg({
          recipientUserId: staffUserId,
          recipientRole: 'staff',
          channel: 'email',
          subject: `7+ Day Unclaimed Reminder: ${itemTitle}`,
          body: `"${itemTitle}" has remained unclaimed for over 7 days. Please verify shelf label and storage status.`,
          relatedCaseId: caseId,
        })
      );
      break;
  }

  return {
    messages,
    trace: {
      agent: 'NotificationAgent',
      summary: `Created ${messages.length} simulated message(s) for event ${event}.`,
      timestamp: new Date().toISOString(),
    },
  };
}
