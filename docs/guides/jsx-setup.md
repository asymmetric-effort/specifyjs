<!-- (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE -->
<!-- SPDX-License-Identifier: MIT -->

# JSX / TSX Setup

SpecifyJS supports `.tsx` files via the standard `react-jsx` transform. TypeScript compiles JSX syntax into `specifyjs/jsx-runtime` calls automatically -- no manual `createElement` imports needed.

---

## tsconfig.json Configuration

Add these two settings to your `compilerOptions`:

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@asymmetric-effort/specifyjs"
  }
}
```

| Setting | Value | Purpose |
|---------|-------|---------|
| `jsx` | `"react-jsx"` | Use the automatic JSX transform (no import needed per file) |
| `jsxImportSource` | `"@asymmetric-effort/specifyjs"` | Tell TypeScript to import the JSX factory from SpecifyJS instead of React |

With these settings, TypeScript resolves JSX element types from the `@asymmetric-effort/specifyjs/jsx-runtime` module.

---

## What JSX.IntrinsicElements Covers

SpecifyJS defines `IntrinsicElements` with typed attributes for every standard HTML and SVG element:

- **Document metadata**: `html`, `head`, `body`, `title`, `meta`, `link`, `style`, `script`, `noscript`, `base`
- **Sections**: `div`, `span`, `p`, `section`, `article`, `aside`, `header`, `footer`, `nav`, `main`, `h1`--`h6`, `address`, `hgroup`
- **Grouping**: `blockquote`, `pre`, `hr`, `ol`, `ul`, `li`, `dl`, `dt`, `dd`, `figure`, `figcaption`
- **Text-level**: `a`, `em`, `strong`, `small`, `s`, `cite`, `q`, `dfn`, `abbr`, `code`, `var`, `samp`, `kbd`, `sub`, `sup`, `i`, `b`, `u`, `mark`, `ruby`, `rt`, `rp`, `bdi`, `bdo`, `br`, `wbr`, `time`, `data`
- **Embedded**: `img`, `iframe`, `embed`, `object`, `source`, `picture`, `video`, `audio`, `track`, `canvas`, `map`, `area`
- **Forms**: `form`, `fieldset`, `legend`, `label`, `input`, `button`, `select`, `datalist`, `optgroup`, `option`, `textarea`, `output`, `progress`, `meter`
- **Tables**: `table`, `caption`, `colgroup`, `col`, `thead`, `tbody`, `tfoot`, `tr`, `td`, `th`
- **Interactive**: `details`, `summary`, `dialog`, `menu`
- **SVG**: `svg`, `g`, `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `rect`, `text`, `tspan`, `defs`, `use`, `symbol`, `clipPath`, `mask`, `pattern`, `image`, `linearGradient`, `radialGradient`, `stop`, `filter`, `feGaussianBlur`, `feOffset`, `feBlend`, `feColorMatrix`, `feComponentTransfer`, `feComposite`, `feFlood`, `feMerge`, `feMergeNode`, `marker`, `animate`, `animateTransform`, `foreignObject`

Each element has an attribute interface that includes:

- Standard HTML attributes (`id`, `className`, `style`, `tabIndex`, etc.)
- ARIA attributes (`aria-label`, `aria-expanded`, `role`, etc.)
- Event handlers (`onClick`, `onKeyDown`, `onFocus`, etc.)
- Data attributes (`data-*`)
- SpecifyJS-specific props (`key`, `ref`, `children`, `dangerouslySetInnerHTML`)
- Element-specific props (e.g., `href` on `<a>`, `type`/`value` on `<input>`)

---

## Example .tsx Component

```tsx
// Greeting.tsx
// No JSX import needed -- the automatic transform handles it.

import { useState } from 'specifyjs/hooks';

interface GreetingProps {
  name: string;
}

function Greeting({ name }: GreetingProps) {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
      <h1>Hello, {name}!</h1>
      <p>You have clicked the button {count} times.</p>
      <button onClick={() => setCount((c: number) => c + 1)}>
        Click me
      </button>
    </div>
  );
}

export default Greeting;
```

TypeScript will type-check the JSX elements against the SpecifyJS `IntrinsicElements` definitions, catching typos in attribute names, incorrect value types, and missing required props at compile time.

---

## Mixing JSX and createElement

JSX and `createElement` are interchangeable. The automatic transform compiles `<div>` into the same `createElement('div', ...)` call. You can freely mix both styles in a single project:

```tsx
import { createElement } from 'specifyjs';

function MixedComponent() {
  // JSX syntax
  const header = <h1>Title</h1>;

  // createElement syntax
  const footer = createElement('footer', null, 'Footer text');

  return (
    <div>
      {header}
      {footer}
    </div>
  );
}
```
