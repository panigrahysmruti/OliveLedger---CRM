import { useState } from 'react';

export default function AddLeadModal({ open, onClose, onCreate }) {
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    status: 'New',
    latest_note: '',
    next_follow_up: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onCreate({
        name: form.name.trim(),
        company: form.company.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        status: form.status,
        latest_note: form.latest_note.trim(),
        next_follow_up: form.next_follow_up || null,
      });
      setForm({
        name: '',
        company: '',
        email: '',
        phone: '',
        status: 'New',
        latest_note: '',
        next_follow_up: '',
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to add lead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2219]/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#FCF9F2] border border-[#D8CEBA] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E6DEC9] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#242B20]">Add New Lead</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#6A6D60] hover:text-[#242B20]"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-[#FBECE8] border border-[#ECC5BC] px-3 py-2 text-xs text-[#B4432C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3C4236] mb-1">
                Full Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Priya Nair"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4236] mb-1">
                Company *
              </label>
              <input
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="e.g. Studio K"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3C4236] mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="priya@studiok.in"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4236] mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3C4236] mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4236] mb-1">
                Next Follow-up (Optional)
              </label>
              <input
                type="date"
                value={form.next_follow_up}
                onChange={(e) => setForm({ ...form, next_follow_up: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3C4236] mb-1">
              Latest Note
            </label>
            <textarea
              rows={3}
              value={form.latest_note}
              onChange={(e) => setForm({ ...form, latest_note: e.target.value })}
              placeholder="What did the lead ask for or mention?"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F4EFE6] border border-[#D4CBB7] focus:outline-none focus:border-[#4A5D3F]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg text-[#6A6D60] hover:text-[#242B20]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#4A5D3F] hover:bg-[#3A4A31] text-[#FAF7F0] disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
