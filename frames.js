// Cuadros VIP: tienda pública, imagen del comprador y panel.
const FRAME_TOTAL = 8;
const FRAME_AREAS = [[[2, 5, 4], "reception"], [[1, 6], "lounge"], [[3, 7], "tables"], [[8], "heart"]];
const FRAME_T = (() => {
  const keys = "nav,title,lead,price,ask_price,free,taken,want,draft,all,only_free,reception,lounge,tables,heart,s,m,l,soon,buy,askprice,week,month,once,frames,freen,askdraft,from,where".split(",");
  const make = s => Object.fromEntries(s.split("|").map((v, i) => [keys[i], v]));
  return {
    en: make("VIP frames|Your picture inside the world|Every frame in Hailey Baby has a hologram number. Pick yours, upload your picture and it goes on the wall when the club accepts it.|Price|ask the club|Available|Taken|I want this one|Hi! I want VIP frame number|All|Only available|Reception|Lounge|Tables room|VIP Premium room|Round or square|Portrait|Large landscape|Price coming soon|Buy|Ask the price|per week|per month|one payment|frames|free|Hi! How much is|from|Where is it?"),
    es: make("Cuadros VIP|Tu imagen dentro del mundo|Cada cuadro de Hailey Baby tiene su número holográfico. Elige el tuyo, sube tu imagen y sale en la pared cuando el club la acepta.|Precio|pregunta al club|Disponible|Ocupado|Quiero este|¡Hola! Quiero el cuadro VIP número|Todos|Solo disponibles|Recibidor|Salón|Sala de mesas|Sala VIP Premium|Redondo o cuadrado|Vertical|Grande apaisado|Precio muy pronto|Comprar|Preguntar precio|por semana|por mes|un solo pago|cuadros|libres|¡Hola! ¿Cuánto cuesta|desde|¿Dónde está?")
  };
})();
// Forma y tamaño real en el mundo (metros, ancho x alto). La imagen se recorta aquí a esa forma.
const FRAME_SIZES = { s: [2, 4, 7, 8], l: [5] };
const FRAME_SHAPE = { 1: [2, 3], 2: [1, 1], 3: [2, 3], 4: [1, 1], 5: [3, 2], 6: [2, 3], 7: [1, 1], 8: [1, 1] };
const FRAME_ROUND = [2, 4, 8];
const FRAME_DIM = { s: "1 × 1 m", m: "0.8 × 1.2 m", l: "1.44 × 0.96 m" };
const FRAME_PIC = { s: 2, m: 1, l: 5 };
const FRAME_KINDS = ["s", "m", "l"];
const frameSize = n => Object.keys(FRAME_SIZES).find(k => FRAME_SIZES[k].includes(n)) || "m";
const frameOfSize = k => Array.from({ length: FRAME_TOTAL }, (_, i) => i + 1).filter(n => frameSize(n) === k);
const framesLang = () => FRAME_T[document.documentElement.lang] || FRAME_T.en;
const frameEl = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const frameFile = n => String(n).padStart(2, "0") + ".jpg";
const frameArea = n => FRAME_AREAS.find(a => a[0].includes(n))[1];

// ---------- web pública ----------
function framesPublic(box) {
  let taken = new Map(), off = new Set(), one = {}, sizes = {}, per = "", onlyFree = false, only = "";
  const link = document.querySelector("#nav-frames");
  const cost = n => one[n] || sizes[frameSize(n)] || "";
  const tag = (k, price, tail) => { const s = frameEl("strong"); if (price) priceTag(s, k, price, tail); else { s.className = "pricesoon"; s.textContent = framesLang().soon; } return s; };

  function draw() {
    const t = framesLang(), when = per ? " " + t[per] : "";
    if (link) link.textContent = t.nav;
    const chip = (on, label, fn) => frameEl("button", { type: "button", className: on ? "on" : "", textContent: label, onclick: () => { fn(); draw(); } });
    // Escaparate: una tarjeta por tamaño
    const shop = frameEl("div", { className: "sizegrid" }, ...FRAME_KINDS.map(k => {
      const list = frameOfSize(k).filter(n => !off.has(n)), free = list.filter(n => !taken.has(n)).length;
      return list.length ? frameEl("button", { type: "button", className: "sizecard" + (only === k ? " on" : ""), onclick: () => { only = only === k ? "" : k; draw(); box.querySelector(".framefilter").scrollIntoView({ block: "center" }); } },
        frameEl("img", { loading: "lazy", alt: "", src: `img/frames/${frameFile(FRAME_PIC[k])}` }), frameEl("h3", { textContent: t[k] }), frameEl("small", { textContent: FRAME_DIM[k] }),
        tag(k, sizes[k], when), frameEl("span", { textContent: `${free} ${t.freen} / ${list.length}` })) : "";
    }));
    const groups = FRAME_AREAS.map(([ns, area]) => {
      const cards = [];
      for (const n of ns) {
        const used = taken.has(n);
        if ((off.has(n) && !used) || (onlyFree && used) || (only && frameSize(n) !== only)) continue;
        const v = taken.get(n), price = cost(n);
        const img = frameEl("img", { loading: "lazy", alt: "#" + n, src: v ? `frames/${frameFile(n)}?v=${v}` : `img/frames/${frameFile(n)}` });
        img.onerror = () => { img.onerror = null; img.src = `img/frames/${frameFile(n)}`; };
        const card = frameEl("article", { className: "framecard" + (used ? " used" : "") + (FRAME_ROUND.includes(n) ? " round" : "") },
          frameEl("b", { textContent: "#" + n }), img, frameEl("small", { textContent: `${t[frameSize(n)]} · ${FRAME_DIM[frameSize(n)]}` }),
          frameEl("details", {}, frameEl("summary", { textContent: t.where }), frameEl("img", { loading: "lazy", alt: `${t.where} #${n}`, src: `img/sitio/${frameFile(n)}`, style: "width:100%;height:auto;aspect-ratio:4/3;border-radius:8px" })));
        if (used) card.append(frameEl("span", { textContent: t.taken }));
        else card.append(tag(frameSize(n), price, when),
          frameEl("button", { type: "button", className: "btn gold", textContent: price ? t.buy : t.askprice, onclick: () => {
            if (price) openBuy("frame", n, `${t.nav} #${n} · ${t[frameSize(n)]} — ${finalCost(frameSize(n), price)}${when}`);
            else askOwner(`${t.draft} ${n}`);
          } }));
        cards.push(card);
      }
      return cards.length ? frameEl("div", {}, frameEl("h3", { textContent: t[area] }), frameEl("div", { className: "framegrid" }, ...cards)) : "";
    });
    box.replaceChildren(frameEl("h2", { textContent: t.title }), frameEl("p", { className: "lead", textContent: t.lead }), shop,
      frameEl("div", { className: "paylangs framefilter" }, chip(!onlyFree && !only, t.all, () => { onlyFree = false; only = ""; }), chip(onlyFree, t.only_free, () => { onlyFree = !onlyFree; }),
        ...FRAME_KINDS.map(k => chip(only === k, t[k], () => { only = only === k ? "" : k; }))), ...groups);
    document.querySelectorAll("[data-price].pricesoon").forEach(e => { e.textContent = t.soon; });
  }

  async function load() {
    document.querySelectorAll("[data-price]").forEach(e => { if (e.textContent === "—") e.classList.add("pricesoon"); });
    try {
      const text = await (await fetch("frames.txt?t=" + Math.floor(Date.now() / 60000))).text();
      if (text.startsWith("HBFRAMES1")) {
        readOffers(text);
        taken = new Map(); off = new Set(); one = {}; sizes = {};
        for (const line of text.split("\n").slice(1)) {
          const [a, b, c] = line.trim().split("\t");
          if (a === "size") sizes[b] = c || "";
          else if (a === "one") one[b] = c || "";
          else if (a === "per") per = b || "";
          else if (a === "off") off.add(+b);
          else if (a === "sold") taken.set(+b, 0);
          else if (+a >= 1 && +a <= FRAME_TOTAL) taken.set(+a, b);
        }
      }
    } catch {}
    draw();
  }
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["lang"] });
  draw();
  load();
}

// ---------- panel del dueño ----------
const FRAME_O = {
  en: { title: "VIP frames of the world", steps: ["Find the number: the hologram number next to the frame, inside the world.", "Type it below and press “Open”, or press its photo in the list.", "Choose the picture (file or link), check the preview and press “Put on the wall”.", "Wait about 10 minutes: the world changes by itself."], find: "Frame number", s1: "Step 1 — Picture: choose a file…", s2: "…or paste a link", s3: "Step 2 — Who bought it (only you see it, optional)", s4: "Step 3 — Press the button", preview: "Preview: this is how it will look", now: "Now on the wall", change: "Change the picture", linkprev: "The link picture is checked when you press the button.", sold: "Paid: add the picture", notsale: "Not for sale", noprice: "no price yet", goprices: "Set the prices and choose which ones to sell", link: "Image link (https://…)", file: "…or choose a file", who: "Buyer name (only you see it)", put: "Put on the wall", remove: "Remove image", free: "Free", used: "Taken", working: "Working…", done: "Done. It will show in the world within about 10 minutes.", gone: "Removed. The number is back.", need: "Paste a link or choose a file first.", e_link: "That link cannot be opened. It must start with https://", e_notimage: "That link or file is not an image.", e_net: "Could not do it. Try again or sign in again.", confirm: "Remove the image from frame", close: "Close", open: "Open" },
  es: { title: "Cuadros VIP del mundo", steps: ["Mira el número: el número holográfico junto al cuadro, dentro del mundo.", "Escríbelo abajo y pulsa «Abrir», o pulsa su foto en la lista.", "Elige la imagen (archivo o enlace), mira la vista previa y pulsa «Poner en la pared».", "Espera unos 10 minutos: el mundo lo cambia solo."], find: "Número del cuadro", s1: "Paso 1 — La imagen: elige un archivo…", s2: "…o pega un enlace", s3: "Paso 2 — Quién lo compró (solo lo ves tú, opcional)", s4: "Paso 3 — Pulsa el botón", preview: "Vista previa: así quedará", now: "Ahora en la pared", change: "Cambiar la imagen", linkprev: "La imagen del enlace se comprueba al pulsar el botón.", sold: "Pagado: falta poner la imagen", notsale: "No está a la venta", noprice: "sin precio", goprices: "Poner precios y elegir cuáles vender", link: "Enlace de la imagen (https://…)", file: "…o elige un archivo", who: "Nombre del comprador (solo lo ves tú)", put: "Poner en la pared", remove: "Quitar imagen", free: "Libre", used: "Ocupado", working: "Un momento…", done: "Hecho. En el mundo se verá en unos 10 minutos.", gone: "Quitada. Vuelve a verse el número.", need: "Primero pega un enlace o elige un archivo.", e_link: "No se puede abrir ese enlace. Tiene que empezar por https://", e_notimage: "Ese enlace o archivo no es una imagen.", e_net: "No se pudo hacer. Prueba otra vez o vuelve a entrar.", confirm: "Quitar la imagen del cuadro", close: "Cerrar", open: "Abrir" }
};

// Recorta a la forma del cuadro, reduce a 1024 px y convierte a JPEG (VRChat admite hasta 2048; así pesa poco en Quest)
async function frameShrink(blob, n) {
  const bitmap = await createImageBitmap(blob);
  let side = 1024;
  for (const quality of [0.9, 0.82, 0.72, 0.6, 0.5]) {
    const [w, h] = FRAME_SHAPE[n], unit = side / Math.max(w, h), canvas = frameEl("canvas", { width: Math.round(w * unit), height: Math.round(h * unit) });
    const fit = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height), bw = bitmap.width * fit, bh = bitmap.height * fit;
    const g = canvas.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bitmap, (canvas.width - bw) / 2, (canvas.height - bh) / 2, bw, bh);
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data.length <= 880000) return data;
    side = Math.round(side * 0.85);
  }
  throw new Error("image");
}

function framesOwner(box, getToken) {
  let data = null, open = 0, lang = localStorage.getItem("payLang") || (navigator.language.startsWith("es") ? "es" : "en");
  const fresh = new Map();   // vista previa de lo recién puesto (la web tarda en actualizarse)

  const call = async body => { try { return await api({ ...body, token: getToken() }); } catch { return { ok: false, error: "net" }; } };

  function draw(message) {
    if (!data) { box.replaceChildren(); return; }
    const t = FRAME_O[lang];
    const used = new Map(data.frames.map(f => [f.n, f])), booked = new Map(data.reserved.map(r => [r.n, r.who])), off = new Set(data.setup.off);
    const note = frameEl("p", { className: "paynote", role: "status", textContent: message || data.publishError || "" });
    function editor(n) {
      const f = used.get(n);
      const link = frameEl("input", { type: "url", placeholder: t.link });
      const file = frameEl("input", { type: "file", accept: "image/*" });
      const who = frameEl("input", { placeholder: t.who, maxLength: 64, value: f ? f.who : booked.get(n) || "" });
      const put = frameEl("button", { type: "button", className: "btn hot", textContent: f ? t.change : t.put });
      const shot = frameEl("img", { className: "frameshot", alt: "", src: fresh.get(n) || (f ? `frames/${frameFile(n)}?v=${f.v}` : `img/frames/${frameFile(n)}`) });
      shot.onerror = () => { shot.onerror = null; shot.src = `img/frames/${frameFile(n)}`; };
      const shotText = frameEl("p", { className: "hint", textContent: t.now });
      file.onchange = () => { if (file.files[0]) { link.value = ""; shot.src = URL.createObjectURL(file.files[0]); shotText.textContent = t.preview; } };
      link.oninput = () => { file.value = ""; shotText.textContent = t.linkprev; };
      put.onclick = async () => {
        if (!file.files[0] && !link.value.trim()) { note.textContent = t.need; return; }
        put.disabled = true; note.textContent = t.working;
        try {
          let blob = file.files[0];
          if (!blob) {
            const got = await call({ action: "frameFetch", url: link.value.trim() });
            if (!got.ok) throw new Error(got.error);
            blob = new Blob([Uint8Array.from(atob(got.data), c => c.charCodeAt(0))], { type: got.type });
          }
          let image;
          try { image = await frameShrink(blob, n); } catch { throw new Error("notimage"); }
          const r = await call({ action: "frameSet", n, image, who: who.value });
          if (!r.ok) throw new Error(r.error);
          data = r; fresh.set(n, "data:image/jpeg;base64," + image); draw(t.done);
        } catch (e) {
          note.textContent = t["e_" + e.message] || t.e_net;
          put.disabled = false;
        }
      };
      const kids = [frameEl("h4", { textContent: `#${n} — ${FRAME_T[lang][frameArea(n)]} · ${FRAME_T[lang][frameSize(n)]} (${FRAME_DIM[frameSize(n)]})` }), shot, shotText, frameEl("label", { className: "chatfile" }, frameEl("span", { textContent: t.s1 }), file), frameEl("span", { className: "framestep", textContent: t.s2 }), link, frameEl("span", { className: "framestep", textContent: t.s3 }), who, frameEl("span", { className: "framestep", textContent: t.s4 }), put];
      if (f || booked.has(n)) kids.push(frameEl("button", { type: "button", className: "no", textContent: t.remove, onclick: async () => {
        if (!confirm(`${t.confirm} ${n}?`)) return;
        const r = await call({ action: "frameClear", n });
        if (r.ok) { data = r; fresh.delete(n); draw(t.gone); } else note.textContent = t.e_net;
      } }));
      kids.push(frameEl("button", { type: "button", className: "link", textContent: t.close, onclick: () => { open = 0; draw(); } }));
      return frameEl("div", { className: "stack frameedit" }, ...kids);
    }

    const groups = [];
    const find = frameEl("input", { type: "number", min: 1, max: data.total, placeholder: t.find + " (1–" + data.total + ")", ariaLabel: t.find });
    const jump = frameEl("div", { className: "payrow" }, find, frameEl("button", { type: "button", className: "btn ghost", textContent: t.open, onclick: () => {
      const n = Math.floor(Number(find.value));
      if (n < 1 || n > data.total) return;
      open = n; draw(); box.querySelector(".frameedit")?.scrollIntoView({ block: "center" });
    } }));
    for (const [ns, area] of FRAME_AREAS) {
    const cards = [];
    for (const n of ns) {
      const f = used.get(n);
      const img = frameEl("img", { loading: "lazy", alt: "#" + n, src: fresh.get(n) || (f ? `frames/${frameFile(n)}?v=${f.v}` : `img/frames/${frameFile(n)}`) });
      img.onerror = () => { img.onerror = null; img.src = `img/frames/${frameFile(n)}`; };
      cards.push(frameEl("button", { type: "button", className: "framecard" + (f ? " used" : booked.has(n) ? " sold" : "") + (open === n ? " open" : ""), onclick: () => { open = n; draw(); box.querySelector(".frameedit")?.scrollIntoView({ block: "center" }); } },
        frameEl("b", { textContent: "#" + n }), img, frameEl("span", { textContent: f ? `${t.used}${f.who ? " — " + f.who : ""}` : booked.has(n) ? `${t.sold} — ${booked.get(n)}` : off.has(n) ? t.notsale : `${t.free} · ${data.setup.one[n] || data.setup.sizes[frameSize(n)] || t.noprice}` })));
      if (open === n) cards.push(editor(n));
    }
    groups.push(frameEl("h4", { textContent: `${FRAME_T[lang][area]} · ${ns.map(n => "#" + n).join(" ")}` }), frameEl("div", { className: "framegrid" }, ...cards));
    }
    box.replaceChildren(waiting(), frameEl("h3", { textContent: t.title }), frameEl("ol", { className: "steps hint" }, ...t.steps.map(s => frameEl("li", { textContent: s }))),
      jump, note, frameEl("a", { className: "btn ghost", href: "#prices-box", textContent: t.goprices }), ...groups);
  }

  // Imágenes que mandaron los compradores: se ven, y se aceptan o se rechazan
  const seen = new Map();
  function waiting() {
    const pics = data.pics || [];
    if (window.panelBadge) panelBadge("frames", pics.filter(p => p.state !== "wait").length);
    if (!pics.length) return "";
    return frameEl("div", { className: "picswait" }, frameEl("h3", { textContent: "🖼 ⟦Pictures to accept¦Imágenes por aceptar⟧" }), ...pics.map(p => {
      const img = frameEl("img", { alt: "#" + p.n, className: FRAME_ROUND.includes(p.n) ? "roundpic" : "" }), key = p.n + p.who;
      if (seen.has(key)) img.src = seen.get(key);
      else call({ action: "framePic", n: p.n }).then(r => { if (r.ok) { seen.set(key, "data:image/jpeg;base64," + r.data); img.src = seen.get(key); } });
      const act = async (action, ask, done) => { if (!confirm(`${ask}\n#${p.n} — ${p.who}`)) return; const r = await call({ action, n: p.n }); if (r.ok) { if (action === "framePicOk") fresh.set(p.n, seen.get(key)); seen.delete(key); data = r; draw(r.publishError || done); } };
      return frameEl("div", { className: "picrow" }, img, frameEl("div", {}, frameEl("b", { textContent: `#${p.n} → ${p.who}` }),
        frameEl("p", { className: "hint", textContent: p.state === "wait" ? "⟦Not paid yet. When you approve the purchase in “Sales”, this picture goes on the wall by itself.¦Aún sin pagar. Cuando apruebes la compra en «Ventas», esta imagen sale sola en la pared.⟧" : "⟦Paid. Accept it and it goes on the wall.¦Pagado. Acéptala y sale en la pared.⟧" }),
        ...(p.state === "wait" ? [] : [frameEl("button", { type: "button", className: "yes", textContent: "✔ ⟦Accept¦Aceptar⟧", onclick: () => act("framePicOk", "⟦Put this picture on the wall?¦¿Poner esta imagen en la pared?⟧", FRAME_O[lang].done) })]), " ",
        frameEl("button", { type: "button", className: "no", textContent: "✖ ⟦Reject¦Rechazar⟧", onclick: () => act("framePicNo", "⟦Reject this picture? The buyer can send another one.¦¿Rechazar esta imagen? El comprador puede mandar otra.⟧", "") })));
    }));
  }
  async function load() {
    if (!getToken()) return;
    const r = await call({ action: "frameList" });
    if (r.ok) { data = r; if (!box.contains(document.activeElement)) draw(); }
  }
  addEventListener("panellang", () => { lang = localStorage.getItem("payLang") || lang; draw(); });
  return { load, clear: () => { data = null; open = 0; fresh.clear(); box.replaceChildren(); } };
}

// ---------- imagen del comprador ----------
const PIC_T = {
  en: ["Upload the picture of your frame", "It is cropped to the shape of the frame.", "Send this picture", "✔ Picture sent. It goes on the wall when the club accepts it.", "Sending…", "That file is not a picture.", "Could not send it. Try again.", "Change the picture", "My frames", { on: "On the wall", paid: "Paid", wait: "Waiting for payment" }, "picture sent, waiting to be accepted", "You sent many today. Try tomorrow."],
  es: ["Sube la imagen de tu cuadro", "Se recorta a la forma del cuadro.", "Mandar esta imagen", "✔ Imagen enviada. Sale en la pared cuando el club la acepta.", "Enviando…", "Ese archivo no es una imagen.", "No se pudo mandar. Prueba otra vez.", "Cambiar la imagen", "Mis cuadros", { on: "En la pared", paid: "Pagado", wait: "Falta el pago" }, "imagen enviada, por aceptar", "Hoy has mandado muchas. Prueba mañana."]
};
const picLang = () => PIC_T[document.documentElement.lang] || PIC_T.en;
function picSender(n, token, done) {
  const t = picLang(), [w, h] = FRAME_SHAPE[n], note = frameEl("p", { className: "paynote", role: "status" });
  const shot = frameEl("img", { alt: "", hidden: true, className: "picshot" + (FRAME_ROUND.includes(n) ? " roundpic" : "") });
  shot.style.aspectRatio = w + "/" + h;
  const file = frameEl("input", { type: "file", accept: "image/*" }), send = frameEl("button", { type: "button", className: "btn hot", textContent: t[2], hidden: true });
  let image = "";
  file.onchange = async () => {
    if (!file.files[0]) return;
    note.textContent = ""; send.hidden = shot.hidden = true;
    try { image = await frameShrink(file.files[0], n); } catch { note.textContent = t[5]; return; }
    shot.src = "data:image/jpeg;base64," + image; send.hidden = shot.hidden = false;
  };
  send.onclick = async () => {
    send.disabled = true; note.textContent = t[4];
    const r = await api({ action: "picSend", token, n, image }).catch(() => ({}));
    note.textContent = r.ok ? t[3] : r.error === "limit" ? t[11] : t[6];
    send.disabled = false; send.hidden = !!r.ok;
    if (r.ok && done) done(r);
  };
  return frameEl("div", { className: "stack picsend" }, frameEl("b", { textContent: `🖼 ${t[0]} #${n}` }), frameEl("p", { className: "hint", textContent: t[1] }), file, shot, send, note);
}
function myFrames(box, getToken) {
  let mine = [];
  const draw = () => {
    const t = picLang();
    box.hidden = !mine.length;
    box.replaceChildren(frameEl("h3", { textContent: t[8] }), ...mine.map(m => frameEl("details", {}, frameEl("summary", { textContent: `#${m.n} — ${t[9][m.state]}${m.pic ? " · " + t[10] : ""}` }), picSender(m.n, getToken()))));
  };
  const load = async () => { const r = await api({ action: "picMine", token: getToken() }).catch(() => ({})); if (r.ok) { mine = r.mine; draw(); } };
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["lang"] });
  return { load };
}
