import { useState } from 'react';
import {
  IconCheckSeal,
  IconDuplicateRings,
  IconHourglass,
  IconQuill,
} from './Icons';

const PRIORITY_STYLES = {
  High: 'bg-[#FBECE8] text-[#B4432C] border-[#ECC5BC]',
  Medium: 'bg-[#FDF3DF] text-[#9E6116] border-[#EBD5AA]',
  Low: 'bg-[#EBF2EB] text-[#3B593F] border-[#C9DEC9]',
};

const FOLLOWUP_STYLES = {
  overdue: 'bg-[#FBECE8] text-[#B4432C] border-[#ECC5BC]',
  due_today: 'bg-[#FDF3DF] text-[#9E6116] border-[#EBD5AA]',
  not_set: 'bg-[#FDF3DF] text-[#9E6116] border-[#EBD5AA]',
  invalid_date: 'bg-[#FBECE8] text-[#B4432C] border-[#ECC5BC]',
  upcoming: 'bg-[#EBF2EB] text-[#3B593F] border-[#C9DEC9]',
};

const FOLLOWUP_LABELS = {
  overdue: 'Overdue',
  due_today: 'Due Today',
  not_set: 'Not Set',
  invalid_date: 'Invalid Date',
  upcoming: 'Scheduled',
};

function LeadCard({
  item,
  hasAnalysis,
  onApproveFollowUp,
  onAcknowledgeDuplicate,
  busyLeadId,
}) {
  const lead = hasAnalysis ? item.lead : item;
  const followUp = hasAnalysis ? item.follow_up_status : null;
  const dup = hasAnalysis ? item.duplicate_flag : null;
  const ai = hasAnalysis ? item.ai_analysis : null;

  const [selectedDate, setSelectedDate] = useState(
    followUp?.suggested_date || lead.next_follow_up || '2026-12-05'
  );
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const isBusy = busyLeadId === lead.id;
  const hasExistingValidDate =
    Boolean(lead.next_follow_up) && followUp?.state !== 'invalid_date';

  const handleApproveClick = () => {
    if (!selectedDate) return;
    if (hasExistingValidDate && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }
    onApproveFollowUp(lead.id, selectedDate, hasExistingValidDate);
    setConfirmOverwrite(false);
  };

  return (
    <div className="rounded-2xl bg-[#FCF9F2] border border-[#E2D9C8] p-5 shadow-[0_1px_2px_rgba(36,43,32,0.04)] transition-shadow hover:shadow-[0_4px_14px_rgba(36,43,32,0.06)]">
      {/* Top Row: Lead Identity + Badges */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-mono font-semibold rounded-md bg-[#EAE4D5] text-[#4A5D3F]">
              {lead.id}
            </span>
            <h3 className="text-base font-semibold text-[#242B20]">{lead.name}</h3>
            <span className="text-sm text-[#6A6D60]">&middot; {lead.company}</span>
            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-[#EFE9DC] text-[#5B5E52] border border-[#DFD6C5]">
              {lead.status}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6A6D60]">
            <span>Last contact: {lead.last_contact || 'Not recorded'}</span>
            <span>
              Next follow-up:{' '}
              <strong className="font-medium text-[#242B20]">
                {lead.next_follow_up || 'Not set'}
              </strong>
            </span>
            {lead.email && <span className="font-mono">{lead.email}</span>}
            {lead.phone && <span className="font-mono">{lead.phone}</span>}
          </div>
        </div>

        {/* Right Badges */}
        {hasAnalysis && (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                PRIORITY_STYLES[item.priority]
              }`}
            >
              {item.priority} Priority
            </span>
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                FOLLOWUP_STYLES[followUp.state]
              }`}
            >
              {FOLLOWUP_LABELS[followUp.state]}
              {followUp.days_overdue ? ` (${followUp.days_overdue}d)` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Raw Latest Note */}
      <div className="mt-3.5 rounded-xl bg-[#F4EFE6] border border-[#E5DEC9] px-4 py-2.5 text-xs text-[#383F32]">
        <span className="font-semibold uppercase tracking-wider text-[10px] text-[#6A6D60] mr-2">
          Latest Note:
        </span>
        {lead.latest_note || 'No note provided.'}
      </div>

      {/* Analysis Section (after Run CRM Checks) */}
      {hasAnalysis && (
        <div className="mt-4 space-y-3">
          {/* Priority Reason */}
          <p className="text-xs text-[#545A4D]">
            <strong className="font-semibold text-[#242B20]">Priority rationale:</strong>{' '}
            {item.priority_reason}
          </p>

          {/* Duplicate Warning Banner */}
          {dup.is_duplicate && (
            <div className="rounded-xl bg-[#FDF3DF] border border-[#E8CE9B] p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 text-[#A66A1F]">
                  <IconDuplicateRings className="w-4 h-4" />
                </span>
                <div className="text-xs text-[#6F4812]">
                  <div className="font-semibold">
                    Possible Duplicate Detected (Records Preserved)
                  </div>
                  <ul className="mt-0.5 list-disc list-inside space-y-0.5">
                    {dup.match_reasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {dup.acknowledged || lead.duplicate_acknowledged ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF2EB] text-[#3B593F] text-xs font-semibold border border-[#C9DEC9]">
                  <IconCheckSeal className="w-3.5 h-3.5" />
                  Reviewed
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onAcknowledgeDuplicate(lead.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#A66A1F] hover:bg-[#8E5918] text-[#FFF9EE] text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isBusy ? 'Saving...' : 'Mark Reviewed'}
                </button>
              )}
            </div>
          )}

          {/* AI Lead Assistant Box */}
          <div className="rounded-xl bg-[#EFE9DC]/75 border border-[#DFD5C1] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4A5D3F]">
                <IconQuill className="w-3.5 h-3.5" />
                <span>AI Lead Assistant</span>
              </div>
              {ai.status === 'success' && ai.buying_intent && (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#FCF9F2] border border-[#D8CEBA] text-[#3D4E34]">
                  Buying Intent: {ai.buying_intent}
                </span>
              )}
            </div>

            {ai.status === 'success' ? (
              <div className="space-y-1.5 text-xs text-[#31382C]">
                <p>
                  <strong className="font-semibold">Summary:</strong> {ai.summary}
                </p>
                <p>
                  <strong className="font-semibold">Suggested Action:</strong>{' '}
                  {ai.suggested_action}
                </p>
                {ai.reasoning && (
                  <p className="text-[#5F6457]">
                    <strong className="font-semibold">Reasoning:</strong> {ai.reasoning}
                  </p>
                )}
              </div>
            ) : (
              <div className="text-xs text-[#9C3B27] bg-[#FBECE8]/70 border border-[#ECC5BC] rounded-lg px-3 py-2">
                <strong>AI Notice ({ai.status}):</strong>{' '}
                {ai.error_message || 'AI analysis unavailable; deterministic rules still active.'}
              </div>
            )}
          </div>

          {/* Follow-up Recommendation & Manual Approval Control */}
          <div className="rounded-xl bg-[#F4EFE6] border border-[#E2D9C8] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 text-[#4A5D3F]">
                <IconHourglass className="w-4 h-4" />
              </span>
              <div className="text-xs text-[#3A4035]">
                <div className="font-semibold text-[#242B20]">
                  Follow-up Recommendation
                </div>
                <p className="mt-0.5">{followUp.reason}</p>
                {followUp.suggested_action && (
                  <p className="mt-0.5 text-[#4A5D3F] font-medium">
                    Next step: {followUp.suggested_action}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setConfirmOverwrite(false);
                }}
                className="px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#FCF9F2] border border-[#D4CBB7] text-[#242B20] focus:outline-none focus:border-[#4A5D3F]"
              />
              <button
                type="button"
                disabled={isBusy || !selectedDate}
                onClick={handleApproveClick}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                  confirmOverwrite
                    ? 'bg-[#B4432C] hover:bg-[#993622] text-[#FFF8F6]'
                    : 'bg-[#4A5D3F] hover:bg-[#3A4A31] text-[#FAF7F0]'
                }`}
              >
                {isBusy
                  ? 'Applying...'
                  : confirmOverwrite
                  ? 'Confirm Overwrite Date'
                  : hasExistingValidDate
                  ? 'Reschedule Date'
                  : 'Approve & Set Date'}
              </button>
              {confirmOverwrite && (
                <button
                  type="button"
                  onClick={() => setConfirmOverwrite(false)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#6A6D60] hover:text-[#242B20]"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LeadList({
  leads,
  results,
  loading,
  runningChecks,
  onApproveFollowUp,
  onAcknowledgeDuplicate,
  busyLeadId,
  emptyMessage = 'No leads match your current filter.',
}) {
  const hasAnalysis = Array.isArray(results) && results.length > 0;
  const items = hasAnalysis ? results : leads;

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-36 rounded-2xl bg-[#FCF9F2] border border-[#E2D9C8] animate-pulse p-5"
          >
            <div className="h-4 w-48 bg-[#E8E0D1] rounded" />
            <div className="mt-3 h-3 w-80 bg-[#EFE9DC] rounded" />
            <div className="mt-4 h-10 w-full bg-[#F4EFE6] rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="rounded-2xl bg-[#FCF9F2] border border-[#E2D9C8] p-10 text-center">
        <p className="text-sm font-semibold text-[#242B20]">{emptyMessage}</p>
        <p className="mt-1 text-xs text-[#6A6D60]">
          Try clearing your search query or switching tabs.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!hasAnalysis && !runningChecks && (
        <div className="rounded-xl bg-[#EFE9DC] border border-[#DFD5C1] px-4 py-3 text-xs text-[#4C5245] flex flex-wrap items-center justify-between gap-2">
          <span>
            Showing raw leads from <code className="font-mono">leads.json</code>. Click{' '}
            <strong>Run CRM Checks</strong> above to compute priorities, duplicate warnings,
            follow-up alerts, and Gemini AI insights.
          </span>
        </div>
      )}

      {items.map((item) => {
        const key = hasAnalysis ? item.lead.id : item.id;
        return (
          <LeadCard
            key={key}
            item={item}
            hasAnalysis={hasAnalysis}
            onApproveFollowUp={onApproveFollowUp}
            onAcknowledgeDuplicate={onAcknowledgeDuplicate}
            busyLeadId={busyLeadId}
          />
        );
      })}
    </div>
  );
}
