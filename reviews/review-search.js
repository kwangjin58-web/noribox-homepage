import { reviewListCard } from './review-list-card.js';

const PAGE_SIZE = 30;
const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g, ' ').trim();
const compact = value => normalize(value).replace(/\s+/g, '');

function productKey(value) {
  try {
    const url = new URL(value);
    if (!/^(?:m\.)?(?:smartstore|brand)\.naver\.com$/.test(url.hostname)) return '';
    return url.pathname.match(/\/products\/(\d+)(?:\/|$)/)?.[1] || '';
  } catch {
    return '';
  }
}

export function createReviewSearchIndex(reviews, products = []) {
  const productNames = new Map(products.map(product => [productKey(product.url), product.name]).filter(([key]) => key));
  return reviews
    .filter(review => Number.isSafeInteger(review.id) && review.id > 0)
    .slice()
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id)
    .map(review => {
      const links = Array.isArray(review.links) ? review.links : [];
      const fields = [review.title, review.body, review.id, ...links.flatMap(link => [link.label, productNames.get(productKey(link.url))])];
      return { review, text: compact(fields.join(' ')) };
    });
}

export function findReviews(index, query) {
  const terms = normalize(query).split(' ').filter(Boolean).map(compact);
  return index.filter(entry => terms.every(term => entry.text.includes(term))).map(entry => entry.review);
}

async function fetchIndex() {
  const [reviewRequest, productRequest] = await Promise.allSettled([
    fetch('/reviews/reviews.json', { cache: 'no-cache' }).then(async response => {
      if (!response.ok) throw new Error('후기 정보를 불러오지 못했습니다.');
      const data = await response.json();
      if (!Array.isArray(data.reviews)) throw new Error('후기 정보 형식 오류');
      return data.reviews;
    }),
    fetch('/products.json', { cache: 'no-cache' }).then(async response => {
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data.products) ? data.products : [];
    })
  ]);
  if (reviewRequest.status !== 'fulfilled') throw reviewRequest.reason;
  return createReviewSearchIndex(reviewRequest.value, productRequest.status === 'fulfilled' ? productRequest.value : []);
}

export function mountReviewSearch(board) {
  const grid = board.querySelector('.review-card-grid');
  const summary = board.querySelector('.review-board-summary');
  const originalPagination = board.querySelector('.review-pagination');
  if (!grid || !summary || board.querySelector('.review-search-form')) return;

  const originalCards = [...grid.childNodes];
  const originalSummary = [...summary.childNodes];
  const form = document.createElement('form');
  form.className = 'review-search-form';
  form.setAttribute('role', 'search');
  form.innerHTML = `<label class="sr-only" for="review-search-input">구매후기 검색</label><div class="review-search-field"><span class="review-search-icon" aria-hidden="true"></span><input id="review-search-input" type="search" inputmode="search" autocomplete="off" placeholder="제품명 또는 키워드 검색" aria-describedby="review-search-status"><button type="button" class="review-search-clear" aria-label="검색어 지우기" hidden>×</button></div><button type="submit" class="review-search-submit">검색</button>`;
  const status = document.createElement('p');
  status.id = 'review-search-status';
  status.className = 'review-search-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.hidden = true;
  board.insertBefore(form, summary);
  form.after(status);
  const searchPagination = document.createElement('nav');
  searchPagination.className = 'review-search-pagination';
  searchPagination.setAttribute('aria-label', '검색 결과 페이지');
  searchPagination.hidden = true;
  grid.after(searchPagination);
  const input = form.querySelector('input');
  const clear = form.querySelector('.review-search-clear');

  let indexPromise;
  let results = [];
  let resultPage = 1;
  let searchVersion = 0;
  const url = new URL(location.href);
  input.value = url.searchParams.get('q') || '';
  const initialPage = Math.max(1, Number.parseInt(url.searchParams.get('resultPage'), 10) || 1);

  function setUrl(query, page) {
    const next = new URL(location.href);
    if (query) next.searchParams.set('q', query);
    else next.searchParams.delete('q');
    if (query && page > 1) next.searchParams.set('resultPage', String(page));
    else next.searchParams.delete('resultPage');
    if (next.href !== location.href) history.replaceState(history.state, '', next);
  }

  function setStatus(message = '', visuallyHidden = false) {
    status.textContent = message;
    status.hidden = !message;
    status.classList.toggle('sr-only', visuallyHidden);
  }

  function restoreOriginal() {
    grid.replaceChildren(...originalCards);
    summary.replaceChildren(...originalSummary);
    if (originalPagination) originalPagination.hidden = false;
    searchPagination.hidden = true;
    searchPagination.replaceChildren();
    grid.removeAttribute('aria-busy');
    setStatus();
  }

  function updateSummary(total, pages) {
    const count = document.createElement('strong');
    count.textContent = `검색 결과 ${total.toLocaleString('ko-KR')}건`;
    const pageInfo = document.createElement('span');
    pageInfo.textContent = `${resultPage} / ${pages} 페이지`;
    summary.replaceChildren(count, pageInfo);
  }

  function renderPagination(pages) {
    searchPagination.replaceChildren();
    searchPagination.hidden = pages <= 1;
    if (pages <= 1) return;
    function pageButton(text, page, label, disabled = false) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.dataset.page = String(page);
      button.setAttribute('aria-label', label);
      button.disabled = disabled;
      if (page === resultPage && !disabled && /^\d+$/.test(text)) button.setAttribute('aria-current', 'page');
      return button;
    }
    const start = Math.max(1, Math.min(resultPage - 2, pages - 4));
    const end = Math.min(pages, start + 4);
    searchPagination.append(pageButton('‹', resultPage - 1, '이전 검색 결과 페이지', resultPage === 1));
    for (let page = start; page <= end; page++) searchPagination.append(pageButton(String(page), page, `${page}페이지`));
    searchPagination.append(pageButton('›', resultPage + 1, '다음 검색 결과 페이지', resultPage === pages));
  }

  function renderResults(query) {
    const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
    resultPage = Math.max(1, Math.min(resultPage, pages));
    setUrl(query, resultPage);
    updateSummary(results.length, pages);
    if (originalPagination) originalPagination.hidden = true;
    if (results.length) {
      const visible = results.slice((resultPage - 1) * PAGE_SIZE, resultPage * PAGE_SIZE);
      grid.innerHTML = visible.map(review => reviewListCard(review, '/reviews/')).join('');
      if (typeof window.restoreReviewThumbnails === 'function') window.restoreReviewThumbnails(grid);
      setStatus(`‘${query}’ 검색 결과 ${results.length.toLocaleString('ko-KR')}건`, true);
    } else {
      const empty = document.createElement('p');
      empty.className = 'review-search-empty';
      empty.textContent = '검색 결과가 없습니다. 다른 제품명이나 키워드를 입력해 보세요.';
      grid.replaceChildren(empty);
      setStatus(`‘${query}’ 검색 결과 0건`, true);
    }
    grid.removeAttribute('aria-busy');
    renderPagination(pages);
  }

  async function search(page = 1) {
    const version = ++searchVersion;
    const query = input.value.trim();
    clear.hidden = !query;
    resultPage = page;
    if (!query) {
      setUrl('', 1);
      restoreOriginal();
      return;
    }
    setUrl(query, resultPage);
    grid.setAttribute('aria-busy', 'true');
    setStatus('전체 구매후기를 검색하고 있습니다.');
    try {
      indexPromise ||= fetchIndex();
      const index = await indexPromise;
      if (version !== searchVersion) return;
      results = findReviews(index, query);
      renderResults(query);
    } catch {
      indexPromise = undefined;
      if (version !== searchVersion) return;
      restoreOriginal();
      clear.hidden = false;
      setStatus('검색 정보를 불러오지 못했습니다. 검색 버튼을 눌러 다시 시도해 주세요.');
    }
  }

  form.addEventListener('submit', event => { event.preventDefault(); search(); });
  input.addEventListener('input', () => search());
  clear.addEventListener('click', () => { input.value = ''; search(); input.focus(); });
  searchPagination.addEventListener('click', event => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    resultPage = Number(button.dataset.page);
    renderResults(input.value.trim());
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (input.value.trim()) search(initialPage);
}
