import { api } from '../api.js';
import {
  html,
  icon,
  initials,
  number,
  statCard,
  emptyState,
  relativeTime,
  truncate,
  toast
} from '../ui.js';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'archived', label: 'Archived' }
];

const STATUS_LABELS = { new: 'New', contacted: 'Contacted', archived: 'Archived' };

export default {
  async mount({ root, ctx }) {
    let data = await api('/leads');
    let active = 'all';

    ctx.setPageMeta({
      title: 'Website leads',
      subtitle: 'Enquiries submitted from the Rayen Media website.'
    });

    function paint() {
      const leads = data.leads || [];
      const counts = data.counts || {};
      const filtered = active === 'all' ? leads : leads.filter((lead) => lead.status === active);

      root.innerHTML = html`
        <div class="page leads-page">
          <div class="page-intro">
            <div>
              <h2>Website leads</h2>
              <p>Every enquiry sent from the Rayen Media website. Reply by email or phone, then mark the lead as contacted.</p>
            </div>
            <div class="page-intro-actions">
              <a class="btn btn-secondary" href="/api/leads/export.csv">${icon('download')} Export CSV</a>
            </div>
          </div>

          <section class="summary-grid">
            ${statCard({ label: 'Total leads', value: number(counts.total), icon: 'mail', tone: 'accent', foot: 'All website enquiries' })}
            ${statCard({ label: 'New', value: number(counts.new), icon: 'sparkles', tone: 'info', foot: 'Waiting for a reply' })}
            ${statCard({ label: 'Contacted', value: number(counts.contacted), icon: 'check-circle', tone: 'success', foot: 'Conversation started' })}
            ${statCard({ label: 'Archived', value: number(counts.archived), icon: 'folder', tone: 'purple', foot: 'Closed or not a fit' })}
          </section>

          <div class="card table-card">
            <div class="toolbar" style="padding: 12px 14px;">
              <div class="client-tabs" role="tablist" aria-label="Filter leads">
                ${TABS.map(
                  (tab) => html`
                    <button type="button" class="client-tab ${active === tab.value ? 'active' : ''}" data-lead-filter="${tab.value}" role="tab" aria-selected="${active === tab.value}">
                      ${tab.label}
                      <span class="tab-count">${tab.value === 'all' ? counts.total || 0 : counts[tab.value] || 0}</span>
                    </button>
                  `
                )}
              </div>
              <span class="toolbar-spacer"></span>
              <span class="badge badge-muted">${filtered.length} ${filtered.length === 1 ? 'lead' : 'leads'}</span>
            </div>

            ${
              leads.length === 0
                ? emptyState({
                    icon: 'mail',
                    title: 'No website leads yet',
                    text: 'New enquiries submitted through the Rayen Media website will appear here.'
                  })
                : html`
                    <div class="table-wrap">
                      <table class="table leads-table">
                        <thead>
                          <tr>
                            <th>Lead</th>
                            <th>Contact</th>
                            <th>Service</th>
                            <th>Message</th>
                            <th>Received</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${filtered.map(
                            (lead) => html`
                              <tr>
                                <td>
                                  <div class="client-cell">
                                    <span class="avatar avatar-sm">${initials(lead.full_name)}</span>
                                    <div class="client-cell-main">
                                      <span class="client-name">${lead.full_name}</span>
                                      <span class="client-business">${lead.email}</span>
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <div class="lead-contact">
                                    <a href="tel:${lead.mobile}">${lead.mobile}</a>
                                    <a href="mailto:${lead.email}">Email</a>
                                  </div>
                                </td>
                                <td><span class="chip">${lead.service || 'General'}</span></td>
                                <td><div class="lead-message">${truncate(lead.message || 'No message provided.', 220)}</div></td>
                                <td>
                                  <div class="lead-received">
                                    <span>${relativeTime(lead.created_at)}</span>
                                    <small>${new Date(lead.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</small>
                                  </div>
                                </td>
                                <td>
                                  <select class="select lead-status-select" data-lead-status="${lead.id}" aria-label="Update ${lead.full_name} status">
                                    ${Object.entries(STATUS_LABELS).map(
                                      ([value, label]) => html`<option value="${value}" ${lead.status === value ? 'selected' : ''}>${label}</option>`
                                    )}
                                  </select>
                                </td>
                              </tr>
                            `
                          )}
                        </tbody>
                      </table>
                    </div>
                  `
            }
            <div class="table-foot">
              <span>Sorted by latest enquiry</span>
              <span>${active === 'all' ? 'Showing all leads' : `Showing ${STATUS_LABELS[active]} leads`}</span>
            </div>
          </div>
        </div>
      `.toString();

      root.querySelectorAll('[data-lead-filter]').forEach((button) => {
        button.addEventListener('click', () => {
          active = button.dataset.leadFilter;
          paint();
        });
      });

      root.querySelectorAll('[data-lead-status]').forEach((select) => {
        select.addEventListener('change', async () => {
          try {
            await api(`/leads/${select.dataset.leadStatus}`, {
              method: 'PATCH',
              body: { status: select.value }
            });
            data = await api('/leads');
            toast('Lead status updated.', 'success');
            paint();
          } catch (error) {
            toast(error.message, 'error');
            select.value = data.leads?.find((lead) => lead.id === select.dataset.leadStatus)?.status || 'new';
          }
        });
      });
    }

    paint();
  }
};
