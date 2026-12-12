document.addEventListener("DOMContentLoaded", () => {
    const themeButton = document.getElementById("themeToggle");
    if (!themeButton) return;

    const mobile = matchMedia("(max-width: 767px)");
    let prefersLight = localStorage.getItem("theme") === "light";

    function applyTheme() {
        const mobileNews = mobile.matches && document.body.classList.contains("mobile-news-enabled");
        document.body.classList.toggle("light-mode", prefersLight && !mobileNews);
        themeButton.textContent = prefersLight ? "🌙" : "☀️";
    }

    applyTheme();
    mobile.addEventListener("change", applyTheme);

    themeButton.addEventListener("click", () => {
        prefersLight = !prefersLight;
        localStorage.setItem("theme", prefersLight ? "light" : "dark");
        applyTheme();
    });
});
