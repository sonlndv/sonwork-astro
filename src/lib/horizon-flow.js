// Integrate the current speed. Multiplying total uptime by a changing speed
// makes the wake skip backwards or jump ahead on a turn after a long sail.
export function advanceWake(phase, seconds, cruise) {
  return (phase + seconds * (0.56 + cruise * 0.4)) % 1;
}

// A slow common swell ties the sky to its reflection without retiming input.
// Two gentle periods keep the instantaneous rate within 8% of real time.
export function windTime(seconds) {
  return seconds + 0.09 * (1 - Math.cos(seconds * 0.61)) + 0.055 * Math.sin(seconds * 0.37);
}
