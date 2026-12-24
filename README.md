# White Elephant Live 🎄
A single, large physical White Elephant exchange with optional phones, families, randomized turns and one steal per gift. No gift inventory. React + TypeScript + Vite + React Router, Lucide icons, QR codes, and a single Node.js server with real-time server-sent events and atomic JSON persistence. No Vercel, cloud database or external account needed for LAN play.

## Run locally
Requires Node.js 22+ and npm. From the project folder:

```sh
npm install
npm test
npm run build
npm start
```

The terminal prints the game code, URL and a private emergency API key; normal host operation does not require entering a key. Connect the host laptop and phones to the same Wi-Fi network. On the host laptop, open the app using the laptop's LAN IP (not localhost) e.g. `http://192.168.1.25:8787/host`, tap Use this device as host once, then share the generated QR code or open `/display` on the projector. The QR uses the current browser origin; it must be reachable by guests. Allow incoming TCP 8787 on the laptop firewall and make sure guest Wi-Fi does not isolate devices. Keep the laptop awake. Test another device before registration.

For development: run `npm run server` and `npm run dev` in separate terminals. Open the Vite URL. For a public deployment use a single persistent Node host with HTTPS (not Vercel), and a reverse proxy that supports streaming SSE. A Render preview configuration is included; free-instance storage is ephemeral. Anyone with access to the game URL can view the roster. The first browser to claim host controls becomes the designated host, with an HttpOnly same-site cookie. Claim the host device before sharing the QR code. Use that same browser (not private browsing) throughout the game; clearing its cookies loses access. The private emergency API key remains available only in server logs for recovery. Use first names plus initials where appropriate. It is intended for a trusted party network, not an unrestricted public launch.

## Game flow
- Register one or multiple players from one phone. Each player is independent. Host can add or remove participants in the lobby. The family list is stored on that device; cross-device family recovery is not included.
- Host checks the count of actual physical gifts equals participants and starts the game. Registration closes. The order is randomly shuffled.
- Host records `Open new gift` or selects an eligible participant to steal from. Stolen gift permanently locks; displaced player immediately plays again. Opening ends the chain and advances the original turn. No final extra steal for player one.
- Pause, resume, or undo the latest open/steal (including final action). Host actions have optimistic version checks. Only the host can mutate turn state. Guests view live game state and make choices verbally.
- The app saves its state at `data/game.json`. Back it up before an event. Stop the server and move `data/` aside to start a new game. Never delete it midgame. To use a different folder set `DATA_DIR` and optionally `PORT`.

## Checks and scope
`npm test` covers steal-locking, undo, 150-player maximal steal simulation, duplicate names, validation and pause. The initial build was authored in an environment without npm registry access, so run `npm install` and `npm run build` on a network-connected machine before using. Load-test the actual network and browser clients before the event. A timer, absent-player skip, post-start late registration, family access-code recovery, and multi-game hosting are not included. The server is a single-process MVP; don't run multiple replicas against one JSON file. Do not expose the emergency API key or data folder in Git.
