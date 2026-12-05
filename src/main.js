import '@fontsource-variable/manrope';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import {
  createIcons, ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, ChevronRight,
  CircleDot, Compass, Flame, Hand, Info, Layers, MapPin, Maximize, Minimize,
  Minus, Play, Plus, RotateCcw, Waves, X,
} from 'lucide';
import './style.css';

const icons = {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, ChevronRight, CircleDot,
  Compass, Flame, Hand, Info, Layers, MapPin, Maximize, Minimize, Minus, Play,
  Plus, RotateCcw, Waves, X,
};
const drawIcons = () => createIcons({ icons, attrs: { 'aria-hidden': 'true' } });
const icon = (name) => `<i data-lucide="${name}"></i>`;
const media = (name) => `${import.meta.env.BASE_URL}media/${name}.webp`;

const scenes = {
  terrace: {
    title: 'Téli tetőterasz', mapName: 'Tetőterasz', icon: 'compass', file: 'terrace',
    detail: 'Lépj ki a teraszra, majd válassz egy medencét vagy nézd meg a tető elrendezését felülről.',
    alt: 'Fehér korlátos tetőterasz, gőzölgő körmedence és havas gyimesi dombok',
    next: 'aerial', film: true, zoom: 1.06, x: .57, y: .57,
    pins: [['water', 75, 74, 'Vízbe szállok'], ['aerial', 49, 37, 'Felülnézet']],
  },
  aerial: {
    title: 'A terasz felülről', mapName: 'Tetőterasz felülről', icon: 'layers', file: 'aerial',
    detail: 'Válassz a körmedence, a kültéri dézsa és a panorámaszauna között.',
    alt: 'A tetőterasz felülről, két kültéri medencével és egy faszaunával',
    next: 'water', zoom: 1, x: .5, y: .61,
    pins: [['water', 38, 70, 'Körmedence'], ['tub', 61, 43, 'Forró dézsa'], ['sauna', 83, 34, 'Szauna']],
  },
  water: {
    title: 'A körmedence vízszintből', mapName: 'Kültéri körmedence', icon: 'waves', file: 'water',
    detail: 'A meleg víz szintjéről nézheted a havas völgyet. Húzd a képet a kilátáshoz.',
    alt: 'Kilátás a téli Gyimesekre a tetőteraszi medence vízszintjéből',
    next: 'tub', film: true, zoom: 1.14, x: .49, y: .56,
    pins: [['tub', 74, 47, 'Következő medence']],
  },
  tub: {
    title: 'Kültéri forró dézsa', mapName: 'Forró dézsa', icon: 'waves', file: 'tub',
    detail: 'Ülj be a kisebb kültéri dézsába, és nézz ki a gőz fölött a havas hegyoldalra.',
    alt: 'Kilátás a gőzölgő forró fadézsából a havas gyimesi völgyre',
    next: 'sauna', zoom: 1.13, x: .5, y: .55,
    pins: [['sauna', 72, 46, 'Beülök a szaunába']],
  },
  sauna: {
    title: 'Beülve a panorámaszaunába', mapName: 'Panorámaszauna', icon: 'flame', file: 'sauna',
    detail: 'A fapadról, az üvegfalon át tárul eléd a téli Gyimesek panorámája.',
    alt: 'Faszauna belülről, gőzölgő kövekkel és a havas völgyre néző ablakkal',
    next: 'indoor', zoom: 1.14, x: .59, y: .5,
    pins: [['indoor', 72, 59, 'Beltéri wellness']],
  },
  indoor: {
    title: 'A beltéri medencetér', mapName: 'Beltéri medence', icon: 'waves', file: 'indoor',
    detail: 'Nézz körül a medenceparton, vagy lépj közelebb a vízhez.',
    alt: 'Fagerendás beltéri medencetér panorámaablakokkal',
    next: 'indoor-water', zoom: 1.06, x: .5, y: .51,
    pins: [['indoor-water', 53, 70, 'A vízhez lépek']],
  },
  'indoor-water': {
    title: 'A beltéri medence vízszintből', mapName: 'Beltéri vízszint', icon: 'waves', file: 'indoor-water',
    detail: 'A vízből közelről látszanak a fények és a nagy ablakokon túli havas táj.',
    alt: 'A beltéri medence vize közelről, fagerendák és ablakok a háttérben',
    next: 'indoor-sauna', zoom: 1.12, x: .55, y: .52,
    pins: [['indoor-sauna', 69, 43, 'A finn szaunához']],
  },
  'indoor-sauna': {
    title: 'Beülve a finn szaunába', mapName: 'Beltéri finn szauna', icon: 'flame', file: 'indoor-sauna',
    detail: 'A fapadról a forró kövekre és az ablakon túli havas erdőre nyílik kilátás.',
    alt: 'Finn szauna világos fapadokkal, gőzölgő kövekkel és havas hegyoldalra néző ablakkal',
    next: 'terrace', zoom: 1.14, x: .53, y: .5,
    pins: [['terrace', 70, 53, 'Vissza a tetőre']],
  },
  exterior: {
    title: 'A hotel kívülről', mapName: 'Forgatható épület', icon: 'compass', file: 'hotel',
    detail: 'Forgasd körbe a hotelt, majd válassz egy szobaablakot. A kamera az ablakon át vezet a bemutatószobába.',
    alt: 'A SkiGyimes hotel fa lamellás homlokzata és alsó szárnya', next: 'room', zoom: 1,
  },
  room: {
    title: 'A bemutatószoba', mapName: 'Bemutatószoba', icon: 'bed-double', file: 'room',
    detail: 'Nézz körül a fotók alapján berendezett mintaszobában, vagy fordulj az erkélyajtó felé a panorámában.',
    alt: 'Két összetolt ágy fehér ágyneművel, fa hátfallal és világos fotellel',
    next: 'panorama', zoom: 1.14, x: .5, y: .5,
    pins: [['panorama', 61, 46, 'Szétnézek a szobában']],
  },
  panorama: {
    title: 'Szobapanoráma', mapName: 'Szobapanoráma', icon: 'compass', file: 'room-alt',
    detail: 'Húzd a képet az erkélyajtó, az ágyak vagy a tévé és az íróasztal felé.',
    alt: 'A bemutatószoba panorámája a függönyös erkélyajtóval, ágyakkal, tévével és íróasztallal',
    next: 'exterior', zoom: 1.14, x: .5, y: .5,
  },
};

const routes = {
  wellness: ['terrace', 'aerial', 'water', 'tub', 'sauna', 'indoor', 'indoor-water', 'indoor-sauna'],
  hotel: ['exterior', 'room', 'panorama'],
};
const app = document.querySelector('#tour-app');
const filmDialog = document.querySelector('#film-dialog');
const film = filmDialog.querySelector('video');
let mode = 'wellness';
let selected = 'terrace';
let cleanupView = () => {};
let generation = 0;
let fullscreenFallback = false;

function selectMode(next) {
  if (next !== mode) {
    mode = next;
    selectScene(routes[mode][0]);
  }
}

function selectScene(id, focusTarget, arrived = false) {
  if (!routes[mode].includes(id)) return;
  selected = id;
  render(arrived);
  if (focusTarget === 'stage') app.querySelector('.stage').focus({ preventScroll: true });
  if (focusTarget === 'list') {
    const item = app.querySelector(`.scene-choice[data-scene="${id}"]`);
    item.focus({ preventScroll: true });
    const list = item.closest('.scene-list');
    const itemBox = item.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    if (itemBox.right > listBox.right || itemBox.left < listBox.left) list.scrollLeft = item.offsetLeft - list.offsetLeft - 7;
  }
}

function tool(action, label, glyph) {
  return `<button class="tool-button" type="button" data-action="${action}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
}

function render(arrived = false) {
  const viewId = ++generation;
  cleanupView();
  const scene = scenes[selected];
  const places = routes[mode];
  const index = places.indexOf(selected);
  const immersive = selected === 'exterior' || selected === 'panorama';
  const hints = selected === 'exterior' ? 'Húzd a forgatáshoz · Kattints egy ablakra' : 'Húzd a nézelődéshez';
  const cta = {
    terrace: 'Medencék felülről', aerial: 'Vízbe szállok', water: 'Átülök a dézsába', tub: 'Beülök a szaunába',
    sauna: 'Megnézem a beltéri medencét', indoor: 'Beszállok a medencébe', 'indoor-water': 'A finn szaunához', 'indoor-sauna': 'Vissza a tetőteraszra',
    exterior: 'Belépek a szobába', room: 'Szétnézek', panorama: 'Vissza a hotel elé',
  }[selected];
  for (const button of document.querySelectorAll('.tour-mode')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }

  app.innerHTML = `
    <div class="tour-shell">
      <div class="viewer">
        <div class="stage ${immersive ? 'stage-immersive' : ''} ${arrived ? 'stage-arrived' : ''}" tabindex="0" role="region" aria-label="${scene.title}. ${hints}. A nyílgombokkal is irányítható.">
          <div class="scene-surface">
            <div class="scene-plane">
              <img src="${media(scene.file)}" alt="${scene.alt}" draggable="false">
              ${(scene.pins || []).map(([target, x, y, label]) => `<button type="button" class="hotspot" data-scene="${target}" style="--pin-x:${x}%;--pin-y:${y}%">
                <span>${icon('arrow-up-right')}</span><span class="pin-label">${label}</span>
              </button>`).join('')}
            </div>
            ${immersive ? '<div class="model-layer"></div>' : ''}
          </div>
          <div class="stage-top">
            <span class="stage-tag">${icon(scene.icon)} ${scene.mapName}</span>
            <div class="stage-tools">
              ${scene.film ? tool('film', 'Teraszvideó lejátszása', 'play') : ''}
              ${mode === 'wellness' && selected !== 'aerial' ? tool('aerial', 'Tetőterasz felülnézetből', 'layers') : ''}
              ${tool('fullscreen', 'Teljes képernyő', 'maximize')}
            </div>
          </div>
          <div class="stage-bottom">
            <span class="stage-hint">${icon('hand')} ${hints}</span>
            <div class="stage-tools">
              ${tool('left', 'Nézz balra', 'arrow-left')}
              ${tool('right', 'Nézz jobbra', 'arrow-right')}
              ${tool('zoom-out', 'Távolítás', 'minus')}
              ${tool('zoom-in', 'Közelítés', 'plus')}
              ${tool('reset', 'Nézet visszaállítása', 'rotate-ccw')}
            </div>
          </div>
        </div>
        <div class="scene-description" aria-live="polite">
          <div><h3>${scene.title}</h3><p>${scene.detail}</p></div>
          <button type="button" class="scene-next" data-scene="${scene.next}">${cta} ${icon('arrow-up-right')}</button>
        </div>
      </div>
      <aside class="scene-nav" aria-label="Helyszínek">
        <div class="scene-nav-title"><strong>Helyszínek</strong><span>${String(index + 1).padStart(2, '0')} / ${String(places.length).padStart(2, '0')}</span></div>
        <div class="scene-list">
          ${places.map((key) => {
            const place = scenes[key];
            return `<button type="button" class="scene-choice" data-scene="${key}" ${key === selected ? 'aria-current="true"' : ''}>
              <img src="${media(place.file)}" alt="" width="58" height="39" loading="lazy">
              <span>${place.mapName}</span>${icon(key === selected ? 'circle-dot' : 'chevron-right')}
            </button>`;
          }).join('')}
        </div>
        ${mode === 'hotel' ? '<p class="room-note">Minden hotelablak ugyanabba a bemutatószobába vezet.</p>' : ''}
      </aside>
    </div>`;
  drawIcons();
  updateFullscreen();
  const stage = app.querySelector('.stage');
  const controls = mountPhoto(stage, scene);
  let liveView = controls;
  let modelReady;
  let entryFocus = 'stage';
  let arrival;
  let roomReady;
  if (selected === 'exterior') {
    const roomImage = new Image();
    roomImage.alt = '';
    roomImage.src = media(scenes.room.file);
    arrival = document.createElement('div');
    arrival.className = 'hotel-arrival';
    arrival.setAttribute('aria-hidden', 'true');
    arrival.append(roomImage);
    stage.append(arrival);
    roomReady = roomImage.decode().then(() => {
      arrival.classList.add('hotel-arrival-ready');
      return true;
    }, () => false);
  }
  cleanupView = () => {
    controls.destroy();
    if (liveView !== controls) liveView.destroy();
  };
  if (immersive) {
    const layer = stage.querySelector('.model-layer');
    const load = selected === 'exterior'
      ? import('./hotel-view.js').then((module) => module.mountHotel)
      : import('./room-view.js').then((module) => module.mountRoom);
    modelReady = load.then((mount) => {
      if (viewId !== generation) return;
      const view = mount(layer, {
        onEnterProgress(progress) {
          const blend = Math.max(0, Math.min(1, (progress - .55) / .45));
          const easedBlend = blend * blend * (3 - 2 * blend);
          arrival.style.setProperty('--arrival-opacity', String(easedBlend));
          arrival.style.setProperty('--arrival-scale', String(scenes.room.zoom + .15 * (1 - easedBlend)));
        },
        async onSelect() {
          const decoded = await roomReady;
          if (viewId === generation) selectScene('room', entryFocus, decoded);
        },
      });
      if (view) {
        liveView = view;
        layer.classList.add('model-ready');
      }
    }).catch((error) => console.warn('Az interaktív modell nem tölthető be.', error));
  }

  app.querySelectorAll('[data-scene]').forEach((button) => {
    const target = button.dataset.scene;
    const focus = button.classList.contains('scene-choice') ? 'list' : 'stage';
    if (target === 'room' && selected === 'exterior') {
      let requested = false;
      const requestEntry = async () => {
        if (requested) return;
        requested = true;
        entryFocus = focus;
        await modelReady;
        if (viewId !== generation) return;
        if (liveView.enter) liveView.enter();
        else selectScene(target, focus);
      };
      let tap;
      button.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch' && event.isPrimary) tap = event;
      });
      button.addEventListener('pointercancel', () => { tap = null; });
      button.addEventListener('pointerup', (event) => {
        if (tap?.pointerId === event.pointerId && Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) < 8) {
          const hit = document.elementFromPoint(event.clientX, event.clientY);
          if (button.contains(hit)) requestEntry();
        }
        tap = null;
      });
      button.addEventListener('click', requestEntry);
      return;
    }
    button.addEventListener('click', () => selectScene(target, focus));
  });
  const commands = {
    left: () => liveView.rotate(-15), right: () => liveView.rotate(15),
    'zoom-out': () => liveView.zoom(-.15), 'zoom-in': () => liveView.zoom(.15),
    reset: () => liveView.reset(), aerial: () => selectScene('aerial', 'stage'),
    fullscreen: toggleFullscreen, film: showFilm,
  };
  app.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => commands[button.dataset.action]());
  });
  stage.addEventListener('keydown', (event) => {
    const command = { ArrowLeft: 'left', ArrowRight: 'right', '+': 'zoom-in', '-': 'zoom-out', Home: 'reset' }[event.key];
    if (event.target !== stage || !command) return;
    event.preventDefault();
    commands[command]();
  });
}

function mountPhoto(stage, scene) {
  const surface = stage.querySelector('.scene-surface');
  const plane = surface.querySelector('.scene-plane');
  const pic = plane.querySelector('img');
  const initial = { x: scene.x ?? .5, y: scene.y ?? .5, zoom: scene.zoom ?? 1.12 };
  let { x, y, zoom } = initial;
  let drag = null;
  let bounds = { width: 0, height: 0 };
  const clamp = (number, low, high) => Math.max(low, Math.min(high, number));

  function paint() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h || !pic.naturalWidth) return;
    const ratio = Math.max(w / pic.naturalWidth, h / pic.naturalHeight) * zoom;
    const width = pic.naturalWidth * ratio;
    const height = pic.naturalHeight * ratio;
    bounds = { width, height };
    const left = clamp(w / 2 - x * width, w - width, 0);
    const top = clamp(h / 2 - y * height, h - height, 0);
    Object.assign(plane.style, { width: `${width}px`, height: `${height}px`, transform: `translate(${left}px, ${top}px)` });
    for (const pin of plane.querySelectorAll('.hotspot')) {
      const px = parseFloat(pin.style.getPropertyValue('--pin-x')) * width / 100 + left;
      const py = parseFloat(pin.style.getPropertyValue('--pin-y')) * height / 100 + top;
      pin.style.visibility = px < 17 || px > w - 17 || py < 35 || py > h - 27 ? 'hidden' : '';
    }
  }

  function pointerDown(event) {
    if (event.target.closest('button, .model-ready') || event.button !== 0 || !bounds.width) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    surface.setPointerCapture(event.pointerId);
    surface.classList.add('dragging');
  }

  function pointerMove(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    x = clamp(x - dx / bounds.width, .15, .85);
    y = clamp(y - dy / bounds.height, .15, .85);
    drag.x = event.clientX;
    drag.y = event.clientY;
    paint();
  }

  function pointerEnd() {
    drag = null;
    surface.classList.remove('dragging');
  }

  const size = new ResizeObserver(paint);
  size.observe(stage);
  pic.addEventListener('load', paint);
  surface.addEventListener('pointerdown', pointerDown);
  surface.addEventListener('pointermove', pointerMove);
  surface.addEventListener('lostpointercapture', pointerEnd);
  paint();

  return {
    rotate(degrees) {
      zoom = Math.max(zoom, 1.2);
      x = clamp(x + degrees / 180, .15, .85);
      paint();
    },
    zoom(direction) {
      zoom = clamp(zoom + direction, 1, 2.15);
      paint();
    },
    reset() {
      ({ x, y, zoom } = initial);
      paint();
    },
    destroy() {
      size.disconnect();
      pic.removeEventListener('load', paint);
    },
  };
}

function showFilm() {
  filmDialog.showModal();
  film.play().catch(() => {});
}

function updateFullscreen() {
  const fullscreen = document.fullscreenElement === app || fullscreenFallback;
  const toggle = app.querySelector('[data-action="fullscreen"]');
  if (!toggle) return;
  const label = fullscreen ? 'Kilépés a teljes képernyőből' : 'Teljes képernyő';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  toggle.innerHTML = icon(fullscreen ? 'minimize' : 'maximize');
  drawIcons();
}

async function toggleFullscreen() {
  if (fullscreenFallback) {
    fullscreenFallback = false;
  } else if (document.fullscreenElement === app) {
    await document.exitFullscreen();
  } else {
    try {
      await app.requestFullscreen();
    } catch {
      fullscreenFallback = true;
    }
  }
  app.classList.toggle('fullscreen-fallback', fullscreenFallback);
  document.body.classList.toggle('fullscreen-open', fullscreenFallback);
  updateFullscreen();
}

document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && fullscreenFallback) toggleFullscreen();
});
filmDialog.querySelector('.close-film').addEventListener('click', () => filmDialog.close());
filmDialog.addEventListener('close', () => film.pause());
filmDialog.addEventListener('click', (event) => {
  if (event.target === filmDialog) {
    const bounds = filmDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) filmDialog.close();
  }
});
document.querySelectorAll('[data-tour]').forEach((link) => {
  link.addEventListener('click', () => selectMode(link.dataset.tour));
});
document.querySelectorAll('.tour-mode').forEach((button) => {
  button.addEventListener('click', () => selectMode(button.dataset.mode));
});
render();
