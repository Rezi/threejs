import * as THREE from 'three';
import { chips } from '../hud.svelte.ts';
import { aim, circle, createFrustum, edges, gridFloor, wire } from '../kit.ts';
import type { StageContext, StageScene } from '../types.ts';

/** Scene -> + camera -> + renderer, built up step by step. */
export function createTrio(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	const floor = gridFloor(12, 12, 0.15);
	floor.position.y = -1.4;
	group.add(floor);

	const props = new THREE.Group();
	const ico = wire(new THREE.IcosahedronGeometry(0.9, 1), 0.8);
	ico.position.set(2.6, -0.4, -1.6);
	const torus = wire(new THREE.TorusGeometry(0.7, 0.26, 10, 24), 0.8);
	torus.position.set(-2.3, 0.1, -2.4);
	const cone = wire(new THREE.ConeGeometry(0.6, 1.4, 8), 0.8);
	cone.position.set(1.8, -0.7, 1.8);
	const box = edges(new THREE.BoxGeometry(1, 1.8, 1));
	box.position.set(-1.9, -0.5, 1.4);
	const ring = circle(1.2, 0.3);
	ring.position.y = -1.39;
	props.add(ico, torus, cone, box, ring);
	group.add(props);

	// The camera is a real PerspectiveCamera inside the scene, drawn as a little body plus its frustum.
	const demoCam = new THREE.PerspectiveCamera(32, 1.6, 0.8, 9);
	demoCam.position.set(-4.4, 1.8, 6.4);
	group.add(demoCam);
	aim(demoCam, new THREE.Vector3(0, -0.2, 0), group);
	demoCam.updateProjectionMatrix();

	const body = new THREE.Group();
	const casing = edges(new THREE.BoxGeometry(0.7, 0.5, 0.6));
	casing.position.z = 0.3;
	const lens = edges(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 12));
	lens.rotation.x = Math.PI / 2;
	lens.position.z = -0.1;
	body.add(casing, lens);
	demoCam.add(body);

	const frustum = createFrustum(() => demoCam, group);
	group.add(frustum.object);

	let step = 0;

	const scene: StageScene = {
		group,
		camera: { position: new THREE.Vector3(7, 4.2, 11), target: new THREE.Vector3(0, -0.2, 0) },
		hero: { parent: group, position: new THREE.Vector3(0, -0.1, 0), scale: 1.4 },
		portalCaption: 'renderer.render(scene, camera)',
		enter() {
			const [steps] = ctx.hud.set(
				chips({
					id: 'step',
					options: ['Scene', '+ Camera', '+ Renderer'],
					value: 0,
					onChange: (i) => setStep(i)
				})
			);
			void steps;
			setStep(0);
		},
		update() {
			frustum.update();
		},
		renderPortal() {
			body.visible = false;
			frustum.object.visible = false;
			ctx.renderPortal(demoCam);
			body.visible = step >= 1;
			frustum.object.visible = step >= 1;
		}
	};

	function setStep(next: number) {
		step = next;
		body.visible = next >= 1;
		frustum.object.visible = next >= 1;
		scene.portal = next >= 2;
	}

	return scene;
}
