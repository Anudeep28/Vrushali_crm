import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Check,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Nfc,
  Phone,
  RotateCcw,
  ScanLine,
} from 'lucide-react';
import { labBusiness } from './labData';
import { useMotion } from './motion';

type NfcPhase = 'idle' | 'tapping' | 'connected';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function PhoneLockScreen({ tapping }: { tapping: boolean }) {
  return (
    <div className={`lab-phone-lock ${tapping ? 'is-live' : ''}`}>
      <span className="lab-phone-lock-icon">
        <Nfc size={26} />
      </span>
      <strong>Rayen Media</strong>
      <span className="lab-phone-lock-copy">Hold the card near the phone to share the digital profile.</span>
      <span className="lab-phone-lock-tag">NFC · ready to connect</span>
    </div>
  );
}

function PhoneProfile() {
  return (
    <div className="lab-phone-profile">
      <div className="lab-phone-profile-top">
        <span className="lab-phone-avatar">
          <img src="/Rayen_logo_final_new_1.png" alt="" />
        </span>
        <span className="lab-phone-profile-kicker">Digital profile</span>
      </div>
      <h4>Rayen Media</h4>
      <p className="lab-phone-profile-role">Creative digital media &amp; marketing · Pune</p>
      <ul className="lab-phone-rows">
        <li>
          <Phone size={14} /> {labBusiness.phone}
        </li>
        <li>
          <Mail size={14} /> {labBusiness.email}
        </li>
        <li>
          <MapPin size={14} /> {labBusiness.address}
        </li>
      </ul>
      <div className="lab-phone-socials">
        <a href={labBusiness.instagram} target="_blank" rel="noreferrer" aria-label="Rayen Media on Instagram">
          <Instagram size={15} />
        </a>
        <a href={labBusiness.facebook} target="_blank" rel="noreferrer" aria-label="Rayen Media on Facebook">
          <Facebook size={15} />
        </a>
        <a href={labBusiness.linkedin} target="_blank" rel="noreferrer" aria-label="Rayen Media on LinkedIn">
          <Linkedin size={15} />
        </a>
      </div>
      <div className="lab-phone-actions">
        <a className="lab-button lab-button--primary lab-button--phone" href={labBusiness.phoneHref}>
          <Phone size={14} /> Call
        </a>
        <a className="lab-button lab-button--ghost lab-button--phone" href={`mailto:${labBusiness.email}`}>
          <Mail size={14} /> Email
        </a>
      </div>
      <a
        className="lab-button lab-button--phone lab-phone-whatsapp"
        href={labBusiness.whatsapp}
        target="_blank"
        rel="noreferrer"
      >
        <MessageCircle size={14} /> WhatsApp us
      </a>
      <span className="lab-phone-note">Demo profile — real business details only</span>
    </div>
  );
}

export default function NfcDemo() {
  const { reduced } = useMotion();
  const tiltRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
    rx: 0,
    ry: 0,
  });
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
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    applyTilt(clamp(drag.baseX - dy * 0.26, -24, 24), clamp(drag.baseY + dx * 0.35, -34, 34));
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
    timerRef.current = window.setTimeout(() => setPhase('connected'), reduced ? 60 : 900);
  };

  const resetDemo = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setPhase('idle');
    setFlipped(false);
    resetCard();
  };

  return (
    <div className="lab-demo lab-demo--dark">
      <div className="lab-demo-toolbar lab-demo-toolbar--dark">
        <span className="lab-demo-hint">
          <Nfc size={15} /> Tap to connect, flip the card, or drag it with a mouse.
        </span>
        <span className="lab-demo-tag lab-demo-tag--dark">Interactive product demo</span>
      </div>

      <div className="lab-nfc-layout">
        <div className="lab-nfc-stage">
          <div className="lab-nfc-floor" aria-hidden="true" />
          <div
            ref={tiltRef}
            className="lab-nfc-tilt"
            role="group"
            aria-label="Interactive NFC smart business card preview"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          >
            <div className={`lab-nfc-motion ${phase === 'tapping' ? 'is-tapping' : ''}`}>
              <div className={`lab-nfc-flip ${flipped ? 'is-flipped' : ''}`}>
                <div className="lab-nfc-face lab-nfc-face--front" aria-hidden={flipped}>
                  <div className="lab-nfc-face-top">
                    <img className="lab-nfc-logo" src="/Rayen_logo_final_new_1.png" alt="Rayen Media" />
                    <span className="lab-nfc-chip">
                      <Nfc size={17} />
                    </span>
                  </div>
                  <div className="lab-nfc-face-copy">
                    <span className="lab-nfc-kicker">Smart business card</span>
                    <strong>Tap to connect</strong>
                    <span className="lab-nfc-sub">NFC + QR · one tap shares the profile</span>
                  </div>
                  <span className="lab-nfc-holo" aria-hidden="true" />
                </div>
                <div className="lab-nfc-face lab-nfc-face--back" aria-hidden={!flipped}>
                  <span className="lab-nfc-kicker">Digital profile</span>
                  <strong>Rayen Media</strong>
                  <span className="lab-nfc-back-role">Creative digital media &amp; marketing</span>
                  <ul className="lab-nfc-back-rows">
                    <li>
                      <Phone size={12} /> {labBusiness.phone}
                    </li>
                    <li>
                      <Mail size={12} /> {labBusiness.email}
                    </li>
                    <li>
                      <MapPin size={12} /> Hadapsar, Pune
                    </li>
                  </ul>
                  <span className="lab-nfc-back-foot">Flip back · tap on phone · share</span>
                </div>
              </div>
            </div>
          </div>
          <p className="lab-nfc-drag-hint">Drag the card · tap the buttons below</p>
        </div>

        <div className="lab-nfc-phone-wrap">
          <div className={`lab-phone ${phase === 'connected' ? 'is-connected' : ''}`}>
            <div className="lab-phone-frame">
              <div className="lab-phone-screen">
                {phase === 'connected' ? <PhoneProfile /> : <PhoneLockScreen tapping={phase === 'tapping'} />}
                {phase === 'tapping' && <span className="lab-nfc-ripple" aria-hidden="true" />}
              </div>
            </div>
            <span className="lab-phone-caption">Recipient view</span>
          </div>
        </div>
      </div>

      <div className="lab-nfc-controls">
        <button type="button" className="lab-button lab-button--primary" onClick={tapCard} disabled={phase !== 'idle'}>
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
          className="lab-button lab-button--onDark"
          onClick={() => setFlipped((current) => !current)}
          aria-pressed={flipped}
          disabled={phase === 'tapping'}
        >
          <RotateCcw size={15} /> {flipped ? 'Show front' : 'Flip card'}
        </button>
        <button
          type="button"
          className="lab-button lab-button--onDark"
          onClick={resetDemo}
          disabled={phase === 'idle' && !flipped}
        >
          Reset demo
        </button>
      </div>

      <div className="lab-nfc-meta">
        <span>
          <ScanLine size={15} /> Next step: AR &ldquo;view in your space&rdquo; with model-viewer
        </span>
        <span>Keyboard: every action has a button. Drag is a bonus, not a requirement.</span>
      </div>

      <p className="lab-sr-only" aria-live="polite">
        {phase === 'connected' ? 'Profile shared on the phone.' : phase === 'tapping' ? 'Sharing profile…' : ''}
      </p>
    </div>
  );
}
