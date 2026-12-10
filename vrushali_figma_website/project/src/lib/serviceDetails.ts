/**
 * Service-page content, unique per service.
 * Only factual descriptions of what Rayen Media offers — no invented results or client claims.
 */
export type ServiceDetail = {
  painPoints: [string, string, string];
  deliverables: [string, string, string, string, string, string];
  audience: string;
  industries: string[];
};

export const serviceDetails: Record<string, ServiceDetail> = {
  'digital-marketing': {
    painPoints: [
      'Marketing activity is spread across channels with no shared plan.',
      'Ad spend is hard to connect to real enquiries.',
      'Leads arrive without enough context to qualify them.',
    ],
    deliverables: [
      'Growth audit and opportunity map',
      'Channel and budget strategy',
      'Google Ads and Meta Ads management',
      'Landing page and offer optimisation',
      'Lead capture, tracking and handover',
      'Monthly performance reporting and refinement',
    ],
    audience:
      'For founders and marketing leads who want a clearer, more accountable route from spend to enquiries.',
    industries: ['Startups', 'SMEs', 'Corporate', 'Real estate', 'Professional services'],
  },
  'social-media-marketing': {
    painPoints: [
      'Posting happens without a clear content strategy.',
      'Engagement is low and the visual style shifts from post to post.',
      'Social effort is not connected to enquiries or the sales team.',
    ],
    deliverables: [
      'Audience and content strategy',
      'Monthly content calendar',
      'Static, carousel and reel design',
      'Copywriting and publishing support',
      'Community and comment management',
      'Monthly insights and optimisation',
    ],
    audience:
      'For businesses that want a consistent presence and a content system their team can actually sustain.',
    industries: ['Startups', 'SMEs', 'Retail & e-commerce', 'Education', 'Healthcare'],
  },
  'website-development': {
    painPoints: [
      'The site is slow or awkward to use on a phone.',
      'Offers are unclear and the enquiry form is hard to find.',
      'Simple updates require a developer every time.',
    ],
    deliverables: [
      'UX and information architecture plan',
      'Responsive visual design',
      'Front-end and CMS build',
      'SEO and analytics setup',
      'Speed and accessibility QA',
      'Launch support and team handover',
    ],
    audience:
      'For businesses whose website needs to do more than exist — it needs to turn interest into a clear next step.',
    industries: ['Startups', 'SMEs', 'Corporate', 'Healthcare', 'Professional services'],
  },
  'branding-graphic-design': {
    painPoints: [
      'The logo and visuals no longer reflect the business.',
      'Assets are inconsistent across web, print and social.',
      'The brand lacks a clear point of view people remember.',
    ],
    deliverables: [
      'Brand discovery and positioning',
      'Visual identity and logo system',
      'Typography, colour and layout system',
      'Brand guidelines',
      'Social and print templates',
      'Launch asset kit',
    ],
    audience: 'For businesses launching, repositioning or preparing to speak to a larger audience.',
    industries: ['Startups', 'SMEs', 'Real estate', 'Education', 'Retail & e-commerce'],
  },
  'seo-services': {
    painPoints: [
      'The business is hard to find for high-intent searches.',
      'Website traffic rarely turns into enquiries.',
      'Local listings are inconsistent or incomplete.',
    ],
    deliverables: [
      'Technical SEO audit',
      'Keyword and intent research',
      'On-page optimisation',
      'Local SEO and Google Business Profile support',
      'Content briefs and internal linking',
      'Monthly rankings and enquiry reporting',
    ],
    audience: 'For businesses that want steady, relevant search traffic rather than short-lived spikes.',
    industries: ['SMEs', 'Corporate', 'Real estate', 'Healthcare', 'Professional services'],
  },
  'nfc-smart-business-cards': {
    painPoints: [
      'Paper cards get lost or left behind.',
      'Following up after an event takes too long.',
      'Team details change and old cards go stale.',
    ],
    deliverables: [
      'Card design and print specification',
      'NFC and QR profile setup',
      'Hosted digital profile',
      'Contact sharing and save-contact flow',
      'Reprint-ready artwork',
      'Team setup and usage guidance',
    ],
    audience:
      'For founders, sales teams and frequent networkers who want a fast, memorable follow-up after meeting someone.',
    industries: ['Startups', 'SMEs', 'Corporate', 'Real estate', 'Professional services'],
  },
  'corporate-gifts': {
    painPoints: [
      'Generic gifts are forgotten quickly.',
      'Branding on merchandise feels inconsistent or low quality.',
      'Last-minute sourcing adds stress and waste.',
    ],
    deliverables: [
      'Gifting concept and budget plan',
      'Product sourcing',
      'Logo branding and printing',
      'Kitting and presentation design',
      'Delivery coordination',
      'Usage and gifting guidelines',
    ],
    audience:
      'For teams planning client thank-yous, festive hampers, onboarding kits or event giveaways.',
    industries: ['Corporate', 'Manufacturing', 'IT & technology', 'Startups', 'Education'],
  },
};
