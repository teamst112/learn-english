export type DiffStatus = 'correct' | 'wrong' | 'missing';

export interface DiffToken {
  text: string;
  status: DiffStatus;
}

export interface DictationComparison {
  tokens: DiffToken[];
  correctCount: number;
  totalExpected: number;
  accuracyPercent: number;
  expectedSentence: string;
}

function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');
}

function tokenizeWords(input: string): string[] {
  return input
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

/**
 * Word-level Longest Common Subsequence diff between learner input and target sentence.
 * Properly highlights matched words, wrong/extra words, and missed words.
 */
export function compareDictationAnswer(
  userInput: string,
  expectedSentence: string,
): DictationComparison {
  const userRaw = tokenizeWords(userInput);
  const expectedRaw = tokenizeWords(expectedSentence);

  const userNorm = userRaw.map(normalizeWord);
  const expectedNorm = expectedRaw.map(normalizeWord);

  const m = userNorm.length;
  const n = expectedNorm.length;

  // LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (userNorm[i] && userNorm[i] === expectedNorm[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  let correctCount = 0;

  while (i < m && j < n) {
    if (userNorm[i] && userNorm[i] === expectedNorm[j]) {
      tokens.push({ text: expectedRaw[j], status: 'correct' });
      correctCount += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ text: userRaw[i], status: 'wrong' });
      i += 1;
    } else {
      tokens.push({ text: expectedRaw[j], status: 'missing' });
      j += 1;
    }
  }

  while (i < m) {
    tokens.push({ text: userRaw[i], status: 'wrong' });
    i += 1;
  }

  while (j < n) {
    tokens.push({ text: expectedRaw[j], status: 'missing' });
    j += 1;
  }

  const totalExpected = expectedRaw.length;
  const accuracyPercent =
    totalExpected > 0 ? Math.round((correctCount / totalExpected) * 100) : 0;

  return {
    tokens,
    correctCount,
    totalExpected,
    accuracyPercent,
    expectedSentence,
  };
}
