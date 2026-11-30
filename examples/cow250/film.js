/* film.js —《一本书要 250 头牛》· Vibe知识大赏 · 极光质感皮肤（v4）+ 编排版
 *
 * ===== 编排规矩（这一版重做的原因：上一版是「一个物件浮在渐变上」）=====
 * 1. 画布 1080×1920；左右边距 M=96（内容 96–984）。
 * 2. 基线 GROUND=1236：所有实物都站在基线上，脚下有椭圆投影 + 地面反射（mirror）。
 * 3. 舞台光：hero 后面一个椭圆光池（gold 14% → mag 7% → 0），地平线一条发丝线。
 * 4. 三层深度：远景 ghost 剪影（12–18%）→ 中景 hero（100%）→ 前景细节（发丝线/微标签）。
 * 5. 非对称版式：hero 不永远居中，左三分之一 / 右三分之一交替；数字压在空的那一侧。
 * 6. 字阶：数字 150–230（等宽渐变）· 标题 96–130（苹方 700 渐变）· 微标签 26（tracking 0.3em）。
 * 7. 每场一个缓推（cam），换场用 0.18s 压暗 + 新场从 1.045 落回 1。
 * 8. 计数格只在「真的数东西」时用，且必须画成物件（书叶/牛），不做满屏方格墙。
 *
 * 事实（制作记录/01-事实核查.md）：温彻斯特圣经 12 世纪 468 叶 / 936 页 / 约 250 头小牛；
 * 抄写约每天 2 页；彩饰 1150–1175；古腾堡 B42 1455 年、约 180 部、两卷 1282 页；
 * 15 世纪好纸价约为羊皮纸的 1/6。
 */
(function (g) {
  'use strict';
  var K = g.K, T = g.THINGS, P = K.P;
  var seg = K.seg, sm = K.sm, eo = K.eo, eio = K.eio, lerp = K.lerp, clamp = K.clamp, back = K.back;

  var BPM = 112.8, HB = 60 / BPM * 2;
  function hb(n) { return Math.round(n * HB * 1e6) / 1e6; }

  /* ===== 皮肤 ===== */
  P.bg = '#0B0610'; P.halo = '#2B1030';
  P.gold = '#FFC46B'; P.goldHi = '#FFE7C2'; P.goldLo = '#9A7442';
  P.cream = '#F7F3FA'; P.dim = '#ABA0B4'; P.faint = '#5C5066';
  P.paper = '#F2E8D4'; P.paperLo = '#D3C3A4'; P.paperDk = '#9C8A6A'; P.ink = '#140C16';
  P.mag = '#E8459A'; P.vio = '#9A6BFF'; P.blue = '#8FC1EE'; P.red = '#E5484D';

  /* ================= ① 逐句画面表 ================= */
  var LINES = [
    { a: 0, b: 3, scene: 'A', text: '中世纪，一本书要用一群牛。', em: ['一本书', '一群牛'],
      thing: '立在基线上的厚书和三头走进来的牛', act: '牛一头一头从右边走进来，停在书前，书变厚', how: '照着画', delta: '开场的书和牛' },
    { a: 3, b: 5, scene: 'A', text: '先猜：一头，还是两百头？', em: ['两百头'],
      thing: '书右上方两块玻璃牌：一头牛 / 两百头牛', act: '两块牌子依次弹出来，挡在牛群前面', how: '亲自试', delta: '多了两块选项牌' },
    { a: 5, b: 8, scene: 'A', text: '做它的皮，要超过 250 头小牛。', em: ['250 头'], prop: true,
      thing: '被划掉的选项牌、250 大字和地平线上的牛群', act: '牌子坠下去，250 压上来，牛群站成一排', how: '当场做', delta: '牛群站满地平线，数字落下' },

    { a: 8, b: 11, scene: 'B', text: '书页的材料，是处理过的牛皮。', em: ['牛皮'],
      thing: '从上方落下的木框和框里被绷紧的牛皮', act: '木框落地，两条张力线把皮拉平', how: '照着画', delta: '木框从天上落下来' },
    { a: 11, b: 14, scene: 'B', text: '皮刮薄、拉平，再裁成书叶。', em: ['书叶'], prop: true,
      thing: '被四刀裁开的皮和落到基线上的书叶', act: '四条金线裁过皮面，四张叶依次落到地上叠好', how: '当场做', delta: '一张皮裁成四张叶' },
    { a: 14, b: 17, scene: 'B', text: '468 叶，也就是 936 页。', em: ['936 页'], prop: true,
      thing: '那叠书叶长成一本厚书和两个读数', act: '叶叠一层层长厚成书，读数跳到 468 叶、936 页', how: '当场做', delta: '叶叠长成书，读数出现' },

    { a: 17, b: 20, scene: 'C', text: '纸有了，还得一个字一个字抄。', em: ['一个字一个字'], prop: true,
      thing: '读书架上的书叶和一支落笔的羽毛笔', act: '笔尖从左往右写，一行行字长出来', how: '当场做', delta: '换成读书架和羽毛笔' },
    { a: 20, b: 23, scene: 'C', text: '一名抄写员，持续写了 30 年。', em: ['30 年'], prop: true,
      thing: '一条 30 年时间轴和沿轴长高的叶堆', act: '时间轴走到 30，叶堆一叠叠长高', how: '当场做', delta: '时间轴和叶堆进场' },
    { a: 23, b: 25, scene: 'C', text: '可抄完，还不是全部。', em: ['还不是全部'], prop: true,
      thing: '抄好的叶、一支画笔和一个调色盘', act: '羽毛笔抬起停下，画笔和调色盘从右边进来', how: '一张图', delta: '画笔接手' },

    { a: 25, b: 28, scene: 'D', text: '至少六名画师，接着补上彩饰。', em: ['六名画师'],
      thing: '摊开的书叶和从两侧伸进来的六只手', act: '六只手依次落笔，页上点出金红蓝三色', how: '照着画', delta: '六只手进场' },
    { a: 28, b: 31, scene: 'D', text: '彩饰年代，约为 1150 到 1175 年。', em: ['1150', '1175'], prop: true,
      thing: '彩饰书叶和一条 1150–1175 的年代带', act: '年代带从左走到右，彩饰随年代加密', how: '当场做', delta: '年代带进场' },
    { a: 31, b: 34, scene: 'D', text: '一抄六画，至少七双手。', em: ['七双手'], prop: true,
      thing: '左侧抄写员背影、右侧六支笔和合上的书', act: '六个小笔标和抄写员一起落向书，合成七', how: '并排比', delta: '抄与画并排合计' },

    { a: 34, b: 37, scene: 'E', text: '1455 年，古腾堡圣经印成。', em: ['1455 年'], prop: true,
      thing: '螺旋压机、送进去的空白纸和送出来的印页', act: '纸送进压机，压板落下，印好的页从另一侧出来', how: '当场做', delta: '换成压机和纸' },
    { a: 37, b: 40, scene: 'E', text: '它的印数，或许多达 180 部。', em: ['180 部'], prop: true,
      thing: '压机旁一本本叠起来的书和印数读数', act: '印页折成书，一本本叠上去，读数走到 180', how: '当场做', delta: '印页变成一摞书' },
    { a: 40, b: 43, scene: 'E', text: '两卷，共 1282 页。', em: ['1282 页'], prop: true,
      thing: '两本立着的厚书和页数读数', act: '两卷书并排立起，读数从 0 爬到 1282', how: '并排比', delta: '书摞变成两卷' },

    { a: 43, b: 46, scene: 'F', text: '15 世纪，好纸约为羊皮纸六分之一。', em: ['六分之一'],
      thing: '立在基线上的两张价签：羊皮纸和纸', act: '两张签立起，羊皮纸那张比纸高出六倍', how: '并排比', delta: '换成两张材料价签' },
    { a: 46, b: 48, scene: 'F', text: '纸变便宜，书才更容易传开。', em: ['更容易传开'], prop: true,
      thing: '左边空掉的牛栏和右边长高的纸垛', act: '牛栏一格格空掉，纸垛一摞摞长高', how: '当场做', delta: '牛栏空、纸垛高' },
    { a: 48, b: 50, scene: 'F', text: '从一群牛，到一叠纸，再到许多书。', em: ['许多书'],
      thing: '牛群剪影、一叠纸和一排书', act: '三个形态沿着基线横向排开，一格一格亮', how: '一张图', delta: '牛、纸、书排成一行' },

    { a: 50, b: 53, scene: 'G', text: '开头那群牛，今天去哪了？', em: ['哪'], prop: true, echo: true,
      thing: '开头那本厚书和身后退远的牛群', act: '牛群往后退、变小、变暗，书转回正面', how: '照着画', delta: '回到开场的书' },
    { a: 53, b: 56, scene: 'G', text: '在你手机里，一格电就装下。', em: ['一格电'], prop: true, merge: true,
      thing: '亮屏金边手机、流进屏幕的书叶和一格电', act: '书变成一叠叶流进手机屏，电池亮起一格', how: '一张图', delta: '整本书装进手机' }
  ];
  LINES.forEach(function (l) { l.t0 = hb(l.a); l.t1 = hb(l.b); });
  function L(i) { return LINES[i].t0; }

  /* ================= ② 舞台与工具 ================= */
  var W = K.W, H = K.H, M = 96, GROUND = 1236;

  function aurora(ctx, t, o) {
    o = o || {};
    var tt = K.LINT ? 12.6 : t;
    var a = (o.a == null) ? 1 : o.a;
    var bs = [
      { c: P.mag, x: 300 + 96 * Math.sin(tt * 0.21), y: 640 + 70 * Math.cos(tt * 0.17), r: 660, al: 0.30 },
      { c: P.vio, x: 812 + 84 * Math.cos(tt * 0.19 + 1.3), y: 1210 + 88 * Math.sin(tt * 0.23), r: 700, al: 0.24 },
      { c: P.gold, x: 520 + 74 * Math.sin(tt * 0.26 + 2.1), y: 1520 + 54 * Math.sin(tt * 0.31), r: 640, al: 0.20 },
      { c: P.vio, x: 240 + 60 * Math.cos(tt * 0.24 + 0.6), y: 1740 + 40 * Math.sin(tt * 0.28), r: 520, al: 0.14 }
    ];
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1);
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      gr.addColorStop(0, K.rgba(b.c, b.al)); gr.addColorStop(0.5, K.rgba(b.c, b.al * 0.34)); gr.addColorStop(1, K.rgba(b.c, 0));
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function hair(ctx, x1, x2, y, a, w) {
    ctx.save(); ctx.globalAlpha *= clamp(a == null ? 1 : a, 0, 1);
    var gr = ctx.createLinearGradient(x1, 0, x2, 0);
    gr.addColorStop(0, K.rgba(P.cream, 0)); gr.addColorStop(0.5, K.rgba(P.cream, 0.5)); gr.addColorStop(1, K.rgba(P.cream, 0));
    ctx.fillStyle = gr; ctx.fillRect(x1, y, x2 - x1, w || 1.4);
    ctx.restore();
  }

  /* 渐变大字 */
  function big(ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    ctx.font = (o.w || 700) + ' ' + size + 'px ' + (o.font || K.SANS);
    if (o.track && 'letterSpacing' in ctx) ctx.letterSpacing = o.track + 'px';
    var w = ctx.measureText(s).width;
    ctx.globalAlpha = clamp(o.a == null ? 1 : o.a, 0, 1);
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
    if (o.grad === false) { ctx.fillStyle = o.color || P.cream; }
    else {
      var gr = ctx.createLinearGradient(x - w / 2, y - size * 0.5, x + w / 2, y + size * 0.5);
      gr.addColorStop(0, o.c1 || '#FFE7C2'); gr.addColorStop(0.42, o.c2 || P.gold);
      gr.addColorStop(0.74, o.c3 || P.mag); gr.addColorStop(1, o.c4 || P.vio);
      ctx.fillStyle = gr;
    }
    if (o.glow) { ctx.shadowColor = o.glowColor || K.rgba(P.mag, 0.7); ctx.shadowBlur = o.glow; }
    ctx.fillText(s, x, y);
    ctx.restore();
    return w;
  }

  function glass(ctx, x, y, w, h, r, a) {
    ctx.save(); ctx.globalAlpha *= clamp(a == null ? 1 : a, 0, 1);
    K.rr(ctx, x, y, w, h, r == null ? 26 : r);
    var gr = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
    gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.045)'); gr.addColorStop(1, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = K.rgba(P.cream, 0.22); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  /* 舞台：光池 + 地平线 + 地板 */
  function stage(ctx, o) {
    o = o || {};
    var cy = GROUND - 340;
    var g = ctx.createRadialGradient(540, cy, 30, 540, cy, 720);
    g.addColorStop(0, K.rgba(P.gold, 0.15 * (o.light == null ? 1 : o.light)));
    g.addColorStop(0.45, K.rgba(P.mag, 0.07));
    g.addColorStop(1, K.rgba(P.mag, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 地面光池：椭圆，没有直边 */
    ctx.save();
    ctx.translate(540, GROUND + 40); ctx.scale(1, 0.34);
    var fg = ctx.createRadialGradient(0, 0, 20, 0, 0, 560);
    fg.addColorStop(0, K.rgba(P.cream, 0.10 * (o.light == null ? 1 : o.light)));
    fg.addColorStop(0.55, K.rgba(P.cream, 0.035));
    fg.addColorStop(1, K.rgba(P.cream, 0));
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, 560, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    hair(ctx, M + 40, W - M - 40, GROUND, 0.42, 1.5);
  }

  /* 贴地投影 */
  function shadow(ctx, x, w, a) {
    ctx.save(); ctx.globalAlpha *= clamp(a == null ? 1 : a, 0, 1);
    ctx.translate(x, GROUND + 8); ctx.scale(1, 0.15);
    var r = w * 0.60;
    var g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    g.addColorStop(0, 'rgba(0,0,0,0.60)'); g.addColorStop(0.55, 'rgba(0,0,0,0.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* 地面反射 */
  function mirror(ctx, drawFn, refW) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, GROUND, W, 300); ctx.clip();
    ctx.globalAlpha *= 0.11;
    ctx.translate(0, GROUND * 2); ctx.scale(1, -1);
    drawFn();
    ctx.restore();
    /* 竖向渐隐：没有横向边界，不会出现暗圆或暗条 */
    var g = ctx.createLinearGradient(0, GROUND - 20, 0, GROUND + 260);
    g.addColorStop(0, 'rgba(11,6,16,0)'); g.addColorStop(0.42, 'rgba(11,6,16,0.62)');
    g.addColorStop(1, 'rgba(11,6,16,0.88)');
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, GROUND - 20, W, H - GROUND + 20); ctx.restore();
  }

  /* 站在基线上的 hero：影子 + 物体 + 反射 */
  function grounded(ctx, drawFn, a, refW) {
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1);
    shadow(ctx, 540, refW || 520, 0.9);
    drawFn();
    mirror(ctx, drawFn, refW);
    ctx.restore();
  }

  /* 缓推 */
  function cam(ctx, k, cy) {
    ctx.translate(540, cy || 980); ctx.scale(k, k); ctx.translate(-540, -(cy || 980));
  }

  /* 微标签 */
  function micro(ctx, s, x, y, a, o) {
    o = o || {};
    K.txt(ctx, s, x, y, o.size || 26, { align: o.align || 'center', color: o.color || P.dim, w: 500, a: a, track: o.track == null ? 3 : o.track, font: K.SANS });
  }

  /* 读数条（右下） */
  function readout(ctx, label, value, a) {
    if (a <= 0.004) return;
    var y = GROUND + 96;
    ctx.save(); ctx.globalAlpha *= a;
    var pg = ctx.createLinearGradient(W - M - 470, y - 70, W - M, y + 40);
    pg.addColorStop(0, 'rgba(11,6,16,0)'); pg.addColorStop(0.35, 'rgba(11,6,16,0.62)'); pg.addColorStop(1, 'rgba(11,6,16,0.78)');
    K.rr(ctx, W - M - 470, y - 66, 470, 132, 20); ctx.fillStyle = pg; ctx.fill();
    ctx.restore();
    micro(ctx, label, W - M, y + 34, a, { align: 'right', size: 22, track: 2 });
    K.txt(ctx, value, W - M, y - 12, 44, { align: 'right', color: P.gold, font: K.MONO, w: 700, a: a });
  }

  function cnt(t, from, to, a, b) { return Math.round(from + (to - from) * sm(seg(t, a, b))); }

  /* ================= ③ 场景 ================= */

  /* —— A 钩子：书 ← 一群牛 —— */
  function sceneA(ctx, t, E) {
    var a0 = E.at(0), a1 = E.at(1), a2 = E.at(2), i;
    aurora(ctx, t, { a: 1 });
    ctx.save(); cam(ctx, 1 + 0.035 * sm(seg(a0, 0, 8)), 1000);
    stage(ctx, { light: 1 });
    micro(ctx, 'WINCHESTER · 12TH CENTURY', 540, 372, sm(seg(a0, 0.15, 0.8)), { size: 26, track: 8 });

    /* 远景：地平线上的牛群 */
    var far = Math.round(8 * sm(seg(a0, 0.05, 1.9)));
    for (i = 0; i < far; i++) {
      var fcol = i % 4, frow = Math.floor(i / 4);
      var fx = 118 + fcol * 200 + frow * 96, fs = frow ? 54 : 68;
      T.cow(ctx, fx, GROUND - 30 - frow * 44, fs,
        { a: 0.18 * sm(seg(a0, 0.05 + i * 0.06, 0.45 + i * 0.06)), flat: true, color: K.rgba(P.cream, 0.5) });
    }

    /* hero：书（左三分之一） */
    var grow = 0.95 + 0.05 * sm(seg(a0, 0.05, 2.2)) + 0.05 * sm(seg(a2, 0.1, 2.0));
    var bH = 640 * grow, bX = 360;
    var bA = sm(seg(a0, 0.02, 0.5));
    if (bA > 0.004) {
      ctx.save(); ctx.globalAlpha *= bA;
      shadow(ctx, bX, 420, 0.85); shadow(ctx, 540, 520, 0.5);
      T.book3d(ctx, bX, GROUND, bH, { c1: '#472438', c2: '#2C1626', c3: '#160B14' });
      mirror(ctx, function () { T.book3d(ctx, bX, GROUND, bH, { c1: '#472438', c2: '#2C1626', c3: '#160B14' }); });
      ctx.restore();
    }

    /* 三头牛从右边走进来，停在书前 */
    var cows = [[0.18, 700, 200], [0.78, 830, 178], [1.38, 910, 158]];
    for (i = 0; i < cows.length; i++) {
      var c = cows[i], k = eo(seg(a0, c[0], c[0] + 1.7));
      if (k <= 0) continue;
      var cxp = lerp(1220, c[1], k), ca = sm(seg(a0, c[0], c[0] + 0.3));
      ctx.save(); ctx.globalAlpha *= ca;
      shadow(ctx, cxp, c[2] * 1.5, 0.75);
      T.cow(ctx, cxp, GROUND, c[2], { a: 1, color: i === 0 ? P.cream : K.rgba(P.cream, 0.9), fill: i === 0 ? P.cream : K.rgba(P.cream, 0.86) });
      ctx.restore();
    }

    /* 选项牌 */
    if (a1 > -0.4 && a2 < 0.5) {
      var p1 = back(seg(a1, 0.05, 0.5)), p2 = back(seg(a1, 0.22, 0.7));
      var out = 1 - sm(seg(a2, 0, 0.3));
      if (p1 > 0.01) {
        ctx.save(); ctx.globalAlpha *= out;
        glass(ctx, M, 430, 330, 200, 26, p1);
        micro(ctx, '一头', M + 165, 486, p1, { size: 40, color: P.cream, track: 6 });
        T.cow(ctx, M + 165, 600, 92, { a: p1, color: P.dim, fill: K.rgba(P.dim, 0.55) });
        ctx.restore();
      }
      if (p2 > 0.01) {
        ctx.save(); ctx.globalAlpha *= out;
        glass(ctx, 470, 430, 514, 200, 26, p2);
        micro(ctx, '两百头', 727, 486, p2, { size: 40, color: P.cream, track: 6 });
        T.cow(ctx, 600, 600, 84, { a: p2, color: P.dim, fill: K.rgba(P.dim, 0.5) });
        T.cow(ctx, 727, 600, 84, { a: p2, color: P.dim, fill: K.rgba(P.dim, 0.5) });
        T.cow(ctx, 854, 600, 84, { a: p2, color: P.dim, fill: K.rgba(P.dim, 0.5) });
        ctx.restore();
      }
    }

    /* 250 压上来 */
    if (a2 > 0.2) {
      var nk = back(seg(a2, 0.25, 0.95));
      var drop = (1 - nk) * -90;
      if (nk > 0.01) {
        big(ctx, '250', 700, 560 + drop, 210, { a: sm(seg(a2, 0.25, 0.6)), glow: 34, align: 'center' });
        micro(ctx, '头小牛 · 犊皮', 700, 660 + drop, sm(seg(a2, 0.5, 0.9)), { size: 28, color: P.cream, track: 8 });
      }
      /* 牛群站满地平线 */
      var n = Math.round(14 * sm(seg(a2, 0.3, 2.3)));
      for (i = 0; i < n; i++) {
        var gi = i % 7, row = Math.floor(i / 7);
        var gx = 116 + gi * 124 + row * 54, gyy = row ? GROUND - 52 : GROUND;
        T.cow(ctx, gx, gyy, row ? 86 : 104,
          { a: sm(seg(a2, 0.3 + i * 0.06, 0.55 + i * 0.06)) * 0.92, flat: row === 1, color: K.rgba(P.cream, row ? 0.55 : 0.8) });
      }
      readout(ctx, '温彻斯特圣经 · 犊皮估算', '250+', sm(seg(a2, 1.1, 1.6)));
    }
    ctx.restore();
  }

  /* —— B 皮 → 叶 → 书 —— */
  function sceneB(ctx, t, E) {
    var a3 = E.at(3), a4 = E.at(4), a5 = E.at(5), i;
    aurora(ctx, t, { a: 0.75 });
    ctx.save(); cam(ctx, 1.03 - 0.03 * sm(seg(a3, 0, 8.5)), 1000);
    stage(ctx, { light: 0.9 });

    /* 木框落下，一直留到裁切结束 */
    var land = eio(seg(a3, 0.05, 0.9));
    var fy = lerp(180, GROUND - 300, land);   /* 中心下移到「立在地上」 */
    var frameA = sm(seg(a3, 0.02, 0.32)) * (1 - sm(seg(a4, 1.2, 1.8)));
    if (frameA > 0.004) {
      ctx.save(); ctx.globalAlpha *= frameA;
      T.hideFrame(ctx, 540, fy, 760, { a: 1, page: '#E2D2B4', pageLo: '#BFA783' });
      /* 两条张力线：把皮拉平 */
      var tk = sm(seg(a3, 0.75, 1.6));
      if (tk > 0.01) {
        ctx.strokeStyle = K.rgba(P.gold, 0.8 * tk); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(196, fy - 40); ctx.lineTo(196 - 46 * tk, fy - 40 - 40 * tk); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(884, fy - 40); ctx.lineTo(884 + 46 * tk, fy - 40 - 40 * tk); ctx.stroke();
      }
      ctx.restore();
    }
    micro(ctx, '生皮 · 刮薄 · 绷紧 · 晾干', 540, 470, sm(seg(a3, 0.9, 1.5)) * (1 - sm(seg(a4, 0.6, 1.2))), { size: 26, track: 5 });

    /* 四刀裁开 */
    if (a4 > 0.05) {
      var ck = sm(seg(a4, 0.05, 0.7));
      if (ck > 0.02 && ck < 0.99) {
        ctx.save(); ctx.strokeStyle = K.rgba(P.mag, 1); ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.shadowColor = K.rgba(P.mag, 0.95); ctx.shadowBlur = 20;
        for (i = 0; i < 4; i++) {
          var y0 = GROUND - 560 + i * 150;
          ctx.beginPath(); ctx.moveTo(200, y0); ctx.lineTo(200 + 680 * ck, y0); ctx.stroke();
        }
        ctx.restore();
      }
    }

    /* 四张叶落到基线上叠好 */
    if (a4 > 0.35) {
      for (i = 0; i < 4; i++) {
        var dk = eio(seg(a4, 0.55 + i * 0.18, 1.05 + i * 0.18));
        if (dk <= 0) continue;
        var sx = lerp(360 + i * 120, 540 + (i % 2 ? 8 : -8), dk);
        var sy = lerp(GROUND - 420 + i * 30, GROUND - 120 - i * 14, dk);
        T.leaf(ctx, sx, sy, lerp(320, 230, dk), (1 - dk) * 0.35 * (i % 2 ? 1 : -1),
          { a: sm(seg(a4, 0.55 + i * 0.18, 0.85 + i * 0.18)), rows: 5 });
      }
      shadow(ctx, 540, 300, sm(seg(a4, 1.0, 1.4)) * 0.7);
    }

    /* 叶叠长成书 + 读数 */
    if (a5 > 0.05) {
      var gk = sm(seg(a5, 0.05, 1.25));
      var bH = lerp(90, 620, gk);
      ctx.save(); ctx.globalAlpha *= sm(seg(a5, 0.02, 0.35));
      shadow(ctx, 540, 460, 0.9 * gk);
      if (gk < 0.5) {
        for (i = 0; i < 6; i++) {
          T.leaf(ctx, 540 + (i % 2 ? 5 : -4), GROUND - 60 - i * (bH * 0.16), bH * 0.66, 0,
            { a: 1, lines: false, page: i % 2 ? P.paperLo : P.paper });
        }
      } else {
        T.book3d(ctx, 540, GROUND, bH, { c1: '#5C3145', c2: '#331B29', c3: '#1B0E17' });
        mirror(ctx, function () { T.book3d(ctx, 540, GROUND, bH, { c1: '#5C3145', c2: '#331B29', c3: '#1B0E17' }); }, 460);
      }
      ctx.restore();
      readout(ctx, '温彻斯特圣经 · 书叶 / 页',
        cnt(a5, 0, 468, 0.35, 1.75) + ' 叶 · ' + cnt(a5, 0, 936, 0.55, 1.9) + ' 页',
        sm(seg(a5, 0.4, 0.85)));
      big(ctx, '936', 820, 620, 130, { a: sm(seg(a5, 1.35, 1.8)) * 0.95, glow: 22 });
      micro(ctx, '页（叶×2）', 820, 700, sm(seg(a5, 1.45, 1.85)), { size: 24, track: 6 });
    }
    ctx.restore();
  }

  /* —— C 抄 30 年 —— */
  function sceneC(ctx, t, E) {
    var a6 = E.at(6), a7 = E.at(7), a8 = E.at(8), i;
    aurora(ctx, t, { a: 0.6 });
    ctx.save(); cam(ctx, 1.0 + 0.03 * sm(seg(a6, 0, 8)), 1040);
    stage(ctx, { light: 0.85 });

    /* 读书架：斜面板 + 两条腿，立在基线上 */
    var recA = 1 - 0.35 * sm(seg(a8, 0, 1.2));
    if (a6 > -1) {
      ctx.save(); ctx.globalAlpha *= recA;
      var tilt = -0.26;                     /* 斜面倾角 */
      ctx.translate(540, GROUND - 330);
      /* 腿 */
      ctx.strokeStyle = K.rgba('#6B4A2F', 0.95); ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-210, 40); ctx.lineTo(-250, 330); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(210, 40); ctx.lineTo(250, 330); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, 330); ctx.stroke();
      /* 斜面板 */
      ctx.save(); ctx.rotate(tilt);
      var bg2 = ctx.createLinearGradient(-330, -40, 330, 60);
      bg2.addColorStop(0, '#7A5533'); bg2.addColorStop(1, '#3A2618');
      K.rr(ctx, -350, -160, 700, 330, 10); ctx.fillStyle = bg2; ctx.fill();
      ctx.strokeStyle = K.rgba(P.gold, 0.35); ctx.lineWidth = 2;
      K.rr(ctx, -350, -160, 700, 330, 10); ctx.stroke();
      /* 板面上的书叶 */
      var pageA = 1;
      var pgW = 400, pgH = 250;
      var pgg = ctx.createLinearGradient(-pgW / 2, -pgH / 2, pgW / 2, pgH / 2);
      pgg.addColorStop(0, '#F3E9D6'); pgg.addColorStop(1, '#D6C6A8');
      ctx.fillStyle = pgg; ctx.fillRect(-pgW / 2, -pgH / 2 - 10, pgW, pgH);
      ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 1.5;
      ctx.strokeRect(-pgW / 2, -pgH / 2 - 10, pgW, pgH);
      /* 逐行写字 */
      var rows = 7, done = seg(a6, 0.3, 1.9);
      ctx.strokeStyle = K.rgba(P.ink, 0.5); ctx.lineWidth = 3;
      for (i = 0; i < rows; i++) {
        var kk = clamp(done * rows - i, 0, 1);
        if (kk <= 0) continue;
        var yy = -pgH / 2 + 22 + i * 30;
        ctx.beginPath(); ctx.moveTo(-pgW / 2 + 26, yy); ctx.lineTo(-pgW / 2 + 26 + 300 * sm(kk), yy); ctx.stroke();
      }
      /* 笔尖跟着手走 */
      var qk = clamp(done, 0, 1);
      var qx = -pgW / 2 + 26 + 300 * (qk * rows % 1 || 1);
      var qy = -pgH / 2 + 22 + Math.min(rows - 1, Math.floor(qk * rows)) * 30;
      T.quill(ctx, qx, qy + 6, 190, { a: 1, rot: -0.75 });
      ctx.restore();
      ctx.restore();
    }

    /* 左侧：已经抄好的叶越摞越高（30 年） */
    if (a7 > 0.05) {
      var n = Math.round(8 * sm(seg(a7, 0.15, 2.3)));
      for (i = 0; i < n; i++) {
        T.leaf(ctx, 170, GROUND - 30 - i * 26, 190 + i * 6, (i % 2 ? 0.04 : -0.03),
          { a: sm(seg(a7, 0.15 + i * 0.1, 0.45 + i * 0.1)), lines: false, page: i % 2 ? P.paperLo : P.paper });
      }
      shadow(ctx, 180, 210, sm(seg(a7, 0.2, 0.6)) * 0.7);
      /* 30 年刻度：沿基线往右走 */
      var tk = sm(seg(a7, 0.1, 1.9));
      var x0 = 300, x1 = W - M - 10, y = GROUND + 70;
      ctx.save(); ctx.globalAlpha *= tk;
      ctx.strokeStyle = K.rgba(P.cream, 0.35); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * tk, y); ctx.stroke();
      for (i = 0; i <= 6; i++) {
        var tx = x0 + (x1 - x0) * (i / 6) * tk;
        ctx.beginPath(); ctx.moveTo(tx, y - 7); ctx.lineTo(tx, y + 7); ctx.stroke();
        micro(ctx, (i * 5) + '', tx, y + 30, sm(seg(a7, 0.2 + i * 0.16, 0.5 + i * 0.16)) * 0.85, { size: 20, track: 1 });
      }
      ctx.restore();
      micro(ctx, '年', x1 + 4, y + 30, tk * 0.85, { size: 20, align: 'left', track: 1 });
      /* 年份大字跟着线尾走 */
      var yr = cnt(a7, 0, 30, 0.25, 2.1);
      big(ctx, yr + ' 年', 200, GROUND + 230, 96, { a: sm(seg(a7, 0.3, 0.8)), glow: 20, align: 'left' });
      micro(ctx, '一天两页 · 468 叶', 204, GROUND + 300, sm(seg(a7, 0.6, 1.0)), { size: 22, align: 'left', track: 3 });
    }

    /* 抄完 ≠ 完成：只上字小卡 + 画笔接手 */
    if (a8 > 0.15) {
      var k = sm(seg(a8, 0.1, 0.6));
      ctx.save(); ctx.globalAlpha *= k;
      glass(ctx, M, 400, W - M * 2, 176, 26, 1);
      micro(ctx, '抄完，还不是完成', 540, 462, 1, { size: 40, color: P.cream, track: 5 });
      micro(ctx, '下一页要交给画师', 540, 524, 1, { size: 24, track: 4 });
      ctx.restore();
      T.paletteDish(ctx, 830, GROUND - 150, 250, { a: sm(seg(a8, 0.35, 0.85)) });
      T.brush(ctx, 700, GROUND - 260, 220, { a: sm(seg(a8, 0.45, 0.95)) });
    }
    ctx.restore();
  }

  /* —— D 六只手 —— */
  function sceneD(ctx, t, E) {
    var a9 = E.at(9), a10 = E.at(10), a11 = E.at(11), i;
    aurora(ctx, t, { a: 0.55 });
    ctx.save(); cam(ctx, 1.0 + 0.03 * sm(seg(a9, 0, 9)), 1040);
    stage(ctx, { light: 0.9 });

    /* 摊开的书叶（hero） */
    var bkA = sm(seg(a9, 0.02, 0.5));
    ctx.save(); ctx.globalAlpha *= bkA * (1 - 0.28 * sm(seg(a11, 1.0, 2.2)));
    shadow(ctx, 540, 600, 0.9);
    T.openBook(ctx, 540, GROUND - 20, 700, { a: 1, page: P.paper, pageLo: P.paperLo });
    ctx.restore();

    /* 六支画笔从两侧伸进来，笔尖落在书页上 */
    var cols = [P.gold, P.mag, P.blue, P.gold, P.red, P.vio];
    var tips = [[320, 1140], [420, 1186], [510, 1128], [600, 1186], [700, 1128], [800, 1172]];
    for (i = 0; i < tips.length; i++) {
      var k = seg(a9, 0.08 + i * 0.06, 0.55 + i * 0.06);
      if (k <= 0) continue;
      var e = eo(k);
      var fromLeft = tips[i][0] < 540;
      var x0 = fromLeft ? tips[i][0] - 430 : tips[i][0] + 430, y0 = tips[i][1] - 470;
      var tipX = lerp(x0, tips[i][0], e), tipY = lerp(y0, tips[i][1], e);
      ctx.save(); ctx.globalAlpha *= sm(seg(k, 0, 0.4)) * 0.96;
      T.brushStroke(ctx, tipX, tipY, 430, fromLeft ? 0.52 : -0.52, cols[i]);
      ctx.restore();
      if (k > 0.9) {
        var dk = sm(seg(k, 0.9, 1));
        ctx.save(); ctx.globalAlpha *= dk;
        ctx.fillStyle = K.rgba(cols[i], 0.95); ctx.shadowColor = K.rgba(cols[i], 0.9); ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(tips[i][0], tips[i][1], 6 + 5 * dk, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    /* 彩饰点 + 年代带 */
    if (a10 > 0.05) {
      var n = Math.round(20 * sm(seg(a10, 0.05, 1.9)));
      for (i = 0; i < n; i++) {
        var ax = 340 + (i % 5) * 100 + (i > 9 ? 40 : 0), ay = GROUND - 120 + Math.floor(i / 5) * 46;
        K.dot(ctx, ax, ay, 5 + (i % 3), K.rgba([P.gold, P.mag, P.blue][i % 3], 0.9 * sm(seg(a10, 0.05 + i * 0.055, 0.35 + i * 0.055))));
      }
      micro(ctx, '彩饰年代 1150 → 1175', 540, GROUND + 170, sm(seg(a10, 0.3, 0.8)), { size: 26, color: P.gold, track: 4 });
    }

    /* 七双手（合计）：1 支羽毛笔 + 6 支画笔 */
    if (a11 > 0.1) {
      var k3 = sm(seg(a11, 0.12, 0.75));
      ctx.save(); ctx.globalAlpha *= k3;
      T.quill(ctx, 300, GROUND - 700, 260, { a: 1, rot: -0.9 });
      micro(ctx, '抄写 ×1', 300, GROUND - 760, 1, { size: 24, track: 4 });
      for (i = 0; i < 6; i++) {
        T.brushStroke(ctx, 470 + i * 76, GROUND - 620 - (i % 2) * 40, 300, 0.55 - (i % 3) * 0.1, cols[i]);
      }
      micro(ctx, '彩饰 ×6', 760, GROUND - 700, 1, { size: 24, track: 4 });
      ctx.restore();
      big(ctx, '7', 540, 500, 190 * (0.88 + 0.12 * k3), { a: k3, glow: 30 });
      micro(ctx, '双手 · 一抄六画', 540, 610, k3, { size: 30, color: P.cream, track: 7 });
    }
    ctx.restore();
  }

  /* —— E 1455 压机 —— */
  function sceneE(ctx, t, E) {
    var a12 = E.at(12), a13 = E.at(13), a14 = E.at(14), i;
    aurora(ctx, t, { a: 0.5 });
    ctx.save(); cam(ctx, 1.0 + 0.03 * sm(seg(a12, 0, 9)), 1040);
    stage(ctx, { light: 0.85 });

    if (a14 < 1.0) {
      var pk = sm(seg(a12, 0.02, 0.55));
      var pl = sm(seg(a12, 0.75, 1.15)) * (1 - sm(seg(a12, 1.45, 1.85)));
      var fade = 1 - 0.45 * sm(seg(a13, 0.15, 0.9));
      ctx.save(); ctx.globalAlpha *= (1 - 0.5 * sm(seg(a14, 0.1, 0.8)));
      ctx.translate(400, GROUND); ctx.scale(fade, fade); ctx.translate(-400, -GROUND);
      if (pk > 0.01) {
        shadow(ctx, 400, 700, 0.95);
        T.press(ctx, 400, GROUND, 800 * pk, { a: 1, platen: pl });
        /* 纸：从右侧送入 → 压 → 从右侧送出 */
        var inK = sm(seg(a12, 0.3, 0.95)), outK = sm(seg(a12, 1.5, 2.2));
        var px = outK > 0 ? lerp(420, 860, outK) : lerp(1080, 420, inK);
        T.leaf(ctx, px, GROUND - 92, 260, 0, { a: sm(seg(a12, 0.3, 0.7)) * (1 - 0.55 * outK), rows: outK > 0.3 ? 8 : 0 });
        /* 右侧攒起来的印页 */
        var seq = Math.round(6 * sm(seg(a12, 1.5, 2.2)));
        for (var si2 = 0; si2 < seq; si2++) T.leaf(ctx, 870, GROUND - 30 - si2 * 14, 230, 0, { a: 1, lines: false, page: si2 % 2 ? P.paperLo : P.paper });
        if (pl > 0.4) {
          ctx.save(); ctx.globalAlpha *= 0.5 * (1 - sm(seg(a12, 1.2, 1.6)));
          ctx.strokeStyle = K.rgba(P.mag, 0.8); ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(400, GROUND - 330, 110 + 160 * pl, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      }
      ctx.restore();
      micro(ctx, '1455 · 美因茨 · 金属活字', 400, GROUND + 130, sm(seg(a12, 0.8, 1.3)) * (1 - sm(seg(a13, 0.25, 0.7))), { size: 26, track: 4 });
    }

    /* 印页折成书，一本本叠起来 */
    if (a13 > 0.1) {
      var n = Math.round(7 * sm(seg(a13, 0.15, 1.9)));
      for (i = 0; i < n; i++) {
        T.book3d(ctx, 830, GROUND - i * 52, 210, { c1: '#43263C', c2: '#2A1626', c3: '#170C15' });
      }
      readout(ctx, '古腾堡圣经 · 印数估算', cnt(a13, 0, 180, 0.25, 1.95) + ' / 180 部', sm(seg(a13, 0.35, 0.85)));
    }

    /* 两卷 1282 页 */
    if (a14 > 0.12) {
      var k = sm(seg(a14, 0.12, 0.95));
      ctx.save(); ctx.globalAlpha *= k;
      shadow(ctx, 380, 300, 0.85); shadow(ctx, 660, 300, 0.85);
      T.book3d(ctx, 380, GROUND, 600, { c1: '#5C3145', c2: '#331B29', c3: '#1B0E17' });
      T.book3d(ctx, 660, GROUND, 600, { c1: '#472839', c2: '#2A1626', c3: '#170C15' });
      ctx.restore();
      big(ctx, '1282', 540, 430, 160 * (0.88 + 0.12 * k), { a: k, glow: 24 });
      micro(ctx, '两卷 · 共 1282 页', 540, 524, k, { size: 28, color: P.cream, track: 8 });
    }
    ctx.restore();
  }

  /* —— F 价差 —— */
  function sceneF(ctx, t, E) {
    var a15 = E.at(15), a16 = E.at(16), a17 = E.at(17), i;
    aurora(ctx, t, { a: 0.55 });
    ctx.save(); cam(ctx, 1.0 + 0.025 * sm(seg(a15, 0, 7)), 1040);
    stage(ctx, { light: 0.9 });

    /* 两张价签：高 6 : 1 */
    if (a15 > 0.05 && a16 < 0.9) {
      var k1 = back(seg(a15, 0.05, 0.55)), k2 = back(seg(a15, 0.25, 0.8));
      var fade = 1 - sm(seg(a16, 0.15, 0.7));
      ctx.save(); ctx.globalAlpha *= fade;
      var h1 = 480 * k1, h2 = 150 * k2;
      shadow(ctx, 340, 300, 0.7); shadow(ctx, 760, 220, 0.6);
      T.tag(ctx, 340, GROUND - h1, h1, { a: k1, w: 300, color: P.gold, fill: P.ink });
      T.tag(ctx, 760, GROUND - h2, h2, { a: k2, w: 300, color: P.paper, fill: P.ink });
      micro(ctx, '羊皮纸', 340, GROUND - h1 * 0.55, k1, { size: 34, color: P.paper, track: 6 });
      micro(ctx, '×6', 340, GROUND - h1 * 0.36, k1, { size: 60, color: P.gold, track: 2 });
      micro(ctx, '纸', 760, GROUND - h2 * 0.62, k2, { size: 30, color: P.paper, track: 6 });
      micro(ctx, '×1', 760, GROUND - h2 * 0.34, k2, { size: 40, color: P.cream, track: 2 });
      micro(ctx, '同一时期好纸 ≈ 羊皮纸的 1/6（示意）', 540, GROUND + 120, sm(seg(a15, 1.1, 1.6)) * fade, { size: 24, track: 2 });
      ctx.restore();
    }

    /* 牛栏空 / 纸垛高 */
    if (a16 > 0.05) {
      var killK = sm(seg(a16, 0.5, 1.5));
      var fadeOut = 1 - sm(seg(a17, 0, 0.6));
      ctx.save(); ctx.globalAlpha *= fadeOut;
      /* 左：牛栏空掉 */
      for (i = 0; i < 6; i++) {
        var cx = 150 + (i % 3) * 130, cy = GROUND - (i > 2 ? 130 : 0);
        T.cow(ctx, cx, cy, 110, { a: (1 - killK) * sm(seg(a16, 0.05 + i * 0.07, 0.3 + i * 0.07)), color: K.rgba(P.cream, 0.6), fill: K.rgba(P.cream, 0.45) });
      }
      micro(ctx, '牛栏空了', 280, GROUND + 96, sm(seg(a16, 1.1, 1.5)) * fadeOut, { size: 26, color: P.dim, track: 4 });
      /* 右：纸垛长高 */
      var st = Math.round(7 * sm(seg(a16, 0.55, 1.7)));
      for (i = 0; i < st; i++) {
        T.leaf(ctx, 800 + (i % 2 ? 3 : 0), GROUND - 40 - i * 26, 240, 0, { a: 1, lines: false, page: i % 2 ? P.paperLo : P.paper });
      }
      micro(ctx, '纸垛高了', 800, GROUND + 96, sm(seg(a16, 1.2, 1.6)) * fadeOut, { size: 26, color: P.gold, track: 4 });
      ctx.restore();
    }

    /* 三形态横移：牛 → 纸 → 书 */
    if (a17 > 0.05) {
      var mv = sm(seg(a17, 0.05, 0.9));
      ctx.save(); ctx.globalAlpha *= sm(seg(a17, 0.05, 0.45));
      var y = GROUND - 40;
      /* 牛群 */
      T.cow(ctx, 220 - 40 * mv, y, 150, { a: 0.75, color: K.rgba(P.cream, 0.7), fill: K.rgba(P.cream, 0.5) });
      T.cow(ctx, 300 - 40 * mv, y, 130, { a: 0.55, color: K.rgba(P.cream, 0.6), fill: K.rgba(P.cream, 0.4) });
      /* 纸垛 */
      for (i = 0; i < 5; i++) T.leaf(ctx, 500, y - 30 - i * 24, 190, 0, { a: sm(seg(a17, 0.2 + i * 0.08, 0.5 + i * 0.08)), lines: false });
      /* 书排 */
      for (i = 0; i < 3; i++) T.book3d(ctx, 720 + i * 96, y, 190, { c1: '#43233A', c2: '#2B1626', c3: '#170C15' });
      micro(ctx, '一群牛', 240, GROUND + 90, 0.9, { size: 24, track: 4 });
      micro(ctx, '一叠纸', 500, GROUND + 90, 0.9, { size: 24, track: 4 });
      micro(ctx, '许多书', 790, GROUND + 90, 0.9, { size: 24, track: 4 });
      ctx.restore();
      /* 箭头 */
      var ak = sm(seg(a17, 0.5, 1.1));
      if (ak > 0.01) {
        ctx.save(); ctx.globalAlpha *= ak;
        ctx.strokeStyle = K.rgba(P.gold, 0.75); ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (i = 0; i < 2; i++) {
          var ax0 = 380 + i * 240, ax1 = ax0 + 70 * ak;
          ctx.beginPath(); ctx.moveTo(ax0, GROUND - 120); ctx.lineTo(ax1, GROUND - 120); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ax1 - 12, GROUND - 130); ctx.lineTo(ax1, GROUND - 120); ctx.lineTo(ax1 - 12, GROUND - 110); ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* —— G 回场 + 手机 —— */
  function sceneG(ctx, t, E) {
    var a18 = E.at(18), a19 = E.at(19), i;
    aurora(ctx, t, { a: 1 });
    ctx.save(); cam(ctx, 1.0 + 0.02 * sm(seg(a18, 0, 6)), 1020);
    stage(ctx, { light: 1 });

    /* 开场那本书回来 */
    var bkA = sm(seg(a18, 0.02, 0.5));
    var shrink = 1 - 0.55 * sm(seg(a19, 0.05, 0.9));
    ctx.save(); ctx.globalAlpha *= bkA * (1 - 0.15 * sm(seg(a19, 0, 0.6)));
    shadow(ctx, 540, 460 * shrink, 0.85);
    T.book3d(ctx, 540, GROUND, 620 * shrink, { c1: '#472438', c2: '#2C1626', c3: '#160B14' });
    ctx.restore();

    /* 牛群退远变暗 */
    var rec = seg(a18, 0.1, 2.6);
    for (i = 0; i < 5; i++) {
      var cx = lerp(220 + i * 170, 150 + i * 130, rec);
      T.cow(ctx, cx, lerp(GROUND - 20, GROUND - 90, rec), lerp(170, 70, rec),
        { a: bkA * lerp(0.7, 0.12, rec) * (1 - sm(seg(a19, 0, 0.7))), color: K.rgba(P.cream, 0.6), fill: K.rgba(P.cream, 0.4) });
    }
    micro(ctx, '250 头 · 468 叶 · 30 年', 540, 470, sm(seg(a18, 0.9, 1.4)) * (1 - sm(seg(a19, 0.05, 0.5))), { size: 26, track: 5 });

    /* 书 → 手机 */
    if (a19 > 0) {
      var ph = sm(seg(a19, 0.05, 0.7));
      /* 书叶流进屏幕 */
      var conv = eio(seg(a19, 0.15, 1.3));
      for (i = 0; i < 7; i++) {
        var lx0 = 400 + i * 40, ly0 = GROUND - 300 - (i % 3) * 60;
        T.leaf(ctx, lerp(lx0, 540, conv), lerp(ly0, GROUND - 420, conv), lerp(190, 60, conv), 0,
          { a: sm(seg(a19, 0.15, 0.45)) * (1 - 0.4 * conv), rows: 0, lines: false });
      }
      /* 手机：绝对 alpha，避免被前面的 alpha 泄漏吃掉 */
      var pw = 470 * ph, phh = 900 * ph, prx = 540 - pw / 2, pry = GROUND - phh;   /* 站在基线上 */
      ctx.save();
      ctx.globalAlpha = ph;
      var pgl = ctx.createRadialGradient(540, GROUND - phh * 0.5, pw * 0.2, 540, GROUND - phh * 0.5, phh * 0.72);
      pgl.addColorStop(0, K.rgba(P.gold, 0.30)); pgl.addColorStop(0.55, K.rgba(P.mag, 0.14)); pgl.addColorStop(1, K.rgba(P.mag, 0));
      ctx.fillStyle = pgl; ctx.fillRect(540 - pw * 1.7, GROUND - phh * 1.24, pw * 3.4, phh * 1.6);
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

      /* 屏上的一页字 + 一格电 */
      ctx.save(); ctx.globalAlpha = sm(seg(a19, 0.55, 1.1));
      ctx.strokeStyle = K.rgba(P.ink, 0.42); ctx.lineWidth = 4;
      for (i = 0; i < 9; i++) {
        var ly = GROUND - phh + 210 + i * 40, lw = 236 - (i % 3) * 34;
        ctx.beginPath(); ctx.moveTo(540 - lw / 2, ly); ctx.lineTo(540 + lw / 2, ly); ctx.stroke();
      }
      ctx.globalAlpha *= sm(seg(a19, 0.9, 1.3));
      ctx.strokeStyle = K.rgba(P.gold, 0.95); ctx.lineWidth = 3;
      ctx.strokeRect(492, 1140, 60, 30); ctx.fillRect(552, 1148, 5, 14);
      ctx.fillStyle = K.rgba(P.gold, 0.95); ctx.fillRect(496, 1144, 12, 22);
      ctx.restore();
      micro(ctx, '一格电 · 一整本', 540, GROUND + 150, sm(seg(a19, 0.9, 1.4)), { size: 28, color: P.gold, track: 6 });
    }
    ctx.restore();
  }

  /* ================= ④ 音效 ================= */
  var SFX = [];
  function sfx(t, name, gain, args, pan) { SFX.push({ t: Math.round(t * 1000) / 1000, name: name, args: args || {}, gain: gain, pan: pan || 0 }); }
  sfx(0.02, 'impact', 0.22, { dur: 2.2, heavy: 0.5 });
  sfx(L(0) + 0.12, 'gallop', 0.10, { dur: 2.4, period: 0.36 });
  sfx(L(0) + 0.5, 'cloth', 0.05, { dur: 1.0, flaps: 1 }, 0.2);
  sfx(L(1) + 0.06, 'ping', 0.07, { freq: 1320 }, -0.3);
  sfx(L(1) + 0.26, 'ping', 0.07, { freq: 1480 }, 0.3);
  sfx(L(2) + 0.2, 'impact', 0.20, { dur: 1.9, heavy: 0.7 });
  sfx(L(2) + 0.22, 'chime', 0.12, { freq: 880, dur: 2.0 });
  sfx(L(2) + 0.6, 'gallop', 0.08, { dur: 2.2, period: 0.32 });
  sfx(L(3) + 0.05, 'whoosh', 0.10, { dur: 0.65 }, -0.2);
  sfx(L(3) + 0.82, 'impact', 0.16, { dur: 1.0, heavy: 0.8 });
  sfx(L(3) + 1.3, 'cloth', 0.08, { dur: 1.2, flaps: 2 });
  for (var ci = 0; ci < 4; ci++) sfx(L(4) + 0.3 + ci * 0.24, 'cloth', 0.06, { dur: 0.35, flaps: 1 }, -0.3 + ci * 0.2);
  for (var ti = 0; ti < 4; ti++) sfx(L(4) + 0.95 + ti * 0.22, 'tick', 0.09, {}, -0.2 + ti * 0.15);
  sfx(L(5) + 0.4, 'riser', 0.10, { dur: 1.5 });
  sfx(L(5) + 1.55, 'impact', 0.15, { dur: 1.4, heavy: 0.5 });
  sfx(L(5) + 1.6, 'chime', 0.10, { freq: 988, dur: 1.6 });
  sfx(L(6) + 0.25, 'whoosh', 0.07, { dur: 0.5 });
  for (var qi = 0; qi < 6; qi++) sfx(L(6) + 0.4 + qi * 0.26, 'tick', 0.05, {}, -0.3 + qi * 0.1);
  sfx(L(7) + 0.2, 'riser', 0.09, { dur: 1.6 });
  for (var yi = 0; yi < 6; yi++) sfx(L(7) + 0.4 + yi * 0.3, 'tick', 0.06, {}, -0.4 + yi * 0.14);
  sfx(L(7) + 1.9, 'chime', 0.09, { freq: 880, dur: 1.4 });
  sfx(L(8) + 0.1, 'downer', 0.08, { dur: 0.7 });
  sfx(L(8) + 0.5, 'ping', 0.06, { freq: 1175, dur: 0.6 }, 0.2);
  for (var di = 0; di < 6; di++) sfx(L(9) + 0.3 + di * 0.28, 'ping', 0.05, { freq: 1319 + di * 60, dur: 0.4 }, -0.4 + di * 0.16);
  sfx(L(10) + 0.3, 'riser', 0.07, { dur: 1.8 });
  for (var ai = 0; ai < 6; ai++) sfx(L(10) + 0.5 + ai * 0.2, 'ping', 0.045, { freq: 1568 + ai * 40, dur: 0.35 }, -0.3 + ai * 0.1);
  sfx(L(11) + 0.15, 'impact', 0.15, { dur: 1.5, heavy: 0.6 });
  sfx(L(11) + 0.2, 'chime', 0.10, { freq: 1047, dur: 1.8 });
  sfx(L(12) + 0.05, 'whoosh', 0.08, { dur: 0.7 });
  sfx(L(12) + 0.6, 'impact', 0.18, { dur: 1.2, heavy: 0.9 });
  sfx(L(12) + 0.62, 'drum', 0.07, { dur: 0.6, pitch: 66 });
  for (var ei2 = 0; ei2 < 5; ei2++) sfx(L(13) + 0.3 + ei2 * 0.26, 'tick', 0.07, {}, -0.2 + ei2 * 0.12);
  sfx(L(13) + 1.6, 'chime', 0.09, { freq: 1109, dur: 1.4 });
  sfx(L(14) + 0.25, 'riser', 0.10, { dur: 1.6 });
  sfx(L(14) + 1.1, 'impact', 0.18, { dur: 1.8, heavy: 0.8 });
  sfx(L(14) + 1.15, 'chime', 0.11, { freq: 1319, dur: 1.8 });
  sfx(L(15) + 0.06, 'ping', 0.08, { freq: 1568 }, 0.25);
  sfx(L(15) + 0.3, 'ping', 0.08, { freq: 622 }, -0.25);
  sfx(L(16) + 0.5, 'downer', 0.09, { dur: 0.9 });
  sfx(L(16) + 0.6, 'cloth', 0.07, { dur: 1.0, flaps: 2 });
  sfx(L(17) + 0.3, 'whoosh', 0.08, { dur: 0.7 });
  sfx(L(17) + 1.1, 'ping', 0.06, { freq: 988, dur: 0.8 });
  sfx(L(18) + 0.2, 'chime', 0.10, { freq: 659, dur: 2.2 });
  sfx(L(18) + 1.4, 'riser', 0.07, { dur: 1.6 });
  sfx(L(19) + 0.15, 'whoosh', 0.08, { dur: 0.8 });
  sfx(L(19) + 0.9, 'impact', 0.15, { dur: 1.8, heavy: 0.5 });
  sfx(L(19) + 1.1, 'chime', 0.10, { freq: 880, dur: 2.2 });

  /* ================= ⑤ 装配 ================= */
  function sc(id, chapter, a, b, draw, bg) { return { id: id, chapter: chapter, t0: hb(a), t1: hb(b), draw: draw, bg: bg }; }
  g.FILM = {
    series: 'Vibe知识大赏', title: '一本书要 250 头牛',
    bpm: BPM, bars: 28, duration: hb(56), fps: 30, seed: 1126,
    prop: '那本书（叶 → 卷 → 手机屏）',
    lines: LINES, sfx: SFX,
    scenes: [
      sc('A', '01 先猜', 0, 8, sceneA, function () { return { halo: 0.55 }; }),
      sc('B', '02 皮变书叶', 8, 17, sceneB, function () { return { halo: 0.42 }; }),
      sc('C', '03 抄三十年', 17, 25, sceneC, function () { return { halo: 0.38 }; }),
      sc('D', '04 一抄六画', 25, 34, sceneD, function () { return { halo: 0.36 }; }),
      sc('E', '05 1455 压机', 34, 43, sceneE, function () { return { halo: 0.32 }; }),
      sc('F', '06 从牛到书', 43, 50, sceneF, function () { return { halo: 0.34 }; }),
      sc('G', '07 装进手机', 50, 56, sceneG, function () { return { halo: 0.5 }; })
    ]
  };
})(window);
