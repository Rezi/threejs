import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { chips, readout, slider } from '../hud.svelte.ts';
import { disposeObject, dotsMaterial, hitSphere, lineMat } from '../kit.ts';
import type { Draggable, StageContext, StageScene } from '../types.ts';

type Shape = 'cube' | 'sphere';

/** An indexed mesh whose vertices you can drag, shown as dots, then edges, then flat-shaded faces. */
export function createGeometry(ctx: StageContext): StageScene {
	const group = new THREE.Group();
	const shapeRoot = new THREE.Group();
	group.add(shapeRoot);

	const lights = new THREE.Group();
	const sun = new THREE.DirectionalLight(0xffffff, 2.6);
	sun.position.set(3, 4, 5);
	lights.add(sun, new THREE.AmbientLight(0xffffff, 0.35));
	group.add(lights);

	const faceMaterial = new THREE.MeshStandardMaterial({
		color: 0xdddddd,
		roughness: 0.9,
		flatShading: true,
		side: THREE.DoubleSide,
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1
	});
	const edgeMaterial = lineMat(1);
	const pointMaterial = dotsMaterial(9);

	let shape: Shape = 'cube';
	let detail = 0;
	let view = 0; // 0 vertices, 1 + edges, 2 + faces
	let current: THREE.Group | null = null;
	let draggables: Draggable[] = [];
	let counts: {
		vertices: ReturnType<typeof readout>;
		triangles: ReturnType<typeof readout>;
	} | null = null;

	function build() {
		if (current) {
			shapeRoot.remove(current);
			disposeObject(current);
		}
		const root = new THREE.Group();

		const source: THREE.BufferGeometry =
			shape === 'cube'
				? new THREE.BoxGeometry(2.6, 2.6, 2.6, detail + 1, detail + 1, detail + 1)
				: new THREE.IcosahedronGeometry(1.8, detail);
		// share vertices: one entry per real corner, so dragging one moves every triangle that uses it
		source.deleteAttribute('normal');
		source.deleteAttribute('uv');
		const geometry = mergeVertices(source, 1e-4);
		source.dispose();

		const position = geometry.getAttribute('position') as THREE.BufferAttribute;
		const index = geometry.getIndex()!;

		const edgeKeys = new Set<string>();
		const edgePairs: [number, number][] = [];
		for (let i = 0; i < index.count; i += 3) {
			for (let k = 0; k < 3; k++) {
				const a = index.getX(i + k);
				const b = index.getX(i + ((k + 1) % 3));
				const key = a < b ? `${a}-${b}` : `${b}-${a}`;
				if (!edgeKeys.has(key)) {
					edgeKeys.add(key);
					edgePairs.push([a, b]);
				}
			}
		}

		const edgeGeometry = new THREE.BufferGeometry();
		const edgePositions = new THREE.BufferAttribute(new Float32Array(edgePairs.length * 6), 3);
		edgeGeometry.setAttribute('position', edgePositions);
		const edgeLines = new THREE.LineSegments(edgeGeometry, edgeMaterial);
		const faces = new THREE.Mesh(geometry, faceMaterial);
		const points = new THREE.Points(geometry, pointMaterial);
		for (const o of [edgeLines, faces, points]) o.frustumCulled = false;
		root.add(faces, edgeLines, points);

		function refreshEdges() {
			edgePairs.forEach(([a, b], i) => {
				edgePositions.setXYZ(i * 2, position.getX(a), position.getY(a), position.getZ(a));
				edgePositions.setXYZ(i * 2 + 1, position.getX(b), position.getY(b), position.getZ(b));
			});
			edgePositions.needsUpdate = true;
		}
		refreshEdges();

		const hits: THREE.Mesh[] = [];
		const local = new THREE.Vector3();
		draggables = [];
		for (let i = 0; i < position.count; i++) {
			const hit = hitSphere(0.16);
			hit.position.fromBufferAttribute(position, i);
			root.add(hit);
			hits.push(hit);
			draggables.push({
				object: hit,
				hoverScale: 1,
				onDrag: (w) => {
					root.worldToLocal(local.copy(w));
					position.setXYZ(i, local.x, local.y, local.z);
					position.needsUpdate = true;
					hit.position.copy(local);
					refreshEdges();
				}
			});
		}

		shapeRoot.add(root);
		current = root;
		if (counts) {
			counts.vertices.value = String(position.count);
			counts.triangles.value = String(index.count / 3);
		}
		applyView();
	}

	function applyView() {
		if (!current) return;
		const [faces, edgeLines, points] = current.children as [
			THREE.Mesh,
			THREE.LineSegments,
			THREE.Points
		];
		points.visible = true;
		edgeLines.visible = view >= 1;
		faces.visible = view >= 2;
		edgeMaterial.opacity = view >= 2 ? 0.5 : 1;
		edgeMaterial.transparent = view >= 2;
	}

	build();

	return {
		group,
		camera: { position: new THREE.Vector3(5.5, 3.2, 8), target: new THREE.Vector3(0, -1.1, 0) },
		get draggables() {
			return draggables;
		},
		enter() {
			const [shapeChips, detailSlider, viewChips, vertices, triangles] = ctx.hud.set(
				chips({
					id: 'shape',
					label: 'Shape',
					options: ['Cube', 'Sphere'],
					value: shape === 'cube' ? 0 : 1,
					onChange: (i) => {
						shape = i === 0 ? 'cube' : 'sphere';
						build();
					}
				}),
				slider({
					id: 'detail',
					label: 'Detail',
					min: 0,
					max: 2,
					step: 1,
					value: detail,
					onChange: (v) => {
						detail = v;
						build();
					}
				}),
				chips({
					id: 'view',
					label: 'Show',
					options: ['Vertices', '+ Edges', '+ Faces'],
					value: view,
					onChange: (i) => {
						view = i;
						applyView();
					}
				}),
				readout({ id: 'vertices', label: 'Vertices', value: '' }),
				readout({ id: 'triangles', label: 'Triangles', value: '' })
			);
			void shapeChips;
			void detailSlider;
			void viewChips;
			counts = { vertices, triangles };
			build();
		},
		exit() {
			counts = null;
		}
	};
}
