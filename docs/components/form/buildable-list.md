# BuildableList

Ordered string-list builder with add, edit, and delete. Uses a Set internally for deduplication while preserving insertion order.

## Import

```typescript
import { BuildableList } from '@specifyjs/buildable-list';
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string[]` | — | Current list of strings (controlled). No duplicates. |
| `onChange` | `(value: string[]) => void` | — | Called when the list changes (add, edit, delete) |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Orientation of the rendered list |
| `inputPosition` | `"above" \| "below"` | `"below"` | Where the text input appears when adding |
| `delimiter` | `string` | `", "` (horizontal) / `"\n"` (vertical) | Delimiter shown between items |
| `placeholder` | `string` | `"Add item..."` | Placeholder text for the input field |
| `disabled` | `boolean` | `false` | Disabled state |
| `label` | `string` | — | Label for the control |
| `maxItems` | `number` | — | Maximum number of items allowed |

## Usage

### Basic vertical list

```typescript
createElement(BuildableList, {
  label: "Tags",
  value: tags,
  onChange: setTags,
});
```

### Horizontal with delimiter

```typescript
createElement(BuildableList, {
  label: "Categories",
  value: categories,
  onChange: setCategories,
  orientation: "horizontal",
  delimiter: " | ",
});
```

### With max items

```typescript
createElement(BuildableList, {
  label: "Top 5 Priorities",
  value: priorities,
  onChange: setPriorities,
  maxItems: 5,
});
```

### Input above

```typescript
createElement(BuildableList, {
  label: "Items",
  value: items,
  onChange: setItems,
  inputPosition: "above",
});
```

## Behavior

- **Add:** Click the "+" button to open the input. Type a value and press Enter or click OK. Duplicates are rejected with an error highlight.
- **Edit:** Click an existing item to open the input pre-filled with that item's value. Press Enter or click OK to confirm, or Escape to cancel.
- **Delete:** While editing, click the "X" button to remove the item.
- **Keyboard:** Press "+" on the container to open the add input. Enter confirms, Escape cancels.
- **Deduplication:** Internally uses a Set — duplicate values are silently removed from the value prop.
- **Rapid entry:** After adding an item, the input stays open for the next entry.

## Accessibility

- List container has `role="list"` with items as `role="listitem"`
- Items are keyboard-focusable via `tabIndex`
- Add button has `aria-label="Add item"`
- Input has `aria-label="New item"` or `aria-label="Edit item"`
- Confirm button has `aria-label="Confirm"`
- Delete button has `aria-label="Delete"`
