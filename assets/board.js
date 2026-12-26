/* PCB Atlas — interactive illustrated board.
   Every part is drawn from the PARTS table below; hovering, tapping or focusing
   one outlines it and shows what PCB Atlas would report for it. */
(function () {
  "use strict";

  var FAMILIES = [
    { key: "resistor",   name: "Resistor",           inc: "Fixed, networks, potentiometers" },
    { key: "capacitor",  name: "Capacitor",          inc: "Ceramic, film, tantalum, electrolytic" },
    { key: "inductor",   name: "Inductor",           inc: "Chip, wirewound, power" },
    { key: "diode",      name: "Diode",              inc: "Rectifier, signal, Zener, TVS and LED" },
    { key: "transistor", name: "Transistor",         inc: "Discrete BJT, MOSFET, IGBT" },
    { key: "ic",         name: "Integrated circuit", inc: "Regulators, memory, controllers" },
    { key: "connector",  name: "Connector",          inc: "Headers, sockets, terminals, ports" },
    { key: "switch",     name: "Switch",             inc: "Buttons, toggles, slide, DIP" },
    { key: "timing",     name: "Timing device",      inc: "Crystals, resonators, oscillators" },
    { key: "fuse",       name: "Fuse",               inc: "Conventional and resettable" }
  ];
  var FAM = {};
  FAMILIES.forEach(function (f) { FAM[f.key] = f; });

  /* ---------- SVG string helpers ---------- */
  function R(x, y, w, h, fill, extra) {
    return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function C(cx, cy, r, fill, extra) {
    return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function T(x, y, s, txt, fill, extra) {
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + s + '" fill="' + fill + '" font-family="Geist, sans-serif" font-weight="500" ' + (extra || "") + ">" + txt + "</text>";
  }
  function r1(n) { return Math.round(n * 10) / 10; }

  var GOLD = "url(#gGold)", METAL = "url(#gMetal)", IC = "url(#gIc)", SILK = "#eef2ec";
  var MARK = 'fill="#9aa1a8" opacity=".75" text-anchor="middle" letter-spacing=".06em"';
  function silkRect(x, y, w, h, extra) {
    return R(x, y, w, h, "none", 'stroke="' + SILK + '" stroke-width="1.2" opacity=".8" rx="1" ' + (extra || ""));
  }

  /* Each drawer returns { pads, body, silk } so pads sit under bodies and shadows. */
  var draw = {
    chip: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      var horiz = w >= h, c = Math.round((horiz ? w : h) * .24);
      if (horiz) pads += R(x - 3, y - 2, c + 4, h + 4, GOLD, 'rx="1"') + R(x + w - c - 1, y - 2, c + 4, h + 4, GOLD, 'rx="1"');
      else pads += R(x - 2, y - 3, w + 4, c + 4, GOLD, 'rx="1"') + R(x - 2, y + h - c - 1, w + 4, c + 4, GOLD, 'rx="1"');
      body += R(x, y, w, h, o.body || "url(#gRes)", 'rx="1"');
      if (horiz) body += R(x, y, c, h, METAL, 'rx=".8"') + R(x + w - c, y, c, h, METAL, 'rx=".8"');
      else body += R(x, y, w, c, METAL, 'rx=".8"') + R(x, y + h - c, w, c, METAL, 'rx=".8"');
      if (o.code) body += T(x + w / 2, y + h / 2 + 2.6, 7, o.code, "#eaeaea", 'text-anchor="middle" letter-spacing=".04em"');
      return { pads: pads, body: body, silk: "" };
    },
    qfp: function (b, o) {
      var x = b[0], y = b[1], s0 = b[2], n = o.pins || 16, L = 12, pads = "", body = "";
      var step = (s0 - 2 * L - 18) / (n - 1);
      for (var i = 0; i < n; i++) {
        var p = x + L + 9 + i * step, q = y + L + 9 + i * step;
        pads += R(p - 2.2, y - 3, 4.4, L + 3, GOLD) + R(p - 2.2, y + s0 - L, 4.4, L + 3, GOLD);
        pads += R(x - 3, q - 2.2, L + 3, 4.4, GOLD) + R(x + s0 - L, q - 2.2, L + 3, 4.4, GOLD);
        body += R(p - 1.4, y + 1, 2.8, L, "url(#gPinV)") + R(p - 1.4, y + s0 - L - 1, 2.8, L, "url(#gPinV)");
        body += R(x + 1, q - 1.4, L, 2.8, "url(#gPinH)") + R(x + s0 - L - 1, q - 1.4, L, 2.8, "url(#gPinH)");
      }
      body += R(x + L, y + L, s0 - 2 * L, s0 - 2 * L, IC, 'rx="2.5"');
      body += R(x + L + 1, y + L + 1, s0 - 2 * L - 2, 1.4, "#fff", 'opacity=".06"');
      body += C(x + L + 12, y + L + 12, 4.2, "#17191c", 'stroke="#3b3f44" stroke-width=".8"');
      body += T(x + s0 / 2, y + s0 / 2 - 1, 11, o.mark || "", "", MARK);
      body += T(x + s0 / 2, y + s0 / 2 + 14, 8, o.mark2 || "", "", MARK);
      var silk = silkRect(x + L - 6, y + L - 6, s0 - 2 * L + 12, s0 - 2 * L + 12) + C(x + L - 12, y + L - 12, 2.4, SILK, 'opacity=".85"');
      return { pads: pads, body: body, silk: silk };
    },
    soic: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], n = o.pins || 4, L = 10, pads = "", body = "";
      var step = (w - 18) / (n - 1);
      for (var i = 0; i < n; i++) {
        var p = x + 9 + i * step;
        pads += R(p - 3, y - 3, 6, L + 2, GOLD) + R(p - 3, y + h - L + 1, 6, L + 2, GOLD);
        body += R(p - 2, y, 4, L + 1, "url(#gPinV)") + R(p - 2, y + h - L - 1, 4, L + 1, "url(#gPinV)");
      }
      body += R(x, y + L, w, h - 2 * L, IC, 'rx="1.5"');
      body += C(x + 7, y + L + 7, 2.4, "#17191c", 'stroke="#3b3f44" stroke-width=".6"');
      body += T(x + w / 2, y + h / 2 + 3, 8, o.mark || "", "", MARK);
      var silk = '<path d="M' + (x - 4) + " " + (y + L - 3) + " H" + (x + w + 4) + " M" + (x - 4) + " " + (y + h - L + 3) + " H" + (x + w + 4) + '" stroke="' + SILK + '" stroke-width="1.2" opacity=".8"/>' + C(x - 6, y + 4, 2, SILK, 'opacity=".85"');
      return { pads: pads, body: body, silk: silk };
    },
    sot223: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x + w * .16, y - 3, w * .68, h * .3 + 3, GOLD);
      for (var i = 0; i < 3; i++) pads += R(x + w * (.14 + i * .29), y + h * .72, w * .16, h * .28 + 3, GOLD);
      body += R(x + w * .2, y, w * .6, h * .26, METAL, 'rx="1"');
      for (var j = 0; j < 3; j++) body += R(x + w * (.17 + j * .29), y + h * .74, w * .1, h * .24, "url(#gPinV)");
      body += R(x, y + h * .2, w, h * .56, IC, 'rx="1.5"');
      body += T(x + w / 2, y + h * .53, 8, "AMS1117", "", MARK);
      return { pads: pads, body: body, silk: "" };
    },
    sot23: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x + w * .36, y - 3, w * .28, h * .28 + 3, GOLD);
      pads += R(x + w * .06, y + h * .72, w * .28, h * .28 + 3, GOLD) + R(x + w * .66, y + h * .72, w * .28, h * .28 + 3, GOLD);
      body += R(x + w * .42, y, w * .16, h * .25, "url(#gPinV)");
      body += R(x + w * .12, y + h * .75, w * .16, h * .25, "url(#gPinV)") + R(x + w * .72, y + h * .75, w * .16, h * .25, "url(#gPinV)");
      body += R(x, y + h * .22, w, h * .56, IC, 'rx="1"');
      body += T(x + w / 2, y + h * .57, 6, "7002", "", MARK);
      return { pads: pads, body: body, silk: "" };
    },
    dpak: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x + w * .02, y - 3, w * .96, h * .36 + 3, GOLD, 'rx="1"');
      pads += R(x + w * .12, y + h * .78, w * .22, h * .22 + 3, GOLD) + R(x + w * .66, y + h * .78, w * .22, h * .22 + 3, GOLD);
      body += R(x + w * .08, y, w * .84, h * .3, METAL, 'rx="1.5"');
      body += R(x + w * .16, y + h * .8, w * .14, h * .2, "url(#gPinV)") + R(x + w * .7, y + h * .8, w * .14, h * .2, "url(#gPinV)");
      body += R(x, y + h * .24, w, h * .58, IC, 'rx="1.5"');
      body += T(x + w / 2, y + h * .57, 8, "60N06", "", MARK);
      return { pads: pads, body: body, silk: "" };
    },
    elcap: function (b) {
      var d = b[2], r = d / 2, cx = b[0] + r, cy = b[1] + r, x = b[0], y = b[1], pads = "", body = "", ch = d * .18;
      pads += R(cx - d * .16, y + d - 4, d * .32, 12, GOLD) + R(cx - d * .16, y - 8, d * .32, 12, GOLD);
      body += '<path d="M' + (x + ch) + " " + y + " H" + (x + d) + " V" + (y + d) + " H" + (x + ch) + " L" + x + " " + (y + d - ch) + " V" + (y + ch) + 'Z" fill="#26282b"/>';
      body += C(cx, cy, r * .96, "url(#gCapTop)");
      body += '<path d="M' + (cx - r * .35) + " " + (cy - r * .9) + " A" + r * .96 + " " + r * .96 + " 0 0 0 " + (cx - r * .35) + " " + (cy + r * .9) + ' Z" fill="#1b2442" opacity=".92"/>';
      var k = r * .34;
      body += '<path d="M' + (cx + r * .2 - k) + " " + cy + " H" + (cx + r * .2 + k) + " M" + (cx + r * .2) + " " + (cy - k) + " V" + (cy + k) + '" stroke="#8d959d" stroke-width="1.6" stroke-linecap="round"/>';
      body += C(cx, cy, r * .96, "none", 'stroke="#7e868e" stroke-width=".8"');
      var silk = '<path d="M' + (x - 5 + ch) + " " + (y - 5) + " H" + (x + d + 5) + " V" + (y + d + 5) + " H" + (x - 5 + ch) + " L" + (x - 5) + " " + (y + d + 5 - ch) + " V" + (y - 5 + ch) + 'Z" fill="none" stroke="' + SILK + '" stroke-width="1.2" opacity=".8"/>';
      silk += T(x - 14, y + 6, 12, "+", SILK, 'opacity=".85"');
      return { pads: pads, body: body, silk: silk };
    },
    inductor: function (b, o) {
      var x = b[0], y = b[1], w = b[2], pads = "", body = "";
      pads += R(x - 4, y + w * .2, 10, w * .6, GOLD) + R(x + w - 6, y + w * .2, 10, w * .6, GOLD);
      body += R(x, y, w, w, "url(#gInd)", 'rx="5"');
      body += C(x + w / 2, y + w / 2, w * .34, "#24262a", 'stroke="#3c4045" stroke-width="1"');
      body += T(x + w / 2, y + w / 2 + 4, 11, o.code || "", "#b5bbc1", 'text-anchor="middle" opacity=".8"');
      var c = 8, s = 'stroke="' + SILK + '" stroke-width="1.2" fill="none" opacity=".8"';
      var silk = '<path ' + s + ' d="M' + (x - 5) + " " + (y - 5 + c) + " V" + (y - 5) + " H" + (x - 5 + c) + " M" + (x + w + 5 - c) + " " + (y - 5) + " H" + (x + w + 5) + " V" + (y - 5 + c) +
        " M" + (x + w + 5) + " " + (y + w + 5 - c) + " V" + (y + w + 5) + " H" + (x + w + 5 - c) + " M" + (x - 5 + c) + " " + (y + w + 5) + " H" + (x - 5) + " V" + (y + w + 5 - c) + '"/>';
      return { pads: pads, body: body, silk: silk };
    },
    crystal: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x - 6, y + 4, 14, h - 8, GOLD) + R(x + w - 8, y + 4, 14, h - 8, GOLD);
      body += R(x - 2, y + 2, w + 4, h - 4, "#26282b", 'rx="2"');
      body += R(x + 3, y, w - 6, h, METAL, 'rx="' + (h / 2) + '"');
      body += T(x + w / 2, y + h / 2 + 3, 8, o.code || "", "#58606a", 'text-anchor="middle" letter-spacing=".04em"');
      return { pads: pads, body: body, silk: silkRect(x - 8, y - 4, w + 16, h + 8) };
    },
    usbc: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      for (var i = 0; i < 6; i++) pads += R(x + w - 2, y + 18 + i * ((h - 36) / 5) - 2, 10, 4, GOLD);
      pads += R(x + w - 16, y - 6, 12, 10, GOLD) + R(x + w - 16, y + h - 4, 12, 10, GOLD);
      body += R(x, y, w, h, "url(#gUsb)", 'rx="5"');
      body += R(x, y + 2, w, 1, "#fff", 'opacity=".35"');
      body += R(x + 6, y + h * .5 - 0.5, w - 14, 1, "#7f878e", 'opacity=".6"');
      body += R(x + 2, y + h * .24, 12, h * .52, "#2d3237", 'rx="6"');
      body += R(x + 6, y + h * .34, 5, h * .32, "#a7aeb5", 'rx="1.5"');
      return { pads: pads, body: body, silk: "" };
    },
    header: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], cols = o.cols, rows = o.rows, pads = "", body = "";
      body += R(x, y, w, h, "url(#gHeader)", 'rx="2"');
      var px = w / cols, py = h / rows;
      for (var c = 0; c < cols; c++) {
        if (c) body += R(x + px * c - .5, y + 2, 1, h - 4, "#000", 'opacity=".45"');
        for (var r = 0; r < rows; r++) {
          var cx = x + px * (c + .5), cy = y + py * (r + .5);
          body += R(cx - 4.2, cy - 4.2, 8.4, 8.4, GOLD, 'rx="1"') + R(cx - 2, cy - 2, 4, 4, "#f6e2a8", 'opacity=".7"');
        }
      }
      var silk = silkRect(x - 4, y - 4, w + 8, h + 8) + R(x - 4, y + h + 6, px, 1.4, SILK, 'opacity=".85"');
      return { pads: pads, body: body, silk: silk };
    },
    terminal: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], n = o.n || 3, body = "";
      body += R(x, y, w, h, "url(#gBlue)", 'rx="3"');
      var step = h / n;
      for (var i = 0; i < n; i++) {
        var cy = y + step * (i + .5);
        if (i) body += R(x + 2, y + step * i - .6, w - 4, 1.2, "#163f6a", 'opacity=".8"');
        body += C(x + w * .36, cy, step * .27, "#1c4a7b") + C(x + w * .36, cy, step * .22, METAL);
        body += '<path d="M' + (x + w * .36 - step * .15) + " " + (cy + step * .07) + " L" + (x + w * .36 + step * .15) + " " + (cy - step * .07) + '" stroke="#6f777f" stroke-width="3" stroke-linecap="round"/>';
        body += R(x + w * .66, cy - step * .22, w * .3, step * .44, "#10263f", 'rx="2"');
      }
      return { pads: "", body: body, silk: "" };
    },
    tactile: function (b) {
      var x = b[0], y = b[1], w = b[2], pads = "", body = "";
      pads += R(x - 8, y + 4, 12, 12, GOLD) + R(x + w - 4, y + 4, 12, 12, GOLD) + R(x - 8, y + w - 16, 12, 12, GOLD) + R(x + w - 4, y + w - 16, 12, 12, GOLD);
      body += R(x - 5, y + 7, 6, 6, METAL) + R(x + w - 1, y + 7, 6, 6, METAL) + R(x - 5, y + w - 13, 6, 6, METAL) + R(x + w - 1, y + w - 13, 6, 6, METAL);
      body += R(x, y, w, w, METAL, 'rx="2"');
      body += R(x + 3, y + 3, w - 6, w - 6, "none", 'rx="2" stroke="#8c949b" stroke-width=".8"');
      body += C(x + w / 2, y + w / 2, w * .3, "url(#gKnob)");
      body += C(x + w / 2, y + w / 2, w * .3, "none", 'stroke="#000" stroke-opacity=".5" stroke-width="1"');
      return { pads: pads, body: body, silk: "" };
    },
    dip: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], n = o.n || 4, pads = "", body = "";
      var step = w / n;
      for (var i = 0; i < n; i++) {
        var px = x + step * (i + .5);
        pads += R(px - 4, y - 8, 8, 10, GOLD) + R(px - 4, y + h - 2, 8, 10, GOLD);
      }
      body += R(x, y, w, h, "url(#gRed)", 'rx="2"');
      for (var j = 0; j < n; j++) {
        var sx = x + step * j + step * .24;
        body += R(sx, y + h * .2, step * .52, h * .6, "#f3f3f3", 'rx="1"');
        body += R(sx + 1.5, y + h * (j % 2 ? .24 : .5), step * .52 - 3, h * .26, "#d8d8d8", 'rx=".8" stroke="#aaa" stroke-width=".6"');
      }
      body += T(x + 5, y + 8, 6, "ON", "#fff", 'opacity=".9"');
      return { pads: pads, body: body, silk: silkRect(x - 4, y - 4, w + 8, h + 8) };
    },
    led: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x - 3, y - 2, w * .3 + 4, h + 4, GOLD) + R(x + w * .7 - 1, y - 2, w * .3 + 4, h + 4, GOLD);
      body += R(x, y, w, h, "#e9ebe6", 'rx="1"');
      body += R(x + w * .24, y + 1.2, w * .52, h - 2.4, o.color, 'rx="1.2" opacity=".85"');
      body += R(x + w * .3, y + 2, w * .16, h - 4, "#fff", 'opacity=".45" rx="1"');
      var silk = '<path d="M' + (x - 5) + " " + (y - 4) + " V" + (y + h + 4) + '" stroke="' + SILK + '" stroke-width="1.4" opacity=".85"/>';
      return { pads: pads, body: body, silk: silk };
    },
    sma: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x - 9, y + h * .14, 14, h * .72, GOLD) + R(x + w - 5, y + h * .14, 14, h * .72, GOLD);
      body += R(x - 5, y + h * .25, 8, h * .5, METAL) + R(x + w - 3, y + h * .25, 8, h * .5, METAL);
      body += R(x, y, w, h, IC, 'rx="1.5"');
      body += R(x + w * .74, y, w * .1, h, "#a9b0b6");
      body += T(x + w * .38, y + h / 2 + 3, 7, "SS34", "", MARK);
      var silk = '<path d="M' + (x + w + 12) + " " + (y - 4) + " V" + (y + h + 4) + '" stroke="' + SILK + '" stroke-width="1.6" opacity=".85"/>';
      return { pads: pads, body: body, silk: silk };
    },
    fuse: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], pads = "", body = "";
      pads += R(x - 3, y - 2, w * .24 + 4, h + 4, GOLD) + R(x + w * .76 - 1, y - 2, w * .24 + 4, h + 4, GOLD);
      body += R(x, y, w, h, "url(#gFuse)", 'rx="1.5"');
      body += R(x, y, w * .2, h, METAL, 'rx=".8"') + R(x + w * .8, y, w * .2, h, METAL, 'rx=".8"');
      body += T(x + w / 2, y + h / 2 + 2.6, 7, "P050", "#5d541c", 'text-anchor="middle"');
      return { pads: pads, body: body, silk: "" };
    }
  };

  /* ---------- the board ---------- */
  var CER = "url(#gCer)";
  var PARTS = [
    { ref: "U1", fam: "ic", name: "Microcontroller", s2: "QFP-64, marking readable", type: "qfp", b: [425, 225, 150, 150], o: { pins: 16, mark: "STM32F4", mark2: "2617 ARM" }, lbl: [425, 212] },
    { ref: "U2", fam: "ic", name: "Flash memory", s2: "SOIC-8, part number readable", type: "soic", b: [690, 178, 72, 58], o: { mark: "25Q64" } },
    { ref: "U3", fam: "ic", name: "Voltage regulator", s2: "SOT-223, marking read to confirm function", type: "sot223", b: [215, 88, 64, 66] },

    { ref: "J1", fam: "connector", name: "USB-C port", s2: "USB Type-C receptacle", type: "usbc", b: [8, 250, 80, 100], lbl: [30, 238] },
    { ref: "J2", fam: "connector", name: "Pin header", s2: "2 × 10 header, pitch needs a scale reference", type: "header", b: [350, 36, 300, 54], o: { cols: 10, rows: 2 }, lbl: [662, 70] },
    { ref: "J3", fam: "connector", name: "Screw terminal", s2: "3-position terminal block", type: "terminal", b: [900, 396, 96, 144], o: { n: 3 }, lbl: [900, 386] },

    { ref: "C1", fam: "capacitor", name: "Electrolytic capacitor", s2: "Electrolytic, 470 µF 16 V", type: "elcap", b: [124, 284, 92, 92], lbl: [224, 300] },
    { ref: "C2", fam: "capacitor", name: "Electrolytic capacitor", s2: "Electrolytic, 100 µF 25 V", type: "elcap", b: [134, 432, 72, 72], lbl: [214, 446] },
    { ref: "C3", fam: "capacitor", name: "Ceramic capacitor", s2: "Unmarked, so the broad family is kept", type: "chip", b: [392, 190, 22, 12], o: { body: CER } },
    { ref: "C4", fam: "capacitor", name: "Ceramic capacitor", s2: "Unmarked, so the broad family is kept", type: "chip", b: [586, 190, 22, 12], o: { body: CER } },
    { ref: "C5", fam: "capacitor", name: "Ceramic capacitor", s2: "Unmarked, so the broad family is kept", type: "chip", b: [392, 398, 22, 12], o: { body: CER }, lbl: [392, 426] },
    { ref: "C6", fam: "capacitor", name: "Ceramic capacitor", s2: "Unmarked, so the broad family is kept", type: "chip", b: [586, 398, 22, 12], o: { body: CER }, lbl: [586, 426] },
    { ref: "C7", fam: "capacitor", name: "Ceramic capacitor", s2: "Unmarked, so the broad family is kept", type: "chip", b: [600, 262, 13, 26], o: { body: CER }, lbl: [620, 279] },
    { ref: "C8", fam: "capacitor", name: "Ceramic capacitor", s2: "Unmarked, so the broad family is kept", type: "chip", b: [600, 312, 13, 26], o: { body: CER }, lbl: [620, 329] },

    { ref: "R1", fam: "resistor", name: "Chip resistor", s2: "Code 103, read as 10 kΩ", type: "chip", b: [600, 498, 28, 13], o: { code: "103" }, lbl: [638, 508] },
    { ref: "R2", fam: "resistor", name: "Chip resistor", s2: "Code 472, read as 4.7 kΩ", type: "chip", b: [600, 522, 28, 13], o: { code: "472" }, lbl: [638, 532] },
    { ref: "R3", fam: "resistor", name: "Chip resistor", s2: "Code 220, read as 22 Ω", type: "chip", b: [600, 546, 28, 13], o: { code: "220" }, lbl: [638, 556] },
    { ref: "R4", fam: "resistor", name: "Chip resistor", s2: "Code 331, read as 330 Ω", type: "chip", b: [776, 104, 28, 13], o: { code: "331" } },
    { ref: "R5", fam: "resistor", name: "Chip resistor", s2: "Code 331, read as 330 Ω", type: "chip", b: [776, 134, 28, 13], o: { code: "331" }, lbl: [776, 164] },

    { ref: "L1", fam: "inductor", name: "Power inductor", s2: "Shielded, code 4R7, read as 4.7 µH", type: "inductor", b: [300, 196, 64, 64], lbl: [300, 182], o: { code: "4R7" } },

    { ref: "D1", fam: "diode", name: "Schottky diode", s2: "SMA, cathode band visible", type: "sma", b: [72, 142, 52, 26], lbl: [72, 130] },
    { ref: "D2", fam: "diode", name: "Status LED", s2: "LED subtype, 0603, green lens", type: "led", b: [838, 104, 24, 13], o: { color: "#3fbf6e" }, lbl: [870, 114] },
    { ref: "D3", fam: "diode", name: "Power LED", s2: "LED subtype, 0603, red lens", type: "led", b: [838, 134, 24, 13], o: { color: "#e2504a" }, lbl: [870, 144] },

    { ref: "Q1", fam: "transistor", name: "Small-signal MOSFET", s2: "SOT-23, top code read before naming it", type: "sot23", b: [720, 326, 28, 30], lbl: [754, 345] },
    { ref: "Q2", fam: "transistor", name: "Power MOSFET", s2: "DPAK, marking readable", type: "dpak", b: [786, 418, 66, 74], lbl: [786, 406] },

    { ref: "Y1", fam: "timing", name: "Crystal", s2: "HC-49, 16.000 MHz", type: "crystal", b: [460, 440, 80, 28], o: { code: "16.000" }, lbl: [460, 486] },

    { ref: "SW1", fam: "switch", name: "Push button", s2: "Tactile switch, momentary", type: "tactile", b: [692, 474, 58, 58], lbl: [692, 462] },
    { ref: "SW2", fam: "switch", name: "DIP switch", s2: "4-position DIP switch", type: "dip", b: [300, 470, 96, 44], lbl: [300, 456] },

    { ref: "F1", fam: "fuse", name: "Resettable fuse", s2: "PTC, 1206 package", type: "fuse", b: [72, 202, 42, 20], lbl: [120, 216] }
  ];

  // Orthogonal routes; corners are chamfered at 45° when drawn.
  var POWER = [
    "M88 290 H140 V212 H114", "M72 212 H60 V155 H72", "M124 155 H190 V121 H215",
    "M279 121 H332 V196", "M364 228 H425", "M216 330 H300 V260", "M852 455 H900", "M734 356 V455 H786"
  ];
  var SIGNAL = [
    "M440 90 V225", "M462 90 V225", "M484 90 V225", "M516 90 V225", "M538 90 V225", "M560 90 V225",
    "M575 245 H660 V207 H690", "M575 255 H672 V236 H700", "M490 375 V440", "M510 375 V440",
    "M560 375 V504 H600", "M548 375 V528 H600", "M536 375 V478 H580 V552 H600",
    "M628 504 H692", "M575 340 H720", "M440 375 V492 H396",
    "M575 232 H632 V110 H776", "M575 239 H644 V140 H776", "M804 110 H838", "M804 140 H838",
    "M170 376 V432", "M403 196 H425", "M597 196 H575", "M403 404 H425", "M597 404 H575",
    "M300 492 H250 V520 H170 V504", "M762 207 H820 V300 H870 V396", "M425 300 H392 V330 H330"
  ];
  var POURS = [[236, 290, 150, 150], [868, 186, 92, 190], [418, 488, 160, 80]];
  var VIAS = [[140, 212], [190, 121], [332, 196], [300, 260], [660, 207], [672, 236], [632, 110], [644, 140], [734, 455], [580, 478], [250, 492], [170, 520], [820, 300], [870, 300], [392, 330], [330, 330]];

  function pts(d) {
    var t = d.match(/[MHVL]|-?\d+(\.\d+)?/g), p = [], x = 0, y = 0, i = 0;
    while (i < t.length) {
      var c = t[i++];
      if (c === "M" || c === "L") { x = +t[i++]; y = +t[i++]; }
      else if (c === "H") x = +t[i++];
      else if (c === "V") y = +t[i++];
      p.push([x, y]);
    }
    return p;
  }
  function chamfer(d, r) {
    var p = pts(d), s = "M" + p[0][0] + " " + p[0][1];
    for (var i = 1; i < p.length - 1; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1];
      var d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var k = Math.min(r, d1 / 2, d2 / 2);
      s += " L" + r1(b[0] - (b[0] - a[0]) / d1 * k) + " " + r1(b[1] - (b[1] - a[1]) / d1 * k);
      s += " L" + r1(b[0] + (c[0] - b[0]) / d2 * k) + " " + r1(b[1] + (c[1] - b[1]) / d2 * k);
    }
    var e = p[p.length - 1];
    return s + " L" + e[0] + " " + e[1];
  }

  var DEFS =
    '<defs>' +
    '<linearGradient id="gMask" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16603f"/><stop offset="1" stop-color="#0e4a31"/></linearGradient>' +
    '<linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecd08a"/><stop offset="1" stop-color="#b8944c"/></linearGradient>' +
    '<linearGradient id="gMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f4f6"/><stop offset=".55" stop-color="#c4c9ce"/><stop offset="1" stop-color="#8f969d"/></linearGradient>' +
    '<linearGradient id="gPinV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa1a8"/><stop offset=".5" stop-color="#eef0f2"/><stop offset="1" stop-color="#9aa1a8"/></linearGradient>' +
    '<linearGradient id="gPinH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa1a8"/><stop offset=".5" stop-color="#eef0f2"/><stop offset="1" stop-color="#9aa1a8"/></linearGradient>' +
    '<linearGradient id="gIc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33373c"/><stop offset="1" stop-color="#191b1e"/></linearGradient>' +
    '<linearGradient id="gRes" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2c2e"/><stop offset="1" stop-color="#111213"/></linearGradient>' +
    '<linearGradient id="gCer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c49a6a"/><stop offset="1" stop-color="#8f6b45"/></linearGradient>' +
    '<linearGradient id="gInd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#45484d"/><stop offset="1" stop-color="#26282b"/></linearGradient>' +
    '<radialGradient id="gCapTop" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#f5f7f9"/><stop offset=".6" stop-color="#c3c9cf"/><stop offset="1" stop-color="#8d959d"/></radialGradient>' +
    '<radialGradient id="gKnob" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#4a4e53"/><stop offset="1" stop-color="#141618"/></radialGradient>' +
    '<linearGradient id="gUsb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a5acb3"/><stop offset=".4" stop-color="#e6e9ec"/><stop offset="1" stop-color="#9ca3aa"/></linearGradient>' +
    '<linearGradient id="gHeader" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d30"/><stop offset="1" stop-color="#0f1112"/></linearGradient>' +
    '<linearGradient id="gBlue" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a68a8"/><stop offset=".5" stop-color="#3a7fc4"/><stop offset="1" stop-color="#245d98"/></linearGradient>' +
    '<linearGradient id="gRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cf3833"/><stop offset="1" stop-color="#9e2522"/></linearGradient>' +
    '<linearGradient id="gFuse" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dccb57"/><stop offset="1" stop-color="#ab9a35"/></linearGradient>' +
    '<linearGradient id="gLight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>' +
    '<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx=".6" dy="1.8" stdDeviation="1.4" flood-color="#021a0e" flood-opacity=".6"/></filter>' +
    '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter>' +
    '<clipPath id="clipBoard"><rect x="20" y="20" width="960" height="560" rx="14"/></clipPath>' +
    '</defs>';

  // Board markup. includeBodies=false leaves out part bodies, rings and hit areas
  // (used as the 3D top-mask texture, where parts are real meshes).
  function boardMarkup(includeBodies) {
    var h = DEFS, hole = includeBodies ? "var(--bg)" : "#151515";
    // board, edge and copper features under the mask
    h += R(18, 18, 964, 564, "#0a3322", 'rx="15"');
    h += R(20, 20, 960, 560, "url(#gMask)", 'rx="14"');
    h += '<g clip-path="url(#clipBoard)">';
    POURS.forEach(function (p) { h += R(p[0], p[1], p[2], p[3], "#156040", 'rx="6"'); });
    h += '<g fill="none" stroke="#1c6d47" stroke-linecap="round" stroke-linejoin="round">';
    POWER.forEach(function (d) { h += '<path stroke-width="7" d="' + chamfer(d, 10) + '"/>'; });
    SIGNAL.forEach(function (d) { h += '<path stroke-width="2.6" d="' + chamfer(d, 7) + '"/>'; });
    h += "</g>";
    // stitching vias across the pours (tented: bumps under the mask)
    POURS.forEach(function (p) {
      for (var vx = p[0] + 12; vx < p[0] + p[2] - 6; vx += 20)
        for (var vy = p[1] + 12; vy < p[1] + p[3] - 6; vy += 20)
          h += C(vx, vy, 3, "#1f7149") + C(vx, vy, 1.2, "#0f4a31");
    });
    VIAS.forEach(function (v) { h += C(v[0], v[1], 4.4, "url(#gGold)") + C(v[0], v[1], 1.8, "#0b2e1f"); });
    h += R(20, 20, 960, 560, "#000", 'filter="url(#grain)" opacity=".16"');
    h += "</g>";
    // mounting holes and fiducials
    [[48, 48], [952, 48], [48, 552], [952, 552]].forEach(function (p) {
      h += C(p[0], p[1], 14, "url(#gGold)") + C(p[0], p[1], 7.5, hole) + C(p[0], p[1], 7.5, "none", 'stroke="#6e5a2c" stroke-width="1"');
    });
    [[96, 556], [930, 92], [700, 80]].forEach(function (p) { h += C(p[0], p[1], 8, "#0b3424") + C(p[0], p[1], 3.6, "url(#gGold)"); });
    h += '<text class="silk silk-title" x="236" y="566">PCB ATLAS  REV A</text>';
    h += '<text class="silk" x="384" y="566" opacity=".55">2026</text>';

    PARTS.forEach(function (p, i) {
      var b = p.b, pad = 7, col = "var(--f-" + p.fam + ")";
      var g = draw[p.type](b, p.o || {});
      var lx = p.lbl ? p.lbl[0] : b[0], ly = p.lbl ? p.lbl[1] : b[1] - 8;
      if (!includeBodies) {
        h += g.pads + g.silk + '<text class="silk" x="' + lx + '" y="' + ly + '">' + p.ref + "</text>";
        return;
      }
      h += '<g class="part" data-i="' + i + '" data-fam="' + p.fam + '" tabindex="0" role="button" aria-label="' + p.ref + ", " + p.name + '">';
      h += '<g class="art">' + g.pads + '<g filter="url(#sh)">' + g.body + "</g>" + g.silk + "</g>";
      h += '<text class="silk" x="' + lx + '" y="' + ly + '">' + p.ref + "</text>";
      h += '<rect class="ring" x="' + (b[0] - pad) + '" y="' + (b[1] - pad) + '" width="' + (b[2] + pad * 2) + '" height="' + (b[3] + pad * 2) + '" rx="4" stroke="' + col + '" fill="' + col + '"/>';
      h += '<rect class="hit" x="' + (b[0] - pad) + '" y="' + (b[1] - pad) + '" width="' + (b[2] + pad * 2) + '" height="' + (b[3] + pad * 2) + '"/>';
      h += "</g>";
    });
    // soft overhead light across the whole board
    if (includeBodies) h += R(20, 20, 960, 560, "url(#gLight)", 'rx="14" pointer-events="none"');
    return h;
  }
  function build(svg) { svg.innerHTML = boardMarkup(true); }

  // Standalone SVG (loadable as an image) of the bare board for the 3D top mask.
  var SILK_CSS = '<style>.silk{font-family:Geist,Arial,sans-serif;font-size:10px;font-weight:600;letter-spacing:.04em;fill:#eef2ec;opacity:.85}.silk-title{font-size:12px;letter-spacing:.08em;opacity:.8}</style>';
  function maskSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="1000" height="600">' + SILK_CSS + boardMarkup(false) + "</svg>";
  }

  // Label markup for a part, shared by the SVG and 3D boards.
  function tipHTML(i) {
    var p = PARTS[i], f = FAM[p.fam];
    return '<div class="tip-top"><span class="tip-ref">' + p.ref + '</span><span class="tip-name">' + p.name + "</span></div>" +
      "<dl><dt>Stage 1</dt><dd><span class=\"fam\" style=\"--c:var(--f-" + p.fam + ')"><i></i>' + f.name + "</span></dd>" +
      "<dt>Stage 2</dt><dd>" + p.s2 + "</dd></dl>";
  }

  window.PCBData = { tipHTML: tipHTML, PARTS: PARTS, FAMILIES: FAMILIES, POWER: POWER, SIGNAL: SIGNAL, POURS: POURS, VIAS: VIAS, chamfer: chamfer, maskSVG: maskSVG };

  /* ---------- interaction ---------- */
  function init() {
    var svg = document.getElementById("board");
    var stage = document.getElementById("stage");
    var tip = document.getElementById("tip");
    if (!svg || !stage || !tip) return;
    build(svg);

    var parts = Array.prototype.slice.call(svg.querySelectorAll(".part"));
    var current = null, pinned = false, famTimer = null;

    function clearOn() {
      parts.forEach(function (g) { g.classList.remove("on"); });
      svg.classList.remove("has-focus");
    }
    function place(g, instant) {
      var sr = stage.getBoundingClientRect();
      var pr = g.querySelector(".hit").getBoundingClientRect();
      var cx = pr.left + pr.width / 2 - sr.left;
      var top = pr.top - sr.top, bottom = pr.bottom - sr.top;
      var tw = tip.offsetWidth || 260, th = tip.offsetHeight || 120;
      var W = stage.offsetWidth;
      cx = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, cx));
      var below = top - th - 18 < 6;
      if (instant) tip.classList.add("instant");
      tip.classList.toggle("below", below);
      tip.style.left = cx + "px";
      tip.style.top = (below ? bottom : top) + "px";
      if (instant) { void tip.offsetWidth; tip.classList.remove("instant"); }
    }
    function show(g) {
      var wasHidden = !tip.classList.contains("show");
      tip.innerHTML = tipHTML(+g.dataset.i);
      tip.hidden = false;
      clearOn();
      g.classList.add("on");
      svg.classList.add("has-focus");
      place(g, wasHidden);
      requestAnimationFrame(function () { tip.classList.add("show"); });
      current = g;
    }
    function hide() {
      tip.classList.remove("show");
      clearOn();
      current = null; pinned = false;
    }

    parts.forEach(function (g) {
      g.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !pinned) show(g); });
      g.addEventListener("click", function (e) {
        e.stopPropagation();
        if (current === g && pinned) { hide(); return; }
        pinned = true; show(g);
      });
      g.addEventListener("focus", function () { show(g); });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pinned = true; show(g); }
      });
    });
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && !pinned) hide(); });
    svg.addEventListener("focusout", function (e) { if (!svg.contains(e.relatedTarget)) hide(); });
    document.addEventListener("click", function (e) { if (!svg.contains(e.target)) hide(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
    window.addEventListener("resize", function () { if (current) place(current, true); });

    window.PCBBoard = {
      FAMILIES: FAMILIES,
      count: function (fam) { return PARTS.filter(function (p) { return p.fam === fam; }).length; },
      previewFamily: function (fam) {
        if (pinned) return;
        tip.classList.remove("show");
        clearTimeout(famTimer);
        clearOn();
        if (!fam) return;
        parts.forEach(function (g) { g.classList.toggle("on", g.dataset.fam === fam); });
        svg.classList.add("has-focus");
      },
      highlightFamily: function (fam) {
        hide();
        clearTimeout(famTimer);
        parts.forEach(function (g) { g.classList.toggle("on", g.dataset.fam === fam); });
        svg.classList.add("has-focus");
        famTimer = setTimeout(function () { clearOn(); }, 2600);
      }
    };
  }

  // Loaded at the end of <body>, so the board element already exists.
  init();
})();
