// Polarization curves as a hand-drawn SVG chart: potential (y) against log
// current density (x), with a hover and arrow-key readout.

import type { Polarization } from 'corrode';
import { format, humanize } from './text';

export interface Series {
	name: string;
	label: string;
	/** Magnitudes, for the log axis. */
	current: readonly number[];
	colour: string;
	dashed?: boolean;
	wide?: boolean;
}

// Each reaction keeps its colour whichever others are present (H₂S reduction
// appears only with H₂S). Unknown reactions take the free slots in order.
const REACTION_SLOTS: Record<string, number> = {
	h_reduction_a_m2: 1,
	h2co3_reduction_a_m2: 2,
	h2o_reduction_a_m2: 3,
	iron_dissolution_a_m2: 4,
	h2s_reduction_a_m2: 5,
};
const SLOT_COUNT = 5;

/** Every plotted line: the reactions in their categorical colours, then the totals in ink. */
export function seriesOf(result: Polarization): Series[] {
	const taken = new Set(Object.values(REACTION_SLOTS));
	let nextFree = 1;
	const slotOf = (name: string): number => {
		const fixed = REACTION_SLOTS[name];
		if (fixed) return fixed;
		while (taken.has(nextFree)) nextFree += 1;
		taken.add(nextFree);
		return nextFree;
	};
	const reactions = [...Object.entries(result.cathodic), ...Object.entries(result.anodic)].map(
		([name, current]): Series => {
			const slot = slotOf(name);
			return {
				name,
				current,
				label: humanize(name.replace(/_a_m2$/, '')),
				colour: slot <= SLOT_COUNT ? `var(--series-${slot})` : 'var(--muted)',
				dashed: true,
			};
		},
	);
	return [
		...reactions,
		{ name: 'total_cathodic_a_m2', label: 'Total cathodic', current: result.total_cathodic_a_m2, colour: 'var(--muted)' },
		{ name: 'net_a_m2', label: 'Net current', current: result.net_a_m2.map(Math.abs), colour: 'var(--fg)', wide: true },
	];
}

/** The value to show for a series: the net current keeps its sign. */
export function valueAt(result: Polarization, s: Series, k: number): number {
	return (s.name === 'net_a_m2' ? result.net_a_m2[k] : s.current[k]) as number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgElement(tag: string, attributes: Record<string, string | number> = {}): SVGElement {
	const element = document.createElementNS(SVG_NS, tag) as SVGElement;
	for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
	return element;
}

function lineStyle(s: Series, attributes: Record<string, string | number> = {}): Record<string, string | number> {
	return {
		...attributes,
		stroke: s.colour,
		'stroke-width': s.wide ? 2.5 : 2,
		'stroke-dasharray': s.dashed ? '5 4' : 'none',
		'stroke-linecap': 'round',
		fill: 'none',
	};
}

/** A short sample of a series' line, for the legend and tooltip. */
export function lineKey(s: Series): SVGElement {
	const svg = svgElement('svg', { width: 28, height: 10, 'aria-hidden': 'true', class: 'line-key' });
	svg.append(svgElement('line', lineStyle(s, { x1: 1, y1: 5, x2: 27, y2: 5 })));
	return svg;
}

/** Decades shown: from 3 below the corrosion current to where the cathodic total ends, at most 9. */
function currentDomain(result: Polarization): [number, number] {
	const icorr = Math.log10(result.corrosion_current_a_m2);
	const low = Math.floor(icorr) - 3;
	const top = Math.ceil(Math.log10(Math.max(...result.total_cathodic_a_m2)));
	const high = Math.min(Math.max(top, Math.ceil(icorr) + 2, low + 4), low + 9);
	return [low, high];
}

function potentialTicks(low: number, high: number): number[] {
	const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1].find((s) => (high - low) / s <= 8) ?? 1;
	const ticks: number[] = [];
	for (let t = Math.ceil(low / step - 1e-9) * step; t <= high + 1e-9; t += step) ticks.push(Number(t.toFixed(3)));
	return ticks;
}

function decadeLabel(k: number): string {
	return k >= -3 && k <= 4 ? format(10 ** k) : `1e${k}`;
}

/** Draw the chart into `box`, at its current width. `tip` is the tooltip element. */
export function drawChart(box: HTMLElement, tip: HTMLElement, result: Polarization): void {
	const series = seriesOf(result);
	const width = Math.max(box.clientWidth, 280);
	const height = Math.round(Math.min(Math.max(width * 0.72, 300), 480));
	const m = { left: 56, right: 12, top: 12, bottom: 44 };
	const plotW = width - m.left - m.right;
	const plotH = height - m.top - m.bottom;
	const [xLow, xHigh] = currentDomain(result);
	const potentials = result.potentials_v;
	const eLow = potentials[0] as number;
	const eHigh = potentials.at(-1) as number;
	const x = (logI: number) => m.left + ((logI - xLow) / (xHigh - xLow)) * plotW;
	const y = (e: number) => m.top + ((eHigh - e) / (eHigh - eLow)) * plotH;

	const svg = svgElement('svg', {
		width,
		height,
		viewBox: `0 0 ${width} ${height}`,
		role: 'img',
		'aria-label':
			`Polarization curves from ${format(eLow)} to ${format(eHigh)} V vs SHE; corrosion point at ` +
			`${format(result.corrosion_potential_v)} V and ${format(result.corrosion_current_a_m2)} A/m². ` +
			'The table below lists every value.',
	});
	const clip = svgElement('clipPath', { id: 'plot-area' });
	clip.append(svgElement('rect', { x: m.left, y: m.top, width: plotW, height: plotH }));
	svg.append(clip);

	// Grid and axes, recessive. Label every decade if they fit (about 44 px each).
	const grid = svgElement('g', { class: 'grid' });
	const labelEvery = Math.ceil(44 / (plotW / (xHigh - xLow)));
	for (let k = xLow; k <= xHigh; k++) {
		grid.append(svgElement('line', { x1: x(k), x2: x(k), y1: m.top, y2: m.top + plotH }));
		if ((k - xLow) % labelEvery) continue;
		const label = svgElement('text', { x: x(k), y: m.top + plotH + 16, 'text-anchor': 'middle', class: 'tick' });
		label.textContent = decadeLabel(k);
		svg.append(label);
	}
	for (const t of potentialTicks(eLow, eHigh)) {
		grid.append(svgElement('line', { x1: m.left, x2: m.left + plotW, y1: y(t), y2: y(t) }));
		const label = svgElement('text', { x: m.left - 6, y: y(t) + 4, 'text-anchor': 'end', class: 'tick' });
		label.textContent = t.toFixed(2);
		svg.append(label);
	}
	svg.prepend(grid);
	svg.append(svgElement('rect', { x: m.left, y: m.top, width: plotW, height: plotH, class: 'frame' }));
	const xTitle = svgElement('text', { x: m.left + plotW / 2, y: height - 6, 'text-anchor': 'middle', class: 'axis-title' });
	xTitle.textContent = 'Current density (A/m², log scale)';
	const yTitle = svgElement('text', {
		x: -(m.top + plotH / 2),
		y: 14,
		transform: 'rotate(-90)',
		'text-anchor': 'middle',
		class: 'axis-title',
	});
	yTitle.textContent = 'Potential (V vs SHE)';
	svg.append(xTitle, yTitle);

	// Lines: a gap wherever a current is too small for a log axis.
	const lines = svgElement('g', { 'clip-path': 'url(#plot-area)' });
	const floor = 10 ** (xLow - 2);
	for (const s of series) {
		let d = '';
		let pen = 'M';
		s.current.forEach((i, k) => {
			if (!(i > floor)) {
				pen = 'M';
				return;
			}
			d += `${pen}${x(Math.log10(i)).toFixed(1)},${y(potentials[k] as number).toFixed(1)}`;
			pen = 'L';
		});
		lines.append(svgElement('path', { d, ...lineStyle(s) }));
	}
	svg.append(lines);

	// The corrosion point, ringed in the surface colour so it reads over the lines.
	const cx = x(Math.log10(result.corrosion_current_a_m2));
	const cy = y(result.corrosion_potential_v);
	svg.append(svgElement('circle', { cx, cy, r: 5, class: 'corrosion-point' }));
	// Below and right of the point is clear: the anodic line rises and the cathodic lines fall away.
	const tag = svgElement('text', { x: cx + 10, y: cy + 20, 'text-anchor': 'start', class: 'point-label' });
	tag.textContent = 'Corrosion point';
	svg.append(tag);

	// Hover and keyboard readout: a horizontal hairline at the nearest potential.
	const hair = svgElement('line', { x1: m.left, x2: m.left + plotW, class: 'hairline', visibility: 'hidden' });
	svg.append(hair);
	let index: number | null = null;
	// pointerX: where the reader is looking, so the tooltip goes to the other side.
	const show = (k: number, pointerX = cx) => {
		index = Math.max(0, Math.min(potentials.length - 1, k));
		const e = potentials[index] as number;
		hair.setAttribute('y1', String(y(e)));
		hair.setAttribute('y2', String(y(e)));
		hair.setAttribute('visibility', 'visible');
		const title = document.createElement('p');
		title.className = 'tooltip-title';
		title.textContent = `${format(e)} V vs SHE`;
		const rows = series.map((s) => {
			const row = document.createElement('p');
			const value = document.createElement('strong');
			value.textContent = format(valueAt(result, s, index as number));
			row.append(lineKey(s), value, document.createTextNode(` ${s.label}`));
			return row;
		});
		const unit = document.createElement('p');
		unit.className = 'tooltip-unit';
		unit.textContent = 'A/m²';
		tip.replaceChildren(title, ...rows, unit);
		tip.hidden = false;
		const top = Math.min(Math.max(y(e) - tip.offsetHeight / 2, 0), height - tip.offsetHeight);
		const left = pointerX > m.left + plotW / 2 ? pointerX - tip.offsetWidth - 16 : pointerX + 16;
		tip.style.top = `${top}px`;
		tip.style.left = `${Math.min(Math.max(left, 0), width - tip.offsetWidth)}px`;
	};
	const hide = () => {
		hair.setAttribute('visibility', 'hidden');
		tip.hidden = true;
	};
	const nearest = (clientY: number) => {
		const rect = svg.getBoundingClientRect();
		const e = eHigh - ((clientY - rect.top - m.top) / plotH) * (eHigh - eLow);
		return Math.round(((e - eLow) / (eHigh - eLow)) * (potentials.length - 1));
	};
	svg.addEventListener('pointermove', (event) => {
		const pointer = event as PointerEvent;
		show(nearest(pointer.clientY), pointer.clientX - svg.getBoundingClientRect().left);
	});
	svg.addEventListener('pointerleave', hide);
	svg.setAttribute('tabindex', '0');
	svg.addEventListener('focus', () => {
		const closest = potentials.reduce(
			(best, e, k) => (Math.abs(e - result.corrosion_potential_v) < Math.abs((potentials[best] as number) - result.corrosion_potential_v) ? k : best),
			0,
		);
		show(index ?? closest);
	});
	svg.addEventListener('blur', hide);
	svg.addEventListener('keydown', (event) => {
		const step = ({ ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 } as Record<string, number>)[
			(event as KeyboardEvent).key
		];
		if (step === undefined) return;
		event.preventDefault();
		show((index ?? 0) + step);
	});

	box.replaceChildren(svg, tip);
	hide();
}
