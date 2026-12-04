import * as THREE from 'three';
import { chips, readout, tree } from '../hud.svelte.ts';
import { axes, circle, edges, handle, hitSphere, Ticker, wire } from '../kit.ts';
import type { Draggable, StageContext, StageScene } from '../types.ts';

interface Node {
	id: string;
	label: string;
	depth: number;
	object: THREE.Object3D;
	lines: THREE.LineSegments[];
}

/**
 * Sun -> planet orbit -> planet / moon orbit -> moon, plus an unrelated "billboard" group.
 * Drag the white dots: parents carry their children, siblings stay put.
 */
export function createSceneGraph(ctx: StageContext): StageScene {
	const group = new THREE.Group();

	const sun = new THREE.Group();
	group.add(sun);

	const planetOrbit = new THREE.Group();
	sun.add(planetOrbit);
	const planet = new THREE.Group();
	planet.position.set(3.2, 0, 0);
	planet.add(wire(new THREE.IcosahedronGeometry(0.6, 1), 0.9));
	planetOrbit.add(planet);

	const moonOrbit = new THREE.Group();
	moonOrbit.position.copy(planet.position);
	planetOrbit.add(moonOrbit);
	const moon = new THREE.Group();
	moon.position.set(1.2, 0, 0);
	moon.add(edges(new THREE.OctahedronGeometry(0.22)));
	moonOrbit.add(moon);

	const billboard = new THREE.Group();
	billboard.position.set(-1.2, -2.2, 3.6);
	const boardA = edges(new THREE.BoxGeometry(1.6, 1, 0.08));
	const boardB = edges(new THREE.BoxGeometry(0.7, 0.5, 0.08));
	boardB.position.set(0.5, -0.9, 0.3);
	billboard.add(boardA, boardB);
	billboard.rotation.y = -0.5;
	group.add(billboard);

	// guides: local axes, orbit paths
	const sunAxes = axes(1.5);
	sun.add(sunAxes);
	const planetAxes = axes(0.8);
	planet.add(planetAxes);
	const moonAxes = axes(0.4);
	moon.add(moonAxes);
	const sunRing = circle(3.2, 0.2);
	sun.add(sunRing);
	const planetRing = circle(1.2, 0.2);
	planetRing.position.copy(planet.position);
	planetOrbit.add(planetRing);

	// dashed "offset" lines from each parent to its child
	const link = (): THREE.Line => {
		const line = new THREE.Line(
			new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
			new THREE.LineDashedMaterial({
				color: 0xffffff,
				dashSize: 0.14,
				gapSize: 0.1,
				transparent: true,
				opacity: 0.7
			})
		);
		line.frustumCulled = false;
		group.add(line);
		return line;
	};
	const links: { line: THREE.Line; from: THREE.Object3D; to: THREE.Object3D }[] = [
		{ line: link(), from: sun, to: planet },
		{ line: link(), from: planet, to: moon }
	];

	// nodes shown in the tree and pickable with a click
	const hitFor = (object: THREE.Object3D, radius: number, id: string) => {
		const hit = hitSphere(radius);
		hit.userData.nodeId = id;
		object.add(hit);
		return hit;
	};
	const nodes: Node[] = [
		{ id: 'scene', label: 'scene', depth: 0, object: group, lines: [] },
		{ id: 'sun', label: 'sun (Group)', depth: 1, object: sun, lines: [] },
		{ id: 'hero', label: 'tree (Group)', depth: 2, object: ctx.hero.group, lines: [] },
		{ id: 'planetOrbit', label: 'planetOrbit (Group)', depth: 2, object: planetOrbit, lines: [] },
		{
			id: 'planet',
			label: 'planet (Mesh)',
			depth: 3,
			object: planet,
			lines: planet.children.filter((c): c is THREE.LineSegments => c instanceof THREE.LineSegments)
		},
		{ id: 'moonOrbit', label: 'moonOrbit (Group)', depth: 3, object: moonOrbit, lines: [] },
		{
			id: 'moon',
			label: 'moon (Mesh)',
			depth: 4,
			object: moon,
			lines: moon.children.filter((c): c is THREE.LineSegments => c instanceof THREE.LineSegments)
		},
		{
			id: 'billboard',
			label: 'billboard (Group)',
			depth: 1,
			object: billboard,
			lines: [boardA, boardB]
		}
	];
	const pickables = [
		hitFor(sun, 0.9, 'sun'),
		hitFor(planet, 0.8, 'planet'),
		hitFor(moon, 0.5, 'moon'),
		hitFor(billboard, 1.1, 'billboard')
	];
	let selected = 'sun';

	// draggable dots (each a child of the thing it moves)
	const dots = {
		sun: handle(0.12),
		planet: handle(0.1),
		moon: handle(0.08),
		billboard: handle(0.12)
	};
	dots.sun.position.set(0, 1.5, 0);
	dots.planet.position.set(0, 0.85, 0);
	dots.moon.position.set(0, 0.38, 0);
	dots.billboard.position.set(0, 1.1, 0);
	sun.add(dots.sun);
	planet.add(dots.planet);
	moon.add(dots.moon);
	billboard.add(dots.billboard);

	const world = new THREE.Vector3();
	const moveTo = (object: THREE.Object3D, dot: THREE.Object3D, target: THREE.Vector3) => {
		// target is where the dot should be in world space; the dot sits at a fixed local offset above the object
		world.copy(target);
		world.y -= dot.position.y * object.scale.y;
		object.position.copy(object.parent!.worldToLocal(world));
	};

	const draggables: Draggable[] = [
		{ object: dots.sun, onDrag: (w) => moveTo(sun, dots.sun, w) },
		{
			object: dots.planet,
			onDrag: (w) => {
				moveTo(planet, dots.planet, w);
				moonOrbit.position.copy(planet.position);
				planetRing.position.copy(planet.position);
			}
		},
		{ object: dots.moon, onDrag: (w) => moveTo(moon, dots.moon, w) },
		{ object: dots.billboard, onDrag: (w) => moveTo(billboard, dots.billboard, w) }
	];

	for (const [text, anchor] of [
		['sun', dots.sun],
		['planet', dots.planet],
		['moon', dots.moon],
		['billboard', dots.billboard]
	] as const) {
		ctx.labels.add(group, anchor, text, -16);
	}

	let animate = true;
	const ticker = new Ticker(0.1);
	let readouts: {
		name: ReturnType<typeof readout>;
		local: ReturnType<typeof readout>;
		rotation: ReturnType<typeof readout>;
		world: ReturnType<typeof readout>;
	} | null = null;
	let treeControl: ReturnType<typeof tree> | null = null;

	const objectOf = (id: string) => nodes.find((n) => n.id === id)?.object;

	function select(id: string) {
		selected = id;
		for (const node of nodes) {
			const on = node.id === id;
			for (const line of node.lines)
				(line.material as THREE.LineBasicMaterial).opacity = on ? 1 : 0.55;
			for (const line of node.lines) (line.material as THREE.LineBasicMaterial).transparent = true;
		}
		if (treeControl) treeControl.items.forEach((item, i) => (item.active = nodes[i].id === id));
		refresh();
	}

	const fmt = (v: THREE.Vector3) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`;
	// orbit angles keep growing while animating, so wrap them into 0–359°
	const deg = (radians: number) => {
		const d = Math.round(THREE.MathUtils.radToDeg(radians)) % 360;
		return `${d < 0 ? d + 360 : d}°`;
	};
	const fmtRotation = (e: THREE.Euler) => `${deg(e.x)}, ${deg(e.y)}, ${deg(e.z)}`;

	function refresh() {
		const object = objectOf(selected);
		if (!object || !readouts) return;
		readouts.name.value = nodes.find((n) => n.id === selected)?.label ?? '';
		readouts.local.value = fmt(object.position);
		// the hero tree spins inside its pose group, so show the spinning body's rotation
		readouts.rotation.value = fmtRotation(
			selected === 'hero' ? ctx.hero.body.rotation : object.rotation
		);
		object.getWorldPosition(world);
		readouts.world.value = fmt(group.worldToLocal(world.clone()));
	}

	return {
		group,
		camera: {
			position: new THREE.Vector3(7.5, 4.2, 10.5),
			target: new THREE.Vector3(1.4, -1.7, 0.6)
		},
		hero: { parent: sun, position: new THREE.Vector3(), scale: 1.3 },
		draggables,
		enter() {
			const [toggle, treeUi, name, local, rotation, worldPos] = ctx.hud.set(
				chips({
					id: 'animate',
					label: 'Animate',
					options: ['On', 'Off'],
					value: 0,
					onChange: (i) => (animate = i === 0)
				}),
				tree({
					id: 'tree',
					items: nodes.map((n) => ({
						label: n.label,
						depth: n.depth,
						active: n.id === selected,
						onPick: () => select(n.id)
					}))
				}),
				readout({ id: 'name', label: 'Selected', value: '' }),
				readout({ id: 'local', label: 'Local pos', value: '' }),
				readout({ id: 'rotation', label: 'Local rot', value: '' }),
				readout({ id: 'world', label: 'World pos', value: '' })
			);
			void toggle;
			treeControl = treeUi;
			readouts = { name, local, rotation, world: worldPos };
			animate = true;
			select(selected);
		},
		exit() {
			readouts = null;
			treeControl = null;
		},
		update(dt) {
			if (animate) {
				planetOrbit.rotation.y += dt * 0.35;
				moonOrbit.rotation.y += dt * 1.1;
			}
			for (const { line, from, to } of links) {
				from.getWorldPosition(world);
				const a = group.worldToLocal(world.clone());
				to.getWorldPosition(world);
				const b = group.worldToLocal(world.clone());
				const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
				attr.setXYZ(0, a.x, a.y, a.z);
				attr.setXYZ(1, b.x, b.y, b.z);
				attr.needsUpdate = true;
				line.computeLineDistances();
			}
			if (ticker.tick(dt)) refresh();
		},
		pick() {
			const hit = ctx.raycast([...pickables, ...ctx.hero.group.children], true)[0];
			if (!hit) return;
			if (hit.object.userData.nodeId) select(hit.object.userData.nodeId as string);
			else select('hero');
		}
	};
}
