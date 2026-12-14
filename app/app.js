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
  const LVL_SHORT = { spo: "СПО", bak: "Бакалавриат", mag: "Магистратура", asp: "Аспирантура" };

  // Тематические ключевые слова кафедр и профилей для точного поиска без ложных совпадений
  const DEPT_KEYWORDS = {
    sk:   ["туризм", "ивент", "событ", "праздник", "продюсир", "шоу", "арт-менеджмент", "сцена", "фестивал", "досуг", "медиа", "креатив", "режисс", "экскурс"],
    bid:  ["медиа", "библио", "цифров", "it", "айти", "контент", "издат", "книг", "редакт", "архив", "информац", "аналит", "маркетинг", "креатив"],
    hum:  ["музе", "наслед", "фольклор", "народн", "этн", "традиц", "истори", "худож", "ремесл", "культуролог"],
    ped:  ["педагог", "психолог", "тьютор", "воспитат", "учител", "дополнительн", "методик", "дети", "образован", "арт-педагог", "тренинг"],
    phil: ["культуролог", "искусств", "философ", "антрополог", "этнолог", "арт", "критик", "эксперт", "наук", "преподава"]
  };
  const PROG_KEYWORDS = {
    "bak-4303": ["туризм", "экскурс", "гостиниц", "путешеств", "туроператор", "гид"],
    "bak-5103-pr": ["ивент", "праздник", "событ", "продюсир", "медиа", "проект", "шоу", "креатив"],
    "bak-5103-m": ["менеджмент", "управлен", "ивент", "праздник", "медиа", "культу"],
    "bak-4203": ["издат", "книг", "редакт", "медиа", "журнал", "верстк", "контент"],
    "bak-5103": ["библио", "медиа", "цифров", "it", "айти", "информац", "контент", "проект"],
    "bak-4403": ["педагог", "психолог", "дети", "дополнительн", "образован", "тьютор"],
    "bak-5103-nhk": ["народн", "этн", "фольклор", "педагог", "праздник", "коллектив"],
    "bak-5103-muz": ["музе", "наслед", "экспоз", "выстав", "истори", "архив", "туризм"],
    "bak-5003": ["искусств", "гуманитар", "культуролог", "истори", "арт", "медиа"],
    "spo-5102-01": ["народн", "этн", "фольклор", "сцена", "театр", "ансамбл"]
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
    const matches = str.match(/\d+\s*(?:г\.?\s*\d+\s*мес\.?|год[а]?|лет|мес\.|г\.|л\.)/gi);
    if (matches && matches.length) {
      const uniq = Array.from(new Set(matches.map((m) => m.replace(/\s+/g, " ").trim())));
      return uniq.slice(0, 2).join(" / ");
    }
    const s = str.split("(")[0].trim();
    return s.length > 26 ? s.slice(0, 24) + "…" : s;
  }

  function matchesSituationValue(p, sit) {
    if (!sit || sit === "all") return true;
    if (sit === "nine") return p.lvl === "spo";
    if (sit === "eleven" || sit === "college") return p.lvl === "bak";
    if (sit === "higher") return p.lvl === "mag" || p.lvl === "asp";
    return true;
  }

  function getEgeMatchCount(p, egeSet) {
    if (!egeSet || egeSet.size === 0) return 0;
    if (p.lvl !== "bak") return 0;
    const examText = [...(p.admission_school || []), p.admission_raw || ""].join(" ").toLowerCase();
    if (!examText) return 0;
    let hits = 0;
    for (const subj of egeSet) {
      if (examText.includes(subj.toLowerCase().slice(0, 5))) hits++;
    }
    return hits;
  }

  function getSearchScore(p, q) {
    if (!q) return 0;
    const ql = q.trim().toLowerCase();
    if (!ql) return 0;
    let score = 0;
    const title = (p.title || "").toLowerCase();
    const qual = (p.qualifier || "").toLowerCase();
    const code = (p.code || "").toLowerCase();
    const deptShort = getDeptName(p.dept).toLowerCase();
    const deptObj = getDept(p.dept);
    const deptText = deptObj ? `${deptObj.name} ${deptObj.summary}`.toLowerCase() : "";
    const kws = [...(PROG_KEYWORDS[p.id] || []), ...(DEPT_KEYWORDS[p.dept] || [])];
    const rolesText = [...(p.roles || []), ...(p.workplaces || [])].join(" ").toLowerCase();

    if (title.includes(ql) || qual.includes(ql) || code.includes(ql)) score += 120;
    if (deptShort.includes(ql)) score += 90;
    if ((PROG_KEYWORDS[p.id] || []).some((kw) => kw.includes(ql) || ql.includes(kw))) score += 85;
    if ((DEPT_KEYWORDS[p.dept] || []).some((kw) => kw.includes(ql) || ql.includes(kw))) score += 55;
    if (rolesText.includes(ql)) score += 45;
    if (deptText.includes(ql)) score += 20;
    if (!score && kws.some((kw) => ql.split(/\s+/).some((tok) => tok.length >= 3 && kw.includes(tok)))) score += 30;
    // Крайний fallback на текст описания — только по началу слова и с низким приоритетом
    if (!score && p.desc) {
      const descLower = p.desc.toLowerCase();
      if (new RegExp(`(^|[\\s,.;:«"(/-])${ql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(descLower)) score += 5;
    }
    return score;
  }

  function filterAndScorePrograms({ situation, egeSet, dept, q, budgetOnly, fullTimeOnly }) {
    const scored = [];
    (DATA.programs || []).forEach((p, idx) => {
      if (!matchesSituationValue(p, situation)) return;
      if (dept && dept !== "all" && p.dept !== dept) return;
      const egeHits = egeSet && egeSet.size > 0 ? getEgeMatchCount(p, egeSet) : 0;
      if (egeSet && egeSet.size > 0 && egeHits === 0) return;
      if (budgetOnly && getProgramKpi(p).budgetNum <= 0) return;
      if (fullTimeOnly) {
        const d = (p.duration_raw || "").toLowerCase();
        if (!d.includes("очн") || d.startsWith("заоч") || d.startsWith("очно-заоч")) return false;
      }
      const searchScore = getSearchScore(p, q);
      if (q && q.trim() && searchScore === 0) return;
      scored.push({ p, idx, totalScore: egeHits * 100 + searchScore });
    });
    if ((egeSet && egeSet.size > 0) || (q && q.trim())) {
      scored.sort((a, b) => (b.totalScore - a.totalScore) || (a.idx - b.idx));
    }
    return scored.map((x) => x.p);
  }

  function getFilteredPrograms() {
    return filterAndScorePrograms({
      situation: state.situation,
      egeSet: state.ege,
      dept: state.dept,
      q: state.search,
      budgetOnly: state.budgetOnly,
      fullTimeOnly: state.fullTimeOnly,
    });
  }

  function renderPrograms() {
    const grid = document.getElementById("programsGrid");
    const finderCount = document.getElementById("finderCount");
    const total = (DATA.programs || []).length;
    const list = getFilteredPrograms();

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
          <div class="prog-head-wrap">
            <div class="prog-top">
              <span class="level-badge lvl-${p.lvl}">${getLevelLabel(p.lvl)}${p.is_new ? " · Новая" : ""}</span>
              <span class="dept-pill ${deptClass(p.dept)}">${dName}</span>
            </div>
            ${cardKicker ? `<p class="prog-kicker">${cardKicker}</p>` : ""}
            <h3 class="prog-title">${cardHeadline}</h3>
          </div>

          <div class="prog-specs">
            <div class="spec-cell"><span>Бюджет</span><b>${kpi.budget}</b></div>
            <div class="spec-cell"><span>Платное</span><b>${kpi.paid}</b></div>
            <div class="spec-cell"><span>Стоимость</span><b>${kpi.cost}</b></div>
            <div class="spec-cell"><span>Срок</span><b>${getShortDuration(p.duration_raw)}</b></div>
          </div>

          <div class="prog-foot">
            <button class="save-mini-btn ${saved ? "is-saved" : ""}" type="button" data-save-id="${p.id}">
              ${saved ? "✓ В плане" : "+ В план"}
            </button>
            <span class="prog-more-cta">Подробнее →</span>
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
    document.querySelectorAll("[data-ege]").forEach((b) => {
      b.classList.remove("is-active");
      b.setAttribute("aria-pressed", "false");
    });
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

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // Разбивает сплошной текст и перечисления с буллитами/точкой с запятой на абзацы и списки
  function formatRichText(raw) {
    const clean = String(raw || "").replace(/\r\n/g, "\n").replace(/([а-яёa-z0-9])\.(?=[А-ЯЁ])/g, "$1. ").replace(/;(?=[А-ЯЁA-Z—–-])/g, ";\n").trim();
    if (!clean) return "";
    const lines = clean.split("\n").map((l) => l.trim()).filter(Boolean);
    const out = [];
    let bullets = [];
    const flushBullets = () => {
      if (!bullets.length) return;
      out.push(`<ul>${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`);
      bullets = [];
    };

    lines.forEach((line) => {
      if (/^[•—–-]\s*/.test(line)) {
        bullets.push(line.replace(/^[•—–-]\s*/, "").replace(/;$/, ""));
        return;
      }
      const colonParts = line.match(/^([^:]{6,90}:)\s*(.+)$/);
      if (colonParts && colonParts[2].includes(";")) {
        flushBullets();
        out.push(`<p>${escapeHtml(colonParts[1])}</p>`);
        colonParts[2].split(";").map((x) => x.trim()).filter(Boolean).forEach((item) => bullets.push(item));
        flushBullets();
        return;
      }
      flushBullets();
      if (line.length > 210) {
        const sentences = line.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z])/).filter(Boolean);
        for (let i = 0; i < sentences.length; i += 2) {
          out.push(`<p>${escapeHtml(sentences.slice(i, i + 2).join(" "))}</p>`);
        }
      } else {
        out.push(`<p>${escapeHtml(line)}</p>`);
      }
    });
    flushBullets();
    return `<div class="drawer-prose">${out.join("")}</div>`;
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
            <button class="seg-btn is-active" type="button" data-adm-tab="budget">Бюджет</button>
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
      const schoolTitle = p.lvl === "spo" ? "Условия приёма (СПО):" : "После школы (ЕГЭ):";
      examsParts.push(`<div><strong>${schoolTitle}</strong><ul style="margin:4px 0 0; padding-left:18px;">${p.admission_school.map((x) => `<li>${x}</li>`).join("")}</ul></div>`);
    }
    if (p.admission_college && p.admission_college.length) {
      examsParts.push(`<div style="margin-top:8px;"><strong>После СПО / колледжа:</strong><ul style="margin:4px 0 0; padding-left:18px;">${p.admission_college.map((x) => `<li>${x}</li>`).join("")}</ul></div>`);
    }
    if (p.admission_raw) {
      examsParts.push(`<div style="margin-top:8px;">${formatRichText(p.admission_raw)}</div>`);
    }

    const hasRoles = p.roles && p.roles.length;
    const hasWorkplaces = p.workplaces && p.workplaces.length;
    const icoRole = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`;
    const icoPlace = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 9h1M14 9h1M9 13h1M14 13h1"/></svg>`;
    const careerHtml = (hasRoles || hasWorkplaces) ? `
      <div class="career-grid">
        ${hasRoles ? `<div class="drawer-block drawer-block-roles" style="margin:0;"><h4 class="drawer-h-ico">${icoRole} Кем работать</h4><div class="tag-cloud">${p.roles.map((r) => `<span class="tag-pill tag-role">${r}</span>`).join("")}</div></div>` : ""}
        ${hasWorkplaces ? `<div class="drawer-block drawer-block-places" style="margin:0;"><h4 class="drawer-h-ico">${icoPlace} Где работать</h4><div class="tag-cloud">${p.workplaces.map((w) => `<span class="tag-pill tag-place">${w}</span>`).join("")}</div></div>` : ""}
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
        <button class="drawer-tab" type="button" data-dtab="dept">Контакты</button>
      </div>

      <div class="drawer-pane" data-dpane="about">
        ${p.desc ? `<div class="drawer-block"><h4>О программе</h4>${formatRichText(p.desc)}</div>` : ""}
        ${renderListBlock("Особенности программы", p.features)}
        ${renderListBlock("Чему научат", p.learn)}
      </div>

      <div class="drawer-pane" data-dpane="entry" hidden>
        ${p.duration_raw ? `<div class="drawer-block"><h4>Формы и сроки обучения</h4>${formatRichText(p.duration_raw)}</div>` : ""}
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
            ${p.practice_prep ? formatRichText(p.practice_prep) : ""}
            ${p.practice_places && p.practice_places.length ? `<ul class="drawer-checklist" style="margin-top:8px;">${p.practice_places.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
          </div>` : ""}
      </div>

      <div class="drawer-pane" data-dpane="dept" hidden>
        ${dept ? `
          <div class="drawer-block drawer-contact-card">
            <div class="drawer-contact-head">
              <div class="drawer-contact-badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </div>
              <div>
                <span class="dept-pill ${deptClass(dept.id)}" style="margin-bottom:5px;">${dept.short || dept.id}</span>
                <h4>${dept.name}</h4>
              </div>
            </div>
            <div class="drawer-contact-grid">
              <div class="drawer-contact-item">
                <span class="dc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
                <div><small>Заведующий кафедрой</small><b>${dept.head}</b></div>
              </div>
              <div class="drawer-contact-item">
                <span class="dc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span>
                <div><small>Адрес и аудитория</small><b>${dept.address}</b></div>
              </div>
              <div class="drawer-contact-item">
                <span class="dc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.97.37 1.91.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.33 1.84.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
                <div><small>Телефон</small><b>${dept.phone}</b></div>
              </div>
              <div class="drawer-contact-item">
                <span class="dc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></span>
                <div><small>Электронная почта</small><b>${dept.email}</b></div>
              </div>
            </div>
            <div class="info-links" style="margin-top:14px;">
              <a href="${dept.url}" target="_blank" rel="noopener">Страница кафедры ↗</a>
              ${dept.vk ? `<a href="${dept.vk}" target="_blank" rel="noopener">ВКонтакте ↗</a>` : ""}
            </div>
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
    if (!block || !calEl) return;
    calEl.innerHTML = `
      ${block.reference_note ? `<p class="cal-note">${block.reference_note}</p>` : ""}
      <div class="cal-timeline">
        ${(block.stages || []).map((s) => `
          <div class="cal-item">
            <div class="cal-date-box">
              <strong class="cal-date-text">${s.dates}</strong>
            </div>
            <div class="cal-rail" aria-hidden="true"><span class="cal-dot"></span></div>
            <div class="cal-event-card">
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
      const levels = [...new Set(deptProgs.map((p) => LVL_SHORT[p.lvl]).filter(Boolean))].join(" · ");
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
    const map = [
      ["castSk", "hero_sk"],
      ["castPhil", "hero_phil"],
      ["castBid", "hero_bid"],
      ["castPed", "hero_ped"],
      ["castHum", "hero_hum"],
      ["imgCoursesIco", "ico_courses"],
      ["imgDocsIco", "ico_docs"],
      ["imgCampusIco", "ico_campus"],
      ["imgTargetIco", "ico_target"],
      ["imgAboutArt", "about_art"]
    ];
    map.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el && STICKERS[key]) el.src = STICKERS[key];
    });
  }

  function setAdmSubtab(sub) {
    document.querySelectorAll("[data-adm-sub]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-adm-sub") === sub));
    document.querySelectorAll("[data-adm-subpane]").forEach((p) => {
      p.hidden = p.getAttribute("data-adm-subpane") !== sub;
    });
  }

  function setView(viewName, admTarget) {
    document.querySelectorAll("[data-view]").forEach((pane) => {
      pane.hidden = pane.getAttribute("data-view") !== viewName;
    });
    if (viewName === "admission" && admTarget) {
      setAdmSubtab(admTarget);
    }
    document.querySelectorAll(".nav-pill[data-view-btn]").forEach((btn) => {
      const sameView = btn.getAttribute("data-view-btn") === viewName;
      const target = btn.getAttribute("data-adm-target");
      const active = viewName === "admission" && target ? (sameView && target === (admTarget || "route")) : sameView;
      btn.classList.toggle("is-active", active);
    });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function init() {
    applyStickers();
    updatePlanBadge();

    document.querySelectorAll("[data-view-btn]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-view-btn"), btn.getAttribute("data-adm-target")));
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
        setAdmSubtab(sub);
        document.querySelectorAll(".nav-pill[data-adm-target]").forEach((nb) => {
          nb.classList.toggle("is-active", nb.getAttribute("data-adm-target") === sub);
        });
      });
    });

    // Populate 5 department buttons right beside search bar
    const deptChips = document.getElementById("deptChips");
    if (deptChips) {
      (DATA.departments || []).forEach((d) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chip-btn chip-${deptClass(d.id)}`;
        btn.setAttribute("data-dept", d.id);
        btn.textContent = d.short || d.name;
        deptChips.appendChild(btn);
      });
      deptChips.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-dept]");
        if (!btn) return;
        state.dept = btn.getAttribute("data-dept");
        deptChips.querySelectorAll("[data-dept]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderPrograms();
      });
    }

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
        const active = state.ege.has(subj);
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
        renderPrograms();
      });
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

  function initHeroMascotTeam(reducedMotion) {
    const stage = document.getElementById("heroCast");
    const bubble = document.getElementById("heroTeamBubble");
    const members = Array.from(document.querySelectorAll(".hero-cast-member"));
    if (!stage || !members.length) return;

    const DEFAULT_BUBBLE = "<strong>Команда СКИБД</strong> · Наведи на героя — расскажем о кафедре";
    const pitches = {
      sk: "ивент-индустрия, продюсирование и туризм",
      bid: "цифровые библиотеки, IT-сервисы и книги",
      ped: "арт-педагогика, тьюторство и методика",
      phil: "теория культуры, искусства и науковедение",
      hum: "фольклор, музеология и охрана наследия",
    };

    members.forEach((btn) => {
      btn.addEventListener("click", () => {
        const dept = btn.getAttribute("data-hero-dept");
        if (dept) applyQuickFilter({ dept });
      });
    });

    const setBubbleFor = (deptId) => {
      if (!bubble) return;
      if (!deptId) {
        bubble.innerHTML = DEFAULT_BUBBLE;
        bubble.classList.remove("is-dept");
        return;
      }
      const d = getDept(deptId);
      const count = (DATA.programs || []).filter((p) => p.dept === deptId).length;
      const short = d ? d.short : deptId.toUpperCase();
      bubble.innerHTML = `<strong>${short} · ${count} прогр.</strong> — ${pitches[deptId] || (d && d.summary) || ""} <span>Открыть →</span>`;
      bubble.classList.add("is-dept");
      if (!reducedMotion && typeof window.gsap !== "undefined") {
        window.gsap.fromTo(bubble, { y: 4, scale: 0.97 }, { y: 0, scale: 1, duration: 0.22, ease: "back.out(1.6)", overwrite: "auto" });
      }
    };

    if (reducedMotion || typeof window.gsap === "undefined") {
      members.forEach((btn) => {
        btn.addEventListener("mouseenter", () => setBubbleFor(btn.getAttribute("data-hero-dept")));
        btn.addEventListener("focus", () => setBubbleFor(btn.getAttribute("data-hero-dept")));
      });
      stage.addEventListener("mouseleave", () => setBubbleFor(null));
      return;
    }

    const gsap = window.gsap;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const activate = (activeBtn) => {
      const activeIdx = members.indexOf(activeBtn);
      setBubbleFor(activeBtn.getAttribute("data-hero-dept"));

      members.forEach((m, idx) => {
        const isSelf = m === activeBtn;
        m.classList.toggle("is-spotlight", isSelf);
        const aura = m.querySelector(".cast-aura");
        if (isSelf) {
          gsap.to(m, { y: -15, x: 0, scale: 1.15, rotation: 0, opacity: 1, zIndex: 14, duration: 0.34, ease: "back.out(2.1)", overwrite: "auto" });
          if (aura) gsap.to(aura, { scale: 1.08, opacity: 1, duration: 0.3, ease: "power2.out", overwrite: "auto" });
        } else {
          // Соседи в команде поворачиваются и слегка отступают в сторону активного героя
          const dir = idx < activeIdx ? -1 : 1;
          const dist = Math.abs(idx - activeIdx);
          gsap.to(m, {
            y: 3,
            x: dir * (dist === 1 ? 7 : 4),
            rotation: -dir * (dist === 1 ? 4.2 : 2.2),
            scale: 0.93,
            opacity: 0.84,
            zIndex: "",
            duration: 0.28,
            ease: "power2.out",
            overwrite: "auto"
          });
          if (aura) gsap.to(aura, { scale: 0.72, opacity: 0, duration: 0.22, overwrite: "auto" });
        }
      });
    };

    const resetAll = () => {
      setBubbleFor(null);
      members.forEach((m) => {
        m.classList.remove("is-spotlight");
        const aura = m.querySelector(".cast-aura");
        gsap.to(m, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, clearProps: "zIndex", duration: 0.36, ease: "power2.out", overwrite: "auto" });
        if (aura) gsap.to(aura, { scale: 0.72, opacity: 0, duration: 0.24, overwrite: "auto" });
      });
    };

    members.forEach((btn) => {
      btn.addEventListener("mouseenter", () => activate(btn));
      btn.addEventListener("focus", () => activate(btn));
      if (canHover) {
        btn.addEventListener("mousemove", (e) => {
          const rect = btn.getBoundingClientRect();
          const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          gsap.to(btn, {
            x: dx * 5,
            y: -15 + dy * 4,
            rotation: dx * 5.5,
            duration: 0.22,
            ease: "power2.out",
            overwrite: "auto"
          });
        });
      }
      btn.addEventListener("blur", () => {
        if (!stage.matches(":hover")) resetAll();
      });
    });

    stage.addEventListener("mouseleave", resetAll);
  }

  function initAnimations() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    initHeroMascotTeam(reduced);
    if (reduced || typeof window.gsap === "undefined") return;
    const gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    // 1. Плавный вход Hero + командное появление хранителей
    const tl = gsap.timeline({ defaults: { ease: "power2.out", clearProps: "opacity,transform" } });
    tl.fromTo(".hero-copy h1", { y: 10, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.35 })
      .fromTo(".hero-faculty-plate", { y: 8, opacity: 0.3 }, { y: 0, opacity: 1, duration: 0.3 }, "-=0.2")
      .fromTo(".hero-cast-member",
        { y: 18, scale: 0.9, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.44, stagger: 0.07, ease: "back.out(1.45)", clearProps: "transform" },
        "-=0.28"
      )
      .fromTo(".hero-card-finder", { y: 12, opacity: 0.3 }, { y: 0, opacity: 1, duration: 0.36 }, "-=0.34");

    // 2. Плавное появление карточек кафедр и блока О факультете при скролле
    if (window.ScrollTrigger) {
      gsap.fromTo(".keeper-card",
        { y: 12, opacity: 0.75 },
        {
          y: 0, opacity: 1, duration: 0.32, stagger: 0.04, ease: "power2.out",
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: ".keepers-grid", start: "top 95%", once: true }
        }
      );
      gsap.fromTo(".about-feature-card, .fan-card",
        { y: 14, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: { trigger: ".about-split", start: "top 94%", once: true }
        }
      );
    }
  }

  function applyQuickFilter({ q, situation, ege, egeList, dept }) {
    if (typeof q === "string") {
      state.search = q.trim();
      const si = document.getElementById("searchInput");
      if (si) si.value = state.search;
    }
    if (situation) {
      state.situation = situation;
      document.querySelectorAll("#situationChips [data-situation]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-situation") === situation);
      });
    }
    if (dept) {
      state.dept = dept;
      document.querySelectorAll("#deptChips [data-dept]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-dept") === dept);
      });
    }
    if (Array.isArray(egeList)) {
      state.ege = new Set(egeList);
      document.querySelectorAll("#egeChips [data-ege]").forEach((b) => {
        const active = state.ege.has(b.getAttribute("data-ege"));
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    } else if (typeof ege === "string") {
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
    const heroDraft = { situation: "all", ege: new Set(), dept: "all", q: "" };
    const deptPillsBox = document.getElementById("heroDeptPills");
    const submitBtn = document.getElementById("heroSubmitBtn");
    const resetBtn = document.getElementById("heroResetBtn");
    const egeCountEl = document.getElementById("heroEgeCount");

    if (deptPillsBox) {
      (DATA.departments || []).forEach((d) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hero-choice-pill";
        btn.setAttribute("data-hero-dept-filter", d.id);
        btn.textContent = d.short || d.name;
        deptPillsBox.appendChild(btn);
      });
    }

    function countDraftMatches() {
      return filterAndScorePrograms({
        situation: heroDraft.situation,
        egeSet: heroDraft.ege,
        dept: heroDraft.dept,
        q: heroDraft.q,
        budgetOnly: false,
        fullTimeOnly: false,
      }).length;
    }

    function syncHeroFinderUi() {
      const count = countDraftMatches();
      if (submitBtn) submitBtn.textContent = `Подобрать программы (${count}) ↗`;
      if (egeCountEl) {
        egeCountEl.hidden = heroDraft.ege.size === 0;
        egeCountEl.textContent = String(heroDraft.ege.size);
      }
      if (resetBtn) {
        resetBtn.hidden = heroDraft.situation === "all" && heroDraft.dept === "all" && heroDraft.ege.size === 0 && !heroDraft.q.trim();
      }
      const qTrim = heroDraft.q.trim().toLowerCase();
      document.querySelectorAll("[data-hero-topic]").forEach((tBtn) => {
        tBtn.classList.toggle("is-active", tBtn.getAttribute("data-hero-topic") === qTrim);
      });
    }

    // Переключение понятных вкладок подбора (Моя траектория | Предметы ЕГЭ | Кафедра и интересы)
    document.querySelectorAll("[data-htab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-htab");
        document.querySelectorAll("[data-htab]").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll("[data-hpane]").forEach((pane) => {
          pane.hidden = pane.getAttribute("data-hpane") !== tab;
        });
      });
    });

    // Выбор траектории
    document.querySelectorAll("[data-hero-traj]").forEach((btn) => {
      btn.addEventListener("click", () => {
        heroDraft.situation = btn.getAttribute("data-hero-traj");
        document.querySelectorAll("[data-hero-traj]").forEach((b) => b.classList.toggle("is-active", b === btn));
        syncHeroFinderUi();
      });
    });

    // Мультивыбор предметов ЕГЭ
    document.querySelectorAll("[data-hero-ege]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const subj = btn.getAttribute("data-hero-ege");
        if (heroDraft.ege.has(subj)) heroDraft.ege.delete(subj);
        else heroDraft.ege.add(subj);
        const active = heroDraft.ege.has(subj);
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
        syncHeroFinderUi();
      });
    });

    // Выбор кафедры
    if (deptPillsBox) {
      deptPillsBox.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-hero-dept-filter]");
        if (!btn) return;
        heroDraft.dept = btn.getAttribute("data-hero-dept-filter");
        deptPillsBox.querySelectorAll("[data-hero-dept-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
        syncHeroFinderUi();
      });
    }

    const searchEl = document.getElementById("heroSearchInput");
    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        heroDraft.q = e.target.value;
        syncHeroFinderUi();
      });
    }

    document.querySelectorAll("[data-hero-topic]").forEach((tBtn) => {
      tBtn.addEventListener("click", () => {
        const topic = tBtn.getAttribute("data-hero-topic");
        heroDraft.q = heroDraft.q.trim().toLowerCase() === topic ? "" : topic;
        if (searchEl) searchEl.value = heroDraft.q;
        syncHeroFinderUi();
      });
    });

    const heroForm = document.getElementById("heroFinderForm");
    if (heroForm) {
      heroForm.addEventListener("submit", (e) => {
        e.preventDefault();
        applyQuickFilter({
          q: heroDraft.q,
          situation: heroDraft.situation,
          dept: heroDraft.dept,
          egeList: Array.from(heroDraft.ege)
        });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        heroDraft.situation = "all";
        heroDraft.dept = "all";
        heroDraft.q = "";
        heroDraft.ege.clear();
        if (searchEl) searchEl.value = "";
        document.querySelectorAll("[data-hero-traj]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-hero-traj") === "all"));
        document.querySelectorAll("[data-hero-dept-filter]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-hero-dept-filter") === "all"));
        document.querySelectorAll("[data-hero-ege]").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        syncHeroFinderUi();
      });
    }

    syncHeroFinderUi();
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

    // About Faculty (Веер цветных карточек как в MILU)
    const aboutLead = document.getElementById("aboutLead");
    if (aboutLead && portal.about) {
      aboutLead.innerHTML = formatRichText(portal.about.history || portal.about.lead || "");
    }
    const aboutPanel = document.getElementById("aboutPanel");
    if (aboutPanel && portal.about) {
      aboutPanel.innerHTML = (portal.about.cards || []).map((c, idx) => `
        <div class="fan-card fan-card-${idx}">
          <h3>${c.title}</h3>
          <p>${c.text}</p>
          ${c.link_url ? `<a class="fan-link" href="${c.link_url}" target="_blank" rel="noopener">${c.link_label}</a>` : ""}
        </div>`).join("");
    }

    // Special conditions with thematic SVG icons (Targeted & OVZ)
    const specIcons = [
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M12 12v4"/><path d="M10 14h4"/></svg>`,
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`
    ];
    const specEl = document.getElementById("specialConditionsPanel");
    if (specEl && portal.special_conditions) {
      specEl.innerHTML = `<div class="spec-stack">${portal.special_conditions.map((s, idx) => `
        <div class="spec-info-card ${idx === 0 ? "spec-pine" : "spec-wine"}">
          <div class="spec-ico">${specIcons[idx] || specIcons[0]}</div>
          <div>
            <span class="level-badge" style="margin-bottom:6px; display:inline-block;">${s.badge}</span>
            <h3>${s.title}</h3>
            <p>${s.text}</p>
            ${renderLinksList(s.links)}
          </div>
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

    // Apply methods (Vertical featured cards alongside documents)
    const applyEl = document.getElementById("applyMethodsPanel");
    if (applyEl && portal.apply_methods) {
      applyEl.innerHTML = `<div class="apply-list">${portal.apply_methods.map((a, idx) => `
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

    // Prepare (3 яркие цветные карточки как в PlayLand / Blastup с иконками)
    const prepIcons = [
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>`
    ];
    const prepEl = document.getElementById("preparePanel");
    if (prepEl && portal.prepare) {
      prepEl.innerHTML = `<div class="playland-grid">${portal.prepare.map((p, idx) => `
        <div class="play-card play-tone-${idx % 3}">
          <div class="play-card-top">
            <span class="play-badge">${p.badge}</span>
            <span class="play-ico">${prepIcons[idx % 3]}</span>
          </div>
          <h3>${p.title}</h3>
          <p>${p.text}</p>
          ${p.link_url ? `<a class="play-link" href="${p.link_url}" target="_blank" rel="noopener"><span>${p.link_label.replace(/\s*↗\s*$/, "")}</span><span class="play-arrow">↗</span></a>` : ""}
        </div>`).join("")}</div>`;
    }

    // Support & Dormitory (Инфографика-список справа от иллюстрации в стиле Bento)
    const supIcons = [
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`
    ];
    const supEl = document.getElementById("supportPanel");
    if (supEl && portal.support) {
      supEl.innerHTML = `<div class="life-infographic-list">${portal.support.map((s, idx) => `
        <div class="life-row-card">
          <div class="life-row-ico life-ico-${idx % 3}">${supIcons[idx % 3]}</div>
          <div class="life-row-body">
            <span class="life-row-badge">${s.badge}</span>
            <h4>${s.title}</h4>
            <p>${s.text}</p>
            ${renderLinksList(s.links)}
          </div>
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
