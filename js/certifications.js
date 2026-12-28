(() => {
  "use strict";

  const list = document.getElementById("certification-list");
  if (!list) return;

  const configured = Array.isArray(window.CERTIFICATIONS) ? window.CERTIFICATIONS : [];
  const folderApi = "https://api.github.com/repos/AlhNobleman/AlhNobleman.github.io/contents/assets/certificates";
  const supportedFile = /\.(pdf|png|jpe?g|webp)$/i;

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  const titleFromFilename = (filename) => filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const idFromPath = (path) => path.toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  function render(certifications) {
    if (!certifications.length) {
      list.innerHTML = '<p class="section-intro">No credentials were found in the certificates folder.</p>';
      return;
    }

    list.innerHTML = certifications.map((cert) => {
      const name = escapeHtml(cert.name || titleFromFilename(cert.filename || cert.image));
      const issuer = escapeHtml(cert.issuer);
      const date = escapeHtml(cert.date);
      const image = escapeHtml(cert.image);
      const id = escapeHtml(cert.id);
      const isPdf = /\.pdf(?:$|[?#])/i.test(String(cert.image || ""));
      const preview = isPdf
        ? '<span class="cert-pdf-placeholder" aria-hidden="true">PDF</span>'
        : '<img src="' + image + '" alt="' + name + ' preview" loading="lazy">';
      const verify = cert.verificationUrl
        ? '<a class="cert-verify" href="' + escapeHtml(cert.verificationUrl) + '" target="_blank" rel="noopener noreferrer">Verify certificate ↗</a>'
        : "";
      const viewLink = '<a class="cert-verify" href="' + image + '" target="_blank" rel="noopener noreferrer">Open credential ↗</a>';
      return '<article class="cert-card">' +
        '<button class="cert-preview-button" type="button" data-certificate-id="' + id + '" aria-label="View ' + name + '">' +
        preview + '<span>View certificate</span></button>' +
        '<div class="cert-card-copy"><span class="cert-kicker">CREDENTIAL</span><h3>' + name +
        '</h3>' + (issuer ? '<p>' + issuer + '</p>' : '') +
        (date ? '<span class="cert-date">' + date + '</span>' : '') +
        (verify || viewLink) + '</div></article>';
    }).join("");

    const dialog = document.getElementById("certificate-dialog");
    const title = document.getElementById("certificate-dialog-title");
    const imagePreview = document.getElementById("certificate-preview-image");
    const pdfPreview = document.getElementById("certificate-preview-pdf");

    list.querySelectorAll("[data-certificate-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const cert = certifications.find((item) => item.id === button.dataset.certificateId);
        if (!cert || !dialog || !title) return;
        title.textContent = cert.name || "Certificate";
        const isPdf = /\.pdf(?:$|[?#])/i.test(String(cert.image || ""));
        if (isPdf && pdfPreview) {
          if (imagePreview) imagePreview.hidden = true;
          pdfPreview.hidden = false;
          pdfPreview.src = cert.image + "#toolbar=0&navpanes=0";
        } else if (imagePreview) {
          if (pdfPreview) {
            pdfPreview.hidden = true;
            pdfPreview.removeAttribute("src");
          }
          imagePreview.hidden = false;
          imagePreview.src = cert.image;
          imagePreview.alt = (cert.name || "Certificate") + " full preview";
        }
        if (typeof dialog.showModal === "function") dialog.showModal();
        else window.open(cert.image, "_blank", "noopener");
      });
    });
  }

  const closeButton = document.getElementById("certificate-dialog-close");
  const dialog = document.getElementById("certificate-dialog");
  closeButton?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Show known credentials immediately, then discover every supported file in
  // the public certificates folder so newly uploaded files appear automatically.
  render(configured);

  fetch(folderApi, { headers: { Accept: "application/vnd.github+json" } })
    .then((response) => {
      if (!response.ok) throw new Error("GitHub certificate folder request failed: " + response.status);
      return response.json();
    })
    .then((files) => {
      if (!Array.isArray(files)) throw new Error("Unexpected certificate folder response.");
      const discovered = files
        .filter((file) => file.type === "file" && supportedFile.test(file.name))
        .map((file) => {
          const image = "assets/certificates/" + file.name;
          const existing = configured.find((cert) => cert.image === image);
          return existing || {
            id: idFromPath(file.name),
            name: titleFromFilename(file.name),
            issuer: "",
            date: "",
            image,
            filename: file.name
          };
        });
      // Keep curated details and their existing order; append newly discovered files.
      const knownPaths = new Set(configured.map((cert) => cert.image));
      const additions = discovered.filter((cert) => !knownPaths.has(cert.image));
      render(configured.concat(additions));
    })
    .catch((error) => {
      console.warn("Automatic certificate discovery is unavailable. Showing configured credentials.", error);
    });
})();
