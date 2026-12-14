const mobileViewport = matchMedia("(max-width: 767px)");

const mobileIcons = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    home: '<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
    latest: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8m-8 5h8"/>',
    watch: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>'
};

function mobileIcon(name) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
        stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${mobileIcons[name]}</svg>`;
}

function storyCardDate(value) {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return null;
    const time = document.createElement("time");
    time.className = "story-card-date";
    time.dateTime = date.toISOString();
    time.textContent = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    return time;
}

function mobileStoryLink(story, video = false) {
    const link = document.createElement("a");
    link.href = `${video ? "video" : "article"}.html?slug=${encodeURIComponent(story.slug)}`;
    link.textContent = story.title;
    return link;
}

const desktopHeader = document.querySelector(".topbar");
const currentPage = location.pathname.split("/").pop() || "index.html";
const onHome = currentPage === "index.html";
const onWatch = ["videos.html", "video.html"].includes(currentPage);
const mobileChrome = document.createElement("div");
mobileChrome.className = "mobile-only mobile-chrome";
mobileChrome.innerHTML = `
    <header class="mobile-header">
        <button type="button" data-panel="sections" aria-label="Open sections" aria-controls="mobilePanel" aria-haspopup="dialog">${mobileIcon("menu")}</button>
        <a class="mobile-brand" href="index.html"></a>
        <div class="mobile-header-actions">
            <button type="button" data-panel="search" aria-label="Search news" aria-controls="mobilePanel" aria-haspopup="dialog">${mobileIcon("search")}</button>
            <button type="button" data-theme-toggle aria-label="Light mode"></button>
        </div>
    </header>
    <nav class="mobile-categories" aria-label="News categories"></nav>
    <nav class="mobile-bottom" aria-label="Main navigation">
        <a href="index.html"${onHome ? ' aria-current="page"' : ""}>${mobileIcon("home")}Home</a>
        <a href="index.html#mobileLatest">${mobileIcon("latest")}Latest</a>
        <a href="videos.html"${onWatch ? ' aria-current="page"' : ""}>${mobileIcon("watch")}Watch</a>
        <button type="button" data-panel="sections" aria-controls="mobilePanel" aria-haspopup="dialog">${mobileIcon("menu")}Sections</button>
    </nav>
    <dialog class="mobile-panel" id="mobilePanel" aria-labelledby="mobilePanelTitle">
        <div class="mobile-panel-heading">
            <h2 id="mobilePanelTitle" tabindex="-1"></h2>
            <form method="dialog"><button aria-label="Close dialog">×</button></form>
        </div>
        <nav class="mobile-section-links" aria-label="All sections"></nav>
        <div class="mobile-search">
            <form role="search">
                <label for="mobileSearchInput">Search published stories and videos</label>
                <div><input id="mobileSearchInput" type="search" required maxlength="100"><button>Search</button></div>
            </form>
            <p class="mobile-search-status" role="status"></p>
            <ul class="mobile-search-results"></ul>
        </div>
    </dialog>`;

const logo = desktopHeader.querySelector(".logo img").cloneNode();
logo.alt = "Beyond Networks home";
mobileChrome.querySelector(".mobile-brand").append(logo);

const desktopNav = desktopHeader.querySelector("nav");
desktopNav.setAttribute("aria-label", "News categories");
const desktopBrand = document.createElement("a");
desktopBrand.className = "logo";
desktopBrand.href = "index.html";
desktopBrand.setAttribute("aria-label", "Beyond Networks home");
const existingBrand = desktopHeader.querySelector(".logo");
desktopBrand.append(existingBrand.querySelector("img"));
existingBrand.replaceWith(desktopBrand);

const desktopActions = document.createElement("div");
desktopActions.className = "desktop-header-actions";
const desktopSearch = document.createElement("button");
desktopSearch.id = "desktopSearch";
desktopSearch.type = "button";
desktopSearch.setAttribute("aria-haspopup", "dialog");
desktopSearch.setAttribute("aria-controls", "mobilePanel");
desktopSearch.innerHTML = `${mobileIcon("search")}<span>Search</span>`;
desktopActions.append(desktopSearch, desktopHeader.querySelector("#themeToggle"));
desktopHeader.append(desktopActions);
desktopHeader.classList.add("shared-header");

const sectionPage = onWatch ? "videos.html" : currentPage;
for (const link of desktopNav.querySelectorAll("a")) {
    if (link.getAttribute("href") === sectionPage) {
        link.setAttribute("aria-current", sectionPage === currentPage ? "page" : "location");
    }
    mobileChrome.querySelector(".mobile-categories").append(link.cloneNode(true));
    mobileChrome.querySelector(".mobile-section-links").append(link.cloneNode(true));
}

desktopHeader.before(mobileChrome);
document.body.classList.add("mobile-news-enabled");

const categories = mobileChrome.querySelector(".mobile-categories");
function updateCategoryEdges() {
    categories.classList.toggle("fade-left", categories.scrollLeft > 1);
    categories.classList.toggle("fade-right", categories.scrollWidth - categories.clientWidth - categories.scrollLeft > 1);
}
categories.addEventListener("scroll", updateCategoryEdges, { passive: true });
new ResizeObserver(updateCategoryEdges).observe(categories);

function positionActiveCategory() {
    const activeCategory = categories.querySelector("[aria-current]");
    if (mobileViewport.matches && activeCategory) {
        categories.scrollLeft = activeCategory.offsetLeft - 16;
    }
}

const mobilePanel = mobileChrome.querySelector("dialog");
const sections = mobilePanel.querySelector(".mobile-section-links");
const search = mobilePanel.querySelector(".mobile-search");
const searchInput = search.querySelector("input");
const searchStatus = search.querySelector(".mobile-search-status");
const searchResults = search.querySelector(".mobile-search-results");
let searchVersion = 0;

function openNewsPanel(searching) {
    const heading = mobilePanel.querySelector("h2");
    heading.textContent = searching ? "Search" : "Sections";
    mobilePanel.classList.toggle("mobile-sections-panel", !searching);
    sections.hidden = searching;
    search.hidden = !searching;
    mobilePanel.showModal();
    (searching ? searchInput : heading).focus();
}

for (const button of mobileChrome.querySelectorAll("[data-panel]")) {
    button.addEventListener("click", () => openNewsPanel(button.dataset.panel === "search"));
}
desktopSearch.addEventListener("click", () => openNewsPanel(true));

mobilePanel.addEventListener("close", () => {
    searchVersion++;
    searchStatus.textContent = "";
});

function updateMobileViewport() {
    if (mobilePanel.open) mobilePanel.close();
    const panelParent = mobileViewport.matches ? mobileChrome : desktopHeader;
    if (mobilePanel.parentElement !== panelParent) panelParent.append(mobilePanel);
    positionActiveCategory();
}

function highlightStorySection(category) {
    const page = `${category?.toLowerCase()}.html`;
    for (const navigation of [desktopNav, categories, sections]) {
        const link = [...navigation.querySelectorAll("a")].find(a => a.getAttribute("href") === page);
        if (link) link.setAttribute("aria-current", "location");
    }
    positionActiveCategory();
}

mobileViewport.addEventListener("change", updateMobileViewport);
updateMobileViewport();

const latest = mobileChrome.querySelector('a[href="index.html#mobileLatest"]');
const homeLink = mobileChrome.querySelector(".mobile-bottom a");
function updateLatestLink() {
    if (!onHome) return;
    const atLatest = location.hash === "#mobileLatest";
    if (atLatest) {
        latest.setAttribute("aria-current", "location");
        homeLink.removeAttribute("aria-current");
        if (mobileViewport.matches) document.getElementById("mobileLatestHeading").focus({ preventScroll: true });
    } else {
        latest.removeAttribute("aria-current");
        homeLink.setAttribute("aria-current", "page");
    }
}
addEventListener("hashchange", updateLatestLink);
updateLatestLink();

search.querySelector("form").addEventListener("submit", async event => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (!query) return;

    const version = ++searchVersion;
    searchResults.replaceChildren();
    searchStatus.textContent = "Searching…";

    try {
        const escaped = query.replace(/[\\%_*]/g, "\\$&");
        const { data, error } = await supabaseClient.from("articles")
            .select("title, slug, is_video")
            .eq("status", "Published")
            .ilike("title", `%${escaped}%`)
            .order("publish_date", { ascending: false })
            .limit(20);

        if (version !== searchVersion) return;
        if (error) throw error;

        for (const story of data) {
            const item = document.createElement("li");
            item.append(mobileStoryLink(story, story.is_video));
            searchResults.append(item);
        }
        searchStatus.textContent = data.length ? "" : "No matching stories.";
    } catch {
        if (version === searchVersion) searchStatus.textContent = "Search is temporarily unavailable.";
    }
});

function renderMobileHome(lead, stories, error, featuredStories = []) {
    if (!mobileViewport.matches) {
        mobileViewport.addEventListener("change", () => renderMobileHome(lead, stories, error, featuredStories), { once: true });
        return;
    }

    const leadContainer = document.getElementById("mobileLead");
    const feed = document.getElementById("mobileFeed");

    if (!lead) {
        leadContainer.textContent = error ? "The top story is temporarily unavailable." : "No stories have been published yet.";
        feed.closest("section").hidden = true;
        return;
    }

    function storyCard(story, featured) {
        const link = mobileStoryLink(story, story.is_video && !!getYouTubeId(story.video_url));
        link.className = featured ? "mobile-lead-card" : "mobile-feed-card";

        const image = homeImage(story, featured);

        const copy = document.createElement("div");
        const category = document.createElement("span");
        category.className = "mobile-story-category";
        category.textContent = story.category || "News";
        const headline = document.createElement(featured ? "h1" : "h3");
        headline.textContent = story.title;
        copy.append(category, headline);

        if (featured && story.summary) {
            const summary = document.createElement("p");
            summary.textContent = story.summary;
            copy.append(summary);
        }

        const time = document.createElement("small");
        time.textContent = homeStoryMeta(story);
        copy.append(time);
        link.replaceChildren(image, copy);
        return link;
    }

    setupHomeHero(leadContainer, featuredStories, mobileViewport, story => storyCard(story, true), true);
    const featured = new Set(featuredStories.map(story => story.slug));
    feed.replaceChildren(...stories.filter(story => !featured.has(story.slug)).slice(0, 8).map(story => storyCard(story, false)));
    feed.closest("section").hidden = !feed.childElementCount;
    if (location.hash === "#mobileLatest" && feed.childElementCount) {
        feed.closest("section").scrollIntoView();
    }
}

function renderMobileBreaking(stories, error) {
    window.renderBreakingTicker?.(
        document.getElementById("mobileBreaking"),
        document.getElementById("mobileBreakingControls"),
        stories,
        error
    );
}
