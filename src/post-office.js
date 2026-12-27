import { cards, numberOf, picture } from './postcards.js'

function printCard(photo, n, message) {
  const paper = document.createElement('canvas')
  paper.width = 1616
  paper.height = 1296
  const c = paper.getContext('2d', { alpha: false })
  c.fillStyle = '#fff6e3'
  c.fillRect(0, 0, paper.width, paper.height)
  c.drawImage(photo, 40, 40, 1536, 1024)
  c.fillStyle = '#863d27'
  c.font = 'bold 28px Georgia,serif'
  c.fillText('J I U F E N    /    T A I W A N       ·       ' + numberOf(n) + '   /   10', 60, 1120)
  c.fillStyle = '#292323'
  c.font = 'bold 52px "Songti TC","PMingLiU",serif'
  c.fillText(cards[n - 1][0], 58, 1183)
  const text = message.trim() || cards[n - 1][1]
  c.fillStyle = '#4c3930'
  c.font = '40px "Songti TC","PMingLiU",serif'
  c.fillText(text, 60, 1252, 1226)
  // Postmark stays clear of the player's handwriting, even on a full line.
  c.translate(1455, 1178)
  c.rotate(-0.15)
  c.fillStyle = c.strokeStyle = '#ac4328'
  c.lineWidth = 3
  for (const radius of [90, 83]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.stroke()
  }
  c.textAlign = 'center'
  c.font = 'bold 24px "Songti TC","PMingLiU",serif'
  c.fillText('九 份', 0, -43)
  c.font = 'bold 15px Georgia,serif'
  c.fillText('MIDNIGHT', 0, 48)
  c.fillText('MEOW', 0, 66)
  for (const [x, y, rx, ry, r] of [
    [0, 12, 21, 15, 0],
    [-29, -4, 7, 11, -0.52],
    [-11, -18, 8, 12, -0.15],
    [11, -18, 8, 12, 0.15],
    [29, -4, 7, 11, 0.52],
  ]) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(-166, -31 + i * 14)
    c.bezierCurveTo(-130, -49 + i * 14, -125, -14 + i * 14, -81, -31 + i * 14)
    c.stroke()
  }
  return paper
}

export function mountPostOffice(album) {
  const byId = (id) => document.getElementById(id)
  const box = byId('postbox'),
    grid = byId('albumGrid'),
    view = byId('cardView')
  const preview = byId('printPreview'),
    input = byId('dedication'),
    status = byId('mailStatus')
  const save = byId('saveCard'),
    share = byId('sendCard'),
    art = byId('artStatus')
  let photo,
    selected,
    url,
    file,
    timer,
    revision = 0
  function refresh() {
    byId('albumCount').textContent = album.sync() + ' / ' + cards.length
  }
  function discard() {
    revision++
    clearTimeout(timer)
    input.value = ''
    photo = file = null
    if (url) URL.revokeObjectURL(url)
    url = null
    preview.removeAttribute('src')
    preview.hidden = true
    save.disabled = share.disabled = true
    status.textContent = ''
  }
  function showGrid() {
    discard()
    refresh()
    const n = album.sync()
    byId('albumTitle').textContent = '九份明信片'
    byId('stampCount').textContent =
      n === cards.length
        ? '十張全到齊了。挑一張，寄給想念的人。'
        : '已收藏 ' + n + ' / ' + cards.length + '　·　每次和小白重逢，收下一張新卡。'
    byId('nextCard').textContent =
      n === cards.length
        ? '集滿後仍可隨時寫卡、分享。'
        : '下一張〈' + cards[n][0] + '〉　集齊三格底片，送完第四趟。'
    const shelf = byId('cardGrid')
    shelf.replaceChildren()
    cards.forEach(([title], i) => {
      const button = document.createElement('button')
      const label = document.createElement('span')
      button.type = 'button'
      if (i < n) {
        const img = document.createElement('img')
        img.alt = ''
        img.loading = 'lazy'
        img.src = picture(i + 1)
        button.append(img)
        label.textContent = numberOf(i + 1) + '　' + title
        button.onclick = () => open(i + 1)
      } else {
        button.disabled = true
        label.textContent = numberOf(i + 1)
        button.setAttribute('aria-label', '第 ' + (i + 1) + ' 張，尚未收藏')
      }
      button.append(label)
      shelf.append(button)
    })
    grid.hidden = false
    view.hidden = true
    box.scrollTop = 0
  }
  function compose() {
    if (!photo) return
    const tag = ++revision
    save.disabled = share.disabled = true
    status.textContent = '正在蓋郵戳…'
    clearTimeout(timer)
    timer = setTimeout(
      () => {
        const paper = printCard(photo, selected, input.value)
        paper.toBlob(
          (blob) => {
            if (tag !== revision) return
            if (!blob) {
              status.textContent = '製作失敗，請回收藏重新開啟。'
              return
            }
            const previous = url
            url = URL.createObjectURL(blob)
            preview.src = url
            preview.hidden = false
            if (previous) URL.revokeObjectURL(previous)
            art.hidden = true
            file = new File([blob], 'Jiufen-' + numberOf(selected) + '.jpg', { type: 'image/jpeg' })
            save.disabled = false
            let supported = false
            try {
              supported = !!(navigator.share && navigator.canShare?.({ files: [file] }))
            } catch {}
            share.hidden = !supported
            share.disabled = !supported
            status.textContent = supported ? '選擇分享後，再挑要寄給誰。' : '下載後即可用通訊軟體寄給朋友。'
          },
          'image/jpeg',
          0.94,
        )
      },
      url ? 140 : 0,
    )
  }
  function open(n = 0) {
    if (!box.open) box.showModal()
    if (!Number.isInteger(n) || n < 1 || n > album.sync()) {
      showGrid()
      return
    }
    discard()
    const tag = revision
    selected = n
    const [title, quote] = cards[n - 1]
    byId('albumTitle').textContent = numberOf(n) + '　' + title
    input.placeholder = quote
    input.disabled = true
    preview.alt = '九份明信片・' + title
    art.textContent = '正在拆信…'
    art.hidden = false
    grid.hidden = true
    view.hidden = false
    box.scrollTop = 0
    const image = new Image()
    image.onload = () => {
      if (tag !== revision) return
      photo = image
      input.disabled = false
      compose()
    }
    image.onerror = () => {
      if (tag === revision) art.textContent = '圖片載入失敗，請回收藏再試一次。'
    }
    image.src = picture(n)
  }
  input.addEventListener('input', compose)
  save.onclick = () => {
    if (!file || save.disabled) return
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    document.body.append(link)
    link.click()
    link.remove()
    status.textContent = '如果瀏覽器開啟圖片，長按圖片即可儲存。'
  }
  share.onclick = async () => {
    if (!file || share.disabled) return
    const tag = revision
    share.disabled = true
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      if (revision === tag)
        status.textContent = error.name === 'AbortError' ? '已取消分享。' : '無法開啟分享，請下載圖片後傳送。'
    } finally {
      if (revision === tag) share.disabled = false
    }
  }
  byId('albumButton').onclick = () => open()
  byId('closePost').onclick = () => box.close()
  byId('toGrid').onclick = showGrid
  box.addEventListener('close', () => {
    discard()
    refresh()
  })
  return { isOpen: () => box.open, open, refresh }
}
