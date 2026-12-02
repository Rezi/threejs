import * as THREE from 'three';
import { dotsMaterial, edges } from './kit.ts';

/**
 * The recurring hero cube. `group` is the pose (position/scale, reparented between
 * slides); `body` spins inside it.
 */
export class Hero {
	readonly group = new THREE.Group();
	readonly body = new THREE.Group();

	constructor() {
		const outer = edges(new THREE.BoxGeometry(1, 1, 1));
		const inner = edges(new THREE.BoxGeometry(0.5, 0.5, 0.5), 0.35);

		const corners: number[] = [];
		for (const x of [-0.5, 0.5])
			for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push(x, y, z);
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
		const dots = new THREE.Points(geometry, dotsMaterial(7));

		this.body.add(outer, inner, dots);
		this.body.rotation.set(0.5, 0.6, 0);
		this.group.add(this.body);
		this.group.visible = false;
	}

	spin(dt: number) {
		this.body.rotation.y += dt * 0.5;
		this.body.rotation.x += dt * 0.18;
	}
}
