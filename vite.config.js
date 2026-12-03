const path = require("node:path");
const react = require("@vitejs/plugin-react");

// The Check module is CommonJS so Node tests can require it directly. For the
// browser build, rewrite the `require`/`module.exports` lines of every
// CommonJS file under src/ into ES module imports/exports. A file counts as
// CommonJS when it has a top-level `module.exports = { ... }`; new modules are
// picked up automatically (test/viteBridge.test.js guards this).
const SRC_DIR = path.join(__dirname, "src");
const COMMONJS_EXPORT_RE = /^module\.exports\s*=/mu;

function isCommonJsSource(fileId, code) {
  // path.relative, not a string prefix: Vite's ids use "/" and, on Windows,
  // may differ from __dirname in drive-letter case.
  const relative = path.relative(SRC_DIR, path.resolve(fileId));
  const insideSrc = relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
  return insideSrc && fileId.endsWith(".js") && COMMONJS_EXPORT_RE.test(code);
}

function commonJsSourceBridge() {
  return {
    name: "apa-coach-commonjs-source-bridge",
    transform(code, id) {
      const fileId = id.split("?")[0];
      if (!isCommonJsSource(fileId, code)) return null;

      return {
        code: code
          .replace(
            /^const (\{[^}]*\}) = require\("(\.[^"]+)"\);$/gmu,
            (_, names, source) => `import ${names} from "${source.endsWith(".js") ? source : `${source}.js`}";`,
          )
          .replace(/\nmodule\.exports = (\{[\s\S]*?\n?\});\s*$/u, "\nexport $1;\n"),
        map: null,
      };
    },
  };
}

module.exports = {
  // Relative asset paths so the build loads from Tauri's custom protocol.
  base: "./",
  // Tauri's devUrl expects this exact port.
  server: { port: 5173, strictPort: true },
  plugins: [
    react(),
    commonJsSourceBridge(),
  ],
};
