import { useEffect, useMemo, useRef, useState } from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import type { Map } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapMarkers } from "@/remotion/primitives/map-markers";
import { MapRoute } from "@/remotion/primitives/map-route";
import {
  createMapInstance,
  createMarkerCollection,
  DEMO_ROUTE,
  getCameraOptions,
  greatCircleLine,
  type LngLat,
} from "@/remotion/lib/map-utils";
import { EASING } from "@/remotion/lib/motion-tokens";
import { fitBlock, inkOn, POSTER, POSTER_FONT, POSTER_TRACKING, PosterFrame, textEm } from "@/remotion/lib/poster";
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type MapFlightProps = {
  from?: LngLat;
  to?: LngLat;
  fromLabel?: string;
  toLabel?: string;
  /** Seen until the tiles load. */
  backgroundColor?: string;
  /** Colour of the route and the destination label. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
};

export const MapFlight: React.FC<MapFlightProps> = ({
  from = DEMO_ROUTE.from,
  to = DEMO_ROUTE.to,
  fromLabel,
  toLabel,
  backgroundColor = POSTER.ink,
  accentColor = POSTER.red,
  fontFamily = POSTER_FONT,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const frame = useCurrentFrame();
  const { delayRender, continueRender } = useDelayRender();
  const { durationInFrames, width, height } = useVideoConfig();
  const [map, setMap] = useState<Map | null>(null);
  const [loadingHandle] = useState(() => delayRender("Loading MapLibre map"));

  const targetRoute = useMemo(() => greatCircleLine(from, to), [from, to]);
  const cameraRoute = useMemo(() => greatCircleLine(from, to), [from, to]);
  const markers = useMemo(
    () =>
      createMarkerCollection([
        { position: from, name: "" },
        { position: to, name: "" },
      ]),
    [from, to],
  );

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const mapInstance = createMapInstance(
      containerRef.current,
      width,
      height,
      { center: from, zoom: 5 },
    );

    mapInstance.on("load", () => {
      mapInstance.once("idle", () => {
        setMap(mapInstance);
        continueRender(loadingHandle);
      });
    });
  }, [continueRender, from, height, loadingHandle, width]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const handle = delayRender("Rendering MapLibre frame");
    const timelineProgress = interpolate(
      frame,
      [0, durationInFrames - 1],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      },
    );
    const travelProgress = interpolate(timelineProgress, [0.2, 0.82], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASING.editorial,
    });
    const cameraAltitudeMeters = interpolate(
      timelineProgress,
      [0, 0.28, 0.74, 1],
      // The cruise altitude has to keep coastline in frame. At 2,200,000 m the
      // mid-Atlantic leg showed nothing but open water — a flat blue plate with
      // a line across it, which reads as a failed render rather than a flight.
      [180000, 4600000, 4600000, 180000],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASING.editorial,
      },
    );
    const cameraLatitudeOffset = interpolate(
      timelineProgress,
      [0, 0.28, 0.74, 1],
      [1.1, 8, 8, 1.1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASING.editorial,
      },
    );

    map.jumpTo(
      getCameraOptions(
        map,
        targetRoute,
        cameraRoute,
        travelProgress,
        cameraAltitudeMeters,
        cameraLatitudeOffset,
      ),
    );

    map.once("idle", () => continueRender(handle));
    map.triggerRepaint();
  }, [
    cameraRoute,
    continueRender,
    delayRender,
    durationInFrames,
    frame,
    map,
    targetRoute,
  ]);

  const timelineProgress = interpolate(
    frame,
    [0, durationInFrames - 1],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  const routeProgress = interpolate(timelineProgress, [0.2, 0.82], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASING.editorial,
  });
  const showLabels = Boolean(fromLabel || toLabel);

  return (
    <AbsoluteFill style={{ backgroundColor }}>
      <div ref={containerRef} style={{ width, height, position: "absolute" }} />
      <MapRoute map={map} route={targetRoute} progress={routeProgress} lineColor={accentColor} glowColor="rgba(0,0,0,0)" />
      <MapMarkers map={map} markers={markers} revealProgress={1} dotColor={POSTER.paper} glowColor="rgba(0,0,0,0)" />
      {showLabels ? (
        <PosterFrame background="transparent" fontFamily={fontFamily} blur={[]}>
          <EndpointLabels fromLabel={fromLabel} toLabel={toLabel} timeline={timelineProgress} accent={accentColor} fontFamily={fontFamily} />
        </PosterFrame>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * Departure on a paper slab at the left foot, destination on an accent slab
 * at the right; each unrolls from its outer edge when the plane is there.
 */
const EndpointLabels: React.FC<{ fromLabel?: string; toLabel?: string; timeline: number; accent: string; fontFamily: string }> = ({ fromLabel, toLabel, timeline, accent, fontFamily }) => {
  const { width: W, height: H } = useVideoConfig();
  const short = Math.min(W, H);
  const pad = short * 0.06;
  const maxWidth = (W - pad * 3) / 2 - short * 0.05;
  const slab = (text: string, at: number, color: string, right: boolean) => {
    const fit = fitBlock({ text, maxWidth, maxHeight: short * 0.18, maxSize: short * 0.075, maxLines: 2, width: (s) => textEm(s, fontFamily) });
    const unroll = enterProgress(timeline, at, 0.12, EASING_SETTLE);
    return (
      <div style={{ position: "absolute", bottom: pad, [right ? "right" : "left"]: pad, padding: `${short * 0.015}px ${short * 0.025}px`, background: color, color: inkOn(color), fontSize: fit.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em`, whiteSpace: "nowrap", textAlign: right ? "right" : "left", clipPath: right ? `inset(0 0 0 ${(1 - unroll) * 100}%)` : `inset(0 ${(1 - unroll) * 100}% 0 0)` }}>
        {fit.lines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ fontFamily, pointerEvents: "none" }}>
      {fromLabel ? slab(fromLabel, 0.02, POSTER.paper, false) : null}
      {toLabel ? slab(toLabel, 0.8, accent, true) : null}
    </AbsoluteFill>
  );
};
