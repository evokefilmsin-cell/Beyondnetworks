console.log("category.js loaded");

// ======================================
// CATEGORY
// ======================================

const category =
    document.title.split("|")[0].trim();

const categoryKey = category.replace(/[^a-zA-Z0-9]/g, "");


// ======================================
// PAGE INITIALIZATION
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    loadBreakingNews();

    if (document.body.classList.contains("compact-category")) {
        loadCompactCategory();
        return;
    }

    loadFeaturedStory().then(loadLatest);

    loadTopStories();

    loadOpinion();

    loadVideos();

    loadMostRead();

    loadEditorsPicks();

});


// ======================================
// BREAKING NEWS
// ======================================

async function loadBreakingNews(){

    const { data, error } = await supabaseClient

        .from("articles")

        .select("title,slug")

        .eq("status","Published")

        .eq("is_breaking",true)

        .order("publish_date",{ascending:false})

        .limit(10);


    if(error){

        console.error("Breaking News Error:", error);

        return;

    }


    const ticker =
        document.getElementById("breakingTicker");


    if(!ticker) return;


    ticker.innerHTML = "";


    data.forEach(article => {

        ticker.innerHTML += `

            <a href="article.html?slug=${article.slug}">

                🔴 ${article.title}

            </a>

        `;

    });

}


// ======================================
// FEATURED STORY
// ======================================

function categoryImage(story) {
    const image = document.createElement("img");
    image.src = story.featured_image || "images/logo.png";
    image.alt = "";
    image.addEventListener("error", () => { image.src = "images/logo.png"; }, { once: true });
    return image;
}

function categoryStoryLink(story) {
    const link = document.createElement("a");
    const page = story.is_video && story.video_url ? "video.html" : "article.html";
    link.href = `${page}?slug=${encodeURIComponent(story.slug)}`;
    return link;
}

async function loadFeaturedStory() {
    const container = document.getElementById("featured" + categoryKey);
    const { data, error } = await supabaseClient.from("articles")
        .select("slug, title, summary, category, featured_image, is_video, video_url, publish_date")
        .eq("status", "Published")
        .eq("category", category)
        .order("is_featured", { ascending: false, nullsFirst: false })
        .order("publish_date", { ascending: false })
        .limit(1)
        .maybeSingle();

    const copy = document.createElement("div");
    copy.className = "featured-content";
    const title = document.createElement("h1");
    if (!data || error) {
        title.textContent = category;
        const status = document.createElement("p");
        status.textContent = error ? "Featured story temporarily unavailable." : "No stories have been published in this category yet.";
        copy.append(title, status);
        container.replaceChildren(copy);
        return;
    }

    const label = document.createElement("span");
    label.textContent = category;
    title.textContent = data.title;
    copy.append(label, title);
    if (data.summary) {
        const summary = document.createElement("p");
        summary.textContent = data.summary;
        copy.append(summary);
    }
    const action = categoryStoryLink(data);
    action.textContent = data.is_video && data.video_url ? "Watch video →" : "Read story →";
    copy.append(action);
    container.replaceChildren(categoryImage(data), copy);
    return data.slug;
}

// ======================================
// TOP STORIES
// ======================================

async function loadTopStories(){

    const { data, error } = await supabaseClient

        .from("articles")

        .select("*")

        .eq("status","Published")

        .eq("category",category)

        .eq("is_trending",true)

        .order("publish_date",{ascending:false})

        .limit(6);


    if(error){

        console.error(
            "Top Stories Error:",
            error
        );

        return;

    }


    const container =
        document.getElementById("topStories");


    if(!container) return;


    container.innerHTML = "";


    if(!data || data.length === 0){

        container.innerHTML = `

            <p class="no-top-stories">

                No trending stories available.

            </p>

        `;

        return;

    }


    // ==================================
    // FIRST TWO — IMAGES
    // ==================================

    const imageStories =
        data.slice(0,2);


    let imagesHTML = `

        <div class="top-stories-images">

    `;


    imageStories.forEach(article => {

        imagesHTML += `

            <div class="top-story-image">

                <a href="article.html?slug=${article.slug}">

                    <img
                        src="${article.featured_image}"
                        alt="${article.title}"
                    >

                </a>

                <h4>

                    <a href="article.html?slug=${article.slug}">

                        ${article.title}

                    </a>

                </h4>

            </div>

        `;

    });


    imagesHTML += `

        </div>

    `;


    // ==================================
    // REMAINING FOUR — TEXT ONLY
    // ==================================

    const textStories =
        data.slice(2,6);


    let textHTML = `

        <div class="top-stories-text-grid">

    `;


    textStories.forEach(article => {

        textHTML += `

            <div class="top-story-text">

                <h4>

                    <a href="article.html?slug=${article.slug}">

                        ${article.title}

                    </a>

                </h4>

            </div>

        `;

    });


    textHTML += `

        </div>

    `;


    // ==================================
    // INSERT
    // ==================================

    container.innerHTML =
        imagesHTML + textHTML;

}


// ======================================
// REUSABLE SECTION LOADER
// ======================================

async function loadCompactCategory() {
    const featured = await loadFeaturedStory();
    const shown = featured ? [featured] : [];
    const sections = [
        ["latest", {}, 8],
        ["mostRead", { is_trending: true }, 4],
        ["opinion", { is_opinion: true }, 4],
        ["videos", { is_video: true }, 4],
        ["editor", { is_editor_pick: true }, 4]
    ];
    for (const [name, filters, limit] of sections) {
        shown.push(...await loadSection(name + categoryKey, filters, limit, shown, true));
    }
}

async function loadSection(targetId, filters = {}, limit = 4, excludeSlugs = [], compact = false) {
    const container = document.getElementById(targetId);
    let query = supabaseClient.from("articles")
        .select("slug, title, summary, category, featured_image, is_video, video_url, publish_date")
        .eq("status", "Published")
        .eq("category", category);

    for (const [key, value] of Object.entries(filters)) query = query.eq(key, value);
    for (const slug of excludeSlugs) query = query.neq("slug", slug);

    const { data, error } = await query.order("publish_date", { ascending: false }).limit(limit);
    const isLatest = targetId === "latest" + categoryKey;
    if (error || !data?.length) {
        if (!isLatest || (compact && !error)) container.closest("section").hidden = true;
        else container.textContent = error ? "Latest stories temporarily unavailable." : "No additional stories yet.";
        return [];
    }

    container.closest("section").hidden = false;
    container.dataset.storyCount = String(data.length);
    for (const story of data) {
        const link = categoryStoryLink(story);
        link.className = "category-card";
        const image = categoryImage(story);
        image.loading = "lazy";
        const media = document.createElement("div");
        media.className = "story-card-media";
        media.append(image);
        if (story.is_video && story.video_url) {
            const play = document.createElement("span");
            play.className = "story-card-play";
            play.setAttribute("aria-hidden", "true");
            play.textContent = "▶";
            media.append(play);
        }
        const content = document.createElement("div");
        content.className = "content";
        const label = document.createElement("span");
        label.textContent = story.category;
        const title = document.createElement("h3");
        title.textContent = story.title;
        content.append(label, title);
        if (story.summary) {
            const summary = document.createElement("p");
            summary.textContent = story.summary;
            content.append(summary);
        }
        const date = storyCardDate(story.publish_date);
        if (date) content.append(date);
        link.append(media, content);
        container.append(link);
    }
    return data.map(story => story.slug);
}

function loadLatest(featuredSlug) {
    return loadSection("latest" + categoryKey, {}, 8, featuredSlug ? [featuredSlug] : []);
}

// ======================================
// OPINION
// ======================================

function loadOpinion(){

    loadSection(

        "opinion" + categoryKey,

        {
            is_opinion:true
        },

        4

    );

}


// ======================================
// VIDEOS
// ======================================

function loadVideos(){

    loadSection(

        "videos" + categoryKey,

        {
            is_video:true
        },

        4

    );

}


// ======================================
// MOST READ
// ======================================

function loadMostRead(){

    loadSection(

        "mostRead" + categoryKey,

        {
            is_trending:true
        },

        4

    );

}


// ======================================
// EDITOR'S PICKS
// ======================================

function loadEditorsPicks(){

    loadSection(

        "editor" + categoryKey,

        {
            is_editor_pick:true
        },

        4

    );

}
