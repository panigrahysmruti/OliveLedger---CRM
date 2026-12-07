import {
  IconDuplicateRings,
  IconHourglass,
  IconLedger,
  IconPulseRun,
} from './Icons';

export default function OverviewCards({ summary, rawLeadCount, hasRunChecks }) {
  const cards = [
    {
      label: 'Total Leads',
      value: summary ? summary.total_leads : rawLeadCount,
      subtext: hasRunChecks ? 'Evaluated this run' : 'Loaded from JSON store',
      icon: IconLedger,
      accentBg: 'bg-[#EAE4D5]',
      accentText: 'text-[#3D4E34]',
    },
    {
      label: 'High Priority',
      value: summary ? summary.high_priority_count : '—',
      subtext: summary
        ? `${summary.medium_priority_count} Med · ${summary.low_priority_count} Low`
        : 'Run checks to score',
      icon: IconPulseRun,
      accentBg: 'bg-[#FBECE8]',
      accentText: 'text-[#B4432C]',
    },
    {
      label: 'Overdue Follow-ups',
      value: summary ? summary.overdue_count : '—',
      subtext: summary
        ? `${summary.missing_followup_count} missing follow-up date`
        : 'Checked against Dec 4, 2026',
      icon: IconHourglass,
      accentBg: 'bg-[#FDF3DF]',
      accentText: 'text-[#A66A1F]',
    },
    {
      label: 'Duplicate Warnings',
      value: summary ? summary.duplicate_leads_count : '—',
      subtext: summary
        ? 'Flagged for human review'
        : 'Email & phone match check',
      icon: IconDuplicateRings,
      accentBg: 'bg-[#EFE9DC]',
      accentText: 'text-[#6B4F35]',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl bg-[#FCF9F2] border border-[#E2D9C8] p-5 shadow-[0_1px_2px_rgba(36,43,32,0.04)] flex items-start justify-between gap-4"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6A6D60]">
                {card.label}
              </p>
              <p className="mt-2 font-display text-3xl font-semibold text-[#242B20]">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-[#6A6D60]">{card.subtext}</p>
            </div>
            <div className={`p-2.5 rounded-xl ${card.accentBg} ${card.accentText}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
