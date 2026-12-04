import * as THREE from 'three';
import { chips, readout, slider } from '../hud.svelte.ts';
import { handle } from '../kit.ts';
import type { Draggable, StageContext, StageScene } from '../types.ts';

const vertexShader = /* glsl */ `
out vec2 vPos;
void main() {
	vPos = position.xy;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/*
 * A real GPU rasterizer is fixed-function hardware, so we emulate its coverage rule here:
 * snap each fragment to a big "pixel", ask whether that pixel's centre is inside the triangle,
 * and if so shade it with brightness interpolated between the three vertices.
 */
const fragmentShader = /* glsl */ `
uniform vec2 uA;
uniform vec2 uB;
uniform vec2 uC;
uniform vec3 uBright;
uniform float uPixel;
uniform float uMode;
in vec2 vPos;
out vec4 fragColor;

float edgeFn(vec2 a, vec2 b, vec2 p) {
	return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

void main() {
	if (uMode < 0.5) discard;

	bool chunky = uPixel > 0.075;
	vec2 p = vPos;
	vec2 cell = vec2(0.0);
	if (chunky) {
		p = (floor(vPos / uPixel) + 0.5) * uPixel;
		cell = fract(vPos / uPixel);
	}

	float area = edgeFn(uA, uB, uC);
	float w0 = edgeFn(uB, uC, p) / area;
	float w1 = edgeFn(uC, uA, p) / area;
	float w2 = edgeFn(uA, uB, p) / area;
	if (w0 < 0.0 || w1 < 0.0 || w2 < 0.0) discard;

	float c = uMode < 1.5 ? 1.0 : dot(vec3(w0, w1, w2), uBright);

	if (chunky && uPixel > 0.12) {
		vec2 d = min(cell, 1.0 - cell);
		c *= 1.0 - 0.9 * step(min(d.x, d.y), 0.05);
	}
	fragColor = vec4(vec3(c), 1.0);
}`;

const LIMIT = { x: 4.2, y: 2.9 };

/** One triangle: drag its three vertices, then step through vertex -> rasterize -> fragment. */
export function createPipeline(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	// Brightness is plain per-vertex data (like a colour attribute), unrelated to position:
	// the darkest corner starts at the top so nobody reads it as "height".
	const corners = [
		new THREE.Vector2(0.3, 2.3),
		new THREE.Vector2(-2.4, -1.6),
		new THREE.Vector2(2.5, -1.2)
	];
	const brightness = [0.15, 0.55, 1.0];
	const names = ['A', 'B', 'C'];

	const uniforms = {
		uA: { value: corners[0] },
		uB: { value: corners[1] },
		uC: { value: corners[2] },
		uBright: { value: new THREE.Vector3(...brightness) },
		uPixel: { value: 0.3 },
		uMode: { value: 0 }
	};
	const material = new THREE.ShaderMaterial({
		// modern GLSL ES 3.0: in / out instead of varying, our own fragColor output
		glslVersion: THREE.GLSL3,
		vertexShader,
		fragmentShader,
		uniforms,
		side: THREE.DoubleSide
	});
	const canvas = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 6.8), material);
	group.add(canvas);

	const outlineGeometry = new THREE.BufferGeometry();
	outlineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
	const outline = new THREE.LineLoop(
		outlineGeometry,
		new THREE.LineBasicMaterial({ color: 0xffffff })
	);
	outline.frustumCulled = false;
	group.add(outline);

	const dots = corners.map((corner) => {
		const dot = handle(0.12);
		dot.position.set(corner.x, corner.y, 0.06);
		group.add(dot);
		return dot;
	});
	dots.forEach((dot, i) =>
		ctx.labels.add(group, dot, `${names[i]} · brightness ${brightness[i].toFixed(2)}`, -22)
	);

	let mode = 0;
	let pixel = 0.3;
	let readouts: Record<'vertices' | 'fragments', ReturnType<typeof readout>> | null = null;

	function edgeFn(a: THREE.Vector2, b: THREE.Vector2, p: THREE.Vector2) {
		return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
	}

	function countFragments(): string {
		if (mode === 0) return '0';
		if (pixel <= 0.075) return 'one per pixel';
		const p = new THREE.Vector2();
		const area = edgeFn(corners[0], corners[1], corners[2]);
		let n = 0;
		for (let x = Math.floor(-4.8 / pixel); x < Math.ceil(4.8 / pixel); x++) {
			for (let y = Math.floor(-3.4 / pixel); y < Math.ceil(3.4 / pixel); y++) {
				p.set((x + 0.5) * pixel, (y + 0.5) * pixel);
				const w0 = edgeFn(corners[1], corners[2], p) / area;
				const w1 = edgeFn(corners[2], corners[0], p) / area;
				const w2 = edgeFn(corners[0], corners[1], p) / area;
				if (w0 >= 0 && w1 >= 0 && w2 >= 0) n++;
			}
		}
		return String(n);
	}

	function refresh() {
		const attr = outlineGeometry.getAttribute('position') as THREE.BufferAttribute;
		corners.forEach((c, i) => attr.setXYZ(i, c.x, c.y, 0.03));
		attr.needsUpdate = true;
		dots.forEach((dot, i) => dot.position.set(corners[i].x, corners[i].y, 0.06));
		if (readouts) readouts.fragments.value = countFragments();
	}
	refresh();

	function setMode(next: number) {
		mode = next;
		uniforms.uMode.value = next;
		refresh();
	}

	const world = new THREE.Vector3();
	const draggables: Draggable[] = dots.map((dot, i) => ({
		object: dot,
		plane: new THREE.Vector3(0, 0, 1),
		onDrag: (w) => {
			group.worldToLocal(world.copy(w));
			corners[i].set(
				THREE.MathUtils.clamp(world.x, -LIMIT.x, LIMIT.x),
				THREE.MathUtils.clamp(world.y, -LIMIT.y, LIMIT.y)
			);
			refresh();
		}
	}));

	return {
		group,
		camera: { position: new THREE.Vector3(0, 0, 12.5), target: new THREE.Vector3(0, 0, 0) },
		draggables,
		enter() {
			const [stage, , vertices, fragments] = ctx.hud.set(
				chips({
					id: 'stage',
					label: 'Stage',
					options: ['1 Vertices', '2 Rasterize', '3 Fragments'],
					value: mode,
					onChange: (i) => setMode(i)
				}),
				slider({
					id: 'pixel',
					label: 'Pixel size',
					min: 0.06,
					max: 0.6,
					step: 0.02,
					value: pixel,
					format: (v) => (v <= 0.075 ? 'tiny' : v.toFixed(2)),
					onChange: (v) => {
						pixel = v;
						uniforms.uPixel.value = v;
						refresh();
					}
				}),
				readout({ id: 'vertices', label: 'Vertex runs', value: '3' }),
				readout({ id: 'fragments', label: 'Fragment runs', value: '' })
			);
			void stage;
			readouts = { vertices, fragments };
			refresh();
		},
		exit() {
			readouts = null;
		},
		dispose() {
			material.dispose();
		}
	};
}
