/* kanban_unico.js v1 - Kanban unico (Implantacao + Substituicao/Aumento de Quadro) por status.
   Espelha os dois quadros existentes; clicar no card abre o card original. Piloto: so PILOTO. */
(function () {
  var PILOTO = ["cristiano@elevalife.com.br"];
  var COLS = ["A fazer", "Em andamento", "Atrasado", "Concluído"];
  var ASSUNTOS = [
    { k: "Todos", cor: "#6e1423" },
    { k: "Implantação", cor: "#6e1423" },
    { k: "Substituição", cor: "#1f6fb2" },
    { k: "Aumento de Quadro", cor: "#2e8b3d" }
  ];
  var LIMITE = 40;
  var filtro = "Todos", itens = [], extra = {};

  function email() { try { return String(window.CURRENT_USER_EMAIL || "").toLowerCase(); } catch (e) { return ""; } }
  function liberado() { return window.KANBAN_UNICO_TODOS === true || PILOTO.indexOf(email()) >= 0; }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function corDe(k) { var a = ASSUNTOS.filter(function (x) { return x.k === k; })[0]; return a ? a.cor : "#555"; }

  function mapaImpl(t) {
    t = norm(t);
    if (/conclu/.test(t)) return "Concluído";
    if (/atras/.test(t)) return "Atrasado";
    if (/andamento/.test(t)) return "Em andamento";
    if (/fazer/.test(t)) return "A fazer";
    return null; // "A definir" fica de fora
  }
  function mapaCob(t) {
    t = norm(t);
    if (/conclu/.test(t)) return "Concluído";
    if (/atras/.test(t)) return "Atrasado";
    if (/registrada/.test(t)) return "A fazer";
    return "Em andamento";
  }
  function linhas(el) {
    var out = [];
    el.querySelectorAll("*").forEach(function (e) {
      if (e.children.length) return;
      if (e.tagName === "BUTTON" || e.tagName === "SELECT" || e.tagName === "INPUT") return;
      var t = e.textContent.replace(/\s+/g, " ").trim();
      if (t && !/^Ver no SharePoint/i.test(t)) out.push(t);
    });
    return out;
  }

  function coletar() {
    var out = [];
    var b1 = document.getElementById("board");
    if (b1) Array.prototype.forEach.call(b1.children, function (col) {
      var nome = (col.innerText.split("\n")[0] || "");
      var st = mapaImpl(nome); if (!st) return;
      col.querySelectorAll(".card").forEach(function (c) {
        var l = linhas(c).filter(function (x) { return !/^Ver no SharePoint/i.test(x); });
        out.push({ assunto: "Implantação", st: st, t: l[0] || "", sub: l.slice(1, 4), el: c });
      });
    });
    var b2 = document.getElementById("coberturasBoard");
    if (b2) Array.prototype.forEach.call(b2.children, function (col) {
      var nome = (col.innerText.split("\n")[0] || "");
      var st = mapaCob(nome);
      col.querySelectorAll(".card").forEach(function (c) {
        var txt = c.innerText;
        var l = linhas(c);
        var aum = /AUMENTO DE/i.test(txt);
        out.push({ assunto: aum ? "Aumento de Quadro" : "Substituição", st: st, t: l[0] || "", sub: l.slice(1, 4), el: c });
      });
    });
    return out;
  }

  function painel() {
    var p = document.getElementById("panel-kanbanunico");
    if (p) return p;
    var ref = document.getElementById("panel-kanban");
    p = document.createElement("div"); p.className = "panel"; p.id = "panel-kanbanunico";
    ref.insertAdjacentElement("afterend", p);
    return p;
  }

  function desenhar() {
    var p = painel();
    var cont = {}; ASSUNTOS.forEach(function (a) { cont[a.k] = 0; });
    itens.forEach(function (i) { if (i.st !== "Concluído") { cont.Todos++; cont[i.assunto]++; } });
    var top = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:12px 0">';
    ASSUNTOS.forEach(function (a) {
      var ativo = filtro === a.k;
      top += '<div class="ku-top" data-k="' + esc(a.k) + '" style="cursor:pointer;background:' + (ativo ? a.cor : "#fff") + ';color:' + (ativo ? "#fff" : "#333") + ';border:2px solid ' + a.cor + ';border-radius:12px;padding:12px 16px">' +
        '<div style="font-size:28px;font-weight:800;line-height:1.1">' + cont[a.k] + '</div><div style="font-size:13px">' + esc(a.k === "Todos" ? "Em aberto (todos)" : a.k + " em aberto") + '</div></div>';
    });
    top += '</div>';
    var h = '<div class="kanban-header"><h2 class="kanban-client-name">Kanban único</h2><div style="display:flex;gap:8px"><button type="button" class="rs-btn" id="kuAtualizar">Atualizar</button></div></div>' +
      '<div style="color:#777;font-size:13px">Implantação e Substituições/Aumento de Quadro por status. Clique em um card para abrir o original com todas as ações. Para mover cards, use os Kanbans de origem.</div>' + top +
      '<div style="display:grid;grid-template-columns:repeat(4,minmax(230px,1fr));gap:12px;overflow-x:auto;align-items:start">';
    COLS.forEach(function (c) {
      var lst = itens.filter(function (i) { return i.st === c && (filtro === "Todos" || i.assunto === filtro); });
      var mostra = extra[c] ? lst : lst.slice(0, LIMITE);
      h += '<div style="background:#f6eff0;border-radius:12px;padding:10px"><div style="font-weight:700;color:#6e1423;margin-bottom:8px">' + c + ' <span style="color:#888;font-weight:400">(' + lst.length + ')</span></div>';
      mostra.forEach(function (i) {
        h += '<div class="ku-card" data-n="' + itens.indexOf(i) + '" style="background:#fff;border-left:5px solid ' + corDe(i.assunto) + ';border-radius:8px;padding:9px 11px;margin-bottom:8px;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.08)">' +
          '<div style="display:inline-block;background:' + corDe(i.assunto) + ';color:#fff;border-radius:999px;padding:1px 9px;font-size:11px;font-weight:700;margin-bottom:4px">' + esc(i.assunto) + '</div>' +
          '<div style="font-weight:700;font-size:13px;line-height:1.25">' + esc(i.t) + '</div>' +
          i.sub.map(function (s) { return '<div style="font-size:12px;color:#666;line-height:1.3">' + esc(s.length > 70 ? s.slice(0, 70) + "..." : s) + '</div>'; }).join("") + '</div>';
      });
      if (lst.length > mostra.length) h += '<button type="button" class="rs-btn ku-mais" data-c="' + esc(c) + '" style="width:100%">Mostrar mais (' + (lst.length - mostra.length) + ')</button>';
      h += '</div>';
    });
    h += '</div>';
    p.innerHTML = h;
    p.querySelectorAll(".ku-top").forEach(function (e) { e.onclick = function () { filtro = e.getAttribute("data-k"); desenhar(); }; });
    p.querySelectorAll(".ku-mais").forEach(function (e) { e.onclick = function () { extra[e.getAttribute("data-c")] = true; desenhar(); }; });
    p.querySelector("#kuAtualizar").onclick = recarregar;
    p.querySelectorAll(".ku-card").forEach(function (e) {
      e.onclick = function () {
        var it = itens[Number(e.getAttribute("data-n"))];
        if (it && it.el && document.body.contains(it.el)) it.el.click(); else { recarregar(); }
      };
    });
  }

  var pollId = null;
  function recarregar() {
    itens = coletar(); desenhar();
    if (pollId) clearInterval(pollId);
    var n = 0;
    pollId = setInterval(function () {
      n++;
      var p = document.getElementById("panel-kanbanunico");
      if (!p || !p.classList.contains("active") || n > 25) { clearInterval(pollId); pollId = null; return; }
      var tem = document.querySelectorAll("#coberturasBoard .card").length;
      var mostrado = itens.filter(function (i) { return i.assunto !== "Implanta\u00e7\u00e3o"; }).length;
      if (tem && tem !== mostrado) { itens = coletar(); desenhar(); }
      else if (!tem && typeof window.renderCoberturas === "function" && n % 3 === 0) { try { window.renderCoberturas(); } catch (e) {} }
    }, 2000);
  }

  function abrir() {
    document.querySelectorAll(".tab.active").forEach(function (t) { t.classList.remove("active"); });
    document.querySelectorAll(".panel.active").forEach(function (t) { t.classList.remove("active"); });
    document.getElementById("kuTab").classList.add("active");
    painel().classList.add("active");
    recarregar();
  }

  function menu() {
    var k = document.querySelector('.tab-sub[data-tab="kanban"]');
    if (!k) return false;
    var t = document.createElement("div");
    t.className = "tab tab-sub"; t.id = "kuTab";
    t.innerHTML = '<span class="tab-icon">🧩</span>Kanban único';
    t.addEventListener("click", abrir);
    k.insertAdjacentElement("afterend", t);
    return true;
  }

  function iniciar() {
    var n = 0;
    var e = setInterval(function () {
      n++;
      if (email()) {
        clearInterval(e);
        if (!liberado()) return;
        var m = setInterval(function () { if (menu()) clearInterval(m); }, 700);
        setTimeout(function () { clearInterval(m); }, 30000);
      } else if (n > 120) clearInterval(e);
    }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
