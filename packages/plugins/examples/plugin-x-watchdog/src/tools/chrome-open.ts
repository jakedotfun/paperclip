/**
 * Tool: chrome-open
 * Opens X search tabs in Chrome profiles based on per-project chromeProfiles config.
 * Reads project.chromeProfiles (multi-profile with keyword assignment) instead of global account map.
 */

import type { PluginContext, ToolRunContext, ToolResult } from "@paperclipai/plugin-sdk";
import { getDb } from "../db/index.js";
import { projects } from "../db/schema.js";
import type { AccountMap, ProjectKeywords } from "../lib/chrome/profile-manager.js";
import { searchXOpen } from "../lib/chrome/profile-manager.js";
import type { ProjectChromeProfile } from "../lib/types.js";

export async function handleChromeOpen(
  ctx: PluginContext,
  params: unknown,
  _runCtx: ToolRunContext,
): Promise<ToolResult> {
  const raw = (await ctx.config.get()) as Record<string, unknown> | null;
  const chromeBin = (raw?.chromeBin as string | undefined) ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const cdpPort = (raw?.cdpPort as number | undefined) ?? 9222;

  const db = getDb();
  const allProjects = await db.select().from(projects).all();

  // Build ProjectKeywords[] and AccountMap from per-project chromeProfiles
  const projectKeywords: ProjectKeywords[] = [];
  const accountMap: AccountMap = {};

  for (const project of allProjects) {
    if (!project.active) continue;
    if (!project.chromeProfiles) continue;

    let profiles: ProjectChromeProfile[] = [];
    try { profiles = JSON.parse(project.chromeProfiles); } catch { continue; }
    if (profiles.length === 0) continue;

    for (const profile of profiles) {
      // Register in accountMap for profile copy/launch
      accountMap[`${project.id}_${profile.chromeProfile}`] = {
        chromeProfile: profile.chromeProfile,
        xUsername: profile.xUsername,
      };

      const keywords = profile.keywords ?? [];
      if (keywords.length === 0) continue;

      projectKeywords.push({
        projectId: project.id,
        chromeProfile: profile.chromeProfile,
        xUsername: profile.xUsername,
        keywords,
      });
    }
  }

  if (projectKeywords.length === 0) {
    return {
      content: JSON.stringify({
        ok: false,
        error: "No active projects with Chrome profiles and keywords configured.",
      }),
    };
  }

  const logs: string[] = [];
  const result = await searchXOpen(
    { chromeBin, cdpPort },
    accountMap,
    projectKeywords,
    (msg) => {
      ctx.logger.info(`[chrome-open] ${msg}`);
      logs.push(msg);
    },
  );

  return {
    content: JSON.stringify({
      ok: true,
      tabsOpened: result.tabsOpened,
      profiles: result.profiles,
      keywords: result.keywords,
      errors: result.errors,
      logs,
    }),
  };
}
