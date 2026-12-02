export type Side = 'left' | 'right';

export interface Slide {
	/** Stable id, also used to bind a 3D scene to the slide. */
	id: string;
	/** Small uppercase label above the title. */
	kicker: string;
	title: string;
	/** Short paragraphs / bullet lines. */
	body: string[];
	/** Which side the text sits on; the 3D scene lives on the other side. */
	side: Side;
	/** Wider text column (used by the comparison table). */
	wide?: boolean;
	/** Two-column comparison table (only used on the "Web vs 3D" slide). */
	table?: { head: [string, string]; rows: [string, string][] };
	/** Short code sample shown under the text. */
	code?: string;
	/** Plain list of links (thank-you slide). */
	links?: string[];
	/** One-line hint about the interactive demo. */
	hint?: string;
	/** Simple speaker notes, one string per talking point. */
	notes: string[];
}
