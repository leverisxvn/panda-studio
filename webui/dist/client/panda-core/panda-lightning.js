// ============================================================================
// React Bits WebGL2 GLSL 300 es Lightning Engine (Source: DavidHDev/react-bits)
// Adapted with horizontal orientation + uFillMask for Ekko Reasoning Effort pill
// ============================================================================
(function (root) {
  'use strict';

  const MAX_BOLTS = 4;

  const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

  const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uPhase;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uSize;
uniform float uThickness;
uniform float uGlow;
uniform float uFlicker;
uniform float uBranches;
uniform float uSpread;
uniform int uBolts;
uniform float uFillEndPx;

out vec4 outColor;

const float TAU = 6.28318530718;
const float PERIOD = 8.0;
const float WARP = 1.95;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float gnoise(vec2 p, float period) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(mod(i, period)), f);
  float b = dot(hash22(mod(i + vec2(1.0, 0.0), period)), f - vec2(1.0, 0.0));
  float c = dot(hash22(mod(i + vec2(0.0, 1.0), period)), f - vec2(0.0, 1.0));
  float d = dot(hash22(mod(i + vec2(1.0, 1.0), period)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float warpField(vec2 q, float base, float reach, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  float period = PERIOD;
  for (int i = 0; i < 7; i++) {
    if (i >= octaves) break;
    float weight = 1.0;
    if (i >= 3) {
      float estimate = abs(base + value * WARP);
      weight = 1.0 - smoothstep(reach * 0.6, reach, estimate);
      if (weight <= 0.0) break;
      reach *= 0.62;
    }
    value += amplitude * gnoise(q, period) * weight;
    q = q * 2.0 + vec2(17.0, 31.0);
    period *= 2.0;
    amplitude *= 0.5;
  }
  return value * WARP;
}

float flickerFn(float seed) {
  float steady = 0.82 + 0.18 * sin(TAU * (uPhase * 13.0 + seed)) * sin(TAU * (uPhase * 7.0 + seed * 1.7));
  float burst = 0.0;
  for (int j = 0; j < 3; j++) {
    float at = hash11(seed * 17.0 + float(j) * 5.3);
    float since = fract(uPhase - at) * 10.0;
    burst += exp(-since * 7.0) * (0.75 + 0.45 * sin(since * 70.0));
  }
  return mix(1.0, steady + burst * 0.85, uFlicker);
}

float glowFn(float d, float width) {
  float reach = d / (width * 3.5);
  return width / (d + width * 0.08) / (1.0 + reach * reach);
}

vec2 gDrift;
float gWidth;
float gCore;
float gPixel;

vec3 bolt(vec2 p, vec2 offset, float seed, float strength, float branches, int octaves) {
  vec2 q = p * uSize + gDrift + offset;
  float warp = warpField(q, p.x, 1.3 * max(1.0, uGlow), octaves) * 0.52;
  float crackle = 0.014 * gnoise(q * 8.0 + vec2(41.0, 7.0), PERIOD * 8.0);
  float x = p.x + warp + crackle;
  float d = abs(x);
  float energy = glowFn(d, gWidth) * strength;
  float core = (1.0 - smoothstep(gCore - gPixel, gCore + gPixel, d)) * min(strength, 1.6);

  for (int k = 0; k < 5; k++) {
    float order = float(k) + 0.5;
    if (order > branches) break;
    float h = seed * 31.0 + float(k) * 13.7;
    float start = mix(-3.6, 3.6, hash11(h));
    float span = mix(0.45, 1.4, hash11(h + 3.0));
    float along = (start - p.y) / span;
    if (along <= 0.0 || along >= 1.0) continue;
    float side = hash11(h + 1.0) > 0.5 ? 1.0 : -1.0;
    float slope = mix(0.32, 0.95, hash11(h + 2.0));
    float off = x - side * slope * (start - p.y);
    if (abs(off) - 0.14 * along > gWidth * 12.0) continue;
    float win = fract(uPhase * 3.0 + hash11(h + 4.0));
    float shown = smoothstep(0.0, 0.04, win) * (1.0 - smoothstep(0.32, 0.48, win));
    float gain = shown * flickerFn(seed + order);
    if (gain <= 0.001) continue;
    vec2 jq = q * 3.0 + vec2(order * 11.0, order * 5.0);
    float jag = (gnoise(jq, PERIOD * 3.0) * 0.11 + gnoise(jq * 3.0 + vec2(5.0, 9.0), PERIOD * 9.0) * 0.03) * along;
    float bd = abs(off - jag);
    float taper = pow(1.0 - along, 1.6) * smoothstep(0.0, 0.2, along);
    energy += glowFn(bd, gWidth * 0.42) * taper * gain;
    core += (1.0 - smoothstep(gCore * 0.65 - gPixel, gCore * 0.65 + gPixel, bd)) * taper * min(gain, 1.0) * 0.8;
  }
  return vec3(energy, core, 0.0);
}

void main() {
  // Mask to filled part of slider pill with smooth electric edge fade
  float mask = 1.0 - smoothstep(uFillEndPx - 4.0, uFillEndPx + 6.0, gl_FragCoord.x);
  if (mask <= 0.002) {
    outColor = vec4(0.0);
    return;
  }

  // Rotate coordinates 90 deg so the vertical React Bits bolt shoots HORIZONTALLY along the pill!
  vec2 uv = (2.0 * gl_FragCoord.xy - uResolution) / uResolution.y;
  vec2 local = vec2(uv.y, -uv.x);

  gPixel = 2.0 / uResolution.y;
  gDrift = vec2(PERIOD * 0.5, PERIOD) * uPhase;
  gWidth = 0.085 * uGlow;
  gCore = 0.036 * uThickness;

  float energy = 0.0;
  float core = 0.0;

  for (int b = 0; b < ${MAX_BOLTS}; b++) {
    if (b >= uBolts) break;
    float seed = float(b) * 7.13 + 0.37;
    float lane = (float(b) - 0.5 * float(uBolts - 1)) * uSpread;
    vec2 p = local - vec2(lane, 0.0);
    float strength = flickerFn(seed);
    vec3 hit = bolt(p, vec2(float(b) * 3.0, float(b) * 5.0), seed, strength, uBranches * 5.0, 6);
    energy += hit.x;
    core += hit.y;
  }

  float e = energy * uIntensity * 0.62;
  float hot = clamp(core + smoothstep(4.5, 16.0, e) * 0.6, 0.0, 1.0);
  vec3 lit = 1.0 - exp(-uColor * e * 0.95);
  vec3 rgb = mix(lit, vec3(1.0), hot);
  float alpha = clamp(max(rgb.r, max(rgb.g, rgb.b)), 0.0, 1.0) * mask;
  outColor = vec4(rgb * mask, alpha);
}
`;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[reactbits-lightning] shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createLightningRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const uNames = [
      'uResolution', 'uPhase', 'uColor', 'uIntensity', 'uSize',
      'uThickness', 'uGlow', 'uFlicker', 'uBranches', 'uSpread', 'uBolts', 'uFillEndPx',
    ];
    const U = Object.fromEntries(uNames.map((n) => [n, gl.getUniformLocation(program, n)]));

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'aPosition');

    let phase = 0.21;

    return {
      render(dt, widthPx, heightPx, dpr, t) {
        const w = Math.max(8, Math.round(widthPx * dpr));
        const h = Math.max(8, Math.round(heightPx * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        // Scale speed, voltage color, bolt count, and branches with slider level t in [0..1]
        const speed = 1.0 + t * 2.2;
        phase = (phase + (dt * speed) / 10) % 1;

        // Color shifts smoothly: electric cyan -> cobalt-indigo -> deep plasma violet
        let r, g, b;
        if (t < 0.4) {
          const k = t / 0.4;
          r = 0.16 + k * 0.22;
          g = 0.72 - k * 0.24;
          b = 1.0;
        } else {
          const k = (t - 0.4) / 0.6;
          r = 0.38 + k * 0.44;
          g = 0.48 - k * 0.26;
          b = 1.0;
        }

        // Fill endpoint matches inset thumb center: 14px + (width - 28px) * t
        const thumbX = 14 + Math.max(0, widthPx - 28) * t;
        const fillEndPx = (thumbX + 6) * dpr;

        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        gl.uniform2f(U.uResolution, w, h);
        gl.uniform1f(U.uPhase, phase);
        gl.uniform3f(U.uColor, r, g, b);
        gl.uniform1f(U.uIntensity, 0.85 + t * 1.25);
        gl.uniform1f(U.uSize, 0.55 + t * 0.35);
        gl.uniform1f(U.uThickness, 0.85 + t * 0.65);
        gl.uniform1f(U.uGlow, 0.85 + t * 0.65);
        gl.uniform1f(U.uFlicker, 0.55 + t * 0.35);
        gl.uniform1f(U.uBranches, 0.3 + t * 0.7);
        gl.uniform1f(U.uSpread, 0.45);
        gl.uniform1i(U.uBolts, t > 0.75 ? 3 : t > 0.35 ? 2 : 1);
        gl.uniform1f(U.uFillEndPx, fillEndPx);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      destroy() {
        try {
          gl.deleteBuffer(buf);
          gl.deleteProgram(program);
        } catch {}
      },
    };
  }

  root.__epReactBitsLightning = { createLightningRenderer };
})(typeof globalThis !== 'undefined' ? globalThis : window);
