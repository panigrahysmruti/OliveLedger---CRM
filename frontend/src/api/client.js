/**
 * API client for communicating with the FastAPI CRM backend.
 * All CRM analysis, priorities, duplicates, follow-ups, and logs come from the server.
 */

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = errBody.detail;
    } catch {
      // keep fallback message
    }
    const error = new Error(detail);
    error.status = res.status;
    throw error;
  }

  return res.json();
}

export const crmApi = {
  getHealth: () => request('/health'),
  getLeads: () => request('/leads'),
  createLead: (payload) =>
    request('/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  runChecks: () =>
    request('/crm/run-checks', {
      method: 'POST',
    }),
  approveFollowUp: (leadId, { approvedDate, overwrite = false }) =>
    request(`/leads/${encodeURIComponent(leadId)}/approve-followup`, {
      method: 'POST',
      body: JSON.stringify({
        approved_date: approvedDate,
        overwrite,
      }),
    }),
  acknowledgeDuplicate: (leadId, note = null) =>
    request(`/leads/${encodeURIComponent(leadId)}/acknowledge-duplicate`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  getActivityLog: () => request('/activity-log'),
};
