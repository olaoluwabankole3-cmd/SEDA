const video = document.querySelector('.hero-dna');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function syncPlayback() {
  if (video.error || reducedMotion.matches) {
    video.pause();
    return;
  }

  if (!video.hasAttribute('src')) {
    video.src = video.dataset.video;
  }
  video.play().catch(() => {
    // Autoplay restrictions leave the poster in place.
  });
}

if (video.canPlayType('video/mp4; codecs="avc1.64001F"')) {
  reducedMotion.addEventListener('change', syncPlayback);
  syncPlayback();
}
