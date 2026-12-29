'use strict';
const header = document.querySelector('header');
const menuToggle = header.querySelector('.menu-toggle');
const navigation = document.getElementById('primary-navigation');
const mobileMenu = window.matchMedia('(max-width: 820px)');
const setMenuOpen = (open, returnFocus = false) => {
  header.classList.toggle('menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (returnFocus) menuToggle.focus();
};
header.classList.add('menu-ready');
menuToggle.hidden = false;
menuToggle.addEventListener('click', () => setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true'));
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false, true);
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenuOpen(false);
});
mobileMenu.addEventListener('change', () => setMenuOpen(false));

// Reveal the linked definition before the browser scrolls to it.
function showDefinition(hash) {
  const definition = document.getElementById(hash.slice(1));
  if (definition instanceof HTMLDetailsElement) definition.open = true;
}
document.querySelectorAll('.counter a').forEach(link => {
  link.addEventListener('click', () => showDefinition(link.hash));
});
window.addEventListener('hashchange', () => showDefinition(location.hash));
showDefinition(location.hash);

// The chart is rendered at build time. Enable precise day-by-day inspection
// with the native slider for touch and keyboard, plus mouse hover.
const dateLabel = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
});
for (const chart of document.querySelectorAll('.history')) {
  const slider = chart.querySelector('input');
  const cursor = chart.querySelector('.cursor');
  const reading = chart.querySelector('.reading');
  const points = JSON.parse(chart.dataset.points);
  const start = Date.parse(chart.dataset.start);
  const update = () => {
    const day = slider.valueAsNumber;
    const count = points.findLast(([at]) => at <= day)[1];
    const label = dateLabel.format(start + day * 86400000);
    cursor.classList.toggle('near-count', day / slider.max < 0.4);
    cursor.style.setProperty('--pos', (100 * day / slider.max) + '%');
    cursor.style.setProperty('--level', (100 - 100 * count / chart.dataset.ceiling) + '%');
    reading.textContent = label + ' · ' + count;
    slider.setAttribute('aria-valuetext', label + ', ' + count);
  };
  const show = () => {
    update();
    cursor.hidden = false;
  };
  update();
  slider.hidden = false;
  slider.addEventListener('focus', show);
  slider.addEventListener('input', show);
  slider.addEventListener('blur', () => { cursor.hidden = true; });
  slider.addEventListener('keydown', event => {
    if (event.key === 'Escape') cursor.hidden = true;
  });
  slider.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    const { left, width } = chart.getBoundingClientRect();
    slider.value = Math.round((event.clientX - left) / width * slider.max);
    show();
  });
  slider.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !slider.matches(':focus-visible')) cursor.hidden = true;
  });
}
