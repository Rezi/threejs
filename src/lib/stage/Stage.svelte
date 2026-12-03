<script lang="ts">
	import type { DeckState } from '../deck/deck.svelte.ts';
	import { StageController } from './controller.ts';
	import HudView from './Hud.svelte';
	import { Hud } from './hud.svelte.ts';

	let { deck }: { deck: DeckState } = $props();

	const hud = new Hud();
	let container = $state<HTMLDivElement>();
	let controller = $state.raw<StageController>();

	// Create the WebGL stage once the container exists; dispose it on teardown.
	$effect(() => {
		if (!container) return;
		const stage = new StageController(container, hud);
		controller = stage;
		if (import.meta.env.DEV) (window as unknown as { __stage?: StageController }).__stage = stage;
		return () => {
			stage.dispose();
			controller = undefined;
		};
	});

	// Fly to the scene of the current slide.
	$effect(() => {
		controller?.go(deck.index, deck.slide.side);
	});
</script>

<div class="stage" bind:this={container}></div>
<HudView {hud} side={deck.slide.side} />

<style>
	.stage {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: #000;
	}

	.stage :global(.stage-canvas) {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
	}

	.stage :global(.stage-labels) {
		position: absolute;
		inset: 0;
		z-index: 1;
		overflow: hidden;
		pointer-events: none;
	}

	.stage :global(.label) {
		position: absolute;
		left: 0;
		top: 0;
		white-space: nowrap;
		font-size: calc(0.7rem * var(--text-scale, 1));
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgb(255 255 255 / 0.85);
		text-shadow:
			0 0 6px #000,
			0 0 2px #000;
		will-change: transform;
	}
</style>
