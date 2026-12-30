// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Tests for registration script generation and injection (#255).
 */
import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import {
  scanForUsedTags,
  generateTreeShakenScript,
  injectRegistrationScript,
} from '../../../src/shared/element-registry';

describe('Registration script generation (#255)', () => {
  describe('scanForUsedTags', () => {
    it('finds sjs-button in HTML', () => {
      const html = '<sjs-button id="id0"><button>Click</button></sjs-button>';
      const tags = scanForUsedTags(html);
      expect(tags).toContain('sjs-button');
    });

    it('finds multiple unique tags', () => {
      const html = `
        <div>
          <sjs-button id="id0"><button>A</button></sjs-button>
          <sjs-text-field id="id1"><input type="text"/></sjs-text-field>
          <sjs-modal id="id2"><div>modal</div></sjs-modal>
        </div>
      `;
      const tags = scanForUsedTags(html);
      expect(tags).toContain('sjs-button');
      expect(tags).toContain('sjs-text-field');
      expect(tags).toContain('sjs-modal');
      expect(tags.length).toBe(3);
    });

    it('deduplicates tags', () => {
      const html = `
        <sjs-button id="id0"><button>A</button></sjs-button>
        <sjs-button id="id1"><button>B</button></sjs-button>
      `;
      const tags = scanForUsedTags(html);
      expect(tags.length).toBe(1);
      expect(tags[0]).toBe('sjs-button');
    });

    it('returns empty array for no sjs tags', () => {
      const html = '<div><span>plain html</span></div>';
      const tags = scanForUsedTags(html);
      expect(tags.length).toBe(0);
    });

    it('handles self-referencing closing tags', () => {
      const html = '<sjs-spinner id="id0"></sjs-spinner>';
      const tags = scanForUsedTags(html);
      expect(tags).toContain('sjs-spinner');
      expect(tags.length).toBe(1);
    });

    it('handles nested sjs tags', () => {
      const html = `
        <sjs-modal id="id0">
          <div>
            <sjs-button id="id1"><button>OK</button></sjs-button>
          </div>
        </sjs-modal>
      `;
      const tags = scanForUsedTags(html);
      expect(tags).toContain('sjs-modal');
      expect(tags).toContain('sjs-button');
      expect(tags.length).toBe(2);
    });
  });

  describe('generateTreeShakenScript', () => {
    it('generates script for scanned tags', () => {
      const html = '<sjs-button id="id0"><button>Click</button></sjs-button>';
      const script = generateTreeShakenScript(html);
      expect(script).toContain('<script>');
      expect(script).toContain('</script>');
      expect(script).toContain("r('sjs-button')");
    });

    it('only includes used tags', () => {
      const html = '<sjs-button id="id0"><button>Click</button></sjs-button>';
      const script = generateTreeShakenScript(html);
      expect(script).toContain("r('sjs-button')");
      expect(script).not.toContain("r('sjs-modal')");
      expect(script).not.toContain("r('sjs-data-grid')");
    });

    it('returns minimal script for no sjs tags', () => {
      const html = '<div>plain html</div>';
      const script = generateTreeShakenScript(html);
      expect(script).toContain('<script>');
      expect(script).toContain('</script>');
      expect(script).not.toContain("r('sjs-");
    });
  });

  describe('injectRegistrationScript', () => {
    it('injects script into <head>', () => {
      const html =
        '<!DOCTYPE html><html><head><title>App</title></head><body><sjs-button id="id0"><button>Click</button></sjs-button></body></html>';
      const result = injectRegistrationScript(html);
      expect(result).toContain('<head>');
      expect(result).toContain("r('sjs-button')");
      // Script should be right after <head>
      const headIdx = result.indexOf('<head>');
      const scriptIdx = result.indexOf('<script>');
      expect(scriptIdx).toBeGreaterThan(headIdx);
      expect(scriptIdx).toBeLessThan(result.indexOf('</head>'));
    });

    it('injects before existing scripts in head', () => {
      const html =
        '<!DOCTYPE html><html><head><script src="app.js"></script></head><body></body></html>';
      const result = injectRegistrationScript(html);
      const regScriptIdx = result.indexOf('const r=');
      const appScriptIdx = result.indexOf('app.js');
      expect(regScriptIdx).toBeLessThan(appScriptIdx);
    });

    it('handles HTML without head tag', () => {
      const html = '<sjs-button id="id0"><button>Click</button></sjs-button>';
      const result = injectRegistrationScript(html);
      // Should prepend the script
      expect(result.startsWith('<script>')).toBe(true);
    });

    it('only registers tags found in the HTML', () => {
      const html =
        '<!DOCTYPE html><html><head></head><body><sjs-toggle id="id0"></sjs-toggle></body></html>';
      const result = injectRegistrationScript(html);
      expect(result).toContain("r('sjs-toggle')");
      expect(result).not.toContain("r('sjs-button')");
    });

    it('returns original HTML if no sjs tags found', () => {
      const html = '<!DOCTYPE html><html><head></head><body><div>no components</div></body></html>';
      const result = injectRegistrationScript(html);
      // No registration script needed
      expect(result).toBe(html);
    });
  });
});
