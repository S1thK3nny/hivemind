import { Skill, skillKey } from "./enums/skills.js";
import { MASTERY_THRESHOLD } from "./learner/pfa.js";
/** @import { Exercise } from "./exercises/exercise.js" */
/** @import { Learner } from "./learner/learner.js" */

/**
 * Create map that sorts exercises into their belonging skills.
 * @param {Map<string, Exercise>} exercises
 * @returns {Map<string, Exercise[]>}
 */
export function groupBySkillKey(exercises) {
	/** @type {Map<string, Exercise[]>} */
	const groups = new Map();
	for (const exercise of exercises.values()) {
		/** @type {string} */
		const key = skillKey(exercise.exerciseData.skills);
		const group = groups.get(key) ?? [];
		group.push(exercise);
		groups.set(key, group);
	}
	return groups;
}

/**
 * Decides whether or not to lock a skill for a user.
 * @param {Exercise[]} skillExercises
 * @param {Learner} learner
 * @param {Map<string, Exercise>} exercises
 * @returns {boolean}
 */
export function lockSkillForUser(skillExercises, learner, exercises) {
	return skillExercises.some(
		(exercise) => exercise.exerciseData.requires.some(
			(skill) => !learner.isMastered(skill, exercises)
		)
	);
}

/**
 * Recommends the weakest unmastered skill, then combined skills once they unlock.
 * Skips mastered and finished skills.
 * Finished but unmastered skills stay recommended, since variants keep coming until they are mastered.
 * @param {Learner} learner
 * @param {Map<string, Exercise>} exercises
 * @returns {string | null} null if all is done.
 */
export function recommendSkill(learner, exercises) {
	/** @type {string | null} */
	let weakest = null;
	/** @type {number} */
	let weakestMastery = Infinity;
	/** @type {string | null} */
	let combined = null;

	for (const [key, group] of groupBySkillKey(exercises)) {
		if (lockSkillForUser(group, learner, exercises)) continue;

		/** @type {Skill[]} */
		const skills = group[0].exerciseData.skills;
		// Combined skills are moreso a "test" or an "exam", one and done. (In reality, I don't want the extra effort)
		if (skills.length > 1) {
			if (!group.every((exercise) => learner.hasFinished(exercise))) combined ??= key;
			continue;
		}

		/** @type {number} */
		const mastery = learner.mastery(skills[0], exercises);
		if (mastery >= MASTERY_THRESHOLD) continue;

		if (mastery < weakestMastery) {
			weakest = key;
			weakestMastery = mastery;
		}
	}
	return weakest ?? combined;
}

/**
 * Decides which exercises go into the next practice round: every one the learner failed in its newest version.
 * Exercises without variants are included too and simply come back unchanged.
 * Solving everything with a wrong attempt each still leaves the skill unmastered, so then all of them come back.
 *
 * @param {Exercise[]} skillExercises
 * @param {Learner} learner
 * @returns {Exercise[]}
 */
export function pickPracticeExercises(skillExercises, learner) {
	/** @type {Exercise[]} */
	const failed = skillExercises.filter((exercise) => {
		/** @type {string} */
		const id = exercise.exerciseData.id;
		return !learner
			.getAttemptsForExercise(id, learner.getLatestSeed(id))
			.some((attempt) => attempt.correct);
	});
	return failed.length > 0 ? failed : skillExercises;
}
