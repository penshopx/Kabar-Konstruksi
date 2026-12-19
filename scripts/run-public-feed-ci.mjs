import { spawnSync } from "node:child_process";

if (process.env.CI !== "true") {
  throw new Error("The isolated public-feed test runner must run in CI.");
}

const requiredEnvironment = [
  "TEST_DATABASE_HOST",
  "TEST_DATABASE_PORT",
  "TEST_DATABASE_NAME",
  "TEST_DATABASE_USER",
];
if (requiredEnvironment.some((key) => !process.env[key]?.trim())) {
  throw new Error(
    "CI is missing isolated PostgreSQL test environment settings.",
  );
}

const host = process.env.TEST_DATABASE_HOST;
const port = process.env.TEST_DATABASE_PORT;
const databaseName = process.env.TEST_DATABASE_NAME;
const username = process.env.TEST_DATABASE_USER;
const portNumber = Number(port);
if (
  host !== "127.0.0.1" ||
  !Number.isInteger(portNumber) ||
  portNumber < 1 ||
  portNumber > 65535 ||
  databaseName !== "kabarkonstruksi_ci" ||
  username !== "kabarkonstruksi_ci"
) {
  throw new Error(
    "CI test database target failed the isolated-database guard.",
  );
}

const testDatabaseUrl = [
  "postgresql:",
  "",
  `${encodeURIComponent(username)}@${host}:${port}`,
  encodeURIComponent(databaseName),
].join("/");

const result = spawnSync(
  "pnpm",
  ["--filter", "@workspace/api-server", "run", "test"],
  {
    env: { ...process.env, TEST_DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  },
);

if (result.error) {
  throw new Error("Could not start the PostgreSQL public-feed test suite.");
}
process.exitCode = result.status ?? 1;
