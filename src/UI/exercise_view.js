import { MultipleChoice } from "../ITS/exercises/multiple_choice.js";
import { getFeedback } from "../ITS/hints.js";
import { getElement, showBar, hideBar } from "./dom_helpers.js";
/** @import { Exercise } from "../ITS/exercises/exercise.js" */

/** @type {number} */
const MAX_ATTEMPTS = 4;

/** @type {string} */
const CORRECT = "Correct!";

/** @type {string} */
const WRONG = "Not correct.";

/**
 * @param {HTMLElement} answerArea
 * @param {string[]} options
 * @returns {void}
 */
function showOptions(answerArea, options) {
	answerArea.replaceChildren();

	for (const option of options) {
		const label = document.createElement("label");
		label.className = "option";

		const radio = document.createElement("input");
		radio.type = "radio";
		radio.name = "option";
		radio.value = option;

		label.append(radio, option);
		answerArea.append(label);
	}
}

/**
 * @param {Exercise} exercise
 * @returns {void}
 */
export function showExercise(exercise) {
	const prompt = getElement("exercise-prompt");
	const answerArea = getElement("answer-area");
	const verdict = getElement("verdict");
	const help = getElement("help");
	const form = /** @type {HTMLFormElement} */ (getElement("answer-form"));
	// Disabling a <fieldset> disables every input and button inside it at once.
	const controls = /** @type {HTMLFieldSetElement} */ (getElement("answer-controls"));

	prompt.textContent = exercise.exerciseData.prompt;
	hideBar(verdict);
	hideBar(help);
	controls.disabled = false;

	if (exercise instanceof MultipleChoice) {
		showOptions(answerArea, exercise.options);
	}

	let attempt = 0;

	// onsubmit instead of addEventListener, so a new exercise replaces the old handler instead of adding one.
	form.onsubmit = (event) => {
		event.preventDefault();

		const picked = /** @type {HTMLInputElement | null} */ (form.querySelector('input[name="option"]:checked'));
		if (!picked) {
			showBar(verdict, "Pick an option first.", "hint");
			hideBar(help);
			return;
		}

		if (exercise.isCorrect(picked.value).correct) {
			showBar(verdict, CORRECT, "success");
			showBar(help, exercise.exerciseData.explanation, "info");
			controls.disabled = true;
			return;
		}

		attempt += 1;
		showBar(verdict, WRONG, "danger");

		const helpText = getFeedback(exercise, picked.value, attempt);

		if (attempt >= MAX_ATTEMPTS) {
			showBar(help, helpText ?? "", "info");
			controls.disabled = true;
		} else if (helpText) {
			showBar(help, helpText, "hint");
		} else {
			hideBar(help);
		}
	};
}
