import { cp, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { page } from "../src/dashboard.mjs";

await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", page);

if (existsSync("brand-assets")) {
  await mkdir("dist/brand", { recursive: true });
  await cp("brand-assets", "dist/brand", { recursive: true });
  for (const rootFile of ["favicon.ico", "favicon.svg", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png", "og-image.png", "og-image.webp", "manifest.webmanifest", "sw.js"]) {
    if (existsSync(`brand-assets/${rootFile}`)) {
      await cp(`brand-assets/${rootFile}`, `dist/${rootFile}`);
    }
  }
}

