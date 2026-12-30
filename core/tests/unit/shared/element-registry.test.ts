// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import {
  getTagName,
  generateRegistrationScript,
  registerAllElements,
  getAllComponentNames,
} from '../../../src/shared/element-registry';

describe('Element Registry', () => {
  describe('getTagName', () => {
    it('converts simple name to sjs-{lowercase}', () => {
      expect(getTagName('Button')).toBe('sjs-button');
    });

    it('converts two-word PascalCase to kebab-case', () => {
      expect(getTagName('DataGrid')).toBe('sjs-data-grid');
    });

    it('converts multi-word PascalCase to kebab-case', () => {
      expect(getTagName('NumberSpinner')).toBe('sjs-number-spinner');
    });

    it('converts TextField correctly (not split between Text and Field)', () => {
      expect(getTagName('TextField')).toBe('sjs-text-field');
    });

    it('converts single-word lowercase name', () => {
      expect(getTagName('toggle')).toBe('sjs-toggle');
    });

    it('handles already-kebab-case input', () => {
      expect(getTagName('data-grid')).toBe('sjs-data-grid');
    });

    it('converts consecutive uppercase (abbreviations)', () => {
      // HTMLParser → sjs-html-parser
      expect(getTagName('HTMLParser')).toBe('sjs-htmlparser');
    });

    it('handles single character component name', () => {
      expect(getTagName('A')).toBe('sjs-a');
    });

    it('converts AnalogClock correctly', () => {
      expect(getTagName('AnalogClock')).toBe('sjs-analog-clock');
    });

    it('converts DigitalClock correctly', () => {
      expect(getTagName('DigitalClock')).toBe('sjs-digital-clock');
    });

    it('converts VirtualScroll correctly', () => {
      expect(getTagName('VirtualScroll')).toBe('sjs-virtual-scroll');
    });

    it('converts ProgressBar correctly', () => {
      expect(getTagName('ProgressBar')).toBe('sjs-progress-bar');
    });

    it('converts ColorPicker correctly', () => {
      expect(getTagName('ColorPicker')).toBe('sjs-color-picker');
    });

    it('converts FlexContainer correctly', () => {
      expect(getTagName('FlexContainer')).toBe('sjs-flex-container');
    });

    it('converts VideoPlayer correctly', () => {
      expect(getTagName('VideoPlayer')).toBe('sjs-video-player');
    });

    it('converts ContextMenu correctly', () => {
      expect(getTagName('ContextMenu')).toBe('sjs-context-menu');
    });

    it('handles names starting with digits', () => {
      // These component names start with digits (unusual but valid)
      expect(getTagName('3dLayers')).toBe('sjs-3d-layers');
    });

    it('is deterministic — same input always gives same output', () => {
      const result1 = getTagName('NumberSpinner');
      const result2 = getTagName('NumberSpinner');
      expect(result1).toBe(result2);
    });

    it('always starts with sjs- prefix', () => {
      const names = ['Button', 'DataGrid', 'Modal', 'Toggle', 'TextField'];
      for (const name of names) {
        expect(getTagName(name).startsWith('sjs-')).toBe(true);
      }
    });

    it('produces valid custom element tag names (contains hyphen)', () => {
      const names = ['Button', 'DataGrid', 'Modal', 'Toggle'];
      for (const name of names) {
        const tag = getTagName(name);
        expect(tag.includes('-')).toBe(true);
      }
    });
  });

  describe('getAllComponentNames', () => {
    it('returns an array of component names', () => {
      const names = getAllComponentNames();
      expect(Array.isArray(names)).toBe(true);
      expect(names.length).toBeGreaterThan(60);
    });

    it('includes known components', () => {
      const names = getAllComponentNames();
      expect(names).toContain('Button');
      expect(names).toContain('DataGrid');
      expect(names).toContain('Modal');
      expect(names).toContain('Toggle');
      expect(names).toContain('Spinner');
    });

    it('returns frozen array (immutable)', () => {
      const names = getAllComponentNames();
      expect(Object.isFrozen(names)).toBe(true);
    });
  });

  describe('generateRegistrationScript', () => {
    it('returns a <script> block', () => {
      const script = generateRegistrationScript();
      expect(script.startsWith('<script>')).toBe(true);
      expect(script.endsWith('</script>')).toBe(true);
    });

    it('contains the minified helper pattern', () => {
      const script = generateRegistrationScript();
      expect(script).toContain('const r=a=>customElements.define(a,class extends HTMLElement{});');
    });

    it('registers all components when no filter provided', () => {
      const script = generateRegistrationScript();
      const names = getAllComponentNames();
      for (const name of names) {
        const tag = getTagName(name);
        expect(script).toContain(`r('${tag}')`);
      }
    });

    it('registers only specified components when filtered', () => {
      const script = generateRegistrationScript(['Button', 'Modal']);
      expect(script).toContain("r('sjs-button')");
      expect(script).toContain("r('sjs-modal')");
      // Should NOT contain other components
      expect(script).not.toContain("r('sjs-toggle')");
      expect(script).not.toContain("r('sjs-data-grid')");
    });

    it('returns script with no registrations for empty array', () => {
      const script = generateRegistrationScript([]);
      expect(script).toContain('<script>');
      expect(script).toContain('</script>');
      // Should contain the helper but no r() calls
      expect(script).toContain('const r=');
      expect(script).not.toContain("r('sjs-");
    });

    it('handles single component filter', () => {
      const script = generateRegistrationScript(['Toggle']);
      expect(script).toContain("r('sjs-toggle')");
    });
  });

  describe('registerAllElements', () => {
    it('does not throw on first call', () => {
      expect(() => registerAllElements()).not.toThrow();
    });

    it('is idempotent — second call does not throw', () => {
      registerAllElements();
      expect(() => registerAllElements()).not.toThrow();
    });

    it('is idempotent — third call does not throw', () => {
      registerAllElements();
      registerAllElements();
      expect(() => registerAllElements()).not.toThrow();
    });
  });
});
