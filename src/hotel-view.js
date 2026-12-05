import * as THREE from 'three';

const START_DEGREES = -25;
const START_ANGLE = THREE.MathUtils.degToRad(START_DEGREES);
const MIN_ZOOM = 0.72;
const MAX_ZOOM = 1.65;

function attachControls(surface, actions, hitWindow) {
  const pointers = new Map();
  let moved = false;

  function down(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (pointers.size === 0) moved = false;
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
      if (moved) actions.orbit(-dx * 0.36, -dy * 0.18);
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function up(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    surface.style.cursor = 'grab';
    if (!moved && event.type === 'pointerup' && hitWindow(event)) actions.select();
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

  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key };
  for (const [type, listener] of Object.entries(listeners)) surface.addEventListener(type, listener);
  return () => {
    for (const [type, listener] of Object.entries(listeners)) surface.removeEventListener(type, listener);
  };
}

function makeFallback(container, actions) {
  const surface = document.createElement('div');
  surface.tabIndex = 0;
  surface.setAttribute('aria-label', 'Hotel, egyszerűsített külső nézet. A nyílgombokkal forgatható.');
  surface.style.cssText = 'position:relative;display:grid;place-items:center;width:100%;height:100%;min-height:220px;overflow:hidden;touch-action:none;cursor:grab;background:linear-gradient(180deg,#687986 0%,#384d5a 65%,#778186 66%,#39474c 100%)';
  const scene = document.createElement('div');
  scene.style.cssText = 'width:min(72%,540px);perspective:700px;transform-origin:50% 70%;transition:transform .2s ease;filter:drop-shadow(0 13px 15px #10181c99)';
  const roof = document.createElement('div');
  roof.style.cssText = 'height:clamp(34px,7vw,85px);background:#333c42;border-top:solid 3px #cbd5da;clip-path:polygon(5% 0,95% 0,100% 100%,0 100%)';
  const facade = document.createElement('div');
  facade.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:clamp(5px,1vw,12px);padding:5%;border-inline:solid 8px #70584a;border-bottom:solid 12px #616a6a;background:repeating-linear-gradient(180deg,#b38d70 0 6px,#927053 6px 8px)';

  for (let index = 0; index < 18; index += 1) {
    const windowButton = document.createElement('button');
    windowButton.type = 'button';
    windowButton.setAttribute('aria-label', `Mintaszoba megtekintése, ${index + 1}. ablak`);
    windowButton.style.cssText = 'aspect-ratio:5/6;min-width:0;padding:0;cursor:pointer;background:linear-gradient(90deg,transparent 46%,#735540 46% 54%,transparent 54%),linear-gradient(135deg,#d9bc86,#77533a);border:2px solid #483930;border-radius:1px;box-shadow:0 2px 0 #403b33';
    windowButton.addEventListener('pointerdown', event => event.stopPropagation());
    windowButton.addEventListener('click', actions.select);
    facade.append(windowButton);
  }
  scene.append(roof, facade);
  surface.append(scene);
  container.append(surface);

  let angle = START_DEGREES;
  let zoomFactor = 1;
  function update() {
    const visibleAngle = ((angle + 45) % 90 + 90) % 90 - 45;
    scene.style.transform = `rotateY(${visibleAngle}deg) scale(${zoomFactor})`;
    facade.style.gridTemplateColumns = `repeat(${Math.abs(Math.round(angle / 90)) % 2 ? 3 : 6},1fr)`;
    facade.style.maxWidth = Math.abs(Math.round(angle / 90)) % 2 ? '58%' : '';
    facade.style.marginInline = 'auto';
    const visibleCount = Math.abs(Math.round(angle / 90)) % 2 ? 9 : 18;
    [...facade.children].forEach((button, index) => { button.hidden = index >= visibleCount; });
    roof.style.width = Math.abs(Math.round(angle / 90)) % 2 ? '64%' : '';
    roof.style.marginInline = 'auto';
  }
  const fallbackActions = {
    select: actions.select,
    orbit(delta) {
      angle += delta;
      update();
      actions.interact('rotate');
    },
    zoom(delta) {
      zoomFactor = THREE.MathUtils.clamp(zoomFactor + delta, MIN_ZOOM, MAX_ZOOM);
      update();
      actions.interact('zoom');
    },
    reset() {
      angle = START_DEGREES;
      zoomFactor = 1;
      update();
      actions.interact('reset');
    },
  };
  const disconnect = attachControls(surface, fallbackActions, () => false);
  update();
  return {
    rotate: fallbackActions.orbit,
    zoom: fallbackActions.zoom,
    reset: fallbackActions.reset,
    destroy() {
      disconnect();
      surface.remove();
    },
  };
}

function makeEnvironment(scene) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(160, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 worldPoint;
        void main() { worldPoint = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 worldPoint;
        void main() {
          vec3 point = normalize(worldPoint);
          float height = smoothstep(-0.09, 0.73, point.y);
          vec3 sky = mix(vec3(0.55,0.61,0.62), vec3(0.14,0.22,0.29), height);
          sky += pow(max(dot(point, normalize(vec3(-0.65,0.18,0.7))),0.0),7.0) * vec3(0.15,0.075,0.034);
          gl_FragColor = vec4(sky, 1.0);
        }`,
    }),
  );
  scene.add(sky);
  scene.fog = new THREE.FogExp2(0x899aa3, 0.013);

  const hemisphere = new THREE.HemisphereLight(0xd2e5f4, 0x7d7770, 2.3);
  const key = new THREE.DirectionalLight(0xffdfb7, 2.8);
  key.position.set(-12, 20, 12);
  const back = new THREE.DirectionalLight(0xb7d8ed, 0.75);
  back.position.set(13, 11, -16);
  scene.add(hemisphere, key, back);

  let seed = 193;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xbec9cd, roughness: 0.98 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(125, 64), snowMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.07;
  scene.add(ground);

  for (let row = 0; row < 2; row += 1) {
    const positions = [];
    const indices = [];
    const segments = 94;
    const baseRadius = 56 + row * 28;
    for (let index = 0; index <= segments; index += 1) {
      const theta = index / segments * Math.PI * 2;
      const distance = baseRadius + 6 * Math.sin(theta * 9 + row);
      const height = 5 + row * 7 + 4.2 * Math.sin(theta * 4 + row) ** 2 + 5.2 * Math.sin(theta * 7 + row) ** 2 + random() * 1.5;
      const x = Math.cos(theta) * distance;
      const z = Math.sin(theta) * distance;
      positions.push(x, height, z, x * 0.67, -0.12, z * 0.67);
      if (index < segments) {
        const start = index * 2;
        indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ color: row ? 0x81949e : 0x677e83, roughness: 1, side: THREE.DoubleSide });
    scene.add(new THREE.Mesh(geometry, material));
  }

  const firGeometry = new THREE.ConeGeometry(1, 1, 7);
  const firMaterial = new THREE.MeshStandardMaterial({ color: 0x273b3b, roughness: 1 });
  const firSnowMaterial = new THREE.MeshStandardMaterial({ color: 0xadb9bb, roughness: 1 });
  const treeCount = 114;
  const firs = new THREE.InstancedMesh(firGeometry, firMaterial, treeCount * 3);
  const firSnow = new THREE.InstancedMesh(firGeometry, firSnowMaterial, treeCount * 3);
  const helper = new THREE.Object3D();
  for (let index = 0; index < treeCount; index += 1) {
    const distance = 24 + random() * 43;
    const theta = random() * 2 * Math.PI;
    const height = 1.9 + random() * 4.7;
    for (let level = 0; level < 3; level += 1) {
      const width = height * (0.25 - level * 0.05);
      helper.position.set(Math.cos(theta) * distance, height * (0.34 + level * 0.21), Math.sin(theta) * distance);
      helper.rotation.y = theta;
      helper.scale.set(width, height * 0.54, width);
      helper.updateMatrix();
      firs.setMatrixAt(index * 3 + level, helper.matrix);
      helper.position.y += height * 0.105;
      helper.scale.set(width * 0.66, height * 0.43, width * 0.66);
      helper.updateMatrix();
      firSnow.setMatrixAt(index * 3 + level, helper.matrix);
    }
  }
  scene.add(firs, firSnow);
}

function makeHotel(scene) {
  const building = new THREE.Group();
  scene.add(building);
  const materials = {};
  const materialDefinitions = {
    walls: [0xc2aa89, 0.86], siding: [0x89654c, 0.79], endwall: [0xaf9172, 0.81],
    beam: [0x453731, 0.85], trim: [0x6e5140, 0.73], concrete: [0x74706b, 0.94],
    stone: [0x545450, 0.93], lightStone: [0x79736b, 0.94], roof: [0x292f34, 0.79],
    seam: [0x353c3e, 0.68], snow: [0xd8dfe0, 0.94], blinds: [0x966d50, 0.82], door: [0x483a32, 0.75],
    paving: [0x83817a, 0.97], backboard: [0x3e3029, 0.9],
  };
  for (const [name, [color, roughness]] of Object.entries(materialDefinitions)) {
    materials[name] = new THREE.MeshStandardMaterial({ color, roughness });
  }
  const glass = new THREE.MeshStandardMaterial({ color: 0xbf9363, emissive: 0xe9a75b, emissiveIntensity: 0.52, roughness: 0.45 });
  const glassDim = new THREE.MeshStandardMaterial({ color: 0x707575, emissive: 0xa17851, emissiveIntensity: 0.22, roughness: 0.42 });
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const boxes = [];
  const targets = [];
  const blockers = [];

  function box(parent, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(boxGeometry, material);
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    boxes.push(mesh);
    return mesh;
  }

  function roofAt(parent, width, depth, base, rise) {
    const length = Math.hypot(depth / 2, rise);
    const angle = Math.atan2(rise, depth / 2);
    for (const direction of [-1, 1]) {
      const roofPanel = new THREE.Group();
      roofPanel.position.set(0, base + rise / 2, direction * depth / 4);
      roofPanel.rotation.x = direction * angle;
      parent.add(roofPanel);
      blockers.push(box(roofPanel, width, 0.18, length + 0.06, 0, 0, 0, materials.roof));
      box(roofPanel, width + 0.06, 0.18, 0.15, 0, -0.035, direction * length * 0.48, materials.beam);
      for (let index = 0; index < Math.round(width / 0.52); index += 1) {
        const x = -width / 2 + 0.24 + index * 0.52;
        box(roofPanel, 0.035, 0.035, length, x, 0.095, 0, materials.seam);
      }
      box(roofPanel, width * 0.92, 0.048, length * 0.28, 0, 0.11, direction * length * 0.35, materials.snow);
      for (let patch = 0; patch < 10; patch += 1) {
        const x = -width * 0.43 + patch * width * 0.095;
        const drift = length * (0.13 + 0.085 * (1 + Math.sin(patch * 2.1 + direction)));
        box(roofPanel, width * 0.055, 0.042, drift, x, 0.11, direction * (length * 0.28 - drift * 0.26), materials.snow);
      }
    }
    box(parent, width, 0.13, 0.16, 0, base + rise, 0, materials.roof);
    const gableCrossSection = new THREE.Shape();
    gableCrossSection.moveTo(-depth * 0.46, 0);
    gableCrossSection.lineTo(0, rise - 0.08);
    gableCrossSection.lineTo(depth * 0.46, 0);
    gableCrossSection.closePath();
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gableCrossSection, { depth: width - 0.7, bevelEnabled: false, steps: 1 }), materials.endwall);
    gable.rotation.y = Math.PI / 2;
    gable.position.set(-(width - 0.7) / 2, base, 0);
    parent.add(gable);
    blockers.push(gable);
  }

  function facadeAt(x, z, rotation) {
    const facade = new THREE.Group();
    facade.position.set(x, 0, z);
    facade.rotation.y = rotation;
    building.add(facade);
    return facade;
  }

  function windowAt(facade, x, y, width, height, index) {
    const frame = box(facade, width + 0.16, height + 0.14, 0.12, x, y, 0.045, materials.beam);
    box(facade, width - 0.12, height - 0.12, 0.025, x, y, 0.12, index % 5 === 3 ? glassDim : glass);
    box(facade, width * 0.13, height - 0.15, 0.02, x - width * 0.31, y, 0.138, materials.blinds);
    box(facade, width * 0.13, height - 0.15, 0.02, x + width * 0.31, y, 0.138, materials.blinds);
    box(facade, 0.038, height - 0.12, 0.028, x, y, 0.149, materials.trim);
    box(facade, width - 0.12, 0.035, 0.028, x, y + height * 0.13, 0.149, materials.trim);
    box(facade, width + 0.24, 0.09, 0.29, x, y - height / 2 - 0.06, 0.13, materials.lightStone);
    targets.push(frame);
  }

  const width = 17.5;
  const depth = 8.8;
  const wallTop = 6.95;
  blockers.push(box(building, width, wallTop, depth, 0, wallTop / 2, 0, materials.walls));
  box(building, width + 0.1, 0.7, depth + 0.1, 0, 0.35, 0, materials.stone);
  box(building, width + 0.12, 0.68, depth + 0.12, 0, 6.56, 0, materials.siding);
  roofAt(building, width + 1.12, depth + 1.15, wallTop, 2.7);
  for (const x of [-5.7, 4.6]) {
    box(building, 0.53, 1.5, 0.57, x, 8.88, -1.15, materials.stone);
    box(building, 0.68, 0.13, 0.71, x, 9.66, -1.15, materials.snow);
  }

  const front = facadeAt(0, depth / 2, 0);
  const rear = facadeAt(0, -depth / 2, Math.PI);
  const left = facadeAt(-width / 2, 0, -Math.PI / 2);
  const right = facadeAt(width / 2, 0, Math.PI / 2);

  for (const [face, span] of [[front, width], [rear, width], [left, depth], [right, depth]]) {
    for (const height of [0.72, 2.62, 4.61, 6.28, 6.89]) {
      box(face, span + 0.08, height > 6 ? 0.16 : 0.11, 0.2, 0, height, 0.07, materials.beam);
    }
    for (const x of [-span / 2 + 0.13, span / 2 - 0.13]) {
      box(face, 0.25, 6.12, 0.25, x, 3.8, 0.08, materials.beam);
    }
    for (let index = -Math.floor(span * 0.6); index < Math.floor(span * 0.6); index += 1) {
      box(face, 0.03, 0.52, 0.04, index * 0.8, 6.56, 0.081, materials.trim);
    }
    const across = span === width ? [-7.17, -4.81, -2.45, 0, 2.45, 4.81, 7.17] : [-2.72, 0, 2.72];
    for (const [row, y] of [1.71, 3.68, 5.43].entries()) {
      for (const [column, x] of across.entries()) {
        if (face === front && x === 0 && row === 0) continue;
        windowAt(face, x, y, row === 0 ? 1.08 : 1.18, row === 0 ? 1.25 : 1.38, row * 3 + column);
      }
    }
  }

  const gableRight = facadeAt(width / 2 + 0.23, 0, Math.PI / 2);
  const gableLeft = facadeAt(-width / 2 - 0.23, 0, -Math.PI / 2);
  for (const face of [gableLeft, gableRight]) {
    for (const x of [-1.25, 0, 1.25]) windowAt(face, x, x === 0 ? 8.3 : 7.9, 0.64, 0.83, x === 0 ? 1 : 3);
  }

  const crossRoof = new THREE.Group();
  crossRoof.rotation.y = Math.PI / 2;
  crossRoof.position.z = 3.2;
  building.add(crossRoof);
  roofAt(crossRoof, 5.2, 10.1, 6.87, 2.85);
  const frontGable = facadeAt(0, 5.46, 0);
  for (let index = -12; index <= 12; index += 1) {
    const x = index * 0.37;
    const height = 2.69 * (1 - Math.abs(x) / 4.65);
    box(frontGable, 0.025, height, 0.02, x, 6.87 + height / 2, 0.018, materials.trim);
  }
  for (const x of [-1.6, 0, 1.6]) windowAt(frontGable, x, x === 0 ? 8.29 : 7.83, 0.68, 0.85, x === 0 ? 1 : 3);

  for (const height of [2.78, 4.77]) {
    const span = 15.6;
    box(front, span, 0.21, 1.55, 0, height, 0.79, materials.trim);
    box(front, span + 0.07, 0.10, 0.14, 0, height + 0.81, 1.51, materials.trim);
    box(front, span, 0.09, 0.14, 0, height + 0.20, 1.51, materials.trim);
    for (let index = 0; index <= 66; index += 1) {
      const post = index % 11 === 0;
      const x = -span / 2 + index * span / 66;
      box(front, post ? 0.11 : 0.062, post ? 0.78 : 0.61, 0.105, x, height + 0.48, 1.51, materials.trim);
      if (post) box(front, 0.15, 0.13, 1.56, x, height - 0.12, 0.8, materials.beam);
    }
    for (const x of [-span / 2, span / 2]) {
      box(front, 0.12, 0.10, 1.4, x, height + 0.81, 0.83, materials.trim);
      for (let index = 0; index < 6; index += 1) {
        box(front, 0.086, 0.61, 0.07, x, height + 0.49, 0.19 + index * 0.245, materials.trim);
      }
    }
  }

  box(front, 1.52, 2.12, 0.16, 0, 1.37, 0.08, materials.door);
  box(front, 1.32, 0.47, 0.02, 0, 2.02, 0.172, glassDim);
  box(front, 1.72, 0.08, 0.4, 0, 0.34, 0.11, materials.lightStone);
  box(front, 2.7, 0.22, 1.32, 0, 0.14, 0.51, materials.concrete);
  box(front, 3.2, 0.13, 1.9, 0, 0.05, 0.85, materials.concrete);
  for (const x of [-1.23, 1.23]) {
    box(front, 0.14, 2.66, 0.14, x, 1.65, 1.3, materials.beam);
    box(front, 0.15, 0.28, 0.14, x * 0.66, 1.85, 0.12, glass);
  }
  box(front, 2.9, 0.19, 1.59, 0, 2.9, 0.69, materials.roof);
  box(front, 2.87, 0.04, 1.44, 0, 3.018, 0.73, materials.snow);

  const plaza = box(building, width + 2.4, 0.11, depth + 2.5, 0, -0.007, 0, materials.paving);
  plaza.rotation.y = -0.015;
  box(building, 3.2, 0.014, 17, 0, -0.01, 12, materials.paving);
  for (let index = 0; index < 9; index += 1) {
    const x = -8.2 + index * 2.06;
    box(building, 1.56, 0.028, 0.36 + index % 3 * 0.14, x, 0.049, 5.7, materials.snow);
    box(building, 1.57, 0.028, 0.42, x, 0.049, -5.6, materials.snow);
  }

  const pickables = new Set([...targets, ...blockers]);
  const decorative = Map.groupBy(boxes.filter(mesh => !pickables.has(mesh)), mesh => mesh.material);
  building.updateMatrixWorld(true);
  for (const [material, meshes] of decorative) {
    const batch = new THREE.InstancedMesh(boxGeometry, material, meshes.length);
    meshes.forEach((mesh, index) => {
      batch.setMatrixAt(index, mesh.matrixWorld);
      mesh.removeFromParent();
    });
    building.add(batch);
  }
  return { targets, blockers };
}

export function mountHotel(container, { onSelect = () => {}, onInteraction = () => {} } = {}) {
  const events = { select: () => onSelect(), interact: type => onInteraction(type) };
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
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'A hotel forgatható 3D modellje. A nyílgombokkal forgatható, Enterrel beléphetsz a mintaszobába.');
  container.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;

  const scene = new THREE.Scene();
  makeEnvironment(scene);
  const { targets, blockers } = makeHotel(scene);
  const pickables = [...targets, ...blockers];
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.15, 290);
  const focus = new THREE.Vector3(0, 4.0, 0);
  const cameraOffset = new THREE.Spherical(32, Math.PI / 2 - 0.2, START_ANGLE);
  const desired = cameraOffset.clone();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let zoomFactor = 1;
  let distance = 32;
  let frame = 0;

  function requestRender() {
    if (!frame) frame = window.requestAnimationFrame(render);
  }

  function render() {
    frame = 0;
    const smooth = reducedMotion.matches ? 1 : 0.15;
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
  }

  function hitWindow(event) {
    const bounds = canvas.getBoundingClientRect();
    mouse.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    const [hit] = raycaster.intersectObjects(pickables, false);
    return Boolean(hit && targets.includes(hit.object));
  }

  function resize() {
    const { clientWidth, clientHeight } = container;
    if (clientWidth === 0 || clientHeight === 0) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    distance = Math.max(29, 33 / camera.aspect);
    desired.radius = distance / zoomFactor;
    cameraOffset.radius = desired.radius;
    renderer.setSize(clientWidth, clientHeight, false);
    requestRender();
  }

  const actions = {
    select: events.select,
    orbit(delta, elevation = 0) {
      desired.theta += THREE.MathUtils.degToRad(delta);
      desired.phi = THREE.MathUtils.clamp(desired.phi - THREE.MathUtils.degToRad(elevation), 0.82, 1.69);
      requestRender();
      events.interact('rotate');
    },
    zoom(delta) {
      zoomFactor = THREE.MathUtils.clamp(zoomFactor + delta, MIN_ZOOM, MAX_ZOOM);
      desired.radius = distance / zoomFactor;
      requestRender();
      events.interact('zoom');
    },
    reset() {
      desired.theta += Math.atan2(Math.sin(START_ANGLE - desired.theta), Math.cos(START_ANGLE - desired.theta));
      desired.phi = Math.PI / 2 - 0.2;
      zoomFactor = 1;
      desired.radius = distance;
      requestRender();
      events.interact('reset');
    },
  };
  const disconnect = attachControls(canvas, actions, hitWindow);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  return {
    rotate: actions.orbit,
    zoom: actions.zoom,
    reset: actions.reset,
    destroy() {
      window.cancelAnimationFrame(frame);
      disconnect();
      observer.disconnect();
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(object => {
        if (!object.isMesh) return;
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
