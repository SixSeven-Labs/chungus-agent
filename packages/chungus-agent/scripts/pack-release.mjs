#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const outDir = path.resolve(process.argv[2] ?? path.join(repoRoot, "dist-release"));
const agentDir = path.join(repoRoot, "packages/chungus-agent");
const protoDir = path.join(repoRoot, "packages/protocol");
const agentPkg = JSON.parse(readFileSync(path.join(agentDir, "package.json"), "utf8"));
const protoPkg = JSON.parse(readFileSync(path.join(protoDir, "package.json"), "utf8"));

if (!existsSync(path.join(agentDir, "dist/cli.js")) || !existsSync(path.join(protoDir, "dist/index.js"))) {
  console.error("Build first: npm run build");
  process.exit(1);
}

const stage = mkdtempSync(path.join(tmpdir(), "chungus-release-"));
const pkg = path.join(stage, "package");
const bundledProto = path.join(pkg, "node_modules", protoPkg.name);
const noMaps = (src) => !/\.map$|\.tsbuildinfo$/.test(src);

try {
  cpSync(path.join(agentDir, "dist"), path.join(pkg, "dist"), { recursive: true, filter: noMaps });
  chmodSync(path.join(pkg, "dist/cli.js"), 0o755);
  cpSync(path.join(protoDir, "dist"), path.join(bundledProto, "dist"), { recursive: true, filter: noMaps });
  writeFileSync(path.join(bundledProto, "package.json"), JSON.stringify({
    name: protoPkg.name, version: protoPkg.version, type: "module", main: "dist/index.js", types: "dist/index.d.ts",
  }, null, 2) + "\n");
  writeFileSync(path.join(pkg, "package.json"), JSON.stringify({
    name: agentPkg.name,
    version: agentPkg.version,
    description: agentPkg.description,
    homepage: agentPkg.homepage,
    license: agentPkg.license,
    type: agentPkg.type,
    bin: agentPkg.bin,
    exports: agentPkg.exports,
    engines: agentPkg.engines,
    dependencies: agentPkg.dependencies,
    bundledDependencies: [protoPkg.name],
  }, null, 2) + "\n");
  cpSync(path.join(repoRoot, "README.md"), path.join(pkg, "README.md"));

  mkdirSync(outDir, { recursive: true });
  const versioned = path.join(outDir, `chungus-agent-${agentPkg.version}.tgz`);
  const latest = path.join(outDir, "chungus-agent.tgz");
  execFileSync("tar", ["-czf", versioned, "-C", stage, "package"], { stdio: "inherit" });
  cpSync(versioned, latest);
  console.log(`Packed ${versioned} (${Math.round(statSync(versioned).size / 1024)} KB) + ${latest}`);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
