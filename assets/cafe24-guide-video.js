(() => {
  const guidePage = /\/board\/(?:free|product)\/read\.html$/.test(location.pathname)
    ? new URLSearchParams(location.search).get('board_no') === '1'
    : /^\/article\/[^/]+\/1\/\d+\/?$/.test(location.pathname);
  if (!guidePage || !['noribox.kr', 'www.noribox.kr'].includes(location.hostname)) return;

  function renderPlayers() {
    // Published guide posts are maintained through Cafe24 administration.
    // Hide only the stray guest-post password field and its deletion prompt.
    for (const help of document.querySelectorAll('#BoardDelForm .ec-base-table.typeWrite .ec-base-help.txtInfo')) {
      const passwordRow = help.parentElement;
      if (passwordRow?.querySelector('input#password[type="password"]')) {
        passwordRow.style.display = 'none';
      } else {
        help.style.boxSizing = 'border-box';
      }
    }
    for (const link of document.querySelectorAll('article a[data-noribox-video]')) {
      const article = link.closest('article');
      const original = [...article.querySelectorAll('a[href^="https://noribox.org/story/"]')]
        .some(anchor => anchor.textContent.trim() === '노리박스 매거진 원문');
      const id = link.dataset.noriboxVideo;
      const videoUrl = new URL(link.href);
      if (!original || !/^[A-Za-z0-9_-]{11}$/.test(id) || videoUrl.origin !== 'https://www.youtube.com' ||
          videoUrl.pathname !== '/watch' || videoUrl.searchParams.get('v') !== id) continue;
      if (article.querySelector(`iframe[src$="/embed/${id}"]`)) continue;
      const ucc = Object.values(window.CAFE24?.FRONT_JS_ARTICLES || {});
      if (ucc.some(item => typeof item.ucc_url === 'string' && item.ucc_url.includes(`/embed/${id}`))) continue;

      const container = document.createElement('div');
      container.style.cssText = 'aspect-ratio:16/9;max-width:100%;margin:1.5rem 0';
      const player = document.createElement('iframe');
      player.src = `https://www.youtube-nocookie.com/embed/${id}`;
      player.title = link.textContent.trim() || 'YouTube 플레이 영상';
      player.loading = 'lazy';
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      player.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      player.allowFullscreen = true;
      player.style.cssText = 'display:block;width:100%;height:100%;border:0';
      container.append(player);
      (link.closest('p') || link).before(container);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderPlayers, { once: true });
  else renderPlayers();
})();
