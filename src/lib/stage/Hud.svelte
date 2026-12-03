<script lang="ts">
	import type { Side } from '../deck/types.ts';
	import type { Hud } from './hud.svelte.ts';

	let { hud, side }: { hud: Hud; side: Side } = $props();

	/** Release keyboard focus so arrow keys keep navigating slides. */
	function blur(event: Event) {
		(event.currentTarget as HTMLElement).blur();
	}
</script>

{#if hud.portal}
	<div
		class="portal"
		style:left="{hud.portal.x}px"
		style:top="{hud.portal.y}px"
		style:width="{hud.portal.w}px"
		style:height="{hud.portal.h}px"
	>
		<span>{hud.portal.caption}</span>
	</div>
{/if}

{#if hud.controls.length}
	<div class="hud" data-side={side}>
		{#each hud.controls as control (control.id)}
			{#if control.type === 'slider'}
				<label class="row">
					<span class="name">{control.label}</span>
					<input
						type="range"
						min={control.min}
						max={control.max}
						step={control.step}
						value={control.value}
						oninput={(event) => {
							control.value = Number(event.currentTarget.value);
							control.onChange(control.value);
						}}
						onchange={blur}
					/>
					<span class="value">
						{control.format ? control.format(control.value) : control.value}
					</span>
				</label>
			{:else if control.type === 'chips'}
				<div class="row chips">
					{#if control.label}<span class="name">{control.label}</span>{/if}
					{#each control.options as option, index (option)}
						<button
							type="button"
							class:active={control.value === index}
							onclick={(event) => {
								control.value = index;
								control.onChange(index);
								blur(event);
							}}
						>
							{option}
						</button>
					{/each}
				</div>
			{:else if control.type === 'readout'}
				<div class="row readout">
					<span class="name">{control.label}</span>
					<span class="value">{control.value}</span>
				</div>
			{:else if control.type === 'tree'}
				<ul class="tree">
					{#each control.items as item (item.label)}
						<li>
							<button
								type="button"
								class:active={item.active}
								style:padding-left="{item.depth * 14 + 8}px"
								onclick={(event) => {
									item.onPick();
									blur(event);
								}}
							>
								{item.label}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		{/each}
	</div>
{/if}

<style>
	.portal {
		position: fixed;
		z-index: 4;
		box-sizing: border-box;
		border: 1px solid #fff;
		pointer-events: none;
	}

	.portal span {
		position: absolute;
		left: 0;
		top: 100%;
		margin-top: 6px;
		font-size: calc(0.7rem * var(--text-scale, 1));
		letter-spacing: 0.08em;
		color: var(--dim);
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
	}

	.hud {
		position: fixed;
		z-index: 4;
		/* zoom scales offsets too, so divide them to keep the panel aligned with the page edges */
		bottom: calc(64px / var(--text-scale, 1));
		width: min(400px, 42vw);
		padding: 0.8rem 1rem;
		box-sizing: border-box;
		border: 1px solid var(--line);
		background: rgb(0 0 0 / 0.72);
		font-size: 0.78rem;
		letter-spacing: 0.04em;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		zoom: var(--text-scale, 1);
	}

	/* the HUD sits on the side opposite to the slide text */
	.hud[data-side='left'] {
		right: calc(clamp(24px, 5vw, 80px) / var(--text-scale, 1));
	}

	.hud[data-side='right'] {
		left: calc(clamp(24px, 5vw, 80px) / var(--text-scale, 1));
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}

	.name {
		min-width: 6.2em;
		color: var(--dim);
	}

	.value {
		min-width: 3.2em;
		margin-left: auto;
		text-align: right;
	}

	.readout .value {
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
	}

	input[type='range'] {
		flex: 1;
		min-width: 0;
		accent-color: #fff;
	}

	.chips {
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.chips .name {
		min-width: 0;
		margin-right: 0.2rem;
	}

	button {
		padding: 0.3rem 0.7rem;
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

	button:hover {
		border-color: #fff;
	}

	button.active {
		background: #fff;
		color: #000;
		border-color: #fff;
	}

	.tree {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tree button {
		display: block;
		width: 100%;
		padding-top: 0.18rem;
		padding-bottom: 0.18rem;
		border: 0;
		border-radius: 0;
		text-align: left;
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		color: var(--dim);
	}

	.tree button.active {
		color: #000;
	}
</style>
