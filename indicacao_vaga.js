/* indicacao_vaga.js v1 - "Coordenador possui indicacao?" no formulario de nova vaga (R&S).
   Piloto: so aparece para os e-mails em PILOTO ate a aprovacao (window.INDICACAO_TODOS = true libera para todos). */
(function () {
  var URL_API = "https://elevalife-ats.vercel.app/api/ats";
  var URL_PUB = "https://elevalife-ats.vercel.app/vagas.html";
  var PILOTO = ["cristiano@elevalife.com.br"];
  var estado = null; // { sim, nome, tel, email, achado, entrevista }

  function email() { try { return String(window.CURRENT_USER_EMAIL || "").toLowerCase(); } catch (e) { return ""; } }
  function liberado() { return window.INDICACAO_TODOS === true || PILOTO.indexOf(email()) >= 0; }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function dig(s) { return String(s || "").replace(/\D/g, ""); }
  function toast(m, err) { if (typeof showToast === "function") showToast(m, !!err); else alert(m); }

  async function get(params) {
    var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    var r = await fetch(URL_API + "?" + q);
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.erro || r.status);
    return j;
  }

  async function procurar(nome, tel, mail) {
    var cand = [];
    if (mail) cand = cand.concat((await get({ r: "talentos", q: mail })).data || []);
    var m = cand.filter(function (c) { return mail && String(c.email || "").toLowerCase() === mail.toLowerCase(); })[0];
    if (m) return m;
    var todos = (await get({ r: "talentos" })).data || [];
    var t = dig(tel);
    if (t.length >= 8) {
      m = todos.filter(function (c) { var d = dig(c.telefone); return d.length >= 8 && d.slice(-8) === t.slice(-8); })[0];
      if (m) return m;
    }
    if (nome && nome.trim().length > 4) {
      var n = nome.trim().toLowerCase();
      var porNome = (await get({ r: "talentos", q: nome.trim() })).data || [];
      m = porNome.filter(function (c) { return String(c.nome || "").trim().toLowerCase() === n; })[0];
      if (m) return m;
    }
    return null;
  }

  function textoWhats(nome) {
    return "Ola" + (nome ? ", " + nome.split(" ")[0] : "") + "! Aqui e da ElevaLife. Voce foi indicado(a) para uma oportunidade na nossa empresa. " +
      "Para seguir no processo seletivo, preencha seu cadastro e envie seu curriculo neste link: " + URL_PUB + " . Qualquer duvida, e so responder esta mensagem.";
  }

  function montar(ov) {
    if (document.getElementById("ind_bloco") || !liberado()) return;
    var f0 = document.getElementById("f_ok");
    var acts = f0 && f0.closest(".rs-act");
    if (!acts) return;
    ov = acts.parentNode;
    estado = { sim: false, nome: "", tel: "", email: "", achado: null, entrevista: "" };
    var b = document.createElement("div");
    b.id = "ind_bloco";
    b.className = "rs-full";
    b.style.cssText = "grid-column:1/-1;border:1px solid #e3d3d6;border-radius:10px;padding:10px 12px;margin-top:8px;background:#fcf7f8";
    b.innerHTML = '<label style="font-weight:700">Coordenador possui indicação?</label> ' +
      '<select id="ind_sel"><option value="nao">Não</option><option value="sim">Sim</option></select>' +
      '<div id="ind_campos" style="display:none;margin-top:8px">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">' +
      '<div><label>Nome do indicado *</label><input id="ind_nome"></div>' +
      '<div><label>Telefone (WhatsApp) *</label><input id="ind_tel" placeholder="(11) 99999-9999"></div>' +
      '<div><label>E-mail *</label><input id="ind_mail" type="email"></div></div>' +
      '<div style="margin-top:8px"><button type="button" class="rs-btn" id="ind_ver">Verificar no Banco de Talentos</button></div>' +
      '<div id="ind_res" style="margin-top:8px;font-size:13px"></div>' +
      '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed #d8c3c7;display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">' +
      '<div><label>Entrevista - data e hora</label><input type="datetime-local" id="ind_ent"></div>' +
      '<div><label>Duração</label><select id="ind_dur"><option value="30">30 min</option><option value="45">45 min</option><option value="60">60 min</option></select></div>' +
      '<button type="button" class="rs-btn" id="ind_teams">Criar evento no Teams</button></div></div>';
    acts.parentNode.insertBefore(b, acts);
    var q = function (i) { return b.querySelector("#" + i); };
    q("ind_sel").addEventListener("change", function () {
      estado.sim = q("ind_sel").value === "sim";
      q("ind_campos").style.display = estado.sim ? "block" : "none";
    });
    ["ind_nome", "ind_tel", "ind_mail"].forEach(function (id) {
      q(id).addEventListener("input", function () {
        estado.nome = q("ind_nome").value.trim(); estado.tel = q("ind_tel").value.trim(); estado.email = q("ind_mail").value.trim();
        estado.achado = null; estado.tk = (estado.tk || 0) + 1; q("ind_res").innerHTML = "";
      });
    });
    q("ind_ver").addEventListener("click", async function () {
      estado.nome = q("ind_nome").value.trim(); estado.tel = q("ind_tel").value.trim(); estado.email = q("ind_mail").value.trim();
      if (!estado.nome || (!estado.tel && !estado.email)) { toast("Informe o nome e ao menos telefone ou e-mail do indicado.", true); return; }
      var res = q("ind_res"); res.textContent = "Verificando...";
      var meu = (estado.tk = (estado.tk || 0) + 1);
      try {
        var c = await procurar(estado.nome, estado.tel, estado.email);
        if (meu !== estado.tk) return; // resultado antigo: ignora
        estado.achado = c;
        if (c) {
          res.innerHTML = '<div style="padding:8px;background:#eef7ee;border:1px solid #bcd9bc;border-radius:8px"><b>Já está no Banco de Talentos:</b> ' + esc(c.nome) +
            (c.cargo ? ' - ' + esc(c.cargo) : '') + (c.cidade ? ' (' + esc(c.cidade) + ')' : '') + '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            (c.tem_curriculo ? '<button type="button" class="rs-btn" id="ind_cv">Abrir currículo</button>' : '<span style="color:#777">Sem currículo anexado.</span>') +
            '</div><div style="font-size:12px;color:#666;margin-top:4px">Ao salvar a vaga, o candidato é vinculado a ela e a data da entrevista fica registrada nos requisitos diferenciais.</div></div>';
          var cv = res.querySelector("#ind_cv");
          if (cv) cv.addEventListener("click", async function () {
            try { var j = await get({ r: "curriculo-url", id: c.id }); if (j.url) window.open(j.url, "_blank"); else toast("Currículo indisponível.", true); }
            catch (e) { toast("Erro: " + e.message, true); }
          });
        } else {
          var fone = dig(estado.tel);
          if (fone && fone.length <= 11) fone = "55" + fone;
          var link = fone ? "https://wa.me/" + fone + "?text=" + encodeURIComponent(textoWhats(estado.nome)) : "";
          res.innerHTML = '<div style="padding:8px;background:#fff6e5;border:1px solid #e8cf94;border-radius:8px"><b>Não encontrado no Banco de Talentos.</b> ' +
            'Envie o formulário de candidatura (o mesmo do link externo de vagas) para o indicado:' +
            '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap"><a class="rs-btn" target="_blank" rel="noopener" id="ind_wa" ' + (link ? 'href="' + link + '"' : '') + '>Enviar pelo WhatsApp</a>' +
            '<button type="button" class="rs-btn" id="ind_cp">Copiar texto</button></div></div>';
          res.querySelector("#ind_cp").addEventListener("click", function () {
            try { navigator.clipboard.writeText(textoWhats(estado.nome)); toast("Texto copiado."); } catch (e) { toast("Não foi possível copiar.", true); }
          });
          if (!link) res.querySelector("#ind_wa").addEventListener("click", function (e) { e.preventDefault(); toast("Informe o telefone para enviar pelo WhatsApp.", true); });
        }
      } catch (e) { res.textContent = "Erro ao verificar: " + e.message; }
    });

    q("ind_ent").addEventListener("change", function () { estado.entrevista = q("ind_ent").value; });
    q("ind_teams").addEventListener("click", function () {
      var nome = q("ind_nome").value.trim(), mail = q("ind_mail").value.trim(), ini = q("ind_ent").value;
      if (!nome || !mail) { toast("Informe nome e e-mail do indicado antes de criar o evento.", true); return; }
      if (!ini) { toast("Escolha a data e a hora da entrevista.", true); return; }
      estado.entrevista = ini;
      var d0 = new Date(ini); if (isNaN(d0)) { toast("Data inválida.", true); return; }
      var fim = new Date(d0.getTime() + Number(q("ind_dur").value) * 60000);
      var cargo = (document.getElementById("f_cargo") || {}).value || "vaga";
      var gest = (document.getElementById("f_gemail") || {}).value || "";
      var convid = [mail].concat(gest ? [gest.trim()] : []).join(",");
      var tel = q("ind_tel").value.trim();
      var corpo = "Entrevista - " + cargo + "\nCandidato indicado: " + nome + (tel ? "\nTelefone: " + tel : "") + "\nOrigem: indicação do coordenador.";
      var url = "https://teams.microsoft.com/l/meeting/new?subject=" + encodeURIComponent("Entrevista - " + cargo + " - " + nome) +
        "&startTime=" + encodeURIComponent(d0.toISOString()) + "&endTime=" + encodeURIComponent(fim.toISOString()) +
        "&attendees=" + encodeURIComponent(convid) + "&content=" + encodeURIComponent(corpo);
      window.open(url, "_blank");
      toast("Abrindo o Teams com o evento preenchido. Confirme o envio do convite lá.");
    });

    // Validacao e registro na vaga (captura antes do salvar original)
    var ok = document.getElementById("f_ok");
    if (ok) ok.addEventListener("click", function (ev) {
      if (!estado.sim) return;
      estado.nome = q("ind_nome").value.trim(); estado.tel = q("ind_tel").value.trim(); estado.email = q("ind_mail").value.trim();
      if (!estado.nome || !estado.tel || !estado.email) {
        ev.stopImmediatePropagation(); ev.preventDefault();
        toast("Indicação: informe nome, telefone e e-mail do indicado.", true); return;
      }
      var rdif = document.getElementById("f_rdif");
      if (rdif && rdif.value.indexOf("[Indicação do coordenador]") < 0) {
        var nota = "[Indicação do coordenador] " + estado.nome + " | " + estado.tel + " | " + estado.email +
          " | Banco de Talentos: " + (estado.achado ? "sim" : "não") + (estado.entrevista ? " | Entrevista: " + estado.entrevista.replace("T", " ") : "");
        rdif.value = (rdif.value ? rdif.value + "\n" : "") + nota;
      }
      window.__indicacaoPendente = { achado: estado.achado, entrevista: estado.entrevista, nome: estado.nome, ts: Date.now() };
    }, true);
  }

  // Apos criar a vaga: vincula o candidato indicado (se ja estava no banco)
  var fetchOrig = window.fetch;
  window.fetch = async function (u, o) {
    var corpo = null;
    try { if (o && o.method === "POST" && String(u).indexOf("/api/ats") >= 0 && typeof o.body === "string") corpo = JSON.parse(o.body); } catch (e) {}
    var resp = await fetchOrig.apply(this, arguments);
    try {
      var p = window.__indicacaoPendente;
      if (corpo && corpo.acao === "criar_vaga" && p && Date.now() - p.ts < 120000 && resp.ok) {
        window.__indicacaoPendente = null;
        var j = await resp.clone().json().catch(function () { return {}; });
        var d = j.data || j;
        var vagaId = d.id || (d.vaga && d.vaga.id) || null;
        if (p.achado && vagaId) {
          var h = (o && o.headers) || {};
          await fetchOrig(URL_API, { method: "POST", headers: Object.assign({}, h, { "Content-Type": "application/json" }), body: JSON.stringify({ acao: "vincular_candidato", vaga_id: vagaId, candidato_id: p.achado.id, usuario: email() }) });
          toast("Indicado vinculado à vaga" + (p.entrevista ? " (entrevista registrada: " + p.entrevista.replace("T", " ") + ")" : "") + ".");
        }
      }
    } catch (e) { console.warn("indicacao_vaga:", e && e.message); }
    return resp;
  };

  new MutationObserver(function () {
    if (document.getElementById("f_ok") && !document.getElementById("ind_bloco")) montar(document);
  }).observe(document.body, { childList: true, subtree: true });
})();
