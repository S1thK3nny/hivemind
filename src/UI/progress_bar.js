import { ExerciseStatus } from "../ITS/enums/exercise_status.js";
/** @import { Exercise } from "../ITS/exercises/exercise.js" */
/** @import { Learner } from "../ITS/learner/learner.js" */

/**
 * Builds an empty progress bar. Spans only so it can sit inside the skill buttons.
 * @param {string} skill
 * @returns {HTMLElement}
 */
export function createProgressBar(skill) {
	const fill = document.createElement("span");
	fill.className = "progress-fill";

	const track = document.createElement("span");
	track.className = "progress-track";
	track.append(fill);

	const label = document.createElement("span");
	label.className = "progress-label";

	const bar = document.createElement("span");
	bar.className = "progress";
	bar.dataset.skill = skill;
	bar.role = "progressbar";
	bar.append(track, label);
	return bar;
}

/**
 * Fills the bar by finished exercises so learners see how much of a skill is left.
 * @param {HTMLElement} bar
 * @param {Exercise[]} skillExercises
 * @param {Learner} learner
 * @returns {void}
 */
export function updateProgressBar(bar, skillExercises, learner) {
	/** @type {number} */
	const finished = skillExercises.filter((exercise) => {
		/** @type {ExerciseStatus} */
		const status = learner.getStatus(exercise);
		return status === ExerciseStatus.CORRECT || status === ExerciseStatus.INCORRECT;
	}).length;

	const fill = /** @type {HTMLElement} */ (bar.querySelector(".progress-fill"));
	const label = /** @type {HTMLElement} */ (bar.querySelector(".progress-label"));

	fill.style.width = `${(finished / skillExercises.length) * 100}%`;
	label.textContent = `${finished}/${skillExercises.length} completed`;
	bar.ariaValueNow = String(finished);
	bar.ariaValueMax = String(skillExercises.length);
}
