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
      higher: "Высшее (Магистратура и аспирантура)",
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
            <button class="seg-btn" type="button" data-adm-tab="paid">Платное</button>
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
        <button class="drawer-tab is-active" type="button" data-dtab="about">
          <svg class="dtab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          <span>О программе</span>
        </button>
        <button class="drawer-tab" type="button" data-dtab="entry">
          <svg class="dtab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
          <span>Поступление</span>
        </button>
        <button class="drawer-tab" type="button" data-dtab="career">
          <svg class="dtab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
          <span>Карьера</span>
        </button>
        <button class="drawer-tab" type="button" data-dtab="dept">
          <svg class="dtab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>Контакты</span>
        </button>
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
            <div class="drawer-contact-head drawer-contact-head-clean">
              <div>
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
    const phases = block.phases || [];
    const tagClass = (tag) => {
      if (tag === "Бюджет") return "cal-tag-budget";
      if (tag === "Платное") return "cal-tag-paid";
      return "";
    };
    const summaryCards = (block.summary || []).map((s) => `
      <div class="cal-summary-card">
        <small>${s.label}</small>
        <strong>${s.value}</strong>
      </div>`).join("");
    calEl.innerHTML = `
      <div class="cal-clean-wrap">
        ${summaryCards ? `<div class="cal-summary-strip">${summaryCards}</div>` : ""}
        <div class="cal-clean-meta">
          ${block.reference_note ? `<p class="cal-clean-note">${block.reference_note}</p>` : `<p class="cal-clean-note">${block.source || "Основные этапы приёмной кампании 2026/27"}</p>`}
          <div class="portal-links-row" style="margin-top:0;">
            ${block.pdf_url ? `<a class="portal-link-pill" href="${block.pdf_url}" target="_blank" rel="noopener"><span>${block.pdf_label || "Официальный PDF"}</span><span aria-hidden="true">↗</span></a>` : ""}
            ${block.schedule_url ? `<a class="portal-link-pill" href="${block.schedule_url}" target="_blank" rel="noopener"><span>Расписание испытаний</span><span aria-hidden="true">↗</span></a>` : ""}
          </div>
        </div>
        <div class="cal-clean-table">
          ${phases.map((phase, pIdx) => `
            <section class="cal-clean-group">
              <div class="cal-group-head">
                ${[STICKERS.ico_apply_office, STICKERS.ico_docs, STICKERS.ico_ach_star][pIdx % 3] ? `<img class="cal-group-3d-ico" src="${[STICKERS.ico_apply_office, STICKERS.ico_docs, STICKERS.ico_ach_star][pIdx % 3]}" alt="" />` : ""}
                <h4 class="cal-clean-group-title">${phase.title}</h4>
              </div>
              <div class="cal-clean-rows">
                ${(phase.rows || []).map((row) => {
                  const tCls = tagClass(row.tag);
                  return `
                  <div class="cal-clean-row">
                    <div class="cal-clean-date">${row.date}</div>
                    <div class="cal-clean-info">
                      <div class="cal-clean-row-head">
                        <span class="cal-clean-event">${row.label}</span>
                        ${tCls ? `<span class="cal-row-tag ${tCls}">${row.tag}</span>` : ""}
                      </div>
                      ${row.detail ? `<p class="cal-clean-detail">${row.detail}</p>` : ""}
                    </div>
                  </div>`;
                }).join("")}
              </div>
            </section>`).join("")}
        </div>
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
              О кафедре ↗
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
      ["imgProgramsIco", "ico_programs"],
      ["imgDocsIco", "ico_docs"],
      ["imgCampusIco", "ico_campus"],
      ["imgTargetIco", "ico_target"],
      ["imgAboutArt", "about_art"],
      ["imgCalendarIco", "ico_calendar"],
      ["imgFaqIco", "ico_faq"],
      ["imgContactsIco", "ico_contacts"]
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
    document.body.dataset.activeView = viewName;
    const activePane = document.querySelector(`[data-view="${viewName}"]`);
    if (activePane) {
      activePane.classList.remove("is-entering");
      void activePane.offsetWidth;
      activePane.classList.add("is-entering");
    }
    if (viewName === "overview" && typeof window.__updateSkibdThread === "function") {
      requestAnimationFrame(() => window.__updateSkibdThread());
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function initA11y() {
    const STORAGE_KEY = "skibd_a11y_v1";
    const root = document.documentElement;
    const bar = document.getElementById("a11yBar");
    const toggleBtn = document.getElementById("a11yToggleBtn");
    const mobileMenuA11yBtn = document.getElementById("a11yMobileMenuBtn");
    const imagesBtn = document.getElementById("a11yImagesBtn");
    const exitBtn = document.getElementById("a11yResetExitBtn");

    let cfg = { on: false, size: "normal", theme: "light", spacing: "normal", images: "on" };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") cfg = { ...cfg, ...saved };
    } catch (e) {}

    const syncUi = () => {
      if (cfg.on) {
        root.setAttribute("data-a11y", "on");
        root.setAttribute("data-a11y-size", cfg.size);
        root.setAttribute("data-a11y-theme", cfg.theme);
        root.setAttribute("data-a11y-spacing", cfg.spacing);
        root.setAttribute("data-a11y-images", cfg.images);
      } else {
        root.removeAttribute("data-a11y");
        root.removeAttribute("data-a11y-size");
        root.removeAttribute("data-a11y-theme");
        root.removeAttribute("data-a11y-spacing");
        root.removeAttribute("data-a11y-images");
      }
      if (bar) bar.hidden = !cfg.on;
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-pressed", String(cfg.on));
        toggleBtn.classList.toggle("is-active", cfg.on);
      }
      if (mobileMenuA11yBtn) {
        mobileMenuA11yBtn.setAttribute("aria-pressed", String(cfg.on));
        mobileMenuA11yBtn.classList.toggle("is-active", cfg.on);
      }
      document.querySelectorAll("[data-a11y-size]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-a11y-size") === cfg.size);
      });
      document.querySelectorAll("[data-a11y-theme]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-a11y-theme") === cfg.theme);
      });
      document.querySelectorAll("[data-a11y-spacing]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-a11y-spacing") === cfg.spacing);
      });
      if (imagesBtn) {
        const off = cfg.images === "off";
        imagesBtn.classList.toggle("is-active", off);
        imagesBtn.setAttribute("aria-pressed", String(off));
      }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}
    };

    const toggleA11y = () => {
      cfg.on = !cfg.on;
      syncUi();
    };

    if (toggleBtn) toggleBtn.addEventListener("click", toggleA11y);
    if (mobileMenuA11yBtn) {
      mobileMenuA11yBtn.addEventListener("click", () => {
        toggleA11y();
        const navEl = document.getElementById("mainNavPills");
        const menuBtn = document.getElementById("mobileMenuBtn");
        if (navEl && navEl.classList.contains("is-open")) {
          navEl.classList.remove("is-open");
          if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
    if (exitBtn) {
      exitBtn.addEventListener("click", () => {
        cfg.on = false;
        syncUi();
      });
    }
    document.querySelectorAll("[data-a11y-size]").forEach((b) => {
      b.addEventListener("click", () => { cfg.size = b.getAttribute("data-a11y-size"); syncUi(); });
    });
    document.querySelectorAll("[data-a11y-theme]").forEach((b) => {
      b.addEventListener("click", () => { cfg.theme = b.getAttribute("data-a11y-theme"); syncUi(); });
    });
    document.querySelectorAll("[data-a11y-spacing]").forEach((b) => {
      b.addEventListener("click", () => { cfg.spacing = b.getAttribute("data-a11y-spacing"); syncUi(); });
    });
    if (imagesBtn) {
      imagesBtn.addEventListener("click", () => {
        cfg.images = cfg.images === "off" ? "on" : "off";
        syncUi();
      });
    }

    syncUi();
  }

  function init() {
    initA11y();
    if (window.SKIBD_BRIDGE && typeof window.SKIBD_BRIDGE.init === "function") {
      window.SKIBD_BRIDGE.init();
    }
    if (window.SKIBD_BRIDGE && window.SKIBD_BRIDGE.env === "vk") {
      const vkBackBtn = document.getElementById("vkBackBtn");
      if (vkBackBtn) {
        vkBackBtn.href = window.SKIBD_BRIDGE.vkGroupUrl || "https://vk.ru/club149740492";
        vkBackBtn.hidden = false;
      }
    }
    applyStickers();
    updatePlanBadge();

    document.querySelectorAll('.view-pane:not([data-view="overview"]) > .wrap').forEach((wrap) => {
      if (!wrap.querySelector(".subview-back-home")) {
        const backHomeBtn = document.createElement("button");
        backHomeBtn.type = "button";
        backHomeBtn.className = "subview-back-home";
        backHomeBtn.setAttribute("data-view-btn", "overview");
        backHomeBtn.textContent = "← На главную";
        wrap.insertBefore(backHomeBtn, wrap.firstChild);
      }
    });

    document.querySelectorAll("[data-view-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setView(btn.getAttribute("data-view-btn"), btn.getAttribute("data-adm-target"));
        const navEl = document.getElementById("mainNavPills");
        const menuBtn = document.getElementById("mobileMenuBtn");
        if (navEl && navEl.classList.contains("is-open")) {
          navEl.classList.remove("is-open");
          if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    });

    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const mainNavPills = document.getElementById("mainNavPills");
    if (mobileMenuBtn && mainNavPills) {
      mobileMenuBtn.addEventListener("click", () => {
        const isOpen = mainNavPills.classList.toggle("is-open");
        mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
      });
    }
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
      sk: "менеджер СКД, продюсер мероприятий, специалист по туризму",
      bid: "библиотечный специалист, креативный менеджер, редактор издательского отдела",
      ped: "педагог дополнительного образования, методист, преподаватель вуза",
      phil: "искусствовед, культуролог, антрополог культуры",
      hum: "руководитель этнокультурного центра, музеолог, специалист по этнохудожественному творчеству",
    };

    let activeMobileDept = null;
    const isTouchUi = () => !window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    if (bubble) {
      bubble.addEventListener("click", () => {
        if (activeMobileDept) applyQuickFilter({ dept: activeMobileDept });
      });
    }

    members.forEach((btn) => {
      btn.addEventListener("click", () => {
        const dept = btn.getAttribute("data-hero-dept");
        if (!dept) return;
        // На телефоне первое нажатие анимирует героя и показывает реплику, повторное — открывает кафедру
        if (isTouchUi() && activeMobileDept !== dept) {
          activeMobileDept = dept;
          if (typeof activate === "function") activate(btn);
          else setBubbleFor(dept);
          return;
        }
        applyQuickFilter({ dept });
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
      bubble.innerHTML = `<strong>${short}</strong> · ${pitches[deptId] || (d && d.summary) || ""} <span>Открыть →</span>`;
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
          gsap.to(m, { y: -12, x: 0, scale: 1.09, rotation: 0, opacity: 1, zIndex: 25, duration: 0.34, ease: "power3.out", force3D: true, overwrite: "auto" });
          if (aura) gsap.to(aura, { scale: 1.08, opacity: 1, duration: 0.3, ease: "power2.out", overwrite: "auto" });
        } else {
          const dir = idx < activeIdx ? -1 : 1;
          gsap.to(m, {
            y: 2,
            x: dir * 4,
            rotation: -dir * 2,
            scale: 0.95,
            opacity: 0.88,
            clearProps: "zIndex",
            duration: 0.32,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto"
          });
          if (aura) gsap.to(aura, { scale: 0.72, opacity: 0, duration: 0.24, overwrite: "auto" });
        }
      });
    };

    const resetAll = () => {
      activeMobileDept = null;
      setBubbleFor(null);
      members.forEach((m) => {
        m.classList.remove("is-spotlight");
        const aura = m.querySelector(".cast-aura");
        gsap.to(m, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, clearProps: "zIndex", duration: 0.36, ease: "power3.out", force3D: true, overwrite: "auto" });
        if (aura) gsap.to(aura, { scale: 0.72, opacity: 0, duration: 0.24, overwrite: "auto" });
      });
    };

    members.forEach((btn) => {
      if (canHover) {
        btn.addEventListener("mouseenter", () => activate(btn));
      }
      btn.addEventListener("focus", () => activate(btn));
      btn.addEventListener("blur", () => {
        if (!stage.matches(":hover")) resetAll();
      });
    });

    stage.addEventListener("mouseleave", resetAll);
  }

  function initSeamlessExperience(reduced) {
    document.body.dataset.activeView = "overview";
    document.body.dataset.scrollZone = "hero";

    // 1. Анимация счётчиков в стеклянной плашке метрик (5, 4, 20)
    if (!reduced) {
      document.querySelectorAll(".metrics b").forEach((el) => {
        const target = parseInt(el.textContent.trim(), 10);
        if (!Number.isFinite(target) || target <= 0) return;
        const start = performance.now();
        const dur = 900;
        const tick = (now) => {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.max(1, Math.round(target * eased)));
          if (p < 1) requestAnimationFrame(tick);
          else el.textContent = String(target);
        };
        requestAnimationFrame(tick);
      });
    }

    // 2. Сплошная SVG-нить маршрута, которая плавно дорисовывается при скролле
    const overview = document.querySelector('[data-view="overview"]');
    const svg = document.getElementById("scrollThreadSvg");
    const track = document.getElementById("scrollThreadTrack");
    const path = document.getElementById("scrollThreadPath");
    const dot = document.getElementById("scrollThreadDot");
    let pathLen = 0;

    const buildThreadPath = () => {
      if (!overview || overview.hidden || !svg || !path || !track) return;
      const w = overview.offsetWidth || window.innerWidth;
      const h = overview.scrollHeight || 1900;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      const metricsEl = overview.querySelector(".metrics");
      const aboutEl = document.getElementById("aboutFacultyAnchor");
      const keepEl = document.getElementById("keepersAnchor");
      const startDot = document.getElementById("scrollThreadStartDot");
      const endDot = document.getElementById("scrollThreadEndDot");

      const cx = w * 0.5;
      // Начинаем ровно из нижней середины плашки метрик (не залезая на рамку Hero)
      const yStart = metricsEl ? (metricsEl.offsetTop + metricsEl.offsetHeight) : 640;
      // Проходим через центральный межколоночный коридор блока «О факультете»
      const yAboutMid = aboutEl ? (aboutEl.offsetTop + aboutEl.offsetHeight * 0.52) : (yStart + 260);
      // Плавно проходим в воздушном промежутке между «О факультете» и заголовком «Кафедры»
      const yKeepGap = keepEl ? (keepEl.offsetTop + 14) : (yAboutMid + 260);
      // Доводим нить ровно до самого подвала (до нижнего края overview -> вход в футер)
      const yEnd = h - 4;

      const swingLeft  = w > 960 ? (w * 0.28) : (w * 0.22);
      const swingRight = w > 960 ? (w * 0.72) : (w * 0.78);
      const yMid1 = yStart + (yAboutMid - yStart) * 0.55;
      const yMid2 = yAboutMid + (yKeepGap - yAboutMid) * 0.52;
      const yMid3 = yKeepGap + (yEnd - yKeepGap) * 0.52;

      const d = [
        `M ${cx.toFixed(1)} ${(yStart - 6).toFixed(1)}`,
        `C ${cx.toFixed(1)} ${yMid1.toFixed(1)}, ${swingLeft.toFixed(1)} ${(yAboutMid - 140).toFixed(1)}, ${swingLeft.toFixed(1)} ${yAboutMid.toFixed(1)}`,
        `C ${swingLeft.toFixed(1)} ${(yAboutMid + 160).toFixed(1)}, ${swingRight.toFixed(1)} ${(yMid2 - 20).toFixed(1)}, ${swingRight.toFixed(1)} ${(yKeepGap + 40).toFixed(1)}`,
        `C ${swingRight.toFixed(1)} ${(yMid3 + 60).toFixed(1)}, ${cx.toFixed(1)} ${(yEnd - 150).toFixed(1)}, ${cx.toFixed(1)} ${(yEnd + 10).toFixed(1)}`
      ].join(" ");

      track.setAttribute("d", d);
      path.setAttribute("d", d);
      if (startDot) {
        startDot.setAttribute("cx", cx.toFixed(1));
        startDot.setAttribute("cy", yStart.toFixed(1));
        startDot.setAttribute("opacity", "1");
      }
      if (endDot) {
        endDot.setAttribute("cx", cx.toFixed(1));
        endDot.setAttribute("cy", yEnd.toFixed(1));
        endDot.setAttribute("opacity", "1");
      }
      try {
        pathLen = path.getTotalLength();
        path.style.strokeDasharray = `${pathLen}`;
        updateScrollProgress();
      } catch (_) {}
    };

    const updateScrollProgress = () => {
      if (!overview || overview.hidden) return;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const docMax = Math.max(1, overview.scrollHeight - window.innerHeight * 0.65);
      const progress = Math.max(0.06, Math.min(1, (scrollY + window.innerHeight * 0.25) / docMax));

      if (path && pathLen > 0) {
        const drawn = reduced ? pathLen : pathLen * progress;
        path.style.strokeDashoffset = String(Math.max(0, pathLen - drawn));
        if (dot) {
          try {
            const pt = path.getPointAtLength(drawn);
            dot.setAttribute("cx", pt.x.toFixed(1));
            dot.setAttribute("cy", pt.y.toFixed(1));
            dot.setAttribute("opacity", progress > 0.08 ? "1" : "0");
          } catch (_) {}
        }
      }

      // 3. Смена палитры фона в зависимости от текущей зоны экрана
      const aboutEl = document.getElementById("aboutFacultyAnchor");
      const keepEl = document.getElementById("keepersAnchor");
      const midY = scrollY + window.innerHeight * 0.42;
      if (keepEl && midY >= keepEl.offsetTop) {
        document.body.dataset.scrollZone = "keepers";
      } else if (aboutEl && midY >= aboutEl.offsetTop - 40) {
        document.body.dataset.scrollZone = "about";
      } else {
        document.body.dataset.scrollZone = "hero";
      }
    };

    window.__updateSkibdThread = buildThreadPath;
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          updateScrollProgress();
          ticking = false;
        });
      }
    }, { passive: true });
    window.addEventListener("resize", () => requestAnimationFrame(buildThreadPath), { passive: true });
    setTimeout(buildThreadPath, 160);

    // 4. Лёгкий 3D-наклон для объёмных 3D-иллюстраций при наведении на десктопе
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!reduced && canHover) {
      document.querySelectorAll(".glass-3d-img").forEach((img) => {
        img.addEventListener("mousemove", (e) => {
          const r = img.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          const dy = ((e.clientY - r.top) / r.height - 0.5) * 2;
          img.style.transform = `perspective(700px) rotateY(${(dx * 8).toFixed(1)}deg) rotateX(${(-dy * 8).toFixed(1)}deg) translateY(-6px) scale(1.03)`;
        });
        img.addEventListener("mouseleave", () => {
          img.style.transform = "";
        });
      });
    }
  }

  function initAnimations() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    initHeroMascotTeam(reduced);
    initSeamlessExperience(reduced);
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
      if (submitBtn) submitBtn.textContent = "Подобрать программы ↗";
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
        // Сбрасываем скрытые фильтры других вкладок, чтобы переключение способа поиска не давало 0 результатов
        heroDraft.situation = "all";
        heroDraft.dept = "all";
        heroDraft.q = "";
        heroDraft.ege.clear();
        const searchInputEl = document.getElementById("heroSearchInput");
        if (searchInputEl) searchInputEl.value = "";
        document.querySelectorAll("[data-hero-traj]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-hero-traj") === "all"));
        document.querySelectorAll("[data-hero-dept-filter]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-hero-dept-filter") === "all"));
        document.querySelectorAll("[data-hero-ege]").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        syncHeroFinderUi();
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

  function renderLinksList(links, onDark = false) {
    if (!links || !links.length) return "";
    const cls = onDark ? "portal-link-pill portal-link-on-dark" : "portal-link-pill";
    return `<div class="portal-links-row">${links.map((l) => {
      const cleanLabel = String(l.label || "").replace(/\s*↗\s*$/, "");
      return `<a class="${cls}" href="${l.url}" target="_blank" rel="noopener"><span>${cleanLabel}</span><span aria-hidden="true">↗</span></a>`;
    }).join("")}</div>`;
  }

  function renderFactsList(facts) {
    if (!facts || !facts.length) return "";
    return `<ul class="portal-facts-list">${facts.map((item) => `<li>${item}</li>`).join("")}</ul>`;
  }

  function renderRoute(key) {
    const portal = DATA.portal || {};
    const route = (portal.routes || {})[key];
    const el = document.getElementById("routePanel");
    const noteEl = document.getElementById("routeNoteCard");
    if (!route || !el) return;

    if (noteEl) {
      const lines = route.note_lines || (route.note ? [route.note] : []);
      noteEl.innerHTML = `
        <div class="route-note-clean">
          <h4>${route.note_title || "Важно знать"}</h4>
          <ul>${lines.map((line) => `<li>${line}</li>`).join("")}</ul>
        </div>`;
    }

    const steps = route.steps || [];
    el.innerHTML = `
      <ol class="route-steps-clean" aria-label="Шаги поступления">
        ${steps.map((st, idx) => {
          const title = typeof st === "string" ? ("Шаг " + (idx + 1)) : st.title;
          const text = typeof st === "string" ? st : st.text;
          return `
          <li class="route-step-row">
            <span class="route-step-dot" aria-hidden="true">${idx + 1}</span>
            <div class="route-step-content">
              <h4>${title}</h4>
              <p>${text}</p>
            </div>
          </li>`;
        }).join("")}
      </ol>`;
  }

  function renderDocTab(idx) {
    const portal = DATA.portal || {};
    const docsEl = document.getElementById("documentsPanel");
    const d = (portal.documents || [])[idx];
    if (!docsEl || !d) return;

    const structuredDocs = [
      {
        items: [
          "Заявление о приёме и согласия на обработку данных",
          "Паспорт (документ, удостоверяющий личность и гражданство)",
          "Аттестат об образовании (оригинал или копия)",
          "СНИЛС (при наличии)",
          "6 фотографий 3×4 см",
          "Подтверждающие документы при смене фамилии или наличии индивидуальных достижений"
        ],
        note: "Несовершеннолетний абитуриент подаёт документы в присутствии родителя или законного представителя."
      },
      {
        items: [
          "Заявление о приёме по выбранному основанию обучения",
          "Паспорт (документ, удостоверяющий личность и гражданство)",
          "Аттестат или диплом об образовании",
          "СНИЛС (при наличии)",
          "6 фотографий 3×4 см (при подаче через Госуслуги фото на старте не требуются)",
          "Документы об индивидуальных достижениях и особых правах (при наличии)"
        ],
        note: ""
      },
      {
        items: [
          "Отдельное заявление о приёме в магистратуру",
          "Паспорт (документ, удостоверяющий личность и гражданство)",
          "Диплом о высшем образовании с приложением",
          "СНИЛС (при наличии)",
          "6 фотографий 3×4 см",
          "Документы об индивидуальных достижениях (по ситуации)"
        ],
        note: "Для программы «Педагогика высшей школы» в официальном перечне дополнительно указана медицинская справка 086/у."
      },
      {
        items: [
          "Отдельное заявление и согласия на поступление в аспирантуру",
          "Паспорт (документ, удостоверяющий личность и гражданство)",
          "Диплом специалиста или магистра с приложением",
          "СНИЛС (при наличии)",
          "6 фотографий 3×4 см",
          "Документы о научных достижениях и портфолио (по ситуации)"
        ],
        note: ""
      }
    ];

    const docThemes = ["doc-theme-spo", "doc-theme-bak", "doc-theme-mag", "doc-theme-asp"];
    const themeCls = docThemes[idx] || "doc-theme-bak";
    const spec = structuredDocs[idx];
    const listHtml = spec
      ? `<ul class="doc-checklist ${themeCls}">${spec.items.map((item) => `<li><span class="doc-check-ico" aria-hidden="true">✓</span><span>${item}</span></li>`).join("")}</ul>
         ${spec.note ? `<div class="doc-note-callout">${spec.note}</div>` : ""}`
      : `<p class="doc-fallback-text">${d.text}</p>`;

    docsEl.innerHTML = `
      ${listHtml}
      <div class="portal-links-row" style="margin-top:16px;">
        ${d.link_url ? `<a class="portal-link-pill portal-link-primary" href="${d.link_url}" target="_blank" rel="noopener"><span>${String(d.link_label || "").replace(/\s*↗\s*$/, "")}</span><span aria-hidden="true">↗</span></a>` : ""}
        <a class="portal-link-pill" href="https://bgiik.ru/103" target="_blank" rel="noopener"><span>Официальные документы БГИИК</span><span aria-hidden="true">↗</span></a>
      </div>`;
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

    // Additional admission conditions (3 clean light cards, 1 heading each, zero redundant badges)
    const specEl = document.getElementById("specialConditionsPanel");
    if (specEl && portal.special_conditions) {
      const specArts = [STICKERS.ico_cond_target, STICKERS.ico_cond_loan, STICKERS.ico_cond_care];
      specEl.innerHTML = `<div class="adm-extra-grid">${portal.special_conditions.map((s, idx) => `
        <article class="adm-light-card">
          <div class="adm-card-head">
            ${specArts[idx] ? `<img class="adm-card-3d-ico" src="${specArts[idx]}" alt="" />` : ""}
            <h4>${s.title}</h4>
          </div>
          <p>${s.text}</p>
          ${renderFactsList(s.facts)}
          ${renderLinksList(s.links)}
        </article>`).join("")}</div>`;
    }

    // Documents (Tabbed single open column)
    renderDocTab(0);
    document.querySelectorAll("[data-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-doc"));
        document.querySelectorAll("[data-doc]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderDocTab(idx);
      });
    });

    // Apply methods (3 clean equal cards, zero numbers 01/02/03, zero nested frames)
    const applyEl = document.getElementById("applyMethodsPanel");
    if (applyEl && portal.apply_methods) {
      const applyArts = [STICKERS.ico_apply_online, STICKERS.ico_apply_office, STICKERS.ico_apply_mail];
      applyEl.innerHTML = `<div class="apply-clean-list">${portal.apply_methods.map((a, idx) => `
        <article class="apply-clean-card">
          <div class="adm-card-head">
            ${applyArts[idx] ? `<img class="adm-card-3d-ico" src="${applyArts[idx]}" alt="" />` : ""}
            <h4>${a.title}</h4>
          </div>
          <p>${a.text}</p>
          ${a.meta ? `<p class="apply-clean-meta">${a.meta}</p>` : ""}
          ${a.link_url ? `<div class="portal-links-row" style="margin-top:12px;"><a class="portal-link-pill" href="${a.link_url}" target="_blank" rel="noopener"><span>${String(a.link_label || "").replace(/\s*↗\s*$/, "")}</span><span aria-hidden="true">↗</span></a></div>` : ""}
        </article>`).join("")}</div>`;
    }

    // Achievements (2 clean light balanced cards, zero choking dark fill)
    const achEl = document.getElementById("achievementsPanel");
    if (achEl && portal.achievements) {
      const achArts = [STICKERS.ico_ach_trophy, STICKERS.ico_ach_star];
      achEl.innerHTML = `<div class="ach-clean-grid">${portal.achievements.map((a, idx) => `
        <article class="adm-light-card">
          <div class="adm-card-head">
            ${achArts[idx] ? `<img class="adm-card-3d-ico" src="${achArts[idx]}" alt="" />` : ""}
            <h4>${a.title}</h4>
          </div>
          <p>${a.text}</p>
          ${renderFactsList(a.facts)}
          ${renderLinksList(a.links)}
        </article>`).join("")}</div>`;
    }

    // Prepare (3 последовательные карточки с единой сквозной волнистой линией-петлёй по референсу)
    const prepEl = document.getElementById("preparePanel");
    if (prepEl && portal.prepare) {
      const prepArts = [STICKERS.ico_calendar, STICKERS.step_art_2, STICKERS.step_art_5];
      const prepTones = ["prep-ribbon-coral", "prep-ribbon-rose", "prep-ribbon-amber"];
      const comms = portal.communities || [];
      prepEl.innerHTML = `
        <div class="prep-ribbon-stage">
          <svg class="prep-ribbon-svg" viewBox="0 0 1200 110" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-20,60 C130,30 240,94 360,82 C412,76 436,36 406,20 C378,6 352,38 374,74 C406,108 530,90 650,66 C790,38 930,38 1080,66 C1140,76 1185,84 1220,86" fill="none" stroke="rgba(196, 68, 86, 0.24)" stroke-width="9" stroke-linecap="round" />
          </svg>
          <div class="prep-grid-unified prep-ribbon-grid">${portal.prepare.map((p, idx) => `
            <article class="prep-ribbon-card ${prepTones[idx % prepTones.length]}">
              <div class="prep-ribbon-top">
                <div class="prep-icon-tile">
                  ${prepArts[idx % prepArts.length] ? `<img src="${prepArts[idx % prepArts.length]}" alt="" />` : ""}
                </div>
                <h3>${p.title}</h3>
              </div>
              <div class="prep-ribbon-body">
                <p class="prep-card-lead">${p.text}</p>
                ${p.schedule && p.schedule.length ? `
                  <div class="prep-schedule-list">
                    ${p.schedule.map((ev) => `
                      <div class="prep-schedule-row ${ev.status === "upcoming" ? "is-upcoming" : "is-past"}">
                        <span class="prep-sched-date">${ev.date}</span>
                        <span class="prep-sched-status">${ev.label}</span>
                      </div>`).join("")}
                  </div>` : ""}
                ${renderFactsList(p.facts)}
              </div>
              <div class="prep-ribbon-foot">
                ${p.link_url ? `
                  <a class="portal-link-pill prep-ribbon-link" href="${p.link_url}" target="_blank" rel="noopener">
                    <span>${String(p.link_label || "").replace(/\s*↗\s*$/, "")}</span>
                    <span aria-hidden="true">↗</span>
                  </a>` : ""}
              </div>
            </article>`).join("")}</div>
        </div>
        ${comms.length ? `
          <div class="prep-community-bar">
            <div class="prep-community-copy">
              <strong>Официальные сообщества абитуриентов</strong>
              <span>Анонсы Дней открытых дверей, открытые эфиры и ответы на вопросы</span>
            </div>
            <div class="portal-links-row">
              ${comms.map((c) => `<a class="portal-link-pill" href="${c.url}" target="_blank" rel="noopener"><span>${c.label}</span><span aria-hidden="true">↗</span></a>`).join("")}
            </div>
          </div>` : ""}`;
    }

    // Living & Student Opportunities (3-col grid on Home)
    const supEl = document.getElementById("supportPanel");
    if (supEl && portal.support) {
      const supArts = [STICKERS.ico_dorm || STICKERS.ico_campus, STICKERS.step_art_4, STICKERS.ico_target];
      supEl.innerHTML = `<div class="home-life-grid">${portal.support.map((s, idx) => `
        <article class="home-life-card">
          <div class="home-life-card-head">
            <h3>${s.title}</h3>
            ${supArts[idx % supArts.length] ? `<img class="block-3d-art block-3d-sm" src="${supArts[idx % supArts.length]}" alt="" />` : ""}
          </div>
          <p class="home-life-lead">${s.text}</p>
          ${renderFactsList(s.facts)}
          <div class="home-life-foot">
            ${renderLinksList(s.links)}
          </div>
        </article>`).join("")}</div>`;
    }

    // Contacts (Separate clean 2-col view)
    const contEl = document.getElementById("contactsPanel");
    if (contEl && portal.contacts) {
      const adm = portal.contacts.admissions || {};
      const fac = portal.contacts.faculty || {};
      contEl.innerHTML = `
        <div class="contacts-grid">
          <div class="contact-card-light contact-bento-burgundy">
            <div class="contact-bento-top contact-bento-head-inline">
              <h3>${adm.title || "Приёмная комиссия"}</h3>
              ${STICKERS.ico_contacts ? `<img class="block-3d-art block-3d-sm" src="${STICKERS.ico_contacts}" alt="" />` : ""}
            </div>
            <p class="contact-line"><strong>Адрес:</strong> ${adm.address || ""}</p>
            <p class="contact-line"><strong>Телефоны:</strong> ${(adm.phones || []).join(", ")}</p>
            <p class="contact-line"><strong>Email:</strong> ${adm.email || ""}</p>
            ${adm.url ? `<div class="portal-links-row" style="margin-top:16px;"><a class="portal-link-pill portal-link-on-dark" href="${adm.url}" target="_blank" rel="noopener"><span>Официальные сведения о поступлении</span><span aria-hidden="true">↗</span></a></div>` : ""}
          </div>
          <div class="contact-card-faculty contact-bento-blush">
            <div class="contact-bento-top contact-bento-head-inline">
              <h3>${fac.title || "Деканат факультета СКИБД"}</h3>
              ${STICKERS.about_art ? `<img class="block-3d-art" src="${STICKERS.about_art}" alt="СКИБД" />` : ""}
            </div>
            <p class="contact-line"><strong>Декан:</strong> ${fac.dean || ""}</p>
            <p class="contact-line"><strong>Адрес:</strong> ${fac.address || ""}</p>
            <p class="contact-line"><strong>Телефон:</strong> ${fac.phone || ""} · <strong>Email:</strong> ${fac.email || ""}</p>
            <div class="portal-links-row" style="margin-top:16px;">
              ${fac.vk ? `<a class="portal-link-pill" href="${fac.vk}" target="_blank" rel="noopener"><span>Факультет ВКонтакте</span><span aria-hidden="true">↗</span></a>` : ""}
              ${fac.max ? `<a class="portal-link-pill" href="${fac.max}" target="_blank" rel="noopener"><span>Канал в MAX</span><span aria-hidden="true">↗</span></a>` : ""}
            </div>
          </div>
        </div>`;
    }
  }

  function initScrollTop() {
    const btn = document.getElementById("scrollTopBtn");
    if (!btn) return;
    let activeScroller = null;
    const getScrollY = (target) => {
      let y = Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        (document.documentElement && document.documentElement.scrollTop) || 0,
        (document.body && document.body.scrollTop) || 0
      );
      if (target && target !== document && target !== window && typeof target.scrollTop === "number") {
        if (target.scrollTop > y) {
          y = target.scrollTop;
          activeScroller = target;
        }
      }
      return y;
    };
    const toggle = (e) => {
      const y = getScrollY(e && e.target);
      btn.hidden = y < 160;
    };
    window.addEventListener("scroll", toggle, { passive: true });
    document.addEventListener("scroll", toggle, { passive: true, capture: true });
    toggle();
    btn.addEventListener("click", () => {
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { window.scrollTo(0, 0); }
      if (document.documentElement) {
        try { document.documentElement.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { document.documentElement.scrollTop = 0; }
      }
      if (document.body) {
        try { document.body.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { document.body.scrollTop = 0; }
      }
      if (activeScroller && typeof activeScroller.scrollTo === "function") {
        try { activeScroller.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { activeScroller.scrollTop = 0; }
      }
    });
  }

  function initHeroFinderStableHeight() {
    const bodyEl = document.querySelector(".hero-finder-body");
    if (!bodyEl) return;
    const panes = Array.from(bodyEl.querySelectorAll(".hero-tab-pane"));
    const sync = () => {
      bodyEl.style.minHeight = "";
      let maxH = 0;
      panes.forEach((p) => {
        const wasHidden = p.hidden;
        if (wasHidden) {
          p.style.visibility = "hidden";
          p.style.position = "absolute";
          p.style.width = bodyEl.clientWidth + "px";
          p.hidden = false;
        }
        maxH = Math.max(maxH, p.offsetHeight);
        if (wasHidden) {
          p.hidden = true;
          p.style.visibility = "";
          p.style.position = "";
          p.style.width = "";
        }
      });
      if (maxH > 0) bodyEl.style.minHeight = Math.ceil(maxH + 14) + "px";
    };
    requestAnimationFrame(sync);
    setTimeout(sync, 250);
    window.addEventListener("resize", sync, { passive: true });
  }

  function initMetricsCountUp() {
    const metricsEl = document.querySelector(".metrics");
    if (!metricsEl) return;
    const nums = Array.from(metricsEl.querySelectorAll("b")).map((el) => ({
      el,
      target: parseInt(el.textContent.trim(), 10) || 0,
    })).filter((x) => x.target > 0);
    if (!nums.length) return;

    let running = false;
    let hasPlayedOnce = false;
    const runRoll = () => {
      if (running) return;
      running = true;
      hasPlayedOnce = true;
      const duration = 900;
      const start = performance.now();
      nums.forEach(({ el }) => el.classList.add("is-rolling"));
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        nums.forEach(({ el, target }) => {
          const val = Math.max(0, Math.round(target * eased));
          el.textContent = String(t >= 1 ? target : val);
        });
        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          nums.forEach(({ el }) => el.classList.remove("is-rolling"));
          running = false;
        }
      };
      requestAnimationFrame(tick);
    };

    if ("IntersectionObserver" in window) {
      let wasOut = true;
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && wasOut) {
            wasOut = false;
            runRoll();
          } else if (!entry.isIntersecting) {
            wasOut = true;
          }
        });
      }, { threshold: 0.45 });
      io.observe(metricsEl);
    } else if (!hasPlayedOnce) {
      runRoll();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    init();
    initScrollTop();
    initHeroFinderStableHeight();
    initMetricsCountUp();
  });
})();
