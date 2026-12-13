// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * WCAG AA contrast integration test (#221).
 *
 * Renders every non-viz component under all 5 palettes and verifies that
 * the first text-containing element meets WCAG AA contrast requirements.
 */

import { describe, it, expect, afterEach, vi } from '@asymmetric-effort/nogginlessdom';
import { createElement } from '../../src/index';
import {
  ALL_PALETTES,
  renderWithPalette,
  cleanup,
  checkElementContrast,
} from '../helpers/wcag-contrast';

// ── Form components ──────────────────────────────────────────────────────────
import { Button } from '../../../../components/form/button/src/index';
import { Toggle } from '../../../../components/form/toggle/src/index';
import { TextField } from '../../../../components/form/textfield/src/index';
import { Checkbox } from '../../../../components/form/checkbox/src/index';
import { RadioGroup } from '../../../../components/form/radio/src/index';
import { Select } from '../../../../components/form/select/src/index';
import { Slider } from '../../../../components/form/slider/src/index';
import { NumberSpinner } from '../../../../components/form/number-spinner/src/index';
import { ColorPicker } from '../../../../components/form/color-picker/src/index';
import { DatePicker } from '../../../../components/form/datepicker/src/index';
import { TimePicker } from '../../../../components/form/timepicker/src/index';
import { FileUpload } from '../../../../components/form/file-upload/src/index';
import { MultilineField } from '../../../../components/form/multiline/src/index';
import { TextEditor } from '../../../../components/form/texteditor/src/index';
import { BuildableList } from '../../../../components/form/buildable-list/src/index';
import { FormFieldWrapper } from '../../../../components/form/wrapper/src/index';
import { ColorWheel } from '../../../../components/form/color-wheel/src/index';

// ── Data components ──────────────────────────────────────────────────────────
import { Badge } from '../../../../components/data/badge/src/index';
import { Tag } from '../../../../components/data/tag/src/index';
import { DataGrid } from '../../../../components/data/data-grid/src/index';
import { Avatar } from '../../../../components/data/avatar/src/index';
import { ListView } from '../../../../components/data/list-view/src/index';
import { VirtualScroll } from '../../../../components/data/virtual-scroll/src/index';
import { DigitalClock } from '../../../../components/data/digital-clock/src/index';
// AnalogClock renders SVG only — no text nodes to contrast-check; skipped below.
import { Board, DEFAULT_BOARD_STATE } from '../../../../components/data/board/src/index';

// ── Feedback components ──────────────────────────────────────────────────────
import { Alert } from '../../../../components/feedback/alert/src/index';
import { ProgressBar } from '../../../../components/feedback/progress-bar/src/index';
import { Spinner } from '../../../../components/feedback/spinner/src/index';
import { Skeleton } from '../../../../components/feedback/skeleton/src/index';
import { EmptyState } from '../../../../components/feedback/empty-state/src/index';
import { Banner } from '../../../../components/feedback/banner/src/index';

// ── Layout components ────────────────────────────────────────────────────────
import { Card } from '../../../../components/layout/card/src/index';
import { FlexContainer } from '../../../../components/layout/flex-container/src/index';
import { Grid } from '../../../../components/layout/grid/src/index';
import { Panel } from '../../../../components/layout/panel/src/index';
import { ScrollContainer } from '../../../../components/layout/scroll-container/src/index';
import { Splitter } from '../../../../components/layout/splitter/src/index';
import { Tabs } from '../../../../components/layout/tabs/src/index';
import { Footer } from '../../../../components/layout/footer/src/index';

// ── Media components ─────────────────────────────────────────────────────────
import { Carousel } from '../../../../components/media/carousel/src/index';
import { Image } from '../../../../components/media/image/src/index';
import { VideoPlayer } from '../../../../components/media/video-player/src/index';

// ── Nav components ───────────────────────────────────────────────────────────
import { Accordion } from '../../../../components/nav/accordion/src/index';
import { Breadcrumb } from '../../../../components/nav/breadcrumb/src/index';
import { Dock } from '../../../../components/nav/dock/src/index';
import { Dropdown } from '../../../../components/nav/dropdown/src/index';
import { Menubar } from '../../../../components/nav/menubar/src/index';
import { Pagination } from '../../../../components/nav/pagination/src/index';
import { Sidebar } from '../../../../components/nav/sidebar/src/index';
import { Stepper } from '../../../../components/nav/stepper/src/index';
import { SystemTray } from '../../../../components/nav/system-tray/src/index';
import { Toolbar } from '../../../../components/nav/toolbar/src/index';
import { TreeNav } from '../../../../components/nav/treenav/src/index';
import { NavWrapper } from '../../../../components/nav/wrapper/src/index';

// ── Overlay components ───────────────────────────────────────────────────────
import { ContextMenu } from '../../../../components/overlay/context-menu/src/index';
import { Drawer } from '../../../../components/overlay/drawer/src/index';
import { Modal } from '../../../../components/overlay/modal/src/index';
import { Popover } from '../../../../components/overlay/popover/src/index';
import { ToastContainer, createToaster } from '../../../../components/overlay/toast/src/index';
import { Tooltip } from '../../../../components/overlay/tooltip/src/index';

// ── Component entry type ─────────────────────────────────────────────────────

interface ComponentEntry {
  name: string;
  render: () => unknown; // returns vnode
  selector?: string; // CSS selector for the text element (default: first child element)
  size?: 'normal' | 'large';
}

// ── Shared minimal fixtures ──────────────────────────────────────────────────

const noop = vi.fn();

const COMPONENTS: ComponentEntry[] = [
  // ── Form (17) ─────────────────────────────────────────────────────────────
  {
    name: 'Button',
    render: () => createElement(Button, null, 'Click'),
    selector: 'button',
  },
  {
    name: 'Toggle',
    render: () => createElement(Toggle, { checked: false, onChange: noop }, null),
    selector: "[role='switch']",
  },
  {
    name: 'TextField',
    render: () => createElement(TextField, { value: 'Hello', onChange: noop }, null),
    selector: 'input',
  },
  {
    name: 'Checkbox',
    render: () =>
      createElement(Checkbox, { checked: false, onChange: noop, label: 'Check me' }, null),
    selector: 'label',
  },
  {
    name: 'RadioGroup',
    render: () =>
      createElement(
        RadioGroup,
        {
          name: 'test-radio',
          options: [{ value: 'a', label: 'Option A' }],
          value: 'a',
          onChange: noop,
        },
        null,
      ),
    selector: 'label',
  },
  {
    name: 'Select',
    render: () =>
      createElement(
        Select,
        {
          options: [{ value: '1', label: 'One' }],
          value: '1',
          onChange: noop,
        },
        null,
      ),
    selector: "[role='combobox'], button, div",
  },
  {
    name: 'Slider',
    render: () => createElement(Slider, { value: 50, onChange: noop }, null),
    selector: "[role='slider'], div",
  },
  {
    name: 'NumberSpinner',
    render: () => createElement(NumberSpinner, { value: 1, onChange: noop }, null),
    selector: 'input',
  },
  {
    name: 'ColorPicker',
    render: () => createElement(ColorPicker, { value: '#ff0000', onChange: noop }, null),
    selector: 'div',
  },
  {
    name: 'DatePicker',
    render: () => createElement(DatePicker, { value: '2026-01-01', onChange: noop }, null),
    selector: 'input, button, div',
  },
  {
    name: 'TimePicker',
    render: () => createElement(TimePicker, { value: '09:00', onChange: noop }, null),
    selector: 'input, button, div',
  },
  {
    name: 'FileUpload',
    render: () => createElement(FileUpload, { onChange: noop }, null),
    selector: 'div',
  },
  {
    name: 'MultilineField',
    render: () => createElement(MultilineField, { value: 'Some text', onChange: noop }, null),
    selector: 'textarea',
  },
  {
    name: 'TextEditor',
    render: () => createElement(TextEditor, { value: '<p>Hello</p>', onChange: noop }, null),
    selector: '[contenteditable], div',
  },
  {
    name: 'BuildableList',
    render: () => createElement(BuildableList, { value: ['item1'], onChange: noop }, null),
    selector: 'div',
  },
  {
    name: 'FormFieldWrapper',
    render: () =>
      createElement(
        FormFieldWrapper,
        { label: 'My Field', htmlFor: 'my-field' },
        createElement('input', { id: 'my-field', type: 'text' }, null),
      ),
    selector: 'label',
  },
  {
    // ColorWheel renders a swatch + optional hex label — no SVG/canvas
    name: 'ColorWheel',
    render: () =>
      createElement(ColorWheel, { value: '#00aaff', onChange: noop, showLabel: true }, null),
    selector: 'div',
  },

  // ── Data (9) ──────────────────────────────────────────────────────────────
  {
    name: 'Badge',
    render: () => createElement(Badge, { count: 5 }, 'Notify'),
    selector: 'span, div',
  },
  {
    name: 'Tag',
    render: () => createElement(Tag, { label: 'React' }, null),
    selector: 'span, div',
  },
  {
    name: 'DataGrid',
    render: () =>
      createElement(
        DataGrid,
        {
          columns: [{ key: 'name', header: 'Name' }],
          data: [{ name: 'Alice' }],
        },
        null,
      ),
    selector: 'th, td, div',
  },
  {
    name: 'Avatar',
    render: () => createElement(Avatar, { name: 'Jane Doe', size: 'md' }, null),
    selector: 'span, div',
  },
  {
    name: 'ListView',
    render: () =>
      createElement(
        ListView,
        {
          items: ['Alpha'],
          renderItem: (item: unknown) => createElement('span', null, String(item)),
          keyExtractor: (_item: unknown, i: number) => String(i),
        },
        null,
      ),
    selector: 'span, li, div',
  },
  {
    name: 'VirtualScroll',
    render: () =>
      createElement(
        VirtualScroll,
        {
          items: ['Row 1', 'Row 2'],
          renderItem: (item: unknown) => createElement('div', null, String(item)),
          itemHeight: 32,
          height: '200px',
        },
        null,
      ),
    selector: 'div',
  },
  {
    name: 'DigitalClock',
    render: () => createElement(DigitalClock, { format: '24h' }, null),
    selector: 'div, span',
  },
  // AnalogClock — SVG-only component, no text nodes suitable for contrast check.
  // Skipped intentionally.
  {
    name: 'Board',
    render: () => createElement(Board, { state: DEFAULT_BOARD_STATE, dispatch: noop }, null),
    selector: 'div',
  },

  // ── Feedback (6) ──────────────────────────────────────────────────────────
  {
    name: 'Alert',
    render: () => createElement(Alert, { type: 'info', title: 'Info', message: 'All good.' }, null),
    selector: 'div',
  },
  {
    name: 'ProgressBar',
    render: () => createElement(ProgressBar, { value: 60, showLabel: true }, null),
    selector: 'div',
  },
  {
    // Spinner is SVG/CSS — check the accessible label span if present, else outer div.
    name: 'Spinner',
    render: () => createElement(Spinner, { size: 'md', label: 'Loading...' }, null),
    selector: 'span, div',
  },
  {
    name: 'Skeleton',
    render: () => createElement(Skeleton, { variant: 'text', width: '200px' }, null),
    selector: 'div, span',
  },
  {
    name: 'EmptyState',
    render: () =>
      createElement(
        EmptyState,
        { icon: '📭', title: 'Nothing here', description: 'Add items.' },
        null,
      ),
    selector: 'div',
  },
  {
    name: 'Banner',
    render: () =>
      createElement(Banner, { severity: 'info', message: 'System maintenance scheduled.' }, null),
    selector: 'div',
  },

  // ── Layout (8) ────────────────────────────────────────────────────────────
  {
    name: 'Card',
    render: () =>
      createElement(Card, { title: 'Card Title' }, createElement('p', null, 'Card body')),
    selector: 'div',
  },
  {
    name: 'FlexContainer',
    render: () =>
      createElement(
        FlexContainer,
        { direction: 'row', gap: '8px' },
        createElement('span', null, 'Item'),
      ),
    selector: 'span',
  },
  {
    name: 'Grid',
    render: () =>
      createElement(Grid, { columns: 2, gap: '8px' }, createElement('span', null, 'Cell')),
    selector: 'span',
  },
  {
    name: 'Panel',
    render: () =>
      createElement(Panel, { title: 'Panel Title' }, createElement('p', null, 'Content')),
    selector: 'div',
  },
  {
    name: 'ScrollContainer',
    render: () =>
      createElement(
        ScrollContainer,
        { maxHeight: '200px' },
        createElement('p', null, 'Scrollable content'),
      ),
    selector: 'p',
  },
  {
    name: 'Splitter',
    render: () =>
      createElement(
        Splitter,
        { direction: 'horizontal', initialSplit: 50 },
        ...[createElement('div', null, 'Left pane'), createElement('div', null, 'Right pane')],
      ),
    selector: 'div',
  },
  {
    name: 'Tabs',
    render: () =>
      createElement(
        Tabs,
        {
          tabs: [
            {
              id: 'tab1',
              label: 'Tab One',
              content: createElement('p', null, 'Tab 1 content'),
            },
          ],
          activeTab: 'tab1',
        },
        null,
      ),
    selector: "[role='tab'], div",
  },
  {
    name: 'Footer',
    render: () =>
      createElement(
        Footer,
        {
          center: createElement('span', null, '© 2026 Asymmetric Effort'),
        },
        null,
      ),
    selector: 'span, div',
  },

  // ── Media (3) ─────────────────────────────────────────────────────────────
  {
    name: 'Carousel',
    render: () =>
      createElement(
        Carousel,
        {
          items: [
            {
              content: createElement('div', null, 'Slide 1'),
              caption: 'First slide',
            },
          ],
        },
        null,
      ),
    selector: 'div',
  },
  {
    // Image renders an <img> element — alt text is not visible text.
    // The loading/error state may render a visible fallback span.
    name: 'Image',
    render: () =>
      createElement(Image, { src: 'https://example.com/photo.jpg', alt: 'Test image' }, null),
    selector: 'span, div',
  },
  {
    // VideoPlayer renders a <video> + control bar with text buttons.
    name: 'VideoPlayer',
    render: () =>
      createElement(VideoPlayer, { src: 'https://example.com/video.mp4', controls: true }, null),
    selector: 'button, div',
  },

  // ── Nav (12) ──────────────────────────────────────────────────────────────
  {
    name: 'Accordion',
    render: () =>
      createElement(
        Accordion,
        {
          sections: [
            {
              id: 's1',
              header: 'Section 1',
              content: createElement('p', null, 'Body text'),
            },
          ],
          defaultExpanded: ['s1'],
        },
        null,
      ),
    selector: 'button, div',
  },
  {
    name: 'Breadcrumb',
    render: () =>
      createElement(
        Breadcrumb,
        {
          items: [
            { label: 'Home', href: '/' },
            { label: 'Products', href: '/products' },
            { label: 'Widget' },
          ],
        },
        null,
      ),
    selector: 'span, a, li',
  },
  {
    name: 'Dock',
    render: () =>
      createElement(
        Dock,
        {
          items: [
            { id: 'files', icon: '📁', label: 'Files' },
            { id: 'term', icon: '💻', label: 'Terminal' },
          ],
          position: 'left',
        },
        null,
      ),
    selector: 'div',
  },
  {
    name: 'Dropdown',
    render: () =>
      createElement(
        Dropdown,
        {
          label: 'Options',
          items: [
            { id: 'edit', label: 'Edit' },
            { id: 'delete', label: 'Delete' },
          ],
        },
        null,
      ),
    selector: 'button',
  },
  {
    name: 'Menubar',
    render: () =>
      createElement(
        Menubar,
        {
          menus: [
            {
              label: 'File',
              items: [{ label: 'New', onClick: noop }],
            },
          ],
        },
        null,
      ),
    selector: 'button, div',
  },
  {
    name: 'Pagination',
    render: () =>
      createElement(
        Pagination,
        {
          total: 100,
          pageSize: 10,
          currentPage: 1,
          onChange: noop,
        },
        null,
      ),
    selector: 'button, span',
  },
  {
    name: 'Sidebar',
    render: () =>
      createElement(
        Sidebar,
        {
          items: [
            { id: 'home', label: 'Home', icon: '🏠' },
            { id: 'settings', label: 'Settings', icon: '⚙️' },
          ],
          selectedId: 'home',
          onSelect: noop,
        },
        null,
      ),
    selector: 'div, span',
  },
  {
    name: 'Stepper',
    render: () =>
      createElement(
        Stepper,
        {
          steps: [{ label: 'Account' }, { label: 'Profile' }, { label: 'Review' }],
          currentStep: 1,
        },
        null,
      ),
    selector: 'div, span',
  },
  {
    name: 'SystemTray',
    render: () => createElement(SystemTray, { activeAppName: 'Terminal' }, null),
    selector: 'div, span',
  },
  {
    name: 'Toolbar',
    render: () =>
      createElement(
        Toolbar,
        {
          items: [
            { id: 'bold', label: 'Bold', type: 'button', onClick: noop },
            { id: 'italic', label: 'Italic', type: 'button', onClick: noop },
          ],
        },
        null,
      ),
    selector: 'button, div',
  },
  {
    name: 'TreeNav',
    render: () =>
      createElement(
        TreeNav,
        {
          root: {
            id: 'root',
            label: 'Root',
            expanded: true,
            children: [{ id: 'child1', label: 'Child 1' }],
          },
        },
        null,
      ),
    selector: 'div, span',
  },
  {
    name: 'NavWrapper',
    render: () =>
      createElement(
        NavWrapper,
        { ariaLabel: 'Main nav', orientation: 'horizontal' },
        createElement('span', null, 'Nav item'),
      ),
    selector: 'span, nav',
  },

  // ── Overlay (6) ───────────────────────────────────────────────────────────
  {
    name: 'ContextMenu',
    render: () =>
      createElement(
        ContextMenu,
        {
          items: [
            { label: 'Copy', onClick: noop },
            { label: 'Paste', onClick: noop },
          ],
        },
        createElement('div', null, 'Right-click me'),
      ),
    selector: 'div',
  },
  {
    name: 'Drawer',
    render: () =>
      createElement(
        Drawer,
        { open: true, onClose: noop, title: 'Drawer Title' },
        createElement('p', null, 'Drawer content'),
      ),
    selector: 'div',
  },
  {
    name: 'Modal',
    render: () =>
      createElement(
        Modal,
        { open: true, onClose: noop, title: 'Modal Title' },
        createElement('p', null, 'Modal body'),
      ),
    selector: 'div',
  },
  {
    name: 'Popover',
    render: () =>
      createElement(
        Popover,
        {
          trigger: createElement('button', null, 'Open'),
          content: createElement('div', null, 'Popover content'),
          open: true,
        },
        null,
      ),
    selector: 'button, div',
  },
  {
    name: 'Toast (ToastContainer)',
    render: () => {
      const toaster = createToaster();
      toaster.toast('Hello world', { type: 'info', duration: 0 });
      return createElement(ToastContainer, { toaster }, null);
    },
    selector: 'div',
  },
  {
    name: 'Tooltip',
    render: () =>
      createElement(Tooltip, { text: 'Helpful tip' }, createElement('button', null, 'Hover me')),
    selector: 'button',
  },
];

// ── Test runner ──────────────────────────────────────────────────────────────

const containers: HTMLElement[] = [];

afterEach(() => {
  while (containers.length) {
    cleanup(containers.pop()!);
  }
});

for (const [paletteName, palette] of ALL_PALETTES) {
  describe(`WCAG AA contrast — ${paletteName} palette`, () => {
    for (const comp of COMPONENTS) {
      it(`${comp.name} text meets AA contrast`, () => {
        const c = renderWithPalette(palette, comp.render());
        containers.push(c);

        const selector = comp.selector ?? '*';
        const el = c.querySelector(selector);

        if (el) {
          const result = checkElementContrast(el as HTMLElement, comp.size ?? 'normal');
          if (result) {
            expect(
              result.pass,
              `${comp.name} [${paletteName}]: ${result.fg} on ${result.bg} = ${result.ratio.toFixed(2)}:1`,
            ).toBe(true);
          }
        }
      });
    }
  });
}
