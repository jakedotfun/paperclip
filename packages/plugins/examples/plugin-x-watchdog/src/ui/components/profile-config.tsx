import { useState, type CSSProperties, type ReactNode } from "react";
import { usePluginData, usePluginAction, usePluginToast } from "@paperclipai/plugin-sdk/ui";

interface ProjectChromeProfile {
  chromeProfile: string;
  xUsername: string;
  keywords: string[];
  isOutreachAccount: boolean;
}

interface ChromeProfileInfo {
  dir: string;
  name: string;
}

const card: CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: "12px",
  padding: "14px",
  background: "var(--card, transparent)",
  display: "grid",
  gap: "12px",
};

const pill: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: "999px",
  border: "1px solid var(--border)",
  padding: "2px 8px",
  fontSize: "11px",
};

const row: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px",
};

const input: CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: "8px",
  padding: "6px 10px",
  background: "transparent",
  color: "inherit",
  fontSize: "12px",
  boxSizing: "border-box",
  minWidth: 0,
};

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

const dangerBtn: CSSProperties = {
  ...btn,
  padding: "3px 9px",
  fontSize: "11px",
  opacity: 0.6,
};

const eyebrow: CSSProperties = {
  fontSize: "11px",
  opacity: 0.65,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
};

const muted: CSSProperties = { fontSize: "12px", opacity: 0.72, lineHeight: 1.45 };

const kwPill: CSSProperties = {
  ...pill,
  cursor: "pointer",
  padding: "2px 6px",
  fontSize: "10px",
};

const kwPillAssigned: CSSProperties = {
  ...kwPill,
  background: "color-mix(in srgb, #2563eb 18%, transparent)",
  borderColor: "color-mix(in srgb, #2563eb 60%, var(--border))",
  color: "#93c5fd",
};

const outreachBadge: CSSProperties = {
  ...pill,
  background: "color-mix(in srgb, #16a34a 18%, transparent)",
  borderColor: "color-mix(in srgb, #16a34a 60%, var(--border))",
  color: "#86efac",
  fontSize: "10px",
  fontWeight: 600,
};

export function ProfileConfigEditor({
  projectId,
  chromeProfilesJson,
  allKeywords,
  onSaved,
  helpButton,
  helpContent,
}: {
  projectId: string;
  chromeProfilesJson: string | null;
  allKeywords: string[];
  onSaved?: () => void;
  helpButton?: ReactNode;
  helpContent?: ReactNode;
}) {
  const { data: chromeData } = usePluginData<{ data: ChromeProfileInfo[] }>("chrome-profiles");
  const updateProject = usePluginAction("update-project");
  const toast = usePluginToast();

  let initialProfiles: ProjectChromeProfile[] = [];
  try {
    initialProfiles = chromeProfilesJson ? JSON.parse(chromeProfilesJson) : [];
  } catch { /* skip */ }

  const [profiles, setProfiles] = useState<ProjectChromeProfile[]>(initialProfiles);
  const [saving, setSaving] = useState(false);

  // Add profile form state
  const [newProfileDir, setNewProfileDir] = useState("");
  const [newUsername, setNewUsername] = useState("");

  const availableChromeProfiles = chromeData?.data ?? [];

  // All keywords currently assigned to any profile
  const assignedKeywords = new Set(profiles.flatMap((p) => p.keywords));
  const unassignedKeywords = allKeywords.filter((k) => !assignedKeywords.has(k));

  function addProfile() {
    if (!newProfileDir || !newUsername.trim()) return;
    setProfiles((prev) => [
      ...prev,
      {
        chromeProfile: newProfileDir,
        xUsername: newUsername.trim().replace(/^@/, ""),
        keywords: [],
        isOutreachAccount: prev.length === 0, // First profile defaults to outreach
      },
    ]);
    setNewProfileDir("");
    setNewUsername("");
  }

  function removeProfile(idx: number) {
    setProfiles((prev) => prev.filter((_, i) => i !== idx));
  }

  function toggleOutreach(idx: number) {
    setProfiles((prev) =>
      prev.map((p, i) => ({
        ...p,
        isOutreachAccount: i === idx ? !p.isOutreachAccount : false,
      }))
    );
  }

  function assignKeyword(profileIdx: number, keyword: string) {
    setProfiles((prev) =>
      prev.map((p, i) =>
        i === profileIdx
          ? { ...p, keywords: [...p.keywords, keyword] }
          : { ...p, keywords: p.keywords.filter((k) => k !== keyword) }
      )
    );
  }

  function unassignKeyword(profileIdx: number, keyword: string) {
    setProfiles((prev) =>
      prev.map((p, i) =>
        i === profileIdx ? { ...p, keywords: p.keywords.filter((k) => k !== keyword) } : p
      )
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      await updateProject({
        id: projectId,
        chromeProfiles: JSON.stringify(profiles),
      });
      toast({ title: "Saved", body: "Chrome profiles updated.", tone: "success" });
      onSaved?.();
    } catch {
      toast({ title: "Error", body: "Failed to save profiles.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  // Find display name for a chrome profile dir
  function profileLabel(dir: string): string {
    const found = availableChromeProfiles.find((p) => p.dir === dir);
    return found ? `${found.name} (${dir})` : dir;
  }

  return (
    <div style={card}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <strong>Chrome Profiles</strong>
          <span style={pill}>{profiles.length}</span>
        </div>
        {helpButton}
      </div>
      {helpContent}

      {/* Existing profiles */}
      {profiles.map((p, idx) => (
        <div
          key={`${p.chromeProfile}_${p.xUsername}`}
          style={{
            border: "1px solid color-mix(in srgb, var(--border) 75%, transparent)",
            borderRadius: "10px",
            padding: "10px",
            display: "grid",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={row}>
              <strong style={{ fontSize: "12px" }}>{profileLabel(p.chromeProfile)}</strong>
              <span style={pill}>@{p.xUsername}</span>
              {p.isOutreachAccount && <span style={outreachBadge}>outreach</span>}
            </div>
            <div style={row}>
              {!p.isOutreachAccount && (
                <button style={{ ...btn, padding: "3px 9px", fontSize: "10px" }} onClick={() => toggleOutreach(idx)}>
                  Set outreach
                </button>
              )}
              <button style={dangerBtn} onClick={() => removeProfile(idx)}>
                x
              </button>
            </div>
          </div>

          {/* Keywords assigned to this profile */}
          <div style={{ ...row, gap: "4px" }}>
            <span style={{ ...eyebrow, marginRight: "4px" }}>Keywords:</span>
            {p.keywords.length === 0 && <span style={muted}>none</span>}
            {p.keywords.map((k) => (
              <span
                key={k}
                style={kwPillAssigned}
                onClick={() => unassignKeyword(idx, k)}
                title="Click to unassign"
              >
                {k} x
              </span>
            ))}
          </div>

          {/* Unassigned keywords to click-assign */}
          {unassignedKeywords.length > 0 && (
            <div style={{ ...row, gap: "4px" }}>
              <span style={{ ...muted, fontSize: "10px", marginRight: "4px" }}>+ assign:</span>
              {unassignedKeywords.map((k) => (
                <span key={k} style={kwPill} onClick={() => assignKeyword(idx, k)} title="Click to assign">
                  {k}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Add profile row */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          alignItems: "center",
          padding: "8px",
          border: "1px dashed color-mix(in srgb, var(--border) 50%, transparent)",
          borderRadius: "10px",
        }}
      >
        <select
          value={newProfileDir}
          onChange={(e) => setNewProfileDir(e.target.value)}
          style={{ ...input, flex: 1 }}
        >
          <option value="">Select Chrome profile…</option>
          {availableChromeProfiles.map((cp) => (
            <option key={cp.dir} value={cp.dir}>
              {cp.name} ({cp.dir})
            </option>
          ))}
        </select>
        <input
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          placeholder="@username"
          style={{ ...input, flex: 0.6 }}
        />
        <button style={primaryBtn} onClick={addProfile}>
          Add
        </button>
      </div>

      {/* Unassigned keywords summary */}
      {profiles.length > 0 && unassignedKeywords.length > 0 && (
        <div style={{ ...row, gap: "4px" }}>
          <span style={{ ...eyebrow, color: "#f59e0b" }}>Unassigned:</span>
          {unassignedKeywords.map((k) => (
            <span key={k} style={{ ...pill, opacity: 0.5 }}>
              {k}
            </span>
          ))}
        </div>
      )}

      {/* Save button */}
      <div style={{ ...row, justifyContent: "flex-end" }}>
        <button style={primaryBtn} onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Profiles"}
        </button>
      </div>
    </div>
  );
}
