// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Coverage gate — verifies nogginlessdom test coverage thresholds.
 *
 * This test runs after all other tests (sorted last alphabetically by
 * convention — "coverage-gate" sorts after component tests).
 * It reads the accumulated coverage report and fails if DOM, CSS,
 * or event coverage is below 98%.
 */

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import {
  getTestCoverageReport,
  formatTestCoverageReport,
  isTestCoverageEnabled,
} from '@asymmetric-effort/nogginlessdom';

describe('Test coverage gate (#212)', () => {
  it('test coverage tracking is enabled', () => {
    expect(isTestCoverageEnabled()).toBe(true);
  });

  it('coverage report is available', () => {
    const report = getTestCoverageReport();
    expect(report).toBeTruthy();
    expect(report.dom).toBeTruthy();
    expect(report.css).toBeTruthy();
  });

  it('DOM element coverage meets 98% threshold', () => {
    const report = getTestCoverageReport();
    const { elementsCreated, elementsAsserted, coverage, untestedElements } = report.dom;

    if (elementsCreated > 0) {
      expect(
        coverage,
        `DOM element coverage ${coverage.toFixed(1)}% < 98%. ` +
          `${elementsAsserted}/${elementsCreated} elements asserted. ` +
          `Untested: ${untestedElements.slice(0, 10).join(', ')}`,
      ).toBeGreaterThanOrEqual(98);
    }
  });

  it('DOM event coverage meets 98% threshold', () => {
    const report = getTestCoverageReport();
    const { eventsDispatched, eventsAsserted, eventCoverage, untestedEvents } = report.dom;

    if (eventsDispatched > 0) {
      expect(
        eventCoverage,
        `DOM event coverage ${eventCoverage.toFixed(1)}% < 98%. ` +
          `${eventsAsserted}/${eventsDispatched} events asserted. ` +
          `Untested: ${untestedEvents.slice(0, 10).join(', ')}`,
      ).toBeGreaterThanOrEqual(98);
    }
  });

  it('CSS property coverage meets 98% threshold', () => {
    const report = getTestCoverageReport();
    const { propertiesSet, propertiesAsserted, coverage, untested } = report.css;

    if (propertiesSet > 0) {
      expect(
        coverage,
        `CSS coverage ${coverage.toFixed(1)}% < 98%. ` +
          `${propertiesAsserted}/${propertiesSet} properties asserted. ` +
          `Untested: ${untested.slice(0, 10).join(', ')}`,
      ).toBeGreaterThanOrEqual(98);
    }
  });

  it('prints coverage summary', () => {
    const report = getTestCoverageReport();
    const summary = formatTestCoverageReport(report);
    // eslint-disable-next-line no-console
    console.log('\n' + summary);
    expect(summary).toBeTruthy();
  });
});
