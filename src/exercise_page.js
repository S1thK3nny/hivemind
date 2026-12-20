import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { getElement, getLearner } from "./UI/dom_helpers.js";
import { lockSkillForUser, pickPracticeExercises, recommendSkill } from "./ITS/tutor.js";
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
/** @import { HistoryState, StepState } from "./UI/step_history.js" */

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
const tryAgainLink = /** @type {HTMLAnchorElement} */ (getElement("try-again"));
const answerControls = /** @type {HTMLFieldSetElement} */ (getElement("answer-controls"));
const versionSwitcher = getElement("version-switcher");
const versionLabel = getElement("version-label");
const versionPrev = /** @type {HTMLButtonElement} */ (getElement("version-prev"));
const versionNext = /** @type {HTMLButtonElement} */ (getElement("version-next"));

const progressBar = createProgressBar(selectedKey);
getElement("page-title").after(progressBar);
updateProgressBar(progressBar, skillExercises, learner);

/** @type {Exercise[]} */
const slots = skillExercises.map(
    (exercise) => exercise.withSeed(learner.getLatestSeed(exercise.exerciseData.id))
);

/** @type {number[] | null} */
let round = null;

/** @type {(number | null)[]} */
let versions = [];

/** @type {number} */
let versionIndex = 0;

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

    const exercise = slots[index];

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
        versions = learner.getSeeds(exercise.exerciseData.id).filter((seed) => seed !== exercise.seed);
        versions.push(exercise.seed);
        showVersion(versions.length - 1);
    }

    /** @type {boolean} */
    const isFirstReading = index === 0 && showingReading;
    /** @type {number} */
    const lastIndex = round ? round[round.length - 1] : slots.length - 1;
    /** @type {boolean} */
    const isLastExercise = index === lastIndex && !showingReading;

    backButton.textContent = isFirstReading ? "Back to menu" : "Back";
    nextButton.textContent = isLastExercise ? "Finish" : "Next";
    nextButton.disabled = !showingReading && !learner.hasFinished(exercise);
}

/**
 * Allows the learner to look at older variants / exercise but with a different seed.
 *
 * @param {number} index
 * @returns {void}
 */
function showVersion(index) {
    versionIndex = index;

    /** @type {boolean} */
    const isLatest = index === versions.length - 1;
    /** @type {Exercise} */
    const exercise = isLatest ? slots[currentIndex] : skillExercises[currentIndex].withSeed(versions[index]);
    showExercise(exercise, learner);
    if (!isLatest) answerControls.disabled = true;

    versionSwitcher.hidden = versions.length < 2 || !exercise.exerciseData.changes;
    versionLabel.textContent = `Version ${index + 1}/${versions.length}`;
    versionPrev.disabled = index === 0;
    versionNext.disabled = isLatest;
}

/**
 * Decides whether the skill gets a variant.
 * Only works for a single, unmastered skill.
 *
 * @returns {boolean}
 */
function wantsVariant() {
    /** @type {Skill[]} */
    const skills = skillExercises[0].exerciseData.skills;

    return skills.length === 1
        && !learner.isMastered(skills[0], exercises)
        && skillExercises.every((exercise) => learner.hasFinished(exercise));
}

/**
 * Starts a practice round with a new variant of every exercise picked for practice.
 *
 * @returns {StepState}
 */
function startRound() {
    round = pickPracticeExercises(skillExercises, learner).map(
        (exercise) => skillExercises.indexOf(exercise)
    );
    for (const index of round) {
        slots[index] = skillExercises[index].withSeed(Math.floor(Math.random() * 2 ** 32));
    }
    return { index: round[0], showingReading: false };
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
    slots.forEach((exercise, index) => {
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

    tryAgainLink.hidden = !wantsVariant();

    /** @type {string | null} */
    const next = recommendSkill(learner, exercises);
    continueLink.hidden = next === null || !tryAgainLink.hidden;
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
    if (round) {
        /** @type {number} */
        const position = round.indexOf(currentIndex);
        if (position < round.length - 1) {
            show(round[position + 1], false);
            stepHistory.push({ index: currentIndex, showingReading: false });
            return;
        }
    } else if (currentIndex < slots.length - 1) {
        show(currentIndex + 1, true);
        stepHistory.push({ index: currentIndex, showingReading: true });
        return;
    }
    showOverview();
    stepHistory.push(OVERVIEW);
});

document.addEventListener("attempt-recorded", () => {
    updateProgressBar(progressBar, skillExercises, learner);
    nextButton.disabled = !currentReading && !learner.hasFinished(slots[currentIndex]);
});

// Without this, Chromium would just reopen the overview instead of starting a new round.
tryAgainLink.href = location.href;
tryAgainLink.addEventListener("click", () => history.replaceState(null, ""));

versionPrev.addEventListener("click", () => showVersion(versionIndex - 1));
versionNext.addEventListener("click", () => showVersion(versionIndex + 1));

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

/** @type {HistoryState} */
let startState = stepHistory.init();
if (startState !== OVERVIEW && wantsVariant()) {
    startState = startRound();
    stepHistory.replace(startState);
}
restore(startState);