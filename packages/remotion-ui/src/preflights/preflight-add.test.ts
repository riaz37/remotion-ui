import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RemotionUiError } from "../utils/errors.js";
import { preflightAdd } from "./preflight-add.js";

let root: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "rui-preflight-"));
});

afterEach(async () => {
  await fs.remove(root);
});

async function makeProject(dir: string): Promise<void> {
  await fs.outputJson(path.join(root, dir, "remotion-ui.json"), {});
}

async function configError(): Promise<RemotionUiError> {
  const error = await preflightAdd(root).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(RemotionUiError);
  expect((error as RemotionUiError).code).toBe("CONFIG_NOT_FOUND");
  return error as RemotionUiError;
}

describe("preflightAdd without remotion-ui.json", () => {
  it("points to the project folder that init just created", async () => {
    await makeProject("my-video");
    const { message } = await configError();
    expect(message).toContain('cd my-video');
    expect(message).not.toContain('Run "remotion-ui init" first');
  });

  it("lists every project folder when there are several", async () => {
    await makeProject("intro");
    await makeProject("outro");
    const { message } = await configError();
    expect(message).toContain("intro");
    expect(message).toContain("outro");
  });

  it("ignores node_modules and hidden folders", async () => {
    await makeProject("node_modules/pkg");
    await makeProject(".cache");
    await fs.outputJson(path.join(root, "node_modules", "remotion-ui.json"), {});
    await fs.outputJson(path.join(root, ".hidden", "remotion-ui.json"), {});
    const { message } = await configError();
    expect(message).not.toContain("cd ");
    expect(message).toContain("remotion-ui init");
  });

  it("explains both init options when no project is nearby", async () => {
    const { message } = await configError();
    expect(message).toContain("remotion-ui init");
    expect(message).toContain("init --existing");
  });
});
