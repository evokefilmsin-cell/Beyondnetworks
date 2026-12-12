window.renderBreakingTicker = function (viewport, controls, stories, error) {
    if (!stories?.length) {
        viewport.textContent = error ? "Headlines temporarily unavailable" : "No breaking headlines";
        return;
    }

    function createTrack(duplicate = false) {
        const track = document.createElement("div");
        track.className = "breaking-track";
        if (duplicate) track.setAttribute("aria-hidden", "true");
        for (const story of stories) {
            const link = document.createElement("a");
            link.href = `article.html?slug=${encodeURIComponent(story.slug)}`;
            link.textContent = story.title;
            if (duplicate) link.tabIndex = -1;
            track.append(link);
        }
        return track;
    }

    const track = createTrack();
    viewport.replaceChildren(track);
    if (stories.length === 1) return;

    const duplicate = createTrack(true);
    viewport.append(duplicate);
    controls.hidden = false;

    const pause = controls.querySelector("[data-pause]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = matchMedia("(hover: hover)");
    const pixelsPerSecond = 28;
    let paused = false;
    let touchedAt = -Infinity;
    let previousTime;
    let position = 0;
    let frame;
    let visible = false;

    function updatePause() {
        pause.hidden = reduced.matches;
        duplicate.hidden = reduced.matches;
        pause.textContent = paused ? "▶" : "Ⅱ";
        pause.setAttribute("aria-label", paused ? "Play breaking headlines" : "Pause breaking headlines");
    }

    function animate(now) {
        const elapsed = previousTime === undefined ? 0 : Math.min(now - previousTime, 50);
        previousTime = now;
        if (!paused && !reduced.matches && !document.hidden &&
            !viewport.contains(document.activeElement) && !(canHover.matches && viewport.matches(":hover")) &&
            now - touchedAt > 2500 && track.offsetWidth > viewport.clientWidth) {
            position = (position + elapsed * pixelsPerSecond / 1000) % track.offsetWidth;
            viewport.scrollLeft = position;
        }
        frame = requestAnimationFrame(animate);
    }

    pause.addEventListener("click", () => {
        paused = !paused;
        updatePause();
    });

    viewport.addEventListener("scroll", () => {
        if (Math.abs(viewport.scrollLeft - position) > 1) position = viewport.scrollLeft;
    }, { passive: true });
    for (const event of ["pointerdown", "pointerup", "wheel", "focusin"]) {
        viewport.addEventListener(event, () => { touchedAt = performance.now(); }, { passive: true });
    }

    for (const button of controls.querySelectorAll("[data-step]")) {
        button.addEventListener("click", () => {
            const offsets = [...track.children].map(link => link.offsetLeft);
            const step = Number(button.dataset.step);
            const current = viewport.scrollLeft;
            const next = step > 0 ? offsets.find(offset => offset > current + 2) ?? offsets[0] :
                offsets.findLast(offset => offset < current - 2) ?? offsets.at(-1);
            touchedAt = performance.now();
            viewport.scrollLeft = next;
            position = viewport.scrollLeft;
        });
    }

    function updateAnimation() {
        cancelAnimationFrame(frame);
        previousTime = undefined;
        if (visible && !reduced.matches) frame = requestAnimationFrame(animate);
    }

    reduced.addEventListener("change", () => {
        updatePause();
        updateAnimation();
    });
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateAnimation();
    }).observe(viewport);
    updatePause();
};
