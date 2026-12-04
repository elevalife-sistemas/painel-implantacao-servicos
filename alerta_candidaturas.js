/* alerta_candidaturas.js v1 - janela de login com candidaturas novas do portal externo.
   Destinatarios: RH (Gislaine, Vitoria, Raissa). Conta como "nova": fonte_publico = true, etapa = Inscrito,
   entrada depois do ultimo "Entendi" do usuario (guardado no navegador). */
(function () {
  var URL_API = "https://elevalife-ats.vercel.app/api/ats";
  var DESTINATARIOS = [
    "gisleiny@elevalife.com.br",
    "recrutamento1@elevalife.com.br",
    "raissavictorino@elevalife.com.br"
  ];
  var TESTE = (window.ALERTA_CAND_TESTE || []).map(function (x) { return String(x).toLowerCase(); });
  var INTERVALO_MS = 5 * 60 * 1000;
  var mostrando = false;

  function email() { try { return String(window.CURRENT_USER_EMAIL || "").toLowerCase(); } catch (e) { return ""; } }
  function elegivel(e) { return e && (DESTINATARIOS.indexOf(e) >= 0 || TESTE.indexOf(e) >= 0); }
  function chave(e) { return "alertaCand:visto:" + e; }
  function ultimoVisto(e) { try { return localStorage.getItem(chave(e)) || ""; } catch (x) { return ""; } }
  function marcarVisto(e, iso) { try { localStorage.setItem(chave(e), iso); } catch (x) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  async function api(params) {
    var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    var r = await fetch(URL_API + "?" + q);
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.erro || j.error || r.status);
    return j.data !== undefined ? j.data : j;
  }

  function pipelineLista(p) {
    if (!p) return [];
    return Array.isArray(p) ? p : Object.keys(p).reduce(function (a, k) { return a.concat(p[k] || []); }, []);
  }

  async function coletar(desde) {
    var vagas = (await api({ r: "vagas" })).filter(function (v) { return v.status === "Aberta"; });
    var grupos = [];
    for (var i = 0; i < vagas.length; i++) {
      var v = vagas[i], d;
      try { d = await api({ r: "vaga", id: v.id }); } catch (e) { continue; }
      var novos = pipelineLista(d.pipeline).filter(function (c) {
        return (c.fonte === "publico" || c.fonte_publico) && c.etapa === "Inscrito" && (!desde || String(c.desde) > desde);
      });
      if (novos.length) grupos.push({ vaga: v, novos: novos });
    }
    return grupos;
  }

  function abrirVagas() {
    var el = document.querySelector('[data-tab="rs"],#tab-rs');
    if (el) el.click();
  }

  function mostrar(grupos, e) {
    if (mostrando) return;
    mostrando = true;
    var total = grupos.reduce(function (s, g) { return s + g.novos.length; }, 0);
    var agora = new Date().toISOString();
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px";
    var linhas = grupos.map(function (g) {
      return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #eee">' +
        '<span>' + esc(g.vaga.cargo) + (g.vaga.cliente ? ' <span style="color:#888">- ' + esc(g.vaga.cliente) + '</span>' : '') + '</span>' +
        '<b style="color:#e8731a;white-space:nowrap">' + g.novos.length + (g.novos.length === 1 ? " novo" : " novos") + '</b></div>';
    }).join("");
    ov.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:460px;width:100%;padding:22px 24px;box-shadow:0 12px 40px rgba(0,0,0,.35);font-family:inherit">' +
      '<div style="font-size:13px;color:#6e1423;font-weight:700;letter-spacing:.04em">RECRUTAMENTO E SELEÇÃO</div>' +
      '<div style="font-size:40px;font-weight:800;color:#e8731a;line-height:1.1;margin:6px 0">' + total + '</div>' +
      '<div style="font-size:16px;margin-bottom:12px">' + (total === 1 ? "nova candidatura chegou" : "novas candidaturas chegaram") + ' pelo portal externo.</div>' +
      '<div style="max-height:240px;overflow:auto;font-size:14px">' + linhas + '</div>' +
      '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px">' +
      '<button id="acEntendi" style="padding:9px 16px;border:1px solid #ccc;background:#fff;border-radius:8px;cursor:pointer">Entendi</button>' +
      '<button id="acVer" style="padding:9px 16px;border:0;background:#6e1423;color:#fff;border-radius:8px;cursor:pointer">Ver vagas</button></div></div>';
    document.body.appendChild(ov);
    function fechar(ir) {
      marcarVisto(e, agora);
      ov.remove();
      mostrando = false;
      if (ir) abrirVagas();
    }
    ov.querySelector("#acEntendi").onclick = function () { fechar(false); };
    ov.querySelector("#acVer").onclick = function () { fechar(true); };
  }

  async function checar() {
    var e = email();
    if (!elegivel(e) || mostrando) return;
    try {
      var grupos = await coletar(ultimoVisto(e));
      if (grupos.length) mostrar(grupos, e);
    } catch (err) { console.warn("alerta_candidaturas:", err && err.message); }
  }

  function iniciar() {
    var t = 0;
    var espera = setInterval(function () {
      t++;
      if (email()) { clearInterval(espera); setTimeout(checar, 2500); setInterval(checar, INTERVALO_MS); }
      else if (t > 120) clearInterval(espera);
    }, 1000);
  }
  window.alertaCandidaturasChecar = checar;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
