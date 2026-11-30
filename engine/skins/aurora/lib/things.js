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

  /* 一头牛（侧面，头朝左）。锚点：蹄线；size = 肩高 */
  function cow(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, flat = o.flat;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var bodyG, legG;
    if (flat) { bodyG = legG = o.color || P.cream; }
    else {
      bodyG = ctx.createLinearGradient(0, -72, 0, -28);
      bodyG.addColorStop(0, K.rgba(P.cream, 0.99)); bodyG.addColorStop(0.55, K.rgba(P.cream, 0.94)); bodyG.addColorStop(1, K.rgba(P.paperLo, 0.98));
      legG = ctx.createLinearGradient(0, -30, 0, 0);
      legG.addColorStop(0, K.rgba(P.paperLo, 0.99)); legG.addColorStop(1, K.rgba(P.paperDk, 0.99));
    }
    /* 腿：细长，四段，前两条略短 */
    var legs = [[-26, 4.6], [-14, 4.2], [22, 4.6], [33, 4.2]];
    for (var i = 0; i < legs.length; i++) {
      var L = legs[i];
      ctx.fillStyle = legG;
      ctx.beginPath();
      ctx.moveTo(L[0] - L[1], -30); ctx.lineTo(L[0] + L[1], -30);
      ctx.lineTo(L[0] + L[1] * 0.42, -3); ctx.lineTo(L[0] - L[1] * 0.42, -3);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(L[0] - L[1] * 0.50, -4, L[1] * 1.0, 4);
    }
    /* 躯干：长、平，肩略高于臀 */
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.moveTo(-32, -52);
    ctx.bezierCurveTo(-30, -66, -14, -70, 4, -69);
    ctx.bezierCurveTo(22, -68, 38, -62, 41, -50);
    ctx.bezierCurveTo(43, -38, 38, -28, 26, -27);
    ctx.lineTo(-16, -27);
    ctx.bezierCurveTo(-28, -29, -34, -38, -32, -50);
    ctx.closePath(); ctx.fill();
    /* 颈 + 头 */
    ctx.beginPath();
    ctx.moveTo(-26, -64);
    ctx.bezierCurveTo(-36, -70, -46, -72, -54, -70);
    ctx.lineTo(-68, -65);
    ctx.bezierCurveTo(-71, -64, -71, -58, -66, -57);
    ctx.bezierCurveTo(-58, -55, -50, -52, -42, -48);
    ctx.bezierCurveTo(-36, -47, -28, -48, -24, -54);
    ctx.closePath(); ctx.fill();
    /* 耳 + 角 */
    ctx.beginPath(); ctx.moveTo(-50, -72); ctx.quadraticCurveTo(-55, -79, -45, -78); ctx.closePath(); ctx.fill();
    if (!flat) {
      ctx.strokeStyle = K.rgba(P.gold, 0.95); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-52, -74); ctx.quadraticCurveTo(-57, -80, -50, -84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-58, -72); ctx.quadraticCurveTo(-64, -77, -61, -81); ctx.stroke();
      ctx.fillStyle = K.rgba(P.ink, 0.55);
      ctx.beginPath(); ctx.ellipse(-58, -65, 1.7, 1.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = K.rgba(P.paperDk, 0.95);
      ctx.beginPath(); ctx.ellipse(-68, -61, 2.8, 1.8, 0.3, 0, Math.PI * 2); ctx.fill();
      /* 乳房 */
      ctx.fillStyle = K.rgba(P.paperLo, 0.9);
      ctx.beginPath(); ctx.ellipse(18, -33, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      /* 背脊光 */
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-20, -66); ctx.bezierCurveTo(-4, -71, 16, -70, 30, -64); ctx.stroke();
      /* 尾 */
      ctx.strokeStyle = legG; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(40, -56); ctx.quadraticCurveTo(48, -44, 44, -22); ctx.stroke();
      ctx.beginPath(); ctx.arc(44, -19, 3, 0, Math.PI * 2); ctx.fillStyle = legG; ctx.fill();
    }
    ctx.restore();
    ctx.restore(); 
  }

  /* 摊开的书（两页 + 书脊 + 文字行）。锚点：中心；size = 展开宽度 */
  function openBook(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size, h = size * 0.66, side, i;
    ctx.translate(x, y);
    for (side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.20);
      ctx.bezierCurveTo(side * w * 0.16, -h * 0.32, side * w * 0.34, -h * 0.32, side * w * 0.5, -h * 0.22);
      ctx.lineTo(side * w * 0.5, h * 0.34);
      ctx.bezierCurveTo(side * w * 0.34, h * 0.24, side * w * 0.16, h * 0.24, 0, h * 0.32);
      ctx.closePath();
      var g = ctx.createLinearGradient(0, -h * 0.32, 0, h * 0.34);
      g.addColorStop(0, o.page || '#EFE4CB'); g.addColorStop(0.62, o.page || '#E8DABE'); g.addColorStop(1, o.pageLo || '#C9B694');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = K.rgba(P.paperDk, 0.85); ctx.lineWidth = 1.6; ctx.stroke();
      /* 页边厚度 */
      ctx.strokeStyle = K.rgba(P.paperDk, 0.55); ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(side * w * 0.5, -h * 0.22); ctx.lineTo(side * w * 0.5, h * 0.34);
      ctx.stroke();
      ctx.strokeStyle = K.rgba(P.ink, 0.30); ctx.lineWidth = 1.3;
      for (i = 0; i < 9; i++) {
        var ly = -h * 0.155 + i * h * 0.052;
        ctx.beginPath(); ctx.moveTo(side * w * 0.055, ly); ctx.lineTo(side * w * 0.44, ly); ctx.stroke();
      }
    }
    var gut = ctx.createLinearGradient(-w * 0.05, 0, w * 0.05, 0);
    gut.addColorStop(0, K.rgba(P.ink, 0)); gut.addColorStop(0.5, K.rgba(P.ink, 0.35)); gut.addColorStop(1, K.rgba(P.ink, 0));
    ctx.fillStyle = gut; ctx.fillRect(-w * 0.05, -h * 0.22, w * 0.10, h * 0.55);
    ctx.fillStyle = K.rgba(P.paperDk, 0.95); ctx.fillRect(-w * 0.010, -h * 0.22, w * 0.020, h * 0.55);
    ctx.restore();
  }

  /* 一本合着的厚书（立着）。锚点：底边中心；size = 高度 */
  function volume(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.gold;
    ctx.translate(x, y); ctx.scale(s, s);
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
    ctx.translate(x, y);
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
    ctx.translate(x, y);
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
    ctx.translate(x, y); ctx.rotate(o.rot == null ? -0.55 : o.rot);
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

  /* 木制螺旋压机（实心）。锚点：台面中心；size = 高度；o.platen 0..1 压板下压量 */
  function press(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = size * 0.86, wood, dark, metal;
    ctx.save(); ctx.translate(x, y);
    wood = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
    wood.addColorStop(0, '#8A6440'); wood.addColorStop(0.35, '#6B4A2F'); wood.addColorStop(1, '#3A2618');
    dark = ctx.createLinearGradient(0, -h * 0.2, 0, 0);
    dark.addColorStop(0, '#4A3220'); dark.addColorStop(1, '#241610');
    metal = ctx.createLinearGradient(-w * 0.1, 0, w * 0.1, 0);
    metal.addColorStop(0, P.paperLo); metal.addColorStop(0.5, P.paper); metal.addColorStop(1, P.paperDk);
    /* 台面 + 底座 */
    ctx.fillStyle = dark; K.rr(ctx, -w * 0.46, -h * 0.11, w * 0.92, h * 0.06, 4); ctx.fill();
    ctx.fillStyle = wood; K.rr(ctx, -w * 0.42, -h * 0.06, w * 0.84, h * 0.06, 3); ctx.fill();
    /* 两根立柱 */
    ctx.fillStyle = wood; K.rr(ctx, -w * 0.36, -h * 0.88, w * 0.085, h * 0.79, 3); ctx.fill();
    K.rr(ctx, w * 0.275, -h * 0.88, w * 0.085, h * 0.79, 3); ctx.fill();
    /* 顶梁 */
    ctx.fillStyle = wood; K.rr(ctx, -w * 0.44, -h * 0.95, w * 0.88, h * 0.075, 4); ctx.fill();
    ctx.strokeStyle = K.rgba(P.gold, 0.35); ctx.lineWidth = 1.5;
    K.rr(ctx, -w * 0.44, -h * 0.95, w * 0.88, h * 0.075, 4); ctx.stroke();
    /* 螺杆 + 手轮 */
    ctx.fillStyle = metal; K.rr(ctx, -w * 0.03, -h * 0.92, w * 0.06, h * 0.34, 3); ctx.fill();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 2;
    for (var i = 0; i < 6; i++) {
      var yy = -h * 0.90 + i * h * 0.055;
      ctx.beginPath(); ctx.moveTo(-w * 0.03, yy); ctx.lineTo(w * 0.03, yy); ctx.stroke();
    }
    ctx.strokeStyle = metal; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -h * 0.96, w * 0.11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.11, -h * 0.96); ctx.lineTo(w * 0.11, -h * 0.96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h * 1.07); ctx.lineTo(0, -h * 0.85); ctx.stroke();
    /* 压板（随 o.platen 下压） */
    var pl = (o.platen == null ? 0 : o.platen);
    var py = -h * 0.60 + pl * h * 0.40;
    ctx.fillStyle = dark; K.rr(ctx, -w * 0.22, py, w * 0.44, h * 0.07, 3); ctx.fill();
    ctx.strokeStyle = K.rgba(P.gold, 0.45); ctx.lineWidth = 1.5;
    K.rr(ctx, -w * 0.22, py, w * 0.44, h * 0.07, 3); ctx.stroke();
    /* 台面上的纸 */
    ctx.fillStyle = K.rgba(P.paper, 0.96); ctx.fillRect(-w * 0.20, -h * 0.125, w * 0.40, h * 0.018);
    ctx.restore();
    ctx.restore(); 
  }

  /* 价签。锚点：上沿中心；size = 高度；o.w 宽 */
  function tag(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = o.w || size * 0.86;
    ctx.translate(x, y);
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
    ctx.translate(x, y);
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

  /* 手抄书叶。锚点：底边中心；size = 高 */
  function manuscript(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size * 0.72;
    ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -size);
    ctx.lineTo(w / 2 - size * 0.08, -size); ctx.lineTo(w / 2, -size + size * 0.08);
    ctx.lineTo(w / 2, 0); ctx.closePath();
    var g = ctx.createLinearGradient(-w / 2, -size, w / 2, 0);
    g.addColorStop(0, o.page || P.paper); g.addColorStop(1, o.pageLo || P.paperLo);
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 1.8; ctx.stroke();
    var lit = o.lit == null ? 1 : K.clamp(o.lit, 0, 1);
    ctx.fillStyle = K.rgba(P.gold, 0.26 * lit); ctx.fillRect(-w * 0.36, -size * 0.86, w * 0.22, size * 0.18);
    ctx.strokeStyle = K.rgba(P.mag, 0.8 * lit); ctx.lineWidth = 1.6; ctx.strokeRect(-w * 0.36, -size * 0.86, w * 0.22, size * 0.18);
    ctx.fillStyle = K.rgba(P.red, 0.85 * lit); ctx.font = '700 ' + size * 0.15 + 'px Georgia';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('A', -w * 0.25, -size * 0.77);
    ctx.strokeStyle = K.rgba(P.ink, 0.34); ctx.lineWidth = Math.max(1, size * 0.004);
    for (var i = 0; i < 11; i++) {
      var yy = -size * 0.60 + i * size * 0.049;
      var x1 = -w * 0.36, x2 = w * 0.36 - (i % 4 === 3 ? w * 0.15 : 0);
      ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke();
    }
    ctx.restore();
  }

  /* 画笔。锚点：笔尖；size = 长；o.rot 弧度 */
  function brush(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    ctx.translate(x, y); ctx.rotate(o.rot == null ? -0.35 : o.rot);
    ctx.fillStyle = '#B9834E';
    ctx.beginPath(); ctx.moveTo(-size * 0.035, -size * 0.30); ctx.lineTo(size * 0.035, -size * 0.30);
    ctx.lineTo(size * 0.022, -size * 0.88); ctx.quadraticCurveTo(0, -size, -size * 0.022, -size * 0.88); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#C9D0D6'; ctx.fillRect(-size * 0.055, -size * 0.38, size * 0.11, size * 0.17);
    ctx.strokeStyle = K.rgba(P.cream, 0.55); ctx.lineWidth = 1; ctx.strokeRect(-size * 0.055, -size * 0.38, size * 0.11, size * 0.17);
    ctx.fillStyle = o.color || P.mag;
    ctx.beginPath(); ctx.moveTo(-size * 0.045, -size * 0.21); ctx.quadraticCurveTo(-size * 0.07, -size * 0.08, 0, 0);
    ctx.quadraticCurveTo(size * 0.07, -size * 0.08, size * 0.045, -size * 0.21); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* 画家调色盘。锚点：底边中心；size = 宽 */
  function palette(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100;
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-45, 5);
    ctx.bezierCurveTo(-58, -18, -42, -42, -17, -43);
    ctx.bezierCurveTo(3, -44, 10, -31, 25, -32);
    ctx.bezierCurveTo(52, -34, 58, -8, 42, 7);
    ctx.quadraticCurveTo(5, 27, -45, 5); ctx.closePath();
    ctx.fillStyle = o.color || P.paperLo; ctx.fill(); ctx.strokeStyle = K.rgba(P.paperDk, 0.95); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-23, -9, 8, 6, -0.4, 0, Math.PI * 2); ctx.fillStyle = P.bg; ctx.fill();
    var dots = [[2, -18, P.red], [22, -15, P.gold], [34, 1, P.mag], [13, 1, P.vio], [-4, 3, P.blue]];
    for (var i = 0; i < dots.length; i++) { ctx.beginPath(); ctx.arc(dots[i][0], dots[i][1], 5.5, 0, Math.PI * 2); ctx.fillStyle = dots[i][2]; ctx.fill(); }
    ctx.restore();
  }

  /* 读书架。锚点：地面中心；size = 高 */
  function lectern(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var s = size / 100, c = o.color || P.paperLo;
    ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = c; ctx.fillStyle = K.rgba(c, 0.24); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-55, -62); ctx.lineTo(55, -78); ctx.lineTo(48, -47); ctx.lineTo(-48, -31); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(-50, 0); ctx.moveTo(34, -54); ctx.lineTo(50, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-42, -12); ctx.lineTo(42, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(62, 0); ctx.stroke();
    ctx.fillStyle = o.page || P.paper; ctx.strokeStyle = K.rgba(P.paperDk, 0.95); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-38, -65); ctx.lineTo(40, -78); ctx.lineTo(35, -52); ctx.lineTo(-33, -39); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = K.rgba(P.ink, 0.35); ctx.lineWidth = 1;
    for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-27, -60 + i * 4); ctx.lineTo(29, -70 + i * 4); ctx.stroke(); }
    ctx.restore();
  }

  /* 台历。锚点：底边中心；size = 高；o.value 显示数字 */
  function calendar(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size * 0.92;
    ctx.translate(x, y);
    ctx.fillStyle = K.rgba(P.paperLo, 0.75); ctx.fillRect(-w / 2 + 8, -size * 0.68, w, size * 0.68);
    K.rr(ctx, -w / 2, -size * 0.76, w, size * 0.76, size * 0.04);
    ctx.fillStyle = o.page || P.paper; ctx.fill(); ctx.strokeStyle = K.rgba(P.paperDk, 0.95); ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = K.rgba(P.ink, 0.7); ctx.lineWidth = Math.max(2, size * 0.018);
    ctx.beginPath(); ctx.moveTo(-w / 2, -size * 0.59); ctx.lineTo(w / 2, -size * 0.59); ctx.stroke();
    for (var i = 0; i < 3; i++) {
      var xx = -w * 0.28 + i * w * 0.28;
      ctx.beginPath(); ctx.arc(xx, -size * 0.76, size * 0.045, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = P.ink; ctx.font = '700 ' + size * 0.30 + 'px ' + K.SANS;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(o.value == null ? 30 : o.value), 0, -size * 0.34);
    ctx.font = '600 ' + size * 0.075 + 'px ' + K.SANS; ctx.fillStyle = K.rgba(P.ink, 0.55); ctx.fillText('YEARS', 0, -size * 0.13);
    ctx.restore();
  }


  /* ---------- 编排版新增：立体书 / 书叶 / 手与笔 / 调色盘 / 读书架 ---------- */

  /* 立着的厚书（封面朝前，右侧露书页）。锚点：底部中心；size = 高度 */
  function book3d(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = size * 0.70, th = size * 0.048;
    ctx.save(); ctx.translate(x, y);
    /* 页块 */
    var pg = ctx.createLinearGradient(-w / 2, 0, w / 2 + th, 0);
    pg.addColorStop(0, P.paper); pg.addColorStop(0.68, P.paperLo); pg.addColorStop(1, P.paperDk);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + th * 0.6, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(w / 2 + th, -h + th * 1.2);
    ctx.lineTo(w / 2 + th, th); ctx.lineTo(w / 2, 0); ctx.lineTo(-w / 2 + th * 0.6, 0);
    ctx.closePath(); ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.55); ctx.lineWidth = 1;
    for (var i = 1; i < 18; i++) {
      var yy = -h + h * i / 18;
      ctx.beginPath(); ctx.moveTo(w / 2 - 1, yy); ctx.lineTo(w / 2 + th - 1, yy + th * 1.2 * (i / 18)); ctx.stroke();
    }
    /* 封面 */
    var cg = ctx.createLinearGradient(-w / 2, -h, w / 2, 0);
    cg.addColorStop(0, o.c1 || '#6B3A50'); cg.addColorStop(0.42, o.c2 || '#432232'); cg.addColorStop(1, o.c3 || '#241220');
    K.rr(ctx, -w / 2, -h, w, h, 7); ctx.fillStyle = cg; ctx.fill();
    /* 书脊（左侧一条，带金箍） */
    var sp = ctx.createLinearGradient(-w / 2, 0, -w / 2 + w * 0.13, 0);
    sp.addColorStop(0, 'rgba(0,0,0,0.45)'); sp.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sp; ctx.fillRect(-w / 2, -h, w * 0.13, h);
    ctx.fillStyle = K.rgba(P.gold, 0.55);
    for (var b = 0; b < 3; b++) ctx.fillRect(-w * 0.485, -h * (0.86 - b * 0.06), w * 0.035, 4);
    /* 封面金框 + 中央饰 */
    ctx.strokeStyle = K.rgba(P.gold, 0.42); ctx.lineWidth = 2;
    K.rr(ctx, -w / 2 + w * 0.10, -h + h * 0.08, w * 0.74, h * 0.84, 3); ctx.stroke();
    ctx.fillStyle = K.rgba(P.gold, 0.30);
    ctx.beginPath(); ctx.arc(-w * 0.04, -h * 0.54, w * 0.075, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = K.rgba(P.gold, 0.22); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-w * 0.22, -h * 0.36); ctx.lineTo(w * 0.14, -h * 0.36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.22, -h * 0.31); ctx.lineTo(w * 0.04, -h * 0.31); ctx.stroke();
    /* 书名 */
    ctx.save();
    ctx.fillStyle = K.rgba(P.gold, 0.55);
    ctx.font = '600 ' + Math.round(w * 0.062) + 'px ' + K.SANS;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = (w * 0.012).toFixed(1) + 'px';
    ctx.fillText('BIBLIA', -w * 0.04, -h * 0.42);
    ctx.fillStyle = K.rgba(P.gold, 0.30);
    ctx.font = '500 ' + Math.round(w * 0.030) + 'px ' + K.SANS;
    ctx.fillText('LATINA', -w * 0.04, -h * 0.375);
    ctx.restore();
    /* 顶边高光 */
    ctx.strokeStyle = K.rgba('#FFFFFF', 0.35); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-w / 2 + 4, -h + 3); ctx.lineTo(w / 2 - 4, -h + 3); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /* 一张书叶（羊皮纸，右上角卷起）。锚点：中心；size = 高度 */
  function leaf(ctx, x, y, size, rot, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = size * 0.72, c = w * 0.16;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2 - c, -h / 2);
    ctx.lineTo(w / 2, -h / 2 + c); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    var g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, o.page || P.paper); g.addColorStop(1, o.pageLo || P.paperLo);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 1.6; ctx.stroke();
    if (o.lines !== false) {
      ctx.strokeStyle = K.rgba(P.ink, 0.30); ctx.lineWidth = 1.4;
      var n = o.rows || 7;
      for (var i = 0; i < n; i++) {
        var yy = -h * 0.30 + i * h * 0.095;
        ctx.beginPath(); ctx.moveTo(-w * 0.34, yy); ctx.lineTo(w * (i === n - 1 ? 0.02 : 0.34), yy); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  /* 一只手拿着细笔（剪影）。锚点：笔尖；size = 手臂长度。
   * 局部坐标：笔从笔尖 (0,0) 指向右上方（+0.42L, -0.42L）；rot=0 时手臂朝右上。 */
  function handBrush(ctx, x, y, size, rot, o) {
    o = o || {}; begin(ctx, o);
    var L = size, c = o.color || P.cream;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    /* 笔杆 */
    ctx.strokeStyle = K.rgba(P.paperLo, 0.98); ctx.lineWidth = L * 0.030; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * 0.40, -L * 0.40); ctx.stroke();
    /* 笔尖 */
    ctx.fillStyle = K.rgba(P.gold, 0.98);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * 0.055, -L * 0.020); ctx.lineTo(L * 0.018, -L * 0.070); ctx.closePath(); ctx.fill();
    /* 前臂（袖子楔形，向画面外延伸） */
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(L * 0.40, -L * 0.42);
    ctx.bezierCurveTo(L * 0.66, -L * 0.50, L * 0.96, -L * 0.60, L * 1.18, -L * 0.72);
    ctx.lineTo(L * 1.24, -L * 0.50);
    ctx.bezierCurveTo(L * 0.98, -L * 0.38, L * 0.68, -L * 0.30, L * 0.44, -L * 0.28);
    ctx.closePath(); ctx.fill();
    /* 袖口 */
    ctx.strokeStyle = K.rgba(P.gold, 0.6); ctx.lineWidth = L * 0.018;
    ctx.beginPath(); ctx.moveTo(L * 0.60, -L * 0.48); ctx.lineTo(L * 0.63, -L * 0.31); ctx.stroke();
    /* 手掌（沿笔杆握住） */
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(L * 0.40, -L * 0.40, L * 0.105, L * 0.075, -0.78, 0, Math.PI * 2);
    ctx.fill();
    /* 拇指 */
    ctx.lineWidth = L * 0.042; ctx.strokeStyle = c;
    ctx.beginPath(); ctx.moveTo(L * 0.37, -L * 0.35); ctx.quadraticCurveTo(L * 0.30, -L * 0.44, L * 0.295, -L * 0.50); ctx.stroke();
    /* 食指 */
    ctx.lineWidth = L * 0.034;
    ctx.beginPath(); ctx.moveTo(L * 0.44, -L * 0.45); ctx.quadraticCurveTo(L * 0.37, -L * 0.53, L * 0.35, -L * 0.57); ctx.stroke();
    ctx.restore();
    ctx.restore(); 
  }

  /* 调色盘。锚点：中心；size = 宽 */
  function paletteDish(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var w = size, h = size * 0.62;
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = K.rgba(P.paper, 0.92); ctx.fill();
    ctx.strokeStyle = K.rgba(P.paperDk, 0.9); ctx.lineWidth = 2; ctx.stroke();
    var cols = [P.gold, P.mag, P.vio, P.blue, P.red, P.cream];
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI * 0.82 + i * Math.PI * 0.31;
      var cx = Math.cos(a) * w * 0.30, cy = Math.sin(a) * h * 0.26;
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.075, 0, Math.PI * 2);
      ctx.fillStyle = K.rgba(cols[i], (o.a == null ? 1 : o.a) * 0.92); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  /* 读书架（斜面 + 两条腿）。锚点：底部中心；size = 高度 */
  function bookStand(ctx, x, y, size, o) {
    o = o || {}; begin(ctx, o);
    var h = size, w = size * 0.95, c = K.rgba(P.paperLo, 0.95);
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = c; ctx.lineWidth = Math.max(5, size * 0.03); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-w * 0.42, 0); ctx.lineTo(-w * 0.18, -h * 0.62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.42, 0); ctx.lineTo(w * 0.18, -h * 0.62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.06, 0); ctx.lineTo(-w * 0.03, -h * 0.58); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.50, -h * 0.66); ctx.lineTo(w * 0.50, -h * 0.66);
    ctx.lineTo(w * 0.44, -h * 0.88); ctx.lineTo(-w * 0.44, -h * 0.88); ctx.closePath();
    ctx.fillStyle = K.rgba(P.paperLo, 0.16); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }


  /* 一支细画笔（从画面外伸进来）。锚点：笔尖；len = 笔长；rot>0 向右上，rot<0 向左上 */
  function brushStroke(ctx, x, y, len, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    var c = color || P.gold;
    /* 笔杆 */
    var hg = ctx.createLinearGradient(0, 0, 0, -len);
    hg.addColorStop(0, '#8A6A46'); hg.addColorStop(1, '#3A2618');
    ctx.strokeStyle = hg; ctx.lineWidth = len * 0.022; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -len * 0.10); ctx.lineTo(0, -len); ctx.stroke();
    /* 金属箍 */
    ctx.strokeStyle = K.rgba(P.paperLo, 0.95); ctx.lineWidth = len * 0.040;
    ctx.beginPath(); ctx.moveTo(0, -len * 0.10); ctx.lineTo(0, -len * 0.19); ctx.stroke();
    /* 笔毛 */
    ctx.fillStyle = K.rgba(c, 0.95);
    ctx.beginPath(); ctx.moveTo(-len * 0.020, -len * 0.10); ctx.lineTo(len * 0.020, -len * 0.10); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    /* 尖上微光 */
    ctx.shadowColor = K.rgba(c, 0.9); ctx.shadowBlur = 14;
    ctx.fillStyle = K.rgba(c, 0.9);
    ctx.beginPath(); ctx.arc(0, -len * 0.01, len * 0.012, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  g.THINGS = {
    person: person, tower: tower, mountain: mountain, moon: moon, earth: earth,
    roll: roll, girl: girl, building: building, satellite: satellite,
    cow: cow, openBook: openBook, volume: volume, hideFrame: hideFrame, hideSkin: hideSkin,
    quill: quill, press: press, tag: tag, phone: phone,
    manuscript: manuscript, brush: brush, palette: palette, lectern: lectern, calendar: calendar,
    book3d: book3d, leaf: leaf, handBrush: handBrush, paletteDish: paletteDish, bookStand: bookStand, brushStroke: brushStroke
  };
})(window);
