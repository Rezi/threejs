import type * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Hero } from './hero.ts';
import type { Hud } from './hud.svelte.ts';
import type { Labels } from './labels.ts';

/** Something the user can grab with the mouse. */
export interface Draggable {
	/** Hit-tested object (usually a small sphere). Its world position is reported in onDrag. */
	object: THREE.Object3D;
	/** Drag plane normal in world space. Defaults to "facing the camera". */
	plane?: THREE.Vector3;
	/** Scale applied while hovered (1 disables). Defaults to 1.4. */
	hoverScale?: number;
	onStart?(): void;
	/** `world` is where the dragged object's origin should be now. */
	onDrag(world: THREE.Vector3): void;
	onEnd?(): void;
}

/** Where the recurring hero (Christmas tree) should sit on a slide. */
export interface HeroSlot {
	parent: THREE.Object3D;
	position: THREE.Vector3;
	scale: number;
	spin?: boolean;
}

export interface PortalRect {
	x: number;
	y: number;
	w: number;
	h: number;
}

/** One slide's 3D content. Lives in its own group, far from the others on the X axis. */
export interface StageScene {
	group: THREE.Group;
	/** Camera pose relative to the group origin. */
	camera: { position: THREE.Vector3; target: THREE.Vector3 };
	hero?: HeroSlot;
	/** Show the "what the camera sees" window and call renderPortal each frame. */
	portal?: boolean;
	portalCaption?: string;
	draggables?: Draggable[];
	enter?(): void;
	exit?(): void;
	update?(dt: number, time: number): void;
	renderPortal?(): void;
	/** Called on a click (no drag). Use ctx.raycast to find what was hit. */
	pick?(): void;
	dispose?(): void;
}

export interface StageContext {
	renderer: THREE.WebGLRenderer;
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	controls: OrbitControls;
	hud: Hud;
	labels: Labels;
	hero: Hero;
	pointer: { ndc: THREE.Vector2; inside: boolean };
	stats: { renderMs: number; frameMs: number };
	/** Raycast from the current pointer position. */
	raycast(objects: THREE.Object3D[], recursive?: boolean): THREE.Intersection[];
	/** Render `camera` into the portal window (needs scene.portal = true). */
	renderPortal(camera: THREE.Camera): void;
}

export type SceneFactory = (ctx: StageContext) => StageScene;
