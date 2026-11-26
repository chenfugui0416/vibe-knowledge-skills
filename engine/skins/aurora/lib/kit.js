/* v3/lib/kit.js — 讲解线稿引擎的通用工具（每条片子都一样，不要改）
 *
 * 约定：
 *   1. 所有函数都是 t 的纯函数：不读 Date / performance，不用 Math.random，不跨帧存状态。
 *   2. 透明度一律「乘」不「赋值」：ctx.globalAlpha *= a，外层的场景淡入淡出才能生效。
 *   3. ?lint 模式下关闭字幕、颗粒、呼吸、镜头漂移 —— check.py 靠它判断「画面本身有没有在动」。
 */
(function (g) {
  'use strict';

  var W = 1080, H = 1920;
  /* 抖音竖屏安全区：顶部 200px、底部 300px 不放内容；字幕基线 1500 */
  var SAFE = { top: 200, bot: 1620, left: 84, right: 996, subY: 1500 };
  var LINT = /[?&]lint\b/.test(g.location ? g.location.search : '');

  var P = {
    bg: '#070605', halo: '#5A3A18', cold: '#13243A',
    gold: '#F2C14E', goldHi: '#FFE9B8', goldLo: '#8C6B1F',
    cream: '#F3ECDD', dim: '#9A917C', faint: '#4E4737',
    red: '#E5484D', blue: '#8FC1EE',
    paper: '#F1E9D6', paperLo: '#CFC3A2', paperDk: '#A79B7C', ink: '#1B150D'
  };
  var SERIF = '"PingFang SC","Hiragino Sans GB","Heiti SC",sans-serif';
  var SANS = '"PingFang SC","Hiragino Sans GB","Heiti SC",sans-serif';
  var MONO = 'Menlo,"SF Mono",Monaco,monospace';

  /* ---------- 数值 ---------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  /* seg：t 落在 [a,b] 里的进度 0..1 —— 所有动画都用它切时间 */
  function seg(t, a, b) { return b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a), 0, 1); }
  function sm(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function eo(k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }
  function ei(k) { k = clamp(k, 0, 1); return k * k * k; }
  function eio(k) { k = clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function back(k) { k = clamp(k, 0, 1); var c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  /* 确定性伪随机：同一个 n 永远返回同一个 0..1 */
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  /* 关键帧：kf(t, [[时刻, 值, 缓动函数?], ...])，缓动作用在「到达这一帧」的那一段上 */
  function kf(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (var i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) {
        var k = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
        var e = keys[i][2] || sm;
        return lerp(keys[i - 1][1], keys[i][1], e(k));
      }
    }
    return keys[keys.length - 1][1];
  }

  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function rgba(h, a) { var v = hex(h); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + clamp(a, 0, 1).toFixed(4) + ')'; }
  function mix(h1, h2, k) {
    var x = hex(h1), y = hex(h2); k = clamp(k, 0, 1);
    return 'rgb(' + Math.round(lerp(x[0], y[0], k)) + ',' + Math.round(lerp(x[1], y[1], k)) + ',' + Math.round(lerp(x[2], y[2], k)) + ')';
  }

  /* ---------- 文字 ---------- */
  function setFont(ctx, size, o) { ctx.font = (o.w || 600) + ' ' + size + 'px ' + (o.font || SERIF); }
  /* txt：画一行字，返回宽度。o = {a, color, align, w, font, track, glow, base} */
  function txt(ctx, s, x, y, size, o) {
    o = o || {}; s = String(s);
    var a = (o.a == null) ? 1 : clamp(o.a, 0, 1);
    ctx.save();
    setFont(ctx, size, o);
    if (o.track && 'letterSpacing' in ctx) ctx.letterSpacing = o.track + 'px';
    var w = ctx.measureText(s).width;
    if (a > 0.002) {
      ctx.globalAlpha *= a;
      ctx.textAlign = o.align || 'center';
      ctx.textBaseline = o.base || 'middle';
      if (o.glow) { ctx.shadowColor = o.glowColor || o.color || P.gold; ctx.shadowBlur = o.glow; }
      ctx.fillStyle = o.color || P.cream;
      ctx.fillText(s, x, y);
    }
    ctx.restore();
    return w;
  }
  function measure(ctx, s, size, o) { ctx.save(); setFont(ctx, size, o || {}); var w = ctx.measureText(String(s)).width; ctx.restore(); return w; }

  /* ---------- 字幕：底部居中，逐字浮现，重点词变金 ---------- */
  var PUNCT = '，。？！、；：—…';
  function wrapSub(ctx, text, size, maxW) {
    if (measure(ctx, text, size, { w: 700 }) <= maxW) return [text];
    var mid = text.length / 2, best = -1, bd = 1e9;
    for (var i = 1; i < text.length - 1; i++) {
      if (PUNCT.indexOf(text[i]) >= 0) { var d = Math.abs(i + 1 - mid); if (d < bd) { bd = d; best = i + 1; } }
    }
    if (best < 0) best = Math.ceil(mid);
    return [text.slice(0, best), text.slice(best)];
  }
  function emMask(text, em) {
    var m = [], i, j;
    for (i = 0; i < text.length; i++) m.push(false);
    for (j = 0; em && j < em.length; j++) {
      var p = text.indexOf(em[j]);
      if (p >= 0) for (i = 0; i < em[j].length; i++) m[p + i] = true;
    }
    return m;
  }
  function sub(ctx, line, t) {
    if (!line || LINT) return;
    var u = t - line.t0, d = line.t1 - line.t0;
    if (u < 0 || u > d) return;
    var size = 58, lh = 80, text = line.text;
    var rows = wrapSub(ctx, text, size, 900), mask = emMask(text, line.em);
    var n = text.length, step = Math.min(0.05, 0.55 / n);
    var out = line.join ? 1 : seg(d - u, 0, 0.12);
    var y0 = SAFE.subY - (rows.length - 1) * lh / 2, idx = 0;
    ctx.save();
    ctx.font = '700 ' + size + 'px ' + SERIF;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 3;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r], x = 540 - ctx.measureText(row).width / 2, y = y0 + r * lh;
      for (var c = 0; c < row.length; c++, idx++) {
        var a = sm(seg(u, idx * step, idx * step + 0.12)) * out;
        var cw = ctx.measureText(row[c]).width;
        if (a > 0.002) {
          ctx.globalAlpha = a;
          ctx.fillStyle = mask[idx] ? P.gold : P.cream;
          ctx.fillText(row[c], x, y + 8 * (1 - a));
        }
        x += cw;
      }
    }
    ctx.restore();
  }

  /* ---------- 底与收尾 ---------- */
  /* bg：近黑暖底 + 中央光晕。o = {hx, hy, hr, halo(0..1), cold(0..1 进太空时变冷)} */
  function bg(ctx, t, o) {
    o = o || {};
    var cold = clamp(o.cold || 0, 0, 1);
    ctx.fillStyle = mix(P.bg, '#04060A', cold);
    ctx.fillRect(0, 0, W, H);
    var breath = LINT ? 1 : (0.93 + 0.07 * Math.sin(t * 1.25));
    var al = ((o.halo == null) ? 0.5 : o.halo) * breath;
    var cx = (o.hx == null) ? 540 : o.hx, cy = (o.hy == null) ? 860 : o.hy, r = o.hr || 980;
    var gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    var c = mix(P.halo, P.cold, cold);
    var v = c.match(/\d+/g);
    function cc(a) { return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a.toFixed(4) + ')'; }
    gr.addColorStop(0, cc(al)); gr.addColorStop(0.45, cc(al * 0.55)); gr.addColorStop(1, cc(0));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  }
  var grainTile = null;
  function makeGrain() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var x = c.getContext('2d'), im = x.createImageData(256, 256), d = im.data;
    for (var i = 0; i < 256 * 256; i++) {
      var v = hash(i * 1.37 + 5.1), l = v > 0.5 ? 255 : 0;
      d[i * 4] = l; d[i * 4 + 1] = l; d[i * 4 + 2] = l; d[i * 4 + 3] = Math.round(Math.abs(v - 0.5) * 2 * 22);
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  /* finish：暗角 + 颗粒，每帧最后调用一次 */
  function finish(ctx, t) {
    var gr = ctx.createRadialGradient(540, 940, 520, 540, 940, 1240);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    if (LINT) return;
    if (!grainTile) grainTile = makeGrain();
    var f = Math.round(t * 30), ox = Math.floor(hash(f * 3.1) * 256), oy = Math.floor(hash(f * 7.7 + 1) * 256);
    ctx.save();
    ctx.globalAlpha = 0.28;                       /* 颗粒别太重：重了成片体积会翻几倍 */
    ctx.translate(-ox, -oy);
    ctx.fillStyle = ctx.createPattern(grainTile, 'repeat');
    ctx.fillRect(ox, oy, W, H);
    ctx.restore();
  }
  /* drift：极慢的推近，让定格的画面也「活着」；lint 时关闭，不算作动作 */
  function drift(ctx, t, amt) {
    if (LINT) return;
    var s = 1 + (amt == null ? 0.012 : amt) * Math.sin(t * 0.42);
    ctx.translate(540, 960); ctx.scale(s, s); ctx.translate(-540, -960);
  }
  function flash(ctx, a, color) {
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1); ctx.fillStyle = color || P.goldHi; ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  /* ---------- 线与形 ---------- */
  /* trace：把折线「画出来」，prog 0..1。o = {color, w, glow, a, close, dash} */
  function trace(ctx, pts, prog, o) {
    o = o || {}; prog = clamp(prog, 0, 1);
    if (prog <= 0 || pts.length < 2) return;
    var p = pts.slice(); if (o.close) p.push(pts[0]);
    var len = [], total = 0, i;
    for (i = 1; i < p.length; i++) { var l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); len.push(l); total += l; }
    var left = total * prog;
    ctx.save();
    ctx.globalAlpha *= (o.a == null ? 1 : clamp(o.a, 0, 1));
    ctx.strokeStyle = o.color || P.gold; ctx.lineWidth = o.w || 3;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (o.dash) ctx.setLineDash(o.dash);
    if (o.glow) { ctx.shadowColor = o.glowColor || o.color || P.gold; ctx.shadowBlur = o.glow; }
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    for (i = 1; i < p.length && left > 0; i++) {
      var k = Math.min(1, left / len[i - 1]);
      ctx.lineTo(lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k));
      left -= len[i - 1];
    }
    ctx.stroke();
    ctx.restore();
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
  function dot(ctx, x, y, r, color, glow) {
    ctx.save();
    if (glow) { ctx.shadowColor = color || P.gold; ctx.shadowBlur = glow; }
    ctx.fillStyle = color || P.gold; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  /* tag：小圆点 + 引线 + 小字标注。贴在「已经在屏上的东西」旁边，不单独成画面 */
  function tag(ctx, x1, y1, x2, y2, text, prog, o) {
    o = o || {}; prog = clamp(prog, 0, 1);
    if (prog <= 0) return;
    ctx.save(); ctx.globalAlpha *= sm(seg(prog, 0, 0.3));
    dot(ctx, x1, y1, 4, o.color || P.gold);
    ctx.restore();
    trace(ctx, [[x1, y1], [x2, y2]], seg(prog, 0, 0.6), { color: o.color || P.goldLo, w: 1.5 });
    txt(ctx, text, x2 + (o.align === 'right' ? -10 : 10), y2, o.size || 28,
      { align: o.align || 'left', color: o.textColor || P.cream, font: SANS, w: 500, a: sm(seg(prog, 0.4, 1)) });
  }
  /* 星空：a 透明度，off 纵向视差偏移（像素） */
  function stars(ctx, a, off, n) {
    if (a <= 0.002) return;
    n = n || 110; off = off || 0;
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1); ctx.fillStyle = '#DCE7F5';
    for (var i = 0; i < n; i++) {
      var x = hash(i * 2.3 + 1) * W, y = ((hash(i * 5.9 + 2) * 2600 + off) % 2600) - 340;
      if (y < -4 || y > H + 4) continue;
      var r = 0.7 + hash(i * 9.1 + 3) * 1.6;
      ctx.globalAlpha = clamp(a, 0, 1) * (0.35 + 0.65 * hash(i * 3.3 + 4));
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  g.K = {
    W: W, H: H, SAFE: SAFE, LINT: LINT, P: P, SERIF: SERIF, SANS: SANS, MONO: MONO,
    clamp: clamp, lerp: lerp, seg: seg, sm: sm, eo: eo, ei: ei, eio: eio, back: back, hash: hash, kf: kf,
    rgba: rgba, mix: mix, txt: txt, measure: measure, sub: sub,
    bg: bg, finish: finish, drift: drift, flash: flash,
    trace: trace, poly: poly, rr: rr, dot: dot, tag: tag, stars: stars
  };
})(window);
