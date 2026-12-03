<script lang="ts">
	import type { Slide } from './types';

	let { slide }: { slide: Slide } = $props();
</script>

<section class="panel" class:wide={slide.wide} data-side={slide.side}>
	<div class="block">
		<p class="kicker">{slide.kicker}</p>
		<h1>{slide.title}</h1>

		{#each slide.body as line (line)}
			<p class="body">{line}</p>
		{/each}

		{#if slide.table}
			<table>
				<thead>
					<tr>
						<th>{slide.table.head[0]}</th>
						<th>{slide.table.head[1]}</th>
					</tr>
				</thead>
				<tbody>
					{#each slide.table.rows as [web, three] (web)}
						<tr>
							<td>{web}</td>
							<td>{three}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		{#if slide.code}
			<pre class="code"><code>{slide.code}</code></pre>
		{/if}

		{#if slide.links}
			<ul class="links">
				{#each slide.links as link (link)}
					<li><a href={`https://${link}`} target="_blank" rel="noreferrer">{link}</a></li>
				{/each}
			</ul>
		{/if}

		{#if slide.hint}
			<p class="hint">{slide.hint}</p>
		{/if}
	</div>
</section>

<style>
	.panel {
		position: absolute;
		inset: 0 auto 0 0;
		display: flex;
		align-items: center;
		width: min(44vw, 640px);
		padding: 0 0 0 clamp(24px, 5vw, 80px);
		pointer-events: none;
	}

	.panel[data-side='right'] {
		inset: 0 0 0 auto;
		padding: 0 clamp(24px, 5vw, 80px) 0 0;
	}

	.panel.wide {
		width: min(52vw, 760px);
	}

	/* Only the text block takes the pointer, so the 3D scene stays draggable around it. */
	.block {
		/* flex items default to min-width: auto, which lets a long code line push past the column */
		min-width: 0;
		pointer-events: auto;
		/* in-deck text scaling (+ / -); unlike browser zoom it leaves the canvas alone */
		zoom: var(--text-scale, 1);
		animation: rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
		text-shadow:
			0 0 18px #000,
			0 0 6px #000;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
	}

	.kicker {
		margin: 0 0 1rem;
		font-size: 0.8rem;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--dim);
	}

	h1 {
		margin: 0 0 1.6rem;
		font-size: clamp(2.2rem, 4.6vw, 4.6rem);
		line-height: 0.98;
		letter-spacing: -0.025em;
		font-weight: 900;
	}

	.body {
		margin: 0 0 0.8rem;
		max-width: 30ch;
		font-size: clamp(0.9rem, 1.2vw, 1.15rem);
		line-height: 1.3;
		color: rgb(255 255 255 / 0.82);
	}

	.wide .body {
		max-width: 38ch;
	}

	table {
		margin-top: 1.6rem;
		width: 100%;
		border-collapse: collapse;
		font-size: clamp(0.85rem, 1.15vw, 1.1rem);
	}

	th,
	td {
		padding: 0.5rem 0.9rem 0.5rem 0;
		text-align: left;
		border-bottom: 1px solid var(--line);
	}

	th {
		font-size: 0.72rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--dim);
	}

	td:first-child {
		color: var(--dim);
	}

	.code {
		margin: 1.4rem 0 0;
		padding: 0.9rem 1.1rem;
		max-width: 100%;
		overflow-x: auto;
		border: 1px solid var(--line);
		background: rgb(0 0 0 / 0.7);
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		font-size: clamp(0.7rem, 0.95vw, 0.9rem);
		line-height: 1.5;
		color: rgb(255 255 255 / 0.9);
		text-shadow: none;
	}

	.links {
		margin: 1.4rem 0 0;
		padding: 0;
		list-style: none;
		font-size: clamp(1rem, 1.4vw, 1.3rem);
	}

	.links li {
		margin: 0.35rem 0;
	}

	.links a {
		color: #fff;
		text-decoration: none;
		border-bottom: 1px solid var(--line);
	}

	.links a:hover {
		border-bottom-color: #fff;
	}

	.hint {
		margin: 1.8rem 0 0;
		font-size: 0.8rem;
		letter-spacing: 0.06em;
		color: var(--dim);
	}
</style>
