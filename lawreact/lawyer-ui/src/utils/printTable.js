// Opens a new window and renders a clean, print-ready HTML table, then
// triggers the browser print dialog on it. Used instead of window.print()
// (which just screen-prints whatever is currently rendered/paginated on
// the page) so PDF/Print always outputs the full matching dataset in a
// proper tabular layout.
export function printTable({ title, subtitle, headers, rows }) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow pop-ups to print or export as PDF.");
    return;
  }

  const escapeHtml = (value) =>
    String(value ?? "-").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));

  const headHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const bodyHtml = rows.length
    ? rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${headers.length}" class="empty">No records found</td></tr>`;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${escapeHtml(title)}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 32px; color: #111827; }
        h1 { font-size: 20px; margin: 0 0 4px; }
        p.subtitle { color: #6b7280; font-size: 12px; margin: 0 0 20px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { border: 1px solid #d1d5db; padding: 6px 10px; text-align: left; vertical-align: top; }
        th { background: #f3f4f6; text-transform: uppercase; font-size: 10px; letter-spacing: 0.03em; }
        tr:nth-child(even) td { background: #fafafa; }
        td.empty { text-align: center; color: #9ca3af; padding: 24px; }
        .meta { margin-top: 16px; font-size: 10px; color: #9ca3af; }
        @media print {
          body { margin: 12mm; }
        }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
      <table>
        <thead><tr>${headHtml}</tr></thead>
        <tbody>${bodyHtml}</tbody>
      </table>
      <div class="meta">${rows.length} record(s) &bull; Generated ${new Date().toLocaleString()}</div>
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
}

// Renders a labeled key/value section layout (for a single record's "View
// Details" print, e.g. a case) instead of a table.
export function printSections({ title, subtitle, sections }) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow pop-ups to print or export as PDF.");
    return;
  }

  const escapeHtml = (value) =>
    String(value ?? "-").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));

  const sectionsHtml = sections.map((section) => {
    if (section.type === "text") {
      return `
        <div class="block">
          <p class="label">${escapeHtml(section.label)}</p>
          <p class="text">${escapeHtml(section.value)}</p>
        </div>
      `;
    }
    const fieldsHtml = section.fields.map((f) => `
      <div class="field">
        <p class="label">${escapeHtml(f.label)}</p>
        <p class="value">${escapeHtml(f.value)}</p>
      </div>
    `).join("");
    return `<div class="grid">${fieldsHtml}</div>`;
  }).join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${escapeHtml(title)}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 32px; color: #111827; }
        h1 { font-size: 20px; margin: 0 0 4px; }
        p.subtitle { color: #6b7280; font-size: 12px; margin: 0 0 20px; }
        .grid { display: flex; flex-wrap: wrap; gap: 20px; margin: 16px 0; }
        .field { min-width: 200px; flex: 1; }
        .block { margin: 16px 0; }
        .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #6b7280; margin: 0 0 2px; }
        .value, .text { font-size: 13px; font-weight: 600; margin: 0; }
        .text { font-weight: 400; white-space: pre-wrap; }
        .meta { margin-top: 24px; font-size: 10px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 8px; }
        @media print {
          body { margin: 12mm; }
        }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
      ${sectionsHtml}
      <div class="meta">Generated ${new Date().toLocaleString()}</div>
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
}
