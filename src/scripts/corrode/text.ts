// Turning corrode's names and messages into readable text.

import type { InputSpec } from 'corrode';

const UNITS: [suffix: string, unit: string][] = [
	['_mm_per_year', 'mm/year'],
	['_a_m2', 'A/m²'],
	['_v_she', 'V vs SHE'],
	['_mol_l', 'mol/L'],
	['_bar', 'bar'],
	['_c', '°C'],
	['_pa', 'Pa'],
];

// Words with a fixed spelling, never capitalized.
const WORDS: Record<string, string> = {
	co2: 'CO₂',
	ph: 'pH',
	st52: 'St-52',
	h: 'H⁺',
	h2co3: 'H₂CO₃',
	h2o: 'H₂O',
	h2s: 'H₂S',
};

export const CHOICE_LABELS: Record<string, string> = {
	st52: 'St-52',
	quenched_tempered: 'Quenched and tempered',
	rotating_cylinder: 'Rotating cylinder',
};

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** Chemical formulas with real subscripts: "H2CO3" -> "H₂CO₃", "H+" -> "H⁺". */
export function chem(text: string): string {
	return text
		.replace(/H2CO3|FeCO3|Fe3O4|H2S|H2O|CO2/g, (formula) =>
			formula.replace(/\d/g, (d) => SUBSCRIPTS[Number(d)] ?? d),
		)
		.replace(/\bH\+/g, 'H⁺');
}

export function capitalize(text: string): string {
	if (!text || text.startsWith('pH')) return text; // pH is never capitalized
	return text[0].toUpperCase() + text.slice(1);
}

/** Capitalized, with a full stop, and formulas subscripted. */
export function sentence(text: string): string {
	const trimmed = text.trim();
	if (!trimmed) return '';
	return chem(capitalize(trimmed) + (/[.!?]$/.test(trimmed) ? '' : '.'));
}

/** "co2_fugacity_bar" -> "CO₂ fugacity (bar)"; "quenched_tempered" -> "Quenched tempered". */
export function humanize(name: string): string {
	let base = name;
	let unit = '';
	for (const [suffix, label] of UNITS) {
		if (base.endsWith(suffix)) {
			base = base.slice(0, -suffix.length);
			unit = ` (${label})`;
			break;
		}
	}
	const [first = '', ...rest] = base.split('_');
	const words = [WORDS[first] ?? capitalize(first), ...rest.map((word) => WORDS[word] ?? word)];
	return words.join(' ') + unit;
}

/** "pH (leave blank to ...)" -> name "pH", explanation "Leave blank to ....". */
export function splitLabel(label: string): { name: string; explanation: string } {
	const match = label.match(/^(.*?) \((.*)\)$/);
	if (!match) return { name: label, explanation: '' };
	return { name: match[1], explanation: sentence(match[2]) };
}

/** An input's limits and recommended range, as a hint. */
export function describeLimits(spec: InputSpec): string {
	if (spec.type !== 'number') return '';
	const parts: string[] = [];
	if (spec.above !== null) parts.push(`above ${spec.above}`);
	if (spec.minimum !== null) parts.push(`at least ${spec.minimum}`);
	if (spec.maximum !== null) parts.push(`no more than ${spec.maximum}`);
	let text = parts.length ? `Must be ${parts.join(' and ')}.` : '';
	if (spec.recommended) {
		const [low, high] = spec.recommended;
		text += `${text ? ' ' : ''}Recommended: ${low} to ${high}.`;
	}
	return text;
}

/** Four significant figures, switching to exponents for very large or small values. */
export function format(value: number): string {
	if (value === 0) return '0';
	const size = Math.abs(value);
	if (size >= 1e5 || size < 1e-3) return value.toExponential(3);
	return String(Number(value.toPrecision(4)));
}
