(function () {
  const DATA = window.SKIBD_DATA || { departments: [], programs: [], admissions: {}, calendar: {}, faq: [], stickers: {} };
  const STICKERS = DATA.stickers || {};
  const STORAGE_KEY = "skibd_plan_v2";

  const LVL_LABELS = {
    spo: "Колледж (СПО)",
    bak: "Бакалавриат",
    mag: "Магистратура",
    asp: "Аспирантура",
  };

  const state = {
    situation: "all",   // all | nine | eleven | college | higher
    ege: new Set(),
    dept: "all",
    budgetOnly: false,
    fullTimeOnly: false,
    search: "",
    calLevel: "bak",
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
    const cmpBtn = document.getElementById("openCompareBtn");
    if (cmpBtn) {
      cmpBtn.hidden = state.plan.length < 2;
      cmpBtn.textContent = `Сравнить выбранное (${state.plan.length})`;
    }
  }

  function deptClass(deptId) {
    const map = {
      sk: "dept-skdt",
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

  function formatMoneyShort(val) {
    if (val === null || val === undefined) return "уточняется";
    return Number(val).toLocaleString("ru-RU") + " ₽";
  }

  function sumPlaces(obj, prefix) {
    if (!obj) return null;
    const full = obj[prefix + "_full"];
    const part = obj[prefix + "_part"];
    if (full === undefined && part === undefined) return null;
    return (Number(full) || 0) + (Number(part) || 0);
  }

  function pluralPlaces(n) {
    const abs = Math.abs(Number(n)) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return `${n} мест`;
    if (n1 === 1) return `${n} место`;
    if (n1 >= 2 && n1 <= 4) return `${n} места`;
    return `${n} мест`;
  }

  function getProgramKpi(p) {
    const adm = getAdmission(p.id);
    if (!adm) {
      return { budgetNum: 0, budget: "уточняется", paid: "уточняется", cost: "уточняется" };
    }
    const p27 = adm.places_2027 || adm.kcp_2026 || {};
    const b = sumPlaces(p27, "budget");
    const paid = sumPlaces(p27, "paid");
    const costObj = adm.cost_2026 || {};
    const minCost = costObj.rf_full || costObj.rf_part || null;
    return {
      budgetNum: b || 0,
      budget: b !== null ? pluralPlaces(b) : "уточняется",
      paid: paid !== null ? pluralPlaces(paid) : "уточняется",
      cost: minCost ? formatMoneyShort(minCost) + "/год" : "уточняется",
    };
  }

  function getShortDuration(raw) {
    if (!raw) return "уточняется";
    const str = String(raw);
    const matches = str.match(/\d+\s*(?:г\.?\s*\d+\s*мес\.?|год[а]?|лет|мес\.)/gi);
    if (matches && matches.length) {
      const uniq = Array.from(new Set(matches.map((m) => m.replace(/\s+/g, " ").trim())));
      return uniq.slice(0, 2).join(" / ");
    }
    const s = str.split("(")[0].trim();
    return s.length > 26 ? s.slice(0, 24) + "…" : s;
  }

  function getShortExams(p) {
    if (p.admission_school && p.admission_school.length) {
      return p.admission_school[0];
    }
    if (p.admission_raw) {
      return p.admission_raw.replace(/^[•\s]+/, "");
    }
    return "По правилам приёма БГИИК";
  }

  function matchesSituation(p) {
    if (!state.situation || state.situation === "all") return true;
    if (state.situation === "nine") return p.lvl === "spo";
    if (state.situation === "eleven" || state.situation === "college") return p.lvl === "bak";
    if (state.situation === "higher") return p.lvl === "mag" || p.lvl === "asp";
    return true;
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
    return (DATA.programs || []).filter((p) => {
      if (!matchesSituation(p)) return false;
      if (!matchesEge(p)) return false;
      if (state.dept !== "all" && p.dept !== state.dept) return false;
      if (state.budgetOnly) {
        const kpi = getProgramKpi(p);
        if (kpi.budgetNum <= 0) return false;
      }
      if (state.fullTimeOnly) {
        const d = (p.duration_raw || "").toLowerCase();
        if (!d.includes("очн") || d.startsWith("заоч") || d.startsWith("очно-заоч")) return false;
      }
      if (q) {
        const hay = [
          p.title,
          p.qualifier,
          p.code,
          getLevelLabel(p.lvl),
          getDeptName(p.dept),
          p.desc,
          ...(p.roles || []),
        ].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderPrograms() {
    const grid = document.getElementById("programsGrid");
    const countEl = document.getElementById("resultsCount");
    const finderCount = document.getElementById("finderCount");
    const total = (DATA.programs || []).length;
    const list = getFilteredPrograms();

    if (countEl) countEl.textContent = `(${list.length})`;
    if (finderCount) finderCount.textContent = `Показано: ${list.length} из ${total}`;

    renderActiveFilters();

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p><strong>По выбранным параметрам программ не нашлось.</strong></p>
          <p>Снимите часть фильтров или посмотрите все ${total} программ факультета.</p>
          <button class="btn btn-secondary" type="button" id="emptyResetBtn" style="margin-top:10px;">Сбросить фильтры</button>
        </div>`;
      const rb = document.getElementById("emptyResetBtn");
      if (rb) rb.addEventListener("click", resetAllFilters);
      return;
    }

    grid.innerHTML = list.map((p) => {
      const saved = state.plan.includes(p.id);
      const kpi = getProgramKpi(p);
      const dName = getDeptName(p.dept);
      const hasProfile = Boolean(p.qualifier && p.qualifier.trim() && p.qualifier.trim().toLowerCase() !== (p.title || "").trim().toLowerCase());
      const cardHeadline = hasProfile ? p.qualifier : p.title;
      const cardKicker = hasProfile
        ? `${p.code ? p.code + " · " : ""}${p.title}`
        : (p.code ? `Код ${p.code}` : "");
      return `
        <article class="prog-card border-${p.dept}" data-prog-id="${p.id}">
          <div>
            <div class="prog-top">
              <span class="level-badge lvl-${p.lvl}">${getLevelLabel(p.lvl)}${p.is_new ? " · Новая" : ""}</span>
              <span class="dept-pill ${deptClass(p.dept)}">${dName}</span>
            </div>
            ${cardKicker ? `<p class="prog-kicker">${cardKicker}</p>` : ""}
            <h3 class="prog-title">${cardHeadline}</h3>
          </div>

          <div class="kpi-row">
            <div class="kpi-tile"><small>Бюджет</small><b>${kpi.budget}</b></div>
            <div class="kpi-tile"><small>Платное</small><b>${kpi.paid}</b></div>
            <div class="kpi-tile"><small>Стоимость</small><b>${kpi.cost}</b></div>
            <div class="kpi-tile"><small>Срок</small><b>${getShortDuration(p.duration_raw)}</b></div>
          </div>

          <div class="prog-exams">${getShortExams(p)}</div>

          <div class="prog-foot">
            <span class="prog-more">Подробнее →</span>
            <button class="save-mini-btn ${saved ? "is-saved" : ""}" type="button" data-save-id="${p.id}">
              ${saved ? "♥ В плане" : "+ В план"}
            </button>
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
      nine: "После 9 класса (СПО)",
      eleven: "После 11 класса",
      college: "После колледжа",
      higher: "Высшее (Маг / Асп)",
    };
    if (state.situation !== "all") tags.push(sitLabels[state.situation]);
    if (state.ege.size > 0) tags.push("ЕГЭ: " + Array.from(state.ege).join(", "));
    if (state.dept !== "all") tags.push("Кафедра: " + getDeptName(state.dept));
    if (state.budgetOnly) tags.push("Только с бюджетом");
    if (state.fullTimeOnly) tags.push("Очная форма");
    if (state.search.trim()) tags.push(`Поиск: «${state.search.trim()}»`);

    if (!tags.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.hidden = false;
    box.innerHTML = tags.map((t) => `<span class="filter-tag">${t}</span>`).join("");
  }

  function resetAllFilters() {
    state.situation = "all";
    state.ege.clear();
    state.dept = "all";
    state.budgetOnly = false;
    state.fullTimeOnly = false;
    state.search = "";
    document.getElementById("searchInput").value = "";
    document.querySelectorAll("[data-situation]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-situation") === "all"));
    document.querySelectorAll("[data-dept]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-dept") === "all"));
    document.querySelectorAll("[data-ege]").forEach((b) => b.setAttribute("aria-pressed", "false"));
    document.getElementById("budgetOnlyBtn").setAttribute("aria-pressed", "false");
    document.getElementById("fullTimeOnlyBtn").setAttribute("aria-pressed", "false");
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
        <ul class="drawer-checklist">
          ${items.map((x) => `<li>${x}</li>`).join("")}
        </ul>
      </div>`;
  }

  function extractExamBadges(p) {
    const items = (DATA.admissions && DATA.admissions.min_scores_bgiik && DATA.admissions.min_scores_bgiik.items) || [];
    const text = [...(p.admission_school || []), p.admission_raw || ""].join(" ").toLowerCase();
    const matched = [];
    items.forEach((it) => {
      const key = it.subject.toLowerCase().slice(0, 6);
      if (text.includes(key)) {
        matched.push({ subject: it.subject, min: it.min });
      }
    });
    return matched;
  }

  function openProgramDrawer(id) {
    const p = (DATA.programs || []).find((x) => x.id === id);
    if (!p) return;
    const saved = state.plan.includes(p.id);
    const dept = getDept(p.dept);
    const adm = getAdmission(p.id);
    const kpi = getProgramKpi(p);
    const deptSticker = STICKERS["dept_" + p.dept] || "";

    document.getElementById("drawerTitle").textContent = getLevelLabel(p.lvl);

    let admHtml = "";
    if (adm) {
      const p27 = adm.places_2027 || {};
      const k26 = adm.kcp_2026 || {};
      const cost = adm.cost_2026 || {};
      const costLines = [];
      if (cost.rf_full) costLines.push(`РФ (очно): <strong>${formatMoneyShort(cost.rf_full)}/год</strong>`);
      if (cost.rf_part) costLines.push(`РФ (заочно): <strong>${formatMoneyShort(cost.rf_part)}/год</strong>`);
      if (cost.foreign_full) costLines.push(`Иностранные граждане (очно): <strong>${formatMoneyShort(cost.foreign_full)}/год</strong>`);
      if (cost.foreign_part) costLines.push(`Иностранные граждане (заочно): <strong>${formatMoneyShort(cost.foreign_part)}/год</strong>`);

      admHtml = `
        <div class="drawer-block">
          <h4>Варианты поступления</h4>
          <div class="seg-tabs" role="tablist">
            <button class="seg-btn is-active" type="button" data-adm-tab="budget">На бюджет</button>
            <button class="seg-btn" type="button" data-adm-tab="paid">По договору</button>
          </div>
          <div data-adm-pane="budget">
            <p style="margin:0 0 6px;">Бюджет (план 2027): <strong>${kpi.budget}</strong>${p27.budget_full || p27.budget_part ? ` (очно: ${p27.budget_full ?? 0}, заочно: ${p27.budget_part ?? 0})` : ""}</p>
            ${k26.budget_full !== undefined ? `<p style="margin:0; color:var(--muted); font-size:13px;">КЦП 2026: ${k26.budget_full} мест</p>` : ""}
          </div>
          <div data-adm-pane="paid" hidden>
            <p style="margin:0 0 6px;">Платное (план 2027): <strong>${kpi.paid}</strong>${p27.paid_full || p27.paid_part ? ` (очно: ${p27.paid_full ?? 0}, заочно: ${p27.paid_part ?? 0})` : ""}</p>
            ${k26.paid_full !== undefined ? `<p style="margin:0 0 6px; color:var(--muted); font-size:13px;">КЦП 2026 (платно): ${k26.paid_full} мест</p>` : ""}
            ${costLines.length ? `<div style="margin-top:8px; font-size:13.5px; display:grid; gap:3px;">${costLines.map((l) => `<div>${l}</div>`).join("")}</div>` : ""}
          </div>
        </div>`;
    }

    const examBadges = extractExamBadges(p);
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

    const hasRoles = p.roles && p.roles.length;
    const hasWorkplaces = p.workplaces && p.workplaces.length;
    const careerHtml = (hasRoles || hasWorkplaces) ? `
      <div class="career-grid">
        ${hasRoles ? `<div class="drawer-block" style="margin:0;"><h4>Кем работать</h4><div class="tag-cloud">${p.roles.map((r) => `<span class="tag-pill">${r}</span>`).join("")}</div></div>` : ""}
        ${hasWorkplaces ? `<div class="drawer-block" style="margin:0;"><h4>Где работать</h4><div class="tag-cloud">${p.workplaces.map((w) => `<span class="tag-pill">${w}</span>`).join("")}</div></div>` : ""}
      </div>` : "";

    const hasProfile = Boolean(p.qualifier && p.qualifier.trim() && p.qualifier.trim().toLowerCase() !== (p.title || "").trim().toLowerCase());
    document.getElementById("drawerBody").innerHTML = `
      <div class="drawer-hero">
        <div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:8px;">
            <span class="level-badge lvl-${p.lvl}">${getLevelLabel(p.lvl)}</span>
            <span class="dept-pill ${deptClass(p.dept)}">${dept ? dept.short : getDeptName(p.dept)}</span>
          </div>
          ${hasProfile ? `<p class="prog-kicker" style="margin:0 0 3px;">Направление ${p.code || ""} · ${p.title}</p>` : (p.code ? `<p class="prog-kicker" style="margin:0 0 3px;">Код ${p.code}</p>` : "")}
          <h2>${hasProfile ? p.qualifier : p.title}</h2>
          ${p.qualification ? `<p style="margin:0; color:var(--muted); font-size:13px;">Квалификация: <strong>${p.qualification}</strong></p>` : ""}
        </div>
        ${deptSticker ? `<img class="drawer-hero-sticker" src="${deptSticker}" alt="${dept ? dept.short : ""}" />` : ""}
      </div>

      <div class="drawer-kpi">
        <div class="kpi-tile"><small>Бюджет</small><b>${kpi.budget}</b></div>
        <div class="kpi-tile"><small>Платное</small><b>${kpi.paid}</b></div>
        <div class="kpi-tile"><small>Стоимость</small><b>${kpi.cost}</b></div>
        <div class="kpi-tile"><small>Срок</small><b>${getShortDuration(p.duration_raw)}</b></div>
      </div>

      <div class="drawer-tabs" role="tablist">
        <button class="drawer-tab is-active" type="button" data-dtab="about">О программе</button>
        <button class="drawer-tab" type="button" data-dtab="entry">Поступление</button>
        <button class="drawer-tab" type="button" data-dtab="career">Карьера и практика</button>
        <button class="drawer-tab" type="button" data-dtab="dept">Кафедра</button>
      </div>

      <div class="drawer-pane" data-dpane="about">
        ${p.desc ? `<div class="drawer-block"><h4>О программе</h4><p style="margin:0; font-size:14.5px; line-height:1.6;">${p.desc}</p></div>` : ""}
        ${renderListBlock("Особенности программы", p.features)}
        ${renderListBlock("Чему научат", p.learn)}
      </div>

      <div class="drawer-pane" data-dpane="entry" hidden>
        ${p.duration_raw ? `<div class="drawer-block"><h4>Формы и сроки обучения</h4><p style="margin:0; font-size:14px;">${p.duration_raw}</p></div>` : ""}
        ${admHtml}
        ${(examBadges.length || examsParts.length) ? `
          <div class="drawer-block">
            <h4>Вступительные испытания</h4>
            ${examBadges.length ? `<div class="exam-pills" style="margin-bottom:10px;">${examBadges.map((b) => `<span class="exam-pill">${b.subject} <b>≥ ${b.min}</b></span>`).join("")}</div>` : ""}
            <div style="font-size:14px; line-height:1.55;">${examsParts.join("")}</div>
          </div>` : ""}
      </div>

      <div class="drawer-pane" data-dpane="career" hidden>
        ${careerHtml}
        ${(p.practice_prep || (p.practice_places && p.practice_places.length)) ? `
          <div class="drawer-block">
            <h4>Практика и подготовка</h4>
            ${p.practice_prep ? `<p style="margin:0 0 10px; font-size:14px;">${p.practice_prep}</p>` : ""}
            ${p.practice_places && p.practice_places.length ? `<ul class="drawer-checklist">${p.practice_places.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
          </div>` : ""}
      </div>

      <div class="drawer-pane" data-dpane="dept" hidden>
        ${dept ? `
          <div class="drawer-block" style="display:flex; gap:16px; align-items:center;">
            <div style="flex:1;">
              <h4>${dept.name}</h4>
              <p style="margin:0 0 6px; font-size:14px;"><strong>Зав. кафедрой:</strong> ${dept.head}</p>
              <p style="margin:0 0 6px; font-size:14px;"><strong>Адрес:</strong> ${dept.address}</p>
              <p style="margin:0 0 10px; font-size:14px;"><strong>Телефон:</strong> ${dept.phone}<br/><strong>Email:</strong> ${dept.email}</p>
              <div class="info-links">
                <a href="${dept.url}" target="_blank" rel="noopener">Страница кафедры ↗</a>
                ${dept.vk ? `<a href="${dept.vk}" target="_blank" rel="noopener">ВКонтакте ↗</a>` : ""}
              </div>
            </div>
            ${deptSticker ? `<img src="${deptSticker}" alt="${dept.short}" style="width:92px; flex-shrink:0;" />` : ""}
          </div>` : ""}
      </div>

      <div class="drawer-sticky-foot">
        <button class="btn btn-primary" type="button" id="drawerSaveBtn" style="width:100%;">
          ${saved ? "♥ Убрать из моего плана" : "+ Добавить в мой план"}
        </button>
      </div>
    `;

    document.querySelectorAll("[data-dtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-dtab");
        document.querySelectorAll("[data-dtab]").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll("[data-dpane]").forEach((pane) => {
          pane.hidden = pane.getAttribute("data-dpane") !== key;
        });
      });
    });

    document.querySelectorAll("[data-adm-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-adm-tab");
        document.querySelectorAll("[data-adm-tab]").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll("[data-adm-pane]").forEach((pane) => {
          pane.hidden = pane.getAttribute("data-adm-pane") !== mode;
        });
      });
    });

    document.getElementById("drawerSaveBtn").addEventListener("click", () => {
      togglePlan(p.id);
      openProgramDrawer(p.id);
    });
    document.getElementById("drawerBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function openPlanDrawer() {
    document.getElementById("drawerTitle").textContent = `Мой план (${state.plan.length})`;
    const items = state.plan.map((id) => (DATA.programs || []).find((p) => p.id === id)).filter(Boolean);
    if (!items.length) {
      document.getElementById("drawerBody").innerHTML = `
        <div class="empty-state">
          ${STICKERS.plan ? `<img src="${STICKERS.plan}" alt="План поступления" style="width:120px; margin:0 auto 12px;" />` : ""}
          <p><strong>Ваш план пока пуст.</strong></p>
          <p>Нажимайте «+ В план» на карточках программ — здесь появится ваш личный список и таблица сравнения.</p>
        </div>`;
    } else {
      const listHtml = items.map((p) => `
        <div class="drawer-block" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <small style="color:var(--muted);">${getLevelLabel(p.lvl)} · ${getDeptName(p.dept)}</small>
            <div style="font-weight:700; margin-top:2px;">${p.code} ${p.title}</div>
          </div>
          <button class="save-mini-btn is-saved" type="button" data-remove-plan="${p.id}">Убрать</button>
        </div>`).join("");

      const compareHtml = items.length >= 2 ? `
        <div class="drawer-block">
          <h4>Сравнение выбранных программ</h4>
          <div class="compare-wrap">
            <table class="compare-table">
              <thead>
                <tr>
                  <th>Параметр</th>
                  ${items.map((p) => `<td><strong>${p.title}</strong><br><small style="color:var(--muted);">${p.code}</small></td>`).join("")}
                </tr>
              </thead>
              <tbody>
                <tr><th>Уровень</th>${items.map((p) => `<td>${getLevelLabel(p.lvl)}</td>`).join("")}</tr>
                <tr><th>Кафедра</th>${items.map((p) => `<td>${getDeptName(p.dept)}</td>`).join("")}</tr>
                <tr><th>Бюджет</th>${items.map((p) => `<td>${getProgramKpi(p).budget}</td>`).join("")}</tr>
                <tr><th>Платное</th>${items.map((p) => `<td>${getProgramKpi(p).paid}</td>`).join("")}</tr>
                <tr><th>Стоимость</th>${items.map((p) => `<td>${getProgramKpi(p).cost}</td>`).join("")}</tr>
                <tr><th>Сроки</th>${items.map((p) => `<td>${getShortDuration(p.duration_raw)}</td>`).join("")}</tr>
                <tr><th>Экзамены</th>${items.map((p) => `<td>${getShortExams(p)}</td>`).join("")}</tr>
              </tbody>
            </table>
          </div>
        </div>` : `<p style="font-size:13px; color:var(--muted);">Добавьте ещё хотя бы одну программу, чтобы сравнить их в таблице рядом.</p>`;

      document.getElementById("drawerBody").innerHTML = listHtml + compareHtml;

      document.querySelectorAll("[data-remove-plan]").forEach((btn) => {
        btn.addEventListener("click", () => {
          togglePlan(btn.getAttribute("data-remove-plan"));
          openPlanDrawer();
        });
      });
    }
    document.getElementById("drawerBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function renderCalendar() {
    const calEl = document.getElementById("calendarPanel");
    const block = (DATA.calendar || {})[state.calLevel];
    if (!block) return;
    calEl.innerHTML = `
      ${block.reference_note ? `<p style="margin:0 0 14px; color:var(--muted); font-size:13.5px;">${block.reference_note}</p>` : ""}
      <div class="timeline">
        ${(block.stages || []).map((s) => `
          <div class="timeline-row">
            <div class="timeline-date"><span>${s.num}</span>${s.dates}</div>
            <div class="timeline-body">
              <h4>${s.title}</h4>
              <p>${s.detail || ""}</p>
            </div>
          </div>`).join("")}
      </div>`;
  }

  function renderDepartmentsAndFaq() {
    const depts = document.getElementById("departmentsPanel");
    depts.innerHTML = `<div class="keepers-grid">${(DATA.departments || []).map((d) => {
      const st = STICKERS["dept_" + d.id] || "";
      const deptProgs = (DATA.programs || []).filter((p) => p.dept === d.id);
      const levels = [...new Set(deptProgs.map((p) => p.level))].join(" / ");
      return `
        <article class="keeper-card keeper-${deptClass(d.id)}">
          <div class="keeper-banner">
            ${st ? `<img class="keeper-mascot" src="${st}" alt="${d.short}" />` : ""}
          </div>
          <div class="keeper-body">
            <div class="keeper-title-row">
              <span class="dept-pill ${deptClass(d.id)}">${d.short || d.id}</span>
              <span class="keeper-count">${deptProgs.length} прогр.</span>
            </div>
            <h3 class="keeper-name">${d.name}</h3>
            <p class="keeper-summary">${d.summary || ""}</p>
            <div class="keeper-levels">${levels || "Программы подготовки"}</div>
            <button class="keeper-btn" type="button" data-filter-dept="${d.id}">
              Программы →
            </button>
          </div>
        </article>`;
    }).join("")}</div>`;

    depts.querySelectorAll("[data-filter-dept]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.dept = btn.getAttribute("data-filter-dept");
        document.querySelectorAll("[data-dept]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-dept") === state.dept));
        renderPrograms();
        setView("programs");
      });
    });

    const faq = document.getElementById("faqPanel");
    faq.innerHTML = `<div class="faq-list">${(DATA.faq || []).map((f, idx) => `
      <details class="faq-item"${idx === 0 ? " open" : ""}>
        <summary>${f.q || f.question}</summary>
        <p>${f.a || f.answer}</p>
      </details>`).join("")}</div>`;
  }

  function applyStickers() {
    const heroImg = document.getElementById("stickerHero");
    if (heroImg && STICKERS.hero) heroImg.src = STICKERS.hero;
    const calImg = document.getElementById("stickerCalendar");
    if (calImg && STICKERS.calendar) calImg.src = STICKERS.calendar;
    const faqImg = document.getElementById("stickerFaq");
    if (faqImg && STICKERS.faq) faqImg.src = STICKERS.faq;
  }

  function setView(viewName) {
    document.querySelectorAll("[data-view]").forEach((pane) => {
      pane.hidden = pane.getAttribute("data-view") !== viewName;
    });
    document.querySelectorAll(".nav-pill[data-view-btn]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-view-btn") === viewName);
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function init() {
    applyStickers();
    updatePlanBadge();

    document.querySelectorAll("[data-view-btn]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-view-btn")));
    });
    document.querySelectorAll("[data-nav-view]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        setView(a.getAttribute("data-nav-view"));
      });
    });

    document.querySelectorAll("[data-adm-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = btn.getAttribute("data-adm-sub");
        document.querySelectorAll("[data-adm-sub]").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll("[data-adm-subpane]").forEach((p) => {
          p.hidden = p.getAttribute("data-adm-subpane") !== sub;
        });
      });
    });

    // Populate department filter chips
    const deptChips = document.getElementById("deptChips");
    (DATA.departments || []).forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.setAttribute("data-dept", d.id);
      btn.textContent = d.short || d.name;
      deptChips.appendChild(btn);
    });

    document.querySelectorAll("[data-situation]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.situation = btn.getAttribute("data-situation");
        document.querySelectorAll("[data-situation]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderPrograms();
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

    deptChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dept]");
      if (!btn) return;
      state.dept = btn.getAttribute("data-dept");
      deptChips.querySelectorAll("[data-dept]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderPrograms();
    });

    document.getElementById("budgetOnlyBtn").addEventListener("click", (e) => {
      state.budgetOnly = !state.budgetOnly;
      e.currentTarget.setAttribute("aria-pressed", String(state.budgetOnly));
      renderPrograms();
    });

    document.getElementById("fullTimeOnlyBtn").addEventListener("click", (e) => {
      state.fullTimeOnly = !state.fullTimeOnly;
      e.currentTarget.setAttribute("aria-pressed", String(state.fullTimeOnly));
      renderPrograms();
    });

    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderPrograms();
    });

    document.getElementById("resetAllBtn").addEventListener("click", resetAllFilters);

    document.querySelectorAll("[data-cal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.calLevel = btn.getAttribute("data-cal");
        document.querySelectorAll("[data-cal]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderCalendar();
      });
    });

    document.querySelectorAll("[data-route]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-route");
        document.querySelectorAll("[data-route]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderRoute(key);
      });
    });

    document.getElementById("openPlanBtn").addEventListener("click", openPlanDrawer);
    document.getElementById("openCompareBtn").addEventListener("click", openPlanDrawer);
    const closeDrawer = () => {
      document.getElementById("drawerBackdrop").hidden = true;
      document.body.style.overflow = "";
    };
    document.getElementById("drawerCloseBtn").addEventListener("click", closeDrawer);
    document.getElementById("drawerBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "drawerBackdrop") closeDrawer();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("drawerBackdrop").hidden) closeDrawer();
    });

    renderPrograms();
    renderPortalSections();
    renderRoute("nine");
    renderCalendar();
    renderDepartmentsAndFaq();
    initHeroFinder();
    initAnimations();
  }

  function initAnimations() {
    if (typeof window.gsap === "undefined") return;
    const gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Вход Hero
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".hero-kicker-pill", { y: 14, opacity: 0, duration: 0.45 })
        .from(".hero-copy h1", { y: 20, opacity: 0, duration: 0.55 }, "-=0.25")
        .from(".hero-lead", { y: 16, opacity: 0, duration: 0.45 }, "-=0.3")
        .from(".hero-finder-box", { y: 18, opacity: 0, duration: 0.5 }, "-=0.28")
        .from(".hero-mascots-img", { scale: 0.9, y: 24, opacity: 0, duration: 0.7, ease: "back.out(1.35)" }, "-=0.45")
        .from(".hero-speech-bubble", { y: 12, scale: 0.94, opacity: 0, duration: 0.4 }, "-=0.35")
        .from(".hero-stats-in > span", { y: 10, opacity: 0, duration: 0.35, stagger: 0.04 }, "-=0.25");

      // 2. Постоянное мягкое парение команды маскотов + лёгкий параллакс мышью
      gsap.to(".hero-mascots-img", {
        y: -8,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 0.8
      });

      const heroEl = document.querySelector(".band-hero");
      const mascotStage = document.querySelector(".hero-mascots-stage");
      if (heroEl && mascotStage) {
        heroEl.addEventListener("mousemove", (e) => {
          const rect = heroEl.getBoundingClientRect();
          const dx = (e.clientX - rect.left) / rect.width - 0.5;
          const dy = (e.clientY - rect.top) / rect.height - 0.5;
          gsap.to(mascotStage, { x: dx * 14, y: dy * 8, duration: 0.6, ease: "power2.out" });
        });
        heroEl.addEventListener("mouseleave", () => {
          gsap.to(mascotStage, { x: 0, y: 0, duration: 0.7, ease: "power2.out" });
        });
      }

      // 3. Появление 5 карточек хранителей и секции О факультете при скролле
      if (window.ScrollTrigger) {
        gsap.from(".keeper-card", {
          scrollTrigger: { trigger: ".keepers-grid", start: "top 86%", once: true },
          y: 26,
          opacity: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: "power3.out",
          clearProps: "transform"
        });
        gsap.from(".quick-nav-strip", {
          scrollTrigger: { trigger: ".quick-nav-strip", start: "top 92%", once: true },
          y: 16,
          opacity: 0,
          duration: 0.45,
          ease: "power2.out"
        });
        gsap.from(".about-story-sketch, .num-row", {
          scrollTrigger: { trigger: ".about-split", start: "top 86%", once: true },
          y: 20,
          opacity: 0,
          duration: 0.5,
          stagger: 0.07,
          ease: "power2.out"
        });
      }
    });
  }

  function applyQuickFilter({ q, situation, ege }) {
    if (typeof q === "string") {
      state.q = q.trim();
      const si = document.getElementById("searchInput");
      if (si) si.value = state.q;
    }
    if (situation) {
      state.situation = situation;
      document.querySelectorAll("#situationChips [data-situation]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-situation") === situation);
      });
    }
    if (typeof ege === "string") {
      state.ege.clear();
      if (ege) state.ege.add(ege);
      document.querySelectorAll("#egeChips [data-ege]").forEach((b) => {
        const active = state.ege.has(b.getAttribute("data-ege"));
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    renderPrograms();
    setView("programs");
  }

  function initHeroFinder() {
    const heroForm = document.getElementById("heroFinderForm");
    if (heroForm) {
      heroForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("heroSearchInput")?.value || "";
        applyQuickFilter({ q: val, situation: "all", ege: "" });
      });
    }
    document.querySelectorAll("[data-hero-situation]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyQuickFilter({ q: "", situation: btn.getAttribute("data-hero-situation"), ege: "" });
      });
    });
    const quickForm = document.getElementById("quickNavForm");
    if (quickForm) {
      quickForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const sit = document.getElementById("quickSituationSelect")?.value || "all";
        const ege = document.getElementById("quickEgeSelect")?.value || "";
        applyQuickFilter({ q: "", situation: sit, ege });
      });
    }
  }

  function renderLinksList(links) {
    if (!links || !links.length) return "";
    return `<div class="info-links">${links.map((l) => `<a class="card-link" href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`).join("")}</div>`;
  }

  function renderRoute(key) {
    const portal = DATA.portal || {};
    const route = (portal.routes || {})[key];
    const el = document.getElementById("routePanel");
    if (!route || !el) return;
    el.innerHTML = `
      <p style="margin:0 0 14px; font-size:14.5px; color:var(--muted);">${route.note || ""}</p>
      <div class="route-steps">
        ${(route.steps || []).map((st, idx) => `
          <div class="step-card">
            <span class="step-num-badge">${idx + 1}</span>
            <p style="margin:0; font-size:13.5px;">${st}</p>
          </div>`).join("")}
      </div>`;
  }

  function renderDocTab(idx) {
    const portal = DATA.portal || {};
    const docsEl = document.getElementById("documentsPanel");
    const d = (portal.documents || [])[idx];
    if (!docsEl || !d) return;
    docsEl.innerHTML = `
      <p style="margin:0; font-size:14.5px; color:var(--ink); line-height:1.6;">${d.text}</p>
      ${d.link_url ? `<div class="info-links"><a class="card-link" href="${d.link_url}" target="_blank" rel="noopener">${d.link_label}</a></div>` : ""}`;
  }

  function renderPortalSections() {
    const portal = DATA.portal || {};

    // About Faculty (Editorial layout + accordions)
    const aboutLead = document.getElementById("aboutLead");
    if (aboutLead && portal.about) {
      aboutLead.textContent = portal.about.history || portal.about.lead || "";
    }
    const aboutPanel = document.getElementById("aboutPanel");
    if (aboutPanel && portal.about) {
      aboutPanel.innerHTML = (portal.about.cards || []).map((c, idx) => `
        <div class="num-row">
          <div class="num-badge">0${idx + 1}</div>
          <div>
            <h3>${c.title}</h3>
            <p>${c.text}</p>
            ${c.link_url ? `<div class="info-links"><a class="card-link" href="${c.link_url}" target="_blank" rel="noopener">${c.link_label}</a></div>` : ""}
          </div>
        </div>`).join("");
    }

    // Special conditions (Target in pine, OVZ in wine)
    const specEl = document.getElementById("specialConditionsPanel");
    if (specEl && portal.special_conditions) {
      specEl.innerHTML = `<div class="info-grid-2">${portal.special_conditions.map((s, idx) => `
        <div class="${idx === 0 ? "special-card-pine" : "special-card-wine"}">
          <span class="level-badge" style="margin-bottom:8px; display:inline-block;">${s.badge}</span>
          <h3>${s.title}</h3>
          <p>${s.text}</p>
          ${renderLinksList(s.links)}
        </div>`).join("")}</div>`;
    }

    // Documents (Tabbed single panel)
    renderDocTab(0);
    document.querySelectorAll("[data-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-doc"));
        document.querySelectorAll("[data-doc]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderDocTab(idx);
      });
    });

    // Apply methods (Gosuslugi featured)
    const applyEl = document.getElementById("applyMethodsPanel");
    if (applyEl && portal.apply_methods) {
      applyEl.innerHTML = `<div class="info-grid">${portal.apply_methods.map((a, idx) => `
        <div class="${idx === 0 ? "apply-card-featured" : "info-card"}">
          <span class="level-badge" style="margin-bottom:8px; display:inline-block;">${a.badge}</span>
          <h3>${a.title}</h3>
          <p>${a.text}</p>
          ${a.link_url ? `<div class="info-links"><a class="card-link" href="${a.link_url}" target="_blank" rel="noopener">${a.link_label}</a></div>` : ""}
        </div>`).join("")}</div>`;
    }

    // Achievements
    const achEl = document.getElementById("achievementsPanel");
    if (achEl && portal.achievements) {
      achEl.innerHTML = `<div class="info-grid-2">${portal.achievements.map((a) => `
        <div class="info-card">
          <h3>${a.title}</h3>
          <p>${a.text}</p>
          ${renderLinksList(a.links)}
        </div>`).join("")}</div>`;
    }

    // Prepare (Top pine stripe cards)
    const prepEl = document.getElementById("preparePanel");
    if (prepEl && portal.prepare) {
      prepEl.innerHTML = `<div class="info-grid">${portal.prepare.map((p) => `
        <div class="prep-card">
          <span class="level-badge" style="margin-bottom:8px; display:inline-block;">${p.badge}</span>
          <h3>${p.title}</h3>
          <p>${p.text}</p>
          ${p.link_url ? `<div class="info-links"><a class="card-link" href="${p.link_url}" target="_blank" rel="noopener">${p.link_label}</a></div>` : ""}
        </div>`).join("")}</div>`;
    }

    // Support & Dormitory
    const supEl = document.getElementById("supportPanel");
    if (supEl && portal.support) {
      supEl.innerHTML = `<div class="info-grid">${portal.support.map((s) => `
        <div class="info-card">
          <span class="level-badge" style="margin-bottom:8px; display:inline-block;">${s.badge}</span>
          <h3>${s.title}</h3>
          <p>${s.text}</p>
          ${renderLinksList(s.links)}
        </div>`).join("")}</div>`;
    }

    // Contacts (Separate clean 2-col view)
    const contEl = document.getElementById("contactsPanel");
    if (contEl && portal.contacts) {
      const adm = portal.contacts.admissions || {};
      const fac = portal.contacts.faculty || {};
      contEl.innerHTML = `
        <div class="contacts-grid">
          <div class="contact-card-light">
            <span class="level-badge" style="margin-bottom:10px; display:inline-block;">Поступление</span>
            <h3>${adm.title || "Приёмная комиссия"}</h3>
            <p style="margin:0 0 8px; font-size:14.5px;"><strong>Адрес:</strong> ${adm.address || ""}</p>
            <p style="margin:0 0 8px; font-size:14.5px;"><strong>Телефоны:</strong> ${(adm.phones || []).join(", ")}</p>
            <p style="margin:0 0 12px; font-size:14.5px;"><strong>Email:</strong> ${adm.email || ""}</p>
            ${adm.url ? `<div class="info-links"><a class="card-link" href="${adm.url}" target="_blank" rel="noopener">Официальные сведения о поступлении ↗</a></div>` : ""}
          </div>
          <div class="contact-card-dark">
            <span class="level-badge" style="margin-bottom:10px; display:inline-block; background:rgba(255,255,255,0.14); border-color:transparent; color:#fff;">Факультет</span>
            <h3>${fac.title || "Деканат факультета СКИБД"}</h3>
            <p style="margin:0 0 8px; font-size:14.5px;"><strong>Декан:</strong> ${fac.dean || ""}</p>
            <p style="margin:0 0 8px; font-size:14.5px;"><strong>Адрес:</strong> ${fac.address || ""}</p>
            <p style="margin:0 0 12px; font-size:14.5px;"><strong>Телефон:</strong> ${fac.phone || ""} · <strong>Email:</strong> ${fac.email || ""}</p>
            <div class="info-links">
              ${fac.vk ? `<a href="${fac.vk}" target="_blank" rel="noopener">Факультет ВКонтакте ↗</a>` : ""}
              ${fac.max ? `<a href="${fac.max}" target="_blank" rel="noopener">Канал в MAX ↗</a>` : ""}
            </div>
          </div>
        </div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
