// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Security event reporting system.
 *
 * Unlike the development-only warning system in warnings.ts, security events
 * fire in ALL environments (including production). This allows host applications
 * to receive callbacks whenever SpecifyJS blocks a potentially dangerous URI
 * or CSS value, so they can log, alert, or take other action.
 *
 * Usage:
 *   import { setSecurityEventReporter } from 'specifyjs';
 *   setSecurityEventReporter((event) => myLogger.warn('Security event', event));
 */

/**
 * Describes a security event emitted by SpecifyJS when it blocks
 * potentially dangerous content (e.g. javascript: URIs, dangerous CSS).
 */
export interface SecurityEvent {
  /** Short category tag, e.g. 'blocked-uri' or 'blocked-css'. */
  type: string;
  /** Human-readable description of what was blocked and why. */
  detail: string;
  /** The HTML tag name of the element involved, if applicable. */
  element?: string;
  /** The attribute name that contained the blocked value, if applicable. */
  attribute?: string;
}

type SecurityEventReporter = (event: SecurityEvent) => void;

let currentReporter: SecurityEventReporter | null = null;

/**
 * Register a callback that will be invoked whenever SpecifyJS blocks
 * a security-sensitive value. The callback fires in ALL environments,
 * including production. Calling this again replaces the previous reporter.
 */
export function setSecurityEventReporter(callback: SecurityEventReporter): void {
  currentReporter = callback;
}

/**
 * Emit a security event. Called internally by SpecifyJS when it blocks
 * dangerous URIs or CSS values. If no reporter has been registered, the
 * event is silently dropped.
 *
 * Works in ALL environments (not gated on NODE_ENV).
 */
export function reportSecurityEvent(event: SecurityEvent): void {
  if (currentReporter !== null) {
    currentReporter(event);
  }
}

/**
 * Remove the registered security event reporter.
 * Primarily for use in tests to restore a clean state between cases.
 */
export function resetSecurityEventReporter(): void {
  currentReporter = null;
}
