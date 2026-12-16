// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * TimeSelector — Select available time slots across multiple days.
 *
 * Renders a scrollable list of day groups with time buttons. Supports
 * single and multi-select, 12h/24h display, and selection callbacks
 * for backend notification.
 */

import { createElement } from "specifyjs";
import { useCallback, useMemo, useId } from "specifyjs/hooks";
import { FormFieldWrapper } from "../../wrapper/src/FormFieldWrapper";
import { useVizTheme } from "../../../viz/theme/src/index";
import { cssVar } from "../../../theme/src/ColorTokens";

export interface TimeSelectorProps {
  /** Available time slots: ISO date keys → arrays of 24h time strings */
  availability: Record<string, string[]>;
  /** Selected value(s) as ISO datetime string(s) */
  value: string | string[];
  /** Selection change handler — emits ISO datetime string(s) */
  onChange: (value: string | string[]) => void;
  /** Called when a time is selected (for backend notification) */
  onSelect?: (datetime: string) => void;
  /** Called when a time is deselected (for backend notification) */
  onDeselect?: (datetime: string) => void;
  /** Enable multi-select mode (default: false) */
  multiple?: boolean;
  /** Time display format (default: "24h") */
  format?: "12h" | "24h";
  /** Disabled state */
  disabled?: boolean;
  /** Label text */
  label?: string;
  /** Help text */
  helpText?: string;
  /** Error message */
  error?: string;
  /** Max height before scrolling (default: "300px") */
  maxHeight?: string;
  /** HTML id */
  id?: string;
}

/** Format a 24h time string for display. */
function formatTime(time: string, format: "12h" | "24h"): string {
  if (format === "24h") return time;
  const [hStr, mStr] = time.split(":");
  let h = parseInt(hStr, 10);
  const m = mStr;
  const ampm = h >= 12 ? "PM" : "AM";
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${m} ${ampm}`;
}

/** Format an ISO date string for display as a day label. */
function formatDateLabel(isoDate: string): string {
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function TimeSelector(props: TimeSelectorProps) {
  const autoId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const inputId = props.id ?? `ts-${autoId}`;
  const {
    availability,
    value,
    onChange,
    onSelect,
    onDeselect,
    multiple = false,
    format = "24h",
    disabled = false,
    label,
    helpText,
    error,
    maxHeight = "300px",
  } = props;

  const theme = useVizTheme();
  const isCrisp = theme.lineCap === "butt";

  // Normalize selected values to a Set for O(1) lookup
  const selectedSet = useMemo(() => {
    if (Array.isArray(value)) return new Set(value);
    return new Set(value ? [value] : []);
  }, [value]);

  // Sort dates chronologically
  const sortedDates = useMemo(
    () => Object.keys(availability).sort(),
    [availability],
  );

  const handleTimeClick = useCallback(
    (datetime: string) => {
      if (disabled) return;

      const isSelected = selectedSet.has(datetime);

      if (multiple) {
        if (isSelected) {
          if (onDeselect) onDeselect(datetime);
          const newValue = (Array.isArray(value) ? value : [value]).filter(
            (v) => v !== datetime,
          );
          onChange(newValue);
        } else {
          if (onSelect) onSelect(datetime);
          const prev = Array.isArray(value) ? value : value ? [value] : [];
          onChange([...prev, datetime]);
        }
      } else {
        // Single select — deselect previous, select new
        const currentValue = Array.isArray(value) ? value[0] : value;
        if (currentValue && currentValue !== datetime && onDeselect) {
          onDeselect(currentValue);
        }
        if (!isSelected) {
          if (onSelect) onSelect(datetime);
        }
        onChange(datetime);
      }
    },
    [disabled, multiple, value, selectedSet, onChange, onSelect, onDeselect],
  );

  // ── Styles ───────────────────────────────────────────────────────

  const containerStyle: Record<string, string> = {
    overflowY: "auto",
    maxHeight,
    border: `1px solid ${cssVar("border")}`,
    borderRadius: "6px",
    padding: "12px",
    backgroundColor: cssVar("surface"),
  };

  const dayLabelStyle: Record<string, string> = {
    fontWeight: "700",
    fontSize: "14px",
    color: cssVar("text"),
    padding: "8px 0 4px 0",
  };

  const separatorStyle: Record<string, string> = {
    borderTop: `1px solid ${cssVar("border")}`,
    marginTop: "12px",
    paddingTop: "8px",
  };

  const timesGridStyle: Record<string, string> = {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    padding: "4px 0",
  };

  const emptyStyle: Record<string, string> = {
    fontStyle: "italic",
    fontSize: "13px",
    color: cssVar("textDisabled"),
    padding: "4px 0",
  };

  function timeButtonStyle(isSelected: boolean): Record<string, string> {
    const base: Record<string, string> = {
      padding: "6px 14px",
      fontSize: "13px",
      borderRadius: "6px",
      border: `1px solid ${isSelected ? cssVar("primary") : cssVar("border")}`,
      backgroundColor: isSelected ? cssVar("primary") : cssVar("surface"),
      color: isSelected ? cssVar("textOnPrimary") : cssVar("text"),
      cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: "inherit",
      lineHeight: "1.4",
      transition: "background-color 0.15s, border-color 0.15s",
      opacity: disabled ? "0.5" : "1",
    };

    if (isCrisp) {
      base.backgroundImage = [
        "linear-gradient(to bottom, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.08) 8%, transparent 92%, rgba(0,0,0,0.12) 100%)",
        "linear-gradient(to right, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.05) 6%, transparent 94%, rgba(0,0,0,0.08) 100%)",
      ].join(", ");
      base.boxShadow =
        "0 1px 3px rgba(0,0,0,0.15), 0 1px 2px rgba(0,0,0,0.1)";
    }

    return base;
  }

  // ── Render ───────────────────────────────────────────────────────

  const dayGroups: ReturnType<typeof createElement>[] = [];

  for (let i = 0; i < sortedDates.length; i++) {
    const date = sortedDates[i];
    const times = [...(availability[date] || [])].sort();
    const isFirst = i === 0;

    // Day header with separator (except first day)
    dayGroups.push(
      createElement(
        "div",
        {
          key: `day-${date}`,
          role: "group",
          "aria-label": formatDateLabel(date),
          style: isFirst ? {} : separatorStyle,
        },
        createElement(
          "div",
          { style: dayLabelStyle },
          formatDateLabel(date),
        ),
        times.length === 0
          ? createElement("div", { style: emptyStyle }, "No available times")
          : createElement(
              "div",
              { style: timesGridStyle },
              ...times.map((time) => {
                const datetime = `${date}T${time}`;
                const isSelected = selectedSet.has(datetime);
                return createElement(
                  "button",
                  {
                    key: datetime,
                    type: "button",
                    style: timeButtonStyle(isSelected),
                    onClick: () => handleTimeClick(datetime),
                    disabled,
                    "aria-label": `${formatDateLabel(date)} ${formatTime(time, format)} (${date} ${time})`,
                    "aria-pressed": isSelected ? "true" : "false",
                  },
                  formatTime(time, format),
                );
              }),
            ),
      ),
    );
  }

  return createElement(
    FormFieldWrapper,
    {
      label,
      helpText,
      error,
      disabled,
      htmlFor: inputId,
    },
    createElement(
      "div",
      { id: inputId, style: containerStyle },
      ...dayGroups,
    ),
  );
}
