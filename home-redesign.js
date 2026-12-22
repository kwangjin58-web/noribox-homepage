const data = { products: [], collectedAt: "" };
const money = (value) => `${new Intl.NumberFormat("ko-KR").format(value)}원`;
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
const $ = (selector) => document.querySelector(selector);
const categories = [
  "전체",
  "스탠드형",
  "좌식형",
  "TV연결형",
  "하이퍼PC",
  "게임팩 · 액세서리",
];
const categoryOf = (name) => {
  if (/TV연결|분리형 레트로|분리기통/.test(name)) return "TV연결형";
  if (/스탠드형/.test(name)) return "스탠드형";
  if (/좌식형|테이블형|신형HX 27\+/.test(name)) return "좌식형";
  if (/하이퍼PC.*(오락실게임기|게이밍본체)/.test(name)) return "하이퍼PC";
  return "게임팩 · 액세서리";
};
let products = [];
let featured;
let ordered = [];
const preferredProductIds = [
  "7597915494",
  "5744848136",
  "5744819377",
  "12326416049",
  "9282028690",
  "5744824019",
  "2468428261",
  "12233883655",
  "5744843042",
];
const imageOf = (item) => item.image;
let currentCategory = "전체";
let visibleCount = 8;
let selected = new Set();
const grid = $("#product-grid");

function productCard(product) {
  return `<article class="product-card"><div class="product-image"><img src="${esc(imageOf(product))}" alt="${esc(product.name)}" loading="lazy"><button class="quickview" data-product="${product.id}">미리 보기</button></div><div class="product-body"><span class="product-type">${esc(product.category)}</span><h3>${esc(product.name)}</h3><strong class="product-price">${money(product.price)}</strong><div class="product-controls"><label class="compare-box"><input type="checkbox" data-compare="${product.id}" ${selected.has(product.id) ? "checked" : ""}> 비교하기</label><a class="purchase-link" href="${esc(product.url)}" target="_blank" rel="noopener">구매하기 ↗</a></div></div></article>`;
}

function renderProducts() {
  const search = $("#product-search").value.trim().toLowerCase();
  const matching = ordered.filter(
    (product) =>
      (currentCategory === "전체" || product.category === currentCategory) &&
      (!search || product.name.toLowerCase().includes(search)),
  );
  grid.innerHTML =
    matching.slice(0, visibleCount).map(productCard).join("") ||
    '<p class="empty-state">검색 조건에 맞는 제품이 없습니다. 다른 제품명이나 유형을 선택해 보세요.</p>';
  $("#product-status").textContent =
    `${matching.length}개 제품 중 ${Math.min(visibleCount, matching.length)}개 표시 · ${data.collectedAt} 기준`;
  $("#load-more").hidden = matching.length <= visibleCount;
  $("#filters").innerHTML = categories
    .map(
      (category) =>
        `<button data-filter="${esc(category)}" class="${category === currentCategory ? "active" : ""}" aria-pressed="${category === currentCategory}">${esc(category)}</button>`,
    )
    .join("");
  updateCompare();
}

function setCategory(category, scroll = false) {
  currentCategory = category;
  visibleCount = 8;
  $("#product-search").value = "";
  renderProducts();
  if (scroll) $("#products").scrollIntoView({ behavior: "smooth" });
}

function updateCompare() {
  $("#compare-count").textContent = selected.size;
  $("#compare-tray").hidden = selected.size === 0;
  $("#tray-label").textContent = `${selected.size} / 3개 선택`;
  document.querySelectorAll("[data-compare]").forEach((input) => {
    input.checked = selected.has(Number(input.dataset.compare));
    input.disabled = selected.size === 3 && !input.checked;
  });
}

function showProduct(id) {
  const product = products[id];
  if (!product) return;
  $("#product-dialog-content").innerHTML =
    `<div class="dialog-product"><img src="${esc(imageOf(product))}" alt="${esc(product.name)}"><div><span class="eyebrow">${esc(product.category)}</span><h2>${esc(product.name)}</h2><strong>${money(product.price)}</strong><p>제품 정보 및 구매 조건은 노리박스 공식 스마트스토어에서 확인해 주세요.</p><a href="${esc(product.url)}" class="button button-primary" target="_blank" rel="noopener">공식 판매 페이지 보기 ↗</a></div></div>`;
  $("#product-dialog").showModal();
}

function showCompare() {
  const items = [...selected].map((id) => products[id]);
  $("#compare-dialog-content").innerHTML =
    `<span class="eyebrow">COMPARE ARCADES</span><h2>제품 비교하기</h2>${items.length === 0 ? '<p class="empty-state">제품 카드의 비교하기 체크박스로 최대 3개의 제품을 선택해 주세요.</p>' : `<p style="margin-bottom:20px;color:#68778a">${items.length === 1 ? "하나 이상의 제품을 추가 선택하면 여러 제품을 비교할 수 있습니다." : "선택한 제품의 유형과 가격을 한눈에 비교하세요."} 가격 기준일 ${esc(data.collectedAt)}</p><div class="compare-grid">${items.map((p) => `<article class="compare-item"><img src="${esc(imageOf(p))}" alt="${esc(p.name)}"><h3>${esc(p.name)}</h3><dl><dt>제품 유형</dt><dd>${esc(p.category)}</dd><dt>가격</dt><dd>${money(p.price)}</dd><dt>상세 정보</dt><dd><a class="purchase-link" href="${esc(p.url)}" target="_blank" rel="noopener">판매 페이지 ↗</a></dd></dl></article>`).join("")}</div>`}`;
  $("#compare-dialog").showModal();
}

const questions = [
  {
    title: "오락기를 어디에 두실 예정인가요?",
    options: [
      "게임룸이나 거실의 독립된 공간",
      "앉아서 즐길 수 있는 공간",
      "기존 TV나 모니터 주변",
      "아직 결정하지 않았어요",
    ],
  },
  {
    title: "어떤 방식으로 게임을 즐기고 싶으세요?",
    options: [
      "오락실처럼 서서 플레이",
      "의자에 앉아 편안하게 플레이",
      "기존 화면을 활용하고 싶어요",
      "형태보다는 PC 기반 게임 환경",
    ],
  },
  {
    title: "생각하시는 예산은 어느 정도인가요?",
    options: [
      "50만원 이하",
      "50~100만원",
      "100만원 이상",
      "제품을 먼저 보고 결정할게요",
    ],
  },
];
let answers = [];
function showFinder() {
  answers = [];
  if (products.length) renderFinder();
  else
    $("#finder-content").innerHTML =
      '<h2>제품 정보를 불러오는 중입니다.</h2><p><a class="text-link" href="products.html">제품 목록 보기</a></p>';
  $("#finder-dialog").showModal();
}
function renderFinder() {
  if (answers.length === questions.length) {
    renderRecommendations();
    return;
  }
  const question = questions[answers.length];
  $("#finder-content").innerHTML =
    `<span class="eyebrow">내게 맞는 게임기 찾기</span><div class="finder-progress"><div style="width:${((answers.length + 1) / questions.length) * 100}%"></div></div><p style="color:#657184">${answers.length + 1} / ${questions.length}</p><h2>${question.title}</h2><div class="finder-options">${question.options.map((option, index) => `<button class="finder-option" data-answer="${index}"><span>${String.fromCharCode(65 + index)}</span>${option}</button>`).join("")}</div>${answers.length ? '<button class="button button-light" data-back>이전 질문</button>' : ""}`;
}
function renderRecommendations() {
  const [space, style, budget] = answers;
  const spaceType = ["스탠드형", "좌식형", "TV연결형"][space];
  const styleType = ["스탠드형", "좌식형", "TV연결형", "하이퍼PC"][style];
  const type =
    spaceType === "TV연결형" && styleType !== "하이퍼PC"
      ? spaceType
      : styleType;
  const range = (product) =>
    budget === 0
      ? product.price <= 500000
      : budget === 1
        ? product.price >= 500000 && product.price <= 1000000
        : budget === 2
          ? product.price >= 1000000
          : true;
  const machines = ordered.filter((p) => p.category !== "게임팩 · 액세서리");
  const match = machines.filter((p) => p.category === type && range(p));
  const sameType = machines.filter((p) => p.category === type);
  const suggestions = (
    match.length ? match : sameType.length ? sameType : machines.filter(range)
  ).slice(0, 3);
  $("#finder-content").innerHTML =
    `<span class="eyebrow">나의 오락기 추천</span><h2>${esc(type || "제품 추천")}</h2><p>${match.length ? "선택한 플레이 방식과 예산에 맞는 제품입니다." : "선택한 형태에 맞는 제품입니다. 해당 예산과 일치하는 제품이 없어 가격도 함께 확인해 주세요."}</p><div class="finder-results">${suggestions.map((p) => `<article class="finder-result"><img src="${esc(imageOf(p))}" alt="${esc(p.name)}"><div><h3>${esc(p.name)}</h3><p>${money(p.price)}</p></div><a class="button button-light" href="${esc(p.url)}" target="_blank" rel="noopener">제품 보기</a></article>`).join("")}</div><button class="button button-primary" data-show-filter="${esc(type)}">이 유형 전체 보기</button> <button class="button button-light" data-restart>다시 찾기</button>`;
}

async function loadProducts() {
  try {
    const response = await fetch("products.json");
    if (!response.ok) throw new Error("제품 정보 요청 실패");
    const payload = await response.json();
    if (!Array.isArray(payload.products) || !payload.products.length)
      throw new Error("제품 정보 없음");
    data.products = payload.products;
    data.collectedAt = payload.collectedAt || "";
    products = data.products.map((product, id) => ({
      ...product,
      id,
      category: categoryOf(product.name),
    }));
    featured =
      products.find((product) =>
        product.name.includes("신형HX 32+ 강화유리 아크릴튜닝 스탠드형"),
      ) || products[0];
    const preferred = preferredProductIds
      .map((id) => products.find((product) => product.url.endsWith("/" + id)))
      .filter(Boolean);
    ordered = [...new Set([featured, ...preferred, ...products])];
    $("#featured-name").textContent = featured.name;
    $("#featured-price").textContent = money(featured.price);
    $("#featured-buy").href = featured.url;
    $("#featured-quick").disabled = false;
    renderProducts();
    if ($("#finder-dialog").open && answers.length === 0) renderFinder();
  } catch {
    grid.innerHTML =
      '<p class="empty-state">제품 정보를 불러오지 못했습니다. <a class="text-link" href="products.html">전체 제품 목록 보기</a></p>';
    $("#featured-price").textContent =
      "제품 정보는 공식 판매 페이지에서 확인해 주세요.";
  }
}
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
$("#featured-quick").disabled = true;
$("#featured-buy").href = "products.html";
$("#featured-quick").addEventListener("click", () => {
  if (featured) showProduct(featured.id);
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("button,a");
  if (!button) return;
  if (button.hasAttribute("data-filter")) setCategory(button.dataset.filter);
  if (button.hasAttribute("data-filter-link")) {
    event.preventDefault();
    setCategory(button.dataset.filterLink, true);
  }
  if (button.hasAttribute("data-product"))
    showProduct(Number(button.dataset.product));
  if (button.hasAttribute("data-finder")) showFinder();
  if (button.hasAttribute("data-close")) button.closest("dialog").close();
  if (button.hasAttribute("data-answer")) {
    answers.push(Number(button.dataset.answer));
    renderFinder();
  }
  if (button.hasAttribute("data-back")) {
    answers.pop();
    renderFinder();
  }
  if (button.hasAttribute("data-restart")) {
    answers = [];
    renderFinder();
  }
  if (button.hasAttribute("data-show-filter")) {
    $("#finder-dialog").close();
    setCategory(button.dataset.showFilter, true);
  }
  if (button.closest("#navigation")) {
    $("#navigation").classList.remove("open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
  }
});
grid.addEventListener("change", (event) => {
  if (!event.target.matches("[data-compare]")) return;
  const id = Number(event.target.dataset.compare);
  if (event.target.checked && selected.size < 3) selected.add(id);
  else selected.delete(id);
  updateCompare();
});
$("#load-more").addEventListener("click", () => {
  visibleCount += 8;
  renderProducts();
  updateCompare();
});
$("#product-search").addEventListener("input", () => {
  visibleCount = 8;
  renderProducts();
  updateCompare();
});
$("#search-button").addEventListener("click", () => {
  setCategory("전체", true);
  $("#product-search").focus({ preventScroll: true });
});
$("#menu-toggle").addEventListener("click", () => {
  const open = $("#navigation").classList.toggle("open");
  $("#menu-toggle").setAttribute("aria-expanded", String(open));
});
$("#compare-open").addEventListener("click", showCompare);
$("#tray-compare").addEventListener("click", showCompare);
$("#tray-clear").addEventListener("click", () => {
  selected.clear();
  updateCompare();
});
document.querySelectorAll("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    }
  }),
);
updateCompare();
loadProducts();
loadStories();

// Some Naver thumbnail proxy URLs expire while their original HTTPS image remains available.
for (const image of document.querySelectorAll(".home-review-card img")) {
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
