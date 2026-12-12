document.addEventListener("DOMContentLoaded", () => {
    const buttons = document.querySelectorAll("#themeToggle, [data-theme-toggle]");
    if (!buttons.length) return;

    const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
    const moon = '<path d="M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z"/>';
    let light = false;
    try {
        light = localStorage.getItem("theme") === "light";
    } catch {
        // Theme switching still works if browser storage is unavailable.
    }

    function applyTheme() {
        document.body.classList.toggle("light-mode", light);
        for (const button of buttons) {
            button.setAttribute("role", "switch");
            button.setAttribute("aria-label", "Light mode");
            button.setAttribute("aria-checked", String(light));
            button.title = light ? "Switch to dark mode" : "Switch to light mode";
            button.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" stroke-width="1.7"
                stroke-linecap="round" stroke-linejoin="round">${light ? sun : moon}</svg>
                <span class="theme-label" aria-hidden="true">${light ? "Light" : "Dark"}</span>`;
        }
    }

    for (const button of buttons) {
        button.addEventListener("click", () => {
            light = !light;
            applyTheme();
            try {
                localStorage.setItem("theme", light ? "light" : "dark");
            } catch {
                // Keep the change for this page.
            }
        });
    }

    addEventListener("storage", event => {
        if (event.key === "theme" || event.key === null) {
            light = event.newValue === "light";
            applyTheme();
        }
    });
    applyTheme();
});
