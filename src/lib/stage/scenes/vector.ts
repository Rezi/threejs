import * as THREE from 'three';
import { readout } from '../hud.svelte.ts';
import { axes, edges, gridFloor, handle, lineMat } from '../kit.ts';
import type { Draggable, StageContext, StageScene } from '../types.ts';

const UP = new THREE.Vector3(0, 1, 0);

/** A line with an arrowhead, from one point to another. */
function createArrow(opacity: number) {
	const object = new THREE.Group();
	const line = new THREE.Line(
		new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
		lineMat(opacity)
	);
	line.frustumCulled = false;
	const head = edges(new THREE.ConeGeometry(0.08, 0.34, 6), opacity);
	object.add(line, head);
	const direction = new THREE.Vector3();

	function update(from: THREE.Vector3, to: THREE.Vector3) {
		const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
		attr.setXYZ(0, from.x, from.y, from.z);
		attr.setXYZ(1, to.x, to.y, to.z);
		attr.needsUpdate = true;
		direction.subVectors(to, from);
		const length = direction.length();
		head.visible = length > 1e-3;
		if (!head.visible) return;
		direction.divideScalar(length);
		head.position.copy(to).addScaledVector(direction, -0.17);
		head.quaternion.setFromUnitVectors(UP, direction);
	}
	return { object, update };
}

/** Two draggable points: position vectors, their difference, its length and its unit vector. */
export function createVector(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	const floor = gridFloor(10, 10, 0.12);
	group.add(floor);
	group.add(axes(3));

	const origin = new THREE.Vector3();
	const a = new THREE.Vector3(2.2, 1.4, 1);
	const b = new THREE.Vector3(-1.8, 2.6, -1.4);
	const delta = new THREE.Vector3();
	const unit = new THREE.Vector3();
	const tip = new THREE.Vector3();

	const arrowA = createArrow(0.55);
	const arrowDelta = createArrow(1);
	const arrowUnit = createArrow(1);
	group.add(arrowA.object, arrowDelta.object, arrowUnit.object);

	const dotA = handle(0.08);
	const dotB = handle(0.08);
	group.add(dotA, dotB);

	const anchors = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()];
	group.add(...anchors);
	ctx.labels.add(group, dotA, 'A', -26);
	ctx.labels.add(group, dotB, 'B', -26);
	ctx.labels.add(group, anchors[0], 'a = position', 16);
	ctx.labels.add(group, anchors[1], 'b − a', -16);
	ctx.labels.add(group, anchors[2], 'unit (length 1)', 22);

	let readouts: Record<'a' | 'delta' | 'length' | 'unit', ReturnType<typeof readout>> | null = null;
	const fmt = (v: THREE.Vector3) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`;

	function refresh() {
		delta.subVectors(b, a);
		const length = delta.length();
		unit.copy(delta).normalize();
		tip.copy(a).add(unit);

		arrowA.update(origin, a);
		arrowDelta.update(a, b);
		arrowUnit.update(a, tip);
		dotA.position.copy(a);
		dotB.position.copy(b);
		anchors[0].position.copy(a).multiplyScalar(0.5);
		anchors[1].position.copy(a).add(b).multiplyScalar(0.5);
		anchors[2].position.copy(tip);

		if (readouts) {
			readouts.a.value = fmt(a);
			readouts.delta.value = fmt(delta);
			readouts.length.value = length.toFixed(2);
			readouts.unit.value = fmt(unit);
		}
	}
	refresh();

	const local = new THREE.Vector3();
	const draggables: Draggable[] = [
		{
			object: dotA,
			onDrag: (w) => {
				a.copy(group.worldToLocal(local.copy(w)));
				refresh();
			}
		},
		{
			object: dotB,
			onDrag: (w) => {
				b.copy(group.worldToLocal(local.copy(w)));
				refresh();
			}
		}
	];

	return {
		group,
		camera: { position: new THREE.Vector3(4.6, 3.4, 6.2), target: new THREE.Vector3(0.2, 1.1, 0) },
		draggables,
		enter() {
			const [va, vdelta, vlength, vunit] = ctx.hud.set(
				readout({ id: 'a', label: 'a', value: '' }),
				readout({ id: 'delta', label: 'b − a', value: '' }),
				readout({ id: 'length', label: '.length()', value: '' }),
				readout({ id: 'unit', label: '.normalize()', value: '' })
			);
			readouts = { a: va, delta: vdelta, length: vlength, unit: vunit };
			refresh();
		},
		exit() {
			readouts = null;
		}
	};
}
