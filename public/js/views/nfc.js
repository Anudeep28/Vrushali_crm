import { api } from '../api.js';
import {
  html,
  icon,
  number,
  statCard,
  emptyState,
  relativeTime,
  dateTime,
  openModal,
  confirmDialog,
  copyText,
  toast,
  debounce,
  truncate
} from '../ui.js';

const CARD_TYPES = ['NTAG213', 'NTAG215', 'NTAG216'];

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Drafts' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'lost', label: 'Lost' }
];

const STATUS_META = {
  draft: { label: 'Draft', tone: 'warning' },
  active: { label: 'Active', tone: 'success' },
  revoked: { label: 'Revoked', tone: 'danger' },
  lost: { label: 'Lost', tone: 'muted' }
};

const PROFILE_FIELDS = [
  { key: 'display_name', label: 'Display name', placeholder: 'e.g. Vrushali Lawande', col: 'col-6', maxlength: 80 },
  { key: 'designation', label: 'Designation', placeholder: 'e.g. Founder', col: 'col-6', maxlength: 100 },
  { key: 'company', label: 'Company', placeholder: 'e.g. Rayen Media', col: 'col-6', maxlength: 120 },
  { key: 'phone', label: 'Phone', placeholder: '+91 98765 43210', col: 'col-6', maxlength: 40, type: 'tel' },
  { key: 'whatsapp', label: 'WhatsApp', placeholder: 'Leave blank to use the phone number', col: 'col-6', maxlength: 40, type: 'tel' },
  { key: 'email', label: 'Email', placeholder: 'name@rayenmedia.com', col: 'col-6', maxlength: 200, type: 'email' },
  { key: 'website', label: 'Website', placeholder: 'rayenmedia.com', col: 'col-6', maxlength: 300, type: 'url' },
  { key: 'instagram', label: 'Instagram', placeholder: 'instagram.com/…', col: 'col-6', maxlength: 300, type: 'url' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/in/…', col: 'col-6', maxlength: 300, type: 'url' },
  { key: 'maps_url', label: 'Google Maps link', placeholder: 'maps.app.goo.gl/…', col: 'col-6', maxlength: 500, type: 'url' },
  { key: 'booking_url', label: 'Booking link', placeholder: 'calendly.com/…', col: 'col-6', maxlength: 500, type: 'url' },
  { key: 'address', label: 'Address', placeholder: 'Office or studio address', col: 'col-12', maxlength: 400 },
  { key: 'bio', label: 'Short bio', placeholder: 'One or two lines shown on the card.', col: 'col-12', maxlength: 800, multiline: true }
];

const PROFILE_LABELS = {
  display_name: 'Display name',
  designation: 'Designation',
  company: 'Company',
  phone: 'Phone',
  whatsapp: 'WhatsApp',
  email: 'Email',
  website: 'Website',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  maps_url: 'Google Maps',
  booking_url: 'Booking link',
  address: 'Address',
  bio: 'Bio'
};

const PROFILE_ORDER = [
  'display_name',
  'designation',
  'company',
  'phone',
  'whatsapp',
  'email',
  'website',
  'instagram',
  'linkedin',
  'maps_url',
  'booking_url',
  'address',
  'bio'
];

function cardBadge(status) {
  const meta = STATUS_META[status] || { label: status || 'Unknown', tone: 'muted' };
  return html`<span class="badge badge-${meta.tone}"><span class="dot"></span>${meta.label}</span>`;
}

function publicPath(url) {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

function clientLabel(card) {
  if (!card.client_name && !card.business_name) return '';
  if (card.client_name && card.business_name) return `${card.client_name} · ${card.business_name}`;
  return card.client_name || card.business_name;
}

function profileOf(card) {
  return card?.profile && typeof card.profile === 'object' ? card.profile : {};
}

function readProfileValues(form) {
  const profile = {};
  form.querySelectorAll('[data-profile]').forEach((node) => {
    const value = String(node.value || '').trim();
    if (value) profile[node.dataset.profile] = value;
  });
  return profile;
}

function supportsNfc() {
  return typeof window !== 'undefined' && 'NDEFReader' in window;
}

async function writeTagLink(url) {
  if (!supportsNfc()) {
    throw new Error('Web NFC is not available in this browser. Copy the link and write it with an NFC app, then mark the card as written.');
  }
  const writer = new window.NDEFReader();
  try {
    await writer.write({ records: [{ recordType: 'url', data: url }] });
  } catch (error) {
    if (error?.name === 'NotAllowedError') {
      throw new Error('NFC permission was blocked. Allow NFC access for this browser and try again.');
    }
    if (error?.name === 'NotSupportedError') {
      throw new Error('This device cannot write NFC tags. Use an NFC writing app instead.');
    }
    throw new Error(error?.message || 'Could not write the tag. Hold it against the phone and try again.');
  }
}

function profileFieldsMarkup(profile) {
  return html`
    <div class="form-grid">
      ${PROFILE_FIELDS.map((field) => {
        const value = profile[field.key] || '';
        const control = field.multiline
          ? html`<textarea class="textarea" id="nfc-profile-${field.key}" data-profile="${field.key}" maxlength="${field.maxlength}" placeholder="${field.placeholder}" rows="3">${value}</textarea>`
          : html`<input class="input" id="nfc-profile-${field.key}" data-profile="${field.key}" type="${field.type || 'text'}" maxlength="${field.maxlength}" placeholder="${field.placeholder}" value="${value}">`;
        return html`
          <div class="field ${field.col}">
            <label for="nfc-profile-${field.key}">${field.label}</label>
            ${control}
          </div>
        `;
      })}
    </div>
  `;
}

function profileListMarkup(profile) {
  const rows = PROFILE_ORDER.filter((key) => String(profile[key] || '').trim());
  if (!rows.length) {
    return html`<p class="nfc-hint">No profile details yet. Empty fields fall back to the linked client’s name, business, phone and email.</p>`;
  }
  return html`
    <dl class="nfc-profile-list">
      ${rows.map(
        (key) => html`
          <div>
            <dt>${PROFILE_LABELS[key]}</dt>
            <dd class="${key === 'bio' ? 'nfc-profile-bio' : ''}">${profile[key]}</dd>
          </div>
        `
      )}
    </dl>
  `;
}

async function loadClients() {
  try {
    const data = await api('/clients?limit=200');
    return Array.isArray(data.clients) ? data.clients : [];
  } catch {
    return [];
  }
}

async function openCardForm({ card = null, onSaved } = {}) {
  const isEdit = Boolean(card);
  const profile = profileOf(card);
  const clients = await loadClients();
  const selectedClient = card?.client_id || '';
  const modalRef = { close: () => {} };

  const body = html`
    <form id="nfc-card-form" class="nfc-card-form" novalidate>
      <div class="nfc-form-section">
        <h3>Card details</h3>
        <div class="form-grid">
          <div class="field col-8">
            <label for="nfc-card-label">Label <span class="required-mark">*</span></label>
            <input class="input" id="nfc-card-label" maxlength="120" autofocus placeholder="e.g. Vrushali — visiting card" value="${card?.label || ''}">
            <p class="field-error"></p>
          </div>
          <div class="field col-4">
            <label for="nfc-card-status">Status</label>
            <select class="select" id="nfc-card-status">
              ${Object.entries(STATUS_META).map(
                ([value, meta]) => html`<option value="${value}" ${((card?.status || 'draft') === value) ? 'selected' : ''}>${meta.label}</option>`
              )}
            </select>
          </div>
          <div class="field col-8">
            <label for="nfc-card-client">Linked client</label>
            <select class="select" id="nfc-card-client">
              <option value="">— Not linked —</option>
              ${clients.map(
                (client) => html`
                  <option value="${client.id}" ${selectedClient === client.id ? 'selected' : ''}>
                    ${client.name}${client.business_name ? ` · ${client.business_name}` : ''}
                  </option>
                `
              )}
            </select>
            <p class="nfc-field-hint">Empty profile fields fall back to this client’s name, business, phone and email.</p>
          </div>
          <div class="field col-4">
            <label for="nfc-card-type">Tag type</label>
            <select class="select" id="nfc-card-type">
              ${CARD_TYPES.map(
                (type) => html`<option value="${type}" ${((card?.card_type || 'NTAG215') === type) ? 'selected' : ''}>${type}</option>`
              )}
            </select>
          </div>
        </div>
      </div>

      <div class="nfc-form-section">
        <h3>Public profile</h3>
        <p class="nfc-hint">This is what people see after tapping the card. Only filled fields are shown.</p>
        ${profileFieldsMarkup(profile)}
      </div>

      <p class="field-error" id="nfc-form-error" role="alert"></p>
    </form>
  `;

  const footer = html`
    <button class="btn btn-outline" type="button" data-cancel>Cancel</button>
    <button class="btn btn-primary" type="button" data-save>${isEdit ? 'Save changes' : 'Create card'}</button>
  `;

  modalRef.instance = openModal({
    title: isEdit ? 'Edit NFC card' : 'New NFC card',
    subtitle: isEdit
      ? 'Update the profile or status. The public link never changes.'
      : 'Create the card first, then write its public link to an NTAG tag.',
    size: 'lg',
    body,
    footer
  });
  const { element, close } = modalRef.instance;
  modalRef.close = close;
  const form = element.querySelector('#nfc-card-form');
  const labelInput = form.querySelector('#nfc-card-label');
  const errorEl = form.querySelector('#nfc-form-error');
  const saveBtn = element.querySelector('[data-save]');

  element.querySelector('[data-cancel]')?.addEventListener('click', close);

  async function save() {
    errorEl.textContent = '';
    const label = labelInput.value.trim();
    if (label.length < 2) {
      errorEl.textContent = 'Give the card a label.';
      labelInput.focus();
      return;
    }
    const payload = {
      label,
      status: form.querySelector('#nfc-card-status').value,
      client_id: form.querySelector('#nfc-card-client').value || null,
      card_type: form.querySelector('#nfc-card-type').value,
      profile: readProfileValues(form)
    };
    saveBtn.disabled = true;
    saveBtn.textContent = isEdit ? 'Saving…' : 'Creating…';
    try {
      const response = isEdit
        ? await api(`/nfc/cards/${card.id}`, { method: 'PATCH', body: payload })
        : await api('/nfc/cards', { method: 'POST', body: payload });
      toast(isEdit ? 'Card updated.' : 'Card created.', 'success');
      close();
      onSaved?.(response.card);
    } catch (error) {
      errorEl.textContent = error.message || 'Could not save the card.';
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? 'Save changes' : 'Create card';
    }
  }

  saveBtn.addEventListener('click', save);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    save();
  });
  setTimeout(() => labelInput.focus(), 40);
}

function openEncodeModal({ card, onDone } = {}) {
  const hasNfc = supportsNfc();
  const body = html`
    <div class="nfc-encode">
      <p class="nfc-encode-lead">
        The tag stores only this link: <strong>${publicPath(card.url)}</strong>. The profile behind it can be edited or
        revoked later without rewriting the tag.
      </p>
      <div class="nfc-copy-row">
        <input class="input" readonly value="${card.url}" aria-label="Public card link">
        <button class="btn btn-secondary" type="button" data-copy-url="${card.url}">${icon('copy')} Copy link</button>
      </div>
      <div class="callout ${hasNfc ? 'callout-info' : 'callout-warning'}">
        ${icon(hasNfc ? 'nfc' : 'alert')}
        <div>
          ${hasNfc
            ? 'Tap “Write to tag”, then hold the NFC tag against the back of this phone. Keep it there until the write finishes.'
            : 'Web NFC is not available in this browser. Copy the link, write it with an NFC writing app, then mark the card as written below.'}
        </div>
      </div>
      <div class="form-grid">
        <div class="field col-6">
          <label for="nfc-encode-uid">Tag UID (optional)</label>
          <input class="input" id="nfc-encode-uid" maxlength="120" placeholder="Serial number from your NFC app" value="${card.tag_uid || ''}">
        </div>
        <div class="field col-6">
          <label for="nfc-encode-type">Tag type</label>
          <select class="select" id="nfc-encode-type">
            ${CARD_TYPES.map(
              (type) => html`<option value="${type}" ${((card.card_type || 'NTAG215') === type) ? 'selected' : ''}>${type}</option>`
            )}
          </select>
        </div>
      </div>
      <label class="nfc-lock-toggle">
        <input type="checkbox" id="nfc-encode-locked" ${card.locked ? 'checked' : ''}>
        <span>
          <strong>Tag is read-only (locked)</strong>
          <small>Locking is permanent and must be done by your NFC writer app. This only records the state in the CRM.</small>
        </span>
      </label>
      <p class="field-error" id="nfc-encode-error" role="alert"></p>
    </div>
  `;

  const footer = html`
    <button class="btn btn-outline" type="button" data-cancel>Cancel</button>
    <button class="btn btn-secondary" type="button" data-mark-written>Mark as written</button>
    ${hasNfc ? html`<button class="btn btn-primary" type="button" data-write-tag>${icon('nfc')} Write to tag</button>` : ''}
  `;

  const instance = openModal({
    title: 'Write this card to a tag',
    subtitle: 'Use an NTAG213, NTAG215 or NTAG216 sticker, card or keychain.',
    body,
    footer
  });
  const { element, close } = instance;
  const errorEl = element.querySelector('#nfc-encode-error');
  const writeBtn = element.querySelector('[data-write-tag]');
  const markBtn = element.querySelector('[data-mark-written]');

  function encodePayload() {
    return {
      tag_uid: element.querySelector('#nfc-encode-uid').value.trim() || undefined,
      card_type: element.querySelector('#nfc-encode-type').value,
      locked: element.querySelector('#nfc-encode-locked').checked
    };
  }

  async function finish() {
    const response = await api(`/nfc/cards/${card.id}/encoded`, { method: 'POST', body: encodePayload() });
    toast(response.card.status === 'active' ? 'Card is live.' : 'Card marked as written.', 'success');
    close();
    onDone?.(response.card);
  }

  element.querySelector('[data-cancel]')?.addEventListener('click', close);
  element.querySelector('[data-copy-url]')?.addEventListener('click', async () => {
    const copied = await copyText(card.url);
    toast(copied ? 'Card link copied.' : 'Could not copy the link.', copied ? 'success' : 'error');
  });

  markBtn?.addEventListener('click', async () => {
    errorEl.textContent = '';
    markBtn.disabled = true;
    markBtn.textContent = 'Marking…';
    try {
      await finish();
    } catch (error) {
      errorEl.textContent = error.message || 'Could not update the card.';
    } finally {
      markBtn.disabled = false;
      markBtn.textContent = 'Mark as written';
    }
  });

  writeBtn?.addEventListener('click', async () => {
    errorEl.textContent = '';
    writeBtn.disabled = true;
    writeBtn.textContent = 'Waiting for tag…';
    try {
      await writeTagLink(card.url);
      await finish();
    } catch (error) {
      errorEl.textContent = error.message || 'Could not write the tag.';
    } finally {
      writeBtn.disabled = false;
      writeBtn.innerHTML = `${icon('nfc')} Write to tag`;
    }
  });
}

function summaryMarkup(counts) {
  return html`
    ${statCard({ label: 'Total cards', value: number(counts.total || 0), icon: 'nfc', tone: 'accent', foot: 'Across all statuses' })}
    ${statCard({ label: 'Active', value: number(counts.active || 0), icon: 'check-circle', tone: 'success', foot: 'Publicly reachable' })}
    ${statCard({ label: 'Drafts', value: number(counts.draft || 0), icon: 'edit', tone: 'warning', foot: 'Not written yet' })}
    ${statCard({ label: 'Taps', value: number(counts.taps || 0), icon: 'activity', tone: 'info', foot: 'All-time card opens' })}
    ${statCard({ label: 'Leads', value: number(counts.leads || 0), icon: 'target', tone: 'purple', foot: 'Forms from cards' })}
  `;
}

function rowMarkup(card) {
  const client = clientLabel(card);
  return html`
    <tr data-href="#/nfc/${card.id}">
      <td>
        <div class="nfc-card-cell">
          <span class="nfc-glyph">${icon('nfc')}</span>
          <div class="client-cell-main">
            <a class="client-name nfc-row-link" href="#/nfc/${card.id}">${card.label}</a>
            <button class="nfc-link-btn" type="button" data-copy-url="${card.url}" title="Copy public link">
              ${publicPath(card.url)} ${icon('copy')}
            </button>
          </div>
        </div>
      </td>
      <td>
        ${client
          ? html`<span class="cell-strong">${card.client_name || card.business_name}</span>${card.client_name && card.business_name ? html`<div class="client-business">${card.business_name}</div>` : ''}`
          : html`<span class="muted">Not linked</span>`}
      </td>
      <td>
        <span class="chip">${card.card_type}</span>
        <div class="nfc-tag-note">${card.tag_uid ? truncate(card.tag_uid, 22) : card.encoded_at ? 'Written' : 'Not written yet'}</div>
      </td>
      <td>${cardBadge(card.status)}</td>
      <td class="right nfc-number">${number(card.tap_count || 0)}</td>
      <td class="right nfc-number">${number(card.lead_count || 0)}</td>
      <td>
        <span class="nfc-when">${card.last_tap_at ? relativeTime(card.last_tap_at) : '—'}</span>
        ${card.last_tap_at ? html`<small>${dateTime(card.last_tap_at)}</small>` : ''}
      </td>
      <td>
        <div class="nfc-row-actions">
          <button class="icon-btn" type="button" data-copy-url="${card.url}" title="Copy public link" aria-label="Copy public link">${icon('copy')}</button>
          <a class="icon-btn" href="${card.url}" target="_blank" rel="noopener noreferrer" title="Open public card" aria-label="Open public card">${icon('external')}</a>
          <button class="icon-btn" type="button" data-edit-card="${card.id}" title="Edit card" aria-label="Edit card">${icon('edit')}</button>
        </div>
      </td>
    </tr>
  `;
}

function emptyMarkup(hasCards, hasQuery) {
  if (!hasCards) {
    return emptyState({
      icon: 'nfc',
      title: 'No NFC cards yet',
      text: 'Create a card, write its link to an NTAG tag, and every tap and enquiry will show up here.',
      action: html`<button class="btn btn-primary" type="button" data-new-card>${icon('plus')} Create the first card</button>`
    });
  }
  return emptyState({
    icon: 'search',
    title: 'No cards match',
    text: hasQuery ? 'Try a different label, client or status.' : 'There are no cards in this status yet.',
    action: html`<button class="btn btn-outline" type="button" data-clear-filter>Clear filters</button>`
  });
}

function guideMarkup() {
  return html`
    <section class="nfc-guide card" aria-label="How NFC cards work">
      <div class="nfc-guide-step">
        <span class="nfc-step-number">1</span>
        <div><strong>Create the card</strong><p>Add the profile details your clients should see. Keep it as a draft until it is ready.</p></div>
      </div>
      <div class="nfc-guide-step">
        <span class="nfc-step-number">2</span>
        <div><strong>Write the link</strong><p>Write the card’s short link to an NTAG213, NTAG215 or NTAG216 tag. The tag never stores personal data.</p></div>
      </div>
      <div class="nfc-guide-step">
        <span class="nfc-step-number">3</span>
        <div><strong>Tap, share, capture</strong><p>Every tap opens the live card. Visitors can save the contact and send an enquiry straight to the CRM.</p></div>
      </div>
    </section>
  `;
}

async function mountList({ root, ctx }) {
  ctx.setPageMeta({ title: 'NFC cards', subtitle: 'Tap-to-open digital cards, taps and leads.' });

  const response = await api('/nfc/cards');
  let cards = response.cards || [];
  let counts = response.counts || {};
  let active = 'all';
  let search = '';
  let bound = false;

  function filteredCards() {
    const query = search.toLowerCase();
    return cards.filter((card) => {
      if (active !== 'all' && card.status !== active) return false;
      if (!query) return true;
      return [card.label, card.client_name, card.business_name, card.token, card.card_type]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }

  function tabCounts() {
    const result = { all: cards.length, active: 0, draft: 0, revoked: 0, lost: 0 };
    for (const card of cards) {
      if (result[card.status] !== undefined) result[card.status] += 1;
    }
    return result;
  }

  function frame() {
    return html`
      <div class="page nfc-page">
        <div class="page-intro">
          <div>
            <h2>NFC cards</h2>
            <p>Manage tap-to-open digital cards. The tag holds only a short link, so profiles can be edited or revoked any time.</p>
          </div>
          <div class="page-intro-actions">
            ${ctx.user?.role === 'admin'
              ? html`<a class="btn btn-secondary" href="/api/nfc/cards/export.csv">${icon('download')} Export CSV</a>`
              : ''}
            <button class="btn btn-primary" type="button" data-new-card>${icon('plus')} New card</button>
          </div>
        </div>

        <section class="summary-grid summary-grid-5" id="nfc-stats">${summaryMarkup(counts)}</section>

        <div class="card table-card nfc-table-card">
          <div class="toolbar nfc-toolbar">
            <div class="client-tabs" role="tablist" aria-label="Filter NFC cards">
              ${TABS.map(
                (tab) => html`
                  <button type="button" class="client-tab ${active === tab.value ? 'active' : ''}" data-nfc-tab="${tab.value}" role="tab" aria-selected="${active === tab.value}">
                    ${tab.label}
                    <span class="tab-count" data-tab-count="${tab.value}">0</span>
                  </button>
                `
              )}
            </div>
            <span class="toolbar-spacer"></span>
            <div class="search-box">
              <input class="input" id="nfc-search" type="search" placeholder="Search cards or clients" value="${search}" aria-label="Search NFC cards">
            </div>
            <span class="badge badge-muted" id="nfc-shown">0 cards</span>
          </div>

          <div class="table-wrap" id="nfc-table-wrap">
            <table class="table nfc-table">
              <thead>
                <tr>
                  <th>Card</th>
                  <th>Linked client</th>
                  <th>Tag</th>
                  <th>Status</th>
                  <th class="right">Taps</th>
                  <th class="right">Leads</th>
                  <th>Last tap</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="nfc-tbody"></tbody>
            </table>
          </div>

          <div id="nfc-empty" hidden></div>

          <div class="table-foot" id="nfc-table-foot">
            <span>Tap a row to open the card, its taps and its leads.</span>
            <span id="nfc-shown-foot"></span>
          </div>
        </div>

        ${guideMarkup()}
      </div>
    `;
  }

  function renderRows() {
    const filtered = filteredCards();
    const countsByTab = tabCounts();
    root.querySelectorAll('[data-tab-count]').forEach((node) => {
      node.textContent = String(countsByTab[node.dataset.tabCount] ?? 0);
    });
    root.querySelectorAll('[data-nfc-tab]').forEach((button) => {
      const selected = button.dataset.nfcTab === active;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-selected', String(selected));
    });

    const tbody = root.querySelector('#nfc-tbody');
    const tableWrap = root.querySelector('#nfc-table-wrap');
    const empty = root.querySelector('#nfc-empty');
    const shown = root.querySelector('#nfc-shown');
    const shownFoot = root.querySelector('#nfc-shown-foot');
    if (!tbody) return;

    if (filtered.length) {
      tbody.innerHTML = filtered.map(rowMarkup).join('');
      tableWrap.hidden = false;
      empty.hidden = true;
      empty.innerHTML = '';
    } else {
      tbody.innerHTML = '';
      tableWrap.hidden = true;
      empty.hidden = false;
      empty.innerHTML = emptyMarkup(cards.length > 0, Boolean(search) || active !== 'all').toString();
    }

    const label = `${filtered.length} ${filtered.length === 1 ? 'card' : 'cards'}`;
    if (shown) shown.textContent = label;
    if (shownFoot) shownFoot.textContent = filtered.length === cards.length ? 'Showing all cards' : `Showing ${label} of ${cards.length}`;
  }

  function paint() {
    root.innerHTML = frame().toString();
    bind();
    renderRows();
  }

  async function reload() {
    const next = await api('/nfc/cards');
    cards = next.cards || [];
    counts = next.counts || {};
    paint();
  }

  async function createCard() {
    await openCardForm({
      onSaved: (card) => {
        window.location.hash = `#/nfc/${card.id}`;
      }
    });
  }

  async function editCard(card) {
    await openCardForm({
      card,
      onSaved: () => reload().catch((error) => toast(error.message, 'error'))
    });
  }

  function bind() {
    if (!bound) {
      bound = true;
      const onClick = async (event) => {
        const tab = event.target.closest('[data-nfc-tab]');
        if (tab) {
          active = tab.dataset.nfcTab;
          renderRows();
          return;
        }
        if (event.target.closest('[data-new-card]')) {
          event.preventDefault();
          await createCard();
          return;
        }
        if (event.target.closest('[data-clear-filter]')) {
          active = 'all';
          search = '';
          const input = root.querySelector('#nfc-search');
          if (input) input.value = '';
          renderRows();
          return;
        }
        const copy = event.target.closest('[data-copy-url]');
        if (copy) {
          event.preventDefault();
          event.stopPropagation();
          const copied = await copyText(copy.dataset.copyUrl);
          toast(copied ? 'Card link copied.' : 'Could not copy the link.', copied ? 'success' : 'error');
          return;
        }
        const edit = event.target.closest('[data-edit-card]');
        if (edit) {
          event.preventDefault();
          event.stopPropagation();
          const card = cards.find((item) => item.id === edit.dataset.editCard);
          if (card) await editCard(card);
          return;
        }
        const row = event.target.closest('tr[data-href]');
        if (row && !event.target.closest('a, button')) {
          window.location.hash = row.dataset.href;
        }
      };
      root.addEventListener('click', onClick);
      ctx.onCleanup(() => root.removeEventListener('click', onClick));
    }

    const searchInput = root.querySelector('#nfc-search');
    if (searchInput) {
      searchInput.addEventListener(
        'input',
        debounce(() => {
          search = searchInput.value.trim();
          renderRows();
        }, 220)
      );
    }
  }

  paint();
}

function tapMarkup(tap) {
  return html`
    <div class="nfc-tap">
      <span class="nfc-tap-icon">${icon('nfc')}</span>
      <div class="nfc-tap-main">
        <strong>${relativeTime(tap.tapped_at)}</strong>
        <span>${tap.user_agent ? truncate(tap.user_agent, 96) : 'Unknown device'}</span>
      </div>
      <time datetime="${tap.tapped_at}">${dateTime(tap.tapped_at)}</time>
    </div>
  `;
}

function leadRowMarkup(lead) {
  return html`
    <tr>
      <td>
        <div class="client-cell">
          <span class="avatar avatar-sm">${(lead.name || '?').slice(0, 2).toUpperCase()}</span>
          <div class="client-cell-main">
            <span class="client-name">${lead.name}</span>
            <span class="client-business">${dateTime(lead.created_at)}</span>
          </div>
        </div>
      </td>
      <td>
        <div class="lead-contact">
          ${lead.phone ? html`<a href="tel:${lead.phone}">${lead.phone}</a>` : ''}
          ${lead.email ? html`<a href="mailto:${lead.email}">${lead.email}</a>` : ''}
          ${!lead.phone && !lead.email ? '—' : ''}
        </div>
      </td>
      <td><div class="nfc-lead-message">${lead.message || 'No message.'}</div></td>
      <td><span class="nfc-when">${relativeTime(lead.created_at)}</span></td>
    </tr>
  `;
}

function detailFrame(card, taps, leads) {
  const profile = profileOf(card);
  const client = clientLabel(card);
  const displayName = profile.display_name || card.label;
  const role = profile.designation || profile.company || 'Digital business card';
  return html`
    <div class="page nfc-detail-page">
      <a class="back-link" href="#/nfc">${icon('chevron-left')} All NFC cards</a>

      <section class="card nfc-hero">
        <div class="nfc-visual" aria-hidden="true">
          <div class="nfc-visual-top">
            <span class="nfc-visual-brand">RAYEN MEDIA</span>
            <span class="nfc-visual-wave">${icon('nfc')}</span>
          </div>
          <div class="nfc-visual-body">
            <strong>${displayName}</strong>
            <span>${role}</span>
          </div>
          <div class="nfc-visual-bottom">
            <span>${publicPath(card.url)}</span>
            <span>${card.card_type}</span>
          </div>
        </div>

        <div class="nfc-hero-copy">
          <div class="nfc-hero-top">
            <span class="eyebrow">NFC card</span>
            ${cardBadge(card.status)}
          </div>
          <h2>${card.label}</h2>
          <p class="nfc-hero-sub">
            ${client ? html`Linked to <strong>${client}</strong>` : 'Not linked to a client yet.'}
            ${card.encoded_at ? html`<span class="dot-sep">·</span>Written ${relativeTime(card.encoded_at)}` : html`<span class="dot-sep">·</span>Not written to a tag yet`}
          </p>
          <div class="nfc-copy-row">
            <input class="input" readonly value="${card.url}" aria-label="Public card link">
            <button class="btn btn-secondary" type="button" data-copy-url="${card.url}">${icon('copy')} Copy link</button>
          </div>
          <div class="nfc-hero-actions">
            <button class="btn btn-primary" type="button" data-write-tag>${icon('nfc')} Write to tag</button>
            <button class="btn btn-outline" type="button" data-edit-card>${icon('edit')} Edit card</button>
            <a class="btn btn-ghost" href="${card.url}" target="_blank" rel="noopener noreferrer">${icon('external')} Open card</a>
            <a class="btn btn-ghost" href="${card.url}/contact.vcf">${icon('download')} Save contact</a>
          </div>
        </div>
      </section>

      <section class="summary-grid nfc-detail-stats">
        ${statCard({ label: 'Taps', value: number(card.tap_count || 0), icon: 'nfc', tone: 'info', foot: 'Times the card was opened' })}
        ${statCard({ label: 'Leads', value: number(card.lead_count || 0), icon: 'target', tone: 'purple', foot: 'Enquiries from this card' })}
        ${statCard({
          label: 'Last tap',
          value: card.last_tap_at ? relativeTime(card.last_tap_at) : 'No taps',
          icon: 'clock',
          tone: 'accent',
          foot: card.last_tap_at ? dateTime(card.last_tap_at) : 'Share or tap the tag to start'
        })}
        ${statCard({
          label: 'Written',
          value: card.encoded_at ? 'Yes' : 'Not yet',
          icon: 'check-circle',
          tone: card.encoded_at ? 'success' : 'warning',
          foot: card.encoded_at ? dateTime(card.encoded_at) : 'Write the link to a tag'
        })}
      </section>

      <div class="detail-grid nfc-detail-grid">
        <div class="detail-main">
          <section class="card">
            <div class="card-head bordered">
              <div>
                <h3 class="card-title">Leads from this card</h3>
                <p class="card-subtitle">Details people submit on the public card page.</p>
              </div>
              <span class="badge badge-muted">${leads.length} ${leads.length === 1 ? 'lead' : 'leads'}</span>
            </div>
            ${leads.length
              ? html`<div class="table-wrap nfc-table-wrap">
                  <table class="table nfc-leads-table">
                    <thead><tr><th>Name</th><th>Contact</th><th>Message</th><th>Received</th></tr></thead>
                    <tbody>${leads.map(leadRowMarkup)}</tbody>
                  </table>
                </div>`
              : html`<div class="card-body">${emptyState({ icon: 'message', title: 'No leads yet', text: 'When someone shares their details from this card, the enquiry appears here and is emailed to the CRM inbox.' })}</div>`}
          </section>

          <section class="card">
            <div class="card-head bordered">
              <div>
                <h3 class="card-title">Tap activity</h3>
                <p class="card-subtitle">Each tap opens the card page once. The tag itself is never read by the browser.</p>
              </div>
              <span class="badge badge-muted">${taps.length} ${taps.length === 1 ? 'tap' : 'taps'}</span>
            </div>
            ${taps.length
              ? html`<div class="nfc-tap-list">${taps.map(tapMarkup)}</div>`
              : html`<div class="card-body">${emptyState({ icon: 'nfc', title: 'No taps yet', text: 'Open the card link or tap the encoded tag to see activity here.' })}</div>`}
          </section>
        </div>

        <aside class="detail-side">
          <section class="card">
            <div class="card-head bordered">
              <h3 class="card-title">Card profile</h3>
            </div>
            <div class="card-body">${profileListMarkup(profile)}</div>
          </section>

          <section class="card">
            <div class="card-head bordered">
              <h3 class="card-title">Tag &amp; status</h3>
            </div>
            <div class="card-body">
              <dl class="nfc-profile-list nfc-tag-list">
                <div><dt>Status</dt><dd>${cardBadge(card.status)}</dd></div>
                <div><dt>Tag type</dt><dd>${card.card_type}</dd></div>
                <div><dt>Tag UID</dt><dd>${card.tag_uid || '—'}</dd></div>
                <div><dt>Written</dt><dd>${card.encoded_at ? dateTime(card.encoded_at) : 'Not written yet'}</dd></div>
                <div><dt>Locked</dt><dd>${card.locked ? 'Yes, read-only' : 'No'}</dd></div>
                <div><dt>Created</dt><dd>${dateTime(card.created_at)}</dd></div>
                <div><dt>Updated</dt><dd>${dateTime(card.updated_at)}</dd></div>
              </dl>
              <div class="nfc-status-actions">
                ${card.status === 'active'
                  ? html`
                      <button class="btn btn-outline btn-sm" type="button" data-set-status="lost">Report lost</button>
                      <button class="btn btn-danger btn-sm" type="button" data-set-status="revoked">Revoke card</button>
                    `
                  : html`
                      <button class="btn btn-primary btn-sm" type="button" data-set-status="active">Activate card</button>
                      ${card.status === 'lost'
                        ? html`<button class="btn btn-danger btn-sm" type="button" data-set-status="revoked">Revoke card</button>`
                        : ''}
                    `}
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  `;
}

async function mountDetail({ root, ctx, id }) {
  let data = await api(`/nfc/cards/${id}`);
  let card = data.card;
  let taps = data.taps || [];
  let leads = data.leads || [];
  ctx.setPageMeta({ title: 'NFC card', subtitle: card.label });
  let bound = false;

  function paint() {
    root.innerHTML = detailFrame(card, taps, leads).toString();
    bind();
  }

  async function reload() {
    data = await api(`/nfc/cards/${id}`);
    card = data.card;
    taps = data.taps || [];
    leads = data.leads || [];
    ctx.setPageMeta({ title: 'NFC card', subtitle: card.label });
    paint();
  }

  async function setStatus(next) {
    const labels = {
      active: { title: 'Activate this card?', message: 'Anyone with the link or tag will be able to open the card again.', confirmText: 'Activate card', tone: 'primary' },
      revoked: { title: 'Revoke this card?', message: 'The tag will stop working and show a “card unavailable” page. You can reactivate it later.', confirmText: 'Revoke card', tone: 'danger' },
      lost: { title: 'Mark this card as lost?', message: 'The public page will stop working until you activate the card again.', confirmText: 'Mark as lost', tone: 'danger' }
    };
    const meta = labels[next];
    const confirmed = await confirmDialog({
      title: meta.title,
      message: meta.message,
      confirmText: meta.confirmText,
      tone: meta.tone === 'danger' ? 'danger' : 'warning',
      icon: next === 'active' ? 'check-circle' : 'alert'
    });
    if (!confirmed) return;
    try {
      await api(`/nfc/cards/${id}`, { method: 'PATCH', body: { status: next } });
      toast(next === 'active' ? 'Card activated.' : next === 'lost' ? 'Card marked as lost.' : 'Card revoked.', 'success');
      await reload();
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  function bind() {
    if (!bound) {
      bound = true;
      const onClick = async (event) => {
        const copy = event.target.closest('[data-copy-url]');
        if (copy) {
          event.preventDefault();
          const copied = await copyText(copy.dataset.copyUrl);
          toast(copied ? 'Card link copied.' : 'Could not copy the link.', copied ? 'success' : 'error');
          return;
        }
        if (event.target.closest('[data-edit-card]')) {
          event.preventDefault();
          await openCardForm({
            card,
            onSaved: () => reload().catch((error) => toast(error.message, 'error'))
          });
          return;
        }
        if (event.target.closest('[data-write-tag]')) {
          event.preventDefault();
          openEncodeModal({
            card,
            onDone: () => reload().catch((error) => toast(error.message, 'error'))
          });
          return;
        }
        const statusButton = event.target.closest('[data-set-status]');
        if (statusButton) {
          event.preventDefault();
          await setStatus(statusButton.dataset.setStatus);
        }
      };
      root.addEventListener('click', onClick);
      ctx.onCleanup(() => root.removeEventListener('click', onClick));
    }
  }

  paint();
}

export default {
  async mount({ root, ctx, params }) {
    if (params?.id) return mountDetail({ root, ctx, id: params.id });
    return mountList({ root, ctx });
  }
};
