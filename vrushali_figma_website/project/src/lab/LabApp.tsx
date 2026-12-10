import { ArrowRight, ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { MotionProvider, useMotion } from './motion';
import TiltLayer from './TiltLayer';
import NfcDemo from './NfcDemo';
import ServiceAssembly from './ServiceAssembly';

function MotionToggle() {
  const { reduced, systemReduced, setReduced } = useMotion();

  return (
    <label
      className="lab-toggle"
      title={systemReduced ? 'Your operating system requests reduced motion' : 'Preview the reduced-motion fallback'}
    >
      <input
        type="checkbox"
        aria-label="Reduce motion"
        checked={reduced}
        onChange={(event) => setReduced(event.target.checked)}
      />
      <span>Reduce motion</span>
      {systemReduced && <em>OS</em>}
    </label>
  );
}

type ConceptIntroProps = {
  index: string;
  eyebrow: string;
  title: string;
  text: string;
  dark?: boolean;
};

function ConceptIntro({ index, eyebrow, title, text, dark = false }: ConceptIntroProps) {
  return (
    <div className={`lab-concept-head ${dark ? 'lab-concept-head--dark' : ''}`}>
      <span className="lab-concept-index">{index}</span>
      <div>
        <span className="lab-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </div>
  );
}

type ConceptNotesProps = {
  prove: string;
  principles: string;
  runtime: string;
  phase: string;
};

function ConceptNotes({ prove, principles, runtime, phase }: ConceptNotesProps) {
  return (
    <div className="lab-notes">
      <div className="lab-note">
        <span>What it proves</span>
        <p>{prove}</p>
      </div>
      <div className="lab-note">
        <span>Principles at play</span>
        <p>{principles}</p>
      </div>
      <div className="lab-note">
        <span>Runtime &amp; accessibility</span>
        <p>{runtime}</p>
      </div>
      <div className="lab-note lab-note--phase">
        <span>Roadmap</span>
        <p>{phase}</p>
      </div>
    </div>
  );
}

function LabPage() {
  const { reduced } = useMotion();

  return (
    <div className={`lab-page ${reduced ? 'is-reduced' : ''}`}>
      <a className="lab-skip" href="#concept-01">
        Skip to the concepts
      </a>

      <header className="lab-topbar">
        <div className="lab-container lab-topbar-inner">
          <a className="lab-brand" href="/" aria-label="Rayen Media home">
            <img src="/Rayen_logo_final_new_1.png" alt="Rayen Media" />
          </a>
          <span className="lab-topbar-divider" aria-hidden="true" />
          <div className="lab-topbar-title">
            <span>3D concept lab</span>
            <small>Internal preview · noindex</small>
          </div>
          <div className="lab-topbar-actions">
            <MotionToggle />
            <a className="lab-topbar-link" href="/">
              Back to site <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </header>

      <section className="lab-hero">
        <div className="lab-container lab-hero-inner">
          <div className="lab-hero-copy">
            <span className="lab-badge">
              <Sparkles size={13} /> Hidden route · not linked from the live site
            </span>
            <h1>
              Three 3D concepts,
              <br />
              <em>inside your brand.</em>
            </h1>
            <p className="lab-hero-lead">
              A working preview for the Rayen Media site. CSS 3D only — no WebGL, no new dependencies, no changes to
              the live pages. Scroll, drag, tap and judge it on a real phone before we ship anything.
            </p>
            <div className="lab-hero-links">
              <a className="lab-button lab-button--light" href="#concept-01">
                Start with the tactile layer <ArrowRight size={15} />
              </a>
              <a className="lab-button lab-button--heroGhost" href="#how-to-judge">
                How to judge it <ArrowUpRight size={15} />
              </a>
            </div>
            <div className="lab-hero-chips">
              <a href="#concept-01">
                <span>01</span> Tactile layer
              </a>
              <a href="#concept-02">
                <span>02</span> NFC product demo
              </a>
              <a href="#concept-03">
                <span>03</span> One-partner assembly
              </a>
            </div>
          </div>

          <div className="lab-hero-visual" aria-hidden="true">
            <div className="lab-hero-cube-wrap">
              <div className="lab-hero-cube">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="lab-hero-ring" />
            </div>
            <div className="lab-hero-card">
              <span>Concepts</span>
              <strong>03</strong>
              <span>Runtime</span>
              <strong>CSS 3D</strong>
              <span>Dependencies</span>
              <strong>0 KB</strong>
            </div>
          </div>
        </div>
      </section>

      <section id="concept-01" className="lab-section lab-section--lavender">
        <div className="lab-container">
          <ConceptIntro
            index="01"
            eyebrow="Concept 01 · Tactile layer"
            title="Depth that follows the pointer."
            text="Micro-3D turns flat cards into surfaces with material, light and feedback. It is the cheapest way to make the whole site feel crafted — and the easiest to overdo."
          />
          <TiltLayer />
          <ConceptNotes
            prove="Hover, press and flip states that feel physical while every CTA stays a normal, tappable DOM button."
            principles="Fitts's law (hit areas untouched), feedback (Nielsen #1), the aesthetic-usability effect, and figure–ground created by layered shadows."
            runtime="CSS transforms only, GPU-composited, no libraries. Tilt is disabled on touch and reduced motion; the flip card has a keyboard path."
            phase="Phase 1 · Polish layer — ship site-wide after the mobile fixes."
          />
        </div>
      </section>

      <section id="concept-02" className="lab-section lab-section--deep">
        <div className="lab-container">
          <ConceptIntro
            dark
            index="02"
            eyebrow="Concept 02 · Product layer"
            title="A service you can actually touch."
            text="The clearest 3D opportunity is a service you sell. A card that taps, flips and shares a real profile turns an abstract offering into something a visitor can experience in ten seconds."
          />
          <NfcDemo />
          <ConceptNotes
            prove="Tangibility: show-don't-tell for NFC cards, plus a natural 'request a sample' moment that feeds the enquiry form."
            principles="Jobs-to-be-done (reduce uncertainty before contact), Fogg's B=MAP (motivation up, friction unchanged), match to the real world (Nielsen #2), craft as an authority signal."
            runtime="CSS 3D plus ordinary buttons; reduced motion shows the profile instantly; keyboard alternatives for every action; dragging is enhancement only."
            phase="Phase 2 · Product layer — extend the same pattern to corporate gifting, then AR."
          />
        </div>
      </section>

      <section id="concept-03" className="lab-section lab-section--assembly">
        <div className="lab-container">
          <ConceptIntro
            dark
            index="03"
            eyebrow="Concept 03 · Narrative layer"
            title="Seven services becomes one object."
            text="A list of seven services is hard to hold in your head. The assembly turns the positioning line — one partner for your next chapter — into something visitors can watch happen as they scroll."
          />
        </div>
        <ServiceAssembly />
        <div className="lab-container">
          <ConceptNotes
            prove="A spatial metaphor for integration and one focal moment that rewards scrolling without hijacking it."
            principles="Conceptual metaphor (Lakoff &amp; Johnson), Gestalt common fate and continuity, serial position, Von Restorff."
            runtime="Scrubbed by scroll, never locked; seven CSS-transformed plates; reduced motion shows the assembled state; a keyboard 'play' fallback."
            phase="Phase 3 · Narrative layer — prototype here, then choose pre-rendered or real-time by performance budget."
          />
        </div>
      </section>

      <section id="how-to-judge" className="lab-section">
        <div className="lab-container">
          <ConceptIntro
            index="↓"
            eyebrow="Evaluation"
            title="How to judge the lab."
            text="A 3D idea only ships if it survives the same tests as the rest of the site. These are the checks I will run before recommending any concept moves into production."
          />

          <div className="lab-judge-grid">
            <article className="lab-judge-card">
              <span className="lab-judge-index">01</span>
              <h3>Five-second test</h3>
              <p>Show the hero to five people for five seconds. If they remember the 3D but not what Rayen Media does or the next step, the idea is decoration, not communication.</p>
            </article>
            <article className="lab-judge-card">
              <span className="lab-judge-index">02</span>
              <h3>First-click test</h3>
              <p>On the services hub, watch where the first click lands. The assembly should make the next step clearer than the grid — not compete with it.</p>
            </article>
            <article className="lab-judge-card">
              <span className="lab-judge-index">03</span>
              <h3>Real-device lab</h3>
              <p>Moto G and iPhone SE on throttled 4G. If a scene drops below 30fps or blocks the main thread, it becomes a poster or a pre-rendered loop.</p>
            </article>
            <article className="lab-judge-card">
              <span className="lab-judge-index">04</span>
              <h3>Reduced motion</h3>
              <p>Toggle the switch in the header. Nothing should disappear, break or become unusable — everything must still be readable and every action still available.</p>
            </article>
            <article className="lab-judge-card">
              <span className="lab-judge-index">05</span>
              <h3>Core Web Vitals</h3>
              <p>LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 at p75. 3D ships only if these hold; otherwise the scene is replaced by a designed static frame.</p>
            </article>
            <article className="lab-judge-card">
              <span className="lab-judge-index">06</span>
              <h3>Accessibility pass</h3>
              <p>Keyboard path for every action, visible focus, semantic text outside the canvas, and no essential meaning locked inside a 3D scene.</p>
            </article>
          </div>

          <div className="lab-roadmap">
            <div className="lab-roadmap-head">
              <h3>Where each concept fits the roadmap</h3>
              <span>Directional, not a delivery commitment</span>
            </div>
            <div className="lab-roadmap-row">
              <span className="lab-roadmap-phase">Phase 1</span>
              <span className="lab-roadmap-name">3D illustration system + tactile layer</span>
              <span className="lab-roadmap-tag lab-roadmap-tag--now">In this lab</span>
            </div>
            <div className="lab-roadmap-row">
              <span className="lab-roadmap-phase">Phase 2</span>
              <span className="lab-roadmap-name">NFC + gifting product demos, optional AR previews</span>
              <span className="lab-roadmap-tag lab-roadmap-tag--now">In this lab</span>
            </div>
            <div className="lab-roadmap-row">
              <span className="lab-roadmap-phase">Phase 3</span>
              <span className="lab-roadmap-name">One-partner assembly narrative</span>
              <span className="lab-roadmap-tag lab-roadmap-tag--now">Directional preview</span>
            </div>
            <div className="lab-roadmap-row">
              <span className="lab-roadmap-phase">Phase 4</span>
              <span className="lab-roadmap-name">Hero scene A/B test against the current carousel</span>
              <span className="lab-roadmap-tag">After baseline</span>
            </div>
          </div>

          <div className="lab-notice">
            <Check size={16} />
            <p>
              This page is a preview: noindex, not linked from the site nav, and excluded from the production build. The
              live homepage, styles and enquiry flow are untouched.
            </p>
          </div>
        </div>
      </section>

      <footer className="lab-footer">
        <div className="lab-container lab-footer-inner">
          <div className="lab-footer-brand">
            <img src="/Rayen_logo_final_new_1.png" alt="Rayen Media" />
            <p>3D concept lab · Bold Ideas. Powerful Brands.</p>
          </div>
          <div className="lab-footer-links">
            <a href="/">Home</a>
            <a href="/services">Services</a>
            <a href="/contact">Contact</a>
          </div>
        </div>
        <div className="lab-container lab-footer-bottom">
          <span>© 2026 Rayen Media. Internal preview.</span>
          <span>Built for evaluation — not for customers yet.</span>
        </div>
      </footer>
    </div>
  );
}

export default function LabApp() {
  return (
    <MotionProvider>
      <LabPage />
    </MotionProvider>
  );
}
