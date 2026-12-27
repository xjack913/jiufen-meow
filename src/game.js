import { createAlbum, cards, numberOf, picture } from './postcards.js'
import { mountPostOffice } from './post-office.js'
import {
  maxBoost,
  impactPace,
  nextPace,
  visibleOnRoute,
  crossRow,
  heroVisible,
  hurtDuration,
} from './pace.js'
import { readCheckpoint, readProfile } from './save.js'
const legs = [
  {
    name: '阿妹茶樓',
    line: '戲院的請帖',
    from: 0,
    to: 28.16,
    rate: 1.94,
    brief: '戲院的放映師在門口塞給小橘一張票。\n「去請茶樓的阿春嬤來看午夜場。告訴她，老朋友也會來。」',
    intro: '吃魚乾加速，跟著魚乾換道！',
    arrive: '「這張票，我等了好久。」阿春嬤從茶櫃深處捧出一只生鏽的鐵盒。',
    stamp: '把戲票交給阿春嬤',
    plan: '2f0 3.2f0 5f- 6.2f- 6.6c0 8.6f0 10.1f0 11.7b 13.5f+ 15.1m+ 17f+ 18.5c+ 18.5f0 20f0 21.6f- 22.9b 25.2f0 26.3f0',
  },
  {
    name: '基山街相館',
    line: '生鏽的鐵盒',
    from: 28.16,
    to: end,
    rate: 2.39,
    brief:
      '「以前有隻白貓，總愛趴在放映機旁。」\n阿春嬤摸摸小橘的頭。「把盒子送上山，相館師傅知道怎麼救這卷片。」',
    intro: '看見雙木箱，往有魚乾的那側跑。',
    arrive: '相館師傅對著燈看了好久。\n「底片邊緣全濕了……咦？這裡怎麼有兩排小腳印？」',
    stamp: '把膠卷交給師傅',
    plan: '2f0 3f0 4.6c- 4.6c0 4.6f+ 6f+ 8b 10f0 11.3f0 13.7c+ 13.7c0 13.7f- 16f- 18c- 18f0 20.4b 22.5f- 24.7m- 26.7f- 28.3c- 28.3f0 30.3f+ 32b 34f0 36c0 36f+ 38.1f+ 39.9b 41.9f0 43.3f0',
  },
  {
    name: '昇平戲院',
    line: '最後一場電影',
    from: end,
    to: 0.25,
    rate: 2.84,
    brief: '師傅修好了膠卷，還繫上一條紅線。\n「快送回戲院！等到最後一格，記得往銀幕左邊看。」',
    intro: '下坡會加速，跟著魚乾找路。',
    arrive:
      '燈暗了。銀幕上，年輕的阿春嬤抱著小白貓，從階梯上跑下來。左邊追著牠的，是一隻背著紅郵包的小橘貓。',
    stamp: '把膠卷交給放映師',
    plan: '2f0 3.3f0 5.3c0 5.3f+ 7f+ 9.3b 11f+ 13f0 14.5c+ 14.5c0 14.5f- 16.6f- 18.7b 21f0 22.5f+ 24.3c- 24.3c0 24.3f+ 26.1f+ 28.4b 30f+ 32f0 34c+ 34c0 34f- 36f- 38.2b 40f0 42f+ 44.6m+ 46.1f+ 48.2c+ 48.2f0 50f- 52.4b 54f- 56.1c- 56.1c+ 56.1f0 58f0 60.1b 62f+ 64c0 64c- 64f+ 65.4f+ 67.8b 70f0 71.7f0',
  },
  {
    name: '茶樓的老位子',
    line: '給小橘的信',
    from: 0.25,
    to: 28.16,
    rate: 2.31,
    brief:
      '三格底片拼成了一封信。\n「小橘，我把你那份魚乾藏在茶樓。這回，換我等你。」\n落款只有一個白色的爪印。',
    intro: '沿著發亮的魚乾，去赴最後的約。',
    arrive: '小白把魚乾推過來，又挪了挪身子，留出一個剛剛好的位置。\n「你終於下班啦。」',
    stamp: '替小橘簽收這封信',
    plan: '2f0 3f- 4f- 6f0 8f+ 9.1f+ 11b 13f0 15f- 16f- 17f0 19f+ 21b 23f0 24f0 25f0',
  },
]
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const safeRead = (k) => {
  try {
    return JSON.parse(localStorage.getItem('meow74.' + k))
  } catch {
    return null
  }
}
const save = (k, v) => {
  try {
    localStorage.setItem('meow74.' + k, JSON.stringify(v))
  } catch {}
}
let mode = 'boot',
  level = 0,
  heading = 1,
  wish = 0,
  lateral = 0,
  distance = 0,
  passed = 0,
  health = 3,
  hurt = 0,
  jumpTime = -1,
  fish = 0,
  fragments = 0,
  items = [],
  bonus = false,
  score = 0,
  shots = 0,
  countdown = 0,
  last = 0,
  delay = 0,
  helpFor = 0,
  stick = 0,
  swipe = null,
  hard = false,
  combo = 0,
  session = 0,
  errors = 0,
  pace = 1,
  stride = 0,
  lastStride = 0,
  rows = [],
  stampAt = 0,
  tries = 0,
  medals = 0,
  checkpoint = null,
  progress = null,
  prevMode = 'title',
  menuStart = 0,
  scale = 1
const modes = { f: 'fish', m: 'film', b: 'rail', c: 'crate' }
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg'),
    use = document.createElementNS(ns, 'use')
  use.setAttribute('href', '#' + name)
  svg.append(use)
  return svg
}
function node(tag, ...children) {
  const el = document.createElement(tag)
  el.append(...children)
  return el
}
const para = (...parts) => node('p', ...parts)
const aqua = (text) => Object.assign(para(text), { className: 'aqua' })
const row = (name, text) => Object.assign(node('div', icon(name), node('span', text)), { className: 'flex' })
const elem = (id) => document.getElementById(id),
  on = (id, b) => (elem(id).hidden = !b),
  label = (id, val) => {
    let el = elem(id)
    if (el.textContent !== String(val)) el.textContent = val
  }
const countFilms = () => [1, 2, 4].filter((bit) => fragments & bit).length
const clampLane = (x) => clamp(x, -1, 1)
const jumpHeight = () => (jumpTime < 0 ? 0 : 3.12 * jumpTime * (1 - jumpTime))
const leg = () => legs[level],
  len = () => abs(leg().to - leg().from)
function pixelBudget() {
  return (
    scale * min(devicePixelRatio, handset ? 1.4 : 1.5, (handset ? 1040 : 1650) / max(innerWidth, innerHeight))
  )
}
let audioCtx,
  volNode,
  rainGain,
  enabled = safeRead('sound') === true
function setupAudio() {
  if (!enabled) return
  try {
    if (!audioCtx) {
      let a = (audioCtx = new (window.AudioContext || window.webkitAudioContext)())
      volNode = a.createGain()
      volNode.gain.value = 0.48
      volNode.connect(a.destination)
      let buf = a.createBuffer(1, a.sampleRate * 4, a.sampleRate),
        data = buf.getChannelData(0),
        n = 0
      for (let i = 0; i < data.length; i++) {
        n = 0.86 * n + 0.14 * (Math.random() * 2 - 1)
        data[i] = n
      }
      let src = a.createBufferSource()
      src.buffer = buf
      src.loop = true
      rainGain = a.createGain()
      rainGain.gain.value = 0.24
      src.connect(rainGain)
      rainGain.connect(volNode)
      src.start()
    }
    audioCtx.resume()
  } catch {
    enabled = false
  }
}
function noise(kind) {
  if (!enabled || !audioCtx || !volNode) return
  let [hz, to, dur, power, shape] = {
    fish: [820, 1440, 0.115, 0.16],
    film: [520, 1780, 0.52, 0.18],
    jump: [175, 566, 0.19, 0.11],
    hurt: [146, 53, 0.27, 0.37, 'triangle'],
    stamp: [224, 44, 0.13, 0.48, 'triangle'],
    step: [126, 33, 0.052, 0.073],
    meow: [720, 468, 0.37, 0.11, 'triangle'],
    miss: [196, 114, 0.19, 0.2],
  }[kind]
  if (kind === 'fish') {
    const rise = 1 + 0.045 * min(combo, 8)
    hz *= rise
    to *= rise
  }
  let a = audioCtx,
    src = a.createOscillator(),
    gain = a.createGain(),
    t = a.currentTime
  src.type = shape || 'sine'
  src.frequency.setValueAtTime(hz, t)
  if (kind === 'meow') src.frequency.linearRampToValueAtTime(1017, t + 0.1)
  src.frequency.exponentialRampToValueAtTime(to, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.linearRampToValueAtTime(power, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(gain)
  gain.connect(volNode)
  src.start()
  src.stop(t + dur + 0.025)
}
function soundUI() {
  elem('sound').setAttribute('aria-pressed', enabled)
  elem('sound').replaceChildren(icon(enabled ? 'speaker' : 'muted'))
}
elem('sound').onclick = () => {
  enabled = !enabled
  setupAudio()
  if (volNode) volNode.gain.value = enabled ? 0.48 : 0
  save('sound', enabled)
  soundUI()
  noise('meow')
}
function notify(s, t = 1.22) {
  on('message', !!s)
  label('message', s)
  delay = t
}
function hint(s, t = 2.4) {
  on('tip', !!s)
  label('tip', s)
  helpFor = t
}
function showMode(m) {
  mode = m
  menuStart = performance.now()
  swipe = null
  if (m !== 'run') hero.root.visible = true
  const racing = m === 'run' || m === 'count'
  on('stage', m === 'title')
  on('hud', racing)
  on('steering', racing)
  on('tools', racing || m === 'title')
  on('pause', racing)
  on('curtain', !racing && m !== 'title')
  on('meter', m === 'stamp')
  elem('curtain').classList.toggle('side', ['brief', 'stamp', 'delivered', 'end', 'secret'].includes(m))
  if (!racing) {
    on('warning', false)
    hint('')
    notify('')
    elem('veil').classList.remove('red')
  }
}
function panel(m, eyebrow, title, body, buttons) {
  showMode(m)
  elem('curtain').classList.toggle('signed', ['delivered', 'secret', 'end'].includes(m))
  label('eyebrow', eyebrow)
  $('h2').textContent = title
  elem('body').replaceChildren(...body)
  let a = $('.actions')
  a.replaceChildren()
  for (let [txt, fn, id] of buttons) {
    let b = document.createElement('button')
    b.className = a.children.length ? 'quiet' : 'primary'
    b.textContent = txt
    b.id = id || ''
    b.onclick = () => {
      if (mode === m) {
        setupAudio()
        fn()
      }
    }
    a.append(b)
  }
  $('article').scrollTop = 0
}
function profile() {
  return readProfile(safeRead('best'))
}
const collection = createAlbum(() => window.localStorage, profile().seen)
const office = mountPostOffice(collection)
function title() {
  office.refresh()
  level = 0
  distance = 0
  heading = 1
  bonus = false
  hero.root.visible = true
  hurt = 0
  showMode('title')
  progress = readCheckpoint(safeRead('save'))
  const best = profile()
  label('play', progress ? '繼續送件' : '開始送件')
  label(
    'record',
    best.normal
      ? '最佳 ' + best.normal + ' 分　·　' + (best.seen ? '隱藏結局已收藏' : '已解鎖急件')
      : progress
        ? '已存到「' + legs[progress.level].name + '」'
        : '',
  )
}
function guide() {
  panel(
    'help',
    '豎崎路　／　送件手冊',
    '帶小橘回家',
    [
      para('小橘會自己往前跑。左右滑換道，上滑跳躍，也可以按畫面下方的按鈕。'),
      row('move', '鍵盤用 ← → 或 A、D 換道，空白鍵跳躍。按 P 暫停。'),
      row(
        'film',
        '前三趟各撿一格青色底片，拆開信封再送第四趟。每次和小白重逢，都能收下一張新明信片，共十張。',
      ),
      row(
        'fish',
        '每條魚乾加速 5%，最多加速 40%。每五條補一顆心。撞到會減速、扣一顆心。小橘閃爍時暫時無敵。',
      ),
      Object.assign(para('到站後，在白線進入橘色區時蓋章。每趟出發前會自動存檔。'), { className: 'spaced' }),
    ],
    [['知道了', title]],
  )
}
function pack() {
  return { level, fragments, fish, score, shots, hard, session, medals, errors }
}
function prepare(s) {
  ;({ level, fragments, fish, score, shots, hard, session, medals, errors } = s)
  bonus = level === 3
  heading = leg().from < leg().to ? 1 : -1
  checkpoint = pack()
  save('save', checkpoint)
  health = 3
  hurt = 0
  passed = 0
  distance = leg().from
  wish = lateral = combo = stride = lastStride = 0
  pace = 1
  jumpTime = -1
  tries = 0
  smoothCam = false
  items = leg()
    .plan.split(' ')
    .map((part) => {
      let [, p, type, dir] = part.match(/^([\d.]+)([fbcm])([-+0]?)$/)
      let lane = (dir === '-' ? -1 : dir === '+' ? 1 : 0) * (hard ? -1 : 1)
      return { at: +p, d: leg().from + heading * +p, type: modes[type], lane }
    })
  items.push({ type: 'parcel', lane: 0, d: leg().to, at: len() })
  const obstacles = new Map()
  for (const item of items) {
    if (item.type !== 'rail' && item.type !== 'crate') continue
    if (!obstacles.has(item.at)) obstacles.set(item.at, { at: item.at, parts: [] })
    obstacles.get(item.at).parts.push(item)
  }
  rows = [...obstacles.values()]
  spawnItems(items)
  let film = items.find((o) => o.type === 'film')
  elem('mark').hidden = !film
  elem('mark').style.left = (film ? (film.at / len()) * 100 : 0) + '%'
  label('dest', leg().name)
  label('chapter', level === 3 ? '密' : level + 1 + '/3')
  hud()
}
function newGame(fast = false) {
  prepare({
    level: 0,
    fragments: 0,
    fish: 0,
    score: 0,
    shots: 0,
    hard: fast,
    session: 0,
    medals: 0,
    errors: 0,
  })
  brief()
}
function pressStart() {
  setupAudio()
  noise('meow')
  if (progress) {
    panel(
      'resume',
      '小橘的郵包',
      '還有一趟路',
      [
        para(
          (progress.hard ? '急件' : '深夜班') +
            '　·　' +
            legs[progress.level].name +
            '\n已送達 ' +
            progress.level +
            ' 件',
        ),
      ],
      [
        [
          '繼續送件',
          () => {
            prepare(progress)
            brief()
          },
          'resumeGame',
        ],
        ['重新開局', () => newGame()],
        ['返回', title],
      ],
    )
  } else if (profile().normal) {
    panel(
      'pick',
      '九份　／　午夜班',
      '今晚跑哪一班？',
      [para('深夜班可以慢慢找底片。急件班速度快 28%，左右路線對調。')],
      [
        ['深夜班', () => newGame(false)],
        ['急件班', () => newGame(true)],
        ['返回', title],
      ],
    )
  } else newGame()
}
function brief() {
  const intro =
    level === 0
      ? [para(node('b', '左右換道，上滑跳躍。'), '\n吃魚乾加速，撞到會減速。木箱可以繞，紅白路障要跳！')]
      : []
  panel(
    'brief',
    (hard ? '急件 ' : '') +
      (level === 3 ? '隱藏郵件' : '第' + ['一', '二', '三'][level] + '趟') +
      '　·　' +
      leg().line,
    '送往' + leg().name,
    [para(leg().brief), ...intro],
    [
      ['出發', depart, 'go'],
      ['稍後再送', title],
    ],
  )
}
function depart() {
  smoothCam = false
  countdown = 1.45
  showMode('count')
  hint(leg().intro, 3.8)
  notify('準備出發', 1.44)
  hud()
}
function hud() {
  label('points', score)
  label('paceValue', '×' + pace.toFixed(2))
  elem('pace').classList.toggle('slowed', pace < 0.99)
  elem('pace').classList.toggle('sprinting', pace >= maxBoost - 0.005)
  elem('boost').style.transform = 'scaleX(' + clamp((pace - 1) / (maxBoost - 1)) + ')'
  label('life', '♥'.repeat(health) + '♡'.repeat(3 - health))
  label('total', fish)
  label('found', countFilms() + '/3')
  label('meters', Math.ceil(max(0, len() - passed)) + ' m')
  elem('progress').style.width = clamp(passed / len()) * 100 + '%'
}
function pauseGame() {
  if (!['count', 'run', 'stamp'].includes(mode)) return
  prevMode = mode
  panel(
    'pause',
    '郵包已收好',
    '休息一下',
    [
      para(leg().name + '　·　還有 ' + Math.ceil(max(0, len() - passed)) + ' 公尺'),
      para('左右滑換道，上滑跳。\n返回首頁會保留這趟出發時的進度。'),
    ],
    [
      [
        '繼續',
        () => {
          if (prevMode === 'stamp') stampScreen()
          else {
            countdown = 1.2
            showMode('count')
            notify('準備繼續', 1.18)
          }
        },
        'continue',
      ],
      [
        '本趟重來',
        () => {
          prepare(checkpoint)
          depart()
        },
        'retry',
      ],
      ['首頁', title],
    ],
  )
}
function fail() {
  noise('miss')
  panel(
    'fail',
    '暫時躲雨',
    '郵包淋濕了',
    [
      para('小橘甩一甩水珠，還能再試一次。前面送完的郵件都還在。'),
      para('看到紅白路障，在靠近前跳起來。木箱也能跳過。'),
    ],
    [
      [
        '重跑這趟',
        () => {
          prepare(checkpoint)
          depart()
        },
        'retry',
      ],
      ['回首頁', title],
    ],
  )
}
function stampScreen() {
  stick = time.value
  stampAt = 0.03
  panel(
    'stamp',
    '已到達　·　' + leg().name,
    '蓋下爪印',
    [
      para(leg().stamp + '。\n白線移到', node('b', '橘色區內'), '時按下蓋章。'),
      Object.assign(aqua(''), { id: 'feedback' }),
    ],
    [['蓋章', seal, 'stampBtn']],
  )
  needle()
}
function needle() {
  let q = clamp(0.17 + tries * 0.066, 0.17, 0.48)
  elem('target').style.left = elem('target').style.right = 50 - 100 * q + '%'
  elem('needle').style.left = stampAt * 100 + '%'
}
function seal() {
  let precision = abs(stampAt - 0.5)
  if (precision > 0.17 + tries * 0.066 && tries < 5) {
    tries++
    noise('miss')
    label('feedback', '差一點，再試一次！')
    needle()
    return
  }
  let top = precision < 0.055 && tries === 0
  score += top ? 300 : 150
  shots++
  if (top) medals++
  noise('stamp')
  burst(hero.root.position.clone().add(V(0, 0.34, 0)), 0xffcb67, 28)
  if (level === 3) {
    ending()
    return
  }
  let missing = !(fragments & (1 << level))
  panel(
    'delivered',
    (top ? '完美爪印　+300' : '成功簽收　+150') + '　·　' + shots + ' 件',
    leg().line,
    [
      para(leg().arrive),
      aqua(missing ? '這趟漏了一格底片。可以重跑，尋找青色爪印。' : '底片已收好　' + countFilms() + ' / 3'),
    ],
    [
      [
        level < 2 ? '下一趟' : fragments === 7 ? '拆開信封' : '看完電影',
        () => {
          if (level === 2 && fragments !== 7) ending()
          else {
            prepare({ ...pack(), level: level + 1 })
            brief()
          }
        },
        'nextLeg',
      ],
      ...(missing
        ? [
            [
              '再找底片',
              () => {
                prepare(checkpoint)
                depart()
              },
              'retry',
            ],
          ]
        : []),
    ],
  )
}
function giftButton({ count, added, persisted }) {
  const button = node('button')
  button.id = 'gift'
  const thumb = node('img')
  thumb.src = picture(count)
  thumb.alt = ''
  const title = added ? '收到新明信片　' + numberOf(count) + ' / 10' : '十張已集滿　打開收藏'
  const sub = !persisted
    ? '無法儲存進度，請先下載'
    : added
      ? '〈' + cards[count - 1][0] + '〉　寫卡片 ›'
      : '選一張寄給朋友 ›'
  button.append(thumb, node('span', node('b', title), node('small', sub)))
  button.onclick = () => office.open(added ? count : 0)
  return button
}
function ending() {
  let best = profile(),
    key = hard ? 'fast' : 'normal',
    points = score + 100 * shots + (bonus ? 500 : 0)
  const gift = collection.finish(bonus)
  best[key] = max(best[key] || 0, points)
  best.seen = best.seen || bonus
  save('best', best)
  save('save', null)
  progress = null
  noise('meow')
  panel(
    bonus ? 'secret' : 'end',
    bonus ? '隱藏結局　／　給小橘' : '結局　／　午夜場',
    bonus ? '兩個老位子' : '燈亮以前',
    [
      para(bonus ? leg().arrive : '散場時，阿春嬤替小橘留了兩個座位。另一個座位上，放著半封沒顯影的信。'),
      para(
        node('b', (hard ? '急件班' : '深夜班') + '　' + points + ' 分'),
        '　最佳 ' +
          best[key] +
          ' 分\n簽收 ' +
          shots +
          ' 件　·　完美爪印 ' +
          medals +
          '　·　魚乾 ' +
          fish +
          '\n底片 ' +
          countFilms() +
          ' / 3　·　用時 ' +
          session.toFixed(1) +
          ' 秒',
      ),
      ...(bonus ? [giftButton(gift)] : [aqua('集滿三格底片，再送一趟就能收到九份明信片。急件班已解鎖。')]),
    ],
    [
      ['再跑一晚', () => newGame(hard), 'again'],
      [hard ? '深夜班' : '挑戰急件', () => newGame(!hard), 'challenge'],
      ['首頁', title],
    ],
  )
}
function act(n) {
  if (!['run', 'count'].includes(mode)) return
  if (n === 0) {
    if (mode === 'run' && jumpTime < 0) {
      jumpTime = 0
      noise('jump')
    }
  } else wish = clampLane(wish + n)
}
function run(dt) {
  // Keep each step shorter than the contact window, including on slow phones.
  const n = Math.ceil(dt * 90)
  for (let i = 0; i < n && mode === 'run'; i++) advanceRun(dt / n)
  if (mode !== 'run') return
  hud()
  elem('veil').classList.toggle('red', hurt > 0.711)
  const v = runningSpeed()
  const rail = rows.find((row) => !row.crossed && row.parts[0].type === 'rail')
  const film = items.find((item) => item.type === 'film' && !item.resolved)
  const jumpSoon = rail && (rail.at - passed) / v < (hard ? 0.63 : 0.69)
  const filmSoon = film && (film.at - passed) / v < 1.4
  // A rail takes priority. Keep this separate from pickup and recovery messages.
  on('warning', !!(jumpSoon || filmSoon))
  if (jumpSoon || filmSoon) {
    label('warning', jumpSoon ? '↑　跳過路障' : film.lane === 1 ? '底片在右邊　→' : '←　底片在左邊')
    elem('warning').classList.toggle('filmHint', !jumpSoon)
  }
}
function runningSpeed() {
  return leg().rate * (hard ? 1.28 : 1) * pace
}
function advanceRun(dt) {
  pace = nextPace(pace, combo, dt)
  const v = runningSpeed()
  passed = min(len(), passed + dt * v)
  session += dt
  distance = leg().from + heading * passed
  lateral += clamp(wish - lateral, -dt * (hard ? 8.5 : 7.3), dt * (hard ? 8.5 : 7.3))
  stride += dt * (7.2 + 3.72 * v)
  if (jumpTime >= 0) {
    jumpTime += dt / (hard ? 0.795 : 0.886)
    if (jumpTime >= 1) {
      jumpTime = -1
      noise('step')
    }
  }
  const beat = floor(stride / pi)
  if (beat !== lastStride && jumpTime < 0) noise('step')
  lastStride = beat
  hurt = max(0, hurt - dt)
  for (const item of items) {
    if (item.resolved || (item.type !== 'fish' && item.type !== 'film')) continue
    const diff = item.at - passed
    if (diff > 0.316) continue
    if (diff < -0.316) {
      item.resolved = true
      continue
    }
    if (abs(lateral - item.lane) >= 0.5) continue
    item.resolved = item.collected = true
    if (item.type === 'fish') {
      fish++
      combo++
      score += 10 + min(10, combo)
      noise('fish')
      if (fish % 5 === 0 && health < 3) {
        health++
        notify('魚乾補給　♥ +1')
      }
    } else {
      fragments |= 1 << level
      score += 120
      noise('film')
      notify('拾起底片　' + countFilms() + ' / 3')
    }
    burst(item.mesh.position.clone().add(V(0, 0.46, 0)), item.type === 'film' ? 0x52fcea : 0xffc35e)
  }
  for (const row of rows) {
    if (row.crossed || row.at - passed > 0.12) continue
    row.crossed = true
    if (crossRow(row.parts, lateral, jumpHeight())) {
      score += 25
      continue
    }
    if (hurt > 0) continue
    noise('hurt')
    health--
    errors++
    combo = 0
    pace = impactPace
    hurt = hurtDuration
    burst(hero.root.position.clone().add(V(0, 0.32, 0)), 0xff6437)
    notify('撞到了　減速　−1 ♥', 0.74)
    if (!health) {
      fail()
      return
    }
  }
  if (passed >= len()) {
    hurt = 0
    jumpTime = -1
    stampScreen()
  }
}
elem('play').onclick = pressStart
elem('guide').onclick = guide
elem('pause').onclick = pauseGame
for (let [id, n] of [
  ['left', -1],
  ['right', 1],
  ['jump', 0],
]) {
  elem(id).onpointerdown = (e) => {
    e.preventDefault()
    act(n)
  }
  elem(id).onclick = (e) => {
    if (e.detail === 0 && e.pointerType !== 'touch') act(n)
  }
}
cv.onpointerdown = (e) => {
  if (!e.isPrimary) return
  swipe = [e.clientX, e.clientY]
  cv.setPointerCapture(e.pointerId)
}
cv.onpointermove = (e) => {
  if (!swipe || !e.isPrimary) return
  let dx = e.clientX - swipe[0],
    dy = e.clientY - swipe[1]
  if (max(abs(dx), abs(dy)) < 21) return
  if (abs(dx) > abs(dy)) act(dx < 0 ? -1 : 1)
  else if (dy < 0) act(0)
  swipe = null
}
cv.onpointercancel = cv.onpointerup = () => (swipe = null)
window.addEventListener('keydown', (e) => {
  if (office.isOpen() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
  let k = e.key.toLowerCase()
  if (k === 'p' || k === 'escape') {
    e.preventDefault()
    if (mode === 'pause') elem('continue').click()
    else if (mode === 'help') title()
    else pauseGame()
    return
  }
  if (k === 'm') {
    elem('sound').click()
    return
  }
  if (mode === 'run' || mode === 'count') {
    if (['arrowleft', 'arrowright', 'arrowup', ' ', 'a', 'd', 'w'].includes(k)) {
      e.preventDefault()
      act(['a', 'arrowleft'].includes(k) ? -1 : ['d', 'arrowright'].includes(k) ? 1 : 0)
    }
  } else if (k === ' ' || k === 'enter') {
    if (k === 'enter' && document.activeElement?.tagName === 'BUTTON' && document.activeElement.offsetWidth)
      return
    e.preventDefault()
    if (mode === 'title') pressStart()
    else if (performance.now() - menuStart > 180) $('#curtain .primary')?.click()
  }
})
function quiet() {
  pauseGame()
  if (audioCtx) audioCtx.suspend()
}
window.addEventListener('blur', quiet)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quiet()
  else {
    last = performance.now()
    if (enabled && mode !== 'pause') setupAudio()
  }
})
let resizeTimer
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    resize()
    smoothCam = false
  }, 80)
})
let perf = 0,
  renders = 0
function update(dt) {
  time.value += dt
  if (mode === 'count') {
    countdown -= dt
    if (countdown <= 0) showMode('run')
  } else if (mode === 'run') run(dt)
  else if (mode === 'stamp') {
    stampAt = 0.5 + 0.49 * sin(((time.value - stick - 0.535) * (hard ? 3.68 : 2.94)) / (1 + tries * 0.24))
    needle()
  }
  if (delay > 0 && (delay -= dt) <= 0) on('message', false)
  if (helpFor > 0 && (helpFor -= dt) <= 0) on('tip', false)
  updateScene(dt)
}
function gameLoop(now) {
  requestAnimationFrame(gameLoop)
  if (document.hidden || office.isOpen()) return
  let elapsed = now - last
  if (elapsed < (mode === 'run' ? (handset ? 30 : 15) : mode === 'stamp' ? 30 : mode === 'pause' ? 190 : 48))
    return
  last = now
  let dt = min(0.091, elapsed / 1000)
  if (mode === 'run' || mode === 'title') {
    perf += elapsed
    renders++
    if (renders >= 18) {
      if (perf / renders > (mode === 'title' ? 85 : 46) && scale > 0.54) {
        scale = max(0.54, scale * 0.79)
        resize()
      }
      renders = perf = 0
    }
  }
  update(dt)
  render()
}
async function initGame() {
  label('loading', '正在點亮九份的燈籠…')
  await load()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  town()
  polish()
  upperEaves()
  sky()
  drizzle()
  for (let k of [...buckets.keys()]) flush(k)
  lighting()
  setupActors()
  resize()
  soundUI()
  title()
  update(0.016)
  render()
  on('splash', false)
  window.ready = true

  requestAnimationFrame(gameLoop)
}
initGame().catch((e) => {
  console.error(e.stack)
  unavailable()
})
