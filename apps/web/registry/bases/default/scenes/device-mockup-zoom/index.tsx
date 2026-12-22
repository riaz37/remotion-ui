import { loadFont } from "@remotion/google-fonts/Inter";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASING, STAGGER } from "@/remotion/lib/motion-tokens";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

/** The sample screens are product UI, so they keep a UI face. */
const { fontFamily } = loadFont("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

export type DeviceMockupZoomProps = {
  /** Image shown on the screen. Ignored when `children` is given. */
  src?: string;
  title?: string;
  subtitle?: string;
  /** Short line above the title. */
  eyebrow?: string;
  /** Screen content. Defaults to a sample dashboard (or checklist on a phone). */
  children?: React.ReactNode;
  device?: "phone" | "browser" | "laptop";
  backgroundColor?: string;
  /** Eyebrow colour, and the accent in the sample screens. */
  accentColor?: string;
  theme?: "dark" | "light";
  /** Second the camera starts pulling back from the screen. */
  pullAtSeconds?: number;
  /** Seconds before the camera pushes back into the screen. Omit to hold. */
  holdSeconds?: number;
  /** Display face for the title. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const COLORS = {
  screen: "#f6f1e8",
  ink: "#111827",
  muted: "#6b7280",
  line: "rgba(17, 24, 39, 0.12)",
  teal: "#2dd4bf",
  rose: "#f472b6",
} as const;

const clampProgress = (
  frame: number,
  input: [number, number],
  output: [number, number],
) =>
  interpolate(frame, input, output, {
    easing: EASING.enter,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

type MockupContentProps = {
  frame: number;
  accentColor: string;
};

const BrowserDashboard: React.FC<MockupContentProps> = ({
  frame,
  accentColor,
}) => {
  const bars = [0.46, 0.72, 0.58, 0.9, 0.66, 0.82, 0.54];
  const graphProgress = clampProgress(frame, [18, 64], [0, 1]);
  const rowProgress = clampProgress(frame, [28, 70], [0, 1]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: COLORS.screen,
        color: COLORS.ink,
        display: "grid",
        gridTemplateColumns: "22% 1fr",
        fontFamily,
      }}
    >
      <div
        style={{
          borderRight: `1px solid ${COLORS.line}`,
          padding: "5% 6%",
          display: "flex",
          flexDirection: "column",
          gap: "6%",
          background: "#fffaf1",
        }}
      >
        <div
          style={{
            width: "58%",
            height: "5%",
            borderRadius: 999,
            background: accentColor,
          }}
        />
        {["Overview", "Funnels", "Segments", "Exports"].map((item, index) => (
          <div
            key={item}
            style={{
              height: "7%",
              borderRadius: 12,
              padding: "0 10%",
              display: "flex",
              alignItems: "center",
              gap: "9%",
              background:
                index === 0 ? "rgba(232, 184, 109, 0.22)" : "transparent",
              color: index === 0 ? COLORS.ink : COLORS.muted,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 99,
                background: index === 0 ? accentColor : COLORS.line,
              }}
            />
            {item}
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <div
          style={{
            borderRadius: 18,
            padding: "11%",
            background: COLORS.ink,
            color: "#fffaf1",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 11, color: "#d1d5db", fontWeight: 700 }}>
            This week
          </div>
          <div style={{ fontSize: 26, lineHeight: 1, fontWeight: 800 }}>
            42%
          </div>
          <div
            style={{
              height: 6,
              borderRadius: 99,
              background: "rgba(255,255,255,0.18)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${72 * rowProgress}%`,
                height: "100%",
                borderRadius: 99,
                background: COLORS.teal,
              }}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          padding: "4.5%",
          display: "grid",
          gridTemplateRows: "auto 1fr auto",
          gap: "4%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "5%",
          }}
        >
          <div>
            <div style={{ fontSize: 13, color: COLORS.muted, fontWeight: 700 }}>
              Launch console
            </div>
            <div style={{ fontSize: 34, lineHeight: 1.05, fontWeight: 800 }}>
              Campaign health
            </div>
          </div>
          <div
            style={{
              borderRadius: 999,
              padding: "10px 16px",
              background: COLORS.ink,
              color: "#fffaf1",
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            Live
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.35fr 0.75fr",
            gap: "4%",
            minHeight: 0,
          }}
        >
          <div
            style={{
              borderRadius: 26,
              background: "#ffffff",
              border: `1px solid ${COLORS.line}`,
              padding: "5%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 22px 50px rgba(17, 24, 39, 0.08)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "end",
                gap: "3%",
                height: "56%",
              }}
            >
              {bars.map((bar, index) => (
                <div
                  key={index}
                  style={{
                    flex: 1,
                    height: `${Math.max(10, bar * 100 * graphProgress)}%`,
                    borderRadius: "16px 16px 6px 6px",
                    background:
                      index === 3
                        ? accentColor
                        : index === 5
                          ? COLORS.teal
                          : "#d8deea",
                  }}
                />
              ))}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "3%",
              }}
            >
              {[
                ["Reach", "1.8M", COLORS.teal],
                ["CTR", "8.4%", accentColor],
                ["Trial", "+312", COLORS.rose],
              ].map(([label, value, color]) => (
                <div
                  key={label}
                  style={{
                    borderRadius: 18,
                    padding: "12%",
                    background: "#f8fafc",
                    border: `1px solid ${COLORS.line}`,
                  }}
                >
                  <div
                    style={{ fontSize: 11, color: COLORS.muted, fontWeight: 700 }}
                  >
                    {label}
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      fontSize: 24,
                      lineHeight: 1,
                      fontWeight: 800,
                      color,
                    }}
                  >
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateRows: "1fr 1fr",
              gap: "7%",
              minHeight: 0,
            }}
          >
            {[
              ["Audience matched", "84%", COLORS.teal],
              ["Creative ready", "12", accentColor],
            ].map(([label, value, color]) => (
              <div
                key={label}
                style={{
                  borderRadius: 24,
                  padding: "10%",
                  background: "#ffffff",
                  border: `1px solid ${COLORS.line}`,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{ fontSize: 12, color: COLORS.muted, fontWeight: 700 }}
                >
                  {label}
                </div>
                <div style={{ fontSize: 34, lineHeight: 1, fontWeight: 800 }}>
                  {value}
                </div>
                <div
                  style={{
                    height: 7,
                    borderRadius: 99,
                    background: "#e5e7eb",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${(label === "Audience matched" ? 84 : 62) * rowProgress}%`,
                      height: "100%",
                      borderRadius: 99,
                      background: color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "3%",
          }}
        >
          {["North America", "Creator ads", "Paid social"].map((item, index) => (
            <div
              key={item}
              style={{
                borderRadius: 16,
                padding: "12px 14px",
                background: "#ffffff",
                border: `1px solid ${COLORS.line}`,
                color: index === 1 ? COLORS.ink : COLORS.muted,
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const PhoneChecklist: React.FC<MockupContentProps> = ({
  frame,
  accentColor,
}) => {
  const progress = clampProgress(frame, [18, 62], [0, 1]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#fff8ed",
        color: COLORS.ink,
        fontFamily,
        padding: "9% 8%",
        display: "flex",
        flexDirection: "column",
        gap: "5%",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div style={{ fontSize: 10, color: COLORS.muted, fontWeight: 800 }}>
            Launch app
          </div>
          <div style={{ fontSize: 24, lineHeight: 1, fontWeight: 800 }}>
            Today
          </div>
        </div>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 14,
            background: COLORS.ink,
            color: "#fffaf1",
            display: "grid",
            placeItems: "center",
            fontSize: 15,
            fontWeight: 800,
          }}
        >
          3
        </div>
      </div>

      <div
        style={{
          borderRadius: 28,
          padding: "8%",
          background: COLORS.ink,
          color: "#fffaf1",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 12, color: "#d1d5db", fontWeight: 700 }}>
          Active campaign
        </div>
        <div style={{ fontSize: 30, lineHeight: 1, fontWeight: 800 }}>
          91%
        </div>
        <div
          style={{
            height: 8,
            borderRadius: 99,
            background: "rgba(255,255,255,0.16)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${91 * progress}%`,
              height: "100%",
              borderRadius: 99,
              background: accentColor,
            }}
          />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          ["Audience locked", COLORS.teal],
          ["Brief approved", accentColor],
          ["Exports queued", COLORS.rose],
        ].map(([label, color], index) => {
          const itemProgress = clampProgress(
            frame,
            [26 + index * STAGGER.tight, 52 + index * STAGGER.tight],
            [0, 1],
          );
          return (
            <div
              key={label}
              style={{
                borderRadius: 18,
                padding: "13px 14px",
                background: "#ffffff",
                border: `1px solid ${COLORS.line}`,
                display: "flex",
                alignItems: "center",
                gap: 11,
                opacity: itemProgress,
                translate: `${(1 - itemProgress) * 14}px 0px`,
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 99,
                  background: color,
                }}
              />
              <div style={{ fontSize: 13, fontWeight: 800 }}>{label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PULL_FOR = 1.1;
const PUSH_FOR = 0.55;
const SCREEN_ASPECT = { phone: 9 / 19.5, browser: 16 / 10, laptop: 16 / 10 } as const;

/**
 * Camera state, 0 with the screen filling the frame to 1 with the whole
 * device in view. It pulls back from `pullAt` and, with `holdSeconds`, pushes in again.
 */
export function cameraPull(t: number, pullAt: number, holdSeconds?: number): number {
  return enterProgress(t, pullAt, PULL_FOR, EASING_SETTLE) - leaveProgress(t, holdSeconds, 0, PUSH_FOR);
}

type BodyProps = Required<Pick<DeviceMockupZoomProps, "device" | "accentColor" | "pullAtSeconds" | "fontFamily" | "speed">> &
  Pick<DeviceMockupZoomProps, "src" | "title" | "subtitle" | "eyebrow" | "children" | "holdSeconds"> & { field: string };

const DeviceBody: React.FC<BodyProps> = ({ src, title, subtitle, eyebrow, children, device, accentColor, pullAtSeconds, holdSeconds, field, fontFamily: display, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const pad = short * 0.07;
  const hasCopy = Boolean(title || subtitle || eyebrow);
  const em = (s: string) => textEm(s, display);
  const small = (s: string) => textEm(s, display, 600, -0.02);

  // Where the device rests once the camera has pulled back.
  const stage = hasCopy
    ? portrait
      ? { x: pad, y: H * 0.38, w: W - pad * 2, h: H * 0.62 - pad }
      : { x: W * 0.42, y: pad, w: W * 0.58 - pad, h: H - pad * 2 }
    : { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 };
  const aspect = SCREEN_ASPECT[device];
  const bezel = device === "phone" ? 0.045 : device === "browser" ? 0.012 : 0.03;
  const barH = device === "browser" ? 0.06 : 0;
  const baseH = device === "laptop" ? 0.05 : 0;
  // Device outer size relative to its screen width.
  const outer = { w: 1 + bezel * 2, h: 1 / aspect + bezel * 2 + barH + baseH };
  const screenW = Math.min(stage.w / (outer.w * (device === "laptop" ? 1.12 : 1)), stage.h / outer.h);
  const screenH = screenW / aspect;
  const dev = { w: screenW * outer.w, h: screenW * outer.h };
  const devX = stage.x + (stage.w - dev.w) / 2;
  const devY = stage.y + (stage.h - dev.h) / 2;
  const screen = { x: devX + screenW * bezel, y: devY + screenW * (bezel + barH), w: screenW, h: screenH };

  // At 0 the screen fills the frame; at 1 the device sits in its slot.
  const pull = cameraPull(t, pullAtSeconds, holdSeconds);
  const fill = Math.max(W / screen.w, H / screen.h);
  const scale = interpolate(pull, [0, 1], [fill, 1], { output: "perceptual-scale" });
  const cx = screen.x + screen.w / 2;
  const cy = screen.y + screen.h / 2;
  const shift = { x: (W / 2 - cx) * (1 - pull), y: (H / 2 - cy) * (1 - pull) };
  const radius = device === "phone" ? screenW * 0.12 : screenW * 0.012;

  const copyIn = enterProgress(t, pullAtSeconds + PULL_FOR * 0.55, 0.5, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, -0.1, 0.3));
  const copyBox = portrait ? { x: pad, y: pad, w: W - pad * 2, h: H * 0.38 - pad * 1.5 } : { x: pad, y: pad, w: W * 0.42 - pad * 2, h: H - pad * 2 };
  const head = title ? fitBlock({ text: title, maxWidth: copyBox.w, maxHeight: copyBox.h * 0.6, maxSize: short * 0.14, maxLines: 3, width: em }) : undefined;
  const sub = subtitle ? fitBlock({ text: subtitle, maxWidth: copyBox.w, maxHeight: copyBox.h * 0.25, maxSize: short * 0.055, maxLines: 3, lineHeight: 1.2, width: small }) : undefined;
  const eye = eyebrow ? Math.min(short * 0.05, copyBox.w / Math.max(0.01, small(eyebrow))) : 0;

  // The mocks are timed in 30 fps frames with plain interpolation.
  const mockFrame = (frame * 30) / fps;
  const screenContent = children ?? (src ? (
    <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", scale: `${drift(frame, fps, 0.01)}` }} />
  ) : device === "phone" ? (
    <PhoneChecklist frame={mockFrame} accentColor={accentColor} />
  ) : (
    <BrowserDashboard frame={mockFrame} accentColor={accentColor} />
  ));

  return (
    <AbsoluteFill style={{ fontFamily: display, color: ink, whiteSpace: "nowrap" }}>
      {hasCopy ? (
        <div style={{ position: "absolute", left: copyBox.x, top: copyBox.y, width: copyBox.w, height: copyBox.h, display: "flex", flexDirection: "column", justifyContent: portrait ? "flex-end" : "center", gap: short * 0.02, clipPath: `inset(-5% ${(1 - copyIn) * 100}% -5% 0)` }}>
          {eyebrow ? <div style={{ fontSize: eye, fontWeight: 600, letterSpacing: "-0.02em", color: readableOn(field, accentColor, POSTER.red) }}>{eyebrow}</div> : null}
          {head ? (
            <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 0.98, letterSpacing: `${POSTER_TRACKING}em` }}>
              {head.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {sub ? (
            <div style={{ fontSize: sub.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              {sub.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <AbsoluteFill style={{ transformOrigin: `${cx}px ${cy}px`, scale: `${scale}`, translate: `${shift.x}px ${shift.y}px` }}>
        {/* A flat device: a solid body, the screen set into it. */}
        <div style={{ position: "absolute", left: devX, top: devY, width: dev.w, height: dev.h - screenW * baseH, background: POSTER.ink, borderRadius: radius }} />
        {device === "laptop" ? (
          <div style={{ position: "absolute", left: devX - dev.w * 0.06, width: dev.w * 1.12, top: devY + dev.h - screenW * baseH, height: screenW * baseH, background: POSTER.ink, borderRadius: `0 0 ${screenW * 0.02}px ${screenW * 0.02}px` }} />
        ) : null}
        {device === "browser" ? (
          <div style={{ position: "absolute", left: devX + screenW * 0.025, top: devY + screenW * (bezel + barH * 0.5) - screenW * 0.008, display: "flex", gap: screenW * 0.012 }}>
            {[POSTER.red, POSTER.gold, POSTER.teal].map((c) => (
              <div key={c} style={{ width: screenW * 0.016, height: screenW * 0.016, borderRadius: "50%", background: c }} />
            ))}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: screen.x, top: screen.y, width: screen.w, height: screen.h, overflow: "hidden", borderRadius: device === "phone" ? radius * 0.75 : 0, background: COLORS.screen, fontFamily }}>{screenContent}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * A product screen, then the device it lives on. The scene opens with the
 * screen filling the frame; the camera pulls back to set it into a flat
 * laptop, browser or phone, and the title wipes in beside it. With
 * `holdSeconds` the camera pushes back into the screen.
 */
export const DeviceMockupZoom: React.FC<DeviceMockupZoomProps> = ({
  src,
  title,
  subtitle,
  eyebrow,
  children,
  device = "laptop",
  backgroundColor,
  accentColor = POSTER.red,
  theme = "light",
  pullAtSeconds = 0.5,
  holdSeconds,
  fontFamily: display = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={display} speed={speed} blur={[[pullAtSeconds, pullAtSeconds + PULL_FOR * 0.5]]}>
      <DeviceBody {...{ src, title, subtitle, eyebrow, children, device, accentColor, pullAtSeconds, holdSeconds, field, speed }} fontFamily={display} />
    </PosterFrame>
  );
};
