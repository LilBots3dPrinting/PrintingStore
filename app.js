/* ============================================================
   Little Bot Creations — app.js
   SETUP NOTES
   - PayPal: index.html loads the SDK with client-id=test, PayPal's
     public sandbox demo key. Replace it with your own Client ID
     from developer.paypal.com/dashboard (Live for real payments,
     Sandbox for testing) before this goes live.
   - Images: every product now takes a LIST of images. The first
     one is the picture shown on the card; the rest show up as
     thumbnails in the product pop-up. To add more photos to a
     product, just add more file names to its `images: [...]` list:
         images: ["Macaron.JPG", "Macaron-back.JPG", "Macaron-pink.JPG"]
     Keep the files in the /images folder next to this file.
   - Color pricing: basic colors cost the normal price. Specialty
     and dual/triple colors add $1 (see COLOR_GROUPS below — change
     `surcharge` to change the amount).
   - Custom orders skip the cart entirely and go straight to the
     Google Form, since price and details vary per request.
   ============================================================ */

const ORDER_FORM_URL = "https://forms.gle/sfZcHqLcecstn6UR6";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "bestsellers", label: "Best sellers" },
  { id: "new", label: "New" },
  { id: "fidgets", label: "Fidgets and toys" },
  { id: "desk", label: "Desk and school" },
  { id: "jewelry", label: "Jewelry and accessories" },
  { id: "keychains", label: "Keychains" },
  { id: "gifts", label: "Gifts" },
  { id: "custom", label: "Custom" },
];

/* Price buttons above the grid. A print shows when its price is
   between min and max. Custom orders have no price, so they only
   show under "Everything". */
const BUDGETS = [
  { id: "any", label: "Everything" },
  { id: "low", label: "$5 or less", min: 0, max: 5 },
  { id: "mid", label: "$6 to $10", min: 5.01, max: 10 },
  { id: "high", label: "$12 and up", min: 10.01, max: Infinity },
];

/* These prints come first in the grid, in this order. The rest follow. */
const FEATURED = ["mushroom-keychain", "pancake-clickers", "puffer-jacket-holder", "long-dragon", "name-clicker", "ice-cream-cone", "jewelry-stand-with-tray", "dragon-egg"];

/* Short line under a print's name. Without one here, the card uses the print's note or size. */
const BLURBS = {
  "mushroom-keychain": "On a bead chain",
  "pancake-clickers": "Clicky, creamy or silent",
  "puffer-jacket-holder": "Pens, scissors, markers",
  "long-dragon": "50 inches long",
  "name-clicker": "One button for every letter",
  "ice-cream-cone": "Never melts",
  "jewelry-stand-with-tray": "7 inches tall, with tray",
  "dragon-egg": "Pick any color",
  "keychain-3-custom": "Up to 10 letters",
  "airpod-case": "Tell us your model",
};

/* ============================================================
   Colors — grouped, with a price surcharge per group.
   `hexes` can hold 1, 2 or 3 colors. Two or three make a striped
   swatch so dual/triple colors look like what they are.
   ============================================================ */
const COLOR_GROUPS = [
  {
    id: "basic",
    label: "Basic colors",
    surcharge: 0,
    colors: [
      { name: "Red",        hexes: ["#E63946"] },
      { name: "Light Blue", hexes: ["#7EC8E3"] },
      { name: "Dark Blue",  hexes: ["#1F3A93"] },
      { name: "Green",      hexes: ["#3FA34D"] },
      { name: "Yellow",     hexes: ["#FFC145"] },
      { name: "Orange",     hexes: ["#FF8C42"] },
      { name: "Pink",       hexes: ["#FF6F91"] },
      { name: "Purple",     hexes: ["#9B5DE5"] },
      { name: "Magenta",    hexes: ["#E3008C"] },
      { name: "Black",      hexes: ["#232323"] },
      { name: "White",      hexes: ["#FFFFFF"] },
      { name: "Brown",      hexes: ["#7B4B26"] },
      { name: "Beige",      hexes: ["#E3D5B8"] },
      { name: "Gray",       hexes: ["#9AA0A6"] },
    ],
  },
  {
    id: "specialty",
    label: "Specialty colors",
    surcharge: 1,
    colors: [
      { name: "Gold",        hexes: ["#D4AF37"], shimmer: true },
      { name: "Silk Blue",   hexes: ["#5BA8D8"], shimmer: true },
      { name: "Silk Yellow", hexes: ["#F5DE7A"], shimmer: true },
    ],
  },
  {
    id: "multi",
    label: "Dual & triple colors",
    surcharge: 1,
    colors: [
      { name: "Red/Yellow/Green", hexes: ["#E63946", "#FFC145", "#3FA34D"] },
      { name: "Red/Gold/Purple",  hexes: ["#E63946", "#D4AF37", "#9B5DE5"] },
      { name: "Green/Yellow",     hexes: ["#3FA34D", "#FFC145"] },
      { name: "Teal/Coral",       hexes: ["#2EC4B6", "#FF6B6B"] },
      { name: "Gold/Copper/Blue", hexes: ["#D4AF37", "#B87333", "#3457D5"] },
    ],
  },
];

// Flat lookup list: every color with its group info attached.
const COLORS = COLOR_GROUPS.flatMap(g =>
  g.colors.map(c => ({ ...c, group: g.id, groupLabel: g.label, surcharge: g.surcharge }))
);
const DEFAULT_COLOR = "White";

function colorInfo(name){ return COLORS.find(c => c.name === name) || COLORS[0]; }
function colorSurcharge(name){ return colorInfo(name).surcharge || 0; }
function swatchStyle(c){
  if (c.hexes.length === 1) return `background:${c.hexes[0]}`;
  if (c.hexes.length === 2)
    return `background:linear-gradient(135deg, ${c.hexes[0]} 0 50%, ${c.hexes[1]} 50% 100%)`;
  return `background:linear-gradient(135deg, ${c.hexes[0]} 0 33%, ${c.hexes[1]} 33% 66%, ${c.hexes[2]} 66% 100%)`;
}

/* ============================================================
   Name clicker pricing (from the Clicker Station price sheet):
   2 = $5, 3 = $6, 4 = $8, 5 = $9, 6 = $11, 7 = $13, 8 = $15, 9 = $18, 10 = $20. The name has
   one letter per clicker, so a 5-letter name is 5 clickers = $9.
   ============================================================ */
const CLICKER_BASE = 5.00;   // price for the minimum (2-clicker) name clicker
const CLICKER_STEP = 1.00;   // added for each extra clicker
const CLICKER_MIN = 2;
const CLICKER_MAX = 10;
const CLICKER_PRICES = { 2:5, 3:6, 4:8, 5:9, 6:11, 7:13, 8:15, 9:18, 10:20 };

/* Clicker Station options (every clicker product): click sound + keychain. Woven keychain is +$1. */
const STATION_IDS = new Set(["macaron-clicker","name-clicker","minecraft-clickers","dumpling-clickers","pancake-clickers","cookie-oreo-clickers"]);
const SOUNDS = ["Clicky", "Creamy", "Silent"];
const KEYCHAINS = [{ n: "Color ring", add: 0 }, { n: "Beaded", add: 0 }, { n: "Woven", add: 1 }];
/* Products that come in set colors: no color picker, no "Any color" tag. */
const FIXED_COLOR_IDS = new Set(["butter-keychain","waffle-keychain","mushroom-keychain","game-controller-keychain","hot-dog","fried-egg","ice-cream-cone","macaron-clicker","dumpling-clickers","pancake-clickers","cookie-oreo-clickers","minecraft-clickers","keychain-1","keychain-2"]);
const isFixedColor = p => !!p && FIXED_COLOR_IDS.has(p.id);
const PICK_IDS = new Set(["keychain-1"]);
const isPick = p => !!p && PICK_IDS.has(p.id);
const isStation = p => !!p && STATION_IDS.has(p.id);
let activeOpts = {};
const keychainAdd = n => { const k = KEYCHAINS.find(x => x.n === n); return k ? k.add : 0; };
function clickerPrice(n){ const k = Math.min(CLICKER_MAX, Math.max(CLICKER_MIN, n)); return CLICKER_PRICES[k]; }

/* ============================================================
   Products
   images: [...]     first image shows on the card, rest are thumbnails
   personalize: true customer types a name (max nameMax letters)
   nameClicker: true name clicker — 2–10 clickers, one letter each
   ============================================================ */
const PRODUCTS = [
  { id: "crayon-lipbalm-holder", name: "Crayon Lip Balm Holder", price: 7.00, category: "gifts", images: ["02dd53f5-76bd-4a1d-82bc-26e3c6dc790e.JPG"] },
  { id: "macaron-clicker", name: "Macaron Clicker", price: 5.00, category: "fidgets", images: ["Macaron.JPG"], best: true },
  { id: "name-clicker", name: "Name Clicker", price: CLICKER_BASE, priceFrom: true, category: "fidgets", images: ["clickers-hero.jpg", "name-clicker-james.jpg"], fit: true, personalize: true, nameClicker: true, isNew: true, note: "One clicker per letter" },
  { id: "icecream-lipbalm-holder", name: "Ice Cream Lip Balm Holder", price: 6.00, category: "gifts", images: ["icecream.JPG", "icecream-cone-closed.jpg"], fit: true },
  { id: "expandable-sword", name: "Expandable Sword", price: 15.00, category: "fidgets", images: ["Sword.JPG"], best: true },
  { id: "minecraft-clickers", name: "Minecraft Clickers", price: 6.00, category: "fidgets", images: ["1629894a-6a3f-4a4f-8609-26e7d115ca1b.JPG"] },
  { id: "dumpling-clickers", name: "Dumpling Clickers", price: 6.00, category: "fidgets", images: ["DUmpling.JPG", "IMG_9746.jpg"], opts: [{ key: "sunglasses", label: "Sunglasses?", choices: [{ n: "No sunglasses" }, { n: "With sunglasses" }] }] },
  { id: "pancake-clickers", name: "Pancake Clickers", price: 6.00, category: "fidgets", images: ["Panckakeclicker.JPG"] },
  { id: "cookie-oreo-clickers", name: "Cookies & Oreo Clickers", price: 5.00, category: "fidgets", images: ["051bfb81-ea6b-4c7f-a8e5-2b9d0bf1d23f.JPG"], best: true },
  { id: "fake-iphone", name: "Fake iPhone", price: 7.00, category: "gifts", images: ["Iphone.jpeg"] },
  { id: "keychain-3-custom", name: "Custom Name Keychain", price: 5.00, priceFrom: true, nameTiers: [[4,5],[7,6],[10,7]], category: "keychains", images: ["3doller.jpeg"], personalize: true, nameMax: 10, note: "$5 for 1–4 letters · $6 for 5–7 · $7 for 8–10" },
  { id: "vanity-organizer", name: "Vanity Organizer", price: 10.00, category: "jewelry", images: ["IMG_5659.jpeg"], size: "5.5 inches wide" },
  { id: "spilling-drink", name: "Spilling Drink", price: 12.00, category: "gifts", images: ["Spilling.jpeg"], size: "Height 8 inches, plate diameter 5 inches" },
  { id: "long-dragon", name: "50\" Long Dragon", price: 30.00, category: "fidgets", images: ["dragon.jpeg"], size: "50 inches long", best: true },
  { id: "nurse-pen-holder", name: "Nurse Pen Holder", price: 7.00, category: "desk", images: ["nurse1.jpeg"] },
  { id: "polo-pen-holder", name: "Polo T-Shirt Pen Holder", price: 7.00, category: "desk", images: ["Coller.jpeg"] },
  { id: "shoe-pencil-holder", name: "Shoe Pencil Holder", price: 10.00, category: "desk", images: ["IMG_5604.jpeg"], size: "Length 6 inches, height 3 inches", personalize: true, nameOptional: true, nameAdd: 2, nameMax: 10, note: "$10 plain · $12 with a name" },
  { id: "bookmark-holder", name: "Bookmark Holder", price: 5.00, category: "desk", images: ["BookmarkHolder.jpeg"], note: "Bookmark not included" },
  { id: "dna-pencil-holder", name: "DNA Pencil Holder", price: 8.50, category: "desk", images: ["DNA.jpeg"] },
  { id: "pi-pencil-holder", name: "Pi Pencil Holder", price: 7.00, category: "desk", images: ["Pi.jpeg"] },
  { id: "jewelry-stand", name: "Jewelry Stand", price: 7.00, category: "jewelry", images: ["Jelewry holdger.jpeg"] },
  { id: "world-map-pencil-holder", name: "World Map Pencil Holder", price: 6.50, category: "desk", images: ["World map.jpeg"] },
  { id: "zipper-bookmark", name: "Zipper Bookmark", price: 3.00, category: "desk", images: ["Bookmark.jpeg"] },
  { id: "dragon-fidget", name: "Dragon Fidget", price: 10.00, category: "fidgets", images: ["Dragon fidget toy.jpeg"], size: "15 inches long" },
  { id: "puffer-jacket-holder", name: "Puffer Jacket Holder", price: 10.00, category: "desk", images: ["IMG_5344 2.JPG"], size: "Height 3.25 inches, width 4.5 inches" },
  { id: "dress-utility-holder", name: "Dress Utility Holder", price: 7.00, category: "desk", images: ["IMG_5364.jpeg"], size: "Height 4 inches, width 4.5 inches" },
  { id: "vanity-tray", name: "Vanity Tray", price: 6.00, category: "jewelry", images: ["IMG_5343 2.JPG"] },
  { id: "heart-pencil-holder", name: "Heart Pencil Holder", price: 6.00, category: "desk", images: ["IMG_5144.JPG"] },
  { id: "jewelry-stand-no-tray", name: "Jewelry Stand (No Tray)", price: 8.00, category: "jewelry", images: ["jewellery-stand.jpeg"], size: "Height 7 inches" },
  { id: "jewelry-stand-with-tray", name: "Jewelry Stand (With Tray)", price: 10.00, category: "jewelry", images: ["IMG_5136.JPG"], size: "Height 7 inches, base plate diameter 5.5 inches", best: true },
  { id: "qtip-travel-case", name: "Q-tip Travel Case", price: 3.00, category: "desk", images: ["IMG_5345.JPG"] },
  { id: "airpod-case", name: "AirPod Case", price: 5.00, category: "jewelry", personalize: true, nameFree: true, nameMax: 30, nameLabel: "Which AirPods model?", namePlaceholder: "e.g. AirPods Pro 2, AirPods 3", images: ["IMG_5150 2.JPG"] },
  { id: "toad-pencil-holder", name: "Toad Pencil Holder", price: 6.50, category: "desk", images: ["toad-pencil-holder.jpeg"], size: "Height 3.5 inches, width 3 inches" },
  { id: "heel-makeup-holder", name: "Heel Makeup Holder", price: 8.00, category: "jewelry", images: ["shoe-makeup-holder.jpeg"], size: "Height 5.5 inches, width 5.25 inches" },
  { id: "female-doctor-coat-holder", name: "Female Doctor Coat Pencil Holder", price: 10.00, category: "desk", images: ["doctor-coat-pencil-holder.jpeg"], size: "Height 4 inches, width 4 inches" },
  { id: "male-doctor-coat-holder", name: "Male Doctor Coat Utility Holder", price: 12.00, category: "desk", images: ["Malecoat.jpeg"], size: "Height 4 inches, width 6 inches" },
  { id: "fidget-toy", name: "Spiral Fidget Toy", price: 4.00, priceFrom: true, opts: [{ key: "size", label: "Pick a size", choices: [{ n: "Small", price: 4 }, { n: "Medium", price: 6 }, { n: "Large", price: 10 }] }], category: "fidgets", images: ["IMG_5146.JPG"] },
  { id: "cute-dog", name: "Cute Dog", price: 4.00, category: "fidgets", images: ["CFDBDA3A-682A-4A75-915D-78069C838251.jpg"] },
  { id: "travel-toothbrush-holder", name: "Travel Toothbrush Holder", price: 5.00, category: "jewelry", images: ["Toothbrush holder.jpeg"], size: "Height 8 inches, diameter 1.5 inches" },
  { id: "gift-card-holder", name: "Cute Gift Card Holder", price: 3.00, category: "gifts", images: ["IMG_5361.jpeg"] },
  /* ---- New prints, all $5 ---- */
  { id: "whack-a-mole", name: "Whack-A-Mole Game", price: 12.00, category: "fidgets", images: ["IMG_9758.jpg", "IMG_9759.jpg"], isNew: true },
  { id: "munchables-tray", name: "Munchables Snack Tray", price: 12.00, category: "fidgets", images: ["IMG_9757.jpg"], isNew: true },
  { id: "dragon-egg", name: "Dragon Egg", price: 10.00, category: "gifts", images: ["IMG_9762.jpg"], isNew: true },
  { id: "ice-cream-sword", name: "Ice Cream Cone Fidget Sword", price: 10.00, category: "fidgets", images: ["IMG_9764.jpg"], isNew: true, note: "Twists out into a sword" },
  { id: "ice-cream-cone", name: "Ice Cream Cone", price: 5.00, category: "gifts", images: ["icecream-cone-open.jpg", "icecream-cone-closed.jpg"], fit: true, isNew: true },
  { id: "hot-dog", name: "Hot Dog", price: 5.00, category: "fidgets", images: ["IMG_9745.jpg"], isNew: true },
  { id: "fried-egg", name: "Cute Fried Egg", price: 5.00, category: "fidgets", images: ["IMG_9751.jpg"], isNew: true },
  { id: "puzzle-fidget-ball", name: "Clicky Fidget Ball", price: 4.00, category: "fidgets", images: ["IMG_9752.jpg"], isNew: true },
  { id: "spiral-wave-sculpture", name: "Twisty Spiral Wave", price: 7.00, category: "gifts", images: ["IMG_9744.jpg"], isNew: true },
  { id: "spiral-cone", name: "Spiral Cone Sculpture", price: 6.00, category: "gifts", images: ["IMG_9763.jpg"], isNew: true },
  { id: "game-controller-keychain", name: "Game Controller Keychain", price: 5.00, category: "keychains", images: ["IMG_9747.jpg"], isNew: true },
  { id: "waffle-keychain", name: "Waffle Keychain", price: 5.00, category: "keychains", images: ["IMG_9748.jpg"], isNew: true },
  { id: "mushroom-keychain", name: "Mushroom Keychain", price: 5.00, category: "keychains", images: ["IMG_9749.jpg"], isNew: true },
  { id: "butter-keychain", name: "Butter Stick Keychain", price: 6.00, category: "keychains", images: ["IMG_9750.jpg"], isNew: true },
  { id: "custom-order", name: "Custom Order", price: null, category: "custom", images: ["Customorder.jpeg"], note: "Prices vary based on request" },
];

function imgSrc(file){ return "images/" + encodeURIComponent(file).replace(/%2F/g, "/"); }
function money(n){ return "$" + n.toFixed(2); }
function shortMoney(n){ return Number.isInteger(n) ? "$" + n : money(n); }
function byId(id){ return PRODUCTS.find(p => p.id === id); }
function productImages(p){ return (p.images && p.images.length) ? p.images : []; }
function mainImage(p){ return productImages(p)[0] || ""; }
function nameLimit(p){ return p.nameClicker ? CLICKER_MAX : (p.nameMax || 10); }
function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, ch => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}

/* ============================================================
   Cart state (persisted in localStorage)
   A cart line: { productId, color, qty, note, personalName, clickers }
   ============================================================ */
const CART_KEY = "lbc_cart_v2";
const MAX_PER_ITEM = 10;
const MAX_CART_ITEMS = 20;
let cart = loadCart();

function loadCart(){
  try{
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    // enforce the limits on carts saved before they existed
    const per = {}; let total = 0; const out = [];
    for (const l of parsed){
      if (!l || !PRODUCTS.some(x => x.id === l.productId)) continue;
      const room = Math.min(MAX_PER_ITEM - (per[l.productId] || 0), MAX_CART_ITEMS - total);
      const qty = Math.min(l.qty, room);
      if (qty > 0){ out.push({ ...l, qty }); per[l.productId] = (per[l.productId] || 0) + qty; total += qty; }
    }
    return out;
  }catch(e){ return []; }
}
function saveCart(){
  try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }catch(e){ /* ignore quota/privacy errors */ }
}

// Two lines only merge if product, color, name, clicker count and note all match.
function sameLine(a, b){
  return a.productId === b.productId
    && a.color === b.color
    && (a.personalName || "") === (b.personalName || "")
    && (a.clickers || 0) === (b.clickers || 0)
    && (a.sound || "") === (b.sound || "")
    && (a.keychain || "") === (b.keychain || "")
    && JSON.stringify(a.opts || {}) === JSON.stringify(b.opts || {})
    && (a.note || "").trim() === (b.note || "").trim();
}

/* ============================================================
   Limits: at most 10 of any one print, and 20 items in the cart.
   ============================================================ */
function qtyInCart(productId){ return cart.filter(l => l.productId === productId).reduce((s, l) => s + l.qty, 0); }
function roomFor(productId){ return Math.max(0, Math.min(MAX_PER_ITEM - qtyInCart(productId), MAX_CART_ITEMS - cartCount())); }
function limitMessage(productId){
  if (cartCount() >= MAX_CART_ITEMS) return "Your cart is full: the limit is " + MAX_CART_ITEMS + " items.";
  return "Limit reached: you can order up to " + MAX_PER_ITEM + " of each print.";
}
function toast(msg){
  let t = document.getElementById("lbcToast");
  if (!t){
    t = document.createElement("div"); t.id = "lbcToast"; t.setAttribute("role", "status");
    t.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#12291F;color:#fff;padding:14px 22px;border-radius:10px;font:600 1rem 'Bricolage Grotesque',system-ui,sans-serif;box-shadow:0 10px 24px rgba(27,31,59,.3);z-index:300;max-width:90vw;text-align:center;transition:opacity .2s";
    document.body.appendChild(t);
  }
  t.textContent = msg; t.style.opacity = "1";
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.style.opacity = "0"; }, 3200);
}

// Returns how many were actually added (0 if a limit blocked it).
function addToCart(line){
  const room = roomFor(line.productId);
  const qty = Math.min(line.qty, room);
  if (qty <= 0){ toast(limitMessage(line.productId)); return 0; }
  line = { ...line, qty };
  const existing = cart.find(l => sameLine(l, line));
  if (existing){ existing.qty += line.qty; }
  else { cart.push(line); }
  saveCart();
  renderCart();
  return qty;
}
function updateLineQty(index, delta){
  if (delta > 0 && roomFor(cart[index].productId) < delta){ toast(limitMessage(cart[index].productId)); return; }
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart();
  renderCart();
}
function removeLine(index){
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

// One unit of a cart line: base price (or clicker price) + color surcharge.
function unitPrice(line){
  const p = byId(line.productId);
  if (!p || p.price === null) return 0;
  let base = p.nameClicker ? clickerPrice(line.clickers || CLICKER_MIN) : p.price;
  if (p.nameTiers && line.personalName){ const n = line.personalName.length; const t = p.nameTiers.find(x => n <= x[0]) || p.nameTiers[p.nameTiers.length - 1]; base = t[1]; }
  if (p.opts) for (const g of p.opts){ const c = g.choices.find(x => x.n === (line.opts || {})[g.key]) || g.choices[0]; if (c.price != null) base = c.price; if (c.add) base += c.add; }
  if (p.nameOptional && line.personalName) base += p.nameAdd;
  return base + colorSurcharge(line.color) + (isStation(p) ? keychainAdd(line.keychain) : 0);
}
function linePrice(line){ return unitPrice(line) * line.qty; }
function cartTotal(){ return cart.reduce((sum, line) => sum + linePrice(line), 0); }
function cartCount(){ return cart.reduce((sum, line) => sum + line.qty, 0); }

// Short description of a line, reused in the cart, checkout and PayPal.
function lineOptions(line){
  const p = byId(line.productId);
  const fixed = isFixedColor(p);
  const bits = fixed ? [] : [line.color];
  if (!fixed && colorSurcharge(line.color) > 0) bits.push("+" + money(colorSurcharge(line.color)));
  if (p && p.nameClicker) bits.push(`${line.clickers} letter click${line.clickers === 1 ? "" : "s"}`);
  if (isStation(p) && line.sound) bits.push(`Sound: ${line.sound}`);
  if (isStation(p) && line.keychain) bits.push(`Keychain: ${line.keychain}` + (keychainAdd(line.keychain) ? ` +${money(keychainAdd(line.keychain))}` : ""));
  if (p && p.opts) for (const g of p.opts){ const v = (line.opts || {})[g.key] || g.choices[0].n; bits.push(`${g.label.replace(/\?$/, "")}: ${v}`); }
  if (line.personalName) bits.push(p && p.nameFree ? `${p.nameLabel.replace(/\?$/, "")}: ${line.personalName}` : `Name: “${line.personalName}”`);
  return bits.join(" · ");
}

/* ============================================================
   Rendering: product cards
   ============================================================ */
function cardBlurb(p){
  return BLURBS[p.id] || p.note || p.size || (p.personalize ? "Add a name" : isStation(p) ? "Pick your click sound" : isFixedColor(p) ? "" : "Pick any color");
}
function productCardHTML(p){
  const custom = p.id === "custom-order";
  const price = p.price === null ? "Prices vary" : (p.priceFrom ? `<small>From</small> ${shortMoney(p.price)}` : shortMoney(p.price));
  return `
  <article class="product-card" data-id="${p.id}">
    <span class="tag-slot" aria-hidden="true"></span>
    <div class="card-media" data-open="${p.id}">
      <img class="${p.fit ? "fit" : ""}" src="${imgSrc(mainImage(p))}" alt="${esc(p.name)}" width="400" height="400" loading="lazy" decoding="async">
    </div>
    <div class="card-body">
      <h3>${esc(p.name)}</h3>
      <p class="card-meta">${esc(cardBlurb(p))}</p>
      <div class="card-foot">
        <span class="card-price${p.price === null ? " small" : ""}">${price}</span>
        <button class="card-cta" data-open="${p.id}" aria-label="${custom ? "Ask for a custom order" : "Choose " + esc(p.name)}">${custom ? "Ask" : "Choose"}</button>
      </div>
    </div>
  </article>`;
}

const state = { category: "all", budget: "any", query: "" };

function renderFilters(){
  document.getElementById("budgetRow").innerHTML = BUDGETS.map(b =>
    `<button type="button" class="budget" data-budget="${b.id}" aria-pressed="${b.id === state.budget}">${b.label}</button>`).join("");
  document.getElementById("categoryPills").innerHTML = CATEGORIES.map(c =>
    `<button type="button" class="pill" data-cat="${c.id}" aria-pressed="${c.id === state.category}">${c.label}</button>`).join("");
}
function markFilters(){
  document.querySelectorAll("[data-budget]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.budget === state.budget)));
  document.querySelectorAll("[data-cat]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === state.category)));
}
document.getElementById("budgetRow").addEventListener("click", (e) => {
  const b = e.target.closest("[data-budget]");
  if (b){ state.budget = b.dataset.budget; markFilters(); renderGrid(); }
});
document.getElementById("categoryPills").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cat]");
  if (b){ state.category = b.dataset.cat; markFilters(); renderGrid(); }
});
document.getElementById("resetFilters").addEventListener("click", () => {
  state.category = "all"; state.budget = "any"; state.query = "";
  document.getElementById("searchInput").value = "";
  markFilters(); renderGrid();
});

const featuredRank = p => { const i = FEATURED.indexOf(p.id); return i < 0 ? FEATURED.length : i; };

function renderGrid(){
  const q = state.query.trim().toLowerCase();
  const budget = BUDGETS.find(b => b.id === state.budget);
  const filtered = PRODUCTS.filter(p => {
    const inCategory =
      state.category === "all" ||
      (state.category === "bestsellers" ? p.best : state.category === "new" ? p.isNew : p.category === state.category);
    const inBudget = budget.id === "any" || (p.price !== null && p.price >= budget.min && p.price <= budget.max);
    return inCategory && inBudget && (!q || p.name.toLowerCase().includes(q));
  }).sort((a, b) => featuredRank(a) - featuredRank(b));

  document.getElementById("productGrid").innerHTML = filtered.map(productCardHTML).join("");
  document.getElementById("noResults").hidden = filtered.length !== 0;
  document.getElementById("resultCount").textContent = `${filtered.length} print${filtered.length === 1 ? "" : "s"} shown`;
}

/* ============================================================
   Product modal — photos, color, name, clickers, note, quantity
   ============================================================ */
const productModal = document.getElementById("productModal");
let activeProduct = null;
let activeColor = DEFAULT_COLOR;
let activeQty = 1;
let activeImageIndex = 0;
let activeName = "";
let activeClickers = CLICKER_MIN;
let activeNote = "";
let activeSound = SOUNDS[0];
let activeKeychain = KEYCHAINS[0].n;

function openProductModal(id){
  const p = byId(id);
  if (!p) return;

  if (p.id === "custom-order"){
    window.open(ORDER_FORM_URL, "_blank", "noopener");
    return;
  }

  activeProduct = p;
  activeColor = DEFAULT_COLOR;
  activeQty = 1;
  activeImageIndex = 0;
  activeName = "";
  activeClickers = CLICKER_MIN;
  activeNote = "";
  activeSound = SOUNDS[0];
  activeKeychain = KEYCHAINS[0].n;
  activeOpts = {}; (p.opts || []).forEach(g => activeOpts[g.key] = g.choices[0].n);

  document.getElementById("modalCategory").textContent =
    CATEGORIES.find(c => c.id === p.category)?.label.replace(/^\p{Emoji}\s*/u, "") || "";
  document.getElementById("modalName").textContent = p.name;

  const sizeEl = document.getElementById("modalSize");
  if (p.size){ sizeEl.hidden = false; sizeEl.textContent = p.size; }
  else { sizeEl.hidden = true; }

  renderGallery();
  renderColorSwatches();
  { const cp = document.querySelector(".color-picker"); if (cp) cp.hidden = isFixedColor(p); }
  renderPersonalize();
  renderStation();
  document.getElementById("itemNote").value = "";
  document.getElementById("qtyValue").textContent = activeQty;
  updateModalPrice();
  setPreviewTint();

  productModal.classList.add("open");
  productModal.setAttribute("aria-hidden", "false");
}

function closeProductModal(){
  productModal.classList.remove("open");
  productModal.setAttribute("aria-hidden", "true");
  activeProduct = null;
}

/* ---------- photos ---------- */
function renderGallery(){
  const p = activeProduct;
  const shots = productImages(p);
  const main = document.getElementById("modalImage");
  main.src = imgSrc(shots[activeImageIndex] || "");
  main.alt = p.name;
  main.classList.toggle("fit", !!p.fit);

  const thumbs = document.getElementById("modalThumbs");
  if (shots.length < 2){
    thumbs.innerHTML = "";
    thumbs.hidden = true;
    return;
  }
  thumbs.hidden = false;
  thumbs.innerHTML = shots.map((file, i) => `
    <button class="thumb${i === activeImageIndex ? " selected" : ""}" data-thumb="${i}" aria-label="Photo ${i + 1} of ${shots.length}">
      <img src="${imgSrc(file)}" alt="" width="58" height="58" loading="lazy" decoding="async">
    </button>`).join("");
}

/* ---------- colors ---------- */
function renderColorSwatches(){
  const wrap = document.getElementById("colorSwatches");
  wrap.innerHTML = COLOR_GROUPS.map(g => `
    <div class="color-group">
      <p class="color-group-label">${g.label}${g.surcharge ? ` <span class="surcharge-tag">+${money(g.surcharge)}</span>` : ""}</p>
      <div class="swatch-row">
        ${g.colors.map(c => `
          <button class="swatch${c.name === activeColor ? " selected" : ""}${c.shimmer ? " shimmer" : ""}"
                  style="${swatchStyle(c)}" data-color="${esc(c.name)}"
                  aria-label="${esc(c.name)}${g.surcharge ? ", plus one dollar" : ""}" title="${esc(c.name)}"></button>`).join("")}
      </div>
    </div>`).join("");

  const sur = colorSurcharge(activeColor);
  document.getElementById("selectedColorName").textContent =
    activeColor + (sur ? ` (+${money(sur)})` : "");
}

function setPreviewTint(){
  const c = colorInfo(activeColor);
  const preview = document.getElementById("modalPreview");
  preview.style.background = (c && !isFixedColor(activeProduct)) ? c.hexes[0] + "26" : "";
}

/* ---------- name / clickers ---------- */
function renderPersonalize(){
  const p = activeProduct;
  const block = document.getElementById("personalizeBlock");
  const clickerBlock = document.getElementById("clickerBlock");
  const input = document.getElementById("nameInput");

  if (!p.personalize){
    block.hidden = true;
    clickerBlock.hidden = true;
    return;
  }

  block.hidden = false;
  input.value = "";
  input.maxLength = nameLimit(p);
  input.placeholder = p.namePlaceholder || (p.nameClicker ? "e.g. AARUSH" : "e.g. Aarush");
  const lab = block.querySelector(".picker-label");
  if (lab) lab.textContent = p.nameLabel || (p.nameOptional ? `Add a name (+${money(p.nameAdd)}) — optional` : "Add your name");

  if (p.nameClicker){
    clickerBlock.hidden = false;
    activeClickers = CLICKER_MIN;
    document.getElementById("clickerValue").textContent = activeClickers;
  } else {
    clickerBlock.hidden = true;
  }
  updateNameHint();
}

function updateNameHint(){
  const p = activeProduct;
  if (!p || !p.personalize) return;
  const hint = document.getElementById("nameHint");
  const limit = nameLimit(p);

  if (p.nameClicker){
    const need = activeClickers;
    const have = activeName.length;
    if (have === 0){
      hint.textContent = `Type a name with up to ${CLICKER_MAX} letters — you get one clicker per letter.`;
      hint.className = "name-hint";
    } else if (have !== need){
      hint.textContent = `“${activeName}” has ${have} letter${have === 1 ? "" : "s"} but you picked ${need} clicker${need === 1 ? "" : "s"}. Make them match.`;
      hint.className = "name-hint warn";
    } else {
      hint.textContent = `${need} letter${need === 1 ? "" : "s"}, ${need} clicker${need === 1 ? "" : "s"} — that works.`;
      hint.className = "name-hint ok";
    }
  } else if (p.nameFree){
    hint.textContent = "We need this so the case fits.";
    hint.className = "name-hint";
  } else if (p.nameOptional && !activeName.length){
    hint.textContent = `Leave blank for the plain one (${money(p.price)}).`;
    hint.className = "name-hint";
  } else {
    hint.textContent = `${activeName.length} of ${limit} letters used`;
    hint.className = "name-hint";
  }
}

// Clicker count follows the name length, so the price always matches the letters.
function syncClickersToName(){
  if (!activeProduct || !activeProduct.nameClicker) return;
  if (activeName.length >= CLICKER_MIN && activeName.length <= CLICKER_MAX){
    activeClickers = activeName.length;
    document.getElementById("clickerValue").textContent = activeClickers;
  }
}

const CUSTOM_CHARS = [{ n: "Fire", e: "🔥" }, { n: "Flower", e: "🌸" }, { n: "Heart", e: "❤️" }, { n: "Paw", e: "🐾" }, { n: "Cat", e: "🐱" }, { n: "Sports", e: "⚽" }, { n: "Apple", e: "🍎" }, { n: "Strawberry", e: "🍓" }, { n: "Star", e: "⭐" }, { n: "Music", e: "🎵" }, { n: "Airplane", e: "✈️" }, { n: "Bike", e: "🚲" }, { n: "Coffee", e: "☕" }, { n: "Candy", e: "🍬" }];
function renderStation(){
  const box = document.getElementById("stationBlock");
  const note = document.getElementById("itemNote"), cc = document.getElementById("customCharBlock");
  if (note) note.placeholder = isPick(activeProduct) ? "e.g. the blue bear in the top row" : (activeProduct && activeProduct.nameClicker) ? "e.g. heart on the 2nd clicker, fire on the last one" : isStation(activeProduct) ? "e.g. the colors you want, or it's a gift" : "e.g. make the eyes black, or it's a birthday gift";
  if (cc && isPick(activeProduct)){ cc.hidden = false; cc.innerHTML = `<strong>Pick one from the image.</strong> Look at the photo, choose the keychain you want, and tell us which one in the notes below (for example: “the blue bear in the top row”).`; }
  else if (cc){ const nc = !!(activeProduct && activeProduct.nameClicker); cc.hidden = !nc; if (!nc) cc.innerHTML = ""; else cc.innerHTML = `<div><strong>Want a custom character?</strong> Write it in the notes below and tell us <strong>which place</strong> to put it (for example: “heart on the 2nd clicker”). Tap a character to add it to your notes, then fill in the place (and for sports, which sport).</div><div class="char-grid">${CUSTOM_CHARS.map(c => `<button type="button" class="char-chip" data-char="${c.n}"><span class="char-ico">${c.e}</span><span>${c.n}</span></button>`).join("")}</div>`; }
  if (!box) return;
  if (!isStation(activeProduct) && !(activeProduct && activeProduct.opts)){ box.hidden = true; box.innerHTML = ""; return; }
  box.hidden = false;
  const chip = (grp, val, label, on) => `<button type="button" class="opt-chip${on ? " on" : ""}" data-grp="${grp}" data-val="${val}">${label}</button>`;
  const optsHTML = ((activeProduct && activeProduct.opts) || []).map(g => `<p class="picker-label">${esc(g.label)}</p><div class="opt-chips">${g.choices.map(c => chip("opt:" + g.key, c.n, c.n + (c.price != null ? ` — ${money(c.price)}` : c.add ? ` +${money(c.add)}` : ""), activeOpts[g.key] === c.n)).join("")}</div>`).join("");
  if (!isStation(activeProduct)){ box.innerHTML = optsHTML; return; }
  box.innerHTML = optsHTML +
    `<p class="picker-label">Pick your click sound</p><div class="opt-chips">${SOUNDS.map(s => chip("sound", s, s, s === activeSound)).join("")}</div>` +
    `<p class="picker-label">Pick your keychain</p><div class="opt-chips">${KEYCHAINS.map(k => chip("keychain", k.n, k.n + (k.add ? ` +${money(k.add)}` : ""), k.n === activeKeychain)).join("")}</div>`;
}
document.addEventListener("click", (e) => {
  const ch = e.target.closest(".char-chip");
  if (ch && activeProduct){
    const ta = document.getElementById("itemNote");
    ta.value = (ta.value.trim() ? ta.value.trim() + ", " : "") + ch.dataset.char.toLowerCase() + " on clicker #";
    activeNote = ta.value; ta.focus();
    if (isPick(activeProduct)) updateModalPrice();
    return;
  }
  const b = e.target.closest(".opt-chip");
  if (!b || !activeProduct) return;
  if (b.dataset.grp.startsWith("opt:")) activeOpts[b.dataset.grp.slice(4)] = b.dataset.val; else if (b.dataset.grp === "sound") activeSound = b.dataset.val; else activeKeychain = b.dataset.val;
  renderStation();
  updateModalPrice();
});

function updateModalPrice(){
  const p = activeProduct;
  if (!p) return;
  const unit = unitPrice({ productId: p.id, color: activeColor, qty: 1, clickers: activeClickers, keychain: activeKeychain, personalName: p.personalize ? activeName.trim() : "", opts: activeOpts });
  const sur = colorSurcharge(activeColor);

  let breakdown = "";
  if (p.nameClicker) breakdown = `${activeClickers} letter click${activeClickers === 1 ? "" : "s"}`;
  if (isStation(p) && keychainAdd(activeKeychain)) breakdown += (breakdown ? " · " : "") + `${activeKeychain.toLowerCase()} keychain +${money(keychainAdd(activeKeychain))}`;
  if (sur) breakdown += (breakdown ? " · " : "") + `${colorInfo(activeColor).groupLabel.toLowerCase()} +${money(sur)}`;

  document.getElementById("modalPrice").innerHTML =
    money(unit) + (breakdown ? ` <span class="price-breakdown">${breakdown}</span>` : "");

  // Add to cart stays off until a personalized product has a valid name.
  const btn = document.getElementById("addToCartBtn");
  const check = validate();
  btn.disabled = !check.ok;
  btn.textContent = check.message;
}

function validate(){
  const p = activeProduct;
  if (!p) return { ok: false, message: "Add to cart" };
  if (roomFor(p.id) < 1) return { ok: false, message: cartCount() >= MAX_CART_ITEMS ? "Cart is full (20 max)" : "Limit reached (10 max)" };
  if (p.personalize && !p.nameOptional && activeName.trim().length === 0)
    return { ok: false, message: p.nameFree ? "Tell us your model first" : "Type a name first" };
  if (isPick(p) && activeNote.trim().length === 0)
    return { ok: false, message: "Tell us which one in the notes" };
  if (p.nameClicker && activeName.trim().length !== activeClickers)
    return { ok: false, message: "Letters must match clickers" };
  return { ok: true, message: "Add to cart" };
}

/* ---------- modal events ---------- */
document.addEventListener("click", (e) => {
  const openBtn = e.target.closest("[data-open]");
  if (openBtn){ openProductModal(openBtn.dataset.open); return; }

  if (!productModal.classList.contains("open")) return;

  const swatch = e.target.closest(".swatch");
  if (swatch){
    activeColor = swatch.dataset.color;
    renderColorSwatches();
    setPreviewTint();
    updateModalPrice();
    return;
  }

  const thumb = e.target.closest("[data-thumb]");
  if (thumb){
    activeImageIndex = Number(thumb.dataset.thumb);
    renderGallery();
    return;
  }
});

document.getElementById("nameInput").addEventListener("input", (e) => {
  activeName = e.target.value.replace(/\s+/g, " ").trimStart();
  e.target.value = activeName;
  syncClickersToName();
  updateNameHint();
  updateModalPrice();
});

document.getElementById("clickerPlus").addEventListener("click", () => {
  activeClickers = Math.min(CLICKER_MAX, activeClickers + 1);
  document.getElementById("clickerValue").textContent = activeClickers;
  updateNameHint();
  updateModalPrice();
});
document.getElementById("clickerMinus").addEventListener("click", () => {
  activeClickers = Math.max(CLICKER_MIN, activeClickers - 1);
  document.getElementById("clickerValue").textContent = activeClickers;
  updateNameHint();
  updateModalPrice();
});

document.getElementById("itemNote").addEventListener("input", (e) => {
  activeNote = e.target.value;
  if (isPick(activeProduct)) updateModalPrice();
});

document.getElementById("closeProductModal").addEventListener("click", closeProductModal);
document.getElementById("qtyPlus").addEventListener("click", () => {
  if (activeProduct && activeQty >= roomFor(activeProduct.id)){ toast(limitMessage(activeProduct.id)); return; }
  activeQty += 1;
  document.getElementById("qtyValue").textContent = activeQty;
});
document.getElementById("qtyMinus").addEventListener("click", () => {
  activeQty = Math.max(1, activeQty - 1);
  document.getElementById("qtyValue").textContent = activeQty;
});

document.getElementById("addToCartBtn").addEventListener("click", () => {
  if (!activeProduct || !validate().ok) return;
  const added = addToCart({
    productId: activeProduct.id,
    color: activeColor,
    qty: activeQty,
    note: activeNote.trim(),
    personalName: activeProduct.personalize ? activeName.trim() : "",
    clickers: activeProduct.nameClicker ? activeClickers : 0,
    sound: isStation(activeProduct) ? activeSound : "",
    keychain: isStation(activeProduct) ? activeKeychain : "",
    opts: activeProduct.opts ? { ...activeOpts } : undefined,
  });
  if (!added) return;
  if (added < activeQty) toast("Only " + added + " added: " + limitMessage(activeProduct.id));
  closeProductModal();
  openCart();
});

/* ============================================================
   Cart drawer
   ============================================================ */
const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");

function openCart(){
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  overlay.classList.add("open");
}
function closeCart(){
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  overlay.classList.remove("open");
}

function renderCart(){
  const itemsWrap = document.getElementById("cartItems");
  const emptyMsg = document.getElementById("emptyCartMsg");
  const footer = document.getElementById("cartFooter");
  const countBadge = document.getElementById("cartCount");
  const cartBtn = document.getElementById("cartToggle");

  const count = cartCount();
  countBadge.textContent = count;
  cartBtn.setAttribute("aria-label", `Open cart, ${count} item${count === 1 ? "" : "s"}`);

  if (cart.length === 0){
    itemsWrap.innerHTML = "";
    emptyMsg.hidden = false;
    footer.hidden = true;
    return;
  }
  emptyMsg.hidden = true;
  footer.hidden = false;

  itemsWrap.innerHTML = cart.map((line, i) => {
    const p = byId(line.productId);
    if (!p) return "";
    const hasNote = Boolean((line.note || "").trim());
    return `
    <div class="cart-item${hasNote ? " note-open" : ""}">
      <img src="${imgSrc(mainImage(p))}" alt="${esc(p.name)}" width="64" height="64" decoding="async">
      <div>
        <p class="cart-item-name">${esc(p.name)}</p>
        <p class="cart-item-meta">${esc(lineOptions(line))}</p>
        <div class="cart-item-controls">
          <button data-qty-minus="${i}" aria-label="Decrease quantity">−</button>
          <span>${line.qty}</span>
          <button data-qty-plus="${i}" aria-label="Increase quantity">+</button>
        </div>
        <button class="note-toggle" data-note-toggle="${i}">${hasNote ? "Edit note" : "Add a note"}</button>
        <textarea class="cart-note-input" data-note="${i}" rows="2"
          placeholder="Anything I should know about this one?"
          aria-label="Note for ${esc(p.name)}">${esc(line.note || "")}</textarea>
      </div>
      <div>
        <p class="cart-item-price">${money(linePrice(line))}</p>
        <button class="cart-item-remove" data-remove="${i}">Remove</button>
      </div>
    </div>`;
  }).join("");

  document.getElementById("cartSubtotal").textContent = money(cartTotal());
}

const cartItemsEl = document.getElementById("cartItems");
cartItemsEl.addEventListener("click", (e) => {
  const plus = e.target.closest("[data-qty-plus]");
  const minus = e.target.closest("[data-qty-minus]");
  const remove = e.target.closest("[data-remove]");
  const noteBtn = e.target.closest("[data-note-toggle]");
  if (plus) updateLineQty(Number(plus.dataset.qtyPlus), 1);
  if (minus) updateLineQty(Number(minus.dataset.qtyMinus), -1);
  if (remove) removeLine(Number(remove.dataset.remove));
  if (noteBtn){
    const item = noteBtn.closest(".cart-item");
    item.classList.toggle("note-open");
    if (item.classList.contains("note-open")) item.querySelector(".cart-note-input").focus();
  }
});
// Notes save as you type — no re-render, so the cursor stays where it is.
cartItemsEl.addEventListener("input", (e) => {
  const box = e.target.closest("[data-note]");
  if (!box) return;
  const i = Number(box.dataset.note);
  if (cart[i]){ cart[i].note = box.value; saveCart(); }
});

document.getElementById("cartToggle").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
overlay.addEventListener("click", () => { closeCart(); closeAllModals(); });

/* ============================================================
   Checkout + PayPal
   ============================================================ */
const checkoutModal = document.getElementById("checkoutModal");
const successModal = document.getElementById("successModal");
let paypalRendered = false;

function openCheckout(){
  if (cart.length === 0) return;
  const summary = document.getElementById("checkoutSummary");
  summary.innerHTML = cart.map(line => {
    const p = byId(line.productId);
    if (!p) return "";
    const note = (line.note || "").trim();
    return `<div class="checkout-line">
      <span>${esc(p.name)} × ${line.qty}<br><small>${esc(lineOptions(line))}</small>${note ? `<br><small class="checkout-note-line">Note: ${esc(note)}</small>` : ""}</span>
      <span>${money(linePrice(line))}</span>
    </div>`;
  }).join("");
  document.getElementById("checkoutTotal").textContent = money(cartTotal());

  closeCart();
  checkoutModal.classList.add("open");
  checkoutModal.setAttribute("aria-hidden", "false");
  renderPaypalButtons();
}
function closeCheckout(){
  checkoutModal.classList.remove("open");
  checkoutModal.setAttribute("aria-hidden", "true");
}

/* ============================================================
   Order emails
   Every paid order is emailed to the shop owner through FormSubmit
   (free, no server needed). FIRST TIME ONLY: the first order sends
   an "Activate FormSubmit" email to this address — open it and click
   Activate, or no order emails will arrive. After activating,
   FormSubmit gives you a random code you can paste in place of the
   email address below so the address isn't visible in the site code.
   ============================================================ */
const ORDER_EMAIL = "lilbots3dprinting@gmail.com";
const ORDER_EMAIL_ENDPOINT = "https://formsubmit.co/ajax/" + ORDER_EMAIL;

function sendOrderEmail(details, lines, total){
  try{
    const payer = details.payer || {};
    const name = payer.name ? `${payer.name.given_name || ""} ${payer.name.surname || ""}`.trim() : "";
    const ship = (details.purchase_units && details.purchase_units[0] && details.purchase_units[0].shipping) || null;
    const addr = ship && ship.address
      ? [ship.name && ship.name.full_name, ship.address.address_line_1, ship.address.address_line_2,
         [ship.address.admin_area_2, ship.address.admin_area_1, ship.address.postal_code].filter(Boolean).join(", "),
         ship.address.country_code].filter(Boolean).join(" · ")
      : "Not provided";
    const payload = {
      _subject: `New order ${money(total)} — Little Bot Creations`,
      _template: "table",
      _captcha: "false",
      "Order ID (PayPal)": details.id || "",
      "Total paid": money(total),
      "Customer": name || "Not provided",
      email: payer.email_address || "",          // FormSubmit uses this as Reply-To
      "Ship to": addr,
      "Order time": new Date().toLocaleString(),
    };
    lines.forEach((line, i) => {
      const p = byId(line.productId);
      const note = (line.note || "").trim();
      payload[`Item ${i + 1}`] =
        `${p ? p.name : line.productId} × ${line.qty} — ${lineOptions(line)} — ${money(linePrice(line))}` +
        (note ? ` — Note: "${note}"` : "");
    });
    // keepalive lets the email go out even if the buyer closes the page right away
    fetch(ORDER_EMAIL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(err => console.error("Order email failed:", err));
  }catch(err){
    console.error("Order email failed:", err);   // never let email trouble block the thank-you screen
  }
}

/* ============================================================
   Send Order (no payment): emails the order to the shop, with the
   customer on cc, through FormSubmit. FIRST TIME ONLY: the first
   order sends an "Activate FormSubmit" email to SEND_ORDER_EMAIL.
   Open it and click Activate, or Send Order will show an error.
   Order number format: YYYYMMDDHHMM (local time).
   ============================================================ */
const APP_VERSION = "order-v5";
console.log("Little Bot app", APP_VERSION);
const SEND_ORDER_EMAIL = "LittleBotCreates@gmail.com";
// Paste your Google Apps Script web app URL here (see google-apps-script.gs). While it is empty, FormSubmit is used instead.
const ORDER_SCRIPT_URLS = [
  "https://script.google.com/macros/s/AKfycbywBzljdwdHwXWw9b7_siwxJZ7sgRSq6UiVK_2bMlPbaErflQPvah5Q-MvYpr8aP1eLGg/exec",   // 1st: tried first
  "https://script.google.com/macros/s/AKfycbxY34Zirl9EChq4XLrEN8wINwNveWOt6Y9WonKMLsgT1hJqVAqX8gTSzJKiTF2XHsvz/exec"    // 2nd: used only if the 1st fails
];
const ORDER_SCRIPT_URL = ORDER_SCRIPT_URLS[0];
const SEND_ORDER_ENDPOINT = "https://formsubmit.co/ajax/" + SEND_ORDER_EMAIL;
const orderModal = document.getElementById("orderModal");
const orderDoneModal = document.getElementById("orderDoneModal");

function makeOrderNumber(){
  const d = new Date(), z = n => String(n).padStart(2, "0");
  return "" + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + z(d.getHours()) + z(d.getMinutes());
}
function showModal(m){ m.classList.add("open"); m.setAttribute("aria-hidden", "false"); }
function hideModal(m){ m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); }

// Phone box: digits only, max 10. Pasted numbers like (551) 404-0795 or +1 551... are cleaned up.
(function(){
  const ph = document.getElementById("ordPhone");
  if (!ph) return;
  ph.addEventListener("input", () => {
    let d = ph.value.replace(/\D/g, "");
    const cc = (document.getElementById("ordCountry").value || "").replace(/\D/g, "");
    if (d.length > 10 && d.startsWith(cc)) d = d.slice(cc.length);   // pasted with country code
    ph.value = d.slice(0, 10);
  });
})();

function openOrderForm(){
  if (cart.length === 0) return;
  document.getElementById("orderError").hidden = true;
  closeCheckout();
  showModal(orderModal);
  document.getElementById("ordName").focus();
}

async function submitOrder(e){
  e.preventDefault();
  const err = document.getElementById("orderError");
  const btn = document.getElementById("orderSubmit");
  if (btn.disabled) return;   // already sending: ignore double clicks / repeat submits
  const name = document.getElementById("ordName").value.trim();
  const email = document.getElementById("ordEmail").value.trim();
  const address = document.getElementById("ordAddress").value.trim();
  const phoneDigits = document.getElementById("ordPhone").value.replace(/\D/g, "");
  const phone = phoneDigits ? document.getElementById("ordCountry").value + " " + phoneDigits : "";
  err.hidden = true;
  if (!name){ err.textContent = "Please enter your name."; err.hidden = false; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){ err.textContent = "Please enter a valid email address."; err.hidden = false; return; }
  if (phoneDigits && phoneDigits.length !== 10){ err.textContent = "Phone number must be exactly 10 digits (numbers only), or leave it blank."; err.hidden = false; document.getElementById("ordPhone").focus(); return; }
  if (cart.length === 0){ err.textContent = "Your cart is empty."; err.hidden = false; return; }

  const orderNo = makeOrderNumber(), total = cartTotal();
  const payload = {
    _subject: `Order ${orderNo} — Little Bot Creations`,
    _template: "table",
    _captcha: "false",
    _cc: email,
    "Order number": orderNo,
    "Order total": money(total) + " (not paid yet: Send Order)",
    "Name": name,
    "Email": email,
    "Address": address || "Not provided",
    "Phone": phone || "Not provided",
    "Order time": new Date().toLocaleString(),
    email: email,          // FormSubmit uses this as Reply-To
    name: name,
  };
  cart.forEach((line, i) => {
    const p = byId(line.productId), note = (line.note || "").trim();
    payload[`Item ${i + 1}`] =
      `${p ? p.name : line.productId} × ${line.qty} — ${lineOptions(line)} — ${money(linePrice(line))}` +
      (note ? ` — Note: "${note}"` : "");
  });

  btn.disabled = true; btn.textContent = "Sending…";
  try{
    if (ORDER_SCRIPT_URLS.length){
      // Google Apps Script: emails the order from the shop's own Gmail (customer + shop).
      const order = { orderNo, name, email, address, phone, total: money(total), source: location.hostname || "website",
        items: cart.map(line => { const p = byId(line.productId); return { name: p ? p.name : line.productId, qty: line.qty,
          options: lineOptions(line), price: money(linePrice(line)), note: (line.note || "").trim() }; }) };
      let lastErr = null, sentOk = false;
      for (const url of ORDER_SCRIPT_URLS){
        try{
          const res = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(order) });
          const data = await res.json().catch(() => ({}));
          if (!data.ok) throw new Error(data.error || "The order service did not confirm the email was sent");
          sentOk = true; break;               // stop at the first one that confirms
        }catch(e2){ lastErr = e2; console.warn("Order script failed, trying next:", url, e2); }
      }
      if (!sentOk) throw lastErr || new Error("No order service available");
    } else {
      const res = await fetch(SEND_ORDER_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !(data.success === true || data.success === "true")) throw new Error(data.message || ("HTTP " + res.status));
    }
    // Success: only now clear the cart and thank the customer.
    cart = []; saveCart(); renderCart();
    document.getElementById("orderForm").reset();
    document.getElementById("orderDoneNo").textContent = "#" + orderNo;
    document.getElementById("orderDoneEmail").textContent = email;
    hideModal(orderModal);
    showModal(orderDoneModal);
  }catch(ex){
    console.error("Send Order failed:", ex);
    const why = String(ex && ex.message || ex);
    const hint = location.protocol === "file:" ? " (This page is opened from a file. FormSubmit only works when the site is served from a real web address.)" : (/activ/i.test(why) ? " (The FormSubmit activation email for " + SEND_ORDER_EMAIL + " has not been confirmed yet.)" : "");
    err.textContent = "[" + APP_VERSION + "] Order not sent: " + why + hint + " Your cart is saved. You can try again or email " + SEND_ORDER_EMAIL + ".";
    const body = Object.entries(payload).filter(([k]) => !/^_|^email$|^name$/.test(k)).map(([k, v]) => k + ": " + v).join("\n");
    const msgText = err.textContent;
    err.innerHTML = "";
    err.appendChild(document.createTextNode(msgText + " "));
    const lnk = document.createElement("a");
    lnk.href = "mailto:" + SEND_ORDER_EMAIL + "?cc=" + encodeURIComponent(email) + "&subject=" + encodeURIComponent("Order " + orderNo + " — Little Bot Creations") + "&body=" + encodeURIComponent(body);
    lnk.textContent = "Or send this order from your own email app";
    err.appendChild(lnk);
    err.hidden = false;
  }finally{
    btn.disabled = false; btn.textContent = "Send Order";
  }
}

document.getElementById("sendOrderBtn").addEventListener("click", openOrderForm);
document.getElementById("orderForm").addEventListener("submit", submitOrder);
document.getElementById("closeOrderModal").addEventListener("click", () => hideModal(orderModal));
document.getElementById("closeOrderDone").addEventListener("click", () => hideModal(orderDoneModal));
document.getElementById("closeOrderDoneX").addEventListener("click", () => hideModal(orderDoneModal));

function renderPaypalButtons(){
  const container = document.getElementById("paypal-button-container");
  if (!container) return;   // PayPal is switched off in index.html
  if (typeof paypal === "undefined"){
    container.innerHTML = '<p style="font-size:.85rem;color:#4A4F72">Payment button unavailable right now — the order form link below still works.</p>';
    return;
  }
  if (paypalRendered) return; // buttons persist across opens; total is read live in createOrder
  paypalRendered = true;

  paypal.Buttons({
    fundingSource: paypal.FUNDING.PAYPAL,   // show only the PayPal button
    style: { shape: "pill", color: "blue", label: "paypal", height: 45 },
    createOrder: function(data, actions){
      const items = cart.map(line => {
        const p = byId(line.productId);
        const note = (line.note || "").trim();
        const item = {
          name: `${p.name} (${lineOptions(line)})`.slice(0, 127),
          unit_amount: { currency_code: "USD", value: unitPrice(line).toFixed(2) },
          quantity: String(line.qty),
        };
        if (note) item.description = note.slice(0, 127);
        return item;
      });
      const total = cartTotal().toFixed(2);
      return actions.order.create({
        purchase_units: [{
          amount: {
            currency_code: "USD",
            value: total,
            breakdown: { item_total: { currency_code: "USD", value: total } },
          },
          items: items,
          description: "Little Bot Creations order",
        }],
      });
    },
    onApprove: function(data, actions){
      return actions.order.capture().then(function(details){
        sendOrderEmail(details, cart.map(line => ({ ...line })), cartTotal());
        cart = [];
        saveCart();
        renderCart();
        closeCheckout();
        document.getElementById("successMessage").textContent =
          `Thanks${details.payer && details.payer.name ? ", " + details.payer.name.given_name : ""}! Your order is in — I'll get started on your print soon.`;
        successModal.classList.add("open");
        successModal.setAttribute("aria-hidden", "false");
      });
    },
    onError: function(err){
      console.error("PayPal checkout error:", err);
      alert("Something went wrong with payment. Please try again, or use the order form link in the footer.");
    },
  }).render("#paypal-button-container");
}

document.getElementById("checkoutBtn").addEventListener("click", openCheckout);
document.getElementById("closeCheckoutModal").addEventListener("click", closeCheckout);
document.getElementById("closeSuccessModal").addEventListener("click", () => {
  successModal.classList.remove("open");
  successModal.setAttribute("aria-hidden", "true");
});

function closeAllModals(){
  [productModal, checkoutModal, successModal, orderModal, orderDoneModal].forEach(m => {
    m.classList.remove("open");
    m.setAttribute("aria-hidden", "true");
  });
}
document.querySelectorAll(".modal").forEach(m => {
  m.addEventListener("click", (e) => { if (e.target === m) closeAllModals(); });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape"){ closeAllModals(); closeCart(); }
});

/* ============================================================
   Search
   ============================================================ */
document.getElementById("searchInput").addEventListener("input", (e) => {
  state.query = e.target.value;
  renderGrid();
  document.getElementById("productGrid").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
});

/* ============================================================
   Init
   ============================================================ */
// PayPal is switched off: remove its button and divider even if an older index.html is still live.
document.querySelectorAll("#paypal-button-container, .or-divider").forEach(el => el.remove());
document.querySelectorAll(".checkout-note").forEach(el => { if (/paypal/i.test(el.textContent)) el.remove(); });
{ const sb = document.getElementById("sendOrderBtn"); if (sb){ sb.classList.remove("btn-outline"); sb.classList.add("btn-primary"); sb.textContent = "Send Order"; } }
document.getElementById("year").textContent = new Date().getFullYear();
renderFilters();
renderGrid();
renderCart();
