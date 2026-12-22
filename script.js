
// ========================================
// びわけん育成ゲーム
// 育成・時間経過・自動保存機能
// ========================================

// 初期ステータス
const INITIAL_STATUS = {
  hunger: 80,
  energy: 80,
  mood: 80,
  lastUpdated: Date.now()
};

// IndexedDBの設定
const DB_NAME = "BiwakenGame";
const DB_VERSION = 1;
const STORE_NAME = "gameData";

// 1時間あたりのステータス減少量
const DECAY_PER_HOUR = {
  hunger: 4,
  energy: 2,
  mood: 2
};

let status = { ...INITIAL_STATUS };
let db = null;

// ========================================
// IndexedDBを開く
// ========================================

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

// ========================================
// セーブデータを読み込む
// ========================================

function loadData() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      STORE_NAME,
      "readonly"
    );

    const store = transaction.objectStore(STORE_NAME);
    const request = store.get("main");

    request.onsuccess = () => {
      if (request.result) {
        status = {
          ...INITIAL_STATUS,
          ...request.result
        };
      } else {
        status = { ...INITIAL_STATUS };
      }

      resolve();
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

// ========================================
// セーブデータを保存する
// ========================================

function saveData() {
  if (!db) return;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      STORE_NAME,
      "readwrite"
    );

    const store = transaction.objectStore(STORE_NAME);

    store.put({ ...status }, "main");

    transaction.oncomplete = () => resolve();

    transaction.onerror = () => {
      reject(transaction.error);
    };

    transaction.onabort = () => {
      reject(transaction.error);
    };
  });
}

// ========================================
// 数値を0～100に制限する
// ========================================

function limitStatus(value) {
  return Math.max(0, Math.min(100, value));
}

// ========================================
// 時間経過によるステータス変化
// ========================================

function applyTimePassing() {
  const now = Date.now();

  // 前回更新からの経過時間（時間単位）
  const elapsedHours = Math.max(
    0,
    (now - status.lastUpdated) / (1000 * 60 * 60)
  );

  if (elapsedHours <= 0) return;

  status.hunger = limitStatus(
    status.hunger -
    DECAY_PER_HOUR.hunger * elapsedHours
  );

  status.energy = limitStatus(
    status.energy -
    DECAY_PER_HOUR.energy * elapsedHours
  );

  status.mood = limitStatus(
    status.mood -
    DECAY_PER_HOUR.mood * elapsedHours
  );

  status.lastUpdated = now;

  updateScreen();
  saveData().catch(console.error);
}

// ========================================
// 画面を更新する
// ========================================

function updateScreen() {
  const keys = ["hunger", "energy", "mood"];

  for (const key of keys) {
    const value = Math.round(status[key]);

    document.getElementById(key).textContent = value;

    document.getElementById(key + "Bar").style.width =
      value + "%";
  }
}

// ========================================
// ステータスを変更する
// ========================================

function changeStatus(key, amount) {
  status[key] = limitStatus(status[key] + amount);

  updateScreen();
}

// ========================================
// ごはん
// ========================================

document.getElementById("feed").addEventListener("click", async () => {
  applyTimePassing();

  changeStatus("hunger", 20);

  document.getElementById("message").textContent =
    "おいしいごはんありがとう！";

  await saveData();
});

// ========================================
// あそぶ
// ========================================

document.getElementById("play").addEventListener("click", async () => {
  applyTimePassing();

  changeStatus("mood", 15);
  changeStatus("energy", -10);
  changeStatus("hunger", -5);

  document.getElementById("message").textContent =
    "一緒に遊べて楽しいね！";

  await saveData();
});

// ========================================
// ねる
// ========================================

document.getElementById("rest").addEventListener("click", async () => {
  applyTimePassing();

  changeStatus("energy", 30);

  document.getElementById("message").textContent =
    "ゆっくり休むね。ありがとう！";

  await saveData();
});

// ========================================
// ゲーム開始
// ========================================

async function startGame() {
  try {
    await openDatabase();
    await loadData();

    // 前回プレイからの経過時間を反映
    applyTimePassing();

    updateScreen();

    // 初回起動時にもデータを保存
    await saveData();

    document.getElementById("message").textContent =
      "こんにちは！いっぱい遊ぼうね！";

    // プレイ中も1分ごとに時間経過を反映
    setInterval(() => {
      applyTimePassing();
    }, 60 * 1000);

    console.log("びわけん育成ゲームを開始しました！");

  } catch (error) {
    console.error("ゲームの起動に失敗しました:", error);

    document.getElementById("message").textContent =
      "セーブデータを読み込めませんでした。";
  }
}

// ゲーム開始
startGame();
