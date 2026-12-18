const greetings = ["很高兴认识你！", "今天有什么开心的事？", "下次见面，一起喝杯咖啡吧。"];
let index = 0;
const button = document.querySelector("button");
button.addEventListener("click", () => {
  document.querySelector(".faces").classList.toggle("greet");
  document.querySelector(".reply").textContent = greetings[index++ % greetings.length];
});
button.disabled = false;
