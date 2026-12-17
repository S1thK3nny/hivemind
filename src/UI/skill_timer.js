/** @import { Learner } from "../ITS/learner/learner.js" */

export class SkillTimer {
	/** @type {number | null} */
	#startedAt = performance.now();

	/** @type {boolean} */
	#stopped = false;

	/**
	 * Starts timing the skill right away.
	 *
	 * @param {Learner} learner
	 * @param {string} skillKey
	 */
	constructor(learner, skillKey) {
		this.learner = learner;
		this.skillKey = skillKey;

		// Leaving the page also hides it, so this saves the time on navigation too.
		document.addEventListener("visibilitychange", () => {
			if (document.hidden) this.#pause();
			else if (!this.#stopped) this.#startedAt = performance.now();
		});
	}

	/**
	 * Saves the time since the last start to the skill.
	 *
	 * @returns {void}
	 */
	#pause() {
		if (this.#startedAt === null) return;
		this.learner.addSkillTime(this.skillKey, performance.now() - this.#startedAt);
		this.#startedAt = null;
	}

	/**
	 * Saves the time and keeps the timer stopped, even when the tab is shown again.
	 *
	 * @returns {void}
	 */
	stop() {
		this.#pause();
		this.#stopped = true;
	}
}

/**
 * Formats milliseconds as minutes and seconds.
 *
 * @param {number} milliseconds
 * @returns {string}
 */
export function formatTime(milliseconds) {
	/** @type {number} */
	const seconds = Math.round(milliseconds / 1000);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
