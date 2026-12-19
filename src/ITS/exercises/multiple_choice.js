import { Exercise } from "./exercise.js"
/** @import { ExerciseData } from "./exercise.js" */

/**
 * @typedef {ExerciseData & { options: string[] }} MultipleChoiceExerciseData
 */

export class MultipleChoice extends Exercise {
	/**
	 * @param {MultipleChoiceExerciseData} exerciseData
	 * @param {number | null} seed
	 */
	constructor(exerciseData, seed = null) {
		super(exerciseData, seed);

		/** @type {string[]} */
		this.options = this.#shuffle(exerciseData.options);

		this.#validate();
	}

	/**
	 * Fisher-Yates shuffle. Why JS doesn't have a built in shuffle is beyond me.
	 *
	 * @param {string[]} options
	 * @returns {string[]}
	 */
	#shuffle(options) {
		const shuffled = [...options];

		for (let i = shuffled.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
		}

		return shuffled;
	}

	/**
	 * Checks that the answer and every predicted mistakes answer are viable options.
	 *
	 * @throws {Error}
	 * @returns {void}
	 */
	#validate() {
		const data = this.exerciseData;

		if (!this.options.includes(data.answer)) {
			throw new Error(`${data.id}: "${data.answer}" is not one of the options`);
		}

		for (const mistake of data.predictedMistakes) {
			if (!this.options.includes(mistake.answer)) {
				throw new Error(`${data.id}: "${mistake.id}" has answer "${mistake.answer}", which is not one of the options`);
			}
		}
	}
}