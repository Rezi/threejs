import { describe, expect, it } from 'vitest';
import { clamp, formatHash, parseHash } from './nav';

describe('nav helpers', () => {
	it('parses 1-based hashes to 0-based indexes', () => {
		expect(parseHash('#/1')).toBe(0);
		expect(parseHash('#/12')).toBe(11);
	});

	it('ignores anything else', () => {
		expect(parseHash('')).toBeNull();
		expect(parseHash('#foo')).toBeNull();
		expect(parseHash('#/x')).toBeNull();
	});

	it('round-trips', () => {
		expect(parseHash(formatHash(5))).toBe(5);
	});

	it('clamps', () => {
		expect(clamp(-1, 0, 3)).toBe(0);
		expect(clamp(9, 0, 3)).toBe(3);
		expect(clamp(2, 0, 3)).toBe(2);
	});
});
