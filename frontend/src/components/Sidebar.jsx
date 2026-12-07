import {
  BrandEmblem,
  IconDuplicateRings,
  IconHourglass,
  IconLedger,
  IconOverview,
  IconScrollLog,
} from './Icons';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: IconOverview },
  { id: 'leads', label: 'Lead Desk', icon: IconLedger },
  { id: 'followups', label: 'Follow-up Alerts', icon: IconHourglass },
  { id: 'duplicates', label: 'Duplicate Watch', icon: IconDuplicateRings },
  { id: 'activity', label: 'Activity Log', icon: IconScrollLog },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  referenceDate,
  aiProvider,
  geminiConfigured,
  counts = {},
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#1B2219]/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#20281E] text-[#F2ECE1] border-r border-[#333F2F] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-[#313D2E]">
          <BrandEmblem className="w-9 h-9 shrink-0" />
          <div>
            <div className="font-display text-lg font-semibold tracking-tight text-[#FAF6EE]">
              OliveLedger
            </div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#A8B39D]">
              Sales Desk &bull; CRM
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge = counts[item.id];

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#3A4A33] text-[#FAF6EE] shadow-xs border border-[#566B4C]/60'
                    : 'text-[#C6CBBF] hover:bg-[#2B3528] hover:text-[#FAF6EE]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                      item.id === 'followups'
                        ? 'bg-[#B4432C]/90 text-[#FFF5F2]'
                        : item.id === 'duplicates'
                        ? 'bg-[#A66A1F]/90 text-[#FFF8EB]'
                        : 'bg-[#4E6146] text-[#F2ECE1]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Reference & AI Status Card */}
        <div className="p-4 m-3 rounded-xl bg-[#2A3427] border border-[#3C4A37]">
          <div className="flex items-center justify-between text-xs text-[#B6BFAE]">
            <span>Reference Date</span>
            <span className="font-mono font-semibold text-[#F2ECE1]">
              {referenceDate || '2026-12-04'}
            </span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-[#3B4837] flex items-center gap-2 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                geminiConfigured ? 'bg-[#86B06D]' : 'bg-[#D18B47]'
              }`}
            />
            <span className="text-[#D4DACD]">
              {geminiConfigured
                ? `${aiProvider === 'groq' ? 'Groq' : 'Gemini'} Assistant Ready`
                : 'AI Key Missing'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
