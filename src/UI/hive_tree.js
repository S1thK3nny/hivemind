import { HIVES } from "../ITS/hive.js";
import { loadHive } from "../ITS/exercises/json_loader.js";
/** @import { HiveInfo, RegistryKey } from "../ITS/hive.js" */

/**
 * @typedef {Object} KeySelectDetail
 * @property {RegistryKey} key
 * @property {string} path
 */

/**
 * Lets learners investigate the case's hives the way they would in Registry Explorer.
 */
export class HiveTree extends HTMLElement {
	/** @type {HTMLButtonElement | null} */
	#selected = null;

	/**
	 * Mount hook.
	 * @returns {void}  
	 */
	connectedCallback() {
		// Moving the element around the page calls this again, the tree only needs to be built once.
		if (this.childElementCount > 0) return;

		const list = document.createElement("ul");
		list.className = "tree";

		for (const hive of HIVES) {
			list.append(this.#createHiveItem(hive));
		}
		this.append(list);
	}

	/** @returns {void} */
	clearSelection() {
		this.#selected?.classList.remove("selected");
		this.#selected?.removeAttribute("aria-current");
		this.#selected = null;
		this.dispatchEvent(new CustomEvent("key-unselect", { bubbles: true }));
	}

	/**
	 * @param {HiveInfo} hive
	 * @returns {HTMLLIElement}
	 */
	#createHiveItem(hive) {
		const item = document.createElement("li");
		const label = this.#createButton("tree-name tree-hive", hive.diskPath);
		label.ariaExpanded = "false";
		const children = this.#createChildList();

		/** @type {boolean} */
		let loaded = false;

		label.addEventListener("click", async () => {
			// Clicking again after a failed load retries instead of collapsing.
			children.hidden = loaded ? !children.hidden : false;
			label.ariaExpanded = String(!children.hidden);
			if (loaded) return;
			loaded = true;

			children.replaceChildren(this.#createMessage("Loading…"));
			try {
				children.replaceChildren(this.#createKeyItem(await loadHive(hive), hive.name));
			} catch (error) {
				console.error(error);
				children.replaceChildren(this.#createMessage("Failed to load this hive. :("));
				loaded = false;
			}
		});

		item.append(label, children);
		return item;
	}

	/**
	 * @param {RegistryKey} key
	 * @param {string} path
	 * @returns {HTMLLIElement}
	 */
	#createKeyItem(key, path) {
		const item = document.createElement("li");

		const row = document.createElement("div");
		row.className = "tree-row";

		const name = this.#createButton("tree-name", key.name);
		name.addEventListener("click", () => this.#selectKey(name, key, path));

		if (key.subkeys.length === 0) {
			const spacer = document.createElement("span");
			spacer.className = "tree-spacer";
			row.append(spacer, name);
			item.append(row);
			return item;
		}

		const toggle = this.#createButton("tree-toggle", "");
		toggle.ariaLabel = `Expand ${key.name}`;
		toggle.ariaExpanded = "false";

		const children = this.#createChildList();

		toggle.addEventListener("click", () => {
			if (children.childElementCount === 0) {
				for (const subkey of key.subkeys) {
					children.append(this.#createKeyItem(subkey, `${path}\\${subkey.name}`));
				}
			}
			children.hidden = !children.hidden;
			toggle.ariaExpanded = String(!children.hidden);
		});

		row.append(toggle, name);
		item.append(row, children);
		return item;
	}

	/**
	 * @param {HTMLButtonElement} name
	 * @param {RegistryKey} key
	 * @param {string} path
	 * @returns {void}
	 */
	#selectKey(name, key, path) {
		this.#selected?.classList.remove("selected");
		this.#selected?.removeAttribute("aria-current");
		name.classList.add("selected");
		name.ariaCurrent = "true";
		this.#selected = name;

		/** @type {KeySelectDetail} */
		const detail = { key, path };
		this.dispatchEvent(new CustomEvent("key-select", { detail, bubbles: true }));
	}

	/**
	 * @param {string} className
	 * @param {string} text
	 * @returns {HTMLButtonElement}
	 */
	#createButton(className, text) {
		const button = document.createElement("button");
		button.type = "button";
		button.className = className;
		button.textContent = text;
		return button;
	}

	/**
	 * @returns {HTMLUListElement}
	 */
	#createChildList() {
		const list = document.createElement("ul");
		list.className = "tree-children";
		list.hidden = true;
		return list;
	}

	/**
	 * @param {string} text
	 * @returns {HTMLLIElement}
	 */
	#createMessage(text) {
		const item = document.createElement("li");
		item.className = "tree-message";
		item.textContent = text;
		return item;
	}
}

customElements.define("hive-tree", HiveTree);
