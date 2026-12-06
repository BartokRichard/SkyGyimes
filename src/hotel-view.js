import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const START_DEGREES = 24;
const START_POLAR_ANGLE = 1.16;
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

function makeGrassTexture() {
  let seed = 829;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.fillStyle = '#a0a58a';
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < 3300; i++) {
    const alpha = .02 + random() * .14;
    context.fillStyle = random() > .56 ? `rgba(20,12,5,${alpha})` : `rgba(255,244,218,${alpha})`;
    const x = random() * size;
    const y = random() * size;
    const width = 1 + random() * 12;
    context.fillRect(x, y, width, width * .62);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(49, 49);
  texture.anisotropy = 4;
  return texture;
}

function makeEnvironment(scene, grassTexture) {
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

  const grass = new THREE.MeshStandardMaterial({
    color: 0x778451,
    map: grassTexture,
    roughness: 1,
    transparent: true,
    depthWrite: false,
  });
  // Blend the near terrain into the valley image rather than showing the edge of the disc.
  grass.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 groundPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n groundPoint = position.xy;',
    );
    shader.fragmentShader = 'varying vec2 groundPoint;\n' + shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n gl_FragColor.a *= 1.0 - smoothstep(25.0, 56.0, length(groundPoint));',
    );
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(57, 64), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.075;
  ground.receiveShadow = true;
  scene.add(ground);
  return sun;
}

const ATLAS_WIDTH = 2048;
const ATLAS_HEIGHT = 1704;
// Rectified facade and surface photographs, all packed into one texture.
const regions = {
  terrace: [0, 846, 714, 422],
  longWood: [0, 0, 1424, 344],
  endWood: [1432, 0, 608, 344],
  longFins: [0, 352, 1424, 282],
  endFins: [1432, 352, 608, 282],
  longLobby: [0, 642, 1424, 196],
  endLobby: [1432, 642, 608, 196],
  paving: [1162, 846, 428, 422],
  road: [1598, 846, 442, 422],
  lawn: [0, 1276, 714, 424],
  zinc: [1162, 1276, 428, 424],
};

function makeHotel(scene, atlas) {
  const building = new THREE.Group();
  scene.add(building);
  const photo = new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false });
  const tile = new THREE.MeshStandardMaterial({ map: atlas, bumpMap: atlas, bumpScale: .024, color: 0xdcd4c4, roughness: .92, envMapIntensity: .16 });
  const material = (color, roughness = .87) => new THREE.MeshStandardMaterial({ color, roughness });
  const recess = material(0x584637);
  const frame = material(0x4d483e);
  const underside = material(0x57534c, .73);
  const zinc = material(0x55595a, .55);
  const zincSeam = material(0x67696a, .6);
  const finSide = material(0xa6a198, .58);
  const railing = new THREE.MeshPhysicalMaterial({
    color: 0x929e9f,
    transparent: true,
    opacity: .21,
    roughness: .25,
    metalness: .34,
    envMapIntensity: .65,
    depthWrite: false,
  });
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const targets = [];
  const blockers = [];
  const meshes = new Map();
  const panels = new Map();

  function facade(parent, x, z, rotation) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    parent.add(group);
    return group;
  }

  function box(parent, width, height, depth, x, y, z, surface, { block = false, slope = 0, cast = false } = {}) {
    const mesh = new THREE.Mesh(cube, surface);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.rotation.z = slope;
    parent.add(mesh);
    if (block) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      blockers.push(mesh);
    } else {
      const key = surface.uuid + String(cast);
      if (!meshes.has(key)) meshes.set(key, { surface, cast, objects: [] });
      meshes.get(key).objects.push(mesh);
    }
    return mesh;
  }

  function quad(parent, zone, corners, coords = [[0, 0], [1, 0], [1, 1], [0, 1]], surface = photo) {
    const [x, y, w, h] = regions[zone];
    const geometry = new THREE.BufferGeometry();
    const uvs = coords.flatMap(([u, v]) => [
      (x + .5 + u * (w - 1)) / ATLAS_WIDTH,
      1 - (y + .5 + v * (h - 1)) / ATLAS_HEIGHT,
    ]);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex([0, 2, 1, 0, 3, 2]);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.receiveShadow = surface === tile;
    parent.add(mesh);
    if (!panels.has(surface)) panels.set(surface, []);
    panels.get(surface).push(mesh);
    return mesh;
  }

  function band(parent, zone, width, topLeft, topRight, bottom, openings = []) {
    const point = (u, v, z = 0) => {
      const top = THREE.MathUtils.lerp(topLeft, topRight, u);
      return [(u - .5) * width, THREE.MathUtils.lerp(top, bottom, v), z];
    };
    function patch(left, top, right, base, inset = 0) {
      if (right <= left || base <= top) return;
      const coords = [[left, top], [right, top], [right, base], [left, base]];
      quad(parent, zone, coords.map(([u, v]) => point(u, v, inset)), coords);
    }

    // Split the photographed panel around each opening so a rotation reveals its jambs.
    const rows = Map.groupBy(openings, opening => opening.top);
    let nextRow = 0;
    for (const [top, row] of [...rows.entries()].sort(([a], [b]) => a - b)) {
      const base = row[0].base;
      patch(0, nextRow, 1, top);
      let nextWindow = 0;
      for (const { left, right, depth, balcony } of row) {
        patch(nextWindow, top, left, base);
        patch(left, top, right, base, -depth);
        const midX = (left + right) / 2;
        const upper = point(midX, top)[1];
        const lower = point(midX, base)[1];
        const spanX = (right - left) * width;
        const y = (upper + lower) / 2;
        const x = point(midX, top)[0];
        const height = upper - lower;
        for (const side of [-1, 1]) {
          box(parent, .025, height, depth, x + side * spanX / 2, y, -depth / 2, recess);
          box(parent, spanX, .025, depth, x, y + side * height / 2, -depth / 2, recess);
        }
        if (balcony) {
          box(parent, spanX + .02, .036, .11, x, lower + height * .38, .011, frame);
          box(parent, spanX, height * .36, .02, x, lower + height * .18, .018, railing);
        }
        addTarget(parent, x, y, spanX, height);
        nextWindow = right;
      }
      patch(nextWindow, top, 1, base);
      nextRow = base;
    }
    patch(0, nextRow, 1, 1);
  }

  function addTarget(parent, x, y, width, height) {
    const target = new THREE.Mesh(cube, frame);
    target.scale.set(width + .08, height + .09, .022);
    target.position.set(x, y, .085);
    target.visible = false;
    parent.add(target);
    targets.push(target);
  }

  function glazedPanes(parent, width, topLeft, topRight, bottom, panes) {
    for (const [left, top, right, base] of panes) {
      const u = (left + right) / 2;
      const height = THREE.MathUtils.lerp(topLeft, topRight, u) - bottom;
      addTarget(parent, (u - .5) * width, bottom + (1 - (top + base) / 2) * height,
        (right - left) * width, (base - top) * height);
    }
  }

  function roof(parent, width, depth, height, rise = .32) {
    const slope = Math.atan2(-rise, width);
    box(parent, width, .15, depth, 0, height, 0, zinc, { block: true, slope });
    box(parent, width - .075, .14, depth - .055, 0, height - .14, 0, underside, { slope, cast: true });
    const zincHeight = x => height - x * rise / width + .105;
    quad(parent, 'zinc', [
      [-width / 2, zincHeight(-width / 2), -depth / 2],
      [width / 2, zincHeight(width / 2), -depth / 2],
      [width / 2, zincHeight(width / 2), depth / 2],
      [-width / 2, zincHeight(-width / 2), depth / 2],
    ], undefined, tile);
    for (let x = -width / 2 + .28; x < width / 2; x += .52) {
      box(parent, .023, .026, depth, x, height - x * rise / width + .085, 0, zincSeam);
      box(parent, .018, .022, depth - .035, x, height - x * rise / width - .214, 0, zincSeam);
    }
  }

  const width = 21.2;
  const depth = 9.2;
  const groundHeight = 2.45;
  const upperFloor = 7.23;
  const roofNear = 10.79;
  const roofFar = 10.15;
  box(building, width - 1.21, upperFloor - .15, depth - 1.21, 0, (upperFloor - .15) / 2, 0, recess, { block: true });
  const pavilion = new THREE.Group();
  pavilion.position.x = -3.7;
  building.add(pavilion);
  roof(pavilion, 14.8, depth + .7, (roofNear + roofFar) / 2 + .17, .18);

  const longBays = [
    [.05, .16], [.23, .29], [.38, .46], [.56, .63], [.72, .77], [.86, .93],
  ];
  const endBays = [[.053, .455, true], [.666, .918]];
  const guestRows = [[.105, .418], [.55, .879]];
  for (const [face, span, long, near, mirrored] of [
    [facade(building, 0, depth / 2, 0), width, true, true, false],
    [facade(building, -width / 2, 0, -Math.PI / 2), depth, false, true, false],
    [facade(building, 0, -depth / 2, Math.PI), width, true, false, true],
    [facade(building, width / 2, 0, Math.PI / 2), depth, false, false, false],
  ]) {
    const rightEdge = long ? (mirrored ? roofNear : roofFar) : near ? roofNear : roofFar;
    const leftEdge = long ? (mirrored ? roofFar : roofNear) : rightEdge;
    const prefix = long ? 'long' : 'end';
    band(face, prefix + 'Wood', span, upperFloor, upperFloor, groundHeight);
    glazedPanes(face, span, upperFloor, upperFloor, groundHeight,
      guestRows.flatMap(([top, base]) => (long ? longBays : endBays).map(([left, right]) => [left, top, right, base])));
    if (long) {
      const upperFace = facade(face, mirrored ? 3.7 : -3.7, 0, 0);
      band(upperFace, 'longFins', 13.8, roofNear, roofFar, upperFloor);
    } else if (near) {
      band(face, 'endFins', span, leftEdge, rightEdge, upperFloor);
    }
    const lobby = facade(face, 0, -.01, 0);
    band(lobby, prefix + 'Lobby', span, groundHeight, groundHeight, 0);
    const lobbyBays = long
      ? [[.042, .13], [.221, .274], [.328, .389], [.448, .494], [.547, .610], [.66, .712], [.949, .995]]
      : [[.22, .48], [.71, .92]];
    glazedPanes(lobby, span, groundHeight, groundHeight, 0, lobbyBays.map(([left, right]) => [left, .21, right, .93]));
    if (!long && near) {
      glazedPanes(face, span, leftEdge, rightEdge, upperFloor, [[.30, .52, .51, .84], [.79, .29, .878, .82]]);
    }
    const slats = long ? 38 : near ? 21 : 0;
    for (let i = 0; i < slats; i++) {
      const u = (i + .5) / slats;
      const top = THREE.MathUtils.lerp(leftEdge, rightEdge, u);
      box(face, .031, top - upperFloor, .105, (u - .5) * (long ? 13.8 : span) + (long ? (mirrored ? 3.7 : -3.7) : 0), (top + upperFloor) / 2, -.013, finSide, { cast: true });
    }
  }

  const concrete = material(0xd7ccba);
  const deck = material(0xc5b49b);
  const rippleCanvas = document.createElement('canvas');
  rippleCanvas.width = rippleCanvas.height = 256;
  const rippleContext = rippleCanvas.getContext('2d');
  const ripples = rippleContext.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      ripples.data[i] = 128 + 40 * Math.sin(x * .18 + Math.sin(y * .11) * 2);
      ripples.data[i + 1] = 128 + 40 * Math.cos(y * .21 + Math.cos(x * .13) * 2);
      ripples.data[i + 2] = 242;
      ripples.data[i + 3] = 255;
    }
  }
  rippleContext.putImageData(ripples, 0, 0);
  const rippleTexture = new THREE.CanvasTexture(rippleCanvas);
  rippleTexture.wrapS = rippleTexture.wrapT = THREE.RepeatWrapping;
  rippleTexture.repeat.set(3, 3);
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x149eaf, roughness: .09, metalness: .28,
    normalMap: rippleTexture, normalScale: new THREE.Vector2(.32, .32),
    transparent: true, opacity: .88, clearcoat: 1,
  });
  box(building, 7.1, .18, 9.2, 7.0, upperFloor, 0, deck, { cast: true });
  quad(building, 'terrace', [[3.45, upperFloor + .1, -4.6], [10.55, upperFloor + .1, -4.6], [10.55, upperFloor + .1, 4.6], [3.45, upperFloor + .1, 4.6]]);
  const glazed = new THREE.MeshPhysicalMaterial({color: 0x76908a, roughness: .13, metalness: .3, transparent: true, opacity: .8});
  box(building, 6.8, 2.8, .10, 7.0, upperFloor + 1.4, -4.2, glazed);
  box(building, 7.3, .16, 1.7, 7.0, upperFloor + 2.9, -3.55, zinc);
  for (let x = 3.5; x < 10.6; x += 1.1) box(building, .08, 2.8, .15, x, upperFloor + 1.4, -4.1, finSide, {cast:true});
  // Recessed swimming basin with a separate shallow section.
  box(building, 4.5, .15, 5.3, 7.15, upperFloor + .1, .8, concrete);
  box(building, 4.05, .06, 4.85, 7.15, upperFloor + .19, .8, water);
  box(building, 1.05, .05, 2.25, 8.58, upperFloor + .23, .0, water);
  for (let z = -1.2; z < 1.2; z += .25) {
    box(building, .028, .52, .028, 8.0, upperFloor + .44, z, frame);
  }
  box(building, .035, .035, 2.5, 8.0, upperFloor + .7, 0, frame);
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.04, .48, 64), concrete);
  tub.position.set(8.7, upperFloor + .31, -3.0);
  building.add(tub);
  const tubWater = new THREE.Mesh(new THREE.CircleGeometry(.84, 64), water);
  tubWater.rotation.x = -Math.PI / 2;
  tubWater.position.set(8.7, upperFloor + .56, -3.0);
  building.add(tubWater);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.92, .12, 12, 64), concrete);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(8.7, upperFloor + .56, -3);
  building.add(rim);
  for (const z of [-3.6, -1.5, .6, 2.7]) {
    const chair = box(building, .72, .12, 1.65, 4.4, upperFloor + .38, z, concrete, {cast: true});
    chair.rotation.x = -.09;
  }
  for (const z of [-4.5, 4.5]) {
    box(building, 7.1, 1.0, .035, 7.0, upperFloor + .67, z, railing);
    box(building, 7.1, .04, .04, 7.0, upperFloor + 1.2, z, frame);
  }
  box(building, .035, 1.0, 9.0, 10.55, upperFloor + .67, 0, railing);
  for (let z = -4.5; z <= 4.5; z += 1.5) {
    box(building, .04, 1.2, .04, 10.55, upperFloor + .6, z, frame);
  }

  function floor(zone, left, right, front, rear, y) {
    quad(building, zone, [[left, y, rear], [right, y, rear], [right, y, front], [left, y, front]], undefined, tile);
  }
  box(building, 37, .12, 21, .5, -.029, 2.2, concrete);
  for (let x = -18; x < 19; x += 2.4) {
    for (let z = -8.1; z < 12.5; z += 2.4) floor('paving', x, x + 2.4, z + 2.4, z, .034);
  }
  for (const [x, z, w, d] of [[5.9, 8.15, 5.3, 3.8], [-12.5, 9.7, 4.6, 1.62], [1.5, 11.45, 7.2, 1.0]]) {
    box(building, w + .22, .095, d + .22, x, .052, z, concrete);
    floor('lawn', x - w / 2, x + w / 2, z + d / 2, z - d / 2, .106);
  }
  for (let x = -39; x < 39; x += 4.8) floor('road', x, x + 4.8, 19.5, 13.45, .012);

  building.updateMatrixWorld(true);
  for (const [surface, pieces] of panels) {
    const geometries = pieces.map(mesh => {
      mesh.geometry.applyMatrix4(mesh.matrixWorld);
      mesh.removeFromParent();
      return mesh.geometry;
    });
    const merged = new THREE.Mesh(mergeGeometries(geometries), surface);
    merged.receiveShadow = surface === tile;
    building.add(merged);
    if (surface === photo) blockers.push(merged);
    geometries.forEach(geometry => geometry.dispose());
  }
  for (const {surface, cast, objects} of meshes.values()) {
    const batch = new THREE.InstancedMesh(cube, surface, objects.length);
    batch.receiveShadow = true;
    batch.castShadow = cast;
    objects.forEach((mesh, index) => {
      batch.setMatrixAt(index, mesh.matrixWorld);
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
  const grassTexture = makeGrassTexture();
  const sun = makeEnvironment(scene, grassTexture);
  let pendingMaps = 2;
  let disposed = false;
  let fallbackView;
  let queuedEntry = false;
  const atlas = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}media/hotel-overview-facades.webp`, environmentReady, undefined, showFallback);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const { targets, blockers } = makeHotel(scene, atlas);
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
  const camera = new THREE.PerspectiveCamera(40.5, 1, .05, 290);
  const focus = new THREE.Vector3(0, 5.2, 0);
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
    pendingMaps -= 1;
    requestRender();
  }

  function showFallback() {
    if (disposed) return;
    disposeModel();
    fallbackView = makeFallback(container, events);
    if (queuedEntry) fallbackView.enter();
  }

  function requestRender() {
    if (!disposed && pendingMaps === 0 && !frame) frame = window.requestAnimationFrame(render);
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
    canvas.dataset.environment = 'ready';
    if (queuedEntry) {
      queuedEntry = false;
      enter();
    }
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
    if (canvas.dataset.environment !== 'ready') {
      queuedEntry = true;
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
    distance = Math.max(33.7, 42 / camera.aspect);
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

  function disposeModel() {
    if (disposed) return;
    disposed = true;
    valley.dispose();
    atlas.dispose();
    sun.shadow.dispose();
    grassTexture.dispose();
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
  }

  return {
    enter: () => (fallbackView?.enter ?? enter)(),
    rotate: (...args) => (fallbackView?.rotate ?? actions.orbit)(...args),
    zoom: delta => (fallbackView?.zoom ?? actions.zoom)(delta),
    reset: () => (fallbackView?.reset ?? actions.reset)(),
    destroy() {
      fallbackView?.destroy();
      disposeModel();
    },
  };
}
