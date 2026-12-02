// The corrode calculator. Forms are generated from each model's describe(), so
// new models need no changes here. Two tabs: Simple (any model's rate, or all
// models compared) and Advanced (polarization curves, for models built from
// electrode kinetics).

import {
	compare,
	describe,
	InputError,
	listModels,
	predict,
	type CorrosionResult,
	type InputSpec,
	type Inputs,
	type ModelDescription,
	type Polarization,
} from 'corrode';
import { skipReason, STANDARD_CONDITIONS, sweep } from './calculations';
import { drawChart, lineKey, seriesOf, valueAt } from './chart';
import { capitalize, CHOICE_LABELS, chem, describeLimits, format, humanize, sentence, splitLabel } from './text';

type Value = string | number | boolean;
type Model = ModelDescription & { validation: string };
/** The Advanced tab's own inputs, rendered like a model's. */
type FieldSpec = Pick<InputSpec, 'name' | 'type' | 'required' | 'label' | 'unit'> &
	Partial<InputSpec> & { hint?: string };

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const SWEEP_SPECS: FieldSpec[] = [
	{
		name: 'low_v',
		type: 'number',
		required: false,
		label: 'Lowest potential',
		unit: 'V vs SHE',
		hint: 'Leave blank to start 0.7 V below the corrosion potential.',
	},
	{
		name: 'high_v',
		type: 'number',
		required: false,
		label: 'Highest potential',
		unit: 'V vs SHE',
		hint: 'Leave blank to end 0.3 V above the corrosion potential.',
	},
];

// Validation status by model id, worked out when the page was built.
const coverage: Record<string, string> = JSON.parse($('corrode-coverage').textContent ?? '{}');
const models: Model[] = listModels().map((m) => ({ ...describe(m.id), validation: coverage[m.id] ?? '' }));
/** Current form values by input name, shared between models and tabs. */
const values: Record<string, Value> = {};

// ---------- the forms ----------

interface Form {
	select: HTMLSelectElement;
	fields: HTMLElement;
	error: HTMLElement;
	choices: Model[];
	model(): Model;
	specs(): FieldSpec[];
	show(): void;
}

/** One model form: a model dropdown, its description, its fields and an error line. */
function modelForm(prefix: string, choices: Model[], extraSpecs: FieldSpec[] = []): Form {
	const ids = (name: string) => $(`${prefix}${name}`);
	const form: Form = {
		select: ids('model') as HTMLSelectElement,
		fields: ids('fields'),
		error: ids('form-error'),
		choices,
		model: () => choices.find((m) => m.id === form.select.value) ?? (choices[0] as Model),
		specs: () => [...form.model().inputs, ...extraSpecs],
		show() {
			const model = form.model();
			ids('model-description').textContent = chem(model.description);
			ids('model-reference').textContent = chem(model.reference);
			ids('model-validation').textContent = `${model.validation}.`;
			form.fields.replaceChildren(...form.specs().map((spec) => renderField(spec, prefix)));
			showFieldErrors(form, {});
		},
	};
	for (const model of choices) form.select.append(new Option(model.name, model.id));
	return form;
}

function renderField(spec: FieldSpec, prefix: string): HTMLElement {
	const id = `${prefix}input-${spec.name}`;
	const wrapper = document.createElement('div');
	wrapper.className = 'field';
	wrapper.dataset.name = spec.name;

	const label = document.createElement('label');
	label.htmlFor = id;
	const labelText = document.createElement('span');
	labelText.className = 'field-label';
	const { name, explanation } = splitLabel(spec.label);
	labelText.textContent = chem(spec.unit ? `${name} (${spec.unit})` : name);
	label.append(labelText);
	if (!spec.required && spec.type === 'number') {
		const optional = document.createElement('span');
		optional.className = 'optional';
		optional.textContent = 'optional';
		label.append(' ', optional);
	}

	let control: HTMLInputElement | HTMLSelectElement;
	if (spec.type === 'boolean') {
		const box = document.createElement('input');
		box.type = 'checkbox';
		box.checked = Boolean(values[spec.name] ?? spec.default ?? false);
		box.addEventListener('change', () => (values[spec.name] = box.checked));
		wrapper.classList.add('checkbox');
		control = box;
	} else if (spec.type === 'choice') {
		const select = document.createElement('select');
		for (const choice of spec.choices ?? []) select.append(new Option(CHOICE_LABELS[choice] ?? humanize(choice), choice));
		select.value = String(values[spec.name] ?? spec.default ?? spec.choices?.[0] ?? '');
		select.addEventListener('change', () => (values[spec.name] = select.value));
		control = select;
	} else {
		const input = document.createElement('input');
		input.type = 'text'; // not "number": browsers silently discard text they can't parse
		input.inputMode = 'decimal';
		input.autocomplete = 'off';
		input.value = String(values[spec.name] ?? spec.default ?? '');
		input.required = spec.required;
		input.addEventListener('input', () => (values[spec.name] = input.value));
		control = input;
	}
	control.id = id;
	control.name = spec.name;

	const hint = document.createElement('p');
	hint.className = 'hint';
	hint.id = `${id}-hint`;
	hint.textContent = chem(spec.hint ?? [explanation, describeLimits(spec as InputSpec)].filter(Boolean).join(' '));

	const error = document.createElement('p');
	error.className = 'field-error';
	error.id = `${id}-error`;
	error.hidden = true;

	control.setAttribute('aria-describedby', `${hint.id} ${error.id}`);
	if (spec.type === 'boolean') {
		label.prepend(control, ' ');
		wrapper.append(label, hint, error);
	} else {
		wrapper.append(label, control, hint, error);
	}
	return wrapper;
}

/** Inputs for one model, from the stored values, in the types corrode expects. */
function inputsFor(specs: FieldSpec[]): Record<string, Value> {
	const inputs: Record<string, Value> = {};
	for (const spec of specs) {
		const value = values[spec.name] ?? spec.default;
		if (value === undefined || value === null) continue;
		if (spec.type === 'number') {
			const text = String(value).trim();
			if (text === '') continue;
			const number = Number(text);
			inputs[spec.name] = Number.isFinite(number) ? number : text; // corrode reports non-numbers
		} else {
			inputs[spec.name] = value;
		}
	}
	return inputs;
}

function showFieldErrors(form: Form, errors: Readonly<Record<string, string>>): void {
	const wrappers = [...form.fields.children] as HTMLElement[];
	for (const wrapper of wrappers) {
		const message = errors[wrapper.dataset.name ?? ''];
		const error = wrapper.querySelector('.field-error') as HTMLElement;
		const control = wrapper.querySelector('input, select') as HTMLElement;
		error.hidden = !message;
		error.textContent = message ? `${capitalize(message)}.` : '';
		control.toggleAttribute('aria-invalid', Boolean(message));
	}
	const fieldNames = new Set(wrappers.map((w) => w.dataset.name));
	const unplaced = Object.entries(errors)
		.filter(([name]) => !fieldNames.has(name))
		.map(([name, message]) => `${name}: ${message}`);
	showFormError(form, unplaced.join('; '));
	(form.fields.querySelector('[aria-invalid]') as HTMLElement | null)?.focus();
}

function showFormError(form: Form, text: string): void {
	form.error.textContent = text;
	form.error.hidden = !text;
}

/** Run a calculation, showing input errors next to their fields. Null when it failed. */
function attempt<T>(form: Form, run: () => T): T | null {
	try {
		const result = run();
		showFieldErrors(form, {});
		return result;
	} catch (error) {
		if (error instanceof InputError) {
			showFieldErrors(form, error.errors);
		} else {
			showFieldErrors(form, {});
			showFormError(form, (error as Error).message);
		}
		return null;
	}
}

// ---------- tabs ----------

const TABS = ['simple', 'advanced'] as const;
type Tab = (typeof TABS)[number];

const simple = modelForm('', models);
const advanced = modelForm('adv-', models.filter((m) => m.polarization), SWEEP_SPECS);

function setUpTabs(): void {
	for (const name of TABS) {
		const tab = $(`tab-${name}`);
		tab.addEventListener('click', () => showTab(name));
		tab.addEventListener('keydown', (event) => {
			const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[event.key];
			if (!step) return;
			const next = TABS[(TABS.indexOf(name) + step + TABS.length) % TABS.length] as Tab;
			showTab(next);
			$(`tab-${next}`).focus();
		});
	}
}

function showTab(name: Tab, updateHash = true): void {
	for (const other of TABS) {
		const selected = other === name;
		const tab = $(`tab-${other}`);
		tab.setAttribute('aria-selected', String(selected));
		tab.tabIndex = selected ? 0 : -1;
		$(`view-${other}`).hidden = !selected;
	}
	// Values typed on one tab carry over: redraw the fields from them.
	if (name === 'advanced' && advanced.choices.length) advanced.show();
	if (name === 'simple') simple.show();
	if (updateHash) history.replaceState(null, '', name === 'advanced' ? '#mode=advanced' : location.pathname);
}

/** Clear every field (or fill in the standard conditions) on both tabs, and the results. */
function resetValues(start: Readonly<Record<string, Value>>): void {
	for (const name of Object.keys(values)) delete values[name];
	Object.assign(values, start);
	clearResults();
	clearCurves();
	const advancedTab = $('tab-advanced').getAttribute('aria-selected') === 'true';
	showTab(advancedTab ? 'advanced' : 'simple');
	((advancedTab ? advanced : simple).fields.querySelector('input, select') as HTMLElement | null)?.focus();
}

// ---------- Simple tab ----------

function calculate(): void {
	const model = simple.model();
	const inputs = inputsFor(model.inputs);
	clearResults();
	const result = attempt(simple, () => predict(model.id, inputs));
	if (!result) return;
	writeHash({ model: model.id, ...inputs });
	showResult(result);
}

function compareAll(): void {
	// Every input of every model, first definition of each name winning.
	const specs = new Map<string, InputSpec>();
	for (const model of models) for (const spec of model.inputs) if (!specs.has(spec.name)) specs.set(spec.name, spec);
	const inputs: Inputs = inputsFor([...specs.values()]);
	clearResults();
	const response = attempt(simple, () => compare(inputs));
	if (!response) return;
	const rows = models.map((model) => {
		const row = document.createElement('tr');
		const result = response.results[model.id];
		const notes = result ? result.warnings.map(sentence).join(' ') : sentence(skipReason(model.id, inputs));
		row.append(cell(model.name, 'th'), cell(result ? format(result.rate_mm_per_year) : '–'), cell(notes));
		if (!result) row.classList.add('skipped');
		return row;
	});
	$('comparison-rows').replaceChildren(...rows);
	$('results-empty').hidden = true;
	$('comparison').hidden = false;
	revealResults('results-heading');
}

function showResult(result: CorrosionResult): void {
	$('rate-mm').textContent = format(result.rate_mm_per_year);
	$('rate-mpy').textContent = format(result.rate_mpy);
	showWarnings($('warnings'), result.warnings);
	$('components').replaceChildren(
		...Object.entries(result.components).map(([name, value]) => {
			const row = document.createElement('tr');
			row.append(cell(humanize(name), 'th'), cell(format(value)));
			return row;
		}),
	);
	$('results-empty').hidden = true;
	$('result').hidden = false;
	revealResults('results-heading');
}

function showWarnings(list: HTMLElement, warnings: readonly string[]): void {
	list.replaceChildren(
		...warnings.map((text) => {
			const item = document.createElement('li');
			item.textContent = sentence(text);
			return item;
		}),
	);
}

/** On a phone the results sit below the form; bring them into view. */
function revealResults(headingId: string): void {
	if (matchMedia('(max-width: 860px)').matches) $(headingId).scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function clearResults(): void {
	$('result').hidden = true;
	$('comparison').hidden = true;
	$('results-empty').hidden = false;
}

// ---------- Advanced tab: polarization curves ----------

/** The last plotted result, for the chart, table and CSV. */
let curves: (Polarization & { modelId: string; rate: CorrosionResult }) | null = null;

function plotCurves(): void {
	const model = advanced.model();
	const inputs = inputsFor(model.inputs);
	const ends = inputsFor(SWEEP_SPECS);
	clearCurves();
	const result = attempt(advanced, () => {
		// Sweep values are checked here: they are not model inputs.
		const errors = Object.fromEntries(
			Object.entries(ends)
				.filter(([, value]) => typeof value !== 'number')
				.map(([name]) => [name, 'must be a number']),
		);
		if (Object.keys(errors).length) throw new InputError(errors);
		const low = (ends.low_v as number | undefined) ?? null;
		const high = (ends.high_v as number | undefined) ?? null;
		return { ...sweep(model.id, inputs, low, high), modelId: model.id, rate: predict(model.id, inputs) };
	});
	if (!result) return;
	writeHash({ mode: 'advanced', model: model.id, ...inputs, ...ends });
	curves = result;
	showCurves();
}

function clearCurves(): void {
	curves = null;
	$('adv-result').hidden = true;
	$('adv-empty').hidden = false;
}

function showCurves(): void {
	if (!curves) return;
	const series = seriesOf(curves);
	$('adv-ecorr').textContent = format(curves.corrosion_potential_v);
	$('adv-icorr').textContent = format(curves.corrosion_current_a_m2);
	$('adv-rate').textContent = format(curves.rate.rate_mm_per_year);
	showWarnings($('adv-warnings'), curves.warnings);
	$('adv-legend').replaceChildren(
		...series.map((s) => {
			const item = document.createElement('li');
			item.append(lineKey(s), document.createTextNode(s.label));
			return item;
		}),
	);
	renderTable(curves);
	$('adv-empty').hidden = true;
	$('adv-result').hidden = false; // before drawing, so the chart can measure its width
	drawChart($('adv-chart'), $('adv-tooltip'), curves);
	revealResults('adv-results-heading');
}

function renderTable(result: Polarization): void {
	const series = seriesOf(result);
	const head = document.createElement('tr');
	head.append(colHeader('Potential (V vs SHE)'));
	for (const s of series) {
		head.append(colHeader(s.name === 'net_a_m2' ? 'Net current, signed (A/m²)' : `${s.label} (A/m²)`));
	}
	$('adv-table-head').replaceChildren(head);
	$('adv-table-rows').replaceChildren(
		...result.potentials_v.map((e, k) => {
			const row = document.createElement('tr');
			row.append(cell(format(e), 'th'));
			for (const s of series) row.append(cell(format(valueAt(result, s, k))));
			return row;
		}),
	);
}

function downloadCSV(): void {
	if (!curves) return;
	const result = curves;
	const series = seriesOf(result);
	const header = ['potential_v_she', ...series.map((s) => (s.name === 'net_a_m2' ? 'net_signed_a_m2' : s.name))];
	const lines = [header.join(',')];
	result.potentials_v.forEach((e, k) => {
		lines.push([e, ...series.map((s) => valueAt(result, s, k))].map(String).join(','));
	});
	const link = document.createElement('a');
	link.href = URL.createObjectURL(new Blob([`${lines.join('\n')}\n`], { type: 'text/csv' }));
	link.download = `corrode-${result.modelId}-polarization.csv`;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

function colHeader(text: string): HTMLTableCellElement {
	const th = document.createElement('th');
	th.scope = 'col';
	th.textContent = text;
	return th;
}

function cell(text: string, tag: 'td' | 'th' = 'td'): HTMLTableCellElement {
	const element = document.createElement(tag);
	if (tag === 'th') element.scope = 'row';
	element.textContent = text;
	return element;
}

// Redraw at the new width (text stays its real size, unlike a scaled image).
let lastWidth = 0;
new ResizeObserver((entries) => {
	const width = Math.round(entries[0]?.contentRect.width ?? 0);
	if (curves && width !== lastWidth && !$('adv-result').hidden) {
		lastWidth = width;
		drawChart($('adv-chart'), $('adv-tooltip'), curves);
	}
}).observe($('adv-chart'));

// ---------- shareable links: #model=...&name=value ----------

function writeHash(entries: Record<string, Value>): void {
	const params = new URLSearchParams();
	for (const [name, value] of Object.entries(entries)) params.set(name, String(value));
	history.replaceState(null, '', `#${params}`);
}

function readHash(): { model: string | null; mode: string | null; values: Record<string, Value> } {
	const params = new URLSearchParams(location.hash.slice(1));
	const found = { model: params.get('model'), mode: params.get('mode'), values: {} as Record<string, Value> };
	for (const [name, value] of params) {
		if (name === 'model' || name === 'mode') continue;
		found.values[name] = value === 'true' ? true : value === 'false' ? false : value;
	}
	return found;
}

// ---------- start ----------

function start(): void {
	const fromHash = readHash();
	// A shared link restores exactly what was shared; otherwise start from the
	// standard conditions, so Calculate works straight away.
	Object.assign(values, fromHash.model ? fromHash.values : STANDARD_CONDITIONS);
	const tab: Tab = fromHash.mode === 'advanced' ? 'advanced' : 'simple';
	const form = tab === 'advanced' ? advanced : simple;
	if (form.choices.some((m) => m.id === fromHash.model)) form.select.value = fromHash.model as string;

	simple.select.addEventListener('change', () => {
		simple.show();
		clearResults();
	});
	advanced.select.addEventListener('change', () => {
		advanced.show();
		clearCurves();
	});
	$('inputs').addEventListener('submit', (event) => {
		event.preventDefault();
		calculate();
	});
	$('compare').addEventListener('click', compareAll);
	$('adv-inputs').addEventListener('submit', (event) => {
		event.preventDefault();
		plotCurves();
	});
	$('adv-download').addEventListener('click', downloadCSV);
	for (const prefix of ['', 'adv-']) {
		$(`${prefix}clear`).addEventListener('click', () => resetValues({}));
		$(`${prefix}standard`).addEventListener('click', () => resetValues(STANDARD_CONDITIONS));
	}
	setUpTabs();

	simple.show();
	if (advanced.choices.length) advanced.show();
	$('app').hidden = false;
	showTab(tab, false);
	if (fromHash.model) (tab === 'advanced' ? plotCurves : calculate)(); // a shared link shows its result
}

start();
