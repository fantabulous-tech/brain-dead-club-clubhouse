# Brain Dead Club clubhouse

A shared 3D clubhouse that opens from a link. A group of old friends used it to spend New Year's Eve together: pick a silly character, walk around, talk to whoever you're standing near, and count down to midnight.

![The main room: wood panelling, a loud 90s carpet and the club's brain emblem](docs/hub.png)

- **Five spaces:** a main room, a games loft, an arcade bar, an aquarium and a roof terrace with fireworks.
- **Voices in the room:** people get louder as you walk closer, sound like they're coming from where they stand, and are muffled by walls.
- **Webcam heads:** turn your camera on and your head becomes a chunky old monitor showing your face.
- **Characters, chat, moves, and things to poke:** a jukebox, a giant d20, a deck of cards, fish to feed.
- **Phones, tablets and computers:** touch controls or keyboard and mouse.

![The roof terrace at night, with characters around a fire](docs/roof.png)

## How it works

**Nothing is downloaded but code.** Every room, character, texture, sound and firework is made by JavaScript in the browser, using [three.js](https://threejs.org). There are no models, images, fonts or audio files. The whole thing is one script of about 1 MB.

**The server only makes introductions.** A small [Cloudflare Worker](https://developers.cloudflare.com/workers/) serves the page, and one [Durable Object](https://developers.cloudflare.com/durable-objects/) per room keeps track of who is there, passes on chat, and helps browsers find each other. It sleeps when nothing is happening, and forgets the chat when the last person leaves.

**Browsers talk straight to each other.** Movement, voice and video go directly between guests over WebRTC. If a direct path can't be made, movement falls back to the server, and voice and video can use a relay if you set one up.

| File | What it does |
| --- | --- |
| `worker/worker.js` | The page, the room, chat, limits, introductions |
| `src/main.js` | Ties it together: walking, camera, seats, menus |
| `src/net.js`, `src/voice.js` | Connections between guests, and voices that fade with distance |
| `src/world*.js` | The five spaces and everything you can poke |
| `src/avatar.js`, `src/creator.js` | Characters and the character maker |
| `src/party.js`, `src/sfx.js` | Countdown, confetti, fireworks, party noises |
| `src/ui.js`, `src/input.js` | Buttons, chat, name tags, touch and keys |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) is the plan the parts were built against.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Open <http://localhost:8787/c/test-room-1> in two windows to meet yourself. Browsers allow the microphone and camera only on `localhost` or over `https`, so use a deployed copy to try it on a phone.

With `npm run dev` still running, these walk fake guests in:

```sh
npx playwright install chromium
npm test              # two guests: connect, talk, chat, camera
npm run test:crowd    # twelve guests at once, for a fast computer (or: node test/crowd.mjs 4)
```

## Put your own copy online

You need a Cloudflare account. Change `name` in `wrangler.jsonc` first if you like.

```sh
npm run deploy
npx wrangler secret put ROOM_CODES
```

`ROOM_CODES` is a comma-separated list of long random codes, 6 to 60 letters, digits, `-` or `_`. Each one is a separate room, and the link is `https://<your address>/c/<code>`. The code is the only lock on the door, so make it hard to guess.

Some networks block direct connections. To let those guests talk, make a TURN key in Cloudflare Realtime and add `TURN_KEY_ID` and `TURN_KEY_TOKEN` the same way. Cloudflare charges for relay traffic above its free allowance, and everyone with a room link gets to use your relay.

The New Year's date is set in three places: `MIDNIGHT` in `worker/worker.js`, `MID` in `src/main.js`, and the decorations in `src/party.js`.

## Honest limits

- It was made in one evening, for one party. Expect dense code and rough edges.
- The club's version was tested with 12 simulated guests, then used at a real party. This copy was built and tested with four simulated guests. Neither was tested across a range of phones and mobile networks.
- Every guest connects to every other, so it suits a dozen or so people. The room stops at 20.
- There are no accounts, no password, and no way to remove someone. Anyone with the link can walk in under any name.
- Direct connections show guests each other's internet addresses, as most peer-to-peer calls do. Use it with people you trust.
- The server limits message size and speed, but it trusts browsers about where people stand.
- This copy differs a little from the one the club uses: the script is served as a plain file, the water effect was redone, and deployment details are left out.

## Made with AI

The code was written by Claude, Anthropic's AI model, on December 31, 2026. The person it was made for described the clubhouse, came up with many of its features, and caught bugs during the party. Several AI helpers built the rooms, characters and party effects side by side, and others tried to break the result.

![The characters trying out their moves](docs/characters.png)

## Libraries

| Library | Used for | Licence |
| --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) | 3D drawing, and the only library inside the finished page | MIT |
| [esbuild](https://github.com/evanw/esbuild) | Building the script | MIT |
| [Wrangler](https://github.com/cloudflare/workers-sdk) | Running and deploying the Worker | MIT or Apache-2.0 |
| [Playwright](https://github.com/microsoft/playwright) | Tests | Apache-2.0 |

## Licence

[MIT](LICENSE). Use it, change it, and build your own clubhouse.
