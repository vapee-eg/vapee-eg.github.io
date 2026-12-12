/* Public per-product view counter.
   Reads and increments counts at abacus.jasoncameron.dev (free, no auth, CORS open).
   One "hit" per product per browser session, when its product page opens. */
(function () {
  var NS = 'vapee-views';
  var API = 'https://abacus.jasoncameron.dev';
  var LABEL = 'مشاهدة';

  function keyOf(name) {
    return encodeURIComponent(String(name).trim().toLowerCase().replace(/\s+/g, '-'));
  }
  function get(name) {
    return fetch(API + '/get/' + NS + '/' + keyOf(name), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { return typeof d.value === 'number' ? d.value : null; })
      .catch(function () { return null; });
  }
  function hit(name) {
    return fetch(API + '/hit/' + NS + '/' + keyOf(name), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { return typeof d.value === 'number' ? d.value : null; })
      .catch(function () { return null; });
  }
  function text(n) { return n + ' ' + LABEL; }

  function paint(el, n) {
    if (n === null) n = 0;
    el.style.display = '';
    el.textContent = text(n);
  }

  function paintCards() {
    var cards = document.querySelectorAll('.vp-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var nameEl = card.querySelector('.vp-name');
      var btn = card.querySelector('.vp-cardbtn') || card;
      if (!nameEl || !btn) continue;
      var name = nameEl.textContent;
      var slot = btn.querySelector('.vp-views');
      if (!slot) {
        slot = document.createElement('span');
        slot.className = 'vp-views';
        btn.appendChild(slot);
      }
      (function (slot, name) {
        get(name).then(function (n) { paint(slot, n); });
      })(slot, name);
    }
  }

  function countVisit() {
    var hash = (location.hash || '').replace(/^#/, '');
    if (hash.indexOf('/device/') !== 0) return;
    var h1 = document.querySelector('h1');
    if (!h1) return;
    var name = h1.textContent;
    var k = 'vapee-view-' + keyOf(name);
    var seen = false;
    try { seen = !!sessionStorage.getItem(k); } catch (e) {}
    var p;
    if (seen) {
      p = get(name);
    } else {
      try { sessionStorage.setItem(k, '1'); } catch (e) {}
      p = hit(name);
    }
    p.then(function (n) {
      var slot = document.querySelector('.vp-views-device');
      if (!slot) {
        slot = document.createElement('p');
        slot.className = 'vp-views vp-views-device';
        if (h1.parentNode) h1.parentNode.insertBefore(slot, h1.nextSibling);
      }
      paint(slot, n);
    });
  }

  function run() {
    setTimeout(function () {
      paintCards();
      countVisit();
    }, 600);
  }

  window.addEventListener('load', run);
  window.addEventListener('hashchange', run);
})();
