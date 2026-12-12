function publishedVideos() {
    return supabaseClient.from("articles")
        .select("slug, title, summary, category, featured_image, video_url, publish_date")
        .eq("status", "Published")
        .eq("is_video", true)
        .order("publish_date", { ascending: false });
}

function renderFeaturedVideo(container, video) {
    const card = document.createElement("article");
    card.className = "video-featured-card";
    const player = document.createElement("div");
    player.className = "featured-player";
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${getYouTubeId(video.video_url)}?rel=0`;
    iframe.title = video.title;
    iframe.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    player.append(iframe);

    const copy = document.createElement("div");
    copy.className = "video-content";
    const label = document.createElement("span");
    label.className = "video-category";
    label.textContent = video.category || "Video";
    const title = document.createElement("h1");
    title.textContent = video.title;
    copy.append(label, title);
    if (video.summary) {
        const summary = document.createElement("p");
        summary.textContent = video.summary;
        copy.append(summary);
    }
    card.append(player, copy);
    container.replaceChildren(card);
}

function videoLibraryCard(video) {
    const link = document.createElement("a");
    link.className = "video-card";
    link.href = `video.html?slug=${encodeURIComponent(video.slug)}`;
    const media = document.createElement("div");
    media.className = "video-card-image";
    const image = document.createElement("img");
    const thumbnail = `https://i.ytimg.com/vi/${getYouTubeId(video.video_url)}/hqdefault.jpg`;
    image.src = video.featured_image || thumbnail;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => { image.src = thumbnail; }, { once: true });
    const play = document.createElement("span");
    play.className = "story-card-play";
    play.setAttribute("aria-hidden", "true");
    play.textContent = "▶";
    media.append(image, play);

    const copy = document.createElement("div");
    copy.className = "video-card-content";
    const label = document.createElement("span");
    label.textContent = video.category || "Video";
    const title = document.createElement("h3");
    title.textContent = video.title;
    copy.append(label, title);
    const date = storyCardDate(video.publish_date);
    if (date) copy.append(date);
    link.append(media, copy);
    return link;
}

async function loadVideoLibrary() {
    const featured = document.getElementById("featuredVideo");
    const latest = document.getElementById("videosLatest");
    const { data, error } = await publishedVideos().limit(12);
    if (error) {
        featured.textContent = "Videos are temporarily unavailable.";
        latest.closest("section").hidden = true;
    } else {
        const videos = (data || []).filter(video => getYouTubeId(video.video_url));
        if (videos.length) {
            renderFeaturedVideo(featured, videos[0]);
            latest.replaceChildren(...videos.slice(1, 7).map(videoLibraryCard));
        } else {
            featured.textContent = "No videos have been published yet.";
        }
        latest.closest("section").hidden = videos.length < 2;
    }

    await Promise.all([...document.querySelectorAll("[data-video-category]")].map(async grid => {
        const { data, error } = await publishedVideos().eq("category", grid.dataset.videoCategory).limit(8);
        const videos = (data || []).filter(video => getYouTubeId(video.video_url));
        if (error || !videos.length) return;
        grid.replaceChildren(...videos.slice(0, 4).map(videoLibraryCard));
        grid.closest("section").hidden = false;
    }));
}

document.addEventListener("DOMContentLoaded", loadVideoLibrary);
