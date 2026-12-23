'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 760px)');

function setLabel(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

const menuToggle = $('#menu-button');
function openMenu(open) {
  $('.site-header').classList.toggle('menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  setLabel(menuToggle, open ? 'Закрыть меню' : 'Открыть меню');
  $('#menu').inert = !open;
  $('main').inert = open;
  $('footer').inert = open;
}
menuToggle.addEventListener('click', () => openMenu($('#menu').inert));
mobile.addEventListener('change', () => openMenu(false));
$$('.site-header a').forEach(link => link.addEventListener('click', () => openMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#menu').inert) {
    openMenu(false);
    menuToggle.focus();
  }
});

// All call actions apply to the two prepared frames only.
const demo = $('#demo');
const viewer = $('#viewer');
const expand = $('.expand');
const notice = $('#demo-status');
const pip = $('.pip');
const mic = $('[data-command="mic"]');
const video = $('[data-command="video"]');
const end = $('[data-command="end"]');
const restart = $('[data-command="restart"]');
const portraits = [
  { src: 'media/avatar.webp', label: 'Ваш двойник', short: 'Двойник', alt: $('.main-image').alt },
  { src: 'media/camera.webp', label: 'Ваша камера', short: 'Вы', alt: 'Анна дома в серой толстовке на диване' },
];
let current = 0;
function selectPortrait(index) {
  current = index;
  const portrait = portraits[index];
  $('.main-image').src = portrait.src;
  $('.main-image').alt = portrait.alt;
  $('.pip img').src = portraits[1-index].src;
  $('#pip-label').textContent = portraits[1-index].short;
  pip.setAttribute('aria-label', portraits[1-index].short + '. Поменять местами камеру и двойника');
  $('#who').textContent = portrait.label;
  notice.textContent = 'На основном экране показан кадр «' + portrait.label + '».';
  if (!reduced.matches) {
    $('.main-image').animate([{opacity: .45}, {opacity: 1}], {duration: 500, easing: 'cubic-bezier(.22,1,.36,1)'});
  }
}
function toggleDevice(button, off) {
  const isMic = button === mic;
  const name = isMic ? 'microphone' : 'video-camera';
  button.setAttribute('aria-pressed', String(off));
  button.querySelector('use').setAttribute('href', '#' + name + (off ? '-slash' : ''));
  setLabel(button, (off ? 'Включить ' : 'Выключить ') + (isMic ? 'микрофон' : 'видео') + ' в демо');
  if (isMic) {
    demo.classList.toggle('is-muted', off);
    notice.textContent = off ? 'Микрофон в демо выключен' : 'Микрофон в демо включён';
  } else {
    $('.offscreen').hidden = !off;
    $('.main-image').hidden = pip.hidden = off;
    notice.textContent = off ? 'Видео в демо выключено' : 'Видео в демо включено';
  }
}
pip.addEventListener('click', () => selectPortrait(1-current));
for (const button of [mic, video]) {
  button.addEventListener('click', () => toggleDevice(button, button.getAttribute('aria-pressed') !== 'true'));
}
function endDemo(finished) {
  $('.ended').hidden = !finished;
  for (const selector of ['.controls', '.badge', '.offscreen', '.main-image', '.pip']) {
    $(selector).hidden = finished;
  }
  if (!finished) {
    selectPortrait(0);
    toggleDevice(mic, false);
    toggleDevice(video, false);
  }
  notice.textContent = finished ? 'Пример звонка завершён' : 'Пример звонка включён';
  (finished ? restart : mic).focus({preventScroll:true});
}
end.addEventListener('click', () => endDemo(true));
restart.addEventListener('click', () => endDemo(false));
function placeDemo(enlarged) {
  (enlarged ? viewer : $('.demo-wrap')).append(demo);
  setLabel(expand, enlarged ? 'Свернуть демо' : 'Развернуть демо');
  expand.querySelector('use').setAttribute('href', enlarged ? '#arrows-in-simple' : '#arrows-out-simple');
}
expand.addEventListener('click', () => {
  if (viewer.open) return viewer.close();
  $('.demo-wrap').style.height = demo.offsetHeight + 'px';
  placeDemo(true);
  viewer.showModal();
  expand.focus({preventScroll:true});
});
viewer.addEventListener('close', () => {
  placeDemo(false);
  $('.demo-wrap').style.height = '';
  expand.focus({preventScroll:true});
});
for (const dialog of $$('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      dialog.close();
    }
  });
}
$$('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$$('[data-policy]').forEach(button => button.addEventListener('click', () => $('#' + button.dataset.policy).showModal()));

// Reveal sections once. The word sequence and location indicator share a frame.
const links = $$('.site-header a');
const sections = ['#home','#features','#how','#faq'].map($);
const tagline = $('#tagline');
const words = [];
for (const node of [...tagline.childNodes]) {
  if (node.nodeType !== Node.TEXT_NODE) continue;
  const parts = node.textContent.split(/(\s+)/).map(word => {
    if (!word.trim()) return word;
    const span = document.createElement('span');
    span.textContent = word;
    words.push(span);
    return span;
  });
  node.replaceWith(...parts);
}
let currentId, frame;
function updateScroll() {
  frame = null;
  const active = sections.filter(section => section.getBoundingClientRect().top < innerHeight * .42).at(-1) || sections[0];
  if (currentId !== active.id) {
    currentId = active.id;
    for (const link of links) {
      if (link.hash === '#' + currentId) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  const position = tagline.getBoundingClientRect().top;
  const progress = (innerHeight * .84 - position) / (innerHeight * .32);
  words.forEach((word,index) => word.classList.toggle('waiting', !reduced.matches && index >= progress * words.length));
}
function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', scheduleScroll, {passive: true});
window.addEventListener('resize', scheduleScroll);
reduced.addEventListener('change', scheduleScroll);
updateScroll();

if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('reveal');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -5% 0px'});
  for (const section of $$('[data-reveal]')) {
    if (section.getBoundingClientRect().top > innerHeight) {
      section.classList.add('reveal');
      observer.observe(section);
    }
  }
}

for (const summary of $$('summary')) {
  summary.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#plus"/></svg>');
}
for (const height of [8,16,24,16,12,8,16,32,24,12,16,24,32,40,24,16,8,16,24,12,8,12,16,8,4]) {
  const bar = document.createElement('i');
  bar.style.setProperty('--length',height+'px');
  $('#level').append(bar);
}

// Both versions of the portrait stay on the device.
const comparison = $('#comparison');
const range = $('#compare-range');
const choices = $$('[data-pos]');
function drawComparison() {
  const value = Number(range.value);
  $('.compare-photos').style.setProperty('--divide', value + '%');
  range.setAttribute('aria-valuetext', 'Камера ' + value + '%, двойник ' + (100 - value) + '%');
  for (const button of choices) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.pos) === value));
  }
}
range.addEventListener('input', drawComparison);
for (const choice of choices) {
  choice.addEventListener('click', () => {
    range.value = choice.dataset.pos;
    drawComparison();
  });
}
for (const button of $$('[data-compare]')) {
  button.addEventListener('click', () => {
    openMenu(false);
    range.value = '50';
    drawComparison();
    comparison.showModal();
    range.focus({ preventScroll: true });
    comparison.scrollTop = 0;
  });
}
