import { mountResortEffects } from './resort-effects.js';
import './resort.css';

const media = name => `${import.meta.env.BASE_URL}media/${name}.webp`;

const chapters = [
  { id: 'valley', label: 'A völgy', detail: 'Madártávlat', icon: 'map-pin' },
  { id: 'hotel', label: 'Hotel és wellness', detail: 'Homlokzat, tetőterasz és medence', icon: 'waves' },
  { id: 'bob', label: 'Bobpálya', detail: 'A pálya és a kanyarok', icon: 'route' },
  { id: 'ski', label: 'Sípálya', detail: 'Havas lejtő a falu fölött', icon: 'snowflake' },
];
const locations = [
  {
    id: 'valley', chapter: 'valley', image: 'resort-valley', winterImage: 'resort-valley-winter',
    tag: 'Madártávlat', title: 'Egy hegyoldal, egy üdülőhely.',
    text: 'Innen látszik, hogyan kapcsolódik a hotel a tetőteraszi wellnesshez és a két pályához.',
    alt: 'A SkiGyimes hotel, a wellness és a hegyoldal összképe a gyimesi völgyben',
    crop: { x: .61, y: .52 }, primary: ['Közelebb a hotelhez', 'hotel'],
    pins: [
      ['hotel', .628, .57, 'Hotel és wellness', 'waves'],
      ['bob', .845, .427, 'Bobpálya', 'route'],
      ['ski', .80, .24, 'Sípálya', 'snowflake'],
    ],
  },
  {
    id: 'hotel', chapter: 'hotel', image: 'resort-hotel',
    tag: 'A hotel előtt', title: 'Érkezés a hotelhez.',
    text: 'A fa és kő homlokzat mögött a szobák a völgyre néznek. A wellness a legfelső szinten vár.',
    alt: 'A fa lamellás SkiGyimes hotel homlokzata szemből, lejtős hegyoldallal',
    crop: { x: .54, y: .52 }, primary: ['Fel a tetőteraszra', 'rooftop'],
    secondary: ['Hotelbejárás', 'exterior'],
  },
  {
    id: 'rooftop', chapter: 'hotel', image: 'resort-rooftop', effect: 'water',
    water: { points: [[.15,.42],[.43,.39],[.76,.61],[.565,.81],[.35,.65]] },
    tag: 'Wellness · legfelső szint', title: 'A terasz a völgy fölött.',
    text: 'A nagy kültéri medence mellett sekélyebb víz és külön pezsgőmedence kapott helyet.',
    alt: 'Turkiz tetőteraszi medence, sekélyebb rész és kerek pezsgőmedence a SkiGyimesben',
    crop: { x: .57, y: .55 }, primary: ['Le a víz szintjére', 'pool'],
    secondary: ['A wellness bejárása', 'terrace'],
  },
  {
    id: 'pool', chapter: 'hotel', image: 'resort-pool', effect: 'water',
    water: { points: [[.26,.49],[1,.49],[1,1],[0,1],[0,.79]] },
    tag: 'Wellness · vízszint', title: 'Egy pillanat a vízben.',
    text: 'Nézz át a víztükrön a gyimesi hegyekre. Innen a szaunák és a többi medence is bejárható.',
    alt: 'Kilátás a SkiGyimes tetőteraszi medencéjéből, közvetlenül a víz fölött',
    crop: { x: .51, y: .64 }, primary: ['A wellness bejárása', 'terrace', 'tour'],
  },
  {
    id: 'bob', chapter: 'bob', image: 'resort-bob-aerial',
    tag: 'Bobpálya · madártávlat', title: 'Kanyarok a hegyoldalban.',
    text: 'A bobpálya ívei a rétek között futnak le a völgy felé.',
    alt: 'A SkiGyimes bobpályájának kanyargó sínjei felülről a füves hegyoldalon',
    crop: { x: .60, y: .58 }, primary: ['Nézet a bobból', 'bob-ride'],
  },
  {
    id: 'bob-ride', chapter: 'bob', image: 'resort-bob',
    tag: 'Bobpálya · a pályán', title: 'A következő kanyar előtt.',
    text: 'A sínek és a hegyoldal most a bob üléséből látszanak.',
    alt: 'Kilátás egy kék bob üléséből a völgy felé kanyarodó acélsínekre',
    crop: { x: .50, y: .73 }, camera: 'ride', primary: ['Át a sípályára', 'ski'],
  },
  {
    id: 'ski', chapter: 'ski', image: 'resort-ski-aerial', effect: 'mist',
    tag: 'Sípálya · madártávlat', title: 'A völgy téli arca.',
    text: 'A hóval borított sípálya erdőfoltok között vezet le a gyimesi falu felé.',
    alt: 'Gondozott, havas gyimesi sípálya felülről, erdőfoltokkal és faluval a völgyben',
    crop: { x: .53, y: .52 }, primary: ['Le a pályára', 'ski-ride'],
  },
  {
    id: 'ski-ride', chapter: 'ski', image: 'resort-ski', effect: 'snow',
    tag: 'Sípálya · a lejtőn', title: 'A lejtő tetején.',
    text: 'A frissen kezelt pályáról a párába vesző völgyig ellátsz.',
    alt: 'Kilátás sílécek mögül a frissen kezelt havas pályára és a völgyre',
    crop: { x: .50, y: .74 }, camera: 'ride', primary: ['Vissza a völgy fölé', 'valley'],
  },
];
const chapterStarts = Object.fromEntries(chapters.map(({ id }) => [id, locations.findIndex(place => place.id === id)]));
const markupIcon = name => `<i data-lucide="${name}"></i>`;
const frames = new Map();

function getFrame(name) {
  if (!frames.has(name)) {
    const source = new Image();
    source.src = media(name);
    frames.set(name, source.decode().then(() => source, () => {
      frames.delete(name);
      return null;
    }));
  }
  return frames.get(name);
}

export function mountResort(root, { drawIcons, openTour }) {
  root.innerHTML = `
    <div class="resort-dock">
      <div class="resort-window" role="region" aria-label="A SkiGyimes interaktív bejárása" tabindex="0">
        <div class="resort-camera">
          <img class="resort-shot is-active" src="${media('resort-valley')}" alt="" aria-hidden="true" draggable="false">
          <img class="resort-shot" alt="" aria-hidden="true" draggable="false">
          <div class="resort-atmosphere"></div>
          <div class="resort-pins" aria-label="Helyszínek a panorámában"></div>
        </div>
        <div class="resort-shade"></div>
        <div class="resort-window-top">
          <span class="resort-location">${markupIcon('map-pin')} <span></span></span>
          <div class="resort-season" aria-label="Évszak">
            <button type="button" data-season="summer" title="Hómentes látkép" aria-pressed="true">${markupIcon('sun')} <span>Hómentes</span></button>
            <button type="button" data-season="winter" title="Téli látkép" aria-pressed="false">${markupIcon('snowflake')} <span>Téli</span></button>
          </div>
        </div>
        <div class="resort-window-bottom">
          <div class="resort-caption" aria-live="polite">
            <h3></h3>
            <p></p>
            <div class="resort-actions"></div>
          </div>
          <div class="resort-navigation">
            <div class="resort-progress"><span class="resort-step"></span><span class="resort-steps-total">/ ${String(locations.length).padStart(2, '0')}</span></div>
            <div class="resort-travel">
              <button type="button" data-travel="previous" aria-label="Előző jelenet" title="Előző jelenet">${markupIcon('arrow-left')}</button>
              <button type="button" data-travel="play" aria-label="A túra lejátszása" title="A túra lejátszása" aria-pressed="false">${markupIcon('play')}</button>
              <button type="button" data-travel="next" aria-label="Következő jelenet" title="Következő jelenet">${markupIcon('arrow-right')}</button>
            </div>
          </div>
        </div>
      </div>
      <nav class="resort-chapters" aria-label="A bejárás állomásai">
        ${chapters.map(({ id, label, detail, icon }) => `
          <button type="button" data-chapter="${id}">
            <span class="resort-chapter-icon">${markupIcon(icon)}</span>
            <span><strong>${label}</strong><small>${detail}</small></span>
            ${markupIcon('chevron-right')}
          </button>`).join('')}
      </nav>
    </div>
  `;

  const dock = root.querySelector('.resort-dock');
  const viewer = root.querySelector('.resort-window');
  const camera = root.querySelector('.resort-camera');
  const pictures = [...root.querySelectorAll('.resort-shot')];
  const pins = root.querySelector('.resort-pins');
  const seasonControl = root.querySelector('.resort-season');
  const locationName = root.querySelector('.resort-location span');
  const caption = root.querySelector('.resort-caption');
  const actions = root.querySelector('.resort-actions');
  const previous = root.querySelector('[data-travel="previous"]');
  const next = root.querySelector('[data-travel="next"]');
  const play = root.querySelector('[data-travel="play"]');
  const step = root.querySelector('.resort-step');
  const atmosphere = mountResortEffects(root.querySelector('.resort-atmosphere'));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let season = 'summer';
  let current = 0;
  let activeImage = 0;
  let activeFrame = null;
  let version = 0;
  let pendingScroll = 0;
  let playTimer = 0;
  let onScreen = false;
  let mouseX = 0;
  let mouseY = 0;
  let sceneProgress = 0;
  let stopSize = 1;

  function setLength() {
    stopSize = Math.round(Math.max(265, window.innerHeight * .42));
    root.style.setProperty('--tour-length', `${dock.offsetHeight + (locations.length - 1) * stopSize + 48}px`);
    layoutPins();
  }

  function layoutPins() {
    const { naturalWidth, naturalHeight } = activeFrame || {};
    const place = locations[current];
    if (!naturalWidth || !naturalHeight || !place.pins) return;
    const { clientWidth: width, clientHeight: height } = viewer;
    const fittedScale = Math.max(width / naturalWidth, height / naturalHeight);
    const fittedWidth = fittedScale * naturalWidth;
    const fittedHeight = fittedScale * naturalHeight;
    const left = (width - fittedWidth) * place.crop.x;
    const top = (height - fittedHeight) * place.crop.y;
    for (const [index, [, x, y]] of place.pins.entries()) {
      const pin = pins.children[index];
      const px = x * fittedWidth + left;
      const py = y * fittedHeight + top;
      pin.style.left = `${px}px`;
      pin.style.top = `${py}px`;
      pin.hidden = px < 35 || px > width - 54 || py < 61 || py > height - 145;
    }
  }

  function cameraPosition() {
    const amount = motion.matches || !onScreen ? 0 : sceneProgress;
    const isRide = locations[current].camera === 'ride';
    camera.style.setProperty('--camera-zoom', 1 + Math.max(Math.abs(mouseX), Math.abs(mouseY)) * .014 + amount * (isRide ? .135 : .065));
    camera.style.setProperty('--camera-x', `${motion.matches ? 0 : mouseX * 5 + (isRide ? amount * 7 : 0)}px`);
    camera.style.setProperty('--camera-y', `${motion.matches ? 0 : mouseY * 4 + amount * (isRide ? 5 : 2)}px`);
  }

  function updateCaption(place) {
    locationName.textContent = place.tag;
    caption.querySelector('h3').textContent = place.title;
    caption.querySelector('p').textContent = place.text;
    actions.innerHTML = `<button class="resort-primary" type="button" data-destination="${place.primary[1]}" ${place.primary[2] ? 'data-detail-tour' : ''}>${place.primary[0]} ${markupIcon('arrow-up-right')}</button>
      ${place.secondary ? `<button class="resort-secondary" type="button" data-detail-tour data-destination="${place.secondary[1]}">${place.secondary[0]} ${markupIcon('arrow-right')}</button>` : ''}`;
    pins.innerHTML = (place.pins || []).map(([id, , , label, icon]) =>
      `<button class="resort-pin" type="button" data-destination="${id}"><span>${markupIcon(icon)}</span><strong>${label}</strong></button>`).join('');
    viewer.setAttribute('aria-label', place.alt);
    seasonControl.hidden = !place.winterImage;
    for (const button of seasonControl.children) button.setAttribute('aria-pressed', String(button.dataset.season === season));
    previous.disabled = current === 0;
    next.disabled = current === locations.length - 1;
    step.textContent = String(current + 1).padStart(2, '0');
    dock.style.setProperty('--route-progress', (current + 1) / locations.length);
    for (const button of root.querySelectorAll('[data-chapter]')) {
      if (button.dataset.chapter === place.chapter) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    drawIcons();
  }

  async function show(index, animate = true) {
    current = index;
    const stamp = ++version;
    const place = locations[index];
    const isWinter = place.winterImage && season === 'winter';
    const name = isWinter ? place.winterImage : place.image;
    updateCaption(place);
    const frame = await getFrame(name);
    if (!frame || stamp !== version) return;
    if (frame !== activeFrame) {
      const older = pictures[activeImage];
      const incoming = pictures[1 - activeImage];
      incoming.getAnimations().forEach(animation => animation.cancel());
      older.getAnimations().forEach(animation => animation.cancel());
      incoming.src = frame.src;
      incoming.style.objectPosition = `${place.crop.x * 100}% ${place.crop.y * 100}%`;
      incoming.classList.add('is-active');
      older.classList.remove('is-active');
      if (animate && !motion.matches) {
        const follow = place.camera === 'ride';
        incoming.animate([
          { opacity: 0, transform: follow ? 'scale(1.13) translateY(-2%)' : 'scale(1.07)' },
          { opacity: 1, transform: 'scale(1)' },
        ], { duration: 840, easing: 'cubic-bezier(.2,.7,.25,1)' });
        older.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.07)' }],
          { duration: 850, easing: 'cubic-bezier(.2,.7,.25,1)' });
      }
      activeImage = 1 - activeImage;
      activeFrame = frame;
    }
    atmosphere.setScene({ effect: isWinter ? 'snow' : place.effect || 'none', image: pictures[activeImage], crop: place.crop, water: place.water });
    layoutPins();
    const upcoming = locations[index + 1];
    if (upcoming) getFrame(upcoming.image);
  }

  function origin() {
    return window.scrollY + root.getBoundingClientRect().top - parseFloat(getComputedStyle(dock).top);
  }

  function syncScroll() {
    pendingScroll = 0;
    if (!onScreen) return;
    const offset = (window.scrollY - origin()) / stopSize;
    const index = Math.max(0, Math.min(locations.length - 1, Math.floor(offset + .33)));
    sceneProgress = Math.max(0, Math.min(1, offset - index + .33));
    cameraPosition();
    if (index !== current) show(index);
  }

  function requestSync() {
    if (!pendingScroll) pendingScroll = requestAnimationFrame(syncScroll);
  }

  function go(index) {
    if (index < 0 || index >= locations.length) return;
    sceneProgress = 0;
    window.scrollTo({ top: Math.max(0, origin() + index * stopSize), behavior: 'instant' });
    if (index !== current) show(index);
    cameraPosition();
  }

  function stopPlaying() {
    if (!playTimer) return;
    clearInterval(playTimer);
    playTimer = 0;
    play.setAttribute('aria-pressed', 'false');
    play.setAttribute('aria-label', 'A túra lejátszása');
    play.title = 'A túra lejátszása';
    play.innerHTML = markupIcon('play');
    drawIcons();
  }

  function togglePlay() {
    if (playTimer) return stopPlaying();
    if (current === locations.length - 1) go(0);
    play.setAttribute('aria-pressed', 'true');
    play.setAttribute('aria-label', 'A túra szüneteltetése');
    play.title = 'A túra szüneteltetése';
    play.innerHTML = markupIcon('pause');
    drawIcons();
    playTimer = setInterval(() => {
      if (current === locations.length - 1 || document.hidden) stopPlaying();
      else go(current + 1);
    }, 4650);
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.travel === 'play') return togglePlay();
    stopPlaying();
    if (button.dataset.travel === 'previous') go(current - 1);
    if (button.dataset.travel === 'next') go(current + 1);
    if (button.dataset.chapter) go(chapterStarts[button.dataset.chapter]);
    if (button.hasAttribute('data-detail-tour')) return openTour(button.dataset.destination);
    if (button.dataset.destination) {
      viewer.focus({ preventScroll: true });
      go(locations.findIndex(place => place.id === button.dataset.destination));
    }
    if (button.dataset.season && button.dataset.season !== season) {
      season = button.dataset.season;
      show(current);
    }
  });
  function goToChapter(chapter, focus = true) {
    stopPlaying();
    go(chapterStarts[chapter]);
    if (focus) viewer.focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-resort-jump]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, '', '#elmenyek');
      goToChapter(link.dataset.resortJump);
    });
  });
  viewer.addEventListener('keydown', event => {
    if (event.target !== viewer || !['ArrowLeft', 'ArrowRight', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    stopPlaying();
    if (event.key !== 'Escape') go(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  viewer.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    const bounds = viewer.getBoundingClientRect();
    mouseX = (event.clientX - bounds.left) / bounds.width - .5;
    mouseY = (event.clientY - bounds.top) / bounds.height - .5;
    cameraPosition();
  });
  viewer.addEventListener('pointerleave', () => {
    mouseX = mouseY = 0;
    cameraPosition();
  });
  window.addEventListener('wheel', stopPlaying, { passive: true });
  window.addEventListener('touchmove', stopPlaying, { passive: true });
  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', () => { setLength(); requestSync(); });
  new ResizeObserver(setLength).observe(dock);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) requestSync();
    else stopPlaying();
  }).observe(viewer);
  setLength();
  show(0, false);
  return { goToChapter };
}
