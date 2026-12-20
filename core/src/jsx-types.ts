// ============================================================================
// SpecifyJS JSX Namespace Types
// ============================================================================
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Type definitions for JSX support in SpecifyJS.
 *
 * These types enable TypeScript to type-check .tsx files when using
 * "jsx": "react-jsx" with "jsxImportSource": "@asymmetric-effort/specifyjs".
 *
 * IntrinsicElements maps HTML/SVG tag names to their accepted attributes.
 * Event handlers use the standard DOM event types. The style prop accepts
 * a CSSProperties-compatible object.
 */

import type { Key, Ref, SpecNode } from './shared/types';

// ---------------------------------------------------------------------------
// CSS style object
// ---------------------------------------------------------------------------

/** CSS properties accepted by the style prop. String index for custom properties. */
export interface CSSProperties {
  [key: string]: string | number | undefined;
}

// ---------------------------------------------------------------------------
// Event handler types
// ---------------------------------------------------------------------------

export type EventHandler<E extends Event = Event> = (event: E) => void;

// ---------------------------------------------------------------------------
// Common HTML attributes
// ---------------------------------------------------------------------------

export interface HTMLAttributes {
  // Standard attributes
  id?: string;
  className?: string;
  style?: CSSProperties | string;
  title?: string;
  tabIndex?: number;
  hidden?: boolean;
  dir?: string;
  lang?: string;
  slot?: string;
  translate?: 'yes' | 'no';
  draggable?: boolean | 'true' | 'false';
  contentEditable?: boolean | 'true' | 'false' | 'inherit';
  spellCheck?: boolean | 'true' | 'false';
  autoFocus?: boolean;

  // Data attributes
  [key: `data-${string}`]: unknown;

  // ARIA attributes
  role?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  'aria-disabled'?: boolean | 'true' | 'false';
  'aria-expanded'?: boolean | 'true' | 'false';
  'aria-checked'?: boolean | 'true' | 'false' | 'mixed';
  'aria-selected'?: boolean | 'true' | 'false';
  'aria-pressed'?: boolean | 'true' | 'false' | 'mixed';
  'aria-controls'?: string;
  'aria-owns'?: string;
  'aria-live'?: 'off' | 'assertive' | 'polite';
  'aria-atomic'?: boolean | 'true' | 'false';
  'aria-busy'?: boolean | 'true' | 'false';
  'aria-current'?: boolean | 'true' | 'false' | 'page' | 'step' | 'location' | 'date' | 'time';
  'aria-haspopup'?: boolean | 'true' | 'false' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';
  'aria-level'?: number;
  'aria-modal'?: boolean | 'true' | 'false';
  'aria-multiline'?: boolean | 'true' | 'false';
  'aria-multiselectable'?: boolean | 'true' | 'false';
  'aria-orientation'?: 'horizontal' | 'vertical';
  'aria-placeholder'?: string;
  'aria-readonly'?: boolean | 'true' | 'false';
  'aria-required'?: boolean | 'true' | 'false';
  'aria-sort'?: 'none' | 'ascending' | 'descending' | 'other';
  'aria-valuemax'?: number | string;
  'aria-valuemin'?: number | string;
  'aria-valuenow'?: number | string;
  'aria-valuetext'?: string;

  // Event handlers
  onClick?: EventHandler<MouseEvent>;
  onDblClick?: EventHandler<MouseEvent>;
  onMouseDown?: EventHandler<MouseEvent>;
  onMouseUp?: EventHandler<MouseEvent>;
  onMouseEnter?: EventHandler<MouseEvent>;
  onMouseLeave?: EventHandler<MouseEvent>;
  onMouseMove?: EventHandler<MouseEvent>;
  onMouseOver?: EventHandler<MouseEvent>;
  onMouseOut?: EventHandler<MouseEvent>;
  onContextMenu?: EventHandler<MouseEvent>;
  onKeyDown?: EventHandler<KeyboardEvent>;
  onKeyUp?: EventHandler<KeyboardEvent>;
  onKeyPress?: EventHandler<KeyboardEvent>;
  onFocus?: EventHandler<FocusEvent>;
  onBlur?: EventHandler<FocusEvent>;
  onChange?: EventHandler<Event>;
  onInput?: EventHandler<Event>;
  onSubmit?: EventHandler<Event>;
  onReset?: EventHandler<Event>;
  onScroll?: EventHandler<Event>;
  onWheel?: EventHandler<WheelEvent>;
  onDrag?: EventHandler<DragEvent>;
  onDragStart?: EventHandler<DragEvent>;
  onDragEnd?: EventHandler<DragEvent>;
  onDragEnter?: EventHandler<DragEvent>;
  onDragLeave?: EventHandler<DragEvent>;
  onDragOver?: EventHandler<DragEvent>;
  onDrop?: EventHandler<DragEvent>;
  onTouchStart?: EventHandler<TouchEvent>;
  onTouchMove?: EventHandler<TouchEvent>;
  onTouchEnd?: EventHandler<TouchEvent>;
  onTouchCancel?: EventHandler<TouchEvent>;
  onPointerDown?: EventHandler<PointerEvent>;
  onPointerMove?: EventHandler<PointerEvent>;
  onPointerUp?: EventHandler<PointerEvent>;
  onPointerCancel?: EventHandler<PointerEvent>;
  onPointerEnter?: EventHandler<PointerEvent>;
  onPointerLeave?: EventHandler<PointerEvent>;
  onAnimationStart?: EventHandler<AnimationEvent>;
  onAnimationEnd?: EventHandler<AnimationEvent>;
  onAnimationIteration?: EventHandler<AnimationEvent>;
  onTransitionEnd?: EventHandler<TransitionEvent>;
  onLoad?: EventHandler<Event>;
  onError?: EventHandler<Event>;

  // SpecifyJS-specific
  key?: Key;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Ref<any>
  // allows element-typed callback refs like (el: HTMLInputElement | null) => ...
  // without strictFunctionTypes rejecting them (#242).
  ref?: Ref<any>;
  children?: SpecNode;
  dangerouslySetInnerHTML?: { __html: string };
}

// ---------------------------------------------------------------------------
// Element-specific attribute interfaces
// ---------------------------------------------------------------------------

export interface AnchorAttributes extends HTMLAttributes {
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  hreflang?: string;
  type?: string;
  referrerPolicy?: string;
}

export interface ButtonAttributes extends HTMLAttributes {
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  form?: string;
  formAction?: string;
  formMethod?: string;
  formTarget?: string;
  name?: string;
  value?: string;
}

export interface InputAttributes extends HTMLAttributes {
  type?: string;
  value?: string | number;
  defaultValue?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  placeholder?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  pattern?: string;
  maxLength?: number | string;
  minLength?: number | string;
  multiple?: boolean;
  accept?: string;
  capture?: string;
  form?: string;
  list?: string;
  size?: number;
  src?: string;
  alt?: string;
  width?: number | string;
  height?: number | string;
  inputMode?: string;
  enterKeyHint?: string;
}

export interface TextAreaAttributes extends HTMLAttributes {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  placeholder?: string;
  autoFocus?: boolean;
  rows?: number;
  cols?: number;
  maxLength?: number | string;
  minLength?: number | string;
  wrap?: string;
  form?: string;
}

export interface SelectAttributes extends HTMLAttributes {
  value?: string | string[];
  defaultValue?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  multiple?: boolean;
  size?: number;
  form?: string;
  autoFocus?: boolean;
}

export interface OptionAttributes extends HTMLAttributes {
  value?: string;
  disabled?: boolean;
  selected?: boolean;
  label?: string;
}

export interface FormAttributes extends HTMLAttributes {
  action?: string;
  method?: string;
  target?: string;
  encType?: string;
  autoComplete?: string;
  name?: string;
  noValidate?: boolean;
}

export interface LabelAttributes extends HTMLAttributes {
  htmlFor?: string;
  form?: string;
}

export interface ImgAttributes extends HTMLAttributes {
  src?: string;
  alt?: string;
  width?: number | string;
  height?: number | string;
  loading?: 'lazy' | 'eager';
  decoding?: 'sync' | 'async' | 'auto';
  crossOrigin?: string;
  srcSet?: string;
  sizes?: string;
  referrerPolicy?: string;
  useMap?: string;
}

export interface TableAttributes extends HTMLAttributes {
  cellPadding?: number | string;
  cellSpacing?: number | string;
  border?: number | string;
}

export interface TdAttributes extends HTMLAttributes {
  colSpan?: number;
  rowSpan?: number;
  headers?: string;
  scope?: string;
}

export interface IframeAttributes extends HTMLAttributes {
  src?: string;
  srcDoc?: string;
  name?: string;
  sandbox?: string;
  allow?: string;
  allowFullScreen?: boolean;
  width?: number | string;
  height?: number | string;
  loading?: 'lazy' | 'eager';
  referrerPolicy?: string;
}

export interface MediaAttributes extends HTMLAttributes {
  src?: string;
  autoPlay?: boolean;
  controls?: boolean;
  loop?: boolean;
  muted?: boolean;
  preload?: string;
  crossOrigin?: string;
  playsInline?: boolean;
}

export interface VideoAttributes extends MediaAttributes {
  width?: number | string;
  height?: number | string;
  poster?: string;
}

export interface CanvasAttributes extends HTMLAttributes {
  width?: number | string;
  height?: number | string;
}

export interface MetaAttributes extends HTMLAttributes {
  name?: string;
  content?: string;
  httpEquiv?: string;
  charSet?: string;
  property?: string;
}

export interface LinkAttributes extends HTMLAttributes {
  href?: string;
  rel?: string;
  type?: string;
  media?: string;
  crossOrigin?: string;
  as?: string;
  sizes?: string;
  integrity?: string;
  referrerPolicy?: string;
}

export interface ScriptAttributes extends HTMLAttributes {
  src?: string;
  type?: string;
  async?: boolean;
  defer?: boolean;
  crossOrigin?: string;
  integrity?: string;
  noModule?: boolean;
  referrerPolicy?: string;
}

// ---------------------------------------------------------------------------
// SVG attributes
// ---------------------------------------------------------------------------

export interface SVGAttributes extends HTMLAttributes {
  // Common SVG attributes
  viewBox?: string;
  xmlns?: string;
  fill?: string;
  stroke?: string;
  'stroke-width'?: string | number;
  'stroke-linecap'?: string;
  'stroke-linejoin'?: string;
  'stroke-dasharray'?: string;
  'stroke-dashoffset'?: string | number;
  'stroke-opacity'?: string | number;
  'fill-opacity'?: string | number;
  'fill-rule'?: string;
  'clip-path'?: string;
  'clip-rule'?: string;
  opacity?: string | number;
  transform?: string;
  d?: string;
  cx?: string | number;
  cy?: string | number;
  r?: string | number;
  rx?: string | number;
  ry?: string | number;
  x?: string | number;
  y?: string | number;
  x1?: string | number;
  y1?: string | number;
  x2?: string | number;
  y2?: string | number;
  width?: string | number;
  height?: string | number;
  points?: string;
  pathLength?: number;
  preserveAspectRatio?: string;
  'text-anchor'?: string;
  'dominant-baseline'?: string;
  'font-size'?: string | number;
  'font-family'?: string;
  'font-weight'?: string | number;
  'paint-order'?: string;
  'pointer-events'?: string;
  'stop-color'?: string;
  'stop-opacity'?: string | number;
  offset?: string;
  gradientUnits?: string;
  gradientTransform?: string;
  fx?: string | number;
  fy?: string | number;
  markerWidth?: string | number;
  markerHeight?: string | number;
  refX?: string | number;
  refY?: string | number;
  orient?: string;
  patternUnits?: string;
  patternTransform?: string;
  patternContentUnits?: string;
  // Allow any other SVG attribute
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// IntrinsicElements mapping
// ---------------------------------------------------------------------------

export interface IntrinsicElements {
  // Document metadata
  html: HTMLAttributes;
  head: HTMLAttributes;
  body: HTMLAttributes;
  title: HTMLAttributes;
  meta: MetaAttributes;
  link: LinkAttributes;
  style: HTMLAttributes;
  script: ScriptAttributes;
  noscript: HTMLAttributes;
  base: HTMLAttributes & { href?: string; target?: string };

  // Sections
  div: HTMLAttributes;
  span: HTMLAttributes;
  p: HTMLAttributes;
  section: HTMLAttributes;
  article: HTMLAttributes;
  aside: HTMLAttributes;
  header: HTMLAttributes;
  footer: HTMLAttributes;
  nav: HTMLAttributes;
  main: HTMLAttributes;
  h1: HTMLAttributes;
  h2: HTMLAttributes;
  h3: HTMLAttributes;
  h4: HTMLAttributes;
  h5: HTMLAttributes;
  h6: HTMLAttributes;
  address: HTMLAttributes;
  hgroup: HTMLAttributes;

  // Grouping
  blockquote: HTMLAttributes & { cite?: string };
  pre: HTMLAttributes;
  hr: HTMLAttributes;
  ol: HTMLAttributes & { start?: number; reversed?: boolean; type?: string };
  ul: HTMLAttributes;
  li: HTMLAttributes & { value?: number };
  dl: HTMLAttributes;
  dt: HTMLAttributes;
  dd: HTMLAttributes;
  figure: HTMLAttributes;
  figcaption: HTMLAttributes;

  // Text-level
  a: AnchorAttributes;
  em: HTMLAttributes;
  strong: HTMLAttributes;
  small: HTMLAttributes;
  s: HTMLAttributes;
  cite: HTMLAttributes;
  q: HTMLAttributes & { cite?: string };
  dfn: HTMLAttributes;
  abbr: HTMLAttributes;
  code: HTMLAttributes;
  var: HTMLAttributes;
  samp: HTMLAttributes;
  kbd: HTMLAttributes;
  sub: HTMLAttributes;
  sup: HTMLAttributes;
  i: HTMLAttributes;
  b: HTMLAttributes;
  u: HTMLAttributes;
  mark: HTMLAttributes;
  ruby: HTMLAttributes;
  rt: HTMLAttributes;
  rp: HTMLAttributes;
  bdi: HTMLAttributes;
  bdo: HTMLAttributes & { dir?: string };
  br: HTMLAttributes;
  wbr: HTMLAttributes;
  time: HTMLAttributes & { dateTime?: string };
  data: HTMLAttributes & { value?: string };

  // Embedded content
  img: ImgAttributes;
  iframe: IframeAttributes;
  embed: HTMLAttributes & {
    src?: string;
    type?: string;
    width?: number | string;
    height?: number | string;
  };
  object: HTMLAttributes & {
    data?: string;
    type?: string;
    name?: string;
    width?: number | string;
    height?: number | string;
  };
  source: HTMLAttributes & {
    src?: string;
    type?: string;
    srcSet?: string;
    sizes?: string;
    media?: string;
  };
  picture: HTMLAttributes;
  video: VideoAttributes;
  audio: MediaAttributes;
  track: HTMLAttributes & {
    src?: string;
    kind?: string;
    srclang?: string;
    label?: string;
    default?: boolean;
  };
  canvas: CanvasAttributes;
  map: HTMLAttributes & { name?: string };
  area: HTMLAttributes & {
    href?: string;
    alt?: string;
    coords?: string;
    shape?: string;
    target?: string;
    rel?: string;
  };

  // Forms
  form: FormAttributes;
  fieldset: HTMLAttributes & { disabled?: boolean; form?: string; name?: string };
  legend: HTMLAttributes;
  label: LabelAttributes;
  input: InputAttributes;
  button: ButtonAttributes;
  select: SelectAttributes;
  datalist: HTMLAttributes;
  optgroup: HTMLAttributes & { disabled?: boolean; label?: string };
  option: OptionAttributes;
  textarea: TextAreaAttributes;
  output: HTMLAttributes & { form?: string; htmlFor?: string; name?: string };
  progress: HTMLAttributes & { value?: number; max?: number };
  meter: HTMLAttributes & {
    value?: number;
    min?: number;
    max?: number;
    low?: number;
    high?: number;
    optimum?: number;
  };

  // Tables
  table: TableAttributes;
  caption: HTMLAttributes;
  colgroup: HTMLAttributes & { span?: number };
  col: HTMLAttributes & { span?: number };
  thead: HTMLAttributes;
  tbody: HTMLAttributes;
  tfoot: HTMLAttributes;
  tr: HTMLAttributes;
  td: TdAttributes;
  th: TdAttributes;

  // Interactive
  details: HTMLAttributes & { open?: boolean };
  summary: HTMLAttributes;
  dialog: HTMLAttributes & { open?: boolean };
  menu: HTMLAttributes;

  // SVG elements
  svg: SVGAttributes;
  g: SVGAttributes;
  path: SVGAttributes;
  circle: SVGAttributes;
  ellipse: SVGAttributes;
  line: SVGAttributes;
  polyline: SVGAttributes;
  polygon: SVGAttributes;
  rect: SVGAttributes;
  text: SVGAttributes;
  tspan: SVGAttributes;
  defs: SVGAttributes;
  use: SVGAttributes & { href?: string };
  symbol: SVGAttributes;
  clipPath: SVGAttributes;
  mask: SVGAttributes;
  pattern: SVGAttributes;
  image: SVGAttributes & { href?: string };
  linearGradient: SVGAttributes;
  radialGradient: SVGAttributes;
  stop: SVGAttributes;
  filter: SVGAttributes;
  feGaussianBlur: SVGAttributes;
  feOffset: SVGAttributes;
  feBlend: SVGAttributes;
  feColorMatrix: SVGAttributes;
  feComponentTransfer: SVGAttributes;
  feComposite: SVGAttributes;
  feFlood: SVGAttributes;
  feMerge: SVGAttributes;
  feMergeNode: SVGAttributes;
  marker: SVGAttributes;
  animate: SVGAttributes;
  animateTransform: SVGAttributes;
  foreignObject: SVGAttributes;
}
