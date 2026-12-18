import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const files = [
  "server.mjs",
  ...readdirSync("src").filter((f) => f.endsWith(".mjs")).map((f) => `src/${f}`),
  ...readdirSync("scripts").filter((f) => f.endsWith(".mjs")).map((f) => `scripts/${f}`),
  ...readdirSync("test").filter((f) => f.endsWith(".mjs")).map((f) => `test/${f}`),
];

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
