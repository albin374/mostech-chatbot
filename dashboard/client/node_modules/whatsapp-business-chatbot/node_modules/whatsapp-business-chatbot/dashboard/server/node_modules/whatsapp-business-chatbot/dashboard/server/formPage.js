function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderFormHtml(form, { phone = "", name = "", submitted = false } = {}) {
  const fieldsHtml = (form.fields || [])
    .map((f, idx) => {
      const label = escapeHtml(f.label || `Field ${idx + 1}`);
      const reqAttr = f.required ? "required" : "";
      const reqMark = f.required ? '<span class="req">*</span>' : "";
      const fieldName = `field_${idx}`;

      if (f.type === "paragraph") {
        return `<p class="desc">${label}</p>`;
      }
      if (f.type === "caption") {
        return `<p class="caption">${label}</p>`;
      }
      if (f.type === "textarea") {
        return `
          <div class="field">
            <label>${label} ${reqMark}</label>
            <textarea name="${fieldName}" rows="3" ${reqAttr} placeholder="Enter ${label.toLowerCase()}..."></textarea>
          </div>`;
      }
      if (f.type === "dropdown") {
        const opts = (f.options || [])
          .filter(Boolean)
          .map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`)
          .join("");
        return `
          <div class="field">
            <label>${label} ${reqMark}</label>
            <select name="${fieldName}" ${reqAttr}>${opts}</select>
          </div>`;
      }
      if (f.type === "radio") {
        const opts = (f.options || [])
          .filter(Boolean)
          .map(
            (o, i) => `
            <label class="choice">
              <input type="radio" name="${fieldName}" value="${escapeHtml(o)}" ${i === 0 && f.required ? "required" : ""} />
              <span>${escapeHtml(o)}</span>
            </label>`
          )
          .join("");
        return `<div class="field"><label>${label} ${reqMark}</label><div class="choices">${opts}</div></div>`;
      }
      if (f.type === "checkbox") {
        const opts = (f.options || [])
          .filter(Boolean)
          .map(
            (o) => `
            <label class="choice">
              <input type="checkbox" name="${fieldName}" value="${escapeHtml(o)}" />
              <span>${escapeHtml(o)}</span>
            </label>`
          )
          .join("");
        return `<div class="field"><label>${label} ${reqMark}</label><div class="choices">${opts}</div></div>`;
      }

      const inputType = ["email", "number", "password", "date"].includes(f.type)
        ? f.type
        : f.type === "phone"
          ? "tel"
          : "text";

      return `
        <div class="field">
          <label>${label} ${reqMark}</label>
          <input type="${inputType}" name="${fieldName}" ${reqAttr} placeholder="Enter ${label.toLowerCase()}..." />
        </div>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(form.name)} — MOSTECH</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0b1114;
      color: #e9edef;
      min-height: 100vh;
      display: flex;
      justify-content: center;
      padding: 20px 14px;
    }
    .card {
      width: 100%;
      max-width: 460px;
      background: #11191d;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 14px;
      overflow: hidden;
      height: fit-content;
      box-shadow: 0 16px 40px rgba(0,0,0,0.45);
    }
    .header {
      background: #075e54;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #00a878;
      display: grid;
      place-items: center;
      font-weight: 700;
      font-size: 13px;
      color: #05221a;
    }
    .body { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    h1 { font-size: 18px; }
    .intro { font-size: 13px; color: #8696a0; line-height: 1.45; }
    .field { display: flex; flex-direction: column; gap: 6px; }
    label { font-size: 13px; font-weight: 600; color: #cfd8dc; }
    .req { color: #f87171; }
    input[type="text"], input[type="email"], input[type="tel"], input[type="number"], input[type="password"], input[type="date"], select, textarea {
      width: 100%;
      background: #0d1417;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 8px;
      padding: 10px 12px;
      color: #e9edef;
      font-size: 14px;
      outline: none;
    }
    input:focus, select:focus, textarea:focus { border-color: #00a878; }
    .choices { display: flex; flex-direction: column; gap: 8px; }
    .choice { display: flex; align-items: center; gap: 8px; font-weight: 400; font-size: 13.5px; cursor: pointer; }
    .desc { font-size: 13px; color: #cfd8dc; line-height: 1.45; }
    .caption { font-size: 11.5px; color: #8696a0; }
    button {
      margin-top: 6px;
      background: #00a878;
      color: #05221a;
      border: none;
      border-radius: 9px;
      padding: 12px;
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .success {
      text-align: center;
      padding: 32px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .check {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(0,168,120,0.16);
      color: #00a878;
      display: grid;
      place-items: center;
      font-size: 22px;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo">MT</div>
      <div>
        <div style="font-weight:700;font-size:14px;">MOSTECH Business</div>
        <div style="font-size:11px;color:#a7f3d0;">WhatsApp Form</div>
      </div>
    </div>
    ${
      submitted
        ? `<div class="success">
            <div class="check">✓</div>
            <h1>Thank you!</h1>
            <p class="intro">Your response for <strong>${escapeHtml(form.name)}</strong> has been submitted.</p>
          </div>`
        : `<form class="body" method="POST" action="/form/${form.id}">
            <h1>${escapeHtml(form.name)}</h1>
            ${form.intro_text ? `<p class="intro">${escapeHtml(form.intro_text)}</p>` : ""}
            <input type="hidden" name="_phone" value="${escapeHtml(phone)}" />
            <input type="hidden" name="_name" value="${escapeHtml(name)}" />
            ${
              !phone
                ? `<div class="field">
                    <label>Your WhatsApp Number <span class="req">*</span></label>
                    <input type="tel" name="_phone" required placeholder="+91..." />
                  </div>`
                : ""
            }
            ${fieldsHtml}
            <button type="submit">${escapeHtml(form.cta_text || "Submit")}</button>
          </form>`
    }
  </div>
</body>
</html>`;
}

module.exports = { renderFormHtml };
