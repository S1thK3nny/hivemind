import { MultipleChoice } from "./multiple_choice.js";
import { ExerciseType } from "../enums/exercise_types.js"
import { Input } from "./input.js";
/** @import { Exercise, ExerciseData } from "./exercise.js" */

/** @type {Partial<Record<ExerciseType, typeof Exercise>>} */
const CLASS_BY_TYPE = {
        [ExerciseType.MULTIPLE_CHOICE]: MultipleChoice,
        [ExerciseType.INPUT]: Input,
        /** TODO: Add all yet to come classes */
};

const JSON_PATH = "src/data/exercises.json";

/** @return {Promise<Map<string, Exercise>>} */
export async function loadExercises() {
    /** @type {Map<string, Exercise>} */
    const exercises = new Map();

    const response = await fetch(JSON_PATH);
    if (!response.ok) throw new Error(`Could not load ${JSON_PATH}: ${response.status} ${response.statusText}`);

    /** @type {ExerciseData[]} */
    const allData = await response.json();
    allData.forEach(exercise => {
        if (exercises.has(exercise.id)) throw new Error(`Duplicate exercise id: ${exercise.id}`);

        const ExerciseClass = CLASS_BY_TYPE[exercise.type];
        if (!ExerciseClass) throw new Error(`${exercise.id}: unknown type "${exercise.type}"`);
        exercises.set(exercise.id, new ExerciseClass(exercise));
    });
    return exercises;
}