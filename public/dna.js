const video = document.querySelector('.hero-dna');
const button = document.querySelector('.hero-motion');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let visible = false;
let requested = !reducedMotion.matches;
let attempt = 0;
let failed = false;

function updateButton() {
  button.textContent = video.paused ? 'Play animation' : 'Pause animation';
}

async function syncPlayback() {
  const current = ++attempt;
  if (!requested || !visible || document.hidden || failed) {
    video.pause();
    updateButton();
    return;
  }

  if (!video.hasAttribute('src')) {
    video.src = video.dataset.video;
  }

  try {
    await video.play();
  } catch (error) {
    if (current === attempt && error.name !== 'AbortError') {
      requested = false;
    }
  }

  if (current === attempt) updateButton();
}

if (video.canPlayType('video/mp4; codecs="avc1.42E01E"')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    requested = video.paused;
    syncPlayback();
  });
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  video.addEventListener('error', () => {
    failed = true;
    button.hidden = true;
  });
  reducedMotion.addEventListener('change', () => {
    requested = !reducedMotion.matches;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(video.closest('.hero'));
  updateButton();
}
