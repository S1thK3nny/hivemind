/** @import { Exercise, PredictedMistake } from "./exercises/exercise.js" */

/**
 * Finds the predicted mistake that matches the submission.
 *
 * @param {Exercise} exercise
 * @param {string} submission
 * @returns {PredictedMistake | null}
 */
export function findMistake(exercise, submission) {
	const mistakes = exercise.exerciseData.predictedMistakes;
	return mistakes.find((mistake) => mistake.answer === submission) ?? null;
}

/** @type {string} */
const WRONG = "Not correct. ";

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
	const data = exercise.exerciseData;

	if (attempt <= 1) return WRONG;
	if (attempt >= 4) return WRONG + `The correct answer is: ${data.answer}. ${data.explanation}`;

	const mistake = findMistake(exercise, submission);
	/** @type {string[]} */
	const ladder = mistake ? mistake.hints : data.generalHints;

	return WRONG + ladder[attempt - 2];
}
