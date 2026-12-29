// Web pública de Hailey Baby: idioma, animaciones, carta, registro y compras.
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const TX = {
  en: { need: "Tick the 18+ box first.", err: "Something went wrong. Try again.", code: "Wrong or expired code.", wait: "Wait a minute before asking for another code.", limit: "Too many today. Try tomorrow.", taken: "That name is already waiting with another email.", mail: "Your email", codeph: "6-digit code", sent: "We sent a code to your email. Check spam too.", first: "Register first (it is free) and your purchase opens by itself.", no_links: "The club is still setting up the payments. Write to us in the chat.", reg_name: "Your VRChat name", card: "Card", cats: ["All", "Bubble tea", "Milkshakes", "Dumplings", "VIP glasses", "VIP dumplings"] },
  es: { need: "Marca primero la casilla de mayor de 18.", err: "Algo falló. Prueba otra vez.", code: "Código incorrecto o caducado.", wait: "Espera un minuto antes de pedir otro código.", limit: "Demasiados hoy. Prueba mañana.", taken: "Ese nombre ya está pendiente con otro correo.", mail: "Tu correo", codeph: "Código de 6 números", sent: "Te mandamos un código a tu correo. Mira también en spam.", first: "Regístrate primero (es gratis) y tu compra se abre sola.", no_links: "El club todavía está preparando los pagos. Escríbenos por el chat.", reg_name: "Tu nombre de VRChat", card: "Tarjeta", cats: ["Todo", "Bubble tea", "Malteadas", "Dumplings", "Copas VIP", "Dumplings VIP"] }
};
const text = k => (TX[document.documentElement.lang] || TX.en)[k];
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

// ---------- carta ----------
let cat = 0;
function drawMenu() {
  const es = document.documentElement.lang === "es";
  $("#cats").replaceChildren(...text("cats").map((label, i) => shopEl("button", { type: "button", textContent: label, className: i === cat ? "on" : "", onclick: () => { cat = i; drawMenu(); } })));
  $("#menugrid").replaceChildren(...CARTA.filter(c => !cat || c[2] === cat - 1).map(([k, name, kind, color, sEs, sEn], i) => {
    const card = shopEl("div", { className: "item" + (kind > 2 ? " vip" : "") }, shopEl("img", { loading: "lazy", alt: name, src: `img/menu/${String(k).padStart(2, "0")}.webp` }), shopEl("b", { textContent: name }), shopEl("small", { textContent: es ? sEs : sEn }));
    card.style.setProperty("--c", color); card.style.animationDelay = Math.min(i, 20) * 35 + "ms";
    return card;
  }));
}
const belt = () => CARTA.map(c => shopEl("img", { alt: "", src: `img/menu/${String(c[0]).padStart(2, "0")}.webp` }));
$("#belt").append(...belt(), ...belt());

// ---------- idioma ----------
function setLang(l) {
  document.documentElement.lang = l === "es" ? "es" : "en";
  $$("#langs button").forEach(b => b.classList.toggle("sel", b.dataset.lang === document.documentElement.lang));
  $("#agree-text").textContent = xLang().agree; $("#agree-link").textContent = xLang().policy;
  $("#gm").placeholder = text("mail"); $("#gc").placeholder = text("codeph");
  const st = shopLang();
  $("#name-rule").textContent = st.rule; $("#name2-label").textContent = st.name2; $("#sure-text").textContent = st.sure;
  drawMenu(); payCards(); payAdmin();
}
const globe = $("#globe"), langs = $("#langs");
globe.addEventListener("click", e => { e.stopPropagation(); langs.hidden = !langs.hidden; globe.setAttribute("aria-expanded", !langs.hidden); });
document.addEventListener("click", () => { langs.hidden = true; });
$$("#langs button").forEach(b => b.addEventListener("click", () => { setLang(b.dataset.lang); try { localStorage.setItem("lang", b.dataset.lang); } catch {} }));
$("#burger").addEventListener("click", () => $("#burger").setAttribute("aria-expanded", $("#menu").classList.toggle("open")));
$("#menu").addEventListener("click", () => $("#menu").classList.remove("open"));

// ---------- formas de pago visibles: solo las que están puestas en el panel ----------
let ways = [], wayLinks = {};
const WAY_T = {
  en: { edit: "✏️ Add or remove payments", expired: "Your session has ended. Sign in again from Administrators.", auto: "Automatic PayPal and card payments are set up in the panel.", close: "Close", soon: "Coming soon", open: "Open", order: "Choose my VIP", other: "The details appear when you place your order.", Patreon: "Support the club from its Patreon page.", PayPal: "Pay with your PayPal account.", card: "Card or Cash App, on Stripe's secure page.", "Ko-fi": "Support the club from Ko-fi.", "Buy Me a Coffee": "Buy the club a coffee." },
  es: { edit: "✏️ Poner o quitar cobros", expired: "Tu sesión ha terminado. Entra otra vez desde Administradores.", auto: "PayPal automático y tarjeta se conectan en el panel.", close: "Cerrar", soon: "Muy pronto", open: "Abrir", order: "Elegir mi VIP", other: "Los datos salen al hacer tu pedido.", Patreon: "Apoya al club desde su página de Patreon.", PayPal: "Paga con tu cuenta de PayPal.", card: "Tarjeta o Cash App, en la página segura de Stripe.", "Ko-fi": "Apoya al club desde Ko-fi.", "Buy Me a Coffee": "Invita al club a un café." }
};
const WAY_ICON = { Patreon: "🧡", PayPal: "🅿️", card: "💳", "Ko-fi": "☕", "Buy Me a Coffee": "☕" };
const WAY_HOST = /^https:\/\/(www\.)?(patreon\.com|ko-fi\.com|buymeacoffee\.com)\//i;
// Patreon, PayPal y tarjeta salen siempre (si no están puestos, «muy pronto»); los demás, solo si están puestos
function payCards() {
  const t = WAY_T[document.documentElement.lang] || WAY_T.en;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  $("#paycards").replaceChildren(...[...new Set(["Patreon", "PayPal", "card", ...ways])].map(w => {
    const on = ways.includes(w), link = has(wayLinks, w) && WAY_HOST.test(wayLinks[w]) ? wayLinks[w] : "";
    const card = shopEl("article", { className: "paycard2" + (on ? "" : " off") }, shopEl("i", { textContent: has(WAY_ICON, w) ? WAY_ICON[w] : "💗", ariaHidden: "true" }),
      shopEl("h3", { textContent: w === "card" ? text("card") : w }), shopEl("p", { textContent: has(WAY_ICON, w) ? t[w] : t.other }));
    card.append(!on ? shopEl("span", { className: "tag", textContent: t.soon })
      : link ? shopEl("a", { className: "btn hot", href: link, target: "_blank", rel: "noopener noreferrer", textContent: t.open + " " + w })
      : shopEl("a", { className: "btn ghost", href: "#vip", textContent: t.order }));
    return card;
  }));
}

// Editor en el mismo apartado: el botón solo sale con la sesión del panel, y quien decide es el servidor (administración y moderación)
function payAdmin() {
  const t = WAY_T[document.documentElement.lang] || WAY_T.en;
  $("#payadmin").replaceChildren(...(sessionStorage.getItem("ownerToken") ? [shopEl("button", { type: "button", className: "btn gold", textContent: t.edit, onclick: payEdit })] : []));
}
async function payEdit() {
  const t = WAY_T[document.documentElement.lang] || WAY_T.en, token = sessionStorage.getItem("ownerToken") || "";
  const note = shopEl("p", { className: "paynote", role: "status", textContent: "…" }), form = shopEl("form");
  const d = shopEl("dialog", { className: "chatbox" }, shopEl("h3", { textContent: t.edit }), form, note,
    shopEl("p", {}, shopEl("a", { className: "plink", href: "admin.html", textContent: t.auto })), shopEl("button", { type: "button", className: "btn ghost", textContent: t.close, onclick: () => d.close() }));
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal();
  const fail = r => { note.textContent = r.error === "session" || r.error === "forbidden" ? t.expired : text("err"); };
  const r = await api({ action: "list", token }).catch(() => ({}));
  if (!r.ok || r.pays === false) return fail(r.ok ? { error: "forbidden" } : r);
  note.textContent = "";
  const save = async (list, done) => {
    note.textContent = "…";
    const x = await api({ action: "setpay", token, pay: list }).catch(() => ({}));
    if (!x.ok) return fail(x);
    renderPayEditor(form, x.pay, save, document.documentElement.lang); note.textContent = "✔ " + done; loadWays();
  };
  renderPayEditor(form, r.pay, save, document.documentElement.lang);
}
const loadWays = () => api({ action: "config" }).then(c => { ways = [...new Set([...(c.paypal ? ["PayPal"] : []), ...(c.card ? ["card"] : []), ...(c.methods || [])])]; wayLinks = c.links || {}; payCards(); }).catch(() => {});

// ---------- cuenta y registro ----------
let account = null, inside = false, wanted = null, frameView = null;
try { account = JSON.parse(localStorage.getItem("account")); } catch {}
// Quien viene del panel ve la web con su misma sesión (solo en esta pestaña)
if (sessionStorage.getItem("ownerToken")) account = { token: sessionStorage.getItem("ownerToken"), email: "Admin" };
const msg = t => { $("#gate-msg").textContent = t || ""; };
const failText = e => ({ email: xLang().badmail, full: xLang().full, names: shopLang().names, haspremium: shopLang().has, soldout: framesLang().taken, noprice: framesLang().soon, code: text("code"), wait: text("wait"), limit: text("limit"), taken: text("taken"), adult: text("need") })[e] || text("err");
const adult = $("#adult"), agree = $("#agree");
const accepted = () => { if (!adult.checked) msg(text("need")); else if (!agree.checked) msg(xLang().needagree); return adult.checked && agree.checked; };
const ask = async (data, done) => { msg("…"); try { done(await api(data)); } catch { msg(text("err")); } };

function openInside() {
  inside = true; msg();
  $("#reg-out").hidden = true; $("#reg-in-box").hidden = false; $("#hero-reg").hidden = true;
  $("#nav-reg").querySelector(".en").textContent = "My account"; $("#nav-reg").querySelector(".es").textContent = "Mi cuenta";
  $("#reg-mail").textContent = account.email;
  frameView = myFrames($("#myframes"), () => account.token); frameView.load();
  insideExtras($("#inside"));
  if (wanted) { const w = wanted; wanted = null; openBuy(...w); }
}
async function enter(accept) {
  if (!account || inside) return;
  msg("…");
  try {
    if (accept) await api({ action: "adult", token: account.token, yes: true, privacy: true });
    const r = await api({ action: "content", token: account.token });
    if (r.ok) return openInside();
    if (r.error === "session") { account = null; localStorage.removeItem("account"); msg(); return; }
    // Correo confirmado, faltan las casillas
    $("#gate-mail").hidden = $("#gate-code").hidden = true; $("#gate-go").hidden = false;
    msg(["adult", "pay"].includes(r.error) ? "" : text("err"));
  } catch { msg(text("err")); }
}
// El servidor reconoce la cuenta de administración: pide su contraseña y abre el panel
function boss(r) {
  const t = BOSS_T[document.documentElement.lang] || BOSS_T.en;
  $("#boss-title").textContent = t[0]; $("#boss-text").textContent = r.first ? t[2] : t[1];
  $("#boss-pass").placeholder = t[3]; $("#boss-pass2").placeholder = t[4]; $("#boss-go").textContent = t[5]; $("#boss-help").textContent = t[6];
  $("#boss-pass2").hidden = !r.first; $("#boss-pass2").required = r.first; $("#boss-help").hidden = r.first;
  if (r.first) { $("#boss-pass").minLength = 10; $("#boss-pass").autocomplete = "new-password"; }
  msg(); $("#reg-out").hidden = true; $("#gate-boss").hidden = false; $("#boss-pass").focus();
  $("#gate-boss").onsubmit = e => {
    e.preventDefault();
    if (r.first && $("#boss-pass").value !== $("#boss-pass2").value) return msg(t[7]);
    ask({ action: "bossEnter", ticket: r.ticket, password: $("#boss-pass").value }, x => {
      $("#boss-pass").value = $("#boss-pass2").value = "";
      if (!x.ok) return msg(t[{ auth: 8, locked: 9, weak: 10 }[x.error] || 11]);
      localStorage.removeItem("account");
      sessionStorage.setItem("ownerToken", x.token); sessionStorage.setItem("panelPage", "home");
      location.href = "admin.html";
    });
  };
}
$("#gate-mail").addEventListener("submit", e => {
  e.preventDefault();
  if (!accepted()) return;
  ask({ action: "userCode", email: $("#gm").value, web: $("#gm-web").value }, r => {
    if (!r.ok) return msg(failText(r.error));
    msg(text("sent")); $("#gate-mail").hidden = true; $("#gate-code").hidden = false; $("#gc").focus();
  });
});
$("#gate-code").addEventListener("submit", e => {
  e.preventDefault();
  ask({ action: "userVerify", email: $("#gm").value, code: $("#gc").value }, r => {
    $("#gc").value = "";
    if (!r.ok) return msg(failText(r.error));
    if (r.boss) return boss(r);
    account = { token: r.token, email: r.email };
    localStorage.setItem("account", JSON.stringify(account));
    enter(adult.checked && agree.checked);
  });
});
$("#gate-back").addEventListener("click", () => { msg(); $("#gate-code").hidden = true; $("#gate-mail").hidden = false; });
$("#gate-go").addEventListener("click", () => { if (accepted()) enter(true); });
$("#signout").addEventListener("click", async () => {
  const t = account && account.token;
  localStorage.removeItem("account"); sessionStorage.removeItem("ownerToken");
  if (t) await api({ action: "logout", token: t }).catch(() => {});
  location.reload();
});

// ---------- comprar ----------
let plan = "vip", frameN = 0;
const planPrice = { vip: "", premium: "" };
const askOwner = draft => { window.chatDraft = draft; window.chatKind = "other"; $("#chat-open")?.click(); };
function openBuy(key, n, title) {
  if (!inside) { wanted = [key, n, title]; $("#registro").scrollIntoView(); msg(text("first")); return; }
  plan = key; frameN = n;
  $("#buy-plan").textContent = title;
  $("#reg-msg").textContent = $("#pay").textContent = $("#pic").textContent = "";
  $("#regform").hidden = false;
  $("#partnerbox").hidden = key !== "vip";
  if (!$("#buy").open) $("#buy").showModal();
}
$$(".buy").forEach(b => b.addEventListener("click", () => {
  const cost = planPrice[b.dataset.key];
  if (!cost) return askOwner(`${framesLang().askdraft} ${b.dataset.plan}?`);
  openBuy(b.dataset.key, 0, `${b.dataset.plan} — ${finalCost(b.dataset.key, cost)}`);
}));
$("#buy-close").addEventListener("click", () => $("#buy").close());
$("#regform").addEventListener("submit", async e => {
  e.preventDefault();
  if ($("#vrname").value.trim() !== $("#vrname2").value.trim()) { $("#reg-msg").textContent = shopLang().names; return; }
  const button = e.target.querySelector("button");
  button.disabled = true; $("#reg-msg").textContent = "…";
  const r = await api({ action: "register", token: account.token, name: $("#vrname").value, name2: $("#vrname2").value, partner: plan === "vip" ? $("#vrpartner").value : "", plan, n: frameN }).catch(() => ({}));
  button.disabled = false;
  if (!r.ok) { $("#reg-msg").textContent = failText(r.error); return; }
  $("#reg-msg").textContent = ""; $("#regform").hidden = true;
  if (plan === "frame") $("#pic").replaceChildren(picSender(frameN, account.token, () => frameView.load()));
  payOrder($("#pay"), r, () => { $("#pay").textContent = $("#pic").textContent = ""; $("#regform").hidden = false; });
  if (frameView) frameView.load();
});

// ---------- fotos y animaciones ----------
const zoom = $("#zoom");
$$(".viptabs button").forEach(b => b.addEventListener("click", () => $$(".viptabs button,.tour").forEach(e => e.classList.toggle("on", e.dataset.tour === b.dataset.tour))));
$$(".grid img,.card .pic img,.cup img,.tour img").forEach(img => img.addEventListener("click", () => { zoom.querySelector("img").src = img.src; zoom.querySelector("img").alt = img.alt; zoom.showModal(); }));
zoom.addEventListener("click", () => zoom.close());
const slides = $$(".slides img");
let current = 0;
setInterval(() => { slides[current].classList.remove("on"); current = (current + 1) % slides.length; slides[current].classList.add("on"); }, 5500);
const seen = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); seen.unobserve(x.target); } }), { threshold: 0.08 });
$$(".reveal").forEach((e, i) => { e.style.transitionDelay = (i % 3) * 90 + "ms"; seen.observe(e); e.addEventListener("transitionend", () => { e.style.transitionDelay = ""; }, { once: true }); });
// Pétalos de cerezo
if (!still) {
  const canvas = $("#petals"), ctx = canvas.getContext("2d");
  let list = [];
  const colors = ["#ffc4d6", "#ff9dbd", "#ffe0e9", "#f7a8bf"];
  const make = top => ({ x: Math.random() * innerWidth, y: top ? -20 : Math.random() * innerHeight, s: 5 + Math.random() * 8, v: .35 + Math.random() * .8, a: Math.random() * 6.3, r: (Math.random() - .5) * .03, w: Math.random() * 6.3, c: colors[Math.floor(Math.random() * 4)] });
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; list = Array.from({ length: Math.min(46, Math.round(innerWidth / 26)) }, () => make()); };
  const draw = () => {
    requestAnimationFrame(draw);
    if (document.hidden) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of list) {
      p.w += .012; p.a += p.r; p.y += p.v; p.x += Math.sin(p.w) * .6 + .15;
      if (p.y > innerHeight + 20 || p.x > innerWidth + 20) Object.assign(p, make(true));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, .55 + .45 * Math.abs(Math.cos(p.w))); ctx.globalAlpha = .75; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.moveTo(0, p.s); ctx.bezierCurveTo(-p.s, p.s * .3, -p.s * .8, -p.s, -p.s * .15, -p.s * .9); ctx.lineTo(0, -p.s * .65); ctx.lineTo(p.s * .15, -p.s * .9); ctx.bezierCurveTo(p.s * .8, -p.s, p.s, p.s * .3, 0, p.s); ctx.fill(); ctx.restore();
    }
  };
  addEventListener("resize", size); size(); draw();
}

// ---------- precios, ofertas y vídeo que se ponen en el panel ----------
let onVideo = null, video = "";
(async () => {
  try {
    const list = await (await fetch("frames.txt?t=" + Math.floor(Date.now() / 60000))).text();
    if (!list.startsWith("HBFRAMES1")) return;
    readOffers(list);
    for (const line of list.split("\n")) {
      const [key, value, more] = line.replace("\r", "").split("\t");
      if ((key === "vip" || key === "premium") && value) { planPrice[key] = value; const e = $(`[data-price="${key}"]`); priceTag(e, key, value); e.classList.remove("pricesoon"); }
      if (key === "yt") { video = (value || "") + "|" + (more || ""); if (onVideo) onVideo(video); }
    }
  } catch {}
})();
loadWays();

let saved = null;
try { saved = localStorage.getItem("lang"); } catch {}
setLang(saved || (navigator.language.startsWith("es") ? "es" : "en"));
framesPublic($("#frames"));
chatBuyer();
$$(".chatgo").forEach(b => b.addEventListener("click", () => { window.chatKind = b.dataset.kind || ""; $("#chat-open").click(); }));
if (account) cardReturn().finally(() => enter(false));
