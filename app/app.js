(function () {
  var LEVEL_LABEL = { spo: "СПО", bak: "Бакалавриат", mag: "Магистратура", asp: "Аспирантура" };
  var KIND_LABEL = { spo: "Специальность", bak: "Направление подготовки", mag: "Направление подготовки", asp: "Научная специальность" };

  var SITUATION_CONFIG = {
    nine: {
      level: "spo", cal: "spo", openEge: false,
      note: "Показаны 2 программы СПО после 9 класса: 51.02.03 (конкурс аттестатов) и 51.02.01 (творческое испытание).",
      intro: "Поступление на программы СПО после 9 класса. Медосмотр при поступлении в БГИИК не требуется (по Правилам приёма СПО).",
      steps: [
        { t: "Выбери специальность СПО", d: "Сравни 51.02.03 БИД (2 г. 10 мес., без экзаменов) и 51.02.01 Этнохудожественное творчество (3 г. 10 мес., прослушивание и собеседование)." },
        { t: "Проверь места и средний балл", d: "На 2027/28 запланировано 7 бюджетных и 30 платных мест. В 2026 г. средний балл аттестата был 4,65 (БИД) и 3,55 (НХТ)." },
        { t: "Сверь календарь СПО", d: "Приём с 20 июня: до 10 августа на творческие специальности, до 15 августа по конкурсу аттестатов." },
        { t: "Подготовь пакет документов", d: "Паспорт, аттестат, СНИЛС, 6 фото 3×4 см (до 18 лет — обязательно присутствие родителя или законного представителя)." },
        { t: "Подай заявление и согласие", d: "Через Госуслуги, лично или почтой. При равенстве аттестата учитываются индивидуальные достижения (7 категорий)." }
      ]
    },
    eleven: {
      level: "bak", cal: "bak", openEge: true,
      note: "Показаны программы бакалавриата. Отметь свои предметы ЕГЭ ниже, чтобы сразу отфильтровать подходящие направления.",
      intro: "Поступление в бакалавриат после 11 класса по результатам ЕГЭ (для 44.03.01 и 51.03.02 также предусмотрено профессиональное испытание в вузе).",
      steps: [
        { t: "Подбери программы по ЕГЭ", d: "Используй подборщик выше: отметь предметы ЕГЭ и проверь минимальные баллы." },
        { t: "Уточни наличие ДВИ", d: "На 44.03.01 «Педагог доп. образования» и 51.03.02 «НХК» кроме ЕГЭ нужно сдать профессиональное испытание в БГИИК." },
        { t: "Проверь сроки подачи", d: "С 20 июня: до 10 июля (если есть испытания в вузе) и до 25 июля (только по результатам ЕГЭ)." },
        { t: "Сверь проходные и места", d: "Сравни бюджетные и платные места в карточке и добавь 2–4 варианта в «Мой план»." },
        { t: "Подай заявление и согласие", d: "Через Госуслуги («Поступление в вуз онлайн»), лично или почтой; согласие на зачисление — по этапам в августе." }
      ]
    },
    college: {
      level: "bak", cal: "bak", openEge: false,
      note: "Показаны программы бакалавриата. Внутри карточек во вкладке «Экзамены» смотри блок «После СПО / 2-е высшее».",
      intro: "Поступление в бакалавриат на базе диплома СПО или на второе высшее. Право сдавать внутренние испытания БГИИК вместо ЕГЭ проверяется по правилам приёма.",
      steps: [
        { t: "Выбери направление бакалавриата", d: "Оцени очную и заочную формы — на СКИБД есть заочные бюджетные и платные места по большинству профилей." },
        { t: "Проверь формат экзаменов", d: "В формах кафедр СКДиТ, ОГД и ПМПО указаны внутренние испытания БГИИК (МХК, русский язык, культура и общество, география и др.)." },
        { t: "Не пропусти дедлайн 10 июля", d: "Поступающие по внутренним испытаниям БГИИК подают документы раньше — до 10 июля; экзамены идут 10–25 июля." },
        { t: "Подготовь диплом СПО", d: "Паспорт, диплом СПО с приложением, СНИЛС, 6 фото 3×4 см, подтверждения достижений." },
        { t: "Подай заявление и отследи списки", d: "Конкурсные списки публикуются 27 июля; зачисление на бюджет в августе, на платное — после договора и оплаты." }
      ]
    },
    higher: {
      level: "mag", cal: "mag", openEge: false,
      note: "Показаны программы магистратуры (переключатель выше позволяет открыть и аспирантуру).",
      intro: "Продолжение образования после бакалавриата/специалитета (магистратура) или магистратуры/специалитета (аспирантура).",
      steps: [
        { t: "Выбери ступень: магистратура или аспирантура", d: "На факультете 5 магистерских программ (4 направления) и 4 позиции в аспирантуре (3 научные специальности)." },
        { t: "Уточни профильное испытание", d: "В магистратуру — собеседование или экзамен по направлению; в аспирантуру — спец. дисциплина и иностранный язык устно (мин. 45)." },
        { t: "Собери индивидуальные достижения", d: "В аспирантуре публикации, гранты, диплом с отличием дают до 10 баллов (и до 5 при целевом приёме)." },
        { t: "Успей в сроки кампании", d: "По ориентиру 2026/27 для магистратуры приём до 18 августа, испытания 19–22 августа; сроки аспирантуры на bgiik.ru/112." },
        { t: "Подай документы и согласие", d: "Для «Педагогики высшей школы» в перечне также указана справка 086/у." }
      ]
    }
  };

  var STATE = {
    situation: null,
    sphere: "all",
    level: "all",
    dept: "all",
    form: "all",
    q: "",
    favOnly: false,
    egeIds: null,
    calLevel: "spo",
    routeId: "nine",
    faqCat: "all",
    costType: "rf",
    fav: [],
    chk: {}
  };

  try { STATE.fav = JSON.parse(localStorage.getItem("skibd_nav_fav") || "[]"); } catch (e) {}
  try { STATE.chk = JSON.parse(localStorage.getItem("skibd_nav_chk") || "{}"); } catch (e) {}

  var DATA = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function money(v) {
    return v == null ? "—" : new Intl.NumberFormat("ru-RU").format(v) + " ₽";
  }
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("on"); }, 2000);
  }
  function saveFav() {
    try { localStorage.setItem("skibd_nav_fav", JSON.stringify(STATE.fav)); } catch (e) {}
  }
  function saveChk() {
    try { localStorage.setItem("skibd_nav_chk", JSON.stringify(STATE.chk)); } catch (e) {}
  }

  function getDept(id) {
    return DATA.departments.find(function (d) { return d.id === id; }) || {};
  }
  function getAdm(id) {
    return (DATA.admissions.programs && DATA.admissions.programs[id]) || {};
  }

  function hasForm(adm, mode) {
    var pl = adm.places_2027;
    if (!pl) return false;
    if (mode === "full") return (pl.budget_full || 0) + (pl.paid_full || 0) > 0;
    if (mode === "part") return (pl.budget_part || 0) + (pl.paid_part || 0) > 0;
    return false;
  }

  function placesSummary(adm) {
    var pl = adm.places_2027;
    if (!pl) return "Уточняется";
    var b = (pl.budget_full || 0) + (pl.budget_part || 0);
    var p = (pl.paid_full || 0) + (pl.paid_part || 0);
    return "Бюджет: " + b + " · Платно: " + p;
  }

  function formsSummary(adm) {
    var out = [];
    if (hasForm(adm, "full")) out.push("Очная");
    if (hasForm(adm, "part")) out.push("Заочная");
    return out.length ? out.join(" / ") : "Уточняется";
  }

  function lastPassSummary(adm) {
    var hist = adm.passing_history || [];
    if (!hist.length) return "Нет данных";
    var last = hist[hist.length - 1];
    if (last.att && last.vi) return "ВИ " + last.vi + " / атт. " + last.att + " (" + last.year + ")";
    if (last.att) return "Атт. " + last.att + " (" + last.year + ")";
    return last.score + " б. (" + last.year + ")";
  }

  function renderProgramCard(p) {
    var dept = getDept(p.dept);
    var adm = getAdm(p.id);
    var isFav = STATE.fav.indexOf(p.id) > -1;
    var pl = adm.places_2027 || {};
    var cost = adm.cost_2026 || {};
    var hist = adm.passing_history || [];

    var rfFull = cost.rf_full != null ? money(cost.rf_full) : "—";
    var rfPart = cost.rf_part != null ? money(cost.rf_part) : "—";
    var frFull = cost.foreign_full != null ? money(cost.foreign_full) : "—";
    var frPart = cost.foreign_part != null ? money(cost.foreign_part) : "—";

    var priceHtml = "";
    if (STATE.costType === "rf") {
      priceHtml = "<p><strong>Граждане РФ (1 курс 2026/27):</strong> очно — " + esc(rfFull) + ", заочно — " + esc(rfPart) + "</p>";
    } else {
      priceHtml = "<p><strong>Иностранные граждане (1 курс 2026/27):</strong> очно — " + esc(frFull) + ", заочно — " + esc(frPart) + "</p>";
    }
    if (cost.note) priceHtml += "<p><em>" + esc(cost.note) + "</em></p>";

    var histHtml = hist.length
      ? '<div class="score-history">' + hist.map(function (h) {
          var v = h.score != null ? (h.score + " б.") : (h.vi ? ("ВИ " + h.vi + " / атт. " + h.att) : ("атт. " + h.att));
          return '<span class="score-pill">' + h.year + ": " + esc(v) + "</span>";
        }).join("") + "</div>"
      : "<p>Сведения о проходном балле прошлых лет в документах не представлены.</p>";

    var kcpHtml = adm.kcp_2026
      ? "<p><strong>Для ориентира (КЦП 2026/27 из PDF):</strong> бюджет очно — " + (adm.kcp_2026.budget_full || 0) +
        (adm.kcp_2026.budget_part != null ? (", заочно — " + adm.kcp_2026.budget_part) : "") +
        (adm.kcp_2026.paid_full != null ? ("; платно очно — " + adm.kcp_2026.paid_full) : "") + "</p>"
      : "";

    var examHtml = "";
    if (p.admission_school && p.admission_school.length) {
      examHtml += "<h4>После школы / на базе аттестата</h4><ul>" + p.admission_school.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    }
    if (p.admission_college && p.admission_college.length) {
      examHtml += "<h4>После СПО / на второе высшее</h4><ul>" + p.admission_college.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    }
    if ((!p.admission_school || !p.admission_school.length) && p.admission_raw) {
      examHtml += "<h4>Вступительные испытания (из Excel кафедры)</h4><p>" + esc(p.admission_raw).replace(/\n/g, "<br>") + "</p>";
    }
    if (p.lvl === "spo" && p.admission_raw && p.id === "spo-5102-01") {
      examHtml += "<h4>Подробно из формы кафедры ОГД</h4><p>" + esc(p.admission_raw).replace(/\n/g, "<br>") + "</p>";
    }
    examHtml += '<p><a href="https://bgiik.ru/103" target="_blank" rel="noopener noreferrer">Сверить с Правилами приёма БГИИК ↗</a></p>';

    var learnHtml = p.learn && p.learn.length
      ? "<h4>Чему научат</h4><ul>" + p.learn.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"
      : "";
    var rolesHtml = p.roles && p.roles.length
      ? "<h4>Кем можно работать</h4><ul>" + p.roles.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"
      : (!p.excel_verified ? '<div class="missing-banner">Перечень профессий будет дополнен после получения Excel-формы кафедры ФКН.</div>' : "");
    var workHtml = p.workplaces && p.workplaces.length
      ? "<h4>Где можно работать</h4><ul>" + p.workplaces.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"
      : "";
    var featHtml = p.features && p.features.length
      ? "<h4>Особенности программы</h4><ul>" + p.features.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"
      : "";

    var practHtml = "<h4>Сроки и формат обучения</h4><p>" + esc(p.duration_raw || "Уточняется у кафедры") + "</p>" +
      (p.qualification ? "<p><strong>Квалификация:</strong> " + esc(p.qualification) + "</p>" : "") +
      "<h4>Практическая подготовка</h4><p>" + esc(p.practice_prep || "Уточняется у кафедры") + "</p>" +
      (p.practice_places && p.practice_places.length
        ? "<h4>Базы практики (по данным Excel)</h4><ul>" + p.practice_places.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"
        : "") +
      "<h4>Кафедра и контакты</h4><p><strong>" + esc(dept.name) + "</strong><br>" +
      "Зав. кафедрой: " + esc(dept.head) + "<br>" +
      esc(dept.address) + "<br>" +
      "Тел.: " + esc(dept.phone) + ' · <a href="mailto:' + esc(dept.email) + '">' + esc(dept.email) + "</a></p>" +
      '<p><a href="' + esc(dept.url) + '" target="_blank" rel="noopener noreferrer">Страница кафедры на bgiik.ru ↗</a>' +
      (dept.vk ? ' · <a href="' + esc(dept.vk) + '" target="_blank" rel="noopener noreferrer">Сообщество ВК ↗</a>' : "") + "</p>";

    var altProfileNote = p.alt_title_2027
      ? '<div class="missing-banner" style="margin-top:8px">В плане мест 2027/28 профиль назван: «' + esc(p.alt_title_2027) + '».</div>'
      : "";

    return (
      '<article class="card' + (isFav ? " is-fav" : "") + '" id="' + esc(p.id) + '" data-card="' + esc(p.id) + '">' +
        '<div class="card-top">' +
          '<div class="card-badges">' +
            '<span class="lvl-badge lvl-' + esc(p.lvl) + '">' + esc(LEVEL_LABEL[p.lvl]) + "</span>" +
            '<span class="code-badge">' + esc(p.code) + "</span>" +
            '<span class="dept-badge">' + esc(dept.short || p.dept) + "</span>" +
            (p.is_new ? '<span class="new-badge">NEW</span>' : "") +
            (!p.excel_verified ? '<span class="warn-badge">Ждём форму ФКН</span>' : "") +
          "</div>" +
          '<button class="fav-btn" type="button" aria-pressed="' + isFav + '" aria-label="Добавить в Мой план" data-fav="' + esc(p.id) + '">' + (isFav ? "♥" : "♡") + "</button>" +
        "</div>" +
        '<h3 class="card-title">' + esc(p.title) + "</h3>" +
        (p.qualifier ? '<p class="card-qualifier">' + esc(p.qualifier) + "</p>" : "") +
        '<p class="card-desc">' + esc(p.desc) + "</p>" +
        '<div class="card-facts">' +
          '<div class="fact-item"><small>Форма</small><strong>' + esc(formsSummary(adm)) + "</strong></div>" +
          '<div class="fact-item"><small>Места 2027/28</small><strong>' + esc(placesSummary(adm)) + "</strong></div>" +
          '<div class="fact-item"><small>Проходной (очно)</small><strong>' + esc(lastPassSummary(adm)) + "</strong></div>" +
        "</div>" +
        '<div class="card-actions">' +
          '<button class="btn btn-primary btn-sm" type="button" aria-expanded="false" data-more="' + esc(p.id) + '">Подробнее и экзамены ▾</button>' +
          '<button class="btn btn-secondary btn-sm" type="button" data-share="' + esc(p.id) + '">Поделиться</button>' +
        "</div>" +
        '<div class="card-details" hidden id="details-' + esc(p.id) + '">' +
          '<div class="tabs-bar" role="tablist">' +
            '<button class="tab-btn" type="button" role="tab" aria-selected="true" data-tab="about" data-pid="' + esc(p.id) + '">О программе</button>' +
            '<button class="tab-btn" type="button" role="tab" aria-selected="false" data-tab="exams" data-pid="' + esc(p.id) + '">Экзамены</button>' +
            '<button class="tab-btn" type="button" role="tab" aria-selected="false" data-tab="places" data-pid="' + esc(p.id) + '">Места, баллы и цена</button>' +
            '<button class="tab-btn" type="button" role="tab" aria-selected="false" data-tab="practice" data-pid="' + esc(p.id) + '">Практика и кафедра</button>' +
          "</div>" +
          '<div class="tab-panel" data-panel="about">' + learnHtml + rolesHtml + workHtml + featHtml + "</div>" +
          '<div class="tab-panel" data-panel="exams" hidden>' + examHtml + "</div>" +
          '<div class="tab-panel" data-panel="places" hidden>' +
            "<h4>План приёма 2027/28 уч. г.</h4>" +
            "<p><strong>Бюджет:</strong> очно — " + (pl.budget_full || 0) + ", заочно — " + (pl.budget_part || 0) +
            " · <strong>Платно:</strong> очно — " + (pl.paid_full || 0) + ", заочно — " + (pl.paid_part || 0) + "</p>" +
            kcpHtml +
            "<h4>Динамика проходных баллов (очная форма, общий конкурс)</h4>" + histHtml +
            "<h4>Стоимость обучения (1 курс 2026/27)</h4>" +
            '<div class="cost-toggle" role="group" aria-label="Категория граждан">' +
              '<button type="button" aria-pressed="' + (STATE.costType === "rf") + '" data-cost="rf">Граждане РФ</button>' +
              '<button type="button" aria-pressed="' + (STATE.costType === "foreign") + '" data-cost="foreign">Иностранные граждане</button>' +
            "</div>" +
            priceHtml +
            (p.lvl === "spo" ? '<p><a href="https://bgiik.ru/4108" target="_blank" rel="noopener noreferrer">Образовательный кредит СПО под 3% ↗</a></p>' : "") +
            altProfileNote +
          "</div>" +
          '<div class="tab-panel" data-panel="practice" hidden>' + practHtml + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function matchProgram(p) {
    if (STATE.level !== "all" && p.lvl !== STATE.level) return false;
    if (STATE.dept !== "all" && p.dept !== STATE.dept) return false;
    if (STATE.sphere !== "all" && p.sphere !== STATE.sphere) return false;
    if (STATE.favOnly && STATE.fav.indexOf(p.id) < 0) return false;
    if (STATE.egeIds && STATE.egeIds.indexOf(p.id) < 0) return false;
    if (STATE.form !== "all" && !hasForm(getAdm(p.id), STATE.form)) return false;
    if (STATE.q) {
      var hay = [p.title, p.qualifier, p.code, p.desc].concat(p.roles || []).join(" ").toLowerCase();
      if (hay.indexOf(STATE.q) < 0) return false;
    }
    return true;
  }

  function renderCatalog() {
    var grid = $("#programsGrid");
    var openCards = $$(".card-details:not([hidden])").map(function (el) {
      var activeTab = el.querySelector('.tab-btn[aria-selected="true"]');
      return { id: el.id, tab: activeTab ? activeTab.dataset.tab : "about" };
    });

    var list = DATA.programs.filter(matchProgram);
    grid.innerHTML = list.length
      ? list.map(renderProgramCard).join("")
      : '<div class="panel" style="grid-column:1/-1"><strong>Программы по выбранным фильтрам не найдены.</strong><p style="margin:6px 0 0;color:var(--muted)">Сбросьте фильтры или измените запрос поиска.</p></div>';

    openCards.forEach(function (item) {
      var details = document.getElementById(item.id);
      if (!details) return;
      details.hidden = false;
      var pid = item.id.replace("details-", "");
      var moreBtn = $('[data-more="' + pid + '"]');
      if (moreBtn) moreBtn.setAttribute("aria-expanded", "true");
      switchCardTab(details, item.tab);
    });

    $("#catalogCount").textContent = "Найдено программ: " + list.length + " из " + DATA.programs.length;
    updateCounts();
    renderPlan();
  }

  function switchCardTab(detailsEl, tabName) {
    $$(".tab-btn", detailsEl).forEach(function (b) {
      b.setAttribute("aria-selected", String(b.dataset.tab === tabName));
    });
    $$(".tab-panel", detailsEl).forEach(function (p) {
      p.hidden = p.dataset.panel !== tabName;
    });
  }

  function updateCounts() {
    var counts = { all: DATA.programs.length, spo: 0, bak: 0, mag: 0, asp: 0 };
    DATA.programs.forEach(function (p) { counts[p.lvl] = (counts[p.lvl] || 0) + 1; });
    $$("#levelFilters [data-level]").forEach(function (btn) {
      var lv = btn.dataset.level;
      btn.setAttribute("aria-pressed", String(STATE.level === lv));
      var base = lv === "all" ? "Все" : LEVEL_LABEL[lv];
      btn.textContent = base + " (" + counts[lv] + ")";
    });
    $$(".plan-badge").forEach(function (b) { b.textContent = String(STATE.fav.length); });
    var favBtn = $("#favFilterBtn");
    if (favBtn) favBtn.setAttribute("aria-pressed", String(STATE.favOnly));
  }

  function renderPlan() {
    var box = $("#savedProgramsList");
    var empty = $("#savedEmpty");
    if (!box) return;
    var items = DATA.programs.filter(function (p) { return STATE.fav.indexOf(p.id) > -1; });
    if (!items.length) {
      box.innerHTML = "";
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    box.innerHTML = items.map(function (p) {
      var adm = getAdm(p.id);
      var cost = adm.cost_2026 || {};
      var priceStr = cost.rf_full ? money(cost.rf_full) + "/год" : (cost.rf_part ? money(cost.rf_part) + "/год (заоч.)" : "цена уточн.");
      return (
        '<div class="saved-item">' +
          '<div><strong>' + esc(p.code + " " + p.title) + "</strong>" +
          (p.qualifier ? '<div style="font-size:12.5px;color:var(--wine-deep)">' + esc(p.qualifier) + "</div>" : "") +
          '<div style="font-size:12.5px;color:var(--muted)">' + esc(LEVEL_LABEL[p.lvl]) + " · " + esc(placesSummary(adm)) + " · Проходной: " + esc(lastPassSummary(adm)) + " · " + esc(priceStr) + "</div></div>" +
          '<div style="display:flex;gap:6px">' +
            '<button class="btn btn-secondary btn-sm" type="button" data-open-card="' + esc(p.id) + '">Открыть</button>' +
            '<button class="btn btn-secondary btn-sm" type="button" data-fav="' + esc(p.id) + '">Убрать</button>' +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderChecklist() {
    var boxes = $$("#checklistUl input[type='checkbox']");
    boxes.forEach(function (b) { b.checked = !!STATE.chk[b.dataset.k]; });
    var done = boxes.filter(function (b) { return b.checked; }).length;
    var bar = $("#checkBar");
    var txt = $("#checkTxt");
    if (bar) bar.style.width = (boxes.length ? (done / boxes.length * 100) : 0) + "%";
    if (txt) txt.textContent = done + " из " + boxes.length;
  }

  function renderRoute(id) {
    STATE.routeId = id;
    var cfg = SITUATION_CONFIG[id];
    if (!cfg) return;
    $$("[data-route-tab]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.routeTab === id));
    });
    $("#routeIntro").textContent = cfg.intro;
    $("#routeSteps").innerHTML = cfg.steps.map(function (st, idx) {
      return '<li class="route-step"><span class="step-num">' + (idx + 1) + '</span><strong>' + esc(st.t) + "</strong><p>" + esc(st.d) + "</p></li>";
    }).join("");
  }

  function renderCalendar(lvl) {
    STATE.calLevel = lvl;
    var c = DATA.calendar[lvl];
    if (!c) return;
    $$("[data-cal-tab]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.calTab === lvl));
    });
    $("#calTitle").textContent = c.title;
    $("#calRefNote").textContent = c.reference_note + " (Источник: " + c.source + ")";
    $("#calStages").innerHTML = c.stages.map(function (st) {
      return '<article class="cal-card"><small>' + esc(st.num + " · " + st.dates) + "</small><strong>" + esc(st.title) + "</strong><p>" + esc(st.detail) + "</p></article>";
    }).join("");
  }

  function renderDepartments() {
    var grid = $("#departmentsGrid");
    if (!grid) return;
    grid.innerHTML = DATA.departments.map(function (d) {
      var progs = DATA.programs.filter(function (p) { return p.dept === d.id; });
      return (
        '<article class="dept-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
            '<span class="dept-badge">' + esc(d.short) + " · " + progs.length + " прогр.</span>" +
            (d.excel_verified ? '<span style="font-size:12px;font-weight:700;color:var(--pine)">✓ Данные из Excel</span>' : '<span class="warn-badge">Ждём форму</span>') +
          "</div>" +
          "<h3>" + esc(d.name) + "</h3>" +
          '<p style="margin:0;font-size:13.5px;color:var(--muted)">' + esc(d.summary) + "</p>" +
          '<div class="dept-meta">Зав. кафедрой: <strong>' + esc(d.head) + "</strong><br>" +
          esc(d.address) + "<br>" +
          esc(d.phone) + ' · <a href="mailto:' + esc(d.email) + '">' + esc(d.email) + "</a></div>" +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:auto">' +
            '<button class="btn btn-primary btn-sm" type="button" data-dept-filter="' + esc(d.id) + '">Программы кафедры ↑</button>' +
            '<a class="btn btn-secondary btn-sm" href="' + esc(d.url) + '" target="_blank" rel="noopener noreferrer">На bgiik.ru ↗</a>' +
            (d.vk ? '<a class="btn btn-secondary btn-sm" href="' + esc(d.vk) + '" target="_blank" rel="noopener noreferrer">ВК ↗</a>' : "") +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function renderFaq() {
    var list = $("#faqList");
    if (!list) return;
    var items = DATA.faq.filter(function (f) { return STATE.faqCat === "all" || f.cat === STATE.faqCat; });
    list.innerHTML = items.map(function (f) {
      return '<details class="faq-item"><summary>' + esc(f.q) + "</summary><p>" + esc(f.a) + "</p></details>";
    }).join("");
  }

  function runEgeMatcher() {
    var selected = $$("#egeSubjects input:checked").map(function (el) { return el.value; });
    var box = $("#egeResults");
    var countEl = $("#egeSelectedCount");
    countEl.textContent = selected.length ? ("Выбрано: " + selected.join(", ")) : "Выбери минимум 2–3 предмета ЕГЭ";

    if (!selected.length) {
      box.hidden = true;
      STATE.egeIds = null;
      return;
    }

    var full = [];
    var near = [];
    DATA.programs.forEach(function (p) {
      if (p.lvl !== "bak" || !p.ege_rules) return;
      var req = p.ege_rules.required || [];
      var ch = p.ege_rules.choice || [];
      var missingReq = req.filter(function (s) { return selected.indexOf(s) < 0; });
      var hasChoice = !ch.length || ch.some(function (s) { return selected.indexOf(s) > -1; });

      if (!missingReq.length && hasChoice) {
        full.push(p);
      } else if (missingReq.length === 1 && hasChoice) {
        near.push({ p: p, need: missingReq[0] });
      } else if (!missingReq.length && !hasChoice) {
        near.push({ p: p, need: "один на выбор: " + ch.join(" / ") });
      }
    });

    var html = "";
    if (full.length) {
      html += "<strong>Подходят по вашим ЕГЭ (" + full.length + "):</strong><ul class='ege-results-list'>" +
        full.map(function (p) {
          var dvi = p.ege_rules.dvi ? " <em>(+ " + esc(p.ege_rules.dvi) + ")</em>" : "";
          return "<li><strong>" + esc(p.code + " " + p.title) + "</strong>" + (p.qualifier ? " — " + esc(p.qualifier) : "") + dvi + "</li>";
        }).join("") +
        "</ul>" +
        '<div style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" id="applyEgeFilter">Показать эти ' + full.length + " программ(ы) в каталоге ↓</button></div>";
    } else {
      html += "<strong>Точных совпадений пока нет.</strong> Отметь Русский язык + профильные предметы (История, Обществознание или Литература).";
    }
    if (near.length) {
      html += "<p style='margin:10px 0 4px'><strong>Откроются, если добрать 1 предмет:</strong></p><ul class='ege-results-list'>" +
        near.map(function (n) {
          return "<li>" + esc(n.p.code + " " + n.p.title) + " — нужен предмет: <em>" + esc(n.need) + "</em></li>";
        }).join("") + "</ul>";
    }
    html += "<p style='margin:8px 0 0;font-size:12px;color:var(--muted)'>У 50.03.01 «Искусства и гуманитарные науки» перечень испытаний ждёт формы кафедры ФКН.</p>";
    box.innerHTML = html;
    box.hidden = false;

    var applyBtn = $("#applyEgeFilter");
    if (applyBtn) {
      applyBtn.addEventListener("click", function () {
        STATE.level = "bak";
        STATE.dept = "all";
        STATE.sphere = "all";
        STATE.egeIds = full.map(function (p) { return p.id; });
        renderCatalog();
        $("#programsGrid").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function applySituation(sitId, shouldScroll) {
    var cfg = SITUATION_CONFIG[sitId];
    if (!cfg) return;
    STATE.situation = sitId;
    STATE.level = cfg.level;
    STATE.dept = "all";
    STATE.sphere = "all";
    STATE.egeIds = null;
    STATE.form = "all";
    if ($("#formFilter")) $("#formFilter").value = "all";
    if ($("#deptFilter")) $("#deptFilter").value = "all";
    $$("[data-sphere]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    $$("[data-situation]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.situation === sitId)); });

    var noteEl = $("#situationNote");
    if (noteEl) { noteEl.textContent = cfg.note; noteEl.hidden = false; }

    var egeBox = $("#egePicker");
    if (egeBox) egeBox.open = !!cfg.openEge;

    renderRoute(sitId);
    renderCalendar(cfg.cal);
    renderCatalog();

    if (shouldScroll) {
      var target = cfg.openEge && egeBox ? egeBox : $("#finder");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function openShare(pid) {
    var p = DATA.programs.find(function (x) { return x.id === pid; });
    if (!p) return;
    var adm = getAdm(p.id);
    var text = [
      p.code + " " + p.title,
      p.qualifier || "",
      "Уровень: " + LEVEL_LABEL[p.lvl] + " · Факультет СКИБД БГИИК",
      "Места 2027/28: " + placesSummary(adm) + " · Проходной: " + lastPassSummary(adm),
      p.desc
    ].filter(Boolean).join("\n");
    var onlineUrl = /^https?:$/.test(location.protocol) ? (location.href.split("#")[0] + "#" + p.id) : "";

    window.SKIBD_BRIDGE.share(p.title, text, onlineUrl, function () {
      $("#sharePayload").value = onlineUrl ? (text + "\n" + onlineUrl) : text;
      $("#shareStatus").textContent = "";
      $("#shareModal").hidden = false;
    });
  }

  function initEvents() {
    document.addEventListener("click", function (e) {
      var t = e.target;

      var sitBtn = t.closest("[data-situation]");
      if (sitBtn) { applySituation(sitBtn.dataset.situation, true); return; }

      var sphBtn = t.closest("[data-sphere]");
      if (sphBtn) {
        var sp = sphBtn.dataset.sphere;
        STATE.sphere = STATE.sphere === sp ? "all" : sp;
        STATE.level = "all";
        STATE.egeIds = null;
        $$("[data-sphere]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.dataset.sphere === STATE.sphere));
        });
        renderCatalog();
        $("#finder").scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      var lvlBtn = t.closest("#levelFilters [data-level]");
      if (lvlBtn) {
        STATE.level = lvlBtn.dataset.level;
        STATE.egeIds = null;
        renderCatalog();
        return;
      }

      if (t.closest("#favFilterBtn")) {
        STATE.favOnly = !STATE.favOnly;
        renderCatalog();
        return;
      }

      if (t.closest("#resetFiltersBtn")) {
        STATE.level = "all"; STATE.dept = "all"; STATE.sphere = "all"; STATE.form = "all";
        STATE.q = ""; STATE.favOnly = false; STATE.egeIds = null;
        if ($("#qInput")) $("#qInput").value = "";
        if ($("#deptFilter")) $("#deptFilter").value = "all";
        if ($("#formFilter")) $("#formFilter").value = "all";
        $$("[data-sphere]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        renderCatalog();
        return;
      }

      var favBtn = t.closest("[data-fav]");
      if (favBtn) {
        var pid = favBtn.dataset.fav;
        var idx = STATE.fav.indexOf(pid);
        if (idx > -1) { STATE.fav.splice(idx, 1); toast("Убрано из «Моего плана»"); }
        else { STATE.fav.push(pid); toast("Добавлено в «Мой план»"); }
        saveFav();
        renderCatalog();
        return;
      }

      var moreBtn = t.closest("[data-more]");
      if (moreBtn) {
        var box = document.getElementById("details-" + moreBtn.dataset.more);
        if (box) {
          box.hidden = !box.hidden;
          moreBtn.setAttribute("aria-expanded", String(!box.hidden));
        }
        return;
      }

      var tabBtn = t.closest(".tab-btn[data-tab]");
      if (tabBtn) {
        var details = document.getElementById("details-" + tabBtn.dataset.pid);
        if (details) switchCardTab(details, tabBtn.dataset.tab);
        return;
      }

      var costBtn = t.closest("[data-cost]");
      if (costBtn) {
        STATE.costType = costBtn.dataset.cost;
        renderCatalog();
        return;
      }

      var openCardBtn = t.closest("[data-open-card]");
      if (openCardBtn) {
        STATE.level = "all"; STATE.dept = "all"; STATE.sphere = "all"; STATE.form = "all";
        STATE.q = ""; STATE.favOnly = false; STATE.egeIds = null;
        renderCatalog();
        var card = document.getElementById(openCardBtn.dataset.openCard);
        if (card) {
          var det = card.querySelector(".card-details");
          var mb = card.querySelector("[data-more]");
          if (det) det.hidden = false;
          if (mb) mb.setAttribute("aria-expanded", "true");
          card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }

      var deptJump = t.closest("[data-dept-filter]");
      if (deptJump) {
        STATE.level = "all"; STATE.sphere = "all"; STATE.egeIds = null;
        STATE.dept = deptJump.dataset.deptFilter;
        if ($("#deptFilter")) $("#deptFilter").value = STATE.dept;
        renderCatalog();
        $("#finder").scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      var routeTab = t.closest("[data-route-tab]");
      if (routeTab) { renderRoute(routeTab.dataset.routeTab); return; }

      var calTab = t.closest("[data-cal-tab]");
      if (calTab) { renderCalendar(calTab.dataset.calTab); return; }

      var faqTab = t.closest("[data-faq-cat]");
      if (faqTab) {
        STATE.faqCat = faqTab.dataset.faqCat;
        $$("[data-faq-cat]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.dataset.faqCat === STATE.faqCat));
        });
        renderFaq();
        return;
      }

      var shareBtn = t.closest("[data-share]");
      if (shareBtn) { openShare(shareBtn.dataset.share); return; }

      if (t.closest("[data-close-modal]")) { $("#shareModal").hidden = true; return; }
      if (t.closest("#shareCopyBtn")) {
        var val = $("#sharePayload").value;
        window.SKIBD_BRIDGE.copyText(val, function (ok) {
          if (!ok) {
            var ta = $("#sharePayload");
            ta.focus(); ta.select();
            try { ok = document.execCommand("copy"); } catch (err) {}
          }
          $("#shareStatus").textContent = ok ? "Скопировано! Можно вставить в сообщение." : "Выделите текст и нажмите Ctrl+C.";
        });
      }
    });

    $("#qInput").addEventListener("input", function (e) {
      STATE.q = e.target.value.trim().toLowerCase();
      renderCatalog();
    });
    $("#deptFilter").addEventListener("change", function (e) {
      STATE.dept = e.target.value;
      renderCatalog();
    });
    $("#formFilter").addEventListener("change", function (e) {
      STATE.form = e.target.value;
      renderCatalog();
    });
    $$("#egeSubjects input").forEach(function (cb) {
      cb.addEventListener("change", runEgeMatcher);
    });
    $("#egeResetBtn").addEventListener("click", function () {
      $$("#egeSubjects input").forEach(function (cb) { cb.checked = false; });
      STATE.egeIds = null;
      runEgeMatcher();
      renderCatalog();
    });
    $$("#checklistUl input[type='checkbox']").forEach(function (cb) {
      cb.addEventListener("change", function () {
        STATE.chk[cb.dataset.k] = cb.checked;
        saveChk();
        renderChecklist();
      });
    });

    // Open direct hash card if present
    if (location.hash && location.hash.length > 1) {
      var targetId = location.hash.slice(1);
      var exists = DATA.programs.some(function (p) { return p.id === targetId; });
      if (exists) {
        var el = document.getElementById(targetId);
        if (el) {
          var det = el.querySelector(".card-details");
          var mb = el.querySelector("[data-more]");
          if (det) det.hidden = false;
          if (mb) mb.setAttribute("aria-expanded", "true");
          setTimeout(function () { el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 100);
        }
      }
    }
  }

  function updateEventStatuses() {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    $$("[data-event-start]").forEach(function (el) {
      var s = el.getAttribute("data-event-start").split("-").map(Number);
      var e = el.getAttribute("data-event-end").split("-").map(Number);
      var d1 = new Date(s[0], s[1] - 1, s[2]);
      var d2 = new Date(e[0], e[1] - 1, e[2]);
      var badge = el.querySelector(".event-badge");
      if (!badge) return;
      if (today > d2) badge.textContent = "Прошло";
      else if (today >= d1) badge.textContent = "Идёт";
      else badge.textContent = "Предстоит";
    });
  }

  function renderMinScores() {
    var box = $("#egeMinScores");
    if (!box || !DATA.admissions.min_scores_bgiik) return;
    box.innerHTML = DATA.admissions.min_scores_bgiik.items.map(function (it) {
      return '<span class="ege-min-pill">' + esc(it.subject) + ": от " + it.min + (it.note ? "*" : "") + "</span>";
    }).join("");
  }

  function boot(dataObj) {
    DATA = dataObj;
    if (window.SKIBD_BRIDGE) window.SKIBD_BRIDGE.init();

    // Populate department filter
    var sel = $("#deptFilter");
    if (sel) {
      DATA.departments.forEach(function (d) {
        var opt = document.createElement("option");
        opt.value = d.id;
        opt.textContent = d.short + " — " + d.name.replace("Кафедра ", "");
        sel.appendChild(opt);
      });
    }

    renderMinScores();
    renderRoute("nine");
    renderCalendar("spo");
    renderDepartments();
    renderFaq();
    renderCatalog();
    renderChecklist();
    updateEventStatuses();
    initEvents();
  }

  if (window.SKIBD_DATA) {
    boot(window.SKIBD_DATA);
  } else {
    Promise.all([
      fetch("../data/departments.json").then(function (r) { return r.json(); }),
      fetch("../data/programs.json").then(function (r) { return r.json(); }),
      fetch("../data/admissions.json").then(function (r) { return r.json(); }),
      fetch("../data/calendar.json").then(function (r) { return r.json(); }),
      fetch("../data/faq.json").then(function (r) { return r.json(); })
    ]).then(function (res) {
      boot({ departments: res[0], programs: res[1], admissions: res[2], calendar: res[3], faq: res[4] });
    });
  }
})();
