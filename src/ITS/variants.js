/** @import { ExerciseData } from "./exercises/exercise.js" */

/**
 * @typedef {Object} Change
 * @property {string} helper
 * @property {string} name
 * @property {Record<string, string>} baseInput
 */

/**
 * @callback Helper
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @returns {Record<string, string>}
 */

/** @type {RegExp} */
const REFERENCE_PATTERN = /\$(\w+)\.(\w+)/g;

/** @type {bigint} */
const FILETIME_AT_UNIX_EPOCH = 116444736000000000n;

/** @type {number} */
const TICKS_PER_MILLISECOND = 10000;

/** @type {number} */
const GENERATE_FROM = Date.UTC(2015, 0, 1);

/** @type {number} */
const GENERATE_TO = Date.UTC(2029, 0, 1);

/** @type {Record<string, Helper>} */
const HELPERS = {
	filetime,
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

		values[change.name] = helper(rng, seed === null ? change.baseInput : {});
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
 * Generates a FILETIME between 2015 and 2028, so it starts with 01 D in reading order.
 *
 * @param {() => number} rng
 * @param {Record<string, string>} params utc as YYYY-MM-DD HH:MM:SS, generated if missing.
 * @returns {Record<string, string>}
 */
function filetime(rng, params) {
	/** @type {number} */
	let milliseconds;
	/** @type {number} */
	let subMillisecondTicks = 0;

	if (params.utc) {
		/** @type {string} */
		const isoUtc = params.utc.replace(" ", "T") + "Z";
		milliseconds = Date.parse(isoUtc);
	} else {
		milliseconds = GENERATE_FROM + Math.floor(rng() * (GENERATE_TO - GENERATE_FROM));
		subMillisecondTicks = Math.floor(rng() * TICKS_PER_MILLISECOND);
	}

	/** @type {bigint} */
	const ticks = BigInt(milliseconds) * BigInt(TICKS_PER_MILLISECOND) + BigInt(subMillisecondTicks);
	/** @type {bigint} */
	const value = FILETIME_AT_UNIX_EPOCH + ticks;

	/** @type {string} */
	const hex = value.toString(16).toUpperCase().padStart(16, "0");
	/** @type {string[]} */
	const readingOrder = /** @type {string[]} */ (hex.match(/../g));
	/** @type {string[]} */
	const stored = [...readingOrder].reverse();
	/** @type {string} */
	const storedText = stored.join(" ");

	return {
		stored: storedText,
		readingOrder: readingOrder.join(" "),
		digitsReversed: [...storedText].reverse().join(""),
		firstByte: stored[0],
		lastByte: stored[stored.length - 1],
		decimal: value.toString(),
	};
}
