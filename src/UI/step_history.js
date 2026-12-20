/**
 * @typedef {Object} StepState
 * @property {number} index
 * @property {boolean} showingReading
 */

/** @typedef {"overview"} OverviewState */

/** @typedef {StepState | OverviewState} HistoryState */

/** @type {OverviewState} */
export const OVERVIEW = "overview";

/**
 * Lets learners step through the exercises with the browsers back and forward buttons instead of leaving the page because I love my mb4 and mb5.
 */
export class StepHistory {
	/** @param {(state: HistoryState) => void} onRestore */
	constructor(onRestore) {
		window.addEventListener("popstate", (event) => onRestore(event.state));
	}

	/** @returns {HistoryState} */
	init() {
		// Resume at the current step when the page is reloaded.
		/** @type {HistoryState} */
		const state = history.state ?? { index: 0, showingReading: true };
		history.replaceState(state, "");
		return state;
	}

	/**
	 * @param {HistoryState} state
	 * @returns {void}
	 */
	push(state) {
		history.pushState(state, "");
	}

	/**
	 * @param {HistoryState} state
	 * @returns {void}
	 */
	replace(state) {
		history.replaceState(state, "");
	}

	/** @returns {void} */
	back() {
		history.back();
	}
}
