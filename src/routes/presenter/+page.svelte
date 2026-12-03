<script lang="ts">
	import { onMount } from 'svelte';
	import { DeckState } from '#lib/deck/deck.svelte.ts';
	import { handleDeckKey } from '#lib/deck/keys.ts';

	const deck = new DeckState('presenter');
	const onkeydown = (event: KeyboardEvent) => handleDeckKey(event, deck);
	const TARGET_SECONDS = 20 * 60;

	let startedAt = $state<number | null>(null);
	let now = $state(Date.now());

	onMount(() => {
		const stop = deck.start();
		const timer = setInterval(() => (now = Date.now()), 500);
		return () => {
			stop();
			clearInterval(timer);
		};
	});

	const elapsed = $derived(startedAt === null ? 0 : Math.floor((now - startedAt) / 1000));
	const over = $derived(elapsed > TARGET_SECONDS);

	function format(seconds: number): string {
		const m = Math.floor(seconds / 60);
		const s = seconds % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}

	function toggleTimer() {
		startedAt = startedAt === null ? Date.now() : null;
		now = Date.now();
	}
</script>

<svelte:head>
	<title>Presenter · Three.js & 3D basics</title>
</svelte:head>

<svelte:window {onkeydown} />

<main>
	<header>
		<span class="count">{deck.index + 1} / {deck.count}</span>
		<button
			type="button"
			class="timer"
			class:over
			onclick={toggleTimer}
			title="Start / reset timer"
		>
			{format(elapsed)} <small>/ {format(TARGET_SECONDS)}</small>
		</button>
	</header>

	<p class="kicker">{deck.slide.kicker}</p>
	<h1>{deck.slide.title}</h1>

	<ul class="notes">
		{#each deck.slide.notes as note (note)}
			<li>{note}</li>
		{/each}
	</ul>

	<footer>
		<span>Next</span>
		<strong>{deck.next ? deck.next.title : 'End'}</strong>
		<span class="keys">← → navigate · click timer to start · + − 0 text size (main window)</span>
	</footer>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
		box-sizing: border-box;
		padding: 2rem 2.5rem;
		overflow: auto;
	}

	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 2rem;
	}

	.count,
	.kicker {
		font-size: 0.8rem;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--dim);
	}

	.kicker {
		margin: 0 0 0.6rem;
	}

	.timer {
		padding: 0.4rem 1rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: transparent;
		color: #fff;
		font: inherit;
		font-size: 1.4rem;
		cursor: pointer;
	}

	.timer small {
		font-size: 0.8rem;
		color: var(--dim);
	}

	.timer.over {
		background: #fff;
		color: #000;
	}

	h1 {
		margin: 0 0 1.5rem;
		font-size: clamp(2rem, 6vw, 4rem);
		line-height: 1;
		letter-spacing: -0.02em;
	}

	.notes {
		flex: 1;
		margin: 0;
		padding-left: 1.3rem;
		font-size: clamp(1.2rem, 2.6vw, 1.8rem);
		line-height: 1.4;
	}

	.notes li {
		margin-bottom: 0.9rem;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.8rem;
		align-items: baseline;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
	}

	footer span {
		font-size: 0.75rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--dim);
	}

	footer .keys {
		margin-left: auto;
		letter-spacing: 0.05em;
		text-transform: none;
	}
</style>
