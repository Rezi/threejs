import * as THREE from 'three';
import { chips, slider } from '../hud.svelte.ts';
import type { StageContext, StageScene } from '../types.ts';

const vertexShader = /* glsl */ `
uniform float uTime;
uniform vec2 uMouse;
uniform float uAmp;
uniform float uDisp;
out vec2 vUv;

void main() {
	vUv = uv;
	vec3 p = position;
	// the same wave as the fragment shader: crests (sin = 1) are white, troughs (sin = -1) black
	vec2 q = (uv - uMouse) * vec2(5.6, 3.7);
	float d = length(q);
	float wave = sin(d * 7.0 - uTime * 3.0);
	p.z += uDisp * uAmp * 0.25 * wave;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

// Keep the colouring lines identical to the code snippet on the "Programs on the GPU" slide.
// (uv is multiplied by the plane size so the rings stay round on the non-square plane.)
const fragmentShader = /* glsl */ `
uniform float uTime;
uniform vec2 uMouse;
uniform float uMode;
in vec2 vUv;
out vec4 fragColor;

void main() {
	if (uMode < 0.5) {
		fragColor = vec4(1.0); // vertex mode: plain white wireframe
		return;
	}
	vec2 q = (vUv - uMouse) * vec2(5.6, 3.7);
	float d = length(q);
	float wave = 0.5 + 0.5 * sin(d * 7.0 - uTime * 3.0);
	fragColor = vec4(vec3(wave), 1.0);
}`;

/** A displaced grid: vertex shader moves the points, fragment shader paints the pixels. */
export function createShader(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	const uniforms = {
		uTime: { value: 0 },
		uMouse: { value: new THREE.Vector2(0.5, 0.5) },
		uAmp: { value: 1 },
		uDisp: { value: 1 },
		uMode: { value: 0 }
	};
	const material = new THREE.ShaderMaterial({
		// modern GLSL ES 3.0: in / out instead of varying, our own fragColor output
		glslVersion: THREE.GLSL3,
		vertexShader,
		fragmentShader,
		uniforms,
		wireframe: true,
		side: THREE.DoubleSide
	});
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.7, 72, 48), material);
	mesh.rotation.x = -0.95;
	group.add(mesh);

	const targetMouse = new THREE.Vector2(0.5, 0.5);
	let mode = 0;

	function setMode(next: number) {
		mode = next;
		uniforms.uMode.value = next;
		uniforms.uDisp.value = next === 1 ? 0 : 1;
		material.wireframe = next === 0;
	}

	return {
		group,
		camera: { position: new THREE.Vector3(0, 5.2, 9.5), target: new THREE.Vector3(0, -0.3, 0) },
		enter() {
			ctx.hud.set(
				chips({
					id: 'mode',
					label: 'Shader',
					options: ['Vertex', 'Fragment', 'Both'],
					value: mode,
					onChange: setMode
				}),
				slider({
					id: 'amp',
					label: 'Amplitude',
					min: 0.2,
					max: 2.2,
					step: 0.1,
					value: uniforms.uAmp.value,
					format: (v) => v.toFixed(1),
					onChange: (v) => (uniforms.uAmp.value = v)
				})
			);
			setMode(mode);
		},
		update(dt, time) {
			uniforms.uTime.value = time;
			if (ctx.pointer.inside) {
				const hit = ctx.raycast([mesh])[0];
				if (hit?.uv) targetMouse.copy(hit.uv);
			}
			uniforms.uMouse.value.lerp(targetMouse, 1 - Math.exp(-dt * 6));
		},
		dispose() {
			material.dispose();
			mesh.geometry.dispose();
		}
	};
}
