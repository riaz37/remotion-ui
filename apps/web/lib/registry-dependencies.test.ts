import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * `remotion-ui add` installs an item's npm `dependencies` plus those of every
 * item in its `registryDependencies` closure. If a file imports a package that
 * nothing in that closure declares, the installed component fails `tsc` and
 * Remotion's bundler with "Cannot find module" in a fresh project.
 */
const WEB = join(__dirname, "..");

type RegistryItem = {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files?: { path: string }[];
};

const registry = JSON.parse(
  readFileSync(join(WEB, "registry.json"), "utf8"),
) as { items: RegistryItem[] };

const byName = new Map(registry.items.map((item) => [item.name, item]));

// Present in every Remotion project created by `init`.
const PROJECT_BASELINE = new Set(["react", "react-dom", "remotion"]);

// Runtime value imports only: `import type` is erased at build time.
const VALUE_IMPORT = /^import\s+(?!type\s)[^;]*?from\s+["']([^"'.][^"']*)["']/gm;

function packageName(specifier: string): string {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function stripVersion(dependency: string): string {
  const at = dependency.lastIndexOf("@");
  return at > 0 ? dependency.slice(0, at) : dependency;
}

function closure(name: string, seen: Set<string> = new Set()): Set<string> {
  const item = byName.get(name);
  if (!item || seen.has(name)) return seen;
  seen.add(name);
  for (const dep of item.registryDependencies ?? []) {
    closure(dep.split("/").pop()!, seen);
  }
  return seen;
}

function undeclaredImports(item: RegistryItem): string[] {
  const names = [...closure(item.name)];
  const items = names.map((name) => byName.get(name)!);
  const declared = new Set(
    items.flatMap((entry) => (entry.dependencies ?? []).map(stripVersion)),
  );
  const missing = new Set<string>();
  for (const file of items.flatMap((entry) => entry.files ?? [])) {
    const path = join(WEB, file.path);
    if (!existsSync(path)) continue;
    const source = readFileSync(path, "utf8");
    for (const match of source.matchAll(VALUE_IMPORT)) {
      if (match[1].startsWith("@/")) continue;
      const pkg = packageName(match[1]);
      if (!PROJECT_BASELINE.has(pkg) && !declared.has(pkg)) missing.add(pkg);
    }
  }
  return [...missing].sort();
}

describe("registry npm dependencies", () => {
  it("declares every package an installed item imports", () => {
    const problems = registry.items
      .map((item) => ({ name: item.name, missing: undeclaredImports(item) }))
      .filter((entry) => entry.missing.length > 0)
      .map((entry) => `${entry.name}: ${entry.missing.join(", ")}`);
    expect(problems).toEqual([]);
  });
});

describe("registry compositions", () => {
  it("are all covered by the no-required-props typecheck", () => {
    const typecheck = readFileSync(
      join(WEB, "lib/registry-compositions.typecheck.ts"),
      "utf8",
    );
    const missing = registry.items
      .filter((item) => "composition" in item)
      .map((item) => item.name)
      .filter((name) => !typecheck.includes(`${JSON.stringify(name)}:`));
    expect(missing).toEqual([]);
  });
});
