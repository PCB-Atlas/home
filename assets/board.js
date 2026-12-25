/* PCB 7000 — interactive illustrated board.
   Every part is drawn from the PARTS table below; hovering, tapping or focusing
   one outlines it and shows what PCB 7000 would report for it. */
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

  /* ---------- drawing helpers (SVG strings) ---------- */
  function R(x, y, w, h, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function C(cx, cy, r, fill, extra) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function T(x, y, s, txt, fill, extra) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" fill="' + fill + '" font-family="Geist, sans-serif" font-weight="600" ' + (extra || "") + ">" + txt + "</text>";
  }
  var METAL = "#cfd4d8", METAL_D = "#9ea6ad", BLACK = "#1d2023";

  var draw = {
    chip: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x, y, w, h, o.body || BLACK, 'rx="1.5"');
      if (w >= h) { var c = Math.round(w * .22); s += R(x, y, c, h, METAL, 'rx="1"') + R(x + w - c, y, c, h, METAL, 'rx="1"'); }
      else { var c2 = Math.round(h * .22); s += R(x, y, w, c2, METAL, 'rx="1"') + R(x, y + h - c2, w, c2, METAL, 'rx="1"'); }
      if (o.code) s += T(x + w / 2, y + h / 2 + 3, 7, o.code, "#e8e8e8", 'text-anchor="middle"');
      return s;
    },
    qfp: function (b, o) {
      var x = b[0], y = b[1], s0 = b[2], n = o.pins || 16, L = 11, s = "";
      var span = s0 - 2 * L - 16, step = span / (n - 1);
      for (var i = 0; i < n; i++) {
        var p = x + L + 8 + i * step - 1.6, q = y + L + 8 + i * step - 1.6;
        s += R(p, y, 3.2, L + 2, METAL) + R(p, y + s0 - L - 2, 3.2, L + 2, METAL);
        s += R(x, q, L + 2, 3.2, METAL) + R(x + s0 - L - 2, q, L + 2, 3.2, METAL);
      }
      s += R(x + L, y + L, s0 - 2 * L, s0 - 2 * L, BLACK, 'rx="3"');
      s += C(x + L + 12, y + L + 12, 4, "#2c3034");
      s += T(x + s0 / 2, y + s0 / 2 - 2, 11, o.mark || "", "#7d858c", 'text-anchor="middle" letter-spacing=".08em"');
      s += T(x + s0 / 2, y + s0 / 2 + 13, 8, o.mark2 || "", "#5f666c", 'text-anchor="middle"');
      return s;
    },
    soic: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], n = o.pins || 4, L = 9, s = "";
      var step = (w - 16) / (n - 1);
      for (var i = 0; i < n; i++) {
        var p = x + 8 + i * step - 2;
        s += R(p, y, 4, L + 2, METAL) + R(p, y + h - L - 2, 4, L + 2, METAL);
      }
      s += R(x, y + L, w, h - 2 * L, BLACK, 'rx="2"');
      s += C(x + 7, y + L + 7, 2.5, "#2e3236");
      s += T(x + w / 2, y + h / 2 + 3, 8, o.mark || "", "#7d858c", 'text-anchor="middle"');
      return s;
    },
    sot223: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x + w * .2, y, w * .6, h * .26, METAL, 'rx="1"');
      for (var i = 0; i < 3; i++) s += R(x + w * (.17 + i * .29), y + h * .74, w * .1, h * .26, METAL);
      s += R(x, y + h * .2, w, h * .56, BLACK, 'rx="2"');
      s += T(x + w / 2, y + h * .52, 8, "1117", "#7d858c", 'text-anchor="middle"');
      return s;
    },
    sot23: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x + w * .42, y, w * .16, h * .25, METAL);
      s += R(x + w * .12, y + h * .75, w * .16, h * .25, METAL) + R(x + w * .72, y + h * .75, w * .16, h * .25, METAL);
      s += R(x, y + h * .22, w, h * .56, BLACK, 'rx="1.5"');
      return s;
    },
    dpak: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x + w * .08, y, w * .84, h * .3, METAL, 'rx="2"');
      s += R(x + w * .16, y + h * .8, w * .14, h * .2, METAL) + R(x + w * .7, y + h * .8, w * .14, h * .2, METAL);
      s += R(x, y + h * .24, w, h * .58, BLACK, 'rx="2"');
      s += T(x + w / 2, y + h * .58, 8, "N60", "#7d858c", 'text-anchor="middle"');
      return s;
    },
    elcap: function (b, o) {
      var r = b[2] / 2, cx = b[0] + r, cy = b[1] + r, s = "";
      s += C(cx, cy, r, "#24386a");
      s += '<path d="M' + (cx - r * .94) + " " + (cy - r * .34) + " A" + r + " " + r + " 0 0 1 " + (cx - r * .34) + " " + (cy - r * .94) +
           " L" + (cx - r * .26) + " " + (cy - r * .7) + " A" + r * .74 + " " + r * .74 + " 0 0 0 " + (cx - r * .7) + " " + (cy - r * .26) + 'Z" fill="#c9d3e6"/>';
      s += C(cx, cy, r * .74, "#c3c9cf");
      var k = r * .4;
      s += '<path d="M' + (cx - k) + " " + cy + " H" + (cx + k) + " M" + cx + " " + (cy - k) + " V" + (cy + k) + '" stroke="#98a1aa" stroke-width="2.2" stroke-linecap="round"/>';
      s += C(cx, cy, r * .74, "none", 'stroke="#aeb5bc" stroke-width="1"');
      return s;
    },
    inductor: function (b, o) {
      var x = b[0], y = b[1], w = b[2], s = "";
      s += R(x, y, w, w, "#2a2c2e", 'rx="7"');
      s += C(x + w / 2, y + w / 2, w * .3, "none", 'stroke="#b7742f" stroke-width="4"');
      s += C(x + w / 2, y + w / 2, w * .16, "#202224");
      s += T(x + w / 2, y + w - 6, 8, o.code || "", "#8a9096", 'text-anchor="middle"');
      return s;
    },
    crystal: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x, y, w, h, "#c9ced3", 'rx="' + h / 2 + '"');
      s += R(x + 4, y + 4, w - 8, h - 8, "none", 'rx="' + (h / 2 - 4) + '" stroke="#9ea6ad" stroke-width="1.2"');
      s += T(x + w / 2, y + h / 2 + 3, 8, o.code || "", "#5e666d", 'text-anchor="middle"');
      return s;
    },
    usbc: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x, y, w, h, "#b7bdc3", 'rx="6"');
      s += R(x + w * .2, y + h * .2, w * .6, h * .6, "#3b4045", 'rx="' + w * .28 + '"');
      s += R(x + w * .44, y + h * .3, w * .12, h * .4, "#c9ced3", 'rx="2"');
      s += R(x + w - 8, y + 6, 4, h - 12, "#9ea6ad", 'rx="2"');
      return s;
    },
    header: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], cols = o.cols, rows = o.rows, s = "";
      s += R(x, y, w, h, "#17191b", 'rx="3"');
      var px = w / cols, py = h / rows;
      for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) {
        var cx = x + px * (c + .5), cy = y + py * (r + .5);
        s += R(cx - 5, cy - 5, 10, 10, "#d6ae48", 'rx="1.5"') + R(cx - 2.2, cy - 2.2, 4.4, 4.4, "#a88330");
      }
      return s;
    },
    terminal: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], n = o.n || 3, s = "";
      s += R(x, y, w, h, "#2c6db0", 'rx="5"');
      var step = h / n;
      for (var i = 0; i < n; i++) {
        var cy = y + step * (i + .5);
        s += C(x + w * .36, cy, step * .28, METAL) + '<path d="M' + (x + w * .36 - step * .18) + " " + cy + " h" + step * .36 + '" stroke="#7c858d" stroke-width="3" stroke-linecap="round"/>';
        s += R(x + w * .7, cy - step * .2, w * .24, step * .4, "#1b4573", 'rx="2"');
      }
      return s;
    },
    tactile: function (b) {
      var x = b[0], y = b[1], w = b[2], s = "";
      s += R(x - 5, y + 6, 6, 8, METAL) + R(x + w - 1, y + 6, 6, 8, METAL) + R(x - 5, y + w - 14, 6, 8, METAL) + R(x + w - 1, y + w - 14, 6, 8, METAL);
      s += R(x, y, w, w, "#c4c9cd", 'rx="3"');
      s += C(x + w / 2, y + w / 2, w * .3, "#1f2225");
      s += C(x + 6, y + 6, 2, "#9ea6ad") + C(x + w - 6, y + 6, 2, "#9ea6ad") + C(x + 6, y + w - 6, 2, "#9ea6ad") + C(x + w - 6, y + w - 6, 2, "#9ea6ad");
      return s;
    },
    dip: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], n = o.n || 4, s = "";
      s += R(x, y, w, h, "#c4322f", 'rx="3"');
      var step = w / n;
      for (var i = 0; i < n; i++) {
        var sx = x + step * i + step * .25;
        s += R(sx, y + h * .18, step * .5, h * .64, "#f1f1f1", 'rx="1.5"');
        s += R(sx + 1.5, y + h * (i % 2 ? .2 : .48), step * .5 - 3, h * .3, "#e04a46", 'rx="1"');
      }
      return s;
    },
    led: function (b, o) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x, y, w, h, "#e9ece6", 'rx="1.5"');
      s += R(x + w * .26, y + 1.5, w * .48, h - 3, o.color, 'rx="1.5"');
      s += C(x + w / 2, y + h / 2, h * 1.1, o.color, 'opacity=".22"');
      return s;
    },
    sma: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x - 4, y + h * .2, 8, h * .6, METAL) + R(x + w - 4, y + h * .2, 8, h * .6, METAL);
      s += R(x, y, w, h, BLACK, 'rx="2"');
      s += R(x + w * .72, y, w * .1, h, "#b8bec4");
      return s;
    },
    fuse: function (b) {
      var x = b[0], y = b[1], w = b[2], h = b[3], s = "";
      s += R(x, y, w, h, "#d9c44e", 'rx="2"');
      s += R(x, y, w * .2, h, METAL, 'rx="1"') + R(x + w * .8, y, w * .2, h, METAL, 'rx="1"');
      s += T(x + w / 2, y + h / 2 + 3, 7, "PTC", "#6c5f1c", 'text-anchor="middle"');
      return s;
    }
  };

  /* ---------- the board ---------- */
  // bbox = [x, y, w, h]; lbl = designator position override
  var CER = "#b48a5a";
  var PARTS = [
    { ref: "U1", fam: "ic", name: "Microcontroller", s2: "QFP-64 package, top marking readable", type: "qfp", b: [425, 225, 150, 150], o: { pins: 16, mark: "PCB7K", mark2: "M4F 2617" } },
    { ref: "U2", fam: "ic", name: "Flash memory", s2: "SOIC-8 package, part number readable", type: "soic", b: [690, 178, 72, 58], o: { mark: "25Q64" } },
    { ref: "U3", fam: "ic", name: "Voltage regulator", s2: "SOT-223 package. The marking is checked, since the package alone can't confirm what the part does", type: "sot223", b: [215, 88, 64, 66] },

    { ref: "J1", fam: "connector", name: "USB-C port", s2: "USB Type-C receptacle", type: "usbc", b: [8, 250, 80, 100], lbl: [30, 242] },
    { ref: "J2", fam: "connector", name: "Pin header", s2: "2 × 10 header. Pitch needs a scale reference to confirm", type: "header", b: [350, 36, 300, 54], o: { cols: 10, rows: 2 }, lbl: [350, 104] },
    { ref: "J3", fam: "connector", name: "Screw terminal", s2: "3-position terminal block", type: "terminal", b: [900, 396, 96, 144], o: { n: 3 }, lbl: [900, 388] },

    { ref: "C1", fam: "capacitor", name: "Electrolytic capacitor", s2: "Electrolytic, polarity stripe visible, marked 470 µF 16 V", type: "elcap", b: [124, 284, 92, 92] },
    { ref: "C2", fam: "capacitor", name: "Electrolytic capacitor", s2: "Electrolytic, marked 100 µF 25 V", type: "elcap", b: [134, 432, 72, 72] },
    { ref: "C3", fam: "capacitor", name: "Ceramic capacitor", s2: "No visible marking, so the broad family is kept", type: "chip", b: [392, 190, 22, 12], o: { body: CER } },
    { ref: "C4", fam: "capacitor", name: "Ceramic capacitor", s2: "No visible marking, so the broad family is kept", type: "chip", b: [586, 190, 22, 12], o: { body: CER } },
    { ref: "C5", fam: "capacitor", name: "Ceramic capacitor", s2: "No visible marking, so the broad family is kept", type: "chip", b: [392, 398, 22, 12], o: { body: CER } },
    { ref: "C6", fam: "capacitor", name: "Ceramic capacitor", s2: "No visible marking, so the broad family is kept", type: "chip", b: [586, 398, 22, 12], o: { body: CER } },
    { ref: "C7", fam: "capacitor", name: "Ceramic capacitor", s2: "No visible marking, so the broad family is kept", type: "chip", b: [600, 262, 13, 26], o: { body: CER }, lbl: [618, 280] },
    { ref: "C8", fam: "capacitor", name: "Ceramic capacitor", s2: "No visible marking, so the broad family is kept", type: "chip", b: [600, 312, 13, 26], o: { body: CER }, lbl: [618, 330] },

    { ref: "R1", fam: "resistor", name: "Chip resistor", s2: "0603 package, code 103, which reads as 10 kΩ", type: "chip", b: [600, 498, 28, 13], o: { code: "103" }, lbl: [636, 508] },
    { ref: "R2", fam: "resistor", name: "Chip resistor", s2: "0603 package, code 472, which reads as 4.7 kΩ", type: "chip", b: [600, 522, 28, 13], o: { code: "472" }, lbl: [636, 532] },
    { ref: "R3", fam: "resistor", name: "Chip resistor", s2: "0603 package, code 220, which reads as 22 Ω", type: "chip", b: [600, 546, 28, 13], o: { code: "220" }, lbl: [636, 556] },
    { ref: "R4", fam: "resistor", name: "Chip resistor", s2: "LED current limit, code 331, which reads as 330 Ω", type: "chip", b: [776, 104, 28, 13], o: { code: "331" } },
    { ref: "R5", fam: "resistor", name: "Chip resistor", s2: "LED current limit, code 331, which reads as 330 Ω", type: "chip", b: [776, 134, 28, 13], o: { code: "331" }, lbl: [776, 162] },

    { ref: "L1", fam: "inductor", name: "Power inductor", s2: "Shielded, code 4R7, which reads as 4.7 µH", type: "inductor", b: [300, 196, 64, 64], o: { code: "4R7" } },

    { ref: "D1", fam: "diode", name: "Schottky diode", s2: "SMA package, cathode band visible", type: "sma", b: [72, 142, 52, 26] },
    { ref: "D2", fam: "diode", name: "Status LED", s2: "LED subtype, 0603, green lens", type: "led", b: [838, 104, 24, 13], o: { color: "#41d37a" } },
    { ref: "D3", fam: "diode", name: "Power LED", s2: "LED subtype, 0603, red lens", type: "led", b: [838, 134, 24, 13], o: { color: "#ff5a52" }, lbl: [838, 162] },

    { ref: "Q1", fam: "transistor", name: "Small-signal MOSFET", s2: "SOT-23 package. Top code is read before naming the device", type: "sot23", b: [720, 326, 28, 30] },
    { ref: "Q2", fam: "transistor", name: "Power MOSFET", s2: "DPAK package, marking readable", type: "dpak", b: [786, 418, 66, 74] },

    { ref: "Y1", fam: "timing", name: "Crystal", s2: "HC-49 package, marked 16.000 MHz", type: "crystal", b: [460, 440, 80, 28], o: { code: "16.000" } },

    { ref: "SW1", fam: "switch", name: "Push button", s2: "Tactile switch, momentary", type: "tactile", b: [692, 474, 58, 58] },
    { ref: "SW2", fam: "switch", name: "DIP switch", s2: "4-position DIP switch", type: "dip", b: [300, 470, 96, 44] },

    { ref: "F1", fam: "fuse", name: "Resettable fuse", s2: "PTC, 1206 package", type: "fuse", b: [72, 202, 42, 20] }
  ];

  var TRACES = [
    "M88 285 H136 V222 H114", "M93 212 H72 V168", "M124 155 H180 V122 H215",
    "M279 120 H332 V196", "M364 228 H425", "M216 330 H300 V260",
    "M440 90 V225", "M462 90 V225", "M484 90 V225", "M516 90 V225", "M538 90 V225", "M560 90 V225",
    "M575 245 H660 V207 H690", "M490 375 V440", "M510 375 V440",
    "M560 375 V504 H600", "M546 375 V528 H600", "M532 375 V478 H580 V552 H600",
    "M628 504 H692", "M575 340 H720", "M734 356 V455 H786", "M852 455 H900",
    "M440 375 V492 H396", "M575 232 H632 V110 H776", "M575 239 H644 V140 H776",
    "M804 110 H838", "M804 140 H838", "M170 376 V432", "M403 196 H425", "M597 196 H575",
    "M403 404 H425", "M597 404 H575", "M300 492 H250 V520 H170 V504"
  ];
  var VIAS = [[136, 222], [180, 122], [332, 196], [300, 260], [660, 207], [632, 110], [644, 140], [734, 455], [580, 478], [250, 492], [170, 520], [690, 300], [880, 300], [260, 560], [870, 200]];

  function build(svg) {
    var h = "";
    h += '<defs>' +
      '<linearGradient id="mask" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22684a"/><stop offset="1" stop-color="#174f37"/></linearGradient>' +
      '<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '</defs>';
    h += R(20, 20, 960, 560, "url(#mask)", 'rx="22"');
    h += '<g fill="none" stroke="#15462f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">';
    TRACES.forEach(function (d) { h += '<path d="' + d + '"/>'; });
    h += "</g>";
    VIAS.forEach(function (v) { h += C(v[0], v[1], 5.5, "#c08a4a") + C(v[0], v[1], 2.4, "#123a28"); });
    [[48, 48], [952, 48], [48, 552], [952, 552]].forEach(function (p) { h += C(p[0], p[1], 13, "#c08a4a") + C(p[0], p[1], 7.5, "var(--stage-c)"); });
    h += R(20, 20, 960, 560, "url(#sheen)", 'rx="22" pointer-events="none"');
    h += '<text class="silk silk-title" x="790" y="566">PCB 7000  REV A</text>';

    PARTS.forEach(function (p, i) {
      var b = p.b, pad = 7, col = "var(--f-" + p.fam + ")";
      var lx = p.lbl ? p.lbl[0] : b[0], ly = p.lbl ? p.lbl[1] : b[1] - 8;
      h += '<g class="part" data-i="' + i + '" data-fam="' + p.fam + '" tabindex="0" role="button" aria-label="' + p.ref + ", " + p.name + '">';
      h += '<g class="art">' + draw[p.type](b, p.o || {}) + "</g>";
      h += '<text class="silk" x="' + lx + '" y="' + ly + '">' + p.ref + "</text>";
      h += '<rect class="ring" x="' + (b[0] - pad) + '" y="' + (b[1] - pad) + '" width="' + (b[2] + pad * 2) + '" height="' + (b[3] + pad * 2) + '" rx="6" stroke="' + col + '"/>';
      h += '<rect class="hit" x="' + (b[0] - pad) + '" y="' + (b[1] - pad) + '" width="' + (b[2] + pad * 2) + '" height="' + (b[3] + pad * 2) + '"/>';
      h += "</g>";
    });
    svg.innerHTML = h;
  }

  /* ---------- interaction ---------- */
  function init() {
    var svg = document.getElementById("board");
    var stage = document.getElementById("stage");
    var tip = document.getElementById("tip");
    if (!svg || !stage || !tip) return;
    build(svg);

    var parts = Array.prototype.slice.call(svg.querySelectorAll(".part"));
    var current = null, pinned = false, famTimer = null;

    function scaleOf() {
      var r = stage.getBoundingClientRect();
      return r.width / stage.offsetWidth || 1;
    }
    function clearOn() {
      parts.forEach(function (g) { g.classList.remove("on"); });
      svg.classList.remove("has-focus");
    }
    function place(g, instant) {
      var sr = stage.getBoundingClientRect(), k = scaleOf();
      var pr = g.querySelector(".hit").getBoundingClientRect();
      var cx = (pr.left + pr.width / 2 - sr.left) / k;
      var top = (pr.top - sr.top) / k, bottom = (pr.bottom - sr.top) / k;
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
      var p = PARTS[+g.dataset.i], f = FAM[p.fam];
      var wasHidden = tip.hidden || !tip.classList.contains("show");
      tip.innerHTML =
        '<div class="tip-top"><span class="tip-ref">' + p.ref + '</span><span class="tip-name">' + p.name + "</span></div>" +
        "<dl><dt>Stage 1</dt><dd><span class=\"fam\" style=\"--c:var(--f-" + p.fam + ')"><i></i>' + f.name + "</span></dd>" +
        "<dt>Stage 2</dt><dd>" + p.s2 + "</dd></dl>";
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
    window.addEventListener("scroll", function () { if (current) place(current, true); }, { passive: true });

    // One sweep across the board the first time it comes into view.
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && "IntersectionObserver" in window) {
      var order = parts.slice().sort(function (a, b) {
        var pa = PARTS[+a.dataset.i].b, pb = PARTS[+b.dataset.i].b;
        return pa[0] - pb[0];
      });
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        order.forEach(function (g, i) {
          setTimeout(function () { g.classList.add("sweep"); }, 300 + i * 45);
          setTimeout(function () { g.classList.remove("sweep"); }, 300 + i * 45 + 650);
        });
      }, { threshold: .45 });
      io.observe(svg);
    }

    window.PCBBoard = {
      FAMILIES: FAMILIES,
      count: function (fam) { return PARTS.filter(function (p) { return p.fam === fam; }).length; },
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
