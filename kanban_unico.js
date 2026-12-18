/* kanban_unico.js v1 - Kanban unico (Implantacao + Substituicao/Aumento de Quadro) por status.
   Espelha os dois quadros existentes; clicar no card abre o card original. Piloto: so PILOTO. */
(function () {
  var PILOTO = ["cristiano@elevalife.com.br", "gisleiny@elevalife.com.br"];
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
  function liberado() { return true; }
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
    var dados = [];
    try { dados = (window.coberturaHistoricoData || []); } catch (e) {}
    var low = function (e) { return String(e || "").toLowerCase(); };
    var selR = []; try { selR = (window.selectedResponsaveis || []).map(low); } catch (e) {}
    var admins = []; try { admins = (window.COB_ADMINS || []).map(low); } catch (e) {}
    var selAdmin = selR.some(function (e) { return admins.indexOf(e) !== -1; });
    var vis = (typeof window.cobVisivelParaMim === "function") ? window.cobVisivelParaMim : function () { return true; };
    dados.forEach(function (f) {
      if (!f || (f.__id && String(f.__id).indexOf("aval-") === 0)) return;
      var ok = true; try { ok = vis(f); } catch (e) {}
      // Filtro de responsavel: Gisleiny e Joao (admins) enxergam TODAS as solicitacoes;
      // para os demais, vale quem consta como responsavel (1o, 2o ou 3o).
      if (selR.length) {
        if (selAdmin) ok = true;
        else {
          var resp = [f.EmailResponsavel, f.EmailResponsavel2, f.EmailResponsavel3].map(function (e) { return String(e || "").toLowerCase(); });
          ok = selR.some(function (e) { return resp.indexOf(e) !== -1; });
        }
      }
      if (!ok) return;
      var stOrig = f.StatusSolicitacao || "Registrada";
      var aum = f.MotivoSubstituicao === "Aumento de Quadro";
      var prazo = f.PrazoConclusao ? "Prazo: " + new Date(f.PrazoConclusao).toLocaleDateString("pt-BR") : "Sem prazo definido";
      var sub = [];
      if (!aum && f.MotivoSubstituicao) sub.push(f.MotivoSubstituicao);
      if (f.ProfissionalTitular) sub.push("Titular: " + f.ProfissionalTitular);
      sub.push(stOrig + " · " + prazo);
      out.push({ assunto: aum ? "Aumento de Quadro" : "Substituição", st: mapaCob(stOrig), t: f.Cliente || f.Area || f.Title || "Solicitação", sub: sub, id: f.__id });
    });
    return out;
  }
  function abrirOriginal(it) {
    if (it.el && document.body.contains(it.el)) { it.el.click(); return; }
    if (it.id != null) {
      var q = function () { return document.querySelector('#coberturasBoard .card[data-id="' + String(it.id).replace(/"/g, "") + '"]'); };
      var c = q();
      if (!c && typeof window.buildCoberturasBoard === "function") { try { window.buildCoberturasBoard(); } catch (e) {} c = q(); }
      if (c) { c.click(); return; }
    }
    if (typeof window.showToast === "function") window.showToast("Abra a tela de Solicitações para ver este card.");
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
        if (it) abrirOriginal(it);
      };
    });
  }

  var pollId = null;
  function recarregar() {
    itens = coletar(); desenhar();
    try { if (typeof window.loadCoberturaHistorico === "function") { var pr = window.loadCoberturaHistorico(); if (pr && pr.then) pr.then(function () { itens = coletar(); desenhar(); }); } } catch (e) {}
    if (pollId) clearInterval(pollId);
    var n = 0, ult = "";
    pollId = setInterval(function () {
      n++;
      var p = document.getElementById("panel-kanbanunico");
      if (!p || !p.classList.contains("active") || n > 40) { clearInterval(pollId); pollId = null; return; }
      var novo = coletar();
      var ass = novo.map(function (i) { return i.assunto[0] + i.st + (i.id || i.t); }).join("|");
      if (ass !== ult) { ult = ass; itens = novo; desenhar(); }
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

/* Ajuste dos filtros do Kanban (clientes/responsavel):
   - "Limpar" passa a deixar TODOS desmarcados (antes o sistema remarcava tudo logo em seguida);
   - filtro de responsavel considera tambem o 2o e 3o responsaveis e ignora maiusculas. */
(function () {
  var KEY = "clientsCleared";
  function flag(v) { try { if (v === undefined) return localStorage.getItem(KEY) === "1"; if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) {} return false; }
  function pronto() { return typeof window.refreshClientFilter === "function" && typeof window.clearAllClients === "function" && typeof window.itemsForResponsaveis === "function"; }
  function aplicar() {
    var oRefresh = window.refreshClientFilter, oClear = window.clearAllClients, oAll = window.selectAllClients, oTog = window.toggleClientSelection;
    window.refreshClientFilter = function () {
      var vazio = flag() && window.selectedClients && window.selectedClients.length === 0;
      oRefresh.apply(this, arguments);
      if (vazio) {
        window.selectedClients = [];
        if (typeof window.saveSelectedClients === "function") window.saveSelectedClients();
        document.querySelectorAll("#clientFilterList input[type=checkbox]").forEach(function (i) { i.checked = false; });
        var lb = document.getElementById("clientFilterLabel");
        if (lb) lb.textContent = "Nenhum cliente selecionado";
      }
    };
    window.clearAllClients = function () { flag(true); return oClear.apply(this, arguments); };
    window.selectAllClients = function () { flag(false); return oAll.apply(this, arguments); };
    window.toggleClientSelection = function (c, checked) { if (checked) flag(false); return oTog.apply(this, arguments); };
    function emails(it) { return [it.emailResponsavel, it.emailResponsavel2, it.emailResponsavel3].filter(Boolean).map(function (e) { return String(e).toLowerCase(); }); }
    window.itemsForResponsaveis = function (items) {
      var sel = (window.selectedResponsaveis || []).map(function (e) { return String(e).toLowerCase(); });
      if (!sel.length) return items;
      return items.filter(function (it) { return emails(it).some(function (e) { return sel.indexOf(e) !== -1; }); });
    };
    if (typeof window.responsavelEmailsFromItems === "function") {
      window.responsavelEmailsFromItems = function () {
        var out = [];
        (window.ITEMS || []).forEach(function (it) { [it.emailResponsavel, it.emailResponsavel2, it.emailResponsavel3].forEach(function (e) { if (e && out.indexOf(e) === -1) out.push(e); }); });
        out.sort(function (a, b) { return window.responsavelDisplayName(a).localeCompare(window.responsavelDisplayName(b)); });
        return out;
      };
    }
  }
  var n = 0, t = setInterval(function () { n++; if (pronto()) { clearInterval(t); aplicar(); } else if (n > 100) clearInterval(t); }, 300);
})();
