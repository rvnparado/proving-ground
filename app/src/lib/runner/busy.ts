/**
 * True while a test run is using the practice frame. A run clears and restores the learner's
 * localStorage; stores read through this flag keep showing the learner's own values meanwhile.
 */
let running = false;

export function isRunning(): boolean {
  return running;
}

export function setRunning(value: boolean) {
  running = value;
}
