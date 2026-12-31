import * as THREE from 'three';
import { poseAt, readJourney } from '../motion/journey';
import { AsciiPass } from './AsciiPass';
import { particleFragment, particleVertex, ringFragment, ringVertex } from './particles.glsl';
import { createShapes, GROUND_Y } from './shapes';

/** Seconds at which each stage of the tree's growth starts and ends. */
const GROWTH = { grow: [0.5, 3.1], wood: [3, 4.6], bloom: [4.3, 6.2], petals: [5.6, 7] } as const;
const GROWTH_END = 7;
const FOV = 35;
const DISTANCE = 12;

const phase = ([from, to]: readonly [number, number], t: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

export interface StageOptions {
  canvas: HTMLCanvasElement;
  still: boolean;
}

export class ParticleStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  private readonly group = new THREE.Group();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly pass: AsciiPass;
  private readonly shapes: ReturnType<typeof createShapes>;
  private readonly attributes = new Map<number, [THREE.BufferAttribute, THREE.BufferAttribute]>();
  private readonly ring: THREE.Mesh<THREE.TorusGeometry, THREE.ShaderMaterial>;
  private readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly mouse = new THREE.Vector2(9, 9);
  private readonly mouseGoal = new THREE.Vector2(9, 9);
  private readonly root = new THREE.Vector3();

  private frame = 0;
  private last = 0;
  private time = 0;
  private growth = 0;
  private u: number;
  private pointer = 0;
  private pointerGoal = 0;
  private from = -1;
  private ratio = 1;
  private slowFrames = 0;
  private narrow = false;
  private size = { w: 1, h: 1 };

  constructor(private readonly options: StageOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas: options.canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // Shaders already work in screen colours.
    this.pass = new AsciiPass();
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    this.shapes = createShapes(small ? 24000 : 62000);
    this.ratio = Math.min(window.devicePixelRatio, small ? 2 : 1.75);

    this.geometry.setAttribute('aMeta', new THREE.BufferAttribute(this.shapes.tree.meta, 4));
    this.points = new THREE.Points(
      this.geometry,
      new THREE.ShaderMaterial({
        vertexShader: particleVertex,
        fragmentShader: particleFragment,
        uniforms: Object.fromEntries(
          ['uMorph', 'uFromTree', 'uToTree', 'uTime', 'uGrow', 'uWood', 'uBloom', 'uPetals', 'uPixels', 'uDot', 'uAscii', 'uAspect', 'uPointer']
            .map((name) => [name, { value: 0 } as THREE.IUniform])
            .concat([['uMouse', { value: this.mouse }]]),
        ),
      }),
    );
    this.points.frustumCulled = false;
    this.group.add(this.points);

    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.055, 12, 160),
      new THREE.ShaderMaterial({
        vertexShader: ringVertex,
        fragmentShader: ringFragment,
        uniforms: { uOpacity: { value: 0 } },
        transparent: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        depthWrite: false,
      }),
    );
    this.scene.add(this.group, this.ring);
    this.camera.position.z = DISTANCE;

    this.u = this.journey();
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    if (options.still) {
      this.growth = GROWTH_END;
      this.time = 20;
      window.addEventListener('scroll', this.drawStill, { passive: true });
      this.drawStill();
    } else {
      window.addEventListener('pointermove', this.onPointer, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onPointerLeave);
      this.start();
    }
  }

  /** With reduced motion, each section holds one still pose instead of moving through them. */
  private journey() {
    const u = readJourney();
    if (!this.options.still) return u;
    return [0, 1.5, 2.55, 3.55, 4.55, 6][Math.min(5, Math.floor(u + 0.35))];
  }

  private readonly resize = () => {
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    if (!w || !h) return;
    this.size = { w, h };
    this.narrow = w / h < 0.9;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(w * this.ratio), Math.round(h * this.ratio), false);
    this.pass.setSize(Math.round(w * this.ratio), Math.round(h * this.ratio), this.ratio, this.narrow);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.options.still) this.drawStill();
  };

  private readonly onVisibility = () => {
    if (this.options.still) return;
    if (document.hidden) cancelAnimationFrame(this.frame);
    else this.start();
  };

  private readonly onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.mouseGoal.set((e.clientX / this.size.w) * 2 - 1, 1 - (e.clientY / this.size.h) * 2);
    if (this.pointer < 0.01) this.mouse.copy(this.mouseGoal);
    this.pointerGoal = 1;
  };

  private readonly onPointerLeave = () => (this.pointerGoal = 0);

  private start() {
    cancelAnimationFrame(this.frame);
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    const goal = this.journey();
    // Anyone who scrolls before the tree is grown gets the rest quickly.
    this.growth = Math.min(GROWTH_END, this.growth + dt * (goal > 0.04 ? 7 : 1));
    this.u += (goal - this.u) * (1 - Math.exp(-dt * 7));
    this.mouse.lerp(this.mouseGoal, 1 - Math.exp(-dt * 9));
    this.pointer += (this.pointerGoal - this.pointer) * (1 - Math.exp(-dt * 5));
    this.draw();
    if (import.meta.env.PROD) this.easeQuality(dt);
    this.frame = requestAnimationFrame(this.tick);
  };

  /** Lowers the resolution a step when a device can't keep up. */
  private easeQuality(dt: number) {
    this.slowFrames = Math.max(0, this.slowFrames + (dt > 0.026 ? 1 : -0.5));
    if (this.slowFrames < 45 || this.ratio <= 0.8) return;
    this.slowFrames = 0;
    this.ratio = Math.max(0.8, this.ratio * 0.8);
    this.resize();
  }

  private readonly drawStill = () => {
    this.u = this.journey();
    this.draw();
  };

  private useShapes(index: number) {
    if (index === this.from) return;
    this.from = index;
    const attribute = (i: number) => {
      const key = i === this.shapes.last ? 0 : i; // The last shape is the first one again.
      let pair = this.attributes.get(key);
      if (!pair) {
        const { points, colors } = this.shapes.get(key);
        this.attributes.set(key, (pair = [new THREE.BufferAttribute(points, 4), new THREE.BufferAttribute(colors, 3)]));
      }
      return pair;
    };
    const [a, ac] = attribute(index);
    const [b, bc] = attribute(index + 1);
    this.geometry.setAttribute('aFrom', a);
    this.geometry.setAttribute('aFromColor', ac);
    this.geometry.setAttribute('aTo', b);
    this.geometry.setAttribute('aToColor', bc);
    this.geometry.setDrawRange(0, a.count);
  }

  private draw() {
    const pose = poseAt(this.u, this.narrow);
    const index = Math.min(this.shapes.last - 1, Math.floor(pose.shape));
    this.useShapes(index);

    const viewH = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
    const viewW = viewH * this.camera.aspect;
    // Wide shapes shrink to fit narrow screens. The split needs the most room.
    const splitness = Math.max(0, 1 - Math.abs(pose.shape - 1));
    const fit = Math.min(1, viewW / (this.narrow ? 6.6 : 6)) * (1 - splitness) + Math.min(1.25, viewW / 11.4) * splitness;
    const settle = 1.12 - 0.12 * phase([4, GROWTH_END + 1], this.growth);

    const u = this.points.material.uniforms;
    u.uMorph.value = pose.shape - index;
    u.uFromTree.value = index === 0 ? 1 : 0;
    u.uToTree.value = index + 1 === this.shapes.last ? 1 : 0;
    u.uTime.value = this.time;
    u.uGrow.value = phase(GROWTH.grow, this.growth) * 1.05;
    u.uWood.value = phase(GROWTH.wood, this.growth);
    u.uBloom.value = phase(GROWTH.bloom, this.growth);
    u.uPetals.value = phase(GROWTH.petals, this.growth);
    u.uDot.value = this.ratio;
    u.uAscii.value = pose.ascii;
    u.uAspect.value = this.camera.aspect;
    u.uPointer.value = this.pointer;
    u.uPixels.value = ((this.size.h * this.ratio) / (2 * Math.tan((FOV * Math.PI) / 360))) * (this.narrow ? 1.25 : 1);

    this.camera.position.z = DISTANCE * settle;
    const drift = Math.sin(this.time * 0.22) * 0.07;
    this.group.position.set((pose.x * viewW) / 2, (pose.y * viewH) / 2, 0);
    this.group.rotation.set(this.pointer * this.mouse.y * -0.03, pose.rotation + drift + this.pointer * this.mouse.x * 0.05, 0);
    this.group.scale.setScalar(pose.zoom * fit);
    this.group.updateMatrixWorld();
    this.camera.updateMatrixWorld();

    this.ring.visible = pose.ring > 0.005;
    this.ring.material.uniforms.uOpacity.value = pose.ring;
    this.ring.position.set((pose.ringX * viewW) / 2, (pose.y * viewH) / 2 + 0.1, -2.2);
    this.ring.scale.setScalar((this.narrow ? fit * pose.zoom * 1.1 : 1.12) * (0.92 + 0.08 * pose.ring));

    // Lets the page place the typed code exactly at the tree's roots.
    this.root.set(0, GROUND_Y, 0).applyMatrix4(this.group.matrixWorld).project(this.camera);
    const style = document.documentElement.style;
    style.setProperty('--root-x', `${((this.root.x + 1) / 2) * this.size.w}px`);
    style.setProperty('--root-y', `${((1 - this.root.y) / 2) * this.size.h}px`);

    const p = this.pass.material.uniforms;
    p.uAscii.value = pose.ascii;
    p.uMouse.value.copy(this.mouse);
    p.uPointer.value = this.pointer;
    this.renderer.setRenderTarget(this.pass.target);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.pass.render(this.renderer);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('scroll', this.drawStill);
    window.removeEventListener('pointermove', this.onPointer);
    document.documentElement.removeEventListener('pointerleave', this.onPointerLeave);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.geometry.dispose();
    this.points.material.dispose();
    this.ring.geometry.dispose();
    this.ring.material.dispose();
    this.pass.dispose();
    this.renderer.dispose();
  }
}
