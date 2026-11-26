/* v3/lib/things.js — 「认得出的东西」库
 *
 * 规矩：这里的每个函数画的都是一样外行一眼叫得出名字的东西（人、楼、山、月亮、卷纸……）。
 * 新片需要新东西，就在这里加一个函数，然后跑 `python3 render.py --things` 看无字剪影：
 * 遮住名字叫不出来的，重画，不许用圆圈、方块、光点顶替。
 * 统一签名：fn(ctx, x, y, size, o)，(x, y) 是「脚底中心」或注释里写明的锚点；o.a 透明度。
 */
(function (g) {
  'use strict';
  var K = g.K, P = K.P;

  function begin(ctx, o) { ctx.save(); ctx.globalAlpha *= (o && o.a != null) ? K.clamp(o.a, 0, 1) : 1; }

  /* 站着的人（正面剪影）。锚点：脚底中心；size = 身高 */
  function person(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.cream;
    ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(x, y - 88 * s, 10 * s, 0, Math.PI * 2); ctx.fill();          /* 头 */
    ctx.beginPath();                                                                      /* 躯干 */
    ctx.moveTo(x - 14 * s, y - 74 * s); ctx.lineTo(x + 14 * s, y - 74 * s);
    ctx.lineTo(x + 10 * s, y - 40 * s); ctx.lineTo(x - 10 * s, y - 40 * s); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 7 * s;
    ctx.beginPath();                                                                      /* 手臂 */
    ctx.moveTo(x - 14 * s, y - 71 * s); ctx.lineTo(x - 20 * s, y - 42 * s);
    ctx.moveTo(x + 14 * s, y - 71 * s); ctx.lineTo(x + 20 * s, y - 42 * s); ctx.stroke();
    ctx.lineWidth = 9 * s;
    ctx.beginPath();                                                                      /* 腿 */
    ctx.moveTo(x - 6 * s, y - 42 * s); ctx.lineTo(x - 8 * s, y - 4 * s);
    ctx.moveTo(x + 6 * s, y - 42 * s); ctx.lineTo(x + 8 * s, y - 4 * s); ctx.stroke();
    ctx.restore();
  }

  /* 摩天楼（哈利法塔那种层层收分的尖塔）。锚点：地面中心；size = 高度 */
  function tower(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.gold;
    var steps = [[0, 15], [22, 12], [40, 9.5], [56, 7], [70, 4.6], [82, 2.6], [92, 1.1], [100, 0.3]];
    ctx.beginPath(); ctx.moveTo(x - steps[0][1] * s, y);
    var i;
    for (i = 1; i < steps.length; i++) { ctx.lineTo(x - steps[i - 1][1] * s, y - steps[i][0] * s); ctx.lineTo(x - steps[i][1] * s, y - steps[i][0] * s); }
    for (i = steps.length - 1; i >= 1; i--) { ctx.lineTo(x + steps[i][1] * s, y - steps[i][0] * s); ctx.lineTo(x + steps[i - 1][1] * s, y - steps[i][0] * s); }
    ctx.lineTo(x + steps[0][1] * s, y); ctx.closePath();
    ctx.fillStyle = K.rgba(P.ink, 0.9); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = K.rgba(P.gold, 0.35); ctx.lineWidth = 1;                            /* 楼层线 */
    for (i = 4; i < 70; i += 4) {
      var hw = 15 - i * 0.15;
      ctx.beginPath(); ctx.moveTo(x - hw * s * 0.8, y - i * s); ctx.lineTo(x + hw * s * 0.8, y - i * s); ctx.stroke();
    }
    ctx.restore();
  }

  /* 雪山。锚点：山脚中心；size = 高度，宽约 2.1 倍 */
  function mountain(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.gold;
    var ridge = [[-105, 0], [-70, -34], [-52, -28], [-24, -72], [-10, -62], [0, -100], [14, -74], [26, -80], [52, -40], [70, -48], [105, 0]];
    ctx.beginPath();
    for (var i = 0; i < ridge.length; i++) { var px = x + ridge[i][0] * s, py = y + ridge[i][1] * s; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
    ctx.fillStyle = K.rgba(P.ink, 0.92); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();                                                                      /* 雪顶 */
    ctx.moveTo(x, y - 100 * s); ctx.lineTo(x + 14 * s, y - 74 * s); ctx.lineTo(x + 6 * s, y - 66 * s);
    ctx.lineTo(x - 1 * s, y - 76 * s); ctx.lineTo(x - 8 * s, y - 64 * s); ctx.lineTo(x - 10 * s, y - 62 * s); ctx.lineTo(x - 15 * s, y - 78 * s);
    ctx.closePath(); ctx.fillStyle = P.cream; ctx.fill();
    ctx.restore();
  }

  /* 月亮（带环形山）。锚点：圆心；size = 半径 */
  function moon(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    ctx.save(); ctx.shadowColor = '#FFF6D8'; ctx.shadowBlur = size * 0.9;
    var gr = ctx.createRadialGradient(x - size * 0.35, y - size * 0.35, size * 0.1, x, y, size);
    gr.addColorStop(0, '#FFFBEA'); gr.addColorStop(1, '#D8CDAE');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(120,108,84,0.42)';
    var cr = [[-0.32, -0.18, 0.2], [0.28, 0.1, 0.26], [-0.1, 0.42, 0.15], [0.36, -0.42, 0.11], [-0.5, 0.3, 0.09]];
    for (var i = 0; i < cr.length; i++) { ctx.beginPath(); ctx.arc(x + cr[i][0] * size, y + cr[i][1] * size, cr[i][2] * size, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  /* 地球的一段弧（从高空看地平线）。锚点：弧顶；size = 圆半径 */
  function earth(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var cy = y + size;
    ctx.save(); ctx.shadowColor = '#5FA8E8'; ctx.shadowBlur = 46;
    var gr = ctx.createRadialGradient(x, cy, size * 0.86, x, cy, size);
    gr.addColorStop(0, '#07101C'); gr.addColorStop(0.9, '#12365C'); gr.addColorStop(1, '#3E86C4');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, cy, size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(160,210,255,0.75)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, cy, size, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
    ctx.restore();
  }

  /* 卫生纸卷（躺着，纸头朝前）。锚点：卷筒底部中心；size = 卷筒宽 */
  function roll(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size, h = size * 0.72, ry = size * 0.16;
    ctx.fillStyle = P.paperLo; ctx.fillRect(x - w / 2, y - h, w, h - ry);
    ctx.beginPath(); ctx.ellipse(x, y - ry, w / 2, ry, 0, 0, Math.PI * 2); ctx.fillStyle = P.paperDk; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - h, w / 2, ry, 0, 0, Math.PI * 2); ctx.fillStyle = P.paper; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - h, w * 0.17, ry * 0.34, 0, 0, Math.PI * 2); ctx.fillStyle = '#3A2F1E'; ctx.fill();
    ctx.strokeStyle = 'rgba(60,45,25,0.5)'; ctx.lineWidth = 1.5;
    for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x, y - h, w * (0.17 + i * 0.085), ry * (0.34 + i * 0.17), 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  /* 蹲着的女生背影（马尾）。锚点：脚底中心；size = 蹲姿高度 */
  function girl(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || '#17110A', rim = o.rim || P.goldLo;
    ctx.fillStyle = c; ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();                                                                      /* 身体：蹲坐的水滴形 */
    ctx.moveTo(x - 30 * s, y); ctx.quadraticCurveTo(x - 40 * s, y - 34 * s, x - 22 * s, y - 62 * s);
    ctx.quadraticCurveTo(x, y - 74 * s, x + 22 * s, y - 62 * s);
    ctx.quadraticCurveTo(x + 40 * s, y - 34 * s, x + 30 * s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - 82 * s, 15 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); /* 头 */
    ctx.beginPath();                                                                      /* 马尾 */
    ctx.moveTo(x + 4 * s, y - 92 * s); ctx.quadraticCurveTo(x + 30 * s, y - 92 * s, x + 24 * s, y - 56 * s);
    ctx.quadraticCurveTo(x + 14 * s, y - 68 * s, x + 6 * s, y - 76 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 9 * s; ctx.strokeStyle = c; ctx.lineCap = 'round';                    /* 伸向纸卷的手臂 */
    ctx.beginPath(); ctx.moveTo(x + 22 * s, y - 52 * s); ctx.quadraticCurveTo(x + 44 * s, y - 40 * s, x + 56 * s, y - 20 * s); ctx.stroke();
    ctx.restore();
  }

  /* 一栋小楼（图标）。锚点：地面中心；size = 高 */
  function building(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size * 0.62, c = o.color || P.gold;
    ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.strokeRect(x - w / 2, y - size, w, size);
    ctx.fillStyle = K.rgba(P.gold, 0.55);
    for (var r = 0; r < 3; r++) for (var q = 0; q < 2; q++) ctx.fillRect(x - w * 0.3 + q * w * 0.36, y - size * 0.86 + r * size * 0.27, w * 0.22, size * 0.15);
    ctx.restore();
  }

  /* 卫星。锚点：中心；size = 翼展 */
  function satellite(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var c = o.color || P.blue, s = size / 100;
    ctx.translate(x, y); ctx.rotate(-0.35);
    ctx.fillStyle = K.rgba(P.blue, 0.5); ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.fillRect(-50 * s, -9 * s, 32 * s, 18 * s); ctx.strokeRect(-50 * s, -9 * s, 32 * s, 18 * s);
    ctx.fillRect(18 * s, -9 * s, 32 * s, 18 * s); ctx.strokeRect(18 * s, -9 * s, 32 * s, 18 * s);
    ctx.fillStyle = P.cream; ctx.fillRect(-12 * s, -12 * s, 24 * s, 24 * s);
    ctx.beginPath(); ctx.moveTo(-18 * s, 0); ctx.lineTo(18 * s, 0); ctx.stroke();
    ctx.restore();
  }


  /* ---------- 本片新增：牛 / 书 / 皮 / 笔 / 压机 / 价签 / 手机 ---------- */

  /* 一头牛（侧面剪影，头朝左）。锚点：脚底中心；size = 站立高度 */
  function cow(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var c = o.color || P.cream, s = size / 100;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var fill = o.fill || c;
    ctx.beginPath(); ctx.ellipse(0, -48, 42, 24, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, -64); ctx.quadraticCurveTo(-46, -76, -58, -78);
    ctx.lineTo(-66, -70); ctx.quadraticCurveTo(-60, -56, -46, -52);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-70, -75, 13, 8.5, -0.32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-72, -85); ctx.quadraticCurveTo(-80, -91, -76, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-62, -83); ctx.quadraticCurveTo(-55, -91, -50, -87); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-84, -73, 5.5, 3.4, 0.2, 0, Math.PI * 2); ctx.fillStyle = K.rgba(P.ink, 0.55); ctx.fill();
    ctx.lineWidth = 5.5; ctx.strokeStyle = fill;
    var legs = [[-26, -30], [-11, -30], [15, -30], [29, -30]];
    for (var i = 0; i < legs.length; i++) {
      ctx.beginPath(); ctx.moveTo(legs[i][0], legs[i][1]); ctx.lineTo(legs[i][0], -1); ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(42, -54); ctx.quadraticCurveTo(54, -40, 49, -14); ctx.stroke();
    ctx.restore();
  }

  /* 摊开的书（两页 + 书脊 + 文字行）。锚点：中心；size = 展开宽度 */
  function openBook(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size, h = size * 0.66, side, i;
    ctx.save(); ctx.translate(x, y);
    for (side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.20);
      ctx.bezierCurveTo(side * w * 0.16, -h * 0.32, side * w * 0.34, -h * 0.32, side * w * 0.5, -h * 0.22);
      ctx.lineTo(side * w * 0.5, h * 0.34);
      ctx.bezierCurveTo(side * w * 0.34, h * 0.24, side * w * 0.16, h * 0.24, 0, h * 0.32);
      ctx.closePath();
      var g = ctx.createLinearGradient(0, -h * 0.32, 0, h * 0.34);
      g.addColorStop(0, o.page || P.paper); g.addColorStop(1, o.pageLo || P.paperLo);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = K.rgba(P.paperDk, 0.85); ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = K.rgba(P.ink, 0.32); ctx.lineWidth = 1.3;
      for (i = 0; i < 9; i++) {
        var ly = -h * 0.155 + i * h * 0.052;
        ctx.beginPath(); ctx.moveTo(side * w * 0.055, ly); ctx.lineTo(side * w * 0.44, ly); ctx.stroke();
      }
    }
    ctx.fillStyle = K.rgba(P.paperDk, 0.9); ctx.fillRect(-w * 0.012, -h * 0.2, w * 0.024, h * 0.53);
    ctx.restore();
  }

  /* 一本合着的厚书（立着）。锚点：底边中心；size = 高度 */
  function volume(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.gold;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-22, 0); ctx.lineTo(-22, -96); ctx.lineTo(22, -100); ctx.lineTo(22, 0); ctx.closePath();
    var g = ctx.createLinearGradient(-22, 0, 22, 0);
    g.addColorStop(0, K.rgba(P.paperLo, 0.95)); g.addColorStop(0.5, K.rgba(P.paper, 0.98)); g.addColorStop(1, K.rgba(P.paperDk, 0.95));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.8); ctx.lineWidth = 1;
    for (var i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(22, -i * 16); ctx.lineTo(24.5, -i * 16); ctx.stroke(); }
    ctx.fillStyle = K.rgba(c, 0.5); ctx.fillRect(-16, -74, 32, 3); ctx.fillRect(-16, -64, 22, 2);
    ctx.restore();
  }

  /* 绷在木框上晾着的皮（一角卷起）。锚点：中心；size = 框宽 */
  function hideFrame(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size, h = size * 0.82;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = K.rgba(P.paperDk, 0.95); ctx.lineWidth = Math.max(5, size * 0.032); ctx.lineJoin = 'round';
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.40);
    ctx.quadraticCurveTo(-w * 0.5, 0, -w * 0.40, h * 0.40);
    ctx.quadraticCurveTo(0, h * 0.48, w * 0.41, h * 0.38);
    ctx.quadraticCurveTo(w * 0.50, 0, w * 0.40, -h * 0.38);
    ctx.quadraticCurveTo(0, -h * 0.46, -w * 0.42, -h * 0.40);
    ctx.closePath();
    var g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, o.page || P.paper); g.addColorStop(0.55, o.pageLo || P.paperLo); g.addColorStop(1, P.paperDk);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = K.rgba(P.ink, 0.16); ctx.lineWidth = 1.2;
    for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-w * 0.10 + i * w * 0.02, -h * 0.34); ctx.bezierCurveTo(w * 0.12, -h * 0.05, -w * 0.12, h * 0.08, w * 0.10 + i * w * 0.02, h * 0.34); ctx.stroke(); }
    ctx.restore();
  }

  /* 一张裁好的皮（数数用的小片）。锚点：中心；size = 宽 */
  function hideSkin(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size, h = size * 1.18;
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-w * 0.30, -h * 0.50);
    ctx.quadraticCurveTo(w * 0.10, -h * 0.58, w * 0.34, -h * 0.40);
    ctx.quadraticCurveTo(w * 0.46, 0, w * 0.32, h * 0.44);
    ctx.quadraticCurveTo(-w * 0.06, h * 0.56, -w * 0.34, h * 0.42);
    ctx.quadraticCurveTo(-w * 0.46, 0, -w * 0.30, -h * 0.50);
    ctx.closePath();
    var g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, P.paper); g.addColorStop(1, P.paperLo);
    ctx.fillStyle = o.flat ? P.paper : g; ctx.fill();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.95); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }

  /* 羽毛笔。锚点：笔尖；size = 笔长；o.rot 弧度 */
  function quill(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot == null ? -0.55 : o.rot);
    var L = size;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-L * 0.06, -L * 0.16);
    ctx.quadraticCurveTo(-L * 0.42, -L * 0.46, -L * 0.10, -L * 1.0);
    ctx.quadraticCurveTo(L * 0.06, -L * 0.62, L * 0.02, -L * 0.30);
    ctx.closePath();
    ctx.fillStyle = K.rgba(o.color || P.cream, 0.92); ctx.fill();
    ctx.strokeStyle = K.rgba(P.cream, 0.5); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = K.rgba(P.ink, 0.6); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.05, -L * 0.18); ctx.stroke();
    ctx.restore();
  }

  /* 木制螺旋压机（两根立柱 + 顶梁 + 螺杆 + 压板 + 台面）。锚点：台面中心；size = 高度 */
  function press(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.gold;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = K.rgba(P.paperLo, 0.9); ctx.fillStyle = K.rgba(P.paperLo, 0.16); ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.rect(-52, -8, 104, 12); ctx.fill(); ctx.stroke();              /* 台面 */
    ctx.beginPath(); ctx.moveTo(-44, -8); ctx.lineTo(-44, -92); ctx.moveTo(44, -8); ctx.lineTo(44, -92); ctx.stroke(); /* 立柱 */
    ctx.beginPath(); ctx.rect(-58, -104, 116, 14); ctx.fill(); ctx.stroke();            /* 顶梁 */
    ctx.beginPath(); ctx.moveTo(-14, -104); ctx.lineTo(-14, -78); ctx.moveTo(14, -104); ctx.lineTo(14, -78); ctx.stroke(); /* 螺杆 */
    ctx.beginPath(); ctx.ellipse(0, -78, 26, 8, 0, 0, Math.PI * 2); ctx.fillStyle = K.rgba(c, 0.5); ctx.fill(); ctx.stroke(); /* 压板 */
    ctx.beginPath(); ctx.arc(0, -92, 15, 0, Math.PI * 2); ctx.stroke();                  /* 手轮 */
    ctx.beginPath(); ctx.moveTo(-15, -92); ctx.lineTo(15, -92); ctx.moveTo(0, -107); ctx.lineTo(0, -77); ctx.stroke();
    ctx.fillStyle = K.rgba(P.paper, 0.9); ctx.fillRect(-20, -20, 40, 10);                /* 台面上的纸 */
    ctx.restore();
  }

  /* 价签。锚点：上沿中心；size = 高度；o.w 宽 */
  function tag(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = o.w || size * 0.86;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = K.rgba(o.color || P.gold, 0.8); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, h * 0.14); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, h * 0.14); ctx.lineTo(w / 2, h * 0.22); ctx.lineTo(w / 2, h); ctx.lineTo(-w / 2, h); ctx.lineTo(-w / 2, h * 0.22); ctx.closePath();
    var g = ctx.createLinearGradient(0, h * 0.14, 0, h);
    g.addColorStop(0, K.rgba(o.fill || P.ink, 0.9)); g.addColorStop(1, K.rgba(o.fill || P.ink, 0.7));
    ctx.fillStyle = g; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /* 手机（亮屏）。锚点：中心；size = 高度；o.screen 屏幕亮度 0..1，o.glow 背光 */
  function phone(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = size * 0.49;
    ctx.save(); ctx.translate(x, y);
    if (o.glow) {
      var gl = ctx.createRadialGradient(0, 0, w * 0.2, 0, 0, h * 0.75);
      gl.addColorStop(0, K.rgba(P.gold, 0.30 * o.glow)); gl.addColorStop(0.5, K.rgba(P.mag, 0.16 * o.glow)); gl.addColorStop(1, K.rgba(P.mag, 0));
      ctx.fillStyle = gl; ctx.fillRect(-w * 1.6, -h * 0.8, w * 3.2, h * 1.6);
    }
    K.rr(ctx, -w / 2, -h / 2, w, h, h * 0.09);
    var g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, K.rgba(P.ink, 0.98)); g.addColorStop(1, '#0A050C');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = K.rgba(P.gold, 0.85); ctx.lineWidth = 3; ctx.shadowColor = K.rgba(P.gold, 0.7); ctx.shadowBlur = 26; ctx.stroke();
    ctx.shadowBlur = 0;
    var sc = o.screen == null ? 0.16 : o.screen;
    K.rr(ctx, -w / 2 + w * 0.07, -h / 2 + h * 0.06, w * 0.86, h * 0.88, h * 0.05);
    var sg = ctx.createLinearGradient(0, -h * 0.44, 0, h * 0.44);
    sg.addColorStop(0, K.rgba(P.cream, sc * 0.5)); sg.addColorStop(0.35, K.rgba(P.cream, sc)); sg.addColorStop(1, K.rgba(P.gold, sc * 0.55));
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = K.rgba(P.cream, 0.45); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.10, -h * 0.44); ctx.lineTo(w * 0.10, -h * 0.44); ctx.strokeStyle = K.rgba(P.cream, 0.35); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  g.THINGS = {
    person: person, tower: tower, mountain: mountain, moon: moon, earth: earth,
    roll: roll, girl: girl, building: building, satellite: satellite,
    cow: cow, openBook: openBook, volume: volume, hideFrame: hideFrame, hideSkin: hideSkin,
    quill: quill, press: press, tag: tag, phone: phone
  };
})(window);
