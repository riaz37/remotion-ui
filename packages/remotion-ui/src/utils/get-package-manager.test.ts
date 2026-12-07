import { describe, expect, it } from "vitest";
import { getInstallCommand } from "./get-package-manager.js";

describe("getInstallCommand", () => {
  it("spawns the package manager directly on macOS and Linux", () => {
    expect(getInstallCommand("npm", ["remotion"], "darwin")).toEqual({
      command: "npm",
      args: ["install", "remotion"],
      shell: false,
    });
  });

  // npm, pnpm and yarn are .cmd shims on Windows: spawning them without a
  // shell fails with ENOENT (or EINVAL on patched Node versions).
  it("runs through the shell on Windows", () => {
    const result = getInstallCommand("pnpm", ["remotion"], "win32");
    expect(result.shell).toBe(true);
    expect(result.command).toBe("pnpm");
  });

  it("quotes each argument on Windows so cmd.exe keeps ^ in version ranges", () => {
    expect(getInstallCommand("npm", ["react@^18", "zod"], "win32").args).toEqual([
      '"install"',
      '"react@^18"',
      '"zod"',
    ]);
  });

  it("still rejects unsafe dependency specs", () => {
    expect(() => getInstallCommand("npm", ["a && calc"], "win32")).toThrow(
      /Invalid dependency spec/,
    );
  });
});
