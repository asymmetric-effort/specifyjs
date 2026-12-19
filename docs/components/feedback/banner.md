# Banner

Full-width announcement bar for site-wide notifications. Takes its place in the document flow — does not cover content.

## Import

```typescript
import { Banner } from '@specifyjs/banner';
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `message` | `string` | — | Announcement message body |
| `title` | `string` | — | Announcement title (rendered bold) |
| `variant` | `"info" \| "success" \| "warning" \| "danger"` | `"info"` | Visual variant |
| `dismissible` | `boolean` | `false` | Show dismiss button |
| `onDismiss` | `() => void` | — | Called when dismiss button is clicked |
| `ariaLabel` | `string` | `"Announcement"` | Accessible name for the region landmark |
| `style` | `Record<string, string>` | — | Custom inline styles |

## Usage

### Basic info banner

```typescript
createElement(Banner, {
  message: "System maintenance scheduled for tonight at 11 PM.",
});
```

### With title

```typescript
createElement(Banner, {
  title: "Maintenance Notice",
  message: "The platform will be unavailable from 11 PM to 2 AM.",
  variant: "warning",
});
```

### Dismissible

```typescript
createElement(Banner, {
  message: "Welcome to the new dashboard!",
  variant: "success",
  dismissible: true,
  onDismiss: () => setShowBanner(false),
});
```

### Danger variant

```typescript
createElement(Banner, {
  title: "Service Disruption",
  message: "API responses may be delayed. We are investigating.",
  variant: "danger",
});
```

### Custom region label

```typescript
createElement(Banner, {
  message: "Internal announcement for staff only.",
  ariaLabel: "Internal announcements",
});
```

## Behavior

- **Document flow:** The banner is `position: relative` — it pushes content below it, never covers it.
- **Text overflow:** Long messages are clipped with ellipsis. The full message is available via the `title` attribute (tooltip on hover).
- **Dismiss:** When `dismissible` is true, an × button appears. Clicking it calls `onDismiss`. The parent controls visibility by mounting/unmounting the banner.
- **Colors:** All colors come from `cssVar()` tokens. Dark themes get contrast-safe colors automatically.

## Accessibility

- `role="region"` with `aria-label` from props (default: "Announcement")
- Message content in a `role="status"` live region — screen readers announce new content
- Icon has `aria-hidden="true"`
- Dismiss button has `aria-label="Dismiss announcement"`
- Meets WCAG 2.2 AA contrast in all shipped palettes
