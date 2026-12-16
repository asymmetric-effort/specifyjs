# TimeSelector

Select available time slots across multiple days. Designed for appointment scheduling.

## Import

```typescript
import { TimeSelector } from '@specifyjs/time-selector';
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `availability` | `Record<string, string[]>` | — | ISO date keys → arrays of 24h time strings |
| `value` | `string \| string[]` | — | Selected ISO datetime string(s) |
| `onChange` | `(value: string \| string[]) => void` | — | Selection change handler |
| `onSelect` | `(datetime: string) => void` | — | Called when a time is selected (backend notification) |
| `onDeselect` | `(datetime: string) => void` | — | Called when a time is deselected (backend notification) |
| `multiple` | `boolean` | `false` | Enable multi-select mode |
| `format` | `"12h" \| "24h"` | `"24h"` | Time display format |
| `disabled` | `boolean` | `false` | Disabled state |
| `label` | `string` | — | Label text |
| `helpText` | `string` | — | Help text below the component |
| `error` | `string` | — | Error message |
| `maxHeight` | `string` | `"300px"` | Max height before vertical scrolling |
| `id` | `string` | — | HTML id |

## Usage

### Basic (single select, 24h format)

```typescript
createElement(TimeSelector, {
  availability: {
    "2026-12-20": ["09:00", "09:30", "10:00"],
    "2026-12-21": ["14:00", "14:15", "14:30"],
  },
  value: selected,
  onChange: setSelected,
  label: "Select Appointment Time",
});
```

### 12-hour format

```typescript
createElement(TimeSelector, {
  availability: { "2026-12-20": ["14:00", "14:30"] },
  value: selected,
  onChange: setSelected,
  format: "12h",
});
// Displays: "2:00 PM", "2:30 PM"
```

### Multi-select

```typescript
createElement(TimeSelector, {
  availability: { "2026-12-20": ["09:00", "10:00", "11:00"] },
  value: selectedTimes, // string[]
  onChange: setSelectedTimes,
  multiple: true,
});
```

### Backend notification on select/deselect

```typescript
createElement(TimeSelector, {
  availability,
  value: selected,
  onChange: setSelected,
  onSelect: (datetime) => api.reserveSlot(datetime),
  onDeselect: (datetime) => api.releaseSlot(datetime),
});
```

### Real-time refresh

The parent controls `availability` as a prop. Poll the API or use WebSocket push to update it:

```typescript
function AppointmentPicker() {
  const [availability, setAvailability] = useState({});
  const [selected, setSelected] = useState("");

  useEffect(() => {
    const interval = setInterval(async () => {
      const data = await fetch("/api/availability").then(r => r.json());
      setAvailability(data);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  return createElement(TimeSelector, {
    availability,
    value: selected,
    onChange: setSelected,
  });
}
```

## Value Format

- **Single select:** ISO datetime string — `"2026-12-20T14:30"`
- **Multi select:** Array of ISO datetime strings — `["2026-12-20T14:30", "2026-12-21T09:00"]`

## Behavior

- **Single select (default):** Clicking a new time auto-deselects the previous. Fires `onDeselect(old)` then `onSelect(new)`.
- **Multi select:** Clicking toggles selection. Fires `onSelect` or `onDeselect` per action.
- **Empty days:** Shows "No available times" in italic.
- **Scrolling:** When content exceeds `maxHeight`, the container scrolls vertically.
- **Sorting:** Days are sorted chronologically. Times within each day are sorted chronologically.

## Accessibility

- Time buttons have `aria-label` with full date and time
- Selected buttons have `aria-pressed="true"`
- Day sections have `role="group"` with `aria-label`
- Disabled buttons prevent interaction
