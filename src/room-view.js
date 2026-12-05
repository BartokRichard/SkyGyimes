import * as THREE from 'three';

const START_YAW = 13;
const START_PITCH = -11;
const MAX_PITCH = 35;
const BASE_FOV = 67;
const PANORAMA_SPAN = 260;

export function mountRoom(container, { onInteraction = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: false, powerPreference: 'low-power' });
  if (!context) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch {
    return null;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      panorama: { value: null },
      yaw: { value: 0 },
      pitch: { value: 0 },
      aspect: { value: 1 },
      field: { value: 1 },
      span: { value: THREE.MathUtils.degToRad(PANORAMA_SPAN) },
    },
    vertexShader: `
      varying vec2 screenPosition;

      void main() {
        screenPosition = position.xy;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform float yaw;
      uniform float pitch;
      uniform float aspect;
      uniform float field;
      uniform float span;
      varying vec2 screenPosition;

      void main() {
        vec3 ray = normalize(vec3(screenPosition * vec2(aspect, 1.0) * field, 1.0));
        float rise = ray.y * cos(pitch) + ray.z * sin(pitch);
        float forward = ray.z * cos(pitch) - ray.y * sin(pitch);
        vec2 uv = vec2(
          0.5 + (atan(ray.x, forward) + yaw) / span,
          0.5 + asin(clamp(rise, -1.0, 1.0)) / 3.14159265359
        );
        gl_FragColor = texture2D(panorama, uv);
        #include <colorspace_fragment>
      }
    `,
  });
  const quad = new THREE.Mesh(geometry, material);
  quad.frustumCulled = false;
  scene.add(quad);

  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Panorámás mintaszoba. A nyílgombokkal nézhetsz körbe, a plusz és mínusz gombbal közelíthetsz vagy távolíthatsz.');
  canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;cursor:grab;opacity:0';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  container.append(canvas);

  const pointers = new Map();
  let isReady = false;
  let destroyed = false;
  let yaw = START_YAW;
  let pitch = START_PITCH;
  let zoomFactor = 1;

  function draw() {
    if (!isReady || destroyed) return;
    const pitchRadians = THREE.MathUtils.degToRad(pitch);
    const field = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / zoomFactor / 2));
    const forward = Math.cos(pitchRadians) - field * Math.abs(Math.sin(pitchRadians));
    const edge = THREE.MathUtils.radToDeg(Math.atan2(material.uniforms.aspect.value * field, forward));
    const yawLimit = Math.max(0, PANORAMA_SPAN / 2 - edge - 2);
    yaw = THREE.MathUtils.clamp(yaw, -yawLimit, yawLimit);
    material.uniforms.yaw.value = THREE.MathUtils.degToRad(yaw);
    material.uniforms.pitch.value = pitchRadians;
    material.uniforms.field.value = field;
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth, clientHeight } = container;
    if (!clientWidth || !clientHeight) return;
    material.uniforms.aspect.value = clientWidth / clientHeight;
    renderer.setSize(clientWidth, clientHeight, false);
    draw();
  }

  function rotate(delta, elevation = 0) {
    yaw += delta;
    pitch = THREE.MathUtils.clamp(pitch + elevation, -MAX_PITCH, MAX_PITCH);
    draw();
    onInteraction('rotate');
  }

  function zoom(delta) {
    zoomFactor = THREE.MathUtils.clamp(zoomFactor + delta, 0.8, 1.75);
    draw();
    onInteraction('zoom');
  }

  function reset() {
    yaw = START_YAW;
    pitch = START_PITCH;
    zoomFactor = 1;
    draw();
    onInteraction('reset');
  }

  function pointerDown(event) {
    if (event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  }

  function pointerMove(event) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;

    const { clientX: x, clientY: y } = event;
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(point => point !== pointer);
      const pinch = Math.hypot(x - other.x, y - other.y) - Math.hypot(pointer.x - other.x, pointer.y - other.y);
      zoom(pinch / 260);
    } else {
      rotate((pointer.x - x) * 0.23, (y - pointer.y) * 0.21);
    }
    Object.assign(pointer, { x, y });
  }

  function pointerEnd(event) {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) canvas.style.cursor = 'grab';
  }

  const shortcuts = {
    ArrowLeft: () => rotate(-13),
    ArrowRight: () => rotate(13),
    ArrowUp: () => rotate(0, 8),
    ArrowDown: () => rotate(0, -8),
    '+': () => zoom(0.15),
    '=': () => zoom(0.15),
    '-': () => zoom(-0.15),
    Home: reset,
  };

  function keyDown(event) {
    if (!Object.hasOwn(shortcuts, event.key)) return;
    event.preventDefault();
    shortcuts[event.key]();
  }

  const listeners = {
    pointerdown: pointerDown,
    pointermove: pointerMove,
    pointerup: pointerEnd,
    pointercancel: pointerEnd,
    lostpointercapture: pointerEnd,
    keydown: keyDown,
  };
  for (const [type, listener] of Object.entries(listeners)) canvas.addEventListener(type, listener);

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  const texture = new THREE.TextureLoader().load(
    `${import.meta.env.BASE_URL}media/room-alt.webp`,
    () => {
      if (destroyed) return;
      isReady = true;
      draw();
      canvas.style.opacity = '1';
    },
    undefined,
    () => { canvas.style.pointerEvents = 'none'; },
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  material.uniforms.panorama.value = texture;

  return {
    rotate,
    zoom,
    reset,
    destroy() {
      destroyed = true;
      observer.disconnect();
      for (const [type, listener] of Object.entries(listeners)) canvas.removeEventListener(type, listener);
      texture.dispose();
      material.dispose();
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
