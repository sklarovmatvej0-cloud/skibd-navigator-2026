(function () {
  const DATA = window.SKIBD_DATA || { departments: [], programs: [], admissions: {}, calendar: {}, faq: [] };
  const STORAGE_KEY = "skibd_plan_v2";

  const LVL_LABELS = {
    spo: "Колледж (СПО)",
    bak: "Бакалавриат",
    mag: "Магистратура",
    asp: "Аспирантура",
  };

  const LVL_FILTER_MAP = {
    "СПО": "spo",
    "Бакалавриат": "bak",
    "Магистратура": "mag",
    "Аспирантура": "asp",
  };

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
      sk: "dept-skdt",
      skdit: "dept-skdt",
      bid: "dept-bit",
      hum: "dept-knk",
      phil: "dept-rkd",
      ped: "dept-ped",
    };
    return map[String(deptId || "").toLowerCase()] || "dept-skdt";
  }

  function getDept(deptId) {
    return (DATA.departments || []).find((x) => x.id === deptId || x.short === deptId) || null;
  }

  function getDeptName(deptId) {
    const d = getDept(deptId);
    return d ? (d.short || d.name) : (deptId || "СКИБД");
  }

  function getLevelLabel(lvl) {
    return LVL_LABELS[lvl] || lvl || "Программа";
  }

  function getAdmission(progId) {
    return (DATA.admissions && DATA.admissions.programs && DATA.admissions.programs[progId]) || null;
  }

  function formatMoney(val) {
    if (val === null || val === undefined) return null;
    return Number(val).toLocaleString("ru-RU") + " ₽/год";
  }

  function sumPlaces(obj, prefix) {
    if (!obj) return null;
    const full = obj[prefix + "_full"];
    const part = obj[prefix + "_part"];
    if (full === undefined && part === undefined) return null;
    const total = (Number(full) || 0) + (Number(part) || 0);
    return total;
  }

  function formatPlacesSummary(adm) {
    if (!adm) return { budget: "уточняется", paid: "уточняется" };
    const p27 = adm.places_2027 || adm.kcp_2026 || {};
    const b = sumPlaces(p27, "budget");
    const p = sumPlaces(p27, "paid");
    return {
      budget: b !== null ? String(b) : "уточняется",
      paid: p !== null ? String(p) : "уточняется",
    };
  }

  function matchesSituation(p) {
    if (!state.situation) return true;
    const lvl = p.lvl || "";
    if (state.situation === "nine") return lvl === "spo";
    if (state.situation === "eleven" || state.situation === "college") return lvl === "bak";
    if (state.situation === "higher") return lvl === "mag" || lvl === "asp";
    return true;
  }

  function matchesSphere(p) {
    if (!state.sphere || state.sphere === "all") return true;
    const text = [
      p.title,
      p.qualifier,
      p.sphere,
      p.desc,
      ...(p.learn || []),
      ...(p.roles || []),
    ].filter(Boolean).join(" ").toLowerCase();

    const keywords = {
      events: ["событ", "продюс", "социально-культур", "досуг", "скд", "сценари", "ивент", "арт"],
      media: ["библиот", "информац", "издатель", "медиа", "цифр", "документ", "книг"],
      tourism: ["туризм", "гостеприим", "рекреац", "маршрут", "сервис", "экскурс"],
      heritage: ["наслед", "музе", "этно", "народн", "краевед", "традиц", "искусств", "гуманитар", "культуролог", "антрополог", "философ", "science"],
      pedagogy: ["педагог", "психолог", "воспита", "образова", "учител", "преподава"],
    };
    const list = keywords[state.sphere] || [];
    return list.some((k) => text.includes(k));
  }

  function matchesEge(p) {
    if (state.ege.size === 0) return true;
    const examText = [
      ...(p.admission_school || []),
      p.admission_raw || "",
    ].join(" ").toLowerCase();
    if (!examText) return true;
    for (const subj of state.ege) {
      if (examText.includes(subj.toLowerCase().slice(0, 5))) return true;
    }
    return false;
  }

  function getFilteredPrograms() {
    const q = state.search.trim().toLowerCase();
    const levelCode = LVL_FILTER_MAP[state.level] || state.level;
    return (DATA.programs || []).filter((p) => {
      if (!matchesSituation(p)) return false;
      if (!matchesSphere(p)) return false;
      if (!matchesEge(p)) return false;
      if (levelCode !== "all" && p.lvl !== levelCode) return false;
      if (state.dept !== "all" && p.dept !== state.dept) return false;
      if (q) {
        const hay = [
          p.title,
          p.qualifier,
          p.code,
          getLevelLabel(p.lvl),
          getDeptName(p.dept),
          p.desc,
        ].filter(Boolean).join(" ").toLowerCase();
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
          <p>Попробуйте снять часть фильтров или посмотреть все ${(DATA.programs || []).length} программ факультета.</p>
          <button class="btn btn-secondary" type="button" id="resetAllBtn" style="margin-top:10px;">Сбросить фильтры</button>
        </div>`;
      const rb = document.getElementById("resetAllBtn");
      if (rb) rb.addEventListener("click", resetAllFilters);
      return;
    }

    grid.innerHTML = list.map((p) => {
      const saved = state.plan.includes(p.id);
      const adm = getAdmission(p.id);
      const places = formatPlacesSummary(adm);
      const dName = getDeptName(p.dept);
      return `
        <article class="prog-card" data-prog-id="${p.id}">
          <div>
            <div class="prog-top">
              <span class="level-badge">${getLevelLabel(p.lvl)}${p.is_new ? " · Новая" : ""}</span>
              <span class="dept-pill ${deptClass(p.dept)}">${dName}</span>
            </div>
            <h3 class="prog-title" style="margin-top:12px;">${p.title}</h3>
            <p class="prog-code">${p.code || ""}${p.qualifier ? " · " + p.qualifier : ""}</p>
            ${p.duration_raw ? `<p class="prog-code" style="margin-top:6px;">${p.duration_raw}</p>` : ""}
          </div>
          <div>
            <div class="prog-stats">
              <span>Бюджет: <b>${places.budget}</b></span>
              <span>·</span>
              <span>Платное: <b>${places.paid}</b></span>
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
    const sitLabels = {
      nine: "После 9 класса",
      eleven: "После 11 класса",
      college: "После колледжа",
      higher: "Магистратура / Аспирантура",
    };
    const sphereLabels = {
      events: "События и продюсирование",
      media: "Медиа, текст и цифра",
      tourism: "Туризм и гостеприимство",
      heritage: "Наследие и этнокультура",
      pedagogy: "Педагогика и работа с людьми",
    };
    if (state.situation) tags.push(sitLabels[state.situation]);
    if (state.sphere && state.sphere !== "all") tags.push("Сфера: " + (sphereLabels[state.sphere] || state.sphere));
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

  function renderListBlock(title, items) {
    if (!items || !items.length) return "";
    return `
      <div class="drawer-block">
        <h4>${title}</h4>
        <ul style="margin:0; padding-left:18px; display:grid; gap:6px; font-size:14px;">
          ${items.map((x) => `<li>${x}</li>`).join("")}
        </ul>
      </div>`;
  }

  function openProgramDrawer(id) {
    const p = (DATA.programs || []).find((x) => x.id === id);
    if (!p) return;
    const saved = state.plan.includes(p.id);
    const dept = getDept(p.dept);
    const adm = getAdmission(p.id);
    const places = formatPlacesSummary(adm);

    document.getElementById("drawerTitle").textContent = getLevelLabel(p.lvl);

    // Places & Cost block
    let admHtml = "";
    if (adm) {
      const p27 = adm.places_2027 || {};
      const k26 = adm.kcp_2026 || {};
      const cost = adm.cost_2026 || {};
      const costLines = [];
      if (cost.rf_full) costLines.push(`РФ (очно): <strong>${formatMoney(cost.rf_full)}</strong>`);
      if (cost.rf_part) costLines.push(`РФ (заочно): <strong>${formatMoney(cost.rf_part)}</strong>`);
      if (cost.foreign_full) costLines.push(`Иностранные граждане (очно): <strong>${formatMoney(cost.foreign_full)}</strong>`);
      if (cost.foreign_part) costLines.push(`Иностранные граждане (заочно): <strong>${formatMoney(cost.foreign_part)}</strong>`);

      const passLines = (adm.passing_history || []).map((h) =>
        `${h.year}: бюджет — ${h.budget ?? "—"}, платно — ${h.paid ?? "—"}`
      );

      admHtml = `
        <div class="drawer-block">
          <h4>Места и стоимость</h4>
          <p style="margin:0 0 6px;">Бюджет (план 2027): <strong>${places.budget}</strong>${p27.budget_full || p27.budget_part ? ` (очно: ${p27.budget_full ?? 0}, заочно: ${p27.budget_part ?? 0})` : ""}</p>
          <p style="margin:0 0 6px;">Платное (план 2027): <strong>${places.paid}</strong>${p27.paid_full || p27.paid_part ? ` (очно: ${p27.paid_full ?? 0}, заочно: ${p27.paid_part ?? 0})` : ""}</p>
          ${k26.budget_full !== undefined || k26.paid_full !== undefined ? `<p style="margin:0 0 6px; color:var(--muted); font-size:13px;">КЦП 2026: бюджет — ${k26.budget_full ?? 0}, платно — ${k26.paid_full ?? 0}</p>` : ""}
          ${costLines.length ? `<div style="margin-top:8px; font-size:13.5px; display:grid; gap:3px;">${costLines.map((l) => `<div>${l}</div>`).join("")}</div>` : ""}
          ${passLines.length ? `<div style="margin-top:8px; font-size:13px; color:var(--muted);">Проходные баллы прошлых лет: ${passLines.join("; ")}</div>` : ""}
        </div>`;
    }

    // Admission exams block
    const examsParts = [];
    if (p.admission_school && p.admission_school.length) {
      examsParts.push(`<div><strong>После школы (ЕГЭ):</strong><ul style="margin:4px 0 0; padding-left:18px;">${p.admission_school.map((x) => `<li>${x}</li>`).join("")}</ul></div>`);
    }
    if (p.admission_college && p.admission_college.length) {
      examsParts.push(`<div style="margin-top:8px;"><strong>После СПО / колледжа:</strong><ul style="margin:4px 0 0; padding-left:18px;">${p.admission_college.map((x) => `<li>${x}</li>`).join("")}</ul></div>`);
    }
    if (p.admission_raw) {
      examsParts.push(`<div style="margin-top:6px;">${p.admission_raw}</div>`);
    }

    document.getElementById("drawerBody").innerHTML = `
      <div class="drawer-block">
        <span class="dept-pill ${deptClass(p.dept)}">${dept ? dept.name : getDeptName(p.dept)}</span>
        <h2 style="margin:10px 0 6px; font-size:21px;">${p.title}</h2>
        <p style="margin:0; color:var(--muted); font-size:13.5px;">
          ${p.code || ""}${p.qualifier ? " · " + p.qualifier : ""}${p.qualification ? " · Квалификация: " + p.qualification : ""}
        </p>
      </div>

      ${p.duration_raw ? `<div class="drawer-block"><h4>Формы и сроки обучения</h4><p style="margin:0;">${p.duration_raw}</p></div>` : ""}

      ${admHtml}

      ${examsParts.length ? `<div class="drawer-block"><h4>Вступительные испытания</h4><div style="font-size:14px;">${examsParts.join("")}</div></div>` : ""}

      ${p.desc ? `<div class="drawer-block"><h4>О программе</h4><p style="margin:0; font-size:14px;">${p.desc}</p></div>` : ""}
      ${renderListBlock("Особенности программы", p.features)}
      ${renderListBlock("Чему научат", p.learn)}
      ${renderListBlock("Кем можно работать", p.roles)}
      ${renderListBlock("Где можно работать", p.workplaces)}

      ${(p.practice_prep || (p.practice_places && p.practice_places.length)) ? `
        <div class="drawer-block">
          <h4>Практика и подготовка</h4>
          ${p.practice_prep ? `<p style="margin:0 0 8px; font-size:14px;">${p.practice_prep}</p>` : ""}
          ${p.practice_places && p.practice_places.length ? `<ul style="margin:0; padding-left:18px; display:grid; gap:4px; font-size:14px;">${p.practice_places.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
        </div>` : ""}

      ${dept ? `
        <div class="drawer-block">
          <h4>Контакты кафедры (${dept.short})</h4>
          <p style="margin:0 0 4px; font-size:13.5px;"><strong>Зав. кафедрой:</strong> ${dept.head}</p>
          <p style="margin:0 0 4px; font-size:13.5px;"><strong>Адрес:</strong> ${dept.address}</p>
          <p style="margin:0 0 4px; font-size:13.5px;"><strong>Телефон:</strong> ${dept.phone} · <strong>Email:</strong> ${dept.email}</p>
          <p style="margin:0; font-size:13.5px;">
            <a href="${dept.url}" target="_blank" rel="noopener">Страница кафедры</a>
            ${dept.vk ? ` · <a href="${dept.vk}" target="_blank" rel="noopener">ВКонтакте</a>` : ""}
          </p>
        </div>` : ""}

      ${p.source ? `<p style="margin:0 0 12px; font-size:12px; color:var(--muted);">Источник: ${p.source}</p>` : ""}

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
            <small style="color:var(--muted);">${getLevelLabel(p.lvl)} · ${getDeptName(p.dept)}</small>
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
    const calEl = document.getElementById("calendarPanel");
    const calData = DATA.calendar || {};
    const calKeys = ["spo", "bak", "mag", "asp"].filter((k) => calData[k]);
    calEl.innerHTML = calKeys.map((k) => {
      const block = calData[k];
      return `
        <div style="margin-bottom:24px;">
          <h3 style="margin:0 0 6px;">${block.title}</h3>
          ${block.reference_note ? `<p style="margin:0 0 12px; color:var(--muted); font-size:13.5px;">${block.reference_note}</p>` : ""}
          <div class="info-grid">
            ${(block.stages || []).map((s) => `
              <div class="info-card">
                <span class="level-badge" style="margin-bottom:8px; display:inline-block;">${s.num} · ${s.dates}</span>
                <h3>${s.title}</h3>
                <p>${s.detail || ""}</p>
              </div>`).join("")}
          </div>
        </div>`;
    }).join("");

    const depts = document.getElementById("departmentsPanel");
    depts.innerHTML = `<div class="info-grid">${(DATA.departments || []).map((d) => `
      <div class="info-card">
        <span class="dept-pill ${deptClass(d.id)}" style="margin-bottom:8px; display:inline-block;">${d.short || d.id}</span>
        <h3>${d.name}</h3>
        <p style="margin-bottom:8px;">${d.summary || ""}</p>
        <p style="font-size:13px; color:var(--muted); margin:0;">
          <strong>Зав. кафедрой:</strong> ${d.head || "—"}<br>
          <strong>Адрес:</strong> ${d.address || "—"}<br>
          <strong>Тел.:</strong> ${d.phone || "—"} · ${d.email || ""}
        </p>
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

    const deptSelect = document.getElementById("deptSelect");
    (DATA.departments || []).forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d.id;
      opt.textContent = d.short || d.name;
      deptSelect.appendChild(opt);
    });

    document.querySelectorAll("[data-step-btn]").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-step-btn"))));
    });
    document.querySelectorAll("[data-prev]").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-prev"))));
    });
    document.querySelectorAll("[data-next]").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-next"))));
    });

    document.querySelectorAll("[data-situation]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.situation = btn.getAttribute("data-situation");
        document.querySelectorAll("[data-situation]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderPrograms();
        setStep(2);
      });
    });

    document.querySelectorAll("[data-sphere]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sphere = btn.getAttribute("data-sphere");
        document.querySelectorAll("[data-sphere]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderPrograms();
        setStep(3);
      });
    });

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

    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-tab");
        document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        document.querySelectorAll("[data-panel]").forEach((p) => {
          p.hidden = p.getAttribute("data-panel") !== tab;
        });
      });
    });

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
