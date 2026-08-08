import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emits a self-contained server bundle with only the dependencies actually
  // used, so the production Docker stage doesn't need the full node_modules.
  output: "standalone",
  // Don't generate AGENTS.md / CLAUDE.md into the repo.
  agentRules: false,
};

export default nextConfig;
