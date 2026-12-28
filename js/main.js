(async () => {
  const config = window.PORTFOLIO_CONFIG || {};

  let projects = Array.isArray(window.PROJECTS) ? window.PROJECTS.slice() : [];
  const sortProjects = (items) => {
    const featured = Array.isArray(window.FEATURED_PROJECT_IDS) ? window.FEATURED_PROJECT_IDS : [];
    return items.slice().sort((a, b) => {
      const aFeatured = featured.includes(a.id) ? 1 : 0;
      const bFeatured = featured.includes(b.id) ? 1 : 0;
      if (aFeatured !== bFeatured) return bFeatured - aFeatured;
      return (b.uploadedAt || 0) - (a.uploadedAt || 0);
    });
  };
  // Render the saved project catalogue immediately. Live GitHub discovery
  // is applied after the page is interactive, so a slow network request
  // cannot leave the project section looking empty on first load.
  const projectDiscovery = window.PORTFOLIO_PROJECTS_READY;
  const categories = ["Full Projects", "Excel", "Power BI", "SQL", "Visualization", "Others"];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Apply editable profile links from js/config.js.
  $$("[data-link]").forEach((el) => {
    const key = el.dataset.link;
    const value = config[key];
    if (key === "email") {
      if (value) el.href = `mailto:${value}`;
      else el.hidden = true;
    } else if (key === "cv") {
      if (config.cvUrl) {
        el.href = config.cvUrl;
        el.setAttribute("download", "");
      } else {
        el.hidden = true;
      }
    } else if (value) {
      el.href = value;
    }
  });

  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  // Mobile navigation.
  const menuToggle = $(".menu-toggle");
  const nav = $("#primary-nav");
  menuToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  $$("#primary-nav a").forEach((link) => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }));

  // Light / dark theme, remembering the visitor's choice when storage is available.
  const themeButton = $("#theme-toggle");
  let savedTheme = "";
  try { savedTheme = localStorage.getItem("portfolio-theme") || ""; } catch (_) {}
  if (savedTheme === "dark") document.body.classList.add("dark");
  const updateThemeButton = () => {
    const dark = document.body.classList.contains("dark");
    if (themeButton) {
      themeButton.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      themeButton.title = dark ? "Switch to light theme" : "Switch to dark theme";
      $(".theme-glyph", themeButton).textContent = dark ? "☀" : "☾";
    }
  };
  updateThemeButton();
  themeButton?.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    try { localStorage.setItem("portfolio-theme", document.body.classList.contains("dark") ? "dark" : "light"); } catch (_) {}
    updateThemeButton();
  });

  // Project library: category counts, category filtering and text search.
  const filtersEl = $("#project-filters");
  const grid = $("#projects-grid");
  const searchInput = $("#project-search");
  const totalEl = $("#project-total");
  const emptyState = $("#empty-state");
  let activeCategory = "All Projects";
  let searchTerm = "";

  const categoryFor = (project) => categories.includes(project.category) ? project.category : "Others";
  const countFor = (category) => category === "All Projects"
    ? projects.length
    : projects.filter((project) => categoryFor(project) === category).length;

  // Delegate category clicks from the filter container so dynamically
  // rendered buttons respond reliably to taps on mobile browsers.
  filtersEl?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button || !filtersEl.contains(button)) return;
    event.preventDefault();
    activeCategory = button.dataset.category;
    renderFilters();
    renderProjects();
  });

  function renderFilters() {
    if (!filtersEl) return;
    const labels = ["Full Projects", "Excel", "Power BI", "SQL", "Visualization", "Others"];
    filtersEl.innerHTML = labels.map((category) => {
      const active = category === activeCategory;
      return `<button class="filter-button${active ? " active" : ""}" type="button" data-category="${category}" aria-pressed="${active}">${category}<span class="filter-count">${countFor(category)}</span></button>`;
    }).join("");

  }

  function thumb(project) {
    if (project.image) return `<img src="${project.image}" alt="${project.title} project preview" loading="lazy">`;
    const bars = [35, 68, 48, 82, 58, 92].map((height) => `<i style="height:${height}%"></i>`).join("");
    const label = project.category === "SQL" ? "QUERY WORKSPACE" : project.category.toUpperCase() + " / PROJECT PREVIEW";
    return `<div class="thumb-art" aria-hidden="true"><div class="thumb-top"><span>${label}</span><span>SM / 01</span></div><div class="thumb-bars">${bars}</div><div class="thumb-foot"><i></i><i></i><i></i></div></div>`;
  }

  function renderProjects() {
    if (!grid) return;
    const visible = sortProjects(projects).filter((project) => {
      const categoryMatch = activeCategory === "All Projects" || categoryFor(project) === activeCategory;
      const haystack = [project.title, project.description, project.category, ...(project.tools || []), ...(project.skills || [])].join(" ").toLowerCase();
      return categoryMatch && haystack.includes(searchTerm);
    });
    if (totalEl) totalEl.textContent = `${visible.length} PROJECT${visible.length === 1 ? "" : "S"}`;
    if (emptyState) emptyState.hidden = visible.length > 0;
    grid.innerHTML = visible.map((project, index) => {
      const tags = (project.tools || []).slice(0, 3).map((tool) => `<span>${tool}</span>`).join("");
      const repo = project.repository ? `<a href="${project.repository}" target="_blank" rel="noopener noreferrer">GitHub repository ↗</a>` : "";
      return `<article class="project-card" style="animation-delay:${Math.min(index * 45, 180)}ms">
        <div class="project-thumb">${thumb(project)}</div>
        <div class="project-card-body">
          <div class="project-meta"><span class="project-category">${categoryFor(project).toUpperCase()}</span><span class="project-year">${project.year || "Ongoing"}</span></div>
          <h3>${project.title}</h3>
          <p class="project-description">${project.description || ""}</p>
          <div class="project-tags">${tags}</div>
          <div class="project-links"><button type="button" data-project-id="${project.id}">View details ↗</button>${repo}</div>
        </div>
      </article>`;
    }).join("");
    $("[data-project-id]", grid).forEach((button) => button.addEventListener("click", () => openProject(button.dataset.projectId)));
  }

  // Paint the project catalogue as soon as the renderer is ready.
  // Other page features must not be able to delay or prevent the first project view.
  renderFilters();
  renderProjects();

  searchInput?.addEventListener("input", (event) => {
    searchTerm = event.target.value.trim().toLowerCase();
    renderProjects();
  });

  // Accessible project details dialog.
  const dialog = $("#project-dialog");
  const dialogContent = $("#dialog-content");
  const closeDialog = () => dialog?.close();
  $("#dialog-close")?.addEventListener("click", closeDialog);
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  function openProject(id) {
    const project = projects.find((item) => item.id === id);
    if (!project || !dialog || !dialogContent) return;
    const list = (items) => Array.isArray(items) && items.length
      ? `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`
      : "<p>Details will be added as this project develops.</p>";
    const image = project.image ? `<img class="dialog-visual" src="${project.image}" alt="${project.title} screenshot">` : "";
    const tools = (project.tools || []).join(" · ");
    const skills = (project.skills || []).join(" · ");
    const repo = project.repository ? `<a class="button button-accent" href="${project.repository}" target="_blank" rel="noopener noreferrer">GitHub repository ↗</a>` : "";
    const live = project.liveUrl ? `<a class="button button-outline" href="${project.liveUrl}" target="_blank" rel="noopener noreferrer">View live project ↗</a>` : "";
    dialogContent.innerHTML = `<div class="dialog-content">
      <p class="eyebrow">${categoryFor(project)} · ${project.year || "Ongoing"}</p>
      <h2 id="dialog-title">${project.title}</h2>
      <p>${project.overview || project.description || ""}</p>${image}
      <h3>Business problem</h3><p>${project.businessProblem || "Project context will be documented here."}</p>
      <h3>Project objectives</h3>${list(project.objectives)}
      <h3>Tools and technologies</h3><p>${tools || "To be documented."}</p>
      <h3>Skills demonstrated</h3><p>${skills || "To be documented."}</p>
      <h3>Analytical process</h3>${list(project.process)}
      <h3>Key findings</h3>${list(project.findings)}
      <h3>Recommendations / next steps</h3>${list(project.recommendations)}
      <div class="dialog-links">${repo}${live}</div>
    </div>`;
    dialog.showModal();
  }

  // Certifications are also centrally managed in js/config.js.
  const certContainer = $("#certification-list");
  const certifications = Array.isArray(window.CERTIFICATIONS) ? window.CERTIFICATIONS : [];
  const certificateDialog = $("#certificate-dialog");
  const certificatePreview = $("#certificate-preview-image");
  const certificateTitle = $("#certificate-dialog-title");
  const closeCertificateDialog = () => certificateDialog?.close();
  $("#certificate-dialog-close")?.addEventListener("click", closeCertificateDialog);
  certificateDialog?.addEventListener("click", (event) => {
    if (event.target === certificateDialog) closeCertificateDialog();
  });
  certificatePreview?.addEventListener("contextmenu", (event) => event.preventDefault());
  certificatePreview?.addEventListener("dragstart", (event) => event.preventDefault());

  if (certContainer) {
    certContainer.innerHTML = certifications.length ? certifications.map((cert) => {
      const verify = cert.verificationUrl
        ? `<a class="cert-verify" href="${cert.verificationUrl}" target="_blank" rel="noopener noreferrer">Verify certificate ↗</a>`
        : "";
      return `<article class="cert-card">
        <button class="cert-preview-button" type="button" data-certificate-id="${cert.id}" aria-label="View ${cert.name}">
          ${cert.image.toLowerCase().endsWith(".pdf") ? '<span class="cert-pdf-placeholder" aria-hidden="true">PDF</span>' : '<img src="' + cert.image + '" alt="' + cert.name + ' preview" loading="lazy" draggable="false">'}
          <span>View certificate</span>
        </button>
        <div class="cert-card-copy"><span class="cert-kicker">CERTIFICATION</span><h3>${cert.name}</h3><p>${cert.issuer || ""}</p><span class="cert-date">${cert.date || ""}</span>${verify}</div>
      </article>`;
    }).join("") : "<p class='section-intro'>Certification details will be added here as they are verified.</p>";

    $("[data-certificate-id]", certContainer).forEach((button) => {
      button.addEventListener("click", () => {
        const cert = certifications.find((item) => item.id === button.dataset.certificateId);
        if (!cert || !certificateDialog || !certificatePreview || !certificateTitle) return;
        certificateTitle.textContent = cert.name;
        const pdfPreview = $("#certificate-preview-pdf");
        if (cert.image.toLowerCase().endsWith(".pdf")) {
          certificatePreview.hidden = true;
          if (pdfPreview) { pdfPreview.hidden = false; pdfPreview.src = cert.image + "#toolbar=0&navpanes=0"; }
        } else {
          if (pdfPreview) { pdfPreview.hidden = true; pdfPreview.removeAttribute("src"); }
          certificatePreview.hidden = false;
          certificatePreview.src = cert.image;
          certificatePreview.alt = cert.name + " full certificate preview";
        }
        certificateDialog.showModal();
      });
    });
  }

  // Always show the saved catalogue immediately, with All Projects selected.
  // GitHub discovery can then enrich and refresh the list in the background.
  renderFilters();
  renderProjects();

  if (projectDiscovery && typeof projectDiscovery.then === "function") {
    projectDiscovery.then((discoveredProjects) => {
      if (!Array.isArray(discoveredProjects)) return;
      projects = sortProjects(discoveredProjects);
      window.PROJECTS = projects;
      renderFilters();
      renderProjects();
    }).catch((error) => {
      console.warn("Live project discovery failed; keeping the saved portfolio catalogue.", error);
    });
  }
})();