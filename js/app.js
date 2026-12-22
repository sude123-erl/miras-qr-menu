/* MİRAS Dijital QR Menü — İnteraktif Uygulama Mantığı */
(function () {
  "use strict";

  const DATA = window.MIRAS_MENU;
  const state = {
    lang: "both",     // "both" | "tr" | "en"
    curr: "both",     // "both" | "try" | "usd"
    filter: "all",    // "all" | "signature" | "V" | "VG"
    query: ""
  };

  const els = {
    menuMount: document.getElementById("menuMount"),
    catNav: document.getElementById("catNav"),
    drawerGrid: document.getElementById("drawerGrid"),
    searchInput: document.getElementById("searchInput"),
    searchClear: document.getElementById("searchClear"),
    resultsBanner: document.getElementById("resultsBanner"),
    resultsText: document.getElementById("resultsText"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    emptyState: document.getElementById("emptyState"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    openCategoriesBtn: document.getElementById("openCategoriesBtn"),
    catModal: document.getElementById("catModal"),
    photoModal: document.getElementById("photoModal"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxTitle: document.getElementById("lightboxTitle"),
    lightboxSub: document.getElementById("lightboxSub"),
    backTopBtn: document.getElementById("backTopBtn")
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeText(str) {
    return String(str || "")
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/â/g, "a")
      .replace(/î/g, "i")
      .replace(/û/g, "u")
      .replace(/é/g, "e")
      .replace(/ó/g, "o")
      .replace(/ë/g, "e");
  }

  function formatPrice(tryStr, usdStr) {
    if (!tryStr && !usdStr) return "";
    if (tryStr === "—" && usdStr === "—") return "<span>—</span>";
    const sep = tryStr && usdStr ? '<span class="price-try-part price-usd-part"> · </span>' : "";
    const tryPart = tryStr ? `<span class="price-try-part">${escapeHtml(tryStr)}</span>` : "";
    const usdPart = usdStr ? `<span class="price-usd-part usd">${escapeHtml(usdStr)}</span>` : "";
    return `${tryPart}${sep}${usdPart}`;
  }

  function itemMatchesDiet(item, filter) {
    if (filter === "all") return true;
    if (filter === "signature") return Boolean(item.signature);
    const effectiveDiet = item.diet || item.implicitDiet || "";
    if (filter === "V") return effectiveDiet === "V" || effectiveDiet === "VG";
    if (filter === "VG") return effectiveDiet === "VG";
    return true;
  }

  function matchesQuery(fields, normQuery) {
    if (!normQuery) return true;
    return fields.some((f) => normalizeText(f).includes(normQuery));
  }

  function buildNavItems() {
    const navEntries = [
      { id: "hikayemiz", shortTr: "Hikâyemiz", shortEn: "Our Story" },
      ...DATA.sections.map((s) => ({ id: s.id, shortTr: s.shortTr, shortEn: s.shortEn })),
      { id: "bilgilendirme", shortTr: "Bilgilendirme", shortEn: "Guest Info" }
    ];

    els.catNav.innerHTML = navEntries
      .map(
        (entry, i) => `
      <a class="cat-pill${i === 1 ? " active" : ""}" href="#${entry.id}" data-target="${entry.id}">
        <span class="lang-tr-only">${escapeHtml(entry.shortTr)}</span>
        <span class="lang-en-only">${escapeHtml(entry.shortEn)}</span>
      </a>`
      )
      .join("");

    els.drawerGrid.innerHTML = navEntries
      .map(
        (entry) => `
      <a class="drawer-link" href="#${entry.id}" data-drawer-jump="${entry.id}">
        <strong>${escapeHtml(entry.shortTr)}</strong>
        <span>${escapeHtml(entry.shortEn)}</span>
      </a>`
      )
      .join("");
  }

  function renderSectionHeader(sec, itemCount) {
    const photoHtml = sec.image
      ? `
      <div class="section-photo-box" data-zoom-img="${escapeHtml(sec.image)}" data-zoom-title="${escapeHtml(sec.signatureDishTr || sec.titleTr)}" data-zoom-sub="${escapeHtml(sec.signatureDishEn || sec.titleEn)}">
        <img src="${escapeHtml(sec.image)}" alt="${escapeHtml(sec.signatureDishTr || sec.titleTr)}" loading="lazy">
        <div class="section-photo-caption">
          <strong>◆</strong>
          <span class="lang-tr-only">Şefin imzası</span>
          <span class="lang-en-only">Chef's signature</span>
        </div>
      </div>`
      : "";

    const countHtml =
      typeof itemCount === "number"
        ? `<div class="section-count">${itemCount} <span class="lang-tr-only">çeşit</span><span class="lang-en-only">items</span></div>`
        : "";

    return `
      <div class="section-header">
        <div class="section-title-group">
          <img class="section-tulip" src="assets/tulip-icon.png" alt="" aria-hidden="true">
          <h2 class="section-title lang-tr-only">${escapeHtml(sec.titleTr)}</h2>
          <h2 class="section-title lang-en-only" style="display:none">${escapeHtml(sec.titleEn)}</h2>
          <p class="section-subtitle lang-en-only">${escapeHtml(sec.titleEn)}</p>
          ${countHtml}
        </div>
        ${photoHtml}
      </div>`;
  }

  function renderDishBadges(item) {
    let html = "";
    if (item.signature) {
      html += `<span class="badge-sig" title="Şefin imzası / Chef's signature">◆</span>`;
    }
    if (item.diet === "V") {
      html += `<span class="badge-diet v" title="Vejetaryen / Vegetarian">V</span>`;
    } else if (item.diet === "VG") {
      html += `<span class="badge-diet vg" title="Vegan">VG</span>`;
    }
    return html ? `<span class="dish-badges">${html}</span>` : "";
  }

  function renderStorySection() {
    const st = DATA.story;
    return `
      <section class="menu-section" id="hikayemiz">
        <div class="section-header">
          <div class="section-title-group">
            <img class="section-tulip" src="assets/tulip-icon.png" alt="" aria-hidden="true">
            <h2 class="section-title lang-tr-only">${escapeHtml(st.titleTr)}</h2>
            <h2 class="section-title lang-en-only" style="display:none">${escapeHtml(st.titleEn)}</h2>
            <p class="section-subtitle lang-en-only">${escapeHtml(st.titleEn)}</p>
          </div>
        </div>
        <div class="story-columns">
          <div class="story-col lang-tr-only">
            ${st.paragraphsTr.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
          </div>
          <div class="story-col en lang-en-only">
            ${st.paragraphsEn.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
          </div>
        </div>
        <div class="emblem-card">
          <img src="assets/emblem-green.png" alt="MİRAS Logosu">
          <div>
            <h3>
              <span class="lang-tr-only">${escapeHtml(st.emblemTitleTr)}</span>
              <span class="lang-tr-only lang-en-only"> · </span>
              <span class="lang-en-only"><em>${escapeHtml(st.emblemTitleEn)}</em></span>
            </h3>
            <p class="lang-tr-only">${escapeHtml(st.emblemTextTr)}</p>
            <p class="en lang-en-only">${escapeHtml(st.emblemTextEn)}</p>
          </div>
        </div>
      </section>`;
  }

  function renderTastingSection(sec, filteredItems) {
    const pricingHtml = sec.pricing
      .map(
        (p) => `
      <div class="tasting-price-row">
        <div class="tasting-price-label">
          <span class="lang-tr-only">${escapeHtml(p.labelTr)}</span>
          <span class="lang-tr-only lang-en-only"> / </span>
          <em class="lang-en-only">${escapeHtml(p.labelEn)}</em>
        </div>
        <div class="tasting-price-val">${formatPrice(p.try, p.usd)}</div>
      </div>`
      )
      .join("");

    return `
      <section class="menu-section" id="${sec.id}">
        ${renderSectionHeader(sec, filteredItems.length)}
        <p class="section-intro">
          <span class="lang-tr-only">${escapeHtml(sec.introTr)}</span>
          <em class="lang-en-only"> ${escapeHtml(sec.introEn)}</em>
        </p>
        <ul class="dish-list">
          ${filteredItems
        .map(
          (item) => `
            <li class="dish-item tasting-course${item.signature ? " is-signature" : ""}">
              <div class="dish-top">
                <div class="dish-names">
                  <span class="course-num">${item.course}</span>
                  <span class="dish-name-tr lang-tr-only">${escapeHtml(item.nameTr)}</span>
                  <span class="dish-name-en lang-en-only">${escapeHtml(item.nameEn)}</span>
                  ${renderDishBadges(item)}
                </div>
              </div>
              <p class="dish-desc-tr lang-tr-only">${escapeHtml(item.descTr)}</p>
              <p class="dish-desc-en lang-en-only">${escapeHtml(item.descEn)}</p>
            </li>`
        )
        .join("")}
        </ul>
        <div class="tasting-pricing">${pricingHtml}</div>
      </section>`;
  }

  function renderDishesSection(sec, filteredItems) {
    const footnoteHtml = sec.footnoteTr
      ? `
      <div class="section-footnote">
        <p><span class="lang-tr-only">${escapeHtml(sec.footnoteTr)}</span> <em class="lang-en-only">${escapeHtml(sec.footnoteEn)}</em></p>
      </div>`
      : "";

    return `
      <section class="menu-section" id="${sec.id}">
        ${renderSectionHeader(sec, filteredItems.length)}
        <ul class="dish-list">
          ${filteredItems
        .map(
          (item) => `
            <li class="dish-item${item.signature ? " is-signature" : ""}">
              <div class="dish-top">
                <div class="dish-names">
                  <span class="dish-name-tr lang-tr-only">${escapeHtml(item.nameTr)}</span>
                  <span class="dish-name-en lang-en-only">${escapeHtml(item.nameEn)}</span>
                  ${renderDishBadges(item)}
                </div>
                <div class="dish-price">${formatPrice(item.try, item.usd)}</div>
              </div>
              <p class="dish-desc-tr lang-tr-only">${escapeHtml(item.descTr)}</p>
              <p class="dish-desc-en lang-en-only">${escapeHtml(item.descEn)}</p>
            </li>`
        )
        .join("")}
        </ul>
        ${footnoteHtml}
      </section>`;
  }

  function renderWinesSection(sec, filteredGroups, totalCount) {
    return `
      <section class="menu-section" id="${sec.id}">
        ${renderSectionHeader(sec, totalCount)}
        <p class="section-intro">
          <span class="lang-tr-only">${escapeHtml(sec.introTr)}</span>
          <em class="lang-en-only"> ${escapeHtml(sec.introEn)}</em>
        </p>
        ${filteredGroups
        .map(
          (grp) => `
          <div class="wine-group">
            <div class="wine-group-head">
              <h3 class="wine-group-title">
                <span class="lang-tr-only">${escapeHtml(grp.titleTr)}</span>
                <span class="lang-tr-only lang-en-only"> / </span>
                <em class="lang-en-only">${escapeHtml(grp.titleEn)}</em>
              </h3>
              <div class="wine-col-head"><strong>KADEH 15 cl</strong>Glass</div>
              <div class="wine-col-head"><strong>ŞİŞE 75 cl</strong>Bottle</div>
            </div>
            ${grp.items
              .map(
                (w) => `
              <div class="wine-row">
                <div>
                  <span class="wine-name">${escapeHtml(w.name)}</span>
                  <span class="wine-origin">${escapeHtml(w.origin)}</span>
                </div>
                <div class="wine-cell">
                  <span class="wine-mobile-label">Kadeh 15 cl:</span>${formatPrice(w.glassTry, w.glassUsd)}
                </div>
                <div class="wine-cell bottle">
                  <span class="wine-mobile-label">Şişe 75 cl:</span>${formatPrice(w.bottleTry, w.bottleUsd)}
                </div>
              </div>`
              )
              .join("")}
          </div>`
        )
        .join("")}
      </section>`;
  }

  function renderSpiritsSection(sec, filteredGroups, totalCount) {
    const footnotesHtml = sec.footnotes
      ? `
      <div class="section-footnote">
        ${sec.footnotes
        .map(
          (f) => `<p><span class="lang-tr-only">${escapeHtml(f.tr)}</span> <em class="lang-en-only">${escapeHtml(f.en)}</em></p>`
        )
        .join("")}
      </div>`
      : "";

    return `
      <section class="menu-section" id="${sec.id}">
        ${renderSectionHeader(sec, totalCount)}
        <div class="spirits-grid">
          ${filteredGroups
        .map(
          (grp) => `
            <div class="spirit-group">
              <h3 class="spirit-group-title">
                <span class="lang-tr-only">${escapeHtml(grp.titleTr)}</span>
                <span class="lang-tr-only lang-en-only"> / </span>
                <em class="lang-en-only">${escapeHtml(grp.titleEn)}</em>
              </h3>
              ${grp.items
              .map(
                (it) => `
                <div class="spirit-row">
                  <div>
                    <span class="spirit-name">${escapeHtml(it.name)}</span>
                    <span class="spirit-measure">${escapeHtml(it.measure)}</span>
                  </div>
                  <div class="spirit-price">${formatPrice(it.try, it.usd)}</div>
                </div>`
              )
              .join("")}
            </div>`
        )
        .join("")}
        </div>
        ${footnotesHtml}
      </section>`;
  }

  function renderGuestInfoSection() {
    const info = DATA.guestInfo;
    const c = DATA.brand.contact;
    return `
      <section class="menu-section" id="bilgilendirme">
        <div class="section-header">
          <div class="section-title-group">
            <img class="section-tulip" src="assets/tulip-icon.png" alt="" aria-hidden="true">
            <h2 class="section-title lang-tr-only">${escapeHtml(info.titleTr)}</h2>
            <h2 class="section-title lang-en-only" style="display:none">${escapeHtml(info.titleEn)}</h2>
            <p class="section-subtitle lang-en-only">${escapeHtml(info.titleEn)}</p>
          </div>
        </div>

        <ul class="info-list">
          ${info.notes
        .map(
          (n) => `
            <li>
              <span class="lang-tr-only">${escapeHtml(n.tr)}</span>
              <span class="en lang-en-only">${escapeHtml(n.en)}</span>
            </li>`
        )
        .join("")}
        </ul>

        <div class="legend-grid">
          ${info.legend
        .map(
          (l) => `
            <div class="legend-item">
              ${l.symbol === "◆"
              ? `<span class="badge-sig">◆</span>`
              : `<span class="badge-diet ${l.symbol === "VG" ? "vg" : "v"}">${escapeHtml(l.symbol)}</span>`
            }
              <span>
                <span class="lang-tr-only">${escapeHtml(l.labelTr)}</span>
                <span class="lang-tr-only lang-en-only"> / </span>
                <em class="lang-en-only">${escapeHtml(l.labelEn)}</em>
              </span>
            </div>`
        )
        .join("")}
        </div>

        <div class="allergen-box">
          <h3>
            <span class="lang-tr-only">${escapeHtml(info.allergensTitleTr)}</span>
            <span class="lang-tr-only lang-en-only"> / </span>
            <em class="lang-en-only">${escapeHtml(info.allergensTitleEn)}</em>
          </h3>
          <p class="lang-tr-only">${escapeHtml(info.allergensTr)}</p>
          <p class="en lang-en-only">${escapeHtml(info.allergensEn)}</p>
        </div>

        <div class="contact-banner">
          <img src="assets/emblem-green.png" alt="MİRAS Amblem">
          <div>
            <h3>M İ R A S</h3>
            <div class="contact-details">
              <div>${escapeHtml(c.address)}</div>
              <div>
                <a href="${c.phoneHref}">${escapeHtml(c.phone)}</a> ·
                <span class="lang-tr-only">Rezervasyon:</span>
                <span class="lang-en-only">Reservations:</span>
                <a href="${c.reservationHref}">${escapeHtml(c.reservation)}</a>
              </div>
              <div>
                Website: <span>${escapeHtml(c.website)}</span> ·
                Instagram: <a href="${c.instagramHref}" target="_blank" rel="noopener">${escapeHtml(c.instagram)}</a>
              </div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function render() {
    const normQuery = normalizeText(state.query.trim());
    const isFiltering = Boolean(normQuery || state.filter !== "all");
    let html = "";
    let totalMatched = 0;

    if (!isFiltering) {
      html += renderStorySection();
    }

    for (const sec of DATA.sections) {
      if (sec.type === "tasting" || sec.type === "dishes") {
        const matched = sec.items.filter(
          (item) =>
            itemMatchesDiet(item, state.filter) &&
            matchesQuery([item.nameTr, item.nameEn, item.descTr, item.descEn, sec.titleTr, sec.titleEn], normQuery)
        );
        if (matched.length > 0) {
          totalMatched += matched.length;
          html += sec.type === "tasting" ? renderTastingSection(sec, matched) : renderDishesSection(sec, matched);
        }
      } else if (sec.type === "wines" || sec.type === "spirits") {
        // Wines & spirits do not carry V/VG/signature badges; hide when a dietary/signature filter is active
        if (state.filter !== "all") continue;

        const matchedGroups = [];
        let sectionCount = 0;
        for (const grp of sec.groups) {
          const items = grp.items.filter((it) =>
            matchesQuery(
              [it.name, it.origin || "", it.measure || "", grp.titleTr, grp.titleEn, sec.titleTr, sec.titleEn],
              normQuery
            )
          );
          if (items.length > 0) {
            matchedGroups.push({ ...grp, items });
            sectionCount += items.length;
          }
        }
        if (matchedGroups.length > 0) {
          totalMatched += sectionCount;
          html +=
            sec.type === "wines"
              ? renderWinesSection(sec, matchedGroups, sectionCount)
              : renderSpiritsSection(sec, matchedGroups, sectionCount);
        }
      }
    }

    if (!isFiltering) {
      html += renderGuestInfoSection();
    }

    els.menuMount.innerHTML = html;

    // Update banner & empty state
    if (isFiltering) {
      els.resultsBanner.classList.add("visible");
      const filterLabels = {
        all: "",
        signature: "◆ Şefin İmzası",
        V: "V Vejetaryen",
        VG: "VG Vegan"
      };
      const parts = [];
      if (filterLabels[state.filter]) parts.push(filterLabels[state.filter]);
      if (state.query.trim()) parts.push(`"${state.query.trim()}"`);
      els.resultsText.textContent = `${totalMatched} sonuç gösteriliyor (${parts.join(" · ")})`;
      els.emptyState.classList.toggle("visible", totalMatched === 0);
    } else {
      els.resultsBanner.classList.remove("visible");
      els.emptyState.classList.remove("visible");
    }

    // Bind lightbox zoom handlers
    els.menuMount.querySelectorAll("[data-zoom-img]").forEach((box) => {
      box.addEventListener("click", () => {
        els.lightboxImg.src = box.getAttribute("data-zoom-img");
        els.lightboxTitle.textContent = box.getAttribute("data-zoom-title");
        els.lightboxSub.textContent = `◆ ${box.getAttribute("data-zoom-sub")}`;
        els.photoModal.classList.add("open");
      });
    });

    setupScrollSpy();
  }

  let observer = null;
  function setupScrollSpy() {
    if (observer) observer.disconnect();
    const sections = els.menuMount.querySelectorAll(".menu-section[id]");
    if (!sections.length) return;

    observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const activeId = visible[0].target.id;
          els.catNav.querySelectorAll(".cat-pill").forEach((pill) => {
            const isActive = pill.getAttribute("data-target") === activeId;
            pill.classList.toggle("active", isActive);
            if (isActive) {
              pill.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }
          });
        }
      },
      { rootMargin: "-160px 0px -65% 0px", threshold: 0.01 }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  function updateLanguage(lang) {
    state.lang = lang;
    document.body.classList.remove("lang-both", "lang-tr", "lang-en");
    document.body.classList.add(`lang-${lang}`);
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === lang);
    });
    // Ensure English section h2 is shown cleanly when pure EN mode is selected
    document.querySelectorAll(".section-title.lang-en-only").forEach((el) => {
      el.style.display = lang === "en" ? "block" : "none";
    });
    document.querySelectorAll(".section-subtitle.lang-en-only").forEach((el) => {
      el.style.display = lang === "en" ? "none" : "";
    });
  }

  function updateCurrency(curr) {
    state.curr = curr;
    document.body.classList.remove("curr-both", "curr-try", "curr-usd");
    document.body.classList.add(`curr-${curr}`);
    document.querySelectorAll("[data-curr]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-curr") === curr);
    });
  }

  function resetAllFilters() {
    state.filter = "all";
    state.query = "";
    els.searchInput.value = "";
    els.searchClear.classList.remove("visible");
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-filter") === "all");
    });
    render();
    updateLanguage(state.lang);
  }

  function bindEvents() {
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => updateLanguage(btn.getAttribute("data-lang")));
    });

    document.querySelectorAll("[data-curr]").forEach((btn) => {
      btn.addEventListener("click", () => updateCurrency(btn.getAttribute("data-curr")));
    });

    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        render();
        updateLanguage(state.lang);
      });
    });

    els.searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      els.searchClear.classList.toggle("visible", state.query.length > 0);
      render();
      updateLanguage(state.lang);
    });

    els.searchClear.addEventListener("click", () => {
      state.query = "";
      els.searchInput.value = "";
      els.searchClear.classList.remove("visible");
      render();
      updateLanguage(state.lang);
      els.searchInput.focus();
    });

    els.resetFiltersBtn.addEventListener("click", resetAllFilters);
    els.emptyResetBtn.addEventListener("click", resetAllFilters);

    els.openCategoriesBtn.addEventListener("click", () => {
      els.catModal.classList.add("open");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        els.catModal.classList.remove("open");
        els.photoModal.classList.remove("open");
      });
    });

    [els.catModal, els.photoModal].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
    });

    els.drawerGrid.addEventListener("click", (e) => {
      const link = e.target.closest("[data-drawer-jump]");
      if (link) {
        if (state.query || state.filter !== "all") resetAllFilters();
        els.catModal.classList.remove("open");
      }
    });

    window.addEventListener(
      "scroll",
      () => {
        els.backTopBtn.classList.toggle("visible", window.scrollY > 450);
      },
      { passive: true }
    );

    els.backTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        els.catModal.classList.remove("open");
        els.photoModal.classList.remove("open");
      }
    });
  }

  buildNavItems();
  bindEvents();
  render();
  updateLanguage("both");
  updateCurrency("both");
})();
