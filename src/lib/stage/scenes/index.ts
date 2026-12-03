import * as THREE from 'three';
import type { SceneFactory } from '../types.ts';
import { createCamera } from './camera.ts';
import { createCodeExample } from './codeExample.ts';
import { createConstellation } from './constellation.ts';
import { createGeometry } from './geometry.ts';
import { createGpu } from './gpu.ts';
import { createLoop } from './loop.ts';
import { createMaterials } from './materials.ts';
import { createPipeline } from './pipeline.ts';
import { createSceneGraph } from './sceneGraph.ts';
import { createShader } from './shader.ts';
import { createTrio } from './trio.ts';
import { createVector } from './vector.ts';
import { createWebVs3d } from './webVs3d.ts';

/** One factory per slide, in slide order (see src/lib/deck/slides.ts). */
export const sceneFactories: SceneFactory[] = [
	// intro
	(ctx) =>
		createConstellation(ctx, {
			phase: 0,
			camera: { position: new THREE.Vector3(0, 2.2, 11), target: new THREE.Vector3(0, 0, 0) }
		}),
	createWebVs3d,
	createTrio,
	createCodeExample,
	createVector,
	createSceneGraph,
	createCamera,
	createGeometry,
	createMaterials,
	createLoop,
	createGpu,
	createPipeline,
	createShader,
	// thank you
	(ctx) =>
		createConstellation(ctx, {
			phase: 1.1,
			camera: { position: new THREE.Vector3(-3, 3, 10.5), target: new THREE.Vector3(0, 0, 0) }
		})
];
