const video = document.querySelector('.hero-dna');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;

function syncPlayback() {
  if (video.ended || video.error || reducedMotion.matches || !visible || document.hidden) {
    video.pause();
    return;
  }

  if (!video.hasAttribute('src')) {
    video.src = video.dataset.video;
    // The six-second clip plays once in 4.8 seconds without a playback control.
    video.playbackRate = 1.25;
  }
  video.play().catch(() => {
    // Autoplay restrictions leave the poster in place.
  });
}

if (video.canPlayType('video/mp4; codecs="avc1.64001F"')) {
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(video.closest('.hero'));
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
}
