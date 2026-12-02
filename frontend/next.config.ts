import type { NextConfig } from "next";

const LEGACY_QUIZZES: Record<string, string> = {
  kviz1: "naglasni-sustav",
  kviz2: "govorna-rijec",
  kviz3: "distribucijska-pravila",
  kviz4: "naglasni-inventar",
  kviz5: "naglasci-u-paradigmi",
};

const nextConfig: NextConfig = {
  // Pages read the SQLite database and the session cookie on every request,
  // so classic dynamic rendering is used instead of Cache Components.
  serverExternalPackages: ["better-sqlite3"],
  turbopack: {
    // The repository root has its own lockfile; build from this app's directory.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    globalNotFound: true,
  },
  async rewrites() {
    // The original pages play clips from /api/audio/<name>.wav. With BACKEND=express the clips
    // are served by the Express backend (its public/audio), otherwise from this app's public/audio.
    // Files that exist in public/ always win, since these rewrites run after the filesystem check.
    if (process.env.BACKEND === "express") {
      const api = (process.env.BACKEND_URL ?? "http://127.0.0.1:5000").replace(/\/$/, "");
      return [
        { source: "/api/audio/:file", destination: `${api}/audio/:file` },
        { source: "/audio/:file", destination: `${api}/audio/:file` },
      ];
    }
    return [{ source: "/api/audio/:file", destination: "/audio/:file" }];
  },
  async redirects() {
    return [
      // Keep old links from naglasci.unipu.hr working.
      ...Object.entries(LEGACY_QUIZZES).map(([from, to]) => ({ source: `/${from}`, destination: `/kviz/${to}`, permanent: true })),
      { source: "/prijava", destination: "/login", permanent: true },
      // old admin sign-in page of the original frontend
      { source: "/admin/login", destination: "/login?next=/admin", permanent: true },
      { source: "/kviz", destination: "/kvizovi", permanent: false },
      { source: "/registracija", destination: "/register", permanent: true },
    ];
  },
};

export default nextConfig;
