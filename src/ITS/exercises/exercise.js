/** @import { Skill } from "../enums/skills.js" */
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

export class Exercise {
	/**
	 * @param {ExerciseData} exerciseData
	 */
	constructor(exerciseData) {
		this.exerciseData = exerciseData;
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
