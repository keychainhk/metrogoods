(() => {

const mast = document.querySelector('.mast');
const banner = document.querySelector('.banner');
const links = [...document.querySelectorAll('.mast nav a')];
const sections = [...document.querySelectorAll('.scene')];
const stage = document.querySelector('.product-layer');
const details = [...stage.querySelectorAll('.product')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Each pair fades independently of the scroll transform on its parent.
const pairs = details.map(product => {
  const images = [...product.querySelectorAll('img')];
  let index = Math.random() < .5 ? 0 : 1;
  function show(next) {
    index = next;
    images.forEach((image, i) => image.setAttribute('aria-hidden', i !== index));
  }
  show(index);
  images.forEach((image, i) => {
    const fallback = () => {
      if (index === i) show(1 - i);
    };
    image.addEventListener('error', fallback);
    if (image.complete && !image.naturalWidth) fallback();
  });
  return () => {
    const other = images[1 - index];
    if (other.complete && other.naturalWidth) show(1 - index);
  };
});

let swapTimer;
function restartRotation() {
  clearInterval(swapTimer);
  if (document.hidden || reducedMotion.matches) return;
  swapTimer = setInterval(() => {
    if (activeIndex >= 0 && scrollY < pageEnd) pairs[activeIndex]();
  }, 4500);
}
document.addEventListener('visibilitychange', restartRotation);
reducedMotion.addEventListener('change', restartRotation);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ease = value => value * value * (3 - 2 * value);

let pendingFrame;
let bounds;
let pageEnd;
let viewportHeight;
let activeIndex = -1;
let lastScroll = scrollY;
let lastTime;
let velocity = 0;

function measure() {
  viewportHeight = innerHeight;
  bounds = sections.map(section => ({
    top: section.offsetTop,
    height: section.offsetHeight,
  }));
  const last = bounds.at(-1);
  pageEnd = last.top + last.height;
  scheduleUpdate();
}

function updateScrollState(time) {
  pendingFrame = undefined;
  const scroll = Math.max(0, scrollY);
  const elapsed = lastTime === undefined ? 16 : Math.max(8, time - lastTime);
  const speed = clamp((scroll - lastScroll) / elapsed, -2, 2);
  velocity += (speed - velocity) * Math.min(1, elapsed / 120);
  lastScroll = scroll;
  lastTime = time;

  const active = Math.max(0, bounds.findLastIndex(section => section.top <= scroll + 1));
  if (active !== activeIndex) {
    activeIndex = active;
    restartRotation();
    links.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  // Each transition occupies the end of the departing section and settles at the next anchor.
  const start = bounds[active];
  const next = bounds[active + 1];
  const distance = start.height * 0.70;
  const motion = !reducedMotion.matches;
  const progress = motion && next ? ease(clamp((scroll - start.top - start.height * 0.15) / distance)) : 0;
  const transitionDepth = 4 * progress * (1 - progress);
  const parallax = motion ? velocity * transitionDepth * 6 : 0;

  details.forEach((detail, index) => {
    const outgoing = index === active;
    const incoming = index === active + 1;
    const opacity = outgoing ? 1 - progress : incoming ? progress : 0;
    const wander = outgoing ? -progress : 1 - progress;

    detail.style.setProperty('--product-opacity', opacity);
    detail.style.setProperty('--pan-x', (wander * 65 + parallax) + 'px');
    detail.style.setProperty('--pan-y', (wander * 72 - parallax / 2) + 'px');
    detail.style.setProperty('--scale', 1 - Math.abs(wander) * 0.16);
    detail.style.setProperty('--tilt', (wander * 11) + 'deg');
    detail.style.setProperty('--focus', (transitionDepth * 2.2) + 'px');
  });

  const remaining = pageEnd - scroll;
  stage.style.setProperty('--stage-opacity', ease(clamp(remaining / (viewportHeight * 0.65))));

  const rise = Math.min(12, scroll * 0.12);
  mast.style.setProperty("--rise", motion ? -rise + "px" : "0px");
  const travel = Math.min(scroll, bounds[0].height) - rise;
  const opacity = 1 - ease(clamp(scroll / 145));
  banner.style.setProperty('--logo-opacity', motion ? opacity : 1);
  banner.style.setProperty('--logo-offset', motion ? travel + 'px' : '0px');

  if (motion && transitionDepth > 0 && Math.abs(velocity) > 0.015) scheduleUpdate();
}

function scheduleUpdate() {
  if (pendingFrame === undefined) pendingFrame = requestAnimationFrame(updateScrollState);
}

addEventListener('scroll', scheduleUpdate, { passive: true });
addEventListener('resize', measure);
reducedMotion.addEventListener('change', scheduleUpdate);

const resizeObserver = new ResizeObserver(measure);
sections.forEach(section => resizeObserver.observe(section));
measure();
})();

(() => {
  const bar = document.getElementById('socialFooter');
  const page = document.scrollingElement;
  let previous = window.scrollY;

  function showBar() {
    previous = window.scrollY;
    bar.classList.remove('is-scroll-hidden');
  }

  function updateBar() {
    const bottom = Math.max(0, page.scrollHeight - page.clientHeight);
    const current = Math.max(0, Math.min(window.scrollY, bottom));
    if (current <= 1 || current >= bottom - 1) {
      bar.classList.remove('is-scroll-hidden');
    } else if (current !== previous) {
      bar.classList.toggle('is-scroll-hidden', current > previous);
    }
    previous = current;
  }

  window.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('pageshow', showBar);
  window.addEventListener('resize', updateBar);
  new ResizeObserver(updateBar).observe(document.body);
})();
