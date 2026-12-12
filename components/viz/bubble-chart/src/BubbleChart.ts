// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * BubbleChart — A SpecifyJS component that renders bubble (scatter) charts as SVG.
 *
 * Supports:
 *  - Three-dimensional data encoding (x, y, bubble radius)
 *  - Auto-scaling of bubble sizes within configurable min/max radius
 *  - Grid lines and axes
 *  - Per-datum labels and colors
 *  - Configurable opacity
 *  - ARIA accessibility attributes
 *
 * Zero runtime dependencies — pure SpecifyJS + SVG.
 */

import { createElement } from "specifyjs";
import { useMemo, useCallback } from "specifyjs/hooks";
import { useVizTheme } from "../../theme/src/index";
import {
  scaleValue as logScaleValue,
  generateLogTicks,
} from "../../wrapper/src/log-scale";
import type { ScaleType } from "../../wrapper/src/log-scale";
import {
  createPatternDefs,
  getPatternFill,
} from "../../wrapper/src/colorblind-patterns";

// -- Data types ---------------------------------------------------------------

export interface BubbleDatum {
  x: number;
  y: number;
  r: number;
  label?: string;
  color?: string;
}

// -- Props --------------------------------------------------------------------

export interface BubbleChartProps {
  /** Array of bubble data points */
  data: BubbleDatum[];
  /** SVG width in pixels (default: 600) */
  width?: number;
  /** SVG height in pixels (default: 400) */
  height?: number;
  /** X-axis label */
  xLabel?: string;
  /** Y-axis label */
  yLabel?: string;
  /** Show grid lines (default: true) */
  showGrid?: boolean;
  /** Show axes (default: true) */
  showAxes?: boolean;
  /** Show datum labels (default: false) */
  showLabels?: boolean;
  /** Maximum rendered bubble radius in px (default: 40) */
  maxBubbleRadius?: number;
  /** Minimum rendered bubble radius in px (default: 4) */
  minBubbleRadius?: number;
  /** Default bubble fill color (default: '#3b82f6') */
  defaultColor?: string;
  /** Bubble fill opacity (default: 0.7) */
  opacity?: number;
  /** Chart title */
  title?: string;
  /** Padding around chart area in px (default: 60) */
  padding?: number;
  /** Scale type for X and Y axes. Default: 'linear' */
  scaleType?: ScaleType;
  /** Base for logarithmic scale (default: 10) */
  logBase?: number;
  /** Show colorblind-accessible pattern overlays on bubbles (default: false) */
  colorblindPatterns?: boolean;
}

// -- Helpers ------------------------------------------------------------------

/** Compute a nice round step for grid lines targeting ~5 lines. */
function niceStep(maxVal: number): number {
  if (maxVal <= 0) return 1;
  const rough = maxVal / 5;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / mag;
  if (residual <= 1.5) return mag;
  if (residual <= 3.5) return 2 * mag;
  if (residual <= 7.5) return 5 * mag;
  return 10 * mag;
}

/** Clamp a number within bounds. */
function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/** Check if a number is finite and not NaN. */
function isFiniteNum(n: number): boolean {
  return typeof n === "number" && isFinite(n) && !isNaN(n);
}

// -- Component ----------------------------------------------------------------

export function BubbleChart(props: BubbleChartProps) {
  const theme = useVizTheme();
  const isCrisp = theme.lineCap === "butt";
  const {
    data = [],
    width = 600,
    height = 400,
    xLabel,
    yLabel,
    showGrid = true,
    showAxes = true,
    showLabels = false,
    maxBubbleRadius = 40,
    minBubbleRadius = 4,
    defaultColor = "#3b82f6",
    opacity = 0.7,
    title,
    padding = 60,
    scaleType = "linear" as ScaleType,
    logBase = 10,
    colorblindPatterns = false,
  } = props;

  // Filter out invalid data points
  const validData = useMemo(() => {
    const result: BubbleDatum[] = [];
    for (let i = 0; i < data.length; i++) {
      const d = data[i]!;
      if (isFiniteNum(d.x) && isFiniteNum(d.y) && isFiniteNum(d.r)) {
        result.push(d);
      }
    }
    return result;
  }, [data]);

  // Chart area dimensions
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // Compute data extents
  const extents = useMemo(() => {
    if (validData.length === 0) {
      return { xMin: 0, xMax: 1, yMin: 0, yMax: 1, rMin: 0, rMax: 1 };
    }
    let xMin = Infinity;
    let xMax = -Infinity;
    let yMin = Infinity;
    let yMax = -Infinity;
    let rMin = Infinity;
    let rMax = -Infinity;
    for (const d of validData) {
      if (d.x < xMin) xMin = d.x;
      if (d.x > xMax) xMax = d.x;
      if (d.y < yMin) yMin = d.y;
      if (d.y > yMax) yMax = d.y;
      if (d.r < rMin) rMin = d.r;
      if (d.r > rMax) rMax = d.r;
    }
    // Ensure non-zero ranges
    if (xMin === xMax) {
      xMin -= 1;
      xMax += 1;
    }
    if (yMin === yMax) {
      yMin -= 1;
      yMax += 1;
    }
    if (rMin === rMax) {
      rMin = 0;
      rMax = rMax > 0 ? rMax : 1;
    }
    return { xMin, xMax, yMin, yMax, rMin, rMax };
  }, [validData]);

  // Scale functions
  const scaleX = useCallback(
    (v: number): number => {
      if (scaleType === "log") {
        const logMin = logScaleValue(Math.max(extents.xMin, 1), "log", logBase);
        const logMax = logScaleValue(extents.xMax, "log", logBase);
        const logRange = logMax - logMin;
        const logV = logScaleValue(Math.max(v, 1), "log", logBase);
        if (logRange === 0) return padding;
        return padding + ((logV - logMin) / logRange) * chartWidth;
      }
      const range = extents.xMax - extents.xMin;
      return padding + ((v - extents.xMin) / range) * chartWidth;
    },
    [extents, padding, chartWidth, scaleType, logBase],
  );

  const scaleY = useCallback(
    (v: number): number => {
      if (scaleType === "log") {
        const logMin = logScaleValue(Math.max(extents.yMin, 1), "log", logBase);
        const logMax = logScaleValue(extents.yMax, "log", logBase);
        const logRange = logMax - logMin;
        const logV = logScaleValue(Math.max(v, 1), "log", logBase);
        if (logRange === 0) return padding + chartHeight;
        return (
          padding + chartHeight - ((logV - logMin) / logRange) * chartHeight
        );
      }
      const range = extents.yMax - extents.yMin;
      return padding + chartHeight - ((v - extents.yMin) / range) * chartHeight;
    },
    [extents, padding, chartHeight, scaleType, logBase],
  );

  const scaleR = useCallback(
    (v: number): number => {
      const range = extents.rMax - extents.rMin;
      if (range === 0) return (minBubbleRadius + maxBubbleRadius) / 2;
      const t = (v - extents.rMin) / range;
      return minBubbleRadius + t * (maxBubbleRadius - minBubbleRadius);
    },
    [extents, minBubbleRadius, maxBubbleRadius],
  );

  // Collect unique colors for sphere gradients
  const uniqueBubbleColors = useMemo(() => {
    const set = new Set<string>();
    for (const d of validData) {
      set.add(d.color ?? defaultColor);
    }
    return Array.from(set);
  }, [validData, defaultColor]);

  // ---- Grid lines -----------------------------------------------------------

  const buildGrid = useCallback(() => {
    if (!showGrid) return [];
    const elements: ReturnType<typeof createElement>[] = [];

    // X-axis grid lines
    let xGridValues: number[];
    if (scaleType === "log") {
      xGridValues = generateLogTicks(
        Math.max(extents.xMin, 1),
        extents.xMax,
        logBase,
      );
    } else {
      const xStep = niceStep(extents.xMax - extents.xMin);
      const xStart = Math.ceil(extents.xMin / xStep) * xStep;
      xGridValues = [];
      for (let v = xStart; v <= extents.xMax; v += xStep) {
        xGridValues.push(v);
      }
    }
    for (let vi = 0; vi < xGridValues.length; vi++) {
      const v = xGridValues[vi]!;
      const x = scaleX(v);
      elements.push(
        createElement("line", {
          key: `grid-x-${vi}`,
          x1: String(x),
          y1: String(padding),
          x2: String(x),
          y2: String(padding + chartHeight),
          stroke: "#e5e7eb",
          "stroke-width": String(theme.lineWidth.grid),
          "stroke-dasharray": "4 2",
        }),
      );
      elements.push(
        createElement(
          "text",
          {
            key: `grid-xlabel-${vi}`,
            x: String(x),
            y: String(padding + chartHeight + 16),
            "text-anchor": "middle",
            "font-size": "11",
            "font-family": theme.fontFamily,
            fill: "#6b7280",
          },
          String(Math.round(v * 1000) / 1000),
        ),
      );
    }

    // Y-axis grid lines
    let yGridValues: number[];
    if (scaleType === "log") {
      yGridValues = generateLogTicks(
        Math.max(extents.yMin, 1),
        extents.yMax,
        logBase,
      );
    } else {
      const yStep = niceStep(extents.yMax - extents.yMin);
      const yStart = Math.ceil(extents.yMin / yStep) * yStep;
      yGridValues = [];
      for (let v = yStart; v <= extents.yMax; v += yStep) {
        yGridValues.push(v);
      }
    }
    for (let yi = 0; yi < yGridValues.length; yi++) {
      const v = yGridValues[yi]!;
      const y = scaleY(v);
      elements.push(
        createElement("line", {
          key: `grid-y-${yi}`,
          x1: String(padding),
          y1: String(y),
          x2: String(padding + chartWidth),
          y2: String(y),
          stroke: "#e5e7eb",
          "stroke-width": String(theme.lineWidth.grid),
          "stroke-dasharray": "4 2",
        }),
      );
      elements.push(
        createElement(
          "text",
          {
            key: `grid-ylabel-${yi}`,
            x: String(padding - 6),
            y: String(y + 4),
            "text-anchor": "end",
            "font-size": "11",
            "font-family": theme.fontFamily,
            fill: "#6b7280",
          },
          String(Math.round(v * 1000) / 1000),
        ),
      );
    }

    return elements;
  }, [
    showGrid,
    extents,
    scaleX,
    scaleY,
    padding,
    chartWidth,
    chartHeight,
    scaleType,
    logBase,
  ]);

  // ---- Axes -----------------------------------------------------------------

  const buildAxes = useCallback(() => {
    if (!showAxes) return [];
    const elements: ReturnType<typeof createElement>[] = [];

    // Y axis
    elements.push(
      createElement("line", {
        key: "axis-y",
        x1: String(padding),
        y1: String(padding),
        x2: String(padding),
        y2: String(padding + chartHeight),
        stroke: "#374151",
        "stroke-width": String(theme.lineWidth.axis),
      }),
    );

    // X axis
    elements.push(
      createElement("line", {
        key: "axis-x",
        x1: String(padding),
        y1: String(padding + chartHeight),
        x2: String(padding + chartWidth),
        y2: String(padding + chartHeight),
        stroke: "#374151",
        "stroke-width": String(theme.lineWidth.axis),
      }),
    );

    // X-axis label
    if (xLabel) {
      elements.push(
        createElement(
          "text",
          {
            key: "x-label",
            x: String(padding + chartWidth / 2),
            y: String(padding + chartHeight + 40),
            "text-anchor": "middle",
            "font-size": "13",
            "font-family": theme.fontFamily,
            fill: "#374151",
          },
          xLabel,
        ),
      );
    }

    // Y-axis label (rotated)
    if (yLabel) {
      elements.push(
        createElement(
          "text",
          {
            key: "y-label",
            x: String(padding - 40),
            y: String(padding + chartHeight / 2),
            "text-anchor": "middle",
            "font-size": "13",
            "font-family": theme.fontFamily,
            fill: "#374151",
            transform: `rotate(-90, ${padding - 40}, ${padding + chartHeight / 2})`,
          },
          yLabel,
        ),
      );
    }

    return elements;
  }, [showAxes, padding, chartWidth, chartHeight, xLabel, yLabel]);

  // ---- Bubbles --------------------------------------------------------------

  const buildBubbles = useCallback(() => {
    const elements: ReturnType<typeof createElement>[] = [];

    for (let i = 0; i < validData.length; i++) {
      const d = validData[i]!;
      const cx = scaleX(d.x);
      const cy = scaleY(d.y);
      const r = clamp(scaleR(d.r), minBubbleRadius, maxBubbleRadius);
      const fill = d.color ?? defaultColor;
      const safeColorId = fill.replace(/[^a-zA-Z0-9]/g, "");
      const bubbleFill = isCrisp ? `url(#bb-sphere-${safeColorId})` : fill;

      elements.push(
        createElement("circle", {
          key: `bubble-${i}`,
          cx: String(cx),
          cy: String(cy),
          r: String(r),
          fill: bubbleFill,
          opacity: String(opacity),
          stroke: fill,
          "stroke-width": "1",
          "stroke-opacity": "0.8",
          "aria-label": d.label ?? `Bubble at (${d.x}, ${d.y}) size ${d.r}`,
          role: "img",
        }),
      );

      if (colorblindPatterns) {
        elements.push(
          createElement("circle", {
            key: `bubble-pattern-${i}`,
            cx: String(cx),
            cy: String(cy),
            r: String(r),
            fill: getPatternFill(i),
            "pointer-events": "none",
          }),
        );
      }

      if (showLabels && d.label) {
        elements.push(
          createElement(
            "text",
            {
              key: `label-${i}`,
              x: String(cx),
              y: String(cy - r - 4),
              "text-anchor": "middle",
              "font-size": "10",
              "font-family": theme.fontFamily,
              fill: "#374151",
            },
            d.label,
          ),
        );
      }
    }

    return elements;
  }, [
    validData,
    scaleX,
    scaleY,
    scaleR,
    defaultColor,
    opacity,
    showLabels,
    minBubbleRadius,
    maxBubbleRadius,
  ]);

  // ---- Title ----------------------------------------------------------------

  const buildTitle = useCallback(() => {
    if (!title) return [];
    return [
      createElement(
        "text",
        {
          key: "title",
          x: String(width / 2),
          y: String(padding / 2 + 4),
          "text-anchor": "middle",
          "font-size": "16",
          "font-weight": "bold",
          "font-family": theme.fontFamily,
          fill: "#111827",
        },
        title,
      ),
    ];
  }, [title, width, padding]);

  // ---- Assemble SVG ---------------------------------------------------------

  const gridElements = buildGrid();
  const axesElements = buildAxes();
  const bubbleElements = buildBubbles();
  const titleElements = buildTitle();

  return createElement(
    "svg",
    {
      width: "100%",
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: "xMidYMid meet",
      xmlns: "http://www.w3.org/2000/svg",
      role: "img",
      "aria-label": title ?? "Bubble chart",
      style: { fontFamily: theme.fontFamily },
    },
    ...(isCrisp
      ? [
          createElement(
            "defs",
            { key: "bb-sphere-defs" },
            ...uniqueBubbleColors.map((color) => {
              const safeId = color.replace(/[^a-zA-Z0-9]/g, "");
              return createElement(
                "radialGradient",
                {
                  key: `bb-sphere-${safeId}`,
                  id: `bb-sphere-${safeId}`,
                  cx: "35%",
                  cy: "35%",
                  r: "65%",
                  fx: "30%",
                  fy: "30%",
                },
                createElement("stop", {
                  key: "s0",
                  offset: "0%",
                  "stop-color": "#ffffff",
                  "stop-opacity": "0.6",
                }),
                createElement("stop", {
                  key: "s1",
                  offset: "40%",
                  "stop-color": color,
                  "stop-opacity": "1",
                }),
                createElement("stop", {
                  key: "s2",
                  offset: "100%",
                  "stop-color": "#000000",
                  "stop-opacity": "0.3",
                }),
              );
            }),
          ),
        ]
      : []),
    ...(colorblindPatterns
      ? [createPatternDefs() as ReturnType<typeof createElement>]
      : []),
    ...titleElements,
    ...gridElements,
    ...axesElements,
    ...bubbleElements,
  );
}
