import * as THREE from 'three';
import { disposeObject, handle, lineMat } from '../kit.ts';
import type { Draggable, StageContext, StageScene } from '../types.ts';

function matcapTexture(): THREE.CanvasTexture {
	const size = 128;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const g = canvas.getContext('2d')!;
	const gradient = g.createRadialGradient(
		size * 0.36,
		size * 0.34,
		size * 0.04,
		size / 2,
		size / 2,
		size / 2
	);
	gradient.addColorStop(0, '#ffffff');
	gradient.addColorStop(0.45, '#8a8a8a');
	gradient.addColorStop(1, '#0a0a0a');
	g.fillStyle = gradient;
	g.fillRect(0, 0, size, size);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

/** Same sphere, five materials, one movable light. The only slide with lit, filled shading. */
export function createMaterials(ctx: StageContext): StageScene {
	const group = new THREE.Group();
	const geometry = new THREE.SphereGeometry(1, 20, 12);

	const toonSteps = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
	toonSteps.minFilter = toonSteps.magFilter = THREE.NearestFilter;
	toonSteps.needsUpdate = true;
	const matcap = matcapTexture();

	const entries: { name: string; material: THREE.Material; position: [number, number] }[] = [
		{
			name: 'wireframe: true',
			material: new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }),
			position: [-2.7, 1.5]
		},
		{
			name: 'MeshBasicMaterial',
			material: new THREE.MeshBasicMaterial({ color: 0xffffff }),
			position: [0, 1.5]
		},
		{
			name: 'MeshStandardMaterial',
			material: new THREE.MeshStandardMaterial({
				color: 0xdddddd,
				roughness: 0.45,
				metalness: 0.0
			}),
			position: [2.7, 1.5]
		},
		{
			name: 'MeshToonMaterial',
			material: new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonSteps }),
			position: [-1.35, -1.9]
		},
		{
			name: 'MeshMatcapMaterial',
			material: new THREE.MeshMatcapMaterial({ matcap }),
			position: [1.35, -1.9]
		}
	];

	for (const entry of entries) {
		const mesh = new THREE.Mesh(geometry, entry.material);
		mesh.position.set(entry.position[0], entry.position[1], 0);
		group.add(mesh);
		const anchor = new THREE.Object3D();
		anchor.position.set(entry.position[0], entry.position[1] - 1.35, 0);
		group.add(anchor);
		ctx.labels.add(group, anchor, entry.name);
	}

	const light = new THREE.PointLight(0xffffff, 28, 0, 2);
	light.position.set(1.2, 3.4, 3.2);
	group.add(light, new THREE.AmbientLight(0xffffff, 0.08));

	const lightDot = handle(0.16);
	const lightHalo = new THREE.LineSegments(
		new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.34, 1)),
		lineMat(0.7)
	);
	lightDot.add(lightHalo);
	lightDot.position.copy(light.position);
	group.add(lightDot);
	ctx.labels.add(group, lightDot, 'light', -22);

	const local = new THREE.Vector3();
	const draggables: Draggable[] = [
		{
			object: lightDot,
			hoverScale: 1.25,
			onDrag: (w) => {
				group.worldToLocal(local.copy(w));
				local.z = Math.max(local.z, 1.2);
				lightDot.position.copy(local);
				light.position.copy(local);
			}
		}
	];

	return {
		group,
		camera: { position: new THREE.Vector3(0, 1.2, 13), target: new THREE.Vector3(0, -0.2, 0) },
		draggables,
		dispose() {
			disposeObject(group);
			toonSteps.dispose();
			matcap.dispose();
		}
	};
}
