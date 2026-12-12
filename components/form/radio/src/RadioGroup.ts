// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * RadioGroup — Radio button group component.
 *
 * Wraps individual radio buttons with support for horizontal/vertical layout,
 * keyboard navigation, and error states.
 */

import { createElement } from "specifyjs";
import { useCallback, useId } from "specifyjs/hooks";
import { FormFieldWrapper } from "../../wrapper/src/FormFieldWrapper";
import { useVizTheme } from "../../../viz/theme/src/index";
import { cssVar } from "../../../theme/src/ColorTokens";

export interface RadioOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  /** Available options */
  options: RadioOption[];
  /** Currently selected value */
  value: string;
  /** Change handler */
  onChange: (value: string) => void;
  /** Name attribute for the radio group */
  name: string;
  /** Layout direction */
  direction?: "horizontal" | "vertical";
  /** Disabled state for entire group */
  disabled?: boolean;
  /** Error message */
  error?: string;
  /** Label for the group */
  label?: string;
  /** HTML id for the radio group */
  id?: string;
}

export function RadioGroup(props: RadioGroupProps) {
  const autoId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const groupId = props.id ?? autoId;
  const {
    options,
    value,
    onChange,
    name,
    direction = "vertical",
    disabled = false,
    error,
    label,
  } = props;

  const handleSelect = useCallback(
    (optValue: string) => {
      if (disabled) return;
      onChange(optValue);
    },
    [disabled, onChange],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;
      const enabledOpts = options.filter((o) => !o.disabled);
      if (enabledOpts.length === 0) return;

      const currentIdx = enabledOpts.findIndex((o) => o.value === value);
      let nextIdx = currentIdx;

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        nextIdx = currentIdx < enabledOpts.length - 1 ? currentIdx + 1 : 0;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        nextIdx = currentIdx > 0 ? currentIdx - 1 : enabledOpts.length - 1;
      } else {
        return;
      }

      onChange(enabledOpts[nextIdx].value);
    },
    [disabled, options, value, onChange],
  );

  const theme = useVizTheme();
  const isCrisp = theme.lineCap === "butt";

  const groupStyle: Record<string, string> = {
    display: "flex",
    flexDirection: direction === "horizontal" ? "row" : "column",
    gap: direction === "horizontal" ? "16px" : "8px",
  };

  const radioButtons = options.map((opt, idx) => {
    const isSelected = opt.value === value;
    const isDisabled = disabled || !!opt.disabled;
    const optionId = `${groupId}-opt-${idx}`;

    const outerCircleStyle: Record<string, string> = {
      width: "18px",
      height: "18px",
      minWidth: "18px",
      borderRadius: "50%",
      border: `2px solid ${error ? cssVar("danger") : isSelected ? cssVar("primary") : cssVar("border")}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "border-color 0.15s",
      boxSizing: "border-box",
    };

    // Crisp: outer circle looks recessed/inset
    if (isCrisp) {
      outerCircleStyle.boxShadow =
        "inset 0 1px 3px rgba(0,0,0,0.3), inset 0 1px 1px rgba(0,0,0,0.2)";
    }

    const innerDotStyle: Record<string, string> = {
      width: "8px",
      height: "8px",
      borderRadius: "50%",
      backgroundColor: cssVar("primary"),
      transition: "transform 0.15s",
      transform: isSelected ? "scale(1)" : "scale(0)",
    };

    // Crisp: inner dot rendered as a half-sphere with radial gradient
    if (isCrisp && isSelected) {
      innerDotStyle.background = `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.8) 0%, ${cssVar("primary")} 45%, #1e40af 100%)`;
      innerDotStyle.boxShadow = "0 1px 2px rgba(0,0,0,0.3)";
    }

    const itemStyle: Record<string, string> = {
      display: "inline-flex",
      alignItems: "center",
      gap: "8px",
      cursor: isDisabled ? "not-allowed" : "pointer",
      opacity: isDisabled ? "0.5" : "1",
      userSelect: "none",
    };

    return createElement(
      "label",
      {
        key: opt.value,
        htmlFor: optionId,
        style: itemStyle,
        onClick: isDisabled
          ? undefined
          : (e: Event) => {
              e.preventDefault();
              handleSelect(opt.value);
            },
      },
      createElement("input", {
        type: "radio",
        id: optionId,
        name,
        value: opt.value,
        checked: isSelected,
        disabled: isDisabled,
        style: {
          position: "absolute",
          opacity: "0",
          width: "0",
          height: "0",
          pointerEvents: "none",
        },
        tabIndex: -1,
      }),
      createElement(
        "div",
        { style: outerCircleStyle },
        createElement("div", { style: innerDotStyle }),
      ),
      createElement(
        "span",
        { style: { fontSize: "14px", color: cssVar("text") } },
        opt.label,
      ),
    );
  });

  return createElement(
    FormFieldWrapper,
    {
      label,
      error,
      htmlFor: `${groupId}-opt-0`,
    },
    createElement(
      "div",
      {
        id: groupId,
        style: groupStyle,
        role: "radiogroup",
        "aria-label": label,
        onKeyDown: handleKeyDown,
        tabIndex: disabled ? -1 : 0,
      },
      ...radioButtons,
    ),
  );
}
