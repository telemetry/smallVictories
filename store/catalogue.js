// Print Works — catalogue index.
// Renders the numbered index of works with an INDEX / PLATES view toggle
// and a sticky hover preview on wide screens.

import {
  loadStore, plateNo, minRetail, sizeRangeCm, orientationLabel,
  stripeReady, workHref, formatAud,
} from "./lib/store-data.mjs";

const $list = document.getElementById("work-list");
const $layout = document.getElementById("works-layout");
const $count = document.getElementById("works-count");
const $previewImg = document.getElementById("preview-img");
const $previewNo = document.getElementById("preview-no");
const $previewTitle = document.getElementById("preview-title");
const $notice = document.getElementById("stripe-notice");

const { config, frames, activePrints, sizesById, stripe } = await loadStore();

if (!stripeReady(stripe, config)) $notice.hidden = false;

$count.textContent = `${activePrints.length} works · AUD`;

// ---- view toggle (INDEX / PLATES), remembered per browser -----------------

const VIEW_KEY = "sv-store-view";
const viewButtons = {
  index: document.getElementById("view-index-btn"),
  plates: document.getElementById("view-plates-btn"),
};

function setView(view) {
  const v = view === "plates" ? "plates" : "index";
  $layout.classList.toggle("view-index", v === "index");
  $layout.classList.toggle("view-plates", v === "plates");
  viewButtons.index.setAttribute("aria-pressed", String(v === "index"));
  viewButtons.plates.setAttribute("aria-pressed", String(v === "plates"));
  localStorage.setItem(VIEW_KEY, v);
}

viewButtons.index.addEventListener("click", () => setView("index"));
viewButtons.plates.addEventListener("click", () => setView("plates"));
setView(localStorage.getItem(VIEW_KEY) || "index");

// ---- rows ------------------------------------------------------------------

function setPreview(print, no) {
  $previewImg.src = print.image;
  $previewImg.alt = "";
  $previewNo.textContent = `No. ${no}`;
  $previewTitle.textContent = print.title;
}

$list.innerHTML = "";

activePrints.forEach((print, i) => {
  const no = plateNo(i);
  const li = document.createElement("li");
  const row = document.createElement("a");
  row.className = "work-row";
  row.href = workHref(print.slug);

  const noEl = document.createElement("span");
  noEl.className = "work-no num";
  noEl.textContent = no;

  const img = document.createElement("img");
  img.className = "work-thumb";
  img.src = print.image;
  img.alt = `${print.title} — photograph`;
  img.loading = "lazy";

  const caption = document.createElement("span");
  caption.className = "work-caption";

  const title = document.createElement("span");
  title.className = "work-title";
  title.textContent = print.title;

  const meta = document.createElement("span");
  meta.className = "work-meta";

  const orient = document.createElement("span");
  orient.className = "microlabel";
  orient.textContent = orientationLabel(print.orientation);

  const sizes = document.createElement("span");
  sizes.className = "work-sizes num";
  sizes.textContent = sizeRangeCm(print, sizesById);

  const price = document.createElement("span");
  price.className = "work-price num";
  const from = document.createElement("span");
  from.className = "from";
  from.textContent = "from ";
  price.append(from, formatAud(minRetail(print, sizesById, config)));

  const arrow = document.createElement("span");
  arrow.className = "work-arrow";
  arrow.textContent = "→";
  arrow.setAttribute("aria-hidden", "true");

  meta.append(orient, sizes, price, arrow);
  caption.append(title, meta);
  row.append(noEl, img, caption);
  li.appendChild(row);
  $list.appendChild(li);

  row.addEventListener("pointerenter", () => setPreview(print, no));
  row.addEventListener("focus", () => setPreview(print, no));
});

if (activePrints.length) setPreview(activePrints[0], plateNo(0));
