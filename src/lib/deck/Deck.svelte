<script lang="ts">
	import { onMount } from 'svelte';
	import type { DeckState } from './deck.svelte';
	import { handleDeckKey } from './keys';
	import SlideText from './SlideText.svelte';

	let { deck }: { deck: DeckState } = $props();

	const onkeydown = (event: KeyboardEvent) => handleDeckKey(event, deck);

	onMount(() => deck.start());

	const progress = $derived(deck.index / (deck.count - 1));
	const counter = $derived(
		`${String(deck.index + 1).padStart(2, '0')} / ${String(deck.count).padStart(2, '0')}`
	);
</script>

<svelte:window {onkeydown} />

<div class="deck">
	<div class="progress" style:--p={progress}></div>

	{#key deck.slide.id}
		<SlideText slide={deck.slide} />
	{/key}

	{#if deck.notesOpen}
		<aside class="notes" aria-label="Speaker notes">
			<ul>
				{#each deck.slide.notes as note (note)}
					<li>{note}</li>
				{/each}
			</ul>
		</aside>
	{/if}

	<nav class="nav" data-side={deck.slide.side}>
		<button
			type="button"
			aria-label="Previous slide"
			onclick={() => deck.back()}
			disabled={deck.index === 0}
		>
			←
		</button>
		<span class="counter">{counter}</span>
		<button
			type="button"
			aria-label="Next slide"
			onclick={() => deck.forward()}
			disabled={deck.index === deck.count - 1}
		>
			→
		</button>
	</nav>
</div>

<style>
	.deck {
		position: fixed;
		inset: 0;
		z-index: 2;
		pointer-events: none;
	}

	.progress {
		position: absolute;
		inset: 0 0 auto 0;
		height: 2px;
		background: linear-gradient(to right, #fff calc(var(--p) * 100%), rgb(255 255 255 / 0.15) 0);
	}

	.notes {
		position: absolute;
		inset: auto 50% 64px auto;
		transform: translateX(50%);
		width: min(860px, 90vw);
		padding: 1rem 1.4rem;
		border: 1px solid var(--line);
		background: rgb(0 0 0 / 0.88);
		pointer-events: auto;
		animation: fade 0.2s ease both;
	}

	.notes ul {
		margin: 0;
		padding-left: 1.1rem;
		font-size: 1rem;
		line-height: 1.5;
		color: rgb(255 255 255 / 0.9);
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	.nav {
		position: absolute;
		bottom: 20px;
		left: clamp(24px, 5vw, 80px);
		display: flex;
		align-items: center;
		gap: 0.9rem;
		pointer-events: auto;
	}

	.nav[data-side='right'] {
		left: auto;
		right: clamp(24px, 5vw, 80px);
	}

	.nav button {
		width: 2.2rem;
		height: 2.2rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: transparent;
		color: #fff;
		font: inherit;
		cursor: pointer;
		transition:
			background 0.15s,
			color 0.15s;
	}

	.nav button:hover:not(:disabled) {
		background: #fff;
		color: #000;
	}

	.nav button:disabled {
		opacity: 0.25;
		cursor: default;
	}

	.counter {
		font-size: 0.8rem;
		letter-spacing: 0.18em;
		color: var(--dim);
	}
</style>
