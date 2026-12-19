import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { getElement, getLearner } from "./UI/dom_helpers.js";
import { lockSkillForUser, recommendSkill } from "./ITS/tutor.js";
import { SkillTimer, formatTime } from "./UI/skill_timer.js";
import { Skill, SkillLabel, skillKey } from "./ITS/enums/skills.js";
import { MASTERY_THRESHOLD } from "./ITS/learner/pfa.js";
import { ExerciseStatus, ExerciseStatusLabel } from "./ITS/enums/exercise_status.js";
import { createProgressBar, updateProgressBar } from "./UI/progress_bar.js";
import { OVERVIEW, StepHistory } from "./UI/step_history.js";
import "./UI/hive_tree.js";
import "./UI/value_pane.js";
/** @import { Exercise } from "./ITS/exercises/exercise.js" */
/** @import { HiveTree } from "./UI/hive_tree.js" */
/** @import { HistoryState } from "./UI/step_history.js" */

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
const continueLink = /** @type {HTMLAnchorElement} */ (getElement("continue-skill"));

const progressBar = createProgressBar(selectedKey);
getElement("page-title").after(progressBar);
updateProgressBar(progressBar, skillExercises, learner);

/** @type {number} */
let currentIndex = 0;

/** @type {boolean} */
let currentReading = true;

/** @type {SkillTimer} */
const timer = new SkillTimer(learner, selectedKey);

/** @type {StepHistory} */
const stepHistory = new StepHistory(restore);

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
    stepNav.hidden = false;
    overviewStep.hidden = true;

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
    nextButton.disabled = !showingReading && !learner.hasFinished(exercise);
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
        const status = learner.getStatus(exercise);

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

    /** @type {string | null} */
    const next = recommendSkill(learner, exercises);
    continueLink.hidden = next === null;
    if (next !== null) {
        continueLink.href = "exercise.html?skill=" + next.replaceAll(",", "&skill=");
        continueLink.textContent = "Continue with "
            + next.split(",").map((skill) => SkillLabel[/** @type {Skill} */ (skill)]).join(" + ");
    }
}

nextButton.addEventListener("click", () => {
    if (currentReading) {
        show(currentIndex, false);
        stepHistory.push({ index: currentIndex, showingReading: false });
        return;
    }
    if (currentIndex < skillExercises.length - 1) {
        show(currentIndex + 1, true);
        stepHistory.push({ index: currentIndex, showingReading: true });
        return;
    }
    showOverview();
    stepHistory.push(OVERVIEW);
});

document.addEventListener("attempt-recorded", () => {
    updateProgressBar(progressBar, skillExercises, learner);
    nextButton.disabled = !currentReading && !learner.hasFinished(skillExercises[currentIndex]);
});

backButton.addEventListener("click", () => {
    if (currentReading && currentIndex === 0) {
        location.href = "skills.html";
        return;
    }
    stepHistory.back();
});

/**
 * @param {HistoryState} state
 * @returns {void}
 */
function restore(state) {
    if (state === OVERVIEW) showOverview();
    else show(state.index, state.showingReading);
}

restore(stepHistory.init());