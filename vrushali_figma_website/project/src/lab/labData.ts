import {
  BarChart3,
  Code2,
  Gift,
  PenTool,
  Search,
  Share2,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';

export type LabService = {
  slug: string;
  title: string;
  short: string;
  note: string;
  Icon: LucideIcon;
};

/** Mirrors the seven services on the live site so the lab feels like the same brand. */
export const labServices: LabService[] = [
  {
    slug: 'digital-marketing',
    title: 'Digital Marketing',
    short: 'Campaigns that turn attention into enquiries.',
    note: 'Strategy, SEO, Google and Meta Ads, and lead generation.',
    Icon: BarChart3,
  },
  {
    slug: 'social-media-marketing',
    title: 'Social Media Marketing',
    short: 'Content systems your audience wants to follow.',
    note: 'Instagram, Facebook, LinkedIn and YouTube content.',
    Icon: Share2,
  },
  {
    slug: 'website-development',
    title: 'Website Development',
    short: 'Websites built to convert visitors into leads.',
    note: 'Fast, responsive business sites and landing pages.',
    Icon: Code2,
  },
  {
    slug: 'branding-graphic-design',
    title: 'Branding & Graphic Design',
    short: 'Brands people recognise and remember.',
    note: 'Logos, identity systems and creative design.',
    Icon: PenTool,
  },
  {
    slug: 'seo-services',
    title: 'SEO Services',
    short: 'Get found by customers ready to buy.',
    note: 'On-page, technical and local SEO for Pune businesses.',
    Icon: Search,
  },
  {
    slug: 'nfc-smart-business-cards',
    title: 'NFC Smart Business Cards',
    short: 'Share your details with a single tap.',
    note: 'NFC and QR cards linked to a digital profile.',
    Icon: Smartphone,
  },
  {
    slug: 'corporate-gifts',
    title: 'Corporate Branded Gifts',
    short: 'Gifts your clients and teams keep.',
    note: 'Welcome kits, hampers and logo-printed merchandise.',
    Icon: Gift,
  },
];

export const labDeliverables = [
  'Discovery and opportunity mapping',
  'Channel and campaign strategy',
  'Creative direction and production',
  'Conversion-focused landing experiences',
  'Performance reporting and refinement',
  'A clear plan for what happens next',
];

/** Real business details only — no invented people, quotes or client results. */
export const labBusiness = {
  name: 'Rayen Media',
  tagline: 'Bold Ideas. Powerful Brands.',
  phone: '+91 87880 82757',
  phoneHref: 'tel:+918788082757',
  email: 'vrushalilawande@rayenmedia.com',
  address: 'Hadapsar, Pune, Maharashtra',
  whatsapp:
    'https://wa.me/918788082757?text=Hi%20Rayen%20Media%2C%20I%27d%20like%20to%20know%20more%20about%20your%20services.',
  instagram: 'https://www.instagram.com/rayen_media',
  facebook: 'https://www.facebook.com/profile.php?id=61595661473721',
  linkedin: 'https://www.linkedin.com/in/rayenmedia/',
};
