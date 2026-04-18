let tooltip = null;
let currentLink = null;
let hideTimeout = null;

function createTooltip() {
  tooltip = document.createElement("div");
  tooltip.id = "link-hover-tooltip";
  document.body.appendChild(tooltip);

  tooltip.addEventListener("mouseenter", () => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
  });

  tooltip.addEventListener("mouseleave", () => {
    scheduleHide();
  });

  tooltip.addEventListener("click", async (event) => {
    const button = event.target.closest("#scan-url-button");
    if (!button || !currentLink) return;

    event.preventDefault();
    event.stopPropagation();

    await handleScan(currentLink.href);
  });
}

function ensureTooltip() {
  if (!tooltip) {
    createTooltip();
  }
}

function parseUrlInfo(href) {
  try {
    const url = new URL(href);

    return {
      fullUrl: url.href,
      domain: url.hostname,
      protocol: url.protocol.replace(":", ""),
      path: url.pathname || "/",
      secure: url.protocol === "https:"
    };
  } catch {
    return null;
  }
}

function clearTooltip() {
  if (!tooltip) return;

  tooltip.replaceChildren();
}

function createUrlRow(label, value) {
  const row = document.createElement("div");
  row.className = "row";

  const labelElement = document.createElement("span");
  labelElement.className = "label";
  labelElement.textContent = label;

  const valueElement = document.createElement("span");
  valueElement.className = "value";
  valueElement.textContent = value;

  row.append(labelElement, valueElement);

  return row;
}

function createScanButton({ disabled = false } = {}) {
  const actions = document.createElement("div");
  actions.className = "actions";

  const button = document.createElement("button");
  button.id = "scan-url-button";
  button.type = "button";
  button.textContent = "Scan";
  button.disabled = disabled;

  actions.appendChild(button);

  return actions;
}

function renderTooltipPrompt() {
  if (!tooltip) return;

  clearTooltip();

  const title = document.createElement("div");
  title.className = "title";
  title.textContent = "Scan";

  tooltip.append(title, createScanButton());
}

function renderTooltipResult(info, statusText = "", isScanning = false) {
  if (!tooltip || !info) return;

  clearTooltip();

  const title = document.createElement("div");
  title.className = "title";
  title.textContent = "Scan";

  const details = document.createElement("div");
  details.className = "details";
  details.append(
    createUrlRow("Domain", info.domain),
    createUrlRow("Protocol", info.protocol),
    createUrlRow("Path", info.path),
    createUrlRow("Secure", info.secure ? "Yes" : "No"),
    createUrlRow("URL", info.fullUrl)
  );

  const status = document.createElement("div");
  status.className = "status";
  status.textContent = statusText;

  tooltip.append(title, details, createScanButton({ disabled: isScanning }), status);
}

function showTooltip(x, y) {
  if (!tooltip) return;

  const offset = 14;
  tooltip.style.left = `${x + offset}px`;
  tooltip.style.top = `${y + offset}px`;
  tooltip.style.display = "block";
}

function hideTooltip() {
  if (!tooltip) return;
  tooltip.style.display = "none";
  currentLink = null;
}

function scheduleHide() {
  if (hideTimeout) clearTimeout(hideTimeout);

  hideTimeout = setTimeout(() => {
    hideTooltip();
  }, 200);
}

async function handleScan(href) {
  const info = parseUrlInfo(href);
  if (!info) return;

  renderTooltipResult(info, "Scanning...", true);

  const result = await fakeScanUrl(href);

  renderTooltipResult(info, result.message);
}

function fakeScanUrl(href) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const url = new URL(href);
      const suspicious = url.protocol !== "https:" || url.hostname.includes("login");

      if (suspicious) {
        resolve({
          safe: false,
          message: "Potentially suspicious link."
        });
      } else {
        resolve({
          safe: true,
          message: "No obvious issue found."
        });
      }
    }, 1000);
  });
}

document.addEventListener("mouseover", (event) => {
  ensureTooltip();

  const link = event.target.closest("a");

  if (!link || !link.href) {
    return;
  }

  if (hideTimeout) {
    clearTimeout(hideTimeout);
    hideTimeout = null;
  }

  const info = parseUrlInfo(link.href);
  if (!info) return;

  if (currentLink !== link) {
    currentLink = link;
    renderTooltipPrompt();
  }

  showTooltip(event.clientX, event.clientY);
});

document.addEventListener("mousemove", (event) => {
  if (!tooltip || tooltip.style.display !== "block") return;

  const hoveredInsideTooltip = tooltip.matches(":hover");
  if (hoveredInsideTooltip) return;

  showTooltip(event.clientX, event.clientY);
});

document.addEventListener("mouseout", (event) => {
  const leavingLink = event.target.closest("a");
  const entering = event.relatedTarget;

  if (!leavingLink) return;

  const enteringLink = entering?.closest?.("a");
  const enteringTooltip = entering === tooltip || tooltip?.contains(entering);

  if (!enteringLink && !enteringTooltip) {
    scheduleHide();
  }
});
