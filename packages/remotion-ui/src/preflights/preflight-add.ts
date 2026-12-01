import fs from "fs-extra";
import path from "node:path";
import { getConfig } from "../utils/get-config.js";
import { RemotionUiError } from "../utils/errors.js";
import { getInstalledRemotionVersion } from "../utils/get-installed-remotion-version.js";

const CONFIG_FILE = "remotion-ui.json";

/** Direct subfolders holding a config, e.g. the folder `init` just created. */
async function findProjectsBelow(cwd: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(cwd, { withFileTypes: true });
    const candidates = entries.filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        entry.name !== "node_modules",
    );
    const found = await Promise.all(
      candidates.map(async (entry) =>
        (await fs.pathExists(path.join(cwd, entry.name, CONFIG_FILE)))
          ? entry.name
          : null,
      ),
    );
    return found.filter((name): name is string => name !== null).sort();
  } catch {
    // Unreadable folder: fall back to the generic message.
    return [];
  }
}

function missingConfigMessage(cwd: string, projects: string[]): string {
  const base = `No ${CONFIG_FILE} found in ${cwd}.`;
  if (projects.length === 1) {
    return `${base} Your project is in ./${projects[0]}: run "cd ${projects[0]}" and try again.`;
  }
  if (projects.length > 1) {
    const list = projects.map((name) => `  cd ${name}`).join("\n");
    return `${base} Found RemotionUI projects in subfolders; cd into one and try again:\n${list}`;
  }
  return `${base} Run "remotion-ui init" to create a new project, or "remotion-ui init --existing" inside an existing Remotion project.`;
}

export async function preflightAdd(cwd: string): Promise<void> {
  const configPath = path.join(cwd, CONFIG_FILE);

  if (!(await fs.pathExists(configPath))) {
    throw new RemotionUiError(
      "CONFIG_NOT_FOUND",
      missingConfigMessage(cwd, await findProjectsBelow(cwd)),
    );
  }

  const config = await getConfig(cwd);
  const pkgPath = path.join(cwd, "package.json");

  if (!(await fs.pathExists(pkgPath))) {
    console.warn("  ⚠ No package.json found. npm dependencies won't be installed.");
    return;
  }

  const remotionVersion = await getInstalledRemotionVersion(cwd);

  if (!remotionVersion) {
    console.warn("  ⚠ remotion is not in package.json dependencies.");
    return;
  }

  const expectedMajor = config.remotion.version;
  const installedMajor = remotionVersion.replace(/[^0-9].*$/, "");

  if (expectedMajor && installedMajor && expectedMajor !== installedMajor) {
    console.warn(
      `  ⚠ Remotion major version mismatch: remotion-ui.json expects v${expectedMajor}, package.json has ${remotionVersion}`,
    );
  }
}
