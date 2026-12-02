import * as THREE from 'three';
import { chips, readout } from '../hud.svelte.ts';
import type { StageContext, StageScene } from '../types.ts';

const W = 40;
const H = 22;
const N = W * H;
const TICKS_PER_SECOND = 30;
const CPU_CORES = 8;

const pixel = (x: number, y: number, frame: number) =>
	0.12 + 0.68 * (0.5 + 0.5 * Math.sin(x * 0.32 + y * 0.22 + frame * 0.7));

/**
 * The same frame painted by a handful of CPU cores (a few pixels per tick) and by a GPU
 * (every pixel per tick). Speeds are illustrative.
 */
export function createGpu(ctx: StageContext): StageScene {
	const group = new THREE.Group();
	const board = new THREE.Group();
	board.position.y = 0.9;

	const mesh = new THREE.InstancedMesh(
		new THREE.PlaneGeometry(0.17, 0.17),
		new THREE.MeshBasicMaterial({ color: 0xffffff }),
		N
	);
	mesh.frustumCulled = false;
	const matrix = new THREE.Matrix4();
	const color = new THREE.Color();
	const values = new Float32Array(N);
	for (let i = 0; i < N; i++) {
		const x = i % W;
		const y = Math.floor(i / W);
		matrix.makeTranslation((x - (W - 1) / 2) * 0.2, ((H - 1) / 2 - y) * 0.2, 0);
		mesh.setMatrixAt(i, matrix);
		values[i] = pixel(x, y, 0);
		mesh.setColorAt(i, color.setScalar(values[i]));
	}
	board.add(mesh);
	group.add(board);

	const frame = new THREE.LineSegments(
		new THREE.EdgesGeometry(new THREE.BoxGeometry(W * 0.2 + 0.1, H * 0.2 + 0.1, 0.01)),
		new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })
	);
	board.add(frame);

	let gpuMode = false;
	let cursor = 0;
	let frameNumber = 0;
	let clock = 0;
	let active: number[] = [];
	let readouts: Record<'perTick' | 'fps' | 'progress', ReturnType<typeof readout>> | null = null;

	function show() {
		if (!readouts) return;
		const perTick = gpuMode ? N : CPU_CORES;
		readouts.perTick.value = `${perTick} pixels`;
		readouts.fps.value = ((perTick * TICKS_PER_SECOND) / N).toFixed(perTick === N ? 0 : 2);
	}

	function reset() {
		cursor = 0;
		frameNumber++;
		active = [];
		show();
	}

	function tick() {
		for (const i of active) mesh.setColorAt(i, color.setScalar(values[i]));
		active = [];
		if (gpuMode) {
			frameNumber++;
			for (let i = 0; i < N; i++) {
				values[i] = pixel(i % W, Math.floor(i / W), frameNumber);
				mesh.setColorAt(i, color.setScalar(values[i]));
			}
			cursor = N;
		} else {
			for (let k = 0; k < CPU_CORES; k++) {
				if (cursor >= N) {
					frameNumber++;
					cursor = 0;
				}
				const i = cursor++;
				values[i] = pixel(i % W, Math.floor(i / W), frameNumber);
				mesh.setColorAt(i, color.setScalar(1));
				active.push(i);
			}
		}
		mesh.instanceColor!.needsUpdate = true;
		if (readouts) readouts.progress.value = `${Math.round((cursor / N) * 100)} %`;
	}

	return {
		group,
		camera: { position: new THREE.Vector3(1.4, 1, 13.5), target: new THREE.Vector3(0, 0, 0) },
		enter() {
			const [, perTick, fps, progress] = ctx.hud.set(
				chips({
					id: 'mode',
					options: ['CPU · 8 cores', `GPU · ${N} cores`],
					value: gpuMode ? 1 : 0,
					onChange: (i) => {
						gpuMode = i === 1;
						reset();
					}
				}),
				readout({ id: 'perTick', label: 'Per tick', value: '' }),
				readout({ id: 'fps', label: 'Frames / second', value: '' }),
				readout({ id: 'progress', label: 'Current frame', value: '' })
			);
			readouts = { perTick, fps, progress };
			show();
		},
		exit() {
			readouts = null;
		},
		update(dt) {
			clock += dt;
			const step = 1 / TICKS_PER_SECOND;
			while (clock >= step) {
				clock -= step;
				tick();
			}
		},
		dispose() {
			mesh.dispose();
		}
	};
}
