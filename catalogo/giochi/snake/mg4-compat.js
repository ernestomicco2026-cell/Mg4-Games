/* MG4 Games - polyfill per il WebView di Android 9. Caricato prima del motore. ES5. */
(function () {
  'use strict';
  if (typeof window.globalThis === 'undefined') window.globalThis = window;
  if (!Array.prototype.flat) {
    Object.defineProperty(Array.prototype, 'flat', { configurable: true, writable: true, value: function (d) {
      d = d === undefined ? 1 : d;
      return d > 0 ? this.reduce(function (a, v) { return a.concat(Array.isArray(v) ? v.flat(d - 1) : v); }, []) : this.slice();
    } });
  }
  if (!Array.prototype.flatMap) {
    Object.defineProperty(Array.prototype, 'flatMap', { configurable: true, writable: true, value: function (f, t) {
      return this.map(f, t).flat(1);
    } });
  }
  if (!Array.prototype.at) {
    Object.defineProperty(Array.prototype, 'at', { configurable: true, writable: true, value: function (i) {
      i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i];
    } });
  }
  if (!String.prototype.replaceAll) {
    Object.defineProperty(String.prototype, 'replaceAll', { configurable: true, writable: true, value: function (a, b) {
      return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(b);
    } });
  }
  if (!Object.fromEntries) {
    Object.fromEntries = function (it) { var o = {}; Array.from(it).forEach(function (p) { o[p[0]] = p[1]; }); return o; };
  }
  if (!Object.hasOwn) {
    Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  }
  if (typeof Promise !== 'undefined' && !Promise.allSettled) {
    Promise.allSettled = function (list) {
      return Promise.all(Array.from(list).map(function (p) {
        return Promise.resolve(p).then(function (v) { return { status: 'fulfilled', value: v }; },
                                       function (r) { return { status: 'rejected', reason: r }; });
      }));
    };
  }
  if (typeof window.queueMicrotask !== 'function') {
    window.queueMicrotask = function (f) { Promise.resolve().then(f); };
  }
})();
