/** @import { Exercise, PredictedMistake } from "./exercises/exercise.js" */

/**
 * Finds the predicted mistake that matches the submission.
 *
 * @param {Exercise} exercise
 * @param {string} submission
 * @returns {PredictedMistake | null}
 */
export function findMistake(exercise, submission) {
	// TODO
}

/**
 * Picks the feedback text for a wrong submission.
 * Wrong attempts: 
 * 1: "Not correct." 
 * 2: hints[0]; 
 * 3: hints[1]; 
 * 4: the solution.
 * The ladder is the matched mistake's hints, or the exercise's generalHints if none matched.
 *
 * @param {Exercise} exercise
 * @param {string} submission
 * @param {number} attempt
 * @returns {string}
 */
export function getFeedback(exercise, submission, attempt) {
	// TODO
}
