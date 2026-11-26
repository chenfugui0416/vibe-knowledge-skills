/* film.js —《对折 42 次》（v3 讲解线稿引擎的样板片）
 *
 * 换片子只换这个文件：① LINES 逐句画面表 ② 每个场景的 draw ③ SFX 音效事件。
 * 事实（见 制作记录/01-事实核查.md）：按 0.1 毫米一张纸算，对折 n 次厚 0.1×2^n 毫米；
 *   7 次 1.28 厘米；14 次 1.64 米；23 次 839 米（哈利法塔 828 米）；27 次 13.4 公里（珠峰 8849 米）；
 *   30 次 107 公里（卡门线 100 公里）；42 次 43.98 万公里（地月平均距离 38.44 万公里）。
 *   2002 年 1 月，高中生 Britney Gallivan 用约 1200 米长的卫生纸同向对折 12 次。
 * 节拍：BGM 原速 112.8 BPM，一小节 2.1277 秒；全片 28 小节 = 59.574 秒；句子落在半小节线上。
 */
(function (g) {
  'use strict';
  var K = g.K, T = g.THINGS, P = K.P;
  var clamp = K.clamp, lerp = K.lerp, seg = K.seg, sm = K.sm, eo = K.eo, eio = K.eio, back = K.back;

  var BPM = 112.8, HB = 60 / BPM * 2;                     /* HB = 半小节 */
  function hb(n) { return Math.round(n * HB * 1e6) / 1e6; }

  /* ================= ① 逐句画面表 =================
   * a/b：起止（半小节序号）   text：字幕   em：变金的重点词   scene：属于哪个场景
   * thing：屏上是什么东西    act：它在做什么动作   delta：比上一句只改了哪一处
   * how：六种画法之一 —— 亲自试 / 照着画 / 当场做 / 并排比 / 一张图 / 只上字（另有 不画）
   * prop：这句用到了贯穿道具   echo：回到前面出现过的画面   merge：把全片形象和观众的生活放进同一画面
   */
  var LINES = [
    { a: 0, b: 3, scene: 'A', text: '一张纸，对折 42 次，有多厚？', em: ['42 次'],
      thing: '桌上一张白纸', act: '左右对折一次，再上下对折一次', how: '照着画', delta: '整张纸折成四分之一' },
    { a: 3, b: 5, scene: 'A', text: '先猜：一层楼，还是一座山？',
      thing: '纸下面两个选项牌：小楼、雪山', act: '两块牌依次弹出', how: '亲自试', delta: '多了两个选项' },
    { a: 5, b: 8, scene: 'A', text: '都不是。它能越过月亮。', em: ['越过月亮'],
      thing: '地球弧线、月亮、一根从地面升起的金线', act: '选项被划掉；金线一路升过月亮的高度', how: '照着画', delta: '纸缩到地面，镜头拉到地月之间' },

    { a: 8, b: 10, scene: 'B', text: '不信？我们一次一次折。', prop: true,
      thing: '俯视的白纸 + 侧面看的一层纸 + 折叠读数', act: '读数亮起：对折 0 次，厚 0.1 毫米', how: '当场做', delta: '读数和侧视图进场' },
    { a: 10, b: 13, scene: 'B', text: '每折一次，厚度翻一倍。', em: ['翻一倍'], prop: true,
      thing: '同一张纸和它的侧面', act: '折第 1、2、3 次，侧面的层数 2、4、8 层', how: '当场做', delta: '读数走到 3 次' },
    { a: 13, b: 16, scene: 'B', text: '折到第 7 次，才 1.28 厘米。', em: ['1.28 厘米'], prop: true,
      thing: '同一张纸和它的侧面', act: '折第 4 到 7 次，纸块越来越小、侧面越来越高', how: '当场做', delta: '读数走到 7 次、128 层' },
    { a: 16, b: 18, scene: 'B', text: '可是，已经折不动了。', em: ['折不动'], prop: true,
      thing: '折成小方块的纸', act: '想折第 8 次，掀起一点又弹回去，盖上红章', how: '照着画', delta: '多了红章和厚、宽两个尺寸' },

    { a: 18, b: 20, scene: 'C', text: '所以人人都说：最多 8 次。', em: ['最多 8 次'], prop: true,
      thing: '一张写着「纸，最多折 8 次」的规则卡 + 8 个计数格', act: '计数格一格一格亮到第 8 格，第 8 格变红', how: '只上字', delta: '规则卡进场' },
    { a: 20, b: 22, scene: 'C', text: '2002 年，一个高中生不信。',
      thing: '走廊、蹲着的女生背影、一卷卫生纸', act: '卫生纸沿走廊一路铺向尽头', how: '照着画', delta: '规则卡缩到上方，走廊出现' },
    { a: 22, b: 25, scene: 'C', text: '她用 1200 米长的卫生纸，折了 12 次。', em: ['12 次'], prop: true,
      thing: '铺开的纸带 + 计数格', act: '长度数到 1200 米；计数格越过第 8 格亮到第 12 格，规则被划掉', how: '当场做', delta: '计数格从 8 格长到 12 格' },

    { a: 25, b: 27, scene: 'D', text: '那假如，能一直折下去？', prop: true,
      thing: '一根纸柱 + 一把每格乘 10 的高度尺', act: '纸柱从地面长到第 12 次的高度', how: '当场做', delta: '换成高度尺' },
    { a: 27, b: 29, scene: 'D', text: '第 14 次，和你一样高。', em: ['和你一样高'], prop: true,
      thing: '纸柱旁边站着一个人', act: '纸柱长到人的头顶', how: '并排比', delta: '读数到 14 次' },
    { a: 29, b: 32, scene: 'D', text: '第 23 次，高过世界最高的楼。', em: ['世界最高的楼'], prop: true,
      thing: '纸柱旁边一座摩天楼', act: '镜头上移，纸柱追上并超过楼顶', how: '并排比', delta: '读数到 23 次' },
    { a: 32, b: 34, scene: 'D', text: '第 27 次，高过珠峰。', em: ['珠峰'], prop: true,
      thing: '纸柱旁边一座雪山', act: '纸柱超过山顶', how: '并排比', delta: '读数到 27 次' },
    { a: 34, b: 36, scene: 'D', text: '第 30 次，已经进了太空。', em: ['太空'], prop: true,
      thing: '太空边界线和一颗卫星', act: '天色变黑、星星出现，纸柱穿过边界线', how: '并排比', delta: '读数到 30 次' },
    { a: 36, b: 38, scene: 'D', text: '第 42 次——', em: ['42'], prop: true,
      thing: '还在往上长的纸柱', act: '读数从 30 一路跳到 41，星空飞快后退', how: '当场做', delta: '读数到 41 次' },
    { a: 38, b: 41, scene: 'D', text: '44 万公里，越过了月球。', em: ['越过了月球'], prop: true, echo: true,
      thing: '月亮', act: '最后一折，纸柱顶端越过月亮的高度', how: '并排比', delta: '读数到 42 次' },

    { a: 41, b: 44, scene: 'E', text: '因为它不是每次加一点，',
      thing: '两根柱子：左边每次加一张，右边每次翻一倍', act: '同时走 5 步，右边冲出画面', how: '并排比', delta: '换成两根柱子' },
    { a: 44, b: 47, scene: 'E', text: '而是每一次，都翻倍。', em: ['翻倍'],
      thing: '同样两根柱子', act: '一路走到第 42 步：左边 4.3 毫米，右边 44 万公里', how: '并排比', delta: '步数到 42' },

    { a: 47, b: 50, scene: 'F', text: '开头那几次，几乎看不出变化。', prop: true, echo: true,
      thing: '开头那张白纸', act: '重新折 3 次，读数才 0.8 毫米', how: '照着画', delta: '回到开头的纸' },
    { a: 50, b: 53, scene: 'F', text: '你正在坚持的那件事，', prop: true, merge: true,
      thing: '42 个计数格，最后一格是月亮', act: '格子铺开，只有前 3 格是亮的', how: '一张图', delta: '多了 42 个格子' },
    { a: 53, b: 56, scene: 'F', text: '现在折到第几次了？', em: ['第几次'], prop: true,
      thing: '第 4 个格子', act: '第 4 格一闪一闪，里面一个问号', how: '不画', delta: '第 4 格开始闪' }
  ];
  LINES.forEach(function (l) { l.t0 = hb(l.a); l.t1 = hb(l.b); });
  function L(i) { return LINES[i].t0; }

  /* ================= 这条片自己的画法（道具） ================= */
  function thickMM(n) { return 0.1 * Math.pow(2, n); }
  function trim(s) { return s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, ''); }
  function sig(x) { return trim(x >= 100 ? String(Math.round(x)) : (x >= 10 ? x.toFixed(1) : x.toFixed(2))); }
  function fmt(mm) {
    if (mm < 10) return [trim(mm.toFixed(1)), '毫米'];
    if (mm < 1000) return [sig(mm / 10), '厘米'];
    if (mm < 1e6) return [sig(mm / 1000), '米'];
    if (mm < 1e10) return [sig(mm / 1e6), '公里'];
    return [sig(mm / 1e10), '万公里'];
  }

  /* folds：按 [[开始时刻, 时长], ...] 的日程，返回 [已折完的次数, 正在折的这一次的进度] */
  function folds(t, list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      var a = list[i][0], d = list[i][1];
      if (t >= a + d) n = i + 1; else if (t > a) return [i, (t - a) / d]; else break;
    }
    return [n, 0];
  }

  /* 贯穿道具①：折叠读数（对折几次 / 多厚），B、D、F 三个场景共用 */
  function readout(ctx, n, a) {
    if (a <= 0.002) return;
    var N = Math.floor(n + 1e-6), f = fmt(thickMM(N)), y = 372;
    ctx.save(); ctx.globalAlpha *= a;
    K.txt(ctx, '对折', 96, y - 62, 26, { align: 'left', color: P.dim, font: K.SANS, w: 500, track: 6 });
    var w1 = K.txt(ctx, String(N), 96, y + 4, 104, { align: 'left', color: P.gold, font: K.MONO, w: 700, glow: 18 });
    K.txt(ctx, '次', 96 + w1 + 14, y + 22, 44, { align: 'left', color: P.cream });
    K.txt(ctx, '厚度', 984, y - 62, 26, { align: 'right', color: P.dim, font: K.SANS, w: 500, track: 6 });
    var w2 = K.txt(ctx, f[1], 984, y + 20, 40, { align: 'right', color: P.cream });
    K.txt(ctx, f[0], 984 - w2 - 14, y + 6, 84, { align: 'right', color: P.cream, font: K.MONO, w: 700 });
    ctx.restore();
  }

  /* 俯视的纸：n 已折次数，ph 正在折的进度；奇数次左右折（宽减半），偶数次上下折（高减半） */
  function depthOf(n) { return Math.min(4 * Math.pow(2, n), 84); }
  function sheet(ctx, cx, cy, w, h, n, ph, raw) {
    ph = clamp(ph || 0, 0, 1);
    var cw = w / Math.pow(2, Math.ceil(n / 2)), ch = h / Math.pow(2, Math.floor(n / 2));
    var vert = (n % 2 === 0), folding = ph > 0, e = raw ? ph : eio(ph);
    var dep = lerp(depthOf(n), depthOf(n + 1), sm(seg(ph, 0.7, 1)) * (raw ? 0 : 1));
    var sw = (folding && vert) ? cw / 2 : cw, sh = (folding && !vert) ? ch / 2 : ch;
    var sx = (folding && vert) ? cw / 4 * (raw ? 0 : e) : 0, sy = (folding && !vert) ? ch / 4 * (raw ? 0 : e) : 0;
    var x0 = cx - cw / 2 + sx, y0 = cy - ch / 2 + sy, dx = dep * 0.42, dy = dep, i;

    ctx.save();                                                      /* 桌面上的影子 */
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 20 + dy * 0.3;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x0 + dx * 0.5, y0 + dy * 0.5, sw, sh);
    ctx.restore();

    K.poly(ctx, [[x0 + sw, y0], [x0 + sw + dx, y0 + dy], [x0 + sw + dx, y0 + sh + dy], [x0 + sw, y0 + sh]], '#9C9072');
    K.poly(ctx, [[x0, y0 + sh], [x0 + sw, y0 + sh], [x0 + sw + dx, y0 + sh + dy], [x0 + dx, y0 + sh + dy]], '#BBAF8F');
    var m = Math.min(Math.pow(2, n), 22);                            /* 侧面的层线：数得出来 */
    ctx.strokeStyle = 'rgba(50,38,20,0.55)'; ctx.lineWidth = 1;
    for (i = 1; i < m; i++) {
      var k = i / m;
      ctx.beginPath(); ctx.moveTo(x0 + dx * k, y0 + sh + dy * k); ctx.lineTo(x0 + sw + dx * k, y0 + sh + dy * k); ctx.lineTo(x0 + sw + dx * k, y0 + dy * k); ctx.stroke();
    }
    var gr = ctx.createLinearGradient(x0, y0, x0 + sw, y0 + sh);
    gr.addColorStop(0, P.paper); gr.addColorStop(1, '#E6DCC4');
    ctx.fillStyle = gr; ctx.fillRect(x0, y0, sw, sh);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, sw, sh);

    if (folding) {                                                   /* 正在翻过来的那一半 */
      var th = Math.PI * e, c = Math.cos(th), s = Math.sin(th), pts;
      var col = th < Math.PI / 2 ? K.mix(P.paper, P.paperLo, s) : K.mix(P.paperLo, P.paper, 1 - s);
      if (vert) {
        var hx = x0 + sw, ox = hx + (cw / 2) * c, lift = s * cw * 0.08, grow = s * ch * 0.05;
        pts = [[hx, y0], [ox, y0 - lift - grow], [ox, y0 + sh - lift + grow], [hx, y0 + sh]];
      } else {
        var hy = y0 + sh, oy = hy + (ch / 2) * c - s * ch * 0.08, gw = s * cw * 0.05;
        pts = [[x0, hy], [x0 - gw, oy], [x0 + sw + gw, oy], [x0 + sw, hy]];
      }
      K.poly(ctx, pts, col, 'rgba(255,255,255,0.6)', 1.5);
    }
  }

  /* 桌垫：让「纸放在桌上」一眼看得出来，也给纸的大小一个参照 */
  function mat(ctx, cx, cy, w, h, a) {
    if (a <= 0.002) return;
    var x = cx - w / 2, y = cy - h / 2, i;
    ctx.save(); ctx.globalAlpha *= a;
    K.rr(ctx, x, y, w, h, 22); ctx.fillStyle = 'rgba(16,12,7,0.88)'; ctx.fill();
    ctx.strokeStyle = K.rgba(P.gold, 0.26); ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); K.rr(ctx, x, y, w, h, 22); ctx.clip();
    ctx.fillStyle = K.rgba(P.gold, 0.055);
    for (i = 40; i < w; i += 40) ctx.fillRect(x + i, y, 1, h);
    for (i = 40; i < h; i += 40) ctx.fillRect(x, y + i, w, 1);
    ctx.restore();
    ctx.strokeStyle = K.rgba(P.gold, 0.55); ctx.lineWidth = 2;
    [[x + 18, y + 18, 1, 1], [x + w - 18, y + 18, -1, 1], [x + w - 18, y + h - 18, -1, -1], [x + 18, y + h - 18, 1, -1]].forEach(function (c) {
      ctx.beginPath(); ctx.moveTo(c[0] + 22 * c[2], c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + 22 * c[3]); ctx.stroke();
    });
    ctx.restore();
  }

  /* 从侧面看的那叠纸：每层 2 像素，层数 = 2^n，真的一层一层画出来 */
  function sideW(k) { return 640 / Math.pow(2, Math.ceil(k / 2)); }
  function sideH(k) { return Math.max(3, 2 * Math.pow(2, k)); }
  function sideStack(ctx, cx, baseY, n, ph, a) {
    var e = eio(ph), w = lerp(sideW(n), sideW(n + 1), e), h = lerp(sideH(n), sideH(n + 1), e);
    ctx.save(); ctx.globalAlpha *= a;
    ctx.shadowColor = K.rgba(P.gold, 0.5); ctx.shadowBlur = 16;
    ctx.fillStyle = P.paper; ctx.fillRect(cx - w / 2, baseY - h, w, h);
    ctx.shadowBlur = 0;
    if (h >= 4) {
      ctx.fillStyle = 'rgba(70,52,24,0.6)';
      for (var y = baseY - 2; y > baseY - h + 0.5; y -= 2) ctx.fillRect(cx - w / 2, y, w, 0.8);
    }
    ctx.restore();
    return { w: w, h: h };
  }

  /* 贯穿道具②：计数格（一折一格），C、F 两个场景共用。state：0 空 1 金 2 红 3 月亮 */
  function pip(ctx, x, y, s, state, a, pop) {
    if (a <= 0.002) return;
    var k = s * (pop == null ? 1 : pop);
    ctx.save(); ctx.globalAlpha *= a;
    if (state === 3) { T.moon(ctx, x, y, s * 0.46, {}); ctx.restore(); return; }
    K.rr(ctx, x - k / 2, y - k / 2, k, k, k * 0.18);
    if (state === 0) { ctx.strokeStyle = K.rgba(P.gold, 0.32); ctx.lineWidth = 2; ctx.stroke(); }
    else {
      ctx.shadowColor = state === 2 ? P.red : P.gold; ctx.shadowBlur = 14;
      ctx.fillStyle = state === 2 ? P.red : P.gold; ctx.fill();
    }
    ctx.restore();
  }

  function chip(ctx, x, y, label, kind, pop, strike, a) {
    if (pop <= 0 || a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= a * clamp(pop * 1.4, 0, 1) * (1 - 0.55 * strike);
    ctx.translate(x, y); ctx.scale(lerp(0.8, 1, pop), lerp(0.8, 1, pop));
    K.rr(ctx, -170, -72, 340, 144, 20);
    ctx.fillStyle = 'rgba(18,13,7,0.85)'; ctx.fill();
    ctx.strokeStyle = K.rgba(P.gold, 0.7); ctx.lineWidth = 2; ctx.stroke();
    if (kind === 'building') T.building(ctx, -104, 42, 84, {}); else T.mountain(ctx, -102, 40, 70, {});
    K.txt(ctx, label, 50, 0, 46, { color: P.cream, w: 700 });
    ctx.restore();
    if (strike > 0) K.trace(ctx, [[x - 150, y + 26], [x + 150, y - 26]], strike, { color: P.red, w: 8, a: a });
  }

  function stamp(ctx, x, y, label, p) {
    if (p <= 0) return;
    var s = lerp(1.7, 1, eo(p));
    ctx.save(); ctx.globalAlpha *= clamp(p * 2, 0, 1);
    ctx.translate(x, y); ctx.rotate(-0.14); ctx.scale(s, s);
    K.rr(ctx, -128, -54, 256, 108, 12);
    ctx.strokeStyle = P.red; ctx.lineWidth = 6; ctx.stroke();
    K.txt(ctx, label, 0, 4, 60, { color: P.red, w: 900 });
    ctx.restore();
  }

  /* ================= ② 场景 ================= */

  /* —— A 钩子：纸 → 猜 → 直接给答案（越过月亮） —— */
  function sceneA(ctx, t, E) {
    var u = E.u, a1 = E.at(1), a2 = E.at(2);
    var out = sm(seg(a2, 0.5, 1.15));                                /* 纸和标题让位给地月 */
    var ra = sm(seg(a2, 0.6, 1.2));

    if (ra > 0) {
      K.stars(ctx, ra * 0.9, 0);
      T.earth(ctx, 540, 1330, 1500, { a: ra });
      var mp = sm(seg(a2, 0.8, 1.4));
      T.moon(ctx, 700, 640, 62, { a: mp });
      K.txt(ctx, '月球', 700, 740, 30, { a: mp, color: P.cream, font: K.SANS, w: 500 });
      K.txt(ctx, '38.4 万公里', 700, 780, 25, { a: mp, color: P.dim, font: K.SANS, w: 500 });
      var lp = eo(seg(a2, 1.0, 2.15)), tipY = lerp(1330, 430, lp);
      if (lp > 0) {
        ctx.save(); ctx.globalAlpha *= ra;
        ctx.shadowColor = P.gold; ctx.shadowBlur = 22; ctx.fillStyle = P.gold;
        ctx.fillRect(447, tipY, 6, 1330 - tipY);
        ctx.restore();
        K.dot(ctx, 450, tipY, 9, P.goldHi, 30);
      }
      K.trace(ctx, [[462, 640], [628, 640]], seg(a2, 1.7, 2.0), { color: P.goldLo, w: 1.5, dash: [6, 8] });
      var la = sm(seg(a2, 2.1, 2.5));
      K.txt(ctx, '对折 42 次', 486, 430, 46, { align: 'left', a: la, color: P.gold, w: 800, glow: 16 });
      K.txt(ctx, '44 万公里', 486, 488, 32, { align: 'left', a: la, color: P.cream, font: K.SANS, w: 500 });
    }

    ctx.save(); ctx.globalAlpha *= 1 - out;
    K.txt(ctx, '一张纸', 540, 338, 44, { color: P.cream, track: 16 });
    K.txt(ctx, '对折 42 次', 540, 462, 128, { color: P.gold, w: 900, glow: 34 });
    ctx.restore();

    if (out < 1) {
      var st = folds(u, [[0.5, 0.8], [1.6, 0.8]]), z = lerp(1, 0.16, eio(out));
      ctx.save(); ctx.globalAlpha *= 1 - out;
      ctx.translate(540, lerp(900, 1400, eio(out))); ctx.scale(z, z);
      mat(ctx, 0, 0, 800, 560, 1);
      sheet(ctx, 0, 0, 660, 440, st[0], st[1]);
      ctx.restore();
    }
    chip(ctx, 322, 1300, '一层楼', 'building', back(seg(a1, 0.12, 0.5)), seg(a2, 0.05, 0.33), 1 - out);
    chip(ctx, 758, 1300, '一座山', 'mountain', back(seg(a1, 0.98, 1.36)), seg(a2, 0.2, 0.48), 1 - out);
    if (a2 > 1.85) K.flash(ctx, 0.16 * (1 - seg(a2, 1.85, 2.4)));
  }

  /* —— B 当场折：俯视 + 侧视 + 读数，一次一次来 —— */
  var FB = [
    [L(4) + 0.12, 0.72], [L(4) + 0.12 + HB, 0.72], [L(4) + 0.12 + 2 * HB, 0.72],
    [L(5) + 0.06, 0.6], [L(5) + 0.84, 0.6], [L(5) + 1.62, 0.6], [L(5) + 2.40, 0.6]
  ];
  function sceneB(ctx, t, E) {
    var a3 = E.at(3), a6 = E.at(6), st = folds(t, FB), n = st[0], ph = st[1];
    var intro = sm(seg(a3, 0, 0.4)), fail = 0;
    if (a6 > 0.08 && a6 < 1.5) { var w = a6 - 0.08; fail = 0.24 * Math.abs(Math.sin(w * Math.PI / 0.4)) * Math.exp(-w * 1.6); }

    readout(ctx, n, intro);
    mat(ctx, 540, 740, 760, 470, intro);
    K.txt(ctx, '从上面看', 196, 546, 26, { align: 'left', color: P.dim, font: K.SANS, w: 500, a: intro });
    var z = lerp(1, 2.3, sm(clamp((n + ph - 2) / 5, 0, 1)));
    ctx.save(); ctx.translate(540, 720); ctx.scale(z, z);
    if (fail > 0) sheet(ctx, 0, 0, 560, 380, n, fail, true); else sheet(ctx, 0, 0, 560, 380, n, ph);
    ctx.restore();

    K.txt(ctx, '从侧面看 · 厚度放大画', 96, 1030, 26, { align: 'left', color: P.dim, font: K.SANS, w: 500, a: intro });
    K.trace(ctx, [[150, 1352], [930, 1352]], intro, { color: P.goldLo, w: 1.5 });
    var sh = fail * 0.55;
    ctx.save(); ctx.transform(1, 0, -sh, 1, sh * 1352, 0);
    var d = sideStack(ctx, 540, 1350, n, ph, intro);
    ctx.restore();
    K.txt(ctx, Math.pow(2, n) + ' 层', 540, 1402, 30, { color: P.cream, font: K.SANS, w: 500, a: intro });

    if (a6 > 0) {
      stamp(ctx, 790, 590, '折不动', seg(a6, 0.5, 0.68));
      var bp = sm(seg(a6, 0.85, 1.25)), bx = 540 - d.w / 2 - 30;
      K.trace(ctx, [[bx + 10, 1350 - d.h], [bx, 1350 - d.h], [bx, 1350], [bx + 10, 1350]], bp, { color: P.red, w: 2.5 });
      K.txt(ctx, '厚 1.28 厘米', bx - 16, 1350 - d.h / 2, 32, { align: 'right', color: P.cream, font: K.SANS, w: 500, a: bp });
      var by = 1350 - d.h - 26;
      K.trace(ctx, [[540 - d.w / 2, by + 10], [540 - d.w / 2, by], [540 + d.w / 2, by], [540 + d.w / 2, by + 10]], bp, { color: P.red, w: 2.5 });
      K.txt(ctx, '宽 1.9 厘米', 540 + d.w / 2 + 18, by, 32, { align: 'left', color: P.cream, font: K.SANS, w: 500, a: bp });
    }
  }

  /* —— C 纪录：规则卡 → 走廊里的卫生纸 → 计数格越过第 8 格 —— */
  function sceneC(ctx, t, E) {
    var a7 = E.at(7), a8 = E.at(8), a9 = E.at(9), i;
    var mv = eio(seg(a8, 0, 0.6));

    var ca = sm(seg(a8, 0.2, 0.7));                                  /* 走廊 */
    if (ca > 0) {
      var VP = [540, 890], O = [[70, 740], [1010, 740], [1010, 1400], [70, 1400]];
      ctx.save(); ctx.globalAlpha *= ca;
      for (var k = 0; k < 6; k++) {
        var f = 1 - Math.pow(0.66, k), fr = [];
        for (i = 0; i < 4; i++) fr.push([lerp(O[i][0], VP[0], f), lerp(O[i][1], VP[1], f)]);
        K.trace(ctx, fr, seg(a8, 0.2 + k * 0.07, 0.65 + k * 0.07), { color: P.goldLo, w: 1.5, a: 0.75 - k * 0.09, close: true });
      }
      for (i = 0; i < 4; i++) K.trace(ctx, [O[i], [lerp(O[i][0], VP[0], 0.9), lerp(O[i][1], VP[1], 0.9)]], seg(a8, 0.2, 0.8), { color: P.goldLo, w: 1.5, a: 0.6 });
      ctx.restore();

      var sp = eo(seg(a8, 0.7, 1.9)) * 0.985;                        /* 铺出去的纸带 */
      if (sp > 0) {
        var left = [], right = [], N = 14;
        for (i = 0; i <= N; i++) {
          var q = sp * i / N, cx = lerp(604, 541, q), cy = lerp(1338, 894, q), hw = 46 * (1 - q) + 1.2;
          left.push([cx - hw, cy]); right.unshift([cx + hw, cy]);
        }
        var sg = ctx.createLinearGradient(0, 1338, 0, 894);
        sg.addColorStop(0, P.paper); sg.addColorStop(1, '#8F866E');
        ctx.save(); ctx.globalAlpha *= ca; K.poly(ctx, left.concat(right), sg, 'rgba(255,255,255,0.35)', 1.5);
        ctx.strokeStyle = 'rgba(70,55,30,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
        for (i = 1; i < 16; i++) {                                   /* 一节一节的撕线，越远越密 */
          var pq = 1 - Math.pow(0.8, i);
          if (pq > sp) break;
          var px = lerp(604, 541, pq), py = lerp(1338, 894, pq), pw = 46 * (1 - pq) + 1.2;
          ctx.beginPath(); ctx.moveTo(px - pw, py); ctx.lineTo(px + pw, py); ctx.stroke();
        }
        ctx.restore();
      }
      T.roll(ctx, 604, 1378, 124, { a: ca });
      T.girl(ctx, 372, 1400, 290, { a: ca, color: '#2E2314', rim: K.rgba(P.gold, 0.85) });
      K.txt(ctx, 'Britney Gallivan', 110, 1040, 32, { align: 'left', color: P.cream, w: 600, a: sm(seg(a8, 0.9, 1.3)) });
      K.txt(ctx, '美国 · 高中生 · 2002 年 1 月', 110, 1084, 24, { align: 'left', color: P.dim, font: K.SANS, w: 500, a: sm(seg(a8, 1.0, 1.4)) });
      if (a9 > 0) {                                                  /* 量出 1200 米 */
        var meters = Math.round(1200 * eo(seg(a9, 0.1, 1.1)));
        K.tag(ctx, 583, 1180, 700, 1150, '', seg(a9, 0, 0.4));
        var mw = K.txt(ctx, String(meters), 720, 1150, 76, { align: 'left', color: P.gold, font: K.MONO, w: 700, a: sm(seg(a9, 0.05, 0.3)), glow: 12 });
        K.txt(ctx, '米', 720 + mw + 10, 1160, 40, { align: 'left', color: P.cream, a: sm(seg(a9, 0.05, 0.3)) });
      }
    }

    var cs = lerp(1, 0.44, mv) * lerp(0.86, 1, back(seg(a7, 0, 0.4)));  /* 规则卡 */
    ctx.save(); ctx.globalAlpha *= sm(seg(a7, 0, 0.25));
    ctx.translate(540, lerp(660, 396, mv)); ctx.rotate(-0.025); ctx.scale(cs, cs);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
    K.rr(ctx, -380, -130, 760, 260, 14); ctx.fillStyle = P.paper; ctx.fill(); ctx.restore();
    K.dot(ctx, 0, -100, 10, P.red);
    K.txt(ctx, '纸，最多折 8 次', 0, 14, 82, { color: P.ink, w: 900 });
    K.trace(ctx, [[-310, 18], [310, 18]], seg(a9, 1.25, 1.55), { color: P.red, w: 10 });
    ctx.restore();

    for (i = 0; i < 12; i++) {                                       /* 计数格：8 格 → 12 格 */
      var x = lerp(253 + i * 82, 188 + i * 64, mv), y = lerp(930, 560, mv), s = lerp(60, 48, mv);
      if (i < 8) {
        var on = seg(a7, 0.35 + i * 0.15, 0.45 + i * 0.15), red = (i === 7 && a9 < 1.3);
        pip(ctx, x, y, s, on > 0 ? (red ? 2 : 1) : 0, sm(seg(a7, 0.15, 0.4)), on > 0 ? lerp(1.35, 1, eo(on)) : 1);
      } else {
        var pn = seg(a9, 1.3 + (i - 8) * 0.3, 1.48 + (i - 8) * 0.3);
        pip(ctx, x, y, s, pn > 0 ? 1 : 0, sm(seg(a9, 1.0, 1.25)), pn > 0 ? lerp(1.5, 1, eo(pn)) : 1);
      }
      K.txt(ctx, String(i + 1), x, y + s * 0.5 + 20, 20, { color: P.dim, font: K.MONO, a: (i < 8 ? sm(seg(a7, 0.15, 0.4)) : sm(seg(a9, 1.0, 1.25))) });
    }
    var lim = seg(a7, 1.4, 1.6) * (1 - seg(a9, 1.2, 1.35));
    K.txt(ctx, '上限', lerp(253 + 7 * 82, 188 + 7 * 64, mv), lerp(930, 560, mv) - lerp(60, 48, mv) * 0.5 - 24, 24, { color: P.red, font: K.SANS, w: 600, a: lim });
    K.txt(ctx, '折了 12 次', 540, 668, 50, { color: P.gold, w: 800, glow: 16, a: sm(seg(a9, 2.3, 2.6)) });
  }

  /* —— D 高度尺：一根纸柱一路长上去，沿途并排比 —— */
  var DEC = 190, LG2 = Math.log(2) / Math.LN10, GROUND = 1380, COLX = 400;
  var ND = [
    [L(10), 0], [L(10) + 1.5, 12, eio], [L(11), 12], [L(11) + 1.1, 14, eio], [L(12), 14], [L(12) + 2.2, 23, eio],
    [L(13), 23], [L(13) + 1.4, 27, eio], [L(14), 27], [L(14) + 1.3, 30, eio], [L(15), 30],
    [LINES[15].t1, 41, function (k) { return k * k; }], [L(16) + 0.45, 42, eo]
  ];
  var MARKS = [
    { m: 1.7, name: '你', val: '1.7 米', kind: 'person' },
    { m: 828, name: '世界最高楼', val: '哈利法塔 · 828 米', kind: 'tower' },
    { m: 8849, name: '珠峰', val: '8849 米', kind: 'mountain' },
    { m: 1e5, name: '太空边界', val: '卡门线 · 100 公里', kind: 'karman' },
    { m: 3.84399e8, name: '月球', val: '38.4 万公里', kind: 'moon' }
  ];
  var DECADES = ['', '1 毫米', '1 厘米', '10 厘米', '1 米', '10 米', '100 米', '1 公里', '10 公里', '100 公里', '1000 公里', '1 万公里', '10 万公里'];
  var MILE = { 14: 1, 23: 1, 27: 1, 30: 1, 42: 1 };
  function worldOf(m) { return (Math.log(m) / Math.LN10 + 4) * DEC; }
  function camOf(t) { return Math.max(0, K.kf(t, ND) * LG2 * DEC - 560); }
  function sceneD(ctx, t, E) {
    var n = K.kf(t, ND), topW = n * LG2 * DEC, cam = Math.max(0, topW - 560), i;
    function ys(w) { return GROUND - w + cam; }
    var intro = sm(seg(E.at(10), 0, 0.4)), a16 = E.at(16);
    var space = sm(seg(cam, 700, 1250));
    K.stars(ctx, space, cam * 0.35);

    var gy = ys(0), ky = ys(worldOf(1e5));                           /* 大气层：地面到卡门线一条淡蓝的带 */
    if (ky < 1920 && gy > 0) {
      var ag = ctx.createLinearGradient(0, ky, 0, gy);
      ag.addColorStop(0, 'rgba(90,150,220,0)'); ag.addColorStop(1, 'rgba(90,150,220,0.13)');
      ctx.fillStyle = ag; ctx.fillRect(0, Math.max(0, ky), 1080, Math.min(1920, gy) - Math.max(0, ky));
    }
    if (gy < 1920) {                                                 /* 地面 */
      ctx.fillStyle = 'rgba(242,193,78,0.07)'; ctx.fillRect(0, gy, 1080, 1920 - gy);
      K.trace(ctx, [[84, gy], [996, gy]], intro, { color: P.goldLo, w: 2 });
    }

    var axTop = 470, axBot = Math.min(gy, 1440);                     /* 高度尺：每格 ×10 */
    K.trace(ctx, [[250, axBot], [250, axTop]], intro, { color: K.rgba(P.gold, 0.3), w: 1.5 });
    for (i = 1; i <= 12; i++) {
      var dy = ys(i * DEC);
      if (dy < axTop + 10 || dy > 1440) continue;
      var da = intro * sm(seg(dy - axTop, 10, 70));
      ctx.save(); ctx.globalAlpha *= da; ctx.fillStyle = K.rgba(P.gold, 0.5); ctx.fillRect(250, dy - 1, 16, 2); ctx.restore();
      K.txt(ctx, DECADES[i], 238, dy, 22, { align: 'right', color: P.dim, font: K.SANS, w: 500, a: da });
    }

    for (i = 0; i < MARKS.length; i++) {                             /* 沿途的参照物 */
      var M = MARKS[i], mw = worldOf(M.m), y = ys(mw);
      if (y < 430 || y > 1470) continue;
      var a = intro * sm(seg(1470 - y, 0, 90)) * sm(seg(y - 440, 0, 70)), hit = topW >= mw;
      K.trace(ctx, [[300, y], [996, y]], 1, { color: hit ? P.gold : P.goldLo, w: hit ? 2 : 1.5, dash: [8, 9], a: a * (hit ? 0.9 : 0.6) });
      /* 参照物的「顶」贴着它自己的高度线，脚下垫一条短横线当底座 */
      var foot = M.kind === 'person' ? 150 : (M.kind === 'tower' ? 172 : (M.kind === 'mountain' ? 150 : 0));
      if (foot) K.trace(ctx, [[560, y + foot + 2], [M.kind === 'mountain' ? 770 : 700, y + foot + 2]], 1, { color: P.goldLo, w: 2, a: a * 0.8 });
      if (M.kind === 'person') T.person(ctx, 630, y + 147, 150, { a: a });
      else if (M.kind === 'tower') T.tower(ctx, 630, y + 172, 172, { a: a });
      else if (M.kind === 'mountain') T.mountain(ctx, 665, y + 150, 150, { a: a });
      else if (M.kind === 'karman') T.satellite(ctx, 640, y - 76, 96, { a: a });
      else T.moon(ctx, 790, y, 62, { a: a });
      K.txt(ctx, M.name, 996, y - 56, 32, { align: 'right', color: hit ? P.gold : P.cream, w: 700, a: a });
      K.txt(ctx, M.val, 996, y - 20, 23, { align: 'right', color: P.dim, font: K.SANS, w: 500, a: a });
    }

    var ct = ys(topW), cb = Math.min(gy, 1920);                      /* 纸柱 */
    if (cb > ct) {
      ctx.save(); ctx.globalAlpha *= intro;
      var cg = ctx.createLinearGradient(COLX - 15, 0, COLX + 15, 0);
      cg.addColorStop(0, '#B8892B'); cg.addColorStop(0.5, P.goldHi); cg.addColorStop(1, '#B8892B');
      ctx.shadowColor = P.gold; ctx.shadowBlur = 22; ctx.fillStyle = cg;
      ctx.fillRect(COLX - 15, ct, 30, cb - ct);
      ctx.restore();
      K.dot(ctx, COLX, ct, 8, P.goldHi, 28);
    }
    for (i = 1; i <= Math.floor(n + 1e-6); i++) {                    /* 每一折一道刻痕：数得出来 */
      var fy = ys(i * LG2 * DEC);
      if (fy < 450 || fy > 1450) continue;
      var fa = intro * sm(seg(fy - 450, 0, 60)), big = MILE[i];
      ctx.save(); ctx.globalAlpha *= fa; ctx.fillStyle = big ? P.gold : K.rgba(P.gold, 0.5); ctx.fillRect(COLX - 32, fy - 1, 14, 2); ctx.restore();
      K.txt(ctx, String(i), COLX - 40, fy, big ? 30 : 20, { align: 'right', color: big ? P.gold : P.dim, font: K.MONO, w: big ? 700 : 400, a: fa });
    }

    readout(ctx, n, intro);
    if (a16 > 0.45) {
      K.txt(ctx, '44 万公里', COLX + 34, ct - 44, 42, { align: 'left', color: P.gold, w: 800, glow: 16, a: sm(seg(a16, 0.5, 0.85)) });
      K.flash(ctx, 0.5 * (1 - seg(a16, 0.45, 1.05)));
    }
  }

  /* —— E 为什么：加一点 和 翻一倍 并排走 —— */
  function sceneE(ctx, t, E) {
    var a = E.at(17), b = E.at(18);
    var k1 = clamp(a / 0.5, 0, 5), k = b > 0 ? lerp(5, 42, eio(seg(b, 0.15, 2.3))) : k1;
    var N = Math.floor(k + 1e-6), unit = 40 * Math.pow(2, -Math.max(0, k - 5) * 0.42), base = 1330;
    var intro = sm(seg(a, 0, 0.35)), i;
    K.trace(ctx, [[150, base], [930, base]], intro, { color: P.goldLo, w: 2 });

    var lh = Math.max(3, unit * (1 + k)), LX = 300, BW = 124;          /* 左：每次加一张 */
    ctx.save(); ctx.globalAlpha *= intro;
    ctx.fillStyle = P.paper; ctx.fillRect(LX - BW / 2, base - lh, BW, lh);
    if (unit >= 7) { ctx.fillStyle = 'rgba(60,45,22,0.7)'; for (i = 1; i * unit < lh - 1; i++) ctx.fillRect(LX - BW / 2, base - i * unit - 1, BW, 2); }
    ctx.restore();
    K.txt(ctx, (0.1 * (1 + N)).toFixed(1) + ' 毫米', LX, base - lh - 44, 40, { color: P.cream, font: K.MONO, w: 700, a: intro });
    K.txt(ctx, '每次加一张', LX, base + 52, 32, { color: P.cream, w: 600, a: intro });

    var rh = unit * Math.pow(2, k), RX = 740, top = base - rh, off = top < 150;   /* 右：每次翻一倍 */
    ctx.save(); ctx.globalAlpha *= intro;
    var rg = ctx.createLinearGradient(RX - BW / 2, 0, RX + BW / 2, 0);
    rg.addColorStop(0, '#B8892B'); rg.addColorStop(0.5, P.goldHi); rg.addColorStop(1, '#B8892B');
    ctx.shadowColor = P.gold; ctx.shadowBlur = 26; ctx.fillStyle = rg;
    ctx.fillRect(RX - BW / 2, Math.max(-40, top), BW, base - Math.max(-40, top));
    ctx.shadowBlur = 0;
    if (off) {                                                       /* 冲出画面后：向上的流线 */
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (i = 0; i < 9; i++) { var sy = base - ((t * 1100 + i * 170) % 1500); ctx.fillRect(RX - 44 + (i * 37) % 88, sy, 3, 70); }
    }
    ctx.restore();
    var f = fmt(thickMM(N)), vy = clamp(top - 44, 620, base - 60);
    if (!off) K.txt(ctx, f[0] + ' ' + f[1], RX, top - 44, 40, { color: P.gold, font: K.MONO, w: 700, a: intro });
    else {
      var vw = K.txt(ctx, f[1], RX - BW / 2 - 24, vy + 6, 36, { align: 'right', color: P.cream, a: intro });
      K.txt(ctx, f[0], RX - BW / 2 - 34 - vw, vy, 62, { align: 'right', color: P.gold, font: K.MONO, w: 700, a: intro, glow: 14 });
    }
    K.txt(ctx, '每次翻一倍', RX, base + 52, 32, { color: P.gold, w: 700, a: intro });

    var cw = K.measure(ctx, String(N), 80, { font: K.MONO, w: 700 });  /* 中间：第几次 */
    K.txt(ctx, '第', 540 - cw / 2 - 16, 400, 42, { align: 'right', color: P.cream, a: intro });
    K.txt(ctx, String(N), 540, 394, 80, { color: P.gold, font: K.MONO, w: 700, a: intro, glow: 14 });
    K.txt(ctx, '次', 540 + cw / 2 + 16, 400, 42, { align: 'left', color: P.cream, a: intro });

    var end = sm(seg(b, 2.3, 2.6));
    if (end > 0) {
      T.moon(ctx, 930, 560, 36, { a: end });
      K.txt(ctx, '月球在这儿', 930, 626, 24, { color: P.dim, font: K.SANS, w: 500, a: end });
      K.flash(ctx, 0.3 * (1 - seg(b, 2.3, 2.8)));
    }
  }

  /* —— F 回到开头：那张纸 + 42 个格子，问题留给观众 —— */
  function sceneF(ctx, t, E) {
    var a19 = E.at(19), a20 = E.at(20), a21 = E.at(21), i;
    var st = folds(E.u, [[0.3, 0.55], [1.0, 0.55], [1.7, 0.55]]);
    readout(ctx, st[0], 1);
    mat(ctx, 540, 720, 760, 470, 1);
    sheet(ctx, 540, 720, 640, 430, st[0], st[1]);
    K.txt(ctx, '还不到 1 毫米', 540, 996, 30, { color: P.dim, font: K.SANS, w: 500, a: sm(seg(a19, 2.25, 2.6)) * (1 - sm(seg(a20, 0, 0.3))) });

    if (a20 > 0) {
      for (i = 0; i < 42; i++) {
        var x = 121 + (i % 14) * 64.5, y = 1080 + Math.floor(i / 14) * 72;
        var pa = sm(seg(a20, i * 0.022, i * 0.022 + 0.2));
        var cur = (i === 3 && a21 > 0);
        if (cur) {
          var blink = 0.5 + 0.5 * Math.sin(a21 * 7.5);
          ctx.save(); ctx.globalAlpha *= 0.35 + 0.65 * blink;
          K.rr(ctx, x - 26, y - 26, 52, 52, 9); ctx.strokeStyle = P.gold; ctx.lineWidth = 3;
          ctx.shadowColor = P.gold; ctx.shadowBlur = 18; ctx.stroke(); ctx.restore();
          K.txt(ctx, '?', x, y + 2, 30, { color: P.gold, font: K.MONO, w: 700, a: 0.4 + 0.6 * blink });
        } else pip(ctx, x, y, 44, i === 41 ? 3 : (i < 3 ? 1 : 0), pa);
      }
      var la = sm(seg(a20, 0.9, 1.3));
      K.txt(ctx, '第 1 次', 99, 1284, 22, { align: 'left', color: P.dim, font: K.SANS, w: 500, a: la });
      K.txt(ctx, '第 42 次 · 月球', 981, 1284, 22, { align: 'right', color: P.dim, font: K.SANS, w: 500, a: la });
      K.txt(ctx, '你在这儿', 121 + 3 * 64.5, 1018, 24, { color: P.gold, font: K.SANS, w: 600, a: sm(seg(a21, 0.3, 0.7)) });
    }
  }

  /* ================= ③ 音效事件（唯一事实源，check.py --events 导出到 audio/events.json） ================= */
  var SFX = [];
  function sfx(t, name, gain, args, pan) { SFX.push({ t: Math.round(t * 1000) / 1000, name: name, args: args || {}, gain: gain, pan: pan || 0 }); }
  function foldSfx(list, g0) {
    list.forEach(function (f, i) {
      sfx(f[0], 'cloth', 0.07 * g0, { dur: 0.4, flaps: 1 }, -0.15);
      sfx(f[0] + f[1] - 0.04, 'tick', 0.12 * g0, {}, 0.1);
      sfx(f[0] + f[1] - 0.04, 'ping', 0.05 * g0, { freq: 660 * Math.pow(2, i / 6), dur: 0.35 }, 0.2);
    });
  }
  sfx(0.02, 'impact', 0.22, { dur: 2.2, heavy: 0.5 });
  foldSfx([[0.5, 0.8], [1.6, 0.8]], 1);
  sfx(L(1) + 0.14, 'ping', 0.07, { freq: 1320 }, -0.3);
  sfx(L(1) + 1.0, 'ping', 0.07, { freq: 1480 }, 0.3);
  sfx(L(2) + 0.06, 'downer', 0.10, { dur: 0.7 });
  sfx(L(2) + 1.0, 'riser', 0.10, { dur: 1.0 });
  sfx(L(2) + 1.95, 'impact', 0.20, { dur: 1.8, heavy: 0.7 });
  sfx(L(2) + 1.97, 'chime', 0.12, { freq: 880, dur: 2.0 });
  sfx(L(3) + 0.05, 'whoosh', 0.08, { dur: 0.5 });
  foldSfx(FB, 1.1);
  sfx(L(6) + 0.5, 'impact', 0.16, { dur: 1.2, heavy: 0.4 });
  sfx(L(6) + 0.52, 'downer', 0.14, { dur: 1.0 });
  for (var pi = 0; pi < 8; pi++) sfx(L(7) + 0.35 + pi * 0.15, 'tick', 0.09, {}, -0.4 + pi * 0.1);
  sfx(L(7) + 1.42, 'downer', 0.08, { dur: 0.6 });
  sfx(L(8) + 0.2, 'whoosh', 0.09, { dur: 0.7 });
  sfx(L(8) + 0.7, 'cloth', 0.08, { dur: 1.2, flaps: 3 }, 0.2);
  [784, 880, 988, 1175].forEach(function (fq, i) { sfx(L(9) + 1.3 + i * 0.3, 'chime', 0.10, { freq: fq, dur: 1.2 }, -0.2 + i * 0.13); });
  sfx(L(9) + 1.27, 'tick', 0.12, {});
  sfx(L(9) + 2.3, 'impact', 0.14, { dur: 1.4, heavy: 0.4 });
  sfx(L(10) + 0.05, 'riser', 0.08, { dur: 1.4 });
  sfx(L(11) + 1.08, 'ping', 0.10, { freq: 880, dur: 0.6 });
  sfx(L(12) + 0.05, 'riser', 0.07, { dur: 2.0 });
  sfx(L(12) + 2.18, 'chime', 0.11, { freq: 988, dur: 1.4 }, 0.2);
  sfx(L(13) + 1.38, 'chime', 0.11, { freq: 1109, dur: 1.4 }, 0.2);
  sfx(L(14) + 1.28, 'chime', 0.12, { freq: 1319, dur: 1.6 }, 0.2);
  sfx(L(15) + 0.02, 'riser', 0.15, { dur: 2.1 });
  sfx(L(16) + 0.43, 'impact', 0.30, { dur: 2.6, heavy: 1.0 });
  sfx(L(16) + 0.45, 'chime', 0.15, { freq: 1568, dur: 2.4 });
  for (var ki = 1; ki <= 5; ki++) sfx(L(17) + ki * 0.5, 'tick', 0.10, {}, ki % 2 ? -0.3 : 0.3);
  sfx(L(18) + 0.12, 'riser', 0.12, { dur: 2.15 });
  sfx(L(18) + 2.3, 'impact', 0.22, { dur: 2.0, heavy: 0.8 });
  foldSfx([[L(19) + 0.3, 0.55], [L(19) + 1.0, 0.55], [L(19) + 1.7, 0.55]], 0.8);
  sfx(L(20) + 0.1, 'chime', 0.09, { freq: 659, dur: 2.2 });
  sfx(L(21) + 0.3, 'ping', 0.07, { freq: 1319, dur: 0.8 });
  sfx(L(21) + 1.4, 'ping', 0.05, { freq: 1319, dur: 0.8 });

  /* ================= 装配 ================= */
  function sc(id, chapter, a, b, draw, bg) { return { id: id, chapter: chapter, t0: hb(a), t1: hb(b), draw: draw, bg: bg }; }
  g.FILM = {
    series: 'Vibe知识大赏', title: '对折 42 次',
    bpm: BPM, bars: 28, duration: hb(56), fps: 30, seed: 4202,
    prop: '折叠读数 + 计数格（一折一格）',
    lines: LINES, sfx: SFX,
    scenes: [
      sc('A', '01 先猜', 0, 8, sceneA, function (t, E) { return { cold: sm(seg(E.at(2), 0.5, 1.2)) * 0.75 }; }),
      sc('B', '02 一次一次折', 8, 18, sceneB),
      sc('C', '03 最多 8 次？', 18, 25, sceneC, function () { return { halo: 0.4 }; }),
      sc('D', '04 一直折下去', 25, 41, sceneD, function (t) { return { cold: sm(seg(camOf(t), 700, 1250)), halo: 0.42 }; }),
      sc('E', '05 为什么', 41, 47, sceneE, function () { return { halo: 0.4 }; }),
      sc('F', '06 第几次了', 47, 56, sceneF)
    ]
  };
})(window);
