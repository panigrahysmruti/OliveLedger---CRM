import { useCallback, useEffect, useMemo, useState } from 'react';
import { crmApi } from './api/client';
import ActivityLogPanel from './components/ActivityLogPanel';
import AddLeadModal from './components/AddLeadModal';
import { IconPulseRun, IconSearchGlass } from './components/Icons';
import LeadList from './components/LeadList';
import OverviewCards from './components/OverviewCards';
import Sidebar from './components/Sidebar';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [health, setHealth] = useState({ reference_date: '2026-12-04', gemini_configured: false });
  const [leads, setLeads] = useState([]);
  const [checkResponse, setCheckResponse] = useState(null);
  const [activityLog, setActivityLog] = useState([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [runningChecks, setRunningChecks] = useState(false);
  const [busyLeadId, setBusyLeadId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [globalError, setGlobalError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setGlobalError('');
    try {
      const [healthData, leadsData, logData] = await Promise.all([
        crmApi.getHealth(),
        crmApi.getLeads(),
        crmApi.getActivityLog(),
      ]);
      setHealth(healthData);
      setLeads(leadsData);
      setActivityLog(logData);
    } catch (err) {
      setGlobalError(
        err.message || 'Unable to connect to the CRM backend. Ensure FastAPI is running on port 8000.'
      );
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleRunChecks = async () => {
    setRunningChecks(true);
    setGlobalError('');
    try {
      const [runData, logData] = await Promise.all([
        crmApi.runChecks(),
        crmApi.getActivityLog(),
      ]);
      setCheckResponse(runData);
      setLeads(runData.results.map((r) => r.lead));
      setActivityLog(logData);
      showToast('CRM checks completed.');
    } catch (err) {
      setGlobalError(err.message || 'Failed to run CRM checks.');
    } finally {
      setRunningChecks(false);
    }
  };

  const handleApproveFollowUp = async (leadId, approvedDate, overwrite) => {
    setBusyLeadId(leadId);
    setGlobalError('');
    try {
      await crmApi.approveFollowUp(leadId, { approvedDate, overwrite });
      const [runData, logData] = await Promise.all([
        crmApi.runChecks(),
        crmApi.getActivityLog(),
      ]);
      setCheckResponse(runData);
      setLeads(runData.results.map((r) => r.lead));
      setActivityLog(logData);
      showToast(`Follow-up date approved for ${leadId} (${approvedDate}).`);
    } catch (err) {
      setGlobalError(err.message || `Could not approve follow-up for ${leadId}.`);
    } finally {
      setBusyLeadId(null);
    }
  };

  const handleAcknowledgeDuplicate = async (leadId) => {
    setBusyLeadId(leadId);
    setGlobalError('');
    try {
      await crmApi.acknowledgeDuplicate(leadId);
      const [runData, logData] = await Promise.all([
        crmApi.runChecks(),
        crmApi.getActivityLog(),
      ]);
      setCheckResponse(runData);
      setLeads(runData.results.map((r) => r.lead));
      setActivityLog(logData);
      showToast(`Duplicate flag marked as reviewed for ${leadId}.`);
    } catch (err) {
      setGlobalError(err.message || `Could not acknowledge duplicate for ${leadId}.`);
    } finally {
      setBusyLeadId(null);
    }
  };

  const handleCreateLead = async (payload) => {
    await crmApi.createLead(payload);
    const [leadsData, logData] = await Promise.all([
      crmApi.getLeads(),
      crmApi.getActivityLog(),
    ]);
    setLeads(leadsData);
    setActivityLog(logData);
    if (checkResponse) {
      const runData = await crmApi.runChecks();
      setCheckResponse(runData);
      setActivityLog(await crmApi.getActivityLog());
    }
    showToast('New lead added.');
  };

  const summary = checkResponse?.summary || null;

  // Filter leads / results based on active tab, search query, and priority filter
  const filteredResults = useMemo(() => {
    if (!checkResponse?.results) return null;
    const q = searchQuery.trim().toLowerCase();

    return checkResponse.results.filter((item) => {
      if (activeTab === 'followups') {
        const state = item.follow_up_status.state;
        if (!['overdue', 'not_set', 'invalid_date', 'due_today'].includes(state)) {
          return false;
        }
      }
      if (activeTab === 'duplicates' && !item.duplicate_flag.is_duplicate) {
        return false;
      }
      if (priorityFilter !== 'All' && item.priority !== priorityFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.lead.id} ${item.lead.name} ${item.lead.company} ${item.lead.latest_note} ${item.lead.email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [checkResponse, activeTab, priorityFilter, searchQuery]);

  const filteredRawLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) =>
      `${lead.id} ${lead.name} ${lead.company} ${lead.latest_note} ${lead.email || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [leads, searchQuery]);

  const sidebarCounts = {
    leads: leads.length,
    followups: summary ? summary.overdue_count + summary.missing_followup_count : 0,
    duplicates: summary ? summary.duplicate_leads_count : 0,
    activity: activityLog.length,
  };

  return (
    <div className="min-h-screen flex bg-[#F4EFE6] text-[#242B20]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        referenceDate={health.reference_date}
        aiProvider={health.ai_provider}
        geminiConfigured={health.ai_configured ?? health.gemini_configured}
        counts={sidebarCounts}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 bg-[#F4EFE6]/90 backdrop-blur-md border-b border-[#E2D9C8] px-4 sm:px-7 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[220px] max-w-md">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden px-2.5 py-2 rounded-lg bg-[#EAE4D5] text-[#242B20] text-xs font-semibold"
              >
                Menu
              </button>

              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7B7E70]">
                  <IconSearchGlass className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search leads, companies, or notes..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[#FCF9F2] border border-[#DFD6C5] text-[#242B20] placeholder:text-[#8E9183] focus:outline-none focus:border-[#4A5D3F]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#EAE4D5] hover:bg-[#DFD7C4] text-[#2E3828] text-xs font-semibold border border-[#D8CEBA] transition-colors"
              >
                + Add Lead
              </button>

              <button
                type="button"
                disabled={runningChecks || initialLoading}
                onClick={handleRunChecks}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4A5D3F] hover:bg-[#3A4A31] text-[#FAF7F0] text-xs sm:text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
              >
                <IconPulseRun className={`w-4 h-4 ${runningChecks ? 'animate-pulse' : ''}`} />
                <span>{runningChecks ? 'Running CRM Checks...' : 'Run CRM Checks'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-7 space-y-6 max-w-[1440px] w-full mx-auto">
          {/* Greeting / Page Title */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#242B20]">
                {activeTab === 'overview' && 'Sales Desk Overview'}
                {activeTab === 'leads' && 'Lead Pipeline'}
                {activeTab === 'followups' && 'Follow-up Alerts'}
                {activeTab === 'duplicates' && 'Duplicate Watch'}
                {activeTab === 'activity' && 'CRM Activity Log'}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#6A6D60]">
                Reference date:{' '}
                <span className="font-mono font-semibold text-[#3D4E34]">
                  {health.reference_date}
                </span>{' '}
                &middot; Human approval required before modifying follow-ups or records.
              </p>
            </div>

            {toastMessage && (
              <div className="px-3.5 py-2 rounded-xl bg-[#3D4E34] text-[#FAF7F0] text-xs font-medium shadow-sm">
                {toastMessage}
              </div>
            )}
          </div>

          {/* Global Backend Error Banner */}
          {globalError && (
            <div className="rounded-xl bg-[#FBECE8] border border-[#ECC5BC] px-4 py-3 text-xs sm:text-sm text-[#A53924] flex items-center justify-between gap-3">
              <span>
                <strong>Error:</strong> {globalError}
              </span>
              <button
                type="button"
                onClick={loadInitialData}
                className="px-3 py-1 rounded-lg bg-[#B4432C] text-[#FFF8F6] text-xs font-semibold shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Non-blocking Gemini AI Warning Banner */}
          {summary?.ai_global_warning && (
            <div className="rounded-xl bg-[#FDF3DF] border border-[#E8CE9B] px-4 py-3 text-xs text-[#734A12]">
              <strong>AI Assistant Notice:</strong> {summary.ai_global_warning} (
              {summary.ai_success_count}/{summary.total_leads} leads analyzed by AI; all
              deterministic CRM checks remain active.)
            </div>
          )}

          {/* Overview KPI Cards */}
          {activeTab !== 'activity' && (
            <OverviewCards
              summary={summary}
              rawLeadCount={leads.length}
              hasRunChecks={Boolean(checkResponse)}
            />
          )}

          {/* Tab Views */}
          {activeTab === 'activity' ? (
            <ActivityLogPanel entries={activityLog} loading={initialLoading} />
          ) : (
            <div
              className={`grid gap-6 ${
                activeTab === 'overview' ? 'grid-cols-1 xl:grid-cols-3' : 'grid-cols-1'
              }`}
            >
              <div className={activeTab === 'overview' ? 'xl:col-span-2 space-y-4' : 'space-y-4'}>
                {/* Priority Filter Bar (visible once checks have run) */}
                {checkResponse && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['All', 'High', 'Medium', 'Low'].map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setPriorityFilter(level)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            priorityFilter === level
                              ? 'bg-[#4A5D3F] text-[#FAF7F0]'
                              : 'bg-[#FCF9F2] text-[#5B6053] border border-[#E2D9C8] hover:bg-[#EFE9DC]'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                    <span className="text-xs text-[#6A6D60]">
                      Showing {filteredResults?.length ?? 0} of {checkResponse.results.length} leads
                    </span>
                  </div>
                )}

                <LeadList
                  leads={filteredRawLeads}
                  results={filteredResults}
                  loading={initialLoading}
                  runningChecks={runningChecks}
                  onApproveFollowUp={handleApproveFollowUp}
                  onAcknowledgeDuplicate={handleAcknowledgeDuplicate}
                  busyLeadId={busyLeadId}
                  emptyMessage={
                    activeTab === 'duplicates'
                      ? 'No duplicate leads flagged.'
                      : activeTab === 'followups'
                      ? 'No overdue or missing follow-ups.'
                      : 'No leads match your current filter.'
                  }
                />
              </div>

              {activeTab === 'overview' && (
                <div className="xl:col-span-1">
                  <ActivityLogPanel
                    entries={activityLog}
                    loading={initialLoading}
                    compact
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <AddLeadModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreate={handleCreateLead}
      />
    </div>
  );
}
