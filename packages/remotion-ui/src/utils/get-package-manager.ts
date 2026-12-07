import fs from "fs-extra";
import path from "node:path";
import { RemotionUiError } from "./errors.js";

export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";
export type InstallCommand = {
  command: string;
  args: string[];
  /**
   * npm, pnpm, yarn and bun are .cmd shims on Windows, which Node can only
   * start through a shell: without one the spawn fails with ENOENT/EINVAL.
   */
  shell: boolean;
};

export async function detectPackageManager(
  cwd: string,
): Promise<PackageManager> {
  const pkgPath = path.join(cwd, "package.json");

  if (await fs.pathExists(pkgPath)) {
    const pkg = (await fs.readJson(pkgPath)) as {
      packageManager?: string;
    };

    if (pkg.packageManager?.startsWith("pnpm")) return "pnpm";
    if (pkg.packageManager?.startsWith("yarn")) return "yarn";
    if (pkg.packageManager?.startsWith("bun")) return "bun";
  }

  if (await fs.pathExists(path.join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (await fs.pathExists(path.join(cwd, "yarn.lock"))) return "yarn";
  if (await fs.pathExists(path.join(cwd, "bun.lockb"))) return "bun";

  return "npm";
}

export function getInstallCommand(
  pm: PackageManager,
  packages: string[],
  platform: NodeJS.Platform = process.platform,
): InstallCommand {
  const deps = packages.map(validateDependencySpec);
  const args = [pm === "npm" ? "install" : "add", ...deps];

  if (platform !== "win32") {
    return { command: pm, args, shell: false };
  }

  // Specs are validated above and never contain a double quote, so quoting
  // is safe; it stops cmd.exe from reading ^ in ranges as its escape char.
  return { command: pm, args: args.map((arg) => `"${arg}"`), shell: true };
}

function validateDependencySpec(spec: string): string {
  const trimmed = spec.trim();
  const safePackageSpec = /^(?:@[\w.-]+\/)?[\w.-]+(?:@[\w.~^*+-][\w.~^*+-]*)?$/;

  if (trimmed !== spec || !safePackageSpec.test(spec)) {
    throw new RemotionUiError(
      "DEPENDENCY_SPEC_INVALID",
      `Invalid dependency spec: ${spec}`,
    );
  }

  return spec;
}
