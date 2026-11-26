/* film.js —《一本书要 250 头牛》· Vibe知识大赏 · 极光质感皮肤（v4）
 *
 * 皮肤：暗紫黑底 + 品红/紫/琥珀三团漂移极光 + 无衬线大字 + 渐变数字 + 发丝线 + 玻璃卡。
 * 事实（见 制作记录/01-事实核查.md）：
 *   温彻斯特圣经 12 世纪，468 叶 / 936 页，约 250 头小牛犊皮（维基、Khan Academy、Guardian）。
 *   抄写速度约每天 2 页（Brittany 研究 2.85 叶/天；15 世纪 1–1.5 叶/天，取 2 页/天为中位）。
 *   古腾堡圣经 B42：1282 页两卷、约 180 部（1455 年信件给 158 与 180 两说），现存 49 部。
 *   15 世纪好纸价约为羊皮纸的 1/6（Ames-Lewis）。
 * 节拍：BGM 原速 112.8 BPM，半小节 1.0638 秒，全片 28 小节 = 59.574 秒。
 */
(function (g) {
  'use strict';
  var K = g.K, T = g.THINGS, P = K.P;
  var seg = K.seg, sm = K.sm, eo = K.eo, eio = K.eio, lerp = K.lerp, clamp = K.clamp, back = K.back;
  var hash = K.hash;

  var BPM = 112.8, HB = 60 / BPM * 2;
  function hb(n) { return Math.round(n * HB * 1e6) / 1e6; }

  /* ===== 皮肤：极光质感（样片那套审美） ===== */
  P.bg = '#0B0610'; P.halo = '#2B1030';
  P.gold = '#FFC46B'; P.goldHi = '#FFE7C2'; P.goldLo = '#9A7442';
  P.cream = '#F7F3FA'; P.dim = '#ABA0B4'; P.faint = '#5C5066';
  P.paper = '#F2E8D4'; P.paperLo = '#D3C3A4'; P.paperDk = '#9C8A6A'; P.ink = '#140C16';
  P.mag = '#E8459A'; P.vio = '#9A6BFF'; P.blue = '#8FC1EE'; P.red = '#E5484D';

  /* ================= ① 逐句画面表 ================= */
  var LINES = [
    { a: 0, b: 3, scene: 'A', text: '中世纪，一本书能换一群牛。', em: ['一本书', '一群牛'],
      thing: '摊开的圣经和走进书页的三头牛', act: '牛一头一头走进书页，书变厚变大', how: '照着画', delta: '开场的书和牛' },
    { a: 3, b: 5, scene: 'A', text: '先猜：一头，还是两百头？', em: ['两百头'],
      thing: '书上方两块牌子：一头牛 / 两百头牛', act: '两块牌子依次弹出来', how: '亲自试', delta: '多了两块选项牌' },
    { a: 5, b: 8, scene: 'A', text: '都不是。是 250 头小牛。', em: ['250 头'],
      thing: '两块牌被划掉，250 个大字 + 一片牛群', act: '牌子划掉，牛群从右边一格格占满画面', how: '照着画', delta: '牛群铺开，数字压上来' },

    { a: 8, b: 11, scene: 'B', text: '一张书页，是牛皮做的。', em: ['牛皮'],
      thing: '绷在木框上晾着的牛皮', act: '木框先立起，皮在框里被绷平、拉紧', how: '照着画', delta: '木框和湿皮进场' },
    { a: 11, b: 14, scene: 'B', text: '一头小牛，裁出四页。', em: ['四页'], prop: true,
      thing: '一张皮和落下来的四张书页', act: '皮被裁开，四张页一张张落到下面叠好', how: '当场做', delta: '皮被裁成四页' },
    { a: 14, b: 17, scene: 'B', text: '温彻斯特圣经，468 页。', em: ['468 页'], prop: true,
      thing: '468 个格子的计数墙', act: '格子一格格亮到 468，读数跟着跳', how: '当场做', delta: '换成整面计数墙' },

    { a: 17, b: 20, scene: 'C', text: '纸有了，还得一个字一个字抄。', em: ['一个字一个字'],
      thing: '一张空白的对开页和一支羽毛笔', act: '笔尖落纸，一行行字从左往右长出来', how: '当场做', delta: '换成空白的页和笔' },
    { a: 20, b: 22, scene: 'C', text: '一个抄写员，一天两页。', em: ['两页'], prop: true,
      thing: '同一页旁边两个格子：今天两张', act: '两个格子亮起，后面第九个格子是空的', how: '当场做', delta: '多了今天的两格' },
    { a: 22, b: 25, scene: 'C', text: '468 页，要写 234 天。', em: ['234 天'], prop: true,
      thing: '一条 234 格的日历带', act: '日历一格格填满，页数读数爬到 468', how: '一张图', delta: '同一面墙换成日历' },

    { a: 25, b: 28, scene: 'D', text: '可牛要养两年，才够一张皮。', em: ['两年'],
      thing: '木栏里的一头小牛', act: '小牛从膝盖高长到齐栏高，栏边刻度走完两年', how: '照着画', delta: '换成牛栏和一头牛' },
    { a: 28, b: 31, scene: 'D', text: '250 头，就是 250 个两年。', em: ['250 个两年'], prop: true,
      thing: '250 个小牛栏铺成一面墙', act: '牛栏一格一格长出小牛，铺满整屏', how: '一张图', delta: '一头牛变成 250 个牛栏' },
    { a: 31, b: 34, scene: 'D', text: '抄完，他会写：请为我祈祷。', em: ['请为我祈祷'],
      thing: '页脚一张手写的条子和墨迹', act: '条子被贴到页脚，墨迹由湿变干', how: '只上字', delta: '页脚多了那张条子' },

    { a: 34, b: 37, scene: 'E', text: '1455 年，美因茨，一台压机。', em: ['压机'],
      thing: '木制螺旋压机，台面上一张纸', act: '压板转下来压到纸上，纸被压出字', how: '照着画', delta: '换成压机' },
    { a: 37, b: 40, scene: 'E', text: '古腾堡一次印 180 本。', em: ['180 本'], prop: true,
      thing: '压机旁 180 个格子和两摞纸页', act: '格子一格格亮到 180，两摞纸页长高', how: '当场做', delta: '压机旁多出 180 格' },
    { a: 40, b: 43, scene: 'E', text: '一本 1282 页，分两卷。', em: ['1282 页'], prop: true,
      thing: '两本立着的厚书和页数读数', act: '两卷书立起，读数从 0 爬到 1282', how: '并排比', delta: '两摞纸变成两卷书' },

    { a: 43, b: 46, scene: 'F', text: '同样的纸，价钱差六倍。', em: ['六倍'],
      thing: '两张价签：羊皮纸和纸', act: '两张签立起，羊皮纸那张高出一大截', how: '并排比', delta: '换成两张价签' },
    { a: 46, b: 48, scene: 'F', text: '便宜的不是字，是不用再杀牛。', em: ['不用再杀牛'], prop: true,
      thing: '左边空掉的牛栏和右边长高的纸垛', act: '牛栏一格格格子变空，纸垛一摞摞长高', how: '并排比', delta: '牛栏空、纸垛高' },
    { a: 48, b: 50, scene: 'F', text: '一本书，从一群牛变成一叠纸。', em: ['一叠纸'],
      thing: '一本摊开的书和一叠裁好的纸', act: '牛群缩成剪影退场，纸叠合上变成书', how: '一张图', delta: '牛退场，纸合起来' },

    { a: 50, b: 53, scene: 'G', text: '开头那群牛，现在去哪了？', em: ['哪'], prop: true, echo: true,
      thing: '开头那本摊开的书和远处的牛群', act: '牛群往后退、变小、变暗，书翻回第一页', how: '照着画', delta: '回到开场的书' },
    { a: 53, b: 56, scene: 'G', text: '在你手机里，一格电就装下。', em: ['一格电'], prop: true, merge: true,
      thing: '手机屏幕上的一页字，和缩进屏幕的 250 个格子', act: '满墙的格子缩小、钻进手机屏，屏幕亮起来', how: '一张图', delta: '格子钻进手机' }
  ];
  LINES.forEach(function (l) { l.t0 = hb(l.a); l.t1 = hb(l.b); });
  function L(i) { return LINES[i].t0; }

  /* ================= 皮肤工具 ================= */
  var W = K.W, H = K.H;

  /* 极光：三团缓慢漂移的光斑（lint 模式下冻结，不算作动作） */
  function aurora(ctx, t, o) {
    o = o || {};
    var tt = K.LINT ? 12.6 : t;
    var a = (o.a == null) ? 1 : o.a;
    var bs = [
      { c: P.mag, x: 300 + 96 * Math.sin(tt * 0.21), y: 640 + 70 * Math.cos(tt * 0.17), r: 660, al: 0.30 },
      { c: P.vio, x: 812 + 84 * Math.cos(tt * 0.19 + 1.3), y: 1210 + 88 * Math.sin(tt * 0.23), r: 700, al: 0.26 },
      { c: P.gold, x: 520 + 74 * Math.sin(tt * 0.26 + 2.1), y: 1520 + 54 * Math.sin(tt * 0.31), r: 640, al: 0.22 },
      { c: P.vio, x: 240 + 60 * Math.cos(tt * 0.24 + 0.6), y: 1740 + 40 * Math.sin(tt * 0.28), r: 520, al: 0.16 }
    ];
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1);
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      gr.addColorStop(0, K.rgba(b.c, b.al)); gr.addColorStop(0.5, K.rgba(b.c, b.al * 0.34)); gr.addColorStop(1, K.rgba(b.c, 0));
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  /* 发丝线 */
  function hair(ctx, x1, x2, y, a, w) {
    ctx.save(); ctx.globalAlpha *= clamp(a == null ? 1 : a, 0, 1);
    var gr = ctx.createLinearGradient(x1, 0, x2, 0);
    gr.addColorStop(0, K.rgba(P.cream, 0)); gr.addColorStop(0.5, K.rgba(P.cream, 0.5)); gr.addColorStop(1, K.rgba(P.cream, 0));
    ctx.fillStyle = gr; ctx.fillRect(x1, y, x2 - x1, w || 1.4);
    ctx.restore();
  }

  /* 渐变大字（样片的主标题写法） */
  function big(ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    ctx.font = (o.w || 700) + ' ' + size + 'px ' + (o.font || K.SANS);
    if (o.track && 'letterSpacing' in ctx) ctx.letterSpacing = o.track + 'px';
    var w = ctx.measureText(s).width;
    ctx.globalAlpha *= clamp(o.a == null ? 1 : o.a, 0, 1);
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
    if (o.grad === false) { ctx.fillStyle = o.color || P.cream; }
    else {
      var gr = ctx.createLinearGradient(x - w / 2, y - size * 0.5, x + w / 2, y + size * 0.5);
      gr.addColorStop(0, o.c1 || '#FFE7C2'); gr.addColorStop(0.42, o.c2 || P.gold); gr.addColorStop(0.74, o.c3 || P.mag); gr.addColorStop(1, o.c4 || P.vio);
      ctx.fillStyle = gr;
    }
    if (o.glow) { ctx.shadowColor = o.glowColor || K.rgba(P.mag, 0.75); ctx.shadowBlur = o.glow; }
    ctx.fillText(s, x, y);
    ctx.restore();
    return w;
  }

  /* 玻璃卡 */
  function glass(ctx, x, y, w, h, r, a) {
    ctx.save(); ctx.globalAlpha *= clamp(a == null ? 1 : a, 0, 1);
    K.rr(ctx, x, y, w, h, r == null ? 26 : r);
    var gr = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
    gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.045)'); gr.addColorStop(1, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = K.rgba(P.cream, 0.22); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  /* 计数格（贯穿道具：一格 = 一页 / 一头牛） */
  function pipGrid(ctx, n, cols, x0, y0, cw, gap, fill, o) {
    o = o || {};
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), c = i % cols;
      var x = x0 + c * (cw + gap), y = y0 + r * (cw + gap);
      var a = clamp(fill(i), 0, 1);
      K.rr(ctx, x, y, cw, cw, cw * 0.24);
      if (a <= 0.004) { ctx.fillStyle = K.rgba(P.cream, o.empty == null ? 0.07 : o.empty); ctx.fill(); continue; }
      ctx.save(); ctx.globalAlpha *= a;
      var gr = ctx.createLinearGradient(x, y, x + cw, y + cw);
      gr.addColorStop(0, o.c1 || P.gold); gr.addColorStop(1, o.c2 || P.mag);
      ctx.fillStyle = gr;
      if (a > 0.5) { ctx.shadowColor = K.rgba(P.mag, 0.5); ctx.shadowBlur = 12; }
      ctx.fill(); ctx.restore();
    }
  }

  /* 底部读数条：左标题 + 右数值 */
  function readout(ctx, label, value, a, dy) {
    if (a <= 0.004) return;
    var y = 1290 + (dy || 0);
    hair(ctx, 84, 996, y - 46, a * 0.7);
    K.txt(ctx, label, 84, y, 26, { align: 'left', color: P.dim, font: K.SANS, w: 500, a: a, track: 2 });
    K.txt(ctx, value, 996, y, 40, { align: 'right', color: P.gold, font: K.MONO, w: 700, a: a });
  }

  /* 木栏（牛栏） */
  function fence(ctx, x, y, w, h, a) {
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1);
    ctx.strokeStyle = K.rgba(P.paperLo, 0.5); ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h);
    ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.stroke();
    ctx.restore();
  }

  /* 一叠纸（页） */
  function stack(ctx, x, y, n, w, h, a) {
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1);
    for (var i = 0; i < n; i++) {
      var yy = y - i * (h * 0.16);
      ctx.fillStyle = i % 2 ? K.rgba(P.paperLo, 0.92) : K.rgba(P.paper, 0.95);
      ctx.fillRect(x - w / 2 + (i % 2 ? 2 : 0), yy - h, w, h);
      ctx.strokeStyle = K.rgba(P.paperDk, 0.7); ctx.lineWidth = 1; ctx.strokeRect(x - w / 2 + (i % 2 ? 2 : 0), yy - h, w, h);
    }
    ctx.restore();
  }

  /* ================= ② 场景 ================= */

  /* —— A 先猜：一本书换一群牛 —— */
  function sceneA(ctx, t, E) {
    var a0 = E.at(0), a1 = E.at(1), a2 = E.at(2), i;
    aurora(ctx, t, { a: 1 });

    var grow = 1 + 0.06 * sm(seg(a0, 0.2, 2.6)) + 0.05 * sm(seg(a2, 0, 1.4));
    var bk = 620 * grow, by = 1000;
    var bA = sm(seg(a0, 0.05, 0.6)) * (1 - 0.55 * sm(seg(a2, 2.2, 3.2)));
    if (bA > 0.004) {
      ctx.save();
      var gl = ctx.createRadialGradient(540, by, 40, 540, by, 520);
      gl.addColorStop(0, K.rgba(P.gold, 0.26 * bA)); gl.addColorStop(1, K.rgba(P.gold, 0));
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H); ctx.restore();
      T.openBook(ctx, 540, by, bk, { a: bA, page: P.paper, pageLo: P.paperLo });
    }

    /* 三头牛走进书里 */
    var cows = [[0.15, 720, 250], [0.75, 470, 226], [1.35, 240, 198], [1.95, 860, 210]];
    for (i = 0; i < cows.length; i++) {
      var c = cows[i], k = seg(a0, c[0], c[0] + 1.9);
      if (k <= 0) continue;
      var cx = lerp(1200, c[1], eo(k));
      T.cow(ctx, cx, by + 150 + (i % 2) * 34, c[2],
        { a: sm(seg(a0, c[0], c[0] + 0.4)) * 0.95, color: i === 2 ? P.gold : P.cream, fill: i === 2 ? P.gold : P.cream });
    }

    /* 两句选项牌 */
    if (a1 > -0.4) {
      var p1 = back(seg(a1, 0.06, 0.52)), p2 = back(seg(a1, 0.24, 0.72));
      var out = 1 - sm(seg(a2, 0, 0.3));
      if (p1 > 0 && out > 0) {
        ctx.save(); ctx.globalAlpha *= out;
        glass(ctx, 150, 470, 340, 200, 28, p1);
        K.txt(ctx, '一头', 320, 540, 46, { color: P.cream, w: 700, a: p1 });
        T.cow(ctx, 320, 640, 96, { a: p1, color: P.dim, fill: K.rgba(P.dim, 0.6) });
        ctx.restore();
      }
      if (p2 > 0 && out > 0) {
        ctx.save(); ctx.globalAlpha *= out;
        glass(ctx, 590, 470, 340, 200, 28, p2);
        K.txt(ctx, '两百头', 760, 540, 46, { color: P.cream, w: 700, a: p2 });
        for (i = 0; i < 3; i++) T.cow(ctx, 690 + i * 62, 640, 76, { a: p2, color: P.dim, fill: K.rgba(P.dim, 0.55) });
        ctx.restore();
      }
    }

    /* 250 大字 + 牛群铺满 */
    if (a2 > 0.15) {
      var cut = sm(seg(a2, 0.02, 0.38));
      if (cut > 0 && cut < 1) {
        ctx.save(); ctx.strokeStyle = K.rgba(P.mag, 0.9); ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(170, 690); ctx.lineTo(480, 500); ctx.moveTo(610, 690); ctx.lineTo(920, 500); ctx.stroke();
        ctx.restore();
      }
      var nk = back(seg(a2, 0.2, 0.85));
      if (nk > 0) {
        big(ctx, '250', 540, 660, 300 * (0.86 + 0.14 * nk), { a: nk, glow: 40, track: 2 });
        K.txt(ctx, '头小牛', 540, 800, 40, { color: P.cream, w: 600, a: nk, track: 6 });
        var cnt = Math.round(20 * sm(seg(a2, 0.5, 2.2)));
        for (i = 0; i < cnt; i++) {
          var col = i % 5, row = Math.floor(i / 5);
          T.cow(ctx, 168 + col * 186, 1000 + row * 130, 108,
            { a: sm(seg(a2, 0.5 + i * 0.045, 0.5 + i * 0.045 + 0.22)) * 0.9,
              color: K.rgba(P.cream, 0.8), fill: K.rgba(P.cream, 0.62) });
        }
      }
    }
  }

  /* —— B 皮：一张页是牛皮 —— */
  function sceneB(ctx, t, E) {
    var a3 = E.at(3), a4 = E.at(4), a5 = E.at(5), i;
    aurora(ctx, t, { a: 0.7 });

    /* 木框 + 湿皮 */
    var fk = sm(seg(a3, 0.02, 0.7)), sk = sm(seg(a3, 0.35, 1.3));
    var fx = 540, fy = 820, fw = 780;
    var sh = 1 - 0.30 * sm(seg(a4, 0.1, 0.9));
    ctx.save(); ctx.globalAlpha *= (1 - 0.35 * sm(seg(a5, 0, 0.6)));
    ctx.translate(fx, fy); ctx.scale(sh, sh); ctx.translate(-fx, -fy);
    T.hideFrame(ctx, fx, fy, fw * fk, { a: sk > 0.02 ? sk : fk * 0.4, page: P.paper, pageLo: P.paperLo });
    ctx.restore();
    K.txt(ctx, '生皮 · 刮薄 · 绷紧 · 晾干', 540, 1150, 26,
      { color: P.dim, w: 500, a: sm(seg(a3, 0.9, 1.4)) * (1 - sm(seg(a4, 0.2, 0.7))), track: 3, font: K.SANS });

    /* 一头小牛 → 四页 */
    if (a4 > 0) {
      var cutk = sm(seg(a4, 0.15, 0.7));
      if (cutk > 0 && cutk < 0.98) {
        ctx.save(); ctx.strokeStyle = K.rgba(P.mag, 0.8); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(250, 470); ctx.lineTo(830, 1110); ctx.moveTo(830, 470); ctx.lineTo(250, 1110); ctx.stroke(); ctx.restore();
      }
      for (i = 0; i < 4; i++) {
        var dk = eio(seg(a4, 0.45 + i * 0.22, 0.95 + i * 0.22));
        if (dk <= 0) continue;
        var px = 360 + i * 120, py = lerp(760, 1180, dk);
        ctx.save(); ctx.globalAlpha *= sm(seg(a4, 0.45 + i * 0.22, 0.7 + i * 0.22));
        ctx.translate(px, py); ctx.rotate((1 - dk) * 0.5 * (i % 2 ? 1 : -1));
        ctx.fillStyle = K.rgba(P.paper, 0.96); ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.rect(-46, -62, 92, 124); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = K.rgba(P.ink, 0.28); ctx.lineWidth = 1.2;
        for (var r = 0; r < 6; r++) { ctx.beginPath(); ctx.moveTo(-34, -46 + r * 18); ctx.lineTo(34, -46 + r * 18); ctx.stroke(); }
        ctx.restore();
      }
      K.txt(ctx, '一头小牛 · 裁出四页', 540, 1240, 28, { color: P.gold, w: 600, a: sm(seg(a4, 0.9, 1.4)), track: 3 });
    }

    /* 468 格计数墙 */
    if (a5 > 0) {
      var n = Math.round(468 * sm(seg(a5, 0.05, 1.9)));
      var cw = 28, gap = 8, cols = 18, x0 = 540 - (cols * (cw + gap) - gap) / 2, y0 = 470;
      pipGrid(ctx, 468, cols, x0, y0, cw, gap, function (k) {
        return 1 - sm(seg(a5, 0.05 + k * 0.0042, 0.05 + k * 0.0042 + 0.12));
      }, { c1: P.gold, c2: P.mag, empty: 0.06 });
      readout(ctx, '温彻斯特圣经 · 468 页', n + ' / 468', sm(seg(a5, 0.1, 0.5)));
    }
  }

  /* —— C 抄：一天两页 —— */
  function sceneC(ctx, t, E) {
    var a6 = E.at(6), a7 = E.at(7), a8 = E.at(8), i;
    aurora(ctx, t, { a: 0.6 });

    /* 空白对开页 */
    var bkA = sm(seg(a6, 0.02, 0.6)) * (1 - 0.45 * sm(seg(a8, 0, 1.2)));
    T.openBook(ctx, 540, 830, 830, { a: bkA, page: P.paper, pageLo: P.paperLo });

    /* 笔尖落纸，一行行字长出来 */
    if (a6 > 0.2) {
      var rows = 9, done = seg(a6, 0.25, 1.85);
      ctx.save();
      for (i = 0; i < rows; i++) {
        var k = clamp((done * rows - i) / 1.0, 0, 1);
        if (k <= 0) continue;
        var y = 760 + i * 30, x1 = 300 + (i > 4 ? 60 : 0), x2 = x1 + (i > 4 ? 300 : 520) * sm(k);
        ctx.globalAlpha = bkA * 0.85;
        ctx.strokeStyle = K.rgba(P.ink, 0.55); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      }
      ctx.restore();
      var qk = seg(a6, 0.2, 1.9);
      var qx = 300 + 520 * clamp(qk, 0, 1), qy = 760 + Math.min(rows - 1, Math.floor(done * rows)) * 30 - 26;
      T.quill(ctx, qx, qy, 240, { a: sm(seg(a6, 0.15, 0.5)), rot: -0.62 });

      /* 今天两格 */
      if (a7 > 0) {
        var k1 = sm(seg(a7, 0.05, 0.45)), k2 = sm(seg(a7, 0.3, 0.7));
        pipGrid(ctx, 2, 2, 780, 1180, 44, 14, function (k) { return k === 0 ? k1 : k2; }, { c1: P.gold, c2: P.mag });
        K.txt(ctx, '今天 2 页', 700, 1204, 30, { align: 'right', color: P.cream, w: 600, a: k2 });
      }
    }

    /* 234 格日历带：468 页 ÷ 2 页/天 */
    if (a8 > 0) {
      var cols = 26, cw = 22, gap = 6, x0 = 540 - (cols * (cw + gap) - gap) / 2, y0 = 470;
      pipGrid(ctx, 234, cols, x0, y0, cw, gap, function (k) {
        return 1 - sm(seg(a8, 0.05 + k * 0.0068, 0.05 + k * 0.0068 + 0.1));
      }, { c1: P.gold, c2: P.vio, empty: 0.055 });
      var days = Math.round(234 * sm(seg(a8, 0.05, 1.8)));
      readout(ctx, '468 页 ÷ 每天 2 页', days + ' 天', sm(seg(a8, 0.1, 0.5)));
      K.txt(ctx, '《温彻斯特圣经》按 2 页/天 手抄', 540, 1240, 26, { color: P.dim, w: 500, a: sm(seg(a8, 0.8, 1.2)), track: 2 });
    }
  }

  /* —— D 牛：250 个两年 —— */
  function sceneD(ctx, t, E) {
    var a9 = E.at(9), a10 = E.at(10), a11 = E.at(11), i;
    aurora(ctx, t, { a: 0.55 });

    /* 一头牛从幼到壮 */
    if (a9 > 0 && a10 < 0.9) {
      var g = sm(seg(a9, 0.15, 1.7));
      var sz = lerp(170, 340, g);
      var fade = 1 - sm(seg(a10, 0.1, 0.6));
      fence(ctx, 250, 880, 580, 320, sm(seg(a9, 0.02, 0.4)) * fade);
      T.cow(ctx, 540, 1180, sz, { a: fade, color: P.cream, fill: P.cream });
      /* 两年刻度 */
      var yk = sm(seg(a9, 0.3, 1.8));
      ctx.save(); ctx.globalAlpha *= fade * yk;
      ctx.strokeStyle = K.rgba(P.gold, 0.7); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(880, 1180); ctx.lineTo(880, 1180 - 300 * yk); ctx.stroke();
      for (i = 0; i <= 2; i++) {
        var yy = 1180 - i * 150 * yk;
        ctx.beginPath(); ctx.moveTo(866, yy); ctx.lineTo(894, yy); ctx.stroke();
        K.txt(ctx, i + ' 年', 918, yy, 26, { align: 'left', color: P.dim, w: 500, a: yk, font: K.SANS });
      }
      ctx.restore();
      K.txt(ctx, '一头牛，要满两岁才够做一张皮', 540, 1290, 26, { color: P.dim, w: 500, a: fade * yk, track: 2 });
    }

    /* 250 个小牛栏铺满 */
    if (a10 > 0.15) {
      var cols = 16, cw = 30, gap = 6, x0 = 540 - (cols * (cw + gap) - gap) / 2, y0 = 470;
      pipGrid(ctx, 250, cols, x0, y0, cw, gap, function (k) {
        var t0 = 0.05 + k * 0.0055;
        var lit = sm(seg(a10, t0, t0 + 0.14));
        return lit * (1 - 0.75 * sm(seg(a11 - 0.6, 0.2, 0.9)));
      }, { c1: P.mag, c2: P.gold, empty: 0.06 });
      var cw2 = Math.round(250 * sm(seg(a10, 0.05, 1.7)));
      readout(ctx, '一本圣经需要的牛', cw2 + ' / 250', sm(seg(a10, 0.1, 0.5)));
    }

    /* 页脚那张条子（只上字） */
    if (a11 > 0) {
      var k = sm(seg(a11, 0.05, 0.6));
      var sw = 700 * (0.9 + 0.1 * k);
      ctx.save(); ctx.globalAlpha *= k;
      glass(ctx, 540 - sw / 2, 640, sw, 300, 30, 1);
      ctx.restore();
      K.txt(ctx, 'orate pro scriptore', 540, 730, 44, { color: P.paper, w: 500, a: k * 0.92, font: K.MONO, track: 1 });
      big(ctx, '请为我祈祷', 540, 830, 62, { a: k, grad: true, glow: 18 });
      K.txt(ctx, '抄写员常在页脚求人替他祈祷', 540, 900, 24, { color: P.dim, w: 500, a: k * 0.9, track: 2 });
    }
  }

  /* —— E 1455：一台压机 —— */
  function sceneE(ctx, t, E) {
    var a12 = E.at(12), a13 = E.at(13), a14 = E.at(14), i;
    aurora(ctx, t, { a: 0.5 });

    if (a12 > 0) {
      var k = sm(seg(a12, 0.02, 0.7));
      var pr = 1 - 0.55 * sm(seg(a13, 0.1, 0.9));
      ctx.save();
      ctx.translate(540, 1200); ctx.scale(pr, pr); ctx.translate(-540, -1200);
      T.press(ctx, 540, 1200, 780 * k, { a: k, color: P.gold });
      ctx.restore();
      /* 压板落下 */
      if (a12 > 0.5) {
        var d = eio(seg(a12, 0.5, 1.1));
        ctx.save(); ctx.globalAlpha *= 0.55 * (1 - d);
        ctx.strokeStyle = K.rgba(P.mag, 0.7); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(540, 900, 120 + 90 * d, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      K.txt(ctx, '1455 · 美因茨 · 金属活字', 540, 1300, 26, { color: P.dim, w: 500, a: k, track: 3 });
    }

    if (a13 > 0) {
      var cols = 15, cw = 32, gap = 7, x0 = 540 - (cols * (cw + gap) - gap) / 2, y0 = 430;
      pipGrid(ctx, 180, cols, x0, y0, cw, gap, function (k) {
        var t0 = 0.05 + k * 0.0072;
        return 1 - sm(seg(a13, t0, t0 + 0.12));
      }, { c1: P.gold, c2: P.mag, empty: 0.055 });
      var n = Math.round(180 * sm(seg(a13, 0.05, 1.7)));
      readout(ctx, '古腾堡圣经 · 印数', n + ' / 180', sm(seg(a13, 0.1, 0.5)));
      stack(ctx, 300, 1240, 6, 300, 26, sm(seg(a13, 0.7, 1.2)));
      stack(ctx, 790, 1240, 6, 300, 26, sm(seg(a13, 0.9, 1.4)));
    }

    if (a14 > 0) {
      var k2 = sm(seg(a14, 0.05, 0.7));
      var fadeAway = 1 - sm(seg(a14, 0.05, 0.6));
      if (fadeAway > 0.01) { ctx.save(); ctx.globalAlpha *= fadeAway; stack(ctx, 300, 1240, 6, 300, 26, 1); stack(ctx, 790, 1240, 6, 300, 26, 1); ctx.restore(); }
      T.volume(ctx, 470, 1150, 420 * k2, { a: k2, color: P.gold });
      T.volume(ctx, 610, 1150, 420 * k2, { a: k2, color: P.mag });
      var pages = Math.round(1282 * sm(seg(a14, 0.2, 1.7)));
      readout(ctx, '一本两卷 · 1282 页', pages + ' 页', sm(seg(a14, 0.15, 0.6)));
    }
  }

  /* —— F 价：便宜的是不用杀牛 —— */
  function sceneF(ctx, t, E) {
    var a15 = E.at(15), a16 = E.at(16), a17 = E.at(17), i;
    aurora(ctx, t, { a: 0.55 });

    if (a15 > 0 && a16 < 0.8) {
      var k1 = back(seg(a15, 0.05, 0.55)), k2 = back(seg(a15, 0.25, 0.75));
      var fade = 1 - sm(seg(a16, 0.1, 0.6));
      ctx.save(); ctx.globalAlpha *= fade;
      T.tag(ctx, 330, 470, 520 * k1, { a: k1, w: 300, color: P.gold, fill: P.ink });
      T.tag(ctx, 750, 700, 260 * k2, { a: k2, w: 300, color: P.paper, fill: P.ink });
      K.txt(ctx, '羊皮纸', 330, 640, 34, { color: P.paper, w: 600, a: k1, track: 4 });
      K.txt(ctx, '×6', 330, 730, 84, { color: P.gold, w: 700, a: k1, font: K.MONO });
      K.txt(ctx, '纸（15 世纪）', 750, 830, 30, { color: P.paper, w: 600, a: k2, track: 2 });
      K.txt(ctx, '×1', 750, 900, 60, { color: P.cream, w: 700, a: k2, font: K.MONO });
      K.txt(ctx, '同一时期，好纸价约为羊皮纸的 1/6', 540, 1290, 24, { color: P.dim, w: 500, a: sm(seg(a15, 1.1, 1.5)), track: 2 });
      ctx.restore();
    }

    if (a16 > 0.1) {
      var cols = 14, cw = 36, gap = 9, x0 = 540 - (cols * (cw + gap) - gap) / 2, y0 = 520;
      var killK = sm(seg(a16, 0.5, 1.5));
      pipGrid(ctx, 98, cols, x0, y0, cw, gap, function (k) {
        return (1 - sm(seg(a16, 0.05 + k * 0.004, 0.05 + k * 0.004 + 0.12))) * (1 - killK);
      }, { c1: P.mag, c2: P.vio, empty: 0.06 });
      stack(ctx, 540, 1240, Math.round(7 * sm(seg(a16, 0.55, 1.6))), 360, 30, sm(seg(a16, 0.4, 0.9)));
      K.txt(ctx, '牛栏空了', 300, 1180, 26, { color: P.dim, w: 500, a: sm(seg(a16, 1.1, 1.5)) * (1 - sm(seg(a17, 0, 0.5))), align: 'left', track: 2 });
      K.txt(ctx, '纸垛高了', 780, 1180, 26, { color: P.gold, w: 500, a: sm(seg(a16, 1.2, 1.6)) * (1 - sm(seg(a17, 0, 0.5))), align: 'left', track: 2 });
    }

    if (a17 > 0) {
      var k = sm(seg(a17, 0.05, 0.6));
      var shrink = 1 - 0.55 * sm(seg(a17, 0.05, 0.9));
      ctx.save(); ctx.globalAlpha *= 1 - sm(seg(a17, 0.2, 0.8));
      for (i = 0; i < 5; i++) T.cow(ctx, 150 + i * 190, 1210, 130 * shrink, { a: 1, color: K.rgba(P.cream, 0.5), fill: K.rgba(P.cream, 0.35) });
      ctx.restore();
      stack(ctx, 400, 1240, 6, 300, 28, k);
      T.openBook(ctx, 720, 900, 380 * k, { a: k, page: P.paper, pageLo: P.paperLo });
      K.txt(ctx, '一群牛  →  一叠纸', 540, 1300, 28, { color: P.gold, w: 600, a: sm(seg(a17, 0.5, 0.9)), track: 4 });
    }
  }

  /* —— G 回场：那群牛去哪了 —— */
  function sceneG(ctx, t, E) {
    var a18 = E.at(18), a19 = E.at(19), i;
    aurora(ctx, t, { a: 1 });

    /* 回到开场的书 + 牛群后退变暗 */
    var bkA = sm(seg(a18, 0.02, 0.5));
    T.openBook(ctx, 540, 980, 470 * (1 + 0.05 * sm(seg(a18, 0.2, 2.4))) * (1 - 0.35 * sm(seg(a19, 0, 0.8))),
      { a: bkA * (1 - 0.45 * sm(seg(a19, 0, 0.8))), page: P.paper, pageLo: P.paperLo });
    var rec = seg(a18, 0.1, 2.6);
    for (i = 0; i < 4; i++) {
      var cx = lerp(300 + i * 170, 180 + i * 150, rec);
      var sz = lerp(180, 60, rec), al = lerp(0.9, 0.18, rec);
      T.cow(ctx, cx, lerp(1160, 1260, rec), sz, { a: bkA * al, color: P.cream, fill: K.rgba(P.cream, al) });
    }
    K.txt(ctx, '250 头 · 468 页 · 一年半', 540, 700, 26, { color: P.dim, w: 500, a: sm(seg(a18, 0.9, 1.4)) * (1 - sm(seg(a19, 0.05, 0.5))), track: 3 });

    /* 格子钻进手机 */
    if (a19 > 0) {
      var ph = sm(seg(a19, 0.05, 0.7));
      var conv = eio(seg(a19, 0.1, 1.5));
      var cols = 10, cw0 = 30, gap0 = 8;
      var scale = lerp(1, 0.16, conv);
      ctx.save();
      ctx.globalAlpha *= sm(seg(a19, 0.1, 0.4));
      for (i = 0; i < 100; i++) {
        var col = i % cols, row = Math.floor(i / cols);
        var px0 = 540 - (cols * (cw0 + gap0) - gap0) / 2 + col * (cw0 + gap0);
        var py0 = 520 + row * (cw0 + gap0);
        var px = lerp(px0, 540 - 40, conv), py = lerp(py0, 960 - 40, conv);
        var s2 = cw0 * scale;
        var gr = ctx.createLinearGradient(px, py, px + s2, py + s2);
        gr.addColorStop(0, P.gold); gr.addColorStop(1, P.mag);
        ctx.fillStyle = gr; ctx.globalAlpha = sm(seg(a19, 0.1, 0.4)) * (1 - 0.35 * conv);
        K.rr(ctx, px - s2 / 2, py - s2 / 2, s2, s2, s2 * 0.24); ctx.fill();
      }
      ctx.restore();
      /* 手机：就地画（圆角屏 + 金边 + 背光） */
      var pw = 470 * ph, phh = 940 * ph, prx = 540 - pw / 2, pry = 960 - phh / 2;
      ctx.save();
      ctx.globalAlpha = ph;                       /* 绝对赋值：前面有 alpha 泄漏，乘会变成看不见 */
      var pgl = ctx.createRadialGradient(540, 960, pw * 0.2, 540, 960, phh * 0.68);
      pgl.addColorStop(0, K.rgba(P.gold, 0.30)); pgl.addColorStop(0.55, K.rgba(P.mag, 0.14)); pgl.addColorStop(1, K.rgba(P.mag, 0));
      ctx.fillStyle = pgl; ctx.fillRect(540 - pw * 1.7, 960 - phh * 0.8, pw * 3.4, phh * 1.6);
      K.rr(ctx, prx, pry, pw, phh, 84);
      ctx.fillStyle = 'rgba(14,8,18,0.97)'; ctx.fill();
      ctx.strokeStyle = K.rgba(P.gold, 0.9); ctx.lineWidth = 4;
      ctx.shadowColor = K.rgba(P.gold, 0.75); ctx.shadowBlur = 30; ctx.stroke();
      ctx.shadowBlur = 0;
      K.rr(ctx, prx + pw * 0.075, pry + phh * 0.06, pw * 0.85, phh * 0.88, 46);
      var psg = ctx.createLinearGradient(0, pry, 0, pry + phh);
      psg.addColorStop(0, K.rgba(P.cream, 0.10)); psg.addColorStop(0.35, K.rgba(P.cream, 0.22)); psg.addColorStop(1, K.rgba(P.gold, 0.14));
      ctx.fillStyle = psg; ctx.fill();
      ctx.strokeStyle = K.rgba(P.cream, 0.5); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      /* 屏上的一页字 */
      ctx.save(); ctx.globalAlpha = sm(seg(a19, 0.55, 1.1));
      ctx.strokeStyle = K.rgba(P.ink, 0.42); ctx.lineWidth = 4;
      for (i = 0; i < 9; i++) {
        var ly = 770 + i * 40, lw = 236 - (i % 3) * 34;
        ctx.beginPath(); ctx.moveTo(540 - lw / 2, ly); ctx.lineTo(540 + lw / 2, ly); ctx.stroke();
      }
      /* 一格电 */
      var bA = sm(seg(a19, 0.9, 1.3));
      ctx.globalAlpha *= bA;
      ctx.strokeStyle = K.rgba(P.gold, 0.95); ctx.lineWidth = 3;
      ctx.strokeRect(492, 1140, 60, 30);
      ctx.fillRect(552, 1148, 5, 14);
      ctx.fillStyle = K.rgba(P.gold, 0.95); ctx.fillRect(496, 1144, 12, 22);
      ctx.restore();
      K.txt(ctx, '一格电 · 一整本', 540, 1240, 30, { color: P.gold, w: 600, a: sm(seg(a19, 0.9, 1.4)), track: 4 });
    }
  }

  /* ================= ③ 音效事件 ================= */
  var SFX = [];
  function sfx(t, name, gain, args, pan) { SFX.push({ t: Math.round(t * 1000) / 1000, name: name, args: args || {}, gain: gain, pan: pan || 0 }); }
  sfx(0.02, 'impact', 0.22, { dur: 2.2, heavy: 0.5 });
  sfx(L(0) + 0.1, 'gallop', 0.10, { dur: 2.6, period: 0.34 });
  sfx(L(1) + 0.06, 'ping', 0.07, { freq: 1320 }, -0.3);
  sfx(L(1) + 0.26, 'ping', 0.07, { freq: 1480 }, 0.3);
  sfx(L(2) + 0.18, 'impact', 0.20, { dur: 1.9, heavy: 0.7 });
  sfx(L(2) + 0.2, 'chime', 0.12, { freq: 880, dur: 2.0 });
  sfx(L(2) + 0.55, 'gallop', 0.08, { dur: 2.4, period: 0.30 });
  sfx(L(3) + 0.05, 'whoosh', 0.09, { dur: 0.6 });
  sfx(L(3) + 0.4, 'cloth', 0.08, { dur: 1.2, flaps: 2 });
  sfx(L(4) + 0.45, 'tick', 0.10, {});
  sfx(L(4) + 0.67, 'tick', 0.10, {}, 0.15);
  sfx(L(4) + 0.89, 'tick', 0.10, {}, -0.15);
  sfx(L(4) + 1.11, 'tick', 0.10, {}, 0.2);
  sfx(L(4) + 1.1, 'cloth', 0.07, { dur: 0.6, flaps: 1 });
  sfx(L(5) + 0.1, 'riser', 0.09, { dur: 1.6 });
  for (var pi = 0; pi < 6; pi++) sfx(L(5) + 0.3 + pi * 0.22, 'tick', 0.07, {}, -0.4 + pi * 0.14);
  sfx(L(5) + 1.6, 'chime', 0.10, { freq: 988, dur: 1.6 });
  sfx(L(6) + 0.25, 'whoosh', 0.07, { dur: 0.5 });
  for (var qi = 0; qi < 6; qi++) sfx(L(6) + 0.4 + qi * 0.26, 'tick', 0.05, {}, -0.3 + qi * 0.1);
  sfx(L(7) + 0.08, 'ping', 0.08, { freq: 1175, dur: 0.5 });
  sfx(L(7) + 0.32, 'ping', 0.08, { freq: 1319, dur: 0.5 }, 0.2);
  sfx(L(8) + 0.05, 'riser', 0.08, { dur: 1.8 });
  for (var di = 0; di < 8; di++) sfx(L(8) + 0.2 + di * 0.2, 'tick', 0.05, {}, -0.4 + di * 0.11);
  sfx(L(8) + 1.75, 'chime', 0.09, { freq: 880, dur: 1.4 });
  sfx(L(9) + 0.15, 'gallop', 0.07, { dur: 1.8, period: 0.42 });
  sfx(L(9) + 1.6, 'downer', 0.07, { dur: 0.7 });
  sfx(L(10) + 0.1, 'riser', 0.10, { dur: 2.0 });
  for (var ni = 0; ni < 10; ni++) sfx(L(10) + 0.2 + ni * 0.14, 'tick', 0.05, {}, -0.45 + ni * 0.1);
  sfx(L(10) + 1.5, 'impact', 0.13, { dur: 1.5, heavy: 0.45 });
  sfx(L(11) + 0.08, 'cloth', 0.08, { dur: 0.9, flaps: 2 });
  sfx(L(11) + 0.55, 'ping', 0.06, { freq: 784, dur: 1.0 });
  sfx(L(12) + 0.05, 'whoosh', 0.08, { dur: 0.7 });
  sfx(L(12) + 0.55, 'impact', 0.16, { dur: 1.2, heavy: 0.6 });
  sfx(L(12) + 0.57, 'drum', 0.07, { dur: 0.6, pitch: 66 });
  for (var ei = 0; ei < 8; ei++) sfx(L(13) + 0.2 + ei * 0.17, 'tick', 0.05, {}, -0.4 + ei * 0.11);
  sfx(L(13) + 1.5, 'chime', 0.09, { freq: 1109, dur: 1.4 });
  sfx(L(14) + 0.25, 'riser', 0.10, { dur: 1.6 });
  sfx(L(14) + 1.15, 'impact', 0.18, { dur: 1.8, heavy: 0.8 });
  sfx(L(14) + 1.2, 'chime', 0.11, { freq: 1319, dur: 1.8 });
  sfx(L(15) + 0.06, 'ping', 0.08, { freq: 1568 }, 0.25);
  sfx(L(15) + 0.26, 'ping', 0.08, { freq: 1047 }, -0.25);
  sfx(L(16) + 0.6, 'downer', 0.09, { dur: 0.9 });
  sfx(L(16) + 0.5, 'cloth', 0.07, { dur: 1.0, flaps: 2 });
  sfx(L(17) + 0.3, 'whoosh', 0.08, { dur: 0.7 });
  sfx(L(17) + 1.1, 'gallop', 0.06, { dur: 1.4, period: 0.5 });
  sfx(L(18) + 0.2, 'chime', 0.10, { freq: 659, dur: 2.2 });
  sfx(L(18) + 1.4, 'riser', 0.07, { dur: 1.6 });
  sfx(L(19) + 0.15, 'whoosh', 0.08, { dur: 0.8 });
  sfx(L(19) + 0.9, 'impact', 0.15, { dur: 1.8, heavy: 0.5 });
  sfx(L(19) + 1.1, 'chime', 0.10, { freq: 880, dur: 2.2 });

  /* ================= 装配 ================= */
  function sc(id, chapter, a, b, draw, bg) { return { id: id, chapter: chapter, t0: hb(a), t1: hb(b), draw: draw, bg: bg }; }
  g.FILM = {
    series: 'Vibe知识大赏', title: '一本书要 250 头牛',
    bpm: BPM, bars: 28, duration: hb(56), fps: 30, seed: 1126,
    prop: '计数格（一格 = 一头牛 / 一页纸）',
    lines: LINES, sfx: SFX,
    scenes: [
      sc('A', '01 先猜', 0, 8, sceneA, function () { return { halo: 0.55 }; }),
      sc('B', '02 一张页是牛皮', 8, 17, sceneB, function () { return { halo: 0.4 }; }),
      sc('C', '03 一天两页', 17, 25, sceneC, function () { return { halo: 0.36 }; }),
      sc('D', '04 250 个两年', 25, 34, sceneD, function () { return { halo: 0.34 }; }),
      sc('E', '05 1455 压机', 34, 43, sceneE, function () { return { halo: 0.3 }; }),
      sc('F', '06 价差', 43, 50, sceneF, function () { return { halo: 0.32 }; }),
      sc('G', '07 那群牛去哪了', 50, 56, sceneG, function () { return { halo: 0.48 }; })
    ]
  };
})(window);
