/**
 * Acceso temporal por contraseña (GitHub Pages).
 * Las claves van hasheadas (SHA-256); no es un login de servidor.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "gm_pages_gate_v1";
  var USERS = {
    e1765e4a618a6d13281fa923ceac9854df384f39aeba7a9c074c11c1bcb86e24: {
      id: "miguel",
      label: "Miguel Ángel"
    },
    "49f94ba699ee7b4ad9470b8e01a458fdcdfc043b35e2e11331eb611874c72864": {
      id: "radu",
      label: "Radu"
    },
    "74fea395b01b55860e70034fb4defc6a336aed03c2e30d54cb4ab309f6feff6f": {
      id: "programadores",
      label: "Programadores"
    }
  };

  var resolveGate;
  window.GimaddGate = new Promise(function (resolve) {
    resolveGate = resolve;
  });

  function readSession() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.id || !data.label) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function writeSession(user) {
    var payload = { id: user.id, label: user.label, at: Date.now() };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
    try {
      if (!localStorage.getItem("gm_qa_reporter_name")) {
        localStorage.setItem("gm_qa_reporter_name", user.label);
      }
    } catch (e2) {}
    return payload;
  }

  function unlock(user) {
    var session = writeSession(user);
    document.documentElement.classList.remove("gm-locked");
    var gate = document.getElementById("gmGate");
    if (gate) gate.remove();
    resolveGate(session);
  }

  function sha256Hex(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      return Array.prototype.map
        .call(new Uint8Array(buf), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        })
        .join("");
    });
  }

  function ensureStyles() {
    if (document.getElementById("gmGateStyles")) return;
    var style = document.createElement("style");
    style.id = "gmGateStyles";
    style.textContent =
      "html.gm-locked,html.gm-locked body{height:100%;}" +
      "html.gm-locked body{margin:0;overflow:hidden;}" +
      "html.gm-locked body > *:not(#gmGate){display:none!important;}" +
      "#gmGate{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;" +
      "padding:24px;background:linear-gradient(160deg,#0c4a6e 0%,#0f172a 55%,#111827 100%);" +
      "font-family:system-ui,-apple-system,sans-serif;}" +
      "#gmGate .gm-card{width:100%;max-width:380px;background:#fff;color:#0f172a;border-radius:16px;" +
      "padding:28px 24px 22px;box-shadow:0 20px 50px rgba(0,0,0,.35);}" +
      "#gmGate h1{margin:0 0 6px;font-size:1.35rem;}" +
      "#gmGate p{margin:0 0 18px;font-size:.92rem;color:#475569;line-height:1.45;}" +
      "#gmGate label{display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;color:#334155;}" +
      "#gmGate input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;" +
      "padding:12px 12px;font-size:1rem;margin-bottom:12px;}" +
      "#gmGate input:focus{outline:2px solid #0369a1;outline-offset:1px;}" +
      "#gmGate button{width:100%;border:0;border-radius:10px;padding:12px 14px;font-size:1rem;" +
      "font-weight:700;cursor:pointer;background:#f2ec1f;color:#121212;}" +
      "#gmGate button:hover{filter:brightness(.97);}" +
      "#gmGate .gm-err{min-height:1.2em;margin:0 0 10px;font-size:.85rem;color:#b91c1c;}";
    document.head.appendChild(style);
  }

  function showGate() {
    ensureStyles();
    document.documentElement.classList.add("gm-locked");
    var existing = document.getElementById("gmGate");
    if (existing) existing.remove();

    var gate = document.createElement("div");
    gate.id = "gmGate";
    gate.innerHTML =
      '<div class="gm-card" role="dialog" aria-modal="true" aria-labelledby="gmGateTitle">' +
      '<h1 id="gmGateTitle">Acceso equipo</h1>' +
      "<p>Área interna de Gimadd Mentor. Introduce tu contraseña.</p>" +
      '<form id="gmGateForm">' +
      '<label for="gmGatePass">Contraseña</label>' +
      '<input id="gmGatePass" type="password" autocomplete="current-password" required autofocus>' +
      '<p class="gm-err" id="gmGateErr" aria-live="polite"></p>' +
      '<button type="submit">Entrar</button>' +
      "</form></div>";

    function mount() {
      document.body.appendChild(gate);
      var form = document.getElementById("gmGateForm");
      var input = document.getElementById("gmGatePass");
      var err = document.getElementById("gmGateErr");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        err.textContent = "";
        var value = String(input.value || "");
        if (!value) {
          err.textContent = "Escribe la contraseña.";
          return;
        }
        sha256Hex(value)
          .then(function (hash) {
            var user = USERS[hash];
            if (!user) {
              err.textContent = "Contraseña incorrecta.";
              input.select();
              return;
            }
            unlock(user);
          })
          .catch(function () {
            err.textContent = "No se pudo validar. Prueba de nuevo.";
          });
      });
      setTimeout(function () {
        try {
          input.focus();
        } catch (e) {}
      }, 50);
    }

    if (document.body) mount();
    else document.addEventListener("DOMContentLoaded", mount);
  }

  var session = readSession();
  if (session) {
    document.documentElement.classList.remove("gm-locked");
    resolveGate(session);
  } else {
    if (document.readyState === "loading") {
      document.documentElement.classList.add("gm-locked");
      document.addEventListener("DOMContentLoaded", showGate);
    } else {
      showGate();
    }
  }
})();
