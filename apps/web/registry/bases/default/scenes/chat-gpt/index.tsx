import { loadFont } from "@remotion/google-fonts/Inter";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  AI_TYPING_CPS,
  AI_TYPING_START,
  at30,
  Caret,
  fadeUpAt,
  introBounceIn,
  morphProgressAt,
  replyDotOpacity,
  sendBeatAt,
  stageScale,
  useTypewriter,
} from "@/remotion/lib/ai-composer-utils";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export type ChatGptProps = {
  greeting?: string;
  placeholder?: string;
  prompt?: string;
  accentColor?: string;
  theme?: "light" | "dark";
  speed?: number;
};

type Theme = {
  page: string;
  inputBg: string;
  inputBorder: string;
  fg: string;
  fgMuted: string;
  chipBorder: string;
  chipFg: string;
  sendBg: string;
  sendArrow: string;
  iconColor: string;
};

export const THEMES: Record<"light" | "dark", Theme> = {
  light: {
    page: "#FFFFFF",
    inputBg: "#FFFFFF",
    inputBorder: "#E3E3E3",
    fg: "#0D0D0D",
    fgMuted: "#9B9B9B",
    chipBorder: "#E3E3E3",
    chipFg: "#5D5D5D",
    sendBg: "#0D0D0D",
    sendArrow: "#FFFFFF",
    iconColor: "#5D5D5D",
  },
  dark: {
    page: "#212121",
    inputBg: "#303030",
    inputBorder: "#454545",
    fg: "#ECECEC",
    fgMuted: "#9B9B9B",
    chipBorder: "#454545",
    chipFg: "#C5C5C5",
    sendBg: "#FFFFFF",
    sendArrow: "#0D0D0D",
    iconColor: "#C5C5C5",
  },
};

function PlusIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Add</title>
      <path
        d="M12 5v14M5 12h14"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}

function MicIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Voice input</title>
      <rect
        x={9}
        y={3}
        width={6}
        height={11}
        rx={3}
        stroke={color}
        strokeWidth={1.8}
      />
      <path
        d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M9 21h6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WaveformIcon({ size, color }: { size: number; color: string }) {
  const bars = [
    { x: 4, h: 8 },
    { x: 9, h: 16 },
    { x: 14, h: 12 },
    { x: 19, h: 20 },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Voice</title>
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x - 1}
          y={(24 - bar.h) / 2}
          width={2.4}
          height={bar.h}
          rx={1.2}
          fill={color}
        />
      ))}
    </svg>
  );
}

function ArrowUpIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Send</title>
      <path
        d="M12 19V6M12 6l-6 6M12 6l6 6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ImageIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Create an image</title>
      <rect
        x={3}
        y={4}
        width={18}
        height={16}
        rx={3}
        stroke={color}
        strokeWidth={1.7}
      />
      <circle cx={8.5} cy={9} r={1.6} stroke={color} strokeWidth={1.7} />
      <path
        d="M5 18l5-5 4 4 2-2 3 3"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PencilIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Write or edit</title>
      <path
        d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17v3z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 7l3 3"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GlobeIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <title>Look something up</title>
      <circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.7} />
      <path
        d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SuggestionChip({
  label,
  border,
  color,
  icon,
}: {
  label: string;
  border: string;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 9,
        padding: "12px 20px",
        borderRadius: 22,
        border: `1px solid ${border}`,
        color,
        fontSize: 18,
      }}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
}

export const ChatGpt: React.FC<ChatGptProps> = ({
  greeting = "What's on your mind today?",
  placeholder = "Ask anything",
  prompt = "Make a sunset over the ocean",
  accentColor = "#2F6FED",
  theme = "light",
  speed = 1,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = THEMES[theme];

  // Reference box is cropped to the composer cluster rather than a full 16:9
  // browser window: at a 308px tile the surrounding empty page read as a bug.
  const refW = 1000;
  const refH = 560;
  const scale = stageScale(width, height, refW, refH);
  const fs = frame * speed;

  const tw = useTypewriter(prompt, {
    cps: AI_TYPING_CPS,
    speed,
    startFrame: at30(AI_TYPING_START, fps),
  });
  const morph = morphProgressAt(frame, { fps, speed });
  const send = sendBeatAt(fs, {
    promptLength: prompt.length,
    fps,
    cps: AI_TYPING_CPS,
    startFrame: at30(AI_TYPING_START, fps),
  });
  // Once it is sent the composer is empty again and the prompt lives in the thread.
  const showText = tw.count > 0 && !send.sent;

  const clampBoth = {
    extrapolateLeft: "clamp" as const,
    extrapolateRight: "clamp" as const,
  };
  const intro = introBounceIn(fs, fps);
  const headingFade = fadeUpAt(fs, [at30(4, fps), at30(20, fps)]);
  const pillFade = fadeUpAt(fs, [at30(10, fps), at30(26, fps)]);
  const chipsFade = fadeUpAt(fs, [at30(16, fps), at30(32, fps)]);
  const clearOut = interpolate(
    fs,
    [send.frame - at30(4, fps), send.frame + at30(8, fps)],
    [0, 1],
    clampBoth,
  );

  const pillWidth = 900;
  const pillLeft = (refW - pillWidth) / 2;
  const pillTop = 250;
  const pillHeight = 74;
  const morphSize = 48;

  const chipsOpacity = chipsFade.opacity * (1 - clearOut);
  const chipsShift = chipsFade.translateY + 10 * clearOut;

  return (
    <AbsoluteFill style={{ background: t.page, fontFamily }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: refW,
          height: refH,
          translate: "-50% -50%",
          scale: `${scale}`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 118,
            width: refW,
            textAlign: "center",
            fontSize: 46,
            fontWeight: 700,
            color: t.fg,
            opacity: headingFade.opacity * (1 - clearOut),
            translate: `0 ${headingFade.translateY + intro.translateY * 0.4}px`,
          }}
        >
          {greeting}
        </div>

        {send.bubble > 0 ? (
          <div
            style={{
              position: "absolute",
              left: pillLeft,
              top: 112,
              width: pillWidth,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 18,
              opacity: send.bubble,
              translate: `0 ${(1 - send.bubble) * 22}px`,
            }}
          >
            <div
              style={{
                maxWidth: pillWidth * 0.74,
                padding: "16px 24px",
                borderRadius: 24,
                background: t.inputBg,
                border: `1px solid ${t.inputBorder}`,
                color: t.fg,
                fontSize: 22,
                lineHeight: 1.35,
              }}
            >
              {prompt}
            </div>
            <div
              style={{
                alignSelf: "flex-start",
                display: "flex",
                alignItems: "center",
                gap: 9,
                opacity: send.reply,
              }}
            >
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: "100%",
                    background: t.fgMuted,
                    opacity: replyDotOpacity(fs, dot, fps),
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}

        <div
          style={{
            position: "absolute",
            left: pillLeft,
            top: pillTop,
            width: pillWidth,
            height: pillHeight,
            background: t.inputBg,
            border: `1px solid ${t.inputBorder}`,
            borderRadius: 32,
            boxShadow: "0 8px 30px -14px rgba(13,13,13,0.14)",
            opacity: pillFade.opacity,
            translate: `0 ${pillFade.translateY + intro.translateY * 0.6}px`,
            scale: `${intro.scale * (1 - 0.02 * send.press)}`,
            transformOrigin: "center top",
            display: "flex",
            alignItems: "center",
            paddingLeft: 24,
            paddingRight: 14,
            boxSizing: "border-box",
          }}
        >
          <PlusIcon size={26} color={t.fg} />

          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              marginLeft: 16,
              fontSize: 22,
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            {showText ? (
              <span
                style={{
                  color: t.fg,
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                {tw.text}
                <Caret
                  color={t.fg}
                  blink={!tw.typing}
                  speed={speed}
                  height={26}
                  marginLeft={2}
                />
              </span>
            ) : (
              <span
                style={{
                  color: t.fgMuted,
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <Caret
                  color={t.fg}
                  blink={!tw.typing}
                  speed={speed}
                  height={26}
                />
                <span style={{ marginLeft: 8 }}>{placeholder}</span>
              </span>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MicIcon size={24} color={t.iconColor} />
            </div>

            <div
              style={{
                position: "relative",
                width: morphSize,
                height: morphSize,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "100%",
                  background: accentColor,
                  opacity: 1 - morph,
                  scale: `${1 - 0.1 * morph}`,
                }}
              >
                <WaveformIcon size={24} color="#FFFFFF" />
              </div>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "100%",
                  background: t.sendBg,
                  opacity: morph,
                  scale: `${(0.8 + 0.2 * morph) * (1 - 0.16 * send.press)}`,
                }}
              >
                <ArrowUpIcon size={24} color={t.sendArrow} />
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 0,
            top: pillTop + pillHeight + 26,
            width: refW,
            display: "flex",
            justifyContent: "center",
            gap: 14,
            opacity: chipsOpacity,
            translate: `0 ${chipsShift}px`,
          }}
        >
          <SuggestionChip
            label="Create an image"
            border={t.chipBorder}
            color={t.chipFg}
            icon={<ImageIcon size={20} color={t.chipFg} />}
          />
          <SuggestionChip
            label="Write or edit"
            border={t.chipBorder}
            color={t.chipFg}
            icon={<PencilIcon size={20} color={t.chipFg} />}
          />
          <SuggestionChip
            label="Look something up"
            border={t.chipBorder}
            color={t.chipFg}
            icon={<GlobeIcon size={20} color={t.chipFg} />}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
