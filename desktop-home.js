(() => {
    const lead = document.getElementById("desktopLeadStory");
    const supporting = document.getElementById("desktopSupportingStories");
    const top = document.getElementById("desktopTopStories");
    const moreStories = document.getElementById("desktopMoreStories");
    const headline = document.getElementById("desktopBreakingStory");
    const breakingControls = document.getElementById("desktopBreakingControls");
    const updates = document.getElementById("desktopUpdates");
    const moreUpdates = document.getElementById("desktopMoreUpdates");
    const feedButtons = document.querySelectorAll(".desktop-update-switch button");
    const desktopViewport = matchMedia("(min-width: 768px)");
    const fallbackImage = document.querySelector(".topbar .logo img").src;

    let otherStories = [];
    let featuredReady = false;
    let activeFeed = "latest";
    let expanded = false;
    const feeds = {};

    function storyLink(story, className) {
        const link = document.createElement("a");
        link.href = `${story.is_video && getYouTubeId(story.video_url) ? "video" : "article"}.html?slug=${encodeURIComponent(story.slug)}`;
        if (className) link.className = className;
        return link;
    }

    function storyImage(story) {
        const image = document.createElement("img");
        image.src = story.featured_image || fallbackImage;
        image.alt = "";
        image.addEventListener("error", () => { image.src = fallbackImage; }, { once: true });
        return image;
    }

    function storyCopy(story, headingTag) {
        const copy = document.createElement("div");
        const category = document.createElement("span");
        category.className = "desktop-story-category";
        category.textContent = story.category || "News";
        const title = document.createElement(headingTag);
        title.textContent = story.title;
        copy.append(category, title);
        return copy;
    }

    function storyCard(story) {
        const link = storyLink(story, "desktop-story-card");
        const copy = storyCopy(story, "h3");
        const date = document.createElement("small");
        date.className = "story-card-date";
        date.textContent = homeStoryMeta(story);
        copy.append(date);
        link.append(storyImage(story), copy);
        return link;
    }

    function leadCard(story) {
        const slide = document.createElement("div");
        slide.className = "lead-slide";
        const copy = storyCopy(story, "h1");
        copy.className = "desktop-lead-copy";
        if (story.summary) {
            const summary = document.createElement("p");
            summary.textContent = story.summary;
            copy.append(summary);
        }
        const read = storyLink(story, "desktop-read-story");
        read.textContent = read.href.includes("/video.html?") ? "Watch video" : "Read story";
        read.setAttribute("aria-label", `${read.textContent}: ${story.title}`);
        copy.append(read);

        slide.append(storyImage(story), copy);
        return slide;
    }

    function renderUpdates() {
        const feed = feeds[activeFeed];
        const stories = feed?.stories || [];
        if (!expanded) updates.scrollTop = 0;
        moreUpdates.hidden = stories.length <= 5;
        moreUpdates.textContent = expanded ? "Show fewer stories" : "Show more stories";
        moreUpdates.setAttribute("aria-expanded", String(expanded));

        if (!stories.length) {
            updates.textContent = !feed ? "Loading stories…" :
                feed.error ? "This feed is temporarily unavailable." : "No additional stories.";
            return;
        }

        const shown = expanded ? stories : stories.slice(0, 5);
        updates.replaceChildren(...shown.map((story, index) => {
            const link = storyLink(story, "desktop-update-story");
            if (activeFeed === "trending") {
                const rank = document.createElement("b");
                rank.textContent = String(index + 1).padStart(2, "0");
                link.append(rank);
            }
            const copy = storyCopy(story, "h3");
            if (activeFeed === "latest") {
                const meta = document.createElement("small");
                meta.textContent = homeStoryMeta(story);
                copy.append(meta);
            }
            link.append(storyImage(story), copy);
            return link;
        }));
    }

    function renderStories() {
        supporting.replaceChildren(...otherStories.slice(0, 2).map(storyCard));
        top.replaceChildren(...otherStories.slice(2, 5).map(storyCard));
        moreStories.hidden = !top.childElementCount;
        renderUpdates();
    }

    for (const button of feedButtons) {
        button.addEventListener("click", () => {
            activeFeed = button.dataset.feed;
            expanded = false;
            for (const tab of feedButtons) tab.setAttribute("aria-pressed", String(tab === button));
            renderUpdates();
        });
    }
    moreUpdates.addEventListener("click", () => {
        expanded = !expanded;
        renderUpdates();
        if (expanded) updates.children[5]?.scrollIntoView({ block: "nearest" });
    });

    window.desktopHomepage = {
        featured(featured, stories, error) {
            if (featured.length) setupHomeHero(lead, featured, desktopViewport, leadCard);
            else lead.textContent = error ? "Top stories are temporarily unavailable." : "No stories have been published yet.";
            otherStories = stories;

            featuredReady = true;
            if (desktopViewport.matches) renderStories();

        },
        breaking(stories, error) {
            window.renderBreakingTicker?.(headline, breakingControls, stories, error);
        },
        feed(name, stories, error) {
            feeds[name] = { stories: stories || [], error };
            if (desktopViewport.matches && name === activeFeed) renderUpdates();
        }
    };

    desktopViewport.addEventListener("change", event => {

        if (!event.matches) return;
        if (featuredReady) renderStories();
        else renderUpdates();
    });
    document.body.classList.add("desktop-home-enabled");
})();
