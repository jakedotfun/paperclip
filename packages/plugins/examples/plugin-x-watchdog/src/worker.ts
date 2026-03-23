import {
  definePlugin,
  runWorker,
  type PluginContext,
  type PluginHealthDiagnostics,
  type PluginWebhookInput,
} from "@paperclipai/plugin-sdk";
import { getDb, pushSchema, closeDb } from "./db/index.js";
import { JOB_KEYS, STATE_KEYS } from "./constants.js";
import { handleHourlyFetch } from "./jobs/hourly-fetch.js";
import { handleDmSync } from "./jobs/dm-sync.js";
import { handleProcessOutreach } from "./jobs/process-outreach.js";
import { handleFollowUpCheck } from "./jobs/follow-up-check.js";
import { handleDailyCleanup } from "./jobs/daily-cleanup.js";
import { handleTgGroupSync } from "./jobs/tg-group-sync.js";
import { handleWeeklyRetrospective } from "./jobs/weekly-retrospective.js";
import { registerDataHandlers } from "./data/index.js";
import { registerActionHandlers } from "./actions/index.js";
import { registerToolHandlers } from "./tools/index.js";
import { handleOAuthCallback } from "./actions/oauth-flow.js";
import { eq } from "drizzle-orm";
import { projects } from "./db/schema.js";
import type { ProjectChromeProfile } from "./lib/types.js";

// One-time migration: old chrome-account-map state → per-project chromeProfiles
async function migrateAccountMapToProjects(
  ctx: PluginContext,
  db: ReturnType<typeof getDb>,
) {
  const oldMap = await ctx.state.get(STATE_KEYS.chromeAccountMap);
  if (!oldMap || typeof oldMap !== "object" || Object.keys(oldMap as object).length === 0) return;

  const entries = Object.entries(oldMap as Record<string, { chromeProfile: string; xUsername: string }>);
  let migrated = 0;

  for (const [slug, entry] of entries) {
    const project = db.select().from(projects).where(eq(projects.id, slug)).get();
    if (!project) continue;
    if (project.chromeProfiles) continue; // already migrated

    let keywords: string[] = [];
    try { keywords = project.triggerKeywords ? JSON.parse(project.triggerKeywords) : []; } catch { /* skip */ }

    const profileConfig: ProjectChromeProfile[] = [{
      chromeProfile: entry.chromeProfile,
      xUsername: entry.xUsername,
      keywords,
      isOutreachAccount: true,
    }];

    db.update(projects)
      .set({ chromeProfiles: JSON.stringify(profileConfig) })
      .where(eq(projects.id, slug))
      .run();
    migrated++;
  }

  if (migrated > 0) {
    // Clear old state after successful migration
    await ctx.state.set(STATE_KEYS.chromeAccountMap, null);
    ctx.logger.info(`Migrated ${migrated} projects from account map to chromeProfiles`);
  }
}

// Captured during setup(), used by onWebhook (which has no ctx parameter)
let _ctx: PluginContext | null = null;

export type XWatchdogConfig = {
  xBearerTokenRef?: string;
  openaiApiKeyRef?: string;
  twitterApiIoKeyRef?: string;
  rapidApiKeyRef?: string;
  minimaxApiKeyRef?: string;
  xOAuthClientId?: string;
  xOAuthClientSecretRef?: string;
  notificationThreshold?: number;
  discordNotify?: boolean;
  maxFollowUps?: number;
  followUpWaitHours?: number;
  tgSyncEnabled?: boolean;
  discordChannels?: {
    bdPipeline?: string;
    approvals?: string;
    errors?: string;
  };
};

const plugin = definePlugin({
  async setup(ctx: PluginContext) {
    _ctx = ctx;
    ctx.logger.info("X Watchdog plugin starting...");

    const db = getDb();
    pushSchema(db);
    ctx.logger.info("Database initialized");

    // Register data handlers (read queries for UI)
    registerDataHandlers(ctx);
    ctx.logger.info("Data handlers registered");

    // Register action handlers (write operations from UI/agents)
    registerActionHandlers(ctx);
    ctx.logger.info("Action handlers registered");

    // Register tool handlers (for agents)
    registerToolHandlers(ctx);
    ctx.logger.info("Tool handlers registered");

    // Migrate: old chrome-account-map state → per-project chromeProfiles column
    await migrateAccountMapToProjects(ctx, db);


    // Hourly fetch: scrape tweets, score, detect leads
    ctx.jobs.register(JOB_KEYS.hourlyFetch, async () => {
      ctx.logger.info("[job] hourly-fetch starting");
      await handleHourlyFetch(ctx);
      ctx.logger.info("[job] hourly-fetch complete");
    });

    ctx.jobs.register(JOB_KEYS.dmSync, async () => {
      ctx.logger.info("[job] dm-sync starting");
      await handleDmSync(ctx);
      ctx.logger.info("[job] dm-sync complete");
    });

    ctx.jobs.register(JOB_KEYS.processOutreach, async () => {
      ctx.logger.info("[job] process-outreach starting");
      await handleProcessOutreach(ctx);
      ctx.logger.info("[job] process-outreach complete");
    });

    ctx.jobs.register(JOB_KEYS.followUpCheck, async () => {
      ctx.logger.info("[job] follow-up-check starting");
      await handleFollowUpCheck(ctx);
      ctx.logger.info("[job] follow-up-check complete");
    });

    ctx.jobs.register(JOB_KEYS.tgGroupSync, async () => {
      ctx.logger.info("[job] tg-group-sync starting");
      await handleTgGroupSync(ctx);
      ctx.logger.info("[job] tg-group-sync complete");
    });

    ctx.jobs.register(JOB_KEYS.weeklyRetrospective, async () => {
      ctx.logger.info("[job] weekly-retrospective starting");
      await handleWeeklyRetrospective(ctx);
      ctx.logger.info("[job] weekly-retrospective complete");
    });

    ctx.jobs.register(JOB_KEYS.dailyCleanup, async () => {
      ctx.logger.info("[job] daily-cleanup starting");
      await handleDailyCleanup(ctx);
      ctx.logger.info("[job] daily-cleanup complete");
    });

    ctx.logger.info("X Watchdog plugin ready");
  },

  async onShutdown() {
    closeDb();
  },

  async onHealth(): Promise<PluginHealthDiagnostics> {
    return { status: "ok" };
  },

  async onWebhook(input: PluginWebhookInput): Promise<void> {
    if (input.endpointKey === "oauth-callback") {
      if (!_ctx) {
        console.error("[onWebhook] ctx not yet initialized — ignoring oauth-callback");
        return;
      }
      await handleOAuthCallback(_ctx, input);
    }
  },
});

export default plugin;
runWorker(plugin, import.meta.url);
