// Each leg starts at its own cruising speed. A collision clears the streak.
export const maxBoost = 1.4
export const impactPace = 0.62
export const hurtDuration = 0.988

// Three short blinks, driven by the remaining invulnerability time instead of wall time.
export function heroVisible(running, remaining, reduced) {
  if (!running || reduced || remaining <= 0) return true
  const phase = (hurtDuration - remaining) % (hurtDuration / 3)
  return phase < 0.09 || phase >= 0.2
}
export const targetPace = (streak) => 1 + Math.min(8, streak) * 0.05
export function nextPace(pace, streak, dt) {
  const target = targetPace(streak)
  const response = pace < 0.99 ? 3.1 : 10
  const result = target + (pace - target) * Math.exp(-response * dt)
  return Math.abs(target - result) < 0.001 ? target : result
}

export function visibleOnRoute(item, ahead) {
  if (item.type === 'fish' && item.collected) return false
  return ahead > -3.6 && ahead < 18
}

// A double crate is a single obstacle. Reward the safe lane and a well-timed jump equally.
export function crossRow(row, lateral, height) {
  const blocked = row.some((item) => item.type === 'rail' || Math.abs(lateral - item.lane) <= 0.5)
  return !blocked || height > 0.362
}
