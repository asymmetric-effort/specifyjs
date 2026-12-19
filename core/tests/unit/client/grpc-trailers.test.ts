// ============================================================================
// gRPC-Web trailer parsing tests (#234)
// ============================================================================

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import { parseGrpcTrailers, GrpcError } from '../../../src/client/protobuf';

describe('parseGrpcTrailers (#234)', () => {
  it('parses grpc-status 0 from trailer bytes', () => {
    const trailerText = 'grpc-status:0\r\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['grpc-status']).toBe('0');
  });

  it('parses grpc-status and grpc-message', () => {
    const trailerText = 'grpc-status:5\r\ngrpc-message:not found\r\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['grpc-status']).toBe('5');
    expect(result['grpc-message']).toBe('not found');
  });

  it('decodes percent-encoded grpc-message', () => {
    const trailerText = 'grpc-status:3\r\ngrpc-message:site%20not%20found\r\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['grpc-message']).toBe('site not found');
  });

  it('handles trailing newline without \\r', () => {
    const trailerText = 'grpc-status:0\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['grpc-status']).toBe('0');
  });

  it('preserves extra trailer metadata', () => {
    const trailerText = 'grpc-status:0\r\nmy-trailer:value\r\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['my-trailer']).toBe('value');
  });

  it('returns empty object for empty bytes', () => {
    const result = parseGrpcTrailers(new Uint8Array(0));
    expect(Object.keys(result).length).toBe(0);
  });
});

describe('GrpcError (#234)', () => {
  it('has code, message, and metadata', () => {
    const err = new GrpcError(5, 'not found', { 'grpc-status': '5' });
    expect(err.code).toBe(5);
    expect(err.message).toBe('not found');
    expect(err.metadata['grpc-status']).toBe('5');
  });

  it('is an instance of Error', () => {
    const err = new GrpcError(2, 'unknown');
    expect(err instanceof Error).toBe(true);
  });

  it('has name GrpcError', () => {
    const err = new GrpcError(0, 'ok');
    expect(err.name).toBe('GrpcError');
  });
});
