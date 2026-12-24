// Print Works — single work detail view.
// Framed preview + configurator, true-scale room elevation, technical
// specification with frame cross-section, edition & COA presentation.

import {
  loadStore, plateNo, orientedCm, sizeTextCm, profileFor, outerMm,
  orientationLabel, stripeReady, retailPriceAud, formatAud,
} from "./lib/store-data.mjs";

const $main = document.getElementById("work-main");
const $plateLabel = document.getElementById("plate-label");

const { config, frames, activePrints, sizesById, stripe } = await loadStore();

const slug = new URLSearchParams(location.search).get("w");
const index = activePrints.findIndex((p) => p.slug === slug);
const print = activePrints[index];

if (!print) {
  $main.innerHTML = "";
  const p = document.createElement("p");
  p.className = "loading";
  p.textContent = "Work not found. ";
  const a = document.createElement("a");
  a.href = "./";
  a.textContent = "Back to the catalogue";
  p.appendChild(a);
  $main.appendChild(p);
  throw new Error(`Unknown work: ${slug}`);
}

const no = plateNo(index);
const total = activePrints.length;
document.title = `${print.title} — Print Works — Small Victories`;
$plateLabel.textContent = `No. ${no} / ${String(total).padStart(2, "0")}`;

const ready = stripeReady(stripe, config);

const state = {
  sizeId: print.sizes[0],
  colourId: frames.colours[0].id,
  matteId: frames.mattes?.[0]?.id ?? null,
};

const colourById = Object.fromEntries(frames.colours.map((c) => [c.id, c]));
const matteById = Object.fromEntries((frames.mattes ?? []).map((m) => [m.id, m]));
const size = () => sizesById[state.sizeId];
const colour = () => colourById[state.colourId];
const matte = () => matteById[state.matteId];
const priceAud = () => retailPriceAud(size().costFramedAud, config);

/* ------------------------------------------------------------------ build */

$main.innerHTML = "";

// ---- top block: framed preview + configurator -----------------------------

const top = document.createElement("section");
top.className = "work-top";

const stageCol = document.createElement("div");
stageCol.className = "stage-col";
const stage = document.createElement("div");
stage.className = "stage";
const frameInner = document.createElement("div");
frameInner.className = "frame-inner";
const img = document.createElement("img");
img.src = print.image;
img.alt = `${print.title} — framed print preview`;
frameInner.appendChild(img);
stage.appendChild(frameInner);
const stageCaption = document.createElement("div");
stageCaption.className = "stage-caption";
const capLeft = document.createElement("span");
capLeft.className = "microlabel";
const capRight = document.createElement("span");
capRight.className = "microlabel num";
stageCaption.append(capLeft, capRight);
stageCol.append(stage, stageCaption);

const configCol = document.createElement("div");
configCol.className = "config-col";

const head = document.createElement("div");
head.className = "work-head";
const headLabel = document.createElement("span");
headLabel.className = "microlabel";
headLabel.textContent = `No. ${no} — photograph, framed · ${orientationLabel(print.orientation)}`;
const h1 = document.createElement("h1");
h1.textContent = print.title;
head.append(headLabel, h1);
if (print.description) {
  const desc = document.createElement("p");
  desc.className = "lede";
  desc.textContent = print.description;
  head.appendChild(desc);
}
configCol.appendChild(head);

// Size field
const sizeField = field("01", "Print size");
const sizeGrid = document.createElement("div");
sizeGrid.className = "option-grid";
for (const sizeId of print.sizes) {
  const s = sizesById[sizeId];
  if (!s) continue;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "option num";
  btn.dataset.sizeId = sizeId;
  btn.setAttribute("aria-pressed", String(sizeId === state.sizeId));
  btn.textContent = sizeTextCm(s, print.orientation);
  const sub = document.createElement("span");
  sub.className = "option-sub num";
  sub.textContent = formatAud(retailPriceAud(s.costFramedAud, config));
  btn.appendChild(sub);
  btn.addEventListener("click", () => {
    state.sizeId = sizeId;
    for (const b of sizeGrid.children) b.setAttribute("aria-pressed", String(b === btn));
    update();
  });
  sizeGrid.appendChild(btn);
}
sizeField.el.appendChild(sizeGrid);
configCol.appendChild(sizeField.el);

// Finish field
const finishField = field("02", "Frame finish");
const swatches = document.createElement("div");
swatches.className = "swatches";
for (const c of frames.colours) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "swatch";
  btn.style.background = c.swatch;
  btn.title = c.label;
  btn.setAttribute("aria-label", `${c.label} frame`);
  btn.setAttribute("aria-pressed", String(c.id === state.colourId));
  btn.addEventListener("click", () => {
    state.colourId = c.id;
    for (const b of swatches.children) b.setAttribute("aria-pressed", String(b === btn));
    update();
  });
  swatches.appendChild(btn);
}
finishField.el.appendChild(swatches);
configCol.appendChild(finishField.el);

// Matte field
let matteField = null;
if ((frames.mattes ?? []).length) {
  matteField = field("03", "Matte");
  const grid = document.createElement("div");
  grid.className = "option-grid";
  for (const m of frames.mattes) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.textContent = m.label;
    btn.setAttribute("aria-pressed", String(m.id === state.matteId));
    btn.addEventListener("click", () => {
      state.matteId = m.id;
      for (const b of grid.children) b.setAttribute("aria-pressed", String(b === btn));
      update();
    });
    grid.appendChild(btn);
  }
  matteField.el.appendChild(grid);
  configCol.appendChild(matteField.el);
}

// Price + buy
const buyBlock = document.createElement("div");
buyBlock.className = "buy-block";
const priceEl = document.createElement("p");
priceEl.className = "price num";
const priceSub = document.createElement("p");
priceSub.className = "price-sub";
priceSub.textContent = "AUD · print, frame and express delivery included · Australia only";
const buy = document.createElement("button");
buy.className = "buy";
buy.textContent = "Buy framed print";
buy.disabled = !ready;
buyBlock.append(priceEl, priceSub, buy);
if (!ready) {
  const notice = document.createElement("p");
  notice.className = "notice";
  notice.textContent =
    "Checkout isn’t connected yet — run the Stripe setup (see README) to generate payment links.";
  buyBlock.appendChild(notice);
}
configCol.appendChild(buyBlock);

// Prev / next works
const nav = document.createElement("p");
nav.className = "skip-note";
const prev = activePrints[(index - 1 + total) % total];
const next = activePrints[(index + 1) % total];
const prevA = document.createElement("a");
prevA.href = `work.html?w=${encodeURIComponent(prev.slug)}`;
prevA.textContent = `← No. ${plateNo((index - 1 + total) % total)}`;
const nextA = document.createElement("a");
nextA.href = `work.html?w=${encodeURIComponent(next.slug)}`;
nextA.textContent = `No. ${plateNo((index + 1) % total)} →`;
nav.append(prevA, document.createTextNode("   ·   "), nextA);
nav.style.marginTop = "18px";
configCol.appendChild(nav);

top.append(stageCol, configCol);
$main.appendChild(top);

// ---- 02 · at scale ---------------------------------------------------------

const scaleSection = section("02", "At scale",
  "Elevation drawn to true relative scale — the figure stands 1700 mm, the work hangs on a 1450 mm centre. Dimensions in millimetres.");
const roomFigure = document.createElement("figure");
roomFigure.className = "tech-figure";
const roomCaption = document.createElement("figcaption");
roomCaption.innerHTML = "";
const roomCapL = document.createElement("span");
roomCapL.className = "microlabel";
roomCapL.textContent = "Wall elevation · dimensions in mm";
const roomCapR = document.createElement("span");
roomCapR.className = "microlabel num";
roomCaption.append(roomCapL, roomCapR);
roomFigure.appendChild(roomCaption);
scaleSection.body.appendChild(roomFigure);
$main.appendChild(scaleSection.el);

// ---- 03 · specification ----------------------------------------------------

const specSection = section("03", "Specification",
  "Materials and construction as supplied. Frame profiles are drawn from the framer’s Gallery range; outer dimensions are approximate.");
const specPair = document.createElement("div");
specPair.className = "tech-pair";

const specTable = document.createElement("table");
specTable.className = "spec-table";
specTable.innerHTML = `
  <tbody>
    <tr><th scope="row">Work</th><td id="spec-work"></td></tr>
    <tr><th scope="row">Print</th><td>Giclée on Ilford Prestige Galarie 310 gsm, 100% smooth cotton rag</td></tr>
    <tr><th scope="row">Print size</th><td id="spec-size" class="num"></td></tr>
    <tr><th scope="row">Mounting</th><td>Dry mounted to acid-free foam board</td></tr>
    <tr><th scope="row">Frame</th><td id="spec-finish"></td></tr>
    <tr><th scope="row">Profile</th><td id="spec-profile" class="num"></td></tr>
    <tr><th scope="row">Outer size</th><td id="spec-outer" class="num"></td></tr>
    <tr><th scope="row">Matte</th><td id="spec-matte"></td></tr>
    <tr><th scope="row">Glazing</th><td>3 mm museum-grade plexiglass</td></tr>
    <tr><th scope="row">Hardware</th><td>Stainless steel hanging wire, fitted</td></tr>
    <tr><th scope="row">Edition</th><td>Numbered, with signed certificate of authenticity</td></tr>
    <tr><th scope="row">Delivery</th><td>Free express, tracked — within two weeks, Australian addresses only</td></tr>
  </tbody>`;

const profileFigure = document.createElement("figure");
profileFigure.className = "tech-figure";
const profileCaption = document.createElement("figcaption");
const profCapL = document.createElement("span");
profCapL.className = "microlabel";
profCapL.textContent = "Section through top rail · indicative";
const profCapR = document.createElement("span");
profCapR.className = "microlabel num";
profileCaption.append(profCapL, profCapR);
profileFigure.appendChild(profileCaption);

specPair.append(specTable, profileFigure);
specSection.body.appendChild(specPair);
$main.appendChild(specSection.el);

// ---- 04 · edition & certificate -------------------------------------------

const editionSection = section("04", "Edition & certificate",
  "Each print is sold as a signed, numbered work. The edition number is assigned in order of sale from the artist’s ledger; the certificate travels with the work and the title and number are fixed to the back of the frame.");
const coa = document.createElement("div");
coa.className = "coa-card";
coa.innerHTML = `
  <div class="coa-head">
    <span class="microlabel">Certificate of authenticity</span>
    <span class="microlabel">Small Victories</span>
  </div>
  <dl>
    <dt>Work</dt><dd id="coa-work"></dd>
    <dt>Medium</dt><dd>Giclée print, Ilford Prestige Galarie 310 gsm cotton rag</dd>
    <dt>Print size</dt><dd id="coa-size" class="num"></dd>
    <dt>Frame</dt><dd id="coa-frame"></dd>
    <dt>Edition no.</dt><dd class="num">____ — assigned in order of sale</dd>
    <dt>Printed &amp; framed</dt><dd>Melbourne, Australia</dd>
  </dl>
  <div class="coa-sig">
    <span class="microlabel">Signed</span>
    <span>Terrence Gillespie</span>
  </div>`;
const provenance = document.createElement("p");
provenance.className = "awards-line";
provenance.style.marginTop = "18px";
provenance.textContent =
  "Terrence Gillespie — 2D Excellence Award & Acquisition, Local Contemporary Art Prize 2025 · " +
  "Finalist, Local Contemporary Art Prize 2026 · Finalist, Galah Regional Photography Prize 2025.";
const coaWrap = document.createElement("div");
coaWrap.append(coa, provenance);
editionSection.body.appendChild(coaWrap);
$main.appendChild(editionSection.el);

/* ------------------------------------------------------------ live update */

function update() {
  const s = size();
  const c = colour();
  const m = matte();
  const profile = profileFor(frames, s);
  const outer = outerMm(s, print.orientation, profile);
  const { w, h } = orientedCm(s, print.orientation);

  // preview
  stage.style.setProperty("--frame-colour", c.swatch);
  frameInner.classList.toggle("no-matte", state.matteId === "no-matte");
  capLeft.textContent = `${c.label} · ${m ? m.label : "No matte"}`;
  capRight.textContent = `${w * 10} × ${h * 10} mm`;

  // price
  priceEl.textContent = formatAud(priceAud());

  // field value readouts
  sizeField.value.textContent = `${sizeTextCm(s, print.orientation)} · ${s.range}`;
  finishField.value.textContent = `${c.label} — Victorian Ash`;
  if (matteField) matteField.value.textContent = m ? m.label : "";

  // spec table
  document.getElementById("spec-work").textContent =
    `${print.title} — No. ${no}, photograph`;
  document.getElementById("spec-size").textContent = `${w * 10} × ${h * 10} mm`;
  document.getElementById("spec-finish").textContent =
    `FSC-certified Victorian Ash, handmade in Melbourne — ${c.label}`;
  document.getElementById("spec-profile").textContent = profile
    ? `${s.range} · ${profile.description}`
    : s.range;
  document.getElementById("spec-outer").textContent = outer
    ? `approx. ${outer.w} × ${outer.h} mm`
    : "—";
  document.getElementById("spec-matte").textContent =
    state.matteId === "matte" ? "White matte, museum board" : "None — print to frame edge";

  // technical figures
  renderRoom(outer ?? { w: w * 10 + 30, h: h * 10 + 30 }, c.swatch);
  roomCapR.textContent = outer ? `${outer.w} × ${outer.h} mm overall` : "";
  if (profile) {
    renderProfile(profile);
    profCapR.textContent = `${s.range} · Victorian Ash`;
  }

  // COA card
  document.getElementById("coa-work").textContent = `${print.title}, No. ${no}`;
  document.getElementById("coa-size").textContent = `${w * 10} × ${h * 10} mm`;
  document.getElementById("coa-frame").textContent =
    `Victorian Ash, ${c.label}${state.matteId === "matte" ? ", white matte" : ""}`;
}

/* --------------------------------------------------------------- buy flow */

buy.addEventListener("click", async () => {
  const linkInfo = stripe?.products?.[print.slug]?.sizes?.[state.sizeId];

  // Preferred: serverless checkout (passes the chosen colour automatically).
  if (config.checkoutEndpoint && linkInfo?.priceId) {
    buy.disabled = true;
    buy.textContent = "Loading…";
    try {
      const res = await fetch(config.checkoutEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId: linkInfo.priceId, colour: state.colourId, matte: state.matteId }),
      });
      const data = await res.json();
      if (!data.url) throw new Error(data.error || "No checkout URL");
      window.location.href = data.url;
      return;
    } catch (err) {
      console.error(err);
      buy.textContent = "Buy framed print";
      buy.disabled = false;
    }
  }

  // Fallback: Stripe Payment Link (colour confirmed via dropdown at checkout).
  if (linkInfo?.paymentLink) {
    window.location.href = linkInfo.paymentLink;
  }
});

/* ----------------------------------------------------------- SVG drawings */

// Wall elevation at true relative scale. All inputs are millimetres.
function renderRoom(outer, frameHex) {
  const WALL_W = 3600;
  const WALL_H = 2400;
  const PX = 0.25; // px per mm
  const M = { l: 40, r: 40, t: 24, b: 50 };
  const w = WALL_W * PX, h = WALL_H * PX;
  const W = w + M.l + M.r, H = h + M.t + M.b;
  const floorY = M.t + h;

  const aw = outer.w * PX, ah = outer.h * PX;
  const centreY = floorY - 1450 * PX;           // gallery hang centre
  const ax = M.l + w * 0.42 - aw / 2;           // artwork x (left of centre)
  const ay = centreY - ah / 2;

  const figX = M.l + w * 0.78;                  // scale figure, 1700 mm
  const figH = 1700 * PX;
  const headR = 110 * PX;
  const headCy = floorY - figH + headR;

  const dimY = floorY + 26;                      // width dimension line
  const dimX = ax + aw + 26;                     // height dimension line

  const old = roomFigure.querySelector("svg");
  if (old) old.remove();
  const svg = `
  <svg viewBox="0 0 ${W} ${H}" role="img"
       aria-label="Wall elevation showing the framed work at ${outer.w} by ${outer.h} millimetres beside a 1700 millimetre figure">
    <!-- floor -->
    <line class="tech-line" x1="${M.l - 14}" y1="${floorY}" x2="${W - M.r + 14}" y2="${floorY}" stroke-width="1.5"/>
    <!-- hang centre datum -->
    <line class="tech-dim" x1="${M.l - 6}" y1="${centreY}" x2="${ax + aw + 12}" y2="${centreY}" stroke-dasharray="5 5"/>
    <text class="tech-dim-text" x="${M.l - 2}" y="${centreY - 6}">hang centre 1450</text>
    <!-- artwork -->
    <rect x="${ax}" y="${ay}" width="${aw}" height="${ah}" fill="${frameHex}"/>
    <rect class="tech-line" x="${ax}" y="${ay}" width="${aw}" height="${ah}" stroke-width="1" fill="none"/>
    <image href="${print.image}" x="${ax + aw * 0.07}" y="${ay + ah * 0.07}"
           width="${aw * 0.86}" height="${ah * 0.86}" preserveAspectRatio="xMidYMid slice"/>
    <!-- width dimension -->
    <line class="tech-dim" x1="${ax}" y1="${dimY}" x2="${ax + aw}" y2="${dimY}"/>
    <line class="tech-dim" x1="${ax}" y1="${dimY - 5}" x2="${ax}" y2="${dimY + 5}"/>
    <line class="tech-dim" x1="${ax + aw}" y1="${dimY - 5}" x2="${ax + aw}" y2="${dimY + 5}"/>
    <text class="tech-dim-text" x="${ax + aw / 2}" y="${dimY + 16}" text-anchor="middle">${outer.w}</text>
    <!-- height dimension -->
    <line class="tech-dim" x1="${dimX}" y1="${ay}" x2="${dimX}" y2="${ay + ah}"/>
    <line class="tech-dim" x1="${dimX - 5}" y1="${ay}" x2="${dimX + 5}" y2="${ay}"/>
    <line class="tech-dim" x1="${dimX - 5}" y1="${ay + ah}" x2="${dimX + 5}" y2="${ay + ah}"/>
    <text class="tech-dim-text" x="${dimX + 8}" y="${ay + ah / 2 + 4}">${outer.h}</text>
    <!-- scale figure, 1700 mm -->
    <circle class="tech-ghost" cx="${figX}" cy="${headCy}" r="${headR}"/>
    <line class="tech-ghost" x1="${figX}" y1="${headCy + headR}" x2="${figX}" y2="${floorY - 260 * PX}"/>
    <line class="tech-ghost" x1="${figX - 90 * PX}" y1="${headCy + headR + 150 * PX}" x2="${figX + 90 * PX}" y2="${headCy + headR + 150 * PX}"/>
    <line class="tech-ghost" x1="${figX}" y1="${floorY - 260 * PX}" x2="${figX - 70 * PX}" y2="${floorY}"/>
    <line class="tech-ghost" x1="${figX}" y1="${floorY - 260 * PX}" x2="${figX + 70 * PX}" y2="${floorY}"/>
    <line class="tech-dim" x1="${figX + 160 * PX}" y1="${floorY - figH}" x2="${figX + 160 * PX}" y2="${floorY}"/>
    <line class="tech-dim" x1="${figX + 160 * PX - 5}" y1="${floorY - figH}" x2="${figX + 160 * PX + 5}" y2="${floorY - figH}"/>
    <line class="tech-dim" x1="${figX + 160 * PX - 5}" y1="${floorY}" x2="${figX + 160 * PX + 5}" y2="${floorY}"/>
    <text class="tech-dim-text" x="${figX + 160 * PX + 8}" y="${floorY - figH / 2 + 4}">1700</text>
  </svg>`;
  roomFigure.insertAdjacentHTML("afterbegin", svg);
}

// Cross-section through the top rail. Known dimensions (face, depth, spacer)
// are dimensioned; the rebate construction is drawn indicatively.
function renderProfile(profile) {
  const PX = 4.2; // px per mm
  const F = profile.faceMm * PX;       // face width (horizontal)
  const D = profile.depthMm * PX;      // depth (vertical, front at top)
  const S = profile.spacerMm * PX;     // shadowbox spacer
  const lip = 8 * PX;                  // wood above the rebate (indicative)
  const rebate = 7 * PX;               // lip overlap onto the stack (indicative)
  const plexi = 3 * PX;
  const pack = 4 * PX;                 // print + mount board (indicative)
  const back = 3 * PX;

  const M = { l: 64, t: 46, r: 16, b: 20 };
  const stackX = F - rebate;           // slabs sit against the rebate
  const slabLen = 148;                 // how far the stack extends inward
  const labelX = M.l + stackX + slabLen + 12;
  const W = labelX + 190 + M.r;
  const H = M.t + D + 46 + M.b;

  const x = (v) => M.l + v;
  const y = (v) => M.t + v;

  // stack layer vertical positions (below the lip)
  let yy = lip;
  const layers = [];
  layers.push({ name: "3 mm plexiglass", y0: yy, h: plexi, cls: "tech-ghost" }); yy += plexi;
  if (S > 0) { layers.push({ name: `${profile.spacerMm} mm spacer`, y0: yy, h: S, cls: "tech-accent" }); yy += S; }
  layers.push({ name: "print · cotton rag, mounted", y0: yy, h: pack, cls: "tech-line" }); yy += pack;
  layers.push({ name: "backing board", y0: yy, h: back, cls: "tech-ghost" }); yy += back;

  // wood: solid lip across the face, then the leg beside the rebate
  const wood = `M ${x(0)} ${y(0)} H ${x(F)} V ${y(lip)} H ${x(stackX)} V ${y(D)} H ${x(0)} Z`;

  const layerRects = layers.map((l) =>
    `<rect class="${l.cls}" x="${x(stackX)}" y="${y(l.y0)}" width="${slabLen}" height="${l.h}" fill="none"/>
     <line class="tech-dim" x1="${x(stackX) + slabLen}" y1="${y(l.y0) + l.h / 2}" x2="${labelX - 4}" y2="${y(l.y0) + l.h / 2}" stroke-dasharray="2 3"/>
     <text class="tech-dim-text" x="${labelX}" y="${y(l.y0) + l.h / 2 + 4}">${l.name}</text>`
  ).join("\n");

  const old = profileFigure.querySelector("svg");
  if (old) old.remove();
  const svg = `
  <svg viewBox="0 0 ${W} ${H}" role="img"
       aria-label="Frame cross-section: ${profile.description}">
    <path class="tech-fill" d="${wood}"/>
    <path class="tech-line" d="${wood}" stroke-width="1.25"/>
    ${layerRects}
    <!-- face width dimension (top) -->
    <line class="tech-dim" x1="${x(0)}" y1="${M.t - 18}" x2="${x(F)}" y2="${M.t - 18}"/>
    <line class="tech-dim" x1="${x(0)}" y1="${M.t - 23}" x2="${x(0)}" y2="${M.t - 13}"/>
    <line class="tech-dim" x1="${x(F)}" y1="${M.t - 23}" x2="${x(F)}" y2="${M.t - 13}"/>
    <text class="tech-dim-text" x="${x(F / 2)}" y="${M.t - 26}" text-anchor="middle">${profile.faceMm} face</text>
    <!-- depth dimension (left) -->
    <line class="tech-dim" x1="${M.l - 22}" y1="${y(0)}" x2="${M.l - 22}" y2="${y(D)}"/>
    <line class="tech-dim" x1="${M.l - 27}" y1="${y(0)}" x2="${M.l - 17}" y2="${y(0)}"/>
    <line class="tech-dim" x1="${M.l - 27}" y1="${y(D)}" x2="${M.l - 17}" y2="${y(D)}"/>
    <text class="tech-dim-text" x="${M.l - 30}" y="${y(D / 2) + 4}" text-anchor="end">${profile.depthMm}</text>
    <!-- front-of-frame datum -->
    <line class="tech-dim" x1="${x(0) - 8}" y1="${y(0)}" x2="${x(stackX) + slabLen + 8}" y2="${y(0)}" stroke-dasharray="5 5"/>
    <text class="tech-dim-text" x="${x(stackX) + slabLen + 8}" y="${y(0) - 6}" text-anchor="end">front of frame</text>
    <!-- wall line (bottom) -->
    <line class="tech-ghost" x1="${x(0) - 8}" y1="${y(D) + 26}" x2="${x(stackX) + slabLen + 8}" y2="${y(D) + 26}"/>
    <text class="tech-dim-text" x="${x(0)}" y="${y(D) + 42}">wall</text>
  </svg>`;
  profileFigure.insertAdjacentHTML("afterbegin", svg);
}

/* --------------------------------------------------------------- helpers */

function field(index, label) {
  const el = document.createElement("div");
  el.className = "field";
  const row = document.createElement("div");
  row.className = "field-label-row";
  const lab = document.createElement("span");
  lab.className = "microlabel";
  lab.textContent = `${index} · ${label}`;
  const value = document.createElement("span");
  value.className = "field-value num";
  row.append(lab, value);
  el.appendChild(row);
  return { el, value };
}

function section(index, title, blurb) {
  const el = document.createElement("section");
  el.className = "section";
  const headEl = document.createElement("div");
  headEl.className = "section-head";
  const lab = document.createElement("span");
  lab.className = "microlabel";
  lab.textContent = index;
  const h2 = document.createElement("h2");
  h2.textContent = title;
  const p = document.createElement("p");
  p.textContent = blurb;
  headEl.append(lab, h2, p);
  const body = document.createElement("div");
  body.className = "section-body";
  el.append(headEl, body);
  return { el, body };
}

update();
