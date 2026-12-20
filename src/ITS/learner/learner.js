/** @import { Skill } from "../enums/skills"; */
/** @import { Exercise } from "../exercises/exercise"; */

import { MASTERY_THRESHOLD, SUCCESS_WITH_HINTS, updatePFA } from "./pfa.js";
import { FIRST_HINTED_ATTEMPT, MAX_ATTEMPTS } from "../hints.js";
import { ExerciseStatus } from "../enums/exercise_status.js";

/**
 * @typedef {Object} Attempt
 * @property {string} exerciseId
 * @property {number | null} seed
 * @property {string} submission
 * @property {boolean} correct
 * @property {string | null} mistakeId
 * @property {number} attemptNumber
 */

/**
 * @typedef {Object} LearnerState
 * @property {Attempt[]} history
 * @property {Record<string, number>} skillTime
 */



/** @type {string} */
export const LEARNER_STATE_KEY = "learner_state";

export class Learner {
	/** @param {LearnerState | null} state */
    constructor(state = null) {
        /** @type {LearnerState} */
        this.state = state ?? this.freshState();
        // States saved before skill timing existed have no skillTime yet.
        this.state.skillTime ??= {};
    }

    /** @returns {void} */
    save() {
        localStorage.setItem(LEARNER_STATE_KEY, JSON.stringify(this.state));
    }

    /** 
     * @param {Attempt} attempt 
     * @returns {void}
     */
    recordAttempt(attempt) {
        this.state.history.push(attempt);
        this.save();
    }

    /** @returns {void} */
    reset() {
        this.state = this.freshState();
        this.save();
    }

    /** @returns {LearnerState} */
    freshState() {
        return {
            history: [],
            skillTime: {}
        };
    }

    /**
     * Counts the number of successful and failed attempts for a given skill.
     * 
     * @param {Skill} skill 
     * @param {Map<string, Exercise>} exerciseIds
     * @returns {{ successes: number, failures: number }}
     */
    countOutcomes(skill, exerciseIds) {
        let successes = 0;
        let failures = 0;

        this.state.history.forEach(attempt => {
            const exercise = exerciseIds.get(attempt.exerciseId);
            // Ignore combined exercises.
            if(!exercise || exercise.exerciseData.skills.length !== 1 || exercise.exerciseData.skills[0] !== skill) return;

            if(!attempt.correct) failures++;
            else if(attempt.correct && attempt.attemptNumber >= FIRST_HINTED_ATTEMPT) successes += SUCCESS_WITH_HINTS;
            else successes++;
        });

        return { successes, failures };
    }

    /**
     * Calculates the mastery level for a given skill.
     * 
     * @param {Skill} skill 
     * @param {Map<string, Exercise>} exerciseIds
     * @returns {number}
     */
    mastery(skill, exerciseIds) {
        const { successes, failures } = this.countOutcomes(skill, exerciseIds);
        return updatePFA(successes, failures);
    }

    /**
     * Checks if the learner has mastered a given skill.
     * 
     * @param {Skill} skill 
     * @param {Map<string, Exercise>} exerciseIds
     * @returns {boolean}
     */
    isMastered(skill, exerciseIds) {
        return this.mastery(skill, exerciseIds) >= MASTERY_THRESHOLD;
    }

    /**
     * Adds time spent on a skill (or skill combination).
     *
     * @param {string} skillKey
     * @param {number} milliseconds
     * @returns {void}
     */
    addSkillTime(skillKey, milliseconds) {
        this.state.skillTime[skillKey] = (this.state.skillTime[skillKey] ?? 0) + milliseconds;
        this.save();
    }

    /**
     * @param {string} skillKey
     * @returns {number}
     */
    getSkillTime(skillKey) {
        return this.state.skillTime[skillKey] ?? 0;
    }

    /**
     * Gets all attempts for a given exercise.
     * 
     * @param {string} exerciseId
     * @param {number | null} seed
     * @returns {Attempt[]}
     */
    getAttemptsForExercise(exerciseId, seed) {
        return this.state.history.filter(attempt => attempt.exerciseId === exerciseId && attempt.seed === seed);
    }

    /**
     * @param {string} exerciseId
     * @returns {number | null}
     */
    getLatestSeed(exerciseId) {
        return this.state.history.filter(attempt => attempt.exerciseId === exerciseId).at(-1)?.seed ?? null;
    }

    /**
     * @param {string} exerciseId
     * @returns {(number | null)[]}
     */
    getSeeds(exerciseId) {
        /** @type {(number | null)[]} */
        const seeds = this.state.history
            .filter(attempt => attempt.exerciseId === exerciseId)
            .map(attempt => attempt.seed);
        return [...new Set(seeds)];
    }

    /**
     * Derives an exercises status from the learners attempts.
     *
     * @param {Exercise} exercise
     * @returns {ExerciseStatus}
     */
    getStatus(exercise) {
        /** @type {Attempt | undefined} */
        const last = this.getAttemptsForExercise(exercise.exerciseData.id, exercise.seed).at(-1);

        if (!last) return ExerciseStatus.UNANSWERED;
        if (last.correct) return ExerciseStatus.CORRECT;
        if (last.attemptNumber >= MAX_ATTEMPTS) return ExerciseStatus.INCORRECT;
        return ExerciseStatus.UNFINISHED;
    }

    /**
     * Returns whether an exercise counts as finished or not for the user.
     * Keep in mind that failed ones count as finished as well. (It was finished, just, you know, badly.)
     * 
     * @param {Exercise} exercise
     * @returns {boolean}
     */
    hasFinished(exercise) {
        /** @type {ExerciseStatus} */
        const status = this.getStatus(exercise);
        return status === ExerciseStatus.CORRECT || status === ExerciseStatus.INCORRECT;
    }
}