import {mkdir,writeFile} from "node:fs/promises";import {page} from "../src/dashboard.mjs";await mkdir("dist",{recursive:true});await writeFile("dist/index.html",page);
