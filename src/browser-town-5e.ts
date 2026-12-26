/**
 * The between-adventures shop. These fragments join the existing browser page
 * so it shares the sheet, item comparisons and accessible shop controls.
 */
import { HOLDING_LABELS } from "./town-market-5e.js";

export const TOWN_HTML = `
<section id="town-market" class="panel" aria-labelledby="market-title" hidden>
<header id="market-header">
<h2 id="market-title" tabindex="-1">Town market</h2>
<img id="market-stall" src="/market/stall.webp" loading="lazy" width="1440" height="480" alt="A smiling shopkeeper with copper braids welcomes you to a stall of weapons, scrolls and potions.">
<button id="leave-town" type="button" class="secondary">Leave town</button>
</header>
<div id="market-character"></div>
<div id="market-ferry"></div>
<p id="market-error" class="error" role="alert"></p>
<button id="market-retry" type="button" class="secondary" hidden>Retry refresh</button>
<div id="market-views" role="group" aria-label="Browse">
<button type="button" class="secondary" data-list="stock">Stock</button>
<button type="button" class="secondary" data-list="pack">Your possessions</button>
</div>
<div id="market-columns">
<section id="market-stock" aria-labelledby="stock-title">
<div class="market-section-head"><h3 id="stock-title">Stock</h3>
<select id="market-category" aria-label="Category"></select></div>
<div id="stock-items"></div>
</section>
<section id="market-preview" aria-label="Item details"></section>
<section id="market-pack" aria-labelledby="pack-title">
<h3 id="pack-title" tabindex="-1">Your possessions</h3>
<div id="pack-items"></div>
</section>
</div>
</section>`;

export const TOWN_CSS = `
body:has(#town-market:not([hidden])){min-width:0;height:100dvh;display:flex;flex-direction:column}
body:has(#town-market:not([hidden])) :is(main,.masthead){max-width:1540px;width:100%}
body:has(#town-market:not([hidden])) main{display:flex;flex-direction:column;flex:1;min-height:0;margin-bottom:0}
#town-market{flex:1;min-height:0;display:flex;flex-direction:column;gap:var(--space-2);padding:var(--space-3);font:var(--text-sm)/1.45 var(--font-sans);overflow-wrap:anywhere;overflow:auto}
body:has(#town-market:not([hidden])) .masthead :is(button,input,a),#town-market :is(button,select){min-height:44px;min-width:44px}
body:has(#town-market:not([hidden])) .masthead #breadcrumb ol{align-items:center}
body:has(#town-market:not([hidden])) .masthead a{display:inline-flex;align-items:center;justify-content:center}
body:has(#town-market:not([hidden])) .masthead :focus-visible,#market-header :focus-visible{outline:3px solid var(--color-gold);outline-offset:2px}
#market-columns [tabindex="-1"]:focus-visible{outline:3px solid var(--color-focus);outline-offset:2px}
#town-market button:disabled:not([aria-busy=true]){opacity:1;color:var(--color-text-muted);background:var(--color-paper);border:1px dashed var(--color-control-border)}
/* Keep both live regions in the accessibility tree before their first update. */
#market-header #feedback:empty,#market-error:empty{display:block;position:absolute;width:1px;height:1px;clip-path:inset(50%);padding:0;border:0}
#town-market :is(p,h2,h3,h4){margin:0}
#town-market :is(h2,h3){font-family:var(--font-serif)}
.market-section-head,#market-character,#market-views{display:flex;align-items:center;justify-content:space-between;gap:var(--space-2);flex-wrap:wrap}
#market-header{display:grid;grid-template-columns:1fr min(56%,72dvh,750px) 1fr;align-items:center;justify-items:center;background:linear-gradient(0deg,var(--color-night),var(--color-ink),var(--color-night));color:var(--color-on-ink);border-radius:var(--radius-md);box-shadow:inset 0 0 0 3px var(--color-ink),inset 0 0 0 4px var(--color-gold);overflow:hidden;flex:none}
#market-title{text-align:center;font-size:clamp(1.3rem,2.4vw,2.1rem);line-height:1.1}
#market-stall{width:100%;height:clamp(92px,17dvh,180px);object-fit:cover;object-position:50% 41%;mask-image:linear-gradient(to right,transparent,black 10% 90%,transparent)}
#market-header #feedback{grid-column:1/-1;order:1;justify-self:stretch;background:var(--color-ink);color:var(--color-on-ink);border:0;border-top:1px solid var(--color-gold);border-radius:0;text-align:center}
#leave-town{color:var(--color-on-ink);border-color:var(--color-gold)}
#leave-town:hover:not(:disabled){background:var(--color-ink-hover)}
#market-character{padding:0 var(--space-2) var(--space-2);border-bottom:3px double var(--color-panel-border)}
#market-character strong{color:var(--color-ink)}
#market-character .market-purse{color:var(--color-discovery);font-size:var(--text-md)}
#market-ferry:empty,#market-views{display:none}
#market-columns{flex:1;min-height:7rem;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.45fr) minmax(0,.95fr);grid-template-rows:minmax(0,1fr);gap:var(--space-3)}
#market-columns>section{min-width:0;overflow:auto;padding:var(--space-2);scroll-padding:var(--space-2)}
#market-stock{display:flex;flex-direction:column;overflow:hidden}
#market-category{width:auto;max-width:100%;flex:1;margin:0}
#stock-items{overflow:auto;margin:var(--space-1) calc(-1 * var(--space-2)) 0;padding:0 var(--space-2) var(--space-2);scroll-padding:var(--space-2)}
#town-market h4{margin:var(--space-3) 0 var(--space-1);font:600 var(--text-xs) var(--font-sans);text-transform:uppercase;letter-spacing:.08em;color:var(--color-gold-text)}
#town-market .shop-item{border-bottom-color:var(--color-line)}
#town-market .shop-item[aria-pressed=true]{border-color:var(--color-ink);box-shadow:inset 3px 0 var(--color-ink)}
#town-market .shop-price{max-width:45%}
#town-market .shop-name{font-weight:600;flex:1}
.market-art{display:block;position:relative;flex:none;width:40px;aspect-ratio:1}
.market-art img{display:block;width:100%;height:100%}
.market-art img+img{position:absolute;right:0;bottom:0;width:48%;height:48%}
.market-summary,#market-item{display:flex;gap:var(--space-2);align-items:center;color:var(--color-ink);min-width:0}
.market-summary{justify-content:space-between}
#market-item{flex:1;text-wrap:balance;line-height:1.2}
.market-shortcut{flex:none;padding:var(--space-1) var(--space-2)}
.market-shortcut::after{content:" ↓"/""}
#market-item .market-art{width:min(28%,14dvh,140px);filter:drop-shadow(0 3px 3px #4c34192e)}
#town-market small{display:block;font-size:var(--text-xs);font-weight:400;color:var(--color-text-muted)}
#market-preview{background:var(--color-surface);border:1px solid var(--color-panel-border);border-top:4px solid var(--color-gold);border-radius:var(--radius-md);padding:var(--space-3)}
#market-preview>*+*{margin-top:var(--space-2)}
#market-preview .item-stats{line-height:1.45}
.market-trade{display:grid;gap:var(--space-2);padding-top:var(--space-2);border-top:1px solid var(--color-line)}
.market-trade:has(#sale-question){grid-template-columns:repeat(2,minmax(0,1fr))}
.market-trade>strong{grid-column:1/-1}
.market-comparison{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(12rem,100%),1fr));gap:var(--space-2)}
.market-kit{border-top:2px solid var(--color-panel-border);padding-top:var(--space-1)}
.market-kit+.market-kit{border-color:var(--color-gold)}
.market-kit .market-art{display:inline-flex;gap:2px;vertical-align:middle;width:auto;aspect-ratio:auto;margin-right:var(--space-1)}
.market-kit .market-art img{position:static;width:26px;height:26px}
.market-warning{color:var(--color-warning);font-weight:600}
#market-views button[aria-pressed=true]{color:var(--color-on-ink);background:var(--color-ink)}
@media(max-width:960px){
  body:has(#town-market:not([hidden])) main{padding:0 var(--space-1)}
  body:has(#town-market:not([hidden])) .masthead{flex-wrap:wrap;gap:var(--space-1);padding:var(--space-1)}
  body:has(#town-market:not([hidden])) #breadcrumb{display:none}
  body:has(#town-market:not([hidden])) .masthead h1{font-size:clamp(1rem,5vw,1.5rem)}
  body:has(#town-market:not([hidden])) .masthead #sound-volume{width:3rem}
  body:has(#town-market:not([hidden])) .masthead .brand{gap:var(--space-1)}
  #town-market{padding:var(--space-1);margin-bottom:var(--space-1);gap:var(--space-1)}
  #market-header{grid-template-columns:1fr min(52%,100% - 204px,54dvh) 1fr}
  #market-title{font-size:var(--text-lg)}
  #market-stall{height:clamp(64px,12dvh,124px)}
  #leave-town{padding:var(--space-1);max-width:calc(100% - 16px)}
  #market-header #feedback{padding:var(--space-1);font-size:var(--text-xs)}
  #market-character{gap:0 var(--space-2);font-size:var(--text-xs);padding-bottom:var(--space-1)}
  #market-views{display:flex}
  #market-views button{flex:1 1 auto;padding:var(--space-1);transition:none}
  #market-columns{grid-template-columns:minmax(0,1fr)}
  #market-columns:not([data-view=stock]) #market-stock,#market-columns:not([data-view=pack]) #market-pack,#market-columns:not([data-view=detail]) #market-preview{display:none}
}
@media(max-height:480px){
  body:has(#town-market:not([hidden])) .masthead{padding-block:2px}
  #market-stall{height:56px}
  #market-character{font-size:var(--text-xs)}
  #market-character .market-purse{font-size:var(--text-sm)}
  #market-columns{min-height:6rem}
  #market-header #feedback{padding-block:2px}
}
`;

export const TOWN_SCRIPT = String.raw`
const marketPanel = element("town-market");
const holdingLabels = ${JSON.stringify(HOLDING_LABELS)};
const marketColumns = element("market-columns");
const marketCategory = element("market-category");
const marketPreview = element("market-preview");
const marketNarrow = matchMedia("(max-width:960px)");
let town;

function marketView(view) {
  marketColumns.dataset.view = view;
  for (const button of element("market-views").children) {
    button.setAttribute("aria-pressed", String(button.dataset.list === town.list));
  }
}

function marketName(offer) {
  if (offer.kind === "stock" || offer.state === "ammunition") return offer.name;
  return offer.name + " × " + offer.count;
}

function marketSource(offer) {
  if (!offer.source || !town.quote.holdings.some(other => other.id !== offer.id && other.name === offer.name)) return "";
  return offer.source.replaceAll("-", " ").replace("/", " · ");
}

element("market-stall").addEventListener("error", event => {
  event.target.style.opacity = 0;
});

function illustrateMarketItem(node, offer) {
  if (!offer.art?.length) return;
  const art = make("span", undefined, "market-art");
  for (const src of offer.art) {
    const image = make("img");
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => { image.hidden = true; });
    image.src = src;
    art.append(image);
  }
  node.prepend(art);
}

function marketRow(offer) {
  const button = make("button", undefined, "shop-item secondary");
  button.type = "button";
  button.dataset.offer = offer.id;
  button.setAttribute("aria-pressed", String(town.selected[town.list] === offer.id));
  const name = make("span", marketName(offer), "shop-name");
  const source = marketSource(offer);
  if (source) name.append(make("small", source));
  if (offer.reason) name.append(make("small", offer.reason));
  button.append(name);
  illustrateMarketItem(button, offer);
  if (offer.price) {
    const sale = offer.quantity > 1 ? "Sell " + offer.quantity + " · " : "Sell · ";
    button.append(make("span", (offer.kind === "stock" ? "" : sale) + offer.price, "shop-price"));
  }
  button.addEventListener("click", () => {
    town.list = offer.kind === "stock" ? "stock" : "pack";
    town.selected[town.list] = offer.id;
    marketView("detail");
    showMarketOffer(offer);
    element("market-item").focus();
  });
  const row = make("li");
  row.append(button);
  return row;
}

function marketGroups(offers) {
  const groups = [];
  const level = findEntry(town.characterId).sheet.level;
  const group = offer => offer.kind === "stock" && offer.level > level ? "Level " + offer.level + " · " + offer.group : offer.group;
  for (const [label, items] of Map.groupBy(offers, group)) {
    const list = make("ul", undefined, "shop-list");
    list.setAttribute("aria-label", label);
    list.append(...items.map(marketRow));
    groups.push(make("h4", label), list);
  }
  return groups;
}

function marketStock() {
  const level = findEntry(town.characterId).sheet.level;
  return town.quote.offers
    .filter(offer => offer.kind === "stock" && (!marketCategory.value || offer.group === marketCategory.value))
    .sort((a, b) => Math.max(a.level, level) - Math.max(b.level, level));
}

function renderMarketHoldings() {
  const pack = element("pack-items");
  pack.replaceChildren();
  const groups = Map.groupBy(town.quote.holdings, offer => offer.state);
  for (const [state, label] of Object.entries(holdingLabels)) {
    const items = groups.get(state);
    if (items) pack.append(...marketGroups(items));
    else if (state !== "magic") pack.append(make("h4", label), make("p", "No " + label.toLowerCase() + (state === "stowed" ? " gear." : "."), "hint"));
  }
  pack.append(make("p", "Valuables sell at full value. Gear and ammunition sell for up to half price.", "hint"));
}

function returnToMarketList() {
  if (element("market-cancel")) showMarketOffer(selectedMarketOffer());
  marketView(town.list);
  (marketColumns.querySelector('[aria-pressed="true"]') || element(town.list === "stock" ? "market-category" : "pack-title")).focus();
}

function saleName(offer) {
  return offer.quantity === 1 ? offer.name : offer.quantity + " " + offer.item;
}

function confirmMarketSale(offer, action) {
  const trade = action.parentElement;
  const quantity = offer.quantity === 1 ? "1 × " : "";
  const item = [saleName(offer), marketSource(offer)].filter(Boolean).join(" · ");
  const question = make("strong", "Sell " + quantity + item + " for " + offer.price + "? Your purse will be " + offer.purse + ". This sale is permanent.");
  question.id = "sale-question";
  const cancel = make("button", "Cancel", "secondary");
  cancel.id = "market-cancel";
  cancel.addEventListener("click", () => {
    question.remove();
    cancel.remove();
    confirm.replaceWith(action);
    action.focus();
  });
  const confirm = make("button", "Confirm sale", "primary");
  confirm.setAttribute("aria-label", "Confirm sale · " + item);
  confirm.addEventListener("click", event => submitMarketTrade(offer, event));
  for (const button of [cancel, confirm]) button.setAttribute("aria-describedby", question.id);
  action.remove();
  trade.append(question, cancel, confirm);
  cancel.focus();
}

function selectedMarketOffer() {
  const items = town.list === "stock" ? marketStock() : town.quote.holdings;
  return items.find(item => item.id === town.selected[town.list]);
}

function showMarketOffer(offer) {
  for (const button of marketColumns.querySelectorAll("[data-offer]")) {
    button.setAttribute("aria-pressed", String(button.dataset.offer === offer?.id));
  }
  marketPreview.scrollTop = 0;
  if (!offer) {
    marketPreview.replaceChildren(make("p", "Choose an item to see its details.", "hint"));
    return;
  }
  const buying = offer.kind === "stock";
  const price = buying ? " · " + offer.price : offer.price ? " · Sell " + offer.quantity + " for " + offer.price : "";
  const title = make("h3", marketName(offer) + price);
  title.id = "market-item";
  illustrateMarketItem(title, offer);
  title.tabIndex = -1;
  const back = make("button", buying ? "Back to stock" : "Back to possessions", "quiet");
  back.addEventListener("click", returnToMarketList);
  const trade = make("div", undefined, "market-trade");
  const repeat = buying && town.purchase === offer.id;
  const projection = repeat ? "If you buy another: " : "After trade: ";
  const result = offer.reason ? make("p", offer.reason, "market-warning") : make("strong", projection + offer.purse + " · " + carryingText(offer.carrying));
  result.id = "market-result";
  trade.append(result);
  if (offer.price) {
    const label = repeat ? "Buy another for " : buying ? "Buy for " : "Sell for ";
    const action = make("button", label + offer.price, "primary");
    action.id = "market-confirm";
    action.setAttribute("aria-label", action.textContent + " · " + (buying ? offer.name : saleName(offer)));
    action.setAttribute("aria-describedby", result.id);
    action.disabled = Boolean(offer.reason);
    action.addEventListener("click", event => buying ? submitMarketTrade(offer, event) : confirmMarketSale(offer, action));
    trade.append(action);
  }
  const gear = townGearPanels(offer);
  const summary = make("div", undefined, "market-summary");
  summary.append(title);
  if (offer.price || gear.length) {
    const jump = make("button", "Actions", "secondary market-shortcut");
    jump.addEventListener("click", () => {
      // Review the consequences first. Never arm a trade by jumping to it.
      const target = gear[0]?.querySelector("[id^=town-gear-]") ?? result;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    });
    summary.append(jump);
  }
  marketPreview.replaceChildren(
    summary,
    make("p", buying ? "Total purchase weight: " + offer.weight + " lb. " + offer.note : [offer.group, marketSource(offer), offer.note].filter(Boolean).join(" · "), "hint"),
    ...(offer.scroll ? [make("p", titleCase(spellInfo(offer.scroll).summary) + ".")] : []),
    ...(offer.comparison ? marketKits(offer.comparison) : []),
    ...(offer.stats ? statsNodes(offer.stats) : []),
    ...gear,
    trade, back
  );
}

function townGearPanels(offer) {
  if (offer.kind === "stock" && town.purchase !== offer.id) return [];
  const held = offer.kind === "stock"
    ? town.quote.holdings.find(row => row.item === offer.item && row.state === "stowed")
    : offer;
  return (held?.gear ?? []).map(change => townGearPanel(offer, change));
}

function townGearPanel(offer, change) {
  const panel = make("div", undefined, "market-trade");
  if (offer.kind === "holding" && change.comparison) panel.append(...marketKits(change.comparison));
  const outcome = change.reason || (change.stowed.length ? "Stows " + change.stowed.join(", ") + "." : "Keeps all current gear equipped.");
  const note = make("p", outcome, change.reason ? "market-warning" : "hint");
  note.id = "town-gear-" + change.action;
  const button = make("button", titleCase(change.action) + " " + change.name, "primary");
  button.setAttribute("aria-describedby", note.id);
  button.disabled = Boolean(change.reason);
  button.addEventListener("click", event => submitMarketTrade(offer, event, change));
  panel.append(note, button);
  return panel;
}

function marketFerry(entry) {
  const area = element("market-ferry");
  area.replaceChildren();
  if (!library.ferry) return;
  if (entry.ferryCharter) {
    area.append(make("p", "Guild ferry · Permanent charter held. Cross free from level " + library.ferry.level + "."));
  } else {
    const ferry = make("button", "Guild ferry", "secondary");
    ferry.addEventListener("click", () => {
      town.ferry = true;
      leaveTown();
    });
    area.append(ferry);
  }
}

function renderMarket() {
  const entry = findEntry(town.characterId);
  const { sheet, profile } = entry;
  const hands = [profile.attack, profile.lightAttack].filter(Boolean).map(attack => attack.weapon);
  const treasure = sheet.treasure.reduce((total, item) => total + item.value, 0);
  const { weight, capacity } = town.quote.carrying;
  element("market-character").replaceChildren(
    make("strong", sheet.name + " · Level " + sheet.level + " " + entry.className + " · AC " + profile.armorClass + " · " + hands.join(", ")),
    make("strong", "Purse " + entry.purse, "market-purse"),
    make("span", "Carrying " + Math.round(weight * 10) / 10 + " lb" + (capacity === undefined ? "" : " of " + capacity + " lb")),
    make("span", "Unsold treasure " + formatCoins(treasure))
  );
  marketFerry(entry);
  const stock = marketStock();
  element("stock-items").replaceChildren(...marketGroups(stock));
  renderMarketHoldings();
  const offer = selectedMarketOffer();
  showMarketOffer(offer);
  if (!offer) returnToMarketList();
}

// A retry always starts here with a fresh library read, never with another write.
async function refreshMarket(visit, result, saved) {
  const { characterId } = visit;
  const { receipt, notice, gear } = result;
  const retry = element("market-retry");
  retry.hidden = true;
  const error = element("market-error");
  error.textContent = "";
  try {
    const current = saved ?? await request("/api/5e/library");
    if (town !== visit) return;
    library = current;
    if (townUnavailable(characterId)) return;
    const quote = await request(marketPath, { characterId, revision: current.revision });
    if (town !== visit) return;
    visit.quote = quote;
    if (gear && visit.list === "pack") {
      const state = gear.action === "unequip" ? "stowed" : "equipped";
      visit.selected.pack = quote.holdings.find(row => row.state === state && row.item === gear.item)?.id;
    }
  } catch {
    if (town !== visit) return;
    // Stale balances and actions must not contradict a confirmed receipt.
    for (const id of marketFacts) element(id).hidden = true;
    feedback(receipt ?? "");
    error.textContent = (notice ?? (gear ? "Gear saved." : "Trade saved.")) + " Could not refresh offers. Retry to check your saved character.";
    retry.hidden = false;
    retry.onclick = () => refreshMarket(visit, result);
    retry.focus();
    return;
  }
  enableMarket();
  renderMarket();
  element("market-item")?.focus();
  feedback(receipt ?? "");
  if (notice) error.textContent = notice + " Saved character and offers refreshed. Check them before choosing again.";
}

const marketFacts = ["market-character", "market-columns", "market-views", "market-ferry"];

function lockMarket(pending) {
  town.pending = pending;
  for (const id of ["market-columns", "market-views", "market-ferry"]) element(id).inert = pending;
}

function enableMarket() {
  lockMarket(false);
  marketPanel.inert = false;
  element("market-retry").hidden = true;
  element("market-retry").onclick = null;
  for (const id of marketFacts) element(id).hidden = false;
}

async function submitMarketTrade(offer, event, gear) {
  // Even a fast refresh can put another Buy button under the second click.
  if (!town || town.pending || marketPanel.inert || event.detail > 1) return;
  element("market-error").textContent = "";
  const visit = town;
  const { characterId, quote } = visit;
  const key = { characterId, revision: library.revision };
  const busy = gear ? "Changing gear…" : "Trading…";
  setBusy(event.currentTarget, busy);
  lockMarket(true);
  feedback(busy);
  let saved;
  try {
    saved = gear
      ? await request("/api/5e/characters/gear", { ...key, action: gear.action, item: gear.item })
      : await request(marketPath, { ...key, terms: quote.terms, offer: offer.id, price: offer.price });
  } catch (error) {
    if (town !== visit) return;
    const notice = error.status === 409 ? error.message : "No confirmation received for " + (gear?.name ?? offer.name) + ".";
    return refreshMarket(visit, { notice });
  }
  if (town !== visit) return;
  library = saved;
  if (!gear) visit.purchase = offer.kind === "stock" ? offer.id : undefined;
  const receipt = gear
    ? ({ equip: "Equipped ", unequip: "Unequipped ", wield: "Wielded " })[gear.action] + gear.name + ". AC " + findEntry(characterId).profile.armorClass + "."
    : (offer.kind === "stock" ? "Bought " + offer.name : "Sold " + saleName(offer)) + " for " + offer.price + ". Purse: " + findEntry(characterId).purse + ".";
  return refreshMarket(visit, { gear, receipt }, saved);
}

function leaveTown() {
  marketPanel.inert = true;
  if (history.state?.fromSheet) history.back();
  else go("#character-" + town.characterId, true);
}

element("leave-town").addEventListener("click", leaveTown);
document.addEventListener("keydown", event => {
  if (!town || marketPanel.inert || event.key !== "Escape") return;
  if (town.pending) leaveTown();
  else if (element("market-cancel")) element("market-cancel").click();
  else if (marketNarrow.matches && marketColumns.dataset.view === "detail") returnToMarketList();
  else leaveTown();
});
for (const button of element("market-views").children) {
  button.addEventListener("click", () => {
    town.list = button.dataset.list;
    marketView(town.list);
    showMarketOffer(selectedMarketOffer());
  });
}
marketCategory.addEventListener("change", () => {
  const offers = marketStock();
  element("stock-items").replaceChildren(...marketGroups(offers));
  town.list = "stock";
  town.selected.stock = offers[0].id;
  marketView("stock");
  element("stock-items").scrollTop = 0;
  showMarketOffer(offers[0]);
});

visitTown.addEventListener("click", () => {
  setBusy(visitTown, "Opening…");
  go("#town-" + shownSheetId, false, { fromSheet: true });
});

function townUnavailable(characterId) {
  const entry = findEntry(characterId);
  if (entry && !entry.defeated && !entry.session) return false;
  // This redirect already has fresh library data.
  town = undefined;
  go(entry ? "#character-" + characterId : "", true);
  const reason = !entry ? "That character no longer exists." : entry.defeated ? entry.sheet.name + " was defeated." : entry.sheet.name + " is on an adventure.";
  feedback("Town unavailable. " + reason);
  return true;
}

async function openTown(characterId, ticket, refresh) {
  try {
    // The initial page load just read the library. Forward and later visits may follow other tabs' writes.
    if (refresh) {
      const current = await request("/api/5e/library");
      if (ticket !== routeTicket) return;
      library = current;
    }
    if (townUnavailable(characterId)) return;
    const quote = await request(marketPath, { characterId, revision: library.revision });
    if (ticket !== routeTicket) return;
    const entry = findEntry(characterId);
    town = { characterId, quote, list: "stock", selected: { stock: quote.offers[0].id } };
    enableMarket();
    element("market-error").textContent = "";
    const groups = new Set(quote.offers.filter(item => item.kind === "stock").map(item => item.group));
    marketCategory.replaceChildren(new Option("All stock", ""), ...Array.from(groups, group => new Option(group, group)));
    feedback("");
    show("town-market", "Town market", [{ label: entry.sheet.name, hash: "#character-" + characterId }, { label: "Town market" }]);
    marketView("stock");
    renderMarket();
    for (const id of ["stock-items", "market-pack", "market-preview"]) element(id).scrollTop = 0;
    element("market-title").focus();
  } catch (error) {
    if (ticket !== routeTicket) return;
    go("#character-" + characterId, true);
    feedback(error.message);
  }
}
`;
