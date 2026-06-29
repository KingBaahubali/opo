/**
 * Haptic feedback utility.
 * Wraps navigator.vibrate() with feature detection.
 * Fails silently on iOS Safari and desktop browsers.
 */
export const haptics = {
  /** Light tap — initial press acknowledgement */
  tick: () => navigator?.vibrate?.(10),

  /** Sustained micro-pulse during hold */
  hold: () => navigator?.vibrate?.(5),

  /** Completion pattern — three ascending bursts */
  success: () => navigator?.vibrate?.([30, 50, 80]),

  /** Error pattern — two sharp pulses */
  error: () => navigator?.vibrate?.([100, 30, 100]),
};
