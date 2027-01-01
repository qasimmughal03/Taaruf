import { unit, browser } from "./tools.mjs";
await unit("quality");
await browser("quality");
await browser("scan-coverage");
await browser("journey", true);
