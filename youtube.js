// Reproductor flotante de YouTube: se mueve, se minimiza sin cortar el vídeo y se cierra.
(() => {
  const TT = { en: ["Hailey Baby Radio", "Paste a YouTube link", "Play", "That is not a YouTube link.", "Minimise", "Open", "Close"], es: ["Radio Hailey Baby", "Pega un enlace de YouTube", "Poner", "Eso no es un enlace de YouTube.", "Minimizar", "Abrir", "Cerrar"] };
  const t = () => TT[document.documentElement.lang] || TT.en;
  const el = shopEl, get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  // Lo que suena después del vídeo que pone el equipo: cafeterías japonesas y pop alegre. Pasan solos, sin repetir
  const NEXT = ["XN9avBWXOio", "Uj93hicGDNc", "4gunptlfRWQ", "6iMw7Fht4Rs", "4p9ER9wW6BA", "UX4taszimO0", "zZRkSafO7vg", "iC0UkNAjKos", "kkPCFas1KRc"];
  // "video|lista", igual que en el servidor
  const parse = url => {
    if (!/^https:\/\/((www|m|music)\.)?(youtube\.com|youtu\.be)\//i.test(url)) return null;
    const v = (url.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/|\/embed\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/) || [])[1] || "", l = (url.match(/[?&]list=([A-Za-z0-9_-]{10,60})/) || [])[1] || "";
    return v || l ? v + "|" + l : null;
  };
  const title = el("b"), min = el("button", { type: "button" }), close = el("button", { type: "button", textContent: "✕" });
  const head = el("header", {}, el("span", { className: "eq" }, el("i"), el("i"), el("i")), title, min, close);
  const play = el("button", { type: "button", className: "play", textContent: "▶" }), view = el("div", { className: "view" }, play);
  const input = el("input", { type: "url", maxLength: 300, required: true }), go = el("button"), note = el("p", { role: "status" });
  const form = el("form", {}, input, go), box = el("div", { id: "yt", className: "min idle" }, head, view, form, note);
  const reopen = el("button", { id: "yt-open", type: "button", textContent: "▶", hidden: true });
  document.body.append(box, reopen);
  let now = "", own = false; // own: enlace que pegó la persona; suena solo ese
  const words = () => { title.textContent = t()[0]; input.placeholder = t()[1]; go.textContent = t()[2]; const m = box.classList.contains("min"); min.textContent = m ? "▢" : "—"; min.title = m ? t()[5] : t()[4]; min.ariaLabel = min.title; close.title = close.ariaLabel = t()[6]; reopen.title = reopen.ariaLabel = "YouTube"; play.ariaLabel = t()[2]; };
  const small = on => { box.classList.toggle("min", on); words(); };
  function cue(code) {
    now = code;
    const v = code.split("|")[0];
    play.hidden = !code || code === "|";
    view.style.backgroundImage = `url(${v ? `https://i.ytimg.com/vi/${v}/hqdefault.jpg` : "img/recepcion.jpg"})`;
  }
  // El vídeo solo se carga cuando la persona pulsa: antes no hay cookies de YouTube
  function start() {
    const [v, l] = now.split("|"), q = new URLSearchParams({ autoplay: 1, rel: 0, playsinline: 1, ...(l ? { list: l } : own ? {} : { playlist: [v, ...NEXT.filter(x => x !== v)].join(",") }) });
    const frame = el("iframe", { src: `https://www.youtube-nocookie.com/embed/${v || "videoseries"}?${q}`, title: "YouTube", allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", referrerPolicy: "strict-origin-when-cross-origin" });
    view.replaceChildren(frame); box.classList.add("on"); box.classList.remove("idle");
  }
  const stop = () => { view.replaceChildren(play); box.classList.remove("on"); box.classList.add("idle"); };
  play.onclick = start;
  min.onclick = () => small(!box.classList.contains("min"));
  close.onclick = () => { stop(); box.hidden = true; reopen.hidden = false; put("ytClosed", "1"); };
  reopen.onclick = () => { box.hidden = false; reopen.hidden = true; small(false); put("ytClosed", ""); };
  form.onsubmit = e => { e.preventDefault(); const c = parse(input.value.trim()); note.textContent = c ? "" : t()[3]; if (c) { input.value = ""; own = true; cue(c); start(); } };
  // Arrastrar por la barra
  let grab = null;
  head.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; const r = box.getBoundingClientRect(); grab = [e.clientX - r.left, e.clientY - r.top]; head.setPointerCapture(e.pointerId); view.style.pointerEvents = "none"; });
  head.addEventListener("pointermove", e => { if (!grab) return; const x = Math.max(6, Math.min(innerWidth - box.offsetWidth - 6, e.clientX - grab[0])), y = Math.max(6, Math.min(innerHeight - 50, e.clientY - grab[1])); Object.assign(box.style, { left: x + "px", bottom: "auto", top: y + "px" }); });
  const drop = () => { grab = null; view.style.pointerEvents = ""; };
  head.addEventListener("pointerup", drop); head.addEventListener("pointercancel", drop);
  addEventListener("resize", () => Object.assign(box.style, { left: "", top: "", bottom: "" }));
  cue(video || "|"); onVideo = c => { if (!box.classList.contains("on")) cue(c); };
  if (get("ytClosed")) { box.hidden = true; reopen.hidden = false; }
  words();
  new MutationObserver(words).observe(document.documentElement, { attributeFilter: ["lang"] });
})();
