import { unit, run } from "./tools.mjs";
await unit("core");
await run("node_modules/vite/bin/vite.js", "build", "apps/web");
