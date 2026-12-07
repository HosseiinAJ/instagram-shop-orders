import "dotenv/config";

import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const databaseUrl = process.env.DATABASE_URL;
const explicitSafetyFlag = process.env.ALLOW_LOCAL_DATABASE_RESET === "true";
const isDevelopment = process.env.NODE_ENV === "development";

if (!databaseUrl) {
  refuse("DATABASE_URL is required.");
}

const parsedDatabaseUrl = new URL(databaseUrl);
const localHosts = new Set(["127.0.0.1", "::1", "localhost"]);

if (!localHosts.has(parsedDatabaseUrl.hostname)) {
  refuse("DATABASE_URL must point to localhost for db:reset:local.");
}

if (!isDevelopment && !explicitSafetyFlag) {
  refuse(
    "Refusing destructive reset. Set NODE_ENV=development or ALLOW_LOCAL_DATABASE_RESET=true for a local database only.",
  );
}

process.stderr.write(
  `WARNING: db:reset:local will permanently delete all data in local database "${parsedDatabaseUrl.pathname.slice(1)}".\n`,
);

runPrisma(["migrate", "reset", "--force"]);
runPrisma(["db", "seed"]);

function runPrisma(args: string[]) {
  const prismaCli = resolve("node_modules/prisma/build/index.js");
  const result = spawnSync(process.execPath, [prismaCli, ...args], {
    env: process.env,
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function refuse(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}
