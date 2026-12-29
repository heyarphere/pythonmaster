// A damped height field. Only the surface lighting moves; controls stay still.
const home = document.querySelector('#home-hubs');
const deck = home?.querySelector('.launch-deck');
const canvas = deck?.querySelector('.water');
const ctx = canvas?.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

if (ctx && window.ResizeObserver && window.IntersectionObserver) {
  let enabled = !reduce.matches;
  let w, h, previous, current, pixels, frame, until, last = 0, visible = false;
  let lastPoint, introduced=false;
  const wide=matchMedia('(min-width: 761px)');
  function introduce(){
    if(introduced||!visible||!wide.matches||!enabled||!current||document.hidden)return;
    splash(w*.77,h*.46,2.8);
  }
  const drops = [...deck.querySelectorAll('[data-island]')];
  const cards = [...home.querySelectorAll('.home-card')];

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastPoint = null;
    current?.fill(0);
    previous?.fill(0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    deck.removeAttribute('data-waves');
    drops.forEach(el => el.style.removeProperty('--lift'));
  }
  function resize() {
    clear();
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const scale = Math.min(.5, 420 / canvas.clientWidth, 280 / canvas.clientHeight);
    w = canvas.width = Math.max(12, Math.round(canvas.clientWidth * scale));
    h = canvas.height = Math.max(12, Math.round(canvas.clientHeight * scale));
    const rect = canvas.getBoundingClientRect();
    for (const el of drops) {
      const box = el.getBoundingClientRect();
      el.dataset.x = (box.left + box.width / 2 - rect.left) / rect.width;
      el.dataset.y = (box.top + box.height / 2 - rect.top) / rect.height;
    }
    current = new Float32Array(w * h);
    previous = new Float32Array(w * h);
    pixels = ctx.createImageData(w, h);
    introduce();
  }
  function splash(x, y, force) {
    if (!visible || document.hidden || !enabled || !current) return;
    const radius = Math.max(4, Math.round(w / (wide.matches?34:48)));
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        const u = Math.round(x) + i, v = Math.round(y) + j;
        if (u <= 0 || v <= 0 || u >= w - 1 || v >= h - 1) continue;
        const weight = Math.max(0, 1 - (i*i + j*j) / (radius*radius));
        const n = v*w + u;
        current[n] = Math.min(3, current[n] + force * weight * weight);
      }
    }
    until = performance.now() + 1850;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    if (now >= until || document.hidden || !enabled || !visible) return clear();
    frame = requestAnimationFrame(paint);
    if (now - last < 15) return;
    last = now;
    const strength=wide.matches?345:205;
    const data = pixels.data;
    const fade = Math.min(1, (until - now) / 600);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y*w + x;
        const left = current[i-1], right = current[i+1];
        const up = current[i-w], down = current[i+w];
        previous[i] = ((left + right + up + down) * .5 - previous[i]) * .976;
        const slope = (left - right) * .65 + up - down;
        const crest = slope > 0;
        const offset = 4*i;
        data[offset] = crest ? 106 : 116;
        data[offset+1] = crest ? 254 : 133;
        data[offset+2] = 255;
        data[offset+3] = Math.min(205, Math.abs(slope)*strength) * fade;
      }
    }
    [current, previous] = [previous, current];
    ctx.putImageData(pixels, 0, 0);
    if(wide.matches)introduced=true;
    deck.dataset.waves = 'active';
    for (const el of drops) {
      const n = Math.round(h * Number(el.dataset.y))*w + Math.round(w * Number(el.dataset.x));
      const lift = Math.max(-6, Math.min(6, current[n]*5)) * fade;
      el.style.setProperty('--lift', lift.toFixed(1)+'px');
    }
  }
  function disturb(event) {
    if (!enabled || !visible || !current) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * w / rect.width;
    const y = (event.clientY - rect.top) * h / rect.height;
    const press = event.type === 'pointerdown';
    if (!press && lastPoint && Math.hypot(lastPoint.x-x,lastPoint.y-y) < 2) return;
    lastPoint = {x,y};
    splash(x, y, press ? 2.8 : wide.matches ? 1.85 : .95);
  }
  deck.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse')disturb(e);
  },{passive:true});
  deck.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') disturb(e);
  }, {passive:true});
  deck.addEventListener('pointerdown', disturb, {passive:true});
  deck.addEventListener('pointerleave', () => { lastPoint = null; });
  cards.forEach(card => {
    const island = drops.find(el => el.dataset.island === card.dataset.hub);
    if (!island) return;
    card.addEventListener('pointermove', event => {
      if (!enabled || event.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--glint-x',(event.clientX-rect.left)+'px');
      card.style.setProperty('--glint-y',(event.clientY-rect.top)+'px');
    },{passive:true});
    function highlight() {
      island.classList.add('lit');
      splash(Number(island.dataset.x)*w, Number(island.dataset.y)*h, 1.8);
    }
    for (const event of ['pointerenter','focus']) card.addEventListener(event,highlight);
    for (const event of ['pointerleave','blur']) card.addEventListener(event,()=>island.classList.remove('lit'));
  });
  new ResizeObserver(resize).observe(deck);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) clear();
    else if (!current) resize();
    else introduce();
  }).observe(deck);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clear();
    else introduce();
  });
  const toggle = deck.querySelector('.ripple-switch');
  function setRipples(value) {
    enabled = value;
    deck.dataset.ripples = enabled ? 'on' : 'off';
    if (toggle) {
      toggle.textContent = enabled ? 'Ripples on' : 'Ripples off';
      toggle.setAttribute('aria-pressed', String(enabled));
      toggle.hidden = false;
    }
    resize();
  }
  toggle?.addEventListener('click', () => {
    introduced = false;
    setRipples(!enabled);
    if (enabled && !wide.matches) splash(w*.5,h*.7,2.8);
  });
  reduce.addEventListener('change', () => setRipples(!reduce.matches));
  setRipples(!reduce.matches);
}
