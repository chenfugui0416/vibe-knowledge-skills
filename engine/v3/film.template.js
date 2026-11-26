/* film.js — 新片模板（v3 讲解线稿引擎）
 *
 * 先读 references/explain-design.md，再照 examples/fold42/film.js 的写法填这个文件。
 * 顺序：① 逐句画面表 LINES → ② 每个场景的 draw → ③ 音效事件 SFX。
 * 写完跑：python3 check.py（体检）→ python3 render.py --sheet 12（总览）。
 */
(function (g) {
  'use strict';
  var K = g.K, T = g.THINGS, P = K.P;
  var seg = K.seg, sm = K.sm, eo = K.eo, eio = K.eio, lerp = K.lerp;

  var BPM = 112.8, HB = 60 / BPM * 2;                     /* 固定 BGM 原速；HB = 半小节 = 1.0638 秒 */
  function hb(n) { return Math.round(n * HB * 1e6) / 1e6; }

  /* ① 逐句画面表：a/b 是起止的半小节序号。60 秒 = 56 个半小节，写 20–26 句。
   * 每句必填 thing（屏上是什么东西）/ act（它在做什么）/ how（画法）/ delta（比上一句只改哪一处）。
   * how 只能是：亲自试 / 照着画 / 当场做 / 并排比 / 一张图 / 只上字 / 不画
   * 用到贯穿道具的句子标 prop: true；最后一个场景里回到开头画面的那句标 echo: true；落到观众身上的那句标 merge: true。
   */
  var LINES = [
    { a: 0, b: 3, scene: 'A', text: '第一句就是钩子。', em: ['钩子'],
      thing: '（外行一眼认得的东西）', act: '（句子里的动词）', how: '照着画', delta: '（只改一处）' },
    { a: 3, b: 6, scene: 'A', text: '第二句。',
      thing: '', act: '', how: '', delta: '' }
  ];
  LINES.forEach(function (l) { l.t0 = hb(l.a); l.t1 = hb(l.b); });
  function L(i) { return LINES[i].t0; }

  /* ② 场景：draw(ctx, t, E)。E.at(i) = 第 i 句开始后过了几秒（负数 = 还没到），E.u = 进入本场景几秒。
   * 写法：每句字幕对应一段 seg(E.at(i), 开始, 结束)，驱动「这一句只改的那一处」。
   * 透明度只用乘法（K.txt 的 a 参数、ctx.globalAlpha *= a），不要赋值。
   */
  function sceneA(ctx, t, E) {
    T.person(ctx, 540, 1100, 320, { a: sm(seg(E.u, 0, 0.3)) });
    K.txt(ctx, '示例', 540, 600, 96, { color: P.gold, w: 900, glow: 24 });
  }

  /* ③ 音效事件：和画面用同一组时间。名字见 audio/make_sfx_mix.py 的 GENERATORS。 */
  var SFX = [];
  function sfx(t, name, gain, args, pan) { SFX.push({ t: Math.round(t * 1000) / 1000, name: name, args: args || {}, gain: gain, pan: pan || 0 }); }
  sfx(0.02, 'impact', 0.22, { dur: 2.2, heavy: 0.5 });

  function sc(id, chapter, a, b, draw, bg) { return { id: id, chapter: chapter, t0: hb(a), t1: hb(b), draw: draw, bg: bg }; }
  g.FILM = {
    series: 'Vibe知识大赏', title: '片名',
    bpm: BPM, bars: 28, duration: hb(56), fps: 30, seed: 7731,
    prop: '（贯穿道具是什么）',
    lines: LINES, sfx: SFX,
    scenes: [
      sc('A', '01 章名', 0, 6, sceneA)
    ]
  };
})(window);
