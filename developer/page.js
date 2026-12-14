'use strict';

// Carry only campaign information. A new tagged visit replaces the previous campaign.
function prepareCheckout() {
  const valid = /^(?:utm|(?:custom_)?utm_(?:source|medium|campaign|content|term|id|source_platform|creative_format|marketing_tactic)|yclid|gclid|fbclid|subid|ref)$/i;
  const sessionKey = 'mybotica:developer:attribution:v1';
  const tags = new URLSearchParams();
  function take(query) {
    for (const [k,v] of new URLSearchParams(query)) {
      if (!valid.test(k) || !v.trim() || /[{}<>\u0000-\u001f]/.test(v)) continue;
      const key = k.toLowerCase();
      tags.set(key, v.slice(0, key === 'utm' ? 2048 : 500));
    }
  }
  if (/^#\??(?:custom_)?utm[_=]/i.test(location.hash)) take(location.hash.slice(1));
  take(location.search);
  if (!tags.size) {
    try { take(sessionStorage.getItem(sessionKey) || ''); } catch {}
  }
  if (!tags.size) return;
  for (const part of ['source','medium','campaign','content','term']) {
    const key = 'utm_' + part;
    if (!tags.has(key) && tags.has('custom_' + key)) tags.set(key, tags.get('custom_' + key));
  }
  try { sessionStorage.setItem(sessionKey, tags.toString()); } catch {}
  for (const link of document.querySelectorAll('a[data-buy]')) {
    const target = new URL(link.href);
    for (const [key,value] of tags) target.searchParams.set(key, value);
    link.href = target.href;
  }
}
prepareCheckout();

const viewer = document.querySelector('.viewer');
const switches = viewer.querySelector('.switches');
const buttons = [...switches.querySelectorAll('button')];
function choose(selected) {
  for (const btn of buttons) {
    const match = btn === selected;
    btn.setAttribute('aria-selected', String(match));
    btn.tabIndex = match ? 0 : -1;
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !match;
  }
}
buttons.forEach((button, index) => {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.id = 'select-' + panel.id;
  button.setAttribute('role','tab');
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',button.id);
  button.addEventListener('click', () => choose(button));
  button.addEventListener('keydown', event => {
    const positions = { ArrowRight:index+1, ArrowLeft:index-1, Home:0, End:buttons.length-1 };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const next = buttons[(positions[event.key]+buttons.length)%buttons.length];
    choose(next);
    next.focus();
  });
});
switches.setAttribute('role','tablist');
choose(buttons[0]);
viewer.classList.add('ready');
switches.hidden = false;

const modal = document.querySelector('dialog');
if (modal.showModal) {
  for (const shot of document.querySelectorAll('.shot')) {
    shot.disabled = false;
    shot.addEventListener('click', () => {
      const photo = shot.querySelector('img').cloneNode();
      photo.loading = 'eager';
      document.querySelector('#zoom').replaceChildren(photo);
      modal.showModal();
    });
  }
  modal.addEventListener('click',e => { if (e.target === modal) modal.close(); });
}
document.querySelector('a[href="#payment"]').addEventListener('click', () => {
  document.getElementById('payment').open = true;
});
// Opening a short answer can collapse a much taller one above it.
for (const question of document.querySelectorAll('.files summary')) {
  question.addEventListener('click', () => {
    requestAnimationFrame(() => {
      if (!question.parentElement.open) return;
      const top = question.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * .65) {
        question.scrollIntoView({block:'start'});
      }
    });
  });
}
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('arriving');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px 24px'});
  document.querySelectorAll('.rise').forEach(el => observer.observe(el));
}
