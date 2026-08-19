// ================================
// SUPABASE
// ================================

const SUPABASE_URL = "https://rkgqjgahyiedmxltzzth.supabase.co";
const SUPABASE_KEY = "sb_publishable_cCogfW7n_DrP0RpBYiY9uw_LovYthsC";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ================================
// TELEGRAM
// ================================

const tg = window.Telegram.WebApp;

tg.ready();

const telegramUser = tg.initDataUnsafe?.user;
const telegramId = telegramUser?.id;
const userId = telegramId;

console.log("Telegram user:", telegramUser);
console.log("Telegram ID:", telegramId);


// ================================
// ELEMENTS
// ================================

const timer = document.getElementById("timer");
const smokedButton = document.getElementById("smokedButton");

const cigarettesInput = document.getElementById("cigarettesPerDay");
const packPriceInput = document.getElementById("packPrice");
const saveSettingsButton = document.getElementById("saveSettings");
const settingsMessage = document.getElementById("settingsMessage");

const moneySavedElement = document.getElementById("moneySaved");
const cigarettesNotSmokedElement =
    document.getElementById("cigarettesNotSmoked");


// ================================
// TIMER
// ================================

let startTime;


// Завантажуємо час останньої сигарети
async function loadStartTime() {

    if (!userId) {
        console.error("Telegram ID не знайдено");
        return;
    }

    const { data, error } = await supabaseClient
        .from("users")
        .select("last_smoke_time")
        .eq("telegram_id", userId)
        .maybeSingle();

    if (error) {
        console.error("Помилка завантаження:", error);
        return;
    }

    if (data && data.last_smoke_time) {

        startTime = new Date(
            data.last_smoke_time
        ).getTime();

    } else {

        startTime = Date.now();

        await saveStartTime();
    }

    updateTimer();
    updateStatistics();
}


// Зберігаємо час
async function saveStartTime() {

    if (!userId) {
        return;
    }

    const { error } = await supabaseClient
        .from("users")
        .upsert(
            {
                telegram_id: userId,
                last_smoke_time: new Date(
                    startTime
                ).toISOString()
            },
            {
                onConflict: "telegram_id"
            }
        );

    if (error) {
        console.error("Помилка збереження:", error);
    }
}


// Оновлюємо таймер
function updateTimer() {

    if (!startTime) {
        return;
    }

    const elapsed = Date.now() - startTime;

    const totalSeconds = Math.floor(
        elapsed / 1000
    );

    const hours = Math.floor(
        totalSeconds / 3600
    );

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds =
        totalSeconds % 60;

    const formattedHours =
        String(hours).padStart(2, "0");

    const formattedMinutes =
        String(minutes).padStart(2, "0");

    const formattedSeconds =
        String(seconds).padStart(2, "0");

    timer.textContent =
        `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;

    updateStatistics();
}


// Оновлюємо кожну секунду
setInterval(updateTimer, 1000);


// ================================
// КНОПКА "Я ЗАКУРИВ"
// ================================

smokedButton.addEventListener(
    "click",
    async function () {

        startTime = Date.now();

        await saveStartTime();

        updateTimer();
    }
);


// ================================
// SETTINGS
// ================================


// Завантаження налаштувань
async function loadSettings() {

    if (!telegramId) {
        return;
    }

    const { data, error } =
        await supabaseClient
            .from("users")
            .select(
                "cigarettes_per_day, pack_price"
            )
            .eq("telegram_id", telegramId)
            .maybeSingle();

    if (error) {

        console.error(
            "Помилка завантаження налаштувань:",
            error
        );

        return;
    }

    if (data) {

        cigarettesInput.value =
            data.cigarettes_per_day ?? "";

        packPriceInput.value =
            data.pack_price ?? "";
    }

    updateStatistics();
}


// Збереження налаштувань
async function saveSettings() {

    if (!telegramId) {

        settingsMessage.textContent =
            "Telegram ID не знайдено";

        return;
    }

    const cigarettesPerDay =
        Number(cigarettesInput.value);

    const packPrice =
        Number(packPriceInput.value);


    if (
        cigarettesPerDay <= 0 ||
        packPrice <= 0
    ) {

        settingsMessage.textContent =
            "Введи правильні значення";

        return;
    }


    const { error } =
        await supabaseClient
            .from("users")
            .update({
                cigarettes_per_day:
                    cigarettesPerDay,

                pack_price:
                    packPrice
            })
            .eq(
                "telegram_id",
                telegramId
            );


    if (error) {

        console.error(
            "Помилка збереження налаштувань:",
            error
        );

        settingsMessage.textContent =
            "Помилка збереження";

        return;
    }


    settingsMessage.textContent =
        "Збережено ✅";

    updateStatistics();
}


saveSettingsButton.addEventListener(
    "click",
    saveSettings
);


// ================================
// STATISTICS
// ================================

async function updateStatistics() {

    if (!startTime) {
        return;
    }

    if (
        !cigarettesInput ||
        !packPriceInput
    ) {
        return;
    }

    const cigarettesPerDay =
        Number(cigarettesInput.value);

    const packPrice =
        Number(packPriceInput.value);


    if (
        cigarettesPerDay <= 0 ||
        packPrice <= 0
    ) {

        moneySavedElement.textContent =
            "0 ₴";

        cigarettesNotSmokedElement.textContent =
            "0";

        return;
    }


    // Скільки часу минуло
    const elapsed =
        Date.now() - startTime;


    // Дні
    const days =
        elapsed /
        (1000 * 60 * 60 * 24);


    // Ціна однієї сигарети
    const cigarettePrice =
        packPrice / 20;


    // Скільки сигарет приблизно не викурено
    const cigarettesNotSmoked =
        days * cigarettesPerDay;


    // Скільки грошей зекономлено
    const moneySaved =
        cigarettesNotSmoked *
        cigarettePrice;


    cigarettesNotSmokedElement.textContent =
        cigarettesNotSmoked.toFixed(1);


    moneySavedElement.textContent =
        `${moneySaved.toFixed(2)} ₴`;
}


// ================================
// NAVIGATION
// ================================

const navButtons =
    document.querySelectorAll(
        ".nav-button"
    );

const pages =
    document.querySelectorAll(
        ".page"
    );


navButtons.forEach(button => {

    button.addEventListener(
        "click",
        () => {

            const pageId =
                button.dataset.page;


            // Ховаємо всі сторінки
            pages.forEach(page => {

                page.classList.remove(
                    "active"
                );

            });


            // Показуємо потрібну
            const selectedPage =
                document.getElementById(
                    pageId
                );


            if (selectedPage) {

                selectedPage.classList.add(
                    "active"
                );
            }


            // Забираємо active
            // з усіх кнопок
            navButtons.forEach(btn => {

                btn.classList.remove(
                    "active"
                );

            });


            // Активуємо натиснуту
            button.classList.add(
                "active"
            );

        }
    );

});


// ================================
// START
// ================================

loadStartTime();
loadSettings();