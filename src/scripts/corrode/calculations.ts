// What the page asks of corrode, on top of its own API: the starting
// conditions, readable reasons for skipped models, and a chosen sweep range.

import { getModel, InputError, polarization, predict, type Inputs, type Polarization } from 'corrode';

/**
 * What the fields start with, and what "Standard conditions" restores: one
 * pipeline case every model runs on without warnings. Inputs with a model
 * default are left out, and so is co2_fugacity_bar, which would override the
 * pressure and CO2 content.
 */
export const STANDARD_CONDITIONS: Readonly<Record<string, number>> = {
	temperature_c: 60,
	pressure_bar: 10,
	co2_mol_percent: 10,
	velocity_m_s: 4,
	diameter_m: 0.1,
	ph: 5,
	wall_shear_stress_pa: 30, // about what 4 m/s gives in a 0.1 m pipe
};

/** An input's label without its explanation, lower-cased for use mid-sentence unless it is a formula. */
function shortLabel(modelId: string, name: string): string {
	const spec = getModel(modelId).inputs.find((s) => s.name === name);
	const label = (spec?.label ?? name).split(' (')[0];
	return /^.[a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;
}

/** Why compare() could not run a model, in words rather than input names. */
export function skipReason(modelId: string, inputs: Inputs): string {
	const names = new Set(getModel(modelId).inputs.map((s) => s.name));
	const accepted = Object.fromEntries(Object.entries(inputs).filter(([name]) => names.has(name)));
	try {
		predict(modelId, accepted);
	} catch (error) {
		if (!(error instanceof InputError)) return `Not run: ${(error as Error).message}`;
		const problems = Object.entries(error.errors);
		const missing = problems.filter(([, p]) => p.startsWith('required')).map(([name]) => shortLabel(modelId, name));
		const other = problems
			.filter(([, p]) => !p.startsWith('required'))
			.map(([name, p]) => `${shortLabel(modelId, name)} ${p}`);
		const parts = missing.length ? [`needs ${missing.join(' and ')}`] : [];
		return `Not run: ${[...parts, ...other].join('; ')}`;
	}
	return 'Not run';
}

export const SWEEP_POINTS = 201;

/**
 * Polarization curves from lowV to highV (V vs SHE). Either end may be null,
 * for the model's own default there. Sweep problems throw an InputError under
 * low_v or high_v, like a model input.
 */
export function sweep(
	modelId: string,
	inputs: Inputs,
	lowV: number | null,
	highV: number | null,
): Polarization {
	const errors: Record<string, string> = {};
	for (const [name, value] of [
		['low_v', lowV],
		['high_v', highV],
	] as const) {
		if (value !== null && !(Number.isFinite(value) && value >= -3 && value <= 3)) {
			errors[name] = 'must be between -3 and 3';
		}
	}
	if (!Object.keys(errors).length && lowV !== null && highV !== null && lowV >= highV) {
		errors.high_v = 'must be higher than the lowest potential';
	}
	if (Object.keys(errors).length) throw new InputError(errors);
	const curves = polarization(modelId, inputs);
	if (lowV === null && highV === null) return curves;
	const low = lowV ?? (curves.potentials_v[0] as number);
	const high = highV ?? (curves.potentials_v.at(-1) as number);
	if (low >= high) {
		throw new InputError({ [lowV !== null ? 'low_v' : 'high_v']: 'is past the default for the other end; set both' });
	}
	const step = (high - low) / (SWEEP_POINTS - 1);
	return polarization(modelId, inputs, Array.from({ length: SWEEP_POINTS }, (_, k) => low + k * step));
}
