// ============================================================================
// SpecifyJS Protobuf / gRPC-Web Client
// Zero third-party dependencies — wire format implemented from scratch.
// ============================================================================
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { useState, useEffect, useCallback, useRef } from '../hooks/index';
import { assertSecureUrl } from '../shared/secure-fetch';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FieldType =
  | 'int32'
  | 'uint32'
  | 'sint32'
  | 'fixed32'
  | 'sfixed32'
  | 'int64'
  | 'uint64'
  | 'sint64'
  | 'fixed64'
  | 'sfixed64'
  | 'float'
  | 'float64'
  | 'string'
  | 'bool'
  | 'bytes'
  | 'enum'
  | 'message'
  | 'map';

export interface FieldDescriptor {
  tag: number;
  type: FieldType;
  repeated?: boolean;
  /** For type: 'message' — the nested MessageType */
  messageType?: MessageType<any>;
  /** For type: 'map' — key type (string or integer) */
  mapKeyType?: FieldType;
  /** For type: 'map' — value type */
  mapValueType?: FieldType;
  /** For type: 'map' with message values */
  mapValueMessageType?: MessageType<any>;
}

export type FieldMap = Record<string, FieldDescriptor>;

export interface MessageType<T> {
  name: string;
  fields: FieldMap;
  encode(obj: T): Uint8Array;
  decode(bytes: Uint8Array): T;
}

export interface GrpcWebClientConfig {
  baseURL: string;
  headers?: Record<string, string>;
  /** Maximum allowed gRPC message size in bytes. Defaults to 4 MB. */
  maxMessageSize?: number;
}

/** Default maximum message size: 4 MB. */
export const DEFAULT_MAX_MESSAGE_SIZE = 4 * 1024 * 1024;

/** Handlers for a server-streaming gRPC call (#232). */
export interface StreamHandlers<Res> {
  onMessage: (message: Res) => void;
  onEnd: (status: number, metadata: Record<string, string>) => void;
  onError: (error: GrpcError) => void;
}

/** Handle returned by serverStream — call cancel() to abort. */
export interface StreamHandle {
  cancel: () => void;
}

export interface GrpcWebClient {
  unary<Req, Res>(
    service: string,
    method: string,
    reqType: MessageType<Req>,
    resType: MessageType<Res>,
    request: Req,
  ): Promise<Res>;

  /** Server-streaming call (#232). */
  serverStream<Req, Res>(
    service: string,
    method: string,
    reqType: MessageType<Req>,
    resType: MessageType<Res>,
    request: Req,
    handlers: StreamHandlers<Res>,
  ): StreamHandle;
}

export interface UseProtoResult<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

// ---------------------------------------------------------------------------
// Varint helpers
// ---------------------------------------------------------------------------

/** Encode an unsigned 32-bit integer as a varint into an array of bytes. */
export function encodeVarint(value: number): number[] {
  const bytes: number[] = [];
  // Treat as unsigned 32-bit
  let v = value >>> 0;
  while (v > 0x7f) {
    bytes.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  bytes.push(v & 0x7f);
  return bytes;
}

/** Decode a varint from a Uint8Array starting at `offset`. Returns [value, newOffset]. */
export function decodeVarint(bytes: Uint8Array, offset: number): [number, number] {
  let result = 0;
  let shift = 0;
  let pos = offset;
  while (pos < bytes.length) {
    const b = bytes[pos]!;
    result |= (b & 0x7f) << shift;
    pos++;
    if ((b & 0x80) === 0) {
      return [result >>> 0, pos];
    }
    shift += 7;
    if (shift >= 35) {
      throw new Error('Varint too long');
    }
  }
  throw new Error('Unexpected end of data while decoding varint');
}

// ---------------------------------------------------------------------------
// 64-bit varint helpers (#233)
// ---------------------------------------------------------------------------

/** Encode a bigint as a 64-bit varint (up to 10 bytes). */
export function encodeVarint64(value: bigint): number[] {
  const bytes: number[] = [];
  // Convert to unsigned 64-bit representation
  let v = BigInt.asUintN(64, value);
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v > 0n) b |= 0x80;
    bytes.push(b);
  } while (v > 0n);
  return bytes;
}

/** Decode a 64-bit varint from bytes. Returns [bigint, newOffset]. */
export function decodeVarint64(bytes: Uint8Array, offset: number): [bigint, number] {
  let result = 0n;
  let shift = 0n;
  let pos = offset;
  while (pos < bytes.length) {
    const b = bytes[pos]!;
    result |= BigInt(b & 0x7f) << shift;
    pos++;
    if ((b & 0x80) === 0) {
      return [result, pos];
    }
    shift += 7n;
    if (shift >= 70n) {
      throw new Error('Varint too long');
    }
  }
  throw new Error('Unexpected end of data while decoding varint64');
}

/** ZigZag encode a signed 64-bit value. */
function zigzagEncode64(n: bigint): bigint {
  return (n << 1n) ^ (n >> 63n);
}

/** ZigZag decode an unsigned 64-bit varint to signed. */
function zigzagDecode64(n: bigint): bigint {
  return (n >> 1n) ^ -(n & 1n);
}

// ---------------------------------------------------------------------------
// Wire-type helpers
// ---------------------------------------------------------------------------

const WIRE_VARINT = 0;
const WIRE_64BIT = 1;
const WIRE_LENGTH_DELIMITED = 2;
const WIRE_32BIT = 5;

function wireTypeFor(type: FieldType): number {
  switch (type) {
    case 'int32':
    case 'uint32':
    case 'sint32':
    case 'int64':
    case 'uint64':
    case 'sint64':
    case 'bool':
    case 'enum':
      return WIRE_VARINT;
    case 'fixed32':
    case 'sfixed32':
    case 'float':
      return WIRE_32BIT;
    case 'float64':
    case 'fixed64':
    case 'sfixed64':
      return WIRE_64BIT;
    case 'string':
    case 'bytes':
    case 'message':
    case 'map':
      return WIRE_LENGTH_DELIMITED;
  }
}

// ---------------------------------------------------------------------------
// Field encoding
// ---------------------------------------------------------------------------

function encodeFieldKey(tag: number, wireType: number): number[] {
  return encodeVarint((tag << 3) | wireType);
}

function encodeFieldValue(type: FieldType, value: unknown, descriptor?: FieldDescriptor): number[] {
  switch (type) {
    case 'int32':
      return encodeVarint((value as number) | 0);
    case 'uint32':
    case 'enum':
      return encodeVarint((value as number) >>> 0);
    case 'sint32': {
      const n = value as number;
      return encodeVarint(((n << 1) ^ (n >> 31)) >>> 0);
    }
    case 'bool':
      return encodeVarint(value ? 1 : 0);
    case 'int64':
    case 'uint64':
      return encodeVarint64(value as bigint);
    case 'sint64':
      return encodeVarint64(zigzagEncode64(value as bigint));
    case 'fixed32': {
      const buf = new ArrayBuffer(4);
      new DataView(buf).setUint32(0, (value as number) >>> 0, true);
      return Array.from(new Uint8Array(buf));
    }
    case 'sfixed32': {
      const buf = new ArrayBuffer(4);
      new DataView(buf).setInt32(0, value as number, true);
      return Array.from(new Uint8Array(buf));
    }
    case 'float': {
      const buf = new ArrayBuffer(4);
      new DataView(buf).setFloat32(0, value as number, true);
      return Array.from(new Uint8Array(buf));
    }
    case 'float64': {
      const buf = new ArrayBuffer(8);
      new DataView(buf).setFloat64(0, value as number, true);
      return Array.from(new Uint8Array(buf));
    }
    case 'fixed64': {
      const buf = new ArrayBuffer(8);
      const dv = new DataView(buf);
      const v = BigInt.asUintN(64, value as bigint);
      dv.setUint32(0, Number(v & 0xffffffffn), true);
      dv.setUint32(4, Number((v >> 32n) & 0xffffffffn), true);
      return Array.from(new Uint8Array(buf));
    }
    case 'sfixed64': {
      const buf = new ArrayBuffer(8);
      const dv = new DataView(buf);
      const v = BigInt.asUintN(64, value as bigint);
      dv.setUint32(0, Number(v & 0xffffffffn), true);
      dv.setUint32(4, Number((v >> 32n) & 0xffffffffn), true);
      return Array.from(new Uint8Array(buf));
    }
    case 'string': {
      const encoded = new TextEncoder().encode(value as string);
      return [...encodeVarint(encoded.length), ...encoded];
    }
    case 'bytes': {
      const data = value as Uint8Array;
      return [...encodeVarint(data.length), ...data];
    }
    case 'message': {
      const mt = descriptor?.messageType;
      if (!mt) throw new Error('message field requires messageType in descriptor');
      const msgBytes = mt.encode(value);
      return [...encodeVarint(msgBytes.length), ...msgBytes];
    }
    case 'map':
      // Map encoding handled separately in encode()
      return [];
  }
}

// ---------------------------------------------------------------------------
// Field decoding
// ---------------------------------------------------------------------------

function decodeFieldValue(
  type: FieldType,
  wireType: number,
  bytes: Uint8Array,
  offset: number,
  descriptor?: FieldDescriptor,
): [unknown, number] {
  switch (wireType) {
    case WIRE_VARINT: {
      // 64-bit types use bigint varint decoding
      if (type === 'int64' || type === 'uint64' || type === 'sint64') {
        const [val, newOffset] = decodeVarint64(bytes, offset);
        if (type === 'sint64') return [zigzagDecode64(val), newOffset];
        if (type === 'int64') {
          // Convert to signed: if bit 63 set, subtract 2^64
          const signed = val >= 1n << 63n ? val - (1n << 64n) : val;
          return [signed, newOffset];
        }
        return [val, newOffset]; // uint64
      }
      const [val, newOffset] = decodeVarint(bytes, offset);
      switch (type) {
        case 'bool':
          return [val !== 0, newOffset];
        case 'int32':
          return [val | 0, newOffset];
        case 'sint32':
          return [((val >>> 1) ^ -(val & 1)) | 0, newOffset];
        case 'uint32':
        case 'enum':
          return [val >>> 0, newOffset];
        default:
          return [val, newOffset];
      }
    }
    case WIRE_64BIT: {
      if (offset + 8 > bytes.length) {
        throw new Error('Unexpected end of data while decoding 64-bit value');
      }
      const buf = new ArrayBuffer(8);
      const view = new Uint8Array(buf);
      for (let i = 0; i < 8; i++) {
        view[i] = bytes[offset + i] ?? 0;
      }
      const dv = new DataView(buf);
      if (type === 'fixed64' || type === 'sfixed64') {
        const lo = BigInt(dv.getUint32(0, true));
        const hi = BigInt(dv.getUint32(4, true));
        const val = (hi << 32n) | lo;
        if (type === 'sfixed64') {
          return [val >= 1n << 63n ? val - (1n << 64n) : val, offset + 8];
        }
        return [val, offset + 8];
      }
      return [dv.getFloat64(0, true), offset + 8];
    }
    case WIRE_32BIT: {
      if (offset + 4 > bytes.length) {
        throw new Error('Unexpected end of data while decoding 32-bit value');
      }
      const buf = new ArrayBuffer(4);
      const view = new Uint8Array(buf);
      for (let i = 0; i < 4; i++) {
        view[i] = bytes[offset + i] ?? 0;
      }
      const dv = new DataView(buf);
      if (type === 'float') return [dv.getFloat32(0, true), offset + 4];
      if (type === 'sfixed32') return [dv.getInt32(0, true), offset + 4];
      return [dv.getUint32(0, true), offset + 4]; // fixed32
    }
    case WIRE_LENGTH_DELIMITED: {
      const [len, dataStart] = decodeVarint(bytes, offset);
      if (dataStart + len > bytes.length) {
        throw new Error('Unexpected end of data while decoding length-delimited value');
      }
      const slice = bytes.slice(dataStart, dataStart + len);
      if (type === 'string') {
        return [new TextDecoder().decode(slice), dataStart + len];
      }
      if (type === 'message') {
        const mt = descriptor?.messageType;
        if (!mt) throw new Error('message field requires messageType');
        return [mt.decode(slice), dataStart + len];
      }
      // bytes
      return [slice, dataStart + len];
    }
    default:
      throw new Error(`Unknown wire type: ${wireType}`);
  }
}

// ---------------------------------------------------------------------------
// defineMessage
// ---------------------------------------------------------------------------

export function defineMessage<T>(name: string, fields: FieldMap): MessageType<T> {
  // Build lookup: tag -> { fieldName, descriptor }
  const tagToField = new Map<number, { fieldName: string; descriptor: FieldDescriptor }>();
  for (const [fieldName, descriptor] of Object.entries(fields)) {
    tagToField.set(descriptor.tag, { fieldName, descriptor });
  }

  function encode(obj: T): Uint8Array {
    const out: number[] = [];
    const record = obj as Record<string, unknown>;

    for (const [fieldName, descriptor] of Object.entries(fields)) {
      const value = record[fieldName];
      if (value === undefined || value === null) continue;

      // Map fields: encode as repeated message with key=1, value=2
      if (descriptor.type === 'map') {
        const map = value as Record<string, unknown>;
        for (const [k, v] of Object.entries(map)) {
          const entryBytes: number[] = [];
          // Key (tag 1)
          const kType = descriptor.mapKeyType ?? 'string';
          entryBytes.push(...encodeFieldKey(1, wireTypeFor(kType)));
          entryBytes.push(...encodeFieldValue(kType, kType === 'string' ? k : Number(k)));
          // Value (tag 2)
          const vType = descriptor.mapValueType ?? 'string';
          entryBytes.push(...encodeFieldKey(2, wireTypeFor(vType)));
          entryBytes.push(...encodeFieldValue(vType, v, descriptor));
          // Wrap as length-delimited
          out.push(...encodeFieldKey(descriptor.tag, WIRE_LENGTH_DELIMITED));
          out.push(...encodeVarint(entryBytes.length));
          out.push(...entryBytes);
        }
        continue;
      }

      const wt = wireTypeFor(descriptor.type);

      if (descriptor.repeated) {
        const arr = value as unknown[];
        // Packed encoding for repeated numeric scalars (#233)
        const isPackable = wt === WIRE_VARINT || wt === WIRE_64BIT || wt === WIRE_32BIT;
        if (isPackable && arr.length > 0) {
          const packed: number[] = [];
          for (const item of arr) {
            packed.push(...encodeFieldValue(descriptor.type, item, descriptor));
          }
          out.push(...encodeFieldKey(descriptor.tag, WIRE_LENGTH_DELIMITED));
          out.push(...encodeVarint(packed.length));
          out.push(...packed);
        } else {
          // Non-packable (string, bytes, message) or empty: one tag per element
          for (const item of arr) {
            out.push(...encodeFieldKey(descriptor.tag, wt));
            out.push(...encodeFieldValue(descriptor.type, item, descriptor));
          }
        }
      } else {
        out.push(...encodeFieldKey(descriptor.tag, wt));
        out.push(...encodeFieldValue(descriptor.type, value, descriptor));
      }
    }

    return new Uint8Array(out);
  }

  function decode(bytes: Uint8Array): T {
    const result: Record<string, unknown> = {};

    // Initialize repeated fields as empty arrays and map fields as empty objects
    for (const [fieldName, descriptor] of Object.entries(fields)) {
      if (descriptor.repeated) {
        result[fieldName] = [];
      } else if (descriptor.type === 'map') {
        result[fieldName] = {};
      }
    }

    let offset = 0;
    while (offset < bytes.length) {
      const [keyVarint, newOffset] = decodeVarint(bytes, offset);
      const tag = keyVarint >>> 3;
      const wireType = keyVarint & 0x07;
      offset = newOffset;

      const entry = tagToField.get(tag);
      if (!entry) {
        // Skip unknown field
        offset = skipField(wireType, bytes, offset);
        continue;
      }

      // Map fields: decode the length-delimited entry as key(1)+value(2)
      if (entry.descriptor.type === 'map') {
        const [len, dataStart] = decodeVarint(bytes, offset);
        const entryBytes = bytes.slice(dataStart, dataStart + len);
        offset = dataStart + len;

        let entryOff = 0;
        let mapKey: unknown = '';
        let mapValue: unknown = '';
        while (entryOff < entryBytes.length) {
          const [ek, eno] = decodeVarint(entryBytes, entryOff);
          const eTag = ek >>> 3;
          const eWire = ek & 0x07;
          entryOff = eno;
          if (eTag === 1) {
            const kType = entry.descriptor.mapKeyType ?? 'string';
            const [kv, ko] = decodeFieldValue(kType, eWire, entryBytes, entryOff);
            mapKey = kv;
            entryOff = ko;
          } else if (eTag === 2) {
            const vType = entry.descriptor.mapValueType ?? 'string';
            const [vv, vo] = decodeFieldValue(vType, eWire, entryBytes, entryOff, entry.descriptor);
            mapValue = vv;
            entryOff = vo;
          } else {
            entryOff = skipField(eWire, entryBytes, entryOff);
          }
        }
        (result[entry.fieldName] as Record<string, unknown>)[String(mapKey)] = mapValue;
        continue;
      }

      // Handle packed repeated fields (#233): a repeated numeric field may
      // arrive as length-delimited (packed) even though its natural wire type
      // is varint/64bit/32bit.
      const naturalWt = wireTypeFor(entry.descriptor.type);
      const isPacked =
        entry.descriptor.repeated &&
        wireType === WIRE_LENGTH_DELIMITED &&
        (naturalWt === WIRE_VARINT || naturalWt === WIRE_64BIT || naturalWt === WIRE_32BIT);

      if (isPacked) {
        const [len, dataStart] = decodeVarint(bytes, offset);
        const end = dataStart + len;
        offset = dataStart;
        while (offset < end) {
          const [value, nextOffset] = decodeFieldValue(
            entry.descriptor.type,
            naturalWt,
            bytes,
            offset,
            entry.descriptor,
          );
          offset = nextOffset;
          (result[entry.fieldName] as unknown[]).push(value);
        }
      } else {
        const [value, nextOffset] = decodeFieldValue(
          entry.descriptor.type,
          wireType,
          bytes,
          offset,
          entry.descriptor,
        );
        offset = nextOffset;

        if (entry.descriptor.repeated) {
          (result[entry.fieldName] as unknown[]).push(value);
        } else {
          result[entry.fieldName] = value;
        }
      }
    }

    return result as T;
  }

  return { name, fields, encode, decode };
}

/** Skip an unknown field so parsing can continue. */
function skipField(wireType: number, bytes: Uint8Array, offset: number): number {
  switch (wireType) {
    case WIRE_VARINT: {
      const [, next] = decodeVarint(bytes, offset);
      return next;
    }
    case WIRE_64BIT:
      return offset + 8;
    case WIRE_LENGTH_DELIMITED: {
      const [len, dataStart] = decodeVarint(bytes, offset);
      return dataStart + len;
    }
    case WIRE_32BIT:
      return offset + 4;
    default:
      throw new Error(`Cannot skip unknown wire type: ${wireType}`);
  }
}

// ---------------------------------------------------------------------------
// gRPC-Web framing helpers
// ---------------------------------------------------------------------------

/** Encode a message into a gRPC-Web frame: [flags:1][length:4][data:N] */
export function encodeGrpcWebFrame(data: Uint8Array, flags: number = 0): Uint8Array {
  const frame = new Uint8Array(5 + data.length);
  frame[0] = flags;
  // Big-endian 4-byte length
  const dv = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  dv.setUint32(1, data.length, false);
  frame.set(data, 5);
  return frame;
}

/** Decode the first gRPC-Web frame from bytes. Returns [flags, data, bytesConsumed]. */
export function decodeGrpcWebFrame(
  bytes: Uint8Array,
  maxMessageSize: number = DEFAULT_MAX_MESSAGE_SIZE,
): [number, Uint8Array, number] {
  if (bytes.length < 5) {
    throw new Error('gRPC-Web frame too short');
  }
  const flags = bytes[0] ?? 0;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = dv.getUint32(1, false);
  if (length > maxMessageSize) {
    throw new Error(
      `gRPC-Web message size ${length} exceeds maxMessageSize limit of ${maxMessageSize} bytes`,
    );
  }
  if (bytes.length < 5 + length) {
    throw new Error('gRPC-Web frame data incomplete');
  }
  const data = bytes.slice(5, 5 + length);
  return [flags, data, 5 + length] as [number, Uint8Array, number];
}

// ---------------------------------------------------------------------------
// gRPC trailer parsing (#234)
// ---------------------------------------------------------------------------

/** Parse a gRPC-Web trailers frame (HTTP/1-style header lines) into a map. */
export function parseGrpcTrailers(bytes: Uint8Array): Record<string, string> {
  const result: Record<string, string> = {};
  if (bytes.length === 0) return result;
  const text = new TextDecoder().decode(bytes);
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    let value = line.slice(idx + 1).trim();
    // Decode percent-encoded grpc-message (per gRPC spec)
    if (key === 'grpc-message') {
      try {
        value = decodeURIComponent(value);
      } catch {
        /* keep raw */
      }
    }
    if (key) result[key] = value;
  }
  return result;
}

/** Error thrown when a gRPC call returns a non-zero grpc-status. */
export class GrpcError extends Error {
  readonly code: number;
  readonly metadata: Record<string, string>;

  constructor(code: number, message: string, metadata?: Record<string, string>) {
    super(message);
    this.name = 'GrpcError';
    this.code = code;
    this.metadata = metadata ?? {};
  }
}

// ---------------------------------------------------------------------------
// gRPC-Web client
// ---------------------------------------------------------------------------

export function createGrpcWebClient(config: GrpcWebClientConfig): GrpcWebClient {
  const { baseURL, headers: extraHeaders } = config;
  const maxMessageSize = config.maxMessageSize ?? DEFAULT_MAX_MESSAGE_SIZE;

  async function unary<Req, Res>(
    service: string,
    method: string,
    reqType: MessageType<Req>,
    resType: MessageType<Res>,
    request: Req,
  ): Promise<Res> {
    const reqBytes = reqType.encode(request);
    const frame = encodeGrpcWebFrame(reqBytes);

    const url = `${baseURL.replace(/\/+$/, '')}/${service}/${method}`;

    const hdrs: Record<string, string> = {
      'Content-Type': 'application/grpc-web+proto',
      Accept: 'application/grpc-web+proto',
      'X-Grpc-Web': '1',
      ...extraHeaders,
    };

    assertSecureUrl(url);
    const response = await fetch(url, {
      method: 'POST',
      headers: hdrs,
      body: frame.buffer as ArrayBuffer,
      redirect: 'error',
    });

    if (!response.ok) {
      throw new Error(`gRPC-Web request failed: ${response.status} ${response.statusText}`);
    }

    // Check for trailers-only response (grpc-status in response headers)
    const headerStatus = response.headers.get('grpc-status');
    if (headerStatus !== null && headerStatus !== '0') {
      const rawMsg = response.headers.get('grpc-message') ?? '';
      let msg: string;
      try {
        msg = decodeURIComponent(rawMsg);
      } catch {
        msg = rawMsg;
      }
      const code = parseInt(headerStatus, 10);
      throw new GrpcError(isNaN(code) ? 2 : code, msg, {
        'grpc-status': headerStatus,
        'grpc-message': msg,
      });
    }

    const responseBytes = new Uint8Array(await response.arrayBuffer());

    if (responseBytes.length > maxMessageSize) {
      throw new Error(
        `gRPC-Web response size ${responseBytes.length} exceeds maxMessageSize limit of ${maxMessageSize} bytes`,
      );
    }

    // Parse all gRPC-Web frames: data frames (flags 0) and trailers (flags 0x80)
    let offset = 0;
    let dataResult: Res | null = null;
    let trailerMeta: Record<string, string> | null = null;

    while (offset < responseBytes.length) {
      const [flags, data, consumed] = decodeGrpcWebFrame(
        responseBytes.subarray(offset),
        maxMessageSize,
      );
      offset += consumed;

      if ((flags & 0x80) !== 0) {
        // Trailers frame
        trailerMeta = parseGrpcTrailers(data);
      } else {
        // Data frame
        dataResult = resType.decode(data);
      }
    }

    // Check grpc-status from trailers
    const status = trailerMeta?.['grpc-status'] ?? headerStatus;
    if (status !== null && status !== undefined && status !== '0') {
      const code = parseInt(status, 10);
      const msg = trailerMeta?.['grpc-message'] ?? '';
      throw new GrpcError(isNaN(code) ? 2 : code, msg, trailerMeta ?? {});
    }

    // Missing grpc-status is treated as error (code 2, UNKNOWN) (#234)
    if (status === null || status === undefined) {
      throw new GrpcError(2, 'missing grpc-status', trailerMeta ?? {});
    }

    if (dataResult !== null) {
      return dataResult;
    }

    throw new GrpcError(2, 'No data frame found in gRPC-Web response', trailerMeta ?? {});
  }

  function serverStream<Req, Res>(
    service: string,
    method: string,
    reqType: MessageType<Req>,
    resType: MessageType<Res>,
    request: Req,
    handlers: StreamHandlers<Res>,
  ): StreamHandle {
    const reqBytes = reqType.encode(request);
    const frame = encodeGrpcWebFrame(reqBytes);
    const url = `${baseURL.replace(/\/+$/, '')}/${service}/${method}`;

    const hdrs: Record<string, string> = {
      'Content-Type': 'application/grpc-web+proto',
      Accept: 'application/grpc-web+proto',
      'X-Grpc-Web': '1',
      ...extraHeaders,
    };

    assertSecureUrl(url);

    const controller = new AbortController();
    let cancelled = false;
    let ended = false;

    const run = async () => {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: hdrs,
          body: frame.buffer as ArrayBuffer,
          signal: controller.signal,
          redirect: 'error',
        });

        if (!response.ok) {
          if (!cancelled && !ended) {
            ended = true;
            handlers.onError(new GrpcError(2, `HTTP ${response.status} ${response.statusText}`));
          }
          return;
        }

        // Check trailers-only response
        const headerStatus = response.headers.get('grpc-status');
        if (headerStatus !== null && headerStatus !== '0') {
          if (!cancelled && !ended) {
            ended = true;
            const rawMsg = response.headers.get('grpc-message') ?? '';
            let msg: string;
            try {
              msg = decodeURIComponent(rawMsg);
            } catch {
              msg = rawMsg;
            }
            const code = parseInt(headerStatus, 10);
            handlers.onError(new GrpcError(isNaN(code) ? 2 : code, msg));
          }
          return;
        }

        // Stream the response body progressively (#232 criterion 1).
        // Buffer collects partial frames across chunks.
        const reader = response.body?.getReader();
        if (!reader) {
          // Fallback for environments without ReadableStream
          const responseBytes = new Uint8Array(await response.arrayBuffer());
          processFrames(
            responseBytes,
            resType,
            handlers,
            () => cancelled,
            (v) => {
              ended = v;
            },
            maxMessageSize,
          );
          return;
        }

        let buffer = new Uint8Array(0);
        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          // Append chunk to buffer
          const newBuf = new Uint8Array(buffer.length + value.length);
          newBuf.set(buffer);
          newBuf.set(value, buffer.length);
          buffer = newBuf;

          // Check accumulated buffer size against maxMessageSize
          if (buffer.length > maxMessageSize) {
            throw new Error(
              `gRPC-Web stream buffer size ${buffer.length} exceeds maxMessageSize limit of ${maxMessageSize} bytes`,
            );
          }

          // Process complete frames from buffer
          while (buffer.length >= 5 && !cancelled && !ended) {
            const dv = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
            const frameLen = dv.getUint32(1, false);
            if (buffer.length < 5 + frameLen) break; // Incomplete frame

            const [flags, data, consumed] = decodeGrpcWebFrame(buffer, maxMessageSize);
            buffer = buffer.subarray(consumed);

            if ((flags & 0x80) !== 0) {
              const meta = parseGrpcTrailers(data);
              const status = parseInt(meta['grpc-status'] ?? '0', 10);
              ended = true;
              if (status !== 0) {
                handlers.onError(new GrpcError(status, meta['grpc-message'] ?? '', meta));
              } else {
                handlers.onEnd(status, meta);
              }
            } else if (!cancelled && !ended) {
              handlers.onMessage(resType.decode(data));
            }
          }
        }

        if (!ended && !cancelled) {
          ended = true;
          handlers.onError(new GrpcError(2, 'stream ended without trailers'));
        }
      } catch (err: unknown) {
        if (cancelled) return; // Aborted — no further callbacks
        if (!ended) {
          ended = true;
          handlers.onError(
            err instanceof GrpcError
              ? err
              : new GrpcError(2, err instanceof Error ? err.message : String(err)),
          );
        }
      }
    };

    run();

    return {
      cancel: () => {
        cancelled = true;
        controller.abort();
      },
    };
  }

  return { unary, serverStream };
}

/** Process buffered gRPC frames (fallback when ReadableStream unavailable). */
function processFrames<Res>(
  bytes: Uint8Array,
  resType: MessageType<Res>,
  handlers: StreamHandlers<Res>,
  isCancelled: () => boolean,
  setEnded: (v: boolean) => void,
  maxMessageSize: number = DEFAULT_MAX_MESSAGE_SIZE,
): void {
  let offset = 0;
  while (offset < bytes.length && !isCancelled()) {
    const [flags, data, consumed] = decodeGrpcWebFrame(bytes.subarray(offset), maxMessageSize);
    offset += consumed;

    if ((flags & 0x80) !== 0) {
      const meta = parseGrpcTrailers(data);
      const status = parseInt(meta['grpc-status'] ?? '0', 10);
      setEnded(true);
      if (status !== 0) {
        handlers.onError(new GrpcError(status, meta['grpc-message'] ?? '', meta));
      } else {
        handlers.onEnd(status, meta);
      }
      return;
    } else {
      handlers.onMessage(resType.decode(data));
    }
  }
  if (!isCancelled()) {
    setEnded(true);
    handlers.onError(new GrpcError(2, 'stream ended without trailers'));
  }
}

// ---------------------------------------------------------------------------
// useProto hook
// ---------------------------------------------------------------------------

export function useProto<Req, Res>(
  client: GrpcWebClient,
  service: string,
  method: string,
  reqType: MessageType<Req>,
  resType: MessageType<Res>,
  request: Req,
  opts?: { enabled?: boolean },
): UseProtoResult<Res> {
  const [data, setData] = useState<Res | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const mountedRef = useRef(true);
  const requestRef = useRef(request);
  requestRef.current = request;

  const enabled = opts?.enabled !== false;

  const refetch = useCallback(() => {
    if (!enabled) return;

    setLoading(true);
    setError(null);

    client
      .unary(service, method, reqType, resType, requestRef.current)
      .then((res) => {
        if (mountedRef.current) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (mountedRef.current) {
          setData(null);
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      });
  }, [client, service, method, reqType, resType, enabled]);

  useEffect(() => {
    mountedRef.current = true;
    refetch();
    return () => {
      mountedRef.current = false;
    };
  }, [refetch]);

  return { data, loading, error, refetch };
}

// ---------------------------------------------------------------------------
// useProtoStream hook (#232)
// ---------------------------------------------------------------------------

export interface UseProtoStreamResult<Res> {
  messages: Res[];
  error: GrpcError | null;
  ended: boolean;
  cancel: () => void;
}

/**
 * Hook for server-streaming gRPC calls. Subscribes on mount,
 * cancels on unmount. Messages accumulate in an array.
 */
export function useProtoStream<Req, Res>(
  client: GrpcWebClient,
  service: string,
  method: string,
  reqType: MessageType<Req>,
  resType: MessageType<Res>,
  request: Req,
  opts?: { enabled?: boolean; maxMessages?: number },
): UseProtoStreamResult<Res> {
  const [messages, setMessages] = useState<Res[]>([]);
  const [error, setError] = useState<GrpcError | null>(null);
  const [ended, setEnded] = useState(false);
  const handleRef = useRef<StreamHandle | null>(null);
  const requestRef = useRef(request);
  requestRef.current = request;

  const enabled = opts?.enabled !== false;
  const maxMessages = opts?.maxMessages;

  const cancel = useCallback(() => {
    handleRef.current?.cancel();
  }, []);

  useEffect(() => {
    if (!enabled) return;

    setMessages([]);
    setError(null);
    setEnded(false);

    handleRef.current = client.serverStream(service, method, reqType, resType, requestRef.current, {
      onMessage: (msg) =>
        setMessages((prev) => {
          const next = [...prev, msg];
          return maxMessages && next.length > maxMessages ? next.slice(-maxMessages) : next;
        }),
      onEnd: () => setEnded(true),
      onError: (err) => {
        setError(err);
        setEnded(true);
      },
    });

    return () => {
      handleRef.current?.cancel();
    };
  }, [client, service, method, reqType, resType, enabled]);

  return { messages, error, ended, cancel };
}
