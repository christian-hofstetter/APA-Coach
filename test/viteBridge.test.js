// The Check module is CommonJS (so Node tests can require it); vite.config.js
// rewrites it into ES modules for the browser build. This guards that bridge:
// every CommonJS module under src/ must come out as an ES module, or the dev
// server and the build break while `npm test` stays green.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const os = require("node:os");

const ROOT = path.join(__dirname, "..");
const viteConfig = require("../vite.config.js");
const bridge = viteConfig.plugins.find((plugin) => plugin?.name === "apa-coach-commonjs-source-bridge");

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return entry.name.endsWith(".js") ? [full] : [];
  });
}

const commonJsModules = sourceFiles(path.join(ROOT, "src"))
  .filter((file) => /^module\.exports\s*=/mu.test(fs.readFileSync(file, "utf8")));

test("the src tree has CommonJS modules to bridge", () => {
  assert.ok(bridge, "vite.config.js has the CommonJS source bridge plugin");
  assert.ok(commonJsModules.some((file) => file.endsWith(path.join("src", "check.js"))));
});

for (const file of commonJsModules) {
  const name = path.relative(ROOT, file);

  test(`the vite bridge turns ${name} into a valid ES module`, () => {
    const result = bridge.transform(fs.readFileSync(file, "utf8"), file);
    assert.ok(result, `${name} is not transformed by the vite bridge`);
    assert.doesNotMatch(result.code, /\brequire\(/u, `${name} still has a require() after the bridge`);
    assert.doesNotMatch(result.code, /\bmodule\.exports\b/u, `${name} still has module.exports after the bridge`);
    assert.match(result.code, /^export \{/mu, `${name} has no ES export after the bridge`);

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "apa-bridge-"));
    const tmp = path.join(dir, "module.mjs");
    fs.writeFileSync(tmp, result.code);
    const syntax = spawnSync(process.execPath, ["--check", tmp], { encoding: "utf8" });
    fs.rmSync(dir, { recursive: true, force: true });
    assert.equal(syntax.status, 0, `${name} is not valid ES module syntax after the bridge:\n${syntax.stderr}`);
  });
}

test("the vite bridge leaves files outside src/ alone", () => {
  const outside = path.join(ROOT, "node_modules", "x", "index.js");
  assert.equal(bridge.transform('const { a } = require("./a");\nmodule.exports = { a };\n', outside), null);
});
