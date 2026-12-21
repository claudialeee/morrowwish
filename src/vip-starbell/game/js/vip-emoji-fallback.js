// VIP Starbell: the game shows its original emoji. On a device with no font for one of them, that emoji is
// left out of the text (with its spacing) instead of appearing as an empty box. Nothing is drawn in its place:
// the offscreen canvas below only asks the browser whether it can render a character, and is never shown.
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  var EMO = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])(?:\uFE0F|\uFE0E|[\u{1F3FB}-\u{1F3FF}]|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\uFE0F?)*/gu;
  var ANY = /\p{Emoji_Presentation}|\p{Extended_Pictographic}/u;
  var proto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  var raw = proto ? { fill: proto.fillText, stroke: proto.strokeText, measure: proto.measureText } : null;
  var cache = new Map(), probe = null, refKey = null;
  function key(ch) {
    probe.clearRect(0, 0, 40, 40);
    (raw ? raw.fill : probe.fillText).call(probe, ch, 4, 4);
    var d = probe.getImageData(0, 0, 40, 40).data, h = 0, ink = 0, colour = false;
    for (var i = 0; i < d.length; i += 4) {
      h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13 + d[i + 3] * 17) >>> 0;
      if (d[i + 3]) { ink++; if (d[i] !== d[i + 1] || d[i + 1] !== d[i + 2]) colour = true; }
    }
    return { key: h + ':' + ink, colour: colour };
  }
  // A character the device cannot render draws exactly like an unassigned code point (Chrome, Android).
  // The newest block (U+1FA70-1FAFF: feather, coin, bubbles, axe, blood drop) is missing on older phones, where
  // Safari's LastResort glyph differs from the reference; those emoji are always coloured, so no colour = missing.
  var NEW_BLOCK = function (ch) { var c = ch.codePointAt(0); return c >= 0x1FA70 && c <= 0x1FAFF; };
  // gold-coins.js swaps the coin emoji for the game's own coin art, so it is never removed here.
  var KEEP = { '\u{1FA99}': true };
  function shows(ch) {
    if (cache.has(ch)) return cache.get(ch);
    var ok = true;
    try {
      if (!probe) {
        var c = document.createElement('canvas'); c.width = c.height = 40;
        probe = c.getContext('2d', { willReadFrequently: true });
        probe.font = '24px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; probe.textBaseline = 'top'; probe.fillStyle = '#000';
        refKey = key('\u{10FFFD}').key;
      }
      var k = key(ch);
      ok = k.key !== refKey && (!NEW_BLOCK(ch) || k.colour);
    } catch (_) { ok = true; }
    cache.set(ch, ok);
    return ok;
  }
  function clean(text) {
    if (typeof text !== 'string' || !ANY.test(text)) return text;
    var cut = false;
    var out = text.replace(new RegExp('[ \\u00a0]?(' + EMO.source + ')([ \\u00a0]?)', 'gu'), function (m, e, after, offset, whole) {
      if (KEEP[[...e][0]] || shows(e)) return m;
      cut = true;
      // Between words, a space on either side becomes one space; at the start or end the emoji's space goes too.
      return m !== e && offset > 0 && offset + m.length < whole.length ? ' ' : '';
    });
    return cut ? out.replace(/ {2,}/g, ' ') : out;
  }
  window.VipEmojiFallback = { clean: clean, shows: shows };
  if (raw) {
    proto.fillText = function (t, x, y, w) { return w === undefined ? raw.fill.call(this, clean(String(t)), x, y) : raw.fill.call(this, clean(String(t)), x, y, w); };
    proto.strokeText = function (t, x, y, w) { return w === undefined ? raw.stroke.call(this, clean(String(t)), x, y) : raw.stroke.call(this, clean(String(t)), x, y, w); };
    proto.measureText = function (t) { return raw.measure.call(this, clean(String(t))); };
  }
  function sweep(node) {
    if (node.nodeType === 3) { var v = node.nodeValue, c = clean(v); if (c !== v) node.nodeValue = c; return; }
    if (node.nodeType !== 1 || node.nodeName === 'SCRIPT' || node.nodeName === 'STYLE') return;
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), t;
    while ((t = walker.nextNode())) { var tv = t.nodeValue; if (ANY.test(tv)) { var tc = clean(tv); if (tc !== tv) t.nodeValue = tc; } }
  }
  function start() {
    sweep(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') sweep(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) sweep(m.addedNodes[j]);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
