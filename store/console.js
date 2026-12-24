// Fulfilment console — composes the Format Framing order for a Stripe sale.
// Everything stays in the browser; the billing address is remembered in
// localStorage only. Not linked from the storefront.

import {
  loadStore, orientedCm, sizeTextCm, profileFor,
  retailPriceAud, formatAud,
} from "./lib/store-data.mjs";

const { config, frames, activePrints, sizesById } = await loadStore();

const $ = (id) => document.getElementById(id);
const form = {
  work: $("f-work"), size: $("f-size"), finish: $("f-finish"), matte: $("f-matte"),
  qty: $("f-qty"), edition: $("f-edition"), customer: $("f-customer"),
  shipping: $("f-shipping"), phone: $("f-phone"), billing: $("f-billing"),
  coa: $("f-coa"), whitelabel: $("f-whitelabel"), notes: $("f-notes"),
};

const BILLING_KEY = "sv-console-billing";
form.billing.value = localStorage.getItem(BILLING_KEY) || "";
form.billing.addEventListener("input", () => {
  localStorage.setItem(BILLING_KEY, form.billing.value);
});

// ---- selects ---------------------------------------------------------------

for (const p of activePrints) {
  const opt = document.createElement("option");
  opt.value = p.slug;
  opt.textContent = p.title;
  form.work.appendChild(opt);
}
for (const c of frames.colours) {
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = c.label;
  form.finish.appendChild(opt);
}
for (const m of frames.mattes ?? []) {
  const opt = document.createElement("option");
  opt.value = m.id;
  opt.textContent = m.label;
  form.matte.appendChild(opt);
}

function currentPrint() {
  return activePrints.find((p) => p.slug === form.work.value) ?? activePrints[0];
}

function fillSizes() {
  const print = currentPrint();
  const prev = form.size.value;
  form.size.innerHTML = "";
  for (const sizeId of print.sizes) {
    const s = sizesById[sizeId];
    if (!s) continue;
    const opt = document.createElement("option");
    opt.value = sizeId;
    opt.textContent = `${sizeTextCm(s, print.orientation)} — ${s.range}`;
    form.size.appendChild(opt);
  }
  if ([...form.size.options].some((o) => o.value === prev)) form.size.value = prev;
}

// ---- order text ------------------------------------------------------------

function compose() {
  const print = currentPrint();
  const s = sizesById[form.size.value] ?? sizesById[print.sizes[0]];
  const c = frames.colours.find((x) => x.id === form.finish.value) ?? frames.colours[0];
  const m = (frames.mattes ?? []).find((x) => x.id === form.matte.value);
  const qty = Math.max(1, parseInt(form.qty.value, 10) || 1);
  const { w, h } = orientedCm(s, print.orientation);
  const profile = profileFor(frames, s);

  $("v-work").textContent = print.slug;
  $("v-size").textContent = `${w * 10} × ${h * 10} mm`;

  const lines = [
    "FORMAT FRAMING — PRINT & FRAME ORDER",
    "",
    `Work ........... ${print.title}`,
    `File ........... "${print.title}" — shared Dropbox folder (print-ready master)`,
    `Print .......... Giclée, Ilford Prestige Galarie 310gsm cotton rag`,
    `Size ........... ${w} × ${h} cm (${w * 10} × ${h * 10} mm), ${print.orientation ?? "landscape"}`,
    `Frame .......... Victorian Ash, ${c.label} — ${s.range}${profile ? ` (${profile.description})` : ""}`,
    `Matte .......... ${m && m.id !== "no-matte" ? m.label : "None"}`,
    `Glazing ........ Museum-grade plexiglass`,
    `Quantity ....... ${qty}`,
  ];
  if (form.coa.checked) {
    lines.push(`COA ............ Yes — signed sticker, edition no. ${form.edition.value.trim() || "____"}, title + number to back of frame`);
  }
  if (form.whitelabel.checked) {
    lines.push("Packaging ...... White label — no Format Framing branding, please");
  }
  lines.push("");
  lines.push(`BILLING (artist — charge here)`);
  lines.push(form.billing.value.trim() || "[your address — fill in field 10]");
  lines.push("");
  lines.push(`SHIPPING (customer — deliver here)`);
  lines.push(form.customer.value.trim() || "[customer name]");
  lines.push(form.shipping.value.trim() || "[customer address]");
  lines.push(`Phone: ${form.phone.value.trim() || "[customer phone]"}`);
  if (form.notes.value.trim()) {
    lines.push("");
    lines.push(`NOTES`);
    lines.push(form.notes.value.trim());
  }
  $("order-text").textContent = lines.join("\n");

  // economics
  const cost = s.costFramedAud;
  const retail = retailPriceAud(cost, config);
  const orderRetail = retail * qty;
  const fee = orderRetail * 0.017 + 0.3; // Stripe AU domestic, approximate
  const net = orderRetail - cost * qty - fee;
  $("m-cost").textContent = formatAud(cost);
  $("m-retail").textContent = formatAud(retail);
  $("m-fee").textContent = `≈ ${formatAud(Math.round(fee * 100) / 100)}`;
  $("m-net").textContent = `≈ ${formatAud(Math.round(net))}`;
}

form.work.addEventListener("change", () => { fillSizes(); compose(); });
for (const el of Object.values(form)) {
  el.addEventListener("input", compose);
  el.addEventListener("change", compose);
}

$("copy-order").addEventListener("click", async () => {
  const btn = $("copy-order");
  try {
    await navigator.clipboard.writeText($("order-text").textContent);
    btn.textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("order-text"));
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    btn.textContent = "Select + copy";
  }
  setTimeout(() => (btn.textContent = "Copy"), 1600);
});

fillSizes();
compose();
