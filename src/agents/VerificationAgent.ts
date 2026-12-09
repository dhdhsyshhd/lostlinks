import type {
  AgentTraceStep,
  AnswerVerdict,
  FoundItem,
  HiddenDetail,
  VerificationAnswerRecord,
  VerificationQuestionPublic,
} from '../lib/types.ts';

export interface GenerateQuestionsOutput {
  questions: VerificationQuestionPublic[];
  trace: AgentTraceStep;
}

export interface ScoreVerificationInput {
  foundItem: FoundItem;
  answers: Array<{ questionId: string; studentAnswer: string }>;
}

export interface ScoreVerificationOutput {
  records: VerificationAnswerRecord[];
  counts: {
    correct: number;
    partial: number;
    wrong: number;
  };
  trace: AgentTraceStep;
}

const NUMBER_WORDS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  fifteen: '15',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  hundred: '100',
};

const ANSWER_SYNONYMS: Record<string, string> = {
  chapstick: 'balm',
  lipbalm: 'balm',
  metro: 'transit',
  bus: 'transit',
  subway: 'transit',
  cafe: 'coffee',
  starbucks: 'coffee',
  espresso: 'coffee',
  bucks: 'dollar',
  dollars: 'dollar',
  usd: 'dollar',
  rip: 'tear',
  ripped: 'tear',
  torn: 'tear',
  decal: 'sticker',
  label: 'sticker',
  purse: 'wallet',
  flask: 'bottle',
  torch: 'flashlight',
  led: 'flashlight',
  medium: 'm',
  med: 'm',
  right: 'right',
  r: 'right',
  left: 'left',
  l: 'left',
  wipe: 'cloth',
  microfiber: 'cloth',
};

const FORBIDDEN_QUESTION_TERMS = [
  'ssn',
  'social security',
  'passport',
  'driver license',
  'credit card',
  'debit card',
  'cvv',
  'pin number',
  'password',
  'passcode',
  'full id number',
];

function sanitizeQuestion(detail: HiddenDetail): string {
  const lower = detail.question.toLowerCase();
  const isSensitive = FORBIDDEN_QUESTION_TERMS.some((term) => lower.includes(term));
  if (isSensitive) {
    return 'Describe any non-sensitive physical mark, accessory, or non-ID item associated with this object.';
  }
  return detail.question;
}

export function normalizeAnswerText(raw: string): string[] {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const rawTokens = cleaned.split(' ');
  const normalized: string[] = [];

  for (const tok of rawTokens) {
    const numMapped = NUMBER_WORDS[tok] ?? tok;
    const synMapped = ANSWER_SYNONYMS[numMapped] ?? numMapped;
    normalized.push(synMapped);
  }

  // Also add concatenated token without spaces for initials like "m p" -> "mp"
  const joined = rawTokens.join('');
  if (joined.length >= 2 && joined.length <= 6) {
    normalized.push(joined);
  }

  return Array.from(new Set(normalized));
}

function scoreSingleAnswer(detail: HiddenDetail, studentAnswer: string): AnswerVerdict {
  const answerTokens = normalizeAnswerText(studentAnswer);
  if (answerTokens.length === 0) return 'wrong';

  const expectedTokens = detail.expectedKeywords.flatMap((kw) => normalizeAnswerText(kw));
  const uniqueExpected = Array.from(new Set(expectedTokens));
  if (uniqueExpected.length === 0) return 'partial';

  if (detail.promptType === 'serial_last4') {
    const digitsOnly = studentAnswer.replace(/\D/g, '');
    const match = detail.expectedKeywords.some((kw) => digitsOnly.endsWith(kw));
    return match ? 'correct' : 'wrong';
  }

  let matches = 0;
  for (const exp of uniqueExpected) {
    if (answerTokens.includes(exp)) {
      matches++;
    }
  }

  if (matches >= 2 || (uniqueExpected.length === 1 && matches === 1)) {
    return 'correct';
  }
  if (matches === 1) {
    return 'partial';
  }
  return 'wrong';
}

/**
 * Generates 2-3 non-hinting ownership questions from staff-only hidden details.
 * Never returns expected answers or raw hidden facts to the student UI.
 */
export function generateVerificationQuestions(foundItem: FoundItem): GenerateQuestionsOutput {
  const selectedDetails = foundItem.hiddenDetails.slice(0, 3);
  const questions: VerificationQuestionPublic[] = selectedDetails.map((detail) => ({
    id: detail.id,
    question: sanitizeQuestion(detail),
  }));

  return {
    questions,
    trace: {
      agent: 'VerificationAgent',
      summary: `Generated ${questions.length} non-hinting ownership questions from hidden details (expected answers withheld from client).`,
      timestamp: new Date().toISOString(),
    },
  };
}

export function scoreVerificationAnswers(input: ScoreVerificationInput): ScoreVerificationOutput {
  const { foundItem, answers } = input;
  const records: VerificationAnswerRecord[] = [];
  const counts = { correct: 0, partial: 0, wrong: 0 };

  for (const detail of foundItem.hiddenDetails.slice(0, 3)) {
    const submitted = answers.find((a) => a.questionId === detail.id);
    const studentAnswer = submitted?.studentAnswer?.trim() ?? '';
    const verdict = scoreSingleAnswer(detail, studentAnswer);
    counts[verdict]++;
    records.push({
      questionId: detail.id,
      question: sanitizeQuestion(detail),
      studentAnswer,
      verdict,
    });
  }

  return {
    records,
    counts,
    trace: {
      agent: 'VerificationAgent',
      summary: `Scored ${records.length} answers (${counts.correct} correct, ${counts.partial} partial, ${counts.wrong} wrong) using normalized tokens & synonym map.`,
      timestamp: new Date().toISOString(),
    },
  };
}
