// ======================================
// RETRO PORTAL v1.0
// ======================================

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const desktop = $("#desktop");
const taskbarWindows = $("#taskbar-windows");
const startMenu = $("#start-menu");

let topZ = 20;

// ======================================
// データ保存
// ======================================

function loadData(key, fallback) {
  try {
    const data = localStorage.getItem("retro_" + key);
    return data === null ? fallback : JSON.parse(data);
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem("retro_" + key, JSON.stringify(value));
  } catch {
    alert("保存できませんでした。ブラウザの保存設定を確認してください。");
  }
}

// ======================================
// ウィンドウ管理
// ======================================

function getWindow(name) {
  return $("#window-" + name);
}

function focusWindow(win) {
  $$(".window").forEach(w => w.classList.remove("focused"));

  win.classList.add("focused");
  win.style.zIndex = ++topZ;

  $$(".task-button").forEach(btn => {
    btn.classList.toggle(
      "selected",
      btn.dataset.task === win.id
    );
  });
}

function updateTaskbar() {
  taskbarWindows.innerHTML = "";

  $$(".window").forEach(win => {
    if (!win.classList.contains("active")) return;

    const button = document.createElement("button");
    button.className = "task-button";
    button.dataset.task = win.id;
    button.textContent = win.dataset.title;

    if (win.classList.contains("focused")) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => {
      if (win.classList.contains("minimized")) {
        win.classList.remove("minimized");
        win.classList.add("active");
        focusWindow(win);
      } else if (win.classList.contains("focused")) {
        minimizeWindow(win);
      } else {
        focusWindow(win);
      }
    });

    taskbarWindows.appendChild(button);
  });
}

function openWindow(name) {
  const win = getWindow(name);
  if (!win) return;

  win.classList.remove("minimized");
  win.classList.add("active");

  focusWindow(win);
  updateTaskbar();
  startMenu.classList.add("hidden");
}

function closeWindow(win) {
  win.classList.remove("active", "focused", "minimized", "maximized");
  updateTaskbar();
}

function minimizeWindow(win) {
  win.classList.remove("focused");
  win.classList.add("minimized");
  updateTaskbar();
}

function maximizeWindow(win) {
  win.classList.toggle("maximized");
  focusWindow(win);
}

$$("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    openWindow(button.dataset.open);
  });
});

$$(".window").forEach(win => {
  win.addEventListener("pointerdown", () => focusWindow(win));

  win.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();

      const action = button.dataset.action;

      if (action === "close") closeWindow(win);
      if (action === "minimize") minimizeWindow(win);
      if (action === "maximize") maximizeWindow(win);
    });
  });
});

// ======================================
// ウィンドウのドラッグ移動
// ======================================

$$(".title-bar").forEach(bar => {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let originalX = 0;
  let originalY = 0;

  const win = bar.closest(".window");

  bar.addEventListener("pointerdown", event => {
    if (event.target.closest("button")) return;
    if (win.classList.contains("maximized")) return;

    dragging = true;
    focusWindow(win);

    startX = event.clientX;
    startY = event.clientY;

    originalX = win.offsetLeft;
    originalY = win.offsetTop;

    bar.setPointerCapture(event.pointerId);
  });

  bar.addEventListener("pointermove", event => {
    if (!dragging) return;

    const x = originalX + event.clientX - startX;
    const y = originalY + event.clientY - startY;

    win.style.left = Math.max(
      0,
      Math.min(x, desktop.clientWidth - 100)
    ) + "px";

    win.style.top = Math.max(
      0,
      Math.min(y, desktop.clientHeight - 70)
    ) + "px";
  });

  bar.addEventListener("pointerup", () => {
    dragging = false;
  });

  bar.addEventListener("pointercancel", () => {
    dragging = false;
  });
});

// ======================================
// スタートメニュー
// ======================================

$("#start-button").addEventListener("click", event => {
  event.stopPropagation();
  startMenu.classList.toggle("hidden");
});

startMenu.addEventListener("click", event => {
  event.stopPropagation();
});

document.addEventListener("click", () => {
  startMenu.classList.add("hidden");
});

// ======================================
// 時計
// ======================================

function updateClock() {
  const now = new Date();

  $("#taskbar-clock").textContent =
    now.toLocaleTimeString("ja-JP", {
      hour: "2-digit",
      minute: "2-digit"
    });
}

updateClock();
setInterval(updateClock, 1000);

// ======================================
// 電卓
// ======================================

let calcValue = "0";
let calcFinished = false;

const calcDisplay = $("#calc-display");

function showCalc() {
  calcDisplay.value = calcValue;
}

$$("[data-calc]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.calc;

    if (key === "clear") {
      calcValue = "0";
      calcFinished = false;
    } else if (key === "back") {
      calcValue = calcValue.length > 1
        ? calcValue.slice(0, -1)
        : "0";
      calcFinished = false;
    } else if (key === "=") {
      try {
        const match = calcValue.match(
          /^(-?\d+(?:\.\d+)?)([+\-*/])(-?\d+(?:\.\d+)?)$/
        );

        if (!match) return;

        const a = Number(match[1]);
        const operator = match[2];
        const b = Number(match[3]);

        let result;

        if (operator === "+") result = a + b;
        if (operator === "-") result = a - b;
        if (operator === "*") result = a * b;
        if (operator === "/") result = b === 0 ? NaN : a / b;

        if (!Number.isFinite(result)) {
          calcValue = "Error";
        } else {
          calcValue = String(
            Number(result.toPrecision(12))
          );
        }

        calcFinished = true;
      } catch {
        calcValue = "Error";
        calcFinished = true;
      }
    } else if (["+", "-", "*", "/"].includes(key)) {
      if (calcValue === "Error") calcValue = "0";

      const last = calcValue.slice(-1);

      if (["+", "-", "*", "/"].includes(last)) {
        calcValue = calcValue.slice(0, -1) + key;
      } else {
        calcValue += key;
      }

      calcFinished = false;
    } else if (key === ".") {
      if (calcFinished || calcValue === "Error") {
        calcValue = "0.";
        calcFinished = false;
      } else {
        const current = calcValue.split(/[+\-*/]/).pop();
        if (!current.includes(".")) calcValue += ".";
      }
    } else {
      if (calcFinished || calcValue === "Error") {
        calcValue = key;
        calcFinished = false;
      } else if (calcValue === "0") {
        calcValue = key;
      } else {
        calcValue += key;
      }
    }

    showCalc();
  });
});

// ======================================
// メモ帳
// ======================================

const notepad = $("#notepad");
const noteStatus = $("#note-status");

notepad.value = loadData("note", "");

let noteTimer;

notepad.addEventListener("input", () => {
  noteStatus.textContent = "保存中...";

  clearTimeout(noteTimer);

  noteTimer = setTimeout(() => {
    saveData("note", notepad.value);
    noteStatus.textContent = "保存しました";
  }, 300);
});

$("#clear-note").addEventListener("click", () => {
  if (!confirm("メモを全部消しますか？")) return;

  notepad.value = "";
  saveData("note", "");
  noteStatus.textContent = "保存しました";
});


// ======================================
// RETRO CLICKER
// ======================================

const clickerCoins = $("#clicker-coins");
const clickerPower = $("#clicker-power");
const clickerPerSecond = $("#clicker-per-second");
const clickerButton = $("#clicker-button");
const clickUpgradeLevel = $("#click-upgrade-level");
const autoUpgradeLevel = $("#auto-upgrade-level");
const clickUpgradeCost = $("#click-upgrade-cost");
const autoUpgradeCost = $("#auto-upgrade-cost");
const buyClickUpgrade = $("#buy-click-upgrade");
const buyAutoUpgrade = $("#buy-auto-upgrade");
const clickerTotal = $("#clicker-total");
const clickerMessage = $("#clicker-message");
const clickerSave = $("#clicker-save");
const clickerReset = $("#clicker-reset");

const defaultClickerData = {
  coins: 0,
  total: 0,
  clickLevel: 0,
  autoLevel: 0,
  lastSaved: Date.now()
};

let clickerData = {
  ...defaultClickerData,
  ...loadData("clicker", {})
};

clickerData.coins = Math.max(0, Number(clickerData.coins) || 0);
clickerData.total = Math.max(0, Number(clickerData.total) || 0);
clickerData.clickLevel = Math.max(0, Math.floor(Number(clickerData.clickLevel) || 0));
clickerData.autoLevel = Math.max(0, Math.floor(Number(clickerData.autoLevel) || 0));

function getClickPower() {
  return 1 + clickerData.clickLevel;
}

function getAutoPower() {
  return clickerData.autoLevel;
}

function getClickCost() {
  return Math.floor(10 * Math.pow(1.6, clickerData.clickLevel));
}

function getAutoCost() {
  return Math.floor(25 * Math.pow(1.7, clickerData.autoLevel));
}

function formatCoins(value) {
  return Math.floor(value).toLocaleString("ja-JP");
}

function updateClickerUI() {
  clickerCoins.textContent = formatCoins(clickerData.coins);
  clickerPower.textContent = formatCoins(getClickPower());
  clickerPerSecond.textContent = formatCoins(getAutoPower());
  clickUpgradeLevel.textContent = clickerData.clickLevel;
  autoUpgradeLevel.textContent = clickerData.autoLevel;
  clickUpgradeCost.textContent = formatCoins(getClickCost());
  autoUpgradeCost.textContent = formatCoins(getAutoCost());
  clickerTotal.textContent = formatCoins(clickerData.total);

  buyClickUpgrade.disabled = clickerData.coins < getClickCost();
  buyAutoUpgrade.disabled = clickerData.coins < getAutoCost();
}

function saveClicker(showMessage = false) {
  clickerData.lastSaved = Date.now();
  saveData("clicker", clickerData);
  if (showMessage) clickerMessage.textContent = "セーブしました！";
}

function addClickerCoins(amount) {
  clickerData.coins += amount;
  clickerData.total += amount;
  updateClickerUI();
}

clickerButton.addEventListener("click", () => {
  const power = getClickPower();
  addClickerCoins(power);
  clickerMessage.textContent = "+" + power + " コイン！";
  saveClicker();
});

buyClickUpgrade.addEventListener("click", () => {
  const cost = getClickCost();
  if (clickerData.coins < cost) return;

  clickerData.coins -= cost;
  clickerData.clickLevel++;
  clickerMessage.textContent = "クリック力がアップ！";
  updateClickerUI();
  saveClicker();
});

buyAutoUpgrade.addEventListener("click", () => {
  const cost = getAutoCost();
  if (clickerData.coins < cost) return;

  clickerData.coins -= cost;
  clickerData.autoLevel++;
  clickerMessage.textContent = "自動生産がアップ！";
  updateClickerUI();
  saveClicker();
});

clickerSave.addEventListener("click", () => {
  saveClicker(true);
});

clickerReset.addEventListener("click", () => {
  if (!confirm("クリッカーのデータをすべてリセットしますか？")) return;

  clickerData = { ...defaultClickerData, lastSaved: Date.now() };
  saveClicker();
  updateClickerUI();
  clickerMessage.textContent = "データをリセットしました。";
});

// 放置中のコイン獲得（最大24時間分）
const previousTime = Number(clickerData.lastSaved) || Date.now();
const awaySeconds = Math.min(
  24 * 60 * 60,
  Math.max(0, (Date.now() - previousTime) / 1000)
);
const offlineCoins = Math.floor(awaySeconds * getAutoPower());

if (offlineCoins > 0) {
  clickerData.coins += offlineCoins;
  clickerData.total += offlineCoins;
  clickerMessage.textContent =
    "おかえり！放置中に " + formatCoins(offlineCoins) + " コイン獲得！";
}

// 1秒ごとの自動生産
setInterval(() => {
  const production = getAutoPower();

  if (production > 0) {
    addClickerCoins(production);
    saveClicker();
  }
}, 1000);

updateClickerUI();
saveClicker();


// ======================================
// お気に入りリンク集
// ======================================

let links = loadData("links", [
  { name: "Google", url: "https://www.google.com/" },
  { name: "Wikipedia", url: "https://www.wikipedia.org/" }
]);

const linkList = $("#link-list");

function renderLinks() {
  linkList.innerHTML = "";

  links.forEach((link, index) => {
    const item = document.createElement("div");
    item.className = "link-item";

    const anchor = document.createElement("a");
    anchor.textContent = link.name;
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";

    const remove = document.createElement("button");
    remove.textContent = "DEL";

    remove.addEventListener("click", () => {
      links.splice(index, 1);
      saveData("links", links);
      renderLinks();
    });

    item.append(anchor, remove);
    linkList.appendChild(item);
  });
}

$("#link-form").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("#link-name").value.trim();
  let url = $("#link-url").value.trim();

  if (!name || !url) return;

  try {
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Invalid URL");
    }

    links.push({
      name: name,
      url: parsed.href
    });

    saveData("links", links);
    renderLinks();

    $("#link-name").value = "";
    $("#link-url").value = "";
  } catch {
    alert("正しいURLを入力してください。");
  }
});

renderLinks();

// ======================================
// ランダムメッセージ
// ======================================

const messages = [
  "今日はいいことがあるかも！",
  "ゲームのハイスコアを更新しよう！",
  "昔のインターネットへようこそ。",
  "何か新しいことに挑戦してみよう！",
  "今日もRETRO PORTALへようこそ！",
  "休憩も大切だよ。",
  "あなたの今日のラッキーカラーは青！",
  "隠された機能を探してみよう！",
  "Let's have fun!",
  "次の冒険へ出発！"
];

$("#random-button").addEventListener("click", () => {
  const index = Math.floor(Math.random() * messages.length);
  $("#random-result").textContent = messages[index];
});

// ======================================
// 壁紙設定
// ======================================

function setWallpaper(color) {
  desktop.style.backgroundColor = color;
  saveData("wallpaper", color);
}

// Wallpaper Properties
const wallpaperPreview = document.getElementById("wallpaper-preview");
const wallpaperFile = document.getElementById("wallpaper-file");
const wallpaperStatus = document.getElementById("wallpaper-status");
const wallpaperApply = document.getElementById("wallpaper-apply");
const wallpaperOk = document.getElementById("wallpaper-ok");
const wallpaperCancel = document.getElementById("wallpaper-cancel");

let savedWallpaper = loadData("wallpaper", "#008080");
let savedWallpaperImage = loadData("wallpaperImage", "");

let pendingWallpaper = savedWallpaper;
let pendingWallpaperImage = savedWallpaperImage;

function showWallpaper(element, color, image) {
  element.style.backgroundColor = color;
  element.style.backgroundImage = image ? `url("${image}")` : "none";
  element.style.backgroundSize = "cover";
  element.style.backgroundPosition = "center";
  element.style.backgroundRepeat = "no-repeat";
}

function updateWallpaperPreview() {
  showWallpaper(
    wallpaperPreview,
    pendingWallpaper,
    pendingWallpaperImage
  );
}

function applyWallpaper() {
  savedWallpaper = pendingWallpaper;
  savedWallpaperImage = pendingWallpaperImage;

  saveData("wallpaper", savedWallpaper);
  saveData("wallpaperImage", savedWallpaperImage);

  showWallpaper(
    desktop,
    savedWallpaper,
    savedWallpaperImage
  );
}

function restoreWallpaperPreview() {
  pendingWallpaper = savedWallpaper;
  pendingWallpaperImage = savedWallpaperImage;
  updateWallpaperPreview();

  wallpaperStatus.textContent = "画像を選択してください。";
  wallpaperFile.value = "";
}

// 起動時に保存済みの壁紙を読み込む
showWallpaper(desktop, savedWallpaper, savedWallpaperImage);
updateWallpaperPreview();

// 色の壁紙を選択
$$("[data-wallpaper]").forEach(button => {
  button.addEventListener("click", () => {
    pendingWallpaper = button.dataset.wallpaper;
    pendingWallpaperImage = "";

    wallpaperFile.value = "";
    wallpaperStatus.textContent = "色の壁紙を選択中";

    updateWallpaperPreview();
  });
});

// 画像ファイルを選択
wallpaperFile.addEventListener("change", () => {
  const file = wallpaperFile.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    wallpaperStatus.textContent = "画像ファイルを選択してください。";
    wallpaperFile.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const img = new Image();

    img.onload = () => {
      const maxSize = 1200;
      const scale = Math.min(
        1,
        maxSize / Math.max(img.width, img.height)
      );

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      const context = canvas.getContext("2d");
      context.drawImage(img, 0, 0, canvas.width, canvas.height);

      pendingWallpaperImage = canvas.toDataURL("image/jpeg", 0.8);

      wallpaperStatus.textContent = "画像を選択しました。";
      updateWallpaperPreview();
    };

    img.onerror = () => {
      wallpaperStatus.textContent = "画像を読み込めませんでした。";
    };

    img.src = reader.result;
  };

  reader.onerror = () => {
    wallpaperStatus.textContent = "ファイルを読み込めませんでした。";
  };

  reader.readAsDataURL(file);
});

// 適用ボタン
wallpaperApply.addEventListener("click", () => {
  applyWallpaper();
  wallpaperStatus.textContent = "壁紙を適用しました。";
});

// OKボタン
wallpaperOk.addEventListener("click", () => {
  applyWallpaper();
  closeWindow(getWindow("settings"));
});

// キャンセルボタン
wallpaperCancel.addEventListener("click", () => {
  restoreWallpaperPreview();
  closeWindow(getWindow("settings"));
});

// ======================================
// 起動完了
// ======================================

console.log("RETRO PORTAL v1.0 started!");

