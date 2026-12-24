// Store theme switcher — four themes, cycled from the same fixed toggle as
// the homepage: Light → Dark → Minimal → Newspaper → Light.
// localStorage key stays 'theme' so the homepage (which knows light/dark)
// keeps working; it treats minimal/newspaper as light.
(function () {
    const THEMES = ["light", "dark", "minimal", "newspaper"];
    // The icon shows where a click takes you (the next theme).
    const NEXT_ICON = { light: "🌑", dark: "⬜", minimal: "🗞️", newspaper: "☀️" };
    const LABEL = { light: "Light", dark: "Dark", minimal: "Minimal", newspaper: "Newspaper" };

    const toggle = document.getElementById("theme-toggle");

    const current = () => {
        const t = localStorage.getItem("theme");
        return THEMES.includes(t) ? t : "light";
    };

    const apply = (theme) => {
        for (const el of [document.documentElement, document.body]) {
            el.classList.toggle("dark", theme === "dark");
            el.classList.toggle("theme-minimal", theme === "minimal");
            el.classList.toggle("theme-newspaper", theme === "newspaper");
        }
        const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
        toggle.textContent = NEXT_ICON[theme];
        toggle.title = `Theme: ${LABEL[theme]} — click for ${LABEL[next]}`;
        toggle.setAttribute("role", "button");
        toggle.setAttribute("aria-label", `Theme: ${LABEL[theme]}. Switch to ${LABEL[next]}`);
    };

    apply(current());
    window.toggleTheme = function () {
        const next = THEMES[(THEMES.indexOf(current()) + 1) % THEMES.length];
        localStorage.setItem("theme", next);
        apply(next);
    };
})();
