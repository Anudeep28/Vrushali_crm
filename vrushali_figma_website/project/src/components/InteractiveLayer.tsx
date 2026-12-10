import { useEffect } from 'react';
import { track } from '@/lib/analytics';
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion';
import './tactile.css';

const CARD_SELECTOR =
  '.services-grid .service-card:not(.service-card-cta), .project-grid .project-card, .blog-grid .blog-card';

const MAGNET_SELECTOR =
  '.hero-actions .button-primary, .cta-banner .button-light, .cta-banner .button-outline-light';

const CTA_SELECTOR = '.button, .contact-card, .floating-action';

function resetCard(card: HTMLElement | null) {
  if (!card) return;
  card.classList.remove('is-tilting');
  card.style.transform = '';
  card.style.removeProperty('--mx');
  card.style.removeProperty('--my');
}

function resetMagnet(element: HTMLElement | null) {
  if (element) element.style.transform = '';
}

/**
 * Site-wide micro-3D layer: pointer tilt + glare on cards and a magnetic pull on hero/CTA actions.
 * Delegated from the document so it also works for cards rendered later (filters, search, carousel updates).
 */
export default function InteractiveLayer({ path }: { path: string }) {
  const reduced = usePrefersReducedMotion();

  // Conversion tracking is independent of motion and pointer preferences.
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const cta = target?.closest<HTMLElement>(CTA_SELECTOR);
      if (!cta) return;
      const label = (cta.getAttribute('aria-label') || cta.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80);
      track('cta_click', {
        cta_label: label,
        cta_href: cta.getAttribute('href') ?? '',
        page_path: window.location.pathname,
      });
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  useEffect(() => {
    if (reduced) return undefined;
    if (typeof window === 'undefined') return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;

    const cards = document.querySelectorAll<HTMLElement>(CARD_SELECTOR);
    cards.forEach((card) => card.classList.add('tactile-enabled'));

    const magnets = document.querySelectorAll<HTMLElement>(MAGNET_SELECTOR);
    magnets.forEach((element) => element.classList.add('magnetic-cta'));

    let activeCard: HTMLElement | null = null;
    let activeMagnet: HTMLElement | null = null;

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const target = event.target instanceof Element ? event.target : null;

      const card = target?.closest<HTMLElement>(CARD_SELECTOR) ?? null;
      if (card !== activeCard) {
        resetCard(activeCard);
        activeCard = card;
        if (card) card.classList.add('tactile-enabled');
      }
      if (card) {
        card.classList.add('is-tilting');
        const rect = card.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          const rotateX = (0.5 - py) * 12;
          const rotateY = (px - 0.5) * 12;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(
            2,
          )}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -3px, 0)`;
        }
      }

      const magnet = target?.closest<HTMLElement>(MAGNET_SELECTOR) ?? null;
      if (magnet !== activeMagnet) {
        resetMagnet(activeMagnet);
        activeMagnet = magnet;
        if (magnet) magnet.classList.add('magnetic-cta');
      }
      if (magnet) {
        const rect = magnet.getBoundingClientRect();
        if (rect.width > 0) {
          const dx = Math.max(-7, Math.min(7, (event.clientX - (rect.left + rect.width / 2)) * 0.16));
          const dy = Math.max(-6, Math.min(6, (event.clientY - (rect.top + rect.height / 2)) * 0.22));
          magnet.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        }
      }
    };

    const clearActive = () => {
      resetCard(activeCard);
      activeCard = null;
      resetMagnet(activeMagnet);
      activeMagnet = null;
    };

    document.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('blur', clearActive);

    return () => {
      document.removeEventListener('pointermove', handleMove);
      window.removeEventListener('blur', clearActive);
      clearActive();
      cards.forEach((card) => {
        card.classList.remove('tactile-enabled', 'is-tilting');
        card.style.transform = '';
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
      magnets.forEach((element) => {
        element.classList.remove('magnetic-cta');
        element.style.transform = '';
      });
    };
  }, [path, reduced]);

  return null;
}
