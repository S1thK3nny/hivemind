/**
 * Needs a matching .feedback-<kind> class in style.css
 * @typedef {"success" | "danger" | "hint" | "info"} BarKind
 */

/**
 * @param {string} id
 * @returns {HTMLElement}
 * @throws {Error}
 */
export function getElement(id) {
	const element = document.getElementById(id);
	if (!element) throw new Error(`The page has no element with id "${id}"`);
	return element;
}

/**
 * @param {HTMLElement} bar
 * @param {string} text
 * @param {BarKind} kind
 * @returns {void}
 */
export function showBar(bar, text, kind) {
	bar.textContent = text;
	bar.className = `feedback feedback-${kind}`;
	bar.hidden = false;
}

/**
 * @param {HTMLElement} bar
 * @returns {void}
 */
export function hideBar(bar) {
	bar.hidden = true;
}
