import "server-only";
import type { Backend } from "./types";

/**
 * Storage backend, chosen with the BACKEND env variable:
 *   BACKEND=local    (default) SQLite file via Drizzle
 *   BACKEND=express  original Express + MongoDB API at BACKEND_URL (/api/v2)
 * Drivers are imported lazily so express mode never opens the SQLite file.
 */
let cached: Promise<Backend> | undefined;

export function backend(): Promise<Backend> {
  cached ??= process.env.BACKEND === "express"
    ? import("./express").then((m) => m.expressBackend)
    : import("./local").then((m) => m.localBackend);
  return cached;
}

export type * from "./types";
