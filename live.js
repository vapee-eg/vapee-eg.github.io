/* Live "people on this product right now".
   Backend: Supabase (project vapee-presence). A visitor sends a heartbeat every 25s
   while a product page is open; the counter counts heartbeats seen in the last 75s,
   so the number falls back to 0 about a minute after the last person leaves. */
(function () {
  var API = 'https://cbbxzletvcrxrgddmrmt.supabase.co/rest/v1/rpc';
  var KEY = 'sb_publishable_YkK2Tt1viarctAgfbJw5ew_qpDVdFCt';
  var HEARTBEAT_MS = 25000;
  var POLL_MS = 20000;

  function session() {
    try {
      var s = sessionStorage.getItem('vapee-session');
      if (!s) {
        s = Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem('vapee-session', s);
      }
      return s;
    } catch (e) {
      return 'anon';
    }
  }
  function keyOf(name) {
    return String(name).trim().toLowerCase().replace(/\s+/g, '-');
  }
  function call(fn, body) {
    return fetch(API + '/' + fn, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.ok ? r.json().catch(function () { return null; }) : null; })
      .catch(function () { return null; });
  }

  var eye = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1.9 12S5.6 5.7 12 5.7 22.1 12 22.1 12 18.4 18.3 12 18.3 1.9 12 1.9 12z"/><circle cx="12" cy="12" r="3.1"/></svg>';

  function slotFor(card) {
    var btn = card.querySelector('.vp-cardbtn') || card;
    var s = btn.querySelector('.vp-online');
    if (!s) {
      s = document.createElement('span');
      s.className = 'vp-online';
      btn.appendChild(s);
    }
    return s;
  }
  function paint(slot, n) {
    slot.innerHTML = eye + '<b>' + (n || 0) + '</b>';
    slot.setAttribute('data-count', String(n || 0));
  }

  function paintCards(counts) {
    var cards = document.querySelectorAll('.vp-card');
    for (var i = 0; i < cards.length; i++) {
      var nameEl = cards[i].querySelector('.vp-name');
      if (!nameEl) continue;
      var k = keyOf(nameEl.textContent);
      paint(slotFor(cards[i]), counts[k]);
    }
  }

  function deviceHeading() {
    return document.querySelector('.vp-detail-info h1') || document.querySelector('.vp-detail h1');
  }
  function deviceName() {
    var h1 = deviceHeading();
    return h1 ? h1.textContent : null;
  }

  function paintDevice(counts) {
    var name = deviceName();
    if (!name) return;
    var slot = document.querySelector('.vp-online-device');
    if (!slot) {
      var h1 = deviceHeading();
      if (!h1 || !h1.parentNode) return;
      slot = document.createElement('p');
      slot.className = 'vp-online vp-online-device';
      h1.parentNode.insertBefore(slot, h1.nextSibling);
    }
    paint(slot, counts[keyOf(name)]);
  }

  function poll() {
    call('online_counts').then(function (rows) {
      var counts = {};
      if (rows && rows.length) {
        for (var i = 0; i < rows.length; i++) counts[rows[i].product] = rows[i].people;
      }
      paintCards(counts);
      paintDevice(counts);
    });
  }

  var lastBeat = 0;
  function onDevicePage() {
    var hash = (location.hash || '').replace(/^#/, '');
    return hash.indexOf('/device/') === 0 && !!deviceHeading();
  }
  function heartbeat() {
    window.__liveBeatCalls = (window.__liveBeatCalls || 0) + 1;
    if (!onDevicePage()) return;
    var now = Date.now();
    if (now - lastBeat < 18000) return;
    lastBeat = now;
    window.__liveSent = (window.__liveSent || 0) + 1;
    call('heartbeat', { p_product: keyOf(deviceHeading().textContent), p_session: session() });
  }

  function run() {
    setTimeout(function () { heartbeat(); poll(); }, 900);
    setTimeout(function () { heartbeat(); poll(); }, 2600);
    setTimeout(function () { heartbeat(); poll(); }, 5000);
    setTimeout(function () { heartbeat(); poll(); }, 9000);
  }

  window.addEventListener('load', run);
  window.addEventListener('hashchange', run);
  setInterval(function () { heartbeat(); poll(); }, POLL_MS);
})();
