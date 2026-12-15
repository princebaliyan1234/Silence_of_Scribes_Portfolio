// ============================================================
//  SILENCE OF SCRIBES — sos-bg.js
//  Closing section ("Ready for your cover?") background: a big, flat "SOS"
//  in a condensed, squared-rounded sans (straight sides, rounded corners,
//  round-ended S strokes), filled with a flowing gradient in the site palette.
//
//  Look
//   - flat letters with razor-sharp edges, no glow or blur
//   - a gradient (ember orange, amber, crimson, coral, magenta, plum, a little
//     teal) flows through the letters like liquid light
//   - a thin polished-glass bevel and a slow glint sweeping across
//
//  Cursor
//   - ONLY while the cursor (or a finger) is moving over the letters it leaves
//     a thin trail of glossy black ink. The trail lingers for a few seconds,
//     slowly drips down and thins out, then is gone. A still cursor does nothing.
//
//  How: the letter shapes are turned into a distance-field texture once (exact,
//  so edges stay sharp at any size), a small WebGL shader does the rest.
//  It only runs while the section is on screen, stands still for "reduce
//  motion", and falls back to a static SVG (already in the page) without WebGL.
//  Needs:  <canvas id="sos-canvas"></canvas>  inside  #order
// ============================================================
(function () {
    'use strict';

    var sec = document.getElementById('order');
    var canvas = document.getElementById('sos-canvas');
    if (!sec || !canvas) return;

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) { root.classList.add('no-webgl-sos'); return; }

    // ---------------------------------------------------------------- constants
    var TW = 1024, TH = 512;                 // texture size = "art units"; the letters fill roughly 816 x 408 in the middle
    var OX = 32, OY = 46;
    var SR = 12;                              // distance range stored with full precision around the edge (units)
    var HALF = 28;                            // half the stroke width (stroke = 56 units)
    var HW = 92, HH = 176, RC = 40;           // letter centre-line: half width, half height, corner radius
    var CENTRES = [192, 480, 768];            // letter centres across the 960-unit area
    var INK_LIFE = 3600;                      // how long the ink trail lingers (ms)
    var maxVec = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) || 16;
    var NINK = maxVec >= 120 ? 64 : 32;       // ink blobs kept at once (fewer on small GPUs)

    // ---------------------------------------------------------------- letter shapes
    // Each letter is a centre line (stroke is added by the distance field). Corners are rounded;
    // the ends of the S are open, so they get fully round caps.
    function fillet(pts, r, closed) {
        var out = [], n = pts.length, i;
        function norm(x, y) { var l = Math.sqrt(x * x + y * y) || 1; return [x / l, y / l]; }
        for (i = 0; i < n; i++) {
            var cur = pts[i];
            if (!closed && (i === 0 || i === n - 1)) { out.push(cur); continue; }
            var prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
            var v1 = norm(prev[0] - cur[0], prev[1] - cur[1]), v2 = norm(next[0] - cur[0], next[1] - cur[1]);
            var l1 = Math.hypot(prev[0] - cur[0], prev[1] - cur[1]), l2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
            var ang = Math.acos(Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1])));
            var d = Math.min(r / Math.tan(ang / 2), l1 * 0.5, l2 * 0.5);
            var a = [cur[0] + v1[0] * d, cur[1] + v1[1] * d], b = [cur[0] + v2[0] * d, cur[1] + v2[1] * d];
            for (var k = 0; k <= 14; k++) {                       // quadratic curve through the corner
                var t = k / 14, u = 1 - t;
                out.push([u * u * a[0] + 2 * u * t * cur[0] + t * t * b[0], u * u * a[1] + 2 * u * t * cur[1] + t * t * b[1]]);
            }
        }
        if (closed) out.push(out[0]);
        return out;
    }
    function letterLines() {
        var S = [[HW, -104], [HW, -HH], [-HW, -HH], [-HW, -40], [HW, 40], [HW, HH], [-HW, HH], [-HW, 104]];
        var O = [[HW, -HH], [HW, HH], [-HW, HH], [-HW, -HH]];
        var shapes = [fillet(S, RC, false), fillet(O, RC, true), fillet(S, RC, false)];
        return shapes.map(function (pl, i) {
            return pl.map(function (p) { return [OX + CENTRES[i] + p[0], OY + 210 + p[1]]; });
        });
    }

    // ---------------------------------------------------------------- distance field (built once)
    // inside depth = half stroke width - exact distance to the centre line, so there are no pixel stair-steps
    function buildField() {
        var n = TW * TH, best = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n), i;
        for (i = 0; i < n; i++) best[i] = 1e9;
        var REACH = HALF + SR + 3;
        letterLines().forEach(function (line) {
            for (var j = 0; j < line.length - 1; j++) {
                var ax = line[j][0], ay = line[j][1], bx = line[j + 1][0], by = line[j + 1][1];
                var vx = bx - ax, vy = by - ay, vv = vx * vx + vy * vy;
                if (vv < 1e-8) continue;
                var x0 = Math.max(0, Math.floor(Math.min(ax, bx) - REACH)), x1 = Math.min(TW - 1, Math.ceil(Math.max(ax, bx) + REACH));
                var y0 = Math.max(0, Math.floor(Math.min(ay, by) - REACH)), y1 = Math.min(TH - 1, Math.ceil(Math.max(ay, by) + REACH));
                for (var y = y0; y <= y1; y++) {
                    var py = y + 0.5, row = y * TW;
                    for (var x = x0; x <= x1; x++) {
                        var px = x + 0.5;
                        var t = ((px - ax) * vx + (py - ay) * vy) / vv; t = t < 0 ? 0 : t > 1 ? 1 : t;
                        var cx = ax + vx * t, cy = ay + vy * t, dx = px - cx, dy = py - cy, d2 = dx * dx + dy * dy;
                        if (d2 < best[row + x]) { best[row + x] = d2; nx[row + x] = dx; ny[row + x] = dy; }
                    }
                }
            }
        });
        // pack: R = distance near the edge (full precision, crisp edges), B / A = direction pointing out of the letter
        var out = new Uint8Array(n * 4), clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
        for (i = 0; i < n; i++) {
            var dist = Math.sqrt(best[i]), sd = HALF - dist;                 // positive inside the letter
            var dx2 = 0, dy2 = 0;
            if (best[i] < 1e8 && dist > 1e-3) { dx2 = nx[i] / dist; dy2 = ny[i] / dist; }
            var o = i * 4;
            out[o]     = Math.round(clamp(sd / (SR * 2) + 0.5, 0, 1) * 255);
            out[o + 2] = Math.round((dx2 * 0.5 + 0.5) * 255);
            out[o + 3] = Math.round((dy2 * 0.5 + 0.5) * 255);
        }
        return out;
    }

    // ---------------------------------------------------------------- shaders
    var VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
    var FRAG = [
        '#ifdef GL_FRAGMENT_PRECISION_HIGH',
        'precision highp float;',
        '#else',
        'precision mediump float;',
        '#endif',
        'uniform sampler2D uField;',
        'uniform vec2  uRes;',
        'uniform float uTime;',
        'uniform float uArtW;',                  // screen pixels that 1024 art units cover
        'uniform vec4  uInk[' + NINK + '];',     // x, y (art units), radius, strength of each ink blob
        'uniform float uInkOn;',                 // 1 while any ink is alive

        'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        'float noise(vec2 p){',
        '  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
        '}',

        // colours: ember orange, amber, crimson, coral, magenta, plum + a little teal
        'vec3 ramp(float x){',
        '  x = fract(x);',
        '  vec3 crimson = vec3(0.91, 0.13, 0.31);',
        '  vec3 orange  = vec3(1.00, 0.42, 0.21);',
        '  vec3 amber   = vec3(1.00, 0.70, 0.28);',
        '  vec3 coral   = vec3(1.00, 0.35, 0.53);',
        '  vec3 magenta = vec3(0.78, 0.12, 0.63);',
        '  vec3 violet  = vec3(0.43, 0.18, 0.88);',
        '  vec3 teal    = vec3(0.12, 0.71, 0.85);',
        '  if (x < 0.15) return mix(crimson, orange,  smoothstep(0.00, 0.15, x));',
        '  if (x < 0.30) return mix(orange,  amber,   smoothstep(0.15, 0.30, x));',
        '  if (x < 0.45) return mix(amber,   coral,   smoothstep(0.30, 0.45, x));',
        '  if (x < 0.60) return mix(coral,   magenta, smoothstep(0.45, 0.60, x));',
        '  if (x < 0.74) return mix(magenta, violet,  smoothstep(0.60, 0.74, x));',
        '  if (x < 0.84) return mix(violet,  teal,    smoothstep(0.74, 0.84, x));',
        '  if (x < 0.93) return mix(teal,    violet,  smoothstep(0.84, 0.93, x));',
        '  return mix(violet, crimson, smoothstep(0.93, 1.00, x));',
        '}',

        'void main(){',
        '  vec2 fp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - 0.5 * uRes;',
        '  vec2 p = fp / uArtW * 1024.0 + vec2(512.0, 256.0);',      // position in art units (y points down)
        '  float upp = 1024.0 / uArtW;',                             // art units per screen pixel

        '  vec4 T = texture2D(uField, p / vec2(1024.0, 512.0));',
        '  float sd = (T.r - 0.5) * ' + (SR * 2).toFixed(1) + ';',    // distance to the letter edge, positive inside
        '  float cover = smoothstep(-upp * 0.7, upp * 0.7, sd);',     // crisp, about one pixel of anti-aliasing

        '  vec3 col = vec3(0.0);',
        '  if (cover > 0.002) {',
        // ---- the gradient flowing through the letters (bands travel left to right and keep changing shape)
        '    vec2 w = vec2(noise(p * 0.006 + vec2(uTime * 0.10, 0.0)), noise(p * 0.006 + vec2(5.2, uTime * 0.08)));',
        '    float h = p.x * 0.0021 + p.y * 0.0008 + (w.x - 0.5) * 0.6 + (w.y - 0.5) * 0.3 - uTime * 0.075;',
        '    vec3 fill = ramp(h);',
        '    float vy = clamp((p.y - 52.0) / 408.0, 0.0, 1.0);',
        '    fill *= 0.64 + 0.30 * (1.0 - vy);',

        // ---- thin polished-glass bevel along the edges + a slow glint
        '    float bev = 1.0 - smoothstep(0.0, 4.5, sd);',
        '    vec2 dirv = vec2(T.b * 2.0 - 1.0, -(T.a * 2.0 - 1.0));',
        '    vec3 n = normalize(vec3(dirv * bev * 0.95, 1.0));',
        '    vec3 L = normalize(vec3(-0.5, 0.7, 0.55));',
        '    fill *= 0.90 + 0.18 * dot(n, L);',
        '    float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * bev;',
        '    fill += vec3(1.0, 0.95, 0.9) * spec * 0.55;',
        '    fill += ramp(h + 0.35) * bev * 0.12;',
        '    float gs = fract((p.x * 0.8 + p.y * 0.6) * 0.0013 - uTime * 0.045);',
        '    fill += vec3(1.0, 0.95, 0.9) * exp(-pow((gs - 0.5) / 0.03, 2.0)) * 0.16;',
        '    col = fill;',

        // ---- ink trail (only exists while the cursor has just moved over the letters)
        '    if (uInkOn > 0.5) {',
        '      float f = 0.0; vec2 g = vec2(0.0);',
        '      for (int i = 0; i < ' + NINK + '; i++) {',
        '        vec4 s = uInk[i];',
        '        if (s.w > 0.0) {',
        '          vec2 d = p - s.xy; float r2 = s.z * s.z;',
        '          float k = exp(-dot(d, d) / r2) * s.w;',
        '          f += k; g -= 2.0 * d / r2 * k;',
        '        }',
        '      }',
        '      f *= 0.85 + 0.30 * noise(p * 0.06 + vec2(uTime * 0.5, -uTime * 0.35));',    // slightly uneven edges
        '      if (f > 0.02) {',
        '        float aaF = max(length(g) * upp, 0.003);',
        '        float ink = smoothstep(0.5 - aaF, 0.5 + aaF, f);',
        '        vec3 gn = normalize(vec3(-g.x * 55.0, g.y * 55.0, 1.0));',                // surface of a liquid drop (y up)
        '        float sp1 = pow(max(dot(gn, normalize(vec3(-0.45, 0.62, 1.75))), 0.0), 50.0);',
        '        float sp2 = pow(max(dot(gn, normalize(vec3(0.5, -0.4, 1.7))), 0.0), 24.0) * 0.35;',
        '        vec3 inkCol = vec3(0.012, 0.008, 0.02) + vec3(1.0, 0.95, 0.9) * (sp1 * 0.95 + sp2) + ramp(h + 0.5) * pow(1.0 - gn.z, 2.0) * 0.5;',
        '        col = mix(col, inkCol, ink);',
        '        col += ramp(h + 0.55) * exp(-pow((f - 0.5) / (0.07 + aaF), 2.0)) * 0.30;',  // thin coloured film on the ink edge
        '      }',
        '    }',
        '    col = 1.0 - exp(-col * 1.25);',
        '    col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.02;',
        '  }',

        // ---- sit in the background: a soft contact shadow, fade toward the section edges
        '  float sdS = (texture2D(uField, (p + vec2(7.0, 10.0)) / vec2(1024.0, 512.0)).r - 0.5) * ' + (SR * 2).toFixed(1) + ';',
        '  float shadow = smoothstep(-9.0, 3.0, sdS) * 0.45;',
        '  float yy = gl_FragCoord.y / uRes.y;',
        '  float fade = smoothstep(0.0, 0.12, yy) * smoothstep(0.0, 0.10, 1.0 - yy);',
        '  float a = (cover * 0.92 + (1.0 - cover) * shadow) * fade;',
        '  gl_FragColor = vec4(max(col, 0.0) * cover * 0.92 * fade, a);',
        '}'
    ].join('\n');

    function compile(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            if (window.console) console.warn('sos-bg:', gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }
    var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { root.classList.add('no-webgl-sos'); return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { root.classList.add('no-webgl-sos'); return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ['uField', 'uRes', 'uTime', 'uArtW', 'uInk', 'uInkOn'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uField, 0);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.add('no-webgl-sos'); });

    // ---------------------------------------------------------------- sizing
    var cssW = 1, cssH = 1, artCss = 1;
    function resize() {
        cssW = canvas.clientWidth || window.innerWidth; cssH = canvas.clientHeight || window.innerHeight;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var s = Math.min(dpr, Math.sqrt(2.4e6 / (cssW * cssH)));            // sharp, but never more than ~2.4 million pixels
        var W = Math.max(2, Math.round(cssW * s)), H = Math.max(2, Math.round(cssH * s));
        canvas.width = W; canvas.height = H;
        gl.viewport(0, 0, W, H);
        artCss = window.innerWidth <= 700 ? cssW * 2.1 : Math.min(cssW * 1.18, 1500);   // css pixels that 1024 art units cover
        gl.uniform2f(U.uRes, W, H);
        gl.uniform1f(U.uArtW, artCss * s);
    }

    // ---------------------------------------------------------------- cursor ink
    var pts = [], lastU = null, lastV = null;
    var inkBuf = new Float32Array(NINK * 4);

    function toArt(e) {
        var r = canvas.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > r.width || y > r.height) return null;
        return { u: (x - r.width / 2) / artCss * 1024 + 512, v: (y - r.height / 2) / artCss * 1024 + 256 };
    }
    function addBlob(u, v, radius, weight) {
        pts.push({ u: u, v: v, r: radius, w: weight, t: performance.now() });
        if (pts.length > NINK) pts.shift();
    }
    function onMove(e) {
        if (reduceMotion) return;
        var a = toArt(e);
        if (!a) { lastU = null; return; }
        if (lastU === null) { lastU = a.u; lastV = a.v; return; }            // a still cursor leaves nothing
        var dx = a.u - lastU, dy = a.v - lastV, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 6) return;
        var steps = Math.max(1, Math.ceil(dist / 12));
        var rad = 24 + Math.min(dist, 60) * 0.12;                             // small: a thin line, a little fatter when fast
        for (var k = 1; k <= steps; k++) addBlob(lastU + dx * k / steps, lastV + dy * k / steps, rad, 0.30);
        lastU = a.u; lastV = a.v;
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', function (e) {                      // a tap / click leaves one small drop
        if (reduceMotion) return;
        var a = toArt(e);
        if (a) { addBlob(a.u, a.v, 34, 1.1); lastU = a.u; lastV = a.v; }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { lastU = null; });
    window.addEventListener('blur', function () { lastU = null; });

    function updateInk(now) {
        var alive = 0, i;
        for (i = pts.length - 1; i >= 0; i--) if (now - pts[i].t > INK_LIFE) pts.splice(i, 1);
        inkBuf.fill(0);
        for (i = 0; i < pts.length; i++) {
            var p = pts[i], age = (now - p.t) / 1000, life = 1 - (now - p.t) / INK_LIFE;
            var grow = Math.min(age / 0.09, 1); grow = 1 - (1 - grow) * (1 - grow);   // swells quickly, then slowly thins
            inkBuf[i * 4]     = p.u;
            inkBuf[i * 4 + 1] = p.v + 14 * age + 10 * age * age;                      // the ink slowly drips down
            inkBuf[i * 4 + 2] = p.r * (0.6 + 0.4 * grow) * (0.85 + 0.15 * life);
            inkBuf[i * 4 + 3] = p.w * Math.pow(life, 0.8);                            // older parts of the trail thin out first
            alive++;
        }
        return alive;
    }

    // ---------------------------------------------------------------- loop (only while on screen)
    var born = performance.now(), rafId = 0, visible = false, ready = false;
    function draw(now) {
        rafId = 0;
        var alive = reduceMotion ? 0 : updateInk(now);
        gl.uniform1f(U.uTime, reduceMotion ? 2.0 : (now - born) / 1000);
        gl.uniform1f(U.uInkOn, alive ? 1 : 0);
        if (alive) gl.uniform4fv(U.uInk, inkBuf);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (visible && !reduceMotion) rafId = requestAnimationFrame(draw);
    }
    function kick() { if (ready && !rafId) rafId = requestAnimationFrame(draw); }

    function init() {
        if (ready) return;
        var data = buildField();                                             // built once, just before the section comes into view
        var t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ready = true;
        resize();
        kick();
    }

    window.addEventListener('resize', function () { if (ready) { resize(); kick(); } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) kick(); });

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
            visible = es[0].isIntersecting;
            if (visible) { init(); kick(); }
        }, { rootMargin: '700px 0px' }).observe(sec);
    } else {
        visible = true; init();
    }
})();