import { useCallback, useEffect, useRef, useState } from "react";
import { useDelayRender } from "remotion";

/** How long to wait for a web font face to be registered before assuming a system font. */
const FACE_WAIT_MS = 1500;
const FACE_POLL_MS = 40;

/** The first family in a CSS font-family list, unquoted. */
function primaryFamily(stack: string): string {
  return stack.split(",")[0].trim().replace(/^["']|["']$/g, "");
}

function hasLoadedFace(family: string): boolean {
  let found = false;
  document.fonts.forEach((face) => {
    if (face.family.replace(/^["']|["']$/g, "") === family && face.status === "loaded") found = true;
  });
  return found;
}

/**
 * Holds the render until the text can be measured in the face it will be
 * drawn in, and not a moment before.
 *
 * `document.fonts.load()` is not enough on its own: `@remotion/google-fonts`
 * fetches and loads a face *outside* the font set and only then adds it, so
 * until that moment `load()` resolves at once and measurement falls back to
 * system-ui — which `measureText` then caches. In a headless render that
 * made every word ~9% narrower than the glyphs drawn over it and swallowed
 * the word gaps. So nothing is measured until a loaded face for the primary
 * family is actually in the set, or `waitForFont` (e.g. `waitUntilDone` from
 * `loadFont`) resolves. With neither, after FACE_WAIT_MS it is taken to be a
 * system font, which measures correctly as it is.
 */
export function useFontReady(
  fontFamily: string,
  fontWeight: number,
  waitForFont: (() => Promise<unknown>) | undefined,
): boolean {
  const [ready, setReady] = useState(false);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const pending = useRef<number | null>(null);

  const release = useCallback(() => {
    const handle = pending.current;
    if (handle === null) return;
    pending.current = null;
    continueRender(handle);
  }, [continueRender]);

  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts) {
      setReady(true);
      return undefined;
    }
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    pending.current = delayRender(`font-ready: waiting for ${fontWeight} ${fontFamily}`);
    const family = primaryFamily(fontFamily);

    const settle = () => {
      if (!active) return;
      setReady(true);
      release();
    };
    const waitForFace = (startedAt: number) => {
      if (!active) return;
      if (hasLoadedFace(family) || Date.now() - startedAt >= FACE_WAIT_MS) {
        document.fonts.load(`${fontWeight} 100px ${fontFamily}`).then(settle, settle);
        return;
      }
      timer = setTimeout(() => waitForFace(startedAt), FACE_POLL_MS);
    };

    const explicit = waitForFont ? waitForFont() : Promise.resolve();
    explicit
      .then(() => Promise.all([document.fonts.load(`${fontWeight} 100px ${fontFamily}`), document.fonts.ready]))
      .then(() => (waitForFont ? settle() : waitForFace(Date.now())))
      .catch((error: unknown) => {
        release();
        cancelRender(error instanceof Error ? error : new Error(String(error)));
      });
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      release();
    };
  }, [fontFamily, fontWeight, waitForFont, delayRender, cancelRender, release]);

  return ready;
}
