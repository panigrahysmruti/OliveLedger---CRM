import { IconScrollLog } from './Icons';

const ACTION_STYLES = {
  CRM_CHECK_RUN: 'bg-[#EBF2EB] text-[#3B593F] border-[#C9DEC9]',
  FOLLOWUP_APPROVED: 'bg-[#E8EFE4] text-[#3D4E34] border-[#C7D6BE]',
  DUPLICATE_ACKNOWLEDGED: 'bg-[#FDF3DF] text-[#945D18] border-[#EBD5AA]',
  AI_WARNING: 'bg-[#FBECE8] text-[#B4432C] border-[#ECC5BC]',
  LEAD_CREATED: 'bg-[#EFE9DC] text-[#5F4832] border-[#DDD2BE]',
};

export default function ActivityLogPanel({ entries, loading, compact = false }) {
  return (
    <div className="rounded-2xl bg-[#FCF9F2] border border-[#E2D9C8] shadow-[0_1px_2px_rgba(36,43,32,0.04)] flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E0D1]">
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 rounded-lg bg-[#EAE4D5] text-[#4A5D3F]">
            <IconScrollLog className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#242B20]">Activity Log</h2>
            <p className="text-xs text-[#6A6D60]">
              Audit trail of CRM checks &amp; human approvals
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-[#6A6D60]">
          {entries.length} {entries.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      <div className={`divide-y divide-[#ECE5D8] ${compact ? 'max-h-[420px] overflow-y-auto' : ''}`}>
        {loading ? (
          <div className="p-6 text-center text-sm text-[#6A6D60]">Loading activity log...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[#3C4236]">No activity recorded yet</p>
            <p className="mt-1 text-xs text-[#6A6D60]">
              Click &ldquo;Run CRM Checks&rdquo; or approve a follow-up to start logging.
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const badgeStyle =
              ACTION_STYLES[entry.action_type] ||
              'bg-[#EFE9DC] text-[#4E5247] border-[#DDD2BE]';
            return (
              <div key={entry.id} className="px-5 py-3.5 hover:bg-[#F7F2E8]/60 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md border ${badgeStyle}`}
                    >
                      {entry.action_type.replaceAll('_', ' ')}
                    </span>
                    {entry.lead_id && (
                      <span className="text-xs font-mono font-semibold text-[#4A5D3F]">
                        {entry.lead_id}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-[#7C7E71]">
                    {entry.timestamp.replace('T', ' ').replace('+00:00', ' UTC')}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#363D31]">{entry.details}</p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
