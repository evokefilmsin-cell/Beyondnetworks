document.addEventListener("DOMContentLoaded", () => {
    loadFeaturedStory();
    loadBreakingNews();
    loadRows();
    loadFeaturedCoverage();

    const top = document.getElementById("homeTop");
    function layoutChrome() {
        const mobile = mobileViewport.matches;
        if (mobile) document.querySelector(".mobile-header").append(top);
        else document.body.append(top);
        document.querySelectorAll(".footer details").forEach(group => group.open = !mobile);
        document.getElementById("footerLatest").href = mobile ? "#mobileLatest" : "#desktopUpdates";
    }
    layoutChrome();
    mobileViewport.addEventListener("change", layoutChrome);
    document.getElementById("footerLatest").addEventListener("click", () => {
        if (!mobileViewport.matches) document.querySelector('[data-feed="latest"]').click();
    });
    const updateTop = () => { top.hidden = scrollY < Math.min(600, innerHeight); };
    window.addEventListener("scroll", updateTop, { passive: true });
    updateTop();
    top.onclick = () => {
        const header = document.querySelector(mobileViewport.matches ? ".mobile-header" : ".topbar");
        header.querySelector("button, a")?.focus({ preventScroll: true });
        if (location.hash) {
            history.replaceState(null, "", location.pathname + location.search);
            updateLatestLink();
        }
        window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };
});

const homeFields = "slug,title,category,publish_date,featured_image,is_video,video_url";

function published(fields = homeFields) {
    return supabaseClient.from("articles").select(fields).eq("status", "Published")
        .order("publish_date", { ascending: false });
}

async function loadFeaturedStory() {
    const { data, error } = await published(homeFields + ",summary,content,is_featured").limit(18);
    const stories = data || [];
    const featured = stories.filter(story => story.is_featured);
    const others = stories.filter(story => !story.is_featured);
    const lead = [...featured, ...others].slice(0, 5);
    renderMobileHome(lead[0], stories, error, lead);

    // Keep both the sidebar and supporting cards stable as the lead rotates.
    const latest = stories.filter(story => !lead.includes(story));
    const cards = latest.slice(5, 10);
    desktopHomepage.featured(lead, cards, error);
    desktopHomepage.feed("latest", latest.filter(story => !cards.includes(story)), error);
}

function homeStoryMeta(story) {
    const minutes = Math.max(1, Math.floor((Date.now() - Date.parse(story.publish_date)) / 60000));
    const date = minutes < 60 ? minutes + "m ago" :
        minutes < 1440 ? Math.floor(minutes / 60) + "h ago" :
        minutes < 10080 ? Math.floor(minutes / 1440) + "d ago" :
        storyCardDate(story.publish_date)?.textContent;
    const words = (story.content || "").replace(/<[^>]*>/g, " ").match(/\S+/g)?.length;
    const duration = story.is_video && getYouTubeId(story.video_url) ? "Video" :
        words ? Math.ceil(words / 220) + " min read" : "";
    return [date, duration].filter(Boolean).join(" · ");
}

async function loadBreakingNews() {
    const { data, error } = await published("title,slug").eq("is_breaking", true);
    renderMobileBreaking(data, error);
    desktopHomepage.breaking(data, error);
}

async function loadRows() {
    const categories = ["World", "Politics", "Business", "Technology", "Sports", "Entertainment", "Health & Lifestyle"];
    const container = document.getElementById("channelsContainer");
    const rows = [
        ["Trending", "is_trending", "homeTrending"],
        ["Latest Videos", "is_video", "homeVideos", "videos.html"],
        ["Editor’s Picks", "is_featured", "homePicks"],
        ...categories.map(name => [name, "category", null, name === "Health & Lifestyle" ? "health-lifestyle.html" : name.toLowerCase() + ".html"])
    ];
    await Promise.all(rows.map(async ([name, field, id, url]) => {
        const section = id ? document.getElementById(id) : document.createElement("section");
        if (!id) container.append(section);
        const { data, error } = await published().eq(field, id ? true : name).limit(15);
        if (field === "is_trending") desktopHomepage.feed("trending", data, error);
        if (error) return console.warn(name, error.message);
        const items = field === "is_video" ? data.filter(item => getYouTubeId(item.video_url)) : data;
        // Give featured stories beyond the five hero slots first billing here.
        if (field === "is_featured" && items.length > 5) items.push(...items.splice(0, 5));
        if (items.length) renderRow(section, name, items, url);
    }));
}

function renderRow(section, name, stories, url) {
    const header = document.createElement("div");
    header.className = "row-heading";
    const heading = document.createElement("h2");
    heading.textContent = name;
    header.append(heading);
    if (url) {
        const all = document.createElement("a");
        all.href = url;
        all.textContent = "View all";
        all.setAttribute("aria-label", "View all " + name);
        header.append(all);
    }
    const track = document.createElement("div");
    track.className = "home-track";
    const buttons = [-1, 1].map(direction => {
        const button = document.createElement("button");
        button.textContent = direction < 0 ? "‹" : "›";
        button.setAttribute("aria-label", (direction < 0 ? "Previous " : "Next ") + name);
        button.onclick = () => track.scrollBy({ left: direction * (track.firstElementChild.offsetWidth + 16) });
        header.append(button);
        return button;
    });
    for (const story of stories) {
        const video = story.is_video && getYouTubeId(story.video_url);
        const link = mobileStoryLink(story, video);
        const media = document.createElement("div");
        const image = homeImage(story);
        media.append(image);
        if (video) {
            const play = document.createElement("span");
            play.className = "story-card-play";
            play.textContent = "▶";
            play.setAttribute("aria-label", "Watch video");
            media.append(play);
        }
        const title = document.createElement("h3");
        title.textContent = story.title;
        link.replaceChildren(media, title);
        const date = storyCardDate(story.publish_date);
        if (date) link.append(date);
        track.append(link);
    }
    section.replaceChildren(header, track);
    section.hidden = false;
    function updateButtons() {
        const max = track.scrollWidth - track.clientWidth;
        for (const button of buttons) button.hidden = max <= 1;
        buttons[0].disabled = track.scrollLeft <= 1;
        buttons[1].disabled = track.scrollLeft >= max - 1;
    }
    new ResizeObserver(updateButtons).observe(track);
    track.addEventListener("scroll", updateButtons, { passive: true });
}

function homeImage(story, priority = false) {
    const image = document.createElement("img");
    image.alt = "";
    image.loading = priority ? "eager" : "lazy";
    const video = story.is_video && getYouTubeId(story.video_url);
    const sources = [story.featured_image, video && `https://i.ytimg.com/vi/${video}/hqdefault.jpg`].filter(Boolean);
    function nextSource() {
        if (sources.length) image.src = sources.shift();
        else {
            image.onerror = null;
            image.classList.add("brand-fallback");
            image.src = "images/logo.png";
        }
    }
    image.onerror = nextSource;
    nextSource();
    return image;
}

async function loadFeaturedCoverage() {
    const container = document.getElementById("featuredCoverage");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const groups = await Promise.all(["Politics", "Entertainment", "Videos", "Sports"].map(async category => {
        const query = () => published().eq("category", category).limit(5);
        const { data } = await query().eq("is_featured", true);
        const stories = data?.length ? data : (await query()).data;
        if (!stories?.length) return null;
        const link = document.createElement("a");
        let index = 0;
        function display() {
            const story = stories[index];
            const video = story.is_video && getYouTubeId(story.video_url);
            link.href = (video ? "video" : "article") + ".html?slug=" + encodeURIComponent(story.slug);
            const label = document.createElement("span");
            label.textContent = "Beyond " + (category === "Videos" ? "Talks" : category);
            const title = document.createElement("h3");
            title.textContent = story.title;
            link.replaceChildren(homeImage(story), label, title);
        }
        display();
        if (stories.length > 1) {
            setInterval(() => {
                if (document.hidden || reduced.matches || link.matches(":hover, :focus")) return;
                const bounds = link.getBoundingClientRect();
                if (bounds.bottom < 0 || bounds.top > innerHeight || bounds.left >= innerWidth || bounds.right <= 0) return;
                index = (index + 1) % stories.length;
                display();
            }, 5000);
        }
        return link;
    }));
    container.replaceChildren(...groups.filter(Boolean));
    container.closest("section").hidden = !container.childElementCount;
}
