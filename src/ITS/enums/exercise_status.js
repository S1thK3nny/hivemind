export const ExerciseStatus = Object.freeze({
	CORRECT: "correct",
	INCORRECT: "incorrect",
	UNFINISHED: "unfinished",
	UNANSWERED: "unanswered",
});

/** @typedef {typeof ExerciseStatus[keyof typeof ExerciseStatus]} ExerciseStatus */

/** @type {Readonly<Record<ExerciseStatus, string>>} */
export const ExerciseStatusLabel = Object.freeze({
	[ExerciseStatus.CORRECT]: "Correct",
	[ExerciseStatus.INCORRECT]: "Incorrect",
	[ExerciseStatus.UNFINISHED]: "Not finished",
	[ExerciseStatus.UNANSWERED]: "Not answered",
});
