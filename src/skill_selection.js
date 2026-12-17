import { loadExercises } from "./ITS/exercises/json_loader.js";
import { getElement, getLearner } from "./UI/dom_helpers.js";
import { skillKey, SkillLabel, Skill } from "./ITS/enums/skills.js";
/** @import { Exercise } from "./ITS/exercises/exercise.js" */

const exercises = await loadExercises();
const learner = getLearner();

// Create map that sorts exercises into their belonging skills.
/** @type {Map<string, Exercise[]>} */
const exercisesBySkills = new Map();
for (const exercise of exercises.values()) {
    const key = skillKey(exercise.exerciseData.skills);
    const group = exercisesBySkills.get(key) ?? [];
    group.push(exercise);
    exercisesBySkills.set(key, group);
}

/** @type {HTMLElement} */
const main = getElement("main");

// Create buttons per skill
for (const skill of exercisesBySkills.keys()) {
	const button = document.createElement("a");
	button.href = "exercise.html?skill=" + skill.replaceAll(",", "&skill=");
	button.className = "skill-button";
    button.dataset.skill = skill;
    button.textContent = skill.split(",").map((item) => SkillLabel[/** @type {Skill} */ (item)]).join(" + ");

	main.append(button);
};
