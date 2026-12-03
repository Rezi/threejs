import type { DeckState } from './deck.svelte';

/** Keyboard shortcuts shared by the main deck and the presenter window. */
export function handleDeckKey(event: KeyboardEvent, deck: DeckState): void {
	if (event.metaKey || event.ctrlKey || event.altKey) return;

	switch (event.key) {
		case 'ArrowRight':
		case 'ArrowDown':
		case 'PageDown':
		case ' ':
		case 'Enter':
			event.preventDefault();
			deck.forward();
			break;
		case 'ArrowLeft':
		case 'ArrowUp':
		case 'PageUp':
		case 'Backspace':
			event.preventDefault();
			deck.back();
			break;
		case 'Home':
			event.preventDefault();
			deck.go(0);
			break;
		case 'End':
			event.preventDefault();
			deck.go(deck.count - 1);
			break;
		case 'n':
		case 'N':
			deck.toggleNotes();
			break;
		case 'p':
		case 'P':
			if (deck.role === 'main') {
				window.open('/presenter', 'threejs-presenter', 'width=960,height=640');
			}
			break;
		case '+':
		case '=':
			if (deck.role === 'main') deck.scaleText(0.1);
			break;
		case '-':
		case '_':
			if (deck.role === 'main') deck.scaleText(-0.1);
			break;
		case '0':
			if (deck.role === 'main') deck.resetTextScale();
			break;
		case 'f':
		case 'F':
			if (document.fullscreenElement) void document.exitFullscreen();
			else void document.documentElement.requestFullscreen();
			break;
	}
}
