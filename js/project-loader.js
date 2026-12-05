/* Reads project folders from the public source repository. */
window.PORTFOLIO_PROJECTS_READY = (async function () {
  const owner = "AlhNobleman";
  const sourceRepo = "Data-Analytics-Portfolio";
  const api = "https://api.github.com/repos/" + owner + "/" + sourceRepo;
  const existing = Array.isArray(window.PROJECTS) ? window.PROJECTS.slice() : [];
  const treeResponse = await fetch(api + "/git/trees/main?recursive=1", { headers: { Accept: "application/vnd.github+json" } });
  if (!treeResponse.ok) throw new Error("Unable to read the project repository.");
  const treeData = await treeResponse.json();
  if (treeData.truncated) throw new Error("The project repository tree was truncated.");
  const entries = treeData.tree || [];
  const folders = Array.from(new Set(entries.filter(function (item) {
    return item.type === "tree" && item.path.indexOf("/") === -1;
  }).map(function (item) { return item.path; }).filter(function (path) {
    return path.charAt(0) !== "." && path.toLowerCase() !== "assets";
  })));

  function slug(value) {
    return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function titleCase(value) {
    return value.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim()
      .replace(/\b\w/g, function (letter) { return letter.toUpperCase(); });
  }
  function plainText(value) {
    return value.replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/<[^>]*>/g, " ").replace(/[*_>#]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function encodePath(path) { return path.split("/").map(encodeURIComponent).join("/"); }
  function rawUrl(path) {
    return "https://raw.githubusercontent.com/" + owner + "/" + sourceRepo + "/main/" + encodePath(path);
  }
  function repoUrl(path, isFile) {
    return "https://github.com/" + owner + "/" + sourceRepo + "/" +
      (isFile ? "blob/" : "tree/") + "main/" + encodePath(path);
  }
  function referencedPath(project) {
    if (!project.repository) return "";
    try { return decodeURIComponent(new URL(project.repository).pathname).split("/main/")[1] || ""; }
    catch (error) { return ""; }
  }


  // Use the latest commit touching each folder as its latest GitHub update date.
  const dateCacheKey = "portfolio-project-dates-v1";
  let dateCache = {};
  try { dateCache = JSON.parse(localStorage.getItem(dateCacheKey) || "{}"); } catch (error) {}
  const now = Date.now();
  const projectDates = {};
  await Promise.all(folders.map(async function (folder) {
    const cached = dateCache[folder];
    if (cached && now - cached.checkedAt < 21600000) {
      projectDates[folder] = cached.date;
      return;
    }
    try {
      const response = await fetch(api + "/commits?path=" + encodeURIComponent(folder) + "&per_page=1", {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!response.ok) throw new Error("Unable to read project commit date.");
      const commits = await response.json();
      const commit = commits[0] && commits[0].commit;
      const date = commit && ((commit.committer && commit.committer.date) || (commit.author && commit.author.date));
      projectDates[folder] = date || "";
      dateCache[folder] = { date: projectDates[folder], checkedAt: now };
    } catch (error) {
      projectDates[folder] = cached ? cached.date : "";
    }
  }));
  try { localStorage.setItem(dateCacheKey, JSON.stringify(dateCache)); } catch (error) {}

  function folderFor(project) {
    const path = referencedPath(project);
    return path ? path.split("/")[0] : "";
  }
  const additions = [];
  for (const folder of folders) {
    const files = entries.filter(function (item) {
      return item.type === "blob" && item.path.indexOf(folder + "/") === 0;
    }).map(function (item) { return item.path; });
    const lowerFiles = files.map(function (path) { return path.toLowerCase(); });
    let readme = "";
    try {
      const readmeResponse = await fetch(rawUrl(folder + "/README.md"));
      if (readmeResponse.ok) readme = await readmeResponse.text();
    } catch (error) {}

    const lowerText = (readme + " " + folder).toLowerCase();
    const tools = [];
    if (lowerFiles.some(function (path) { return /\.(xlsx|xlsm|xls)$/.test(path); }) ||
        /microsoft excel|pivot ?tables?|excel dashboard/.test(lowerText)) tools.push("Excel");
    if (lowerFiles.some(function (path) { return path.endsWith(".sql"); }) ||
        /\bsql\b|mysql/.test(lowerText)) tools.push("SQL");
    if (lowerFiles.some(function (path) { return path.endsWith(".pbix"); }) ||
        /\bpower bi\b/.test(lowerText)) tools.push("Power BI");
    if (lowerFiles.some(function (path) { return /\.(twb|twbx)$/.test(path); }) ||
        /\btableau\b/.test(lowerText)) tools.push("Tableau");
    if (lowerFiles.some(function (path) { return path.endsWith(".py"); }) ||
        /\bpython\b/.test(lowerText)) tools.push("Python");

    const categories = [];
    if (tools.includes("Excel")) categories.push("Excel");
    if (tools.includes("SQL")) categories.push("SQL");
    if (tools.includes("Power BI")) categories.push("Power BI");
    if (tools.includes("Tableau") ||
        (tools.includes("Python") && /matplotlib|seaborn|plotly|visuali[sz]ation|chart|dashboard/.test(lowerText))) {
      categories.push("Visualization");
    }
    if (!categories.length) categories.push("Others");

    const title = titleCase(folder);
    const firstDescription = readme.split(/\r?\n/).map(function (line) { return line.trim(); })
      .find(function (line) { return line.length > 35 && !/^#|^!|^\||^[-*]/.test(line); });
    const description = plainText(firstDescription ||
      ("Completed portfolio project covering " + (tools.join(", ") || "data analysis") + ".")).slice(0, 260);
    const imageCandidates = files.filter(function (path) {
      return /\.(png|jpe?g|webp)$/i.test(path) && /(dashboard|screenshot|gallery|preview)/i.test(path);
    });
    const preview = imageCandidates.find(function (path) { return /dashboard/i.test(path); }) || imageCandidates[0] || "";
    const image = preview ? rawUrl(preview) : "";
    const projectUrl = repoUrl(folder, false);

    const related = existing.concat(additions).filter(function (project) {
      const path = referencedPath(project);
      return path === folder || path.indexOf(folder + "/") === 0;
    });
    if (!related.some(function (project) { return project.category === "Full Projects"; })) {
      additions.push({
        id: slug(folder) + "-full", title: title, category: "Full Projects", year: "Auto-added",
        description: description, tools: tools, skills: tools.map(function (tool) { return tool + " analysis"; }),
        overview: description, businessProblem: "See the project README for its business context and problem statement.",
        objectives: ["See the project README for the documented objectives."],
        process: ["See the project README and project files for the full analytical workflow."],
        findings: ["Refer to the project's README for documented findings."],
        recommendations: ["Review the project's documented findings and assumptions before applying them to a business decision."],
        image: image, repository: projectUrl, liveUrl: ""
      });
    }

    for (const category of categories) {
      const alreadyListed = existing.concat(additions).some(function (project) {
        const path = referencedPath(project);
        return project.category === category && (path === folder || path.indexOf(folder + "/") === 0);
      });
      if (alreadyListed) continue;
      const matches = {
        "Excel": /\.(xlsx|xlsm|xls)$/, "SQL": /\.sql$/, "Power BI": /\.pbix$/,
        "Visualization": /\.(twb|twbx|py)$/, "Others": /.*/
      };
      let candidate = files.find(function (path) { return matches[category].test(path.toLowerCase()); });
      if (!candidate && category === "Visualization") {
        candidate = files.find(function (path) { return /\.(png|jpe?g|webp)$/i.test(path); });
      }
      const nested = candidate ? candidate.slice(0, candidate.lastIndexOf("/")) : folder;
      const componentUrl = candidate && nested !== folder ? repoUrl(nested, false) :
        candidate ? repoUrl(candidate, true) : projectUrl;
      const label = category === "Visualization" && tools.includes("Tableau") ? "Tableau / Visualization" : category;
      additions.push({
        id: slug(folder) + "-" + slug(category), title: title + " — " + label, category: category,
        year: "Auto-added", description: "The " + label + " workstream from the " + title + " end-to-end project.",
        tools: category === "Visualization" ? tools.filter(function (tool) { return tool === "Tableau" || tool === "Python"; }) : [category],
        skills: [category + " analysis", "Project documentation"],
        overview: "A focused view of the " + label + " component within the wider " + title + " project.",
        businessProblem: "This component contributes to the wider project documented in the project folder.",
        objectives: ["Explore the " + label + " work completed in this project."],
        process: ["Open the linked project folder or file to inspect this workstream."],
        findings: ["See the full project README for findings and context."],
        recommendations: ["Interpret this component as part of the end-to-end project."],
        image: image, repository: componentUrl, liveUrl: ""
      });
    }
  }

  const allProjects = existing.concat(additions);
  allProjects.forEach(function (project) {
    const folder = folderFor(project);
    project.uploadedAt = folder && projectDates[folder] ? (Date.parse(projectDates[folder]) || 0) : 0;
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