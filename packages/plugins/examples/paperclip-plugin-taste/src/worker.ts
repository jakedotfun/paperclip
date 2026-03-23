import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";
import type { PaperclipPlugin, ToolResult, PluginContext } from "@paperclipai/plugin-sdk";
import { SKILLS, CATEGORIES } from "./skills-data.js";

const METADATA_KEY = "tasteSkills";

const plugin: PaperclipPlugin = definePlugin({
  async setup(ctx: PluginContext) {
    registerTools(ctx);
  },
});

function registerTools(ctx: PluginContext): void {
  // ── getMyDesignSkills ────────────────────────────────────────
  ctx.tools.register(
    "getMyDesignSkills",
    {
      displayName: "Get My Design Skills",
      description:
        "Returns all taste design skills assigned to the calling agent as formatted markdown.",
      parametersSchema: { type: "object", properties: {} },
    },
    async (_params, runCtx): Promise<ToolResult> => {
      let enabledIds: string[] | null = null;
      try {
        const agent = await ctx.agents.get(runCtx.agentId, runCtx.companyId);
        const meta = agent?.metadata as Record<string, unknown> | null;
        const skillConfig = meta?.[METADATA_KEY] as Record<string, boolean> | undefined;
        if (skillConfig) {
          enabledIds = SKILLS.map((s) => s.id).filter((id) => skillConfig[id] !== false);
        }
      } catch {
        // If we can't read the agent, return all skills
      }

      const activeSkills = enabledIds
        ? SKILLS.filter((s) => enabledIds!.includes(s.id))
        : SKILLS;

      if (activeSkills.length === 0) {
        return {
          content: "No taste design skills are enabled for this agent.",
          data: { count: 0, skills: [] },
        };
      }

      const markdown = activeSkills
        .map((s) => s.content)
        .join("\n\n---\n\n");

      return {
        content: markdown,
        data: {
          count: activeSkills.length,
          skills: activeSkills.map((s) => ({ id: s.id, name: s.name, category: s.category })),
        },
      };
    },
  );

  // ── listDesignSkills ─────────────────────────────────────────
  ctx.tools.register(
    "listDesignSkills",
    {
      displayName: "List Design Skills",
      description:
        "List available taste design skills. Optionally filter by category.",
      parametersSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description: `Filter by category: ${CATEGORIES.join(", ")}`,
          },
        },
      },
    },
    async (params): Promise<ToolResult> => {
      const { category } = params as { category?: string };
      const filtered = category
        ? SKILLS.filter((s) => s.category.toLowerCase() === category.toLowerCase())
        : SKILLS;

      const lines = filtered.map(
        (s) => `- **${s.name}** (${s.category}): ${s.description}`,
      );

      return {
        content:
          `${filtered.length} skill${filtered.length !== 1 ? "s" : ""} available:\n\n` +
          lines.join("\n"),
        data: filtered.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          category: s.category,
        })),
      };
    },
  );

  // ── getDesignSkill ───────────────────────────────────────────
  ctx.tools.register(
    "getDesignSkill",
    {
      displayName: "Get Design Skill",
      description: "Get the full content of a specific taste design skill by ID.",
      parametersSchema: {
        type: "object",
        required: ["id"],
        properties: {
          id: {
            type: "string",
            description:
              "Skill ID (e.g. taste-skill, redesign-skill, soft-skill, output-skill, minimalist-skill)",
          },
        },
      },
    },
    async (params): Promise<ToolResult> => {
      const { id } = params as { id: string };
      const skill = SKILLS.find((s) => s.id === id);
      if (!skill) {
        return {
          error: `Skill "${id}" not found. Available: ${SKILLS.map((s) => s.id).join(", ")}`,
        };
      }
      return {
        content: skill.content,
        data: { id: skill.id, name: skill.name, category: skill.category },
      };
    },
  );
}

export default plugin;
runWorker(plugin, import.meta.url);
