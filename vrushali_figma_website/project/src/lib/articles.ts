import { editorialImages, serviceImages } from './media';

/**
 * Starter article content. Written as genuinely useful editorial — no invented statistics,
 * client stories or awards. Replace or extend with approved articles when supplied.
 */
export type ArticleBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'ul'; items: string[] };

export type ArticlePost = {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  time: string;
  image: string;
  alt: string;
  artNumber: string;
  artCaption: string;
  body: ArticleBlock[];
};

export const articles: ArticlePost[] = [
  {
    slug: 'how-to-choose-the-right-digital-marketing-agency-in-pune',
    category: 'Digital Marketing',
    title: 'How to choose the right digital marketing agency in Pune',
    excerpt:
      'A practical guide to finding a partner who understands your business, not just your brief.',
    date: '06 Dec 2026',
    time: '6 min read',
    image: editorialImages.strategy.src,
    alt: editorialImages.strategy.alt,
    artNumber: '10',
    artCaption: 'questions worth asking',
    body: [
      {
        type: 'p',
        text: 'Choosing a digital marketing agency is less about finding the longest list of services and more about finding the right way of working. The best partner understands your commercial goal, brings a point of view and makes progress easy to see.',
      },
      { type: 'h2', text: 'Start with the business outcome' },
      {
        type: 'p',
        text: 'Before comparing proposals, get specific about what needs to change. Are you looking for more qualified enquiries, a stronger launch, a clearer brand or a more consistent content engine? A useful partner will want to understand the outcome before recommending a channel.',
      },
      { type: 'h2', text: 'Ten questions worth asking before you sign' },
      {
        type: 'ul',
        items: [
          'How do you learn about a new business and its customers?',
          'What would you prioritise in the first 90 days?',
          'How will we measure progress together?',
          'Who will actually do the day-to-day work?',
          'How often will we speak, and through which channel?',
          'Which decisions need my approval, and which do not?',
          'Can you explain your thinking without hiding behind jargon?',
          'What would you stop doing if it stopped working?',
          'How do you handle changes in scope or budget?',
          'What happens when a campaign underperforms?',
        ],
      },
      { type: 'h2', text: 'Look for clarity, not just confidence' },
      {
        type: 'p',
        text: 'Good marketing is collaborative. Look for a team that can connect creative choices to the audience and the commercial goal. Confidence is useful; clarity is the thing you can actually build a working relationship on.',
      },
      { type: 'h2', text: 'A simple way to compare proposals' },
      {
        type: 'p',
        text: 'Put the proposals side by side and compare the thinking rather than the slide count: how well do they understand your customer, what is the first month of work, and how will you know whether it is working? The agency that makes those answers easiest to understand is usually the safer partner.',
      },
      {
        type: 'p',
        text: 'One last filter: trust how the early conversations feel. If questions are welcomed and next steps are clear before you have signed anything, that is a good sign of how the engagement will run.',
      },
    ],
  },
  {
    slug: 'local-seo-checklist-for-pune-businesses',
    category: 'Local SEO – Pune',
    title: 'The local SEO checklist for Pune businesses',
    excerpt:
      'The essential signals that help customers discover you when they are ready to buy.',
    date: '02 Dec 2026',
    time: '5 min read',
    image: serviceImages[4].src,
    alt: serviceImages[4].alt,
    artNumber: '12',
    artCaption: 'local SEO checks',
    body: [
      {
        type: 'p',
        text: 'Local search is often where a Pune business meets its next customer. Someone searches for a service near them, compares a few options and calls or messages. This checklist covers the signals that help you appear in those moments.',
      },
      { type: 'h2', text: '1. Google Business Profile' },
      {
        type: 'ul',
        items: [
          'Confirm the business name, address and phone number are exactly consistent everywhere.',
          'Choose the most specific primary category for the service you sell.',
          'Add opening hours, including holiday variations.',
          'Upload real photos of the team, office and work rather than stock images.',
          'Ask happy customers for honest reviews, and reply to every review.',
        ],
      },
      { type: 'h2', text: '2. On-page basics' },
      {
        type: 'ul',
        items: [
          'Give every service its own page with a clear title and useful content.',
          'Mention the city and service area naturally in headings, copy and metadata.',
          'Include your address and phone number on the contact page.',
          'Add LocalBusiness structured data where appropriate.',
          'Keep page speed and mobile layout in good shape.',
        ],
      },
      { type: 'h2', text: '3. Local content and links' },
      {
        type: 'p',
        text: 'Content that answers real questions — parking, delivery areas, choosing a service, how a project works — earns both trust and visibility. Local partnership pages and accurate directory listings add useful signals; there is no need to chase hundreds of low-quality links.',
      },
      { type: 'h2', text: '4. Track what matters' },
      {
        type: 'ul',
        items: [
          'Calls, direction requests and form enquiries from your profile.',
          'Which search terms actually bring visitors to service pages.',
          'Landing pages that generate enquiries rather than just traffic.',
          'Review volume and response rate over time.',
        ],
      },
      {
        type: 'p',
        text: 'Local SEO is cumulative. Fix the foundations, publish useful answers consistently, and review the data monthly. Visibility follows from doing the basics well for longer than most competitors.',
      },
    ],
  },
  {
    slug: '7-signs-your-brand-is-ready-for-a-refresh',
    category: 'Branding & Design',
    title: '7 signs your brand is ready for a refresh',
    excerpt:
      'How to tell the difference between a visual update and a brand that needs a new point of view.',
    date: '27 Nov 2026',
    time: '4 min read',
    image: serviceImages[3].src,
    alt: serviceImages[3].alt,
    artNumber: '7',
    artCaption: 'signs it’s time',
    body: [
      {
        type: 'p',
        text: 'A brand refresh is not the same as a new logo. Sometimes the identity is fine and the strategy has drifted; sometimes the visuals undersell a business that has moved on. These are the signals worth paying attention to.',
      },
      { type: 'h2', text: '1. The logo no longer reproduces well' },
      {
        type: 'p',
        text: 'It looks weak on a phone screen, falls apart in one colour, or needs an explanation every time. Practical reproduction problems are a sign the identity has outgrown its original format.',
      },
      { type: 'h2', text: '2. Every touchpoint looks different' },
      {
        type: 'p',
        text: 'The website, deck, brochure and social posts feel like they belong to different companies. Inconsistency quietly reduces trust, even when each asset is well made on its own.',
      },
      { type: 'h2', text: '3. The team describes the business differently' },
      {
        type: 'p',
        text: 'If two people give two different answers to “what do you do?”, the problem is positioning before it is design. A refresh should give everyone one clear story to tell.',
      },
      { type: 'h2', text: '4. You have outgrown the audience the brand was made for' },
      {
        type: 'p',
        text: 'The identity may speak to the customers you had five years ago rather than the ones you want next. Visual language should match the room you are trying to be in.',
      },
      { type: 'h2', text: '5. Your visuals do not match your pricing' },
      {
        type: 'p',
        text: 'If the work is premium but the presence looks generic, the brand is creating friction before a conversation even begins. Buyers use visual cues to judge value.',
      },
      { type: 'h2', text: '6. New services do not fit the old identity' },
      {
        type: 'p',
        text: 'A brand built for one service can struggle when the business expands. The system needs the flexibility to hold new offers without looking improvised.',
      },
      { type: 'h2', text: '7. You keep apologising for the website or deck' },
      {
        type: 'p',
        text: '“It is on the list” is a sign. If you avoid sending people to your own material, the brand is costing you opportunities now, not later.',
      },
      { type: 'h2', text: 'What to do next' },
      {
        type: 'p',
        text: 'Start with clarity: who you serve, what you want to be known for and what needs to change. Then decide whether the right response is a visual refresh or a fuller brand repositioning. Doing the thinking first keeps the design work focused and useful.',
      },
    ],
  },
];
