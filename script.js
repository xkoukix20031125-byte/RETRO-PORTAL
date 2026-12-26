// ======================================
// APP MANAGER
// ======================================

(() => {
  const list = document.getElementById("app-manager-list");
  const nameInput = document.getElementById("new-app-name");
  const iconInput = document.getElementById("new-app-icon");
  const urlInput = document.getElementById("new-app-url");
  const addButton = document.getElementById("app-add-button");
  const status = document.getElementById("app-manager-status");

  if (!list || !nameInput || !iconInput || !urlInput || !addButton || !status) {
    return;
  }

  const builtInApps = [
    { id: "computer", name: "My Computer", icon: "💻" },
    { id: "calculator", name: "Calculator", icon: "🧮" },
    { id: "notepad", name: "Notepad", icon: "📝" },
    { id: "games", name: "RETRO CLICKER", icon: "🎮" },
    { id: "music", name: "RETRO MUSIC", icon: "🎵" },
    { id: "media", name: "MEDIA PLAYER", icon: "🎬" },
    { id: "pet", name: "バー犬", icon: "🐶" },
    { id: "minigames", name: "RETRO MINI GAMES", icon: "🕹️" },
    { id: "links", name: "Internet", icon: "🌐" },
    { id: "random", name: "Random", icon: "🎲" },
    { id: "filebox", name: "RETRO FILE BOX", icon: "📁" },
    { id: "settings", name: "Settings", icon: "⚙️" },
    { id: "screensaver", name: "SCREENSAVER", icon: "🖥️" },
    { id: "recycle", name: "Recycle Bin", icon: "🗑️" },
    { id: "shutdown", name: "SHUT DOWN", icon: "🔌" }
  ];

  let disabledApps = loadData("appManagerDisabled", []);
  let customApps = loadData("appManagerCustom", []);

  if (!Array.isArray(disabledApps)) disabledApps = [];
  if (!Array.isArray(customApps)) customApps = [];

  function setStatus(message) {
    status.textContent = message;
  }

  // アプリの表示・非表示
  function applyAppVisibility() {
    builtInApps.forEach(app => {
      const enabled = !disabledApps.includes(app.id);

      document.querySelectorAll(`[data-open="${app.id}"]`).forEach(button => {
        button.hidden = !enabled;
        button.style.display = enabled ? "" : "none";
      });
    });

    // APP MANAGERは常に有効
    document.querySelectorAll('[data-open="appmanager"]').forEach(button => {
      button.hidden = false;
      button.style.display = "";
    });
  }

  // ボタン作成
  function makeActionButton(label, action, appId) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.dataset.appAction = action;
    button.dataset.appId = appId;

    return button;
  }

  // 追加アプリを起動
  function launchCustomApp(app) {
    if (!app.enabled) {
      setStatus("このアプリは無効になっています。");
      return;
    }

    const address = document.getElementById("browser-address");
    const frame = document.getElementById("browser-frame");
    const title = document.getElementById("browser-window-title");

    if (!address || !frame) {
      setStatus("ブラウザ画面が見つかりません。");
      return;
    }

    address.value = app.url;
    frame.src = app.url;

    if (title) {
      title.textContent = `${app.icon || "🌐"} ${app.name}`;
    }

    openWindow("browser");
    setStatus(`${app.name} を起動しました。`);
  }

  // アプリ一覧を表示
  function renderAppList() {
    list.innerHTML = "";

    const builtInHeading = document.createElement("h4");
    builtInHeading.textContent = "RETRO PORTAL アプリ";
    list.appendChild(builtInHeading);

    builtInApps.forEach(app => {
      const enabled = !disabledApps.includes(app.id);

      const row = document.createElement("div");
      row.className = "app-manager-item";

      const info = document.createElement("span");
      info.textContent =
        `${app.icon} ${app.name} - ${enabled ? "有効" : "無効"}`;

      row.appendChild(info);

      row.appendChild(makeActionButton(
        enabled ? "無効にする" : "有効にする",
        "toggle-built-in",
        app.id
      ));

      list.appendChild(row);
    });

    const customHeading = document.createElement("h4");
    customHeading.textContent = "追加したアプリ";
    list.appendChild(customHeading);

    if (customApps.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "追加したアプリはありません。";
      list.appendChild(empty);
      return;
    }

    customApps.forEach(app => {
      const row = document.createElement("div");
      row.className = "app-manager-item";

      const info = document.createElement("span");
      info.textContent =
        `${app.icon || "🌐"} ${app.name} - ${app.enabled ? "有効" : "無効"}`;

      row.appendChild(info);

      const launch = makeActionButton("起動", "launch-custom", app.id);
      launch.disabled = !app.enabled;
      row.appendChild(launch);

      row.appendChild(makeActionButton(
        app.enabled ? "無効にする" : "有効にする",
        "toggle-custom",
        app.id
      ));

      row.appendChild(makeActionButton("削除", "delete-custom", app.id));

      list.appendChild(row);
    });
  }

  // アプリ追加
  addButton.addEventListener("click", () => {
    const name = nameInput.value.trim();
    const icon = iconInput.value.trim() || "🌐";
    const rawUrl = urlInput.value.trim();

    if (!name || !rawUrl) {
      setStatus("アプリ名とURLを入力してください。");
      return;
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      setStatus("正しいURLを入力してください。");
      return;
    }

    if (parsedUrl.protocol !== "https:") {
      setStatus("https:// で始まるURLを使用してください。");
      return;
    }

    const app = {
      id: "custom-" + Date.now() + "-" +
        Math.random().toString(36).slice(2, 7),
      name,
      icon,
      url: parsedUrl.href,
      enabled: true
    };

    customApps.push(app);

    saveData("appManagerCustom", customApps);

    nameInput.value = "";
    iconInput.value = "";
    urlInput.value = "";

    renderAppList();
    setStatus(`${name} を追加しました。`);
  });

  // アプリの操作
  list.addEventListener("click", event => {
    const button = event.target.closest("button[data-app-action]");

    if (!button) return;

    const action = button.dataset.appAction;
    const appId = button.dataset.appId;

    // 標準アプリの有効・無効
    if (action === "toggle-built-in") {
      if (disabledApps.includes(appId)) {
        disabledApps = disabledApps.filter(id => id !== appId);
        setStatus("アプリを有効にしました。");
      } else {
        disabledApps.push(appId);
        setStatus("アプリを無効にしました。");
      }

      saveData("appManagerDisabled", disabledApps);

      applyAppVisibility();
      renderAppList();

      return;
    }

    const appIndex = customApps.findIndex(app => app.id === appId);

    if (appIndex === -1) return;

    // 追加アプリ起動
    if (action === "launch-custom") {
      launchCustomApp(customApps[appIndex]);
    }

    // 追加アプリの有効・無効
    if (action === "toggle-custom") {
      customApps[appIndex].enabled =
        !customApps[appIndex].enabled;

      saveData("appManagerCustom", customApps);

      renderAppList();
      setStatus("アプリの設定を変更しました。");
    }

    // 追加アプリ削除
    if (action === "delete-custom") {
      const appName = customApps[appIndex].name;

      customApps.splice(appIndex, 1);

      saveData("appManagerCustom", customApps);

      renderAppList();
      setStatus(`${appName} を削除しました。`);
    }
  });

  applyAppVisibility();
  renderAppList();

  setStatus("APP MANAGER READY");

})();
