import { useState, type CSSProperties, type ReactNode } from "react";
import { usePluginData, usePluginAction } from "@paperclipai/plugin-sdk/ui";
import type { PluginPageProps } from "@paperclipai/plugin-sdk/ui";
import { TweetCard } from "../components/tweet-card.js";
import { LeadRow } from "../components/lead-row.js";
import { ScanHistory } from "../components/scan-history.js";
import { ProfileConfigEditor } from "../components/profile-config.js";
import { KeywordsDisplay } from "../components/keywords-display.js";

type Tab = "projects" | "leads" | "feed" | "dms" | "insights" | "search";

const tabDefs: { key: Tab; label: string }[] = [
  { key: "projects", label: "Projects" },
  { key: "leads", label: "Leads" },
  { key: "feed", label: "Feed" },
  { key: "dms", label: "DMs" },
  { key: "insights", label: "Insights" },
  { key: "search", label: "Search" },
];

// -- Theme-aware styles --

const card: CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: "12px",
  padding: "14px",
  background: "var(--card, transparent)",
};

const subtleCard: CSSProperties = {
  border: "1px solid color-mix(in srgb, var(--border) 75%, transparent)",
  borderRadius: "10px",
  padding: "12px",
};

const widgetGrid: CSSProperties = {
  display: "grid",
  gap: "12px",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
};

const widget: CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: "14px",
  padding: "14px",
  display: "grid",
  gap: "6px",
  background: "color-mix(in srgb, var(--card, transparent) 72%, transparent)",
};

const eyebrow: CSSProperties = {
  fontSize: "11px",
  opacity: 0.65,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
};

const muted: CSSProperties = { fontSize: "12px", opacity: 0.72, lineHeight: 1.45 };

const btn: CSSProperties = {
  appearance: "none",
  border: "1px solid var(--border)",
  borderRadius: "999px",
  background: "transparent",
  color: "inherit",
  padding: "6px 14px",
  fontSize: "12px",
  cursor: "pointer",
};

const primaryBtn: CSSProperties = {
  ...btn,
  background: "color-mix(in srgb, #2563eb 18%, transparent)",
  borderColor: "color-mix(in srgb, #2563eb 60%, var(--border))",
  color: "#93c5fd",
};

const ghostBtn: CSSProperties = { ...btn };

const pill: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: "999px",
  border: "1px solid var(--border)",
  padding: "2px 8px",
  fontSize: "11px",
};

const input: CSSProperties = {
  width: "100%",
  border: "1px solid var(--border)",
  borderRadius: "8px",
  padding: "8px 10px",
  background: "transparent",
  color: "inherit",
  fontSize: "12px",
  boxSizing: "border-box",
};

const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" };

const tabBar: CSSProperties = {
  display: "flex",
  gap: "2px",
  borderRadius: "10px",
  border: "1px solid var(--border)",
  padding: "3px",
  background: "color-mix(in srgb, var(--card, transparent) 50%, transparent)",
};

function tabStyle(active: boolean): CSSProperties {
  return {
    padding: "6px 16px",
    borderRadius: "8px",
    fontSize: "12px",
    fontWeight: active ? 600 : 400,
    opacity: active ? 1 : 0.6,
    background: active ? "var(--card, transparent)" : "transparent",
    border: active ? "1px solid var(--border)" : "1px solid transparent",
    cursor: "pointer",
    color: "inherit",
  };
}

function KpiWidget({ eyebrow: label, value, sub }: { eyebrow: string; value: string | number; sub?: string }) {
  return (
    <div style={widget}>
      <div style={eyebrow}>{label}</div>
      <strong style={{ fontSize: "22px" }}>{value}</strong>
      {sub && <div style={muted}>{sub}</div>}
    </div>
  );
}

function Section({ title, tag, action, children }: {
  title: string; tag?: string; action?: ReactNode; children: ReactNode;
}) {
  return (
    <section style={{ ...card, display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
        <div style={row}>
          <strong>{title}</strong>
          {tag && <span style={pill}>{tag}</span>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// --------------- KPI Summary ---------------

function KpiSummary() {
  const { data: projectsData } = usePluginData<{ data: Array<unknown> }>("projects");
  const { data: leadsData } = usePluginData<{ leads: Array<unknown>; total: number }>("leads");
  const { data: feedData } = usePluginData<{ data: Array<unknown> }>("feeds", { limit: 1 });
  const { data: dmsData } = usePluginData<{ data: Array<unknown>; total: number }>("dm-conversations");

  return (
    <div style={widgetGrid}>
      <KpiWidget eyebrow="Projects" value={projectsData?.data?.length ?? 0} />
      <KpiWidget eyebrow="Total Leads" value={leadsData?.total ?? 0} />
      <KpiWidget eyebrow="Tweets Scored" value={feedData?.data?.length ?? 0} />
      <KpiWidget eyebrow="DM Threads" value={dmsData?.total ?? 0} />
    </div>
  );
}

// --------------- Projects Tab ---------------

const gearIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const backIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
  </svg>
);

function ProjectsTab() {
  const { data, loading, error, refresh: refreshProjects } = usePluginData<{
    data: Array<{
      id: string; name: string; handleCount: number;
      active: boolean; bdPriorityThreshold: number | null; speedTier: string | null;
    }>;
  }>("projects");
  const updateProject = usePluginAction("update-project");
  const createProject = usePluginAction("create-project");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  if (loading) return <div style={muted}>Loading projects…</div>;
  if (error) return <div style={{ color: "var(--destructive, #c00)", fontSize: "12px" }}>Error loading projects</div>;

  const projects = data?.data ?? [];

  // Full settings page for a single project
  if (selectedProjectId) {
    return (
      <ProjectSettingsPage
        projectId={selectedProjectId}
        onBack={() => { setSelectedProjectId(null); refreshProjects(); }}
      />
    );
  }

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={row}>
          <strong>{projects.length} project{projects.length !== 1 ? "s" : ""}</strong>
        </div>
        {!creating && <button style={primaryBtn} onClick={() => setCreating(true)}>+ Add Project</button>}
      </div>

      {creating && (
        <div style={{ ...subtleCard, display: "flex", gap: "8px", alignItems: "center" }}>
          <input value={newName} onChange={(e) => setNewName(e.target.value)}
            placeholder="Project name" style={{ ...input, flex: 1 }} />
          <button style={primaryBtn} onClick={async () => {
            if (!newName.trim()) return;
            await createProject({ name: newName.trim() });
            setNewName(""); setCreating(false); refreshProjects();
          }}>Create</button>
          <button style={ghostBtn} onClick={() => { setCreating(false); setNewName(""); }}>Cancel</button>
        </div>
      )}

      {projects.length === 0 && <div style={{ ...muted, textAlign: "center", padding: "24px" }}>No projects yet.</div>}

      {projects.map((p) => (
        <div key={p.id} style={{
          border: "1px solid var(--border)",
          borderRadius: "12px",
          padding: "16px 18px",
          background: "var(--card, transparent)",
          display: "grid",
          gap: "8px",
        }}>
          {/* Row 1: Name + status badge + power toggle */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "15px" }}>{p.name}</strong>
            <div style={{ ...row, gap: "8px" }}>
              <span style={{
                ...pill,
                padding: "3px 12px",
                fontWeight: 700,
                fontSize: "11px",
                background: p.active
                  ? "color-mix(in srgb, #16a34a 30%, transparent)"
                  : "color-mix(in srgb, #dc2626 25%, transparent)",
                borderColor: p.active
                  ? "color-mix(in srgb, #16a34a 60%, var(--border))"
                  : "color-mix(in srgb, #dc2626 50%, var(--border))",
                color: p.active ? "#4ade80" : "#f87171",
              }}>
                {p.active ? "active" : "paused"}
              </span>
              <button
                style={{
                  ...btn,
                  padding: "4px",
                  width: "28px",
                  height: "28px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "50%",
                  color: p.active ? "#4ade80" : "#f87171",
                  borderColor: p.active
                    ? "color-mix(in srgb, #16a34a 40%, var(--border))"
                    : "color-mix(in srgb, #dc2626 40%, var(--border))",
                }}
                title={p.active ? "Pause pipeline" : "Activate pipeline"}
                onClick={async (e) => {
                  e.stopPropagation();
                  await updateProject({ id: p.id, active: !p.active });
                  refreshProjects();
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18.36 6.64a9 9 0 1 1-12.73 0" /><line x1="12" y1="2" x2="12" y2="12" />
                </svg>
              </button>
            </div>
          </div>
          {/* Row 2: Description line */}
          <div style={{ ...muted, display: "flex", alignItems: "center", gap: "6px" }}>
            <span>{p.handleCount} handles</span>
            {p.speedTier && <><span style={{ opacity: 0.3 }}>/</span><span>{p.speedTier}</span></>}
          </div>
          {/* Row 3: Configure button */}
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              style={{
                ...btn,
                padding: "5px 14px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
              }}
              onClick={() => setSelectedProjectId(p.id)}
            >
              {gearIcon}
              <span>Configure</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// --------------- Project Settings Page ---------------

// Inline help docs content
const helpDocs: Record<string, string> = {
  "chrome-profiles": `Each profile is a separate Chrome session logged into a specific X account. Multiple accounts broadens search coverage due to Twitter's personalization.

Setup: Run chrome-setup tool to create profiles with injected cookies, or manually log in. Then assign profiles here, enter X username, and assign keywords.

One profile per project can be marked as "outreach" — its OAuth token is used for replies and DMs. Each keyword should be assigned to exactly one profile.`,

  keywords: `Search terms used to find tweets on X. Each keyword opens a search tab during chrome-open.

Best practices: Use specific terms (e.g., "ai agent framework" not just "ai"). 5-15 per project is ideal. Combine broad + specific for coverage. Review monthly based on lead quality.

Flow: chrome-open → opens tabs → chrome-scrape → extracts tweets → AI scoring → leads. After adding keywords, assign them to Chrome profiles above.`,

  scoring: `AI prompt that evaluates each tweet 1-10 for BD relevance. High scores become leads.

Good prompts: Describe ideal customer, list signals to look for (e.g., "launching an agent"), mention red flags to score low. Keep concise.

Example: "Score tweets from people building AI agents or agent frameworks. 8-10: actively building, might need our platform. 5-7: interested but unclear. 1-4: just news."`,

  advanced: `BD Threshold (default 5): Minimum AI score for a tweet to become a lead. Lower = more leads + noise. Higher = fewer + quality. Recommended: 5-6 broad, 7-8 focused.

TG Group ID: Links project to a Telegram group for notifications. Format: negative number (e.g., -1001234567890). Bot must be a group member. Leave empty for global channel.

Pipeline ON/OFF: When OFF, excludes from hourly fetch, chrome-open, lead detection, outreach. Data is preserved — turning ON resumes.`,
};

function useHelp(helpKey: string) {
  const [open, setOpen] = useState(false);
  const text = helpDocs[helpKey] ?? "";
  const toggle = (e: React.MouseEvent) => { e.stopPropagation(); setOpen(!open); };

  const button = (
    <span
      onClick={toggle}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "16px",
        height: "16px",
        borderRadius: "50%",
        border: "1px solid var(--border)",
        fontSize: "10px",
        fontWeight: 600,
        cursor: "pointer",
        opacity: open ? 1 : 0.5,
        background: open ? "color-mix(in srgb, #2563eb 18%, transparent)" : "transparent",
        color: open ? "#93c5fd" : "inherit",
        flexShrink: 0,
      }}
      title="Toggle help"
    >
      ?
    </span>
  );

  const content = open ? (
    <div
      style={{
        padding: "10px 12px",
        borderRadius: "8px",
        background: "color-mix(in srgb, #2563eb 8%, transparent)",
        border: "1px solid color-mix(in srgb, #2563eb 30%, var(--border))",
        fontSize: "12px",
        opacity: 0.85,
        lineHeight: 1.6,
        whiteSpace: "pre-line",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {text}
    </div>
  ) : null;

  return { button, content };
}

function ProjectSettingsPage({ projectId, onBack }: { projectId: string; onBack: () => void }) {
  const { data, loading, refresh } = usePluginData<{
    data: {
      id: string; name: string; handleCount: number; active: boolean;
      bdPriorityThreshold: number | null; scoringPrompt: string | null;
      triggerKeywords: string | null; outreachChannels: string | null; tgGroupId: string | null;
      chromeProfiles: string | null;
    };
  }>("project-detail", { id: projectId });
  const updateProject = usePluginAction("update-project");
  const [saving, setSaving] = useState(false);
  const [bdThreshold, setBdThreshold] = useState("");
  const [tgGroup, setTgGroup] = useState("");
  const [kwText, setKwText] = useState("");
  const [scoringPrompt, setScoringPrompt] = useState("");
  const [initialized, setInitialized] = useState(false);

  const p = data?.data;

  // Initialize form values once data loads
  if (p && !initialized) {
    let kw: string[] = [];
    try { kw = p.triggerKeywords ? JSON.parse(p.triggerKeywords) : []; } catch { /* skip */ }
    setBdThreshold(String(p.bdPriorityThreshold ?? ""));
    setTgGroup(p.tgGroupId ?? "");
    setKwText(kw.join(", "));
    setScoringPrompt(p.scoringPrompt ?? "");
    setInitialized(true);
  }

  const helpProfiles = useHelp("chrome-profiles");
  const helpKeywords = useHelp("keywords");
  const helpScoring = useHelp("scoring");
  const helpAdvanced = useHelp("advanced");

  if (loading || !p) return <div style={muted}>Loading…</div>;

  let keywords: string[] = [];
  try { keywords = p.triggerKeywords ? JSON.parse(p.triggerKeywords) : []; } catch { /* skip */ }

  async function handleSave() {
    setSaving(true);
    try {
      const parsedKw = kwText.split(",").map((s) => s.trim()).filter(Boolean);
      await updateProject({
        id: projectId,
        bdPriorityThreshold: bdThreshold ? Number(bdThreshold) : null,
        tgGroupId: tgGroup || null,
        triggerKeywords: JSON.stringify(parsedKw),
        scoringPrompt: scoringPrompt || null,
      });
      refresh();
    } catch { /* ignore */ }
    setSaving(false);
  }

  const sectionCard: CSSProperties = {
    ...card, display: "grid", gap: "12px",
  };

  const label: CSSProperties = {
    fontSize: "12px", opacity: 0.72, display: "block", marginBottom: "4px",
  };

  const gridCols2: CSSProperties = {
    display: "grid", gap: "12px",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  };

  return (
    <div style={{ display: "grid", gap: "14px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={row}>
          <button style={{ ...btn, padding: "5px 10px", display: "inline-flex", alignItems: "center" }}
            onClick={onBack}>{backIcon}</button>
          <strong style={{ fontSize: "16px" }}>{p.name}</strong>
          <span style={pill}>{p.handleCount} handles</span>
          <button
            style={{
              ...pill,
              cursor: "pointer",
              background: p.active
                ? "color-mix(in srgb, #16a34a 18%, transparent)"
                : "color-mix(in srgb, #dc2626 18%, transparent)",
              borderColor: p.active
                ? "color-mix(in srgb, #16a34a 60%, var(--border))"
                : "color-mix(in srgb, #dc2626 60%, var(--border))",
              color: p.active ? "#86efac" : "#fca5a5",
              fontWeight: 600,
            }}
            onClick={async () => {
              await updateProject({ id: projectId, active: !p.active });
              refresh();
            }}
          >
            {p.active ? "ON" : "OFF"}
          </button>
          {!p.active && <span style={{ ...muted, fontSize: "11px" }}>Pipeline paused</span>}
        </div>
      </div>

      {/* Chrome Profiles */}
      <ProfileConfigEditor
        key={p.chromeProfiles ?? "empty"}
        projectId={projectId}
        chromeProfilesJson={p.chromeProfiles}
        allKeywords={keywords}
        onSaved={refresh}
        helpButton={helpProfiles.button}
        helpContent={helpProfiles.content}
      />

      {/* Keywords */}
      <section style={sectionCard}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={row}>
            <strong>Keywords</strong>
            <span style={pill}>{keywords.length}</span>
          </div>
          {helpKeywords.button}
        </div>
        {helpKeywords.content}
        <div style={muted}>
          Search terms used to find tweets on X. Each keyword opens a search tab during chrome-open.
        </div>
        <div>
          <span style={label}>Comma-separated search terms</span>
          <textarea value={kwText} onChange={(e) => setKwText(e.target.value)}
            rows={3} placeholder="ai agent, agent framework, agent launch, ..."
            style={{ ...input, resize: "vertical" as const, fontFamily: "inherit" }} />
        </div>
      </section>

      {/* Scoring */}
      <section style={sectionCard}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Scoring</strong>
          {helpScoring.button}
        </div>
        {helpScoring.content}
        <div style={muted}>
          AI prompt used to evaluate tweets. Higher-scoring tweets become leads for outreach.
        </div>
        <div>
          <span style={label}>Custom scoring prompt</span>
          <textarea value={scoringPrompt} onChange={(e) => setScoringPrompt(e.target.value)}
            rows={4} placeholder="Focus on projects building autonomous agents, agent frameworks, or AI tools..."
            style={{ ...input, resize: "vertical" as const, fontFamily: "inherit" }} />
        </div>
      </section>

      {/* Advanced */}
      <section style={sectionCard}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Advanced</strong>
          {helpAdvanced.button}
        </div>
        {helpAdvanced.content}
        <div style={muted}>
          Thresholds and integrations. BD threshold controls minimum score for lead creation.
        </div>
        <div style={gridCols2}>
          <div>
            <span style={label}>BD Priority Threshold</span>
            <input type="number" value={bdThreshold}
              onChange={(e) => setBdThreshold(e.target.value)}
              placeholder="e.g. 5" style={input} />
          </div>
          <div>
            <span style={label}>Telegram Group ID</span>
            <input value={tgGroup} onChange={(e) => setTgGroup(e.target.value)}
              placeholder="e.g. -100123456" style={input} />
          </div>
        </div>
      </section>

      {/* Save */}
      <div style={row}>
        <button
          style={saving ? { ...primaryBtn, opacity: 0.5, cursor: "not-allowed" } : primaryBtn}
          disabled={saving} onClick={handleSave}
        >
          {saving ? "Saving…" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}

// --------------- Leads Tab ---------------

function LeadsTab() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const { data, loading, error, refresh } = usePluginData<{
    leads: Array<{
      id: string; handle: string; status: string; urgency: string | null;
      projectId: string | null; tweetId: string; signalType: string | null;
      createdAt: string | number | null; updatedAt: string | number | null;
      detectedTgHandle: string | null;
    }>; total: number; page: number; totalPages: number;
  }>("leads", statusFilter ? { status: statusFilter } : {});

  const updateLead = usePluginAction("update-lead");
  const handleUpdateStatus = async (id: string, status: string) => {
    await updateLead({ id, status }); refresh();
  };

  const statuses = ["", "new", "reviewing", "contacted", "sent", "tg_detected", "invited", "converted", "skipped", "snoozed", "rejected"];

  if (loading) return <div style={muted}>Loading leads…</div>;
  if (error) return <div style={{ color: "var(--destructive, #c00)", fontSize: "12px" }}>Error loading leads</div>;

  const leads = data?.leads ?? [];

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
        <strong>{data?.total ?? 0} leads</strong>
        <div style={{ ...row, gap: "4px" }}>
          {statuses.map((st) => (
            <button key={st || "__all"} onClick={() => setStatusFilter(st)}
              style={{
                ...btn, padding: "3px 10px", fontSize: "11px",
                opacity: statusFilter === st ? 1 : 0.5,
                background: statusFilter === st
                  ? "color-mix(in srgb, var(--foreground) 10%, transparent)" : "transparent",
                borderColor: statusFilter === st ? "var(--foreground)" : "var(--border)",
              }}>
              {st || "All"}
            </button>
          ))}
        </div>
      </div>

      {leads.length === 0 ? (
        <div style={{ ...muted, textAlign: "center", padding: "24px" }}>
          No leads{statusFilter ? ` with status "${statusFilter}"` : ""}.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr>
                {["Handle", "Status", "Urgency", "Project", "Signal", "Created", "TG", "Actions"].map((h) => (
                  <th key={h} style={{
                    textAlign: "left", padding: "6px 12px", fontSize: "11px",
                    fontWeight: 500, opacity: 0.5,
                    borderBottom: "1px solid var(--border)", whiteSpace: "nowrap",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <LeadRow key={lead.id} lead={lead} onUpdateStatus={handleUpdateStatus} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// --------------- Feed Tab ---------------

function FeedTab() {
  const { data, loading, error } = usePluginData<{
    data: Array<{
      id: string; content: string | null; createdAt: string | number | null;
      aiScore: number | null; aiSummary: string | null;
      username: string | null; displayName: string | null; category: string | null;
    }>; page: number; limit: number;
  }>("feeds", { limit: 30 });

  if (loading) return <div style={muted}>Loading feed…</div>;
  if (error) return <div style={{ color: "var(--destructive, #c00)", fontSize: "12px" }}>Error loading feed</div>;

  const tweets = data?.data ?? [];

  return (
    <div style={{ display: "grid", gap: "8px" }}>
      <strong>{tweets.length} recent tweets</strong>
      {tweets.length === 0 && <div style={{ ...muted, textAlign: "center", padding: "24px" }}>No tweets in feed yet.</div>}
      {tweets.map((t) => <TweetCard key={t.id} tweet={t} />)}
    </div>
  );
}

// --------------- DMs Tab ---------------

function DMsTab() {
  const { data, loading, error } = usePluginData<{
    data: Array<{
      id: string; accountUsername: string; participantUsernames: string | null;
      lastDmAt: string | null; lastDmPreview: string | null;
      detectedTgHandles: string | null; projectId: string | null;
    }>; total: number;
  }>("dm-conversations");

  if (loading) return <div style={muted}>Loading DMs…</div>;
  if (error) return <div style={{ color: "var(--destructive, #c00)", fontSize: "12px" }}>Error loading DMs</div>;

  const convos = data?.data ?? [];

  return (
    <div style={{ display: "grid", gap: "8px" }}>
      <strong>{data?.total ?? 0} conversations</strong>
      {convos.length === 0 && <div style={{ ...muted, textAlign: "center", padding: "24px" }}>No DM conversations synced yet.</div>}
      {convos.map((c) => {
        let participants: string[] = [];
        try { participants = c.participantUsernames ? JSON.parse(c.participantUsernames) : []; } catch { /* skip */ }
        let tgHandles: string[] = [];
        try { tgHandles = c.detectedTgHandles ? JSON.parse(c.detectedTgHandles) : []; } catch { /* skip */ }

        return (
          <div key={c.id} style={subtleCard}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <div style={row}>
                <strong style={{ fontSize: "12px" }}>
                  {participants.length > 0 ? participants.map((p) => `@${p}`).join(", ") : c.accountUsername}
                </strong>
                {tgHandles.map((h) => (
                  <span key={h} style={{
                    ...pill,
                    background: "color-mix(in srgb, #7c3aed 18%, transparent)",
                    borderColor: "color-mix(in srgb, #7c3aed 60%, var(--border))",
                    color: "#c4b5fd",
                  }}>TG: {h}</span>
                ))}
              </div>
              <span style={{ ...muted, whiteSpace: "nowrap" }}>
                {c.lastDmAt ? new Date(c.lastDmAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}
              </span>
            </div>
            {c.lastDmPreview && (
              <div style={{ ...muted, marginTop: "6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {c.lastDmPreview}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// --------------- Insights Tab ---------------

function InsightsTab() {
  return (
    <Section title="Insights" tag="beta">
      <div style={muted}>
        Outreach retrospectives, conversion funnel analysis, and pipeline health metrics will appear here.
      </div>
    </Section>
  );
}

// --------------- Search Tab ---------------

function SearchTab() {
  const { data: chromeData } = usePluginData<{
    data: { lastScan: null };
  }>("chrome-settings");
  const { data: projectsRaw } = usePluginData<{
    data: Array<{ id: string; name: string; triggerKeywords?: string | null }>;
  }>("projects");

  const projects = projectsRaw?.data ?? [];

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <ScanHistory lastScan={chromeData?.data?.lastScan} />
      <div style={card}>
        <div style={muted}>
          Chrome profiles are now configured per-project. Expand a project in the Projects tab to manage profiles and keyword assignments.
        </div>
      </div>
      <KeywordsDisplay projects={projects} />
    </div>
  );
}

// --------------- Main Dashboard ---------------

export function WatchdogDashboard({ context }: PluginPageProps) {
  const [tab, setTab] = useState<Tab>("projects");
  const Content = { projects: ProjectsTab, leads: LeadsTab, feed: FeedTab, dms: DMsTab, insights: InsightsTab, search: SearchTab }[tab];

  return (
    <div style={{ display: "grid", gap: "14px" }}>
      {/* KPI Summary */}
      <KpiSummary />

      {/* Tab bar */}
      <div style={tabBar}>
        {tabDefs.map((t) => (
          <button key={t.key} style={tabStyle(tab === t.key)} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <Content />
    </div>
  );
}
