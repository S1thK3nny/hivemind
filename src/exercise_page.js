import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { getElement, getLearner } from "./UI/dom_helpers.js";
import { Skill } from "./ITS/enums/skills.js";
import "./UI/hive_tree.js";
import "./UI/value_pane.js";
/** @import { Exercise } from "./ITS/exercises/exercise.js" */
/** @import { HiveTree } from "./UI/hive_tree.js" */

// TODO: Replace me once we have a proper skill selection page.
/** @type {Skill} */
const SKILL = Skill.REGISTRY_ARTIFACTS;

const exercises = await loadExercises();
const learner = getLearner();

/** @type {Exercise[]} */
const skillExercises = [...exercises.values()].filter(
    (exercise) => exercise.exerciseData.skills.includes(SKILL)
);

const readingStep = getElement("reading-step");
const exerciseStep = getElement("exercise-step");
const readingText = getElement("reading-text");
const registryTree = getElement("hive-container");
const hiveTree = /** @type {HiveTree} */ (registryTree.querySelector("hive-tree"));
const backButton = /** @type {HTMLButtonElement} */ (getElement("step-back"));
const nextButton = /** @type {HTMLButtonElement} */ (getElement("next-step"));

/** @type {number} */
let currentIndex = 0;

/** @type {boolean} */
let currentReading = true;

/**
 * Shows the reading or the task of the exercise at the given index.
 *
 * @param {number} index
 * @param {boolean} showingReading
 * @returns {void}
 */
function show(index, showingReading) {
    currentIndex = index;
    currentReading = showingReading;

    const exercise = skillExercises[index];

    readingStep.hidden = !showingReading;
    exerciseStep.hidden = showingReading;
    registryTree.hidden = true;

    hiveTree.clearSelection();
    hiveTree.collapseAll();

    if (showingReading) {
        readingText.textContent = exercise.exerciseData.reading;
    } else {
        showExercise(exercise, learner);
    }

    /** @type {boolean} */
    const isFirstReading = index === 0 && showingReading;
    /** @type {boolean} */
    const isLastExercise = index === skillExercises.length - 1 && !showingReading;
    
    backButton.disabled = isFirstReading;
    nextButton.disabled = isLastExercise;
    
    // TODO: Start skill overview, check if all exercises are done. "Are you sure" Modal maybe.
    nextButton.textContent = isLastExercise ? "Finish" : "Next";
}

nextButton.addEventListener("click", () => {
    if (currentReading) show(currentIndex, false);
    else show(currentIndex + 1, true);
});

backButton.addEventListener("click", () => {
    if (currentReading) show(currentIndex - 1, false);
    else show(currentIndex, true);
});

show(0, true);

/** TODO: Remove me */
const button = getElement("submit-exercise");
button.addEventListener("click", () => {
    console.log(learner.mastery("timestamps", exercises));
});
