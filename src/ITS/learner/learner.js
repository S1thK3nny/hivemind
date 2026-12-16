/** @import { Skill } from "../enums/skills"; */
/** @import { Exercise } from "../exercises/exercise"; */

import { MASTERY_THRESHOLD, SUCCESS_WITH_HINTS, updatePFA } from "./pfa.js";
import { FIRST_HINTED_ATTEMPT } from "../hints.js";

/**
 * @typedef {Object} Attempt
 * @property {string} exerciseId
 * @property {string} submission
 * @property {boolean} correct
 * @property {string | null} mistakeId
 * @property {number} attemptNumber
 * @property {number} timeElapsed
 */

/**
 * @typedef {Object} LearnerState
 * @property {Attempt[]} history
 */



/** @type {string} */
export const LEARNER_STATE_KEY = "learner_state";

export class Learner {
	/** @param {LearnerState | null} state */
    constructor(state = null) {
        /** @type {LearnerState} */
        this.state = state ?? this.freshState();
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
            history: []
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
            if(!exercise || !exercise.exerciseData.skills.includes(skill)) return;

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
     * Gets all attempts for a given exercise.
     * @param {string} exerciseId
     * @returns {Attempt[]}
     */
    getAttemptsForExercise(exerciseId) {
        return this.state.history.filter(attempt => attempt.exerciseId === exerciseId);
    }
}