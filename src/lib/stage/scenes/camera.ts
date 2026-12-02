import * as THREE from 'three';
import { chips, slider } from '../hud.svelte.ts';
import { aim, createFrustum, edges, gridFloor, handle, wire } from '../kit.ts';
import type { Draggable, StageContext, StageScene } from '../types.ts';

/** Perspective vs orthographic camera with a visible frustum and a live "what it sees" window. */
export function createCamera(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	const floor = gridFloor(14, 14, 0.1);
	floor.position.y = -1.2;
	group.add(floor);

	// a row of cubes receding into the distance on each side shows perspective foreshortening
	for (const x of [-2.2, 2.2]) {
		for (let i = 0; i < 6; i++) {
			const cube = edges(new THREE.BoxGeometry(0.9, 0.9, 0.9));
			cube.position.set(x, -0.75, 3 - i * 2.4);
			group.add(cube);
		}
	}
	const ico = wire(new THREE.IcosahedronGeometry(0.8, 1), 0.8);
	ico.position.set(-0.6, 0.2, -4);
	const torus = wire(new THREE.TorusGeometry(0.6, 0.22, 8, 20), 0.8);
	torus.position.set(1.1, 0.2, -8);
	group.add(ico, torus);

	const target = new THREE.Vector3(0, 0.2, -1.5);
	const perspective = new THREE.PerspectiveCamera(40, 1.6, 1.5, 16);
	const orthographic = new THREE.OrthographicCamera(-1, 1, 1, -1, 1.5, 16);
	let useOrtho = false;
	const active = () => (useOrtho ? orthographic : perspective);

	perspective.position.set(-5, 2.3, 6.5);
	orthographic.position.copy(perspective.position);
	group.add(perspective, orthographic);

	const body = new THREE.Group();
	const casing = edges(new THREE.BoxGeometry(0.7, 0.5, 0.6));
	casing.position.z = 0.3;
	const lens = edges(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 12));
	lens.rotation.x = Math.PI / 2;
	lens.position.z = -0.1;
	body.add(casing, lens);
	group.add(body);

	const frustum = createFrustum(active, group);
	group.add(frustum.object);

	const cameraDot = handle(0.14);
	const targetDot = handle(0.14);
	group.add(cameraDot, targetDot);
	targetDot.position.copy(target);

	let fov = 40;
	let near = 1.5;
	let far = 16;

	function sync() {
		perspective.fov = fov;
		perspective.near = near;
		perspective.far = far;
		perspective.updateProjectionMatrix();

		const distance = perspective.position.distanceTo(target);
		const halfHeight = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * distance;
		orthographic.left = -halfHeight * 1.6;
		orthographic.right = halfHeight * 1.6;
		orthographic.top = halfHeight;
		orthographic.bottom = -halfHeight;
		orthographic.near = near;
		orthographic.far = far;
		orthographic.position.copy(perspective.position);
		orthographic.updateProjectionMatrix();

		aim(perspective, target, group);
		aim(orthographic, target, group);
		body.position.copy(perspective.position);
		body.quaternion.copy(perspective.quaternion);
		cameraDot.position.copy(perspective.position);
		targetDot.position.copy(target);
		frustum.update();
	}
	sync();

	const world = new THREE.Vector3();
	const draggables: Draggable[] = [
		{
			object: cameraDot,
			onDrag: (w) => {
				perspective.position.copy(group.worldToLocal(world.copy(w)));
				sync();
			}
		},
		{
			object: targetDot,
			onDrag: (w) => {
				target.copy(group.worldToLocal(world.copy(w)));
				sync();
			}
		}
	];

	ctx.labels.add(group, cameraDot, 'camera', -18);
	ctx.labels.add(group, targetDot, 'target', -18);

	return {
		group,
		camera: { position: new THREE.Vector3(8, 7, 15), target: new THREE.Vector3(0, 0, -1.5) },
		hero: { parent: group, position: new THREE.Vector3(0, -0.2, 0.4), scale: 1.2 },
		portal: true,
		portalCaption: 'what the camera sees',
		draggables,
		enter() {
			ctx.hud.set(
				chips({
					id: 'projection',
					label: 'Projection',
					options: ['Perspective', 'Orthographic'],
					value: 0,
					onChange: (i) => {
						useOrtho = i === 1;
						sync();
					}
				}),
				slider({
					id: 'fov',
					label: 'Field of view',
					min: 15,
					max: 90,
					step: 1,
					value: fov,
					format: (v) => `${v}°`,
					onChange: (v) => {
						fov = v;
						sync();
					}
				}),
				slider({
					id: 'near',
					label: 'Near',
					min: 0.5,
					max: 6,
					step: 0.1,
					value: near,
					format: (v) => v.toFixed(1),
					onChange: (v) => {
						near = Math.min(v, far - 1);
						sync();
					}
				}),
				slider({
					id: 'far',
					label: 'Far',
					min: 6,
					max: 30,
					step: 1,
					value: far,
					onChange: (v) => {
						far = Math.max(v, near + 1);
						sync();
					}
				})
			);
		},
		renderPortal() {
			body.visible = false;
			frustum.object.visible = false;
			cameraDot.visible = false;
			targetDot.visible = false;
			ctx.renderPortal(active());
			body.visible = true;
			frustum.object.visible = true;
			cameraDot.visible = true;
			targetDot.visible = true;
		}
	};
}
