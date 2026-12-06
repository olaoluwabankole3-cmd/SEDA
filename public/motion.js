(() => {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const select = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const media = gsap.matchMedia();

  media.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 900px)',
    finePointer: '(hover: hover) and (pointer: fine)',
  }, ({ conditions }) => {
    if (!conditions.motion) return;

    const listeners = [];
    function listen(element, event, handler) {
      element.addEventListener(event, handler);
      listeners.push(() => element.removeEventListener(event, handler));
    }

    function reveal(trigger, items, options = {}) {
      if (!items.length) return;
      const inView = trigger.getBoundingClientRect().top < innerHeight * .9;
      if (inView && !options.onLoad) return;
      const tween = gsap.from(items, {
        opacity: options.opacity ?? 0,
        y: options.distance ?? (conditions.desktop ? 30 : 20),
        yPercent: options.percent ?? 0,
        duration: options.duration ?? .68,
        stagger: options.stagger ?? .075,
        ease: 'power3.out',
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger,
          start: 'top 95%',
          once: true,
        },
      });
      if (trigger.querySelector('a, button, input, select, textarea')) {
        listen(trigger, 'focusin', () => tween.progress(1));
      }
    }

    for (const [index, card] of select('.fact-card').entries()) {
      reveal(card, [card], {
        onLoad: true,
        distance: 24,
        duration: .56 + index * .09,
      });
    }

    for (const section of select('.section')) {
      reveal(section, select('.eyebrow', section), { distance: 18 });
      reveal(section, select('.heading-line > span', section), {
        distance: 0,
        percent: 102,
        opacity: 1,
        stagger: .095,
        duration: .84,
      });
    }
    for (const intro of select('.section-intro')) {
      reveal(intro, select(':scope > p', intro), { distance: 19 });
    }

    const cards = select('.service-card');
    if (conditions.desktop) {
      reveal(document.querySelector('.service-grid'), cards, { distance: 40, stagger: .13, duration: .78 });
    } else {
      cards.forEach((card) => reveal(card, [card], { distance: 24 }));
    }

    const story = document.querySelector('.about-story');
    reveal(story, select(':scope > p:not(.eyebrow)', story), { distance: 15 });
    for (const principle of select('.principles article')) {
      reveal(principle, select(':scope > *', principle), { distance: 18 });
    }
    gsap.from('.principles-track span', {
      scaleY: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.principles',
        start: 'top 83%',
        end: 'bottom 52%',
        scrub: .45,
      },
    });

    const leaderImage = document.querySelector('.leadership-media');
    reveal(leaderImage, [leaderImage], { distance: 25 });
    if (conditions.desktop) {
      gsap.fromTo('.leadership-photo',
        { scale: 1.19, yPercent: -5 },
        {
          yPercent: 5,
          ease: 'none',
          scrollTrigger: {
            trigger: '#leadership',
            start: 'top bottom',
            end: 'bottom top',
            scrub: .8,
          },
        }
      );
    }

    const leadershipCopy = document.querySelector('.leadership-copy');
    reveal(leadershipCopy, select('p', leadershipCopy), { distance: 23, stagger: .105 });

    const differences = select('.difference-grid article');
    if (conditions.desktop) {
      reveal(document.querySelector('.difference-grid'), differences, { distance: 32, stagger: .105 });
    } else {
      differences.forEach((card) => reveal(card, [card]));
    }

    const values = document.querySelector('.values');
    reveal(values, select('h3, li', values), { distance: 13, stagger: .055 });

    const contact = document.querySelector('.contact-grid');
    reveal(contact, select(':scope > div > p:not(.eyebrow), form', contact), { distance: 22 });

    gsap.to('.page-progress', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: .25 },
    });

    if (conditions.finePointer) {
      for (const card of cards) {
        const icon = card.querySelector('.icon');
        function move(event) {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--light-x', `${event.clientX - rect.left}px`);
          card.style.setProperty('--light-y', `${event.clientY - rect.top}px`);
        }
        const enter = () => gsap.to(icon, { y: -4, rotate: -6, duration: .28, ease: 'power2.out', overwrite: 'auto' });
        const leave = () => gsap.to(icon, { y: 0, rotate: 0, duration: .36, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' });
        listen(card, 'pointerenter', enter);
        listen(card, 'pointermove', move);
        listen(card, 'pointerleave', leave);
        listeners.push(() => {
          gsap.killTweensOf(icon);
          icon.style.removeProperty('transform');
          card.style.removeProperty('--light-x');
          card.style.removeProperty('--light-y');
        });
      }
    }

    return () => listeners.forEach((remove) => remove());
  });
})();
