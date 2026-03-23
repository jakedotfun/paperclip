import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

const manifest: PaperclipPluginManifestV1 = {
  id: "superpowers",
  apiVersion: 1,
  version: "0.1.0",
  displayName: "Superpowers Skills",
  description:
    "Browse, assign, and manage development methodology skills from the superpowers library. Agents call getMySkills to load their assigned skills at runtime.",
  author: "obra",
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
      name: "getMySkills",
      displayName: "Get My Skills",
      description:
        "Returns all superpowers skills assigned to the calling agent as formatted markdown.",
      parametersSchema: { type: "object", properties: {} },
    },
    {
      name: "listSkills",
      displayName: "List Skills",
      description:
        "List available superpowers skills. Optionally filter by category.",
      parametersSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description:
              "Filter by category: Process, Implementation, Review, Debugging, Meta",
          },
        },
      },
    },
    {
      name: "getSkill",
      displayName: "Get Skill",
      description:
        "Get the full content of a specific superpowers skill by ID.",
      parametersSchema: {
        type: "object",
        required: ["id"],
        properties: {
          id: {
            type: "string",
            description:
              "Skill ID (e.g. brainstorming, test-driven-development)",
          },
        },
      },
    },
  ],
};

export default manifest;
