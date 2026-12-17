// ======================================
// Beyond Networks
// article.js
// ======================================

console.log("article.js loaded");


// ======================================
// GET SLUG
// ======================================

const params =
    new URLSearchParams(
        window.location.search
    );

const slug =
    params.get("slug");

let currentArticleLoaded = false;
let nextRelatedArticle;
let nextLatestArticle;

function updateNextArticle() {
    const story = nextRelatedArticle || nextLatestArticle;
    if (!currentArticleLoaded || !story) return;
    const link = document.getElementById("nextArticleLink");
    link.href = `article.html?slug=${encodeURIComponent(story.slug)}`;
    document.getElementById("nextArticleTitle").textContent = story.title;
    const image = document.getElementById("nextArticleImage");
    const fallback = "images/logo.png";
    image.onerror = () => {
        image.onerror = null;
        image.src = fallback;
    };
    image.src = story.featured_image || fallback;
    link.closest("section").hidden = false;
}

function setupArticleSharing(story) {
    const address = new URL("article.html", location.href);
    address.searchParams.set("slug", story.slug || slug);
    const url = address.href;
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(story.title || "");
    const shareUrls = {
        shareFacebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        shareX: `https://x.com/intent/post?url=${encodedUrl}&text=${encodedTitle}`,
        shareWhatsapp: `https://wa.me/?text=${encodeURIComponent([story.title, url].filter(Boolean).join("\n"))}`,
        shareTelegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`
    };

    for (const [id, href] of Object.entries(shareUrls)) {
        document.getElementById(id).href = href;
    }

    const status = document.getElementById("articleShareStatus");
    document.getElementById("copyLink").addEventListener("click", async () => {
        status.textContent = "";
        try {
            await navigator.clipboard.writeText(url);
            status.textContent = "Link copied";
        } catch {
            status.textContent = "Copy the article link from your browser’s address bar.";
        }
    });
    document.getElementById("articleShare").hidden = false;
}

function loadArticleAd() {
    const placement = document.getElementById("articleAd");
    const { adClient, adSlot } = placement.dataset;
    if (!/^ca-pub-\d{16}$/.test(adClient) || !/^\d+$/.test(adSlot)) return;

    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`;
    script.addEventListener("load", () => {
        const ad = document.createElement("ins");
        ad.className = "adsbygoogle";
        ad.dataset.adClient = adClient;
        ad.dataset.adSlot = adSlot;
        ad.dataset.adFormat = "auto";
        ad.dataset.fullWidthResponsive = "true";
        placement.replaceChildren(ad);
        placement.hidden = false;
        (window.adsbygoogle ??= []).push({});
    }, { once: true });
    document.head.append(script);
}

function enableNextArticleSwipe() {
    const link = document.getElementById("nextArticleLink");
    const section = link.closest("section");
    const mobile = matchMedia("(max-width: 767px)");
    let start;

    document.addEventListener("touchstart", event => {
        start = undefined;
        if (!mobile.matches || section.hidden || event.touches.length !== 1 || document.querySelector("dialog[open]")) return;
        if (section.getBoundingClientRect().bottom > window.innerHeight + 2) return;
        const scroller = document.scrollingElement;
        if (scroller.scrollHeight - window.scrollY - window.innerHeight > 4) return;
        const touch = event.touches[0];
        start = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });

    document.addEventListener("touchcancel", () => { start = undefined; }, { passive: true });
    document.addEventListener("touchend", event => {
        if (!start || event.touches.length || !mobile.matches) return;
        const touch = event.changedTouches[0];
        const vertical = start.y - touch.clientY;
        const horizontal = Math.abs(start.x - touch.clientX);
        start = undefined;
        if (vertical >= 64 && vertical > horizontal * 1.5 && link.href) location.assign(link.href);
    }, { passive: true });
}


// ======================================
// PAGE LOAD
// ======================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        loadArticle();

        loadBreakingNews();

        loadTrendingSidebar();

        loadLatestSidebar();

        enableNextArticleSwipe();

    }
);


// ======================================
// ARTICLE
// ======================================

async function loadArticle() {

    if (!slug) {

        console.error(
            "No article slug found in URL."
        );

        return;

    }


    const {
        data,
        error
    } = await supabaseClient

        .from("articles")

        .select("*")

        .eq("slug", slug)
        .eq("status", "Published")

        .single();


    if (error) {

        console.error(
            "Article loading error:",
            error
        );

        return;

    }


    if (!data) {

        console.error(
            "Article not found."
        );

        return;

    }


    // ==================================
    // SEO / SOCIAL METADATA
    // ==================================

    updateSEOMetadata(data);


    // ==================================
    // CATEGORY
    // ==================================

    const articleCategory =
        document.getElementById(
            "articleCategory"
        );


    if (articleCategory) {

        articleCategory.textContent =
            data.category || "News";

    }


    // ==================================
    // TITLE
    // ==================================

    const articleTitle =
        document.getElementById(
            "articleTitle"
        );


    if (articleTitle) {

        articleTitle.textContent =
            data.title || "";

    }


    // ==================================
    // AUTHOR
    // ==================================

    const articleAuthor =
        document.getElementById(
            "articleAuthor"
        );


    if (articleAuthor) {

        articleAuthor.textContent =
            data.author ||
            "Beyond News Digital";

    }


    // ==================================
    // PUBLISHED DATE
    // ==================================

    const articleDate =
        document.getElementById(
            "articleDate"
        );


    if (
        articleDate &&
        data.publish_date
    ) {

        articleDate.textContent =
            new Date(
                data.publish_date
            ).toLocaleString(
                "en-IN",
                {
                    timeZone:
                        "Asia/Kolkata",

                    day:
                        "2-digit",

                    month:
                        "2-digit",

                    year:
                        "numeric",

                    hour:
                        "2-digit",

                    minute:
                        "2-digit",

                    hour12:
                        true
                }
            );

    }


    // ==================================
    // UPDATED DATE
    // ==================================

    const articleUpdated =
        document.getElementById(
            "articleUpdated"
        );


    if (
        articleUpdated &&
        data.updated_at &&
        new Date(data.updated_at).getTime() !== new Date(data.publish_date).getTime()
    ) {

        articleUpdated.hidden = false;
        articleUpdated.textContent =
            "Last Updated: " +
            new Date(
                data.updated_at
            ).toLocaleString(
                "en-IN",
                {
                    timeZone:
                        "Asia/Kolkata",

                    day:
                        "2-digit",

                    month:
                        "2-digit",

                    year:
                        "numeric",

                    hour:
                        "2-digit",

                    minute:
                        "2-digit",

                    hour12:
                        true
                }
            );

    }


    // ==================================
    // FEATURED IMAGE
    // ==================================

    const image =
        document.getElementById(
            "articleImage"
        );


    if (image && data.featured_image) {
        const cover = image.closest("figure");
        const caption = document.getElementById("imageCaption");
        if (data.image_caption && caption) {
            caption.textContent = data.image_caption;
            caption.hidden = false;
        }
        image.addEventListener("error", () => { cover.hidden = true; }, { once: true });
        image.alt = data.image_alt || "";
        image.src = data.featured_image;
        cover.hidden = false;
    }

    // ==================================
    // ARTICLE CONTENT
    // ==================================

    const articleContent =
        document.getElementById(
            "articleContent"
        );


    if (articleContent) {

        articleContent.innerHTML =
            data.content || "";

    }


    // ==================================
    // READ TIME
    // ==================================

    calculateReadTime(
        data.content || ""
    );


    // ==================================
    // RELATED STORIES
    // ==================================

    setupArticleSharing(data);
    highlightStorySection(data.category);
    loadArticleAd();
    currentArticleLoaded = true;
    updateNextArticle();
    loadRelatedStories(
        data.category,
        data.id
    );

}


// ======================================
// SEO / SOCIAL METADATA
// ======================================

function updateSEOMetadata(data) {

    // ----------------------------------
    // SEO TITLE
    // ----------------------------------

    const seoTitle =
        (
            data.seo_title ||
            data.title ||
            "Beyond Networks"
        ).trim();


    // ----------------------------------
    // META DESCRIPTION
    // ----------------------------------

    const metaDescription =
        (
            data.meta_description ||
            data.summary ||
            ""
        ).trim();


    // ----------------------------------
    // SOCIAL TITLE
    // ----------------------------------

    const socialTitle =
        (
            data.social_title ||
            seoTitle
        ).trim();


    // ----------------------------------
    // SOCIAL DESCRIPTION
    // ----------------------------------

    const socialDescription =
        (
            data.social_description ||
            metaDescription
        ).trim();


    // ----------------------------------
    // ARTICLE URL
    // ----------------------------------

    const articleUrl =
        window.location.href;


    // ----------------------------------
    // CANONICAL URL
    // ----------------------------------

    const canonicalUrl =
        (
            data.canonical_url ||
            articleUrl
        ).trim();


    // ----------------------------------
    // SOCIAL IMAGE
    // ----------------------------------

    const socialImage =
        (
            data.featured_image ||
            ""
        ).trim();


    // ==================================
    // PAGE TITLE
    // ==================================

    document.title =
        seoTitle +
        " | Beyond Networks";


    // Existing hidden/page title element
    const pageTitle =
        document.getElementById(
            "pageTitle"
        );


    if (pageTitle) {

        pageTitle.textContent =
            document.title;

    }


    // ==================================
    // META DESCRIPTION
    // ==================================

    setMetaTag(
        "name",
        "description",
        metaDescription
    );


    // ==================================
    // CANONICAL
    // ==================================

    setCanonicalUrl(
        canonicalUrl
    );


    // ==================================
    // OPEN GRAPH
    // ==================================

    setMetaTag(
        "property",
        "og:type",
        "article"
    );


    setMetaTag(
        "property",
        "og:title",
        socialTitle
    );


    setMetaTag(
        "property",
        "og:description",
        socialDescription
    );


    setMetaTag(
        "property",
        "og:url",
        canonicalUrl
    );


    if (socialImage) {

        setMetaTag(
            "property",
            "og:image",
            socialImage
        );

    }


    setMetaTag(
        "property",
        "og:site_name",
        "Beyond Networks"
    );


    // ==================================
    // ARTICLE OG INFORMATION
    // ==================================

    if (data.author) {

        setMetaTag(
            "property",
            "article:author",
            data.author
        );

    }


    if (data.category) {

        setMetaTag(
            "property",
            "article:section",
            data.category
        );

    }


    if (data.publish_date) {

        setMetaTag(
            "property",
            "article:published_time",
            data.publish_date
        );

    }


    if (data.updated_at) {

        setMetaTag(
            "property",
            "article:modified_time",
            data.updated_at
        );

    }


    // ==================================
    // X / TWITTER
    // ==================================

    setMetaTag(
        "name",
        "twitter:card",
        "summary_large_image"
    );


    setMetaTag(
        "name",
        "twitter:title",
        socialTitle
    );


    setMetaTag(
        "name",
        "twitter:description",
        socialDescription
    );


    if (socialImage) {

        setMetaTag(
            "name",
            "twitter:image",
            socialImage
        );

    }


    console.log(
        "SEO metadata updated:",
        {
            seoTitle,
            metaDescription,
            socialTitle,
            socialDescription,
            canonicalUrl,
            socialImage
        }
    );

}


// ======================================
// SET META TAG
// ======================================

function setMetaTag(
    attribute,
    attributeValue,
    content
) {

    if (!content) {
        return;
    }


    let tag =
        document.head.querySelector(
            `meta[${attribute}="${attributeValue}"]`
        );


    if (!tag) {

        tag =
            document.createElement(
                "meta"
            );

        tag.setAttribute(
            attribute,
            attributeValue
        );

        document.head.appendChild(
            tag
        );

    }


    tag.setAttribute(
        "content",
        content
    );

}


// ======================================
// SET CANONICAL URL
// ======================================

function setCanonicalUrl(url) {

    if (!url) {
        return;
    }


    let canonical =
        document.head.querySelector(
            'link[rel="canonical"]'
        );


    if (!canonical) {

        canonical =
            document.createElement(
                "link"
            );

        canonical.setAttribute(
            "rel",
            "canonical"
        );

        document.head.appendChild(
            canonical
        );

    }


    canonical.setAttribute(
        "href",
        url
    );

}


// ======================================
// READ TIME
// ======================================

function calculateReadTime(content) {

    const text =
        content
            .replace(
                /<[^>]*>?/gm,
                ""
            )
            .trim();


    const words =
        text
            ? text.split(/\s+/).length
            : 0;


    const minutes =
        Math.max(
            1,
            Math.ceil(
                words / 220
            )
        );


    const articleReadTime =
        document.getElementById(
            "articleReadTime"
        );


    if (articleReadTime) {

        articleReadTime.textContent =
            minutes +
            " min read";

    }

}


// ======================================
// BREAKING NEWS
// ======================================

async function loadBreakingNews() {

    const {
        data,
        error
    } = await supabaseClient

        .from("articles")

        .select(
            "title,slug"
        )

        .eq(
            "status",
            "Published"
        )

        .eq(
            "is_breaking",
            true
        )

        .order(
            "publish_date",
            {
                ascending: false
            }
        );


    if (error) {

        console.error(
            "Breaking news error:",
            error
        );

        return;

    }


    const ticker =
        document.getElementById(
            "breakingTicker"
        );


    if (!ticker) {
        return;
    }


    ticker.innerHTML =
        "";


    data.forEach(
        article => {

            ticker.innerHTML += `

                <a href="article.html?slug=${encodeURIComponent(article.slug)}">
                    🔴 ${article.title}
                </a>

            `;

        }
    );

}


// ======================================
// TRENDING SIDEBAR
// ======================================

async function loadTrendingSidebar() {

    const {
        data,
        error
    } = await supabaseClient

        .from("articles")

        .select("*")

        .eq(
            "status",
            "Published"
        )

        .eq(
            "is_trending",
            true
        )

        .order(
            "publish_date",
            {
                ascending: false
            }
        );


    if (error) {

        console.error(
            "Trending news error:",
            error
        );

        return;

    }


    const sidebar =
        document.getElementById(
            "trendingNewsArticle"
        );


    if (!sidebar) {
        return;
    }


    const cards = data.map(article => {
        const link = document.createElement("a");
        link.className = "mini-news";
        link.href = "article.html?slug=" + encodeURIComponent(article.slug);

        const image = document.createElement("img");
        image.src = article.featured_image || "images/logo.png";
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => {
            image.src = "images/logo.png";
        }, { once: true });

        const content = document.createElement("div");
        content.className = "mini-content";
        const category = document.createElement("span");
        category.className = "mini-category";
        category.textContent = article.category || "News";
        const heading = document.createElement("h4");
        heading.className = "mini-title";
        heading.textContent = article.title || "";
        content.append(category, heading);

        const copy = document.createElement("div");
        copy.append(content);
        link.append(image, copy);
        return link;
    });

    sidebar.replaceChildren(...cards);

}


// ======================================
// LATEST SIDEBAR
// ======================================

async function loadLatestSidebar() {
    const row = document.getElementById("latestNewsArticle");
    const { data, error } = await supabaseClient.from("articles")
        .select("slug, title, category, featured_image, is_video, publish_date")
        .eq("status", "Published")
        .order("publish_date", { ascending: false })
        .limit(8);

    if (error || !data?.length) {
        row.textContent = error ? "Latest stories temporarily unavailable." : "No latest stories.";
        return;
    }

    nextLatestArticle = data.find(story => story.slug && story.slug !== slug && !story.is_video);
    updateNextArticle();

    const cards = data.map(story => {
        const link = document.createElement("a");
        link.href = `article.html?slug=${encodeURIComponent(story.slug)}`;
        const image = document.createElement("img");
        const fallback = "images/logo.png";
        image.src = story.featured_image || fallback;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => { image.src = fallback; }, { once: true });

        const copy = document.createElement("div");
        const category = document.createElement("span");
        category.textContent = story.category || "News";
        const title = document.createElement("h3");
        title.textContent = story.title;
        copy.append(category, title);
        const date = storyCardDate(story.publish_date);
        if (date) copy.append(date);
        link.append(image, copy);
        return link;
    });
    row.replaceChildren(...cards);

    const pause = document.getElementById("latestNewsPause");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const hover = matchMedia("(hover: hover)");
    const delay = 5000;
    let paused = false;
    let lastInteraction = -Infinity;
    let timer;

    function advance() {
        if (document.hidden || row.contains(document.activeElement) ||
            (hover.matches && row.matches(":hover")) || performance.now() - lastInteraction < delay) return;
        const max = row.scrollWidth - row.clientWidth;
        if (row.scrollLeft >= max - 2) {
            row.scrollTo({ left: 0 });
            return;
        }
        const next = cards.find(card => card.offsetLeft > row.scrollLeft + 2);
        row.scrollTo({ left: next?.offsetLeft ?? max, behavior: "smooth" });
    }

    let visible = false;
    function updateTimer() {
        clearInterval(timer);
        pause.hidden = reduce.matches || row.scrollWidth <= row.clientWidth;
        if (!pause.hidden && !paused && visible) timer = setInterval(advance, delay);
    }
    pause.addEventListener("click", () => {
        paused = !paused;
        pause.textContent = paused ? "Play" : "Pause";
        updateTimer();
    });
    for (const event of ["pointerdown", "pointerup", "wheel"]) {
        row.addEventListener(event, () => { lastInteraction = performance.now(); }, { passive: true });
    }
    reduce.addEventListener("change", updateTimer);
    new ResizeObserver(updateTimer).observe(row);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateTimer();
    }, { threshold: 0.25 }).observe(row);
    updateTimer();
}

// ======================================
// RELATED STORIES
// ======================================

async function loadRelatedStories(
    category,
    id
) {

    if (!category || !id) {
        return;
    }


    const {
        data,
        error
    } = await supabaseClient

        .from("articles")

        .select("*")

        .eq(
            "status",
            "Published"
        )

        .eq(
            "category",
            category
        )

        .neq(
            "id",
            id
        )

        .order(
            "publish_date",
            {
                ascending: false
            }
        )

        .limit(8);


    if (error) {

        console.error(
            "Related stories error:",
            error
        );

        return;

    }


    const related =
        document.getElementById(
            "relatedStories"
        );


    if (!related) {
        return;
    }


    nextRelatedArticle = data?.find(story => story.slug && story.slug !== slug && !story.is_video);
    updateNextArticle();
    related.closest("section").hidden = !data?.length;
    related.innerHTML =
        "";


    data.forEach(
        article => {

            related.innerHTML += `

                <article class="card">

                    <img
                        src="${article.featured_image || ""}"
                        alt="${article.title || ""}"
                    >

                    <div class="content">

                        <span>
                            ${article.category || "News"}
                        </span>

                        <h3>

                            <a
                                href="article.html?slug=${encodeURIComponent(article.slug)}"
                            >
                                ${article.title || ""}
                            </a>

                        </h3>

                        <p>
                            ${article.summary || ""}
                        </p>
                        ${storyCardDate(article.publish_date)?.outerHTML || ""}

                    </div>

                </article>

            `;

        }
    );

}
