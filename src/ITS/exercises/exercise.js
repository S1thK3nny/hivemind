import { Skill } from "../enums/skills.js";
/** @import { ExerciseType } from "../enums/exercise_types.js" */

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
 */

/** @type {number} */
const HINT_LEVELS = 2;

export class Exercise {
	/**
	 * @param {ExerciseData} exerciseData
	 */
	constructor(exerciseData) {
		this.exerciseData = exerciseData;
		this.#validate();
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
			if (mistake.answer === data.answer) {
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
	 * @returns {{ correct: boolean, submission: string }}
	 */
	isCorrect(submission) {
		const correct = this.exerciseData.answer === submission;
		return { correct, submission };
	}
}
