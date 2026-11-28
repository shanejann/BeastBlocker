// Kept as an external file: MV3's default CSP forbids inline scripts.
const messages = [
  "Now would be a great time for a run.",
  "You're better off practicing a hobby right now.",
  "Step outside — fresh air does more than a scroll ever could.",
  "Pick up a book. Future you will be grateful.",
  "This is a good moment to stretch, hydrate, and reset.",
  "Go make something with your hands. Anything.",
];

document.getElementById("motivation").textContent =
  messages[Math.floor(Math.random() * messages.length)];

const domain = new URLSearchParams(location.search).get("domain");
if (domain) {
  document.getElementById("domain").textContent = domain;
  document.title = domain + " — Blocked";
}

document.getElementById("back").addEventListener("click", (e) => {
  e.preventDefault();
  history.back();
});
