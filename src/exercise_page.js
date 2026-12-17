import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { getElement, getLearner, lockSkillForUser } from "./UI/dom_helpers.js";
import { SkillTimer, formatTime } from "./UI/skill_timer.js";
import { Skill, SkillLabel, skillKey } from "./ITS/enums/skills.js";
import { MASTERY_THRESHOLD } from "./ITS/learner/pfa.js";
import { MAX_ATTEMPTS } from "./ITS/hints.js";
import { ExerciseStatus, ExerciseStatusLabel } from "./ITS/enums/exercise_status.js";
import "./UI/hive_tree.js";
import "./UI/value_pane.js";
/** @import { Exercise } from "./ITS/exercises/exercise.js" */
/** @import { HiveTree } from "./UI/hive_tree.js" */
/** @import { Attempt } from "./ITS/learner/learner.js" */

/** @type {string} */
const selectedKey = skillKey(
    /** @type {Skill[]} */ (new URLSearchParams(location.search).getAll("skill"))
);

const exercises = await loadExercises();
const learner = getLearner();

/** @type {Exercise[]} */
const skillExercises = [...exercises.values()].filter(
    (exercise) => skillKey(exercise.exerciseData.skills) === selectedKey
);

if (lockSkillForUser(skillExercises, learner, exercises)) {
    location.replace("skills.html");
    alert("You have not mastered all the required skills yet!");
}

if (skillExercises.length === 0) {
    location.replace("skills.html");
    throw new Error(`No exercises for skills "${selectedKey}"`);
}

const readingStep = getElement("reading-step");
const exerciseStep = getElement("exercise-step");
const readingText = getElement("reading-text");
const registryTree = getElement("hive-container");
const hiveTree = /** @type {HiveTree} */ (registryTree.querySelector("hive-tree"));
const backButton = /** @type {HTMLButtonElement} */ (getElement("step-back"));
const nextButton = /** @type {HTMLButtonElement} */ (getElement("next-step"));
const stepNav = getElement("step-nav");
const overviewStep = getElement("overview-step");
const overviewList = getElement("overview-list");
const overviewTime = getElement("overview-time");
const overviewMastery = getElement("overview-mastery");
const finishDialog = /** @type {HTMLDialogElement} */ (getElement("finish-dialog"));

/** @type {number} */
let currentIndex = 0;

/** @type {boolean} */
let currentReading = true;

/** @type {SkillTimer} */
const timer = new SkillTimer(learner, selectedKey);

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

    backButton.textContent = isFirstReading ? "Back to menu" : "Back";
    nextButton.textContent = isLastExercise ? "Finish" : "Next";
}

/**
 * Derives an exercises status from the learners attempts.
 *
 * @param {Exercise} exercise
 * @returns {ExerciseStatus}
 */
function getStatus(exercise) {
    /** @type {Attempt | undefined} */
    const last = learner.getAttemptsForExercise(exercise.exerciseData.id).at(-1);

    if (!last) return ExerciseStatus.UNANSWERED;
    if (last.correct) return ExerciseStatus.CORRECT;
    if (last.attemptNumber >= MAX_ATTEMPTS) return ExerciseStatus.INCORRECT;
    return ExerciseStatus.UNFINISHED;
}

/**
 * Shows the end of skill overview with each exercises status, the time spent and the mastery per skill.
 *
 * @returns {void}
 */
function showOverview() {
    timer.stop();

    readingStep.hidden = true;
    exerciseStep.hidden = true;
    registryTree.hidden = true;
    stepNav.hidden = true;
    overviewStep.hidden = false;

    overviewList.replaceChildren();
    skillExercises.forEach((exercise, index) => {
        /** @type {ExerciseStatus} */
        const status = getStatus(exercise);

        const row = document.createElement("li");
        row.className = "overview-row";
        row.dataset.status = status;
        row.textContent = `Exercise ${index + 1}: ${ExerciseStatusLabel[status]}`;
        overviewList.append(row);
    });

    overviewTime.textContent = `Total time: ${formatTime(learner.getSkillTime(selectedKey))}`;

    overviewMastery.replaceChildren();
    for (const skill of skillExercises[0].exerciseData.skills) {
        /** @type {number} */
        const mastery = learner.mastery(skill, exercises);

        const item = document.createElement("li");
        item.textContent = `${SkillLabel[skill]}: ${Math.round(mastery * 100)}%`
            + (mastery >= MASTERY_THRESHOLD ? " (mastered)" : "");
        overviewMastery.append(item);
    }
}

nextButton.addEventListener("click", () => {
    if (currentReading) {
        show(currentIndex, false);
        return;
    }
    if (currentIndex < skillExercises.length - 1) {
        show(currentIndex + 1, true);
        return;
    }

    /** @type {boolean} */
    const allFinished = skillExercises.every((exercise) => {
        /** @type {ExerciseStatus} */
        const status = getStatus(exercise);
        return status === ExerciseStatus.CORRECT || status === ExerciseStatus.INCORRECT;
    });
    if (allFinished) showOverview();
    else finishDialog.showModal();
});

finishDialog.addEventListener("close", () => {
    if (finishDialog.returnValue === "finish") showOverview();
});

backButton.addEventListener("click", () => {
    if (currentReading && currentIndex === 0) {
        location.href = "skills.html";
        return;
    }
    if (currentReading) show(currentIndex - 1, false);
    else show(currentIndex, true);
});

show(0, true);