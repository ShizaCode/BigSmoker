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
setInterval(() => {

    updateTimer();

    checkAchievements();

}, 1000);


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
// ACHIEVEMENTS
// ================================

let achievements = [];
let unlockedAchievements = new Set();


// Завантажуємо всі доступні ачівки
async function loadAchievements() {

    const { data, error } = await supabaseClient
        .from("achievements")
        .select("*")
        .order("requirement", {
            ascending: true
        });

    if (error) {

        console.error(
            "Помилка завантаження ачівок:",
            error
        );

        return;
    }

    achievements = data || [];

    console.log(
        "Ачівки завантажено:",
        achievements
    );
}


// Завантажуємо ачівки, які вже отримав користувач
async function loadUnlockedAchievements() {

    if (!telegramId) {
        return;
    }

    const { data, error } = await supabaseClient
        .from("user_achievements")
        .select("achievement_id")
        .eq(
            "telegram_id",
            telegramId
        );

    if (error) {

        console.error(
            "Помилка завантаження отриманих ачівок:",
            error
        );

        return;
    }

    unlockedAchievements =
        new Set(
            (data || []).map(
                item => item.achievement_id
            )
        );

    console.log(
        "Отримані ачівки:",
        unlockedAchievements
    );
}


// Перевіряємо ачівки
async function checkAchievements() {

    if (
        !telegramId ||
        !startTime ||
        achievements.length === 0
    ) {
        return;
    }


    const elapsed =
        Date.now() - startTime;


    const hoursWithoutSmoking =
        elapsed /
        (1000 * 60 * 60);


    for (const achievement of achievements) {

        // Вже отримана
        if (
            unlockedAchievements.has(
                achievement.id
            )
        ) {
            continue;
        }


        // Поки перевіряємо тільки час
        if (
            achievement.category === "time" &&
            hoursWithoutSmoking >=
                Number(
                    achievement.requirement
                )
        ) {

            const { error } =
                await supabaseClient
                    .from("user_achievements")
                    .insert({
                        telegram_id:
                            telegramId,

                        achievement_id:
                            achievement.id
                    });


            if (error) {

                // Якщо запис уже існує,
                // просто ігноруємо
                if (
                    error.code === "23505"
                ) {
                    unlockedAchievements.add(
                        achievement.id
                    );

                    renderAchievements();

                    continue;
                }


                console.error(
                    "Помилка відкриття ачівки:",
                    error
                );

                continue;
            }


            // Додаємо локально
            unlockedAchievements.add(
                achievement.id
            );


            console.log(
                "🏆 Нова ачівка:",
                achievement.title
            );


            // Показуємо повідомлення
            showAchievementNotification(
                achievement
            );
        }
    }
}


// Повідомлення про нову ачівку
function showAchievementNotification(
    achievement
) {

    console.log(
        `🏆 ${achievement.icon} ${achievement.title}`
    );
}

// ================================
// ACHIEVEMENTS UI
// ================================

const achievementCategories =
    document.getElementById(
        "achievementCategories"
    );

const achievementProgress =
    document.getElementById(
        "achievementProgress"
    );

const achievementProgressBar =
    document.getElementById(
        "achievementProgressBar"
    );


// Назви категорій
const achievementCategoryNames = {

    time: "⏱️ Час без сигарет",

    money: "💰 Економія",

    cigarettes: "🚬 Не викурено",

    special: "⭐ Особливі"
};


// Рендеримо всі ачівки
function renderAchievements() {

    if (!achievementCategories) {
        return;
    }


    achievementCategories.innerHTML = "";


    // ============================
    // ПРОГРЕС
    // ============================

    const total =
        achievements.length;

    const unlocked =
        unlockedAchievements.size;


    achievementProgress.textContent =
        `${unlocked} / ${total}`;


    const percentage =
        total > 0
            ? (unlocked / total) * 100
            : 0;


    achievementProgressBar.style.width =
        `${percentage}%`;


    // ============================
    // ГРУПУЄМО ПО КАТЕГОРІЯХ
    // ============================

    const categories = {};


    achievements.forEach(
        achievement => {

            const category =
                achievement.category;

            if (!categories[category]) {
                categories[category] = [];
            }

            categories[category].push(
                achievement
            );
        }
    );


    // ============================
    // РЕНДЕР КАТЕГОРІЙ
    // ============================

    Object.entries(categories)
        .forEach(
            ([category, categoryAchievements]) => {

                const categoryElement =
                    document.createElement(
                        "div"
                    );

                categoryElement.className =
                    "achievement-category";


                const title =
                    document.createElement(
                        "div"
                    );

                title.className =
                    "achievement-category-title";


                title.textContent =
                    achievementCategoryNames[
                        category
                    ] || "🏆 Інше";


                categoryElement.appendChild(
                    title
                );


                // ========================
                // АЧІВКИ
                // ========================

                categoryAchievements.forEach(
                    achievement => {

                        const unlocked =
                            unlockedAchievements.has(
                                achievement.id
                            );


                        const card =
                            document.createElement(
                                "div"
                            );


                        card.className =
                            `achievement-card ${
                                unlocked
                                    ? "unlocked"
                                    : "locked"
                            }`;


                        // Іконка
                        const icon =
                            document.createElement(
                                "div"
                            );

                        icon.className =
                            "achievement-icon";


                        icon.textContent =
                            achievement.icon;


                        // Інформація
                        const info =
                            document.createElement(
                                "div"
                            );

                        info.className =
                            "achievement-info";


                        const achievementTitle =
                            document.createElement(
                                "div"
                            );

                        achievementTitle.className =
                            "achievement-title";


                        achievementTitle.textContent =
                            achievement.title;


                        const description =
                            document.createElement(
                                "div"
                            );

                        description.className =
                            "achievement-description";


                        description.textContent =
                            achievement.description;


                        info.appendChild(
                            achievementTitle
                        );

                        info.appendChild(
                            description
                        );


                        // Статус
                        const status =
                            document.createElement(
                                "div"
                            );

                        status.className =
                            "achievement-status";


                        status.textContent =
                            unlocked
                                ? "✓"
                                : "🔒";


                        // Збираємо картку
                        card.appendChild(icon);

                        card.appendChild(info);

                        card.appendChild(status);


                        categoryElement.appendChild(
                            card
                        );
                    }
                );


                achievementCategories.appendChild(
                    categoryElement
                );
            }
        );
}


// ================================
// START
// ================================

loadStartTime();
loadSettings();

loadAchievements()
    .then(() => {

        return loadUnlockedAchievements();

    })
    .then(() => {

        renderAchievements();

        checkAchievements();

    });