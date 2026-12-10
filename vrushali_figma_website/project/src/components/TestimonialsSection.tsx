import { testimonials } from '@/lib/testimonials';

/**
 * Renders only when approved testimonials exist in src/lib/testimonials.ts.
 * Intentionally empty until the client supplies signed-off quotes — no invented proof.
 */
export default function TestimonialsSection() {
  if (testimonials.length === 0) return null;

  return (
    <section className="section section-lavender testimonials-section">
      <div className="container">
        <div className="section-heading">
          <span className="eyebrow">Client feedback</span>
          <h2>What working together is like.</h2>
          <p>Approved feedback from businesses we have worked with.</p>
        </div>
        <div className="testimonials-grid">
          {testimonials.map((item) => (
            <figure className="testimonial-card" key={item.name + item.quote.slice(0, 24)}>
              <blockquote>&ldquo;{item.quote}&rdquo;</blockquote>
              <figcaption>
                <strong>{item.name}</strong>
                <span>
                  {item.role}
                  {item.company ? ', ' + item.company : ''}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
