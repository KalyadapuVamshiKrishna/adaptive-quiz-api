export interface DifficultyPlan {
  counts: { easy: number; medium: number; hard: number };
  order: ("easy" | "medium" | "hard")[];
}

/**
 * Generates adaptive question difficulty distribution based on:
 * - User's self-rating (1–5)
 * - Recent performance (correctness ratio)
 */
export function getCountsAndOrder(
  rating: number,
  performanceHistory?: { total: number; correct: number }
): DifficultyPlan {
  // Normalize rating
  const clampedRating = Math.min(Math.max(rating, 1), 5);

  // Compute recent accuracy (default = 0.6)
  const accuracy =
    performanceHistory && performanceHistory.total > 0
      ? performanceHistory.correct / performanceHistory.total
      : 0.6;

  // Dynamic total question count (6–8)
  const totalQuestions = Math.floor(Math.random() * 3) + 6;

  // Define difficulty weights based on rating + accuracy
  let weights = { easy: 1, medium: 1, hard: 1 };

  if (clampedRating <= 2) {
    // Low awareness: prioritize easy and medium
    weights = { easy: 0.6, medium: 0.3, hard: 0.1 };
  } else if (clampedRating === 3) {
    // Moderate awareness: balance medium and hard
    weights = { easy: 0.25, medium: 0.45, hard: 0.3 };
  } else if (clampedRating >= 4) {
    // High awareness: challenge user
    weights = { easy: 0.1, medium: 0.35, hard: 0.55 };
  }

  // Adjust weights slightly based on performance
  if (accuracy > 0.8) {
    // Doing well → increase difficulty
    weights.hard += 0.1;
    weights.easy -= 0.1;
  } else if (accuracy < 0.5) {
    // Struggling → simplify
    weights.easy += 0.15;
    weights.hard -= 0.1;
  }

  // Normalize weights
  const totalWeight = weights.easy + weights.medium + weights.hard;
  Object.keys(weights).forEach(
    (key) => ((weights as any)[key] /= totalWeight)
  );

  // Compute counts
  const counts = {
    easy: Math.round(weights.easy * totalQuestions),
    medium: Math.round(weights.medium * totalQuestions),
    hard: Math.round(weights.hard * totalQuestions),
  };

  // Fix rounding issues to ensure total = totalQuestions
  const diff =
    totalQuestions - (counts.easy + counts.medium + counts.hard);
  if (diff !== 0) counts.medium += diff;

  // Generate adaptive order
  const orderPool: ("easy" | "medium" | "hard")[] = [];
  for (const [diffLevel, count] of Object.entries(counts)) {
    orderPool.push(...Array(count).fill(diffLevel as "easy" | "medium" | "hard"));
  }

  // Shuffle order (Fisher–Yates)
  for (let i = orderPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [orderPool[i], orderPool[j]] = [orderPool[j], orderPool[i]];
  }

  return { counts, order: orderPool };
}
