<script lang="ts">
	import { DeckState } from '#lib/deck/deck.svelte.ts';
	import Deck from '#lib/deck/Deck.svelte';
	import Stage from '#lib/stage/Stage.svelte';

	const deck = new DeckState('main');
</script>

<svelte:head>
	<title>Three.js & 3D basics</title>
</svelte:head>

<Stage {deck} />
<Deck {deck} />
