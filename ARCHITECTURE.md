1. System Overview

The Real-Time Collaborative Drawing Canvas enables multiple users to draw simultaneously on a shared HTML5 canvas with real-time synchronization through WebSockets.

The backend acts as the authoritative source of truth, while clients perform optimistic rendering to ensure smooth user experience.

2. Data Flow Diagram (ASCII Representation)
           ┌────────────────────────────┐
           │        User Action         │
           │ (e.g., draw stroke, undo)  │
           └────────────┬───────────────┘
                        │
                        ▼
             ┌────────────────────┐
             │     Client App     │
             │ (Canvas + Socket)  │
             └───────┬────────────┘
     [1] emit event  │
     (stroke data)   │
                     ▼
           ┌──────────────────────┐
           │    WebSocket Server  │
           │ (Node.js + Socket.io)│
           └───────┬──────────────┘
   [2] validate + append to opLog │
   [3] broadcast to room peers    │
                                 ▼
                   ┌────────────────────┐
                   │ Other Clients in   │
                   │   the same room    │
                   └────────────────────┘
                                 │
                     [4] receive op + render
                                 ▼
                       ┌──────────────────┐
                       │ Updated Canvas   │
                       │ (All in sync)    │
                       └──────────────────┘
Flow Summary

1) User draws → Client emits draw_op with stroke data.
2) Server validates and appends operation to shared operation log (opLog).
3) Server broadcasts the same operation to all clients in the room.
4) Clients render new stroke(s) in real-time.


3. WebSocket Message Protocol

| Direction            | Event Name                   | Payload Example                                           | Description                                       |
| -------------------- | ---------------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| Client → Server      | `join_room`                  | `{ roomId: "room1", user: { id, name } }`                 | User joins a drawing room.                        |
| Server → Client      | `init_state`                 | `{ opLog: [...], users: [...] }`                          | Sent to a new user with the full drawing history. |
| Client → Server      | `draw_op`                    | `{ id, type:"stroke", color, width, points:[{x,y},...] }` | A single drawing operation (stroke or eraser).    |
| Server → All Clients | `op`                         | same as above                                             | Broadcast to all users in the same room.          |
| Client → Server      | `undo`                       | `{ userId }`                                              | Request to undo the last operation.               |
| Server → All Clients | `op` (with `type:"remove"`)  | `{ id, type:"remove", targetId }`                         | Broadcast a global undo action (removes stroke).  |
| Client → Server      | `redo`                       | `{ userId }`                                              | Request to redo previously undone operation.      |
| Server → All Clients | `op` (with `type:"restore"`) | `{ id, type:"restore", targetId }`                        | Broadcast a redo action (restores stroke).        |
| Client → Server      | `cursor_move`                | `{ userId, x, y }`                                        | Send live cursor position.                        |
| Server → All Clients | `user_cursor`                | `{ userId, x, y, color }`                                 | Show cursor of other users.                       |
| Server → Client      | `user_list`                  | `[ {id, name, color}, ... ]`                              | Sync list of active users in the room.            |

4. Undo/Redo Strategy
Approach: Operation-based History

Each drawing or erasing action is recorded as an operation in a shared operation log (opLog).

-> Every stroke has a unique ID (uuid) and metadata (color, width, path).
-> Undo = append a new operation of type remove referencing the stroke’s ID.
-> Redo = append a new operation of type restore referencing the same ID.

[
  {"id":"1", "type":"stroke", "points":[...]},
  {"id":"2", "type":"stroke", "points":[...]},
  {"id":"3", "type":"remove", "targetId":"2"}   
]

This strategy ensures:

-> History consistency across all clients.
-> No physical deletion (non-destructive undo).
-> Easy replay of entire canvas by applying ops sequentially.

Global Undo Behavior:
Undo and redo affect the global state, not per-user.
If one user undoes an operation, all connected clients reflect it instantly.

5. Conflict Resolution Strategy
Problem:

Two or more users draw in overlapping areas or perform undo/redo simultaneously.

Solution:

i) Server-Authoritative Log:
-> The server’s opLog defines the final sequence of operations.
-> Clients render canvas based on ordered ops received.

ii) Conflict Order:
-> The first operation received by the server wins.
-> Later conflicting ops (e.g., undo of an already removed stroke) are ignored.

iii) Idempotency:
-> Each operation carries a unique ID to prevent duplicate replays.

iv) Client-Side Prediction:

-> Clients draw instantly (optimistic UI).
-> Server broadcast confirms/overrides final operation sequence.

This ensures all clients converge to the same deterministic canvas state.

6. Performance Optimizations

| Optimization                    | Description                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Event Throttling / Batching | Pointer movements are batched (e.g., every 50ms or 10 points) before sending to server to reduce network overhead. |
| Optimistic Rendering        | Draw locally before server confirmation to keep drawing smooth.                                                    |
| Path Smoothing             | Use quadratic Bézier interpolation between points for natural curves.                                              |
| Snapshotting                | Server periodically saves rendered canvas or opLog checkpoint for faster late joins.                               |
| Layered Redraws            | Redraw only new strokes instead of full canvas on each update.                                                     |
| WebSocket Compression       | Socket.io compression reduces message size.                                                                        |
| OffscreenCanvas (optional)  | Offload heavy redraws to a separate thread if supported.                                                           |

7. Scaling Notes
When scaling to many concurrent users or rooms, the following architecture is recommended:

| Component           | Scaling Strategy                                                                           |
| --------------------| -------------------------------------------------------------------------------------------|
| WebSocket Layer     | Use Redis Pub/Sub or Socket.io Adapter for cross-instance message propagation.             |
| Operation Log       | Store opLog in a distributed cache (Redis) or persistent DB (MongoDB/Postgres).            |
| Snapshot Management | Generate canvas snapshots at intervals (e.g., every 200 ops) and discard old ops.          |
| Load Balancing      | Use sticky sessions or session affinity so users stay connected to the same Node instance. |
| Room Sharding       | Distribute rooms across multiple servers (e.g., hash(roomId) % numServers).                |
| Persistence         | Periodically persist opLog and snapshots to durable storage for recovery.                  |
| Latency Metrics     | Add ping/pong latency checks and display delay indicators for each user.                   |

8. Summary

Key Design Principles

-> Every action = an atomic, ordered operation.
-> Server maintains a canonical sequence of all operations (source of truth).
-> Clients stay lightweight and stateless except for current drawing buffer.
-> Undo/Redo implemented via non-destructive operation replay.
-> Conflict resolution ensures eventual consistency across clients.
-> Optimizations maintain smooth drawing under high concurrency.
