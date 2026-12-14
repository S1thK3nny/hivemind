/* Of course JS doesn't have actual enums, this is sooo great. */
export const Skill = Object.freeze({
	TIMESTAMPS: "timestamps",
	REGISTRY_ARTIFACTS: "registry_artifacts",
});

/** @typedef {typeof Skill[keyof typeof Skill]} Skill */
