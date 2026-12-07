import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const dockerContainerName = "instagram-shop-postgres";
const postgresUser = "instagram_shop";
const postgresPassword = "instagram_shop_password";
const prismaCliPath = resolve(process.cwd(), "node_modules/prisma/build/index.js");

export type DisposableDatabase = {
  databaseName: string;
  databaseUrl: string;
};

export function createDisposableDatabase(prefix: string): DisposableDatabase {
  const databaseName = `${prefix}_${Date.now()}_${randomBytes(4).toString("hex")}`
    .replace(/[^a-z0-9_]/gi, "_")
    .toLowerCase();

  runDocker(["exec", dockerContainerName, "createdb", "-U", postgresUser, databaseName]);

  return {
    databaseName,
    databaseUrl: buildDatabaseUrl(databaseName),
  };
}

export function dropDisposableDatabase(databaseName: string) {
  runDocker([
    "exec",
    dockerContainerName,
    "dropdb",
    "-U",
    postgresUser,
    "--if-exists",
    databaseName,
  ]);
}

export function createPrismaClient(databaseUrl: string) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
}

export function runNpmScript(
  script: string,
  databaseUrl: string,
  extraEnv: Record<string, string> = {},
) {
  return spawnSync("npm", ["run", script], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      ...extraEnv,
    },
  });
}

export function runSeed(databaseUrl: string, extraEnv: Record<string, string> = {}) {
  return runNpmScript("db:seed", databaseUrl, extraEnv);
}

export function runResetLocal(databaseUrl: string, extraEnv: Record<string, string> = {}) {
  return runNpmScript("db:reset:local", databaseUrl, extraEnv);
}

export function runMigrateDeploy(databaseUrl: string) {
  return spawnSync(process.execPath, [prismaCliPath, "migrate", "deploy"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
    },
  });
}

export async function runSql(databaseName: string, sql: string) {
  return runDockerWithInput(
    [
      "exec",
      "-i",
      dockerContainerName,
      "psql",
      "-U",
      postgresUser,
      "-d",
      databaseName,
      "-v",
      "ON_ERROR_STOP=1",
      "-q",
      "-f",
      "-",
    ],
    sql,
  );
}

export async function readMigrationSql(migrationFolder: string) {
  return readFile(
    resolve(process.cwd(), "prisma/migrations", migrationFolder, "migration.sql"),
    "utf8",
  );
}

function buildDatabaseUrl(databaseName: string) {
  return `postgresql://${postgresUser}:${postgresPassword}@localhost:5432/${databaseName}?schema=public`;
}

function runDocker(args: string[]) {
  const result = spawnSync("docker", args, {
    cwd: process.cwd(),
    encoding: "utf8",
  });

  if (result.status !== 0) {
    throw new Error(
      `Docker command failed: docker ${args.join(" ")}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    );
  }
}

function runDockerWithInput(args: string[], input: string) {
  const result = spawnSync("docker", args, {
    cwd: process.cwd(),
    encoding: "utf8",
    input,
  });

  if (result.status !== 0) {
    throw new Error(
      `Docker command failed: docker ${args.join(" ")}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    );
  }

  return result;
}
