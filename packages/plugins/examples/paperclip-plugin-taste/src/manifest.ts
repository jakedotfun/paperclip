import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

const manifest: PaperclipPluginManifestV1 = {
  id: "taste",
  apiVersion: 1,
  version: "0.1.0",
  displayName: "Taste Design Skills",
  description:
    "Premium frontend design skills that teach agents to build modern, high-end UI. Covers layout, typography, colors, spacing, motion, and overall visual quality.",
  author: "Leonxlnx",
  categories: ["automation"],

  capabilities: [
    "agents.read",
    "plugin.state.read",
    "plugin.state.write",
    "agent.tools.register",
  ],

  entrypoints: {
    worker: "./dist/worker.js",
  },

  tools: [
    {
      name: "getMyDesignSkills",
      displayName: "Get My Design Skills",
      description:
        "Returns all taste design skills assigned to the calling agent as formatted markdown.",
      parametersSchema: { type: "object", properties: {} },
    },
    {
      name: "listDesignSkills",
      displayName: "List Design Skills",
      description:
        "List available taste design skills. Optionally filter by category.",
      parametersSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description: "Filter by category: Design, Workflow",
          },
        },
      },
    },
    {
      name: "getDesignSkill",
      displayName: "Get Design Skill",
      description:
        "Get the full content of a specific taste design skill by ID.",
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
  ],
};

export default manifest;
