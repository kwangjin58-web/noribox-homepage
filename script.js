const header = document.querySelector('[data-header]');
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.site-nav');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isAdminPage = window.location.pathname.replace(/\/+$/, '').endsWith('/story/admin.html');

// Reuse the existing navigation markup on every public subpage and add the homepage's shared header controls.
if (header && nav && !isAdminPage) {
  const announcement = document.createElement('div');
  announcement.className = 'subpage-announcement';
  announcement.innerHTML = '<span class="status-dot" aria-hidden="true"></span><span>노리박스 공식 홈페이지</span><span class="status-divider" aria-hidden="true"></span><span>평일 09:00~18:00 · 주말 및 공휴일 상담 가능</span><a href="tel:024041404">02-404-1404</a>';
  header.before(announcement);

  const headerActions = document.createElement('div');
  headerActions.className = 'subpage-header-actions';
  headerActions.innerHTML = '<a class="subpage-search-link" href="/products#products" aria-label="제품 검색"><span class="search-symbol" aria-hidden="true"></span></a><a class="subpage-store-link" href="https://www.noribox.kr/" target="_blank" rel="noopener">공식 스토어 <span aria-hidden="true">↗</span></a>';
  header.append(headerActions);
  const productNavLink = [...nav.querySelectorAll('a')].find(link => link.textContent.trim() === '제품');
  const brandNavLink = [...nav.querySelectorAll('a')].find(link => link.textContent.trim() === '브랜드소개');
  if (productNavLink && brandNavLink) nav.insertBefore(productNavLink, brandNavLink);

  // Older generated reviews call the magazine "이야기". Its destination is kept intact.
  for (const link of nav.querySelectorAll('a')) {
    if (link.textContent.trim() === '이야기') link.textContent = '매거진';
  }
}


if (!isAdminPage && !document.querySelector('script[data-naver-analytics]')) {
  window.wcs_add = window.wcs_add || {};
  window.wcs_add.wa = '1c321ed900665e0';

  const naverAnalyticsScript = document.createElement('script');
  naverAnalyticsScript.src = '//wcs.pstatic.net/wcslog.js';
  naverAnalyticsScript.dataset.naverAnalytics = 'true';
  naverAnalyticsScript.onload = () => {
    if (window.wcs) window.wcs_do();
  };
  document.head.appendChild(naverAnalyticsScript);
}

const closeMenu = () => {
  if (!menuButton || !nav) return;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.querySelector('.sr-only').textContent = '메뉴 열기';
  nav.classList.remove('is-open');
  document.body.classList.remove('menu-open');
};

if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    menuButton.querySelector('.sr-only').textContent = open ? '메뉴 열기' : '메뉴 닫기';
    nav.classList.toggle('is-open', !open);
    document.body.classList.toggle('menu-open', !open);
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
}

const updateHeader = () => {
  if (!header) return;
  const scrubHero = document.querySelector('.rd-scrub');
  const isOverScrub = scrubHero && scrubHero.getBoundingClientRect().bottom > header.offsetHeight;
  header.classList.toggle('is-scrolled', isOverScrub ? false : window.scrollY > 24);
};
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

let revealObserver;
if (!reduceMotion && 'IntersectionObserver' in window) {
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
}

const activateReveal = (elements) => {
  elements.forEach((element) => {
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add('is-visible');
  });
};

window.activateReveal = activateReveal;
activateReveal(document.querySelectorAll('.reveal'));

const priceFormatter = new Intl.NumberFormat('ko-KR');

const makeElement = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};


const createHomeProduct = (product, index) => {
  const card = makeElement('article', 'product-card reveal');
  const figure = makeElement('figure');
  const image = makeElement('img');
  image.src = product.image;
  image.alt = product.name;
  image.loading = 'lazy';
  figure.append(image);

  const meta = makeElement('div', 'card-meta');
  const buyLink = makeElement('a', 'buy-button');
  buyLink.href = product.url;
  buyLink.target = '_blank';
  buyLink.rel = 'noopener';
  buyLink.setAttribute('aria-label', `${product.name} 스마트스토어에서 구매하기`);
  buyLink.append(makeElement('span', '', '구매하기'), makeElement('span', '', '↗'));
  const row = makeElement('div', 'product-card-row');
  row.append(makeElement('strong', 'product-price', `${priceFormatter.format(product.price)}원`), buyLink);
  meta.append(
    makeElement('span', '', `${String(index + 1).padStart(2, '0')} · CURATED`),
    makeElement('h3', '', product.name),
    makeElement('p', 'product-tagline', product.tagline || ''),
    row
  );
  card.append(figure, meta);
  return card;
};

const createFeaturedProduct = (product) => {
  const card = makeElement('article', 'featured-product-card reveal');
  const figure = makeElement('figure');
  const image = makeElement('img');
  image.src = product.image;
  image.alt = product.name;
  figure.append(image);

  const body = makeElement('div', 'featured-product-body');
  const buyLink = makeElement('a', 'button button-dark');
  buyLink.href = product.url;
  buyLink.target = '_blank';
  buyLink.rel = 'noopener';
  buyLink.setAttribute('aria-label', `${product.name} 스마트스토어에서 구매하기`);
  buyLink.append(makeElement('span', '', '구매하기'), makeElement('span', '', '↗'));
  body.append(
    makeElement('span', 'featured-product-label', 'NORIBOX PICK'),
    makeElement('h3', '', product.name),
    makeElement('p', 'featured-product-tagline', product.tagline || ''),
    makeElement('strong', 'featured-product-price', `${priceFormatter.format(product.price)}원`),
    buyLink
  );
  card.append(figure, body);
  return card;
};

const createCatalogProduct = (product, index) => {
  const card = makeElement('article', 'catalog-card reveal');
  const figure = makeElement('figure');
  const image = makeElement('img');
  image.src = product.image;
  image.alt = product.name;
  image.loading = 'lazy';
  figure.append(image);

  const body = makeElement('div', 'catalog-card-body');
  const title = makeElement('h2', '', product.name);
  const row = makeElement('div', 'catalog-card-row');
  const buyLink = makeElement('a', 'buy-button');
  buyLink.href = product.url;
  buyLink.target = '_blank';
  buyLink.rel = 'noopener';
  buyLink.setAttribute('aria-label', `${product.name} 스마트스토어에서 구매하기`);
  buyLink.append(makeElement('span', '', '구매하기'), makeElement('span', '', '↗'));
  row.append(makeElement('strong', 'catalog-card-price', `${priceFormatter.format(product.price)}원`), buyLink);
  body.append(makeElement('span', 'catalog-card-index', `PRODUCT · ${String(index + 1).padStart(2, '0')}`), title, row);
  card.append(figure, body);
  return card;
};

const showProductError = (container) => {
  const error = makeElement('div', 'products-error');
  error.append(
    makeElement('strong', '', '제품 정보를 불러오지 못했습니다.'),
    makeElement('p', '', '잠시 후 다시 시도하거나 공식 스마트스토어를 이용해 주세요.')
  );
  container.replaceChildren(error);
};

const homeProducts = document.querySelector('[data-home-products]');
const featuredProduct = document.querySelector('[data-featured-product]');
const catalogProducts = document.querySelector('[data-products]');
if (homeProducts || featuredProduct || catalogProducts) {
  fetch('products.json')
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((data) => {
      if (!Array.isArray(data.products)) throw new Error('Invalid product data');

      if (homeProducts && featuredProduct) {
        const featured = data.products.find((product) => product.name === '노리박스 신형HX 32+ 강화유리 아크릴튜닝 스탠드형 오락실게임기') || data.products[0];
        const featuredCard = createFeaturedProduct(featured);
        const cards = data.products.filter((product) => product !== featured).slice(0, 9).map(createHomeProduct);
        featuredProduct.replaceChildren(featuredCard);
        homeProducts.replaceChildren(...cards);
        activateReveal([featuredCard, ...cards]);
      }

      if (catalogProducts) {
        const cards = data.products.map(createCatalogProduct);
        catalogProducts.replaceChildren(...cards);
        activateReveal(cards);
        const productCount = document.querySelector('[data-product-count]');
        if (productCount) productCount.textContent = `전체 ${data.products.length}개 제품 · ${data.collectedAt} 기준`;
      }
    })
    .catch(() => {
      if (homeProducts) showProductError(homeProducts);
      if (featuredProduct) showProductError(featuredProduct);
      if (catalogProducts) showProductError(catalogProducts);
    });
}

const formatStoryDate = (value) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value || '';
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
};

const homeStories = document.querySelector('[data-home-stories]');
if (homeStories) {
  fetch('story/posts.json', { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((posts) => {
      if (!Array.isArray(posts)) throw new Error('Invalid story data');
      const latest = posts
        .slice()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        .slice(0, 3);
      const cards = latest.map((post) => {
        const card = makeElement('article', 'story-card reveal');
        const href = post.url
          ? `story/${String(post.url).replace(/^\.\//, '')}`
          : `story/post.html?id=${encodeURIComponent(post.id || '')}`;
        const preview = Array.isArray(post.images)
          ? post.images.find((image) => image && image.src)
          : null;
        if (preview) {
          const previewLink = makeElement('a', 'story-card-preview');
          previewLink.href = href;
          previewLink.setAttribute('aria-label', post.title || '이야기 읽기');
          const image = makeElement('img');
          image.src = new URL(preview.src, new URL('story/', document.baseURI)).href;
          image.alt = preview.alt || post.title || '';
          image.loading = 'lazy';
          image.decoding = 'async';
          previewLink.append(image);
          card.append(previewLink);
          card.classList.add('story-card-with-preview');
        }
        card.append(
          makeElement('span', '', formatStoryDate(post.date)),
          makeElement('h3', '', post.title || '(제목 없음)'),
          makeElement('p', '', post.summary || '')
        );
        const link = makeElement('a', '', '이야기 읽기 ');
        link.href = href;
        const arrow = makeElement('span', '', '→');
        arrow.setAttribute('aria-hidden', 'true');
        link.append(arrow);
        card.append(link);
        return card;
      });
      homeStories.replaceChildren(...cards);
      activateReveal(cards);
    })
    .catch(() => {
      const error = makeElement('p', 'stories-loading', '이야기를 불러오지 못했습니다.');
      homeStories.replaceChildren(error);
    });
}

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = new Date().getFullYear();
});

function recordStoryView() {
  const path = location.pathname.match(/^\/story\/([a-z0-9-]+)(?:\.html)?\/?$/);
  const article = document.querySelector('article.post-article');
  if (!path || !article) return;
  const slug = path[1] === 'post' ? article.dataset.storySlug : path[1];
  if (!slug) return;

  const key = 'noribox:story-view:' + slug;
  let recentView;
  try {
    recentView = JSON.parse(sessionStorage.getItem(key));
  } catch {}
  if (recentView && Date.now() - recentView.time < 30 * 60 * 1000) {
    return;
  }

  fetch('/api/story-views?slug=' + encodeURIComponent(slug), { method: 'POST', keepalive: true })
    .then(response => response.ok ? response.json() : null)
    .then(result => {
      if (!result) return;
      try { sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), count: result.count })); } catch {}
    }).catch(() => {});
}

document.addEventListener('story-post-ready', recordStoryView);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', recordStoryView);
} else {
  recordStoryView();
}

// Some Naver thumbnail proxy URLs expire while their original HTTPS image remains available.
function restoreReviewThumbnails(scope = document) {
  for (const image of scope.querySelectorAll(".home-review-card img, .review-card-media img, .review-images img")) {
    const thumbnail = new URL(image.src);
    if (thumbnail.hostname !== "dthumb-phinf.pstatic.net") continue;
    const source = thumbnail.searchParams.get("src")?.replace(/^"|"$/g, "");
    if (!source) continue;
    try {
      const original = new URL(source);
      if (
        original.protocol !== "https:" ||
        original.username ||
        original.password
      )
        continue;
      const useOriginal = () => {
        image.src = original.href;
      };
      image.addEventListener("error", useOriginal, { once: true });
      if (image.complete && !image.naturalWidth) useOriginal();
    } catch {
      /* Keep the imported thumbnail when the source is invalid. */
    }
  }
}
restoreReviewThumbnails();

const reviewArchive = document.querySelector(".reviews-main .review-board");
if (reviewArchive?.querySelector(".review-card-grid")) {
  import("/reviews/review-search.js").then(({ mountReviewSearch }) => mountReviewSearch(reviewArchive)).catch(() => {});
}
