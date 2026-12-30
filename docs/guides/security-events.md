<!-- (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE -->
<!-- SPDX-License-Identifier: MIT -->

# Security Events

SpecifyJS sanitizes HTML attributes and CSS values at render time to block
injection attacks. When a value is blocked, the framework can optionally notify
your application so you can log incidents, trigger alerts, or audit user input.
This notification mechanism works in **production** builds — unlike the
development-only render guard warnings.

---

## SecurityEventReporter

### setSecurityEventReporter(callback)

Register a global callback that fires whenever the renderer blocks a dangerous
value.

```typescript
import { setSecurityEventReporter } from "specifyjs/security";
import type { SecurityEvent } from "specifyjs/security";

setSecurityEventReporter((event: SecurityEvent) => {
  // Send to your observability platform
  fetch("/api/security-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: event.type,
      detail: event.detail,
      element: event.element,
      attribute: event.attribute,
      timestamp: Date.now(),
    }),
  });
});
```

Pass `null` to remove the reporter:

```typescript
setSecurityEventReporter(null);
```

---

## SecurityEvent Interface

```typescript
interface SecurityEvent {
  /** Category of the blocked value */
  type: "blocked-uri" | "blocked-css";

  /** The raw value that was blocked */
  detail: string;

  /** Tag name of the element that carried the offending attribute, if applicable */
  element?: string;

  /** Attribute name that carried the offending value, if applicable */
  attribute?: string;
}
```

### type: 'blocked-uri'

Fired when a URI value on `href`, `src`, or `action` matches a blocked scheme.
Blocked schemes: `javascript:`, `vbscript:`, `data:text/html`.

| Field       | Example                 |
| ----------- | ----------------------- |
| `type`      | `'blocked-uri'`         |
| `detail`    | `'javascript:alert(1)'` |
| `element`   | `'a'`                   |
| `attribute` | `'href'`                |

### type: 'blocked-css'

Fired when a CSS property value contains a blocked expression. Blocked patterns:
`expression(`, `behavior:`, `moz-binding:`, `-o-link:`.

| Field       | Example                  |
| ----------- | ------------------------ |
| `type`      | `'blocked-css'`          |
| `detail`    | `'expression(alert(1))'` |
| `element`   | `'div'`                  |
| `attribute` | `'style'`                |

---

## Example: Logging to the Console

```typescript
import { setSecurityEventReporter } from "specifyjs/security";

setSecurityEventReporter((event) => {
  console.warn(
    `[SpecifyJS] Security event: ${event.type}`,
    `element=<${event.element ?? "unknown"}>`,
    `attr=${event.attribute ?? "n/a"}`,
    `blocked="${event.detail}"`,
  );
});
```

## Example: Sending to a SIEM

```typescript
import { setSecurityEventReporter } from "specifyjs/security";

setSecurityEventReporter((event) => {
  navigator.sendBeacon(
    "/security/ingest",
    JSON.stringify({ ...event, url: location.href }),
  );
});
```

---

## Notes

- The reporter is called synchronously during the render or style-application
  phase. Keep callbacks fast — defer heavy work with `queueMicrotask` or
  `setTimeout` if needed.
- The blocked value is **not rendered**. The attribute or style property is
  omitted entirely from the DOM output.
- Only one reporter may be registered at a time. Calling
  `setSecurityEventReporter` a second time replaces the previous callback.
- The reporter fires in both DOM and SSR (static pre-rendering) paths.
