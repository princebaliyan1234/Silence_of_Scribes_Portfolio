// ============================================================
//  SILENCE OF SCRIBES — sos-bg.js
//  Closing section ("Ready for your cover?") background: a big, crisp "SOS"
//  in a tall, squared-off sans (traced from the reference lettering).
//  Pale glass at the bottom of the letters, a band of colour (ember orange,
//  amber, crimson, coral, magenta, plum and a small teal accent) sweeping
//  through the top, a thin soft halo around the edges.
//
//  Cursor: a lens follows the pointer (the letters swell and swirl a little under it),
//  colour floods the pale glass where it passes, the halo brightens, the piece leans
//  toward the cursor, moving fast speeds up the colour sweep, a click sends a ripple.
//
//  The letters are drawn once into a texture; a small WebGL shader adds the
//  colour sweep and halo. It only runs while the section is on screen, stands
//  still for "reduce motion", and falls back to a static SVG (in the page)
//  if WebGL is not available.
//  Needs:  <canvas id="sos-canvas"></canvas>  inside  #order
// ============================================================
(function () {
    'use strict';

    var sec = document.getElementById('order');
    var canvas = document.getElementById('sos-canvas');
    if (!sec || !canvas) return;

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) { root.classList.add('no-webgl-sos'); return; }

    // ---------------------------------------------------------------- letter texture
    // Outlines of S, O, S (544 x 276 units). Drawn at CW x CH inside a 2048 x 1024 texture;
    // the empty margin around them leaves room for the halo.
    var LETTERS = [
        'M111,275.02L108,275.44L104,275.52L53,275.55L48,275.09L41,273.94L33.25,271L27.23,268L22,264.45L16.83,260L11.68,254L7.65,248L6.12,245L3.38,237L2.25,232L1.69,228L1.42,224L1.35,188L2,187.03L3,186.57L36,186.65L37.12,187L37.8,188L37.89,223L38.73,228L40.8,233L42.75,236L44.52,238L48,241.21L50,242.4L54,244.21L61,245.44L100,245.47L104,244.67L108,243.29L110.56,242L114,239.68L116,237.68L118.61,234L120.35,231L121.37,228L122.19,224L122.49,220L122.39,188L121.42,183L120,179.15L118.26,176L116.21,173L115,171.71L111.99,169L110,167.67L108,166.7L99.17,163L93,159.99L88,158.1L84,156.18L77,153.4L64,147.63L32,134.01L25,130.39L19.92,127L14.35,122L11.46,119L6.99,113L4.77,109L3.19,105L0.84,97L0.02,91L-0.26,87L-0.31,65L-0.31,52L-0.08,48L0.88,42L3.15,34L5.82,28L9,22.9L12.79,18L17,13.79L21,10.65L27,6.67L33,3.71L39,1.9L48,-0L52,-0.32L105,-0.39L108,-0.26L113,0.85L114.6,1L120,2.52L123,3.6L128,5.84L136,10.77L140,14.02L143,17.19L149.46,26L152.49,32L154.06,36L155.57,42L156.77,52L156.86,87L156,88.5L155,88.73L124,88.7L122,88.65L121,88.29L120.31,87L120.31,54L120.2,52L119.15,47L118.1,44L116.55,41L115.31,39L113.56,37L111,34.71L108,32.72L103,30.77L97,29.62L60,29.72L57,29.82L53,30.75L48,32.77L46,33.94L42.58,37L40.82,39L40,40.08L38.4,43L36.93,47L35.78,52L35.81,79L35.91,84L36.24,87L36.99,91L38.61,95L41.08,99L44,102.08L46.09,104L49,106.14L51,107.13L58,109.92L61,111.45L93,125L107,131.2L111,132.73L119,136.48L125,138.72L129,140.58L136,145L141.03,149L144.39,152L148,156.02L149.45,158L153.2,164L155.16,168L156.14,171L156.85,175L157.32,176L157.69,179L158.52,183L158.82,196L158.78,223L158.43,227L157.81,230L157.49,233L156.57,237L153.75,245L151.58,249L147,255.55L141,261.93L136,265.73L134,267.14L130,269.43L126,271.17L121,272.8L120,273.32L116,274.33Z',
        'M304,275.08L300,275.51L245,275.53L241,275.13L236,274.32L232,273.2L227,271.35L221,268.53L216,265.36L212,262.29L210,260.46L206,256.09L202,250.74L198.79,245L196.65,240L195.63,237L194.62,233L193.34,223L193.35,66L193.45,51L194.76,42L197.26,34L200,28.25L201.92,25L204.7,21L208.07,17L210,15.06L213,12.42L217,9.53L223,5.96L228,3.64L231,2.58L237,0.95L245,-0.32L300,-0.34L308,0.79L314,2.3L318,3.72L319,4.29L321,4.98L324,6.61L332,11.57L334.79,14L339.54,19L344.15,25L347.93,32L349.17,35L351.08,42L352.46,50L352.69,64L352.62,223L352.23,227L351.22,233L349.17,240L346,247L341.18,254L339,256.79L334,261.9L327,267.03L321,270.22L318,271.52L313,273.27L310,274.1Z M295.52,245L299,244.11L304,241.98L307,239.79L310,236.62L312.56,233L313.49,231L314.54,228L315.53,223L315.71,220L315.72,63L315.5,52L314.79,48L313.37,44L312.42,42L311.34,40L309.52,38L307,35.62L304,33.37L298,30.73L293,29.69L257,29.69L252,29.84L249,30.43L245,31.62L243,32.53L241,33.78L237.06,37L235,39.27L232.72,43L231.18,47L230.17,52L229.94,55L229.92,69L229.94,220L230.15,223L230.8,227L231.33,229L232.93,233L234,234.67L236,236.97L240.29,241L244,243.23L247,244.39L253,245.43L293,245.48Z',
        'M497,275.01L492,275.55L437,275.58L435,275.44L432,274.78L429,274.43L425,273.47L421,272.19L417,270.56L413,268.58L405,263.02L400.82,259L396.64,254L392.9,248L391.34,245L388.7,238L387.49,233L386.53,227L386.13,223L386.14,196L386.44,188L387,187.28L388,186.82L393,186.64L420,186.65L422.08,187L422.9,188L423,223L423.47,227L424.66,231L426.2,234L431,239.4L435,242.29L437,243.3L441,244.79L445,245.4L484,245.52L486,245.36L490,244.44L493.56,243L497,241.13L499.62,239L501,237.49L504.37,233L505.34,231L506.44,228L507.25,224L507.34,194L507.16,187L505.87,181L504,177.09L500.37,172L496.79,169L493,166.56L491,165.63L463,153.43L451,148.47L445,145.65L439,143.29L429,138.69L421,135.5L416,133.18L412.1,131L406.16,127L400.16,122L398,119.83L393.79,114L390.61,108L388.91,104L387.52,99L386.93,96L386.01,87L386.08,52L387.42,42L389.67,34L392.47,28L397.68,20L401,16.12L403.2,14L407,10.96L413,7L420,3.59L427,1.33L437,-0.3L492,-0.38L496,-0.09L500,0.61L506,2.21L513,4.88L520,8.59L528,15.22L532,19.68L535.31,24L539.35,32L541.7,39L543.34,48L543.72,52L543.62,87L543,88.3L542,88.63L513,88.69L509,88.61L508,88.39L507.62,88L507.21,87L507.19,56L506.93,52L506,47.04L504.41,43L503.31,41L500.15,37L496,33.56L492,31.51L490,30.78L486,29.88L484,29.67L445,29.77L441,30.4L436,32.31L433,33.98L430,36.32L427,39.6L425.71,42L423.72,47L422.73,52L422.82,87L423.76,92L424.93,95L427,98.6L430.88,103L434,105.43L437,107.12L457,115.7L467,120.25L481,126L490,130.14L494,131.67L499,134.06L510,138.57L516,141.49L521.5,145L524.01,147L530.6,153L532.39,155L535.35,159L540.15,168L541.45,172L542.4,176L543.55,183L543.82,188L543.72,223L543.5,227L542.79,230L542.38,233L540.46,240L539.67,242L536.43,249L533.33,254L528.22,260L523,264.43L520,266.6L517,268.38L511,271.24L506,273.25L502,274.28Z'
    ];
    var SRC_W = 544, SRC_H = 276;
    var TW = 2048, TH = 1024;
    var CW = 1280, K = CW / SRC_W, CH = SRC_H * K;
    var OX = (TW - CW) / 2, OY = (TH - CH) / 2;

    var tex = document.createElement('canvas');
    tex.width = TW; tex.height = TH;
    var t2 = tex.getContext('2d');
    t2.fillStyle = '#000'; t2.fillRect(0, 0, TW, TH);
    t2.save();
    t2.translate(OX, OY); t2.scale(K, K);
    t2.fillStyle = '#fff';
    LETTERS.forEach(function (d) { t2.fill(new Path2D(d), 'evenodd'); });
    t2.restore();

    // two pre-blurred copies for the halo: a tight one and a wide one
    function boxBlur(src, dst, w, h, r, vertical) {
        var inv = 1 / (2 * r + 1), lines = vertical ? w : h, len = vertical ? h : w, step = vertical ? w : 1;
        for (var l = 0; l < lines; l++) {
            var base = vertical ? l : l * w, sum = 0, i;
            for (i = -r; i <= r; i++) sum += (i >= 0 && i < len) ? src[base + i * step] : 0;
            for (i = 0; i < len; i++) {
                dst[base + i * step] = sum * inv;
                var add = i + r + 1, rem = i - r;
                sum += (add < len ? src[base + add * step] : 0) - (rem >= 0 ? src[base + rem * step] : 0);
            }
        }
    }
    function blurredCopy(w, h, radius) {
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d');
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
        x.drawImage(tex, 0, 0, w, h);
        var img = x.getImageData(0, 0, w, h), d = img.data, n = w * h, i;
        var a = new Float32Array(n), b = new Float32Array(n);
        for (i = 0; i < n; i++) a[i] = d[i * 4];
        for (var pass = 0; pass < 3; pass++) { boxBlur(a, b, w, h, radius, false); boxBlur(b, a, w, h, radius, true); }
        for (i = 0; i < n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = a[i]; d[i * 4 + 3] = 255; }
        x.putImageData(img, 0, 0);
        return c;
    }
    var blur1 = blurredCopy(TW / 4, TH / 4, 3);      // tight halo
    var blur2 = blurredCopy(TW / 8, TH / 8, 5);      // wide halo

    // ---------------------------------------------------------------- shaders
    var VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
    var FRAG = [
        '#ifdef GL_FRAGMENT_PRECISION_HIGH',
        'precision highp float;',
        '#else',
        'precision mediump float;',
        '#endif',
        'uniform sampler2D uTex;',
        'uniform sampler2D uB1;',
        'uniform sampler2D uB2;',
        'uniform vec2  uRes;',
        'uniform float uTime;',
        'uniform float uArtW;',     // width of the whole texture on screen, in canvas pixels
        'uniform float uPx;',       // canvas pixels per css pixel
        'uniform float uShift;',    // moves the letters down, in canvas pixels (phones)
        'uniform vec2  uMouse;',    // cursor, canvas pixels from the centre (y up)
        'uniform float uActive;',   // 0..1, how present the cursor is over this section
        'uniform float uEnergy;',   // 0..1, how fast the cursor is moving
        'uniform vec3  uClick;',    // xy = click position (same space as uMouse), z = seconds since the click
        'uniform float uPhase;',    // position of the colour band

        'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        // the letter mask, edges tightened so they stay crisp when the texture is scaled
        'float L(vec2 uv){ return smoothstep(0.38, 0.62, texture2D(uTex, uv).r); }',

        // same colour ramp as the home page gradient
        'vec3 ramp(float x){',
        '  x = fract(x);',
        '  vec3 crimson = vec3(0.91, 0.13, 0.31);',
        '  vec3 orange  = vec3(1.00, 0.42, 0.21);',   // site orange #ff6b35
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
        '  vec2 ps = gl_FragCoord.xy - 0.5 * uRes;',
        // cursor lens: the letters swell and swirl a little under the pointer
        '  vec2 dm = ps - uMouse;',
        '  float rr = length(dm) / (230.0 * uPx);',
        '  float spot = exp(-rr * rr * 1.6) * uActive;',
        '  float sw = spot * (0.10 + 0.25 * uEnergy);',
        '  vec2 p = uMouse + mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * dm;',
        '  p -= dm * spot * 0.16;',
        // click ripple
        '  vec2 dc = ps - uClick.xy;',
        '  float cd = length(dc) + 0.001;',
        '  float wave = cd / uPx - uClick.z * 520.0;',
        '  float ring = exp(-wave * wave / 1800.0) * exp(-uClick.z * 1.5);',
        '  p += dc / cd * ring * 14.0 * uPx;',
        // the whole piece leans toward the cursor
        '  p -= uMouse * 0.025 * uActive;',
        // gentle float + tilt, like a reflection drifting on glass
        '  p.y += uShift;',
        '  p.y -= sin(uTime * 0.55) * 5.0 * uPx;',
        '  float ang = sin(uTime * 0.7) * 0.012 + uMouse.x / uRes.x * 0.03 * uActive;',
        '  p = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p;',
        '  float W = uArtW * (1.0 + 0.008 * sin(uTime * 0.7));',
        '  vec2 uv = vec2(p.x / W + 0.5, 0.5 - p.y * 2.0 / W);',

        '  float m = L(uv);',
        '  float b1 = texture2D(uB1, uv).r;',
        '  float b2 = texture2D(uB2, uv).r;',
        '  float rim = max(m - L(uv + vec2(-0.0012, -0.0024)), 0.0);',    // light catching the top-left edges

        '  float ax = (uv.x * ' + TW.toFixed(1) + ' - ' + OX.toFixed(1) + ') / ' + CW.toFixed(1) + ';',
        '  float vy = clamp((uv.y * ' + TH.toFixed(1) + ' - ' + OY.toFixed(1) + ') / ' + CH.toFixed(1) + ', 0.0, 1.0);',   // 0 = top of the letters, 1 = bottom
        '  vec3 hue = ramp(ax - uPhase + vy * 0.12 + spot * 0.22);',              // the colour band sweeping through
        '  float topW = max(1.0 - smoothstep(0.30, 0.95, vy), spot * 0.8);',   // colour floods the pale glass under the cursor
        '  vec3 pale = mix(vec3(1.0, 0.80, 0.68), vec3(1.0, 0.95, 0.91), vy);',
        '  vec3 letterCol = mix(pale, hue, topW * 0.95);',

        '  vec3 col = letterCol * m;',
        '  vec3 glowCol = mix(hue, vec3(1.0, 0.82, 0.70), smoothstep(0.35, 1.0, vy) * 0.6);',
        '  col += glowCol * (b1 * 0.30 + b2 * 0.30) * (1.0 - m * 0.7) * (1.0 + spot * 1.1 + ring * 0.8);',   // a thin, soft halo
        '  col += vec3(1.0, 0.96, 0.92) * rim * 0.45 * (1.0 + spot * 1.5);',
        '  col *= 1.0 + spot * 0.2 + ring * 0.3;',

        '  col = 1.0 - exp(-col * 1.9);',
        '  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.02;',
        '  gl_FragColor = vec4(max(col, 0.0), 1.0);',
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

    function upload(unit, image) {
        var t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    upload(0, tex); upload(1, blur1); upload(2, blur2);

    var U = {};
    ['uTex', 'uB1', 'uB2', 'uRes', 'uTime', 'uArtW', 'uPx', 'uShift', 'uMouse', 'uActive', 'uEnergy', 'uClick', 'uPhase'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uB1, 1); gl.uniform1i(U.uB2, 2);

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.add('no-webgl-sos'); });

    // ---------------------------------------------------------------- sizing
    function resize() {
        var cssW = canvas.clientWidth || window.innerWidth, cssH = canvas.clientHeight || window.innerHeight;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var s = Math.min(dpr, Math.sqrt(2.2e6 / (cssW * cssH)));      // full sharpness, within a pixel budget
        var W = Math.max(2, Math.round(cssW * s)), H = Math.max(2, Math.round(cssH * s));
        canvas.width = W; canvas.height = H;
        gl.viewport(0, 0, W, H);
        // width of the letters on screen: nearly the full width on phones, up to 1240px on desktop
        var lettersCss = window.innerWidth <= 700 ? cssW * 0.98 : Math.min(cssW * 0.9, 1240);
        // phones: the letters sit below the text block instead of behind it
        var shift = 0, cont = sec.querySelector('.container');
        if (window.innerWidth <= 700 && cont) {
            var artH = lettersCss * SRC_H / SRC_W;
            var want = cont.offsetTop + cont.offsetHeight + 28 + artH / 2;
            var yc = Math.min(Math.max(want, cssH / 2), cssH - artH / 2 - 20);
            shift = yc - cssH / 2;
        }
        gl.uniform1f(U.uShift, shift * s);
        gl.uniform2f(U.uRes, W, H);
        gl.uniform1f(U.uArtW, lettersCss * (TW / CW) * s);
        gl.uniform1f(U.uPx, s);
        pxScale = s;
    }

    // ---------------------------------------------------------------- loop (only while on screen)
    var born = performance.now(), rafId = 0, visible = false, lastNow = born, pxScale = 1;
    var phase = 0, active = 0, energy = 0;
    var ptr = { x: 0, y: 0, inside: false };          // pointer in page (client) coordinates
    var cur = { x: 0, y: 0 }, prev = { x: 0, y: 0 };  // smoothed cursor, canvas pixels from the centre
    var click = { x: 0, y: 0, t0: -1e9 };

    function toCanvas(clientX, clientY, rect) {
        return { x: (clientX - rect.left - rect.width / 2) * pxScale, y: -(clientY - rect.top - rect.height / 2) * pxScale };
    }
    window.addEventListener('pointermove', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.inside = true; }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
        ptr.x = e.clientX; ptr.y = e.clientY; ptr.inside = true;
        var r = canvas.getBoundingClientRect();
        if (e.clientY >= r.top && e.clientY <= r.bottom) {
            var c = toCanvas(e.clientX, e.clientY, r);
            click.x = c.x; click.y = c.y; click.t0 = performance.now();
        }
    }, { passive: true });
    window.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') ptr.inside = false; }, { passive: true });
    window.addEventListener('pointercancel', function () { ptr.inside = false; }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { ptr.inside = false; });

    function draw(now) {
        rafId = 0;
        var dt = Math.min((now - lastNow) / 1000, 0.1); lastNow = now;
        var rect = canvas.getBoundingClientRect();

        // is the pointer over this section? ease the effect in and out
        var over = ptr.inside && ptr.y >= rect.top && ptr.y <= rect.bottom && ptr.x >= rect.left && ptr.x <= rect.right;
        active += ((over ? 1 : 0) - active) * (1 - Math.exp(-dt * 5));
        if (over) {
            var c = toCanvas(ptr.x, ptr.y, rect);
            var k = 1 - Math.exp(-dt * 9);
            cur.x += (c.x - cur.x) * k; cur.y += (c.y - cur.y) * k;
        }
        var sp = Math.hypot(cur.x - prev.x, cur.y - prev.y) / Math.max(dt, 0.001) / pxScale;     // css px per second
        prev.x = cur.x; prev.y = cur.y;
        energy += (Math.min(sp / 1800, 1) - energy) * (1 - Math.exp(-dt * 5));
        phase += dt * (0.085 + energy * 0.35);                                                     // moving fast speeds up the colour sweep

        gl.uniform1f(U.uTime, reduceMotion ? 2.0 : (now - born) / 1000);
        gl.uniform1f(U.uPhase, reduceMotion ? 0.17 : phase);
        gl.uniform2f(U.uMouse, cur.x, cur.y);
        gl.uniform1f(U.uActive, reduceMotion ? 0 : active);
        gl.uniform1f(U.uEnergy, energy);
        gl.uniform3f(U.uClick, click.x, click.y, Math.min((performance.now() - click.t0) / 1000, 99));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (visible && !reduceMotion) rafId = requestAnimationFrame(draw);
    }
    function kick() { if (!rafId) rafId = requestAnimationFrame(draw); }

    window.addEventListener('resize', function () { resize(); kick(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) kick(); });

    resize();
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
            visible = es[0].isIntersecting;
            if (visible) kick();
        }, { rootMargin: '80px' }).observe(sec);
    } else {
        visible = true; kick();
    }
})();