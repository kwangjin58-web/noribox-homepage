async function loadStories() {
  try {
    const response = await fetch("story/posts.json", { cache: "no-store" });
    if (!response.ok) throw new Error("매거진 정보 요청 실패");
    const posts = await response.json();
    const stories = posts
      .slice()
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 3);
    const storyBase = new URL("story/", document.baseURI);
    $("#stories-grid").innerHTML = stories
      .map((story) => {
        const url = story.url
          ? new URL(story.url, storyBase).href
          : new URL(
              "post.html?id=" + encodeURIComponent(story.id || ""),
              storyBase,
            ).href;
        const preview = story.images?.find((image) => image && image.src);
        const picture = preview
          ? '<img src="' +
            esc(new URL(preview.src, storyBase).href) +
            '" alt="' +
            esc(preview.alt || story.title) +
            '" loading="lazy">'
          : "";
        return (
          '<a class="story-card" href="' +
          esc(url) +
          '">' +
          picture +
          "<div><small>" +
          esc(String(story.date).replaceAll("-", ".")) +
          "</small><h3>" +
          esc(story.title) +
          "</h3><p>" +
          esc(story.summary) +
          "</p><span>이야기 읽기 ↗</span></div></a>"
        );
      })
      .join("");
  } catch {
    $("#stories-grid").innerHTML =
      '<p class="empty-state">이야기를 불러오지 못했습니다. <a href="story/" class="text-link">매거진 전체 보기</a></p>';
  }
}

$("#menu-toggle").addEventListener("click", () => {
  const open = $("#navigation").classList.toggle("open");
  $("#menu-toggle").setAttribute("aria-expanded", String(open));
});
document.querySelectorAll("#navigation a").forEach(link => link.addEventListener("click", () => {
  $("#navigation").classList.remove("open");
  $("#menu-toggle").setAttribute("aria-expanded", "false");
}));
loadStories();
