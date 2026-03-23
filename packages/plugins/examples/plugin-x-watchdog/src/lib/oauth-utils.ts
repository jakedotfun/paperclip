import type { PluginContext } from "@paperclipai/plugin-sdk";
import { eq } from "drizzle-orm";
import { STATE_KEYS } from "../constants.js";
import { getDb } from "../db/index.js";
import { projects } from "../db/schema.js";
import type { ProjectChromeProfile } from "./types.js";

export interface OAuthTokenData {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  scope?: string;
  userId?: string;
  username: string;
}

/** Resolve OAuth token from state, validating expiry. */
async function resolveToken(
  ctx: PluginContext,
  username: string,
): Promise<{ accessToken: string; username: string }> {
  const dataRaw = await ctx.state.get(STATE_KEYS.oauthToken(username));
  if (!dataRaw) {
    throw new Error(
      `OAuth token for @${username} not found. Re-authenticate via Settings.`,
    );
  }
  const data: OAuthTokenData =
    typeof dataRaw === "string" ? JSON.parse(dataRaw) : (dataRaw as OAuthTokenData);
  if (data.expiresAt && data.expiresAt < Date.now() / 1000) {
    throw new Error(
      `OAuth token for @${username} expired. Re-authenticate via Settings.`,
    );
  }
  return { accessToken: data.accessToken, username: data.username ?? username };
}

/**
 * Get OAuth token — per-project outreach account if projectId provided,
 * otherwise falls back to first connected account.
 */
export async function getOAuthToken(
  ctx: PluginContext,
  projectId?: string | null,
): Promise<{ accessToken: string; username: string }> {
  // Try per-project outreach account
  if (projectId) {
    const db = getDb();
    const project = db.select().from(projects).where(eq(projects.id, projectId)).get();
    if (project?.chromeProfiles) {
      try {
        const profiles: ProjectChromeProfile[] = JSON.parse(project.chromeProfiles);
        const outreach = profiles.find((p) => p.isOutreachAccount);
        if (outreach) {
          try {
            return await resolveToken(ctx, outreach.xUsername);
          } catch {
            // Fall through to default account
          }
        }
      } catch { /* invalid JSON, fall through */ }
    }
  }

  // Fallback: first connected account
  const accountsRaw = await ctx.state.get(STATE_KEYS.oauthAccounts);
  const accounts: string[] = accountsRaw ? (accountsRaw as string[]) : [];
  if (!accounts.length) throw new Error("No OAuth account connected.");
  return resolveToken(ctx, accounts[0]);
}
