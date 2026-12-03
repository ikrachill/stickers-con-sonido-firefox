const { cp, mkdir, readFile, writeFile } = require("node:fs/promises");
const { resolve, sep } = require("node:path");
const { build } = require("esbuild");

async function main() {
  const browser = process.argv[2];
  if (!["chrome", "firefox"].includes(browser)) throw new Error("Elegí chrome o firefox");
  const source = resolve("extension");
  const output = resolve(process.argv[3] || "dist/" + browser);
  const target = browser === "chrome" ? "chrome148" : "firefox142";
  if (output === source || source.startsWith(output + sep) ||
      output.startsWith(source + sep)) {
    throw new Error("Elegí una carpeta de salida fuera de extension");
  }

  await mkdir(output, { recursive: true });
  for (const name of ["background.js", "registro.html", "registro.js", "icons", "_locales", "src"]) {
    await cp(resolve(source, name), resolve(output, name), { recursive: true });
  }
  const manifest = JSON.parse(await readFile(resolve("manifest." + browser + ".json"), "utf8"));
  if (browser === "chrome") {
    manifest.minimum_chrome_version = "148";
    manifest.message_serialization = "structured_clone";
    manifest.permissions.push("offscreen");
    manifest.content_security_policy = { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" };
    manifest.content_scripts.find(script => script.world === "MAIN").js.unshift("src/panel-bridge.js");
    await cp(resolve(source, "offscreen.html"), resolve(output, "offscreen.html"));
  }
  await writeFile(resolve(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  await build({
    entryPoints: [resolve(source, "src/convert.js")],
    outfile: resolve(output, "src/convert.js"),
    bundle: true,
    platform: "browser",
    external: ["node:module"],
    format: "iife",
    target,
  });
  for (const name of ["LICENSE", "THIRD_PARTY_NOTICES.md"]) {
    await cp(resolve("node_modules/libopus-wasm", name), resolve(output, "libopus-wasm-" + name));
  }
  const aac = await build({
    entryPoints: [resolve(source, "encode-m4a.js")],
    outfile: resolve(output, "src/encode-m4a.bundle.mjs"),
    bundle: true,
    platform: "browser",
    format: "esm",
    target,
    metafile: true,
  });
  if (Object.values(aac.metafile.outputs).some(({ imports }) => imports.length)) {
    throw new Error("El modulo AAC compilado debe incluir todas sus dependencias");
  }
  await cp(resolve("node_modules/@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder.worker.js"),
    resolve(output, "src/aac-worker.js"));
  for (const dependency of ["mediabunny", "@mediabunny/aac-encoder"]) {
    await cp(resolve("node_modules", dependency, "LICENSE"), resolve(output, dependency.split("/").at(-1) + "-LICENSE"));
  }
  await cp(resolve("node_modules/@mediabunny/aac-encoder/licenses"), resolve(output, "aac-encoder-licenses"), { recursive: true });
  console.log(output);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
