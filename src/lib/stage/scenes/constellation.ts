import * as THREE from 'three';
import { circle, edges, wire } from '../kit.ts';
import type { StageContext, StageScene } from '../types.ts';

interface Options {
	/** Rotates the ring of shapes so intro and outro look different. */
	phase: number;
	camera: { position: THREE.Vector3; target: THREE.Vector3 };
}

/** Hero cube surrounded by a slowly turning cloud of wireframe primitives (intro and thank-you). */
export function createConstellation(ctx: StageContext, options: Options): StageScene {
	void ctx;
	const group = new THREE.Group();
	const ring = new THREE.Group();
	group.add(ring);

	const makers: (() => THREE.Object3D)[] = [
		() => wire(new THREE.IcosahedronGeometry(0.8, 1), 0.8),
		() => edges(new THREE.OctahedronGeometry(0.9)),
		() => wire(new THREE.TorusGeometry(0.6, 0.22, 8, 20), 0.8),
		() => edges(new THREE.BoxGeometry(1, 1, 1)),
		() => edges(new THREE.TetrahedronGeometry(1)),
		() => wire(new THREE.ConeGeometry(0.6, 1.3, 7), 0.8),
		() => wire(new THREE.TorusKnotGeometry(0.5, 0.15, 48, 6), 0.8),
		() => edges(new THREE.DodecahedronGeometry(0.8)),
		() => wire(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 8, 1), 0.8)
	];

	const shapes = makers.map((make, i) => {
		const object = make();
		const angle = options.phase + (i / makers.length) * Math.PI * 2;
		const radius = 3.8 + (i % 3) * 0.8;
		const base = new THREE.Vector3(
			Math.cos(angle) * radius,
			Math.sin(i * 1.9) * 2.1,
			Math.sin(angle) * radius
		);
		object.position.copy(base);
		ring.add(object);
		return { object, base, spin: 0.2 + (i % 4) * 0.12, phase: i };
	});

	for (const [radius, tilt] of [
		[3.4, 0.0],
		[4.6, 0.5],
		[5.8, -0.35]
	]) {
		const orbit = circle(radius, 0.18);
		orbit.rotation.x = tilt;
		ring.add(orbit);
	}

	return {
		group,
		camera: options.camera,
		hero: { parent: group, position: new THREE.Vector3(), scale: 2.2 },
		update(dt, time) {
			ring.rotation.y += dt * 0.07;
			for (const shape of shapes) {
				shape.object.rotation.x += dt * shape.spin;
				shape.object.rotation.y += dt * shape.spin * 0.7;
				shape.object.position.y = shape.base.y + Math.sin(time * 0.6 + shape.phase) * 0.18;
			}
		}
	};
}
