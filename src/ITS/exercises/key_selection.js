import { Exercise } from "./exercise.js"
import { HIVES } from "../hive.js";
/** @import { ExerciseData } from "./exercise.js" */

export class KeySelection extends Exercise {
	/**
	 * @param {ExerciseData} exerciseData
	 * @param {number | null} seed
	 */
	constructor(exerciseData, seed = null) {
		super(exerciseData, seed);
		this.#validate();
	}

    /**
     * Normalizes the text to be case-insensitive.
     *
     * @param {string} text
     * @returns {string}
     */
    normalize(text) {
        return text.toLowerCase()
    }

	/**
	 * Validates the answer + all answers of the predicted mistakes and checks if they all start correctly with a hive.
	 *
	 * @throws {Error}
	 * @returns {void}
	 */
	#validate() {
		const data = this.exerciseData;

        // This tops Java streams, 10/10.
        const starts_with_hive = [data.answer].concat(data.predictedMistakes.map((mistake) => mistake.answer))
        starts_with_hive.forEach(answer => {
            if (answer === "") return; // Submitted without a key.
            if(!HIVES.some(hive => this.normalize(answer).startsWith(this.normalize(hive.name) + "\\"))) {
                throw new Error(`${data.id}: ${answer} does not start with a hive!`);
            }
        });
	}
}
