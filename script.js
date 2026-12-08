(() => {
    const KEY = "countdown-clock-v1";
    const THEME_KEY = "countdown-clock-theme";

    const $ = (id) => document.getElementById(id);

    let items = [];

    // Utility functions
    const pad = (number) => String(number).padStart(2, "0");

    const toInput = (date) => {
        const year = date.getFullYear();
        const month = pad(date.getMonth() + 1);
        const day = pad(date.getDate());
        const hours = pad(date.getHours());
        const minutes = pad(date.getMinutes());

        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const formatDate = (timestamp) =>
        new Date(timestamp).toLocaleString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });

    // Countdown calculation
    const split = (milliseconds) => {
        // Never allow countdown to become negative.
        const seconds = Math.max(
            0,
            Math.floor(milliseconds / 1000)
        );

        return {
            days: Math.floor(seconds / 86400),
            hours: Math.floor((seconds % 86400) / 3600),
            minutes: Math.floor((seconds % 3600) / 60),
            seconds: seconds % 60,
            total: seconds
        };
    };

    // Local storage
    const load = () => {
        try {
            const data = JSON.parse(localStorage.getItem(KEY));

            items = data?.items ?? [];
        } catch (error) {
            console.error("Unable to load countdowns:", error);
            items = [];
        }
    };

    const save = () => {
        try {
            localStorage.setItem(KEY, JSON.stringify({ items }));
        } catch (error) {
            console.error("Unable to save countdowns:", error);
        }
    };

    // Date presets
    const tomorrowAt = (hour) => {
        const date = new Date();

        date.setDate(date.getDate() + 1);
        date.setHours(hour, 0, 0, 0);

        return date;
    };

    const presets = [
        {
            name: "Tomorrow 8 AM",
            getDate: () => tomorrowAt(8)
        },
        {
            name: "Tonight 8 PM",
            getDate: () => {
                const date = new Date();

                date.setHours(20, 0, 0, 0);

                if (date <= new Date()) {
                    date.setDate(date.getDate() + 1);
                }

                return date;
            }
        },
        {
            name: "In 1 hour",
            getDate: () => new Date(Date.now() + 3600000)
        },
        {
            name: "Next Monday 9 AM",
            getDate: () => {
                const date = new Date();

                date.setDate(
                    date.getDate() + ((8 - date.getDay()) % 7 || 7)
                );

                date.setHours(9, 0, 0, 0);

                return date;
            }
        },
        {
            name: "New Year",
            getDate: () =>
                new Date(new Date().getFullYear() + 1, 0, 1)
        }
    ];

    // Create countdown
    const addItem = (label, timestamp) => {
        const item = {
            id: crypto.randomUUID?.() ??
                `${Date.now()}-${Math.random()}`,
            label,
            ts: timestamp,
            start: Date.now()
        };

        items.push(item);

        save();
        renderCards();
        tick();
    };

    // DOM helper
    const createElement = (tag, className = "", text = "") => {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text) element.textContent = text;

        return element;
    };

    // Render quick presets
    const renderChips = () => {
        const container = $("chips");

        presets.forEach(({ name, getDate }) => {
            const button = createElement("button", "chip", name);

            button.type = "button";

            button.addEventListener("click", () => {
                $("err").textContent = "";

                addItem(name, getDate().getTime());
            });

            container.appendChild(button);
        });
    };

    // Render countdown cards
    const renderCards = () => {
        const container = $("cards");

        container.innerHTML = "";

        if (!items.length) {
            container.appendChild(
                createElement(
                    "p",
                    "empty",
                    "No countdowns yet. Choose a date and time above."
                )
            );

            return;
        }

        const sortedItems = [...items].sort(
            (a, b) => a.ts - b.ts
        );

        sortedItems.forEach((item) => {
            const card = createElement("article", "card");

            card.dataset.id = item.id;

            const top = createElement("div", "top");
            const info = createElement("div");

            info.append(
                createElement("div", "nm", item.label || "Countdown"),
                createElement("div", "dt", formatDate(item.ts))
            );

            const removeButton = createElement("button", "x", "×");

            removeButton.type = "button";
            removeButton.title = "Remove";
            removeButton.setAttribute(
                "aria-label",
                `Remove ${item.label || "countdown"}`
            );

            removeButton.addEventListener("click", () => {
                items = items.filter(({ id }) => id !== item.id);

                save();
                renderCards();
            });

            top.append(info, removeButton);

            const units = createElement("div", "units");

            const timeUnits = [
                ["days", "Days"],
                ["hours", "Hours"],
                ["minutes", "Min"],
                ["seconds", "Sec"]
            ];

            timeUnits.forEach(([key, label]) => {
                const unit = createElement("div", "unit");
                const value = createElement("span", "v", "00");

                value.dataset.u = key;

                unit.append(
                    value,
                    createElement("span", "l", label)
                );

                units.appendChild(unit);
            });

            const bar = createElement("div", "bar");
            const progress = createElement("i");

            progress.dataset.p = "1";
            bar.appendChild(progress);

            const footer = createElement("div", "foot");

            const status = createElement("span");
            const percentage = createElement("span");

            status.dataset.s = "1";
            percentage.dataset.pc = "1";

            footer.append(status, percentage);

            card.append(top, units, bar, footer);

            container.appendChild(card);
        });
    };

    // Update countdown
    const tick = () => {
        const now = Date.now();
        const date = new Date(now);

        $("now").textContent =
            `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

        $("today").textContent = date.toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short"
        });

        document.querySelectorAll(".card").forEach((card) => {
            const item = items.find(
                ({ id }) => id === card.dataset.id
            );

            if (!item) return;

            const difference = item.ts - now;
            const isFinished = difference <= 0;

            const {
                days,
                hours,
                minutes,
                seconds,
                total
            } = split(difference);

            card.classList.toggle("done", isFinished);

            card.querySelector('[data-u="days"]').textContent = pad(days);
            card.querySelector('[data-u="hours"]').textContent = pad(hours);
            card.querySelector('[data-u="minutes"]').textContent = pad(minutes);
            card.querySelector('[data-u="seconds"]').textContent = pad(seconds);

            const duration = Math.max(1, item.ts - item.start);

            const progressPercentage = isFinished
                ? 100
                : Math.min(
                    100,
                    Math.max(0, ((now - item.start) / duration) * 100)
                );

            card.querySelector("[data-p]").style.width =
                `${progressPercentage}%`;

            card.querySelector("[data-pc]").textContent =
                `${progressPercentage.toFixed(1)}%`;

            card.querySelector("[data-s]").textContent = isFinished
                ? "Time is over"
                : `${Math.floor(total / 3600).toLocaleString()} h total`;
        });
    };

    // Form submission
    $("f").addEventListener("submit", (event) => {
        event.preventDefault();

        const value = $("when").value;
        const error = $("err");

        if (!value) {
            error.textContent = "Choose a date and time first.";
            return;
        }

        const timestamp = new Date(value).getTime();

        if (Number.isNaN(timestamp)) {
            error.textContent = "That date is not valid.";
            return;
        }

        if (timestamp <= Date.now()) {
            error.textContent =
                "That time has already passed. Pick a future time.";

            return;
        }

        error.textContent = "";

        addItem($("label").value.trim(), timestamp);

        $("label").value = "";
    });

    // Theme management
    const root = document.documentElement;

    const isDark = () => {
        const theme = root.getAttribute("data-theme");

        if (theme) return theme === "dark";

        return window.matchMedia(
            "(prefers-color-scheme: dark)"
        ).matches;
    };

    const syncThemeButton = () => {
        $("themeBtn").textContent = isDark()
            ? "Light mode"
            : "Dark mode";
    };

    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === "dark" || savedTheme === "light") {
        root.setAttribute("data-theme", savedTheme);
    }

    $("themeBtn").addEventListener("click", () => {
        const nextTheme = isDark() ? "light" : "dark";

        root.setAttribute("data-theme", nextTheme);

        localStorage.setItem(THEME_KEY, nextTheme);

        syncThemeButton();
    });

    // Initialize application
    const initialize = () => {
        load();

        if (!items.length) {
            items.push({
                id: "default",
                label: "Tomorrow 8 AM",
                ts: tomorrowAt(8).getTime(),
                start: Date.now()
            });

            save();
        }

        $("when").value = toInput(tomorrowAt(8));
        $("when").min = toInput(new Date());

        renderChips();
        renderCards();
        syncThemeButton();
        tick();

        setInterval(tick, 250);
    };

    initialize();

})();
