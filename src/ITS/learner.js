/**
 * @typedef {Object} Attempt
 * @property {string} exerciseId
 * @property {string} submission
 * @property {boolean} correct
 * @property {string | null} mistakeId
 * @property {number} attemptNumber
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
}