// Ofertas, regalos, sorteos, entrada a mano (Cash App...), aceptación de privacidad y borrado de datos.
const X_T = (() => {
  const keys = "agree,needagree,policy,badmail,review,manual,entryhow,entryref,entrysend,entrywait,entrycheck,offer,until,gifts,giftlead,code,codeok,badcode,redeem,raffles,join,joined,people,winner,mydata,erase,eraseask,erased,limit,sugg,sugglead,privlink,full".split(",");
  const make = s => Object.fromEntries(s.split("|").map((v, i) => [keys[i], v]));
  return {
    en: make("I have read and accept the|Accept the data protection policy first.|data protection policy|Use a real email address that can receive mail.|✔ Payment confirmed. The club got a notice and will approve it soon:|Other ways to pay the $1|1. Pay $1 with one of these. 2. Write the name you paid with. 3. Press the button. The owner checks it and opens the door.|Name or $cashtag you paid with|I have paid|Sent. The owner got an email and will check it. Come back soon.|Check again|Offer|until|Gifts and giveaways|Got a code from the club? Use it here.|Code|✔ Done! In a few minutes you will have in the world:|That code is not valid or was already used.|Use code|Free giveaways|Join|✔ You are in|people|Winner|My data|Delete my account and data|Delete your account? You lose your registration and your chats. An active VIP stays until it ends. This cannot be undone.|Your account was deleted.|Too many tries today.|Public chat|Everyone who has bought can read it. For private suggestions use the private chat.|Links are not allowed here, only links to pictures.|It is full. Try later."),
    es: make("He leído y acepto la|Acepta primero la política de protección de datos.|política de protección de datos|Usa un correo de verdad, que pueda recibir mensajes.|✔ Pago confirmado. El equipo ha recibido un aviso y lo aprobará pronto:|Otras formas de pagar el $1|1. Paga $1 con una de estas formas. 2. Escribe el nombre con el que pagaste. 3. Pulsa el botón. El dueño lo comprueba y te abre la puerta.|Nombre o $cashtag con el que pagaste|Ya he pagado|Enviado. El equipo ha recibido un correo y lo va a comprobar. Vuelve en un rato.|Comprobar otra vez|Oferta|hasta|Regalos y sorteos|¿Tienes un código del club? Úsalo aquí.|Código|✔ ¡Hecho! En unos minutos tendrás en el mundo:|Ese código no vale o ya se usó.|Usar código|Sorteos gratis|Apuntarme|✔ Estás dentro|personas|Ganador|Mis datos|Borrar mi cuenta y mis datos|¿Borrar tu cuenta? Pierdes tu registro y tus chats. Un VIP activo sigue hasta que termine. No se puede deshacer.|Tu cuenta se ha borrado.|Demasiados intentos hoy.|Chat público|Lo lee toda la gente que ha comprado. Para sugerencias privadas, usa el chat privado.|Aquí no se permiten enlaces, solo enlaces a imágenes.|Está lleno. Prueba más tarde."),
  };
})();
const xLang = () => X_T[document.documentElement.lang] || X_T.en;
const xDate = s => new Date(s * 1000).toLocaleString([], { dateStyle: "short", timeStyle: "short" });

// ---------- ofertas (líneas "offer" de frames.txt; el precio final lo pone siempre el servidor) ----------
let offers = [];
function readOffers(text) {
  offers = text.split("\n").map(l => l.replace("\r", "").split("\t")).filter(p => p[0] === "offer" && Number(p[3]) > Date.now() / 1000)
    .map(p => ({ kind: p[1], pct: Number(p[2]), until: Number(p[3]), title: p[4] || "" }));
}
const offerOf = kind => offers.filter(o => o.kind === kind && o.until > Date.now() / 1000).sort((a, b) => b.pct - a.pct)[0];
function cutPrice(price, pct) {
  const m = price.match(/^([^\d.,]*)(\d{1,5})([.,]\d{2})?([^\d.,]*)$/);
  if (!m) return price;
  const word = (m[1] + " " + m[4]).toUpperCase().replace(/US\$/, "USD"), letters = word.match(/[A-Z]{3,}/);
  if (!/€|£|R\$/.test(word) && (letters ? !["USD", "EUR", "GBP", "CAD", "AUD", "MXN", "BRL"].includes(letters[0]) : word.replace(/[$\s]/g, ""))) return price;
  const v = Math.max(0.5, Math.round(Number(m[2] + (m[3] || ".00").replace(",", ".")) * (100 - pct)) / 100);
  return price.replace(/\d+([.,]\d{2})?/, v % 1 ? v.toFixed(2).replace(".", /,\d{2}/.test(price) ? "," : ".") : String(v));
}
const finalCost = (kind, price) => { const o = price && offerOf(kind); return o ? cutPrice(price, o.pct) : price; };
// Precio en pantalla: el viejo tachado y el nuevo
function priceTag(box, kind, price, tail = "") {
  const now = finalCost(kind, price), o = offerOf(kind);
  if (now === price) { box.textContent = price + tail; return; }
  box.replaceChildren(shopEl("s", { className: "oldprice", textContent: price }), ` ${now}${tail}`,
    shopEl("small", { className: "offertag", textContent: `🔥 ${o.title || xLang().offer} −${o.pct}% · ${xLang().until} ${xDate(o.until)}` }));
}

// ---------- dentro: códigos, sorteos y mis datos ----------
function insideExtras(parent) {
  const gifts = shopEl("section", { id: "gifts", className: "wrap" }), mine = shopEl("section", { id: "mydata", className: "wrap" });
  parent.append(gifts, mine);
  let raffles = [];
  const say = (n, e) => { const t = xLang(), s = shopLang(); n.textContent = { names: s.names, haspremium: s.has, badcode: t.badcode, limit: t.limit, full: t.full }[e] || s.fail.split(".")[0] + "."; };
  const names = () => [shopEl("input", { maxLength: 64, minLength: 2, required: true, autocomplete: "off", placeholder: text("reg_name") }), shopEl("input", { maxLength: 64, minLength: 2, required: true, autocomplete: "off", placeholder: shopLang().name2 })];
  function draw() {
    const t = xLang(), code = shopEl("input", { maxLength: 14, required: true, autocomplete: "off", placeholder: t.code }), [a, b] = names(), note = shopEl("p", { className: "paynote", role: "status" });
    const form = shopEl("form", { className: "stack" }, code, a, b, shopEl("button", { className: "btn gold", textContent: t.redeem }), note);
    form.onsubmit = async e => {
      e.preventDefault();
      if (a.value.trim() !== b.value.trim()) return say(note, "names");
      note.textContent = "…";
      const r = await api({ action: "giftCode", token: account.token, code: code.value, name: a.value, name2: b.value }).catch(() => ({}));
      if (r.ok) form.replaceChildren(shopEl("p", { className: "paidok", textContent: `${t.codeok} ${r.what} → ${r.name}` })); else say(note, r.error);
    };
    const cards = raffles.map(r => {
      const card = shopEl("div", { className: "giftcard" }, shopEl("h4", { textContent: "🎁 " + r.title }), shopEl("p", { textContent: `${r.plan === "premium" ? "VIP Premium" : "VIP"} · ${t.until} ${xDate(r.until)} · ${r.n} ${t.people}` }));
      if (r.winner) card.append(shopEl("p", { className: "paidok", textContent: `🏆 ${t.winner}: ${r.winner}` }));
      else if (r.mine) card.append(shopEl("p", { className: "paidok", textContent: t.joined }));
      else {
        const [x, y] = names(), n = shopEl("p", { className: "paynote", role: "status" }), f = shopEl("form", { className: "stack" }, x, y, shopEl("button", { className: "btn hot", textContent: t.join }), n);
        f.onsubmit = async e => {
          e.preventDefault();
          if (x.value.trim() !== y.value.trim()) return say(n, "names");
          const q = await api({ action: "giftJoin", token: account.token, id: r.id, name: x.value, name2: y.value }).catch(() => ({}));
          if (q.ok) { raffles = q.raffles; draw(); } else say(n, q.error);
        };
        card.append(f);
      }
      return card;
    });
    gifts.replaceChildren(shopEl("h2", { textContent: t.gifts }), shopEl("p", { className: "lead", textContent: t.giftlead }), shopEl("div", { className: "giftcard" }, form), ...(cards.length ? [shopEl("h3", { className: "gifthead", textContent: t.raffles }), ...cards] : []));
    mine.replaceChildren(shopEl("h2", { textContent: t.mydata }), shopEl("p", { className: "lead" }, shopEl("a", { href: "privacy.html", target: "_blank", className: "plink", textContent: t.policy })),
      shopEl("p", { className: "center" }, shopEl("button", { type: "button", className: "btn ghost", textContent: t.erase, onclick: async () => {
        if (!confirm(t.eraseask)) return;
        const r = await api({ action: "eraseMe", token: account.token, sure: true }).catch(() => ({}));
        if (!r.ok) return alert(shopLang().fail.split(".")[0]);
        ["account", "forumName"].forEach(k => localStorage.removeItem(k)); sessionStorage.clear();
        alert(t.erased); location.reload();
      } })));
  }
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["lang"] });
  draw();
  api({ action: "giftList", token: account.token }).then(r => { if (r.ok) { raffles = r.raffles; draw(); } }).catch(() => {});
}

// Puerta del dueño
const BOSS_T = {
  en: ["Administration", "We recognized this administrator account. Type your password.", "Welcome! Create your password (10 characters or more). You will need it every time.", "Password", "Repeat the password", "Open my panel", "I forgot my password", "The two passwords are not the same.", "Wrong password.", "Too many wrong tries. Wait 15 minutes.", "The password needs at least 10 characters.", "That took too long. Reload the page and start again."],
  es: ["Administración", "Hemos reconocido esta cuenta de administración. Escribe tu contraseña.", "¡Te damos la bienvenida! Crea tu contraseña (10 caracteres o más). Te la pediremos cada vez.", "Contraseña", "Repite la contraseña", "Abrir mi panel", "No recuerdo mi contraseña", "Las dos contraseñas no son iguales.", "Contraseña incorrecta.", "Demasiados fallos. Espera 15 minutos.", "La contraseña necesita 10 caracteres o más.", "Ha pasado demasiado tiempo. Recarga la página y empieza otra vez."],
};
