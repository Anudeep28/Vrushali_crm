import { useState } from 'react';
import { analyticsConfigured, getAnalyticsConsent, setAnalyticsConsent } from '@/lib/analytics';

/**
 * Shown only when analytics is configured and the visitor has not chosen yet.
 * No Google tag/script is loaded until "Allow analytics" is selected.
 */
export default function AnalyticsConsent() {
  const [visible, setVisible] = useState(
    () => analyticsConfigured() && getAnalyticsConsent() === 'unknown',
  );

  if (!visible) return null;

  const choose = (granted: boolean) => {
    setAnalyticsConsent(granted);
    setVisible(false);
  };

  return (
    <aside className="consent-banner" role="dialog" aria-modal="false" aria-labelledby="consent-title" aria-describedby="consent-copy">
      <span className="eyebrow">Privacy choice</span>
      <h2 id="consent-title">Help us improve this site?</h2>
      <p id="consent-copy">
        We would like to use analytics to understand which pages help businesses find us. No analytics scripts
        load unless you allow them.
      </p>
      <div className="consent-actions">
        <button type="button" className="button button-primary button-small" onClick={() => choose(true)}>
          Allow analytics
        </button>
        <button type="button" className="button button-secondary button-small" onClick={() => choose(false)}>
          No thanks
        </button>
        <a className="consent-link" href="/privacy">Privacy policy</a>
      </div>
    </aside>
  );
}
