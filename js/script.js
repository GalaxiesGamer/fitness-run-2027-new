/* ------------------------- helpers ------------------------- */
const $ = s => document.querySelector(s);
const isPlaceholder = v => !v || /^\[.*\]$/.test(v);
const digits = v => (v || "").replace(/\D/g, "");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

let toastTimer = null;
function showToast(msg){
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

async function copyText(text, successMsg){
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error("fallback");
    }
    showToast(successMsg);
    return true;
  } catch (_) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(successMsg);
      return true;
    } catch (__) {
      showToast("Copy manually: " + text);
      return false;
    }
  }
}

/* ------------------------- render from CONFIG ------------------------- */
(function render(){
  /* Hero quick facts */
  $("#heroVenue").textContent = CONFIG.info.venue;
  $("#heroReporting").textContent = CONFIG.info.reporting;

  /* Event details cards */
  const infoItems = [
    ["Date", CONFIG.event.dateText, "Sunday"],
    ["Venue", CONFIG.info.venue, "Uttarkashi, Uttarakhand"],
    ["Reporting Time", CONFIG.info.reporting, `Flag off: ${CONFIG.info.flagOff}`],
    ["Run Categories", `Women: ${CONFIG.categories.Female.join(" &amp; ")}<br>Men: ${CONFIG.categories.Male.join(" &amp; ")}`, ""]
  ];
  $("#infoCards").innerHTML = infoItems.map((i,n)=>
    `<div class="info-card rv d${n}"><small>${i[0]}</small><strong class="${/announced/i.test(i[1])?'tba':''}">${i[1]}</strong>${i[2]?`<em>${i[2]}</em>`:""}</div>`
  ).join("");

  /* Run experience tiles */
  const tiles = [];
  const barWidths = { "2 KM": 34, "5 KM": 64, "10 KM": 100 };
  [["Female","Women"],["Male","Men"]].forEach(([k,label]) => {
    CONFIG.categories[k].forEach(d => {
      const w = barWidths[d] || 60;
      tiles.push(
        `<div class="tile"><b data-km="${parseInt(d,10) || 0}">${d}</b><span>${label} Category</span><div class="tile-bar" aria-hidden="true"><i style="width:${w}%"></i></div></div>`
      );
    });
  });
  $("#runTiles").innerHTML = tiles.join("");

  /* FAQs */
  $("#faqList").innerHTML = CONFIG.faqs.map((f,n)=>
    `<details class="rv d${Math.min(n,3)}"><summary>${f[0]}</summary><div>${f[1]}</div></details>`
  ).join("");

  /* Contact cards */
  const c = CONFIG.contact, wa = digits(c.whatsapp);
  const phoneIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
  const waIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;

  $("#contactCards").innerHTML = [
    ["Phone", c.phone, isPlaceholder(c.phone) ? null : "tel:" + c.phone.replace(/\s/g,""), phoneIcon],
    ["WhatsApp", c.whatsapp, wa && !isPlaceholder(c.whatsapp) ? "https://wa.me/" + wa : null, waIcon]
  ].map((x,n)=>
    `<${x[2]?`a href="${x[2]}"${x[2].startsWith("http")?' target="_blank" rel="noopener"':""}`:"div"} class="c-card rv d${n}"><div><small>${x[0]}</small><strong>${x[1]}</strong></div><div class="c-icon">${x[3]}</div></${x[2]?"a":"div"}>`
  ).join("");

  /* Optional hero background video with graceful fallback */
  const heroVideo = $("#heroVideo");
  if (!reduce && CONFIG.video && CONFIG.video.hero) {
    const srcEl = document.createElement("source");
    srcEl.src = CONFIG.video.hero;
    srcEl.type = "video/mp4";
    heroVideo.appendChild(srcEl);
    heroVideo.addEventListener("canplay", () => {
      heroVideo.classList.add("ready");
      heroVideo.play().catch(() => {});
    }, { once: true });
    heroVideo.addEventListener("error", () => {
      heroVideo.remove();
    }, { once: true });
    heroVideo.load();
  } else {
    heroVideo.remove();
  }

  /* Organizer photo and partner logo, with initials shown until the files exist */
  /* If an image file is missing, show the placeholder design instead of a broken picture */
  [["#organizerImg", ".portrait"], ["#partnerImg", ".portrait"], ["#tshirtImg", ".slot"], ["#medalImg", ".slot"], ["#certImg", ".slot"]].forEach(([sel, box]) => {
    const img = $(sel);
    const fail = () => img.closest(box).classList.add("is-fallback");
    img.addEventListener("error", fail);
    if (img.complete && !img.naturalWidth && img.loading !== "lazy") fail();
  });
  $("#qrImg").addEventListener("error", () => { $("#qrBox").textContent = "QR unavailable. Use the UPI ID."; });
  document.querySelectorAll("[data-fee]").forEach(el => el.textContent = CONFIG.payment.fee);
})();

/* ------------------------- header, scroll spy & parallax ------------------------- */
const bar = $("#top-bar"), toTop = $("#toTop"), burger = $("#burger"), menu = $("#menu");
const navLinks = [...document.querySelectorAll(".menu a[href^='#']:not(.btn)")];
const sections = navLinks.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
const heroBgImg = $("#heroBgImg");

let ticking = false;
function onScroll(){
  const y = scrollY;
  bar.classList.toggle("solid", y > 40);
  toTop.classList.toggle("show", y > 680);

  if (!reduce && heroBgImg && y < innerHeight * 1.15) {
    heroBgImg.style.transform = `translate3d(0, ${y * 0.14}px, 0) scale(1.06)`;
  }

  /* Active section highlight */
  let currentId = "home";
  const offset = y + 140;
  for (const sec of sections) {
    if (sec.offsetTop <= offset) currentId = sec.id;
  }
  navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + currentId));
  ticking = false;
}
addEventListener("scroll", () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });
onScroll();

toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
burger.addEventListener("click", () => {
  const o = menu.classList.toggle("open");
  burger.setAttribute("aria-expanded", String(o));
  burger.textContent = o ? "✕" : "☰";
});
menu.addEventListener("click", e => {
  if (e.target.closest("a")) {
    menu.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.textContent = "☰";
  }
});

/* Reveal on scroll */
const io = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });
document.querySelectorAll(".rv").forEach(el => io.observe(el));

/* ------------------------- countdown ------------------------- */
const target = new Date(CONFIG.event.dateISO).getTime();
let cdInterval = null;
function tick(){
  const d = Math.max(0, target - Date.now());
  const D = Math.floor(d / 864e5);
  const H = Math.floor(d % 864e5 / 36e5);
  const M = Math.floor(d % 36e5 / 6e4);
  const S = Math.floor(d % 6e4 / 1e3);
  $("#cdD").textContent = D;
  $("#cdH").textContent = String(H).padStart(2,"0");
  $("#cdM").textContent = String(M).padStart(2,"0");
  $("#cdS").textContent = String(S).padStart(2,"0");
  if (!d) $(".cd-label-group .lbl").textContent = "It’s race day!";
}
tick();
clearInterval(cdInterval);
cdInterval = setInterval(tick, 1000);

/* ------------------------- registration & payment ------------------------- */
const form = $("#regForm"), pay = $("#pay");
const rules = {
  name:      v => v.trim().length >= 2 ? "" : "Please enter your full name.",
  phone:     v => /^[6-9]\d{9}$/.test(v) ? "" : "Enter a valid 10-digit mobile number.",
  email:     v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter a valid email address.",
  age:       v => (+v >= 5 && +v <= 100) ? "" : "Enter an age between 5 and 100.",
  gender:    v => v ? "" : "Please select an option.",
  category:  v => v ? "" : "Please select a category.",
  shirt:     v => v ? "" : "Please select a T-shirt size.",
  emergency: v => /^[6-9]\d{9}$/.test(v) ? (v === $("#phone").value ? "Use a different number from your own." : "") : "Enter a valid 10-digit contact number."
};

function check(id){
  const el = $("#" + id), msg = rules[id](el.value);
  $("#e-" + id).textContent = msg;
  el.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}

Object.keys(rules).forEach(id => {
  const el = $("#" + id);
  el.addEventListener("blur", () => check(id));
  el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true") check(id); });
});

function updateCategories(){
  const g = $("#gender").value, sel = $("#category");
  $("#e-category").textContent = "";
  sel.removeAttribute("aria-invalid");
  if (!g) {
    sel.innerHTML = '<option value="">Select gender first</option>';
    sel.disabled = true;
    return;
  }
  const list = CONFIG.categories[g];
  if (!list) {
    sel.innerHTML = '<option value="">Contact us to confirm</option>';
    sel.disabled = true;
    return;
  }
  sel.disabled = false;
  sel.innerHTML = (list.length === 1 ? "" : '<option value="">Select category</option>') + list.map(c => `<option>${c}</option>`).join("");
}
function toggleCategoryHelp(){
  const g = $("#gender").value, manual = !!g && !CONFIG.categories[g];
  $("#catHelp").hidden = !manual;
  $("#submitBtn").disabled = manual;
}
$("#catWa").href = "https://wa.me/" + digits(CONFIG.contact.whatsapp) + "?text=" + encodeURIComponent("Hello! I need help choosing my run category for RUN INTO 2027 (3 January 2027).");
$("#catCall").href = "tel:" + CONFIG.contact.phone.replace(/\s/g, "");
$("#gender").addEventListener("change", () => { updateCategories(); toggleCategoryHelp(); });
updateCategories();

["phone","emergency"].forEach(id => {
  $("#" + id).addEventListener("input", e => { let d = digits(e.target.value);
    if (d.length > 10) d = d.replace(/^(91|0)/, "");
    e.target.value = d.slice(0, 10); });
});

function makeId(){
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const r = crypto.getRandomValues(new Uint8Array(6));
  r.forEach(n => s += a[n % a.length]);
  return "RIN27-" + s;
}

let current = null;
let sending = false;
let regId = "";   /* kept while editing or retrying, so one person stays one row */
const STORE_KEY = "rin27-registration";
const FIELDS = ["name","phone","email","age","gender","category","shirt","emergency"];

function setLoading(on){
  sending = on;
  $("#submitBtn").disabled = on;
  $("#submitBtn").setAttribute("aria-busy", String(on));
  $("#submitText").textContent = on ? "Saving your details..." : "Continue to Payment";
}
function showError(msg){
  const box = $("#formError");
  box.textContent = msg;
  box.hidden = !msg;
}
function setStep(n){
  $("#done").hidden = true;
  $(".reg-steps").hidden = false;
  pay.classList.remove("leaving");
  form.style.display = n === 1 ? "" : "none";
  pay.classList.toggle("show", n === 2);
  [1,2].forEach(i => i === n ? $("#tab"+i).setAttribute("aria-current","step") : $("#tab"+i).removeAttribute("aria-current"));
}
const toRegister = () => $("#register").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });

async function saveRegistration(data){
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    /* URLSearchParams keeps this a "simple" request, which Apps Script accepts without CORS preflight */
    const res = await fetch(CONFIG.submitEndpoint, { method: "POST", body: new URLSearchParams(data), signal: ctrl.signal });
    const out = await res.json();
    if (out.ok !== true || out.event !== "fitness-run") {
      const err = new Error(out.error || "not saved");
      err.userMessage = out.error;
      throw err;
    }
    return out;
  } finally {
    clearTimeout(timer);
  }
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (sending || !CONFIG.categories[$("#gender").value] && $("#gender").value) return;
  showError("");
  let ok = Object.keys(rules).map(check).every(Boolean);
  const cf = $("#confirm");
  $("#e-confirm").textContent = cf.checked ? "" : "Please tick to confirm.";
  ok = ok && cf.checked;
  if (!ok) {
    const bad = form.querySelector('[aria-invalid="true"]') || cf;
    bad.focus();
    return;
  }

  if (!CONFIG.submitEndpoint) {
    showError("Online registration is not open yet. Please don't pay. Contact us on " + CONFIG.contact.whatsapp + ".");
    return;
  }
  if (!regId) regId = makeId();
  const data = { event: "fitness-run", registrationId: regId };
  FIELDS.forEach(k => data[k] = $("#" + k).value.trim());
  data.fullName = data.name;
  data.tshirtSize = data.shirt;

  setLoading(true);
  try {
    const saved = await saveRegistration(data);
    if (saved.duplicate) {
      data.registrationId = regId = saved.registrationId;
      showToast("Already registered. To change details, contact us.");
    }
    current = data;
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (_) {}
    showPayment();
  } catch (err) {
    showError((err.userMessage || "We could not save your registration. Check your internet connection and try again.") + " Please don't pay yet. Help: " + CONFIG.contact.whatsapp);
  } finally {
    setLoading(false);
  }
});

function showPayment(){
  const p = CONFIG.payment;
  $("#feeOut").textContent = p.fee;
  $("#upiOut").textContent = p.upiId;
  const box = $("#paySummary");
  box.textContent = "";
  [["Name", current.name], ["Phone", current.phone], ["Category", current.category], ["T-shirt", current.shirt], ["Registration ID", current.registrationId]].forEach(([label, value]) => {
    const row = document.createElement("div"), b = document.createElement("strong");
    b.textContent = label + ": ";
    row.append(b, value);
    box.appendChild(row);
  });

  setStep(2);
  toRegister();
  pay.focus({ preventScroll: true });
}

/* ------------------------- payment screenshot ------------------------- */
const MAX_SHOT_BYTES = 5 * 1024 * 1024;
const shot = $("#shot"), drop = $("#drop"), uploadBtn = $("#uploadBtn");
let shotFile = null;
let previewUrl = "";
let uploading = false;

function shotError(msg){ $("#e-shot").textContent = msg; }

function clearShot(){
  shotFile = null;
  shot.value = "";
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = "";
  $("#previewImg").removeAttribute("src");
  $("#preview").hidden = true;
  uploadBtn.disabled = true;
  $("#uploadText").textContent = "Upload Screenshot";
  $("#dropText").textContent = "Choose screenshot";
  shotError("");
}

function chooseShot(file){
  clearShot();
  if (!file) return;
  const typeOk = /^image\/(jpeg|png)$/.test(file.type) || (!file.type && /\.(jpe?g|png)$/i.test(file.name));
  if (!typeOk) return shotError("Please choose a JPG, JPEG or PNG image.");
  if (file.size > MAX_SHOT_BYTES) return shotError("This image is larger than 5 MB. Please choose a smaller one.");
  if (!file.size) return shotError("This file is empty. Please choose another image.");
  shotFile = file;
  previewUrl = URL.createObjectURL(file);
  $("#previewImg").src = previewUrl;
  $("#fileName").textContent = file.name;
  $("#fileSize").textContent = file.size < 1048576 ? Math.ceil(file.size / 1024) + " KB" : (file.size / 1048576).toFixed(1) + " MB";
  $("#preview").hidden = false;
  $("#dropText").textContent = "Change screenshot";
  uploadBtn.disabled = false;
}

shot.addEventListener("change", () => chooseShot(shot.files[0]));
$("#previewImg").addEventListener("error", () => {
  if (!shotFile) return;
  clearShot();
  shotError("This image could not be opened. Please choose another one.");
});
$("#removeShot").addEventListener("click", () => { if (!uploading) clearShot(); });
["dragenter","dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave","drop"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => { if (!uploading) chooseShot(e.dataTransfer.files[0]); });

const readBase64 = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(",") + 1));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

function setUploading(on){
  uploading = on;
  [shot, $("#removeShot"), $("#editBtn"), $("#backBtn")].forEach(el => el.disabled = on);
  uploadBtn.disabled = on || !shotFile;
  uploadBtn.setAttribute("aria-busy", String(on));
}

uploadBtn.addEventListener("click", async () => {
  if (uploading || !shotFile || !current) return;
  shotError("");
  setUploading(true);
  $("#uploadText").textContent = "Uploading... please wait";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 90000);
  try {
    const body = new URLSearchParams({
      action: "uploadScreenshot",
      registrationId: current.registrationId,
      phone: current.phone,
      fileData: await readBase64(shotFile)
    });
    const res = await fetch(CONFIG.submitEndpoint, { method: "POST", body, signal: ctrl.signal });
    const out = await res.json();
    /* Success only if the script confirms this exact action: an older deployment cannot pass this check */
    if (out.ok !== true || out.event !== "fitness-run" || out.action !== "uploadScreenshot" || out.registrationId !== current.registrationId) {
      const err = new Error(out.error || "not uploaded");
      err.userMessage = out.error;
      throw err;
    }
    current.uploaded = true;
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(current)); } catch (_) {}
    clearShot();
    pay.classList.add("leaving");
    setTimeout(showSuccess, reduce ? 0 : 300);
  } catch (err) {
    shotError((err.userMessage || "Upload failed. Check your internet connection and try again.") + " Help: " + CONFIG.contact.whatsapp);
    $("#uploadText").textContent = "Retry Upload";
  } finally {
    clearTimeout(timer);
    setUploading(false);
  }
});

function showSuccess(){
  form.style.display = "none";
  pay.classList.remove("show", "leaving");
  $(".reg-steps").hidden = true;
  $("#done").hidden = false;
  toRegister();
  $("#done").focus({ preventScroll: true });
}

$("#copyUpi").addEventListener("click", async () => {
  const ok = await copyText(CONFIG.payment.upiId, "UPI ID copied");
  if (ok) {
    $("#copyUpi").textContent = "Copied ✓";
    setTimeout(() => { $("#copyUpi").textContent = "Copy UPI ID"; }, 1800);
  }
});

$("#editBtn").addEventListener("click", () => { setStep(1); toRegister(); });
function registerAnother(){
  clearShot();
  form.reset();
  regId = "";
  current = null;
  try { sessionStorage.removeItem(STORE_KEY); } catch (_) {}
  updateCategories();
  toggleCategoryHelp();
  showError("");
  document.querySelectorAll(".err").forEach(e => e.textContent = "");
  document.querySelectorAll("[aria-invalid]").forEach(e => e.removeAttribute("aria-invalid"));
  setStep(1);
  toRegister();
}
$("#backBtn").addEventListener("click", registerAnother);
$("#againBtn").addEventListener("click", registerAnother);

/* keep the payment step if the page reloads after returning from a UPI app */
try {
  const saved = JSON.parse(sessionStorage.getItem(STORE_KEY));
  if (saved) {
    $("#gender").value = saved.gender;
    updateCategories();
    FIELDS.forEach(k => $("#" + k).value = saved[k]);
    $("#confirm").checked = true;
    regId = saved.registrationId;
    current = saved;
    showPayment();
    if (saved.uploaded) showSuccess();
  }
} catch (_) {}
