function getYouTubeId(value) {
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
