// ============================================================
//  SILENCE OF SCRIBES — gradient-bg.js
//  Home page, FIRST SCREEN ONLY: a radial "burst" of iridescent streaks in the
//  site's ember / amber / crimson / plum palette (with a small cool teal
//  accent), drawn by one WebGL fragment shader.
//
//  Cursor interaction
//   - the burst centre drifts toward the cursor (parallax) and the whole
//     burst turns slightly as you move left / right
//   - streaks bend and swirl around the cursor, and a soft light follows it
//   - moving fast lengthens and brightens the streaks
//   - click / tap sends a ripple through the streaks
//   - with no cursor input it drifts by itself
//
//  Good citizens: pauses when scrolled away, respects "reduce motion",
//  lowers resolution on phones, falls back to a CSS gradient without WebGL.
//  Needs:  <canvas id="gradient-bg"></canvas>  in the page.
// ============================================================
(function () {
    'use strict';

    var canvas = document.getElementById('gradient-bg');
    if (!canvas) return;

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia('(pointer: coarse)').matches;

    var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) { root.classList.add('no-webgl-bg'); return; }

    // ---------------------------------------------------------------- shaders
    var VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';

    var FRAG = [
        '#ifdef GL_FRAGMENT_PRECISION_HIGH',
        'precision highp float;',
        '#else',
        'precision mediump float;',
        '#endif',
        'uniform vec2  uRes;',
        'uniform float uTime;',
        'uniform vec2  uMouse;',    // smoothed cursor, height-normalised, centre = 0
        'uniform vec2  uCenter;',   // centre of the burst
        'uniform float uEnergy;',   // 0..1, how fast the cursor is moving
        'uniform vec3  uClick;',    // xy = click position, z = seconds since the click
        'uniform float uIntro;',    // 0..1, the burst blooming outward at the start

        'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        'float noise(vec2 p){',
        '  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),',
        '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
        '}',
        'mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }',

        // colour ramp: ember orange, amber, crimson, coral, magenta, plum, with a small teal accent
        'vec3 ramp(float x){',
        '  x = fract(x) * 0.93;',
        '  vec3 violet  = vec3(0.30, 0.09, 0.62);',
        '  vec3 crimson = vec3(0.93, 0.13, 0.36);',
        '  vec3 orange  = vec3(1.00, 0.42, 0.13);',   // the site orange #ff6b35
        '  vec3 amber   = vec3(1.00, 0.74, 0.26);',
        '  vec3 coral   = vec3(1.00, 0.36, 0.50);',
        '  vec3 magenta = vec3(0.78, 0.12, 0.62);',
        '  vec3 teal    = vec3(0.05, 0.55, 0.78);',
        '  if (x < 0.12) return mix(violet,  crimson, smoothstep(0.00, 0.12, x));',
        '  if (x < 0.30) return mix(crimson, orange,  smoothstep(0.12, 0.30, x));',
        '  if (x < 0.48) return mix(orange,  amber,   smoothstep(0.30, 0.48, x));',
        '  if (x < 0.64) return mix(amber,   coral,   smoothstep(0.48, 0.64, x));',
        '  if (x < 0.82) return mix(coral,   magenta, smoothstep(0.64, 0.82, x));',
        '  if (x < 0.90) return mix(magenta, teal,    smoothstep(0.82, 0.90, x));',
        '  return mix(teal, violet, smoothstep(0.90, 1.00, x));',
        '}',

        'void main(){',
        '  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;',

        // --- cursor: swirl + gentle bulge around the pointer
        '  vec2 q = p;',
        '  vec2 dm = p - uMouse;',
        '  float md2 = dot(dm, dm);',
        '  float fall = exp(-md2 * 8.0);',
        '  q = uMouse + rot(fall * (0.5 + 1.3 * uEnergy)) * dm;',
        '  q -= dm * fall * (0.06 + 0.16 * uEnergy);',

        // --- click ripple
        '  float age = uClick.z;',
        '  vec2 dc = p - uClick.xy;',
        '  float cd = length(dc) + 0.0001;',
        '  float wave = cd - age * 0.75;',
        '  float ring = exp(-wave * wave * 70.0) * exp(-age * 1.4);',
        '  q += dc / cd * ring * 0.05;',

        // --- the burst: streaks are noise sampled on a circle, so they run along the radius
        '  vec2 d = q - uCenter;',
        '  float r = length(d);',
        '  float a = atan(d.y, d.x) + uTime * 0.025 + uMouse.x * 0.35;',
        '  vec2 dir = vec2(cos(a), sin(a));',
        '  float t = uTime * 0.06;',
        '  float n1 = noise(dir * 6.0 + vec2(r * 0.55, t));',
        '  float n2 = noise(dir * 13.0 + vec2(-r * 0.9, -t * 1.7) + 17.3);',
        '  float n3 = noise(dir * 2.2 + vec2(r * 0.25, t * 0.5) + 5.1);',
        '  float body = n1 * 0.65 + n2 * 0.35;',

        '  float L = (0.75 + 0.95 * n3) * (1.0 + 0.45 * uEnergy) * (0.25 + 0.75 * uIntro);',
        '  float lo = 0.40 + 0.20 * smoothstep(0.10, L * 1.1, r);',     // streaks get thinner toward their tips
        '  float streak = smoothstep(lo, lo + 0.24, body);',
        '  streak = streak * streak * 1.5;',
        '  float core  = smoothstep(0.16, 0.52, length(d * vec2(0.42, 1.0)));',   // dark middle for the text
        '  float taper = 1.0 - smoothstep(L * 0.55, L * 1.3, r);',
        '  float I = streak * core * taper;',

        // --- colour
        '  float h = n3 * 0.9 + n2 * 0.5 + r * 0.35 + uTime * 0.015 + uMouse.y * 0.1;',
        '  vec3 col = ramp(h) * I * 1.45;',
        '  col += vec3(1.0, 0.80, 0.58) * pow(I, 3.0) * 0.22;',                        // hot centre of each streak
        '  float haze = exp(-r * 1.9) * core * 0.35;',
        '  col += ramp(a * 0.15915 + uTime * 0.02 + 0.3) * haze * 0.35;',                // soft glow between streaks
        '  float halo = exp(-md2 * 38.0) * (0.22 + 0.5 * uEnergy);',
        '  col += ramp(uTime * 0.05 + 0.15) * halo;',                                    // light that follows the cursor
        '  col += ramp(0.12) * ring * 0.45;',
        '  col *= 0.35 + 0.65 * uIntro;',
        '  col *= 1.0 - 0.55 * smoothstep(0.7, 1.6, length(p));',                        // darker corners

        '  col = 1.0 - exp(-col * 1.35);',                                                // soft tone-map
        '  col += vec3(0.0235);',                                                        // the site black (#060606)
        '  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.03;',         // film grain
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
    ].join('\n');

    function compile(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            if (window.console) console.warn('gradient-bg:', gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }
    var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { root.classList.add('no-webgl-bg'); return; }

    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { root.classList.add('no-webgl-bg'); return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // one big triangle
    var loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ['uRes', 'uTime', 'uMouse', 'uCenter', 'uEnergy', 'uClick', 'uIntro'].forEach(function (n) {
        U[n] = gl.getUniformLocation(prog, n);
    });

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.add('no-webgl-bg'); });

    // ---------------------------------------------------------------- sizing
    var W = 1, H = 1;
    function resize() {
        var vw = canvas.clientWidth || window.innerWidth, vh = canvas.clientHeight || window.innerHeight;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var s = (coarse ? 0.5 : 0.75) * dpr;
        s = Math.min(s, Math.sqrt(1.1e6 / (vw * vh)));        // never more than about 1.1 million pixels
        W = Math.max(2, Math.round(vw * s));
        H = Math.max(2, Math.round(vh * s));
        canvas.width = W; canvas.height = H;
        gl.viewport(0, 0, W, H);
        gl.uniform2f(U.uRes, W, H);
    }

    // ---------------------------------------------------------------- input
    var tgt = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, prev = { x: 0, y: 0 };
    var energy = 0, lastMove = -1e9;
    var click = { x: 0, y: 0, t0: -1e9 };

    function toSpace(e) {                                   // cursor position relative to the first screen
        var r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left - r.width / 2) / r.height,
                 y: -(e.clientY - r.top - r.height / 2) / r.height };
    }
    window.addEventListener('pointermove', function (e) {
        var p = toSpace(e); tgt.x = p.x; tgt.y = p.y; lastMove = performance.now();
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
        if (canvas.getBoundingClientRect().bottom <= 0) return;      // first screen already scrolled away
        var p = toSpace(e);
        click.x = p.x; click.y = p.y; click.t0 = performance.now();
        tgt.x = p.x; tgt.y = p.y; lastMove = performance.now();
    }, { passive: true });

    // ---------------------------------------------------------------- loop
    var born = performance.now();
    var introStart = born + (root.classList.contains('no-loader') ? 150 : 4300);   // bloom after the loading screen
    var rafId = 0, running = false, lastT = born;
    var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };

    function frame(now) {
        rafId = 0;
        var dt = Math.min((now - lastT) / 1000, 0.1); lastT = now;
        var time = (now - born) / 1000;

        // the canvas is the first screen only: it scrolls away with the page, so stop once it is out of view
        var gone = canvas.getBoundingClientRect().bottom <= 0;

        // cursor (or a slow drift when nobody is moving it)
        var idle = now - lastMove > 3000;
        var gx = tgt.x, gy = tgt.y;
        if (idle) { gx = Math.sin(time * 0.35) * 0.38; gy = Math.cos(time * 0.27) * 0.2; }
        var k = 1 - Math.exp(-dt * 6);
        cur.x += (gx - cur.x) * k; cur.y += (gy - cur.y) * k;
        var sp = Math.hypot(cur.x - prev.x, cur.y - prev.y) / Math.max(dt, 0.001);
        prev.x = cur.x; prev.y = cur.y;
        energy += (clamp(sp * 0.6, 0, 1) - energy) * (1 - Math.exp(-dt * 5));

        var intro = clamp((now - introStart) / 2200, 0, 1);
        intro = 1 - Math.pow(1 - intro, 3);

        gl.uniform1f(U.uTime, time);
        gl.uniform2f(U.uMouse, cur.x, cur.y);
        gl.uniform2f(U.uCenter, cur.x * 0.12, 0.02 + cur.y * 0.08);
        gl.uniform1f(U.uEnergy, energy);
        gl.uniform3f(U.uClick, click.x, click.y, Math.min((now - click.t0) / 1000, 99));
        gl.uniform1f(U.uIntro, intro);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (running && !gone) schedule();               // scrolled past the first screen: stop drawing
        else running = false;
    }
    function schedule() { if (!rafId) rafId = requestAnimationFrame(frame); }
    function start() { if (!running) { running = true; lastT = performance.now(); schedule(); } }
    function stop() { running = false; if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }

    window.addEventListener('resize', function () { resize(); if (!running) schedule(); });
    window.addEventListener('scroll', function () {
        if (!reduceMotion && canvas.getBoundingClientRect().bottom > 0) start();
    }, { passive: true });
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else if (!reduceMotion) start();
    });

    resize();
    if (reduceMotion) {
        // one calm still frame, no animation
        born = performance.now() - 3000; introStart = 0;
        schedule();
    } else {
        start();
    }
})();