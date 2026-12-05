// The controls bar teaches the basics: each of move, jump and net dims once the player has used it,
// and when all three have been used the bar's hints fade out, leaving its strip empty so the scene
// keeps its size.
const bar = document.getElementById("controls");
const lessons: Record<string, string> = {
    ArrowLeft: "move",
    ArrowRight: "move",
    KeyA: "move",
    KeyD: "move",
    Space: "jump",
    KeyX: "net",
};
const learned = new Set<string>();

window.addEventListener("keydown", event =>
{
    const lesson = lessons[event.code];
    if (!bar || !lesson || learned.has(lesson)) {return;}
    learned.add(lesson);
    bar.querySelector(`[data-learn="${lesson}"]`)?.classList.add("learned");
    if (learned.size === new Set(Object.values(lessons)).size) {bar.classList.add("learned");}
});
