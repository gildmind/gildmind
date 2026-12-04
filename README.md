# Gildmind

**An AI agent with its own wallet, on Robinhood Chain.** Live at **[gildmind.xyz](https://gildmind.xyz)**.

Make an agent: its key is made in your browser and never leaves it. It spends only inside the rules you set, signs a receipt for
everything it does, X-rays any token launch on Robinhood Chain block by block, watches the Pons launch radar and answers out loud.
This repository is the full source of the site and its engine, so every claim on the site can be checked here.

## What is in here

| Path | What it is |
|---|---|
| `site/` | The website and app served at gildmind.xyz (Cloudflare Pages). Plain HTML/CSS/JS, no build step besides partials. |
| `site/assets/js/lib/agent-key.js` | The agent key: generation, passphrase sealing, EIP-191 signing, EIP-1559 transactions, rules. |
| `site/assets/js/app-agent.js` | Agent · Forge: create, unlock, fund, rules, send, withdraw, export, delete, receipts, public profile. |
| `site/assets/js/app-verifypage.js` | Verify · Proof (`/verify`): recovers the signer of a receipt and checks the transaction it names. |
| `site/assets/js/lib/xray.js` | X-ray · Assay: replays a token's first hour from Robinhood Chain logs. |
| `site/assets/js/radar-page.js` | Radar · Prospect (`/radar`): every new Pons launch, live, one click to X-ray. |
| `site/assets/js/app-auto.js` | Autopilot · Pilot: entry/exit rules on new launches, paper mode first, a signed receipt per action. |
| `site/assets/js/app-watch.js`, `app-ask.js`, `app-swap.js`, `app-account.js` | Watch, Ask, Swap (LI.FI) and the holder pass. |
| `site/assets/js/agents-page.js` | Public agents · Hall (`/agents`): published profiles, every receipt re-verified in your browser. |
| `site/assets/js/home-cine.js` | The home page stage (WebGL): painted scenes with depth parallax and scroll transitions. |
| `site/_worker.js` | Site worker: a Robinhood Chain RPC relay, LI.FI pass-through, Pons radar/stats, the Telegram community bot. |
| `engine/` | The engine (Cloudflare Pages + D1 + Workers AI): sign-in, tier, Ask, voice, public agents, stats, read-only MCP. |
| `tests/` | Node tests for the key library (checked against viem), for X-ray (checked against real launches) and an app e2e run. |

## Where the key lives

- The private key comes from `crypto.getRandomValues` in your browser and is checked against the secp256k1 curve order.
- It is sealed with your passphrase: WebCrypto PBKDF2-SHA256 (600,000 rounds) derives an AES-256-GCM key; random salt and IV; the
  agent's address is bound to the ciphertext. Only the sealed blob is stored, in your browser's local storage.
- Neither the key nor the passphrase is ever sent anywhere. Transactions are signed in the page; only the signed transaction goes
  to a public Robinhood Chain node.
- The site's Content-Security-Policy allows scripts from the site itself only (`script-src 'self'`), and network calls only to the
  listed Robinhood Chain nodes, LI.FI and the explorer.

## Check a receipt yourself

A receipt is the canonical JSON of `{v, agent, kind, data, at}` (keys sorted, no spaces) signed as an EIP-191 message:

```js
import { recoverMessageAddress } from 'viem';
const signer = await recoverMessageAddress({ message: canonicalJson, signature: receipt.sig });
signer.toLowerCase() === receipt.agent.toLowerCase(); // true = signed by that agent
```

Or paste it on [gildmind.xyz/verify](https://gildmind.xyz/verify).

## How X-ray reads a launch

Token metadata from the contract; the creation block by checking at which block the contract code first exists; Transfer logs in
windows of 2,000 blocks from creation (about the first hour by default); the mint receiver (the launch curve), first-second buys,
the first transfer to a pool, buyers before it and holders over the scanned range. Every number links to the explorer. It reports
what happened and does not call a token good or bad.

## Pilot, honestly

Pilot only acts on launches that appear after you press Start, only inside the rules you signed, and only while your tab is open.
Paper mode records what it would have done, with a signed receipt per entry and exit; live mode needs a separate confirmation and
spends from the agent's own wallet within its caps. Market caps come from Pons; results are before fees and slippage.

## Run it locally

```
python3 -m http.server 8080 --directory site      # static preview (the app also needs the engine for Ask/voice)
npm i viem && node tests/agent-key.test.mjs        # viem is only the independent reference
node tests/xray.test.mjs
```

## Credits and licenses

- Scene art: made with FLUX.2 on Cloudflare Workers AI; depth maps with Depth Anything V2 (small).
- GSAP + ScrollTrigger, Lenis (MIT), @noble/curves and @noble/hashes (MIT), qrcode (MIT).
- Fonts: Instrument Sans (OFL), JetBrains Mono (OFL), Departure Mono by Helena Zhang (OFL).

Gildmind is provided as it is.
