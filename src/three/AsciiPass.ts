import * as THREE from 'three';

/** Characters from lightest to densest. Rows: neutral, code (green and wood), blossom. */
const ROWS = [' .·:-=+*xoX#%@', ' .:;/|\\!<>{}[#', " .'·*,o*%8&8@@"];
const GLYPH_W = 32;
const GLYPH_H = 52;

function glyphTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = GLYPH_W * ROWS[0].length;
  canvas.height = GLYPH_H * ROWS.length;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.font = `500 ${GLYPH_H * 0.86}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ROWS.forEach((row, y) =>
    [...row].forEach((char, x) => ctx.fillText(char, (x + 0.5) * GLYPH_W, (y + 0.54) * GLYPH_H)),
  );
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

/** Draws the finished scene to the screen, as particles, as coloured ASCII, or part-way between. */
export class AsciiPass {
  private readonly glyphs = glyphTexture();
  private readonly camera = new THREE.Camera();
  private readonly scene = new THREE.Scene();
  readonly target = new THREE.WebGLRenderTarget(4, 4, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  readonly material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uScene: { value: this.target.texture },
      uGlyphs: { value: this.glyphs },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uCell: { value: new THREE.Vector2(8, 13) },
      uAscii: { value: 1 },
      uMouse: { value: new THREE.Vector2(9, 9) },
      uPointer: { value: 0 },
      uBackground: { value: new THREE.Vector3(0x17 / 255, 0x0d / 255, 0x16 / 255) },
    },
    vertexShader: /* glsl */ `
      void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uScene, uGlyphs;
      uniform vec2 uResolution, uCell, uMouse;
      uniform float uAscii, uPointer;
      uniform vec3 uBackground;
      out vec4 outColor;
      const float CHARS = ${ROWS[0].length.toFixed(1)};
      const float ROW_COUNT = ${ROWS.length.toFixed(1)};

      float step1(float d) { return smoothstep(0.08, 0.2, d); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

      void main() {
        vec2 uv = gl_FragCoord.xy / uResolution;
        vec4 glow = textureLod(uScene, uv, 5.0) * 0.6 + textureLod(uScene, uv, 6.5) * 0.4;

        vec4 raw = textureLod(uScene, uv, 0.0);
        vec3 plain = uBackground * (1.0 - raw.a) + raw.rgb + glow.rgb * 0.38;

        vec2 cell = floor(gl_FragCoord.xy / uCell);
        vec2 inside = fract(gl_FragCoord.xy / uCell);
        vec2 centre = (cell + 0.5) * uCell / uResolution;
        float lod = log2(uCell.x) - 0.6;
        vec2 step = vec2(0.0, uCell.y * 0.24) / uResolution;
        vec4 s = 0.5 * (textureLod(uScene, centre + step, lod) + textureLod(uScene, centre - step, lod));

        vec3 hue = s.rgb / max(s.a, 0.001);
        float bright = max(hue.r, max(hue.g, hue.b));
        float cover = 1.0 - exp(-s.a * 3.0);
        float density = cover * mix(0.3, 1.02, bright * bright);
        density += (hash(cell) - 0.5) * 0.12 * step1(density);
        float index = clamp(floor(density * CHARS), 0.0, CHARS - 1.0);

        float row = 0.0;
        if (hue.g > hue.r * 1.12 || hue.b < hue.r * 0.62) row = 1.0;
        else if (hue.g < hue.r * 0.78) row = 2.0;

        vec2 glyphUv = vec2((index + inside.x) / CHARS, (row + 1.0 - inside.y) / ROW_COUNT);
        float ink = texture(uGlyphs, glyphUv).a;
        vec2 toMouse = (uv * 2.0 - 1.0 - uMouse) * vec2(uResolution.x / uResolution.y, 1.0);
        float lift = 1.0 + exp(-dot(toMouse, toMouse) * 14.0) * 0.5 * uPointer;
        // A little colour behind each character gives the forms mass; saturation keeps them apart.
        float grey = dot(hue, vec3(0.333));
        vec3 rich = max(vec3(0.0), mix(vec3(grey), hue, 1.45));
        vec3 ascii = uBackground + rich * (ink * (0.6 + 0.7 * cover) * lift + cover * cover * 0.2) + glow.rgb * 0.24;

        outColor = vec4(mix(plain, ascii, uAscii), 1.0);
      }
    `,
  });

  constructor() {
    const quad = new THREE.BufferGeometry();
    quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mesh = new THREE.Mesh(quad, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  setSize(width: number, height: number, ratio: number, narrow: boolean) {
    this.target.setSize(width, height);
    this.material.uniforms.uResolution.value.set(width, height);
    const cell = narrow ? 4.5 : 5.5;
    this.material.uniforms.uCell.value.set(cell * ratio, cell * 1.62 * ratio);
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.target.dispose();
    this.glyphs.dispose();
    this.material.dispose();
  }
}
