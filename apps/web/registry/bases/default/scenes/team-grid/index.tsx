import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type TeamMember = {
  name: string;
  role: string;
  /** Colour of the card. Falls back to `avatarColors`. */
  color?: string;
  /** Letters on the face of the card. Derived from the name when omitted. */
  initials?: string;
};

export type TeamGridProps = {
  members?: TeamMember[];
  /** Heading above the grid. Omit to drop it. */
  title?: string;
  /** Line under the heading. */
  subtitle?: string;
  /** Cards per row in landscape. Portrait uses two. */
  columns?: number;
  /** Second the first card turns up. */
  startAtSeconds?: number;
  /** Seconds between cards, in reading order. */
  staggerSeconds?: number;
  /**
   * Seconds before the cards turn away. Omit to hold, which is right inside a
   * `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Colour of the first card, and every fourth after it. */
  accentColor?: string;
  /** Card colours, used in turn. Replaces `accentColor` and the rest of the palette. */
  avatarColors?: string[];
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_MEMBERS: TeamMember[] = [
  { name: "Ada Okonjo", role: "Founder" },
  { name: "Piotr Nowak", role: "Rendering" },
  { name: "Dai Nakamura", role: "Design systems" },
  { name: "Kit Alvarez", role: "Motion" },
  { name: "Runa Sørensen", role: "Docs" },
  { name: "Sam Rhodes", role: "Infrastructure" },
  { name: "Lea Fontaine", role: "Support" },
  { name: "Noor Haddad", role: "Growth" },
];

/** Seconds one card takes to turn. */
const TURN = 0.55;
/** Pause between the faces being dealt and the names turning up. */
const BEAT = 0.45;

export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? `${words[0][0]}${words[words.length - 1][0]}` : name.slice(0, 2)).toUpperCase();
}

/**
 * How far a card has turned, in degrees. -90 is edge-on before it arrives, 0
 * shows its initials, 180 its name, 270 edge-on as it leaves.
 */
export function cardAngle(dealt: number, named: number, gone: number): number {
  return -90 * (1 - dealt) + 180 * named + 90 * gone;
}

type BodyProps = Required<
  Pick<TeamGridProps, "members" | "columns" | "startAtSeconds" | "staggerSeconds" | "avatarColors" | "fontFamily" | "speed">
> &
  Pick<TeamGridProps, "title" | "subtitle" | "holdSeconds"> & { field: string; ground: string };

const GridBody: React.FC<BodyProps> = ({
  members,
  title,
  subtitle,
  columns,
  startAtSeconds,
  staggerSeconds,
  avatarColors,
  field,
  ground,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const short = Math.min(W, H);
  const count = members.length;
  const cols = Math.max(1, Math.min(count, portrait ? 2 : columns));
  const rows = Math.max(1, Math.ceil(count / cols));
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);

  const pad = short * 0.05;
  const small = short * 0.048;
  const heading = fitBlock({
    text: title ?? "",
    maxWidth: W - pad * 2,
    maxHeight: H * 0.13,
    maxSize: short * 0.13,
    lineHeight: 1,
    width: display,
  });
  const head =
    (title ? heading.lines.length * heading.size : 0) + (subtitle ? small * 1.5 : 0) + (title || subtitle ? pad * 1.4 : 0);
  const gap = short * 0.008;
  const cardW = (W - gap * (cols + 1)) / cols;
  const cardH = (H - head - gap * (rows + 1)) / rows;
  const inner = cardW - pad * 1.2;

  const faces = Math.min(
    ...members.map((member) => {
      const letters = member.initials ?? initialsOf(member.name);
      return Math.min((inner * 0.9) / display(letters), cardH * 0.7);
    }),
  );
  const names = members.map((member) =>
    fitBlock({
      text: member.name,
      maxWidth: inner,
      maxHeight: cardH * 0.46,
      maxSize: short * 0.12,
      lineHeight: 1,
      width: display,
    }),
  );
  // One long name should not shrink every card: each takes its own size, up to a shared cap.
  const cap = Math.min(...names.map((name) => name.size)) * 1.6;
  const nameSize = (i: number) => Math.min(names[i].size, cap);
  const roleSize = (i: number) =>
    Math.min(small, nameSize(i) * 0.6, inner / Math.max(0.01, label(members[i].role)));
  const named = startAtSeconds + count * staggerSeconds + BEAT;
  const shown = enterProgress(t, 0, 0.45, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0.3, 0.3));

  return (
    <AbsoluteFill style={{ background: field, color: inkOn(ground), fontFamily, overflow: "hidden", whiteSpace: "nowrap" }}>
      {title || subtitle ? (
        <div style={{ position: "absolute", left: pad, top: pad * 0.7, clipPath: `inset(0 ${(1 - shown) * 100}% -20% 0)` }}>
          {title ? (
            <div style={{ fontSize: heading.size, fontWeight: 800, lineHeight: 1, letterSpacing: `${POSTER_TRACKING}em` }}>
              {heading.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {subtitle ? (
            <div style={{ marginTop: small * 0.4, fontSize: small, fontWeight: 600, letterSpacing: "-0.025em" }}>
              {subtitle}
            </div>
          ) : null}
        </div>
      ) : null}

      {members.map((member, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const color = member.color ?? avatarColors[(i + row) % avatarColors.length];
        const text = inkOn(color);
        const dealt = enterProgress(t, startAtSeconds + i * staggerSeconds, TURN, EASING_SETTLE);
        const turned = enterProgress(t, named + i * staggerSeconds, TURN, EASING_SETTLE);
        const gone = leaveProgress(t, holdSeconds, i * staggerSeconds * 0.5, TURN * 0.7);
        const angle = cardAngle(dealt, turned, gone);
        if (dealt <= 0 || gone >= 1) return null;
        const face = {
          position: "absolute",
          inset: 0,
          background: color,
          color: text,
          backfaceVisibility: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: `0 ${pad * 0.6}px`,
        } as const;
        return (
          <div
            key={`${member.name}-${i}`}
            style={{
              position: "absolute",
              left: gap + col * (cardW + gap),
              top: head + gap + row * (cardH + gap),
              width: cardW,
              height: cardH,
              transformStyle: "preserve-3d",
              transform: `perspective(${cardW * 3}px) rotateY(${angle}deg)`,
            }}
          >
            <div
              style={{
                ...face,
                alignItems: "center",
                fontSize: faces,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {member.initials ?? initialsOf(member.name)}
            </div>
            <div style={{ ...face, transform: "rotateY(180deg)" }}>
              <div style={{ fontSize: nameSize(i), fontWeight: 800, lineHeight: 1, letterSpacing: `${POSTER_TRACKING}em` }}>
                {names[i].lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
              <div style={{ marginTop: roleSize(i) * 0.4, fontSize: roleSize(i), fontWeight: 600, letterSpacing: "-0.025em" }}>
                {member.role}
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A deal of full-bleed cards. Each turns up showing its initials as large as
 * the card allows, then, once the whole team is on the table, turns over again
 * to its name and role.
 */
export const TeamGrid: React.FC<TeamGridProps> = ({
  members = DEFAULT_MEMBERS,
  title = "The people behind it",
  subtitle = "Eight of us, four timezones.",
  columns = 4,
  startAtSeconds = 0.4,
  staggerSeconds = 0.09,
  avatarColors,
  accentColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[]}
    >
      <GridBody
        {...{ members, title, subtitle, columns, startAtSeconds, staggerSeconds }}
        avatarColors={avatarColors ?? [accentColor, POSTER.teal, POSTER.gold, theme === "dark" ? POSTER.paper : POSTER.ink]}
        {...{ field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
