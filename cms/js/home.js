document.addEventListener("DOMContentLoaded", () => {
    loadFeaturedStory();
    loadBreakingNews();
    loadRows();
    loadFeaturedCoverage();

    const top = document.getElementById("homeTop");
    const updateTop = () => { top.hidden = scrollY < Math.min(600, innerHeight); };
    window.addEventListener("scroll", updateTop, { passive: true });
    updateTop();
    top.onclick = () => {
        const header = document.querySelector(mobileViewport.matches ? ".mobile-header" : ".topbar");
        header.querySelector("button, a")?.focus({ preventScroll: true });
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
    const categories = ["Politics", "Business", "Technology", "Sports", "Entertainment"];
    const container = document.getElementById("channelsContainer");
    const rows = [
        ["Trending", "is_trending", "homeTrending"],
        ["Latest Videos", "is_video", "homeVideos", "videos.html"],
        ["Editor’s Picks", "is_featured", "homePicks"],
        ...categories.map(name => [name, "category", null, name.toLowerCase() + ".html"])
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
        const image = document.createElement("img");
        image.alt = "";
        image.loading = "lazy";
        const fallback = video ? `https://i.ytimg.com/vi/${video}/hqdefault.jpg` : "images/logo.png";
        image.src = story.featured_image || fallback;
        image.onerror = () => {
            image.onerror = null;
            image.src = fallback;
        };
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

async function loadFeaturedCoverage() {

    const container =
        document.getElementById(
            "featuredCoverage"
        );

    if (!container) {

        console.warn(
            "featuredCoverage container not found"
        );

        return;

    }


    /*
        Each card represents a section.

        We first look for articles marked
        is_featured = true.

        If there aren't enough featured
        articles, we fall back to the
        latest published articles.
    */

    const sections = [

        {
            name: "Beyond Politics",
            category: "Politics",
            link: "politics.html"
        },

        {
            name: "Beyond Entertainment",
            category: "Entertainment",
            link: "entertainment.html"
        },

        {
            name: "Beyond Talks",
            category: "Videos",
            link: "videos.html"
        },

        {
            name: "Beyond Sports",
            category: "Sports",
            link: "sports.html"
        }

    ];


    container.innerHTML = "";


    for (const section of sections) {

        let articles = [];


        // ==================================
        // FIRST: FEATURED ARTICLES
        // ==================================

        const { data: featuredData, error: featuredError } =
            await supabaseClient
                .from("articles")
                .select("*")
                .eq("status", "Published")
                .eq("category", section.category)
                .eq("is_featured", true)
                .order("publish_date", {
                    ascending: false
                })
                .limit(5);


        if (
            !featuredError &&
            featuredData &&
            featuredData.length > 0
        ) {

            articles = featuredData;

        }


        // ==================================
        // FALLBACK: LATEST ARTICLES
        // ==================================

        if (articles.length === 0) {

            const { data: latestData, error: latestError } =
                await supabaseClient
                    .from("articles")
                    .select("*")
                    .eq("status", "Published")
                    .eq("category", section.category)
                    .order("publish_date", {
                        ascending: false
                    })
                    .limit(5);


            if (
                !latestError &&
                latestData
            ) {

                articles = latestData;

            }

        }


        // ==================================
        // NO STORIES
        // ==================================

        if (!articles.length) {

            continue;

        }


        // ==================================
        // CREATE CARD
        // ==================================

        const card =
            document.createElement("a");

        card.className =
            "show-card";


        card.href =
            `${section.link}?slug=${articles[0].slug}`;


        container.appendChild(card);


        // ==================================
        // CARD CONTENT
        // ==================================

        let currentIndex = 0;


        function updateCard() {

    const article =
        articles[currentIndex];

    const image =
        article.featured_image ||
        "images/logo.png";


    // Fade out current story
    card.classList.add("coverage-changing");


    setTimeout(() => {

        card.innerHTML = `

            <img
                src="${image}"
                alt="${article.title || section.name}"
            >

            <div class="show-overlay">

                <span>
                    ${section.name}
                </span>

                <h3>
                    ${article.title || "Latest Story"}
                </h3>

            </div>

        `;

        card.href =
            `article.html?slug=${article.slug}`;


        // Fade in after new image loads
        const newImage =
            card.querySelector("img");

        if (newImage) {

            newImage.onload = () => {

                card.classList.remove(
                    "coverage-changing"
                );

            };

        } else {

            card.classList.remove(
                "coverage-changing"
            );

        }

    }, 500);

}


        updateCard();


        // ==================================
        // AUTOMATIC STORY CHANGE
        // ==================================

        if (articles.length > 1) {

            setInterval(() => {

                currentIndex =
                    (currentIndex + 1)
                    % articles.length;

                updateCard();

            }, 5000);

        }

    }

}
