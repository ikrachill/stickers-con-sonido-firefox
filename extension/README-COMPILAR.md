# Build Stickers with Sound for Firefox

This submission contains version 0.8.2 of the extension, with the ID `ikrachill.stickers@zenbrowser.app`.

1. Extract `codigo-fuente.zip` into a new directory.
2. Open a terminal in the extracted directory containing `package.json`. The build was verified with Node.js 26.13.1 and npm 12.2.3.
3. Install the dependencies and run the Firefox build.

   ```sh
   npm install
   npm run build:firefox
   ```

The build output is written to `dist/firefox/`. Compare the contents of that directory with `extension-firmar.zip`. The generated `dist/firefox/manifest.json` corresponds to `manifest.json` at the root of the ZIP submitted for signing.

The source code is in `extension/`. The `build-extension.cjs` script copies the extension assets, generates the manifest from `manifest.firefox.json`, and uses esbuild to bundle `src/convert.js` and the AAC module. It also copies the AAC worker and its license notices from the installed dependencies. The dependency versions are pinned in `package-lock.json`.
