import * as THREE from 'three';

/** Distance between slide groups along X. The camera flies this far between slides. */
export const SPACING = 120;

export function lineMat(opacity = 1): THREE.LineBasicMaterial {
	return new THREE.LineBasicMaterial({ color: 0xffffff, transparent: opacity < 1, opacity });
}

/** Hard edges only (no triangle diagonals). */
export function edges(geometry: THREE.BufferGeometry, opacity = 1, angle = 20): THREE.LineSegments {
	const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, angle), lineMat(opacity));
	geometry.dispose();
	return lines;
}

/** Every triangle edge. */
export function wire(geometry: THREE.BufferGeometry, opacity = 1): THREE.LineSegments {
	const lines = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), lineMat(opacity));
	geometry.dispose();
	return lines;
}

/** Horizontal circle (XZ plane). */
export function circle(radius: number, opacity = 0.35, segments = 96): THREE.LineLoop {
	const points: THREE.Vector3[] = [];
	for (let i = 0; i < segments; i++) {
		const a = (i / segments) * Math.PI * 2;
		points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
	}
	return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), lineMat(opacity));
}

export function gridFloor(size: number, divisions: number, opacity = 0.18): THREE.GridHelper {
	const grid = new THREE.GridHelper(size, divisions, 0xffffff, 0xffffff);
	grid.material.transparent = true;
	grid.material.opacity = opacity;
	return grid;
}

let cachedDot: THREE.CanvasTexture | null = null;
export function dotTexture(): THREE.CanvasTexture {
	if (cachedDot) return cachedDot;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 64;
	const g = canvas.getContext('2d')!;
	g.fillStyle = '#fff';
	g.beginPath();
	g.arc(32, 32, 30, 0, Math.PI * 2);
	g.fill();
	cachedDot = new THREE.CanvasTexture(canvas);
	return cachedDot;
}

export function dotsMaterial(size = 8, opacity = 1): THREE.PointsMaterial {
	return new THREE.PointsMaterial({
		color: 0xffffff,
		size,
		sizeAttenuation: false,
		map: dotTexture(),
		alphaTest: 0.4,
		transparent: opacity < 1,
		opacity
	});
}

/** A small white sphere used as a grab handle. */
export function handle(radius = 0.16): THREE.Mesh {
	return new THREE.Mesh(
		new THREE.SphereGeometry(radius, 16, 12),
		new THREE.MeshBasicMaterial({ color: 0xffffff })
	);
}

/** Invisible sphere, still hit by raycasts. */
export function hitSphere(radius: number): THREE.Mesh {
	return new THREE.Mesh(
		new THREE.SphereGeometry(radius, 8, 6),
		new THREE.MeshBasicMaterial({ visible: false })
	);
}

/** XYZ axes in three shades of grey (no colour in this deck). */
export function axes(size = 1): THREE.LineSegments {
	const positions = [0, 0, 0, size, 0, 0, 0, 0, 0, 0, size, 0, 0, 0, 0, 0, 0, size];
	const shades = [1, 0.65, 0.35];
	const colors: number[] = [];
	for (const s of shades) colors.push(s, s, s, s, s, s);
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true }));
}

export interface FrustumLines {
	object: THREE.LineSegments;
	update(): void;
}

/**
 * Wireframe of a camera's view volume, expressed in `root`'s local space
 * (add `object` to `root`). Call update() whenever the camera changes.
 */
export function createFrustum(getCamera: () => THREE.Camera, root: THREE.Object3D): FrustumLines {
	const attribute = new THREE.BufferAttribute(new Float32Array(16 * 2 * 3), 3);
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', attribute);
	const object = new THREE.LineSegments(geometry, lineMat(0.8));
	object.frustumCulled = false;

	const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
	const origin = new THREE.Vector3();
	const ndc: [number, number][] = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	];

	function update() {
		const camera = getCamera();
		camera.updateMatrixWorld(true);
		root.updateWorldMatrix(true, false);
		for (let i = 0; i < 4; i++) {
			corners[i].set(ndc[i][0], ndc[i][1], -1).unproject(camera);
			corners[i + 4].set(ndc[i][0], ndc[i][1], 1).unproject(camera);
			root.worldToLocal(corners[i]);
			root.worldToLocal(corners[i + 4]);
		}
		origin.setFromMatrixPosition(camera.matrixWorld);
		root.worldToLocal(origin);
		const perspective = (camera as THREE.PerspectiveCamera).isPerspectiveCamera;

		const pairs: [THREE.Vector3, THREE.Vector3][] = [];
		for (let i = 0; i < 4; i++) {
			const j = (i + 1) % 4;
			pairs.push([corners[i], corners[j]]); // near rectangle
			pairs.push([corners[i + 4], corners[j + 4]]); // far rectangle
			pairs.push([corners[i], corners[i + 4]]); // sides
			pairs.push(perspective ? [origin, corners[i]] : [corners[i], corners[i]]); // apex lines
		}
		pairs.forEach(([a, b], i) => {
			attribute.setXYZ(i * 2, a.x, a.y, a.z);
			attribute.setXYZ(i * 2 + 1, b.x, b.y, b.z);
		});
		attribute.needsUpdate = true;
	}

	update();
	return { object, update };
}

/** Point `object` at a position given in `root`'s local space. */
export function aim(object: THREE.Object3D, localTarget: THREE.Vector3, root: THREE.Object3D) {
	root.updateWorldMatrix(true, false);
	object.updateWorldMatrix(true, false);
	object.lookAt(root.localToWorld(localTarget.clone()));
}

/** Small deterministic random generator so scenes look the same every time. */
export function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Fires roughly every `interval` seconds; handy for throttling HUD readouts. */
export class Ticker {
	#elapsed = 0;
	#interval: number;
	constructor(interval: number) {
		this.#interval = interval;
	}
	tick(dt: number): boolean {
		this.#elapsed += dt;
		if (this.#elapsed < this.#interval) return false;
		this.#elapsed = 0;
		return true;
	}
}

export function disposeObject(root: THREE.Object3D) {
	root.traverse((child) => {
		const object = child as THREE.Mesh;
		object.geometry?.dispose();
		const material = object.material as THREE.Material | THREE.Material[] | undefined;
		if (Array.isArray(material)) material.forEach((m) => m.dispose());
		else material?.dispose();
	});
}
