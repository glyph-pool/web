type MotionCleanup = () => void;

function splitWords(element: HTMLElement): HTMLElement[] {
  const source = element.textContent?.trim() ?? '';
  if (source.length === 0) return [];
  const words = source.split(/\s+/);
  element.textContent = '';
  element.setAttribute('aria-label', source);
  const inners: HTMLElement[] = [];
  for (const word of words) {
    const mask = document.createElement('span');
    mask.className = 'hero-word';
    mask.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.className = 'hero-word-inner';
    inner.textContent = word;
    mask.append(inner);
    element.append(mask);
    element.append(document.createTextNode(' '));
    inners.push(inner);
  }
  return inners;
}

/**
 * Hero entrance and the page's two editorial reveals. Everything stays visible
 * without the module; motion only adds to a page that already reads.
 */
export function pageMotion(node: HTMLElement): { destroy: MotionCleanup } {
  let cleanup: MotionCleanup = () => {};

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    node.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.style.opacity = '1';
    });
    return { destroy: cleanup };
  }

  void (async () => {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const hero = node.querySelector<HTMLElement>('[data-hero]');
      if (hero) {
        const heading = hero.querySelector<HTMLElement>('[data-hero-headline]');
        const words = heading ? splitWords(heading) : [];
        const timeline = gsap.timeline({
          defaults: { ease: 'power3.out' },
          onComplete: () => {
            heading?.removeAttribute('aria-label');
          },
        });

        if (words.length > 0) {
          gsap.set(words, { yPercent: 112 });
          timeline.to(words, {
            yPercent: 0,
            duration: 0.9,
            stagger: 0.045,
          });
        }

        const items = hero.querySelectorAll<HTMLElement>('[data-hero-item]');
        if (items.length > 0) {
          gsap.set(items, { autoAlpha: 0, y: 14 });
          timeline.to(
            items,
            { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 },
            words.length > 0 ? 0.35 : 0.1,
          );
        }

        const scene = hero.querySelector<HTMLElement>('[data-hero-scene]');
        if (scene) {
          gsap.set(scene, { autoAlpha: 0, scale: 0.985 });
          timeline.to(scene, { autoAlpha: 1, scale: 1, duration: 1.1 }, 0.15);
        }
      }

      node.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: 22 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 82%', once: true },
          },
        );
      });

      node.querySelectorAll<HTMLElement>('[data-reveal-image]').forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(0 0 100% 0)' },
          {
            clipPath: 'inset(0 0 0% 0)',
            duration: 1.1,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: el, start: 'top 78%', once: true },
          },
        );
        el.classList.add('is-revealed');
      });
    }, node);

    cleanup = () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach((trigger) => {
        if (node.contains(trigger.trigger as Node)) trigger.kill();
      });
    };
  })();

  return { destroy: cleanup };
}
