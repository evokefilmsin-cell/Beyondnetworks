(() => {
    const lead = document.getElementById("desktopLeadStory");
    const leadControls = document.getElementById("desktopLeadControls");
    const leadPosition = document.getElementById("desktopLeadPosition");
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

    let leadStories = [];
    let otherStories = [];
    let breakingStories = [];
    let leadIndex = 0;
    let breakingIndex = 0;
    let featuredReady = false;
    let breakingReady = false;
    let featuredError;
    let breakingError;
    let activeFeed = "latest";
    let expanded = false;
    const feeds = {};

    function storyLink(story, className) {
        const link = document.createElement("a");
        link.href = `article.html?slug=${encodeURIComponent(story.slug)}`;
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
        link.append(storyImage(story), storyCopy(story, "h3"));
        return link;
    }

    function renderLead() {
        const story = leadStories[leadIndex];
        leadControls.hidden = leadStories.length < 2;

        if (!story) {
            lead.textContent = featuredError ? "Top stories are temporarily unavailable." : "No stories have been published yet.";
            return;
        }

        const copy = storyCopy(story, "h1");
        copy.className = "desktop-lead-copy";
        if (story.summary) {
            const summary = document.createElement("p");
            summary.textContent = story.summary;
            copy.append(summary);
        }
        const read = storyLink(story, "desktop-read-story");
        read.textContent = "Read story →";
        read.setAttribute("aria-label", `Read story: ${story.title}`);
        copy.append(read);

        lead.replaceChildren(storyImage(story), copy);
        leadPosition.textContent = `${leadIndex + 1} / ${leadStories.length}`;
    }

    function renderBreaking() {
        const story = breakingStories[breakingIndex];
        breakingControls.hidden = breakingStories.length < 2;
        if (!story) {
            headline.textContent = breakingError ? "Headlines are temporarily unavailable." : "No breaking headlines.";
            return;
        }
        const link = storyLink(story);
        link.textContent = story.title;
        headline.replaceChildren(link);
    }

    function visibleStories() {
        const activeLead = leadStories[leadIndex];
        const nearby = [...leadStories, ...otherStories].filter(story => story.slug !== activeLead?.slug);
        return { supporting: nearby.slice(0, 2), top: nearby.slice(2, 5) };
    }

    function renderUpdates() {
        const feed = feeds[activeFeed];
        const visible = visibleStories();
        const featuredSlugs = new Set([
            leadStories[leadIndex]?.slug,
            ...visible.supporting.map(story => story.slug),
            ...visible.top.map(story => story.slug)
        ]);
        const stories = feed?.stories.filter(story => !featuredSlugs.has(story.slug)) || [];
        moreUpdates.hidden = stories.length <= 5;
        moreUpdates.textContent = expanded ? "Show fewer stories" : "Show more stories";
        moreUpdates.setAttribute("aria-expanded", String(expanded));

        if (!stories.length) {
            updates.textContent = !feed ? "Loading stories…" :
                feed.error ? "This feed is temporarily unavailable." : "No additional stories.";
            return;
        }

        const shown = expanded ? stories : stories.slice(0, 5);
        updates.replaceChildren(...shown.map(story => {
            const link = storyLink(story, "desktop-update-story");
            link.append(storyCopy(story, "h3"));
            return link;
        }));
    }

    function renderStories() {
        renderLead();
        const visible = visibleStories();
        supporting.replaceChildren(...visible.supporting.map(storyCard));
        top.replaceChildren(...visible.top.map(storyCard));
        moreStories.hidden = !visible.top.length;
        renderUpdates();
    }

    function bindSteps(controls, select) {
        for (const button of controls.querySelectorAll("[data-step]")) {
            button.addEventListener("click", () => select(Number(button.dataset.step)));
        }
    }

    bindSteps(leadControls, step => {
        leadIndex = (leadIndex + step + leadStories.length) % leadStories.length;
        renderStories();
    });
    bindSteps(breakingControls, step => {
        breakingIndex = (breakingIndex + step + breakingStories.length) % breakingStories.length;
        renderBreaking();
    });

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
    });

    window.desktopHomepage = {
        featured(featured, stories, error) {
            leadStories = featured;
            otherStories = stories.filter(story => !featured.some(item => item.slug === story.slug));
            featuredError = error;
            featuredReady = true;
            if (desktopViewport.matches) renderStories();
        },
        breaking(stories, error) {
            breakingStories = stories || [];
            breakingError = error;
            breakingReady = true;
            if (desktopViewport.matches) renderBreaking();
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
        if (breakingReady) renderBreaking();
    });
    document.body.classList.add("desktop-home-enabled");
})();
