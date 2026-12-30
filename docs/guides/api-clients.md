<!-- (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE -->
<!-- SPDX-License-Identifier: MIT -->

# API Clients

SpecifyJS ships a first-party client subpackage (`specifyjs/client`) with
transport adapters for gRPC-Web, GraphQL, and REST. All three clients are
tree-shakeable — you pay only for what you import.

---

## gRPC-Web Client

The gRPC-Web client speaks the gRPC-Web wire protocol over standard HTTP/1.1
or HTTP/2 without a sidecar proxy. It supports both unary and
server-streaming RPCs.

### createGrpcWebClient(config)

```typescript
import { createGrpcWebClient } from "specifyjs/client/grpc-web";

const client = createGrpcWebClient({
  baseURL: "https://api.example.com",
  headers: { Authorization: "Bearer TOKEN" },
  maxMessageSize: 4 * 1024 * 1024, // 4 MB (default)
});
```

#### Config options

| Option           | Type                     | Default          | Description                               |
| ---------------- | ------------------------ | ---------------- | ----------------------------------------- |
| `baseURL`        | `string`                 | required         | Base URL of the gRPC-Web endpoint         |
| `headers`        | `Record<string, string>` | `{}`             | Default headers merged into every request |
| `maxMessageSize` | `number`                 | `4194304` (4 MB) | Maximum decoded message size in bytes     |

---

### unary(path, requestMessage, options?)

Send a single request and receive a single response.

```typescript
const response = await client.unary(
  "/mypackage.MyService/MyMethod",
  encodedRequest,
  { headers: { "x-request-id": "abc123" } },
);
```

Returns a `Promise<Uint8Array>` resolving to the raw response bytes, which you
decode with the generated message class.

---

### serverStream(path, requestMessage, handlers, options?)

Open a server-streaming RPC. Returns a `StreamHandle` for cancellation.

```typescript
import type { StreamHandlers, StreamHandle } from "specifyjs/client/grpc-web";

const handlers: StreamHandlers = {
  onMessage(bytes: Uint8Array) {
    const msg = MyResponse.decode(bytes);
    console.log(msg);
  },
  onEnd() {
    console.log("stream complete");
  },
  onError(err: GrpcError) {
    console.error(err.code, err.message);
  },
};

const handle: StreamHandle = client.serverStream(
  "/mypackage.MyService/Watch",
  encodedRequest,
  handlers,
);

// Cancel at any time:
handle.cancel();
```

#### StreamHandlers

| Callback    | Signature                     | Description                                       |
| ----------- | ----------------------------- | ------------------------------------------------- |
| `onMessage` | `(bytes: Uint8Array) => void` | Called for each received message frame            |
| `onEnd`     | `() => void`                  | Called when the server closes the stream normally |
| `onError`   | `(err: GrpcError) => void`    | Called on network or gRPC error                   |

#### StreamHandle

| Member   | Type         | Description                 |
| -------- | ------------ | --------------------------- |
| `cancel` | `() => void` | Abort the streaming request |

---

### GrpcError

Thrown by `unary()` and passed to `onError` for stream calls.

```typescript
import { GrpcError } from "specifyjs/client/grpc-web";

try {
  await client.unary("/pkg.Svc/Method", req);
} catch (err) {
  if (err instanceof GrpcError) {
    console.log(err.code); // gRPC status code (number)
    console.log(err.message); // human-readable description
    console.log(err.metadata); // Record<string, string> from trailers
  }
}
```

| Property   | Type                     | Description                                    |
| ---------- | ------------------------ | ---------------------------------------------- |
| `code`     | `number`                 | gRPC status code (0 = OK, 1 = CANCELLED, etc.) |
| `message`  | `string`                 | Error description                              |
| `metadata` | `Record<string, string>` | Trailing metadata from the server              |

---

### parseGrpcTrailers(frame)

Low-level utility for parsing the trailer frame at the end of a gRPC-Web
response body. Used internally by the client; exposed for advanced scenarios
such as custom middleware.

```typescript
import { parseGrpcTrailers } from "specifyjs/client/grpc-web";

const trailers = parseGrpcTrailers(trailerFrameBytes);
// => Record<string, string>
```

---

### useProto hook

Declarative wrapper around `unary()` for use inside components. Automatically
re-fetches when `request` changes (by value comparison).

```typescript
import { useProto } from "specifyjs/client/grpc-web";

function UserCard({ userId }: { userId: string }) {
  const { data, loading, error } = useProto({
    client,
    method: "/users.UserService/GetUser",
    request: GetUserRequest.encode({ id: userId }).finish(),
    decode: UserResponse.decode,
  });

  if (loading) return createElement("span", null, "Loading…");
  if (error) return createElement("span", null, error.message);
  return createElement("div", null, data?.name ?? "");
}
```

#### Options

| Option    | Type                       | Description                                    |
| --------- | -------------------------- | ---------------------------------------------- |
| `client`  | `GrpcWebClient`            | Client instance from `createGrpcWebClient`     |
| `method`  | `string`                   | Full RPC path                                  |
| `request` | `Uint8Array`               | Encoded request bytes                          |
| `decode`  | `(bytes: Uint8Array) => T` | Decoder for the response type                  |
| `enabled` | `boolean`                  | Set `false` to skip the fetch (default `true`) |

#### Return value

| Field     | Type                | Description                                     |
| --------- | ------------------- | ----------------------------------------------- |
| `data`    | `T \| null`         | Decoded response, or `null` if not yet received |
| `loading` | `boolean`           | `true` while the request is in flight           |
| `error`   | `GrpcError \| null` | The last error, or `null`                       |

---

### useProtoStream hook

Declarative server-streaming hook with a sliding window buffer.

```typescript
import { useProtoStream } from "specifyjs/client/grpc-web";

function LiveFeed({ topic }: { topic: string }) {
  const { messages, error, cancel } = useProtoStream({
    client,
    method: "/feed.FeedService/Subscribe",
    request: SubscribeRequest.encode({ topic }).finish(),
    decode: FeedEvent.decode,
    maxMessages: 50, // sliding window (default: 100)
  });

  return createElement(
    "ul",
    null,
    ...messages.map((m) => createElement("li", { key: m.id }, m.text)),
  );
}
```

#### Options

| Option        | Type                       | Default  | Description                                      |
| ------------- | -------------------------- | -------- | ------------------------------------------------ |
| `client`      | `GrpcWebClient`            | required | Client instance                                  |
| `method`      | `string`                   | required | Full RPC path                                    |
| `request`     | `Uint8Array`               | required | Encoded request bytes                            |
| `decode`      | `(bytes: Uint8Array) => T` | required | Decoder for each message                         |
| `maxMessages` | `number`                   | `100`    | Sliding window size; oldest messages are dropped |
| `enabled`     | `boolean`                  | `true`   | Set `false` to pause the stream                  |

#### Return value

| Field      | Type                | Description                                                  |
| ---------- | ------------------- | ------------------------------------------------------------ |
| `messages` | `T[]`               | Decoded messages in arrival order (bounded by `maxMessages`) |
| `error`    | `GrpcError \| null` | The last stream error, or `null`                             |
| `cancel`   | `() => void`        | Imperatively cancel the stream                               |

---

### defineMessage

Define a protobuf message schema for encode/decode. Supports all standard
protobuf field types.

```typescript
import { defineMessage } from "specifyjs/client/grpc-web";

const UserRequest = defineMessage({
  fields: {
    id: { type: "string", fieldNumber: 1 },
    age: { type: "int32", fieldNumber: 2 },
    score: { type: "float64", fieldNumber: 3 },
    flags: { type: "uint32", fieldNumber: 4 },
    bigCount: { type: "int64", fieldNumber: 5 },
    bigUnsigned: { type: "uint64", fieldNumber: 6 },
    delta: { type: "sint64", fieldNumber: 7 },
    active: { type: "bool", fieldNumber: 8 },
    avatar: { type: "bytes", fieldNumber: 9 },
    address: { type: "message", fieldNumber: 10, messageType: AddressMessage },
    labels: {
      type: "map",
      fieldNumber: 11,
      keyType: "string",
      valueType: "string",
    },
    tags: { type: "repeated", fieldNumber: 12, itemType: "string" },
  },
});

const encoded = UserRequest.encode({
  id: "u1",
  age: 30,
  active: true,
}).finish();
const decoded = UserRequest.decode(encoded);
```

#### Supported field types

| Type       | Wire encoding          | Notes                                             |
| ---------- | ---------------------- | ------------------------------------------------- |
| `int32`    | Varint                 | Signed 32-bit integer                             |
| `uint32`   | Varint                 | Unsigned 32-bit integer                           |
| `int64`    | Varint                 | Signed 64-bit integer (represented as `bigint`)   |
| `uint64`   | Varint                 | Unsigned 64-bit integer (represented as `bigint`) |
| `sint64`   | Varint (zigzag)        | Zigzag-encoded signed 64-bit integer              |
| `string`   | Length-delimited       | UTF-8 string                                      |
| `bool`     | Varint                 | Boolean (0 or 1)                                  |
| `bytes`    | Length-delimited       | `Uint8Array`                                      |
| `float64`  | 64-bit (wire type 1)   | IEEE 754 double                                   |
| `message`  | Length-delimited       | Nested message; requires `messageType`            |
| `map`      | Length-delimited pairs | Requires `keyType` and `valueType`                |
| `repeated` | Repeated fields        | Requires `itemType`                               |

---

## GraphQL Client

The GraphQL client provides a lightweight fetch-based executor with optional
response caching and React-style hooks for queries and mutations.

### createGraphQLClient(config)

```typescript
import { createGraphQLClient } from "specifyjs/client/graphql";

const gqlClient = createGraphQLClient({
  url: "https://api.example.com/graphql",
  headers: { Authorization: "Bearer TOKEN" },
  cacheTTL: 30_000, // 30 seconds (default: 0, no cache)
});
```

#### Config options

| Option     | Type                     | Default  | Description                                                   |
| ---------- | ------------------------ | -------- | ------------------------------------------------------------- |
| `url`      | `string`                 | required | GraphQL endpoint URL                                          |
| `headers`  | `Record<string, string>` | `{}`     | Default headers for every request                             |
| `cacheTTL` | `number`                 | `0`      | Response cache lifetime in milliseconds; `0` disables caching |

---

### gql template tag

Build query strings with the `gql` template tag. Interpolations are strictly
whitelisted to `[a-zA-Z0-9_.\-\s]` — any other character is rejected at
runtime to prevent query injection attacks.

```typescript
import { gql } from "specifyjs/client/graphql";

const fragment = "id name email";

const GET_USER = gql`
  query GetUser($id: ID!) {
    user(id: $id) {
      ${fragment}
    }
  }
`;
```

Attempting to interpolate a string containing characters outside the whitelist
throws a `TypeError` with a descriptive message.

---

### useQuery hook

Declarative data fetching for read operations. Re-executes when `variables`
changes (by deep value equality).

```typescript
import { useQuery } from "specifyjs/client/graphql";

function Profile({ userId }: { userId: string }) {
  const { data, loading, error, refetch } = useQuery({
    client: gqlClient,
    query: GET_USER,
    variables: { id: userId },
  });

  if (loading) return createElement("span", null, "Loading…");
  if (error) return createElement("span", null, error.message);
  return createElement("div", null, data?.user?.name ?? "");
}
```

#### Options

| Option      | Type                      | Default  | Description                       |
| ----------- | ------------------------- | -------- | --------------------------------- |
| `client`    | `GraphQLClient`           | required | Client from `createGraphQLClient` |
| `query`     | `string`                  | required | GraphQL query document            |
| `variables` | `Record<string, unknown>` | `{}`     | Query variables                   |
| `skip`      | `boolean`                 | `false`  | Skip the query entirely           |

#### Return value

| Field     | Type            | Description                           |
| --------- | --------------- | ------------------------------------- |
| `data`    | `T \| null`     | Parsed response data                  |
| `loading` | `boolean`       | `true` while the request is in flight |
| `error`   | `Error \| null` | Last execution error                  |
| `refetch` | `() => void`    | Imperatively trigger a fresh fetch    |

---

### useMutation hook

Imperative trigger for write operations.

```typescript
import { useMutation } from "specifyjs/client/graphql";

const UPDATE_USER = gql`
  mutation UpdateUser($id: ID!, $name: String!) {
    updateUser(id: $id, name: $name) {
      id
      name
    }
  }
`;

function EditProfile({ userId }: { userId: string }) {
  const [updateUser, { loading, error }] = useMutation({
    client: gqlClient,
    mutation: UPDATE_USER,
  });

  const handleSave = async (name: string) => {
    await updateUser({ variables: { id: userId, name } });
  };

  return createElement(
    "button",
    { onClick: () => handleSave("Alice") },
    "Save",
  );
}
```

#### Options

| Option     | Type            | Description                       |
| ---------- | --------------- | --------------------------------- |
| `client`   | `GraphQLClient` | Client from `createGraphQLClient` |
| `mutation` | `string`        | GraphQL mutation document         |

#### Return tuple

`[mutate, state]`

| Element         | Type                                                            | Description                            |
| --------------- | --------------------------------------------------------------- | -------------------------------------- |
| `mutate`        | `(opts: { variables?: Record<string, unknown> }) => Promise<T>` | Execute the mutation                   |
| `state.loading` | `boolean`                                                       | `true` while the mutation is in flight |
| `state.error`   | `Error \| null`                                                 | Last execution error                   |
| `state.data`    | `T \| null`                                                     | Most recent response data              |

---

## REST Client

For plain JSON REST APIs, SpecifyJS provides a lightweight fetch wrapper with
typed responses, automatic error handling, and optional request interceptors.

```typescript
import { createRestClient } from "specifyjs/client/rest";

const restClient = createRestClient({
  baseURL: "https://api.example.com",
  headers: { Authorization: "Bearer TOKEN" },
});

const user = await restClient.get<User>("/users/42");
await restClient.post("/users", { name: "Alice", role: "admin" });
await restClient.put("/users/42", { name: "Alice Updated" });
await restClient.delete("/users/42");
```

See the REST client reference for the full API surface including interceptors,
timeout configuration, and retry options.
