/* vagas_menu.js v1 - menu unico "Vagas" + cards "Ultimas vagas criadas" + detalhe de candidaturas.
   Piloto: so aparece para os e-mails em PILOTO (ou se window.VAGAS_TODOS === true). */
(function () {
  var URL_API = "https://elevalife-ats.vercel.app/api/ats";
  var PILOTO = ["cristiano@elevalife.com.br", "gisleiny@elevalife.com.br"];
  var feito = false;

  function email() { try { return String(window.CURRENT_USER_EMAIL || "").toLowerCase(); } catch (e) { return ""; } }
  function liberado() { return true; }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function toast(m, err) { if (typeof showToast === "function") showToast(m, !!err); else alert(m); }
  function fmt(d) { if (!d) return ""; var x = new Date(d); return isNaN(x) ? String(d).slice(0, 10) : x.toLocaleDateString("pt-BR"); }

  async function get(params) {
    var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    var r = await fetch(URL_API + "?" + q);
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.erro || j.error || r.status);
    return j.data !== undefined ? j.data : j;
  }
  function lista(p) { return !p ? [] : Array.isArray(p) ? p : Object.keys(p).reduce(function (a, k) { return a.concat(p[k] || []); }, []); }
  function ehNovo(c) { return (c.fonte === "publico" || c.fonte_publico) && c.etapa === "Inscrito"; }

  /* ---------- menu ---------- */
  function menu() {
    var rsTab = document.getElementById("rsTab"), rsLabel = document.getElementById("rsLabel");
    if (!rsTab || !rsLabel) return false;
    var cob = null;
    Array.from(rsTab.parentElement.children).forEach(function (e) {
      if (e.classList.contains("tab-group-label") && /Cobertura/i.test(e.textContent)) cob = e;
    });
    if (!cob) return false;
    cob.textContent = "Vagas";
    rsLabel.style.display = "none";

    var cards = document.createElement("div");
    cards.className = "tab tab-sub";
    cards.id = "vgCardsTab";
    cards.innerHTML = '<span class="tab-ico">🆕</span><span class="tab-txt">Últimas vagas</span>';
    cards.addEventListener("click", abrir);
    cob.insertAdjacentElement("afterend", cards);

    // R&S passa a ficar sob "Vagas": move os itens logo apos "Gestao de Ferias"
    var ferias = null;
    Array.from(rsTab.parentElement.children).forEach(function (e) { if (/Férias/i.test(e.textContent) && e.classList.contains("tab")) ferias = e; });
    var ancora = ferias || cards;
    ["rsTab", "rtTab", "adTab", "inTab"].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      ancora.insertAdjacentElement("afterend", el); ancora = el;
    });
    var tx = function (id, t) { var el = document.getElementById(id); if (el && el.lastChild) el.lastChild.textContent = t; };
    tx("rsTab", "Gestão de vagas"); tx("rtTab", "Banco de Talentos (R&S)");
    return true;
  }

  /* ---------- painel ---------- */
  function painel() {
    var p = document.getElementById("panel-vagascards");
    if (p) return p;
    var rs = document.getElementById("panel-rs");
    p = document.createElement("div");
    p.className = "panel"; p.id = "panel-vagascards";
    rs.insertAdjacentElement("afterend", p);
    return p;
  }
  function abrir() {
    document.querySelectorAll(".tab.active").forEach(function (t) { t.classList.remove("active"); });
    document.querySelectorAll(".panel.active").forEach(function (t) { t.classList.remove("active"); });
    document.getElementById("vgCardsTab").classList.add("active");
    painel().classList.add("active");
    carregar();
  }
  window.vagasCardsAbrir = function () { if (document.getElementById("vgCardsTab")) abrir(); };

  async function carregar() {
    var p = painel();
    p.innerHTML = '<div class="kanban-header"><h2 class="kanban-client-name">Últimas vagas criadas</h2></div><div style="padding:20px;color:#888">Carregando...</div>';
    try {
      var vs = await get({ r: "vagas" });
      vs = vs.filter(function (v) { return v.status !== "Rascunho"; })
        .sort(function (a, b) { return String(b.criado_em).localeCompare(String(a.criado_em)); }).slice(0, 18);
      var det = await Promise.all(vs.map(function (v) { return get({ r: "vaga", id: v.id }).catch(function () { return null; }); }));
      var cartoes = vs.map(function (v, i) {
        var pl = lista(det[i] && det[i].pipeline), nv = pl.filter(ehNovo).length;
        return { v: v, pl: pl, nv: nv };
      });
      var html = '<div class="kanban-header"><h2 class="kanban-client-name">Últimas vagas criadas</h2></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-top:12px">';
      cartoes.forEach(function (c, i) {
        html += '<div class="vg-card" data-i="' + i + '" style="background:#fff;border:1px solid #e5d9db;border-radius:12px;padding:14px 16px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.06)">' +
          '<div style="font-weight:700;color:#3a0b14;font-size:15px;line-height:1.25">' + esc(c.v.cargo) + '</div>' +
          '<div style="color:#777;font-size:12px;margin:3px 0 10px">' + esc(c.v.cliente || c.v.area || "") + (c.v.status !== "Aberta" ? ' · ' + esc(c.v.status) : '') + '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:13px">' + c.pl.length + (c.pl.length === 1 ? " candidato" : " candidatos") + '</span>' +
          (c.nv ? '<span class="vg-novos" title="Ver top 10 por IA" style="background:#e8731a;color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;cursor:pointer">' + c.nv + (c.nv === 1 ? " novo" : " novos") + '</span>' : '') + '</div></div>';
      });
      html += '</div>';
      if (!cartoes.length) html += '<div style="padding:20px;color:#888">Nenhuma vaga.</div>';
      p.innerHTML = html;
      p.querySelectorAll(".vg-card").forEach(function (el) {
        el.addEventListener("click", function () { detalhe(cartoes[Number(el.getAttribute("data-i"))]); });
        var nb = el.querySelector(".vg-novos");
        if (nb) nb.addEventListener("click", function (ev) { ev.stopPropagation(); ranking(cartoes[Number(el.getAttribute("data-i"))], true); });
      });
    } catch (e) { p.innerHTML += '<div style="padding:20px;color:#b00">Erro: ' + esc(e.message) + '</div>'; }
  }

  function detalhe(c) {
    var p = painel();
    var linhas = c.pl.slice().sort(function (a, b) { return (ehNovo(b) ? 1 : 0) - (ehNovo(a) ? 1 : 0) || String(b.desde).localeCompare(String(a.desde)); })
      .map(function (x, i) {
        return '<tr style="border-bottom:1px solid #eee"><td style="padding:8px 6px"><b>' + esc(x.nome || "(sem nome)") + '</b>' + (ehNovo(x) ? ' <span style="background:#e8731a;color:#fff;border-radius:999px;padding:1px 8px;font-size:11px">novo</span>' : '') + '</td>' +
          '<td style="padding:8px 6px">' + esc(x.etapa) + '</td><td style="padding:8px 6px">' + (x.fonte === "publico" ? "Portal externo" : esc(x.fonte || "")) + '</td><td style="padding:8px 6px">' + fmt(x.desde) + '</td>' +
          '<td style="padding:8px 6px;white-space:nowrap"><button type="button" class="rs-btn vg-cv" data-i="' + i + '">Currículo</button></td></tr>';
      }).join("");
    var ord = c.pl.slice().sort(function (a, b) { return (ehNovo(b) ? 1 : 0) - (ehNovo(a) ? 1 : 0) || String(b.desde).localeCompare(String(a.desde)); });
    p.innerHTML = '<div class="kanban-header"><h2 class="kanban-client-name">' + esc(c.v.cargo) + '</h2>' +
      '<button type="button" class="rs-btn" id="vgVoltar">← Voltar às vagas</button></div>' +
      '<div style="color:#777;margin:4px 0 12px">' + esc(c.v.cliente || "") + (c.v.area ? ' · ' + esc(c.v.area) : '') + (c.v.local_trabalho ? ' · ' + esc(c.v.local_trabalho) : '') + ' · ' + c.pl.length + ' candidatura(s), ' + c.nv + ' nova(s)</div>' +
      (c.pl.length ? '<table style="width:100%;border-collapse:collapse;font-size:14px;background:#fff"><thead><tr style="text-align:left;color:#6e1423;border-bottom:2px solid #e5d9db"><th style="padding:8px 6px">Candidato</th><th style="padding:8px 6px">Etapa</th><th style="padding:8px 6px">Origem</th><th style="padding:8px 6px">Entrada</th><th></th></tr></thead><tbody>' + linhas + '</tbody></table>' : '<div style="padding:16px;color:#888">Ainda sem candidaturas.</div>') +
      '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="rs-btn" id="vgTop">Top 10 por IA' + (c.nv ? ' (novos)' : '') + '</button>' +
      (c.nv ? '<button type="button" class="rs-btn" id="vgTopTodos">Top 10 de todos</button>' : '') +
      '<button type="button" class="rs-btn" id="vgGestao">Abrir na gestão de vagas</button></div>';
    document.getElementById("vgVoltar").onclick = carregar;
    document.getElementById("vgTop").onclick = function () { ranking(c, !!c.nv); };
    if (document.getElementById("vgTopTodos")) document.getElementById("vgTopTodos").onclick = function () { ranking(c, false); };
    document.getElementById("vgGestao").onclick = function () { var t = document.getElementById("rsTab"); if (t) t.click(); };
    p.querySelectorAll(".vg-cv").forEach(function (b) {
      b.onclick = async function () {
        var x = ord[Number(b.getAttribute("data-i"))];
        try { var j = await get({ r: "curriculo-url", id: x.candidato_id }); if (j.url) window.open(j.url, "_blank"); else toast("Currículo indisponível.", true); }
        catch (e) { toast("Erro: " + e.message, true); }
      };
    });
  }

  /* ---------- ranking top 10 por IA ---------- */
  async function post(body) {
    body.usuario = window.CURRENT_USER_EMAIL || "";
    var r = await fetch(URL_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.error || j.erro || ("HTTP " + r.status));
    return j.data !== undefined ? j.data : j;
  }
  function lis(a) { return (Array.isArray(a) ? a : a ? [a] : []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); }
  function pill(n) {
    var cor = n >= 70 ? "#2e8b3d" : n >= 45 ? "#c98a00" : "#b3261e";
    return '<span style="background:' + cor + ';color:#fff;border-radius:999px;padding:2px 10px;font-weight:700">' + Math.round(n) + '</span>';
  }
  async function ranking(c, soNovos) {
    var p = painel();
    var base = c.pl.filter(function (x) { return x.candidato_id && x.etapa !== "Reprovado" && x.etapa !== "Contratado" && (!soNovos || ehNovo(x)); });
    p.innerHTML = '<div class="kanban-header"><h2 class="kanban-client-name">Top 10 por IA - ' + esc(c.v.cargo) + '</h2><button type="button" class="rs-btn" id="vgVoltar2">← Voltar</button></div>' +
      '<div id="vgRkMsg" style="margin:10px 0;color:#555">Lendo análises existentes...</div><div id="vgRkOut"></div>';
    document.getElementById("vgVoltar2").onclick = function () { detalhe(c); };
    var msg = document.getElementById("vgRkMsg");
    if (!base.length) { msg.textContent = "Sem candidatos para analisar."; return; }
    var tri = {};
    try { (await get({ r: "triagens", vaga_id: c.v.id }) || []).forEach(function (x) { tri[x.candidato_id] = x; }); } catch (e) {}
    var falta = base.filter(function (x) { return !tri[x.candidato_id]; });
    if (falta.length) {
      if (!confirm(falta.length + " candidato(s) ainda sem análise. Analisar agora com IA? (limite de 30 análises por dia)")) { msg.textContent = "Ranking parcial, só com análises já feitas."; }
      else {
        for (var i = 0; i < falta.length; i++) {
          msg.textContent = "Analisando " + (i + 1) + " de " + falta.length + ": " + (falta[i].nome || "") + "...";
          try { await post({ acao: "triar_candidato", vaga_id: c.v.id, candidato_id: falta[i].candidato_id }); }
          catch (e) { msg.textContent = "Parada na análise: " + e.message; break; }
        }
        try { tri = {}; (await get({ r: "triagens", vaga_id: c.v.id }) || []).forEach(function (x) { tri[x.candidato_id] = x; }); } catch (e) {}
      }
    }
    var lista = base.filter(function (x) { return tri[x.candidato_id]; })
      .sort(function (a, b) { return tri[b.candidato_id].score - tri[a.candidato_id].score; }).slice(0, 10);
    if (!lista.length) { if (!/Parada/.test(msg.textContent)) msg.textContent = "Nenhuma análise disponível ainda."; return; }
    if (/Analisando|Lendo/.test(msg.textContent)) msg.textContent = "";
    var h = '<div style="font-size:12px;color:#777;margin-bottom:8px">Apoio à decisão: a IA cruza currículo, candidatura e requisitos da vaga. A avaliação final é sempre do RH.</div>';
    lista.forEach(function (x, i) {
      var t = tri[x.candidato_id];
      h += '<div style="background:#fff;border:1px solid #e5d9db;border-radius:12px;padding:12px 16px;margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><b style="color:#6e1423">#' + (i + 1) + '</b> <b>' + esc(x.nome || "(sem nome)") + '</b> ' + (ehNovo(x) ? '<span style="background:#e8731a;color:#fff;border-radius:999px;padding:1px 8px;font-size:11px">novo</span>' : '') + '</div>' +
        '<div style="display:flex;gap:10px;align-items:center">' + pill(t.score) + '<span style="font-size:12px;color:#777">téc. ' + (t.score_tecnico != null ? Math.round(t.score_tecnico) : "-") + ' · comp. ' + (t.score_comportamental != null ? Math.round(t.score_comportamental) : "-") + '</span>' +
        '<button type="button" class="rs-btn vg-rk-cv" data-id="' + esc(x.candidato_id) + '">Currículo</button></div></div>' +
        (t.resumo ? '<div style="margin:6px 0;font-size:13px">' + esc(t.resumo) + '</div>' : '') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:13px"><div><b>Pontos fortes</b><ul style="margin:4px 0 0 18px">' + lis(t.fortes) + '</ul></div><div><b>Lacunas / riscos</b><ul style="margin:4px 0 0 18px">' + lis(t.lacunas) + '</ul></div></div></div>';
    });
    document.getElementById("vgRkOut").innerHTML = h;
    p.querySelectorAll(".vg-rk-cv").forEach(function (b) {
      b.onclick = async function () {
        try { var j = await get({ r: "curriculo-url", id: b.getAttribute("data-id") }); if (j.url) window.open(j.url, "_blank"); else toast("Currículo indisponível.", true); }
        catch (e) { toast("Erro: " + e.message, true); }
      };
    });
  }

  function iniciar() {
    var t = 0;
    var espera = setInterval(function () {
      t++;
      if (email()) {
        clearInterval(espera);
        if (!liberado() || feito) return;
        var tenta = setInterval(function () { if (menu()) { feito = true; clearInterval(tenta); } }, 700);
        setTimeout(function () { clearInterval(tenta); }, 30000);
      } else if (t > 120) clearInterval(espera);
    }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
