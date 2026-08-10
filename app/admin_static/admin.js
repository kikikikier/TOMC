const $ = (selector) => document.querySelector(selector);

const state = {
  admin: null,
  resources: null,
};

function setHidden(element, hidden) {
  if (element) element.hidden = Boolean(hidden);
}

function setText(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value == null || value === "" ? "--" : String(value);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.ok === false) {
    const error = new Error(payload.error || `HTTP ${response.status}`);
    error.payload = payload;
    error.status = response.status;
    throw error;
  }
  return payload;
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(Number(ms || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function formatValue(value) {
  if (value == null || value === "") return "--";
  if (typeof value === "number") {
    if (Math.abs(value) >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    if (Math.abs(value) >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
    if (Math.abs(value) >= 1024) return `${(value / 1024).toFixed(1)} KB`;
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }
  if (typeof value === "boolean") return value ? "yes" : "no";
  return String(value);
}

function childText(parent, tag, text, className = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text == null || text === "" ? "--" : String(text);
  parent.append(element);
  return element;
}

function showLogin(message = "") {
  state.admin = null;
  setHidden($("#adminView"), true);
  setHidden($("#loginView"), false);
  setText("#loginMessage", message);
}

function showAdmin(admin) {
  state.admin = admin || {};
  setHidden($("#loginView"), true);
  setHidden($("#adminView"), false);
  setText("#sessionUser", state.admin.username || state.admin.id || "admin");
}

function renderHealth(payload) {
  const server = payload.server || {};
  setText("#healthStatus", payload.ok ? "OK" : "Problem");
  setText("#uptimeValue", formatDuration(server.uptimeMs));
  setText("#processValue", server.pid ? `PID ${server.pid}` : "--");
  setText("#hostValue", server.host && server.port ? `${server.host}:${server.port}` : "--");
}

function metricRows(resources) {
  if (!resources || typeof resources !== "object") return [];
  const rows = [];
  const summary = resources.summary || resources.capacity || {};
  const system = resources.system || resources.host || resources.resources || {};
  const process = resources.process || {};
  const values = {
    status: resources.status || summary.status || resources.overallStatus,
    cpu: summary.cpu || system.cpuPercent || system.cpu || process.cpuPercent,
    memory: summary.memory || system.memoryPercent || system.memory || process.rssBytes,
    disk: summary.disk || system.diskPercent || system.disk,
    ws: summary.websocketClients || resources.websocketClients || resources.realtimeClients,
    boards: summary.boards || resources.boards || resources.boardCount,
  };
  for (const [label, value] of Object.entries(values)) {
    if (value != null && value !== "") rows.push([label, value]);
  }
  if (!rows.length) {
    rows.push(["snapshot", "available"]);
  }
  return rows;
}

function renderResources(payload) {
  state.resources = payload || {};
  const cards = $("#resourceCards");
  if (cards) {
    cards.textContent = "";
    for (const [label, value] of metricRows(payload)) {
      const card = document.createElement("div");
      card.className = "resource-card";
      childText(card, "span", label);
      childText(card, "strong", formatValue(value));
      cards.append(card);
    }
  }
  setText("#resourceStatus", payload?.status || payload?.summary?.status || "OK");
  setText("#resourceRaw", JSON.stringify(payload || {}, null, 2));
}

function renderEvents(selector, events, emptyText) {
  const list = $(selector);
  if (!list) return;
  list.textContent = "";
  if (!Array.isArray(events) || !events.length) {
    childText(list, "p", emptyText, "event-body");
    return;
  }
  for (const event of events.slice(0, 20)) {
    const item = document.createElement("article");
    item.className = "event-item";
    const title = event.message || event.error || event.tool || event.name || event.path || "Event";
    childText(item, "div", title, "event-title");
    const time = event.timestamp || event.time || event.createdAt || event.capturedAt || "";
    const context = event.context || event.kind || event.status || "";
    childText(item, "div", [time, context].filter(Boolean).join(" / "), "event-meta");
    const body = event.value || event.detail || event.payload || "";
    if (body) childText(item, "div", typeof body === "string" ? body : JSON.stringify(body), "event-body");
    list.append(item);
  }
}

async function loadDashboard() {
  const [health, resources, errors, tools] = await Promise.all([
    api("/api/admin/health"),
    api("/api/admin/resources"),
    api("/api/admin/client-errors?limit=20"),
    api("/api/admin/tool-usage?limit=20"),
  ]);
  renderHealth(health);
  renderResources(resources);
  const errorRows = errors.errors || [];
  const toolRows = tools.events || [];
  setText("#errorCount", errorRows.length);
  setText("#toolCount", toolRows.length);
  renderEvents("#errorList", errorRows, "No recent client errors.");
  renderEvents("#toolList", toolRows, "No recent tool usage.");
}

async function checkSession() {
  try {
    const session = await api("/api/admin/session");
    if (!session.bootstrapConfigured) {
      showLogin("Set bootstrap admin environment variables, then restart TOMC.");
      return;
    }
    if (!session.authenticated) {
      showLogin();
      return;
    }
    showAdmin(session.admin);
    await loadDashboard();
  } catch (error) {
    showLogin(error.message);
  }
}

$("#loginForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  setText("#loginMessage", "");
  try {
    const form = new FormData(event.currentTarget);
    const payload = {
      username: form.get("username"),
      password: form.get("password"),
    };
    const result = await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    showAdmin(result.admin);
    await loadDashboard();
  } catch (error) {
    setText("#loginMessage", "Invalid username or password.");
  }
});

$("#logoutBtn")?.addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST", body: "{}" }).catch(() => null);
  showLogin();
});

$("#refreshBtn")?.addEventListener("click", () => {
  loadDashboard().catch((error) => {
    if (error.status === 401) showLogin();
  });
});

checkSession();
