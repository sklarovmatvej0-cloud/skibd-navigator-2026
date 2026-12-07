(function () {
  const DATA = window.SKIBD_DATA || { departments: [], programs: [], admissions: {}, calendar: [], faq: [] };
  const STORAGE_KEY = "skibd_plan_v2";

  const state = {
    step: 1,
    situation: null,   // nine | eleven | college | higher
    sphere: "all",     // events | media | tourism | heritage | pedagogy | all
    ege: new Set(),
    search: "",
    level: "all",
    dept: "all",
    plan: loadPlan(),
  };

  function loadPlan() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function savePlan() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.plan));
    } catch {}
    updatePlanBadge();
  }

  function updatePlanBadge() {
    const badge = document.getElementById("planBadge");
    if (badge) badge.textContent = String(state.plan.length);
  }

  function deptClass(deptId) {
    const map = {
      skdit: "dept-skdt",
      skdt: "dept-skdt",
      bit: "dept-bit",
      knk: "dept-knk",
      rkd: "dept-rkd",
      ped: "dept-ped",
      pppo: "dept-ped",
    };
    return map[String(deptId || "").toLowerCase()] || "dept-skdt";
  }

  function getDeptName(deptId) {
    const d = (DATA.departments || []).find((x) => x.id === deptId || x.short === deptId);
    return d ? (d.short || d.name) : (deptId || "СКИБД");
  }

  function matchesSituation(p) {
    if (!state.situation) return true;
    const lvl = (p.level || "").toLowerCase();
    if (state.situation === "nine") return lvl.includes("спо") || lvl.includes("колледж");
    if (state.situation === "eleven" || state.situation === "college") return lvl.includes("бакалавр");
    if (state.situation === "higher") return lvl.includes("магистр") || lvl.includes("аспирант");
    return true;
  }

  function matchesSphere(p) {
    if (!state.sphere || state.sphere === "all") return true;
    const text = [p.title, p.profile, p.sphere, p.description, p.department].filter(Boolean).join(" ").toLowerCase();
    const keywords = {
      events: ["событ", "продюс", "культур", "досуг", "скд", "сценари", "ивент", "арт"],
      media: ["библиот", "информац", "медиа", "цифр", "документ", "книг"],
      tourism: ["туризм", "гостеприим", "рекреац", "маршрут", "сервис"],
      heritage: ["наслед", "музе", "этно", "народн", "краевед", "традиц"],
      pedagogy: ["педагог", "психолог", "воспита", "образова", "учител"],
    };
    const list = keywords[state.sphere] || [];
    return list.some((k) => text.includes(k));
  }

  function matchesEge(p) {
    if (state.ege.size === 0) return true;
    const exams = (p.exams || p.ege || []).join(" ").toLowerCase();
    if (!exams) return true;
    for (const subj of state.ege) {
      if (exams.includes(subj.toLowerCase().slice(0, 5))) return true;
    }
    return false;
  }

  function getFilteredPrograms() {
    const q = state.search.trim().toLowerCase();
    return (DATA.programs || []).filter((p) => {
      if (!matchesSituation(p)) return false;
      if (!matchesSphere(p)) return false;
      if (!matchesEge(p)) return false;
      if (state.level !== "all" && !(p.level || "").toLowerCase().includes(state.level.toLowerCase())) return false;
      if (state.dept !== "all" && p.department_id !== state.dept && p.department !== state.dept) return false;
      if (q) {
        const hay = [p.title, p.profile, p.code, p.level, p.department].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderPrograms() {
    const grid = document.getElementById("programsGrid");
    const countEl = document.getElementById("resultsCount");
    const list = getFilteredPrograms();
    if (countEl) countEl.textContent = `(${list.length})`;

    renderActiveFilters();

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p><strong>По выбранным параметрам программ не нашлось.</strong></p>
          <p>Попробуйте снять часть фильтров или посмотреть все 20 программ факультета.</p>
          <button class="btn btn-secondary" type="button" id="resetAllBtn" style="margin-top:10px;">Сбросить фильтры</button>
        </div>`;
      const rb = document.getElementById("resetAllBtn");
      if (rb) rb.addEventListener("click", resetAllFilters);
      return;
    }

    grid.innerHTML = list.map((p) => {
      const saved = state.plan.includes(p.id);
      const budget = p.budget_2026 ?? p.budget ?? "—";
      const paid = p.paid_2026 ?? p.paid ?? "—";
      const dName = getDeptName(p.department_id || p.department);
      return `
        <article class="prog-card" data-prog-id="${p.id}">
          <div>
            <div class="prog-top">
              <span class="level-badge">${p.level || "Программа"}</span>
              <span class="dept-pill ${deptClass(p.department_id || p.department)}">${dName}</span>
            </div>
            <h3 class="prog-title" style="margin-top:12px;">${p.title}</h3>
            <p class="prog-code">${p.code || ""}${p.profile ? " · " + p.profile : ""}</p>
          </div>
          <div>
            <div class="prog-stats">
              <span>Бюджет 2026: <b>${budget}</b></span>
              <span>·</span>
              <span>Платное: <b>${paid}</b></span>
            </div>
            <div class="prog-foot" style="margin-top:12px;">
              <span class="prog-more">Подробнее →</span>
              <button class="save-mini-btn ${saved ? "is-saved" : ""}" type="button" data-save-id="${p.id}">
                ${saved ? "♥ В плане" : "+ В план"}
              </button>
            </div>
          </div>
        </article>`;
    }).join("");

    grid.querySelectorAll(".prog-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("[data-save-id]");
        if (saveBtn) {
          e.stopPropagation();
          togglePlan(saveBtn.getAttribute("data-save-id"));
          return;
        }
        openProgramDrawer(card.getAttribute("data-prog-id"));
      });
    });
  }

  function renderActiveFilters() {
    const box = document.getElementById("activeFilters");
    const tags = [];
    const sitLabels = { nine: "После 9 класса", eleven: "После 11 класса", college: "После колледжа", higher: "Магистратура / Аспирантура" };
    if (state.situation) tags.push(sitLabels[state.situation]);
    if (state.sphere && state.sphere !== "all") tags.push("Сфера: " + state.sphere);
    if (state.ege.size > 0) tags.push("ЕГЭ: " + Array.from(state.ege).join(", "));
    if (state.level !== "all") tags.push("Уровень: " + state.level);
    if (state.dept !== "all") tags.push("Кафедра: " + getDeptName(state.dept));

    if (!tags.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.hidden = false;
    box.innerHTML = tags.map((t) => `<span class="filter-tag">${t}</span>`).join("") +
      `<button class="wizard-skip" type="button" id="clearTagsBtn">Сбросить</button>`;
    document.getElementById("clearTagsBtn").addEventListener("click", resetAllFilters);
  }

  function resetAllFilters() {
    state.situation = null;
    state.sphere = "all";
    state.ege.clear();
    state.search = "";
    state.level = "all";
    state.dept = "all";
    document.getElementById("searchInput").value = "";
    document.getElementById("levelSelect").value = "all";
    document.getElementById("deptSelect").value = "all";
    document.querySelectorAll("[data-situation], [data-sphere], [data-ege]").forEach((b) => b.setAttribute("aria-pressed", "false"));
    renderPrograms();
  }

  function togglePlan(id) {
    const idx = state.plan.indexOf(id);
    if (idx >= 0) state.plan.splice(idx, 1);
    else state.plan.push(id);
    savePlan();
    renderPrograms();
  }

  function openProgramDrawer(id) {
    const p = (DATA.programs || []).find((x) => x.id === id);
    if (!p) return;
    const saved = state.plan.includes(p.id);
    document.getElementById("drawerTitle").textContent = p.level || "Программа";
    const exams = (p.exams || p.ege || []).join(", ") || "По конкурсу аттестатов / внутренние испытания";
    document.getElementById("drawerBody").innerHTML = `
      <div class="drawer-block">
        <span class="dept-pill ${deptClass(p.department_id || p.department)}">${getDeptName(p.department_id || p.department)}</span>
        <h2 style="margin:10px 0 6px; font-size:21px;">${p.title}</h2>
        <p style="margin:0; color:var(--muted); font-size:13.5px;">${p.code || ""} ${p.profile ? "· " + p.profile : ""}</p>
      </div>
      <div class="drawer-block">
        <h4>Набор 2026/27</h4>
        <p style="margin:0 0 6px;">Бюджетных мест: <strong>${p.budget_2026 ?? p.budget ?? "уточняется"}</strong></p>
        <p style="margin:0 0 6px;">Платных мест: <strong>${p.paid_2026 ?? p.paid ?? "уточняется"}</strong></p>
        <p style="margin:0;">Срок и форма: <strong>${p.duration || "—"} ${p.format ? "(" + p.format + ")" : ""}</strong></p>
      </div>
      <div class="drawer-block">
        <h4>Вступительные испытания</h4>
        <p style="margin:0;">${exams}</p>
      </div>
      ${p.description ? `<div class="drawer-block"><h4>О программе</h4><p style="margin:0;">${p.description}</p></div>` : ""}
      <button class="btn btn-primary" type="button" id="drawerSaveBtn" style="width:100%;">
        ${saved ? "♥ Убрать из моего плана" : "+ Добавить в мой план"}
      </button>
    `;
    document.getElementById("drawerSaveBtn").addEventListener("click", () => {
      togglePlan(p.id);
      openProgramDrawer(p.id);
    });
    document.getElementById("drawerBackdrop").hidden = false;
  }

  function openPlanDrawer() {
    document.getElementById("drawerTitle").textContent = `Мой план (${state.plan.length})`;
    const items = state.plan.map((id) => (DATA.programs || []).find((p) => p.id === id)).filter(Boolean);
    if (!items.length) {
      document.getElementById("drawerBody").innerHTML = `
        <div class="empty-state">
          <p><strong>Ваш план пока пуст.</strong></p>
          <p>Добавляйте понравившиеся программы кнопкой «+ В план» — они сохранятся здесь для сравнения.</p>
        </div>`;
    } else {
      document.getElementById("drawerBody").innerHTML = items.map((p) => `
        <div class="drawer-block" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <small style="color:var(--muted);">${p.level} · ${getDeptName(p.department_id || p.department)}</small>
            <div style="font-weight:700; margin-top:2px;">${p.title}</div>
          </div>
          <button class="save-mini-btn is-saved" type="button" data-remove-plan="${p.id}">Убрать</button>
        </div>`).join("");
      document.querySelectorAll("[data-remove-plan]").forEach((btn) => {
        btn.addEventListener("click", () => {
          togglePlan(btn.getAttribute("data-remove-plan"));
          openPlanDrawer();
        });
      });
    }
    document.getElementById("drawerBackdrop").hidden = false;
  }

  function setStep(stepNum) {
    state.step = stepNum;
    document.querySelectorAll(".wizard-pane").forEach((pane) => {
      pane.hidden = Number(pane.getAttribute("data-step")) !== stepNum;
    });
    document.querySelectorAll("[data-step-btn]").forEach((btn) => {
      const n = Number(btn.getAttribute("data-step-btn"));
      btn.classList.toggle("is-active", n === stepNum);
      btn.classList.toggle("is-done", n < stepNum);
    });
  }

  function renderInfoPanels() {
    const cal = document.getElementById("calendarPanel");
    cal.innerHTML = `<div class="info-grid">${(DATA.calendar || []).map((c) => `
      <div class="info-card">
        <h3>${c.date || c.period || c.title}</h3>
        <p>${c.title && c.date ? `<strong>${c.title}</strong><br>` : ""}${c.description || c.text || ""}</p>
      </div>`).join("")}</div>`;

    const depts = document.getElementById("departmentsPanel");
    depts.innerHTML = `<div class="info-grid">${(DATA.departments || []).map((d) => `
      <div class="info-card">
        <span class="dept-pill ${deptClass(d.id)}" style="margin-bottom:8px; display:inline-block;">${d.short || d.id}</span>
        <h3>${d.name}</h3>
        <p>${d.description || d.focus || ""}</p>
      </div>`).join("")}</div>`;

    const faq = document.getElementById("faqPanel");
    faq.innerHTML = `<div class="faq-list">${(DATA.faq || []).map((f) => `
      <details class="faq-item">
        <summary>${f.q || f.question}</summary>
        <p>${f.a || f.answer}</p>
      </details>`).join("")}</div>`;
  }

  function init() {
    updatePlanBadge();

    // Populate department filter
    const deptSelect = document.getElementById("deptSelect");
    (DATA.departments || []).forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d.id;
      opt.textContent = d.short || d.name;
      deptSelect.appendChild(opt);
    });

    // Wizard step buttons
    document.querySelectorAll("[data-step-btn]").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-step-btn"))));
    });
    document.querySelectorAll("[data-prev]").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-prev"))));
    });
    document.querySelectorAll("[data-next]").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-next"))));
    });

    // Step 1: situation
    document.querySelectorAll("[data-situation]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.situation = btn.getAttribute("data-situation");
        document.querySelectorAll("[data-situation]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderPrograms();
        setStep(2);
      });
    });

    // Step 2: sphere
    document.querySelectorAll("[data-sphere]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sphere = btn.getAttribute("data-sphere");
        document.querySelectorAll("[data-sphere]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderPrograms();
        setStep(3);
      });
    });

    // Step 3: EGE
    document.querySelectorAll("[data-ege]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const subj = btn.getAttribute("data-ege");
        if (state.ege.has(subj)) state.ege.delete(subj);
        else state.ege.add(subj);
        btn.setAttribute("aria-pressed", String(state.ege.has(subj)));
        renderPrograms();
      });
    });

    document.getElementById("finishWizardBtn").addEventListener("click", () => {
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    });
    document.getElementById("skipWizardBtn").addEventListener("click", () => {
      resetAllFilters();
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    });

    // Toolbar filters
    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderPrograms();
    });
    document.getElementById("levelSelect").addEventListener("change", (e) => {
      state.level = e.target.value;
      renderPrograms();
    });
    deptSelect.addEventListener("change", (e) => {
      state.dept = e.target.value;
      renderPrograms();
    });

    // Info tabs
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-tab");
        document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        document.querySelectorAll("[data-panel]").forEach((p) => {
          p.hidden = p.getAttribute("data-panel") !== tab;
        });
      });
    });

    // Drawer
    document.getElementById("openPlanBtn").addEventListener("click", openPlanDrawer);
    document.getElementById("drawerCloseBtn").addEventListener("click", () => {
      document.getElementById("drawerBackdrop").hidden = true;
    });
    document.getElementById("drawerBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "drawerBackdrop") document.getElementById("drawerBackdrop").hidden = true;
    });

    renderPrograms();
    renderInfoPanels();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
