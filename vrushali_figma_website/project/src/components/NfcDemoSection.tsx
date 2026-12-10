import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, Mail, MapPin, MessageCircle, Nfc, Phone, RotateCcw, ScanLine } from 'lucide-react';
import { track } from '@/lib/analytics';
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion';
import SiteLink from '@/components/SiteLink';
import './nfc-demo.css';

export type NfcBusiness = {
  phone: string;
  phoneHref: string;
  email: string;
  address: string;
  whatsapp: string;
};

type NfcPhase = 'idle' | 'tapping' | 'connected';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function PhoneLockScreen({ tapping }: { tapping: boolean }) {
  return (
    <div className={`nfc-phone-lock${tapping ? ' is-live' : ''}`}>
      <span className="nfc-phone-lock-icon">
        <Nfc size={24} />
      </span>
      <strong>Rayen Media</strong>
      <span className="nfc-phone-lock-copy">Hold the card near the phone to share the digital profile.</span>
      <span className="nfc-phone-lock-tag">NFC · ready to connect</span>
    </div>
  );
}

function PhoneProfile({ business }: { business: NfcBusiness }) {
  return (
    <div className="nfc-phone-profile">
      <div className="nfc-phone-profile-top">
        <span className="nfc-phone-avatar">
          <img src="/Rayen_logo_final_new_1.png" alt="" />
        </span>
        <span className="nfc-phone-profile-kicker">Digital profile</span>
      </div>
      <h4>Rayen Media</h4>
      <p className="nfc-phone-profile-role">Creative digital media &amp; marketing · Pune</p>
      <ul className="nfc-phone-rows">
        <li>
          <Phone size={13} /> {business.phone}
        </li>
        <li>
          <Mail size={13} /> {business.email}
        </li>
        <li>
          <MapPin size={13} /> {business.address}
        </li>
      </ul>
      <div className="nfc-phone-actions">
        <a className="button button-primary nfc-phone-btn" href={business.phoneHref}>
          <Phone size={13} /> Call
        </a>
        <a className="button button-secondary nfc-phone-btn" href={`mailto:${business.email}`}>
          <Mail size={13} /> Email
        </a>
      </div>
      <a
        className="button nfc-phone-btn nfc-phone-whatsapp"
        href={business.whatsapp}
        target="_blank"
        rel="noreferrer"
      >
        <MessageCircle size={13} /> WhatsApp us
      </a>
      <span className="nfc-phone-note">Live demo profile — real business details only</span>
    </div>
  );
}

export default function NfcDemoSection({
  business,
  variant = 'service',
}: {
  business: NfcBusiness;
  variant?: 'service' | 'home';
}) {
  const isHome = variant === 'home';
  const reduced = usePrefersReducedMotion();
  const tiltRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0, rx: 0, ry: 0 });
  const [phase, setPhase] = useState<NfcPhase>('idle');
  const [flipped, setFlipped] = useState(false);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const applyTilt = (rx: number, ry: number) => {
    dragRef.current.rx = rx;
    dragRef.current.ry = ry;
    const element = tiltRef.current;
    if (!element) return;
    element.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    element.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
  };

  const resetCard = () => {
    const element = tiltRef.current;
    if (element) element.classList.remove('is-dragging');
    applyTilt(0, 0);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType === 'touch' || event.button !== 0) return;
    const element = tiltRef.current;
    if (!element) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      baseX: dragRef.current.rx,
      baseY: dragRef.current.ry,
      rx: dragRef.current.rx,
      ry: dragRef.current.ry,
    };
    element.setPointerCapture(event.pointerId);
    element.classList.add('is-dragging');
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    applyTilt(
      clamp(drag.baseX - (event.clientY - drag.startY) * 0.24, -22, 22),
      clamp(drag.baseY + (event.clientX - drag.startX) * 0.32, -30, 30),
    );
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const element = tiltRef.current;
    if (element && element.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId);
    }
    resetCard();
  };

  const tapCard = () => {
    if (phase !== 'idle') return;
    setFlipped(false);
    setPhase('tapping');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setPhase('connected');
      track('nfc_demo_connect', {
        placement: isHome ? 'home' : 'service',
        reduced_motion: reduced,
      });
    }, reduced ? 60 : 950);
  };

  const resetDemo = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setPhase('idle');
    setFlipped(false);
    resetCard();
  };

  return (
    <section
      className={`nfc-demo-section${isHome ? ' nfc-demo-section--home' : ''}`}
      id={isHome ? 'nfc-demo-home' : 'nfc-demo'}
      aria-label="Interactive NFC business card demo"
    >
      <div className="container">
        <div className="nfc-head">
          <span className="eyebrow eyebrow-light">{isHome ? 'NFC smart cards' : 'Try it'}</span>
          <h2>{isHome ? 'One tap. Every detail.' : 'Tap the card. See what they see.'}</h2>
          <p>
            {isHome
              ? 'A 3D preview of the Rayen smart business card — one tap shares a digital profile with call, email and WhatsApp already connected. Try it right here.'
              : 'This is the Rayen smart business card in action: one tap shares a digital profile with a phone call, an email and WhatsApp already connected.'}
          </p>
        </div>

        <div className="nfc-panel">
          <div className="nfc-stage">
            <div className="nfc-floor" aria-hidden="true" />
            <div
              ref={tiltRef}
              className="nfc-tilt"
              role="group"
              aria-label="Rayen NFC smart business card preview"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
            >
              <div className={`nfc-motion${phase === 'tapping' ? ' is-tapping' : ''}`}>
                <div className={`nfc-flip${flipped ? ' is-flipped' : ''}`}>
                  <div className="nfc-face nfc-face--front" aria-hidden={flipped}>
                    <div className="nfc-face-top">
                      <img className="nfc-logo" src="/Rayen_logo_final_new_1.png" alt="Rayen Media" />
                      <span className="nfc-chip">
                        <Nfc size={16} />
                      </span>
                    </div>
                    <div className="nfc-face-copy">
                      <span className="nfc-kicker">Smart business card</span>
                      <strong>Tap to connect</strong>
                      <span className="nfc-sub">NFC + QR · one tap shares the profile</span>
                    </div>
                    <span className="nfc-holo" aria-hidden="true" />
                  </div>
                  <div className="nfc-face nfc-face--back" aria-hidden={!flipped}>
                    <span className="nfc-kicker">Digital profile</span>
                    <strong>Rayen Media</strong>
                    <span className="nfc-back-role">Creative digital media &amp; marketing</span>
                    <ul className="nfc-back-rows">
                      <li>
                        <Phone size={12} /> {business.phone}
                      </li>
                      <li>
                        <Mail size={12} /> {business.email}
                      </li>
                      <li>
                        <MapPin size={12} /> Hadapsar, Pune
                      </li>
                    </ul>
                    <span className="nfc-back-foot">NFC + QR · tap to share</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="nfc-drag-hint">Drag the card · or use the buttons below</p>
          </div>

          <div className="nfc-phone-wrap">
            <div className={`nfc-phone${phase === 'connected' ? ' is-connected' : ''}`}>
              <div className="nfc-phone-frame">
                <div className="nfc-phone-screen">
                  {phase === 'connected' ? (
                    <PhoneProfile business={business} />
                  ) : (
                    <PhoneLockScreen tapping={phase === 'tapping'} />
                  )}
                  {phase === 'tapping' && <span className="nfc-ripple" aria-hidden="true" />}
                </div>
              </div>
              <span className="nfc-phone-caption">Recipient view</span>
            </div>
          </div>
        </div>

        <div className="nfc-controls">
          <button type="button" className="button button-primary" onClick={tapCard} disabled={phase !== 'idle'}>
            {phase === 'connected' ? (
              <>
                <Check size={15} /> Profile shared
              </>
            ) : (
              <>
                <Nfc size={15} /> Tap to connect
              </>
            )}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setFlipped((current) => !current)}
            aria-pressed={flipped}
            disabled={phase === 'tapping'}
          >
            <RotateCcw size={15} /> {flipped ? 'Show front' : 'Flip card'}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={resetDemo}
            disabled={phase === 'idle' && !flipped}
          >
            Reset demo
          </button>
        </div>

        <div className="nfc-ctas">
          {isHome ? (
            <SiteLink className="button button-light" href="/services/nfc-smart-business-cards">
              <Nfc size={15} /> Explore NFC smart cards
            </SiteLink>
          ) : (
            <a className="button button-light" href="#enquiry">
              <Nfc size={15} /> Get your smart card
            </a>
          )}
          <a className="button button-outline-light" href={business.whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle size={15} /> Chat with our team
          </a>
        </div>

        <p className="nfc-note">
          <ScanLine size={14} /> Interactive preview — the real card is NFC + QR and links to a live digital profile.
        </p>

        <p className="nfc-sr" aria-live="polite">
          {phase === 'connected' ? 'Profile shared on the phone.' : phase === 'tapping' ? 'Sharing profile…' : ''}
        </p>
      </div>
    </section>
  );
}
