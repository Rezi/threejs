import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Side } from '../deck/types.ts';
import { Hero } from './hero.ts';
import type { Hud } from './hud.svelte.ts';
import { disposeObject, SPACING } from './kit.ts';
import { Labels } from './labels.ts';
import { sceneFactories } from './scenes/index.ts';
import type { Draggable, HeroSlot, PortalRect, StageContext, StageScene } from './types.ts';

const FLIGHT_SECONDS = 1.7;
/** How far (fraction of width) the scene centre moves away from the text column. */
const SHIFT = 0.2;
const IDENTITY = new THREE.Quaternion();

interface Flight {
	t: number;
	fromPos: THREE.Vector3;
	fromTarget: THREE.Vector3;
	toPos: THREE.Vector3;
	toTarget: THREE.Vector3;
}

interface ActiveDrag {
	draggable: Draggable;
	plane: THREE.Plane;
	offset: THREE.Vector3;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function isWithin(object: THREE.Object3D, root: THREE.Object3D): boolean {
	for (let o: THREE.Object3D | null = object; o; o = o.parent) if (o === root) return true;
	return false;
}

/**
 * One persistent WebGL canvas for the whole talk. Every slide owns a group placed far along X;
 * changing slide flies the camera there. Also owns the hero tree, pointer dragging and the portal window.
 */
export class StageController {
	readonly ctx: StageContext;

	#container: HTMLElement;
	#canvas = document.createElement('canvas');
	#labelLayer = document.createElement('div');
	#renderer: THREE.WebGLRenderer;
	#scene = new THREE.Scene();
	#camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
	#controls: OrbitControls;
	#labels: Labels;
	#hud: Hud;
	#hero = new Hero();
	#heroSlot: HeroSlot | null = null;
	#scenes: StageScene[] = [];
	#dust: THREE.Points;
	#observer: ResizeObserver;

	#index = -1;
	#side: Side = 'left';
	#flight: Flight | null = null;
	#shift = 0;
	#shiftTarget = 0;
	#size = { w: 1, h: 1 };
	#last = 0;

	#raycaster = new THREE.Raycaster();
	#pointer = { ndc: new THREE.Vector2(), inside: false };
	#drag: ActiveDrag | null = null;
	#hovered: Draggable | null = null;
	#down: { x: number; y: number } | null = null;

	#portalOn = false;
	#portalCaption = '';
	#stats = { renderMs: 0, frameMs: 16.7 };

	constructor(container: HTMLElement, hud: Hud) {
		this.#container = container;
		this.#hud = hud;

		this.#canvas.className = 'stage-canvas';
		this.#labelLayer.className = 'stage-labels';
		container.append(this.#canvas, this.#labelLayer);

		this.#renderer = new THREE.WebGLRenderer({ canvas: this.#canvas, antialias: true });
		this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.#renderer.setClearColor(0x000000, 1);

		this.#controls = new OrbitControls(this.#camera, this.#canvas);
		this.#controls.enableDamping = true;
		this.#controls.dampingFactor = 0.08;
		this.#controls.enablePan = false;
		this.#controls.rotateSpeed = 0.7;
		this.#controls.zoomSpeed = 0.6;
		this.#controls.minDistance = 2.5;
		this.#controls.maxDistance = 30;

		this.#labels = new Labels(this.#labelLayer);
		this.#scene.add(this.#hero.group);

		this.ctx = {
			renderer: this.#renderer,
			scene: this.#scene,
			camera: this.#camera,
			controls: this.#controls,
			hud,
			labels: this.#labels,
			hero: this.#hero,
			pointer: this.#pointer,
			stats: this.#stats,
			raycast: (objects, recursive = false) => {
				this.#raycaster.setFromCamera(this.#pointer.ndc, this.#camera);
				return this.#raycaster.intersectObjects(objects, recursive);
			},
			renderPortal: (camera) => this.#renderPortal(camera)
		};

		this.#scenes = sceneFactories.map((factory, i) => {
			const scene = factory(this.ctx);
			scene.group.position.x = i * SPACING;
			scene.group.visible = false;
			this.#scene.add(scene.group);
			return scene;
		});

		this.#dust = this.#createDust();
		this.#scene.add(this.#dust);

		// Capture phase so a drag on a handle can stop OrbitControls from starting.
		this.#canvas.addEventListener('pointerdown', this.#onPointerDown, { capture: true });
		this.#canvas.addEventListener('pointermove', this.#onPointerMove);
		this.#canvas.addEventListener('pointerup', this.#onPointerUp);
		this.#canvas.addEventListener('pointerleave', this.#onPointerLeave);

		this.#observer = new ResizeObserver(() => this.#resize());
		this.#observer.observe(container);
		this.#resize();

		this.#renderer.setAnimationLoop(this.#frame);
	}

	/** Fly to a slide's scene. */
	go(index: number, side: Side) {
		const next = this.#scenes[index];
		if (!next || index === this.#index) return;

		const previous = this.#scenes[this.#index];
		previous?.exit?.();
		this.#hud.clear();
		this.#endDrag();
		this.#setHover(null);
		this.#setPortal(false);

		const first = this.#index < 0;
		this.#index = index;
		this.#side = side;
		this.#shiftTarget = side === 'left' ? SHIFT : -SHIFT;

		next.group.visible = true;
		next.enter?.();

		this.#heroSlot = next.hero ?? null;
		if (next.hero) {
			next.hero.parent.attach(this.#hero.group);
			this.#hero.group.visible = true;
		} else if (first) {
			this.#hero.group.visible = false;
		}

		const origin = next.group.position;
		const toPos = next.camera.position.clone().add(origin);
		const toTarget = next.camera.target.clone().add(origin);

		if (first) {
			this.#camera.position.copy(toPos);
			this.#controls.target.copy(toTarget);
			this.#shift = this.#shiftTarget;
			if (next.hero) {
				this.#hero.group.position.copy(next.hero.position);
				this.#hero.group.scale.setScalar(next.hero.scale);
			}
			this.#hideOthers();
		} else {
			this.#flight = {
				t: 0,
				fromPos: this.#camera.position.clone(),
				fromTarget: this.#controls.target.clone(),
				toPos,
				toTarget
			};
			this.#controls.enabled = false;
			this.#dust.visible = true;
		}
	}

	dispose() {
		this.#renderer.setAnimationLoop(null);
		this.#observer.disconnect();
		this.#canvas.removeEventListener('pointerdown', this.#onPointerDown, { capture: true });
		this.#canvas.removeEventListener('pointermove', this.#onPointerMove);
		this.#canvas.removeEventListener('pointerup', this.#onPointerUp);
		this.#canvas.removeEventListener('pointerleave', this.#onPointerLeave);
		this.#controls.dispose();
		for (const scene of this.#scenes) {
			scene.dispose?.();
			disposeObject(scene.group);
		}
		disposeObject(this.#hero.group);
		disposeObject(this.#dust);
		this.#labels.dispose();
		this.#renderer.dispose();
		this.#canvas.remove();
		this.#labelLayer.remove();
	}

	// ---- frame loop -------------------------------------------------------------

	#frame = (time: number) => {
		const dt = Math.min(0.1, this.#last ? (time - this.#last) / 1000 : 0.016);
		this.#last = time;
		this.#stats.frameMs += (dt * 1000 - this.#stats.frameMs) * 0.1;

		this.#updateFlight(dt);
		this.#shift += (this.#shiftTarget - this.#shift) * (1 - Math.exp(-dt * 5));
		this.#applyView();
		this.#controls.update();

		const scene = this.#scenes[this.#index];
		scene?.update?.(dt, time / 1000);
		this.#updateHero(dt);

		const wantPortal = !!scene?.portal;
		if (
			wantPortal !== this.#portalOn ||
			(wantPortal && scene?.portalCaption !== this.#portalCaption)
		) {
			this.#setPortal(wantPortal, scene?.portalCaption ?? '');
		}

		const start = performance.now();
		this.#renderer.render(this.#scene, this.#camera);
		if (this.#portalOn) scene?.renderPortal?.();
		this.#stats.renderMs += (performance.now() - start - this.#stats.renderMs) * 0.1;

		this.#labels.update(this.#camera, this.#size.w, this.#size.h);
	};

	#updateFlight(dt: number) {
		const flight = this.#flight;
		if (!flight) return;
		flight.t = Math.min(1, flight.t + dt / FLIGHT_SECONDS);
		const e = easeInOut(flight.t);
		this.#camera.position.lerpVectors(flight.fromPos, flight.toPos, e);
		this.#controls.target.lerpVectors(flight.fromTarget, flight.toTarget, e);
		if (flight.t >= 1) {
			this.#flight = null;
			this.#controls.enabled = true;
			this.#dust.visible = false;
			this.#hideOthers();
		}
	}

	#hideOthers() {
		this.#scenes.forEach((scene, i) => {
			if (i !== this.#index) scene.group.visible = false;
		});
	}

	#updateHero(dt: number) {
		const group = this.#hero.group;
		const slot = this.#heroSlot;
		if (slot) {
			const k = 1 - Math.exp(-dt * 3.5);
			group.position.lerp(slot.position, k);
			group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, slot.scale, k));
			group.quaternion.slerp(IDENTITY, k);
		}
		if (!slot || slot.spin !== false) this.#hero.spin(dt);
	}

	#applyView() {
		const { w, h } = this.#size;
		this.#camera.aspect = w / h;
		this.#camera.setViewOffset(w, h, -this.#shift * w, 0, w, h);
	}

	#resize() {
		const w = Math.max(1, this.#container.clientWidth);
		const h = Math.max(1, this.#container.clientHeight);
		this.#size = { w, h };
		this.#renderer.setSize(w, h, false);
		this.#applyView();
		if (this.#portalOn) this.#setPortal(true, this.#portalCaption);
	}

	#createDust(): THREE.Points {
		const count = 2600;
		const positions = new Float32Array(count * 3);
		const length = SPACING * (sceneFactories.length + 1);
		for (let i = 0; i < count; i++) {
			positions[i * 3] = -60 + Math.random() * length;
			positions[i * 3 + 1] = (Math.random() - 0.5) * 30;
			positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		const points = new THREE.Points(
			geometry,
			new THREE.PointsMaterial({
				color: 0xffffff,
				size: 1.6,
				sizeAttenuation: false,
				transparent: true,
				opacity: 0.55
			})
		);
		points.frustumCulled = false;
		points.visible = false;
		return points;
	}

	// ---- portal window ------------------------------------------------------------

	#setPortal(on: boolean, caption = '') {
		this.#portalOn = on;
		this.#portalCaption = caption;
		if (!on) {
			this.#hud.portal = null;
			return;
		}
		const { w } = this.#size;
		const pw = Math.min(380, w * 0.27);
		const ph = pw / 1.6;
		const margin = Math.min(80, Math.max(24, w * 0.05));
		this.#hud.portal = {
			x: this.#side === 'left' ? w - pw - margin : margin,
			y: 56,
			w: pw,
			h: ph,
			caption
		};
	}

	#renderPortal(camera: THREE.Camera) {
		const frame = this.#hud.portal;
		if (!frame) return;
		const rect: PortalRect = { x: frame.x, y: frame.y, w: frame.w, h: frame.h };
		if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
			const perspective = camera as THREE.PerspectiveCamera;
			if (Math.abs(perspective.aspect - rect.w / rect.h) > 1e-4) {
				perspective.aspect = rect.w / rect.h;
				perspective.updateProjectionMatrix();
			}
		}
		const renderer = this.#renderer;
		const y = this.#size.h - rect.y - rect.h;
		renderer.setScissorTest(true);
		renderer.setViewport(rect.x, y, rect.w, rect.h);
		renderer.setScissor(rect.x, y, rect.w, rect.h);
		renderer.render(this.#scene, camera);
		renderer.setScissorTest(false);
		renderer.setViewport(0, 0, this.#size.w, this.#size.h);
	}

	// ---- pointer: dragging, hover, clicks ------------------------------------------

	#updatePointer(event: PointerEvent) {
		const rect = this.#canvas.getBoundingClientRect();
		this.#pointer.ndc.set(
			((event.clientX - rect.left) / rect.width) * 2 - 1,
			-((event.clientY - rect.top) / rect.height) * 2 + 1
		);
		this.#pointer.inside = true;
	}

	#pickDraggable(): { draggable: Draggable; point: THREE.Vector3 } | null {
		const list = this.#scenes[this.#index]?.draggables ?? [];
		if (!list.length) return null;
		const hits = this.ctx.raycast(
			list.map((d) => d.object),
			true
		);
		if (!hits.length) return null;
		const draggable = list.find((d) => isWithin(hits[0].object, d.object));
		return draggable ? { draggable, point: hits[0].point } : null;
	}

	#onPointerDown = (event: PointerEvent) => {
		if (event.button !== 0) return;
		this.#updatePointer(event);
		this.#down = { x: event.clientX, y: event.clientY };
		if (this.#flight) return;

		const picked = this.#pickDraggable();
		if (!picked) return;

		const normal =
			picked.draggable.plane?.clone() ?? this.#camera.getWorldDirection(new THREE.Vector3());
		const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, picked.point);
		const origin = picked.draggable.object.getWorldPosition(new THREE.Vector3());
		this.#drag = { draggable: picked.draggable, plane, offset: origin.sub(picked.point) };
		this.#down = null;
		this.#controls.enabled = false;
		this.#canvas.setPointerCapture(event.pointerId);
		this.#canvas.style.cursor = 'grabbing';
		event.stopImmediatePropagation();
		picked.draggable.onStart?.();
	};

	#onPointerMove = (event: PointerEvent) => {
		this.#updatePointer(event);
		const drag = this.#drag;
		if (drag) {
			this.#raycaster.setFromCamera(this.#pointer.ndc, this.#camera);
			const point = new THREE.Vector3();
			if (this.#raycaster.ray.intersectPlane(drag.plane, point)) {
				drag.draggable.onDrag(point.add(drag.offset));
			}
			return;
		}
		if (event.buttons === 0 && !this.#flight)
			this.#setHover(this.#pickDraggable()?.draggable ?? null);
	};

	#onPointerUp = (event: PointerEvent) => {
		if (this.#drag) {
			this.#endDrag();
			if (this.#canvas.hasPointerCapture(event.pointerId))
				this.#canvas.releasePointerCapture(event.pointerId);
			return;
		}
		const down = this.#down;
		this.#down = null;
		if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 5) {
			this.#updatePointer(event);
			this.#scenes[this.#index]?.pick?.();
		}
	};

	#onPointerLeave = () => {
		this.#pointer.inside = false;
		this.#setHover(null);
	};

	#endDrag() {
		const drag = this.#drag;
		if (!drag) return;
		this.#drag = null;
		drag.draggable.onEnd?.();
		this.#controls.enabled = !this.#flight;
		this.#canvas.style.cursor = this.#hovered ? 'grab' : '';
	}

	#setHover(draggable: Draggable | null) {
		if (draggable === this.#hovered) return;
		this.#hovered?.object.scale.setScalar(1);
		this.#hovered = draggable;
		if (draggable) draggable.object.scale.setScalar(draggable.hoverScale ?? 1.4);
		this.#canvas.style.cursor = draggable ? 'grab' : '';
	}
}
