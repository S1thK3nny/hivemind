import { loadExercises } from "./ITS/exercises/json_loader.js";
import { showExercise } from "./UI/exercise_view.js";
import { getElement, getLearner } from "./UI/dom_helpers.js";

const exercises = await loadExercises();
const learner = getLearner();

showExercise([...exercises.values()][2], learner);

/** TODO: Remove me */
const button = getElement("submit-exercise");
button.addEventListener("click", () => {
    console.log(learner.mastery("timestamps", exercises));
});
