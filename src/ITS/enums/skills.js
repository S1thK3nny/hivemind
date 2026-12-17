/* Of course JS doesn't have actual enums, this is sooo great. */
export const Skill = Object.freeze({
	TIMESTAMPS: "timestamps",
	REGISTRY_ARTIFACTS: "registry_artifacts",
});

/** @typedef {typeof Skill[keyof typeof Skill]} Skill */

/** @type {Readonly<Record<Skill, string>>} */
export const SkillLabel = Object.freeze({
	[Skill.TIMESTAMPS]: "Timestamps",
	[Skill.REGISTRY_ARTIFACTS]: "Registry artifacts",
});

/**
 * Key joiner for combined skills.
 *
 * @param {Skill[]} skills
 * @returns {string}
 */
export function skillKey(skills) {
	return [...skills].sort().join(",");
}
