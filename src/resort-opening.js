import './resort-opening.css';

const frames = {
  landscape: {
    x: [.22, .83], y: [.19, .85],
    pins: { hotel: [.425, .68], wellness: [.53, .56], bob: [.35, .29], ski: [.22, .30] },
  },
  portrait: {
    x: [.32, .91], y: [.38, .66],
    pins: { hotel: [.55, .60], wellness: [.68, .555], bob: [.51, .44], ski: [.31, .445] },
  },
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const ease = (value) => value * value * (3 - 2 * value);

function placeImage(view, size, bounds, progress) {
  const [start, end] = bounds;
  const center = .5 + ((start + end) / 2 - .5) * progress;
  const target = view / 2 - size * center;
  const margin = view * .035;
  const min = Math.max(view - size, margin - start * size);
  const max = Math.min(0, view - margin - end * size);
  return min <= max ? clamp(target, min, max) : clamp(target, view - size, 0);
}

export function mountOpening(opening, onChoose) {
  const stage = opening.querySelector('.resort-opening__stage');
  const image = opening.querySelector('.resort-opening__image');
  const destinations = opening.querySelector('#resort-destinations');
  const links = [...destinations.querySelectorAll('[data-opening-destination]')];
  const cue = opening.querySelector('.resort-opening__cue');
  const skip = opening.querySelector('.resort-opening__skip');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = 0;
  let focusOnArrival = false;
  let arrived = false;
  let entering = false;

  function travel() {
    return Math.max(0, opening.offsetHeight - stage.offsetHeight);
  }

  function paint() {
    pending = 0;
    if (entering) return;
    const distance = travel();
    const offset = -opening.getBoundingClientRect().top;
    const progress = distance ? clamp(offset / distance, 0, 1) : 1;
    const advance = motion.matches ? 0 : ease(clamp((progress - .035) / .86, 0, 1));
    const atEnd = motion.matches || offset >= distance - 1;

    stage.style.setProperty('--opening-progress', advance);
    if (atEnd !== arrived) {
      arrived = atEnd;
      opening.classList.toggle('is-arrived', arrived);
      if (!arrived && destinations.contains(document.activeElement)) {
        skip.focus({ preventScroll: true });
      }
      destinations.inert = !arrived;
      cue.inert = arrived;
    }
    if (arrived && focusOnArrival) {
      focusOnArrival = false;
      links[0].focus({ preventScroll: true });
    }

    const { naturalWidth, naturalHeight } = image;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!naturalWidth || !naturalHeight || !width || !height) return;
    const frame = naturalHeight > naturalWidth ? frames.portrait : frames.landscape;
    const verticalBounds = frame === frames.landscape && width / height >= 2.15
      ? [.29, .84] : frame.y;
    const cover = Math.max(width / naturalWidth, height / naturalHeight);
    const baseWidth = naturalWidth * cover;
    const baseHeight = naturalHeight * cover;
    const maxZoom = Math.max(1, Math.min(1.48,
      width * .94 / (baseWidth * (frame.x[1] - frame.x[0])),
      height * .92 / (baseHeight * (verticalBounds[1] - verticalBounds[0]))));
    const scale = 1 + (maxZoom - 1) * advance;
    const imageWidth = baseWidth * scale;
    const imageHeight = baseHeight * scale;
    const left = placeImage(width, imageWidth, frame.x, advance);
    const top = placeImage(height, imageHeight, verticalBounds, advance);
    image.style.width = `${baseWidth}px`;
    image.style.height = `${baseHeight}px`;
    image.style.transform = `translate3d(${left}px, ${top}px, 0) scale(${scale})`;
    for (const link of links) {
      const [x, y] = frame.pins[link.dataset.openingDestination];
      link.style.setProperty('--pin-x', `${left + x * imageWidth}px`);
      link.style.setProperty('--pin-y', `${top + y * imageHeight}px`);
    }
  }

  function requestPaint() {
    if (!pending) pending = requestAnimationFrame(paint);
  }

  function finish(animate) {
    focusOnArrival = animate;
    window.scrollTo({
      top: window.scrollY + opening.getBoundingClientRect().top + travel(),
      behavior: animate && !motion.matches ? 'smooth' : 'instant',
    });
    requestPaint();
  }

  for (const link of [cue, skip]) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      finish(true);
    });
  }
  for (const link of links) {
    link.addEventListener('click', async (event) => {
      if (entering || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !arrived) return;
      event.preventDefault();
      entering = true;
      opening.classList.add('is-entering');
      destinations.inert = true;
      const frame = image.naturalHeight > image.naturalWidth ? frames.portrait : frames.landscape;
      const [x, y] = frame.pins[link.dataset.openingDestination];
      const imageBox = image.getBoundingClientRect();
      const stageBox = stage.getBoundingClientRect();
      const centerX = imageBox.left - stageBox.left + imageBox.width * x;
      const centerY = imageBox.top - stageBox.top + imageBox.height * y;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
      const zoom = link.dataset.openingDestination === 'hotel' ? 1.65 : 2.1;
      const duration = motion.matches ? 0 : 1100;
      const animation = image.animate([
        { transform: image.style.transform },
        { transform: `translate3d(${stage.clientWidth / 2 + (matrix.e - centerX) * zoom}px, ${stage.clientHeight / 2 + (matrix.f - centerY) * zoom}px, 0) scale(${matrix.a * zoom})` },
      ], { duration, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'forwards' });
      await animation.finished;
      const snapshot = stage.cloneNode(true);
      snapshot.className = 'resort-arrival-snapshot';
      snapshot.replaceChildren(snapshot.querySelector('picture'), snapshot.querySelector('.resort-opening__shade'));
      snapshot.inert = true;
      snapshot.setAttribute('aria-hidden', 'true');
      snapshot.querySelector('.resort-opening__image').style.transform = getComputedStyle(image).transform;
      document.body.append(snapshot);
      onChoose(link.dataset.openingDestination, link.hash);
      const reveal = snapshot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: motion.matches ? 0 : 650, easing: 'ease-out' });
      reveal.finished.then(() => snapshot.remove());
      animation.cancel();
      opening.classList.remove('is-entering');
      entering = false;
      destinations.inert = false;
    });
  }

  window.addEventListener('scroll', requestPaint, { passive: true });
  new ResizeObserver(requestPaint).observe(stage);
  motion.addEventListener('change', requestPaint);
  image.addEventListener('load', requestPaint);
  paint();

  return { finish };
}
