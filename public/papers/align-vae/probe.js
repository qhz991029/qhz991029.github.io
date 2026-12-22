// A measured attention field from Figures 1 and 2. All views use the same selected token.
;(() => {
  const scope = document.querySelector('[data-probe]')
  const select = name => scope.querySelector('[data-' + name + ']')
  const cloud = select('cloud')
  const plane = select('plane')
  const chart = select('profile')
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0))
  const buffer = new DataView(bytes(window.alignProbe.points).buffer)
  const points = Array.from({length:buffer.byteLength / 6}, (_,i) => ({
    xyz:[0,1,2].map(j => buffer.getInt16(i*6+j*2,true)/32768), id:i
  }))
  const palette = ['#18205a','#3750b9','#237bd8','#18b8d6','#62e9ca','#ffd364','#ff6748']
  const spectrum = document.createElement('canvas')
  spectrum.width = 256
  spectrum.height = 1
  const brush = spectrum.getContext('2d')
  const ramp = brush.createLinearGradient(0,0,256,0)
  palette.forEach((hex,i) => ramp.addColorStop(i / (palette.length-1),hex))
  brush.fillStyle = ramp
  brush.fillRect(0,0,256,1)
  scope.querySelector('.spectrum').style.background = 'linear-gradient(to right,' + palette.join(',') + ')'
  const colors = Array.from({length:256},(_,i) => 'rgb(' + brush.getImageData(i,0,1,1).data.slice(0,3).join(',') + ')')
  const readings = [
    'The highest-ranked token starts near the lower part of the shape. Its response extends well beyond that point. In the slice, several bright regions lie along the same horizontal cut.',
    'For rank 10, the peaks repeat as the query moves along the x-axis. The mean shift correlation across 64 shapes is higher than for rank 1.',
    'Rank 4,097 is the median token. Its strongest response is concentrated near its origin. Across the 64 shapes, the median-ranked tokens have the lowest shift correlation of the three groups.'
  ]
  let data, weights, frame, drag
  let yaw = 0, pitch = 0, scale = 1, dx = 0, dy = 0

  function cross(ctx,x,y,r) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(x-r,y); ctx.lineTo(x+r,y)
    ctx.moveTo(x,y-r); ctx.lineTo(x,y+r)
    ctx.lineCap = 'round'
    ctx.lineWidth = .55*r
    ctx.strokeStyle = '#071333'
    ctx.stroke()
    ctx.lineWidth = .26*r
    ctx.strokeStyle = '#fff'
    ctx.stroke()
    ctx.restore()
  }

  function surfaceMap() {
    frame = 0
    const rect = cloud.getBoundingClientRect()
    const ratio = Math.min(2,devicePixelRatio || 1)
    cloud.width = Math.round(rect.width * ratio)
    cloud.height = Math.round(rect.height * ratio)
    const ctx = cloud.getContext('2d')
    const size = Math.min(cloud.width * .78,cloud.height * .45) * scale
    const radius = Math.max(1, size * .0135 / Math.sqrt(scale))
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
    function project(p) {
      const [x,y,z] = p.xyz
      const depth = z*cy-x*sy
      p.x = (x*cy+z*sy)*size + cloud.width/2 + dx*ratio
      p.y = (depth*sp-y*cp)*size + cloud.height/2 + dy*ratio
      p.z = y*sp + depth*cp
    }
    points.forEach(project)
    points.sort((a,b) => a.z-b.z)
    for (const p of points) {
      ctx.fillStyle = colors[weights[p.id]]
      ctx.beginPath()
      ctx.arc(p.x,p.y,radius,0,2*Math.PI)
      ctx.fill()
    }
    const origin = {xyz:data.origin}
    project(origin)
    cross(ctx,origin.x,origin.y,9*ratio)
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(surfaceMap)
  }
  function reset() {yaw=pitch=dx=dy=0;scale=1;schedule()}
  function limit(value,low,high) {return Math.max(low,Math.min(high,value))}
  function sliceMap() {
    const ctx = plane.getContext('2d')
    const pitch = plane.width/66
    const pos = value => (.5 + (value+1.01)/2.02*65)*pitch
    const cells = bytes(data.volume)
    cells.forEach((v,i) => {
      ctx.fillStyle = colors[v]
      const x=i%66, y=Math.floor(i/66)
      ctx.fillRect(Math.round(x*pitch),Math.round(y*pitch),Math.ceil(pitch),Math.ceil(pitch))
    })
    const cut = pos(-data.peak[1])
    ctx.save()
    ctx.setLineDash([10,9])
    ctx.lineWidth=3
    ctx.strokeStyle='#fff'
    ctx.beginPath()
    ctx.moveTo(0,cut)
    ctx.lineTo(plane.width,cut)
    ctx.stroke()
    ctx.restore()
    cross(ctx,pos(data.origin[0]),pos(-data.origin[1]),19)
    select('depth').textContent = 'z = ' + data.peak[2].toFixed(3)
  }
  function profile() {
    const curve = data.cut.map((y,i) => (i?'L':'M')+(30+i*256/65).toFixed(2)+' '+(135-y*120).toFixed(2)).join(' ')
    const peak = 30 + data.cut.indexOf(1)*256/65
    chart.innerHTML = '<defs><linearGradient id="inkfill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop stop-color="#56e1ce" stop-opacity=".48"/><stop offset="1" stop-color="#56e1ce" stop-opacity=".04"/></linearGradient></defs>' +
      '<path d="M30 15H286M30 75H286M30 135H286" stroke="#455173" stroke-dasharray="3 4" stroke-width="1"/>' +
      '<g font-size="11" text-anchor="end" stroke="none" fill="#c4cee7">' +
      '<text x="23" y="19">1</text><text x="23" y="79">0.5</text><text x="23" y="139">0</text></g>' +
      '<g font-size="11" text-anchor="middle" stroke="none" fill="#c4cee7"><text x="30" y="154">−1</text>' +
      '<text x="158" y="154">0</text><text x="286" y="154">1</text></g>' +
      '<path d="' + curve + ' L286 135H30Z" fill="url(#inkfill)" stroke="none"/>' +
      '<path d="' + curve + '" stroke="#5aead9" stroke-width="2"/><circle cx="' + peak + '" cy="15" r="4" stroke="none" fill="#ff926b"/>'
  }
  function change(i) {
    data = window.alignProbe.ranks[i]
    weights = bytes(data.response)
    select('corr').textContent = data.correlation
    select('reading').textContent = readings[i]
    schedule()
    sliceMap()
    profile()
  }
  cloud.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.button !== 0 && e.button !== 2)) return
    drag = {x:e.clientX,y:e.clientY,yaw,pitch,dx,dy,pan:e.button===2||e.shiftKey}
    cloud.setPointerCapture(e.pointerId)
  })
  cloud.addEventListener('pointermove',e => {
    if (!drag || !e.isPrimary) return
    const x = e.clientX-drag.x, y = e.clientY-drag.y
    if (drag.pan) {
      dx = limit(drag.dx+x,-cloud.clientWidth/2*scale,cloud.clientWidth/2*scale)
      dy = limit(drag.dy+y,-cloud.clientHeight/2*scale,cloud.clientHeight/2*scale)
    } else {
      yaw = drag.yaw + x*.013
      pitch = limit(drag.pitch + y*.011,-Math.PI/2,Math.PI/2)
    }
    schedule()
  })
  cloud.addEventListener('lostpointercapture',()=> {drag=null})
  cloud.addEventListener('wheel',e => {
    if (e.ctrlKey || e.metaKey || (e.deltaY>0 && scale===1)) return
    e.preventDefault()
    scale = limit(scale*Math.exp(-e.deltaY*.0023),1,4)
    if (scale===1) dx=dy=0
    schedule()
  },{passive:false})
  cloud.addEventListener('contextmenu',e=>e.preventDefault())
  cloud.addEventListener('dblclick',reset)
  cloud.addEventListener('keydown',e=>{
    if (e.key==='ArrowRight') yaw+=.18
    else if (e.key==='ArrowLeft') yaw-=.18
    else if (e.key==='ArrowDown') pitch+=.14
    else if (e.key==='ArrowUp') pitch-=.14
    else if (e.key==='0') reset()
    else return
    e.preventDefault()
    schedule()
  })
  select('home').addEventListener('click',reset)
  choices(scope,'[data-rank]',button => change(+button.dataset.rank))
  new ResizeObserver(schedule).observe(cloud)
  change(0)
})()
