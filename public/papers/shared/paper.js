'use strict'

// One surface of points at the edges of each project masthead.
function drawSurface(canvas) {
  const { width, height } = canvas.getBoundingClientRect()
  const resolution = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = width * resolution
  canvas.height = height * resolution
  const c = canvas.getContext('2d')
  if (!c) return
  c.scale(resolution, resolution)
  for (const side of [-1, 1]) {
    const span = Math.min(630, width * .385)
    for (let i = 0; i < 44; i++) {
      const z = i / 43
      const dots = Math.ceil(span / 9)
      for (let j = 0; j < dots; j++) {
        const x = (j + 3 * z + 1.3 * z * Math.sin(j * .18) - 3) / dots
        const a = x * 6.8 + z * 2.15 + side * .64
        const y = height * (.53 + .205 * Math.cos(a) * (1 - .65 * x) + .44 * (z - .5) + .081 * Math.sin(1.83 * a))
        const alpha = .52 * (1 - x) ** 1.9 * Math.sin((.9 * z + .05) * Math.PI) * Math.min(1, Math.max(0, (y - 55) / 80))
        c.fillStyle = 'rgba(66, 96, 229,' + alpha + ')'
        c.beginPath()
        c.arc(side < 0 ? x * span : width - x * span, y, 1.24 - .63 * x, 0, 2 * Math.PI)
        c.fill()
      }
    }
  }
}
const surface = document.querySelector('.wave')
if (surface) new ResizeObserver(() => drawSurface(surface)).observe(surface)

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const dialog = document.querySelector('dialog')
function setPressed(buttons, selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', button === selected))
}
// Each half of the frame has its own crop. The two crops share a camera in
// normalized object-view coordinates, including when the stage resizes.
function pairedCamera(stage, video, pause, home) {
  const viewport = stage.querySelector('.viewport')
  const canvas = viewport.querySelector('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })
  const poster = new Image()
  const zoomIn = stage.querySelector('[data-zoom-in]')
  const zoomOut = stage.querySelector('[data-zoom-out]')
  const reset = stage.querySelector('[data-reset]')
  const clip = (n, min, max) => Math.max(min, Math.min(max, n))
  let scale = 1, dx = 0, dy = 0
  let pan = null, raf = 0
  const maxZoom = 4

  function paint() {
    if (canvas.hidden) return
    const source = video.readyState >= 2 ? video : poster
    if (source === poster && (poster.src !== video.poster || !poster.complete || !poster.naturalWidth)) return
    const w = canvas.width / 2, h = canvas.height
    const sw = (source.videoWidth || source.naturalWidth) / 2
    const sh = source.videoHeight || source.naturalHeight
    const x = (dx + (1 - scale) / 2) * w
    const y = (dy + (1 - scale) / 2) * h
    ctx.fillStyle = '#eff3fd'
    ctx.fillRect(0, 0, w * 2, h)
    for (let side = 0; side < 2; side++) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(side * w, 0, w, h)
      ctx.clip()
      ctx.drawImage(source, side * sw, 0, sw, sh, side * w + x, y, w * scale, h * scale)
      ctx.restore()
    }
  }
  function frame() {
    raf = 0
    paint()
    if (!canvas.hidden && !video.paused) raf = requestAnimationFrame(frame)
  }
  function refresh() {
    if (!canvas.hidden && !raf) raf = requestAnimationFrame(frame)
  }
  function resize() {
    const w = Math.min(2880, Math.max(1440, Math.round(viewport.clientWidth * window.devicePixelRatio)))
    canvas.width = Math.ceil(w / 2) * 2
    canvas.height = Math.round(canvas.width / 2.4)
    ctx.imageSmoothingQuality = 'high'
    refresh()
  }
  function update() {
    const limit = (scale - 1) / 2 + .32
    dx = clip(dx, -limit, limit)
    dy = clip(dy, -limit, limit)
    const active = scale !== 1 || dx !== 0 || dy !== 0
    canvas.hidden = !active
    stage.classList.toggle('inspecting', active)
    reset.querySelector('span').textContent = Math.round(scale * 100) + '%'
    zoomIn.disabled = scale >= maxZoom
    zoomOut.disabled = scale <= 1
    if (active) {
      if (poster.src !== video.poster) poster.src = video.poster
      refresh()
    }
  }
  function zoom(factor, event) {
    const next = clip(scale * factor, 1, maxZoom)
    if (next === scale) return
    pause()
    const box = viewport.getBoundingClientRect()
    const x = event ? ((event.clientX - box.left) * 2 / box.width) % 1 - .5 : 0
    const y = event ? clip((event.clientY - box.top) / box.height, 0, 1) - .5 : 0
    dx = next === 1 ? 0 : x - (x - dx) * next / scale
    dy = next === 1 ? 0 : y - (y - dy) * next / scale
    scale = next
    update()
  }
  function recenter() {
    dx = dy = 0
    scale = 1
    update()
  }
  function resetView() {
    recenter()
    home()
  }
  const overControl = event => event.target.closest('button,.player,.camera')
  stage.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || !event.deltaY || overControl(event)) return
    if (scale === 1 && event.deltaY > 0) return
    event.preventDefault()
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 240 : 1)
    zoom(Math.exp(-clip(delta, -200, 200) * .002), event)
  }, {passive:false})
  stage.addEventListener('contextmenu', event => {
    if (!overControl(event)) event.preventDefault()
  })
  stage.addEventListener('pointerdown', event => {
    if (overControl(event) || !event.isPrimary) return
    const right = event.button === 2 || (event.button === 0 && event.shiftKey)
    if (!right && !(event.pointerType === 'touch' && scale > 1)) return
    event.preventDefault()
    pause()
    const box = viewport.getBoundingClientRect()
    pan = {id:event.pointerId, x:event.clientX, y:event.clientY, dx, dy, box}
    stage.setPointerCapture(event.pointerId)
    stage.classList.add('panning')
  })
  stage.addEventListener('pointermove', event => {
    if (pan?.id !== event.pointerId) return
    dx = pan.dx + (event.clientX - pan.x) * 2 / pan.box.width
    dy = pan.dy + (event.clientY - pan.y) / pan.box.height
    update()
  })
  function finish(event) {
    if (pan?.id !== event.pointerId) return
    pan = null
    stage.classList.remove('panning')
  }
  stage.addEventListener('lostpointercapture', finish)
  stage.addEventListener('pointercancel', finish)
  stage.addEventListener('dblclick', event => {
    if (!overControl(event)) resetView()
  })
  stage.addEventListener('keydown', event => {
    if (event.target !== stage) return
    if (event.key === '0') resetView()
    else if (event.key === '=' || event.key === '+') zoom(1.25)
    else if (event.key === '-') zoom(.8)
    else return
    event.preventDefault()
  })
  zoomIn.addEventListener('click', () => zoom(1.25))
  zoomOut.addEventListener('click', () => zoom(.8))
  reset.addEventListener('click', resetView)
  for (const event of ['play','loadeddata','pause','seeked']) video.addEventListener(event,refresh)
  poster.addEventListener('load',refresh)
  new ResizeObserver(resize).observe(viewport)
  resize()
  update()
  return recenter
}

function initPlayer(root) {
  const stage = root.querySelector('.stage')
  const video = stage.querySelector('video')
  const play = stage.querySelector('.play')
  const expand = stage.querySelector('.expand')
  const scrub = stage.querySelector('.scrub')
  const output = stage.querySelector('output')
  const condition = stage.querySelector('.condition img')
  const shots = [...root.querySelectorAll('[data-shot]')]
  const choices = [...stage.querySelectorAll('[data-reference]')]
  const rightLabel = () => stage.querySelector('.labels > span:last-child').textContent
  const leftLabel = () => stage.querySelector('.labels [aria-pressed=true], .labels > span:first-child').textContent
  let suffix = ''
  const heading = root.querySelector('.shot-name strong')
  const hint = root.querySelector('.guide')
  const initialHint = hint.cloneNode(true)
  let visible = false
  let active = 0
  let wantsPlay = !motion.matches
  let dragging = null
  let pendingAngle = 0

  function display(angle) {
    scrub.value = angle
    scrub.style.setProperty('--seek', angle / 3.6 + '%')
    output.textContent = Math.floor(angle) + '°'
    scrub.setAttribute('aria-valuetext', output.textContent)
  }
  function state() {
    const playing = !video.paused
    play.querySelector('use').setAttribute('href', playing ? '#pause' : '#play')
    play.setAttribute('aria-label', playing ? 'Pause rotation' : 'Play rotation')
    play.title = play.getAttribute('aria-label')
  }
  function loadVideo() {
    if (!video.getAttribute('src')) {
      // With reduced motion the first interaction may be a seek, without play().
      video.preload = 'auto'
      video.muted = true
      video.src = 'media/' + shots[active].dataset.shot + suffix + '.mp4'
      video.playbackRate = .8
    }
  }
  function sync() {
    const expanded = document.querySelector('.showcase.big')
    if (!wantsPlay || !visible || document.hidden || dialog.open || dragging || (expanded && root !== expanded)) {
      video.pause()
    } else {
      loadVideo()
      video.play().catch(state)
    }
  }
  function seek(angle) {
    wantsPlay = false
    loadVideo()
    video.pause()
    pendingAngle = angle
    display(angle)
    if (video.duration) video.currentTime = video.duration * angle / 360
  }
  function pauseForInspection() {
    wantsPlay = false
    video.pause()
  }
  const recenter = pairedCamera(stage, video, pauseForInspection, () => seek(0))
  function select(index, keepView = false) {
    const angle = keepView ? +scrub.value : 0
    if (!keepView) recenter()
    active = index
    if (!hint.querySelector('svg')) hint.replaceChildren(...initialHint.cloneNode(true).childNodes)
    const shot = shots[index]
    const file = 'media/' + shot.dataset.shot
    const name = shot.getAttribute('aria-label')
    setPressed(shots, shot)
    heading.textContent = name
    root.querySelector('.index').textContent = [index + 1, shots.length].map(n => String(n).padStart(2,'0')).join(' / ')
    if (condition) {
      condition.src = file + '-reference.webp'
      condition.alt = name + ' color reference'
    }
    video.pause()
    video.poster = file + suffix + '.webp'
    video.setAttribute('aria-label', name + '. ' + leftLabel() + ' on the left and ' + rightLabel() + ' on the right.')
    video.removeAttribute('src')
    video.load()
    pendingAngle = angle
    display(angle)
    if (keepView) loadVideo()
    sync()
  }
  choices.forEach(button => button.addEventListener('click', () => {
    if (suffix === button.dataset.reference) return
    suffix = button.dataset.reference
    setPressed(choices, button)
    select(active, true)
  }))
  function enlarge(on) {
    root.classList.toggle('big', on)
    document.dispatchEvent(new Event('playerresize'))
    expand.querySelector('use').setAttribute('href', on ? '#close' : '#expand')
    expand.setAttribute('aria-label', on ? 'Exit expanded player' : 'Expand player')
    expand.title = expand.getAttribute('aria-label')
    // Keep keyboard navigation inside the expanded player.
    for (let el = root; el !== document.body; el = el.parentElement) {
      for (const sibling of el.parentElement.children) {
        if (sibling !== el && sibling !== dialog) sibling.inert = on
      }
    }
    expand.focus({preventScroll:true})
  }
  play.addEventListener('click', () => {
    wantsPlay = video.paused
    sync()
  })
  shots.forEach((button, index) => button.addEventListener('click', () => select(index)))
  expand.addEventListener('click', () => enlarge(!root.classList.contains('big')))
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && root.classList.contains('big') && !dialog.open) enlarge(false)
  })
  video.addEventListener('loadedmetadata', () => {
    if (pendingAngle) video.currentTime = pendingAngle / 360 * video.duration
  })
  video.addEventListener('timeupdate', () => {
    if (!dragging && video.duration && !video.seeking) display(360 * video.currentTime / video.duration)
  })
  video.addEventListener('play', state)
  video.addEventListener('pause', state)
  video.addEventListener('error', () => {
    state()
    if (video.getAttribute('src')) hint.textContent = 'Still image'
  })
  scrub.addEventListener('input', () => seek(+scrub.value))
  scrub.addEventListener('keydown', event => {
    if (['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault()
      const step = ['ArrowRight','ArrowUp'].includes(event.key) ? 5 : -5
      seek((+scrub.value + step + 360) % 360)
    }
  })
  stage.addEventListener('pointerdown', event => {
    if (event.defaultPrevented || !event.isPrimary || event.button || event.target.closest('button,.player,.camera')) return
    dragging = { start:event.clientX, angle:+scrub.value, id:event.pointerId }
    stage.setPointerCapture(event.pointerId)
    stage.classList.add('dragging')
    video.pause()
  })
  stage.addEventListener('pointermove', event => {
    if (dragging?.id !== event.pointerId) return
    const delta = (event.clientX - dragging.start) / stage.clientWidth
    if (Math.abs(delta) > .003) seek(((dragging.angle - delta * 540) % 360 + 360) % 360)
  })
  stage.addEventListener('lostpointercapture', event => {
    if (dragging?.id !== event.pointerId) return
    dragging = null
    stage.classList.remove('dragging')
    sync()
  })
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(stage)
  motion.addEventListener('change', () => {
    wantsPlay = !motion.matches
    sync()
  })
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('playerresize', sync)
  new MutationObserver(sync).observe(dialog, {attributes:true, attributeFilter:['open']})
}

document.querySelectorAll('[data-turntable]').forEach(initPlayer)
document.querySelectorAll('[data-enlarge]').forEach(button => {
  button.addEventListener('click', () => {
    const source = button.querySelector('img')
    const image = dialog.querySelector('img')
    image.src = source.src
    image.alt = source.alt
    dialog.showModal()
  })
})
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('button')) dialog.close()
})

// Read the full, accessible tables once. Sorting a table must not reorder a plot.
function measurements(table) {
  return [...table.tBodies[0].rows].map(row => [...row.cells].map(cell => cell.textContent))
}
function element(tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  return node
}
function choices(root, selector, onChange) {
  const buttons = [...root.querySelectorAll(selector)]
  buttons.forEach(button => button.addEventListener('click', () => {
    setPressed(buttons, button)
    onChange(button)
  }))
}
function signed(value, digits) {
  return (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value).toFixed(digits)
}

// One linear y-axis per plot. Break a five-group plot into two lines on narrow
// screens. The second line repeats the same zero and upper tick.
function columns(plot, groups, { limit, title, ticks = 4, suffix = '', active = -1, names = ['VecSet VAE', 'Align-VAE'] }) {
  const fragment = new DocumentFragment()
  const paired = groups[0].values.length === 2
  plot.classList.toggle('many', groups.length > 3)
  plot.classList.toggle('single', !paired)
  plot.setAttribute('role', 'group')
  plot.setAttribute('aria-label', title)
  for (const [index, item] of groups.entries()) {
    const column = element('div', 'category')
    const area = element('div', 'columns')
    const axis = element('div', 'scale')
    axis.setAttribute('aria-hidden','true')
    for (let i = 0; i <= ticks; i++) {
      axis.append(element('span', '', String(+((ticks - i) * limit / ticks).toFixed(2))))
    }
    area.append(axis)
    for (const number of item.values) {
      const bar = element('div', 'bar')
      bar.style.setProperty('--amount', String(+number / limit))
      bar.append(element('span', 'value', number + suffix))
      area.append(bar)
    }
    const label = element('div', 'group-name', item.label)
    if (paired) {
      label.append(element('span', 'difference', item.delta))
      label.lastChild.classList.toggle('lower-score', item.worse)
    } else {
      label.append(element('span', 'addition', item.addition))
      column.classList.toggle('current', index === active)
    }
    column.setAttribute('role', 'img')
    column.setAttribute('aria-label', item.label + '. ' + (paired
      ? names[0] + ' ' + item.values[0] + ', ' + names[1] + ' ' + item.values[1] + ', change ' + item.delta
      : item.addition + ', ' + item.values[0] + suffix))
    column.append(area, label)
    fragment.append(column)
  }
  plot.replaceChildren(fragment)
}

function benchmarks(root) {
  const main = measurements(root.querySelector('#dataset-scores'))
  const dora = measurements(root.querySelector('#dora-scores'))
  const plot = name => root.querySelector('[data-plot="' + name + '"]')
  const budget = () => root.querySelector('[data-budget][aria-pressed=true]').textContent
  const select = (rows, method) => rows.find(row => row[0] === method && row[1] === budget()).slice(2)
  function pairs(rows, labels, stride, metric) {
    const baseline = select(rows, 'VecSet VAE')
    const ours = select(rows, 'Align-VAE')
    return labels.map((label, index) => {
      const col = stride * index + metric
      const a = baseline[col], b = ours[col]
      const delta = metric ? signed(b - a, 2) + ' pp' : signed((b / a - 1) * 100, 1) + '%'
      return {label, values:[a, b], delta, worse:metric ? +b < +a : +b > +a}
    })
  }
  function updateMain() {
    const metric = +root.querySelector('[data-measure][aria-pressed=true]').dataset.measure
    const groups = pairs(main, ['Objaverse', 'ABO', 'In the wild'], 3, metric)
    const name = ['CD × 10³','F1@0.01 (%)','F1@0.001 (%)'][metric]
    columns(plot('main'), groups, {
      title: 'Median ' + name + ' at ' + budget() + ' tokens',
      limit: metric ? (metric === 1 ? 100 : 60) : budget() === '8,192' ? 4 : 6
    })
    const best = groups.reduce((a,b) => parseFloat(a.delta.slice(1)) >= parseFloat(b.delta.slice(1)) ? a : b)
    const where = best.label === 'In the wild' ? 'in-the-wild shapes' : best.label
    root.querySelector('[data-conclusion]').textContent = 'At ' + budget() + ' tokens, the largest ' +
      (metric ? 'gain in ' + name.split(' ')[0] : 'relative drop in median CD') + ' is on ' + where +
      ', from ' + best.values[0] + (metric ? '%' : '') + ' to ' + best.values[1] + (metric ? '%. Differences are in percentage points (pp).' : '.')
  }
  function update() {
    const high = budget() === '8,192'
    const labels = ['Level 1','Level 2','Level 3','Level 4','Overall']
    root.querySelectorAll('[data-tokens]').forEach(label => label.textContent = budget() + ' tokens')
    updateMain()
    const distance = pairs(dora, labels, 2, 0)
    columns(plot('cd'), distance, {title:'Dora Bench mean CD × 10³ at ' + budget() + ' tokens', limit: high ? 12 : 6})
    columns(plot('f1'), pairs(dora, labels, 2, 1), {title:'Dora Bench mean F1@0.001 (%) at ' + budget() + ' tokens', limit:100})
    root.querySelector('[data-dora-note]').textContent =
      'Overall CD falls by ' + distance[4].delta.slice(1) + '. Level 4 shows the largest reduction, from ' + distance[3].values.join(' to ') +
      (high ? '. VecSet VAE retains a small F1 lead on Level 3.' : '. On Levels 1 and 2, VecSet VAE has slightly lower CD.')
  }
  choices(root,'[data-budget]',update)
  choices(root,'[data-measure]',updateMain)
  update()
}

function cumulativeStudy(root) {
  const rows = measurements(root.querySelector('#component-scores'))
  const plot = root.querySelector('[data-plot="ablation"]')
  const options = ['VecSet', '+ Bank', '+ Bias', '− Query normals', '+ Normal loss']
  const stepButtons = [...root.querySelectorAll('[data-step]')]
  const redraw = () => {
    const metric = +root.querySelector('[data-metric][aria-pressed=true]').dataset.metric
    const names = ['CD × 10³', 'F1@0.001 (%)', 'Sharp-point coverage at 0.01 (%)', 'Normal error (degrees)']
    columns(plot, rows.map((row, i) => ({label:row[0],addition:options[i],values:[row[metric+2]]})), {
      title:names[metric] + ' at 4,096 tokens',limit:[4,60,100,16][metric],
      suffix:['','%','%','°'][metric],active:+stepButtons.find(b=>b.getAttribute('aria-pressed') === 'true').dataset.step
    })
  }
  choices(root,'[data-metric]',redraw)
  choices(root,'[data-step]',button => {
    const step = button.dataset.step
    root.querySelectorAll('[data-explain]').forEach(item => { item.hidden = item.dataset.explain !== step })
    redraw()
  })
  redraw()
}

function queryNormals(root) {
  const records = measurements(root.querySelector('#normal-scores'))
  const scores = new Map(records.map(([id, name, , , value]) => [id + name, value]))
  function render(condition) {
    const groups = ['A0','A2','A3'].map(label => {
      const values = ['Clean', condition].map(k => scores.get(label + k))
      const difference = values[1] - values[0]
      return {label, values, delta: signed(difference, 3), worse: difference > 0}
    })
    root.querySelector('[data-change]').textContent = condition
    columns(root.querySelector('[data-plot]'), groups, {
      title: 'CD × 10³ for clean and modified query normals', names: ['Clean', condition], limit: 20
    })
  }
  choices(root, '[data-condition]', button => render(button.dataset.condition))
  render(root.querySelector('[data-condition][aria-pressed=true]').dataset.condition)
}

document.querySelectorAll('[data-normals]').forEach(queryNormals)
document.querySelectorAll('[data-bench]').forEach(benchmarks)
document.querySelectorAll('[data-study]').forEach(cumulativeStudy)
document.querySelectorAll('.all-methods table').forEach(table => {
  const body = table.tBodies[0]
  const headers = table.querySelectorAll('th button[data-sort]')
  headers.forEach(button => button.addEventListener('click', () => {
    const cell = button.closest('th')
    const index = [...cell.parentElement.cells].indexOf(cell) +
      (cell.parentElement === table.tHead.rows[0] ? 0 : table.tHead.rows[0].querySelectorAll('[rowspan="2"]').length)
    const ascending = cell.hasAttribute('aria-sort') ? cell.getAttribute('aria-sort') !== 'ascending' : !button.textContent.includes('↑')
    headers.forEach(b => b.closest('th').removeAttribute('aria-sort'))
    cell.setAttribute('aria-sort', ascending ? 'ascending' : 'descending')
    const sorted = [...body.rows].sort((a,b) => {
      const x = a.cells[index].textContent, y = b.cells[index].textContent
      return (ascending ? 1 : -1) * (button.dataset.sort === 'text' ? x.localeCompare(y) : +x - +y)
    })
    body.append(...sorted)
  }))
})


document.querySelectorAll('.bias-detail').forEach(study => {
  // Paper appendix, A2 and A2 (bias off) at 4,096 tokens.
  const values = {
    surface:[['0.607','0.035'],['0.659','0.028'],['0.569','0.041']],
    volume:[['1.143','0.079'],['1.201','0.085'],['1.028','0.098']]
  }
  function update(population) {
    const groups = ['Read distance','Top 1%','Spread'].map((label,i) => {
      const [a,b] = values[population][i]
      return {label, values:[a,b], delta:signed((b/a-1)*100,1)+'%'}
    })
    columns(study.querySelector('[data-plot]'), groups, {
      limit:population === 'surface' ? .8 : 1.4, title:'Distance bias for ' + population + ' queries', names:['Bias off','Bias on']
    })
  }
  choices(study,'[data-population]',button => update(button.dataset.population))
  update('surface')
})

document.querySelectorAll('[data-copy]').forEach(button => {
  const label = button.querySelector('span')
  const code = button.closest('section').querySelector('code')
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent)
      label.textContent = 'Copied'
    } catch {
      const selection = getSelection()
      selection.selectAllChildren(code)
      if (document.execCommand('copy')) {
        label.textContent = 'Copied'
        selection.removeAllRanges()
      } else label.textContent = 'Text selected'
    }
    setTimeout(() => {label.textContent = 'Copy'}, 2200)
  })
})
