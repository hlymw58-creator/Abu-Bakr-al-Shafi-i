
(function () {
  function sha256(bytes) {
    var K = [], H = [], i, j, p = 2, n = 0;
    function frac(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    while (n < 64) {
      var prime = true;
      for (i = 2; i * i <= p; i++) if (p % i === 0) { prime = false; break; }
      if (prime) { if (n < 8) H[n] = frac(Math.pow(p, .5)); K[n++] = frac(Math.pow(p, 1 / 3)); }
      p++;
    }
    var l = bytes.length, w = [], m = [];
    for (i = 0; i < l; i++) m[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
    m[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    m[(((l + 8) >> 6) << 4) + 15] = l * 8;
    for (j = 0; j < m.length; j += 16) {
      var a = H.slice(0, 8);
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = m[j + i] | 0;
        else {
          var g0 = w[i - 15], g1 = w[i - 2];
          w[i] = (w[i - 16] + (((g0 >>> 7) | (g0 << 25)) ^ ((g0 >>> 18) | (g0 << 14)) ^ (g0 >>> 3)) +
                  w[i - 7] + (((g1 >>> 17) | (g1 << 15)) ^ ((g1 >>> 19) | (g1 << 13)) ^ (g1 >>> 10))) | 0;
        }
        var e = a[4], t1 = (a[7] + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) +
                ((e & a[5]) ^ (~e & a[6])) + K[i] + w[i]) | 0;
        var q = a[0], t2 = ((((q >>> 2) | (q << 30)) ^ ((q >>> 13) | (q << 19)) ^ ((q >>> 22) | (q << 10))) +
                ((q & a[1]) ^ (q & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 32; i++) out[i] = (H[i >> 2] >>> (24 - (i % 4) * 8)) & 255;
    return out.buffer;
  }
  try {
    if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest)) {
      var fake = { subtle: { digest: function (alg, data) { return Promise.resolve(sha256(new Uint8Array(data.buffer || data))); } },
                   getRandomValues: window.crypto && window.crypto.getRandomValues ? window.crypto.getRandomValues.bind(window.crypto) : undefined };
      Object.defineProperty(window, "crypto", { value: fake, configurable: true });
    }
  } catch (_) {}
})();
