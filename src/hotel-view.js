import * as THREE from 'three';

const START_DEGREES = -51;
const START_POLAR_ANGLE = Math.PI / 2 + .045;
const ENTRY_DURATION = 1650;
const START_ANGLE = THREE.MathUtils.degToRad(START_DEGREES);
const MIN_ZOOM = 0.72;
const MAX_ZOOM = 1.65;

function attachControls(surface, actions, hitWindow) {
  const pointers = new Map();
  let moved = false;

  function down(event) {
    if (event.button !== 0 || pointers.size >= 2) return;
    moved = pointers.size > 0;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    surface.setPointerCapture(event.pointerId);
    surface.style.cursor = 'grabbing';
  }

  function move(event) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) {
      if (event.pointerType === 'mouse') surface.style.cursor = hitWindow(event) ? 'pointer' : 'grab';
      return;
    }
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
      const previousDistance = Math.hypot(pointer.x - other.x, pointer.y - other.y);
      const distance = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      actions.zoom((distance - previousDistance) / 260);
      moved = true;
    } else {
      const distance = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY);
      if (distance > 5) moved = true;
      if (moved) actions.orbit(-dx * 0.43, -dy * 0.23);
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function up(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    surface.style.cursor = 'grab';
    if (moved || event.type !== 'pointerup') return;
    const target = hitWindow(event);
    if (target) actions.select(target);
  }

  function key(event) {
    const handlers = {
      ArrowLeft: () => actions.orbit(-16, 0),
      ArrowRight: () => actions.orbit(16, 0),
      ArrowUp: () => actions.orbit(0, 7),
      ArrowDown: () => actions.orbit(0, -7),
      '+': () => actions.zoom(0.15),
      '=': () => actions.zoom(0.15),
      '-': () => actions.zoom(-0.15),
      Home: actions.reset,
      Enter: actions.select,
      ' ': actions.select,
    };
    if (event.target !== surface || !Object.hasOwn(handlers, event.key)) return;
    event.preventDefault();
    handlers[event.key]();
  }

  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, lostpointercapture: up, keydown: key };
  for (const [type, listener] of Object.entries(listeners)) surface.addEventListener(type, listener);
  return () => {
    for (const [type, listener] of Object.entries(listeners)) surface.removeEventListener(type, listener);
  };
}

function makeFallback(container, events) {
  const surface = document.createElement('div');
  surface.className = 'hotel-fallback';
  surface.tabIndex = 0;
  surface.setAttribute('aria-label', 'A hotel külső fotónézete. A nyílgombokkal mozgatható, Enterrel beléphetsz.');
  const photo = document.createElement('img');
  photo.src = `${import.meta.env.BASE_URL}media/hotel.webp`;
  photo.alt = '';
  photo.draggable = false;
  surface.append(photo);
  container.append(surface);
  let angle = 0;
  let zoomFactor = 1;
  let frame = 0;
  let entering = false;

  function update() {
    const coverZoom = Math.max(zoomFactor, 1 + Math.abs(angle) / 50);
    photo.style.transform = `translateX(${angle}%) scale(${coverZoom})`;
  }
  function enter(event) {
    if (entering) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      events.select();
      return;
    }
    entering = true;
    const start = performance.now();
    const from = Math.max(1.13, zoomFactor);
    const originX = event ? (event.clientX - surface.getBoundingClientRect().left) / surface.clientWidth : .53;
    const originY = event ? (event.clientY - surface.getBoundingClientRect().top) / surface.clientHeight : .53;
    photo.style.transformOrigin = `${originX * 100}% ${originY * 100}%`;
    function animate(now) {
      const t = Math.min((now - start) / ENTRY_DURATION, 1);
      const ease = entryEase(t);
      photo.style.transform = `translateX(${angle * (1 - ease)}%) scale(${from + ease * 1.55})`;
      events.progress(t);
      if (t < 1) frame = requestAnimationFrame(animate);
      else events.select();
    }
    frame = requestAnimationFrame(animate);
  }

  const actions = {
    select: enter,
    orbit(delta) {
      if (entering) return;
      angle = THREE.MathUtils.clamp(angle - delta / 6, -5, 5);
      update();
    },
    zoom(delta) {
      if (entering) return;
      zoomFactor = THREE.MathUtils.clamp(zoomFactor + delta, 1, MAX_ZOOM);
      update();
    },
    reset() {
      if (entering) return;
      angle = 0;
      zoomFactor = 1;
      update();
    },
  };
  const disconnect = attachControls(surface, actions, event => {
    const bounds = surface.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    return x > .23 && x < .77 && y > .24 && y < .78 ? event : null;
  });
  update();
  return {
    enter,
    rotate: actions.orbit,
    zoom: actions.zoom,
    reset: actions.reset,
    destroy() {
      cancelAnimationFrame(frame);
      disconnect();
      surface.remove();
    },
  };
}

function entryEase(t) {
  return t * t * (3 - 2 * t);
}

function makeSurfaceMaps() {
  let randomSeed = 829;
  function random() {
    randomSeed = (1664525 * randomSeed + 1013904223) >>> 0;
    return randomSeed / 4294967296;
  }

  function paint(base, direction, repeats = 1) {
    const canvas = document.createElement('canvas');
    const size = 256;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    context.fillStyle = base;
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 3300; i++) {
      const alpha = .02 + random() * .14;
      context.fillStyle = random() > .56 ? `rgba(20,12,5,${alpha})` : `rgba(255,244,218,${alpha})`;
      const x = random() * size;
      const y = random() * size;
      if (direction === 'wood') {
        context.fillRect(x, y, .26 + random() * 1.9, 18 + random() * 80);
      } else {
        const width = 1 + random() * (direction === 'grass' ? 12 : 4);
        context.fillRect(x, y, width, width * .62);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeats, repeats);
    texture.anisotropy = 4;
    return texture;
  }

  return {
    grass: paint('#a0a58a', 'grass', 49),
    stone: paint('#e0dcd2', 'stone'),
    wood: paint('#e2d4c2', 'wood'),
  };
}

function makeEnvironment(scene, maps) {
  scene.background = new THREE.Color(0xb4c9d6);
  scene.fog = new THREE.FogExp2(0xb5c4ba, .004);
  const hemisphere = new THREE.HemisphereLight(0xe6eff9, 0xaaa084, 1.40);
  const sun = new THREE.DirectionalLight(0xffe6c6, 2.45);
  sun.position.set(-22, 32, 19);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -29;
  sun.shadow.camera.right = 29;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 92;
  sun.shadow.normalBias = .025;
  sun.shadow.bias = -.00012;
  sun.shadow.radius = 2.4;
  scene.add(hemisphere, sun);

  const grass = new THREE.MeshStandardMaterial({ color: 0x718051, map: maps.grass, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(57, 64), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.075;
  ground.receiveShadow = true;
  scene.add(ground);
  return sun;
}

function makeHotel(scene, maps) {
  const building = new THREE.Group();
  scene.add(building);
  const surface = (color, roughness = .9) => new THREE.MeshStandardMaterial({ color, roughness });
  const stone = surface(0xc6b9a6);
  stone.map = maps.stone;
  const white = surface(0xe2e1d8);
  white.map = maps.stone;
  const frame = surface(0x4c5049, .56);
  const slate = surface(0x444c4e, .82);
  const soffit = surface(0x6a665b);
  const slab = surface(0x96948b);
  const recess = surface(0x71624f);
  const interior = new THREE.MeshStandardMaterial({ color: 0x544e42, emissive: 0xc98d4c, emissiveIntensity: .08 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x899ca1, metalness: .69, roughness: .24, opacity: .78, transparent: true });
  const blinds = surface(0xb4a38c);
  const wood = surface(0xad7542);
  const fins = [surface(0xbcbeb4), surface(0xd9d8c8), surface(0xa6a89e)];
  const grain = [0xac7449, 0xb17d52, 0xb78256, 0xa8734c, 0xb38050, 0xb07d4f].map(color => {
    const material = surface(color, .78);
    material.map = maps.wood;
    return material;
  });
  const paving = [0x95948c, 0x9a9890, 0x9d9a91, 0xa19e96].map(color => {
    const material = surface(color);
    material.map = maps.stone;
    return material;
  });
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const batches = new Map();
  const targets = [];
  const blockers = [];
  const matrix = new THREE.Matrix4();

  function box(parent, width, height, depth, x, y, z, material, { block = false, rotation = 0 } = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.rotation.z = rotation;
    parent.add(mesh);
    mesh.castShadow = block;
    mesh.receiveShadow = true;
    if (block) {
      blockers.push(mesh);
    } else {
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push(mesh);
    }
    return mesh;
  }

  function facade(parent, x, z, rotation) {
    const face = new THREE.Group();
    face.position.set(x, 0, z);
    face.rotation.y = rotation;
    parent.add(face);
    return face;
  }

  function windowAt(face, x, y, width, height, { pale = true, entrance = false, index = 0 } = {}) {
    if (pale) box(face, width + .34, height + .33, .10, x, y, .112, white);
    box(face, width + .04, height + .04, .08, x, y, .173, frame);
    box(face, width - .075, height - .08, .02, x, y, .219, interior);
    box(face, width * .23, height - .08, .023, x - width * .36, y, .235, blinds);
    box(face, width - .073, height - .08, .014, x, y, .25, glass);
    box(face, .038, height - .06, .016, x + width * (index % 2 ? .14 : -.03), y, .267, frame);
    box(face, width + .26, .075, .19, x, y - height / 2 - .10, .183, slab);
    if (!entrance) {
      const target = new THREE.Mesh(geometry, frame);
      target.scale.set(width + .30, height + .25, .02);
      target.position.set(x, y, .31);
      target.visible = false;
      face.add(target);
      targets.push(target);
    }
  }

  function longRoof(parent, span, depth, height, rise = .48) {
    const sheet = box(parent, span, .20, depth, 0, height, 0, slate, {
      block: true, rotation: Math.atan2(-rise, span),
    });
    box(parent, span - .13, .11, depth - .16, 0, height - .145, 0, soffit, { rotation: sheet.rotation.z });
    for (let x = -span / 2 + .38; x <= span / 2 - .12; x += .68) {
      box(parent, .025, .022, depth - .05, x, height - x * rise / span + .108, 0, soffit);
    }
  }

  const width = 21.2;
  const depth = 9.2;
  const plinth = 2.45;
  const woodTop = 7.15;
  const roofY = 10.48;
  const mainRoofRise = 1.22;

  box(building, width - .43, plinth, depth - .61, 0, plinth / 2, 0, stone, { block: true });
  box(building, width, woodTop - plinth, depth, 0, (woodTop + plinth) / 2, 0, wood, { block: true });
  box(building, width - .14, roofY - woodTop, depth - .14, 0, (roofY + woodTop) / 2, 0, recess, { block: true });
  longRoof(building, width + 1.52, depth + 1.86, roofY + .17, mainRoofRise);

  const faces = [
    { face: facade(building, 0, depth / 2, 0), span: width, front: true },
    { face: facade(building, -width / 2, 0, -Math.PI / 2), span: depth, end: true },
    { face: facade(building, 0, -depth / 2, Math.PI), span: width },
    { face: facade(building, width / 2, 0, Math.PI / 2), span: depth },
  ];
  for (const { face, span, front, end } of faces) {
    const count = Math.floor(span / .14);
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * span / count;
      box(face, .126, woodTop - plinth, .055, x, (woodTop + plinth) / 2, .031, grain[(i * 13 + Math.floor(i / 4)) % grain.length]);
    }

    const bays = span === width ? [-8.65, -5.9, -3.2, -.55, 2.1, 4.75, 7.4, 9.25] : [-3.1, -.15, 2.85];
    for (const [index, x] of bays.entries()) {
      if (front || end) {
        box(face, .36, plinth - .11, .53, x - .9, plinth / 2, .13, stone, { block: true });
        windowAt(face, x + .24, 1.04, index % 3 === 0 ? 1.52 : 1.26, 1.98, { pale: false, entrance: true, index });
      } else {
        windowAt(face, x, 1.35, 1.23, 1.35, { entrance: true, index });
      }
      const corner = (front && index === 0) || (end && index === 2);
      for (const y of [3.66, 5.86]) {
        if (corner) {
          const padX = front ? x - .33 : x + .47;
          box(face, front ? 3.2 : 2.8, 1.63, .075, padX, y, .070, white);
        }
        windowAt(face, x, y, corner ? 1.91 : 1.25, 1.37, { index });
      }
      windowAt(face, x, 8.53, corner ? 2.05 : 1.59, 1.66, { pale: false, index });
    }

    if (end) {
      for (const y of [3.66, 5.86]) {
        box(face, 2.45, 1.56, .055, -1.93, y, .118, recess);
        box(face, 2.55, .13, .73, -1.93, y - .78, .35, wood);
        box(face, 2.46, .43, .052, -1.93, y - .56, .68, glass);
        box(face, 2.52, .058, .085, -1.93, y - .32, .68, frame);
      }
    }

    const slats = Math.floor(span / .325);
    for (let i = 0; i < slats; i++) {
      const x = (i - (slats - 1) / 2) * span / slats;
      const slope = mainRoofRise / (width + 1.52);
      const roofOffset = span === width ? (front ? -x : x) * slope : (end ? 1 : -1) * width * slope / 2;
      const top = roofY + roofOffset;
      box(face, .085, top - woodTop, .22, x, (top + woodTop) / 2, .133, fins[i % fins.length]);
    }
  }

  const annex = new THREE.Group();
  annex.position.set(14.95, 0, 1.25);
  building.add(annex);
  const annexWidth = 9.1;
  const annexDepth = 5.8;
  const annexTop = 4.85;
  box(annex, annexWidth, 2.14, annexDepth, 0, 1.07, 0, stone, { block: true });
  box(annex, annexWidth, annexTop - 2.14, annexDepth, 0, (annexTop + 2.14) / 2, 0, wood, { block: true });
  longRoof(annex, annexWidth + .57, annexDepth + .72, annexTop + .21);
  for (const [face, span] of [
    [facade(annex, 0, annexDepth / 2, 0), annexWidth],
    [facade(annex, 0, -annexDepth / 2, Math.PI), annexWidth],
    [facade(annex, annexWidth / 2, 0, Math.PI / 2), annexDepth],
  ]) {
    const count = Math.floor(span / 1.28);
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * span / count;
      windowAt(face, x, 3.47, .77, 1.65, { pale: false, index: i });
      windowAt(face, x, 1.06, .84, 1.82, { pale: false, entrance: true, index: i });
    }
    for (let x = -span / 2 + .2; x < span / 2; x += .35) {
      box(face, .075, 2.55, .20, x, 3.59, .119, fins[1]);
    }
  }

  const tower = new THREE.Group();
  tower.position.set(-9.7, 0, -3.9);
  building.add(tower);
  box(tower, 4.0, 8.6, 4.5, 0, 4.3, 0, white, { block: true });
  longRoof(tower, 4.5, 5, 8.76);
  const towerSide = facade(tower, -2, 0, -Math.PI / 2);
  for (const x of [-1.4, 0, 1.4]) {
    for (const y of [3.5, 5.53, 7.48]) windowAt(towerSide, x, y, .48, 1.11, { pale: false });
  }
  for (let index = 0; index < 7; index++) {
    box(building, 2.25, .17 * (index + 1), .49, -12.35, .085 * (index + 1), 4.2 - index * .43, stone);
  }

  box(building, 35, .09, 17.4, 1.05, -.018, 2, slab);
  for (let row = 0; row < 17; row++) {
    for (let col = 0; col < 38; col++) {
      const x = -16.7 + col * .9 + (row % 2) * .23;
      const z = 2.8 + row * .43;
      if (row > 4 && col > 20 && col < 27 && row < 15) continue;
      box(building, .874, .035, .407, x, .03, z, paving[(row * 17 + col * 7) % paving.length]);
    }
  }
  box(building, 5.5, .057, 4.45, 4.76, .07, 7.11, surface(0x627947));
  box(building, 51, .035, 5.0, 0, -.024, 13.5, surface(0x585956));

  building.updateMatrixWorld(true);
  for (const [material, meshes] of batches) {
    const batch = new THREE.InstancedMesh(geometry, material, meshes.length);
    batch.receiveShadow = true;
    batch.castShadow = fins.includes(material);
    meshes.forEach((mesh, index) => {
      matrix.copy(mesh.matrixWorld);
      batch.setMatrixAt(index, matrix);
      mesh.removeFromParent();
    });
    building.add(batch);
  }
  return { targets, blockers };
}

export function mountHotel(container, { onSelect = () => {}, onEnterProgress = () => {} } = {}) {
  const events = { select: onSelect, progress: onEnterProgress };
  let renderer;
  const canvas = document.createElement('canvas');
  const webgl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!webgl) return makeFallback(container, events);
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context: webgl, antialias: true });
  } catch {
    return makeFallback(container, events);
  }

  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  canvas.className = 'hotel-exterior-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'A hotel forgatható 3D modellje. A nyílgombokkal forgatható, Enterrel beléphetsz a mintaszobába.');
  container.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const maps = makeSurfaceMaps();
  const sun = makeEnvironment(scene, maps);
  const { targets, blockers } = makeHotel(scene, maps);
  let disposed = false;
  const valley = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}media/hotel-valley.webp`, texture => {
    if (disposed) return;
    scene.background = texture;
    scene.environment = texture;
    scene.backgroundRotation.y = -.8;
    scene.environmentRotation.y = -.8;
    scene.environmentIntensity = .65;
    environmentReady();
  }, undefined, environmentReady);
  valley.mapping = THREE.EquirectangularReflectionMapping;
  valley.colorSpace = THREE.SRGBColorSpace;
  const pickables = [...targets, ...blockers];
  const windows = new Set(targets);
  const outlineGeometry = new THREE.EdgesGeometry(targets[0].geometry);
  const outline = new THREE.LineSegments(outlineGeometry, new THREE.LineBasicMaterial({ color: 0xffe6a8 }));
  outline.matrixAutoUpdate = false;
  outline.visible = false;
  outline.renderOrder = 2;
  scene.add(outline);
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const camera = new THREE.PerspectiveCamera(38, 1, .05, 290);
  const focus = new THREE.Vector3(1.7, 5.1, -.1);
  const cameraOffset = new THREE.Spherical(37, START_POLAR_ANGLE, START_ANGLE);
  const desired = cameraOffset.clone();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let zoomFactor = 1;
  let distance = 37;
  let frame = 0;
  let lastFrame = 0;
  let flight = null;
  let hovered = null;
  const targetPoint = new THREE.Vector3();
  const targetRotation = new THREE.Quaternion();
  const normal = new THREE.Vector3();
  const vector = new THREE.Vector3();
  const look = new THREE.Vector3();

  function environmentReady() {
    if (disposed) return;
    canvas.dataset.environment = 'ready';
    requestRender();
  }

  function requestRender() {
    if (!frame) frame = window.requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    const elapsed = lastFrame ? now - lastFrame : 16;
    lastFrame = now;
    if (flight) {
      const t = Math.min((now - flight.start) / ENTRY_DURATION, 1);
      const ease = entryEase(t);
      flight.path.getPoint(ease, camera.position);
      look.copy(flight.look).lerp(flight.center, entryEase(Math.min(t / .52, 1)));
      camera.lookAt(look);
      renderer.render(scene, camera);
      events.progress(t);
      if (t < 1) requestRender();
      else events.select();
      return;
    }
    const smooth = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 46);
    cameraOffset.theta = THREE.MathUtils.lerp(cameraOffset.theta, desired.theta, smooth);
    cameraOffset.phi = THREE.MathUtils.lerp(cameraOffset.phi, desired.phi, smooth);
    cameraOffset.radius = THREE.MathUtils.lerp(cameraOffset.radius, desired.radius, smooth);
    camera.position.setFromSpherical(cameraOffset).add(focus);
    camera.lookAt(focus);
    renderer.render(scene, camera);
    if (
      Math.abs(desired.theta - cameraOffset.theta) > 0.0001 ||
      Math.abs(desired.phi - cameraOffset.phi) > 0.0001 ||
      Math.abs(desired.radius - cameraOffset.radius) > 0.004
    ) requestRender();
    else lastFrame = 0;
  }

  function showWindow(target) {
    if (target === hovered) return;
    hovered = target;
    outline.visible = Boolean(target);
    if (target) {
      outline.matrix.copy(target.matrixWorld);
      outline.matrixWorldNeedsUpdate = true;
    }
    requestRender();
  }

  function hitWindow(event) {
    if (flight) return null;
    const bounds = canvas.getBoundingClientRect();
    mouse.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    const [hit] = raycaster.intersectObjects(pickables, false);
    const target = windows.has(hit?.object) ? hit.object : null;
    showWindow(target);
    return target;
  }

  function centeredWindow() {
    let choice = null;
    let closest = Infinity;
    for (const target of targets) {
      target.getWorldPosition(targetPoint);
      target.getWorldQuaternion(targetRotation);
      normal.set(0, 0, 1).applyQuaternion(targetRotation);
      vector.copy(camera.position).sub(targetPoint);
      if (vector.dot(normal) <= 0) continue;
      const projected = targetPoint.clone().project(camera);
      if (Math.abs(projected.x) > .84 || Math.abs(projected.y) > .76) continue;
      const score = projected.x ** 2 + projected.y ** 2;
      if (score >= closest) continue;
      raycaster.set(camera.position, vector.negate().normalize());
      if (raycaster.intersectObjects(pickables, false)[0]?.object !== target) continue;
      choice = target;
      closest = score;
    }
    return choice;
  }

  function enter(target) {
    if (flight) return;
    if (reducedMotion.matches) {
      events.select();
      return;
    }
    target = target?.isMesh ? target : centeredWindow();
    if (!target) {
      events.select();
      return;
    }
    const point = target.getWorldPosition(new THREE.Vector3());
    const outward = new THREE.Vector3(0, 0, 1).applyQuaternion(target.getWorldQuaternion(targetRotation));
    const approach = point.clone().addScaledVector(outward, 8);
    approach.y += .76;
    const near = point.clone().addScaledVector(outward, 3.2);
    const end = point.clone().addScaledVector(outward, -.18);
    flight = {
      start: performance.now(),
      look: focus.clone(),
      center: point.clone().addScaledVector(outward, -.75),
      path: new THREE.CubicBezierCurve3(camera.position.clone(), approach, near, end),
    };
    showWindow(null);
    canvas.style.cursor = 'default';
    events.progress(0);
    requestRender();
  }

  function resize() {
    const { clientWidth, clientHeight } = container;
    if (clientWidth === 0 || clientHeight === 0) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    distance = Math.max(38.5, 43 / camera.aspect);
    desired.radius = distance / zoomFactor;
    cameraOffset.radius = desired.radius;
    renderer.setSize(clientWidth, clientHeight, false);
    requestRender();
  }

  const actions = {
    select: enter,
    orbit(delta, elevation = 0) {
      if (flight) return;
      showWindow(null);
      desired.theta += THREE.MathUtils.degToRad(delta);
      desired.phi = THREE.MathUtils.clamp(desired.phi - THREE.MathUtils.degToRad(elevation), .91, 1.66);
      requestRender();
    },
    zoom(delta) {
      if (flight) return;
      zoomFactor = THREE.MathUtils.clamp(zoomFactor + delta, MIN_ZOOM, MAX_ZOOM);
      desired.radius = distance / zoomFactor;
      requestRender();
    },
    reset() {
      if (flight) return;
      showWindow(null);
      desired.theta += Math.atan2(Math.sin(START_ANGLE - desired.theta), Math.cos(START_ANGLE - desired.theta));
      desired.phi = START_POLAR_ANGLE;
      zoomFactor = 1;
      desired.radius = distance;
      requestRender();
    },
  };
  const disconnect = attachControls(canvas, actions, hitWindow);
  const clearHover = () => showWindow(null);
  canvas.addEventListener('pointerleave', clearHover);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  return {
    enter,
    rotate: actions.orbit,
    zoom: actions.zoom,
    reset: actions.reset,
    destroy() {
      disposed = true;
      valley.dispose();
      sun.shadow.dispose();
      Object.values(maps).forEach(texture => texture.dispose());
      window.cancelAnimationFrame(frame);
      disconnect();
      canvas.removeEventListener('pointerleave', clearHover);
      observer.disconnect();
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(object => {
        if (!object.isMesh && !object.isLineSegments) return;
        geometries.add(object.geometry);
        materials.add(object.material);
        if (object.isInstancedMesh) object.dispose();
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
