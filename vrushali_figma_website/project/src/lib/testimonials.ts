/**
 * Testimonials data is intentionally empty until approved client quotes are supplied.
 * Never add invented reviews, names or results. Fill this array and the section will
 * render automatically on the homepage.
 */
export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  company?: string;
};

export const testimonials: Testimonial[] = [];
