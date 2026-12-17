import { Learner, LEARNER_STATE_KEY } from "../ITS/learner/learner.js";
/** @import { Exercise } from "../ITS/exercises/exercise.js"; */

/**
 * Needs a matching .feedback-<kind> class in style.css
 * @typedef {"success" | "danger" | "hint" | "info"} BarKind
 */

/**
 * @param {string} id
 * @returns {HTMLElement}
 * @throws {Error}
 */
export function getElement(id) {
	const element = document.getElementById(id);
	if (!element) throw new Error(`The page has no element with id "${id}"`);
	return element;
}

/**
 * @param {HTMLElement} bar
 * @param {string} text
 * @param {BarKind} kind
 * @returns {void}
 */
export function showBar(bar, text, kind) {
	bar.textContent = text;
	bar.className = `feedback feedback-${kind}`;
	bar.hidden = false;
}

/**
 * @param {HTMLElement} bar
 * @returns {void}
 */
export function hideBar(bar) {
	bar.hidden = true;
}

/**
 * Loads the saved learner from localStorage (or a fresh one if nothing is saved yet)
 * @returns {Learner}
 */
export function getLearner() {
	return new Learner(JSON.parse(localStorage.getItem(LEARNER_STATE_KEY) ?? "null"));
}

/**
 * Decides whether or not to lock a skill for a user
 * @param {Exercise[]} skillExercises
 * @param {Learner} learner
 * @param {Map<string, Exercise>} exercises
 * @returns {boolean}
 */
export function lockSkillForUser(skillExercises, learner, exercises) {
	return skillExercises.some(
		(exercise) => exercise.exerciseData.requires.some(
			(skill) => !learner.isMastered(skill, exercises)
		)
	);
}