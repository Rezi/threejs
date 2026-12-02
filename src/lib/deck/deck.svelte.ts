import { replaceState } from '$app/navigation';
import { slides } from './slides';
import { clamp, formatHash, parseHash } from './nav';

type Role = 'main' | 'presenter';

/**
 * Reactive deck state: current slide, notes visibility.
 * The main window and the presenter window stay in sync through a BroadcastChannel.
 */
export class DeckState {
	readonly slides = slides;
	readonly count = slides.length;
	readonly role: Role;

	index = $state(0);
	notesOpen = $state(false);

	slide = $derived(slides[this.index]);
	next = $derived(slides[this.index + 1] ?? null);

	#channel: BroadcastChannel | null = null;

	constructor(role: Role = 'main') {
		this.role = role;
	}

	go(index: number) {
		const target = clamp(index, 0, this.count - 1);
		if (target === this.index) return;
		this.index = target;
		if (this.role === 'main') this.#writeHash(target);
		this.#channel?.postMessage({ index: target });
	}

	forward() {
		this.go(this.index + 1);
	}

	back() {
		this.go(this.index - 1);
	}

	#writeHash(index: number) {
		// Hash only: keeps the slide in the URL (and survives reloads) without growing history.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void replaceState(formatHash(index), {});
	}

	toggleNotes() {
		this.notesOpen = !this.notesOpen;
	}

	/** Call once from onMount. Returns a cleanup function. */
	start(): () => void {
		const fromHash = () => {
			const parsed = parseHash(window.location.hash);
			if (parsed !== null) this.index = clamp(parsed, 0, this.count - 1);
		};
		if (this.role === 'main') {
			fromHash();
			window.addEventListener('hashchange', fromHash);
		}

		const channel = new BroadcastChannel('threejs-deck');
		channel.onmessage = (event: MessageEvent<{ index?: number; hello?: true }>) => {
			// A freshly opened presenter says hello; the main window answers with its position.
			if (event.data.hello) {
				if (this.role === 'main') channel.postMessage({ index: this.index });
				return;
			}
			if (typeof event.data.index !== 'number') return;
			this.index = clamp(event.data.index, 0, this.count - 1);
			if (this.role === 'main') this.#writeHash(this.index);
		};
		this.#channel = channel;
		if (this.role === 'presenter') channel.postMessage({ hello: true });

		return () => {
			window.removeEventListener('hashchange', fromHash);
			channel.close();
			this.#channel = null;
		};
	}
}
