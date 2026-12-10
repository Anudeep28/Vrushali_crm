import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { track } from '@/lib/analytics';
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion';
import SiteLink from '@/components/SiteLink';
import './service-assembly.css';

export type AssemblyService = {
  slug: string;
  title: string;
  Icon: LucideIcon;
};

const captions = [
  {
    kicker: 'Seven capabilities',
    title: 'Seven services, one team.',
    text: 'Keep scrolling — the pieces come together into one connected growth system.',
  },
  {
    kicker: 'One connected system',
    title: 'Each service strengthens the others.',
    text: 'Digital, social, web, brand, search, cards and gifting share one plan and one scorecard.',
  },
  {
    kicker: 'One partner',
    title: 'One partner for your next chapter.',
    text: 'The full brand and growth stack, assembled around your business.',
  },
];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/**
 * Share of the pinned scroll range used for the assembly animation. The rest is
 * a deliberate hold: the pieces are fully open and stay put while the visitor
 * finishes that scroll segment, so the section never unpins mid-assembly.
 * Keep in sync with the .assembly-wrap heights in service-assembly.css.
 */
const ASSEMBLY_COMPLETE_AT = 0.7;

function radiusForViewport() {
  if (typeof window === 'undefined') return 220;
  if (window.innerWidth < 360) return 114;
  if (window.innerWidth < 720) return 126;
  if (window.innerWidth <= 900) return 170;
  if (window.innerWidth < 1120) return 190;
  return 220;
}

function plateStyle(index: number, total: number, radius: number): CSSProperties {
  const compact = radius < 190;
  const angle = (-90 + (360 / total) * index) * (Math.PI / 180);
  const vertical = compact ? 0.98 : 0.72;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius * vertical;
  const z = index % 2 === 0 ? 28 : -28;
  const ry = Math.cos(angle) * 10;
  const rz = (index - 3) * 2.5;

  const offset = index - (total - 1) / 2;
  const fanX = offset * (compact ? 32 : 58);
  const fanY = -26 + Math.abs(offset) * (compact ? 6 : 9);
  const fanZ = index * (compact ? 12 : 20);
  const fanRotate = offset * (compact ? 6 : 8);

  return {
    '--x': `${x.toFixed(2)}px`,
    '--y': `${y.toFixed(2)}px`,
    '--z': `${z}px`,
    '--ry': `${ry.toFixed(2)}deg`,
    '--rz': `${rz.toFixed(2)}deg`,
    '--sx': `${fanX.toFixed(2)}px`,
    '--sy': `${fanY.toFixed(2)}px`,
    '--sz': `${fanZ.toFixed(2)}px`,
    '--sr': `${fanRotate.toFixed(2)}deg`,
  } as CSSProperties;
}

export default function ServiceAssemblySection({
  services,
  compact = false,
}: {
  services: AssemblyService[];
  compact?: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const completedRef = useRef(false);
  const [bucket, setBucket] = useState(0);
  const [radius, setRadius] = useState(radiusForViewport);

  const setProgress = (value: number, allowTrack = true) => {
    const sticky = stickyRef.current;
    if (sticky) sticky.style.setProperty('--p', value.toFixed(4));
    if (allowTrack && value >= 0.97 && !completedRef.current) {
      completedRef.current = true;
      track('assembly_complete', { placement: compact ? 'home' : 'services' });
    }
    const compactStage = radius < 190;
    plateRefs.current.forEach((element, index) => {
      if (!element) return;
      const delay = index * 0.06;
      const q = clamp((value - delay) / (1 - delay));
      const arc = Math.sin(q * Math.PI);
      element.style.setProperty('--q', q.toFixed(4));
      element.style.setProperty('--lift', `${(arc * (compactStage ? 34 : 62)).toFixed(1)}px`);
      element.style.setProperty('--liftz', `${(arc * (compactStage ? 30 : 70)).toFixed(1)}px`);
    });
    const next = value < 0.28 ? 0 : value < 0.72 ? 1 : 2;
    setBucket((current) => (current === next ? current : next));
  };

  useEffect(() => {
    const onResize = () => setRadius(radiusForViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (reduced) {
      setProgress(1, false);
      return undefined;
    }
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = wrap.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      const raw = distance > 0 ? clamp(-rect.top / distance) : 0;
      // Finish every plate by 70% of the pinned range, then hold the finished
      // system for the remaining 30% before the page scrolls on.
      setProgress(clamp(raw / ASSEMBLY_COMPLETE_AT));
    };
    const requestUpdate = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    return () => {
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      if (raf) window.cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, radius]);

  const caption = captions[bucket];

  return (
    <section
      className={`assembly-section${compact ? ' assembly-section--compact' : ''}`}
      id="one-system"
      aria-label="One partner: seven services"
    >
      <div className={`assembly-wrap${reduced ? ' is-reduced' : ''}`} ref={wrapRef}>
        <div className="assembly-sticky" ref={stickyRef}>
          <div className="assembly-copy">
            <span className="eyebrow eyebrow-light">{caption.kicker}</span>
            <h2>{caption.title}</h2>
            <p>{caption.text}</p>
            <div className="assembly-actions">
              {compact ? (
                <SiteLink className="button button-light" href="/services">
                  Explore every service <ArrowRight size={16} />
                </SiteLink>
              ) : (
                <a className="button button-light" href="#services-list">
                  Explore every service <ArrowRight size={16} />
                </a>
              )}
              <SiteLink className="button button-outline-light" href="/contact">
                Book a free consultation <ArrowUpRight size={16} />
              </SiteLink>
            </div>
            <div className="assembly-progress">
              <span className="assembly-progress-label">Assembly</span>
              <span className="assembly-rail" aria-hidden="true">
                <span className="assembly-rail-fill" />
              </span>
              <ol className="assembly-steps">
                {['Assemble', 'Connect', 'Partner'].map((label, index) => (
                  <li key={label} className={bucket >= index ? 'is-active' : ''}>
                    <span>0{index + 1}</span> {label}
                  </li>
                ))}
              </ol>
              <span className="assembly-hint">Select a service piece to explore it.</span>
            </div>
          </div>

          <div className="assembly-stage">
            <div className="assembly-glow" aria-hidden="true" />
            <div className="assembly-scene" role="group" aria-label="Seven services — select one to explore it">
              <div className="assembly-ring" aria-hidden="true" />
              <div className="assembly-core" aria-hidden="true">
                <span className="assembly-core-badge">
                  <img src="/Rayen_logo_final_new_1.png" alt="" />
                </span>
                <span className="assembly-core-label">one partner</span>
              </div>
              {services.map((service, index) => {
                const href = compact ? `/services/${service.slug}` : `#${service.slug}`;
                return (
                  <SiteLink
                    className="assembly-plate"
                    href={href}
                    key={service.slug}
                    aria-label={`Explore ${service.title}`}
                    ref={(element) => {
                      plateRefs.current[index] = element;
                    }}
                    style={plateStyle(index, services.length, radius)}
                    onClick={() =>
                      track('assembly_service_click', {
                        service: service.slug,
                        placement: compact ? 'home' : 'services',
                      })
                    }
                  >
                    <span className="assembly-plate-top">
                      <span className="assembly-plate-icon">
                        <service.Icon size={15} />
                      </span>
                      <span className="assembly-plate-index">0{index + 1}</span>
                    </span>
                    <span className="assembly-plate-title">{service.title}</span>
                    <span className="assembly-plate-arrow" aria-hidden="true"><ArrowUpRight size={11} /></span>
                  </SiteLink>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
