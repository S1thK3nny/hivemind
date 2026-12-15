/** @type {number} */
const BETA = -1;

/** @type {number} */
const GAMMA = 1.2;

/** @type {number} */
const RHO = -0.4;

/** @type {number} */
export const MASTERY_THRESHOLD = 0.9;

/** @type {number} */
export const SUCCESS_WITH_HINTS = 0.5;

/** @type {number} */
export const FIRST_HINTED_ATTEMPT = 3;

/**
 * @param {number} successes
 * @param {number} failures
 * @returns {number}
 */
export function updatePFA(successes, failures) {
    const m = BETA + GAMMA * successes + RHO * failures;
    return 1 / (1 + Math.exp(-m));
}
