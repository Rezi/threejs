export interface Slider {
	id: string;
	type: 'slider';
	label: string;
	min: number;
	max: number;
	step: number;
	value: number;
	format?: (value: number) => string;
	onChange: (value: number) => void;
}

export interface Chips {
	id: string;
	type: 'chips';
	label?: string;
	options: string[];
	value: number;
	onChange: (index: number) => void;
}

export interface Readout {
	id: string;
	type: 'readout';
	label: string;
	value: string;
}

export interface TreeItem {
	label: string;
	depth: number;
	active: boolean;
	onPick: () => void;
}

export interface Tree {
	id: string;
	type: 'tree';
	items: TreeItem[];
}

export type Control = Slider | Chips | Readout | Tree;

export interface PortalFrame {
	x: number;
	y: number;
	w: number;
	h: number;
	caption: string;
}

export const slider = (c: Omit<Slider, 'type'>): Slider => ({ type: 'slider', ...c });
export const chips = (c: Omit<Chips, 'type'>): Chips => ({ type: 'chips', ...c });
export const readout = (c: Omit<Readout, 'type'>): Readout => ({ type: 'readout', ...c });
export const tree = (c: Omit<Tree, 'type'>): Tree => ({ type: 'tree', ...c });

/**
 * Controls the active 3D scene shows next to the slide text. Scenes call `set` when they
 * are entered and keep the returned (reactive) objects to update values or readouts.
 */
export class Hud {
	controls = $state<Control[]>([]);
	portal = $state<PortalFrame | null>(null);

	set<T extends Control[]>(...controls: T): T {
		this.controls = controls;
		return this.controls as T;
	}

	clear() {
		this.controls = [];
	}
}
