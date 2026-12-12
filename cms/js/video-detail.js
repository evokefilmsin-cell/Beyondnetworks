function getDetailYouTubeId(value) {
    try {
        const url = new URL(value);
        const host = url.hostname.toLowerCase();
        const [type, pathId] = url.pathname.split("/").filter(Boolean);
        const id = host === "youtu.be" ? type :
            /(^|\.)youtube(?:-nocookie)?\.com$/.test(host) ?
                (["embed", "shorts", "live"].includes(type) ? pathId : url.searchParams.get("v")) :
                null;
        return /^[\w-]{11}$/.test(id || "") ? id : null;
    } catch {
        return null;
    }
}

async function loadMoreVideos(currentVideo) {
    const { data, error } = await supabaseClient.from("articles")
        .select("slug, title, category, featured_image, video_url, publish_date")
        .eq("status", "Published")
        .eq("is_video", true)
        .neq("slug", currentVideo.slug)
        .order("publish_date", { ascending: false })
        .limit(12);
    if (error || !data?.length) return;

    const videos = [
        ...data.filter(video => video.category === currentVideo.category),
        ...data.filter(video => video.category !== currentVideo.category)
    ].filter(video => getDetailYouTubeId(video.video_url)).slice(0, 4);
    if (!videos.length) return;

    const list = document.getElementById("moreVideos");
    for (const video of videos) {
        const link = document.createElement("a");
        link.href = `video.html?slug=${encodeURIComponent(video.slug)}`;
        const image = document.createElement("img");
        const thumbnail = `https://i.ytimg.com/vi/${getDetailYouTubeId(video.video_url)}/hqdefault.jpg`;
        image.src = video.featured_image || thumbnail;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => { image.src = thumbnail; }, { once: true });
        const title = document.createElement("h3");
        title.textContent = video.title;
        const media = document.createElement("div");
        media.className = "story-card-media";
        const play = document.createElement("span");
        play.className = "story-card-play";
        play.setAttribute("aria-hidden", "true");
        play.textContent = "▶";
        media.append(image, play);
        const copy = document.createElement("div");
        copy.className = "video-recommendation-copy";
        copy.append(title);
        const date = storyCardDate(video.publish_date);
        if (date) copy.append(date);
        link.append(media, copy);
        list.append(link);
    }
    list.closest("section").hidden = false;
}

async function loadVideoDetail() {
    const container = document.getElementById("videoContainer");
    const slug = new URLSearchParams(location.search).get("slug");
    if (!slug) {
        container.textContent = "Video not found.";
        return;
    }
    const { data, error } = await supabaseClient.from("articles")
        .select("slug, title, category, summary, video_url")
        .eq("slug", slug)
        .eq("is_video", true)
        .eq("status", "Published")
        .single();
    if (error || !data) {
        container.textContent = "Unable to load this video.";
        return;
    }

    document.title = `${data.title} | Beyond Networks`;
    const details = document.createElement("div");
    details.className = "single-video-content";
    const category = document.createElement("span");
    category.textContent = data.category;
    const title = document.createElement("h1");
    title.textContent = data.title;
    details.append(category, title);
    if (data.summary) {
        const summary = document.createElement("p");
        summary.textContent = data.summary;
        details.append(summary);
    }

    const player = document.createElement("div");
    const videoId = getDetailYouTubeId(data.video_url);
    if (videoId) {
        player.className = "youtube-player";
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube.com/embed/${videoId}`;
        iframe.title = data.title;
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        player.append(iframe);
    } else {
        player.textContent = "This video is currently unavailable.";
    }
    container.replaceChildren(details, player);
    await loadMoreVideos(data);
}

loadVideoDetail();
