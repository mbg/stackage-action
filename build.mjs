import * as esbuild from "esbuild";
import { globSync } from "glob";

const jsFiles = globSync("lib/*.js");
const context = await esbuild.context({
  entryPoints: jsFiles,
  bundle: true,
  platform: "node",
  outdir: "dist",
});

await context.rebuild();
await context.dispose();
