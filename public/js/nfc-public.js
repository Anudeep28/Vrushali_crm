const form = document.getElementById('nfc-lead-form');

if (form) {
  const status = document.getElementById('nfc-form-status');
  const setStatus = (message, tone = '') => {
    status.textContent = message;
    status.className = `nfc-form-status${tone ? ` is-${tone}` : ''}`;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = form.dataset.token;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      email: String(data.get('email') || '').trim(),
      message: String(data.get('message') || '').trim(),
      consent: data.get('consent') === 'on',
      company_website: String(data.get('company_website') || ''),
    };

    if (payload.name.length < 2) {
      setStatus('Please enter your name.', 'error');
      return;
    }
    if (!payload.phone && !payload.email) {
      setStatus('Add a phone number or email so we can reply.', 'error');
      return;
    }
    if (!payload.consent) {
      setStatus('Please agree to be contacted.', 'error');
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Sending…';
    setStatus('');

    try {
      const response = await fetch(`/api/nfc/${encodeURIComponent(token)}/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.error?.message || 'Could not send your details. Please try again.');
      }
      form.innerHTML = `<div class="nfc-thanks"><strong>Thank you — message received.</strong><span>We’ll be in touch soon.</span></div>`;
    } catch (error) {
      setStatus(error.message, 'error');
      button.disabled = false;
      button.textContent = 'Send my details';
    }
  });
}
