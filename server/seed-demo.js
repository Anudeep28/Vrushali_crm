/**
 * seed-demo.js — rich, realistic demo data for the Vrushali Digital CRM.
 *
 *   npm run seed:demo        (node server/seed-demo.js)
 *
 * Only rows belonging to previous *sample* clients (clients.is_sample = true)
 * are removed; real clients are never touched. The new dataset is inserted in
 * a single transaction, so a failure leaves the database exactly as it was.
 *
 * Everything is relative to "today" in Asia/Kolkata, so the dashboard keeps
 * showing overdue work, upcoming deadlines and meetings no matter when the
 * seed is run. Running the script repeatedly replaces (never duplicates) the
 * sample data.
 *
 * It expects the database to be migrated and seeded by `npm run setup` (admin
 * account + the 15-service catalogue) and never modifies the schema.
 */
import crypto from 'node:crypto';
import config from './config.js';
import { pool, closePool } from './db.js';

const TZ = 'Asia/Kolkata';
const COMPANY = 'Vrushali Digital';
const COMPANY_PHONE = '+91 90000 00000';

/* ------------------------------------------------------------------------- */
/* Time helpers — every demo timestamp/due date is derived from IST "today".  */
/* ------------------------------------------------------------------------- */

/** Today in Asia/Kolkata as YYYY-MM-DD. */
const istToday = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

const TODAY = istToday();
const QUOTE_YEAR = TODAY.slice(0, 4);

/** Shift a YYYY-MM-DD string by `days` (timezone-free calendar arithmetic). */
function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** A timestamptz string for `offset` days from today at `time` (HH:MM) IST. */
function dayAt(offset, time = '10:00') {
  return `${addDays(TODAY, offset)}T${time}:00+05:30`;
}

/** An ISO timestamp a few minutes ago (always in the past, even around midnight). */
function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

/** Add minutes to an ISO timestamp string. */
function plusMinutes(isoTimestamp, minutes) {
  return new Date(new Date(isoTimestamp).getTime() + minutes * 60_000).toISOString();
}

/** Human-friendly IST date, e.g. "04 Dec" / "17 Dec 2026". */
function prettyDay(isoDate, options = {}) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: TZ,
    day: '2-digit',
    month: 'short',
    ...options
  }).format(new Date(`${isoDate}T12:00:00+05:30`));
}

/** Indian-grouped amount without the rupee glyph, e.g. 18,000. */
function fmtINR(amount) {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number(amount) || 0);
}

/** Click-to-send WhatsApp link in the same format the app's link provider uses. */
function whatsappLink(mobile, text) {
  const digits = String(mobile ?? '').replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** mailto: link for simulated email notifications (matches the app's payload). */
function mailtoLink(recipient, subject, body) {
  if (!recipient) return null;
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject || '')}&body=${encodeURIComponent(body || '')}`;
}

/** Random 24-character base64url token for public quotation links. */
function randomQuoteToken() {
  return crypto.randomBytes(18).toString('base64url');
}

/**
 * A meeting "today" that is still in the future whenever possible:
 * 6:30 pm IST if it is earlier in the day, otherwise ~45 minutes from now.
 */
function todayMeetingAt() {
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(new Date());
  const [hour, minute] = clock.split(':').map(Number);
  const nowMinutes = hour * 60 + minute;
  const target = nowMinutes < 18 * 60 + 30 ? 18 * 60 + 30 : Math.min(nowMinutes + 45, 23 * 60 + 50);
  const hh = String(Math.floor(target / 60)).padStart(2, '0');
  const mm = String(target % 60).padStart(2, '0');
  return `${TODAY}T${hh}:${mm}:00+05:30`;
}

/* ------------------------------------------------------------------------- */
/* Demo dataset (pure data + relative offsets).                               */
/* ------------------------------------------------------------------------- */

function buildDemoData() {
  const meetingToday = todayMeetingAt();

  const clients = [
    {
      key: 'sharma',
      name: 'Dr. Anjali Sharma',
      business: 'Sharma Dental Clinic',
      mobile: '+91 98200 11234',
      email: 'anjali@sharmadental.in',
      address: '2nd Floor, Bharat Plaza, FC Road, Pune 411004',
      notes: 'Prefers WhatsApp updates for approvals. Focus on implant and aligner campaigns.',
      status: 'active',
      createdOffset: -38,
      createdTime: '10:20',
      welcomeOffset: -37,
      welcomeTime: '10:15',
      meetingAt: meetingToday,
      services: [
        {
          key: 'sharma-instagram',
          catalog: 'Instagram',
          name: 'Instagram',
          status: 'in_progress',
          priority: 'urgent',
          serviceType: 'long-term',
          dueOffset: -1,
          startOffset: -30,
          vendor: 'PixelCraft Studio',
          outsourced: 4000,
          my: 14000,
          notes: '12 posts + 4 reels a month; festive campaign creatives awaiting final approval (reel editing outsourced).',
          software: [
            { name: 'Hootsuite', vendor: 'Hootsuite', amount: 1899, cycle: 'monthly' },
            { name: 'Canva Pro', vendor: 'Canva', amount: 1499, cycle: 'monthly' }
          ]
        },
        {
          key: 'sharma-meta',
          catalog: 'Meta Ads',
          name: 'Meta Ads',
          status: 'in_progress',
          priority: 'high',
          serviceType: 'monthly',
          dueOffset: 2,
          startOffset: -30,
          vendor: 'AdBoost Media',
          outsourced: 4500,
          my: 12000,
          notes: 'Implant lead-gen campaign; monthly ad spend billed at actuals.',
          software: [{ name: 'Meta Ads Manager', vendor: 'AdBoost Media', amount: 1200, cycle: 'weekly' }]
        },
        {
          key: 'sharma-website',
          catalog: 'Website',
          name: 'Website',
          status: 'open',
          priority: 'high',
          serviceType: 'one-time',
          dueOffset: 9,
          startOffset: -12,
          vendor: 'PixelCraft Studio',
          outsourced: 12000,
          my: 22000,
          notes: '5-page WordPress site with appointment booking and Google reviews widget.',
          software: [
            { name: 'Google Workspace', vendor: 'Google', amount: 1100, cycle: 'monthly' },
            { name: 'Domain & Hosting', vendor: 'Hostinger', amount: 3499, cycle: 'yearly' }
          ]
        },
        {
          key: 'sharma-flyers',
          catalog: 'Flyers',
          name: 'Flyers',
          status: 'completed',
          priority: 'normal',
          serviceType: 'short-term',
          dueOffset: -6,
          startOffset: -20,
          vendor: 'Prism Print House',
          outsourced: 2400,
          my: 1600,
          notes: '500 dental camp flyers, print-ready artwork.',
          completedOffset: -5,
          completedTime: '12:30',
          completionNotified: true
        }
      ]
    },
    {
      key: 'mehta',
      name: 'Rahul Mehta',
      business: 'Mehta & Sons Jewellers',
      mobile: '+91 98200 45678',
      email: 'rahul@mehtasons.in',
      address: 'Jewel Plaza, Zaveri Bazaar, Mumbai 400002',
      notes: 'Family business; decisions taken jointly with father. Festival collections are priority.',
      status: 'active',
      createdOffset: -26,
      createdTime: '11:05',
      welcomeOffset: -25,
      welcomeTime: '11:00',
      meetingAt: null,
      services: [
        {
          key: 'mehta-logo',
          catalog: 'Logo',
          name: 'Logo',
          status: 'in_progress',
          priority: 'urgent',
          serviceType: 'one-time',
          dueOffset: -2,
          startOffset: -25,
          vendor: 'PixelCraft Studio',
          outsourced: 9000,
          my: 15000,
          notes: 'Festive logo refresh + packaging monogram; 2nd concept revision in progress.',
          software: [
            { name: 'Adobe Creative Cloud', vendor: 'Adobe', amount: 5680, cycle: 'monthly' },
            { name: 'Figma', vendor: 'Figma', amount: 1199, cycle: 'quarterly' }
          ]
        },
        {
          key: 'mehta-flyers',
          catalog: 'Flyers',
          name: 'Flyers',
          status: 'in_progress',
          priority: 'normal',
          serviceType: 'short-term',
          dueOffset: 5,
          startOffset: -20,
          vendor: 'Prism Print House',
          outsourced: 3200,
          my: 2800,
          notes: 'Wedding collection flyer — 1,000 copies.'
        },
        {
          key: 'mehta-nfc',
          catalog: 'NFC Cards',
          name: 'NFC Cards',
          status: 'completed',
          priority: 'normal',
          serviceType: 'one-time',
          dueOffset: -7,
          startOffset: -24,
          vendor: 'Prism Print House',
          outsourced: 2500,
          my: 1500,
          notes: '25 NFC review cards for the showroom.',
          completedOffset: -7,
          completedTime: '14:30',
          completionNotified: true
        },
        {
          key: 'mehta-gift',
          catalog: 'Gift',
          name: 'Gift',
          status: 'completed',
          priority: 'normal',
          serviceType: 'one-time',
          dueOffset: -10,
          startOffset: -24,
          vendor: 'GiftCraft Studio',
          outsourced: 3500,
          my: 2500,
          notes: 'Diwali gift hampers for the top 40 customers.',
          completedOffset: -10,
          completedTime: '15:45'
        }
      ]
    },
    {
      key: 'greenleaf',
      name: 'Priya Nair',
      business: 'GreenLeaf Organics',
      mobile: '+91 97410 88221',
      email: 'priya@greenleaforganics.in',
      address: '4th Cross, Indiranagar, Bengaluru 560038',
      notes: 'D2C millets and organic staples. Monthly review call with the founders.',
      status: 'active',
      createdOffset: -60,
      createdTime: '09:40',
      welcomeOffset: -59,
      welcomeTime: '16:40',
      meetingAt: null,
      services: [
        {
          key: 'greenleaf-seo',
          catalog: 'SEO / SCO',
          name: 'SEO / SCO',
          status: 'in_progress',
          priority: 'urgent',
          serviceType: 'long-term',
          dueOffset: 0,
          startOffset: -60,
          outsourced: 0,
          my: 25000,
          notes: 'Organic traffic push for the millets range; sprint report due today.',
          software: [
            { name: 'Semrush', vendor: 'Semrush', amount: 8900, cycle: 'monthly' },
            { name: 'Google Workspace', vendor: 'Google', amount: 1100, cycle: 'monthly' }
          ]
        },
        {
          key: 'greenleaf-gba',
          catalog: 'Google Business Account',
          name: 'Google Business Account',
          status: 'open',
          priority: 'normal',
          serviceType: 'monthly',
          dueOffset: 21,
          startOffset: -20,
          outsourced: 0,
          my: 6000,
          notes: 'Reviews + weekly updates for 3 outlet listings.'
        },
        {
          key: 'greenleaf-influencer',
          catalog: null,
          name: 'Influencer Campaign',
          status: 'in_progress',
          priority: 'high',
          serviceType: 'one-time',
          dueOffset: 14,
          startOffset: -4,
          vendor: 'AdBoost Media',
          outsourced: 28000,
          my: 18000,
          notes: '6 micro-influencers for the #MilletMonday campaign (custom scope).'
        }
      ]
    },
    {
      key: 'urban',
      name: 'Sneha Kulkarni',
      business: 'Urban Threads Boutique',
      mobile: '+91 98900 55210',
      email: 'sneha@urbanthreads.in',
      address: 'Shop 12, Dharampeth, Nagpur 440010',
      notes: 'Handloom fashion label. Festive lookbook is the big push this quarter.',
      status: 'active',
      createdOffset: -21,
      createdTime: '16:30',
      welcomeOffset: -20,
      welcomeTime: '12:15',
      meetingAt: dayAt(2, '11:00'),
      services: [
        {
          key: 'urban-instagram',
          catalog: 'Instagram',
          name: 'Instagram',
          status: 'in_progress',
          priority: 'high',
          serviceType: 'long-term',
          dueOffset: 2,
          startOffset: -20,
          outsourced: 0,
          my: 14000,
          notes: 'Reels-first content; festive lookbook shoot on Friday.',
          software: [
            { name: 'Canva Pro', vendor: 'Canva', amount: 1499, cycle: 'monthly' },
            { name: 'Buffer', vendor: 'Buffer', amount: 899, cycle: 'monthly' }
          ]
        },
        {
          key: 'urban-facebook',
          catalog: 'Facebook',
          name: 'Facebook',
          status: 'open',
          priority: 'normal',
          serviceType: 'weekly',
          dueOffset: 5,
          startOffset: -19,
          outsourced: 0,
          my: 5000,
          notes: 'Weekly catalogue posts + page replies.',
          software: [{ name: 'Mailchimp', vendor: 'Intuit', amount: 2300, cycle: 'monthly' }]
        },
        {
          key: 'urban-meta',
          catalog: 'Meta Ads',
          name: 'Meta Ads',
          status: 'open',
          priority: 'normal',
          serviceType: 'monthly',
          dueOffset: 12,
          startOffset: -18,
          vendor: 'AdBoost Media',
          outsourced: 3000,
          my: 9000,
          notes: 'Retargeting ads for the new festive drop.'
        },
        {
          key: 'urban-youtube',
          catalog: 'YouTube',
          name: 'YouTube',
          status: 'open',
          priority: 'normal',
          serviceType: 'monthly',
          dueOffset: 19,
          startOffset: -1,
          outsourced: 0,
          my: 11000,
          notes: 'Channel management — 2 short films a month.'
        }
      ]
    },
    {
      key: 'brew',
      name: 'Rohan Deshpande',
      business: 'Brew & Bean Café',
      mobile: '+91 91234 56789',
      email: 'rohan@brewandbean.in',
      address: 'Lane 5, Koregaon Park, Pune 411001',
      notes: 'New café launch. Menu launch and podcast are the first milestones.',
      status: 'active',
      createdOffset: -8,
      createdTime: '11:50',
      welcomeOffset: -8,
      welcomeTime: '12:10',
      meetingAt: null,
      services: [
        {
          key: 'brew-instagram',
          catalog: 'Instagram',
          name: 'Instagram',
          status: 'in_progress',
          priority: 'normal',
          serviceType: 'daily',
          dueOffset: 5,
          startOffset: -8,
          outsourced: 0,
          my: 9000,
          notes: 'Daily stories + 4 posts a week for the menu launch.'
        },
        {
          key: 'brew-podcast',
          catalog: null,
          name: 'Podcast Production',
          status: 'in_progress',
          priority: 'high',
          serviceType: 'short-term',
          dueOffset: 16,
          startOffset: -8,
          vendor: 'Ravi Video Works',
          outsourced: 8000,
          my: 12000,
          notes: '6-episode founder podcast — record, edit and publish (custom scope).',
          software: [
            { name: 'Adobe Creative Cloud', vendor: 'Adobe', amount: 5680, cycle: 'monthly' },
            { name: 'CapCut Pro', vendor: 'ByteDance', amount: 1299, cycle: 'yearly' }
          ]
        },
        {
          key: 'brew-nfc',
          catalog: 'NFC Cards',
          name: 'NFC Cards',
          status: 'open',
          priority: 'low',
          serviceType: 'one-time',
          dueOffset: 18,
          startOffset: -8,
          vendor: 'Prism Print House',
          outsourced: 1800,
          my: 1200,
          notes: '20 table-top NFC review cards.'
        },
        {
          key: 'brew-editing',
          catalog: 'Editing',
          name: 'Editing',
          status: 'in_progress',
          priority: 'normal',
          serviceType: 'monthly',
          dueOffset: 17,
          startOffset: -8,
          outsourced: 0,
          my: 7000,
          notes: '8 reels a month — editing and captions.'
        }
      ]
    },
    {
      key: 'kapoor',
      name: 'Adv. Vikram Kapoor',
      business: 'Kapoor Legal Associates',
      mobile: '+91 98110 66775',
      email: 'vikram@kapoorlegal.in',
      address: 'B-14, Sector 18, Noida 201301',
      notes: 'Law firm. Professional tone; approvals come from the senior partner.',
      status: 'active',
      createdOffset: -45,
      createdTime: '14:15',
      welcomeOffset: -44,
      welcomeTime: '09:35',
      meetingAt: dayAt(5, '15:30'),
      services: [
        {
          key: 'kapoor-website',
          catalog: 'Website',
          name: 'Website',
          status: 'in_progress',
          priority: 'high',
          serviceType: 'short-term',
          dueOffset: 9,
          startOffset: -40,
          vendor: 'PixelCraft Studio',
          outsourced: 18000,
          my: 35000,
          notes: 'Firm website with practice-area pages and consultation form.',
          software: [
            { name: 'Figma', vendor: 'Figma', amount: 1199, cycle: 'yearly' },
            { name: 'Google Workspace', vendor: 'Google', amount: 1100, cycle: 'monthly' }
          ]
        },
        {
          key: 'kapoor-linkedin',
          catalog: 'LinkedIn',
          name: 'LinkedIn',
          status: 'open',
          priority: 'normal',
          serviceType: 'monthly',
          dueOffset: 18,
          startOffset: -30,
          outsourced: 0,
          my: 15000,
          notes: 'Thought-leadership posts — 8 a month for the partners.'
        },
        {
          key: 'kapoor-seo',
          catalog: 'SEO / SCO',
          name: 'SEO / SCO',
          status: 'open',
          priority: 'normal',
          serviceType: 'long-term',
          dueOffset: 25,
          startOffset: -30,
          outsourced: 0,
          my: 20000,
          notes: 'Local SEO for the "lawyer in Noida" cluster.'
        }
      ]
    },
    {
      key: 'nirvana',
      name: 'Meera Iyer',
      business: 'Nirvana Yoga Studio',
      mobile: '+91 98400 11992',
      email: 'meera@nirvanayoga.in',
      address: '3rd Avenue, Anna Nagar, Chennai 600040',
      notes: 'Yoga studio chain. Welcome email bounced — follow up on WhatsApp before the kickoff.',
      status: 'active',
      createdOffset: -9,
      createdTime: '09:55',
      welcomeOffset: null,
      welcomeTime: null,
      meetingAt: dayAt(12, '16:00'),
      services: [
        {
          key: 'nirvana-video',
          catalog: 'Video',
          name: 'Video',
          status: 'in_progress',
          priority: 'normal',
          serviceType: 'one-time',
          dueOffset: 7,
          startOffset: -7,
          vendor: 'Ravi Video Works',
          outsourced: 15000,
          my: 10000,
          notes: 'Studio tour + member testimonial film, 90 seconds.'
        },
        {
          key: 'nirvana-editing',
          catalog: 'Editing',
          name: 'Editing',
          status: 'in_progress',
          priority: 'normal',
          serviceType: 'short-term',
          dueOffset: 19,
          startOffset: -8,
          outsourced: 0,
          my: 7000,
          notes: 'Monthly class reels — 6 edits.'
        },
        {
          key: 'nirvana-twitter',
          catalog: 'Twitter / X',
          name: 'Twitter / X',
          status: 'cancelled',
          priority: 'low',
          serviceType: 'short-term',
          dueOffset: null,
          startOffset: -8,
          outsourced: 0,
          my: 0,
          notes: 'Client paused X / Twitter posting and moved the budget to Instagram.'
        }
      ]
    },
    {
      key: 'sanjeevani',
      name: 'Dr. Kavita Joshi',
      business: 'Sanjeevani Ayurveda Clinic',
      mobile: '+91 99230 44551',
      email: 'kavita@sanjeevaniayurveda.in',
      address: 'Gangapur Road, Nashik 422013',
      notes: 'Clinic branding project delivered ahead of the new branch opening.',
      status: 'completed',
      createdOffset: -150,
      createdTime: '11:35',
      welcomeOffset: -149,
      welcomeTime: '10:30',
      meetingAt: null,
      completedAt: minutesAgo(60),
      services: [
        {
          key: 'sanjeevani-logo',
          catalog: 'Logo',
          name: 'Logo',
          status: 'completed',
          priority: 'normal',
          serviceType: 'one-time',
          dueOffset: -2,
          startOffset: -140,
          vendor: 'PixelCraft Studio',
          outsourced: 6000,
          my: 9000,
          notes: 'Ayurveda clinic logo + stationery kit.',
          completedAt: minutesAgo(180),
          completionNotified: true
        },
        {
          key: 'sanjeevani-flyers',
          catalog: 'Flyers',
          name: 'Flyers',
          status: 'completed',
          priority: 'normal',
          serviceType: 'one-time',
          dueOffset: -1,
          startOffset: -140,
          vendor: 'Prism Print House',
          outsourced: 2200,
          my: 1800,
          notes: 'Opening-week offer flyers, 500 copies.',
          completedAt: minutesAgo(165)
        }
      ]
    },
    {
      key: 'royal',
      name: 'Imran Shaikh',
      business: 'Royal Caterers Pune',
      mobile: '+91 98220 33445',
      email: 'imran@royalcatererspune.in',
      address: 'Shop 7, MG Road, Pune 411001',
      notes: 'Wedding-season catering brand refresh, completed for the current season.',
      status: 'completed',
      createdOffset: -95,
      createdTime: '15:20',
      welcomeOffset: -94,
      welcomeTime: '16:45',
      meetingAt: null,
      completedOffset: -19,
      completedTime: '16:10',
      services: [
        {
          key: 'royal-instagram',
          catalog: 'Instagram',
          name: 'Instagram',
          status: 'completed',
          priority: 'normal',
          serviceType: 'short-term',
          dueOffset: -25,
          startOffset: -90,
          outsourced: 0,
          my: 22000,
          notes: 'Festive menu reels — 12 posts over 3 weeks.',
          completedOffset: -21,
          completedTime: '15:00'
        },
        {
          key: 'royal-video',
          catalog: 'Video',
          name: 'Video',
          status: 'completed',
          priority: 'normal',
          serviceType: 'one-time',
          dueOffset: -22,
          startOffset: -90,
          vendor: 'Ravi Video Works',
          outsourced: 12000,
          my: 8000,
          notes: 'Brand film for the wedding season (60 seconds).',
          completedOffset: -20,
          completedTime: '18:20',
          completionNotified: true
        }
      ]
    },
    {
      key: 'technova',
      name: 'Ankit Verma',
      business: 'TechNova Solutions',
      mobile: '+91 99450 77821',
      email: 'ankit@technovasolutions.in',
      address: 'Plot 22, Hitech City, Hyderabad 500081',
      notes: 'B2B SaaS client; website and LinkedIn thought leadership delivered.',
      status: 'completed',
      createdOffset: -120,
      createdTime: '09:55',
      welcomeOffset: -119,
      welcomeTime: '09:30',
      meetingAt: null,
      completedOffset: -34,
      completedTime: '18:45',
      services: [
        {
          key: 'technova-website',
          catalog: 'Website',
          name: 'Website',
          status: 'completed',
          priority: 'normal',
          serviceType: 'short-term',
          dueOffset: -40,
          startOffset: -110,
          vendor: 'PixelCraft Studio',
          outsourced: 28000,
          my: 42000,
          notes: 'Marketing site with 8 pages and a blog.',
          completedOffset: -35,
          completedTime: '17:30',
          completionNotified: true,
          software: [
            { name: 'Google Workspace', vendor: 'Google', amount: 1100, cycle: 'monthly' },
            { name: 'Figma', vendor: 'Figma', amount: 1199, cycle: 'yearly' }
          ]
        },
        {
          key: 'technova-linkedin',
          catalog: 'LinkedIn',
          name: 'LinkedIn',
          status: 'completed',
          priority: 'normal',
          serviceType: 'monthly',
          dueOffset: -36,
          startOffset: -100,
          outsourced: 0,
          my: 16000,
          notes: '8 posts a month for the founder and CTO.',
          completedOffset: -35,
          completedTime: '17:35'
        },
        {
          key: 'technova-seo',
          catalog: 'SEO / SCO',
          name: 'SEO / SCO',
          status: 'completed',
          priority: 'normal',
          serviceType: 'long-term',
          dueOffset: -38,
          startOffset: -110,
          outsourced: 0,
          my: 24000,
          notes: 'Keyword sprint for "custom CRM India".',
          completedOffset: -35,
          completedTime: '17:40'
        }
      ]
    }
  ];

  const activities = [
    {
      clientKey: 'nirvana',
      action: 'client.created',
      message: 'Client added — Nirvana Yoga Studio',
      meta: { source: 'manual' },
      at: dayAt(-9, '10:20')
    },
    {
      clientKey: 'brew',
      action: 'client.created',
      message: 'Client added — Brew & Bean Café',
      meta: { source: 'manual' },
      at: dayAt(-8, '12:05')
    },
    {
      clientKey: 'brew',
      action: 'welcome.queued',
      message: 'Welcome & quotation sent to Rohan Deshpande on WhatsApp',
      meta: { channel: 'whatsapp' },
      at: dayAt(-8, '12:10')
    },
    {
      clientKey: 'sanjeevani',
      serviceKey: 'sanjeevani-logo',
      action: 'service.completed',
      message: 'Logo completed for Sanjeevani Ayurveda Clinic',
      meta: { amount: 15000 },
      at: minutesAgo(150)
    },
    {
      clientKey: 'mehta',
      serviceKey: 'mehta-nfc',
      action: 'service.completed',
      message: 'NFC Cards completed for Mehta & Sons Jewellers — 25 review cards delivered',
      meta: { amount: 4000 },
      at: dayAt(-7, '14:40')
    },
    {
      clientKey: 'sharma',
      serviceKey: 'sharma-flyers',
      action: 'service.completed',
      message: 'Flyers completed for Sharma Dental Clinic — 500 copies delivered',
      meta: { amount: 4000 },
      at: dayAt(-5, '12:30')
    },
    {
      clientKey: 'urban',
      action: 'client.meeting',
      message: `Meeting scheduled with Sneha Kulkarni for ${prettyDay(addDays(TODAY, 2))} at 11:00 am`,
      meta: { scheduled_for: dayAt(2, '11:00') },
      at: dayAt(-7, '16:45')
    },
    {
      clientKey: 'kapoor',
      action: 'client.meeting',
      message: `Meeting scheduled with Adv. Vikram Kapoor for ${prettyDay(addDays(TODAY, 5))} at 3:30 pm`,
      meta: { scheduled_for: dayAt(5, '15:30') },
      at: dayAt(-3, '17:25')
    },
    {
      clientKey: 'greenleaf',
      serviceKey: 'greenleaf-influencer',
      action: 'service.added',
      message: 'Influencer Campaign added to the GreenLeaf Organics engagement',
      meta: { service_type: 'one-time' },
      at: dayAt(-4, '10:05')
    },
    {
      clientKey: 'sharma',
      serviceKey: 'sharma-instagram',
      action: 'service.updated',
      message: 'Instagram festive creatives sent to Sharma Dental Clinic for approval',
      meta: { status: 'in_progress' },
      at: dayAt(-2, '09:50')
    },
    {
      clientKey: 'urban',
      serviceKey: 'urban-youtube',
      action: 'service.added',
      message: 'YouTube channel management added for Urban Threads Boutique',
      meta: { service_type: 'monthly' },
      at: dayAt(-1, '14:15')
    },
    {
      clientKey: 'mehta',
      serviceKey: 'mehta-logo',
      action: 'service.updated',
      message: 'Logo feedback received from Mehta & Sons Jewellers — revision in progress',
      meta: { priority: 'urgent' },
      at: dayAt(-1, '18:05')
    },
    {
      clientKey: 'sharma',
      action: 'client.meeting',
      message: 'Reminder set — meeting with Dr. Anjali Sharma today',
      meta: { scheduled_for: meetingToday },
      at: minutesAgo(45)
    },
    {
      clientKey: 'greenleaf',
      serviceKey: 'greenleaf-seo',
      action: 'service.updated',
      message: 'SEO sprint report shared with GreenLeaf Organics — submission due today',
      meta: { status: 'in_progress' },
      at: minutesAgo(20)
    }
  ];

  const notifications = [
    {
      clientKey: 'brew',
      channel: 'whatsapp',
      kind: 'welcome',
      status: 'simulated',
      provider: 'whatsapp_link',
      createdAt: dayAt(-8, '12:10'),
      sentAfterMinutes: 2
    },
    {
      clientKey: 'brew',
      channel: 'email',
      kind: 'welcome',
      status: 'simulated',
      provider: 'email_console',
      createdAt: dayAt(-8, '12:11'),
      sentAfterMinutes: 2
    },
    {
      clientKey: 'sanjeevani',
      serviceKey: 'sanjeevani-logo',
      channel: 'email',
      kind: 'completion',
      status: 'simulated',
      provider: 'email_console',
      createdAt: minutesAgo(140),
      sentAfterMinutes: 1
    },
    {
      clientKey: 'mehta',
      serviceKey: 'mehta-nfc',
      channel: 'whatsapp',
      kind: 'completion',
      status: 'simulated',
      provider: 'whatsapp_link',
      createdAt: dayAt(-7, '14:42'),
      sentAfterMinutes: 1
    },
    {
      clientKey: 'mehta',
      serviceKey: 'mehta-nfc',
      channel: 'email',
      kind: 'completion',
      status: 'simulated',
      provider: 'console',
      createdAt: dayAt(-7, '14:43'),
      sentAfterMinutes: 1
    },
    {
      clientKey: 'sharma',
      serviceKey: 'sharma-flyers',
      channel: 'email',
      kind: 'completion',
      status: 'simulated',
      provider: 'email_console',
      createdAt: dayAt(-5, '12:40'),
      sentAfterMinutes: 3
    },
    {
      clientKey: 'nirvana',
      channel: 'email',
      kind: 'welcome',
      status: 'failed',
      provider: 'email_console',
      createdAt: dayAt(-9, '10:24'),
      attempts: 3,
      error: 'Mailbox unavailable — 550 5.1.1 recipient address rejected'
    },
    {
      clientKey: 'urban',
      channel: 'email',
      kind: 'welcome',
      status: 'simulated',
      provider: 'email_console',
      createdAt: dayAt(-20, '12:15'),
      sentAfterMinutes: 2
    }
  ];

  return { clients, activities, notifications };
}

/* ------------------------------------------------------------------------- */
/* Copy for the welcome / completion notifications.                           */
/* ------------------------------------------------------------------------- */

function clientTotal(record) {
  return record.services.reduce(
    (sum, service) => sum + Number(service.outsourced ?? 0) + Number(service.my ?? 0),
    0
  );
}

function itemsSummary(record) {
  return record.services
    .map((service) => {
      const amount = Number(service.outsourced ?? 0) + Number(service.my ?? 0);
      return amount > 0 ? `• ${service.name} — INR ${fmtINR(amount)}` : null;
    })
    .filter(Boolean)
    .join('\n');
}

function welcomeBody(record, channel, adminName) {
  const total = clientTotal(record);
  const validUntil = prettyDay(addDays(record.quoteIssuedOn, 15), { year: 'numeric' });
  const link = `${config.appUrl}/q/${record.quoteToken}`;
  const items = itemsSummary(record);

  if (channel === 'whatsapp') {
    return [
      `Hi ${record.name},`,
      '',
      `Thank you for choosing ${COMPANY} for ${record.business}.`,
      '',
      `Here is your quotation ${record.quoteNumber} (valid till ${validUntil}):`,
      items,
      '',
      `Total: INR ${fmtINR(total)}`,
      '',
      `View the full quotation: ${link}`,
      '',
      `We will keep you updated on every milestone here. — ${adminName}, ${COMPANY}`
    ].join('\n');
  }

  return [
    `Hi ${record.name},`,
    '',
    `Thank you for choosing ${COMPANY} for ${record.business}. We are delighted to begin this journey with you.`,
    '',
    'Here is the work we discussed and the investment involved:',
    '',
    items,
    '',
    `Quotation ${record.quoteNumber} · INR ${fmtINR(total)} · valid until ${validUntil}`,
    `You can view and download the full quotation here: ${link}`,
    '',
    'If anything needs adjusting, just reply to this email or message us on WhatsApp.',
    '',
    'Warm regards,',
    adminName,
    COMPANY,
    COMPANY_PHONE
  ].join('\n');
}

function completionBody(record, service, channel, adminName) {
  if (channel === 'whatsapp') {
    return [
      `Hi ${record.name},`,
      '',
      `Great news — your ${service.name} work for ${record.business} is complete.`,
      '',
      `Thank you for trusting ${COMPANY}. Reply here if you would like any changes or the next steps. — ${adminName}`
    ].join('\n');
  }

  return [
    `Hi ${record.name},`,
    '',
    `Good news — the ${service.name} work for ${record.business} is complete.`,
    '',
    'We hope you are happy with the result. If you would like any changes or a quick review call, simply reply to this email.',
    '',
    `Thank you for working with ${COMPANY}.`,
    '',
    'Warm regards,',
    adminName,
    COMPANY,
    COMPANY_PHONE
  ].join('\n');
}

/* ------------------------------------------------------------------------- */
/* Database work.                                                             */
/* ------------------------------------------------------------------------- */

async function loadCatalogue() {
  const { rows } = await pool.query(
    'SELECT id, lower(name) AS key FROM services_catalog WHERE is_active = true'
  );
  return new Map(rows.map((row) => [row.key, row.id]));
}

/** Insert the full demo dataset on one transaction client; returns counts. */
async function insertDemoData(tx, admin, catalogue) {
  const data = buildDemoData();

  // When a completion notification is seeded for a service, its
  // completion_notified_at should line up with that notification.
  const notificationTimes = new Map(
    data.notifications
      .filter((notification) => notification.serviceKey)
      .map((notification) => [notification.serviceKey, notification.createdAt])
  );

  // 1. Remove previous sample data only. Notifications are ON DELETE SET NULL,
  //    so they are removed explicitly before the clients (services, software
  //    and activity rows cascade with the clients).
  const removedNotifications = await tx.query(
    'DELETE FROM notifications WHERE client_id IN (SELECT id FROM clients WHERE is_sample = true)'
  );
  const removedClients = await tx.query('DELETE FROM clients WHERE is_sample = true');

  // 2. Allocate quote numbers/tokens that are unique against every existing client.
  const { rows: existing } = await tx.query('SELECT quote_number, quote_token FROM clients');
  const usedNumbers = new Set(existing.map((row) => row.quote_number).filter(Boolean));
  const usedTokens = new Set(existing.map((row) => row.quote_token).filter(Boolean));
  const missingCatalog = new Set();

  const records = [];
  let quoteSequence = 1001;

  for (const spec of data.clients) {
    let quoteNumber;
    do {
      quoteNumber = `VD-${QUOTE_YEAR}-${quoteSequence}`;
      quoteSequence += 1;
    } while (usedNumbers.has(quoteNumber));
    usedNumbers.add(quoteNumber);

    let quoteToken;
    do {
      quoteToken = randomQuoteToken();
    } while (usedTokens.has(quoteToken));
    usedTokens.add(quoteToken);

    const createdAt = dayAt(spec.createdOffset, spec.createdTime);
    const quoteIssuedOn = addDays(TODAY, spec.createdOffset);
    const welcomeSentAt =
      spec.welcomeOffset == null ? null : dayAt(spec.welcomeOffset, spec.welcomeTime ?? '10:00');
    const completedAt =
      spec.completedAt ??
      (spec.completedOffset == null ? null : dayAt(spec.completedOffset, spec.completedTime ?? '16:30'));
    const updatedAt = completedAt ?? createdAt;

    const result = await tx.query(
      `INSERT INTO clients (
         name, business_name, mobile, email, address, notes, status, next_meeting_at,
         quote_token, quote_number, quote_issued_on, welcome_sent_at, completed_at,
         is_sample, created_by, created_at, updated_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8,
         $9, $10, $11, $12, $13,
         true, $14, $15, $16
       )
       RETURNING id`,
      [
        spec.name,
        spec.business,
        spec.mobile,
        spec.email,
        spec.address,
        spec.notes,
        spec.status,
        spec.meetingAt,
        quoteToken,
        quoteNumber,
        quoteIssuedOn,
        welcomeSentAt,
        completedAt,
        admin.id,
        createdAt,
        updatedAt
      ]
    );

    records.push({
      ...spec,
      id: result.rows[0].id,
      quoteNumber,
      quoteToken,
      quoteIssuedOn,
      createdAt,
      completedAt,
      updatedAt
    });
  }

  // 3. Client services (+ their software subscriptions).
  const serviceIds = new Map();
  let serviceCount = 0;
  let softwareCount = 0;

  for (const record of records) {
    let sortOrder = 10;

    for (const service of record.services) {
      const dueDate = service.dueOffset == null ? null : addDays(TODAY, service.dueOffset);
      const startDate = service.startOffset == null ? null : addDays(TODAY, service.startOffset);
      const serviceCompletedAt =
        service.completedAt ??
        (service.completedOffset == null
          ? null
          : dayAt(service.completedOffset, service.completedTime ?? '16:30'));

      // Guard rails for the demo data itself.
      if (service.status === 'completed' && !serviceCompletedAt) {
        throw new Error(`Demo data error: "${service.key}" is completed but has no completion date.`);
      }
      if (dueDate && dueDate < record.quoteIssuedOn) {
        throw new Error(`Demo data error: "${service.key}" is due before its client was created.`);
      }
      if (startDate && startDate < record.quoteIssuedOn) {
        throw new Error(`Demo data error: "${service.key}" starts before its client was created.`);
      }

      let serviceId = null;
      if (service.catalog) {
        serviceId = catalogue.get(service.catalog.toLowerCase()) ?? null;
        if (!serviceId) missingCatalog.add(service.catalog);
      }

      const completionNotifiedAt =
        service.completionNotified && serviceCompletedAt
          ? notificationTimes.get(service.key) ?? plusMinutes(serviceCompletedAt, 10)
          : null;

      const inserted = await tx.query(
        `INSERT INTO client_services (
           client_id, service_id, service_name, status, priority, service_type,
           due_date, start_date, vendor_name, outsourced_amount, my_amount, notes,
           sort_order, completed_at, completion_notified_at, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12,
           $13, $14, $15, $16, $17
         )
         RETURNING id`,
        [
          record.id,
          serviceId,
          service.name,
          service.status,
          service.priority,
          service.serviceType,
          dueDate,
          startDate,
          service.vendor ?? null,
          service.outsourced ?? 0,
          service.my ?? 0,
          service.notes ?? null,
          sortOrder,
          serviceCompletedAt,
          completionNotifiedAt,
          record.createdAt,
          serviceCompletedAt ?? record.createdAt
        ]
      );
      sortOrder += 10;
      serviceCount += 1;
      serviceIds.set(service.key, inserted.rows[0].id);

      for (const software of service.software ?? []) {
        await tx.query(
          `INSERT INTO work_software (
             client_service_id, software_name, vendor_name, subscription_amount,
             billing_cycle, notes, created_at, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $7)`,
          [
            inserted.rows[0].id,
            software.name,
            software.vendor ?? null,
            software.amount ?? 0,
            software.cycle ?? 'monthly',
            software.notes ?? null,
            record.createdAt
          ]
        );
        softwareCount += 1;
      }
    }
  }

  const recordByKey = new Map(records.map((record) => [record.key, record]));

  // 4. Activity timeline (last 10 days, tied to the sample clients).
  for (const entry of data.activities) {
    const record = recordByKey.get(entry.clientKey);
    if (!record) throw new Error(`Demo data error: unknown activity client "${entry.clientKey}".`);
    const serviceId = entry.serviceKey ? serviceIds.get(entry.serviceKey) ?? null : null;

    await tx.query(
      `INSERT INTO activity_log (actor_id, client_id, entity_type, entity_id, action, message, meta, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
      [
        admin.id,
        record.id,
        serviceId ? 'client_service' : 'client',
        serviceId ?? record.id,
        entry.action,
        entry.message,
        JSON.stringify(entry.meta ?? {}),
        entry.at
      ]
    );
  }

  // 5. Notification centre history.
  for (const notification of data.notifications) {
    const record = recordByKey.get(notification.clientKey);
    if (!record) throw new Error(`Demo data error: unknown notification client "${notification.clientKey}".`);
    const service = notification.serviceKey ? record.services.find((row) => row.key === notification.serviceKey) : null;
    const serviceId = notification.serviceKey ? serviceIds.get(notification.serviceKey) ?? null : null;
    if (notification.serviceKey && !serviceId) {
      throw new Error(`Demo data error: unknown notification service "${notification.serviceKey}".`);
    }

    const isEmail = notification.channel === 'email';
    const subject = isEmail
      ? notification.kind === 'welcome'
        ? `Welcome to ${COMPANY} — your quotation ${record.quoteNumber}`
        : `${service?.name ?? 'Your service'} is complete — ${record.business}`
      : null;
    const body =
      notification.kind === 'welcome'
        ? welcomeBody(record, notification.channel, admin.name)
        : completionBody(record, service, notification.channel, admin.name);
    const delivered = notification.status === 'sent' || notification.status === 'simulated';
    const sentAt = delivered
      ? plusMinutes(notification.createdAt, notification.sentAfterMinutes ?? 1)
      : null;
    const providerMessageId =
      notification.status === 'sent'
        ? isEmail
          ? `<demo.${crypto.randomBytes(8).toString('hex')}@vrushalidigital.in>`
          : `wamid.demo.${crypto.randomBytes(10).toString('hex')}`
        : null;
    const quoteShareUrl = `${config.appUrl}/q/${record.quoteToken}`;
    // Mirrors the payload fields the app itself stores on notification rows.
    const payload = {
      demo: true,
      template: `${notification.kind}_${notification.channel}`,
      ...(notification.kind === 'welcome'
        ? {
            quote_number: record.quoteNumber,
            quote_url: quoteShareUrl,
            quote_token: record.quoteToken,
            items_count: record.services.filter((row) => row.status !== 'cancelled').length,
            grand_total: clientTotal(record)
          }
        : {
            service_name: service?.name ?? null,
            quote_number: record.quoteNumber,
            quote_url: quoteShareUrl
          }),
      ...(isEmail
        ? notification.status === 'simulated'
          ? { mailto_link: mailtoLink(record.email, subject, body) }
          : {}
        : { whatsapp_link: whatsappLink(record.mobile, body) })
    };

    await tx.query(
      `INSERT INTO notifications (
         client_id, client_service_id, channel, kind, recipient, subject, body,
         status, provider, provider_message_id, error, attempts,
         next_attempt_at, payload, sent_at, created_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         $8, $9, $10, $11, $12,
         $13, $14::jsonb, $15, $16
       )`,
      [
        record.id,
        serviceId,
        notification.channel,
        notification.kind,
        isEmail ? record.email : String(record.mobile).replace(/\D/g, ''),
        subject,
        body,
        notification.status,
        notification.provider ?? null,
        providerMessageId,
        notification.error ?? null,
        notification.attempts ?? 1,
        notification.createdAt,
        JSON.stringify(payload),
        sentAt,
        notification.createdAt
      ]
    );
  }

  return {
    removedClients: removedClients.rowCount,
    removedNotifications: removedNotifications.rowCount,
    activeClients: records.filter((record) => record.status === 'active').length,
    completedClients: records.filter((record) => record.status === 'completed').length,
    services: serviceCount,
    software: softwareCount,
    activities: data.activities.length,
    notifications: data.notifications.length,
    quoteFirst: records[0]?.quoteNumber ?? null,
    quoteLast: records.at(-1)?.quoteNumber ?? null,
    missingCatalog: [...missingCatalog]
  };
}

/* ------------------------------------------------------------------------- */
/* Entry point.                                                               */
/* ------------------------------------------------------------------------- */

async function main() {
  console.log('');
  console.log('  Vrushali Digital CRM — demo data seed');
  console.log('  -------------------------------------');

  const admins = await pool.query(
    `SELECT id, name FROM users WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1`
  );
  if (admins.rowCount === 0) {
    console.error('');
    console.error('! No admin account found.');
    console.error('  Run `npm run setup` first to create the admin account and seed the service catalogue.');
    return 1;
  }
  const admin = admins.rows[0];
  console.log(`  Admin: ${admin.name} (${admin.id})`);
  console.log(`  Today (Asia/Kolkata): ${TODAY}`);

  const catalogue = await loadCatalogue();
  if (catalogue.size === 0) {
    console.error('');
    console.error('! The service catalogue is empty — run `npm run setup` to restore the 15 default services.');
    return 1;
  }

  const tx = await pool.connect();
  let stats;
  try {
    await tx.query('BEGIN');
    stats = await insertDemoData(tx, admin, catalogue);
    await tx.query('COMMIT');
  } catch (error) {
    await tx.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    tx.release();
  }

  console.log('');
  if (stats.removedClients > 0) {
    console.log(
      `✓ Removed previous sample data (${stats.removedClients} clients, ${stats.removedNotifications} notifications).`
    );
  } else {
    console.log('✓ No previous sample data found.');
  }
  console.log(`✓ Quotations ${stats.quoteFirst} → ${stats.quoteLast} (unique numbers and public tokens).`);
  if (stats.missingCatalog.length > 0) {
    console.warn(`! Catalogue services not found (seeded as custom): ${stats.missingCatalog.join(', ')}`);
  }
  console.log('');
  console.log(
    `Sample data ready — ${stats.activeClients} active clients, ${stats.completedClients} completed clients, ` +
      `${stats.services} services, ${stats.software} software subscriptions, ` +
      `${stats.activities} activity entries, ${stats.notifications} notifications.`
  );
  console.log('');
  return 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error('');
  console.error('Demo seed failed:', error.message);
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    console.error('Start the local database first with:  npm run db:start');
    console.error('Or point DATABASE_URL in .env at your PostgreSQL server.');
  }
  if (['28P01', '28000'].includes(error.code)) {
    console.error('Database rejected the credentials in DATABASE_URL.');
  }
  if (error.code === '42P01') {
    console.error('The database is not migrated yet. Run `npm run setup` first.');
  }
  process.exitCode = 1;
} finally {
  await closePool().catch(() => {});
}
