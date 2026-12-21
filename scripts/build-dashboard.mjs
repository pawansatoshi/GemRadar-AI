import { cp, mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {Script} from "node:vm";
import { nonBlockingShell, assertNonBlocking } from "../src/dashboard-shell.mjs";

await mkdir("dist", { recursive: true });
const page=await readFile("web/index.html","utf8");
for(const file of ["assets/app.js","owner/owner.js"])new Script(await readFile("web/"+file,"utf8"));
for(const folder of ["assets","owner"])await cp("web/"+folder,"dist/"+folder,{recursive:true});
if(existsSync("web/audit.html"))await cp("web/audit.html","dist/audit.html");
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
