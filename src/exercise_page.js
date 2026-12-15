import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { getLearner } from "./UI/dom_helpers.js";

const exercises = await loadExercises();
const learner = getLearner();

showExercise([...exercises.values()][0], learner);
