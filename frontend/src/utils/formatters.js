// ============================================================
// utils/formatters.js — Utility functions for formatting data
// ============================================================

/**
 * Formats a number as a score with up to 2 decimal places
 * @param {number} score
 * @returns {string} e.g. "94.27"
 */
export const formatScore = (score) => {
  if (score === null || score === undefined) return '0.00';
  return Number(score).toFixed(2);
};

/**
 * Returns a relative time string from a date
 * @param {string|Date} date
 * @returns {string} e.g. "2 hours ago"
 */
export const timeAgo = (date) => {
  if (!date) return '—';
  const now = new Date();
  const then = new Date(date);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString();
};

/**
 * Formats a date string to a readable format
 * @param {string|Date} date
 * @returns {string} e.g. "Apr 15, 2024"
 */
export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Returns whether a competition deadline has passed
 * @param {string|Date} deadline
 * @returns {boolean}
 */
export const isExpired = (deadline) => {
  return new Date(deadline) < new Date();
};

/**
 * Truncates long text with ellipsis
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
export const truncate = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};
