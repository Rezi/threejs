import * as THREE from 'three';
import { chips, slider } from '../hud.svelte.ts';
import type { StageContext, StageScene } from '../types.ts';

const vertexShader = /* glsl */ `
uniform float uTime;
uniform vec2 uMouse;
uniform float uAmp;
uniform float uDisp;
varying vec2 vUv;
varying vec3 vPos;

void main() {
	vUv = uv;
	vec3 p = position;
	vec2 q = (uv - uMouse) * vec2(5.6, 3.7);
	float d = length(q);
	float ripple = sin(d * 4.0 - uTime * 3.0) * exp(-d * 0.45);
	float swell = sin(uv.x * 5.0 + uTime) * 0.12;
	p.z += uDisp * uAmp * (ripple * 0.55 + swell);
	vPos = p;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform vec2 uMouse;
uniform float uMode;
varying vec2 vUv;
varying vec3 vPos;

void main() {
	if (uMode < 0.5) {
		gl_FragColor = vec4(1.0);
		return;
	}
	vec2 q = (vUv - uMouse) * vec2(5.6, 3.7);
	float d = length(q);
	float rings = smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(d * 7.0 - uTime * 3.0));
	float c = rings;
	if (uMode > 1.5) {
		vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
		n *= gl_FrontFacing ? 1.0 : -1.0;
		float light = dot(n, normalize(vec3(0.4, 0.6, 1.0))) * 0.5 + 0.5;
		c = rings * 0.6 + light * 0.45;
	}
	gl_FragColor = vec4(vec3(c), 1.0);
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
		vertexShader,
		fragmentShader,
		uniforms,
		wireframe: true,
		side: THREE.DoubleSide
	});
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.7, 48, 32), material);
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
