/** Parse a `#/4` style hash (1-based) into a 0-based slide index, or null. */
export function parseHash(hash: string): number | null {
	const match = hash.match(/^#\/(\d+)$/);
	if (!match) return null;
	return Number(match[1]) - 1;
}

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function formatHash(index: number): string {
	return `#/${index + 1}`;
}
