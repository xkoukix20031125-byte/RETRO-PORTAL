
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
// クリックゲーム
// ======================================

let score = 0;
let gameRunning = false;
let gameTimer;

const gameScore = $("#game-score");
const gameStart = $("#game-start");
const gameClick = $("#game-click");
const gameMessage = $("#game-message");

let bestScore = Number(loadData("best", 0)) || 0;

$("#game-best").textContent = bestScore;

function updateScore() {
  gameScore.textContent = score;
}

gameStart.addEventListener("click", () => {
  clearInterval(gameTimer);

  score = 0;
  gameRunning = true;

  updateScore();

  gameStart.disabled = true;
  gameClick.disabled = false;
  gameMessage.textContent = "残り10秒！";

  let remaining = 10;

  gameTimer = setInterval(() => {
    remaining--;

    gameMessage.textContent = "残り " + remaining + " 秒！";

    if (remaining <= 0) {
      clearInterval(gameTimer);

      gameRunning = false;
      gameClick.disabled = true;
      gameStart.disabled = false;

      gameMessage.textContent = "終了！ SCORE: " + score;

      if (score > bestScore) {
        bestScore = score;
        saveData("best", bestScore);
        $("#game-best").textContent = bestScore;
        gameMessage.textContent += " NEW RECORD!";
      }
    }
  }, 1000);
});

gameClick.addEventListener("click", () => {
  if (!gameRunning) return;

  score++;
  updateScore();
});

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

const savedWallpaper = loadData("wallpaper", "#008080");
setWallpaper(savedWallpaper);

$$("[data-wallpaper]").forEach(button => {
  button.addEventListener("click", () => {
    setWallpaper(button.dataset.wallpaper);
  });
});

// ======================================
// 起動完了
// ======================================

console.log("RETRO PORTAL v1.0 started!");

