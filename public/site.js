const menuButton = document.querySelector('.menu-button');
const menuLabel = menuButton.querySelector('.menu-label');
const nav = document.querySelector('#primary-nav');
const header = menuButton.closest('.site-header');
const smallScreen = window.matchMedia('(max-width: 800px)');
const phoneScreen = window.matchMedia('(max-width: 600px)');
const menuScrim = header.querySelector('.menu-scrim');
header.dataset.menuReady = '';

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuLabel.textContent = phoneScreen.matches && open ? 'Close' : 'Menu';
  nav.hidden = smallScreen.matches && !open;
  menuScrim.hidden = !phoneScreen.matches || !open;
}

function syncMenu() {
  menuButton.hidden = !smallScreen.matches;
  setMenu(false);
}

menuButton.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});
nav.addEventListener('click', (event) => {
  if (event.target.closest('a') && smallScreen.matches) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && smallScreen.matches && !nav.hidden) {
    menuButton.focus();
    setMenu(false);
  }
});
document.addEventListener('pointerdown', (event) => {
  if (smallScreen.matches && !nav.hidden && !header.contains(event.target)) {
    setMenu(false);
  }
});
menuScrim.addEventListener('click', () => {
  setMenu(false);
  menuButton.focus();
});
header.addEventListener('focusout', (event) => {
  if (phoneScreen.matches && !nav.hidden && event.relatedTarget && !header.contains(event.relatedTarget)) {
    setMenu(false);
  }
});
smallScreen.addEventListener('change', syncMenu);
phoneScreen.addEventListener('change', syncMenu);
syncMenu();

const serviceToggles = document.querySelectorAll('.service-toggle');
function updateService(toggle, open) {
  const details = document.getElementById(toggle.getAttribute('aria-controls'));
  toggle.hidden = !phoneScreen.matches;
  toggle.setAttribute('aria-expanded', String(open));
  details.hidden = phoneScreen.matches && !open;
}
function syncServices() {
  serviceToggles.forEach((toggle) => updateService(toggle, false));
}
serviceToggles.forEach((toggle) => {
  toggle.addEventListener('click', () => {
    updateService(toggle, toggle.getAttribute('aria-expanded') !== 'true');
  });
});
phoneScreen.addEventListener('change', syncServices);
syncServices();

const enquiry = document.querySelector('#enquiry');
const draft = document.querySelector('#enquiry-draft');
const status = document.querySelector('#enquiry-status');
enquiry.hidden = false;

document.querySelectorAll('[data-sector]').forEach((link) => {
  link.addEventListener('click', () => {
    enquiry.elements.sector.value = link.dataset.sector;
    draft.hidden = true;
    status.textContent = '';
  });
});

enquiry.addEventListener('input', () => {
  draft.hidden = true;
  status.textContent = '';
});

enquiry.addEventListener('submit', async (event) => {
  event.preventDefault();
  const fields = new FormData(enquiry);
  const name = fields.get('name').trim();
  const organisation = fields.get('organisation').trim();
  const sector = fields.get('sector');
  const challenge = fields.get('challenge').trim();
  if (!name || !organisation || !challenge) {
    status.textContent = 'Enter your name, organisation, and what you would like to improve.';
    return;
  }

  const text = [
    'Consulting enquiry for Ṣẹ̀dá Consulting',
    '',
    'Name: ' + name,
    'Organisation: ' + organisation,
    'Sector: ' + sector,
    '',
    'What we would like to improve',
    challenge
  ].join('\n');

  if (event.submitter?.value === 'download') {
    const file = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Seda-Consulting-Enquiry.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Your enquiry draft is ready in your downloads.';
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    status.textContent = 'Your enquiry was copied. You can paste it into a message.';
  } catch {
    draft.value = text;
    draft.hidden = false;
    draft.focus();
    draft.select();
    status.textContent = 'Your draft is selected and ready to copy.';
  }
});

const intro = document.querySelector('.brand-intro');
const pageRoot = document.documentElement;
if (pageRoot.hasAttribute('data-brand-intro')) {
  const dismissIntro = () => {
    pageRoot.removeAttribute('data-brand-intro');
    intro.removeEventListener('animationend', onIntroEnd);
    intro.removeEventListener('pointerdown', dismissIntro);
    window.removeEventListener('keydown', dismissIntro);
    window.removeEventListener('wheel', dismissIntro);
  };
  function onIntroEnd(event) {
    if (event.target === intro) dismissIntro();
  }
  intro.addEventListener('animationend', onIntroEnd);
  intro.addEventListener('pointerdown', dismissIntro);
  window.addEventListener('keydown', dismissIntro);
  window.addEventListener('wheel', dismissIntro, { passive: true });
}
