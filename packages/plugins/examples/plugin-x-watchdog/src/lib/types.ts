// Shared types for project Chrome profile configuration.

export interface ProjectChromeProfile {
  chromeProfile: string;       // Chrome profile directory, e.g. "Profile 9"
  xUsername: string;            // X account username, e.g. "clawfriend_ai"
  keywords: string[];           // Subset of project.triggerKeywords assigned to this profile
  isOutreachAccount: boolean;   // If true, use this account's OAuth token for replies/DMs
}
