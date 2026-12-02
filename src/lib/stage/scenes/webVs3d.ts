import * as THREE from 'three';
import { axes, edges } from '../kit.ts';
import type { StageContext, StageScene } from '../types.ts';

/** A flat "web page" built from slabs, with the hero cube standing out in front of it. */
export function createWebVs3d(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	const slab = (w: number, h: number, d: number, x: number, y: number, z: number, opacity = 1) => {
		const box = edges(new THREE.BoxGeometry(w, h, d), opacity);
		box.position.set(x, y, z);
		group.add(box);
		return box;
	};

	// browser window, title bar, header, text lines, image, button: all pretty much flat
	slab(8, 5, 0.06, 0, 0, 0);
	slab(8, 0.5, 0.1, 0, 2.25, 0.06);
	slab(3.2, 0.55, 0.12, -2.2, 1.25, 0.08);
	for (let i = 0; i < 4; i++)
		slab(
			3.2 - (i === 3 ? 1.1 : 0),
			0.14,
			0.06,
			-2.2 - (i === 3 ? 0.55 : 0),
			0.35 - i * 0.35,
			0.06,
			0.7
		);
	slab(2.6, 2.2, 0.16, 2.2, 0.35, 0.09);
	slab(1.7, 0.5, 0.22, -2.7, -1.75, 0.12);

	// a pile of "layers" in front of the page: z is the axis the web does not have
	slab(1.6, 1.0, 0.06, 2.5, -1.7, 0.5, 0.6);
	slab(1.6, 1.0, 0.06, 2.5, -1.7, 1.2, 0.5);

	const origin = new THREE.Vector3(4.9, -3.0, 0);
	const frame = axes(2);
	frame.position.copy(origin);
	group.add(frame);
	for (const [text, offset] of [
		['X', new THREE.Vector3(2.3, 0, 0)],
		['Y', new THREE.Vector3(0, 2.3, 0)],
		['Z · new', new THREE.Vector3(0, 0, 2.3)]
	] as const) {
		const anchor = new THREE.Object3D();
		anchor.position.copy(origin).add(offset);
		group.add(anchor);
		ctx.labels.add(group, anchor, text);
	}

	return {
		group,
		camera: {
			position: new THREE.Vector3(5.5, 3.5, 11.5),
			target: new THREE.Vector3(0, -0.3, 0.6)
		},
		hero: { parent: group, position: new THREE.Vector3(1.2, -0.7, 2.6), scale: 1.6 }
	};
}
