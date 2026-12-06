// One continuous scroll film: the spit dive flows straight into the burst on a single
// pinned canvas. Frames load coarse-to-fine, neighbouring frames are blended so motion
// stays fluid between frames, and progress is eased so the scroll glides.

const ext = 'webp';
const pad = (i) => String(i + 1).padStart(3, '0');

function frameSet(dir, count) {
  const imgs = new Array(count);
  const ok = (i) => imgs[i] && imgs[i].complete && imgs[i].naturalWidth > 0;
  return {
    count, imgs, ok,
    url: (i) => `${dir}/${pad(i)}.${ext}`,
    nearest(i) {
      for (let d = 0; d < count; d++) {
        if (ok(i - d)) return i - d;
        if (ok(i + d)) return i + d;
      }
      return -1;
    },
  };
}

export function film(canvas, { spit, burst, reduced = false, onFrame = () => {} }) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const A = frameSet(spit.dir, spit.count);
  const B = frameSet(burst.dir, burst.count);
  // scroll map: dive 0 → .46, dive-through transition .46 → .58, burst .58 → 1
  const T0 = 0.46, T1 = 0.58;
  let target = 0, cur = 0, dirty = true, last = performance.now();

  function cover(img, scale, alpha) {
    if (!img || alpha <= 0) return;
    const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth, ih = img.naturalHeight;
    const s = Math.max(cw / iw, ch / ih) * scale, w = iw * s, h = ih * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }
  // draw a fractional frame: base frame plus the next one blended by the fraction
  function blend(set, f, scale, alpha) {
    const i0 = Math.max(0, Math.min(set.count - 1, Math.floor(f)));
    const frac = f - i0;
    const n0 = set.nearest(i0);
    if (n0 < 0) return false;
    cover(set.imgs[n0], scale, alpha);
    const i1 = Math.min(set.count - 1, i0 + 1);
    if (frac > 0.01 && n0 === i0 && set.ok(i1)) cover(set.imgs[i1], scale, alpha * frac);
    return true;
  }
  const ease = (t) => t * t * (3 - 2 * t);

  function render(p, idle) {
    ctx.globalAlpha = 1; ctx.fillStyle = '#0c0a08'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (p < T0) {
      blend(A, idle ?? (p / T0) * (A.count - 1), 1, 1);
    } else if (p < T1) {
      const e = ease((p - T0) / (T1 - T0));
      blend(A, A.count - 1, 1 + e * 0.55, 1);          // keep pushing into the meat…
      blend(B, e * 6, 1.18 - e * 0.18, e);             // …as the wrap rises out of the dark
    } else {
      blend(B, 6 + ((p - T1) / (1 - T1)) * (B.count - 7), 1, 1);
    }
    ctx.globalAlpha = 1;
    onFrame(p);
  }

  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    dirty = true;
  }

  // loading queue: both clips coarse-to-fine, interleaved, spit first
  const order = [];
  const seen = new Set();
  for (const step of [16, 8, 4, 2, 1]) {
    for (const [set, tag] of [[A, 'a'], [B, 'b']]) {
      for (let i = 0; i < set.count; i += step) {
        const key = tag + i; if (seen.has(key)) continue; seen.add(key); order.push([set, i]);
      }
    }
  }
  let k = 0;
  const next = () => {
    if (k >= order.length) return;
    const [set, i] = order[k++], im = new Image();
    im.decoding = 'async';
    im.onload = () => { dirty = true; next(); };
    im.onerror = next;
    im.src = set.url(i); set.imgs[i] = im;
  };
  for (let n = 0; n < 6; n++) next();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);      // eased follow of the scroll
    const prev = cur;
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < 0.00005) cur = target;
    const idle = !reduced && cur < 0.004 && target < 0.004;
    if (idle) { render(0, 2.5 + Math.sin(now / 1000 * 1.4) * 2.5); return; } // flames breathe at rest
    if (dirty || cur !== prev) { dirty = false; render(cur); }
  }
  size();
  new ResizeObserver(size).observe(canvas);
  requestAnimationFrame(tick);

  return { set: (p) => { target = Math.max(0, Math.min(1, p)); }, T0, T1 };
}

// Loop videos play only while on screen.
export function playWhenVisible(video, reduced) {
  if (reduced) { video.removeAttribute('autoplay'); video.pause(); return; }
  new IntersectionObserver(([e]) => { if (e.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: 0.15 }).observe(video);
}
