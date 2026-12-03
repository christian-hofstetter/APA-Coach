const react = require("@vitejs/plugin-react");

// The Check module is CommonJS so Node tests can require it directly. For the
// browser build, rewrite its `require`/`module.exports` lines into ES module
// imports/exports.
const COMMONJS_SOURCES = ["/src/check.js", "/src/checks/checkApaFormatting.js", "/src/checks/splitPastedText.js", "/src/checks/findings.js", "/src/checks/nameTokens.js", "/src/checks/entryLanguage.js", "/src/checks/sentenceCase.js","/src/strings/de.js"];

function commonJsSourceBridge() {
  return {
    name: "apa-coach-commonjs-source-bridge",
    transform(code, id) {
      const fileId = id.split("?")[0];
      if (!COMMONJS_SOURCES.some((source) => fileId.endsWith(source))) return null;

      return {
        code: code
          .replace(
            /^const (\{[^}]*\}) = require\("(\.[^"]+)"\);$/gmu,
            (_, names, path) => `import ${names} from "${path.endsWith(".js") ? path : `${path}.js`}";`,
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
