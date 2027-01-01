# Shared plan

Several AI helpers built this at the same time. This page is the contract that let their parts fit together, tidied up for this copy.

**Goal:** a web-only, third-person 3D hangout for a club of old friends. Warm, nerdy, funny. It must run well on phones, tablets and computers.

**Ground rules**
- three.js and plain ES modules, bundled into one file. No outside assets, fonts or network fetches: everything is made in code.
- Original art only: no franchise names, characters, logos, brands, song titles or lyrics. No real people's names or private details.
- Anything a guest types is only ever shown as text, never as HTML.
- Units are metres, y is up, the floor is y = 0 everywhere. A character with `ry = 0` faces +Z, so forward is `(sin ry, 0, cos ry)`. Characters are about 1.7 m tall with a radius of 0.35.

**Budget for a mid-range phone with 12 people**
- World: about 120 draw calls and 120k triangles. Static geometry is merged by material, and repeats are instanced.
- Six real lights at most. Other glow is baked into vertex colours or faked.
- No shadow maps, and canvas textures up to 1024 px.
- Each character: about 10 draw calls and 6k triangles at most.
- `opts.low` is true on phones and trims particles and detail.

## `src/avatar.js`
- `DEFAULT_LOOK`, `randomLook()`, `LOOK_OPTIONS`, `EMOTES`
- `sanitizeLook(any)` always returns a valid look, whatever another browser sent.
- `createAvatar(look)` returns:
  - `group`: origin at the feet
  - `setLook(look)`, `playEmote(id)`, `dispose()`
  - `update(dt, { speed, talking, sitting, ... })`
  - `setScreen(video | null)`: swaps the head for a monitor showing that video
  - `headHeight`: where the name tag goes

## `src/creator.js`
- `openCreator({ look, name, root, onChange, onDone, onCancel })` returns `{ close() }`. It has its own small preview canvas, and works on a 360 px wide phone with a thumb.

## `src/world.js`
- `buildWorld(scene, { low })` returns:
  - `colliders`: solid boxes. Ones 3 m or taller are walls, which also stop the camera and muffle voices.
  - `zones`, `spawns`, `seats`
  - `interactables`: `{ id, x, z, r, label, use() }`. What `use()` returns is sent to everyone.
  - `onShared(id, payload, byName)`: runs for everyone, the sender included
  - `anchors`: places where the party module hangs things
  - `setPartyMode(on)`, `update(dt, t, camera)`

Floor plan, in metres:

| Zone | x | z | Ceiling |
| --- | --- | --- | --- |
| Hub | -9 to 9 | -8 to 8 | 5 |
| Loft | -25 to -9 | -7 to 7 | |
| Bar | 9 to 25 | -7 to 7 | |
| Aquarium | -8 to 8 | -24 to -8 | |
| Roof terrace | -10 to 10 | 8 to 24 | open sky |

## `src/party.js`
- `createParty(scene, world, { low, audio, destination })` returns `setMidnight(ms)`, `setCountdown(ms | null, byName)`, `update(dt, t, serverNow)`, `celebrate()`, `label(serverNow)`, `popFirework(x, z)` and `blowHorn(x, z)`.
- Each midnight goes off once, and never for someone who arrives late.

## Messages between a browser and its room
JSON over one WebSocket. `t` is the type.

| `t` | Meaning |
| --- | --- |
| `join`, `welcome`, `leave`, `bye`, `full` | Coming and going |
| `sig` | WebRTC introductions, passed to one guest |
| `mv` | Movement, only for guests who can't be reached directly |
| `chat`, `look`, `st` | Chat, a changed character, mic and camera state |
| `ev` | Someone used something in the room |
| `cd` | A countdown started or stopped by a guest |
