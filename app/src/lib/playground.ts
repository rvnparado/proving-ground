/** Fixed timings for /playground/dynamic. Module 3 lessons quote these numbers. */
export const PLAYGROUND = {
  /** "Load data" fetch, unless ?delay= overrides it. */
  loadDelayMs: 1500,
  /** "Show notification": time before the toast appears. */
  toastDelayMs: 1000,
  /** "Submit" becomes enabled this long after the page loads. */
  enableAfterMs: 2000,
  items: ["Alpha", "Bravo", "Charlie"],
} as const;
