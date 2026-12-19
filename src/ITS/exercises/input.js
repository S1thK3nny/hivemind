import { Exercise } from "./exercise.js"
import { InputFormats } from "../enums/input_formats.js"
/** @import { ExerciseData } from "./exercise.js" */
/** @import { InputFormat } from "../enums/input_formats.js" */

/**
 * @typedef {ExerciseData & { format: InputFormat }} InputExerciseData
 */

/** @type {RegExp} */
const HEX_PATTERN = /^[0-9A-F]+$/;

/** @type {RegExp} */
const DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

export class Input extends Exercise {
    /**
     * @param {InputExerciseData} exerciseData
     * @param {number | null} seed
     */
    constructor(exerciseData, seed = null) {
        super(exerciseData, seed);

        /** @type {InputFormat} */
		this.format = exerciseData.format;

		this.#validate();
    }

    /**
     * Normalizes the text depending on the input format.
	 * Hex: removes all whitespace and uppercases. 
     * Datetime: trims surrounding whitespace.
     * Default: returns the text as-is.
	 *
	 * @param {string} text
	 * @returns {string}
	 */
    normalize(text) {
        /** I hate this language. */
        switch (/** @type {InputExerciseData} */ (this.exerciseData).format) {
            case InputFormats.HEX: return text.replace(/\s+/g, "").toUpperCase();
            case InputFormats.DATETIME: return text.trim();
            default: return text;
        }
    }

    /**
     * Checks that the exercises answer and every predicted mistakes answer are valid for the exercises input format.
     * 
	 * @throws {Error}
	 * @returns {void}
	 */
    #validate() {
        const data = this.exerciseData;

        if (!Object.values(InputFormats).includes(this.format)) {
            throw new Error(`${data.id}: "${this.format}" is not an option of InputFormats`);
        }

        this.#checkAnswerFormat(data.answer, "answer");
        for (const mistake of data.predictedMistakes) {
            this.#checkAnswerFormat(mistake.answer, `"${mistake.id}"`);
        }
    }

    /**
	 * @param {string} answer
	 * @param {string} label
	 * @throws {Error}
	 * @returns {void}
	 */
    #checkAnswerFormat(answer, label) {
        const id = this.exerciseData.id;
        const normalized = this.normalize(answer);

        if (this.format === InputFormats.HEX) {
            if (!HEX_PATTERN.test(normalized)) {
                throw new Error(`${id}: ${label} "${answer}" is not hex`);
            }
            if (normalized.length % 2 !== 0) {
                throw new Error(`${id}: ${label} "${answer}" has an odd number of hex digits, so it is not whole bytes`);
            }
        }

        if (this.format === InputFormats.DATETIME && !DATETIME_PATTERN.test(normalized)) {
            throw new Error(`${id}: ${label} "${answer}" does not match YYYY-MM-DD HH:MM:SS`);
        }
    }
}
