import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{
      source: "/labs/feat-capstone.zip",
      destination: "/courses/first-level-fmri-analysis-feat/lessons/complete-guided-analysis",
      permanent: false,
    }];
  },
};

export default nextConfig;
