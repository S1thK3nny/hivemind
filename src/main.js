import { getElement, getLearner } from "./UI/dom_helpers.js";

const learner = getLearner();
const button = getElement("reset-progress");
button.addEventListener("click", () => {
    learner.reset();
    alert("Progress has been reset.");
});
