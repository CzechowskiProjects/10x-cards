/**
 * Rate limiting service for garden plan generation.
 *
 * Limits each user to a maximum number of plan generations per day.
 * Uses in-memory storage (Map) for MVP. For production, consider using Redis.
 */

interface UserRateLimit {
  count: number;
  resetAt: Date;
}

/**
 * In-memory storage for user rate limits.
 * Key: userId, Value: { count, resetAt }
 */
const userGenerationCounts = new Map<string, UserRateLimit>();

/**
 * Maximum number of plan generations allowed per user per day.
 */
const MAX_GENERATIONS_PER_DAY = 10;

/**
 * Checks if user has exceeded rate limit for plan generation.
 *
 * @param userId - User ID to check rate limit for
 * @returns Object with `allowed` boolean and optional `retryAfter` seconds
 */
export function checkRateLimit(userId: string): {
  allowed: boolean;
  retryAfter?: number;
} {
  const now = new Date();
  const userLimit = userGenerationCounts.get(userId);

  // If no limit exists or reset time has passed, reset or initialize
  if (!userLimit || now > userLimit.resetAt) {
    const resetAt = new Date(now);
    resetAt.setHours(24, 0, 0, 0); // Next midnight UTC

    userGenerationCounts.set(userId, { count: 1, resetAt });
    return { allowed: true };
  }

  // Check if limit exceeded
  if (userLimit.count >= MAX_GENERATIONS_PER_DAY) {
    const retryAfter = Math.ceil(
      (userLimit.resetAt.getTime() - now.getTime()) / 1000,
    );
    return { allowed: false, retryAfter };
  }

  // Increment count and allow
  userLimit.count++;
  return { allowed: true };
}

/**
 * Resets rate limit for a specific user (useful for testing or admin actions).
 *
 * @param userId - User ID to reset rate limit for
 */
export function resetRateLimit(userId: string): void {
  userGenerationCounts.delete(userId);
}

/**
 * Gets current rate limit status for a user (useful for debugging or UI display).
 *
 * @param userId - User ID to check
 * @returns Current count and reset time, or null if no limit exists
 */
export function getRateLimitStatus(userId: string): {
  count: number;
  resetAt: Date;
} | null {
  const userLimit = userGenerationCounts.get(userId);
  if (!userLimit) {
    return null;
  }

  const now = new Date();
  if (now > userLimit.resetAt) {
    // Limit has expired, return null
    return null;
  }

  return {
    count: userLimit.count,
    resetAt: new Date(userLimit.resetAt),
  };
}
