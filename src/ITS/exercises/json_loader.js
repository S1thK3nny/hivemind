import { MultipleChoice } from "./multiple_choice.js";
import { ExerciseType } from "../enums/exercise_types.js"
import { Input } from "./input.js";
import { KeySelection } from "./key_selection.js";
/** @import { Exercise, ExerciseData } from "./exercise.js" */
/** @import { HiveInfo, RegistryKey } from "../hive.js" */

/** @type {Partial<Record<ExerciseType, typeof Exercise>>} */
const CLASS_BY_TYPE = {
        [ExerciseType.MULTIPLE_CHOICE]: MultipleChoice,
        [ExerciseType.INPUT]: Input,
        [ExerciseType.KEY_SELECTION]: KeySelection,
        /** TODO: Add all yet to come classes */
};

/** @type {string} */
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

/** @type {Map<string, Promise<RegistryKey>>} */
const hiveCache = new Map();

/**
 * Fetches a hive if needed or lazy loads it.
 *
 * @param {HiveInfo} hive
 * @returns {Promise<RegistryKey>}
 */
export function loadHive(hive) {
    /** @type {Promise<RegistryKey> | undefined} */
    let promise = hiveCache.get(hive.name);
    if (!promise) {
        promise = fetchHive(hive);
        hiveCache.set(hive.name, promise);
        promise.catch(() => hiveCache.delete(hive.name));
    }
    return promise;
}

/**
 * @param {HiveInfo} hive
 * @returns {Promise<RegistryKey>}
 * @throws {Error}
 */
async function fetchHive(hive) {
    const response = await fetch(hive.file);
    if (!response.ok) throw new Error(`Failed to load ${hive.file}: ${response.status} ${response.statusText}`);
    return response.json();
}
