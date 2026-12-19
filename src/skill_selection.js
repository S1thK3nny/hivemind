import { loadExercises } from "./ITS/exercises/json_loader.js";
import { getElement, getLearner } from "./UI/dom_helpers.js";
import { SkillLabel, Skill } from "./ITS/enums/skills.js";
import { createProgressBar, updateProgressBar } from "./UI/progress_bar.js";
import { groupBySkillKey, lockSkillForUser, recommendSkill } from "./ITS/tutor.js";

const exercises = await loadExercises();
const learner = getLearner();

/** @type {string | null} */
const recommended = recommendSkill(learner, exercises);

/** @type {HTMLElement} */
const main = getElement("main");

// Needed to update the progress if the page is cached.
window.addEventListener("pageshow", (event) => {
	if (event.persisted) location.reload();
});

// Create buttons per skill
for (const [skill, group] of groupBySkillKey(exercises)) {
	const button = document.createElement("button");
	button.disabled = lockSkillForUser(group, learner, exercises);
	button.addEventListener("click", () => {
		location.href = "exercise.html?skill=" + skill.replaceAll(",", "&skill=");
	});
	button.className = "skill-button";
    button.dataset.skill = skill;
    button.textContent = skill.split(",").map((item) => SkillLabel[/** @type {Skill} */ (item)]).join(" + ");

	if (skill === recommended) {
		const badge = document.createElement("span");
		badge.className = "recommended-badge";
		badge.textContent = "Recommended";
		button.append(badge);
	}

	/** @type {Skill[]} */
	const skills = group[0].exerciseData.skills;
	// Adds the mastered badge for mastered skills. Completed != Mastered.
	if (skills.length === 1 && learner.isMastered(skills[0], exercises)) {
		const masteredBadge = document.createElement("span");
		masteredBadge.className = "mastered-badge";
		masteredBadge.textContent = "✓ Mastered";
		button.append(masteredBadge);
	}

	const progressBar = createProgressBar(skill);
	updateProgressBar(progressBar, group, learner);
	button.append(progressBar);

	main.append(button);
};
