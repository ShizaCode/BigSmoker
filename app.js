const SUPABASE_URL = "https://rkgqjgahyiedmxltzzth.supabase.co";
const SUPABASE_KEY = "sb_publishable_cCogfW7n_DrP0RpBYiY9uw_LovYthsC";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const timer = document.getElementById("timer");
const resetButton = document.getElementById("resetButton");


const tg = window.Telegram.WebApp;

tg.ready();

const telegramUser = tg.initDataUnsafe?.user;

const telegramId = telegramUser?.id;

document.body.insertAdjacentHTML(
    "beforeend",
    `<div style="
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background: black;
        color: white;
        padding: 20px;
        z-index: 9999;
        font-size: 18px;
    ">
        Telegram ID: ${telegramId ?? "НЕМАЄ"}<br>
        Telegram User: ${JSON.stringify(telegramUser)}
    </div>`
);

console.log("Telegram user:", telegramUser);
console.log("Telegram ID:", telegramId);

const userId = telegramId;

let startTime;


// Завантажуємо час із Supabase
async function loadStartTime() {

    const { data, error } = await supabaseClient
        .from("users")
        .select("last_smoke_time")
        .eq("telegram_id", userId)
        .maybeSingle();

    if (error && error.code !== "PGRST116") {
        console.error("Помилка завантаження:", error);
        return;
    }

    if (data) {
        startTime = new Date(data.last_smoke_time).getTime();
    } else {
        startTime = Date.now();

        await saveStartTime();
    }

    updateTimer();
}


// Зберігаємо час у Supabase
async function saveStartTime() {

    const { error } = await supabaseClient
        .from("users")
        .upsert({
            telegram_id: userId,
            last_smoke_time: new Date(startTime).toISOString()
        }, {
            onConflict: "telegram_id"
        });

    if (error) {
        console.error("Помилка збереження:", error);
    }
}


// Оновлення таймера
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


// Оновлюємо таймер кожну секунду
setInterval(updateTimer, 1000);


// Кнопка "Я закурив"
resetButton.addEventListener("click", async function () {

    startTime = Date.now();

    await saveStartTime();

    updateTimer();
});


// Запускаємо завантаження
loadStartTime();