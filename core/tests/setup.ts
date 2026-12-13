// Test setup
// DOM environment is configured in setup-nogginlessdom.ts

// Disable component ID assignment by default in tests to avoid
// breaking existing innerHTML assertions. Tests that specifically
// validate component IDs should call setComponentIdsEnabled(true).
import { setComponentIdsEnabled } from '../src/shared/component-registry';
setComponentIdsEnabled(false);

// Enable nogginlessdom test coverage tracking for DOM, CSS, and behavior.
// Coverage report is checked in tests/coverage-gate.test.ts.
import { enableTestCoverage } from '@asymmetric-effort/nogginlessdom';

enableTestCoverage({
  dom: true,
  css: true,
  thresholds: {
    dom: { elements: 98, events: 98 },
    css: 98,
  },
});
