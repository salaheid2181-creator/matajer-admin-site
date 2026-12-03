// المكتب الذكي لمتاجر غروب — مكتب مفتوح مرسوم بالعمق (isometric)، نفس أسلوب مبنى Salah Group.
// المدير بالنص ورا طاولة تنفيذية، و4 موظفين عالجناب. كل شي SVG مرسوم بالكود (بلا صور).
// أسامي الموظفين أزرار HTML فوق الرسمة، وهالملف بيحطّها بمحلها.
(function () {
  "use strict";

  var VW = 400, VH = 300;
  var S = 17, OX = 200, OY = 92, ROOM = 14, WALL = 5.5;

  // ================= ألوان البوّابة =================
  var PETROL = "#0E3B3A", COPPER = "#C39A57", CREAM = "#F4F1EA";

  // ================= الرسم بالعمق =================
  function P(x, y, z) { return [OX + (x - y) * S * 0.866, OY + (x + y) * S * 0.5 - (z || 0) * S]; }
  function pts(a) { return a.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  function poly(a, fill, extra) { return '<polygon points="' + pts(a) + '" fill="' + fill + '"' + (extra || "") + "/>"; }
  // مكعّب: c = [فوق، الجهة اليمين، الجهة الشمال]
  function cube(x, y, z, w, d, h, c) {
    return poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], c[1]) +
      poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[2]) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[0]);
  }
  function disc(x, y, z, r, fill, extra) {
    var p = P(x, y, z);
    return '<ellipse cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" rx="' + (r * S * 1.2247).toFixed(1) + '" ry="' + (r * S * 0.7071).toFixed(1) + '" fill="' + fill + '"' + (extra || "") + "/>";
  }
  function wallTextL(y, z, s, size, color, font) {
    var p = P(0, y, z);
    return '<text transform="matrix(0.866 -0.5 0 1 ' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')" text-anchor="middle" font-size="' + size + '" font-weight="700" fill="' + color + '" font-family="' + (font || "Readex Pro, sans-serif") + '">' + s + "</text>";
  }
  function faceTextY(x, y, z, s, size, color) {
    var p = P(x, y, z);
    return '<text transform="matrix(0.866 0.5 0 1 ' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')" text-anchor="middle" font-size="' + size + '" font-weight="700" fill="' + color + '" font-family="Readex Pro, sans-serif">' + s + "</text>";
  }
  function quadL(y1, y2, z1, z2, fill, extra) { return poly([P(0, y1, z1), P(0, y2, z1), P(0, y2, z2), P(0, y1, z2)], fill, extra); }
  function quadR(x1, x2, z1, z2, fill, extra) { return poly([P(x1, 0, z1), P(x2, 0, z1), P(x2, 0, z2), P(x1, 0, z2)], fill, extra); }
  function quadFloor(x1, y1, x2, y2, z, fill, extra) { return poly([P(x1, y1, z), P(x2, y1, z), P(x2, y2, z), P(x1, y2, z)], fill, extra); }

  var DEFS = "<defs>" +
    '<linearGradient id="mg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ccdf3"/><stop offset="1" stop-color="#e3f4ff"/></linearGradient>' +
    '<linearGradient id="mg-shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="mg-suit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d5755"/><stop offset="1" stop-color="#0a2a29"/></linearGradient>' +
    '<radialGradient id="mg-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".6"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="mg-sel" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="' + COPPER + '" stop-opacity=".55"/><stop offset="1" stop-color="' + COPPER + '" stop-opacity="0"/></radialGradient>' +
    "</defs>";

  // الغرفة: أرض وحيطين
  function room(o) {
    var s = poly([P(0, 0, 0), P(ROOM, 0, 0), P(ROOM, ROOM, 0), P(0, ROOM, 0)], o.floor);
    var g = "";
    for (var i = 1; i < ROOM; i++) {
      g += '<line x1="' + P(i, 0, 0)[0] + '" y1="' + P(i, 0, 0)[1] + '" x2="' + P(i, ROOM, 0)[0] + '" y2="' + P(i, ROOM, 0)[1] + '"/>';
      g += '<line x1="' + P(0, i, 0)[0] + '" y1="' + P(0, i, 0)[1] + '" x2="' + P(ROOM, i, 0)[0] + '" y2="' + P(ROOM, i, 0)[1] + '"/>';
    }
    s += '<g stroke="' + o.lines + '" stroke-width=".6" opacity=".45">' + g + "</g>";
    s += quadL(0, ROOM, 0, WALL, o.wallL) + quadR(0, ROOM, 0, WALL, o.wallR);
    s += quadL(0, ROOM, 0, .25, o.base) + quadR(0, ROOM, 0, .25, o.base);
    s += poly([P(0, 0, WALL), P(0, ROOM, WALL), P(-.35, ROOM, WALL), P(-.35, -.35, WALL), P(ROOM, -.35, WALL), P(ROOM, 0, WALL)], o.top);
    return s;
  }
  // شبابيك عالحيط اليمين، ومن وراها المدينة (طرابلس: بناية وبرج الساعة)
  function windows(x1, x2, z1, z2) {
    var s = quadR(x1, x2, z1, z2, "url(#mg-sky)");
    var bx = x1 + .3, k = 0;
    while (bx < x2 - .6) {
      var w = .5 + (k * 7 % 5) * .12, h = .8 + (k * 5 % 7) * .22;
      s += quadR(bx, Math.min(bx + w, x2 - .1), z1, Math.min(z1 + h, z2 - .2), "#a9b8c8", ' opacity=".9"');
      bx += w + .15; k++;
    }
    // برج الساعة (التل)
    var tx = x1 + (x2 - x1) * .62;
    s += quadR(tx, tx + .45, z1, z1 + 2.6, "#d8c9a8") + quadR(tx - .08, tx + .53, z1 + 2.6, z1 + 2.8, "#b9a67f");
    var c = P(tx + .22, 0, z1 + 2.15);
    s += '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="2.6" fill="#fff" stroke="#8a7650" stroke-width=".6"/>';
    s += quadR(x1, x2, z1, z1 + .35, "#3f8fc4", ' opacity=".6"');
    var n = Math.max(1, Math.round((x2 - x1) / 2.2));
    for (var m = 0; m <= n; m++) {
      var mx = x1 + (x2 - x1) * m / n;
      s += quadR(mx - .06, mx + .06, z1, z2, "#fff");
    }
    s += quadR(x1, x2, z1 - .12, z1, "#fff") + quadR(x1, x2, z2, z2 + .12, "#fff");
    return s;
  }
  function plant(x, y) {
    var p = P(x, y, 1.1);
    return cube(x - .35, y - .35, 0, .7, .7, .9, [COPPER, "#8a6a32", "#a8844a"]) +
      '<g fill="#2e8b57"><ellipse cx="' + p[0] + '" cy="' + (p[1] - 8) + '" rx="7" ry="13"/><ellipse cx="' + (p[0] - 7) + '" cy="' + (p[1] - 2) + '" rx="5" ry="10" transform="rotate(-30 ' + (p[0] - 7) + " " + (p[1] - 2) + ')"/><ellipse cx="' + (p[0] + 7) + '" cy="' + (p[1] - 2) + '" rx="5" ry="10" transform="rotate(30 ' + (p[0] + 7) + " " + (p[1] - 2) + ')" fill="#3fa46a"/></g>';
  }
  // قوسين البوّابة (اللوغو) عالحيط الشمال
  function gateLogo(yc, zb, scale) {
    var s = "";
    [-1, 1].forEach(function (side) {
      var y0 = yc + side * .95 * scale;
      var hw = .8 * scale, h = 2.2 * scale;
      var a = [P(0, y0 - hw, zb), P(0, y0 - hw, zb + h * .55), P(0, y0, zb + h), P(0, y0 + hw, zb + h * .55), P(0, y0 + hw, zb)];
      s += '<polyline points="' + pts(a) + '" fill="none" stroke="' + COPPER + '" stroke-width="3.2" stroke-linejoin="round"/>';
    });
    // الباب المضوّي بالقوس اليمين
    var dy = yc - .95 * scale;
    s += poly([P(0, dy - .32 * scale, zb), P(0, dy - .32 * scale, zb + .9 * scale), P(0, dy, zb + 1.15 * scale), P(0, dy + .32 * scale, zb + .9 * scale), P(0, dy + .32 * scale, zb)], CREAM);
    return s;
  }

  // ---------- الأثاث ----------
  var WHITE = ["#f6f7f9", "#c7cad1", "#dcdfe5"], LEG = ["#7a7f8a", "#4f535c", "#62666f"], DARK = ["#3a3d46", "#1f2128", "#2b2e36"];
  var CHAIR = ["#1d5755", "#0a2a29", "#123f3d"], LEATHER = ["#7a5a2a", "#3e2a10", "#5a4018"];
  var WOOD = ["#5a3a24", "#2e1c10", "#432a18"], WOODTOP = ["#6b4630", "#3a2414", "#52341f"];
  function desk(x, y, w, d, top) {
    return cube(x + .1, y + .1, 0, .14, d - .2, 2.3, LEG) + cube(x + w - .24, y + .1, 0, .14, d - .2, 2.3, LEG) +
      cube(x, y, 2.3, w, d, .16, top || WHITE);
  }
  function monitor(x, y) {
    return cube(x - .07, y - .07, 2.46, .14, .14, .4, LEG) + cube(x - .75, y - .05, 2.8, 1.5, .1, .95, ["#2b2e36", "#1c1e24", "#3a3d46"]);
  }
  function keyboard(x, y) { return cube(x - .45, y - .15, 2.46, .9, .3, .05, ["#4a4f5c", "#2b2e36", "#3a3d46"]); }
  function chairBack(x, y, col, big) {
    var c = col || CHAIR, w = big ? 1.3 : 1, h = big ? 2.3 : 1.5;
    return cube(x - w / 2, y - .72, 1.55, w, .2, h, c);
  }
  function chairSeat(x, y, col, big) {
    var c = col || CHAIR, w = big ? 1.2 : .95;
    return disc(x, y, 0, .5, "#000", ' opacity=".15"') + cube(x - .07, y - .07, .2, .14, .14, 1.15, LEG) +
      cube(x - .4, y - .06, .12, .8, .12, .08, LEG) + cube(x - .06, y - .4, .12, .12, .8, .08, LEG) +
      cube(x - w / 2, y - w / 2, 1.35, w, w, .22, c);
  }
  // أغراض صغيرة عالطاولة
  function papers(x, y) { return cube(x + .2, y + .25, 2.46, .6, .45, .12, ["#fff", "#ddd", "#eee"]) + cube(x + .22, y + .27, 2.58, .6, .45, .06, ["#f7f3ea", "#ddd", "#eee"]); }
  function mug(x, y, col) { return cube(x, y, 2.46, .2, .2, .25, [col || "#fff", "#ccc", "#e5e5e5"]); }
  function calculator(x, y) { return cube(x + .25, y + .3, 2.46, .4, .5, .06, DARK) + cube(x + .3, y + .35, 2.52, .3, .15, .01, ["#bfe6c0", "#bfe6c0", "#bfe6c0"]); }
  function deskPhone(x, y) { return cube(x + .25, y + .3, 2.46, .55, .45, .14, DARK) + cube(x + .3, y + .3, 2.6, .45, .14, .1, ["#1c1c22", "#111", "#222"]); }
  function tablet(x, y) { return cube(x + .2, y + .3, 2.46, .9, .65, .05, DARK) + cube(x + .28, y + .36, 2.51, .74, .5, .01, ["#C39A57", "#C39A57", "#C39A57"]); }
  function chart(x, y) {
    // ورقة رسم بياني صغيرة واقفة
    var s = cube(x + .2, y + .3, 2.46, .08, .7, .55, ["#fff", "#e6e6e6", "#f2f2f2"]);
    [[.1, .18], [.3, .32], [.5, .45]].forEach(function (b) {
      s += poly([P(x + .28, y + .3 + b[0], 2.5), P(x + .28, y + .4 + b[0], 2.5), P(x + .28, y + .4 + b[0], 2.5 + b[1]), P(x + .28, y + .3 + b[0], 2.5 + b[1])], PETROL);
    });
    return s;
  }
  function ringLight(x, y) {
    var p = P(x + .4, y + .4, 3.6);
    return cube(x + .37, y + .37, 2.46, .06, .06, .9, LEG) + '<circle class="ring" cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="url(#mg-glow)"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="none" stroke="#fffbe8" stroke-width="2.4"/>';
  }

  // ---------- الناس ----------
  var K = 0.68;
  function hairBack(s) {
    if (s.style === "hijab") return '<path d="M-14 -58 q0-22 14-22 q14 0 14 22 q0 12-4 18 h-20 q-4-6-4-18z" fill="' + s.hair + '"/><path d="M-12 -44 q12 8 24 0 l2 6 q-14 8-28 0z" fill="' + s.hair + '"/>';
    if (s.style === "bun") return '<circle cx="0" cy="-79" r="6.5" fill="' + s.hair + '"/><path d="M-12 -66 q-2 14 2 22 h4 v-20z M12 -66 q2 14-2 22 h-4 v-20z" fill="' + s.hair + '"/>';
    return "";
  }
  function hairFront(s) {
    if (s.style === "hijab") return '<path d="M-11 -67 q2-9 11-9 q9 0 11 9 q-4-4-11-4 q-7 0-11 4z" fill="' + s.hair + '"/>';
    if (s.style === "bun") return '<path d="M-11.8 -63 q0-14 11.8-14 q11.8 0 11.8 14 q-4-8-12-8.5 q-7 .5-11.6 8.5z" fill="' + s.hair + '"/>';
    return '<path d="M-12 -63 q0-15 12-15 q12 0 12 15 q-2-3-4-4 q-6-5-15-2 q-3 1-5 6z" fill="' + s.hair + '"/>';
  }
  function face(s) {
    var o = '<ellipse cx="-11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/><ellipse cx="11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/>' +
      '<ellipse cx="0" cy="-63" rx="11.5" ry="12.8" fill="' + s.skin + '"/>' + hairFront(s) +
      '<g class="eyes" fill="#2b1d14"><ellipse cx="-4.6" cy="-63" rx="1.4" ry="1.7"/><ellipse cx="4.6" cy="-63" rx="1.4" ry="1.7"/></g>';
    if (s.beard) o += '<path d="M-10 -60 q1 11 10 11.5 q9-.5 10-11.5 q-3 5-6 5 q-2-1.5-4-1.5 q-2 0-4 1.5 q-3 0-6-5z" fill="' + s.hair + '"/><ellipse class="mouth" cx="0" cy="-55" rx="2.6" ry="1.2" fill="#7a2a22"/>';
    else o += '<path d="M-3.4 -55.5 q3.4 2.4 6.8 0" stroke="#8a3b2e" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    if (s.extra === "glasses") o += '<g fill="none" stroke="#222" stroke-width="1.3"><rect x="-9" y="-66" width="7.2" height="5.6" rx="1.8"/><rect x="1.8" y="-66" width="7.2" height="5.6" rx="1.8"/><path d="M-1.8 -63.5 h3.6"/></g>';
    if (s.extra === "headset") o += '<path d="M-12.5 -62 q0-19 12.5-19 q12.5 0 12.5 19" stroke="#222" stroke-width="2.6" fill="none"/><rect x="-15.5" y="-66" width="5.5" height="9" rx="2" fill="#222"/><rect x="10" y="-66" width="5.5" height="9" rx="2" fill="#222"/><path d="M-12.5 -58 q2 6 9 4.5" stroke="#222" stroke-width="1.5" fill="none"/>';
    return o;
  }
  function torso(s) {
    var o = '<rect x="-4.5" y="-53" width="9" height="9" fill="' + s.skin + '"/>';
    o += '<path d="M-27 0 V-30 Q-27 -46 -11 -48 H11 Q27 -46 27 -30 V0 Z" fill="' + s.shirt + '"/><path d="M-27 0 V-30 Q-27 -46 -11 -48 H11 Q27 -46 27 -30 V0 Z" fill="url(#mg-shine)"/>';
    if (s.suit) o += '<path d="M-9 -48 l9 22 l9 -22z" fill="#fff"/><path d="M-2.2 -46 h4.4 l1.4 4 -3.6 18 -3.6 -18z" fill="' + COPPER + '"/><path d="M-11 -48 l11 24 -7 -1 -9 -18z M11 -48 l-11 24 7 -1 9 -18z" fill="#082826"/>';
    else o += '<path d="M-6 -47 l6 7 l6 -7" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>';
    return o;
  }
  function arm(cls, side, s) {
    return '<g class="' + cls + '"><path d="M' + (22 * side) + " -36 q" + (4 * side) + " 14 " + (-7 * side) + ' 18" stroke="' + s.shirt + '" stroke-width="9" stroke-linecap="round" fill="none"/><ellipse cx="' + (13 * side) + '" cy="-18" rx="4.5" ry="3.4" fill="' + s.skin + '"/></g>';
  }
  function person(x, y, s, key, cls) {
    var p = P(x, y, 1.7), o = '<g class="mfig mfig-' + key + (cls ? " " + cls : "") + '" transform="translate(' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ") scale(" + K + ')"><g class="mperson">';
    o += hairBack(s) + torso(s) + face(s);
    if (s.point) o += '<g class="boss-arm"><path d="M-22 -38 q-14 -4 -18 -30" stroke="' + s.shirt + '" stroke-width="10" stroke-linecap="round" fill="none"/><ellipse cx="-40" cy="-72" rx="5.5" ry="6" fill="' + s.skin + '"/><rect x="-42.2" y="-88" width="4.4" height="13" rx="2.2" fill="' + s.skin + '"/></g>';
    else o += arm("arm-l", -1, s);
    o += arm("arm-r", 1, s);
    return o + "</g></g>";
  }

  // ---------- موظف عطاولتو (وجّو لإلنا) ----------
  function station(o, state) {
    var x = o.x, y = o.y, w = o.w || 3, d = o.d || 1.4, px = x + w / 2, py = y - .8, s = "";
    if (state.selected === o.key) s += disc(px, py, .02, 1.6, "url(#mg-sel)");
    s += chairBack(px, py, o.chair) + chairSeat(px, py, o.chair);
    s += person(px, py, o.staff, o.key, state.busy === o.key ? "busy" : "");
    s += desk(x, y, w, d, o.top) + keyboard(px, y + .35) + monitor(px + .75, y + .95);
    if (o.prop) s += o.prop(x, y, w, d);
    return { svg: s, head: P(px, py, 4.35), depth: x + y + d };
  }

  // ================= الموظفين =================
  var STAFF = {
    marketing_manager: { skin: "#e0ac69", hair: "#2b1d14", style: "short", shirt: "url(#mg-suit)", suit: true, beard: true, point: true },
    content_writer: { skin: "#ffdbac", hair: "#3a2416", style: "hijab", shirt: COPPER },
    designer: { skin: "#f3cfa7", hair: "#8a4b1f", style: "bun", shirt: "#b5482f" },
    analyst: { skin: "#f1c27d", hair: "#3a2a1a", style: "short", shirt: "#2f6f8a", extra: "glasses" },
    notifications: { skin: "#c68642", hair: "#1a1a1a", style: "short", shirt: "#1f7a5a", extra: "headset" }
  };

  // الطاولات عالجناب: اتنين عاليمين واتنين عالشمال
  // مرايا حول الخط النص: (اليمين) كاتب المحتوى ورا والمصمم قدّام، (الشمال) المحلل ورا والإشعارات قدّام
  var DESKS = [
    { key: "content_writer", x: 9.9, y: 1.7, staff: STAFF.content_writer, prop: function (x, y) { return papers(x, y) + mug(x + 2.5, y + .3, COPPER); } },
    { key: "designer", x: 10.7, y: 5.7, staff: STAFF.designer, prop: function (x, y) { return tablet(x, y) + mug(x + 2.5, y + .3, "#fff"); } },
    { key: "analyst", x: .9, y: 9.1, staff: STAFF.analyst, prop: function (x, y) { return calculator(x, y) + chart(x + 2.1, y); } },
    { key: "notifications", x: 4.9, y: 11.5, staff: STAFF.notifications, prop: function (x, y) { return deskPhone(x, y) + mug(x + 2.5, y + .3, "#fff"); } }
  ];

  function drawManager(state) {
    var s = "";
    var px = 7.2, py = 5.6;
    // سجّادة بترولي بإطار نحاسي
    s += quadFloor(4.2, 3.9, 10.4, 9.8, 0, PETROL, ' opacity=".9"') + quadFloor(4.5, 4.2, 10.1, 9.5, 0, "none", ' stroke="' + COPPER + '" stroke-width="1.4"');
    if (state.selected === "marketing_manager") s += disc(px, py, .02, 2, "url(#mg-sel)");
    s += chairBack(px, py, LEATHER, true) + chairSeat(px, py, LEATHER, true);
    s += person(px, py, STAFF.marketing_manager, "marketing_manager", "boss-person" + (state.busy === "marketing_manager" ? " busy" : ""));
    // الطاولة التنفيذية
    s += cube(4.9, 6.5, 0, 4.8, 1.9, 2.3, WOOD) + cube(4.8, 6.4, 2.3, 5, 2.1, .18, WOODTOP);
    s += poly([P(5.9, 8.4, .8), P(8.5, 8.4, .8), P(8.5, 8.4, 1.55), P(5.9, 8.4, 1.55)], COPPER) + faceTextY(7.2, 8.4, 1.0, "المدير", 9, PETROL);
    s += monitor(8.5, 7.5) + keyboard(7.2, 7) + mug(5.4, 7, "#fff") + papers(5.6, 7.2);
    // لمبة مكتب نحاسية
    s += cube(9.4, 6.7, 2.48, .1, .1, .9, [COPPER, "#9a7a3a", "#b08c4a"]) + cube(9.1, 6.5, 3.3, .6, .4, .2, [COPPER, "#9a7a3a", "#b08c4a"]);
    return { svg: s, head: P(px, py, 4.4), depth: 4.8 + 6.4 + 2.1 };
  }

  function render(state) {
    var s = room({ floor: "#d9d3c5", lines: "#b9b09e", wallL: "#f4f1ea", wallR: "#f8f6f0", base: PETROL, top: "#d9d2c3" });
    s += windows(1.4, 12.6, 1.3, 4.9);
    // يافطة البوّابة عالحيط الشمال
    s += quadL(2.2, 11.8, 2.2, 4.85, PETROL) + quadL(2.4, 11.6, 2.35, 4.7, "none", ' stroke="' + COPPER + '" stroke-width="1"');
    s += gateLogo(9.6, 2.65, .8);
    s += wallTextL(4.9, 3.85, "متاجر غروب", 16, CREAM, "El Messiri, Readex Pro, sans-serif");
    s += wallTextL(4.9, 3.05, "المكتب الذكي", 9, COPPER);
    // مكتبة صغيرة بالزاوية
    s += cube(0, .4, 0, .6, 1.5, 3.4, ["#6b4428", "#4e3019", "#5a3a20"]);
    s += plant(12.9, .9) + plant(.8, 13);

    var items = DESKS.map(function (dsk) { return station(dsk, state); });
    var boss = drawManager(state);
    items.push(boss);
    items.sort(function (a, b) { return a.depth - b.depth; });
    items.forEach(function (it) { s += it.svg; });
    s += plant(13, 12.6);

    var spots = { marketing_manager: boss.head };
    DESKS.forEach(function (dsk, i) {
      // نفس ترتيب DESKS (قبل الفرز) — منحسبها من جديد
      var px = dsk.x + 1.5, py = dsk.y - .8;
      spots[dsk.key] = P(px, py, 4.35);
    });
    return {
      svg: '<svg viewBox="0 0 ' + VW + " " + VH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="المكتب الذكي: المدير بالنص و4 موظفين عالجناب">' + DEFS + s + "</svg>",
      spots: spots
    };
  }

  // ================= الواجهة =================
  var NAMES = {
    marketing_manager: { icon: "👔", name: "المدير" },
    content_writer: { icon: "✍️", name: "كاتب المحتوى" },
    designer: { icon: "🎨", name: "المصمم" },
    analyst: { icon: "📊", name: "محلل البيانات" },
    notifications: { icon: "🔔", name: "الإشعارات" }
  };

  var api = { host: null, state: { selected: null, busy: null, done: null, listening: false }, onPick: null };

  function paint() {
    if (!api.host) return;
    var art = api.host.querySelector(".mo-art");
    var r = render(api.state);
    art.innerHTML = r.svg;
    var layer = api.host.querySelector(".mo-tags");
    layer.innerHTML = "";
    Object.keys(NAMES).forEach(function (key) {
      var spot = r.spots[key];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mo-tag" + (key === "marketing_manager" ? " boss" : "") +
        (api.state.selected === key ? " sel" : "") +
        (api.state.busy === key ? " busy" : "") +
        (api.state.done === key ? " done" : "");
      b.style.left = (spot[0] / VW * 100).toFixed(2) + "%";
      b.style.top = (spot[1] / VH * 100).toFixed(2) + "%";
      var listening = key === "marketing_manager" && api.state.listening;
      if (listening) b.className += " listening";
      var status = listening ? " · عم يسمع…" : api.state.busy === key ? " · عم يشتغل…" : api.state.done === key ? " · خلص ✓" : "";
      b.innerHTML = '<span class="mo-ico">' + NAMES[key].icon + "</span>" + NAMES[key].name + '<span class="mo-st">' + status + "</span>";
      b.setAttribute("aria-label", NAMES[key].name);
      b.addEventListener("click", function () { if (api.onPick) api.onPick(key); });
      layer.appendChild(b);
    });
    // فقاعة المدير
    var say = api.host.querySelector(".mo-say");
    var head = r.spots.marketing_manager;
    say.style.left = (head[0] / VW * 100).toFixed(2) + "%";
    say.style.top = (head[1] / VH * 100).toFixed(2) + "%";
  }

  window.MatajerOfficeScene = {
    mount: function (host, onPick) {
      api.host = host;
      api.onPick = onPick;
      host.classList.add("mo-scene");
      host.innerHTML = '<div class="mo-art"></div><div class="mo-tags"></div><div class="mo-say" hidden></div>';
      paint();
    },
    select: function (key) { api.state.selected = key; paint(); },
    busy: function (key) { api.state.busy = key; api.state.done = null; paint(); },
    done: function (key) {
      api.state.busy = null; api.state.done = key; paint();
      setTimeout(function () { if (api.state.done === key) { api.state.done = null; paint(); } }, 6000);
    },
    idle: function () { api.state.busy = null; paint(); },
    listen: function (on) { api.state.listening = Boolean(on); paint(); },
    say: function (text, ms) {
      if (!api.host) return;
      var el = api.host.querySelector(".mo-say");
      el.textContent = text;
      el.hidden = !text;
      api.host.classList.toggle("boss-talking", Boolean(text));
      clearTimeout(api.sayTimer);
      if (text && ms) api.sayTimer = setTimeout(function () { el.hidden = true; api.host.classList.remove("boss-talking"); }, ms);
    }
  };
})();
