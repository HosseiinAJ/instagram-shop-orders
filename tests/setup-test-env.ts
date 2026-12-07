import "dotenv/config";

const sourceDatabaseUrl = process.env.DATABASE_URL?.trim();

if (!sourceDatabaseUrl) {
  throw new Error("DATABASE_URL is required before running integration tests.");
}

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL?.trim() || deriveTestDatabaseUrl(sourceDatabaseUrl);

if (testDatabaseUrl === sourceDatabaseUrl) {
  throw new Error("Tests must run against a separate test database.");
}

process.env.DATABASE_URL = testDatabaseUrl;

function deriveTestDatabaseUrl(databaseUrl: string) {
  const parsed = new URL(databaseUrl);
  const databaseName = parsed.pathname.replace(/^\//, "");

  if (!databaseName) {
    throw new Error("DATABASE_URL must include a database name.");
  }

  parsed.pathname = `/${databaseName.endsWith("_test") ? databaseName : `${databaseName}_test`}`;

  return parsed.toString();
}
