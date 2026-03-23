/**
 * Tool: chrome-setup
 * Creates Chrome profiles for each X account configured in projects' chromeProfiles.
 */

import type { PluginContext, ToolRunContext, ToolResult } from "@paperclipai/plugin-sdk";
import { getDb } from "../db/index.js";
import { projects } from "../db/schema.js";
import type { AccountMap } from "../lib/chrome/profile-manager.js";
import { setupXProfiles } from "../lib/chrome/profile-setup.js";
import type { ProjectChromeProfile } from "../lib/types.js";

export async function handleChromeSetup(
  ctx: PluginContext,
  params: unknown,
  _runCtx: ToolRunContext,
): Promise<ToolResult> {
  const { sourceProfile } = (params ?? {}) as { sourceProfile?: string };

  // Build account map from all projects' chromeProfiles
  const db = getDb();
  const allProjects = db.select().from(projects).all();
  const accountMap: AccountMap = {};

  for (const project of allProjects) {
    if (!project.chromeProfiles) continue;
    try {
      const profiles: ProjectChromeProfile[] = JSON.parse(project.chromeProfiles);
      for (const p of profiles) {
        accountMap[p.xUsername] = {
          chromeProfile: p.chromeProfile,
          xUsername: p.xUsername,
        };
      }
    } catch { /* invalid JSON, skip */ }
  }

  if (Object.keys(accountMap).length === 0) {
    return {
      content: JSON.stringify({
        ok: false,
        error: "No Chrome profiles configured in any project. Add profiles via project settings.",
      }),
    };
  }

  const logs: string[] = [];
  const result = await setupXProfiles(
    accountMap,
    sourceProfile ?? "Default",
    (msg) => {
      ctx.logger.info(`[chrome-setup] ${msg}`);
      logs.push(msg);
    },
  );

  return {
    content: JSON.stringify({
      ok: result.errors.length === 0,
      profilesCreated: result.profilesCreated,
      accounts: result.accounts,
      errors: result.errors,
      logs,
    }),
  };
}
