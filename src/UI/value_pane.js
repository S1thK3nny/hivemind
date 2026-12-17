/** @import { RegistryKey, RegistryValue } from "../ITS/hive.js" */
/** @import { KeySelectDetail } from "./hive_tree.js" */

// Of course the registry needs big ass numbers, so limit it to 2kb.
/** @type {number} */
const MAX_SHOWN_BYTES = 2048;

/** @type {string} */
const SELECT_KEY = "Select a key to see its values."

/**
 * Lets learners read the evidence stored in a key's values
 */
export class ValuePane extends HTMLElement {
	/** @returns {void} */
	connectedCallback() {
		document.addEventListener("key-select", this.#onKeySelect);
		document.addEventListener("key-unselect", this.#onKeyUnselect)
		if (this.childElementCount > 0) return;

		this.append(this.#createTable([this.#createMessage(SELECT_KEY)]));
	}

	/** @returns {void} */
	disconnectedCallback() {
		document.removeEventListener("key-select", this.#onKeySelect);
		document.removeEventListener("key-unselect", this.#onKeyUnselect)
	}

	/**
	 * Needs to be an arrow function because it keeps "this" and stays one function for add and remove.
	 *
	 * @param {Event} event
	 * @returns {void}
	 */
	#onKeySelect = (event) => {
		/** @type {KeySelectDetail} */
		const detail = /** @type {CustomEvent<KeySelectDetail>} */ (event).detail;
		this.#showKey(detail.key, detail.path);
	};

	/** @returns {void} */
	#onKeyUnselect = () => {
		this.scrollTop = 0;
        this.replaceChildren(this.#createTable([this.#createMessage(SELECT_KEY)]));
	}

	/**
	 * @param {RegistryKey} key
	 * @param {string} path
	 * @returns {void}
	 */
	#showKey(key, path) {
		const title = document.createElement("p");
		title.className = "pane-path";
		title.textContent = path;

		const lastWrite = document.createElement("p");
		lastWrite.className = "pane-last-write";
		// Key times are UTC, the label stops learners from reading them as local time.
		lastWrite.textContent = `Last write: ${key.lastWrite.replace("T", " ").slice(0, 19)} UTC`;

		/** @type {HTMLTableRowElement[]} */
		const rows = [];
		for (const value of key.values) {
			const row = document.createElement("tr");
			row.insertCell().textContent = value.name === "" ? "(Default)" : value.name;
			row.insertCell().textContent = value.type;
			row.insertCell().textContent = this.#formatData(value);
			rows.push(row);
		}
		if (rows.length === 0) rows.push(this.#createMessage("This key has no values!"));

		this.scrollTop = 0;
		this.replaceChildren(title, lastWrite, this.#createTable(rows));
	}

	/**
	 * @param {HTMLTableRowElement[]} rows
	 * @returns {HTMLTableElement}
	 */
	#createTable(rows) {
		const table = document.createElement("table");
		table.className = "values";

		const header = table.createTHead().insertRow();
		for (const heading of ["Name", "Type", "Data"]) {
			const cell = document.createElement("th");
			cell.textContent = heading;
			header.append(cell);
		}

		table.createTBody().append(...rows);
		return table;
	}

	/**
	 * @param {RegistryValue} value
	 * @returns {string}
	 */
	#formatData(value) {
		if (Array.isArray(value.data)) return value.data.join("\n");

		if (value.type === "REG_DWORD" || value.type === "REG_QWORD") {
			// Should be the same notation as regedit and the timestamp readings.
			/** @type {bigint} */
			const number = BigInt(value.data);
			/** @type {number} */
			const digits = value.type === "REG_DWORD" ? 8 : 16;
			return `0x${number.toString(16).padStart(digits, "0")} (${number})`;
		}

		/** @type {string} */
		const text = String(value.data);
		if (value.type === "REG_SZ" || value.type === "REG_EXPAND_SZ") return text;

		/** @type {string[]} */
		const bytes = text.split(" ");
		if (bytes.length <= MAX_SHOWN_BYTES) return text;
		return `${bytes.slice(0, MAX_SHOWN_BYTES).join(" ")} … (${bytes.length} bytes)`;
	}

	/**
	 * @param {string} text
	 * @returns {HTMLTableRowElement}
	 */
	#createMessage(text) {
		const row = document.createElement("tr");
		const cell = row.insertCell();
		cell.colSpan = 3;
		cell.className = "pane-message";
		cell.textContent = text;
		return row;
	}
}

customElements.define("value-pane", ValuePane);
