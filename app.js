const timer = document.getElementById("timer");
const resetButton = document.getElementById("resetButton");

let startTime;

// Отримуємо збережений час
const savedTime = localStorage.getItem("lastSmokeTime");

if (savedTime) {
    startTime = Number(savedTime);
} else {
    startTime = Date.now();
    localStorage.setItem("lastSmokeTime", startTime);
}


function updateTimer() {
    const elapsed = Date.now() - startTime;

    const totalSeconds = Math.floor(elapsed / 1000);

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor((totalSeconds % 3600) / 60);

    const seconds = totalSeconds % 60;

    const formattedHours = String(hours).padStart(2, "0");
    const formattedMinutes = String(minutes).padStart(2, "0");
    const formattedSeconds = String(seconds).padStart(2, "0");

    timer.textContent =
        `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
}


setInterval(updateTimer, 1000);

updateTimer();


resetButton.addEventListener("click", function () {

    startTime = Date.now();

    localStorage.setItem("lastSmokeTime", startTime);

    updateTimer();
});

const tg = window.Telegram.WebApp;

tg.ready();

const user = tg.initDataUnsafe?.user;

console.log(user);