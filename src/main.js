import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";

const exercises = await loadExercises();
showExercise(exercises[0]);
