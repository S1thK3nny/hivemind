import { Skill } from "../enums/skills.js";
import { HINT_LEVELS } from "../hints.js";
import { buildVariant } from "../variants.js";
/** @import { ExerciseType } from "../enums/exercise_types.js" */
/** @import { Change } from "../variants.js" */

/**
 * @typedef {Object} PredictedMistake
 * @property {string} id
 * @property {string} answer
 * @property {string[]} hints
 */

/**
 * @typedef {Object} ExerciseData
 * @property {string} id
 * @property {ExerciseType} type
 * @property {Skill[]} skills
 * @property {Skill[]} requires
 * @property {string} reading
 * @property {string} prompt
 * @property {string} answer
 * @property {string} explanation
 * @property {PredictedMistake[]} predictedMistakes
 * @property {string[]} generalHints
 * @property {Change[]} [changes]
 * @property {boolean} [showHive]
 */

export class Exercise {
	/**
	 * @param {ExerciseData} exerciseData
	 * @param {number | null} seed null creates the base exercise.
	 */
	constructor(exerciseData, seed = null) {
		/** @type {number | null} */
		this.seed = seed;
		/** @type {ExerciseData} */
		this.template = exerciseData;
		/** @type {ExerciseData} */
		this.exerciseData = buildVariant(exerciseData, seed);
		this.#validate();
	}

	/**
	 * Builds another version of this exercise, keeping its subclass.
	 *
	 * @param {number | null} seed
	 * @returns {Exercise}
	 */
	withSeed(seed) {
		const ExerciseClass = /** @type {typeof Exercise} */ (this.constructor);
		return new ExerciseClass(this.template, seed);
	}

	/**
	 * Checks the rules that every exercise type shares.
	 *
	 * @throws {Error}
	 * @returns {void}
	 */
	#validate() {
		const data = this.exerciseData;

		if (data.skills.length === 0) {
			throw new Error(`${data.id}: has no skills`);
		}

		/** @type {string[]} */
		const validSkills = Object.values(Skill);

		for (const skill of [...data.skills, ...data.requires]) {
			if (!validSkills.includes(skill)) {
				throw new Error(`${data.id}: unknown skill "${skill}"`);
			}
		}

		if (data.generalHints.length !== HINT_LEVELS) {
			throw new Error(`${data.id}: generalHints has ${data.generalHints.length} hints, expected ${HINT_LEVELS}`);
		}

		/** @type {Set<string>} */
		const seenMistakeIds = new Set();

		for (const mistake of data.predictedMistakes) {
			if (this.normalize(mistake.answer) === this.normalize(data.answer)) {
				throw new Error(`${data.id}: "${mistake.id}" has the correct answer as its answer`);
			}

			if (mistake.hints.length !== HINT_LEVELS) {
				throw new Error(`${data.id}: "${mistake.id}" has ${mistake.hints.length} hints, expected ${HINT_LEVELS}`);
			}

			if (seenMistakeIds.has(mistake.id)) {
				throw new Error(`${data.id}: predicted mistake id "${mistake.id}" is used twice`);
			}
			seenMistakeIds.add(mistake.id);
		}
	}

	/**
	 * @param {string} submission
	 * @returns {boolean}
	 */
	isCorrect(submission) {
		return this.normalize(this.exerciseData.answer) === this.normalize(submission);
	}

	/**
	 * Useless here, but allows for classes like Input to override it and normalize their input before checking correctness.
	 * @param {string} text
	 * @returns {string}
	 */
	normalize(text) {
		return text;
	}
}
