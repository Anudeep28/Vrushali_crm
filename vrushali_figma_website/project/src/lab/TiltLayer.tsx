import { useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowUpRight, Check, MousePointer2, RotateCcw } from 'lucide-react';
import { labDeliverables, labServices } from './labData';
import { useMotion } from './motion';

const TILT_LIMIT = 9;

function resetTilt(element: HTMLElement | null) {
  if (!element) return;
  element.style.setProperty('--rx', '0deg');
  element.style.setProperty('--ry', '0deg');
  element.style.setProperty('--mx', '50%');
  element.style.setProperty('--my', '50%');
}

function TiltCard({
  service,
  badge,
}: {
  service: (typeof labServices)[number];
  badge: string;
}) {
  const { reduced } = useMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const element = cardRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    element.style.setProperty('--rx', `${((0.5 - py) * TILT_LIMIT * 2).toFixed(2)}deg`);
    element.style.setProperty('--ry', `${((px - 0.5) * TILT_LIMIT * 2).toFixed(2)}deg`);
    element.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    element.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  return (
    <article
      ref={cardRef}
      className={`lab-tilt-card ${active ? 'is-active' : ''}`}
      onPointerEnter={() => setActive(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setActive(false);
        resetTilt(cardRef.current);
      }}
    >
      <span className="lab-tilt-glare" aria-hidden="true" />
      <div className="lab-tilt-inner">
        <div className="lab-tilt-top">
          <span className="lab-tilt-icon">
            <service.Icon size={20} />
          </span>
          <span className="lab-tilt-badge">{badge}</span>
        </div>
        <h3>{service.title}</h3>
        <p>{service.note}</p>
        <span className="lab-tilt-link">
          Explore service <ArrowUpRight size={14} />
        </span>
      </div>
    </article>
  );
}

function FlipCard() {
  const [flipped, setFlipped] = useState(false);

  const toggle = () => setFlipped((current) => !current);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle();
    }
  };

  return (
    <div
      className={`lab-flip ${flipped ? 'is-flipped' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label="Flip the branding card to see what's included"
      onClick={toggle}
      onKeyDown={handleKeyDown}
    >
      <div className="lab-flip-inner">
        <div className="lab-flip-face lab-flip-face--front">
          <span className="lab-flip-eyebrow">Branding &amp; Graphic Design</span>
          <strong>Depth on demand</strong>
          <span className="lab-flip-hint">
            A single card carries the service on the front and the detail on the back — one object, two depths.
          </span>
          <span className="lab-flip-cue">
            <RotateCcw size={14} /> Flip the card
          </span>
        </div>
        <div className="lab-flip-face lab-flip-face--back">
          <span className="lab-flip-eyebrow">What&apos;s included</span>
          <ul>
            {labDeliverables.slice(0, 4).map((item) => (
              <li key={item}>
                <Check size={13} /> {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function MagneticPanel() {
  const { reduced } = useMotion();
  const buttonRef = useRef<HTMLAnchorElement>(null);

  const handleMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const element = buttonRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.2;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.24;
    element.style.transform = `translate3d(${Math.max(-10, Math.min(10, dx)).toFixed(1)}px, ${Math.max(
      -8,
      Math.min(8, dy),
    ).toFixed(1)}px, 0)`;
  };

  return (
    <div
      className="lab-magnetic-panel"
      onPointerMove={handleMove}
      onPointerLeave={() => {
        if (buttonRef.current) buttonRef.current.style.transform = '';
      }}
    >
      <span className="lab-magnetic-kicker">
        <MousePointer2 size={14} /> Magnetic CTA
      </span>
      <h3>A button that meets the cursor.</h3>
      <p>
        A small attraction pull makes the primary action feel alive without moving the layout or shrinking the tap
        target. Disabled when reduced motion is on.
      </p>
      <a
        ref={buttonRef}
        className="lab-button lab-button--primary lab-magnetic-button"
        href="/contact"
        target="_blank"
        rel="noreferrer"
      >
        Get a free consultation <ArrowUpRight size={15} />
      </a>
      <span className="lab-magnetic-note">Opens the live site contact page in a new tab</span>
    </div>
  );
}

export default function TiltLayer() {
  const showcase = [labServices[0], labServices[2], labServices[5]];

  return (
    <div className="lab-demo lab-demo--light">
      <div className="lab-demo-toolbar">
        <span className="lab-demo-hint">
          <MousePointer2 size={15} /> Move the pointer over a card — each layer sits on its own depth plane.
        </span>
        <span className="lab-demo-tag">CSS 3D · 0 KB runtime</span>
      </div>

      <div className="lab-tilt-grid">
        {showcase.map((service, index) => (
          <TiltCard key={service.slug} service={service} badge={['Tilt + glare', 'Depth layers', 'Press state'][index]} />
        ))}
      </div>

      <div className="lab-tilt-second">
        <FlipCard />
        <MagneticPanel />
      </div>
    </div>
  );
}
