// learntamkeen.com's front page: the two live pieces of the app on it. A purple word in the line shows its meaning
// when tapped (as the app's word popup does), and the flashcard turns over when tapped (as the reviewer's does).
document.querySelectorAll(".t-read").forEach((tile) => {
  const box = tile.querySelector(".word");
  const show = (w) => {
    tile.querySelectorAll(".n.on").forEach((o) => o.classList.remove("on"));
    w.classList.add("on");
    box.querySelector(".hw").textContent = w.dataset.hw;
    box.querySelector(".mn").textContent = w.dataset.mn;
  };
  tile.querySelectorAll(".n").forEach((w) => {
    w.addEventListener("click", () => show(w));
    w.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(w); } });
  });
});
document.querySelectorAll(".t-card .card").forEach((card) => {
  const back = card.querySelector(".back");
  card.addEventListener("click", () => {
    back.hidden = !back.hidden;
    card.setAttribute("aria-expanded", String(!back.hidden));
  });
});
