(() => {
  "use strict";

  const list = document.getElementById("certification-list");
  if (!list) return;

  const certifications = Array.isArray(window.CERTIFICATIONS) ? window.CERTIFICATIONS : [];
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  if (!certifications.length) {
    list.innerHTML = '<p class="section-intro">No credentials are available right now. Please refresh the page.</p>';
    console.error("Certification data was not loaded. Check js/config.js.");
    return;
  }

  list.innerHTML = certifications.map((cert) => {
    const name = escapeHtml(cert.name);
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
    return '<article class="cert-card">' +
      '<button class="cert-preview-button" type="button" data-certificate-id="' + id + '" aria-label="View ' + name + '">' +
      preview + '<span>View certificate</span></button>' +
      '<div class="cert-card-copy"><span class="cert-kicker">CERTIFICATION</span><h3>' + name +
      '</h3><p>' + issuer + '</p><span class="cert-date">' + date + '</span>' + verify + '</div></article>';
  }).join("");

  const dialog = document.getElementById("certificate-dialog");
  const title = document.getElementById("certificate-dialog-title");
  const imagePreview = document.getElementById("certificate-preview-image");
  const pdfPreview = document.getElementById("certificate-preview-pdf");
  document.getElementById("certificate-dialog-close")?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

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
})();
