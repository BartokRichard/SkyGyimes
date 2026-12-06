const FRAME_MS = 1000 / 30;
const TAU = Math.PI * 2;

function randomSource(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeCanvas(width = 1, height = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function atmosphereStamps() {
  const random = randomSource(537);
  const cloud = makeCanvas(128, 128);
  const fog = cloud.getContext('2d');
  for (let index = 0; index < 19; index += 1) {
    const angle = random() * TAU;
    const spread = random() * 33;
    const x = 64 + Math.cos(angle) * spread;
    const y = 64 + Math.sin(angle) * spread * .67;
    const radius = 15 + random() * 19;
    const gradient = fog.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(230,233,229,.15)');
    gradient.addColorStop(.47, 'rgba(230,233,229,.075)');
    gradient.addColorStop(1, 'rgba(230,233,229,0)');
    fog.fillStyle = gradient;
    fog.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  const flake = makeCanvas(24, 24);
  const snow = flake.getContext('2d');
  const scatter = snow.createRadialGradient(12, 12, 0, 12, 12, 12);
  scatter.addColorStop(0, 'rgba(254,253,248,1)');
  scatter.addColorStop(.22, 'rgba(251,251,249,.95)');
  scatter.addColorStop(.48, 'rgba(243,248,251,.25)');
  scatter.addColorStop(1, 'rgba(243,248,251,0)');
  snow.fillStyle = scatter;
  snow.fillRect(0, 0, 24, 24);
  return { cloud, flake };
}

function coverBounds(image, width, height, crop) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const left = (width - image.naturalWidth * scale) * (crop?.x ?? .5);
  const top = (height - image.naturalHeight * scale) * (crop?.y ?? .5);
  return { left, top, scale };
}

function waterBounds(water) {
  if (water?.points?.length >= 3) {
    const x = water.points.map(point => point[0]);
    const y = water.points.map(point => point[1]);
    return {
      x: Math.min(...x),
      y: Math.min(...y),
      width: Math.max(...x) - Math.min(...x),
      height: Math.max(...y) - Math.min(...y),
    };
  }
  return water;
}

function makeWaterLayer(image, water, crop, width, height) {
  const area = waterBounds(water);
  if (!area || !image?.naturalWidth || !image.naturalHeight || !(area.width > 0 && area.height > 0)) return null;

  const cover = coverBounds(image, width, height, crop);
  const project = ([x, y]) => [
    cover.left + x * image.naturalWidth * cover.scale,
    cover.top + y * image.naturalHeight * cover.scale,
  ];
  const [x0, y0] = project([area.x, area.y]);
  const [x1, y1] = project([area.x + area.width, area.y + area.height]);
  const left = Math.max(0, x0);
  const top = Math.max(0, y0);
  const span = Math.min(width, x1) - left;
  const rise = Math.min(height, y1) - top;
  if (span < 3 || rise < 3) return null;

  const quality = Math.min(1, 660 / span, 380 / rise);
  const surface = makeCanvas(Math.max(1, Math.round(span * quality)), Math.max(1, Math.round(rise * quality)));
  const mask = makeCanvas(surface.width, surface.height);
  const ctx = mask.getContext('2d');
  const local = ([x, y]) => [(x - left) * surface.width / span, (y - top) * surface.height / rise];

  if (water.points?.length >= 3 || water.shape === 'rect') {
    const points = water.points?.length >= 3
      ? water.points.map(point => local(project(point)))
      : [local([x0, y0]), local([x1, y0]), local([x1, y1]), local([x0, y1])];
    const center = points.reduce(([x, y], [px, py]) => [x + px / points.length, y + py / points.length], [0, 0]);
    ctx.filter = 'blur(2px)';
    ctx.beginPath();
    for (const [px, py] of points) {
      ctx.lineTo(px + (center[0] - px) * .023, py + (center[1] - py) * .023);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    const [centerX, centerY] = local([(x0 + x1) / 2, (y0 + y1) / 2]);
    const [radiusX, radiusY] = [(x1 - x0) * surface.width / span / 2, (y1 - y0) * surface.height / rise / 2];
    ctx.translate(centerX, centerY);
    ctx.scale(radiusX, radiusY);
    const falloff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    falloff.addColorStop(0, '#fff');
    falloff.addColorStop(.8, '#fff');
    falloff.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = falloff;
    ctx.fillRect(-1, -1, 2, 2);
  }

  return { left, top, span, rise, cover, surface, mask, ripple: surface.getContext('2d') };
}

function drawWater(ctx, layer, image, time, opacity) {
  const { surface, ripple, mask, cover, left, top, span, rise } = layer;
  const sourceWidth = span / cover.scale;
  const sourceHeight = rise / cover.scale;
  const baseX = (left - cover.left) / cover.scale;
  const baseY = (top - cover.top) / cover.scale;
  const rowCount = Math.min(44, surface.height);
  const drift = Math.min(2.6, span * .008) / cover.scale;

  ripple.clearRect(0, 0, surface.width, surface.height);
  for (let index = 0; index < rowCount; index += 1) {
    const relativeY = index / rowCount;
    const y = Math.floor(relativeY * surface.height);
    const nextY = Math.floor((index + 1) / rowCount * surface.height);
    const displacement = (
      Math.sin(relativeY * 26 - time * 2.15) * .72
      + Math.sin(relativeY * 61 + time * 1.43) * .28
    ) * drift * (.3 + relativeY * .7);
    const sourceX = Math.max(0, Math.min(image.naturalWidth - sourceWidth, baseX + displacement));
    const sourceY = baseY + y / surface.height * sourceHeight;
    ripple.drawImage(image, sourceX, sourceY, sourceWidth, (nextY - y) / surface.height * sourceHeight, 0, y, surface.width, nextY - y);
  }

  // Small scattered glints follow the water, rather than outlining the mask.
  ripple.lineWidth = Math.max(.55, surface.width / 750);
  for (let index = 0; index < 11; index += 1) {
    const phase = time * (1.1 + (index % 4) * .17) + index * 2.4;
    const light = Math.max(0, Math.sin(phase)) ** 3;
    const x = surface.width * (((index * .317 + Math.sin(phase) * .014) % 1 + 1) % 1);
    const y = surface.height * ((index * .193 + .14) % 1);
    const length = surface.width * (.017 + y / surface.height * .026);
    ripple.strokeStyle = `rgba(242,250,247,${light * .21})`;
    ripple.beginPath();
    ripple.moveTo(x, y);
    ripple.quadraticCurveTo(x + length * .5, y + Math.sin(phase) * 1.1, x + length, y + .33);
    ripple.stroke();
  }

  ripple.globalCompositeOperation = 'destination-in';
  ripple.drawImage(mask, 0, 0);
  ripple.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = opacity * .64;
  ctx.drawImage(surface, left, top, span, rise);
}

const wrap = (value, size) => ((value % size) + size) % size;

export function mountResortEffects(container) {
  const canvas = makeCanvas();
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setScene() {}, destroy() {} };

  canvas.className = 'resort-effects';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
  container.append(canvas);

  const { cloud, flake } = atmosphereStamps();
  const random = randomSource(63);
  const flakes = Array.from({ length: 68 }, () => ({
    x: random(),
    y: random(),
    phase: random() * TAU,
    depth: .1 + random() * .9,
  })).sort((a, b) => a.depth - b.depth);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene = { effect: 'none' };
  let waterLayer = null;
  let activeImage;
  let visible = !('IntersectionObserver' in window);
  let frame = 0;
  let previous = 0;
  let time = 0;
  let width = 0;
  let height = 0;
  let destroyed = false;

  function refreshWater() {
    waterLayer = scene.effect === 'water'
      ? makeWaterLayer(scene.image, scene.water, scene.crop, width, height)
      : null;
  }

  function drawFog(local = false, opacity) {
    const area = local && waterLayer
      ? { x: waterLayer.left, y: waterLayer.top, w: waterLayer.span, h: waterLayer.rise }
      : { x: 0, y: height * .38, w: width, h: height * .43 };
    for (let index = 0; index < (local ? 5 : 8); index += 1) {
      const phase = time * (.055 + index * .004) + index * 1.14;
      const scale = .34 + (index % 4) * .115;
      const x = area.x + area.w * (((index * .263 + .34) % 1) + Math.sin(phase) * .06);
      const y = area.y + area.h * (.2 + (index % 3) * .2 + Math.cos(phase * .76) * .09);
      const w = area.w * scale;
      const h = Math.min(height * .24, area.h * (.62 + index % 4 * .14));
      ctx.globalAlpha = opacity * (.15 + (.5 + Math.sin(phase * .8) * .5) * .14);
      ctx.drawImage(cloud, x - w / 2, y - h / 2, w, h);
    }
  }

  function drawSnow(opacity) {
    const speed = width < 600 ? .72 : 1;
    const count = width < 600 ? 39 : flakes.length;
    for (let index = 0; index < count; index += 1) {
      const flakeData = flakes[Math.round(index * (flakes.length - 1) / (count - 1))];
      const { phase, depth } = flakeData;
      const size = .8 + depth ** 2 * 4.5;
      const flutter = Math.sin(time * (.42 + depth * 1.16) + phase) * (6 + depth * 19);
      const x = wrap(flakeData.x * (width + 30) - time * (6 + depth * 22) * speed + flutter, width + 30) - 15;
      const y = wrap(flakeData.y * (height + 20) + time * (8 + depth * 29) * speed, height + 20) - 10;
      ctx.globalAlpha = opacity * (.18 + depth * .49) * (.8 + Math.sin(time * .92 + phase) * .2);
      ctx.drawImage(flake, x - size / 2, y - size / 2, size, size);
    }
  }

  const shouldAnimate = () => !destroyed && visible && !document.hidden && !reducedMotion.matches
    && scene.effect !== 'none' && (scene.opacity ?? 1) > 0 && width > 0 && height > 0;

  function animate(now) {
    frame = 0;
    if (!shouldAnimate()) return;
    if (!previous || now - previous >= FRAME_MS - 2) {
      time += previous ? Math.min((now - previous) / 1000, .1) : 0;
      previous = now;
      ctx.clearRect(0, 0, width, height);
      const opacity = Math.max(0, Math.min(1, scene.opacity ?? 1));
      if (scene.effect === 'water' && waterLayer) {
        drawWater(ctx, waterLayer, scene.image, time, opacity);
        drawFog(true, opacity * .58);
      } else {
        drawFog(false, opacity * (scene.effect === 'snow' ? .64 : scene.effect === 'mist' ? 1 : .55));
      }
      if (scene.effect === 'snow') drawSnow(opacity);
      ctx.globalAlpha = 1;
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    if (shouldAnimate()) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      if (scene.effect === 'none' || reducedMotion.matches || (scene.opacity ?? 1) <= 0) ctx.clearRect(0, 0, width, height);
    }
  }

  function resize() {
    width = container.clientWidth;
    height = container.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, width < 720 ? 1.15 : 1.5);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / Math.max(1, width), 0, 0, canvas.height / Math.max(1, height), 0, 0);
    refreshWater();
    sync();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const visibilityObserver = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }) : null;
  visibilityObserver?.observe(container);
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', sync);
  resize();

  return {
    setScene(next = { effect: 'none' }) {
      if (destroyed) return;
      activeImage?.removeEventListener('load', refreshWater);
      scene = next;
      activeImage = next.image;
      activeImage?.addEventListener('load', refreshWater);
      refreshWater();
      ctx.clearRect(0, 0, width, height);
      previous = 0;
      sync();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      activeImage?.removeEventListener('load', refreshWater);
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reducedMotion.removeEventListener('change', sync);
      canvas.remove();
    },
  };
}
