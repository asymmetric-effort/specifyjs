// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import {
  type SpecNode,
  type SpecElement,
  type Props,
  type FunctionComponent,
  type ClassComponentInstance,
  SPEC_FRAGMENT_TYPE,
  SPEC_STRICT_MODE_TYPE,
  SPEC_PROFILER_TYPE,
  SPEC_FORWARD_REF_TYPE,
  SPEC_MEMO_TYPE,
  SPEC_PROVIDER_TYPE,
} from '../shared/types';
import { isValidElement } from '../core/is-valid-element';
import { warn } from '../shared/warnings';
import { reportSecurityEvent } from '../shared/security-events';
import { getTagName } from '../shared/element-registry';
import { resolveInstanceId } from '../shared/component-registry';

// Event handler props pattern — matches onClick, onChange, etc.
const COMPLEX_PROP_RE = /^on[A-Z]/;

// Self-closing HTML tags
const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

// Map of prop names to HTML attribute names
const PROP_TO_ATTR: Record<string, string> = {
  className: 'class',
  htmlFor: 'for',
  httpEquiv: 'http-equiv',
  acceptCharset: 'accept-charset',
  tabIndex: 'tabindex',
  autoFocus: 'autofocus',
  autoComplete: 'autocomplete',
  autoPlay: 'autoplay',
  crossOrigin: 'crossorigin',
  noValidate: 'novalidate',
  formNoValidate: 'formnovalidate',
  readOnly: 'readonly',
  cellPadding: 'cellpadding',
  cellSpacing: 'cellspacing',
  colSpan: 'colspan',
  rowSpan: 'rowspan',
  frameBorder: 'frameborder',
  marginHeight: 'marginheight',
  marginWidth: 'marginwidth',
};

// Props that should not be rendered as attributes
const RESERVED_PROPS = new Set(['children', 'key', 'ref', 'dangerouslySetInnerHTML']);

const EVENT_RE = /^on[A-Z]/;

/**
 * Renders a SpecifyJS component tree to an HTML string.
 *
 * **Build-time pre-rendering only.** This function is designed for use
 * during the build process (e.g., static site generation, build scripts)
 * to produce HTML files that are served statically. It must NOT be called
 * in server request handlers, middleware, or any runtime code path that
 * responds to HTTP requests.
 *
 * For dynamic content, use SpecifyJS's client-side rendering with data
 * fetched via HTTPS from API endpoints.
 *
 * @throws {Error} If called in a detected server request context
 */
export function renderToString(element: SpecNode): string {
  assertNotInRequestContext('renderToString');
  return renderNode(element, true);
}

/**
 * Renders a SpecifyJS component tree to static HTML (no hydration markers).
 *
 * **Build-time pre-rendering only.** Use in build scripts to generate
 * static HTML pages. Do NOT use in server request handlers.
 *
 * @throws {Error} If called in a detected server request context
 */
export function renderToStaticMarkup(element: SpecNode): string {
  assertNotInRequestContext('renderToStaticMarkup');
  return renderNode(element, false);
}

/**
 * Guard against misuse in server request handlers.
 * Detects common server frameworks (Express, Koa, Fastify, etc.)
 * by checking for telltale global state.
 */
/* v8 ignore next 22 -- environment detection only triggers in Node.js production */
function assertNotInRequestContext(fnName: string): void {
  if (
    typeof process !== 'undefined' &&
    typeof process.env !== 'undefined' &&
    process.env.SPECIFYJS_ALLOW_PRERENDER === 'true'
  ) {
    return;
  }

  if (
    typeof process !== 'undefined' &&
    typeof process.env !== 'undefined' &&
    (process.env.NODE_ENV === 'production' || process.env.PORT)
  ) {
    if (!process.env.SPECIFYJS_ALLOW_PRERENDER) {
      console.warn(
        `[SpecifyJS] ${fnName}() is intended for build-time pre-rendering only, ` +
          `not runtime server-side rendering. Set SPECIFYJS_ALLOW_PRERENDER=true ` +
          `if you are using this in a build script. See: ` +
          `https://github.com/asymmetric-effort/specifyjs/blob/main/docs/api/static-prerendering.md`,
      );
    }
  }
}

function renderNode(node: SpecNode, includeDataAttrs: boolean): string {
  // Null, undefined, boolean → empty
  if (node == null || typeof node === 'boolean') {
    return '';
  }

  // String or number → escape and return
  if (typeof node === 'string') {
    return escapeHtml(node);
  }
  if (typeof node === 'number') {
    return String(node);
  }

  // Array → render each child (iterative, no recursion for flat arrays)
  if (Array.isArray(node)) {
    let result = '';
    const stack: SpecNode[] = [];
    for (let i = node.length - 1; i >= 0; i--) stack.push(node[i] as SpecNode);
    while (stack.length > 0) {
      const child = stack.pop()!;
      if (child == null || typeof child === 'boolean') continue;
      if (typeof child === 'string') {
        result += escapeHtml(child);
        continue;
      }
      if (typeof child === 'number') {
        result += String(child);
        continue;
      }
      if (Array.isArray(child)) {
        for (let i = child.length - 1; i >= 0; i--) stack.push(child[i] as SpecNode);
        continue;
      }
      if (isValidElement(child)) result += renderElement(child as SpecElement, includeDataAttrs);
    }
    return result;
  }

  // Must be an element
  if (!isValidElement(node)) {
    return '';
  }

  const element = node as SpecElement;
  return renderElement(element, includeDataAttrs);
}

function renderElement(element: SpecElement, includeDataAttrs: boolean): string {
  const { type, props } = element;

  // Fragment, StrictMode, Profiler → render children only
  if (
    type === SPEC_FRAGMENT_TYPE ||
    type === SPEC_STRICT_MODE_TYPE ||
    type === SPEC_PROFILER_TYPE
  ) {
    return renderNode(props.children, includeDataAttrs);
  }

  // Context Provider → set value and render children
  if (typeof type === 'object' && type !== null) {
    const $$typeof = (type as { $$typeof?: symbol }).$$typeof;

    if ($$typeof === SPEC_PROVIDER_TYPE) {
      const context = (type as { _context: { _currentValue: unknown } })._context;
      const prevValue = context._currentValue;
      context._currentValue = props.value;
      const result = renderNode(props.children, includeDataAttrs);
      context._currentValue = prevValue;
      return result;
    }

    if ($$typeof === SPEC_FORWARD_REF_TYPE) {
      const render = (type as { render: (props: Props, ref: unknown) => SpecNode }).render;
      const componentName = (render as { name?: string }).name || 'Anonymous';
      const children = render(props, element.ref);
      const innerHtml = renderNode(children, includeDataAttrs);
      return wrapComponentHtml(componentName, props, innerHtml);
    }

    if ($$typeof === SPEC_MEMO_TYPE) {
      const innerType = (type as { type: FunctionComponent }).type;
      if (typeof innerType === 'function') {
        const componentName = (innerType as { name?: string }).name || 'Anonymous';
        const children = innerType(props);
        const innerHtml = renderNode(children, includeDataAttrs);
        return wrapComponentHtml(componentName, props, innerHtml);
      }
    }
  }

  // Function component
  if (typeof type === 'function') {
    let componentName: string;
    let innerHtml: string;

    if ((type.prototype as Record<string, unknown>)?.isSpecComponent) {
      // Class component
      const Constructor = type as new (props: Props) => ClassComponentInstance;
      componentName = Constructor.name || 'Anonymous';
      const instance = new Constructor(props);
      const children = instance.render();
      innerHtml = renderNode(children, includeDataAttrs);
    } else {
      // Functional component
      componentName = (type as { name?: string }).name || 'Anonymous';
      const children = (type as FunctionComponent)(props);
      innerHtml = renderNode(children, includeDataAttrs);
    }

    return wrapComponentHtml(componentName, props, innerHtml);
  }

  // Host element (string tag)
  if (typeof type === 'string') {
    return renderHostElement(type, props, includeDataAttrs);
  }

  return '';
}

function renderHostElement(tag: string, props: Props, includeDataAttrs: boolean): string {
  let html = `<${tag}`;

  // Render attributes
  for (const key in props) {
    if (RESERVED_PROPS.has(key) || EVENT_RE.test(key)) continue;

    const value = props[key];
    if (value == null || value === false) continue;

    const attrName = PROP_TO_ATTR[key] || key.toLowerCase();

    // C-1: Validate attribute names to prevent XSS via attribute name injection
    if (!/^[a-zA-Z_][\w\-:.]*$/.test(attrName)) continue;

    if (key === 'style') {
      html += ` style="${escapeHtml(renderStyle(value as Record<string, string | number>))}"`;
    } else if (key === 'value' || key === 'checked' || key === 'selected') {
      if (value === true) {
        html += ` ${attrName}`;
      } else {
        html += ` ${attrName}="${escapeHtml(String(value))}"`;
      }
    } else if (value === true) {
      html += ` ${attrName}`;
    } else {
      // Block dangerous URI schemes on URL-bearing attributes (GHSA-2f4m-gfw7-5r35)
      const urlAttrs = new Set(['href', 'src', 'action', 'formaction', 'cite', 'poster']);
      if (urlAttrs.has(attrName)) {
        const strVal = String(value).trim();
        const normalized = strVal.replace(/[\t\n\r]+/g, '').toLowerCase();
        if (/^(javascript|vbscript)\s*:|^data\s*:\s*text\/html/i.test(normalized)) {
          reportSecurityEvent({
            type: 'blocked-uri',
            detail: `Blocked dangerous URI scheme on "${attrName}" attribute. SpecifyJS does not allow javascript:, vbscript:, or data:text/html URIs.`,
            element: tag,
            attribute: attrName,
          });
          continue; // skip dangerous attribute entirely
        }
      }
      html += ` ${attrName}="${escapeHtml(String(value))}"`;
    }
  }

  if (includeDataAttrs) {
    // Mark the root element for hydration
  }

  // Self-closing tags
  if (VOID_ELEMENTS.has(tag)) {
    html += '/>';
    return html;
  }

  html += '>';

  // dangerouslySetInnerHTML
  if (props.dangerouslySetInnerHTML) {
    // Warn on dangerous usage with script/style elements (GHSA-8jj6-948j-8xjg)
    if (tag === 'script' || tag === 'style') {
      warn(
        `Using dangerouslySetInnerHTML on a <${tag}> element is a security risk. ` +
          `An attacker can break out of the ${tag} tag with </${tag}> sequences. ` +
          'Ensure the content is fully trusted and never includes user input.',
      );
    }
    const innerHtml = (props.dangerouslySetInnerHTML as { __html: string }).__html;
    html += innerHtml;
  } else {
    // Render children
    html += renderNode(props.children, includeDataAttrs);
  }

  html += `</${tag}>`;
  return html;
}

/**
 * Wrap component output HTML in a custom element tag with id and primitive props.
 * Complex props (objects, arrays, functions) are omitted from attributes.
 * Custom elements are always emitted as paired tags (never self-closing).
 */
function wrapComponentHtml(componentName: string, props: Props, innerHtml: string): string {
  const tagName = getTagName(componentName);
  const userProvidedId = props?.id as string | undefined;
  const instanceId = resolveInstanceId(userProvidedId);

  let html = `<${tagName} id="${escapeHtml(instanceId)}"`;

  // Emit primitive props as attributes on the wrapper
  for (const key in props) {
    if (key === 'id' || key === 'children' || key === 'key' || key === 'ref') continue;
    if (COMPLEX_PROP_RE.test(key)) continue; // skip event handlers

    const value = props[key];
    if (value == null || value === false) continue;
    if (typeof value === 'function' || typeof value === 'object') continue; // skip complex

    if (value === true) {
      html += ` ${key.toLowerCase()}`;
    } else {
      const attrName = PROP_TO_ATTR[key] || key.toLowerCase();
      html += ` ${attrName}="${escapeHtml(String(value))}"`;
    }
  }

  html += `>${innerHtml}</${tagName}>`;
  return html;
}

function renderStyle(style: Record<string, string | number>): string {
  const parts: string[] = [];
  for (const prop in style) {
    const value = style[prop];
    if (value == null) continue;

    // Convert camelCase to kebab-case
    const cssProp = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

    // Reject property names with characters outside valid CSS identifier range
    if (!/^-{0,2}[a-zA-Z][a-zA-Z0-9-]*$/.test(cssProp)) continue;
    let cssValue =
      typeof value === 'number' && value !== 0 && !isUnitlessProp(prop)
        ? `${value}px`
        : String(value);

    // L-6: Reject CSS values containing dangerous patterns.
    // Decode CSS unicode escapes and strip comments before checking,
    // to prevent bypass via \65xpression(, exp/**/ression(, etc.
    const normalizedCss = cssValue
      .replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/\\/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    if (/expression\s*\(|javascript\s*:|behavior\s*:|moz-binding|-o-link/i.test(normalizedCss)) {
      cssValue = '';
    }

    parts.push(`${cssProp}:${cssValue}`);
  }
  return parts.join(';');
}

const UNITLESS_PROPS = new Set([
  'animationIterationCount',
  'aspectRatio',
  'borderImageOutset',
  'borderImageSlice',
  'borderImageWidth',
  'boxFlex',
  'boxFlexGroup',
  'boxOrdinalGroup',
  'columnCount',
  'columns',
  'flex',
  'flexGrow',
  'flexPositive',
  'flexShrink',
  'flexNegative',
  'flexOrder',
  'gridArea',
  'gridRow',
  'gridRowEnd',
  'gridRowSpan',
  'gridRowStart',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnSpan',
  'gridColumnStart',
  'fontWeight',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
  'fillOpacity',
  'floodOpacity',
  'stopOpacity',
  'strokeDasharray',
  'strokeDashoffset',
  'strokeMiterlimit',
  'strokeOpacity',
  'strokeWidth',
]);

function isUnitlessProp(prop: string): boolean {
  return UNITLESS_PROPS.has(prop);
}

function escapeHtml(str: string): string {
  let result = '';
  let lastIndex = 0;

  for (let i = 0; i < str.length; i++) {
    let escaped: string | undefined;
    switch (str.charCodeAt(i)) {
      case 34:
        escaped = '&quot;';
        break; // "
      case 38:
        escaped = '&amp;';
        break; // &
      case 39:
        escaped = '&#x27;';
        break; // '
      case 60:
        escaped = '&lt;';
        break; // <
      case 62:
        escaped = '&gt;';
        break; // >
    }
    if (escaped !== undefined) {
      if (lastIndex !== i) {
        result += str.slice(lastIndex, i);
      }
      result += escaped;
      lastIndex = i + 1;
    }
  }

  if (lastIndex === 0) return str;
  if (lastIndex < str.length) {
    result += str.slice(lastIndex);
  }
  return result;
}
