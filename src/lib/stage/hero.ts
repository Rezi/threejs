import * as THREE from 'three';
import { dotsMaterial, edges, lineMat } from './kit.ts';

/** Flat 5-point star outline in the XY plane. */
function starOutline(outer: number, inner: number): THREE.LineLoop {
	const points: THREE.Vector3[] = [];
	for (let i = 0; i < 10; i++) {
		const r = i % 2 === 0 ? outer : inner;
		const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
		points.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
	}
	return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), lineMat(1));
}

/**
 * The recurring hero: a wireframe Christmas tree (about 1 unit wide, 1.4 tall, centred on
 * the origin). `group` is the pose (position/scale, reparented between slides); `body` spins
 * inside it around the vertical axis so the tree always stays upright.
 */
export class Hero {
	readonly group = new THREE.Group();
	readonly body = new THREE.Group();

	constructor() {
		// three stacked cone tiers, wide at the bottom
		const tiers: { radius: number; height: number; y: number }[] = [
			{ radius: 0.52, height: 0.55, y: -0.2 },
			{ radius: 0.4, height: 0.5, y: 0.08 },
			{ radius: 0.27, height: 0.42, y: 0.34 }
		];
		const ornaments: number[] = [];
		tiers.forEach((tier, i) => {
			const cone = edges(new THREE.ConeGeometry(tier.radius, tier.height, 8, 1, true));
			cone.position.y = tier.y;
			this.body.add(cone);
			// a few baubles hanging on the lower rim of each tier
			const base = tier.y - tier.height / 2;
			for (let k = 0; k < 8; k += 2) {
				const a = ((k + i) / 8) * Math.PI * 2;
				ornaments.push(Math.cos(a) * tier.radius, base, Math.sin(a) * tier.radius);
			}
		});

		const trunk = edges(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 6));
		trunk.position.y = -0.57;
		this.body.add(trunk);

		const baubles = new THREE.BufferGeometry();
		baubles.setAttribute('position', new THREE.Float32BufferAttribute(ornaments, 3));
		this.body.add(new THREE.Points(baubles, dotsMaterial(7)));

		// two crossed star outlines, so the star reads from any viewing angle
		const star = new THREE.Group();
		const front = starOutline(0.13, 0.055);
		const side = starOutline(0.13, 0.055);
		side.rotation.y = Math.PI / 2;
		star.add(front, side);
		star.position.y = 0.66;
		this.body.add(star);

		this.group.add(this.body);
		this.group.visible = false;
	}

	spin(dt: number) {
		this.body.rotation.y += dt * 0.5;
	}
}
