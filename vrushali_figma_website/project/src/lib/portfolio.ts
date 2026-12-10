import { serviceImages } from './media';

export type Project = {
  title: string;
  type: string;
  accent: string;
  image: string;
  alt: string;
};

/**
 * Illustrative concept placeholders only.
 * Do NOT add invented client names, metrics or outcomes here — replace each entry with
 * approved project work (name, approved imagery and verified result) once supplied.
 */
export const projects: Project[] = [
  {
    title: 'Website concept — service brand',
    type: 'Websites',
    accent: 'lavender',
    image: serviceImages[2].src,
    alt: 'Illustrative website development concept with code on a laptop',
  },
  {
    title: 'Brand identity concept — lifestyle label',
    type: 'Branding',
    accent: 'peach',
    image: serviceImages[3].src,
    alt: 'Illustrative branding concept with a moodboard and design materials',
  },
  {
    title: 'Launch campaign concept — B2B product',
    type: 'Campaigns',
    accent: 'blue',
    image: serviceImages[0].src,
    alt: 'Illustrative campaign concept with analytics on a laptop',
  },
  {
    title: 'Social content concept — retail storytelling',
    type: 'Social Creatives',
    accent: 'mint',
    image: serviceImages[1].src,
    alt: 'Illustrative social content concept with a camera and smartphone',
  },
  {
    title: 'Local SEO concept — professional services',
    type: 'SEO',
    accent: 'sunset',
    image: serviceImages[4].src,
    alt: 'Illustrative local SEO concept with a Google search on a laptop',
  },
  {
    title: 'Smart card concept — networking profile',
    type: 'NFC Cards',
    accent: 'ink',
    image: serviceImages[5].src,
    alt: 'Illustrative smart business card concept with contactless technology',
  },
];

export const portfolioDisclaimer =
  'Illustrative concept work. Approved client projects, photography and verified outcomes will replace these placeholders.';
