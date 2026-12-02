import * as THREE from 'three';

interface Item {
	el: HTMLElement;
	owner: THREE.Object3D;
	anchor: THREE.Object3D;
	dy: number;
}

/** Tiny HTML labels pinned to 3D objects. */
export class Labels {
	#layer: HTMLElement;
	#items: Item[] = [];
	#v = new THREE.Vector3();

	constructor(layer: HTMLElement) {
		this.#layer = layer;
	}

	/** `owner` is the slide group: the label is only shown while it is visible. */
	add(owner: THREE.Object3D, anchor: THREE.Object3D, text: string, dy = 0): HTMLElement {
		const el = document.createElement('div');
		el.className = 'label';
		el.textContent = text;
		el.style.display = 'none';
		this.#layer.appendChild(el);
		this.#items.push({ el, owner, anchor, dy });
		return el;
	}

	update(camera: THREE.Camera, width: number, height: number) {
		for (const item of this.#items) {
			if (!item.owner.visible) {
				item.el.style.display = 'none';
				continue;
			}
			item.anchor.getWorldPosition(this.#v).project(camera);
			if (this.#v.z > 1) {
				item.el.style.display = 'none';
				continue;
			}
			const x = (this.#v.x * 0.5 + 0.5) * width;
			const y = (-this.#v.y * 0.5 + 0.5) * height + item.dy;
			item.el.style.display = '';
			item.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
		}
	}

	dispose() {
		for (const item of this.#items) item.el.remove();
		this.#items = [];
	}
}
