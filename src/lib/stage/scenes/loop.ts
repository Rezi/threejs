import * as THREE from 'three';
import { chips, readout, slider } from '../hud.svelte.ts';
import { rng, Ticker } from '../kit.ts';
import type { StageContext, StageScene } from '../types.ts';

const MAX = 4000;
const toCount = (v: number) => Math.round(Math.pow(10, v / 10));

/** Thousands of cubes: separate meshes cost one draw call each, instancing costs one in total. */
export function createLoop(ctx: StageContext): StageScene {
	const group = new THREE.Group();
	const cloud = new THREE.Group();
	group.add(cloud);

	const geometry = new THREE.BoxGeometry(0.34, 0.34, 0.34);
	const material = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		wireframe: true,
		transparent: true,
		opacity: 0.7
	});

	const random = rng(7);
	const matrices: THREE.Matrix4[] = [];
	for (let i = 0; i < MAX; i++) {
		const radius = 6.5 * Math.cbrt(random());
		const theta = random() * Math.PI * 2;
		const phi = Math.acos(2 * random() - 1);
		const matrix = new THREE.Matrix4().compose(
			new THREE.Vector3(
				radius * Math.sin(phi) * Math.cos(theta),
				radius * Math.cos(phi) * 0.6,
				radius * Math.sin(phi) * Math.sin(theta)
			),
			new THREE.Quaternion().setFromEuler(
				new THREE.Euler(random() * 3, random() * 3, random() * 3)
			),
			new THREE.Vector3(1, 1, 1)
		);
		matrices.push(matrix);
	}

	const separate: THREE.Mesh[] = [];
	const instanced = new THREE.InstancedMesh(geometry, material, MAX);
	matrices.forEach((m, i) => instanced.setMatrixAt(i, m));
	instanced.instanceMatrix.needsUpdate = true;
	instanced.frustumCulled = false;

	let level = 20;
	let useInstancing = false;
	let readouts: Record<
		'objects' | 'calls' | 'triangles' | 'cpu',
		ReturnType<typeof readout>
	> | null = null;
	const ticker = new Ticker(0.2);

	function rebuild() {
		const count = toCount(level);
		cloud.remove(instanced);
		for (const mesh of separate) cloud.remove(mesh);
		if (useInstancing) {
			instanced.count = count;
			cloud.add(instanced);
		} else {
			while (separate.length < count) {
				const mesh = new THREE.Mesh(geometry, material);
				matrices[separate.length].decompose(mesh.position, mesh.quaternion, mesh.scale);
				mesh.matrixAutoUpdate = true;
				mesh.frustumCulled = false;
				separate.push(mesh);
			}
			for (let i = 0; i < count; i++) cloud.add(separate[i]);
		}
		if (readouts) readouts.objects.value = String(count);
	}
	rebuild();

	return {
		group,
		camera: { position: new THREE.Vector3(0, 4, 20), target: new THREE.Vector3(0, 0, 0) },
		enter() {
			const [, , objects, calls, triangles, cpu] = ctx.hud.set(
				slider({
					id: 'count',
					label: 'Cubes',
					min: 0,
					max: 36,
					step: 1,
					value: level,
					format: (v) => String(toCount(v)),
					onChange: (v) => {
						level = v;
						rebuild();
					}
				}),
				chips({
					id: 'mode',
					options: ['Separate meshes', 'Instanced'],
					value: useInstancing ? 1 : 0,
					onChange: (i) => {
						useInstancing = i === 1;
						rebuild();
					}
				}),
				readout({ id: 'objects', label: 'Cubes', value: '' }),
				readout({ id: 'calls', label: 'Draw calls', value: '' }),
				readout({ id: 'triangles', label: 'Triangles', value: '' }),
				readout({ id: 'cpu', label: 'CPU per frame', value: '' })
			);
			readouts = { objects, calls, triangles, cpu };
			rebuild();
		},
		exit() {
			readouts = null;
		},
		update(dt) {
			cloud.rotation.y += dt * 0.12;
			if (readouts && ticker.tick(dt)) {
				const info = ctx.renderer.info.render;
				readouts.calls.value = String(info.calls);
				// three.js counts wireframe draws as lines, so show the triangles behind them: 12 per cube
				readouts.triangles.value = (toCount(level) * 12).toLocaleString('en-US');
				readouts.cpu.value = `${ctx.stats.renderMs.toFixed(1)} ms / 16.7`;
			}
		},
		dispose() {
			geometry.dispose();
			material.dispose();
			instanced.dispose();
		}
	};
}
