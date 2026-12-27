export const cards = [
  ['雨夜來信', '雨下得這麼大，還是想把這封信送到你手上。'],
  ['午夜放映室', '銀幕亮起以前，我替你留了靠走道的位子。'],
  ['山城燈火', '從這裡望過去，每一盞燈都像有人在等門。'],
  ['茶裡的月亮', '今晚的月亮，剛好裝得進你的茶杯。'],
  ['同一把傘', '再靠過來一點，這裡還有一個不會淋濕的位子。'],
  ['慢慢顯影', '等照片洗出來，才看見你也在畫面裡。'],
  ['螢火小火車', '山裡的路暗了，還好有螢火蟲替我們帶路。'],
  ['末班車', '車燈繞過最後一個彎，我才捨得回家。'],
  ['雲海將醒', '天快亮了，真想跟你一起看這片海。'],
  ['兩個老位子', '魚乾分你一半。明天，也坐這裡好嗎？'],
]

export const numberOf = (n) => String(n).padStart(2, '0')
export const picture = (n) => './postcards/' + numberOf(n) + '.webp'

// A pre-album save can prove one reunion, but not how many times it happened.
export function collected(saved, seen) {
  const n = Number.isInteger(saved) && saved >= 0 && saved <= cards.length ? saved : 0
  return Math.max(n, seen === true ? 1 : 0)
}
export function reward(count, reunited) {
  return reunited && count < cards.length ? count + 1 : count
}

// Keeps progress for this tab even if storage has been disabled.
export function createAlbum(storage, seen) {
  const key = 'meow74.postcards'
  let count = collected(null, seen)
  function sync() {
    try {
      count = Math.max(count, collected(JSON.parse(storage().getItem(key)), false))
    } catch {}
    return count
  }
  return {
    sync,
    finish(reunited) {
      const previous = sync()
      count = reward(previous, reunited)
      let persisted = true
      if (count !== previous) {
        try {
          storage().setItem(key, JSON.stringify(count))
        } catch {
          persisted = false
        }
      }
      return { count, added: count > previous, persisted }
    },
  }
}
