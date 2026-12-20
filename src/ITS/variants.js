import { filetime, timestamp, localTime } from "./time_helpers.js";
/** @import { ExerciseData } from "./exercises/exercise.js" */

/**
 * @typedef {Object} Change
 * @property {string} helper
 * @property {string} name
 * @property {Record<string, string>} baseInput
 * @property {Record<string, string>[]} [list]
 */

/**
 * @callback Helper
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @param {Record<string, string>[]} list
 * @returns {Record<string, string>}
 */

/** @type {RegExp} */
const REFERENCE_PATTERN = /\$(\w+)\.(\w+)/g;

/** @type {Record<string, Helper>} */
const HELPERS = {
	pick,
	filetime,
	timestamp,
	localTime,
};

/**
 * Mulberry32 because math.random() can't be seeded.
 *
 * @see https://github.com/bryc/code/blob/master/jshash/PRNGs.md
 * @param {number} seed
 * @returns {() => number}
 */
export function seededRandom(seed) {
	return () => {
		seed = (seed + 0x6D2B79F5) | 0;
		/** @type {number} */
		let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Gives every attempt its own values so answers can't just be memorized. The same seed always rebuilds the same variant.
 * Predicted mistakes that rolled into the answer are dropped.
 *
 * @param {ExerciseData} template
 * @param {number | null} seed null creates the base exercise from baseInput
 * @throws {Error}
 * @returns {ExerciseData}
 */
export function buildVariant(template, seed) {
	if (!template.changes) return template;

	/** @type {() => number} */
	const rng = seededRandom(seed ?? 0);
	/** @type {Record<string, Record<string, string>>} */
	const values = {};

	for (const change of template.changes) {
		/** @type {Helper | undefined} */
		const helper = HELPERS[change.helper];
		if (!helper) throw new Error(`${template.id}: unknown helper "${change.helper}"`);

		values[change.name] = helper(rng, seed === null ? change.baseInput : {}, change.list ?? []);
	}

	/** @type {string} */
	const templateJson = JSON.stringify(template);
	/** @type {string} */
	const variantJson = templateJson.replace(REFERENCE_PATTERN, (reference, name, field) => {
		if (!values[name] || values[name][field] === undefined) {
			throw new Error(`${template.id}: unknown reference "${reference}"`);
		}
		// Stringify escapes the backslashes in registry paths, slice drops the quotes it adds.
		return JSON.stringify(values[name][field]).slice(1, -1);
	});

	/** @type {ExerciseData} */
	const data = JSON.parse(variantJson);
	data.predictedMistakes = data.predictedMistakes.filter((mistake) => mistake.answer !== data.answer);
	return data;
}

/**
 * Picks a case from the JSON list, so new cases need no new code.
 *
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @param {Record<string, string>[]} list
 * @returns {Record<string, string>}
 */
export function pick(rng, params, list) {
	/** @type {number} */
	const index = params.index ? Number(params.index) : Math.floor(rng() * list.length);
	return list[index];
}
