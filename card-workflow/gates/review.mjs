import { browser } from "./tools.mjs";
await browser("review");
await browser("ship");
await browser("native", true);
await browser("continuity", true);
await browser("approval", true);
await browser("sprint", true);
await browser("p0", true);
