import * as THREE from 'three';
import { chips, slider } from '../hud.svelte.ts';
import { edges, lineMat } from '../kit.ts';
import type { StageContext, StageScene } from '../types.ts';

/** The code on the slide, running: hero cube, a camera at z = 5 and the frame it sees. */
export function createCodeExample(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	// A 40 degree camera at z = 5 sees exactly this rectangle at z = 0.
	const cameraZ = 5;
	const halfHeight = Math.tan(THREE.MathUtils.degToRad(20)) * cameraZ;
	const halfWidth = halfHeight * 1.6;
	const corners = [
		new THREE.Vector3(-halfWidth, -halfHeight, 0),
		new THREE.Vector3(halfWidth, -halfHeight, 0),
		new THREE.Vector3(halfWidth, halfHeight, 0),
		new THREE.Vector3(-halfWidth, halfHeight, 0)
	];
	group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners), lineMat(1)));

	const eye = new THREE.Vector3(0, 0, cameraZ);
	const rays: THREE.Vector3[] = [];
	for (const corner of corners) rays.push(eye, corner);
	group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rays), lineMat(0.35)));

	const body = new THREE.Group();
	const casing = edges(new THREE.BoxGeometry(0.7, 0.5, 0.6));
	casing.position.z = 0.3;
	const lens = edges(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 12));
	lens.rotation.x = Math.PI / 2;
	lens.position.z = -0.1;
	body.add(casing, lens);
	body.position.copy(eye);
	group.add(body);

	const frameAnchor = new THREE.Object3D();
	frameAnchor.position.set(0, halfHeight, 0);
	group.add(frameAnchor);
	ctx.labels.add(group, body, 'camera.position.z = 5', 28);
	ctx.labels.add(group, frameAnchor, 'what the renderer draws', -14);

	let running = true;
	let speed = 1;

	return {
		group,
		camera: { position: new THREE.Vector3(6.5, 3.6, 9.5), target: new THREE.Vector3(0, -0.2, 1.8) },
		hero: { parent: group, position: new THREE.Vector3(), scale: 1.5, spin: false },
		enter() {
			ctx.hud.set(
				chips({
					id: 'run',
					label: 'Loop',
					options: ['Running', 'Paused'],
					value: 0,
					onChange: (i) => (running = i === 0)
				}),
				slider({
					id: 'speed',
					label: 'rotation.y +=',
					min: 0,
					max: 3,
					step: 0.1,
					value: speed,
					format: (v) => (v * 0.01).toFixed(3),
					onChange: (v) => (speed = v)
				})
			);
			running = true;
		},
		update(dt) {
			// 0.01 rad per frame at 60 fps is 0.6 rad per second
			if (running) ctx.hero.body.rotation.y += dt * 0.6 * speed;
		}
	};
}
