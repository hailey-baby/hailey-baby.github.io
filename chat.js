// Chat privado comprador <-> dueño. Sirve para la web (comprador) y para el panel (dueño).
// Todo el texto se pinta con textContent: nada de lo que escribe otra persona se interpreta como HTML.
const CHAT_T = (() => {
  const keys = "open,title,privacy,email,send_code,code,enter,name,message,attach,send,empty,you,owner,sent,close,e_code,e_wait,e_limit,e_image,e_invalid,e_full,e_net,new_reply,topic,k_pay,k_idea,k_other".split(",");
  const make = s => Object.fromEntries(s.split("|").map((v, i) => [keys[i], v]));
  return {
    en: make("Message the team|Private chat with the team|Send your payment screenshot, a suggestion or a picture. Only the website administration can read it. In payment screenshots, cover card numbers, balances and anything you do not want to show.|Your email|Send me a code|Code|Enter|Your exact VRChat name|Write a message|Add a picture|Send|No messages yet.|You|Hailey Baby|Sent.|Close|Wrong or expired code.|Wait a minute before asking for another code.|You reached today's limit. Try tomorrow.|That image could not be used. Try another one.|Write your VRChat name and a message or a picture.|The chat is full. Contact the owner in-world.|Cannot reach the server.|New reply|What is it about?|💳 Payment|💡 Suggestion|💬 Something else"),
    es: make("Escribir al equipo|Chat privado con el equipo|Manda el comprobante de tu pago, una sugerencia o una imagen. Solo lo lee la administración de la web. En las capturas de pago, tapa números de tarjeta, saldos y todo lo que no quieras enseñar.|Tu correo|Enviarme un código|Código|Entrar|Tu nombre exacto de VRChat|Escribe un mensaje|Añadir imagen|Enviar|Todavía no hay mensajes.|Tú|Hailey Baby|Enviado.|Cerrar|Código incorrecto o caducado.|Espera un minuto antes de pedir otro código.|Has llegado al límite de hoy. Prueba mañana.|No se pudo usar esa imagen. Prueba con otra.|Escribe tu nombre de VRChat y un mensaje o una imagen.|El chat está lleno. Habla con el equipo en el mundo.|No se puede conectar con el servidor.|Respuesta nueva|¿De qué se trata?|💳 Pago|💡 Sugerencia|💬 Otra cosa"),
  };
})();

const chatEl = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// Reduce la captura y la vuelve a codificar como JPEG (así tampoco viajan los metadatos del archivo)
async function chatShrink(file) {
  const bitmap = await createImageBitmap(file);
  let side = 1600;
  for (const quality of [0.85, 0.75, 0.65, 0.55, 0.45]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = chatEl("canvas", { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    const g = canvas.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data.length <= 880000) return data;
    side = Math.round(side * 0.8);
  }
  throw new Error("image");
}

const chatImages = new Map(); // imágenes ya descargadas en esta visita
function chatBubbles(list, messages, names, fetchImage) {
  list.replaceChildren(...messages.map(m => {
    const bubble = chatEl("div", { className: "bubble " + m.from },
      chatEl("small", { textContent: `${names[m.from]} · ${new Date(m.date * 1000).toLocaleString()}${m.kind && names.kinds[m.kind] ? " · " + names.kinds[m.kind] : ""}` }));
    if (m.text) bubble.append(chatEl("p", { textContent: m.text }));
    if (m.img) {
      const img = chatEl("img", { alt: "📎", title: "🔍" });
      img.addEventListener("click", () => img.classList.toggle("big"));
      if (chatImages.has(m.img)) img.src = chatImages.get(m.img);
      else fetchImage(m.img).then(r => { if (r.ok) { img.src = "data:image/jpeg;base64," + r.data; chatImages.set(m.img, img.src); } });
      bubble.append(img);
    }
    return bubble;
  }));
  list.scrollTop = list.scrollHeight;
}

// ---------- web pública: botón y ventana del comprador ----------
function chatBuyer() {
  const lang = () => CHAT_T[document.documentElement.lang] || CHAT_T.en;
  const read = () => { try { return JSON.parse(localStorage.getItem("account")); } catch { return null; } };
  const dialog = chatEl("dialog", { className: "chatbox" });
  const button = chatEl("button", { id: "chat-open", type: "button", textContent: "💬" });
  const label = () => { button.title = lang().open; button.setAttribute("aria-label", lang().open); };
  document.body.append(button, dialog);
  label();
  new MutationObserver(label).observe(document.documentElement, { attributeFilter: ["lang"] });
  let email = "", timer = 0;

  const errorText = (t, e) => e === "links" ? xLang().privlink : e === "email" ? xLang().badmail : t["e_" + e] || t.e_net;
  const call = async data => { try { return await api(data); } catch { return { ok: false, error: "net" }; } };

  function frame(...kids) {
    const t = lang();
    const note = chatEl("p", { className: "paynote", role: "status" });
    const tab = (label, on, fn) => chatEl("button", { type: "button", className: on ? "on" : "", textContent: label, onclick: fn });
    const tabs = chatEl("div", { className: "paylangs" }, tab(shopLang().priv, true, () => conversation()), tab(shopLang().pub, false, () => publicChat()));
    dialog.replaceChildren(tabs, chatEl("h3", { textContent: t.title }), chatEl("p", { className: "hint", textContent: t.privacy }), ...kids, note,
      chatEl("button", { type: "button", className: "link", textContent: t.close, onclick: () => dialog.close() }));
    return note;
  }

  function signIn(step) {
    const t = lang();
    const input = step === "mail"
      ? chatEl("input", { type: "email", required: true, placeholder: t.email, autocomplete: "email" })
      : chatEl("input", { required: true, placeholder: t.code, inputMode: "numeric", maxLength: 6, autocomplete: "one-time-code" });
    const form = chatEl("form", { className: "stack" }, input, chatEl("button", { className: "btn hot", textContent: step === "mail" ? t.send_code : t.enter }));
    const note = frame(form);
    form.onsubmit = async e => {
      e.preventDefault();
      note.textContent = "…";
      if (step === "mail") email = input.value;
      const r = await call(step === "mail" ? { action: "userCode", email } : { action: "userVerify", email, code: input.value });
      if (!r.ok) { note.textContent = errorText(t, r.error); return; }
      if (r.boss) { location.href = "admin.html"; return; }
      if (step === "mail") return signIn("code");
      localStorage.setItem("account", JSON.stringify({ token: r.token, email: r.email }));
      conversation();
    };
  }

  // Chat público: mismo botón, otra pestaña
  function publicChat() {
    const account = read();
    if (!account) return signIn("mail");
    clearInterval(timer);
    const t = lang(), box = chatEl("div");
    const tab = (label, on, fn) => chatEl("button", { type: "button", className: on ? "on" : "", textContent: label, onclick: fn });
    dialog.replaceChildren(chatEl("div", { className: "paylangs" }, tab(shopLang().priv, false, () => conversation()), tab(shopLang().pub, true, () => publicChat())), box,
      chatEl("button", { type: "button", className: "link", textContent: t.close, onclick: () => dialog.close() }));
    const f = forumView(box, () => account.token, false);
    f.load();
    timer = setInterval(() => { if (dialog.open && !document.hidden) f.load(); }, 20000);
  }

  async function conversation() {
    clearInterval(timer);
    const account = read();
    if (!account) return signIn("mail");
    const t = lang();
    const list = chatEl("div", { className: "chatlist" });
    const name = chatEl("input", { placeholder: t.name, maxLength: 64, required: true });
    const message = chatEl("textarea", { placeholder: t.message, maxLength: 500, rows: 2 });
    const file = chatEl("input", { type: "file", accept: "image/*" });
    const send = chatEl("button", { className: "btn hot", textContent: t.send });
    // El tema hay que elegirlo: así un comprobante de pago no se confunde con una sugerencia
    const kinds = { pay: t.k_pay, idea: t.k_idea, other: t.k_other };
    const topic = chatEl("fieldset", { className: "topics" }, chatEl("legend", { textContent: t.topic }), ...Object.entries(kinds).map(([k, label]) => chatEl("label", {}, chatEl("input", { type: "radio", name: "topic", value: k, required: true, checked: window.chatKind === k }), chatEl("span", { textContent: label }))));
    window.chatKind = "";
    const form = chatEl("form", { className: "stack" }, topic, name, message, chatEl("label", { className: "chatfile" }, chatEl("span", { textContent: "📎 " + t.attach }), file), send);
    const note = frame(list, form);
    const fetchImage = img => call({ action: "chatImage", token: account.token, img });
    let count = -1;
    const paint = r => {
      if (!r.ok) {
        if (r.error === "session") { localStorage.removeItem("account"); clearInterval(timer); signIn("mail"); }
        else note.textContent = errorText(t, r.error);
        return false;
      }
      if (r.name && !name.value) name.value = r.name;
      if (r.messages.length !== count) {
        count = r.messages.length;
        if (count) chatBubbles(list, r.messages, { user: t.you, owner: t.owner, bot: shopLang().bot, kinds }, fetchImage);
        else list.replaceChildren(chatEl("p", { className: "hint", textContent: t.empty }));
      }
      return true;
    };
    form.onsubmit = async e => {
      e.preventDefault();
      send.disabled = true;
      note.textContent = "…";
      let image = "";
      try { if (file.files[0]) image = await chatShrink(file.files[0]); }
      catch { note.textContent = t.e_image; send.disabled = false; return; }
      if (paint(await call({ action: "chatSend", token: account.token, name: name.value, text: message.value, image, kind: form.elements.topic.value }))) {
        message.value = file.value = "";
        note.textContent = t.sent;
      }
      send.disabled = false;
    };
    if (window.chatDraft) { message.value = window.chatDraft; window.chatDraft = ""; }
    paint(await call({ action: "chatMine", token: account.token }));
    clearInterval(timer);
    timer = setInterval(async () => { if (dialog.open && !document.hidden) paint(await call({ action: "chatMine", token: account.token })); }, 30000);
  }

  button.addEventListener("click", () => { dialog.showModal(); conversation(); });
  dialog.addEventListener("close", () => clearInterval(timer));
}

// ---------- panel del dueño ----------
function chatOwner(box, getToken) {
  const KINDS = { pay: "💳 ⟦Payment¦Pago⟧", idea: "💡 ⟦Suggestion¦Sugerencia⟧", other: "💬 ⟦Something else¦Otra cosa⟧" };
  const people = chatEl("ul");
  const view = chatEl("div");
  const note = chatEl("p", { className: "paynote", role: "status" });
  const refresh = chatEl("button", { type: "button", className: "btn ghost", textContent: "⟦Check for new messages¦Mirar si hay mensajes nuevos⟧", onclick: () => load() });
  box.append(chatEl("h3", { textContent: "🔒 ⟦Private messages¦Mensajes privados⟧" }),
    chatEl("p", { className: "hint", textContent: "⟦Payments, suggestions and pictures that registered people send you. Only the administration can read them. For payments: 1. Press a name. 2. Look at the screenshot AND check that the money really arrived (a screenshot can be fake). 3. Approve it in “Sales”. Chats without activity are deleted after 90 days.¦Pagos, sugerencias e imágenes que te manda la gente registrada. Solo los lee la administración. Para los pagos: 1. Pulsa un nombre. 2. Mira la captura Y comprueba que el dinero llegó de verdad (una captura puede ser falsa). 3. Apruébalo en «Ventas». Los chats sin actividad se borran a los 90 días.⟧" }),
    refresh, people, view, note);
  const call = async data => {
    try {
      const r = await api({ ...data, token: getToken() });
      note.textContent = r.ok ? "" : "⟦Could not do that. Sign in again if it keeps happening.¦No se pudo. Si sigue pasando, entra otra vez.⟧";
      return r;
    } catch { note.textContent = "⟦Cannot reach the server.¦No se puede conectar con el servidor.⟧"; return { ok: false }; }
  };

  function open(id, r) {
    const list = chatEl("div", { className: "chatlist" });
    const answer = chatEl("textarea", { placeholder: "⟦Write a reply¦Escribe una respuesta⟧", maxLength: 500, rows: 2, required: true });
    const form = chatEl("form", { className: "stack" }, answer, chatEl("button", { className: "btn hot", textContent: "⟦Send reply¦Enviar respuesta⟧" }));
    form.onsubmit = async e => {
      e.preventDefault();
      const done = await call({ action: "chatReply", id, text: answer.value });
      if (done.ok) open(id, done);
    };
    const remove = chatEl("button", { type: "button", className: "no", textContent: "⟦Delete this chat¦Borrar este chat⟧", onclick: async () => {
      if (confirm(`⟦Delete this chat and its screenshots?¦¿Borrar este chat y sus capturas?⟧\n${r.name}`) && (await call({ action: "chatDelete", id })).ok) { view.replaceChildren(); load(); }
    } });
    view.replaceChildren(chatEl("h4", { textContent: `${r.name} — ${r.email}` }), list, form, remove);
    chatBubbles(list, r.messages, { user: r.name, owner: "⟦You¦Tú⟧", bot: "🤖", kinds: KINDS }, img => call({ action: "chatImage", id, img }));
  }

  async function load() {
    if (!getToken()) return;
    const r = await call({ action: "chatList" });
    if (!r.ok) return;
    people.replaceChildren(...r.threads.map(t => chatEl("li", {},
      chatEl("span", { textContent: `${t.unread ? "🔴 " + t.unread + " ⟦new¦nuevos⟧ — " : ""}${KINDS[t.kind] ? KINDS[t.kind] + " — " : ""}${t.name} — ${t.email} — ${new Date(t.last * 1000).toLocaleDateString()}` }),
      chatEl("button", { type: "button", className: "yes", textContent: "⟦Open¦Abrir⟧", onclick: async () => {
        const one = await call({ action: "chatOpen", id: t.id });
        if (one.ok) { open(t.id, one); load(); }
      } }))));
    if (!r.threads.length) people.append(chatEl("li", { textContent: "⟦No messages yet.¦Todavía no hay mensajes.⟧" }));
  }
  return { load, clear: () => { people.replaceChildren(); view.replaceChildren(); chatImages.clear(); } };
}
