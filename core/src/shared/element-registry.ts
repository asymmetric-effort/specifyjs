// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Custom Element Tag Registry — maps SpecifyJS component names to custom
 * element tag names with the `sjs-` prefix.
 *
 * Tag format: `sjs-{kebab-case-component-name}`
 * Examples:
 *   Button       → sjs-button
 *   DataGrid     → sjs-data-grid
 *   NumberSpinner → sjs-number-spinner
 *
 * The `sjs-` prefix is framework-reserved. No consumer component may use it.
 */

/**
 * All known SpecifyJS component names. This list covers every component
 * exported from the components-barrel and component directories.
 */
const ALL_COMPONENT_NAMES: readonly string[] = Object.freeze([
  // data
  'AnalogClock',
  'Avatar',
  'Badge',
  'Board',
  'DataGrid',
  'DigitalClock',
  'ListView',
  'Tag',
  'VirtualScroll',
  // feedback
  'Alert',
  'Banner',
  'EmptyState',
  'ProgressBar',
  'Skeleton',
  'Spinner',
  // form
  'BuildableList',
  'Button',
  'Checkbox',
  'ColorPicker',
  'ColorWheel',
  'DatePicker',
  'FileUpload',
  'MultilineField',
  'NumberSpinner',
  'RadioGroup',
  'Select',
  'Slider',
  'TextEditor',
  'TextField',
  'TimePicker',
  'Toggle',
  'FormFieldWrapper',
  // layout
  'Card',
  'DesktopBackground',
  'DraggableWindow',
  'FlexContainer',
  'Footer',
  'Grid',
  'Panel',
  'ScrollContainer',
  'Splitter',
  'Tabs',
  'WindowManagerProvider',
  // media
  'Carousel',
  'Image',
  'VideoPlayer',
  // nav
  'Accordion',
  'Breadcrumb',
  'Dock',
  'Dropdown',
  'Menubar',
  'Pagination',
  'Sidebar',
  'Stepper',
  'SystemTray',
  'Toolbar',
  'TreeNav',
  'NavWrapper',
  // overlay
  'ContextMenu',
  'Drawer',
  'Modal',
  'Popover',
  'ToastContainer',
  'Tooltip',
  // viz
  'BarGraph',
  'CartesianGraph2D',
  'ComplexGraph2D',
  'DiscreteCartesian2D',
  'LineGraph',
  'PieGraph',
  'PolarGraph2D',
  'ThreeDLayers',
  'BigNumber',
  'BlochSphere',
  'BoxPlot',
  'BubbleChart',
  'CalendarHeatMap',
  'ChordDiagram',
  'DecompositionTree',
  'ForceGraph',
  'FunnelChart',
  'GanttChart',
  'Gauge',
  'HeatMap',
  'Histogram',
  'LollipopChart',
  'Matrix',
  'Partition',
  'PivotTable',
  'RadarChart',
  'SankeyDiagram',
  'Sunburst',
  'TreeMap',
  'USStateMap',
  'VectorField',
  'WaterfallChart',
  'WordCloud',
  'VizWrapper',
  'Graph',
  'EarthGlobe',
  'ForceGraph3D',
  'Space3D',
  // analytics
  'GoogleAnalytics',
  // page
  'IDE',
  'TradingDashboard',
  'UnityDesktop',
  'WordProcessor',
  // ad
  'AdSense',
  // theme
  'ColorThemeProvider',
  'VizThemeProvider',
  // errors
  'Http400',
  'Http401',
  'Http403',
  'Http404',
  'Http405',
  'Http408',
  'Http429',
  'Http500',
  'Http502',
  'Http503',
  'Http504',
  'HttpErrorPage',
]);

/**
 * Convert a PascalCase component name to a kebab-case custom element tag name
 * with the `sjs-` prefix.
 *
 * @example
 * getTagName('Button')       // 'sjs-button'
 * getTagName('DataGrid')     // 'sjs-data-grid'
 * getTagName('NumberSpinner') // 'sjs-number-spinner'
 */
export function getTagName(componentName: string): string {
  // If already has hyphens, just lowercase and prefix
  if (componentName.includes('-')) {
    return `sjs-${componentName.toLowerCase()}`;
  }

  // Convert PascalCase to kebab-case:
  // Insert a hyphen before each uppercase letter that follows a lowercase letter or digit
  const kebab = componentName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

  return `sjs-${kebab}`;
}

/**
 * Returns the full list of all known SpecifyJS component names.
 */
export function getAllComponentNames(): readonly string[] {
  return ALL_COMPONENT_NAMES;
}

/**
 * Generate a minified inline `<script>` block that registers custom elements
 * for SpecifyJS components in the browser.
 *
 * @param usedComponents - If provided, only register these components (tree-shaking).
 *                         If omitted, register all known components.
 * @returns An HTML `<script>` string ready for injection into `<head>`.
 */
export function generateRegistrationScript(usedComponents?: string[]): string {
  const names = usedComponents ?? [...ALL_COMPONENT_NAMES];
  const registrations = names.map((name) => `r('${getTagName(name)}')`).join(';');
  return (
    '<script>' +
    'const r=a=>customElements.define(a,class extends HTMLElement{});' +
    (registrations ? registrations + ';' : '') +
    '</script>'
  );
}

/**
 * Register all known SpecifyJS custom elements in the browser.
 * For SPA use where the registration script is not injected by SSR/build tooling.
 *
 * This function is idempotent — calling it multiple times has no effect.
 * It silently skips elements that are already defined.
 */
export function registerAllElements(): void {
  if (typeof customElements === 'undefined') return;

  for (const name of ALL_COMPONENT_NAMES) {
    const tagName = getTagName(name);
    if (!customElements.get(tagName)) {
      customElements.define(tagName, class extends HTMLElement {});
    }
  }
}
