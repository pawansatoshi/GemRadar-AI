import { cp, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { page } from "../src/dashboard.mjs";
import { nonBlockingShell, assertNonBlocking } from "../src/dashboard-shell.mjs";

await mkdir("dist", { recursive: true });
// Third-party scripts/fonts must never gate the page load; assertNonBlocking fails the build if a new blocking resource is added to <head>.
await writeFile("dist/index.html", assertNonBlocking(nonBlockingShell(page)));

if (existsSync("brand-assets")) {
  await mkdir("dist/brand", { recursive: true });
  await cp("brand-assets", "dist/brand", { recursive: true });
  for (const rootFile of ["favicon.ico", "favicon.svg", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png", "og-image.png", "og-image.webp", "manifest.webmanifest"]) {
    if (existsSync(`brand-assets/${rootFile}`)) {
      await cp(`brand-assets/${rootFile}`, `dist/${rootFile}`);
    }
  }
}

for(const file of ["sw.js","privacy.html","snapshot.schema.json"])
  await cp("src/client/"+file,"dist/"+file);
