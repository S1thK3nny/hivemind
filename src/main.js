import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { Learner, LEARNER_STATE_KEY } from "./ITS/learner.js";

const exercises = await loadExercises();
const learner = new Learner(JSON.parse(localStorage.getItem(LEARNER_STATE_KEY) ?? "null"));
showExercise(exercises[0], learner);
