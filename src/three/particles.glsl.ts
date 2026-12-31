export const particleVertex = /* glsl */ `
  attribute vec4 aFrom;
  attribute vec4 aTo;
  attribute vec3 aFromColor;
  attribute vec3 aToColor;
  attribute vec4 aMeta; // kind, birth, seed, height

  uniform float uMorph, uFromTree, uToTree;
  uniform float uTime, uGrow, uWood, uBloom, uPetals;
  uniform float uPixels, uDot, uAscii, uAspect, uPointer;
  uniform vec2 uMouse;
  varying vec3 vColor;

  const vec3 CODE_GREEN = vec3(0.373, 0.749, 0.522);
  const float GROUND = ${(-2.35).toFixed(2)};

  bool isKind(float k) { return abs(aMeta.x - k) < 0.5; }

  // Growth, blossom and falling petals. Applies only while the particle is part of the tree.
  void asTree(inout vec4 p, inout vec3 c) {
    float seed = aMeta.z;
    float sway = sin(uTime * 0.7 + p.x * 0.8 + p.z) * 0.035 * aMeta.w * aMeta.w;

    if (isKind(0.0)) {
      p.x += sway;
      p.w *= smoothstep(aMeta.y - 0.002, aMeta.y + 0.03, uGrow);
      float tip = 1.0 - smoothstep(0.0, 0.14, uGrow - aMeta.y);
      vec3 wire = CODE_GREEN * (0.75 + seed * 0.45) + tip * 0.4;
      c = mix(wire, c, smoothstep(0.0, 0.12, uWood * 1.12 - aMeta.w));
    } else if (isKind(1.0)) {
      p.x += sway;
      float open = clamp(uBloom * 1.7 - seed * 0.7, 0.0, 1.0);
      p.w *= open * (1.0 + 0.5 * sin(open * 3.1416));
    } else if (isKind(2.0)) {
      float fall = fract(seed * 13.7 + uTime * (0.045 + seed * 0.05));
      p.y = mix(p.y, GROUND + 0.05, fall);
      p.x += fall * 1.3 + sin(uTime * 1.1 + seed * 40.0) * 0.22 * fall;
      p.z += cos(uTime * 0.9 + seed * 60.0) * 0.3 * fall;
      p.w *= uPetals * smoothstep(0.0, 0.06, fall) * (1.0 - smoothstep(0.92, 1.0, fall));
      p.w *= 0.65 + 0.35 * sin(uTime * 3.0 + seed * 90.0);
    } else if (isKind(3.0)) {
      // Fewer, dimmer characters on the ground while it's drawn as ASCII.
      p.w *= 1.0 - uAscii * step(seed, 0.4);
      c *= 1.0 - 0.4 * uAscii;
    } else if (isKind(6.0) || isKind(7.0)) {
      p.w *= smoothstep(aMeta.y - 0.01, aMeta.y + 0.02, uGrow);
      c = mix(CODE_GREEN * (0.8 + seed * 0.5), c, uWood);
      if (isKind(7.0)) p.w *= 1.0 - uWood;
    }
  }

  void main() {
    vec4 a = aFrom;
    vec4 b = aTo;
    vec3 ca = aFromColor;
    vec3 cb = aToColor;
    if (uFromTree > 0.5) asTree(a, ca);
    if (uToTree > 0.5) asTree(b, cb);

    float seed = aMeta.z;
    float m = clamp(uMorph * 1.45 - seed * 0.45, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec4 p = mix(a, b, m);
    vec3 color = mix(ca, cb, m);

    // Particles arc between shapes instead of travelling in straight lines.
    float mid = sin(m * 3.14159);
    if (!isKind(5.0)) {
      p.xyz += mid * 0.55 * vec3(sin(seed * 71.0 + p.y * 1.4), cos(seed * 47.0 + p.x), sin(seed * 29.0 + p.x * 1.2));
    } else {
      p.w *= 0.7 + 0.3 * sin(uTime * (0.6 + seed) + seed * 50.0);
    }

    vec4 view = modelViewMatrix * vec4(p.xyz, 1.0);
    gl_Position = projectionMatrix * view;

    // Petals and ground characters clear a space around the reader, so the figure stays legible.
    if (uAscii > 0.0 && (isKind(2.0) || isKind(3.0))) {
      vec4 reader = projectionMatrix * modelViewMatrix * vec4(-1.2, GROUND + 0.78, 0.3, 1.0);
      vec4 edge = projectionMatrix * modelViewMatrix * vec4(-1.2, GROUND + 1.78, 0.3, 1.0);
      float unitSize = edge.y / edge.w - reader.y / reader.w;
      vec2 off = (gl_Position.xy / gl_Position.w - reader.xy / reader.w) * vec2(uAspect, 1.0) / unitSize;
      p.w *= mix(1.0, smoothstep(0.85, 1.25, length(off * vec2(0.85, 1.05))), uAscii);
    }

    // The cursor parts nearby particles; loose petals react the most.
    vec2 screen = gl_Position.xy / gl_Position.w;
    vec2 away = (screen - uMouse) * vec2(uAspect, 1.0);
    float d = length(away);
    float push = exp(-d * d * 28.0) * uPointer * (isKind(2.0) ? 0.2 : 0.045);
    gl_Position.xy += (away / max(d, 0.001)) * vec2(1.0 / uAspect, 1.0) * push * gl_Position.w;

    float dist = -view.z;
    color *= mix(1.0, 0.28, smoothstep(11.0, 26.0, dist));
    float near = smoothstep(1.5, 5.0, dist);
    vColor = color * near;

    float size = p.w * uPixels / dist * (1.0 + uAscii * 0.45);
    gl_PointSize = p.w * near < 0.001 ? 0.0 : clamp(size, 1.3, isKind(5.0) ? 2.6 * uDot : isKind(3.0) && uAscii < 0.5 ? 3.4 * uDot : 26.0);
    if (p.w * near < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const particleFragment = /* glsl */ `
  varying vec3 vColor;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    if (dot(q, q) > 0.25) discard;
    gl_FragColor = vec4(vColor, 1.0);
  }
`;

export const ringVertex = /* glsl */ `
  varying vec3 vNormalView;
  void main() {
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ringFragment = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vNormalView;
  void main() {
    float core = 0.8 + 0.2 * abs(vNormalView.z);
    // Premultiplied, to match how the composite pass reads coverage.
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.95) * core * uOpacity, uOpacity);
  }
`;
