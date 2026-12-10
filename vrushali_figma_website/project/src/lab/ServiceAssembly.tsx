import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Play, Sparkles } from 'lucide-react';
import { labServices } from './labData';
import { useMotion } from './motion';

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function radiusForViewport() {
  if (typeof window === 'undefined') return 250;
  if (window.innerWidth < 420) return 116;
  if (window.innerWidth < 720) return 145;
  return 250;
}

const captions = [
  {
    kicker: 'Seven capabilities',
    title: 'Seven services, one team.',
    text: 'Keep scrolling and the pieces come together — strategy, creative and execution converging into one system.',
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

function plateStyle(index: number, radius: number, vertical: number): CSSProperties {
  const count = labServices.length;
  const angle = (-90 + (360 / count) * index) * (Math.PI / 180);
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius * vertical;
  const z = index % 2 === 0 ? 30 : -30;
  const ry = Math.cos(angle) * 10;
  const rz = (index - 3) * 2.5;
  // Start state: a tidy fan of cards (a "deck" of capabilities) that fans out into the ring.
  const compact = radius < 200;
  const offset = index - (count - 1) / 2;
  const fanX = offset * (compact ? 34 : 64);
  const fanY = -26 + Math.abs(offset) * (compact ? 7 : 10);
  const fanZ = index * (compact ? 14 : 24);
  const fanRotate = offset * (compact ? 7 : 9);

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

export default function ServiceAssembly() {
  const { reduced } = useMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<(HTMLDivElement | null)[]>([]);
  const playingRef = useRef(false);
  const [bucket, setBucket] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [radius, setRadius] = useState(radiusForViewport);
  const vertical = radius < 200 ? 0.98 : 0.72;

  const setProgress = (value: number) => {
    const sticky = stickyRef.current;
    if (sticky) sticky.style.setProperty('--p', value.toFixed(4));
    // Stagger each plate so the fan cascades outward instead of colliding mid-flight.
    const compact = radius < 200;
    plateRefs.current.forEach((element, index) => {
      if (!element) return;
      const delay = index * 0.05;
      const q = clamp((value - delay) / (1 - delay));
      const arc = Math.sin(q * Math.PI);
      element.style.setProperty('--q', q.toFixed(4));
      element.style.setProperty('--lift', `${(arc * (compact ? 46 : 88)).toFixed(1)}px`);
      element.style.setProperty('--liftz', `${(arc * (compact ? 40 : 90)).toFixed(1)}px`);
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
      setProgress(1);
      return;
    }
    const wrap = wrapRef.current;
    if (!wrap) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (playingRef.current) return;
      const rect = wrap.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      setProgress(distance > 0 ? clamp(-rect.top / distance) : 0);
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
  }, [reduced]);

  const play = () => {
    if (playingRef.current) return;
    playingRef.current = true;
    setPlaying(true);
    const start = performance.now();
    const duration = reduced ? 500 : 1900;
    const step = (now: number) => {
      const raw = clamp((now - start) / duration);
      const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      setProgress(eased);
      if (raw < 1) {
        window.requestAnimationFrame(step);
      } else {
        playingRef.current = false;
        setPlaying(false);
      }
    };
    window.requestAnimationFrame(step);
  };

  const caption = captions[bucket];

  return (
    <div className={`lab-assembly ${reduced ? 'is-reduced' : ''}`}>
      <div className="lab-assembly-wrap" ref={wrapRef}>
        <div className="lab-assembly-sticky" ref={stickyRef}>
          <div className="lab-assembly-stage" aria-hidden="true">
            <div className="lab-assembly-glow" />
            <div className="lab-assembly-scene">
              <div className="lab-assembly-ring" />
              <div className="lab-assembly-core">
                <strong>RAYEN</strong>
                <span>one partner</span>
              </div>
              {labServices.map((service, index) => (
                <div
                  className="lab-assembly-plate"
                  key={service.slug}
                  ref={(element) => {
                    plateRefs.current[index] = element;
                  }}
                  style={plateStyle(index, radius, vertical)}
                >
                  <span className="lab-assembly-plate-top">
                    <span className="lab-assembly-plate-icon">
                      <service.Icon size={15} />
                    </span>
                    <span className="lab-assembly-plate-index">0{index + 1}</span>
                  </span>
                  <span className="lab-assembly-plate-title">{service.title}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lab-assembly-overlay">
            <div className="lab-assembly-bottom">
              <div className="lab-assembly-copy">
                <span className="lab-eyebrow lab-eyebrow--light">{caption.kicker}</span>
                <h3>{caption.title}</h3>
                <p>{caption.text}</p>
                <div className="lab-assembly-actions">
                  <button type="button" className="lab-button lab-button--light" onClick={play} disabled={playing}>
                    <Play size={15} /> {playing ? 'Assembling…' : reduced ? 'Animate once' : 'Play sequence'}
                  </button>
                  <a
                    className="lab-button lab-button--onDark"
                    href="/services"
                    target="_blank"
                    rel="noreferrer"
                  >
                    See the services page <ArrowUpRight size={15} />
                  </a>
                </div>
                {reduced && (
                  <p className="lab-assembly-reduced">
                    <Sparkles size={14} /> Reduced motion is on — the assembled view is shown. &ldquo;Animate once&rdquo;
                    runs it on request.
                  </p>
                )}
              </div>

              <div className="lab-assembly-side">
                <span className="lab-assembly-progress-label">Assembly</span>
                <span className="lab-assembly-rail" aria-hidden="true">
                  <span className="lab-assembly-rail-fill" />
                </span>
                <ol className="lab-assembly-steps">
                  {['Assemble', 'Connect', 'Partner'].map((label, index) => (
                    <li key={label} className={bucket >= index ? 'is-active' : ''}>
                      <span>0{index + 1}</span> {label}
                    </li>
                  ))}
                </ol>
                <span className="lab-assembly-scroll-hint">Scroll to assemble</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="lab-sr-only">
        Seven services assemble into one system: {labServices.map((service) => service.title).join(', ')}.
      </p>
    </div>
  );
}
