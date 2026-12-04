/* gildmind.pages.dev → gildmind.xyz (production pages.dev host only, only when config.redirectToDomain is true,
   and only if gildmind.xyz is reachable from this browser — some ISPs cache a stale "no such domain" for a while). */
(function () {
  var C = window.GILDMIND || {};
  if (!C.redirectToDomain || location.hostname !== 'gildmind.pages.dev') return;
  var target = 'https://gildmind.xyz' + location.pathname + location.search + location.hash;
  var done = false, t = setTimeout(function () { done = true; }, 3500);
  try {
    fetch('https://gildmind.xyz/robots.txt?ping=' + Date.now(), { mode: 'no-cors', cache: 'no-store' })
      .then(function () { if (!done) { clearTimeout(t); location.replace(target); } })
      .catch(function () {});
  } catch (e) {}
})();
