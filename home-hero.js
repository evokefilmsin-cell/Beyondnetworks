// Both layouts use the same clock for the progress line and story change.
function setupHomeHero(lead, stories, viewport, card, mobile = false) {
    const section = lead.parentElement;
    const controls = section.querySelector('[id$="LeadControls"]');
    const position = controls.querySelector('[id$="LeadPosition"]');
    const pause = controls.querySelector('[id$="LeadPause"]');
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const bar = document.createElement("span");
    bar.className = "lead-progress";
    section.append(bar);
    let index = 0;
    let paused = false;
    let visible = false;
    let hovering = false;
    let progress;
    let touch;

    function schedule() {
        progress?.cancel();
        const rotate = visible && viewport.matches && !document.hidden && !paused &&
            !reduced.matches && !hovering && !touch && !lead.contains(document.activeElement) &&
            !mobilePanel.open && stories.length > 1;
        pause.hidden = reduced.matches;
        lead.setAttribute("aria-live", rotate ? "off" : "polite");
        if (!rotate) return;
        progress = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 6000);
        progress.onfinish = () => show(1);
    }

    function show(step) {
        index = (index + step + stories.length) % stories.length;
        const old = lead.lastElementChild;
        const next = card(stories[index]);
        lead.replaceChildren(next);
        if (step && old && !reduced.matches) {
            old.inert = true;
            old.classList.add("outgoing-lead");
            lead.prepend(old);
            old.animate([{ opacity: 1 }, { opacity: 0 }], 400).onfinish = () => old.remove();
        }
        position.textContent = `${index + 1} / ${stories.length}`;
        schedule();
    }

    controls.hidden = stories.length < 2;
    show(0);
    if (controls.hidden) return;
    for (const button of controls.querySelectorAll("[data-step]")) {
        button.addEventListener("click", () => show(Number(button.dataset.step)));
    }
    pause.addEventListener("click", () => {
        paused = !paused;
        pause.textContent = paused ? "▶" : "Ⅱ";
        pause.setAttribute("aria-label", `${paused ? "Play" : "Pause"} ${mobile ? "mobile " : ""}lead stories`);
        schedule();
    });
    if (mobile) {
        lead.addEventListener("touchstart", event => {
            touch = event.touches.length === 1 ? event.touches[0] : null;
            schedule();
        }, { passive: true });
        lead.addEventListener("touchend", event => {
            if (!touch) return;
            const end = event.changedTouches[0];
            const dx = end.clientX - touch.clientX;
            const dy = end.clientY - touch.clientY;
            touch = null;
            if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
                if (event.cancelable) event.preventDefault();
                show(dx < 0 ? 1 : -1);
            } else schedule();
        });
        lead.addEventListener("touchcancel", () => { touch = null; schedule(); });
    } else {
        lead.addEventListener("mouseenter", () => { hovering = true; schedule(); });
        lead.addEventListener("mouseleave", () => { hovering = false; schedule(); });
    }
    lead.addEventListener("focusin", schedule);
    lead.addEventListener("focusout", () => queueMicrotask(schedule));
    mobilePanel.addEventListener("close", schedule);
    new MutationObserver(schedule).observe(mobilePanel, { attributes: true, attributeFilter: ["open"] });
    viewport.addEventListener("change", schedule);
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.4;
        schedule();
    }, { threshold: 0.4 }).observe(section);
}
