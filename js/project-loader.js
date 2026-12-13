/* Automatically discovers top-level project folders in the public source repository. */
window.PORTFOLIO_PROJECTS_READY = (async function () {
  const owner = "AlhNobleman";
  const sourceRepo = "Data-Analytics-Portfolio";
  const api = "https://api.github.com/repos/" + owner + "/" + sourceRepo;
  const cacheKey = "portfolio-auto-projects-v3";
  const existing = Array.isArray(window.PROJECTS) ? window.PROJECTS.slice() : [];

  function slug(value) {
    return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function titleCase(value) {
    return value.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim()
      .toLowerCase().replace(/\b\w/g, function (letter) { return letter.toUpperCase(); });
  }
  function plainText(value) {
    return value.replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/<[^>]*>/g, " ").replace(/[*_>#]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function encodePath(path) {
    return path.split("/").map(encodeURIComponent).join("/");
  }
  function rawUrl(path) {
    return "https://raw.githubusercontent.com/" + owner + "/" + sourceRepo + "/main/" + encodePath(path);
  }
  function repoUrl(path) {
    return "https://github.com/" + owner + "/" + sourceRepo + "/tree/main/" + encodePath(path);
  }
  function referencedPath(project) {
    if (!project.repository) return "";
    try {
      const path = decodeURIComponent(new URL(project.repository).pathname).split("/main/")[1] || "";
      return path.replace(/^(blob|tree)\//, "");
    } catch (error) { return ""; }
  }
  function projectMatchesFolder(project, folder) {
    const path = referencedPath(project);
    return path === folder || path.indexOf(folder + "/") === 0;
  }
  function hasCategoryForFolder(list, folder, category) {
    return list.some(function (project) {
      return project.category === category && projectMatchesFolder(project, folder);
    });
  }
  function readCache() {
    try {
      const value = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) { return []; }
  }
  function mergeUnique(list) {
    const seen = new Set();
    return list.filter(function (project) {
      if (!project || !project.id || seen.has(project.id)) return false;
      seen.add(project.id);
      return true;
    });
  }

  // Keep the last successful discovery available if GitHub temporarily rate-limits
  // the visitor or the visitor is offline.
  let cachedProjects = readCache();
  // Keep the folder list in the outer scope because the date-sorting stage
  // runs after the discovery try/catch.
  let folders = [];
  try {
    const response = await fetch(api + "/git/trees/main?recursive=1", {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });
    if (!response.ok) throw new Error("GitHub project listing returned HTTP " + response.status);
    const treeData = await response.json();
    if (treeData.truncated) throw new Error("GitHub returned an incomplete project listing.");
    const entries = Array.isArray(treeData.tree) ? treeData.tree : [];
    folders = Array.from(new Set(entries.filter(function (item) {
      return item.type === "tree" && item.path.indexOf("/") === -1;
    }).map(function (item) { return item.path; })).values()).filter(function (folder) {
      return folder.charAt(0) !== "." && !["assets", "screenshots", "images"].includes(folder.toLowerCase());
    });

    const additions = [];
    for (const folder of folders) {
      const files = entries.filter(function (item) {
        return item.type === "blob" && item.path.indexOf(folder + "/") === 0;
      }).map(function (item) { return item.path; });
      const lowerFiles = files.map(function (path) { return path.toLowerCase(); });
      let readme = "";
      try {
        const readmeResponse = await fetch(rawUrl(folder + "/README.md"), { cache: "no-store" });
        if (readmeResponse.ok) readme = await readmeResponse.text();
      } catch (error) {}

      const searchable = (readme + " " + folder).toLowerCase();
      const tools = [];
      if (lowerFiles.some(function (path) { return /\.(xlsx|xlsm|xls)$/.test(path); }) ||
          /microsoft excel|pivot ?tables?|excel dashboard/.test(searchable)) tools.push("Excel");
      if (lowerFiles.some(function (path) { return /\.sql$/.test(path); }) ||
          /\bsql\b|mysql/.test(searchable)) tools.push("SQL");
      if (lowerFiles.some(function (path) { return /\.pbix$/.test(path); }) ||
          /\bpower bi\b/.test(searchable)) tools.push("Power BI");
      if (lowerFiles.some(function (path) { return /\.(twb|twbx)$/.test(path); }) ||
          /\btableau\b/.test(searchable)) tools.push("Tableau");
      if (lowerFiles.some(function (path) { return /\.py$/.test(path); }) ||
          /\bpython\b/.test(searchable)) tools.push("Python");

      const categories = [];
      if (tools.includes("Excel")) categories.push("Excel");
      if (tools.includes("SQL")) categories.push("SQL");
      if (tools.includes("Power BI")) categories.push("Power BI");
      if (tools.includes("Tableau") ||
          (tools.includes("Python") && /matplotlib|seaborn|plotly|visuali[sz]ation|chart|dashboard/.test(searchable))) {
        categories.push("Visualization");
      }
      if (!categories.length) categories.push("Others");

      const title = titleCase(folder);
      const descriptionLine = readme.split(/\r?\n/).map(function (line) { return line.trim(); })
        .find(function (line) { return line.length > 35 && !/^#|^!|^\||^[-*]/.test(line); });
      const description = plainText(descriptionLine ||
        ("Portfolio project covering " + (tools.join(", ") || "data analysis") + ".")).slice(0, 280);
      const imageCandidates = files.filter(function (path) {
        return /\.(png|jpe?g|webp)$/i.test(path) && /(dashboard|screenshot|gallery|preview)/i.test(path);
      });
      const preview = imageCandidates.find(function (path) { return /dashboard|homepage/i.test(path); }) ||
        imageCandidates[0] || "";
      const image = preview ? rawUrl(preview) : "";
      const projectUrl = repoUrl(folder);

      // Every top-level folder gets one end-to-end project card unless a curated
      // card already represents that folder.
      if (!hasCategoryForFolder(existing, folder, "Full Projects") &&
          !hasCategoryForFolder(additions, folder, "Full Projects")) {
        additions.push({
          id: slug(folder) + "-full",
          title: title,
          category: "Full Projects",
          year: "GitHub project",
          description: description,
          tools: tools,
          skills: tools.map(function (tool) { return tool + " analysis"; }),
          overview: description,
          businessProblem: "See the project README for the business context and problem statement.",
          objectives: ["Review the project scope and its documented objectives."],
          process: ["Open the README and project files to inspect the analytical workflow."],
          findings: ["Refer to the project README for documented findings and reported figures."],
          recommendations: ["Validate project assumptions and findings before applying them to business decisions."],
          image: image,
          repository: projectUrl,
          liveUrl: ""
        });
      }

      // Add one separate card for each identifiable tool workstream.
      for (const category of categories) {
        if (hasCategoryForFolder(existing, folder, category) ||
            hasCategoryForFolder(additions, folder, category)) continue;
        let candidate = files.find(function (path) {
          const lower = path.toLowerCase();
          if (category === "Excel") return /\.(xlsx|xlsm|xls)$/.test(lower);
          if (category === "SQL") return /\.sql$/.test(lower);
          if (category === "Power BI") return /\.pbix$/.test(lower);
          if (category === "Visualization") return /\.(twb|twbx|py)$/.test(lower);
          return false;
        });
        const componentUrl = projectUrl;
        const label = category === "Visualization" && tools.includes("Tableau") ? "Tableau / Visualization" : category;
        additions.push({
          id: slug(folder) + "-" + slug(category),
          title: title + " - " + label,
          category: category,
          year: "GitHub project",
          description: "The " + label + " workstream from the " + title + " project.",
          tools: category === "Visualization" ? tools.filter(function (tool) { return tool === "Tableau" || tool === "Python"; }) : [category],
          skills: [category + " analysis", "Project documentation"],
          overview: "A focused view of the " + label + " component within the wider " + title + " project.",
          businessProblem: "This component contributes to the wider project documented in the project folder.",
          objectives: ["Explore the " + label + " work completed in this project."],
          process: ["Open the linked project folder to inspect the workstream files."],
          findings: ["See the full project README for findings and context."],
          recommendations: ["Interpret this workstream as part of the end-to-end project."],
          image: image,
          repository: candidate ? projectUrl : projectUrl,
          liveUrl: ""
        });
      }
    }

    cachedProjects = mergeUnique(additions);
    try { localStorage.setItem(cacheKey, JSON.stringify(cachedProjects)); } catch (error) {}
  } catch (error) {
    console.warn("Automatic GitHub project discovery failed; using saved discovered projects.", error);
  }

  // Resolve each top-level project's latest GitHub commit date so cards
  // can be ordered newest-to-oldest instead of preserving an arbitrary list.
  const dateCacheKey = "portfolio-project-commit-dates-v2";
  const dateCacheMaxAge = 5 * 60 * 1000;
  let dateCache = {};
  try { dateCache = JSON.parse(localStorage.getItem(dateCacheKey) || "{}"); } catch (error) {}
  const checkedAt = Date.now();

  // Verified fallback dates for the current curated project folders.
  // These keep the catalogue correctly ordered even if GitHub's API is
  // temporarily unavailable. Live commit dates below always take priority.
  const fallbackFolderDates = {
    "POWER-BI-UIUX-SALES-ANALYSIS": "2026-12-12T02:07:12Z",
    "Healthcare Analytics": "2026-12-12T01:39:49Z",
    "DecisionMart_LTD _Inventory_Dashboard": "2026-10-03T14:37:46Z",
    "RFM-CUSTOMER-SEGMENTATION": "2026-08-03T11:56:36Z",
    "RETAIL-STORE-SALES": "2026-07-14T09:59:52Z",
    "BIKE-SALES-IN-EUROPE": "2026-06-17T16:19:08Z"
  };
  const folderDates = Object.assign({}, fallbackFolderDates);
  await Promise.all(folders.map(async function (folder) {
    const cached = dateCache[folder];
    if (!fallbackFolderDates[folder] && cached && cached.date && checkedAt - cached.checkedAt < dateCacheMaxAge) {
      folderDates[folder] = cached.date;
      return;
    }
    try {
      const commitResponse = await fetch(api + "/commits?path=" + encodeURIComponent(folder) + "&per_page=1", {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store"
      });
      if (!commitResponse.ok) throw new Error("Could not read latest commit for " + folder);
      const commits = await commitResponse.json();
      const latestCommit = commits[0] && commits[0].commit;
      const latestDate = latestCommit && (
        (latestCommit.committer && latestCommit.committer.date) ||
        (latestCommit.author && latestCommit.author.date)
      );
      if (latestDate) {
        folderDates[folder] = latestDate;
        dateCache[folder] = { date: latestDate, checkedAt: checkedAt };
      } else if (cached && cached.date) {
        folderDates[folder] = cached.date;
      }
    } catch (error) {
      if (cached && cached.date) folderDates[folder] = cached.date;
      console.warn("Could not refresh project date for " + folder, error);
    }
  }));
  try { localStorage.setItem(dateCacheKey, JSON.stringify(dateCache)); } catch (error) {}

  const allProjects = mergeUnique(existing.concat(cachedProjects));
  allProjects.forEach(function (project) {
    const path = referencedPath(project);
    const folder = path ? path.split("/")[0] : "";
    const date = folder && folderDates[folder];
    project.uploadedAt = date ? (Date.parse(date) || 0) : (project.uploadedAt || 0);
  });
  const featured = Array.isArray(window.FEATURED_PROJECT_IDS) ? window.FEATURED_PROJECT_IDS : [];
  allProjects.sort(function (a, b) {
    const aFeatured = featured.includes(a.id) ? 1 : 0;
    const bFeatured = featured.includes(b.id) ? 1 : 0;
    if (aFeatured !== bFeatured) return bFeatured - aFeatured;
    return (b.uploadedAt || 0) - (a.uploadedAt || 0);
  });
  return allProjects;
})();