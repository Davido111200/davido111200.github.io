'use strict';

const root = document.documentElement;
const themeButton = document.querySelector('#themeBtn');
const themes = ['light', 'dark', 'auto'];
const themeIcons = {light: 'moon', dark: 'monitor', auto: 'sun'};

function setTheme(theme) {
  root.dataset.theme = theme;
  const next = themes[(themes.indexOf(theme) + 1) % themes.length];
  const label = 'Switch to ' + (next === 'auto' ? 'system' : next) + ' theme';
  themeButton.title = label;
  themeButton.setAttribute('aria-label', label);
  themeButton.querySelector('use').setAttribute('href', '#' + themeIcons[theme]);
}

setTheme(root.dataset.theme || 'light');
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  setTheme(themes[(themes.indexOf(root.dataset.theme) + 1) % themes.length]);
  try { localStorage.setItem('theme-pref-vdd', root.dataset.theme); } catch {}
});

// The small-screen menu stays in normal document order for keyboard users.
const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
const header = document.querySelector('.masthead');
const navLinks = [...nav.querySelectorAll('a')];
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.querySelector('path').setAttribute('d', open ? 'M5 5l14 14M5 19 19 5' : 'M3 8h18M3 16h18');
}
menu.hidden = false;
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (menu.getAttribute('aria-expanded') === 'true' && !menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) showMenu(false);
});

// Limit the initial list to recent news. All entries are available without JS.
const newsToggle = document.querySelector('#newsToggle');
const news = document.querySelectorAll('#newsList > li');
const latestCount = 4;
function expandNews(open) {
  news.forEach((item, index) => { item.hidden = !open && index >= latestCount; });
  newsToggle.setAttribute('aria-expanded', String(open));
  newsToggle.querySelector('span').textContent = open ? 'Show less' : 'All news (' + news.length + ')';
}
if (news.length > latestCount) {
  newsToggle.hidden = false;
  expandNews(false);
  newsToggle.addEventListener('click', () => expandNews(newsToggle.getAttribute('aria-expanded') === 'false'));
}

const papers = [...document.querySelectorAll('#papers article')];
const filters = document.querySelector('.filters');
const filterButtons = filters.querySelectorAll('button');
function selectTopic(topic) {
  for (const paper of papers) {
    paper.hidden = topic !== 'all' && !paper.dataset.topics.split(' ').includes(topic);
  }
  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
  }
  const count = papers.filter(p => !p.hidden).length;
  document.querySelector('#results').textContent = count + ' publications shown';
}
filters.hidden = false;
for (const control of document.querySelectorAll('[data-topic]')) {
  control.addEventListener('click', event => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) selectTopic(control.dataset.topic);
  });
}
document.querySelector('#nav a[href="#publications"]').addEventListener('click', () => selectTopic('all'));

// Reveal a deep link even if its paper has been filtered out.
function revealPaper() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('#papers article[hidden]')) {
    selectTopic('all');
    target.scrollIntoView();
  }
}
window.addEventListener('hashchange', revealPaper);
document.querySelector('#newsList').addEventListener('click', event => {
  if (event.target.closest('a[href^="#"]')) selectTopic('all');
});

const sections = navLinks.map(link => document.getElementById(link.hash.slice(1)));
function markLocation() {
  const threshold = header.offsetHeight + 50;
  const atEnd = Math.ceil(window.scrollY + innerHeight) >= root.scrollHeight;
  let index = 0;
  for (let i = 1; i < sections.length; i++) {
    const top = sections[i].getBoundingClientRect().top;
    if (top <= threshold && (top !== sections[i - 1].getBoundingClientRect().top || location.hash === navLinks[i].hash)) index = i;
  }
  if (atEnd) {
    // Multiple short sections can share the last screen on a tall display.
    const destination = document.getElementById(location.hash.slice(1));
    const selected = sections.findIndex(section => section.contains(destination) && section.getBoundingClientRect().top >= header.offsetHeight);
    index = selected < 0 ? sections.length - 1 : selected;
  }
  navLinks.forEach((link, i) => {
    if (link.hasAttribute('aria-current') === (i === index)) return;
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markLocation, {passive:true});
window.addEventListener('resize', markLocation);
window.addEventListener('hashchange', markLocation);
markLocation();

document.querySelector('#year').textContent = new Date().getFullYear();
const copy = document.querySelector('#copyBtn');
const statusText = document.querySelector('#copyLabel');
copy.hidden = false;
let clearStatus;
copy.addEventListener('click', async () => {
  const address = document.querySelector('.email a');
  try {
    await navigator.clipboard.writeText(address.textContent);
    statusText.textContent = 'Email address copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(address);
    statusText.textContent = 'Address selected. Use your device’s copy command.';
  }
  clearTimeout(clearStatus);
  clearStatus = setTimeout(() => { statusText.textContent = ''; }, 3000);
});
