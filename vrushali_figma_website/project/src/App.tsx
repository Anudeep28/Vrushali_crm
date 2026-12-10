import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronDown,
  CircleCheck,
  Code2,
  Facebook,
  Factory,
  Gift,
  Globe2,
  GraduationCap,
  HeartPulse,
  Instagram,
  Linkedin,
  LogIn,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  PenTool,
  Phone,
  Plus,
  Rocket,
  Search,
  Share2,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import InteractiveLayer from '@/components/InteractiveLayer';
import NfcDemoSection from '@/components/NfcDemoSection';
import ServiceAssemblySection from '@/components/ServiceAssemblySection';
import { serviceImages, editorialImages } from '@/lib/media';
import { projects, portfolioDisclaimer, type Project } from '@/lib/portfolio';
import { articles, type ArticlePost } from '@/lib/articles';
import { serviceDetails } from '@/lib/serviceDetails';
import TestimonialsSection from '@/components/TestimonialsSection';
import AnalyticsConsent from '@/components/AnalyticsConsent';
import { getCrmLoginUrl, sendCrmLead, flushCrmLeads } from '@/lib/crm';
import { absoluteUrl, getPageMeta, ogImageUrl } from '@/lib/seo';
import { analyticsConfigured, initAnalytics, resetAnalyticsConsent, trackPageView } from '@/lib/analytics';

type Service = {
  slug: string;
  title: string;
  eyebrow: string;
  headline: string;
  description: string;
  cardDescription: string;
  Icon: LucideIcon;
};

type FormValues = {
  fullName: string;
  mobile: string;
  email: string;
  message: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const business = {
  name: 'Rayen Media',
  tagline: 'Bold Ideas. Powerful Brands.',
  address: 'B Wing, Sajjangad, Kamdenu Estate, Hadapsar, Pune, Maharashtra, India',
  phone: '+91 87880 82757',
  phoneHref: 'tel:+918788082757',
  whatsapp: 'https://wa.me/918788082757?text=Hi%20Rayen%20Media%2C%20I%27d%20like%20to%20know%20more%20about%20your%20services.',
  email: 'vrushalilawande@rayenmedia.com',
  mapQuery: 'Sajjangad, Kamdenu Estate, Hadapsar, Pune, Maharashtra, India',
};

const services: Service[] = [
  {
    slug: 'digital-marketing',
    title: 'Digital Marketing',
    eyebrow: 'Digital marketing',
    headline: 'Campaigns that turn attention into enquiries',
    description: 'Strategy, SEO, Google and Meta Ads, and lead generation planned around your business goals.',
    cardDescription: 'Strategy and campaigns that move your business forward.',
    Icon: BarChart3,
  },
  {
    slug: 'social-media-marketing',
    title: 'Social Media Marketing',
    eyebrow: 'Social media',
    headline: 'Scroll-stopping content that builds community',
    description: 'Content designed to connect with your audience on Instagram, Facebook, LinkedIn and YouTube.',
    cardDescription: 'Content systems that make your brand impossible to ignore.',
    Icon: Share2,
  },
  {
    slug: 'website-development',
    title: 'Website Development',
    eyebrow: 'Web development',
    headline: 'Websites built to convert visitors into leads',
    description: 'Fast, responsive business websites and landing pages, with SEO and analytics set up.',
    cardDescription: 'High-performing websites designed around your next customer.',
    Icon: Code2,
  },
  {
    slug: 'branding-graphic-design',
    title: 'Branding & Graphic Design',
    eyebrow: 'Branding & design',
    headline: 'Brands people recognise and remember',
    description: 'Logos, brand identity, brochures and creative design that make every touchpoint feel right.',
    cardDescription: 'A distinctive visual identity for every brand moment.',
    Icon: PenTool,
  },
  {
    slug: 'seo-services',
    title: 'SEO Services',
    eyebrow: 'Search visibility',
    headline: 'Get found on Google by customers in Pune',
    description: 'On-page, technical and local SEO that builds steady organic traffic and enquiries.',
    cardDescription: 'A clear path from search visibility to qualified growth.',
    Icon: Search,
  },
  {
    slug: 'nfc-smart-business-cards',
    title: 'NFC Smart Business Cards',
    eyebrow: 'Smart networking',
    headline: 'Share your details with a single tap',
    description: 'NFC and QR business cards linked to a digital profile with your phone, email, website and socials.',
    cardDescription: 'A memorable first impression that travels with you.',
    Icon: Smartphone,
  },
  {
    slug: 'corporate-gifts',
    title: 'Corporate Branded Gifts',
    eyebrow: 'Corporate gifting',
    headline: 'Branded gifts your clients and teams keep',
    description: 'Welcome kits, festive hampers, event giveaways and logo-printed merchandise.',
    cardDescription: 'Thoughtful branded moments for teams and clients.',
    Icon: Gift,
  },
];

const industries = [
  ['Startups', Rocket],
  ['SMEs', BriefcaseBusiness],
  ['Corporate', Building2],
  ['Real estate', Globe2],
  ['Healthcare', HeartPulse],
  ['IT & technology', Code2],
  ['Education', GraduationCap],
  ['Retail & e-commerce', ShoppingBag],
  ['Manufacturing', Factory],
  ['Professional services', Users],
] as const;

const faqs = [
  ['What services does Rayen Media offer?', 'We bring digital marketing, social media, SEO, websites, branding, smart business cards and corporate gifting together under one creative partner.'],
  ['Do you work with businesses outside Pune?', 'Yes. Our team is based in Hadapsar, Pune and works with ambitious businesses across India.'],
  ['How do we get started?', 'Start with a free consultation. We listen to the business challenge, identify the opportunity and recommend a focused next step.'],
  ['Can you work with our existing team?', 'Absolutely. We can lead the full engagement or add strategy, creative and execution support to your in-house team.'],
  ['How do you report progress?', 'Every engagement is built around clear goals, transparent reporting and regular conversations about what is working.'],
  ['What makes Rayen Media different?', 'We combine sharp creative thinking with practical strategy, so every idea has a clear job to do for the business.'],
];

const processSteps = [
  ['01', 'Discover', 'We understand your goals, audience and the opportunity in front of you.'],
  ['02', 'Strategize', 'We turn the brief into a practical plan with clear priorities.'],
  ['03', 'Execute', 'Our creative and marketing team brings the plan to life.'],
  ['04', 'Optimize', 'We learn from the data and make every next move smarter.'],
  ['05', 'Grow', 'You get a stronger brand and a clearer path to your next milestone.'],
];

const whyPoints = [
  ['One team, seven services', 'Brand, web, campaigns and print share one plan instead of separate vendors.'],
  ['Strategy before execution', 'We agree the goal and how we will measure it before creative work starts.'],
  ['A named contact', 'You talk to the person responsible for the work, not a ticket queue.'],
  ['Plain-language reporting', 'What ran, what it cost and what it produced, explained without jargon.'],
  ['One connected scorecard', 'Every channel reports to the same business goals.'],
  ['A clear next step', 'Each month ends with a decision about what to do next.'],
] as const;

const mobileNavLinks = [
  ['/', 'Home'],
  ['/about', 'About us'],
  ['/work', 'Our work'],
  ['/blog', 'Blog & insights'],
  ['/contact', 'Contact'],
] as const;

const initialForm: FormValues = { fullName: '', mobile: '', email: '', message: '' };

function navigate(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function Anchor({ href, children, className = '', external = false, onClick }: { href: string; children: ReactNode; className?: string; external?: boolean; onClick?: () => void }) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (!external && href.startsWith('/')) {
          event.preventDefault();
          navigate(href);
        }
        onClick?.();
      }}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  );
}

function Logo({ footer = false }: { footer?: boolean }) {
  return (
    <Anchor href="/" className={`brand-lockup ${footer ? 'brand-lockup-footer' : ''}`}>
      <img src="/Rayen_logo_final_new_1.png" alt="Rayen Media — digital marketing agency in Pune" />
    </Anchor>
  );
}

function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#main-content"
      onClick={(event) => {
        const main = document.getElementById('main-content');
        if (!main) return;
        event.preventDefault();
        main.focus({ preventScroll: true });
        main.scrollIntoView({ block: 'start' });
      }}
    >
      Skip to main content
    </a>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const crmLoginUrl = getCrmLoginUrl();

  const closeMenu = () => {
    setMenuOpen(false);
    setServicesOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    const root = document.getElementById('root');
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    menu?.querySelector<HTMLElement>('[data-menu-initial]')?.focus();
    root?.setAttribute('aria-hidden', 'true');

    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        setServicesOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !menu) return;
      const focusable = Array.from(menu.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => element.getClientRects().length > 0,
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // Never leave the page scroll-locked if the viewport grows while the menu is open.
    const handleResize = () => {
      if (window.innerWidth > 760) {
        setMenuOpen(false);
        setServicesOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      root?.removeAttribute('aria-hidden');
      trigger?.focus();
    };
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="desktop-nav" aria-label="Primary navigation">
          <Anchor href="/">Home</Anchor>
          <Anchor href="/about">About us</Anchor>
          <div
            className="nav-dropdown"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setServicesOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && servicesOpen) {
                event.preventDefault();
                setServicesOpen(false);
                (event.currentTarget.querySelector('.nav-link') as HTMLElement | null)?.focus();
              }
            }}
          >
            <button
              type="button"
              className="nav-link"
              onClick={() => setServicesOpen((open) => !open)}
              aria-expanded={servicesOpen}
              aria-controls="services-menu"
            >
              Services <ChevronDown size={14} />
            </button>
            {servicesOpen && (
              <div className="services-menu" id="services-menu">
                {services.map((service) => (
                  <Anchor key={service.slug} href={`/services/${service.slug}`} className="services-menu-link">
                    <service.Icon size={16} />
                    {service.title}
                  </Anchor>
                ))}
              </div>
            )}
          </div>
          <Anchor href="/work">Our work</Anchor>
          <Anchor href="/blog">Blog</Anchor>
          <Anchor href="/contact">Contact</Anchor>
        </nav>
        <Anchor href={crmLoginUrl} external className="button button-small button-secondary header-login">CRM Login <LogIn size={14} /></Anchor>
        <Anchor href="/contact" className="button button-small button-primary header-cta">Book a free consultation <ArrowUpRight size={15} /></Anchor>
        <button
          ref={triggerRef}
          type="button"
          className="mobile-menu-trigger"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-haspopup="dialog"
        >
          <Menu size={23} />
        </button>
      </div>
      {menuOpen &&
        createPortal(
          <div className="mobile-menu" id="mobile-menu" ref={menuRef} role="dialog" aria-modal="true" aria-label="Site menu">
            <div className="mobile-menu-top">
              <Logo />
              <button type="button" className="icon-button" onClick={closeMenu} aria-label="Close menu" data-menu-initial>
                <X size={22} />
              </button>
            </div>
            <nav className="mobile-nav" aria-label="Mobile navigation">
              {mobileNavLinks.map(([path, label]) => <Anchor key={path} href={path} className="mobile-nav-link" onClick={closeMenu}>{label}</Anchor>)}
              <button
                type="button"
                className="mobile-nav-link mobile-services-toggle"
                onClick={() => setServicesOpen((open) => !open)}
                aria-expanded={servicesOpen}
                aria-controls="mobile-services"
              >
                Services <ChevronDown size={18} className={servicesOpen ? 'rotate-180' : ''} />
              </button>
              {servicesOpen && <div className="mobile-services-list" id="mobile-services">{services.map((service) => <Anchor key={service.slug} href={`/services/${service.slug}`} onClick={closeMenu}>{service.title}</Anchor>)}</div>}
              <Anchor href={crmLoginUrl} external className="mobile-nav-link mobile-login-link" onClick={closeMenu}>CRM Login <LogIn size={18} /></Anchor>
            </nav>
            <div className="mobile-menu-actions">
              <Anchor href={business.phoneHref} className="button button-secondary" onClick={closeMenu}><Phone size={16} /> Call us</Anchor>
              <Anchor href={business.whatsapp} className="button button-whatsapp" external><MessageCircle size={16} /> WhatsApp</Anchor>
              <Anchor href="/contact" className="button button-primary" onClick={closeMenu}>Book a free consultation <ArrowUpRight size={15} /></Anchor>
            </div>
          </div>,
          document.body,
        )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand"><Logo footer /><p>Creative digital media and marketing company in Hadapsar, Pune.</p><div className="social-row">
          <Anchor href="https://www.instagram.com/rayen_media" external className="social-link instagram" aria-label="Rayen Media on Instagram"><Instagram size={18} /></Anchor>
          <Anchor href="https://www.facebook.com/profile.php?id=61595661473721" external className="social-link facebook" aria-label="Rayen Media on Facebook"><Facebook size={18} /></Anchor>
          <Anchor href="https://www.linkedin.com/in/rayenmedia/" external className="social-link linkedin" aria-label="Rayen Media on LinkedIn"><Linkedin size={18} /></Anchor>
        </div></div>
        <div className="footer-column"><span className="footer-label">Company</span><Anchor href="/about">About us</Anchor><Anchor href="/work">Our work</Anchor><Anchor href="/blog">Blog & insights</Anchor><Anchor href="/contact">Contact</Anchor><Anchor href={getCrmLoginUrl()} external>CRM Login</Anchor></div>
        <div className="footer-column"><span className="footer-label">Services</span>{services.slice(0, 5).map((service) => <Anchor key={service.slug} href={`/services/${service.slug}`}>{service.title}</Anchor>)}</div>
        <div className="footer-column footer-contact"><span className="footer-label">Get in touch</span><Anchor href={business.phoneHref}><Phone size={15} /> {business.phone}</Anchor><Anchor href={business.whatsapp} external><MessageCircle size={15} /> WhatsApp us</Anchor><Anchor href={`mailto:${business.email}`}><Mail size={15} /> {business.email}</Anchor><span><MapPin size={15} /> {business.address}</span></div>
      </div>
      <div className="container footer-bottom"><span>© 2026 Rayen Media. All rights reserved.</span><div><Anchor href="/privacy">Privacy policy</Anchor><Anchor href="/terms">Terms & conditions</Anchor>{analyticsConfigured() && <button type="button" className="footer-analytics-link" onClick={() => { resetAnalyticsConsent(); window.location.reload(); }}>Analytics settings</button>}<span className="footer-powered">Powered by Eneru</span></div></div>
    </footer>
  );
}

function FloatingActions() {
  const [scrolled, setScrolled] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 280);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('.cta-banner, .site-footer'));
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') return undefined;
    const visibleTargets = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleTargets.add(entry.target);
          else visibleTargets.delete(entry.target);
        });
        setBlocked(visibleTargets.size > 0);
      },
      { rootMargin: '0px 0px 120px 0px', threshold: 0 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  // Only appears once the visitor is in the page body, and steps aside for the
  // CTA banner and footer so it never covers contact details or form actions.
  if (!scrolled || blocked) return null;

  return (
    <div className="floating-actions">
      <Anchor href={business.whatsapp} external className="floating-action floating-whatsapp" aria-label="Chat with Rayen Media on WhatsApp"><MessageCircle size={20} /></Anchor>
      <Anchor href={business.phoneHref} className="floating-action floating-call" aria-label="Call Rayen Media"><Phone size={18} /></Anchor>
    </div>
  );
}

function SectionHeading({ eyebrow, title, text, light = false }: { eyebrow: string; title: string; text?: string; light?: boolean }) {
  return <div className={`section-heading ${light ? 'section-heading-light' : ''}`}><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>;
}

function StaticHero() {
  return (
    <section className="container hero-wrap">
      <div className="hero-carousel hero-carousel-full hero-static">
        <div className="hero-art">
          <img
            className="hero-service-image"
            src="/hero-rayen-1600.webp"
            srcSet="/hero-rayen-800.webp 800w, /hero-rayen-1600.webp 1600w"
            sizes="(max-width: 760px) 100vw, 1312px"
            alt="Creative team collaborating on a branding and marketing project"
            width={1600}
            height={1000}
            loading="eager"
            decoding="async"
          />
          <div className="hero-art-overlay" />
        </div>
        <div className="hero-copy hero-copy-overlay">
          <span className="eyebrow eyebrow-light">Digital marketing agency in Pune</span>
          <h1>Bold ideas.<br /><em>Powerful brands.</em></h1>
          <p>Rayen Media brings strategy, creative and technology together — one partner for your brand, website, campaigns and growth.</p>
          <div className="hero-actions hero-actions-static">
            <Anchor href="/contact" className="button button-light">Book a free consultation <ArrowUpRight size={16} /></Anchor>
            <a href="#one-system" className="button button-outline-light">Explore our services <ArrowRight size={16} /></a>
          </div>
        </div>
        <div className="hero-visual-label"><span>Rayen Media / Pune</span><span>One partner</span></div>
      </div>
    </section>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return <article className={'project-card project-' + project.accent}><div className="project-visual"><img className="project-image" src={project.image} alt={project.alt} loading="lazy" decoding="async" /><div className="project-image-overlay" /><span className="project-type">{project.type}</span><span className="project-status">Concept placeholder</span></div><div className="project-card-bottom"><h3>{project.title}</h3></div></article>;
}

function CTA() {
  return (
    <section className="container">
      <div className="cta-banner">
        <div>
          <span className="eyebrow eyebrow-light">Your next move starts here</span>
          <h2>From digital growth to branded moments — let’s make your brand stand out.</h2>
          <p className="cta-note">Tell us what you’re working towards. We’ll recommend the clearest next step.</p>
        </div>
        <div className="cta-actions">
          <Anchor href="/contact" className="button button-light">Book a free consultation <ArrowUpRight size={16} /></Anchor>
          <Anchor href={business.whatsapp} external className="button button-outline-light"><MessageCircle size={16} /> Chat with our team</Anchor>
        </div>
      </div>
    </section>
  );
}

function FAQSection() {
  const [open, setOpen] = useState(0);
  return (
    <section className="section section-lavender">
      <div className="container faq-layout">
        <SectionHeading eyebrow="Good to know" title="Questions, answered." text="A few things businesses often want to know before we get started." />
        <div className="faq-list">
          {faqs.map(([question, answer], index) => {
            const expanded = open === index;
            return (
              <div className={`faq-item ${expanded ? 'open' : ''}`} key={question}>
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => setOpen(expanded ? -1 : index)}
                  aria-expanded={expanded}
                  aria-controls={`faq-answer-${index}`}
                  id={`faq-question-${index}`}
                >
                  <span>{question}</span>
                  {expanded ? <Minus size={19} /> : <Plus size={19} />}
                </button>
                {expanded && <p id={`faq-answer-${index}`} aria-labelledby={`faq-question-${index}`}>{answer}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HomePage() {
  return <><Header /><main id="main-content" tabIndex={-1}><StaticHero /><ServiceAssemblySection services={services} compact /><section className="section intro-section"><div className="container intro-grid"><div><span className="eyebrow">Digital marketing agency in Pune</span><h2>Grow your brand.<br /><em>Strengthen your digital presence.</em></h2></div><div className="intro-copy"><p>Rayen Media is a creative digital media and marketing company in Hadapsar, Pune. We blend strategy, design and technology to help ambitious businesses move with confidence.</p><div className="inline-actions"><Anchor href="/contact" className="button button-primary">Book a free consultation <ArrowUpRight size={16} /></Anchor><Anchor href="/work" className="text-link">Explore our work <ArrowRight size={16} /></Anchor></div></div></div></section><section className="section"><div className="container"><div className="section-heading-row"><SectionHeading eyebrow="Featured concepts" title="Concept work that shows how we think." text="Illustrative concepts that show how we think and build — approved client work will replace these placeholders." /><Anchor href="/work" className="text-link section-side-link">View all concepts <ArrowRight size={16} /></Anchor></div><div className="project-grid">{projects.slice(0, 3).map((project) => <ProjectCard key={project.title} project={project} />)}</div><p className="work-disclaimer">{portfolioDisclaimer}</p></div></section><section className="why-section"><div className="container why-layout"><div><span className="eyebrow eyebrow-light">Why Rayen Media</span><h2>Bold ideas,<br /><em>backed by strategy.</em></h2><p>We make the work feel good and work hard. Every campaign, page and brand touchpoint is built with a clear purpose.</p><Anchor href="/about" className="button button-light">Meet Rayen Media <ArrowRight size={16} /></Anchor></div><div className="why-points">{whyPoints.map(([title, text], index) => <div className="why-point" key={title}><span>0{index + 1}</span><div><strong>{title}</strong><small>{text}</small></div><ArrowUpRight size={16} /></div>)}</div></div></section><section className="section"><div className="container"><SectionHeading eyebrow="Who we work with" title="From startups to established enterprises." text="Wherever you are in the journey, we bring the right mix of clarity and creativity." /><div className="industry-list">{industries.map(([name, Icon]) => <div className="industry-chip" key={name}><Icon size={16} />{name}</div>)}</div></div></section><NfcDemoSection business={business} variant="home" /><section className="section section-lavender"><div className="container"><SectionHeading eyebrow="Our process" title="A clear path from first call to growth." text="Simple steps. Shared momentum. No mystery in the middle." /><div className="process-grid">{processSteps.map(([number, title, description]) => <div className="process-step" key={number}><span className="process-number">{number}</span><div><h3>{title}</h3><p>{description}</p></div></div>)}</div></div></section><section className="section"><div className="container"><div className="section-heading-row"><SectionHeading eyebrow="Latest insights" title="Ideas to grow your business." text="Practical thinking for brands building their next advantage." /><Anchor href="/blog" className="text-link section-side-link">Read the blog <ArrowRight size={16} /></Anchor></div><div className="blog-grid">{articles.map((post) => <BlogCard key={post.slug} post={post} />)}</div></div></section><FAQSection /><TestimonialsSection /><CTA /></main><Footer /><FloatingActions /></>;
}

function BlogCard({ post }: { post: ArticlePost }) {
  return <article className="blog-card"><div className="blog-card-image"><img className="blog-image" src={post.image} alt={post.alt} loading="lazy" decoding="async" /><div className="blog-image-overlay" /><span>{post.category}</span></div><div className="blog-card-copy"><div className="blog-meta"><span>{post.date}</span><span>{post.time}</span></div><h3>{post.title}</h3><p>{post.excerpt}</p><Anchor href={'/blog/' + post.slug} className="text-link">Read article <ArrowUpRight size={15} /></Anchor></div></article>;
}

type Crumb = { label: string; href?: string };

function Breadcrumb({ trail }: { trail: Crumb[] }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <ol>
        {trail.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            {item.href && index < trail.length - 1
              ? <Anchor href={item.href}>{item.label}</Anchor>
              : <span aria-current={index === trail.length - 1 ? 'page' : undefined}>{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function InnerHero({ trail, eyebrow, title, text, imageSrc, imageAlt, children }: { trail?: Crumb[]; eyebrow: string; title: string; text: string; imageSrc?: string; imageAlt?: string; children?: ReactNode }) {
  return <section className="inner-hero"><div className="container"><Breadcrumb trail={trail ?? [{ label: 'Home', href: '/' }, { label: title }]} /><div className="inner-hero-content"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p>{children}</div>{imageSrc && imageAlt ? <div className="inner-hero-photo"><img src={imageSrc} alt={imageAlt} loading="lazy" decoding="async" /><div className="inner-hero-photo-overlay" /></div> : <div className="inner-hero-shape"><div className="shape-orb" /><div className="shape-line shape-line-one" /><div className="shape-line shape-line-two" /></div>}</div></div></section>;
}

function AboutPage() {
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: 'About us' }]} eyebrow="About Rayen Media" title="We turn creative ideas into measurable business outcomes." text="Rayen Media is a creative digital media and marketing company based in Hadapsar, Pune. We help businesses build a brand people notice and a digital presence that keeps working." imageSrc={editorialImages.team.src} imageAlt={editorialImages.team.alt}><div className="hero-actions"><Anchor href="/contact" className="button button-primary">Let’s build something <ArrowUpRight size={16} /></Anchor></div></InnerHero><section className="section"><div className="container split-content"><div><span className="eyebrow">Who we are</span><h2>A small, senior team with a big-picture view.</h2></div><div><p className="lead-copy">The best work happens when strategy and creativity are in the same room. That is how we work at Rayen Media — close to the challenge, curious about the audience and focused on outcomes you can actually see.</p><p>From the first conversation to the final report, we keep things clear, collaborative and considered. No generic packages. No noise for the sake of noise. Just ideas with a job to do.</p></div></div></section><section className="mission-section"><div className="container mission-card"><Sparkles size={25} /><span className="eyebrow eyebrow-light">Our mission</span><h2>To create brand value, meaningful engagement and momentum for businesses ready to grow.</h2></div></section><section className="section section-lavender"><div className="container"><SectionHeading eyebrow="What we value" title="The principles behind every project." /><div className="values-grid">{[['01', 'Creativity with purpose', 'We look for the idea that makes the business clearer, not simply louder.'], ['02', 'Data-driven decisions', 'We pair instinct with evidence so the work keeps getting sharper.'], ['03', 'Partnership over process', 'We work with you, not around you, from brief to breakthrough.'], ['04', 'Progress you can feel', 'Every engagement has a clear next step and a way to measure it.']].map(([number, title, text]) => <article className="value-card" key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div></div></section><CTA /></main><Footer /><FloatingActions /></>;
}

function ServicesPage() {
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: 'Services' }]} eyebrow="Our services" title="Integrated services for every stage of your digital growth." text="From a sharper brand story to a stronger stream of enquiries, we bring the specialists and the thinking together." imageSrc={editorialImages.studio.src} imageAlt={editorialImages.studio.alt}><div className="service-jump-list">{services.map((service) => <a key={service.slug} href={`#${service.slug}`}>{service.title}</a>)}</div></InnerHero><ServiceAssemblySection services={services} /><section className="section" id="services-list"><div className="container service-blocks">{services.map((service, index) => <article className={`service-block ${index % 2 ? 'reverse' : ''}`} id={service.slug} key={service.slug}><div className="service-block-visual"><img className="service-photo" src={serviceImages[index].src} alt={serviceImages[index].alt} loading="lazy" decoding="async" /><div className="service-photo-overlay" /><service.Icon size={38} /><span>RAYEN / {String(index + 1).padStart(2, '0')}</span><div className="service-block-grid" /></div><div className="service-block-copy"><span className="eyebrow">{service.eyebrow}</span><h2>{service.title}</h2><p>{service.description}</p><div className="checklist"><span><Check size={15} /> Strategic direction</span><span><Check size={15} /> Creative execution</span><span><Check size={15} /> Clear reporting</span><span><Check size={15} /> Ongoing optimization</span></div><div className="inline-actions"><Anchor href={`/services/${service.slug}`} className="button button-primary">Explore {service.title.split(' ')[0]} <ArrowUpRight size={16} /></Anchor><Anchor href={business.whatsapp} external className="text-link">Chat with our team <MessageCircle size={16} /></Anchor></div></div></article>)}</div></section><CTA /></main><Footer /><FloatingActions /></>;
}

function ServicePage({ service }: { service: Service }) {
  const serviceIndex = services.findIndex((item) => item.slug === service.slug);
  const detail = serviceDetails[service.slug];
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: service.title }]} eyebrow={service.eyebrow} title={service.headline} text={`${service.description} Built for ambitious businesses in Pune and beyond.`} imageSrc={serviceImages[serviceIndex].src} imageAlt={serviceImages[serviceIndex].alt}><div className="hero-actions"><Anchor href="#enquiry" className="button button-primary">Get a free quote <ArrowUpRight size={16} /></Anchor><Anchor href={business.whatsapp} external className="button button-secondary"><MessageCircle size={16} /> Chat with our team</Anchor></div></InnerHero>{service.slug === 'nfc-smart-business-cards' ? <NfcDemoSection business={business} /> : null}<section className="section"><div className="container"><SectionHeading eyebrow="Sound familiar?" title="The challenge is usually bigger than one channel." text="The surface problem is rarely the whole story. We help you see the bigger picture, then build the right response." /><div className="pain-grid">{detail.painPoints.map((point, index) => <article className="pain-card" key={point}><span>0{index + 1}</span><CircleCheck size={20} /><h3>{point}</h3></article>)}</div></div></section><section className="section section-lavender"><div className="container"><SectionHeading eyebrow="What’s included" title="Everything you need to move with intent." /><div className="deliverable-grid">{detail.deliverables.map((deliverable) => <article className="deliverable-card" key={deliverable}><div className="icon-box"><Check size={18} /></div><h3>{deliverable}</h3><p>Thoughtful, practical work shaped around your business and your next milestone.</p></article>)}</div></div></section><section className="who-section"><div className="container who-layout"><div><span className="eyebrow eyebrow-light">Who it’s for</span><h2>Built for businesses<br /><em>ready to grow.</em></h2></div><div><p>{detail.audience}</p><div className="mini-industry-list">{industries.filter(([name]) => detail.industries.includes(name)).map(([name, Icon]) => <span key={name}><Icon size={15} />{name}</span>)}</div></div></div></section><section className="section"><div className="container"><SectionHeading eyebrow="How it works" title="From enquiry to results." /><div className="service-process-grid">{['Enquiry', 'Discovery call', 'Proposal', 'Onboarding', 'Launch', 'Report & refine'].map((item, index) => <div className="service-process-step" key={item}><span>0{index + 1}</span><h3>{item}</h3>{index < 5 && <ArrowRight size={18} />}</div>)}</div></div></section><section className="section section-lavender"><div className="container"><div className="section-heading-row"><SectionHeading eyebrow="Related services" title="One strong move can unlock another." /><Anchor href="/services" className="text-link section-side-link">View all services <ArrowRight size={16} /></Anchor></div><div className="related-services">{services.filter((item) => item.slug !== service.slug).slice(0, 3).map((item) => <Anchor key={item.slug} href={`/services/${item.slug}`} className="related-service"><item.Icon size={19} /><span>{item.title}</span><ArrowUpRight size={15} /></Anchor>)}</div></div></section><section className="section" id="enquiry"><div className="container enquiry-layout"><div className="enquiry-side"><span className="eyebrow">Let’s talk</span><h2>Get a free {service.title.toLowerCase()} quote.</h2><p>Tell us where you are today and what you want to make possible. We’ll come back with a clear next step.</p><div className="enquiry-promises"><span><Check size={16} /> Free initial consultation</span><span><Check size={16} /> Tailored proposal</span><span><Check size={16} /> Transparent reporting</span></div></div><EnquiryForm service={service.title} /></div></section><CTA /></main><Footer /><FloatingActions /></>;
}

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const mobile = values.mobile.replace(/\D/g, '');
  if (!/^[\p{L}\p{M}][\p{L}\p{M}'’. -]{1,79}$/u.test(values.fullName.trim())) errors.fullName = 'Please enter your full name.';
  if (!/^[6-9]\d{9}$/.test(mobile)) errors.mobile = 'Please enter a valid 10-digit mobile number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Please enter a valid email address.';
  if (values.message.length > 1000) errors.message = 'Please keep your message under 1,000 characters.';
  return errors;
}

function EnquiryForm({ service = 'General' }: { service?: string }) {
  const [values, setValues] = useState<FormValues>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [honeypot, setHoneypot] = useState('');

  const updateValue = (key: keyof FormValues, value: string) => setValues((current) => ({ ...current, [key]: value }));
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Bots fill the off-screen field; real visitors never see it. Answer as success
    // without writing anything to the database.
    if (honeypot.trim() !== '') {
      setStatus('success');
      return;
    }
    const nextErrors = validateForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStatus('sending');
    const mobile = values.mobile.replace(/\D/g, '').slice(-10);
    const pageUrl = window.location.href;
    const utm = Object.fromEntries(new URLSearchParams(window.location.search).entries());
    const crmLead = {
      fullName: values.fullName.trim(),
      mobile,
      email: values.email.trim(),
      message: values.message.trim(),
      service,
      pageUrl,
      utm,
    };
    const crmPromise = sendCrmLead(crmLead);
    const { error } = supabase ? await supabase.from('enquiries').insert({ full_name: crmLead.fullName, mobile, email: crmLead.email, message: crmLead.message, service, page_url: pageUrl, utm }) : { error: new Error('Lead capture is not available') };
    const crmSaved = await crmPromise;
    if (error && !crmSaved) {
      setStatus('error');
      return;
    }
    setStatus('success');
    if (window.location.pathname === '/contact') window.history.replaceState({}, '', '/contact?sent=1');
  };

  if (status === 'success') return <div className="success-card" role="status" aria-live="polite"><div className="success-icon"><Check size={24} /></div><span className="eyebrow">Thank you</span><h2>We’ve received your enquiry.</h2><p>Our team will contact you shortly.</p><button type="button" className="button button-secondary" onClick={() => { setValues(initialForm); setHoneypot(''); setStatus('idle'); }}>Send another enquiry</button></div>;

  return <form className="enquiry-form" onSubmit={handleSubmit} noValidate><div className="form-honeypot" aria-hidden="true"><label>Company website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} /></label></div><div className="form-heading"><span className="eyebrow">Start a conversation</span><h2>Tell us about your project.</h2><p>Four simple fields. A thoughtful reply from our team.</p></div><div className="form-grid"><label>Full name<input id="full-name" type="text" value={values.fullName} onChange={(event) => updateValue('fullName', event.target.value)} onBlur={() => setErrors((current) => ({ ...current, ...validateForm(values) }))} placeholder="Enter your full name" autoComplete="name" required aria-invalid={errors.fullName ? true : undefined} aria-describedby={errors.fullName ? 'full-name-error' : undefined} />{errors.fullName && <small id="full-name-error" role="alert">{errors.fullName}</small>}</label><label>Mobile number<input id="mobile" type="tel" value={values.mobile} onChange={(event) => updateValue('mobile', event.target.value)} placeholder="Enter your mobile number" autoComplete="tel" inputMode="tel" required aria-invalid={errors.mobile ? true : undefined} aria-describedby={errors.mobile ? 'mobile-error' : undefined} />{errors.mobile && <small id="mobile-error" role="alert">{errors.mobile}</small>}</label><label>Email ID<input id="email" type="email" value={values.email} onChange={(event) => updateValue('email', event.target.value)} placeholder="Enter your email address" autoComplete="email" required aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'email-error' : undefined} />{errors.email && <small id="email-error" role="alert">{errors.email}</small>}</label><label className="full-label">Comment / message<textarea id="message" value={values.message} onChange={(event) => updateValue('message', event.target.value)} placeholder="Write your message or enquiry here..." rows={4} maxLength={1000} aria-invalid={errors.message ? true : undefined} aria-describedby={errors.message ? 'message-error' : 'message-count'} /> <span className="character-count" id="message-count" aria-live="polite">{values.message.length} / 1000</span>{errors.message && <small id="message-error" role="alert">{errors.message}</small>}</label></div>{status === 'error' && <p className="form-error" role="alert">We couldn’t send your enquiry just now. Please try again in a moment, or call or WhatsApp us on {business.phone}.</p>}<button type="submit" className="button button-primary form-submit" disabled={status === 'sending'} aria-busy={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Submit enquiry'} <ArrowUpRight size={16} /></button><p className="form-consent">By submitting, you agree to be contacted about your enquiry. See our <Anchor href="/privacy">Privacy policy</Anchor>.</p><p className="spam-note">Protected by spam filtering</p></form>;
}

function ContactPage() {
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} eyebrow="Contact Rayen Media" title="Tell us about your project." text="Have a question, a challenge or a good idea you want to explore? Our office is in Hadapsar, Pune and our inbox is open." imageSrc={editorialImages.meeting.src} imageAlt={editorialImages.meeting.alt}><div className="hero-actions"><Anchor href={business.phoneHref} className="button button-primary"><Phone size={16} /> Call us</Anchor><Anchor href={business.whatsapp} external className="button button-secondary"><MessageCircle size={16} /> WhatsApp us</Anchor></div></InnerHero><section className="section"><div className="container contact-layout"><div className="contact-details"><span className="eyebrow">Get in touch</span><h2>Good work starts with a good conversation.</h2><p>Tell us what you are working towards. We’ll help you make sense of the opportunity and find a useful next step.</p><div className="contact-cards"><Anchor href={business.phoneHref} className="contact-card"><span className="icon-box"><Phone size={18} /></span><span><small>Call</small><strong>{business.phone}</strong></span><ArrowUpRight size={16} /></Anchor><Anchor href={business.whatsapp} external className="contact-card"><span className="icon-box"><MessageCircle size={18} /></span><span><small>WhatsApp</small><strong>Chat with our team</strong></span><ArrowUpRight size={16} /></Anchor><Anchor href={`mailto:${business.email}`} className="contact-card"><span className="icon-box"><Mail size={18} /></span><span><small>Email</small><strong>{business.email}</strong></span><ArrowUpRight size={16} /></Anchor><a href="https://www.google.com/maps/dir/?api=1&destination=Sajjangad%2C%20Kamdenu%20Estate%2C%20Hadapsar%2C%20Pune%2C%20Maharashtra%2C%20India" target="_blank" rel="noopener noreferrer" className="contact-card"><span className="icon-box"><MapPin size={18} /></span><span><small>Office</small><strong>{business.address}</strong></span><ArrowUpRight size={16} /></a></div></div><EnquiryForm /></div></section><section className="container map-section"><div className="map-header"><div><span className="eyebrow">Find us</span><h2>Our office in Hadapsar, Pune.</h2></div><a href="https://www.google.com/maps/dir/?api=1&destination=Sajjangad%2C%20Kamdenu%20Estate%2C%20Hadapsar%2C%20Pune%2C%20Maharashtra%2C%20India" target="_blank" rel="noopener noreferrer" className="text-link">Get directions <ArrowUpRight size={16} /></a></div><iframe title="Rayen Media location map" className="map-frame" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(business.mapQuery)}&output=embed`} /></section><CTA /></main><Footer /><FloatingActions /></>;
}

function WorkPage() {
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'Websites', 'Campaigns', 'Social Creatives', 'Branding', 'SEO', 'NFC Cards'];
  const shown = filter === 'All' ? projects : projects.filter((project) => project.type === filter);
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: 'Our work' }]} eyebrow="Concept work" title="Bold ideas, explored." text="Illustrative concept work across brand, digital and campaigns. Approved client projects will replace these placeholders." imageSrc={editorialImages.studio.src} imageAlt={editorialImages.studio.alt}><div className="hero-actions"><Anchor href="/contact" className="button button-primary">Discuss a similar project <ArrowUpRight size={16} /></Anchor></div></InnerHero><section className="section"><div className="container"><div className="filter-row">{filters.map((item) => <button type="button" key={item} className={`filter-chip ${filter === item ? 'active' : ''}`} onClick={() => { setFilter(item); window.history.replaceState({}, '', item === 'All' ? '/work' : `/work?type=${item.toLowerCase().replace(' ', '-')}`); }}>{item}</button>)}</div><p className="work-disclaimer">{portfolioDisclaimer}</p><div className="project-grid project-grid-large">{shown.map((project) => <ProjectCard key={project.title} project={project} />)}</div></div></section><CTA /></main><Footer /><FloatingActions /></>;
}

function BlogPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const categories = useMemo(() => ['All', ...Array.from(new Set(articles.map((post) => post.category)))], []);
  const filtered = useMemo(() => articles.filter((post) => {
    const matchesCategory = category === 'All' || post.category === category;
    const haystack = (post.title + ' ' + post.excerpt + ' ' + post.category).toLowerCase();
    return matchesCategory && haystack.includes(search.trim().toLowerCase());
  }), [search, category]);
  const showFeatured = category === 'All' && search.trim() === '';
  const featured = showFeatured ? filtered[0] : undefined;
  const gridPosts = showFeatured ? filtered.slice(1) : filtered;
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: 'Blog & insights' }]} eyebrow="Blog & insights" title="Ideas to grow your business." text="Practical thinking on digital marketing, SEO, social media and branding for growing businesses in Pune." imageSrc={editorialImages.strategy.src} imageAlt={editorialImages.strategy.alt}><div className="blog-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search insights" aria-label="Search insights" /></div></InnerHero><section className="section"><div className="container"><div className="category-row">{categories.map((item) => <button type="button" key={item} className={'filter-chip ' + (category === item ? 'active' : '')} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>{featured ? <div className="featured-post"><div className="featured-post-art"><img className="featured-post-image" src={featured.image} alt={featured.alt} loading="lazy" decoding="async" /><div className="featured-post-overlay" /><span>FEATURED / 01</span><div className="featured-word">IDEAS<br /><em>IN MOTION</em></div></div><div className="featured-post-copy"><span className="eyebrow eyebrow-light">{featured.category}</span><h2>{featured.title}</h2><p>{featured.excerpt}</p><Anchor href={'/blog/' + featured.slug} className="button button-primary">Read article <ArrowUpRight size={16} /></Anchor></div></div> : null}<div className="section-heading-row blog-latest-heading"><SectionHeading eyebrow={showFeatured ? 'Latest posts' : 'Filtered posts'} title={search.trim() ? 'Results for “' + search.trim() + '”' : category === 'All' ? 'Fresh thinking for your next move.' : category + ' insights.'} /><span className="result-count">{filtered.length === 1 ? '1 article' : filtered.length + ' articles'}</span></div>{gridPosts.length > 0 ? <div className="blog-grid">{gridPosts.map((post) => <BlogCard key={post.slug} post={post} />)}</div> : <p className="blog-empty">No articles match this search yet. Try another keyword or category.</p>}</div></section><CTA /></main><Footer /><FloatingActions /></>;
}

function SimplePage({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return <><Header /><main id="main-content" tabIndex={-1}><InnerHero trail={[{ label: 'Home', href: '/' }, { label: title }]} eyebrow={eyebrow} title={title} text="Please review the information below. If you have a question about how we work, contact the Rayen Media team."><Anchor href="/contact" className="button button-primary">Contact our team <ArrowUpRight size={16} /></Anchor></InnerHero><section className="section"><div className="container legal-copy">{children}</div></section></main><Footer /><FloatingActions /></>;
}

function ArticlePage({ article }: { article: ArticlePost }) {
  return <><Header /><main id="main-content" tabIndex={-1}><section className="article-hero"><div className="container"><Breadcrumb trail={[{ label: 'Home', href: '/' }, { label: 'Blog & insights', href: '/blog' }, { label: article.title }]} /><span className="eyebrow">{article.category}</span><h1>{article.title}</h1><p className="article-standfirst">{article.excerpt}</p><div className="article-meta"><span>{article.date}</span><span>{article.time}</span><span>Rayen Media</span></div></div></section><article className="container article-layout"><div className="article-art"><img className="article-image" src={article.image} alt={article.alt} decoding="async" /><div className="article-image-overlay" /><span>RAYEN / INSIGHTS</span><div><strong>{article.artNumber}</strong><small>{article.artCaption}</small></div></div><div className="article-body">{article.body.map((block, index) => { if (block.type === 'h2') return <h2 key={index}>{block.text}</h2>; if (block.type === 'ul') return <ul key={index}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>; return <p key={index} className={index === 0 ? 'lead-copy' : undefined}>{block.text}</p>; })}</div></article><CTA /></main><Footer /><FloatingActions /></>;
}

function NotFoundPage() {
  return <><Header /><main id="main-content" tabIndex={-1}><section className="not-found"><div className="container"><span className="eyebrow">404 / Page not found</span><h1>That page took a different route.</h1><p>Let’s get you back to something useful.</p><div className="hero-actions"><Anchor href="/" className="button button-primary">Back to home <ArrowRight size={16} /></Anchor><Anchor href="/contact" className="button button-secondary">Contact us</Anchor></div></div></section></main><Footer /></>;
}

function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => { const updatePath = () => setPath(window.location.pathname); window.addEventListener('popstate', updatePath); return () => window.removeEventListener('popstate', updatePath); }, []);
  useEffect(() => { initAnalytics(); }, []);

  useEffect(() => {
    void flushCrmLeads();
    const retry = () => { void flushCrmLeads(); };
    const onVisibility = () => { if (!document.hidden) retry(); };
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', retry);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const meta = getPageMeta(path);
    const title = meta?.title ?? 'Page Not Found | Rayen Media';
    const description = meta?.description ?? 'That page could not be found.';
    const canonical = meta ? absoluteUrl(meta.path) : absoluteUrl(path);

    const setMetaTag = (attribute: 'name' | 'property', key: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };
    const setLink = (rel: string, href: string) => {
      let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!element) {
        element = document.createElement('link');
        element.setAttribute('rel', rel);
        document.head.appendChild(element);
      }
      element.setAttribute('href', href);
    };

    document.title = title;
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', meta ? 'index, follow' : 'noindex, follow');
    setMetaTag('property', 'og:type', meta?.type ?? 'website');
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonical);
    setMetaTag('property', 'og:image', ogImageUrl);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogImageUrl);
    setLink('canonical', canonical);
    trackPageView(path);
  }, [path]);
  let page: ReactNode = <NotFoundPage />;
  if (path === '/') page = <HomePage />;
  else if (path === '/about') page = <AboutPage />;
  else if (path === '/services') page = <ServicesPage />;
  else if (path.startsWith('/services/')) { const service = services.find((item) => item.slug === path.split('/')[2]); page = service ? <ServicePage service={service} /> : <NotFoundPage />; }
  else if (path === '/work') page = <WorkPage />;
  else if (path === '/blog') page = <BlogPage />;
  else if (path.startsWith('/blog/')) { const article = articles.find((item) => item.slug === path.slice('/blog/'.length)); page = article ? <ArticlePage article={article} /> : <NotFoundPage />; }
  else if (path === '/contact') page = <ContactPage />;
  else if (path === '/privacy') page = <SimplePage eyebrow="Privacy" title="Privacy policy"><p>Rayen Media respects your privacy. When you contact us, we collect the information you choose to share, such as your name, phone number, email address and message.</p><h2>How we use your information</h2><p>We use enquiry information to respond to your request, prepare relevant recommendations and improve the way we communicate with prospective clients. We do not sell your information.</p><h2>How long we keep it</h2><p>Enquiries are stored securely for as long as needed to manage the conversation and maintain appropriate business records. You can ask us to update or remove your information by contacting us.</p><h2>Analytics and cookies</h2><p>If you choose “Allow analytics”, we load Google Analytics or Google Tag Manager to understand which pages are useful and how visitors find us. Analytics scripts are not loaded before you choose. You can change your choice at any time using “Analytics settings” in the footer.</p><p>We also use essential cookies and local storage for security, to remember your privacy choice and, if our studio CRM is briefly unavailable, to retry delivery of your enquiry. We do not sell personal information.</p><h2>How enquiries are handled</h2><p>Enquiry details are stored in our secure lead system and shared with the Rayen Media team through our studio CRM so we can follow up. Access is restricted to authorised team members.</p><h2>Contact</h2><p>For privacy questions, email {business.email}.</p></SimplePage>;
  else if (path === '/terms') page = <SimplePage eyebrow="Legal" title="Terms & conditions"><p>By using this website, you agree to use it for lawful purposes and to treat the content as general information about Rayen Media’s services.</p><h2>Our services</h2><p>Any scope, timelines, deliverables and fees are agreed separately in writing before work begins. Website content is subject to change as our services develop.</p><h2>Content and intellectual property</h2><p>Text, visual systems and examples on this website belong to Rayen Media unless otherwise stated. Please do not reproduce them without permission.</p><h2>Questions</h2><p>If you have a question about these terms, contact {business.email}.</p></SimplePage>;
  return (
    <>
      <SkipLink />
      {page}
      <AnalyticsConsent />
      <InteractiveLayer path={path} />
    </>
  );
}

export default App;
