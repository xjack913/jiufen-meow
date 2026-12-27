const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const count = (x, max) => Number.isInteger(x) && x >= 0 && x <= max

// Saves are written at the start of a leg, before its film can be picked up.
export function readCheckpoint(value) {
  if (!record(value)) return null
  const { level, fragments, fish, score, shots, hard, session, medals, errors } = value
  if (!count(level, 3) || shots !== level || !count(medals, shots)) return null
  if (!count(fragments, (1 << level) - 1) || (level === 3 && fragments !== 7)) return null
  if (!count(fish, 200) || !count(errors, 200) || !count(score, 100000)) return null
  if (typeof hard !== 'boolean' || !Number.isFinite(session) || session < 0 || session > 3600) return null
  return { level, fragments, fish, score, shots, hard, session, medals, errors }
}

export function readProfile(value) {
  const { normal, fast, seen } = record(value) ? value : {}
  return {
    normal: count(normal, 100000) ? normal : 0,
    fast: count(fast, 100000) ? fast : 0,
    seen: seen === true,
  }
}
