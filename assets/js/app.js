(function () {
  const data = window.PROFILE_DATA;
  let lang = "zh";
  let filter = "all";
  let query = "";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.add("hidden"), 2200);
  }

  function buildBibtex(pub) {
    const firstLast = (pub.authors[0] || "Wang").split(" ").slice(-1)[0].toLowerCase();
    const key = `${firstLast}${pub.year}_${pub.id}`;
    const authors = pub.authors.join(" and ");
    if (pub.type === "conference") {
      return `@inproceedings{${key},\n  author={${authors}},\n  title={${pub.title}},\n  booktitle={${pub.venue}},\n  year={${pub.year}},\n  pages={${pub.pages}},\n  doi={${pub.doi}}\n}`;
    }
    const volLine = pub.volume ? `\n  volume={${pub.volume}},` : "";
    const numLine = pub.issue ? `\n  number={${pub.issue}},` : "";
    return `@article{${key},\n  author={${authors}},\n  title={${pub.title}},\n  journal={${pub.venue}},${volLine}${numLine}\n  pages={${pub.pages}},\n  year={${pub.year}},\n  doi={${pub.doi}}\n}`;
  }

  function render() {
    const d = data[lang];
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = lang === "zh"
      ? "汪冰滢 (Bingying Wang) · Research Profile"
      : "Bingying Wang · Research Profile";

    $("#sb-name").textContent = d.name;
    $("#sb-subname").textContent = d.nameEn;
    $("#sb-role").textContent = d.title;
    $("#sb-aff").textContent = `${d.affiliation} · ${d.team}`;
    $("#sb-loc").textContent = d.location;
    $("#sb-email").href = `mailto:${data.email}`;
    $("#sb-email span:last-child").textContent = data.email;

    $$("[data-nav]").forEach((el) => {
      const k = el.getAttribute("data-nav");
      if (d.nav[k]) el.textContent = d.nav[k];
    });
    $$("[data-label]").forEach((el) => {
      const k = el.getAttribute("data-label");
      if (d.labels[k]) el.textContent = d.labels[k];
    });

    $("#lang-toggle").textContent = lang === "zh" ? "English" : "中文";
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    $("#theme-toggle").textContent = isDark
      ? (lang === "zh" ? "☀ 浅色" : "☀ Light")
      : (lang === "zh" ? "🌙 深色" : "🌙 Dark");

    $("#metrics-grid").innerHTML = [
      { v: data.stats.totalPapers, l: d.labels.totalPubs },
      { v: data.stats.journalPapers, l: d.labels.journalCount },
      { v: `${data.stats.citations}+`, l: d.labels.totalCites },
      { v: "NSFC", l: lang === "zh" ? "国家自然科学基金青年项目" : "NSFC Youth Grant (PI)" }
    ]
      .map((m) => `<div class="metric-tile"><div class="metric-val">${m.v}</div><div class="metric-lbl">${m.l}</div></div>`)
      .join("");

    $("#bio-text").innerHTML = d.bio.map((p) => `<p>${p}</p>`).join("");
    $("#research-pills").innerHTML = d.researchTags.map((t) => `<span class="pill">${t}</span>`).join("");

    $("#work-list").innerHTML = d.work
      .map(
        (w) => `<div class="entry"><div class="entry-meta">${w.period}</div><div class="entry-title">${w.org} · ${w.role}</div><div class="entry-sub">${w.detail}</div></div>`
      )
      .join("");

    $("#edu-list").innerHTML = d.education
      .map(
        (e) => `<div class="entry"><div class="entry-meta">${e.period}</div><div class="entry-title">${e.org}</div><div class="entry-sub">${e.role}｜${e.detail}</div></div>`
      )
      .join("");

    $("#project-list").innerHTML = d.projects
      .map(
        (p) => `<div class="entry"><div class="entry-meta">${p.period} · ${p.role}</div><div class="entry-title">${p.title}</div><div class="entry-sub">${p.detail}</div></div>`
      )
      .join("");

    $("#patent-list").innerHTML = d.patents
      .map(
        (pt) => `<div class="entry"><div class="entry-meta">${pt.type} · ${pt.number} · ${pt.year}</div><div class="entry-title">${pt.title}</div><div class="entry-sub">${pt.authors}</div></div>`
      )
      .join("");

    $("#service-grid").innerHTML = d.services
      .map(
        (s) => `<div class="srv-item"><div class="srv-role">${s.role}</div><div class="srv-meta">${s.period} · ${s.category}</div></div>`
      )
      .join("");

    $("#pub-sub").textContent = d.labels.pubSubtitle;
    $("#pub-search").placeholder = d.labels.searchPlaceholder;
    $("#footer-note").textContent = d.labels.footerNote;
    $("#footer-year").textContent = new Date().getFullYear();

    renderFilters();
    renderPubs();
  }

  function renderFilters() {
    const l = data[lang].labels;
    const opts = [
      { k: "all", t: l.filterAll },
      { k: "journal", t: l.filterJournal },
      { k: "early", t: l.filterEarly },
      { k: "conference", t: l.filterConf }
    ];
    $("#pub-filters").innerHTML = opts
      .map((o) => `<button type="button" class="f-btn ${filter === o.k ? "active" : ""}" data-f="${o.k}">${o.t}</button>`)
      .join("");

    $$("#pub-filters .f-btn").forEach((b) => {
      b.addEventListener("click", () => {
        filter = b.getAttribute("data-f");
        renderFilters();
        renderPubs();
      });
    });
  }

  function renderPubs() {
    const q = query.trim().toLowerCase();
    const list = data.publications.filter((p) => {
      if (filter !== "all" && p.type !== filter) return false;
      if (!q) return true;
      return `${p.title} ${p.venue} ${p.authors.join(" ")} ${p.year} ${p.doi}`.toLowerCase().includes(q);
    });

    if (!list.length) {
      $("#pub-cards").innerHTML = `<div class="bento-card">${lang === "zh" ? "暂无匹配论文。" : "No matching publications."}</div>`;
      return;
    }

    const chipCls = {
      journal: { cls: "chip-journal", zh: "期刊论文", en: "Journal" },
      early: { cls: "chip-early", zh: "Early Access", en: "Early Access" },
      conference: { cls: "chip-conf", zh: "国际会议", en: "Conference" }
    };

    $("#pub-cards").innerHTML = list
      .map((p) => {
        const c = chipCls[p.type];
        const authorsHtml = p.authors.map((a) => (a === "Bingying Wang" ? `<strong>${a}</strong>` : a)).join(", ");
        const volInfo =
          p.type === "early"
            ? "Early Access"
            : [p.volume ? `vol. ${p.volume}` : "", p.issue ? `no. ${p.issue}` : "", p.pages ? `pp. ${p.pages}` : ""]
                .filter(Boolean)
                .join(", ");
        const citeHtml =
          p.citations > 0
            ? `<span class="tag-chip chip-year">${lang === "zh" ? `引用 ${p.citations}` : `Cited ${p.citations}`}</span>`
            : "";
        return `
        <article class="pub-card">
          <div class="pub-row-top">
            <span class="tag-chip ${c.cls}">${c[lang]}</span>
            <span class="tag-chip chip-year">${p.year}</span>
            <span class="tag-chip chip-year">${p.venueShort}</span>
            ${citeHtml}
          </div>
          <h3 class="pub-title">${p.title}</h3>
          <div class="pub-authors">${authorsHtml}</div>
          <div class="pub-venue"><em>${p.venue}</em>${volInfo ? `, ${volInfo}` : ""}, ${p.year}.</div>
          <div class="pub-links">
            <a class="mini-btn" href="${p.url}" target="_blank" rel="noopener">IEEE Xplore ↗</a>
            <a class="mini-btn" href="https://doi.org/${p.doi}" target="_blank" rel="noopener">DOI: ${p.doi}</a>
            <button type="button" class="mini-btn" data-bib="${p.id}">${data[lang].labels.copyBib}</button>
          </div>
        </article>`;
      })
      .join("");

    $$("[data-bib]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pub = data.publications.find((x) => x.id === btn.getAttribute("data-bib"));
        if (!pub) return;
        const bib = buildBibtex(pub);
        try {
          await navigator.clipboard.writeText(bib);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = bib;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        showToast(lang === "zh" ? "已复制 BibTeX 到剪贴板" : "BibTeX copied to clipboard");
      });
    });
  }

  $("#lang-toggle").addEventListener("click", () => {
    lang = lang === "zh" ? "en" : "zh";
    render();
  });

  $("#theme-toggle").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    render();
  });

  $("#pub-search").addEventListener("input", (e) => {
    query = e.target.value;
    renderPubs();
  });

  render();
})();
