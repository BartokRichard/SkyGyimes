import './hotel-cinema.css';

const media = name => `${import.meta.env.BASE_URL}media/${name}`;
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

export function createHotelCinema({ drawIcons, onClose }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'hotel-cinema';
  dialog.setAttribute('aria-label', 'SkiGyimes hotel és szobabejárás');
  dialog.innerHTML = `
    <div class="hotel-cinema__exterior">
      <div class="hotel-cinema__camera">
        <img class="hotel-cinema__poster" src="${media('hotel.webp')}" alt="A SkiGyimes fa homlokzatos hotele a tetőmedencével és a jacuzzival">
        <video class="hotel-cinema__orbit" muted playsinline preload="auto" poster="${media('hotel.webp')}" aria-label="A hotel körbejárható külső nézete"></video>
        <div class="hotel-cinema__windows" aria-label="Választható szobák"></div>
      </div>
    </div>
    <div class="hotel-cinema__room" hidden>
      <img src="${media('room.webp')}" alt="A bemutatószoba fehér ágyakkal, világos függönnyel és fa hátfallal">
      <div class="hotel-cinema__panorama"></div>
    </div>
    <div class="hotel-cinema__shade"></div>
    <header class="hotel-cinema__header">
      <button class="hotel-cinema__back" type="button"><i data-lucide="arrow-left"></i><span>Vissza a panorámához</span></button>
      <span class="hotel-cinema__brand">SkiGyimes</span>
      <button class="hotel-cinema__close" type="button" aria-label="Hotelbejárás bezárása"><i data-lucide="x"></i></button>
    </header>
    <div class="hotel-cinema__caption"><p>HOTEL · GYIMES</p><h2>Válassz egy szobát.</h2><span>Húzd a nézetet, majd kattints egy ablakra.</span></div>
    <div class="hotel-cinema__controls">
      <button type="button" data-camera="left" aria-label="Nézet balról"><i data-lucide="arrow-left"></i></button>
      <button type="button" data-camera="reset" aria-label="Nézet visszaállítása"><i data-lucide="rotate-ccw"></i></button>
      <button type="button" data-camera="right" aria-label="Nézet jobbról"><i data-lucide="arrow-right"></i></button>
      <button class="hotel-cinema__enter" type="button">Belépek a szobába <i data-lucide="arrow-up-right"></i></button>
    </div>
    <p class="hotel-cinema__note">Referencia alapján készült bemutatószoba</p>`;
  document.body.append(dialog);

  const exterior = dialog.querySelector('.hotel-cinema__exterior');
  const camera = dialog.querySelector('.hotel-cinema__camera');
  const video = dialog.querySelector('video');
  const poster = dialog.querySelector('.hotel-cinema__poster');
  const windows = dialog.querySelector('.hotel-cinema__windows');
  const room = dialog.querySelector('.hotel-cinema__room');
  const panorama = dialog.querySelector('.hotel-cinema__panorama');
  const caption = dialog.querySelector('.hotel-cinema__caption');
  const back = dialog.querySelector('.hotel-cinema__back');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = 0;
  let pan = .5;
  let dragging = null;
  let moved = false;
  let busy = false;
  let inside = false;
  let roomView;
  let ready = false;
  let active = false;
  let generation = 0;
  let previousFocus;
  let bodyOverflow;
  const buttons = [];
  const columns = [.13, .235, .33, .438, .552, .677];

  for (let floor = 0; floor < 2; floor++) {
    for (let column = 0; column < columns.length; column++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hotel-cinema__window';
      button.setAttribute('aria-label', `${floor === 0 ? 'Második' : 'Első'} emelet, ${column + 1}. szoba megtekintése`);
      button.innerHTML = '<i data-lucide="arrow-up-right"></i>';
      button.dataset.x = columns[column];
      button.dataset.y = .395 + columns[column] * .26 + floor * .132;
      button.addEventListener('click', () => { if (!moved) enter(button); });
      button.addEventListener('focus', () => {
        if (!button.matches(':focus-visible')) return;
        const overflow = camera.clientWidth - exterior.clientWidth;
        if (overflow > 0) pan = clamp((Number(button.dataset.x) * camera.clientWidth - exterior.clientWidth / 2) / overflow, 0, 1);
        layout();
      });
      buttons.push(button);
      windows.append(button);
    }
  }

  function layout() {
    if (!active) return;
    const width = exterior.clientWidth;
    const height = exterior.clientHeight;
    const scale = Math.max(width / 890, height / 520);
    const photoWidth = 890 * scale;
    const photoHeight = 520 * scale;
    const left = -(photoWidth - width) * pan;
    const top = -(photoHeight - height) * .5;
    camera.style.width = `${photoWidth}px`;
    camera.style.height = `${photoHeight}px`;
    camera.style.left = `${left}px`;
    camera.style.top = `${top}px`;
    // Keep room targets registered to the front façade throughout the short orbit.
    for (const button of buttons) {
      const x = Number(button.dataset.x);
      const shift = -angle * .018 * x;
      button.style.left = `${(x + shift) * 100}%`;
      button.style.top = `${(Number(button.dataset.y) - angle * .015) * 100}%`;
      button.style.width = `${(x < .15 ? .073 : .043) * photoWidth}px`;
      button.style.height = `${.076 * photoHeight}px`;
    }
  }

  function seek() {
    if (!ready || video.seeking || busy) return;
    const time = angle * Math.max(0, video.duration - .035);
    if (Math.abs(video.currentTime - time) > .035) video.currentTime = time;
  }
  video.addEventListener('seeked', seek);
  video.addEventListener('loadeddata', () => {
    ready = true;
    seek();
    video.classList.add('is-ready');
  });
  video.addEventListener('error', () => video.classList.remove('is-ready'));

  function move(amount) {
    if (busy) return;
    if (inside) { roomView?.rotate(amount * 55); return; }
    angle = clamp(angle + amount, 0, 1);
    pan = clamp(pan + amount * .6, 0, 1);
    seek();
    layout();
  }

  async function enter(button = buttons[8]) {
    if (busy || inside) return;
    busy = true;
    const stamp = ++generation;
    dialog.classList.add('is-entering');
    windows.inert = true;
    const box = button.getBoundingClientRect();
    const bounds = camera.getBoundingClientRect();
    camera.style.transformOrigin = `${box.left + box.width / 2 - bounds.left}px ${box.top + box.height / 2 - bounds.top}px`;
    const duration = reduced.matches ? 0 : 1600;
    const flight = camera.animate([
      { transform: 'scale(1)', filter: 'brightness(1)' },
      { transform: 'scale(5)', filter: 'brightness(.7)' },
    ], { duration, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
    const roomImage = room.querySelector('img');
    await Promise.all([flight.finished.catch(() => {}), roomImage.decode().catch(() => {})]);
    if (stamp !== generation || !active) return;
    room.hidden = false;
    inside = true;
    caption.innerHTML = '<p>HOTEL · BEMUTATÓSZOBA</p><h2>Érezd magad otthon.</h2><span>Húzd a képet a körbenézéshez.</span>';
    back.querySelector('span').textContent = 'Vissza a hotel elé';
    dialog.querySelector('.hotel-cinema__enter').hidden = true;
    const reveal = room.animate([{opacity: 0}, {opacity: 1}], {duration: reduced.matches ? 0 : 650, fill: 'forwards'});
    const { mountRoom } = await import('./room-view.js');
    if (stamp === generation && active) roomView = mountRoom(panorama);
    await reveal.finished.catch(() => {});
    if (stamp !== generation || !active) return;
    flight.cancel();
    exterior.hidden = true;
    busy = false;
    dialog.classList.remove('is-entering');
    dialog.classList.add('is-inside');
    (panorama.querySelector('canvas') || back).focus({preventScroll:true});
  }

  function showExterior() {
    generation++;
    roomView?.destroy();
    roomView = null;
    inside = false;
    busy = false;
    exterior.hidden = false;
    room.hidden = true;
    windows.inert = false;
    dialog.classList.remove('is-inside', 'is-entering');
    camera.getAnimations().forEach(animation => animation.cancel());
    caption.innerHTML = '<p>HOTEL · GYIMES</p><h2>Válassz egy szobát.</h2><span>Húzd a nézetet, majd kattints egy ablakra.</span>';
    back.querySelector('span').textContent = 'Vissza a panorámához';
    dialog.querySelector('.hotel-cinema__enter').hidden = false;
    layout();
    seek();
  }

  function close() {
    if (inside && !busy) { showExterior(); back.focus(); }
    else if (!busy) onClose();
  }
  back.addEventListener('click', close);
  dialog.querySelector('.hotel-cinema__close').addEventListener('click', onClose);
  dialog.querySelector('.hotel-cinema__enter').addEventListener('click', () => enter());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.querySelectorAll('[data-camera]').forEach(button => button.addEventListener('click', () => {
    const command = button.dataset.camera;
    if (command === 'reset') {
      if (inside) roomView?.reset();
      else { angle = 0; pan = .5; layout(); seek(); }
    } else move(command === 'left' ? -.2 : .2);
  }));

  exterior.addEventListener('pointerdown', event => {
    if (busy || event.button !== 0) return;
    dragging = {id:event.pointerId, x:event.clientX, start:event.clientX};
    moved = false;
  });
  exterior.addEventListener('pointermove', event => {
    if (dragging?.id !== event.pointerId) return;
    if (Math.abs(event.clientX - dragging.start) > 5) moved = true;
    if (moved) move(-(event.clientX - dragging.x) / exterior.clientWidth);
    dragging.x = event.clientX;
  });
  const pointerEnd = () => { dragging = null; setTimeout(() => { moved = false; }, 0); };
  window.addEventListener('pointerup', pointerEnd);
  exterior.addEventListener('pointercancel', pointerEnd);
  dialog.addEventListener('keydown', event => {
    if (inside || busy || !['ArrowLeft', 'ArrowRight', 'Enter'].includes(event.key)) return;
    if (event.target.closest('button')) return;
    event.preventDefault();
    if (event.key === 'Enter') enter();
    else move(event.key === 'ArrowLeft' ? -.1 : .1);
  });
  new ResizeObserver(layout).observe(dialog);
  drawIcons();
  poster.addEventListener('load', layout);

  return {
    open() {
      if (active) return;
      previousFocus = document.activeElement;
      bodyOverflow = document.body.style.overflow;
      active = true;
      document.body.style.overflow = 'hidden';
      dialog.showModal();
      showExterior();
      if (!video.src) video.src = media('hotel-orbit.mp4');
      layout();
      back.focus({preventScroll:true});
    },
    close() {
      if (!active) return;
      active = false;
      generation++;
      camera.getAnimations().forEach(animation => animation.cancel());
      roomView?.destroy();
      roomView = null;
      dialog.close();
      document.body.style.overflow = bodyOverflow;
      previousFocus?.focus({preventScroll:true});
    },
  };
}
