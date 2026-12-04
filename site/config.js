/* =========================================================
   GILDMIND: the ONE file with token + link data. Every page reads window.GILDMIND
   and re-reads this file every ~15 s, so a new CA or link shows up without a reload.
   Empty ('') = "Soon" in the home hero, and an empty link is hidden. launch.py edits this file at launch.
   Only TRUE data. No roadmap, no launch time.
   ========================================================= */
window.GILDMIND = {
  name: 'Gildmind',
  ticker: 'GILDMIND',
  website: 'https://gildmind.xyz',
  redirectToDomain: true,    // *.pages.dev visitors go to gildmind.xyz (only once gildmind.xyz answers)
  chain: 'Robinhood Chain',
  chainId: 4663,
  launchpad: 'Pons',

  // Contract address (CA): written by launch.py AFTER the token exists. Shown ONLY in the home hero.
  contractAddress: '',

  // Launch time: shown only from launchAtFrom (16:00 UTC, same moment post 05 announces it). UTC only.
  launchAt: 'Launch today · 18:00 UTC',   // shown in the hero CA box only from launchAtFrom (UTC only, never WIB)
  launchAtFrom: '2026-12-04T16:00:00Z',
  caWatchFrom: '2026-12-04T17:50:00Z',   // optional ISO time (UTC): from here for 90 min, pages re-check this file every 3 s until the CA is set

  supply: '0',

  // Disclosure (binding project rule): EVERY wallet owned by the dev or team, including launch whitelist wallets.
  // Shown on /token. launch.py refuses to publish a CA while this list is empty.
  //   { address: '0x…', role: 'Creator' | 'Whitelist' | 'Team', rule: 'when it may sell, in plain words' }
  devWallets: [],

  // Holder pass (balance of $GILDMIND on Robinhood Chain, read on-chain at the moment of use)
  holderMin: 1000000,  // Holder
  proMin: 5000000,     // Pro

  // Burns: tokens a dev wallet sent to the dead/zero address, each one listed on /token with its transaction. None promised.
  burn: '0x000000000000000000000000000000000000dEaD',
  burns: [],

  links: {
    x: 'https://x.com/gildmind',          // https://x.com/<handle> (empty = hidden)
    telegram: 'https://t.me/gildmind',   // https://t.me/<channel> (empty = hidden)
    github: 'https://github.com/gildmind/gildmind',     // public source code (empty = hidden)
    pons: '',       // empty = automatic: https://ponsfamily.com/launchpad/<CA> once the CA exists
  },

  // Robinhood Chain (public). publicnode first: the official host is DNS-blocked by some ISPs.
  rpc: ['https://robinhood-rpc.publicnode.com', 'https://robinhood.drpc.org', 'https://robinhood.daybreak-rpc.network', 'https://rpc.mainnet.chain.robinhood.com'],
  explorer: 'https://robinhoodchain.blockscout.com',
};
