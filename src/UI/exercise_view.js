import { MultipleChoice } from "../ITS/exercises/multiple_choice.js";
import { Input } from "../ITS/exercises/input.js";
import { InputFormats } from "../ITS/enums/input_formats.js";
import { findMistake, getFeedback, MAX_ATTEMPTS } from "../ITS/hints.js";
import { getElement, showBar, hideBar } from "./dom_helpers.js";
import { ExerciseType } from "../ITS/enums/exercise_types.js";
/** @import { Exercise, ExerciseData } from "../ITS/exercises/exercise.js" */
/** @import { Learner, Attempt } from "../ITS/learner/learner.js"; */
/** @import { InputFormat } from "../ITS/enums/input_formats.js" */
/** @import { KeySelectDetail, HiveTree } from "./hive_tree.js" */

/** @type {string} */
const CORRECT = "Correct!";

/** @type {string} */
const WRONG = "Not correct.";

/** @type {string} */
const NO_ANSWER = "Enter or pick an answer first.";

/** @type {HTMLAudioElement} */
const SUCCESS_SOUND = new Audio("assets/success.mp3");
SUCCESS_SOUND.volume = 0.5;

/** @type {Partial<Record<InputFormat, string>>} */
const PLACEHOLDER_BY_FORMAT = {
	[InputFormats.HEX]: "Hex bytes",
	[InputFormats.DATETIME]: "YYYY-MM-DD HH:MM:SS",
};


const form = /** @type {HTMLFormElement} */ (getElement("answer-form"));
const controls = /** @type {HTMLFieldSetElement} */ (getElement("answer-controls"));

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
		radio.name = "answer";
		radio.value = option;

		label.append(radio, option);
		answerArea.append(label);
	}
}

/**
 * @param {HTMLElement} answerArea
 * @param {InputFormat} format
 * @returns {void}
 */
function showInput(answerArea, format) {
	answerArea.replaceChildren();

	const input = document.createElement("input");
	input.type = "text";
	input.className = "answer-input";
	input.name = "answer";
	input.placeholder = PLACEHOLDER_BY_FORMAT[format] ?? "";
	input.autocomplete = "off";
	input.spellcheck = false;

	answerArea.append(input);
}

/**
 * @param {HTMLElement} answerArea
 * @returns {void}
 */
function showRegistryTree(answerArea) {
	answerArea.replaceChildren();

	const registryTree = getElement("hive-container");
	registryTree.hidden = false;

	const answer = document.createElement("input");
	answer.type = "text";
	answer.className = "answer-input";
	answer.name = "answer";
	answer.placeholder = "Pick a key in the tree.";
	answer.readOnly = true;
	// Not happy with this for now.
	// answer.style.pointerEvents = "none";

	const tree = /** @type {HiveTree} */ (registryTree.querySelector("hive-tree"));
	tree.clearSelection();

	const clear = document.createElement("button");
	clear.type = "button";
	clear.className = "clear-answer";
	clear.textContent = "X";
	clear.ariaLabel = "Clear the picked key";
	clear.addEventListener("click", () => {
		answer.value = "";
		tree.clearSelection();
	});

	const row = document.createElement("div");
	row.className = "answer-row";
	row.append(answer, clear);

	answerArea.append(row);
}

// Update the answer-input for the registry when selecting a key
document.addEventListener("key-select", (event) => {
    if (controls.disabled) return;

    /** @type {KeySelectDetail} */
    const detail = /** @type {CustomEvent<KeySelectDetail>} */ (event).detail;
    const answer = /** @type {HTMLInputElement} */ (form.elements.namedItem("answer"));
    // Only the key selection field is filled from the tree, a typed answer must survive browsing.
    if (!answer.readOnly) return;
    answer.value = detail.path;
});

/**
 * @param {Exercise} exercise
 * @param {Learner} learner
 * @returns {void}
 */
export function showExercise(exercise, learner) {
	const prompt = getElement("exercise-prompt");
	const answerArea = getElement("answer-area");
	const verdict = getElement("verdict");
	const help = getElement("help");

	/** @type {ExerciseData} */
	const data = exercise.exerciseData
	
	prompt.textContent = data.prompt;
	hideBar(verdict);
	hideBar(help);
	controls.disabled = false;

	switch (data.type) {
		case ExerciseType.MULTIPLE_CHOICE:
			showOptions(answerArea, /** @type {MultipleChoice} */ (exercise).options);
			break;
		case ExerciseType.INPUT:
			showInput(answerArea, /** @type {Input} */ (exercise).format);
			break;
		case ExerciseType.KEY_SELECTION:
			showRegistryTree(answerArea);
			break;
		default:
			throw new Error(`${data.id}: no answer area for type "${data.type}"`);
	}

	// Combined tasks make the learner look up the evidence in the hives themselves.
	if (data.showHive) getElement("hive-container").hidden = false;

	/** @type {Attempt[]} */
	const previous_attempts = learner.getAttemptsForExercise(data.id, exercise.seed);
	/** @type {number} */
	let attempt = previous_attempts.length;
	/** @type {Attempt | undefined} */
	const last = previous_attempts.at(-1);
	
	// Learner has already attempted this exercise, show their last submission and the result instead.
	if (last) {
		// Check for RadioNodeList as well due to the MC. Let's pray the key selector will also work as HTMLInputElement so I don't have to add a third check.
		const field = /** @type {HTMLInputElement | RadioNodeList} */ (form.elements.namedItem("answer"));
		field.value = last.submission;
		if (data.type === ExerciseType.KEY_SELECTION) {
			const tree = /** @type {HiveTree} */ (document.querySelector("hive-tree"));
			tree.selectPath(last.submission);
		}
		showResult(exercise, last);
	}

	// onsubmit instead of addEventListener, so a new exercise replaces the old handler instead of adding one.
	form.onsubmit = (event) => {
		event.preventDefault();

		const submission = /** @type {string | null} */ (new FormData(form).get("answer"));
		/** @type {boolean} */
		const expectsEmpty = [data.answer, ...data.predictedMistakes.map((mistake) => mistake.answer)].includes("");
		if (submission === null || (submission.trim() === "" && !expectsEmpty)) {
			showBar(verdict, NO_ANSWER, "hint");
			hideBar(help);
			return;
		}

		attempt += 1;

		/** @type {boolean} */
		const correct = exercise.isCorrect(submission);

		if (correct) {
			SUCCESS_SOUND.currentTime = 0;
			SUCCESS_SOUND.play();
		}

		/** @type {Attempt} */
		const record = {
			exerciseId: data.id,
			seed: exercise.seed,
			submission,
			correct,
			mistakeId: correct ? null : (findMistake(exercise, submission)?.id ?? null),
			attemptNumber: attempt,
		};
		learner.recordAttempt(record);
		// Tells the page to update the progress bar, the view doesn't need to know about it.
		form.dispatchEvent(new CustomEvent("attempt-recorded", { bubbles: true }));

		showResult(exercise, record);
	};
}

/**
 * Shows the result and help for an attempt
 * Locks the form once the exercise is finished.
 *
 * @param {Exercise} exercise
 * @param {Attempt} record
 * @returns {void}
 */
function showResult(exercise, record) {
	const verdict = getElement("verdict");
	const help = getElement("help");

	if (record.correct) {
		showBar(verdict, CORRECT, "success");
		showBar(help, exercise.exerciseData.explanation, "info");
		controls.disabled = true;
		return;
	}

	showBar(verdict, WRONG, "danger");

	const helpText = getFeedback(exercise, record.submission, record.attemptNumber);

	if (record.attemptNumber >= MAX_ATTEMPTS) {
		showBar(help, helpText ?? "", "info");
		controls.disabled = true;
	} else if (helpText) {
		showBar(help, helpText, "hint");
	} else {
		hideBar(help);
	}
}