// ============================================================
// ⚙️ [SECTION 1: CONFIG] 設定・定数
// 役割: ゲーム全体のルールや見た目の数値を固定する場所
// ============================================================
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

// 🌟 ここから追加：高画質化（Retina/高画素ディスプレイ対応）
const dpr = window.devicePixelRatio || 1;

const GROUP_COUNT   = 16;  // グループの総数 (00〜15)
const VAR_COUNT     = 15;  // 各グループ内のキャラ数 (01〜15)
const MAX_LOGS = 5;        // 画面に表示するログの最大数

window.isGameStarted = false;
window.hoveredItemForTooltip = null;

const VIEW_CONFIG = {
  // --- 画面の基本サイズ ---
  SCREEN_WIDTH: 800,
  SCREEN_HEIGHT: 600,

  // --- 地面と環境 ---
  groundY: 565,           // 地面の見た目上の高さ
  groundThreshold: 500,   // 地面にいると判定するしきい値(530?)
  isGroundedMargin: 5,    // 接地判定の許容誤差
  colorMapGround: '#4a3728', // 地面の土の色
  colorMapTop: '#6d4c41',    // 地面の表面の色

  // --- プレイヤーの表示設定 ---
  player: {
    baseSize: 60,         // 基本サイズ
    drawW: 300,           // 描画時の幅（旧マジックナンバー）
    drawH: 190,           // 描画時の高さ（旧マジックナンバー）
    hitboxW: 40,          // 当たり判定の幅
    hitboxH: 65,           // 当たり判定の高さ
	visualOffset: 30,       // 基本の高さ調整
    groundExtraOffset: -35  // 地面（最下層）にいる時の追加調整
  },

  // --- UI・エフェクト ---
  chatTimer: 180,         // 吹き出し表示時間
  hpBar: {
    width: 40,
    height: 5,
    offsetY: 25           //
  },
  
  playerName: {
    fontSize: "14px",
    offsetY_ground: 48,
    offsetY_air: 83,
    safeMargin: 25,    // ← 25 という数字に名前をつける
    paddingW: 10	//
  },
  
  // --- 獲得ログ ---
  log: {
    maxCount: 5,          // 最大表示数
    displayTime: 600      // 表示フレーム数
  },
  
  chat: {
    offsetY: -85,       // 吹き出しの高さ調整
    padding: 20,        // 左右の余白
    fontSize: "14px",
    backgroundColor: "rgba(255, 255, 255, 0.9)"
  },
  
  // --- 🪜 ハシゴ (Ladders) ---
  ladder: {
    width: 30,
    columnWidth: 4,
    stepInterval: 15,
    stepHeight: 3,
    colorSide: '#94a3b8',
    colorStep: '#cbd5e1'
  },
  
  // --- 👾 敵・モンスター (Enemies) ---
  enemy: {
    defaultScale: 0.2,            // 多くの敵画像（naturalWidth）にかける倍率
    deathAnimDuration: 40,        // 消滅エフェクトの総フレーム数
    commonDeathSize: { w: 135.5, h: 139 }, // 死亡エフェクトの表示サイズ
    enragedRangeX: 150,           // 激昂（怒り）判定の距離
    enragedRangeY: 100,
    hpBar: {
      height: 6,
      offsetY: -12,               // 敵の頭上からの位置
      colorHigh: "#22c55e",       // 緑
      colorMid: "#facc15",        // 黄
      colorLow: "#ef4444"         // 赤
    }
  },
  
  // --- 💰 アイテム (Items) ---
  item: {
    drawSize: 32,                 // 地面に落ちている時の表示サイズ
    floatSpeed: 0.05,             // 浮遊アニメの周期速度
    floatAmplitude: 12,           // 浮遊で上下に揺れる幅
    groundOffset: 20              // 地面(groundY)から浮かせる高さ
  },
  
  // --- 💥 ダメージテキスト (Damage Texts) ---
  damageText: {
    fontSize: "bold 20px sans-serif",
    duration: 40,
    colorPlayerHit: "#ff4444",
    colorCritical: "#fbbf24",
    colorDefault: "white"
  },
  
  // --- ✨ 吸い込みエフェクト (Pickup Effects) ---
  pickupEffect: {
    duration: 25,                 // 飛んでいく時間
    size: 30,                     // 飛んでいる時の画像サイズ
    arcHeight: 50                 // 放物線の頂点の高さ調整
  },
  
  // --- 📊 メインUI (Main Player Status UI) ---
  ui: {
    paddingX: 20,           // ✨ 追加：左端からの余白
    paddingY: 40,           // ✨ 追加：上端からの余白
    panelW: 160,            // ✨ 追加：背景パネルの幅
    panelH: 55,             // ✨ 追加：背景パネルの高さ
    borderRadius: 10,       // ✨ 追加：角の丸み
    panelColor: "rgba(15, 23, 42, 0.8)",
    hpBarWidth: 160,
    hpBarHeight: 16,
    hpEaseSpeed: 0.5,
    expBarWidth: 200,
    expBarHeight: 12,
    expBarColor: "#ffcc00",
    inventoryPanelPos: { x: 550, y: 555, w: 240, h: 35 }
  },
  
  // 👣 足元の高さ調整
  groupOffsets: {
    0:  -4, // あひる
    1:  -3, // あらいぐま
    2:  -4, // いぬ
    3:  -5, // うさぎ
    4:  -3, // カピバラ
    5:  -3, // きのこ
    6:  -6, // くま
    7:  -7, // コアラ
    8:   0, // ねこ
    9:  -8, // パンダ
    10: -3, // ビーバー
    11: -6, // ひよこ
    12: -5, // ぶた
    13:  0, // ペンギン
    14: -1, // ラクーン
    15: -3,  // りす
	// 👾 モンスター（ここに追加！）
    'monster1': -7,
    'monster3': -60,
    'monster5': -65,
    'tier1_1': -30, // 意味がないみたい
    'tier1_2': -30,
    'tier1_3': -30
  },
  
  // 🏃 アニメーション枚数
  actionFrames: {
    "Dead":     45, 
    "Fly":      20, 
    "Hit":      50, 
    "Idle":     20, 
    "Jump":     20, 
    //"Roll":     0, // 8
    "Stuned":   24, 
    "Throwing": 0, // 40
    "Walk":     20
  },
  
  // 🛠️ 開発・デバッグ用設定（ここに追加）
  debug: {
    onlyLoadSpecificChar: true, // 特定のキャラだけ読み込むかどうかのスイッチ
    //targetGroup: 0,             // あひるグループ
    //targetVar: 1                // 特定のバリエーション
  },
};

// アクション名だけのリストを作成 ( ["Dead", "Fly", ... ] )
const ACTIONS = Object.keys(VIEW_CONFIG.actionFrames);

// Before: canvas.width = 800 * dpr;
canvas.width = VIEW_CONFIG.SCREEN_WIDTH * dpr;
// Before: canvas.height = 600 * dpr;
canvas.height = VIEW_CONFIG.SCREEN_HEIGHT * dpr;
// Before: canvas.style.width = '800px';
canvas.style.width = VIEW_CONFIG.SCREEN_WIDTH + 'px';
// Before: canvas.style.height = '600px';
canvas.style.height = VIEW_CONFIG.SCREEN_HEIGHT + 'px';
ctx.scale(dpr, dpr);       // 描画全体を拡大して帳尻を合わせる

// ✨ ドット絵をくっきりさせる設定
// canvas.width を変えるとリセットされることがあるので、最後に1回書く
ctx.imageSmoothingEnabled = false;

// --- 🌟 キーとウィンドウIDのマッピング定義 ---
/*
const keyMap = {
	's': 'status',      'e': 'equipment', 'i': 'inventory', 
	'k': 'skill',       'q': 'quest',     'w': 'worldmap', 
	'm': 'minimap',     'g': 'guild',     'o': 'options', 
	'h': 'help',        'f': 'friend',    'p': 'party', 
	'b': 'book',        'l': 'log',       'n': 'event', 
	'u': 'upgrade',     't': 'trade',     'j': 'journal', 
	'a': 'avatar',      'd': 'reserved_d','v': 'reserved_v'
	// 'extra' は特定のキー割り当てがないため、必要に応じてここに追加可能です
};
*/

const DAMAGE_ASSETS = {
    '0': IMAGE_DOMAIN + 'damage_assets/00.png',
    '1': IMAGE_DOMAIN + 'damage_assets/01.png',
    '2': IMAGE_DOMAIN + 'damage_assets/02.png',
    '3': IMAGE_DOMAIN + 'damage_assets/03.png',
    '4': IMAGE_DOMAIN + 'damage_assets/04.png',
    '5': IMAGE_DOMAIN + 'damage_assets/05.png',
    '6': IMAGE_DOMAIN + 'damage_assets/06.png',
    '7': IMAGE_DOMAIN + 'damage_assets/07.png',
    '8': IMAGE_DOMAIN + 'damage_assets/08.png',
    '9': IMAGE_DOMAIN + 'damage_assets/09.png'
};

const DAMAGE_ASSETS1 = {
    '0': IMAGE_DOMAIN + 'damage_assets/10.png',
    '1': IMAGE_DOMAIN + 'damage_assets/11.png',
    '2': IMAGE_DOMAIN + 'damage_assets/12.png',
    '3': IMAGE_DOMAIN + 'damage_assets/13.png',
    '4': IMAGE_DOMAIN + 'damage_assets/14.png',
    '5': IMAGE_DOMAIN + 'damage_assets/15.png',
    '6': IMAGE_DOMAIN + 'damage_assets/16.png',
    '7': IMAGE_DOMAIN + 'damage_assets/17.png',
    '8': IMAGE_DOMAIN + 'damage_assets/18.png',
    '9': IMAGE_DOMAIN + 'damage_assets/19.png'
};

let imageSources = {};
let itemImages = {};

// ============================================================
// :::SOCKET_ON_INIT_ITEM_IMAGES::: 🎁 アイテム画像アセットの初期化とプリロード
// ============================================================
/**
 * 役割：
 * - サーバーから全アイテム画像のリスト（imageSources）を受信
 * - 実行環境に応じたベースパスの自動切り替え（ローカル vs imglive.net）
 * - CORS対策（crossOrigin）を施した画像オブジェクトの生成
 * - ブラウザへの画像キャッシュ（プリロード）の実行
 * - 読み込み成否のログ出力（デバッグ用）
 */
socket.on('init_item_images', (data) => {
    console.log("📩 サーバーから届いた生データ:", data);
    imageSources = data; 

    // 💻 ローカル環境（PC内開発）かどうかの判定フラグ
    const IS_LOCAL = (
        window.location.hostname === "localhost" || 
        window.location.hostname === "127.0.0.1" ||
        window.location.protocol === "file:"
    );

    // 🌐 どちらのサイトから開いても、アセットの取得先は「imglive.net」に固定する！
    const ASSET_BASE = IS_LOCAL 
        ? "" 
        : "https://imglive.net"; // 💡 ここを imglive.net に固定

    for (let key in data) {
        const img = new Image();
        img.crossOrigin = "anonymous"; // 🌟 imglive.net から画像を引っ張ってくるために必須（CORS対策）
        
        let path = data[key]; // 例: "/item_assets/sword.png"
        
        if (ASSET_BASE !== "") {
            // 先頭のスラッシュ重複や欠落を綺麗に整形して結合
            if (!path.startsWith('/')) {
                path = '/' + path;
            }
            img.src = ASSET_BASE + path; // 結果: https://imglive.net/item_assets/sword.png
        } else {
            img.src = path;
        }
        
        itemImages[key] = img;
        
        //img.onload = () => console.log(`🖼️ アイテム画像読み込み成功: ${key} -> ${img.src}`);
        //img.onerror = () => console.error(`❌ アイテム画像読み込み失敗: ${img.src}`);
    }
});

/*
const imageSources = {
    'gold': '/item_assets/gold.png',
    'sword': '/item_assets/sword.png',
    'shield': '/item_assets/shield.png',
    'treasure': '/item_assets/treasure.png',
    'sweets': '/item_assets/sweets.png',
    'money3': '/item_assets/money3.png',
    'money1': '/item_assets/money1.png'
};

for (const key in imageSources) {
    const img = new Image();
    img.src = imageSources[key];
    itemImages[key] = img;
    
    // 🐞 確認用：もし画像が届かなかったらコンソールに通知
    img.onerror = () => console.error(`⚠️ 画像が見つかりません: ${img.src}`);
}
*/

let itemCategories = {}; 

// ============================================================
// :::SOCKET_ON_INIT_ITEM_CATEGORIES::: 🎁 アイテムカテゴリ定義の同期
// ============================================================
/**
 * 役割：
 * - サーバーからアイテムのカテゴリ判別ルール（辞書データ）を受信
 * - クライアント側の分類テーブル（itemCategories）へ適用
 * - 同期完了のログ出力（受信件数の確認）
 */
socket.on('init_item_categories', (data) => {
    itemCategories = data;
    console.log("✅ カテゴリ判別ルールを同期しました:", Object.keys(itemCategories).length, "件");
});

/*
const itemCategories = {
    "gold": "ETC",
    "treasure": "ETC",
    "sweets": "USE", // 消耗品
    "sword": "EQUIP",      // 装備
    "shield": "EQUIP"      // 装備
};
*/

let itemDescriptions = {}; // 解説文用

// ============================================================
// :::SOCKET_ON_INIT_ITEM_DESCRIPTIONS::: 📝 アイテム解説文の同期
// ============================================================
/**
 * 役割：
 * - サーバーからアイテムの解説文データを受信
 * - 解説文テーブル（itemDescriptions）への格納
 * - 同期完了の通知（デバッグログ）
 */
socket.on('init_item_descriptions', (data) => {
    itemDescriptions = data;
    console.log("✅ 解説文同期完了");
});

// 🌟 アイテムの解説文（ここに追加するだけ！）
/*
const itemDescriptions = {
    'gold': 'ずっしりと重い純金の塊。換金用。',
    'treasure': '古びた宝箱から見つかった秘宝。',
    'sweets': '食べると疲れが吹き飛ぶ甘いお菓子。',
    'money1': '使い古された銅貨。',
    'money3': 'キラキラと輝く銀貨。'
};
*/

const STAT_NAMES = {
    str: "STR", dex: "DEX", int: "INT", luk: "LUK",
    maxHp: "最大HP", maxMp: "最大MP",
    atk: "攻撃力", matk: "魔力", def: "防御力",
    moveSpeed: "移動速度", jumpPower: "ジャンプ力"
};

// view.js
let ITEM_CONFIG = {}; // 📋 最初は空。サーバーから届いた瞬間に「あのリスト」に変身します

// ============================================================
// :::SOCKET_ON_INIT_ITEM_CONFIG::: ⚙️ アイテム設定（設計図）の同期とロード
// ============================================================
/**
 * 役割：
 * - サーバーからアイテムの全定義データを受信
 * - グローバルなアイテム設定（ITEM_CONFIG）を更新し、世界ルールを統一
 * - 画像プリロード処理（loadItemImages）のトリガー実行
 * - 設定内容のデバッグログ出力（グループ化表示）
 */
socket.on('init_item_config', (data) => {
    if (!data) return;

    // 🌟 サーバーから届いたデータを代入。これで手書きリストと全く同じになります
    ITEM_CONFIG = data;
	
	// 🔍 ここを追加：ちゃんとアイテムごとの画像がブラウザ側で準備されるかチェック
	/*
    console.log("🔍 受信した ITEM_CONFIG の中身:", ITEM_CONFIG);
    if (typeof sprites !== 'undefined' && sprites.items) {
        Object.keys(ITEM_CONFIG).forEach(key => {
            const itemConf = ITEM_CONFIG[key];
            if (!sprites.items[key] && itemConf.src) {
                const img = new Image();
                img.src = itemConf.src;
                sprites.items[key] = img; // 配列にするか単体のImageにするかは既存のルールに合わせます
                console.log(`🖼️ クライアント側でカード画像を手動ロード開始: ${key} -> ${itemConf.src}`);
            }
        });
    }
	*/
	
    // 🌟 画像の読み込みも忘れずに実行！
    if (typeof loadItemImages === 'function') {
        loadItemImages();
    }

    // デバッグログ
    console.group("🔍 ITEM_CONFIG 同期完了");
    console.log("同期された中身:", ITEM_CONFIG);
    console.groupEnd();
});

// ==========================================
// ⚙️ 設定・フラグ（ここを false にするとデバッグ表示が消えます）
// ==========================================
let DEBUG_MODE = false; 

// ============================================================
// 📊 [SECTION 2: STATE] データ・変数
// 役割: 「今」のゲームの状態を保持する場所（※将来SQLと同期）
// ============================================================
let mouseX = 0;
let mouseY = 0;
let currentTab = "status";
let selectedSlotIndex = -1;
let inventoryVisualBuffer = [];
let levelUpEffects = [];
let isDiscarding = false;

let displayExp = 0; // 🌟 経験値をなめらかに表示するための変数
let displayHp = 0;  // 🌟 追加：なめらか表示用のHP変数
let lastExp = 0; // 🌟 これを書き足す：前回の経験値を覚えておくための変数
let recentlyPickedIds = new Set();

const damageImages = {};
let loadedCount = 0;

const playerSprites = [];  // 画像データを格納する箱
// 🌟 現在選択中のキャラクター（ここを書き換えてキャラ変更）
let selectedGroup   = 7;   // 現在のグループ
let selectedCharVar = 1;   // 現在のキャラクター番号

let itemLogs   = [];       // 獲得アイテムの履歴
let chatMessages = [];
let pickingUpEffects = []; // 🌟 吸い込まれるアニメーションを管理するリスト

// view.js の一番上のほうに記述
window.lastReceivedTime = Date.now();
window.isDisconnected = false;

// ============================================================
// :::CLASS_GAME_WINDOW::: 🖥️ GUIウィンドウの構造と操作判定
// ============================================================
/**
 * 役割：
 * - ウィンドウの座標（x, y）とサイズ（w, h）の保持
 * - ドラッグ移動状態（isDragging）の管理
 * - マウス操作の領域判定
 * - 閉じるボタン（isMouseOverClose）
 * - 移動用ヘッダー（isMouseOverHeader）
 * - ウィンドウ全体（isMouseOverWindow）
 */
class GameWindow {
    constructor(id, x, y, w, h) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.isOpen = false;
        this.isDragging = false;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
    }

    // 閉じるボタンの判定
    isMouseOverClose(mx, my) {
        const btnX = this.x + this.w - 25;
        const btnY = this.y + 5;
        return mx >= btnX && mx <= btnX + 25 && my >= btnY && my <= btnY + 25;
    }

    // ヘッダー（移動用）の判定
    isMouseOverHeader(mx, my) {
        return mx >= this.x && mx <= this.x + this.w && my >= this.y && my <= this.y + 30;
    }

    // ウィンドウ全体の判定
    isMouseOverWindow(mx, my) {
        return mx >= this.x && mx <= this.x + this.w && my >= this.y && my <= this.y + this.h;
    }
}

// ============================================================
// :::GAME_WINDOWS_INIT::: 🖥️ 全GUIウィンドウの初期化とレイアウト定義
// ============================================================
/**
 * 役割：
 * - GameWindowクラスによる全画面UIインスタンスの生成
 * - 各ウィンドウの識別ID、初期座標(x, y)、サイズ(w, h)の管理
 * - カテゴリごとの構造化（ステータス、冒険、ソーシャル、システム）
 * - 将来的な拡張のための予約枠(reserved)の確保
 */
const gameWindows = {
    
	extra: new GameWindow("extra", 200, 200, 300, 200),
	
    // --- メインステータス・成長系 ---
    status:     new GameWindow("status", 50, 50, 350, 350),      // [S] ステータス
    equipment:  new GameWindow("equipment", 100, 200, 166, 148),  // [E] 装備（コンパクト化に合わせてサイズ変更）
    inventory:  new GameWindow("inventory", 520, 150, 260, 380),  // [I] インベントリ
    skill:      new GameWindow("skill", 480, 100, 280, 400),      // [K] スキル
    avatar:     new GameWindow("avatar", 380, 70, 280, 320),     // [A] アバター
    upgrade:    new GameWindow("upgrade", 250, 150, 300, 350),   // [U] アップグレード
    
    // --- 冒険・ナビゲーション系 ---
    quest:      new GameWindow("quest", 100, 120, 350, 400),     // [Q] クエスト
    worldmap:   new GameWindow("worldmap", 50, 50, 700, 500),    // [W] ワールドマップ
    minimap:    new GameWindow("minimap", 10, 10, 200, 180),     // [M] ミニマップ
    journal:    new GameWindow("journal", 150, 100, 400, 450),   // [J] 日記
    book:       new GameWindow("book", 120, 80, 360, 500),       // [B] ブック
    
    // --- ソーシャル・コミュニティ系 ---
    guild:      new GameWindow("guild", 200, 100, 400, 450),     // [G] ギルド
	friend: 	new GameWindow("friend", 400, 150, 320, 380),    // [F] フレンドリスト (幅を 220 → 320、高さを 350 → 380 に拡大)
	party:      new GameWindow("party", 550, 200, 220, 300),     // [P] パーティ
    trade:      new GameWindow("trade", 150, 150, 500, 300),     // [T] トレード
    
    // --- システム・ログ・通知系 ---
    log:        new GameWindow("log", 10, 400, 450, 150),        // [L] ログ
    event:      new GameWindow("event", 200, 50, 400, 500),      // [N] イベント
    options:    new GameWindow("options", 250, 180, 300, 250),   // [O] オプション
    help:       new GameWindow("help", 200, 150, 400, 350),      // [H] ヘルプ
    
    // --- 戦略的予約枠（未来の目玉用） ---
    reserved_d: new GameWindow("reserved_d", 100, 100, 300, 300), // [D] あえて開けておく
    reserved_v: new GameWindow("reserved_v", 100, 100, 300, 300),  // [V] あえて開けておく
    reserved_r: new GameWindow("reserved_r", 100, 100, 300, 300),  // [R] あえて開けておく
    reserved_y: new GameWindow("reserved_y", 100, 100, 300, 300),  // [Y] あえて開けておく
	// --- 冒険・ナビゲーション系などに追加 ---
    library: new GameWindow("library", 120, 80, 400, 450),  // [📚] 図書館ウィンドウ
    gallery: new GameWindow("gallery", 150, 100, 450, 400)  // [🖼️] ギャラリーウィンドウ
};

// --- 1. 全ウィンドウスタック（Z-Index管理） ---
// 全てのIDをあらかじめ格納。後ろにあるほど手前。
// 初期状態では、常に表示しておきたい「log」や「minimap」を先頭（後ろ側）に置いています。
let windowStack = [
    "reserved_v", "reserved_d", "help", "options", "event", "log",
    "trade", "party", "friend", "guild", "book", "journal",
    "library", "gallery", // 💡 新しく追加したウィンドウをスタックに配置
    "minimap", "worldmap", "quest", "upgrade", "avatar", "skill",
    "extra", "status", "equipment", "inventory" 
];

// ============================================================
// 🔊 [SECTION 3: RESOURCES] 素材・アセット
// 役割: 画像(Sprite)や音声(Sound)の読み込みと管理
// ============================================================
// ============================================================
// :::SPRITES_COLLECTION::: 🎨 ゲーム描画素材の保管庫（スプライト管理）
// ============================================================
/**
 * 役割：
 * - プレイヤーの全身、待機、歩行、跳躍、被ダメージ、攻撃、登り等の全アニメーション画像配列の保持
 * - アイテム描画用スプライトの動的格納庫（itemsオブジェクト）の定義
 */
const sprites = {
    // 👤 プレイヤー関連は今まで通り
    playerBody: new Image(),
    playerIdle: [], playerWalk: [], playerJump: [], playerDamage: [], 
    playerAttack1: [], playerAttack2: new Image(),
    playerClimb: [new Image(), new Image(), new Image(), new Image()],
    playerDown: new Image(),

    // 💰 アイテム箱（空っぽで準備）
    items: {}
};

let MONSTER_CONFIGS = []; // 最初は空。サーバーから受け取る

// ============================================================
// :::SOCKET_ON_INIT_MONSTER_CONFIGS::: 👹 モンスター設定の同期と戦闘準備
// ============================================================
/**
 * 役割：
 * - サーバーからモンスターの定義データ（ステータス、挙動等）を受信
 * - モンスター設定（MONSTER_CONFIGS）の更新による世界ルールの一致
 * - 静的画像（loadStaticImages）の読み込みのキック
 * - モンスターアニメーション等のロードトリガー（必要に応じて拡張）
 * - 同期完了のログ出力（件数の確認）
 */
socket.on('init_monster_configs', (data) => {
    if (!data) return;

    // 1. データを上書き
    MONSTER_CONFIGS = data;
	
	loadStaticImages();

    // 2. 🌟 モンスターの画像を読み込む関数があれば、ここで実行
    // 例: if (typeof loadMonsterSprites === 'function') loadMonsterSprites();

    console.log("✅ MONSTER_CONFIGS をサーバーと同期しました:", MONSTER_CONFIGS.length, "件");
});

// ============================================================
// :::MONSTER_SPRITES_GENERATOR::: 👹 モンスター用スプライト枠の自動生成
// ============================================================
/**
 * 役割：
 * - モンスター名簿（MONSTER_CONFIGS）に基づき、各モンスター用の画像オブジェクトを生成
 * - アニメーションに必要な枚数分（move, idle, attack等）の空配列を動的確保
 * - sprites保管庫への名前付きマッピング
 */
MONSTER_CONFIGS.forEach(m => {
    // 基本・ダメージ
    sprites[m.name] = new Image();
    sprites[m.name + 'Damage'] = new Image();

    // アニメーション用の配列を自動作成
    // (名簿に枚数が書いてあればその分だけ、なければ空の配列を作ります)
    sprites[m.name + 'Move']   = Array.from({ length: m.move  || 0 }, () => new Image());
    sprites[m.name + 'Idle']   = Array.from({ length: m.idle  || 0 }, () => new Image());
    sprites[m.name + 'Death']  = Array.from({ length: m.death || 0 }, () => new Image());
    
    // 🌟 追加分：Attack, Jump, Walk
    sprites[m.name + 'Attack'] = Array.from({ length: m.attack || 0 }, () => new Image());
    sprites[m.name + 'Jump']   = Array.from({ length: m.jump   || 0 }, () => new Image());
    sprites[m.name + 'Walk']   = Array.from({ length: m.walk   || 0 }, () => new Image());
});

// ============================================================
// :::DAMAGE_ASSETS_LOADER::: 💥 ダメージスキン用数字画像の読み込み
// ============================================================
/**
 * 役割：
 * - ダメージスキン名簿（DAMAGE_ASSETS）に基づき、各数字画像を読み込み
 * - すべての画像（全10種）が揃ったことを検知し完了ログを出力
 * - 完了後の画像オブジェクトを damageImages へマップ（例: damageImages['1']）
 */
Object.keys(DAMAGE_ASSETS).forEach(num => {
    const img = new Image();
    img.src = DAMAGE_ASSETS[num];
    img.onload = () => {
        loadedCount++;
        if (loadedCount === 10) {
            console.log("✅ ダメージスキン（全数字）読み込み完了");
        }
    };
    damageImages[num] = img; // damageImages['1'] で 01.png が呼び出せるようになる
});

/**
 * 🖼️ モンスター画像および静的リソースの読み込み
 * ご提示いただいたロジックを崩さず、エラー回避処理を追加しています。
 */
/*
function loadStaticImages() {
    // --- 💰 アイテム専用の読み込みエリア ---
    //if (typeof loadItemImages === 'function') loadItemImages();
	
	// 🛡️ 読み込みたいモンスターの ID リスト
    const allowedIds = ["Char01", "Char02", "Char03", "Char10", "Char13", "Char16", "Char19"];

    // MONSTER_CONFIGS が空の場合は実行しない
    if (!MONSTER_CONFIGS || MONSTER_CONFIGS.length === 0) return;

    MONSTER_CONFIGS.forEach(m => {
	    // 門番：リストに含まれていない ID なら無視
        if (!allowedIds.includes(m.id)) {
            return;
        }

        const basePath = `/char_assets_enemy/${m.id}`;
        const fName = 'skeleton';

        // --- 🚶 Walk (移動) ---
        // 🌟 修正：まず配列を初期化してから画像を push する
        sprites[m.name + 'Walk'] = [];
        for (let i = 0; i < (m.walk || 0); i++) {
            const img = new Image();
            img.src = `${basePath}/Walk/${fName}-Walk_${i}.png`;
            sprites[m.name + 'Walk'].push(img);
        }

        // --- ⚔️ Attack (攻撃) ---
        sprites[m.name + 'Attack'] = [];
        for (let i = 0; i < (m.attack || 0); i++) {
            const img = new Image();
            img.src = `${basePath}/Attack/${fName}-Attack_${i}.png`;
            sprites[m.name + 'Attack'].push(img);
        }

        // --- 💤 Idle (待機) ---
        sprites[m.name + 'Idle'] = [];
        for (let i = 0; i < (m.idle || 0); i++) {
            const img = new Image();
            img.src = `${basePath}/Idle/${fName}-Idle_${i}.png`;
            sprites[m.name + 'Idle'].push(img);
        }

        // --- 🦘 Jump (ジャンプ) ---
        sprites[m.name + 'Jump'] = [];
        for (let i = 0; i < (m.jump || 0); i++) {
            const img = new Image();
            img.src = `${basePath}/Jump/${fName}-Jump_${i}.png`;
            sprites[m.name + 'Jump'].push(img);
        }

        // --- 💀 Death (死亡) ---
        sprites[m.name + 'Death'] = [];
        for (let i = 0; i < (m.death || 0); i++) {
            const img = new Image();
            img.src = `${basePath}/Dead/${fName}-Dead_${i}.png`;
            sprites[m.name + 'Death'].push(img);
        }

        // ダメージ等の単体画像（描画ロジックに合わせて配列化）
        const baseImg = new Image();
        baseImg.src = `${basePath}/${fName}-Idle_0.png`;
        sprites[m.name] = [baseImg]; 

        const damageImg = new Image();
        damageImg.src = `${basePath}/Idle/${fName}-Idle_0.png`;
        sprites[m.name + 'Damage'] = [damageImg];
    });
	
	// --- 💀 共通の死亡エフェクト (DeathFx) ---
    sprites["commonDeath"] = [];
    for (let i = 0; i < 18; i++) {
        const img = new Image();
        img.src = `/char_assets_enemy/DeathFx/skeleton-animation_${i}.png`;
        sprites["commonDeath"].push(img);
    }
}
*/

// ============================================================
// :::UTIL_GET_BOTTOM_TRANSPARENT_PADDING::: 🖼️ 画像の足元余白（透明ピクセル）自動計測
// ============================================================
/**
 * 役割：
 * - Canvasを用いて画像の実体（非透明部分）をピクセル走査
 * - キャラクターの画像下端から、不透明ドットに当たるまでの余白量を算出
 * - 描画時にこの値を加味することで、足元が地面にしっかり接地するように補正
 * * 🌟 修正：manualOffset 引数を追加（正の値でより深く埋まり、負の値で浮きます）
 */
function getBottomTransparentPadding(img, manualOffset = 0) {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        // 画像のピクセルデータを取得
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let paddingY = 0;

        // 一番下の行から、上に向かって透明な行（余白）が何ピクセルあるかカウント
        for (let y = img.height - 1; y >= 0; y--) {
            let isRowEmpty = true;
            for (let x = 0; x < img.width; x++) {
                // アルファ値（不透明度）が0より大きい＝ドットが存在する
                const alpha = imgData[((y * img.width) + x) * 4 + 3];
                if (alpha > 0) { 
                    isRowEmpty = false; 
                    break; 
                }
            }
            if (isRowEmpty) { 
                paddingY++; 
            } else { 
                break; // キャラクターの足元にぶつかったら終了
            }
        }
        
        // 🌟 自動計測値に手動のオフセットを加算して返す
        return paddingY + manualOffset;
        
    } catch (e) {
        // 万が一エラーが起きてもゲームが止まらないように安全弁を用意
        return 0;
    }
}

// ============================================================
// :::ENEMY_PLAN::: 🗺️ ステップで登場する敵のプラン（ここで一元管理）
// ============================================================
const ENEMY_PLAN = [
    { plat: 0, id: 2010 }, 
    //{ plat: 0, id: 2160 }, 
    { plat: 1, id: 2050 }, 
    { plat: 1, id: 2020 }, 
    { plat: 2, id: 2080 }, 
    { plat: 2, id: 2080 }, 
    { plat: 2, id: 2080 },
    { plat: null, id: 2010 }
];

// ============================================================
// :::LOAD_STATIC_IMAGES::: 🖼️ 元の「一番軽い構造」を完全維持したプラン対応版（無人露店アイコン対応）
// ============================================================

// 🌟 無人露店用のモンスターアイコンを sprites オブジェクト内（または専用変数）に安全にキャッシュする準備
let monsterShopIcon = null;

function loadStaticImages() {
    const allowedCharIds = ["Char01", "Char02", "Char03", "Char10", "Char13", "Char16", "Char19"];

    if (!MONSTER_CONFIGS || MONSTER_CONFIGS.length === 0) return;

    // 🌟 1. ENEMY_PLAN からIDを抽出
    let activeEnemyIds = ENEMY_PLAN.map(p => String(p.id));

    // 🌟 2. 【追加】もし現在画面上（またはゲーム内）に配置されている敵のデータ（enemiesなど）があれば、そのIDも強制的に含める！
    if (typeof enemies !== 'undefined') {
        let currentEnemiesList = [];
        if (Array.isArray(enemies)) {
            currentEnemiesList = enemies;
        } else if (typeof enemies === 'object' && enemies !== null) {
            currentEnemiesList = Object.values(enemies).flat();
        }

        currentEnemiesList.forEach(e => {
            if (e && e.id) {
                activeEnemyIds.push(String(e.id));
            }
        });
    }

    // 重複を削除
    const planEnemyIds = [...new Set(activeEnemyIds)];

    // --- 以降の処理はそのまま（planEnemyIds を使ってロードする） ---
    MONSTER_CONFIGS.forEach(m => {
        let isMonsterType = m.id.startsWith("Monster") || planEnemyIds.includes(String(m.id));
        if (!isMonsterType && !allowedCharIds.includes(m.id)) return;

        if (isMonsterType) {
            if (m.id.startsWith("Monster")) {
                const monsterNum = parseInt(m.id.replace("Monster", ""), 10);
                if (!isNaN(monsterNum) && monsterNum > 10) return; 
            } else {
                if (!planEnemyIds.includes(String(m.id))) return;
            }
        }

        const basePath = `${IMAGE_DOMAIN}char_assets_enemy/${m.id}`;
        let fName = isMonsterType ? "tile" : "skeleton";

        const loadSet = (actionName, folderName) => {
            const key = m.name + actionName;
            sprites[key] = [];
            
            let count = 0;
            if (m.id === "Monster1") {
                if (actionName === 'Idle')   count = 27;
                if (actionName === 'Walk')   count = 20;
                if (actionName === 'Attack') count = 17;
                if (actionName === 'Death')  count = 27;
                if (actionName === 'Jump')   count = 0;
            } else {
                const lowerName = actionName.toLowerCase();      
                count = m["anim_" + lowerName] || m[lowerName] || 0;
            }

            for (let i = 0; i < count; i++) {
                const img = new Image();
                img.crossOrigin = "anonymous"; 
                let fullPath = isMonsterType 
                    ? `${basePath}/${folderName}/${fName}${String(i).padStart(3, '0')}.png`
                    : '';
                
                img.src = fullPath;
                img.onload = () => {
                    img.autoPaddingY = getBottomTransparentPadding(img, 10);
                };
                sprites[key].push(img);
            }
        };

        loadSet('Walk',   'Walk');
        loadSet('Attack', 'Attack');
        loadSet('Idle',   'Idle');
        loadSet('Jump',   'Jump');
        loadSet('Death',  'Death'); 

        const idleKey = isMonsterType ? 'tile000' : `${fName}-Idle_0`;
        const baseImg = new Image();
        baseImg.crossOrigin = "anonymous";
        baseImg.src = `${basePath}/Idle/${idleKey}.png`;
        sprites[m.name] = [baseImg]; 

        const damageImg = new Image();
        damageImg.crossOrigin = "anonymous";
        damageImg.src = `${basePath}/Idle/${idleKey}.png`;
        sprites[m.name + 'Damage'] = [damageImg];
    });

    // --- 共通エフェクト ---
    sprites["commonDeath"] = [];
    for (let i = 0; i < 18; i++) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = `${IMAGE_DOMAIN}char_assets_enemy/DeathFx/skeleton-animation_${i}.png`;
        sprites["commonDeath"].push(img);
    }

    // 🌟 【新規追加】無人露店用のモンスターアイコン（Monster8のtile000.png）を静的画像と同じ構造でロード
    monsterShopIcon = new Image();
    monsterShopIcon.crossOrigin = "anonymous";
    monsterShopIcon.src = `${IMAGE_DOMAIN}char_assets_enemy/Monster8/Idle/tile000.png`;
    monsterShopIcon.onload = () => {
        if (typeof getBottomTransparentPadding === 'function') {
            monsterShopIcon.autoPaddingY = getBottomTransparentPadding(monsterShopIcon, 10);
        }
    };
}

//loadStaticImages();

// ============================================================
// :::LOAD_ITEM_IMAGES::: 🛡️ アイテム素材のロードと画像オブジェクト生成
// ============================================================
/**
 * 役割：
 * - ITEM_CONFIGに基づき、各アイテムの画像URLを構築（本番環境ドメインへの合流）
 * - アニメーションタイプ(isAnimated)と単体画像タイプの自動分岐
 * - 全画像への CORS対策(crossOrigin="anonymous") の適用
 * - アイテムの画像パス未指定時のスキップ処理（安全性向上）
 */
function loadItemImages() {
    Object.keys(ITEM_CONFIG).forEach(key => {
        const conf = ITEM_CONFIG[key];

        // 🛡️ 修正ポイント：srcが空、または画像が指定されていない場合は何もしない
        if (!conf || !conf.src || conf.src === "") {
            console.log(`Skipping: ${key} (No image path specified)`);
            return; // このアイテムの読み込みを飛ばす
        }

        // 🌐 【追加】本番環境（imglive.net）のURLを正しくガッチャンコする処理
        let baseSrc = conf.src;
        if (typeof IMAGE_DOMAIN !== 'undefined' && IMAGE_DOMAIN !== "") {
            // IMAGE_DOMAIN の末尾と conf.src の先頭でスラッシュ「/」が重複するのを防ぐ
            if (baseSrc.startsWith('/') && IMAGE_DOMAIN.endsWith('/')) {
                baseSrc = baseSrc.substring(1);
            }
            baseSrc = IMAGE_DOMAIN + baseSrc;
        }

        if (conf.isAnimated) {
            // アニメーション用
            sprites.items[key] = Array.from({ length: 10 }, (_, i) => {
                const img = new Image();
                img.crossOrigin = "anonymous"; // 🌟 imgtop.net から imglive.net の画像を描画するためのCORS対策
                img.src = `${baseSrc}${i + 1}.png`;
                return img;
            });
        } else {
            // 単体画像
            sprites.items[key] = new Image();
            sprites.items[key].crossOrigin = "anonymous"; // 🌟 imgtop.net から imglive.net の画像を描画するためのCORS対策
            sprites.items[key].src = baseSrc;
        }
    });
}

// ============================================================
// :::PLAYER_SPRITES_INITIALIZER::: 👤 プレイヤー用スプライト配列の初期化
// ============================================================
/**
 * 役割：
 * - 16個のグループ（g）と、各グループ内にある15個のバリエーション（v）を確保
 * - 未読み込み状態を示すために初期値を `null` に設定
 * - この後、画像データをロードしてここに格納する準備を整える
 */
for (let g = 0; g < 16; g++) {
    playerSprites[g] = [];
    for (let v = 1; v <= 15; v++) {
        playerSprites[g][v] = null; // まだ中身は空っぽ
    }
}

// ============================================================
// :::LOAD_CHAR_FRAMES::: 🏃 プレイヤーキャラクター全フレームのロード
// ============================================================
function loadCharFrames(groupIndex, variantIndex) {
    if (groupIndex === undefined) groupIndex = 0;
    if (variantIndex === undefined) variantIndex = 1;

    if (groupIndex < 0 || variantIndex < 1) return;

    if (!playerSprites[groupIndex]) playerSprites[groupIndex] = {};
    if (playerSprites[groupIndex][variantIndex] && Object.keys(playerSprites[groupIndex][variantIndex]).length > 0) return;

    playerSprites[groupIndex][variantIndex] = {};
    const groupNum = String(groupIndex).padStart(2, '0');
    const varNum = String(variantIndex).padStart(2, '0');
    const baseDomain = (typeof IMAGE_DOMAIN === 'string' && IMAGE_DOMAIN.length > 0)
        ? (IMAGE_DOMAIN.endsWith('/') ? IMAGE_DOMAIN : IMAGE_DOMAIN + '/')
        : '';

    ACTIONS.forEach(action => {
        playerSprites[groupIndex][variantIndex][action] = [];
        const maxFrames = VIEW_CONFIG.actionFrames[action] || 1;

        if (maxFrames <= 0) return;

        for (let i = 0; i < maxFrames; i++) {
            const img = new Image();
            const frameNum = String(i).padStart(2, '0');

            // クロスオリジン画像でも getImageData を使えるよう src 代入前に指定
            img.crossOrigin = 'anonymous';
            img.src = `${baseDomain}char_assets/${groupNum}/${varNum}/${action}/Characters-Character${varNum}-${action}_${frameNum}.png`;

            img.onload = () => {
                playerSprites[groupIndex][variantIndex][action][i] = img;
            };

            img.onerror = () => {
                console.error(`❌ 画像が見つかりません: ${img.src}`);
            };
        }
    });

    console.log(`✅ グループ${groupNum} キャラ${varNum} の読み込みを開始しました`);
}


// ============================================================
// 🧠 [SECTION 4: LOGIC] 判定・共通計算
// 役割: 「正しい操作か？」のチェックや複雑な座標計算の関数
// ============================================================
let lastItemCount = 0;
let lastEnemiesHP = 0;
let lastEnemiesData = [];
let lastItemsData = []; // ✨ 前回のアイテム状態を保持

const getWin = (key) => gameWindows[key];
// ============================================================
// :::ANIM_UTILS::: 🎞️ アニメーション制御用ユーティリティ
// ============================================================
/**
 * 役割：
 * - getIdx: フレームカウンタから現在の表示すべき画像番号を算出（循環計算）
 * - clampIdx: 指定インデックスを配列範囲内に安全に収める
 * - getFrame: 画像が未ロード/空の場合に備え、予備画像(fallback)を返す安全な取得関数
 */
const AnimUtils = {
    /**
     * 現在のフレームから、アニメーションの「何番目の画像か」を計算する
     * @param {number} frame - 現在のフレーム
     * @param {number} speed - 切り替え速度（小さいほど速い）
     * @param {number} total - 画像の総枚数
     */
    getIdx: (frame, speed, total) => {
        if (!total || total === 0) return 0;
        return Math.floor(frame / speed) % total;
    },

    /**
     * 指定したインデックスが配列の範囲内に収まるようにガードする
     */
    clampIdx: (idx, frames) => {
        if (!frames || frames.length === 0) return 0;
        return Math.max(0, Math.min(idx, frames.length - 1));
    },
	
	/**
     * 画像配列から安全に1枚取り出す。
     * 画像がない場合は fallback（予備画像）を返す。
     */
    getFrame: (frames, index, fallback) => {
        if (frames && frames.length > 0) {
            // indexが範囲外にならないよう守りつつ返す
            const safeIdx = Math.max(0, Math.min(index, frames.length - 1));
            return frames[safeIdx];
        }
        return fallback; // 画像が1枚もなければ予備を返す
    }
};

// ============================================================
// :::GET_ACTION_FRAME::: 🎞️ アクション別・現在フレーム画像の取得
// ============================================================
/**
 * 役割：
 * - 指定されたアクション（Walk等）の画像配列を取得
 * - AnimUtils.getIdx で現在の表示すべきインデックスを算出
 * - AnimUtils.getFrame で安全に画像（またはfallback）を取得
 */
function getActionFrame(characterData, actionName, frame, speed, fallback) {
    const frames = characterData ? characterData[actionName] : null;
    const idx = AnimUtils.getIdx(frame, speed, frames?.length || 0);
    return AnimUtils.getFrame(frames, idx, fallback);
}

// ============================================================
// :::UPDATE_EXP_ANIMATION::: 📈 経験値増加の滑らか演出（補間処理）
// ============================================================
/**
 * 役割：
 * - 実際の経験値と表示上の経験値の差分（diff）を計算
 * - 現在値から目標値へ 10% ずつ近づけることで、滑らかなアニメーションを生成
 * - 差分が微小（0.1以下）になったら直接値を代入して微細な揺れをカット
 */
function updateExpAnimation(hero) {
    const diff = hero.exp - displayExp;
    if (Math.abs(diff) > 0.1) {
        displayExp += diff * 0.1;
    } else {
        displayExp = hero.exp;
    }
}

// ============================================================
// :::UPDATE_TIMERS::: ⏳ ログとチャットメッセージの生存期間管理
// ============================================================
/**
 * 役割：
 * - 取得ログのタイマーをカウントダウン（updateLogTimers）
 * - チャットメッセージの有効期限（timer > 0）によるフィルタリング
 * - 画面上の不要な情報が蓄積するのを防ぎ、メモリと可視性を維持
 */
function updateTimers() {
    updateLogTimers(); // 取得ログの寿命
    chatMessages = chatMessages.filter(m => m.timer > 0); // チャットの寿命
}

// ============================================================
// :::UPDATE_LOG_TIMERS::: 📜 アイテムログの寿命監視と自動消去
// ============================================================
/**
 * 役割：
 * - 全ログデータの寿命(log.timer)を 2 ずつ減少させる（描画サイクル連動）
 * - 寿命が尽きた（timer <= 0）ログを itemLogs から除外
 * - UIの視覚的なノイズを防ぎ、常に最新の通知だけを表示
 */
function updateLogTimers() {
    itemLogs.forEach(log => {
        if (log.timer > 0) log.timer -= 2; // 描画のたびに寿命を減らす
    });
    itemLogs = itemLogs.filter(l => l.timer > 0);
}

// ============================================================
// :::UPDATE_UI_STATE::: 📊 UI状態の更新とアニメーション計算
// ============================================================
/**
 * 役割：
 * - 実データ(hero.hp)と描画用データ(hero.displayHp)の同期
 * - 減算時(ダメージ)の滑らかなアニメーション制御（イージング）
 * - 加算時(回復)の即時反映
 * - UIの描画ロジックと計算ロジックの分離による管理効率化
 */
function updateUIState(hero) {
    if (!hero) return;

    // HPバーの追従計算（描画からここへ移動）
    if (hero.displayHp === undefined) hero.displayHp = hero.hp;

    if (hero.displayHp > hero.hp) {
        hero.displayHp -= VIEW_CONFIG.ui.hpEaseSpeed; 
        if (hero.displayHp < hero.hp) hero.displayHp = hero.hp;
    } else if (hero.displayHp < hero.hp) {
        hero.displayHp = hero.hp;
    }
}

// ============================================================
// 🕹️ [SECTION 5: INPUT] ユーザー操作
// 役割: キーボード・マウスのイベント監視と反応の入り口
// ============================================================
// ============================================================
// :::KEY_CHAR_SELECTOR::: 👤 キャラクター選択（Q/Eキー）操作の制御
// ============================================================
/**
 * 役割：
 * - ログイン前のキャラ選択機能（Q/Eキー操作）
 * - チャット入力中（INPUT/TEXTAREA）の誤作動防止
 * - ログイン済み（myIdあり）の場合のキャラ切り替えロック
 * - キャラ変更イベント（change_char）のサーバー送信
 */
window.addEventListener('keydown', (e) => {
    // ✅ 追加：もし入力欄（チャット等）を触っていたら、ここで処理を中断する
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;

    // 🌟 追加：ログイン済み（myIdがある）なら、あとからの切り替えを防止する
    if (typeof myId !== 'undefined' && myId) return;

    let changed = false;
    if (e.key === 'q' || e.key === 'Q') {
        //selectedCharVar = selectedCharVar <= 1 ? 15 : selectedCharVar - 1;
        //changed = true;
    }
    /*
    if (e.key === 'e' || e.key === 'E') {
        selectedCharVar = selectedCharVar >= 15 ? 1 : selectedCharVar + 1;
        groupChanged = true;
    }
    */
    if (changed) {
        socket.emit('change_char', { charVar: selectedCharVar });
    }
});

// ============================================================
// :::KEY_GROUP_SELECTOR::: 🔄 グループ切り替え（R/Tキー）操作の制御
// ============================================================
/**
 * 役割：
 * - R/Tキーによるグループ番号の循環変更（0 ↔ 15）
 * - 入力フォーム操作中（INPUT/TEXTAREA）のイベント無視による誤爆防止
 * - ローカル描画のための画像ロード（loadCharFrames）のキック
 * - サーバー同期（socket.emit）による他ユーザーへの状態通知
 */
window.addEventListener('keydown', (e) => {

	// 🌟 追記：R/Tキーでの切り替えを完全に停止する
    if (e.key === 'r' || e.key === 'R' || e.key === 't' || e.key === 'T') {
        return;
    }

	// 🌟 追記：接続が切れていたら、キー入力を一切受け付けない
    if (window.isDisconnected) {
        return; 
    }
	
    // ✅ 入力欄を触っていたら無視
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;

    // 🌟 追加：ログイン済み（myIdがある）なら、あとからの切り替えを防止する
    //if (typeof myId !== 'undefined' && myId) return;

    let groupChanged = false;

    // Rキー：前のグループへ (00 ↔ 15)
    if (e.key === 'r' || e.key === 'R') {
        selectedGroup = selectedGroup <= 0 ? 15 : selectedGroup - 1;
        groupChanged = true;
    }
    // Tキー：次のグループへ (00 ↔ 15)
    if (e.key === 't' || e.key === 'T') {
        selectedGroup = selectedGroup >= 15 ? 0 : selectedGroup + 1;
        groupChanged = true;
    }

    if (groupChanged) {
        // 1. 🖼️ 自分の画面で新しいグループの画像をロードする
        // キャラクター番号は 01 固定なのでそのまま第2引数に渡します
        loadCharFrames(selectedGroup, selectedCharVar);

        // 2. 📡 サーバーを通じて他ユーザーへ「自分の見た目が変わった」と通知
        // サーバー側が 'change_group' だけでなく 'change_char' で統一されている場合はそちらに合わせてください
        socket.emit('change_char', { 
            group: selectedGroup, 
            charVar: selectedCharVar 
        });

        console.log(`🔄 グループを ${selectedGroup} (キャラ ${selectedCharVar}) に切り替えました`);
    }
});

// ============================================================
// :::KEY_UI_CONTROLLER::: 🖥️ キー入力によるUI全ウィンドウ管理（キーコンフィグ対応版）
// ============================================================
window.addEventListener('keydown', (e) => {
    if (window.isDisconnected) {
        return; 
    }
    
    if (!window.isGameStarted) {
        return;
    }
    
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;

    const key = e.key.toLowerCase();

    // 🌟 キー変更待ち状態のとき（ここで新しいキーを記録する）
    if (waitingForKeyChange) {
        if (e.key && e.key !== 'Escape') {
            const newKeyChar = e.key.toLowerCase();
            currentKeyConfig[waitingForKeyChange].key = newKeyChar;
            currentKeyConfig[waitingForKeyChange].keyName = e.key.toUpperCase();
            
            // keyMapを更新して即座に反映させる
            updateKeyMapFromConfig();
            
            console.log(`Key changed for ${waitingForKeyChange} to ${e.key.toUpperCase()}`);
        }
        waitingForKeyChange = null;
        e.preventDefault();
        return;
    }

    // --- 🌟 2. 各ウィンドウの共通判定ロジック (元々の keyMap 参照を維持) ---
    const targetId = keyMap[key];
    if (targetId && gameWindows[targetId]) {
        const win = gameWindows[targetId];

        win.isOpen = !win.isOpen;
        
        // 🌟 追加：もしインベントリウィンドウなら、HTML側の表示状態（display）も完全同期させる
        // 🌟 追加：もしインベントリウィンドウなら、HTML側の表示状態（display）も完全同期させる
        if (targetId === 'inventory') {
            const inventoryWindow = document.getElementById('inventory-window');
            if (inventoryWindow) {
                inventoryWindow.style.display = win.isOpen ? 'block' : 'none';
            }
            if (typeof setInventoryCanvasHidden === 'function') {
                setInventoryCanvasHidden(Boolean(win.isOpen));
            }
            // 開いた瞬間にCanvasの解像度を整えたり再描画する場合の安全策
            if (win.isOpen) {
                if (typeof initInventoryCanvasResolution === 'function') initInventoryCanvasResolution();
                if (typeof drawBagGrid === 'function') drawBagGrid();
            }
        }
        
        if (targetId === 'options' && win.isOpen) {
            console.log("Optionsを開いたのでIDを要求します");
            if (typeof socket !== 'undefined' && socket.emit) {
                socket.emit('get_account_info'); 
            }
        }
		
		// 🌟 ここを追加！フレンドウィンドウが開いたときにリストをサーバーへ要求する
        if (targetId === 'friend' && win.isOpen) {
            console.log("Friendウィンドウを開いたのでリストを要求します");
            if (typeof socket !== 'undefined' && socket.emit) {
                socket.emit('get_friend_list');
            }
        }
        
        if (typeof windowStack !== 'undefined') {
            windowStack = windowStack.filter(v => v !== targetId);
            windowStack.push(targetId);
        }
        
        if (win.isOpen) {
            if (typeof playMenuUpSound === 'function') playMenuUpSound();
        } else {
            if (typeof playMenuDownSound === 'function') playMenuDownSound();
        }
        
        console.log(`${targetId} Window State:`, win.isOpen);
        e.preventDefault(); // ウィンドウを開くときのブラウザスクロール等を防ぐ
    }

    // --- 🌟 4. エスケープ (全てのウィンドウを閉じる) ---
    if (e.key === 'Escape') {
        const anyOpen = Object.values(gameWindows).some(win => win.isOpen);

        if (anyOpen) {
            Object.values(gameWindows).forEach(win => {
                win.isOpen = false;
            });
            
            // 🌟 追加：Escapeキーで全閉じする際、HTMLインベントリウィンドウもしっかり非表示にする
            const inventoryWindow = document.getElementById('inventory-window');
            if (inventoryWindow) {
                inventoryWindow.style.display = 'none';
            }
            
            if (typeof playMenuDownSound === 'function') playMenuDownSound();
            console.log("All windows closed via Escape");
        }
    }
});

// キャンバスのクリックイベント内（view.jsなどのクリック処理場所）
canvas.addEventListener('mousedown', (e) => {
    // オプションウィンドウが開いているかチェック
    if (gameWindows.options && gameWindows.options.isOpen) {
        const win = gameWindows.options;
        const mouseX = e.offsetX;
        const mouseY = e.offsetY;

        // [コピー]ボタンの範囲（文字の描画位置に合わせて調整してください）
        const btnX = win.x + 20 + 180;
        const btnY = win.y + 50;
        const btnW = 60; // ボタンの幅
        const btnH = 20; // ボタンの高さ

        if (mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY - 20 && mouseY <= btnY + btnH) {
            copyWikiIdToClipboard(win.wikiId);
        }
    }
});

function copyWikiIdToClipboard(text) {
    if (!text) {
        console.log("コピーするIDがありません");
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        alert("Wiki連携キーをコピーしました！");
    }).catch(err => {
        console.error("コピー失敗:", err);
    });
}

// ============================================================
// :::MOUSE_UP_HANDLER::: 🖱️ マウスリリースによるドラッグ状態の解除
// ============================================================
/**
 * 役割：
 * - 画面上のどこでマウスを離しても、ドラッグ処理を確実に終了させる
 * - gameWindows オブジェクト内の全ウィンドウの `isDragging` フラグを一括リセット
 * - 誤操作防止のため、ドラッグ関連状態のクリーンアップを行う
 */
window.addEventListener('mouseup', () => {
    // 🌟 1. 管理オブジェクト内の全てのウィンドウのドラッグ状態を解除
    Object.values(gameWindows).forEach(win => {
        win.isDragging = false;
    });

    // 🌟 2. 既存コードとの互換性のため、古いフラグも解除
    //isDragging = false;
    //isDraggingInv = false;
    //isDraggingE = false;

    // 🌟 3. アイテムスロットの選択状態などは維持（ドラッグ終了のみに専念）
    // canvas.style.cursor の制御が必要な場合はここで行います
});

// 🌟 1. 誰を選択しているかを一時的に保存する変数
window.selectedPlayer = null;

// ============================================================
// :::CONTEXT_MENU_TARGETING::: 🖱️ 右クリックによるプレイヤーターゲット＆UI判定
// ============================================================
const stageCanvas = document.getElementById('stage');

// ============================================================
// 🌟 自キャラ左クリックで放射状メニューを開く（STEP 3）
// ============================================================
if (stageCanvas) {
    stageCanvas.addEventListener('click', function(e) {
        if (typeof hero === 'undefined' || !hero) return;
        if (typeof selfRadialMenu === 'undefined') return;

        const rect = stageCanvas.getBoundingClientRect();
        const viewW = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.SCREEN_WIDTH) ? VIEW_CONFIG.SCREEN_WIDTH : 800;
        const viewH = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.SCREEN_HEIGHT) ? VIEW_CONFIG.SCREEN_HEIGHT : 600;

        const canvasX = ((e.clientX - rect.left) / rect.width) * viewW;
        const canvasY = ((e.clientY - rect.top) / rect.height) * viewH;

        // すでに開いている場合は、メニュー側のクリック判定へ（STEP 4 で本格連携）
        if (selfRadialMenu.isOpen && !selfRadialMenu.closing) {
            selfRadialMenu.handleClick(canvasX, canvasY);
            return;
        }

        // 自キャラ(hero)の矩形内か判定（既存の右クリック判定と合わせた基準）
        const hitHero =
            canvasX >= hero.x - 30 && canvasX <= hero.x + 70 &&
            canvasY >= hero.y - 50 && canvasY <= hero.y + 50;

        if (hitHero) {
    const g = hero.model_id !== undefined ? hero.model_id : (hero.group || 0);
    let footOffset = (VIEW_CONFIG?.player?.visualOffset || 0) + ((VIEW_CONFIG?.groupOffsets && VIEW_CONFIG.groupOffsets[g]) || 0);

    if (VIEW_CONFIG?.groundThreshold !== undefined && hero.y > VIEW_CONFIG.groundThreshold) {
        footOffset += (VIEW_CONFIG?.player?.groundExtraOffset || 0);
    }

    const hitboxH = VIEW_CONFIG?.player?.hitboxH || 0;
    const drawH = VIEW_CONFIG?.player?.drawH || 64;

    // 実際に描画されているキャラ画像の上端Y
    const spriteDrawY = hero.y + hitboxH - drawH + footOffset;

    // 横方向：drawChatBubble と同じくキャラ中心付近（必要に応じて微調整）
    const menuCenterX = hero.x + 20;

    // 縦方向：見た目上のキャラ中心付近を基準に、微調整オフセット（adjustY）を足す
    // 例: spriteDrawY + drawH * 0.55 で胴体〜腰あたり。上に上げたいときは adjustY をマイナスにする
    const adjustY = 0;
    const menuCenterY = spriteDrawY + drawH * 0.55 + adjustY;

    selfRadialMenu.open(menuCenterX, menuCenterY, viewW, viewH);
}
    });
}

if (stageCanvas) {
    stageCanvas.addEventListener('contextmenu', function(e) {
        e.preventDefault();

        const rect = stageCanvas.getBoundingClientRect();
        
        // ------------------------------------------------------------
        // 🌟 【追加】UI(使用中アイテム)のクリック判定を先に行う
        // ------------------------------------------------------------
        if (typeof hero !== 'undefined' && hero && hero._renderActiveItems && hero._renderActiveItems.length > 0) {
            // HUD判定用の座標計算 (クライアント座標からキャンバス内座標への変換)
            const hudCanvasX = ((e.clientX - rect.left) / rect.width) * VIEW_CONFIG.SCREEN_WIDTH; 
            const hudCanvasY = ((e.clientY - rect.top) / rect.height) * VIEW_CONFIG.SCREEN_HEIGHT; 

            const iconSize = 32;
            const spacing = 6;
            const rightMargin = 20;
            const topY = 20;

            let clickedActiveItemIndex = -1;

            // 🌟 画面上に綺麗に並んでいる `_renderActiveItems` をベースにヒット判定
            hero._renderActiveItems.forEach((item, index) => {
                const iconX = VIEW_CONFIG.SCREEN_WIDTH - rightMargin - ((hero._renderActiveItems.length - index) * (iconSize + spacing));
                const iconY = topY;

                // マウスがアイコンの矩形内にあるか
                if (hudCanvasX >= iconX && hudCanvasX <= iconX + iconSize &&
                    hudCanvasY >= iconY && hudCanvasY <= iconY + iconSize) {
                    clickedActiveItemIndex = index;
                }
            });

            // 💡 もしHUDのアイコン上で右クリックされていた場合は、削除処理をして終了する
            if (clickedActiveItemIndex !== -1) {
                const targetItem = hero._renderActiveItems[clickedActiveItemIndex];
                if (targetItem) {
                    console.log(`[UI] アクティブアイテム "${targetItem.name}" が右クリックで削除されました`);
                    
                    // 🛑 クライアント側で即座に同名のアイテムをすべてフィルターして画面から消す
                    hero.activeItems = hero.activeItems.filter(item => item.name !== targetItem.name);
                    
                    // サーバーへ「名前」で削除を通知（これで何回重ねて使っていても1発で消えます）
                    socket.emit('remove_active_item', { name: targetItem.name });
                }
                return; // 🛑 ここで処理を終了し、キャラクター判定には進まない
            }
        }
        // ------------------------------------------------------------


        // ------------------------------------------------------------
        // 🔽 既存のプレイヤーターゲット判定処理
        // ------------------------------------------------------------
        const canvasX = ((e.clientX - rect.left) / rect.width) * 800;
        const canvasY = ((e.clientY - rect.top) / rect.height) * 600;

        let foundPlayer = null;

        // 1. まず他プレイヤー(others)を探索
        for (let id in others) {
            const p = others[id];
            if (canvasX >= p.x - 30 && canvasX <= p.x + 70 &&
                canvasY >= p.y - 50 && canvasY <= p.y + 50) {
                foundPlayer = p;
                break;
            }
        }

        // 2. 他プレイヤーが見つからなければ、自分(hero)かどうかを判定
        if (!foundPlayer && typeof hero !== 'undefined') {
            if (canvasX >= hero.x - 30 && canvasX <= hero.x + 70 &&
                canvasY >= hero.y - 50 && canvasY <= hero.y + 50) {
                foundPlayer = hero; // 自分をターゲットとしてセット
            }
        }

        if (foundPlayer) {
            window.selectedPlayer = foundPlayer;
            console.log("【1. ターゲット特定】:", foundPlayer.name || "自分");

            // --- 自キャラかどうかで分岐処理 ---
            if (false) {
                const targetId = "SELF_" + (typeof myId !== 'undefined' ? myId : "player");
                
                const dummyEvent = {
                    preventDefault: () => {},
                    pageX: e.pageX,
                    pageY: e.pageY,
                    target: { textContent: foundPlayer.name || "自分" }
                };
                
                handleRightClick(dummyEvent, targetId);

            } else {
                // 他プレイヤーなら従来通りサーバーに問い合わせ
                socket.emit('get_target_account_info', foundPlayer.name);

                socket.once('target_account_info_response', (data) => {
                    console.log("【2. サーバーからの回答】:", data);
                    
                    const targetId = data.wikiId || foundPlayer.name;
                    console.log("【3. 最終ID決定】:", targetId);
                    
                    const dummyEvent = {
                        preventDefault: () => {},
                        pageX: e.pageX,
                        pageY: e.pageY,
                        target: { textContent: data.wikiName || foundPlayer.name }
                    };
                    
                    handleRightClick(dummyEvent, targetId);
                });
            }
        } else {
            // 何もクリックしていなければメニューを閉じる
            const menu = document.getElementById('player-context-menu');
            if (menu) menu.style.display = 'none';
            window.selectedPlayer = null;
        }
    });
}

// ============================================================
// :::HANDLE_PROFILE_CLICK::: 👤 プロフィールウィンドウ表示処理
// ============================================================
/**
 * 役割：
 * - 選択中のプレイヤー情報(window.selectedPlayer)を確認
 * - 名前、レベル等の情報をHTML要素へ反映（DOMバインディング）
 * - プロフィールウィンドウを表示し、右クリックメニューを閉じる
 */
function handleProfileClick() {
    if (!window.selectedPlayer) return;

    // Canvas 側の旧プロフィール描画は停止し、HTML 側ウィンドウに一本化
    window._isProfileWindowOpen = false;
    if (typeof isDraggingProfile !== 'undefined') {
        isDraggingProfile = false;
    }

    let p = window.selectedPlayer;
    if (window.hero && (p === window.hero || (p.id && window.hero.id && p.id === window.hero.id))) {
        p = window.hero;
    }

    // 1. 基本情報
    const nameEl = document.getElementById('profile-name');
    if (nameEl) nameEl.innerText = p.name || "Player";

    const levelEl = document.getElementById('profile-level');
    if (levelEl) levelEl.innerText = `Lv.${p.level !== undefined ? p.level : 1}`;

    // チャンネルがあればセット（HTMLに #profile-channel があれば）
    const chEl = document.getElementById('profile-channel');
    if (chEl) chEl.innerText = `CH.${p.channel || 1}`;

    // 2. アイコン画像の設定
    const userImg = window._onlineIconCache ? window._onlineIconCache.profile : null;
    const iconEl = document.getElementById("profile-user-icon");
    if (iconEl) {
        if (userImg && userImg.src) {
            iconEl.src = userImg.src;
        } else if (p.iconUrl) {
            iconEl.src = p.iconUrl;
        }
    }

    // 3. アニマル名の変換（ANIMAL_MAP を使用）
    const rawModelId = (p.model_id !== undefined && p.model_id !== null) ? p.model_id : "";
    const animalName = (typeof ANIMAL_MAP !== 'undefined' && ANIMAL_MAP[String(rawModelId)] !== undefined)
        ? ANIMAL_MAP[String(rawModelId)]
        : (rawModelId !== "" ? `ID:${rawModelId}` : "なし");

    const animalEl = document.getElementById('profile-animal');
    if (animalEl) animalEl.innerText = animalName;

    // 4. その他のステータス一覧
    const popEl = document.getElementById('profile-popularity');
    if (popEl) popEl.innerText = p.popularity !== undefined ? p.popularity : 0;

    const guildEl = document.getElementById('profile-guild');
    if (guildEl) guildEl.innerText = p.guild || "無所属";

    // プレイ時間の計算
    const rawTime = p.playTime !== undefined ? p.playTime : (p.totalTime !== undefined ? p.totalTime : 0);
    const totalMinutes = Math.floor(rawTime / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const timeText = hours > 0 ? `${hours}時間 ${minutes}分` : `${minutes}分`;
    const timeEl = document.getElementById('profile-time');
    if (timeEl) timeEl.innerText = timeText;

    const commEl = document.getElementById('profile-community');
    if (commEl) commEl.innerText = p.community || p.communityName || "未加入";

    const homepageUrl = p.homepage || p.website || p.url || "";
    const homepageText = homepageUrl ? (homepageUrl.length > 18 ? homepageUrl.substring(0, 16) + "..." : homepageUrl) : "未設定";
    const hpEl = document.getElementById('profile-homepage');
    if (hpEl) hpEl.innerText = homepageText;

    // 閲覧履歴
    const historyData = p.history || p.recentLocations || p.viewHistory || "";
    let historyText = "なし";
    if (Array.isArray(historyData) && historyData.length > 0) {
        historyText = historyData[historyData.length - 1];
    } else if (typeof historyData === 'string' && historyData.trim() !== "") {
        historyText = historyData;
    }
    if (historyText.length > 16) historyText = historyText.substring(0, 14) + "...";
    const histEl = document.getElementById('profile-history');
    if (histEl) histEl.innerText = historyText;

    // 寄稿履歴
    const contributionData = p.contributions || p.articles || p.postHistory || "";
    let contributionText = "なし";
    if (Array.isArray(contributionData) && contributionData.length > 0) {
        contributionText = contributionData[contributionData.length - 1];
    } else if (typeof contributionData === 'string' && contributionData.trim() !== "") {
        contributionText = contributionData;
    }
    if (contributionText.length > 16) contributionText = contributionText.substring(0, 14) + "...";
    const contrEl = document.getElementById('profile-contribution');
    if (contrEl) contrEl.innerText = contributionText;

    // 5. ウィンドウを表示する
    const windowId = document.getElementById('profile-window') ? 'profile-window' : 'player-profile-window';
    const profileWin = document.getElementById(windowId);
    if (profileWin) {
        profileWin.style.display = 'block';
    }

    // ウィンドウを開く直前に装備スロットと図鑑を更新する
    if (typeof updateProfileEquipment === 'function') {
        updateProfileEquipment(p);
    }
    if (typeof updateProfileCardCollection === 'function') {
        updateProfileCardCollection(p);
    }

    // 6. 右クリックメニューは閉じる
    const contextMenu = document.getElementById('player-context-menu');
    if (contextMenu) {
        contextMenu.style.display = 'none';
    }
}

// ============================================================
// :::CLOSE_PROFILE::: 👤 プロフィールウィンドウの閉鎖処理
// ============================================================
/**
 * 役割：
 * - プロフィールウィンドウ（DOM要素）のスタイルを `display: none` に変更
 * - プレイヤーが不要になった詳細表示を画面から消去し、メインのゲーム画面へ視線を戻す
 */
function closeProfile() {
    document.getElementById('player-profile-window').style.display = 'none';
}

function setProfileChannelText(player) {
    const chEl = document.getElementById('profile-channel');
    if (!chEl || !player) return;

    const ch = player.channel ?? player.ch ?? player.channelId ?? 1;
    chEl.innerText = `CH.${ch}`;
}

// ============================================================
// :::CLICK_TO_CLOSE_MENU::: 🖱️ メニューの自動クローズ処理
// ============================================================
/**
 * 役割：
 * - 画面のどこをクリックしても、開いている右クリックメニューを非表示に切り替える
 * - 操作の完了後、画面をすっきりとした状態に戻すためのUIケア処理
 */
window.addEventListener('click', function(e) {
    const menu = document.getElementById('player-context-menu');
    
    // メニューが表示されているなら隠す
    if (menu.style.display === 'block') {
        menu.style.display = 'none';
        console.log("メニューを閉じました");
    }
});

// ============================================================
// :::MAKE_DRAGGABLE::: 🪟 ウィンドウのドラッグ移動機能
// ============================================================
/**
 * 役割：
 * - マウスダウン(onmousedown)でドラッグ開始地点と初期位置を記録
 * - CSSの配置（transform/margin）を絶対座標(px)へ移行して移動を許可
 * - マウスムーブ(mousemove)でマウス移動量分だけウィンドウを追従させる
 * - マウスアップ(mouseup)でドラッグ状態を終了し、カーソルを通常に戻す
 */
function makeDraggable(windowTarget, headerTarget) {
    // 🌟 引数がID（文字列）でも、DOM要素そのものでも安全に取得できるようにガード
    const win = typeof windowTarget === 'string' ? document.getElementById(windowTarget) : windowTarget;
    const header = typeof headerTarget === 'string' ? document.getElementById(headerTarget) : headerTarget;
    
    if (!win || !header) {
        // 要素がまだDOMにない場合にエラーで止めず、安全にスキップする
        return;
    }

    let isDragging = false;
    let startX, startY, startRect;

    // 1. マウスを押した時（取っ手を掴む）
    header.onmousedown = function(e) {
        isDragging = true;
        
        // ドラッグ開始時のウィンドウの絶対位置を保存
        startRect = win.getBoundingClientRect();
        
        // ドラッグ開始時のマウス座標を保存
        startX = e.clientX;
        startY = e.clientY;

        // 中央寄せ(transform)を解除し、現在の位置を px で固定
        win.style.transform = "none";
        win.style.margin = "0";
        win.style.left = startRect.left + "px";
        win.style.top = startRect.top + "px";
        win.style.zIndex = "10001";

        // マウスカーソルを「掴んでいる状態」にする
        document.body.style.cursor = "move";
        
        e.stopPropagation();
        e.preventDefault(); // テキスト選択などを防ぐ
    };

    // 2. マウスを動かしている時
    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;

        // ドラッグ開始地点からのマウスの移動量を計算
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        // ウィンドウの新しい位置を反映
        win.style.left = (startRect.left + dx) + "px";
        win.style.top = (startRect.top + dy) + "px";
    }, { passive: true }); // パフォーマンス向上のため

    // 3. マウスを離した時
    document.addEventListener('mouseup', function() {
        if (isDragging) {
            isDragging = false;
            document.body.style.cursor = "default";
        }
    });
}

// ============================================================
// :::UI_INITIALIZER::: 🚀 UIウィンドウのドラッグ機能初期化
// ============================================================
/**
 * 役割：
 * - DOM構築完了後、すべてのウィンドウUIに対してドラッグ移動機能を適用
 * - IDに基づき本体とヘッダーをペアリング
 * - プレイヤーがUIを自由な位置に配置できるよう設定
 */
window.addEventListener('DOMContentLoaded', () => {
    // 既存の要素のみにドラッグを適用する安全な関数
    const safeMakeDraggable = (winId, headId) => {
        if (document.getElementById(winId) && document.getElementById(headId)) {
            makeDraggable(winId, headId);
        } else {
            console.log(`ℹ️ まだ生成されていないか要素が見つかりません: ${winId}`);
        }
    };

    // それぞれのウィンドウに対して適用
    safeMakeDraggable('player-profile-window', 'profile-header');
    safeMakeDraggable('vending-window', 'vending-header');
    safeMakeDraggable('other-vending-window', 'other-vending-header');
    safeMakeDraggable('shop-overlay', 'shop-header');
    safeMakeDraggable('zukan-overlay', 'zukan-header');
    safeMakeDraggable('mzukan-overlay', 'mzukan-header');
});

// 🌟 インベントリ閉じるボタン（#inventory-close-btn）の確実な制御
document.addEventListener('click', (event) => {
    const closeBtn = event.target && event.target.closest
        ? event.target.closest('#inventory-close-btn')
        : null;

    if (!closeBtn) return;

    console.log("🟢 成功！閉じるボタンがクリックされました:", closeBtn);

    event.preventDefault();
    event.stopPropagation();

    const invWinEl = document.getElementById('inventory-window');
    const gwObj = (typeof gameWindows !== 'undefined' && gameWindows)
        ? gameWindows
        : ((typeof window !== 'undefined' && window.gameWindows) ? window.gameWindows : null);

    if (typeof toggleInventoryWindow === 'function') {
        toggleInventoryWindow(false);
    }

    // toggleInventoryWindow 未定義・あるいは状態が残るケースに備えて同期
    if (invWinEl) {
        invWinEl.style.display = 'none';
    }
    if (gwObj && gwObj.inventory) {
        gwObj.inventory.isOpen = false;
    }

    if (typeof selectedSlotIndex !== 'undefined') {
        selectedSlotIndex = -1;
    }
    window.isHoveringInventoryCanvas = false;
    window.hoveredItemForTooltip = null;
}, true);

const emitDropBookCard = ({ monsterKey, rank, displayName, amount, mouseX, mouseY, canvasEl = null }) => {
    const dropQty = Math.max(1, Number(amount) || 1);
    const normalizedRank = (rank !== undefined && rank !== null) ? Number(rank) : 1;

    // 1. サーバーへカードドロップ要求を送信（rank / cardRank 両方を引き継ぎ）
    if (typeof socket !== 'undefined' && socket && typeof socket.emit === 'function') {
        socket.emit('dropBookCard', {
            monsterKey,
            rank: normalizedRank,
            cardRank: normalizedRank,
            displayName,
            amount: dropQty,
            dropX: mouseX,
            dropY: mouseY
        });
    }

    // 2. クライアント側の所持カード数も即時減算（サーバー同期前の見た目反映用）
    if (typeof playerCardCollection !== 'undefined' && playerCardCollection?.[monsterKey]?.[normalizedRank]) {
        const entry = playerCardCollection[monsterKey][normalizedRank];
        const before = typeof entry.count === 'number' ? entry.count : (entry.unlocked ? 1 : 0);
        const after = Math.max(0, before - dropQty);
        entry.count = after;
        if (after <= 0) {
            entry.unlocked = false;
        }
    }

    // 3. 掴み解除＆カーソルを通常状態へ戻す
    if (typeof grabbedBookCard !== 'undefined') {
        grabbedBookCard = null;
    }
    window._bookDiscardCursorGuardUntil = Date.now() + 200;
    const targetCanvas = canvasEl || ((typeof canvas !== 'undefined' && canvas)
        ? canvas
        : (document.getElementById('stage') || document.querySelector('canvas')));
    if (targetCanvas) {
        targetCanvas.style.cursor = '';
    }
    if (document.body) {
        document.body.style.cursor = '';
    }
    if (typeof _syncBookGrabCursor === 'function') {
        const hoverNow = (typeof _isHoveringBookCard === 'function' && typeof mouseX === 'number' && typeof mouseY === 'number')
            ? _isHoveringBookCard(mouseX, mouseY)
            : false;
        _syncBookGrabCursor(targetCanvas, hoverNow);
    }

    // 4. キャッシュ無効化と再描画
    if (typeof _bookCacheLastDataHash !== 'undefined') {
        _bookCacheLastDataHash = "";
    }
    if (typeof drawBookWindow === 'function') {
        drawBookWindow();
    }
};

function openDropForm(slotIndex, item, options = null) {
    const currentAmount = item.count || item.amount || 1;
    const isCardDrop = Boolean(options && options.isCard);

    const emitDrop = (amount) => {
        if (isCardDrop && typeof options.onConfirmDrop === 'function') {
            options.onConfirmDrop(amount);
            return;
        }
        socket.emit('dropItem', { index: slotIndex, amount });
        if (typeof selectedSlotIndex !== 'undefined') {
            selectedSlotIndex = -1;
        }
    };

    // 1個（1枚）しかない場合は即座に送信して終了
    if (currentAmount <= 1) {
        emitDrop(1);
        if (typeof options?.onClose === 'function') options.onClose();
        return;
    }

    // 複数ある場合は入力フォームを表示
    const form = document.getElementById('drop-form');
    const label = document.getElementById('drop-label');
    const input = document.getElementById('drop-input');
    const error = document.getElementById('drop-error');

    label.innerText = isCardDrop
        ? `${currentAmount}枚持っています。何枚マップに落としますか？`
        : `${currentAmount}個持っています。何個捨てますか？`;
    error.innerText = "";
    input.style.border = "1px solid #ccc";
    input.value = 1; // カードを落とす場合は初期値1枚など好みに合わせて調整可能
    input.max = currentAmount;
    input.min = 1;

    if (typeof isDiscarding !== 'undefined') {
        isDiscarding = true;
    }
    form.style.display = 'block';
    form.style.pointerEvents = 'auto';
    if (typeof canvas !== 'undefined' && canvas) {
        canvas.style.cursor = "default";
    }

    setTimeout(() => input.focus(), 10);

    const closeForm = () => {
        if (typeof isDiscarding !== 'undefined') {
            isDiscarding = false;
        }
        if (typeof selectedSlotIndex !== 'undefined') {
            selectedSlotIndex = -1;
        }
        form.style.display = 'none';
        form.style.pointerEvents = 'none';
        input.onkeydown = null;
        if (typeof options?.onClose === 'function') {
            options.onClose();
        }
    };

    const handleConfirm = () => {
        const dropAmount = parseInt(input.value, 10);
        if (isNaN(dropAmount) || dropAmount <= 0) {
            error.innerText = "1以上の数値を入力してください";
            input.style.border = "2px solid #ff4444";
            return;
        }
        if (dropAmount > currentAmount) {
            error.innerText = `そんなに持っていません！(最大${currentAmount}枚)`;
            input.style.border = "2px solid #ff4444";
            return;
        }
        emitDrop(dropAmount);
        closeForm();
    };

    const handleCancel = () => closeForm();

    document.getElementById('drop-confirm').onclick = handleConfirm;
    document.getElementById('drop-cancel').onclick = handleCancel;

    input.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); handleConfirm(); }
        else if (e.key === 'Escape') { handleCancel(); }
    };
}

// ============================================================
// 🌟 共通：露店出品モーダルを開いて設定するヘルパー関数
// ============================================================
function openVendingQuantityModal(item, totalOwned, clickedIndex) {
    const modal = document.getElementById('vending-quantity-modal');
    const qInput = document.getElementById('modal-quantity-input');
    const pInput = document.getElementById('modal-price-input');
    const confirmBtn = document.getElementById('modal-confirm-btn');
    const cancelBtn = document.getElementById('modal-cancel-btn');

    if (!modal) return;

    let baseName = item.name || item.item_name || "アイテム";
    if (typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[item.type]) {
        baseName = ITEM_CONFIG[item.type].display_name || ITEM_CONFIG[item.type].name;
    }

    const checkStr = `${item.category || ''} ${item.item_type || ''} ${item.type}`.toLowerCase();
    const isEquip = checkStr.includes('shield') || checkStr.includes('sword');
    
    let rankName = "";
    if (isEquip) {
        const bonus = (item.totalALLStats || 0) - (item.totalFirstStats || 0);
        if (bonus >= 30)      { rankName = "(神級)"; }
        else if (bonus >= 25) { rankName = "(超伝説)"; }
        else if (bonus >= 20) { rankName = "(極上)"; }
        else if (bonus >= 15) { rankName = "(伝説)"; }
        else if (bonus >= 10) { rankName = "(希少)"; }
        else if (bonus >= 5)  { rankName = "(良品)"; }
        else if (bonus >= 0)  { rankName = "(標準)"; }
        else                  { rankName = "(粗悪)"; }
    }

    const displayPromptName = `${baseName}${rankName}`;

    document.getElementById('modal-item-name').innerText = displayPromptName;
    document.getElementById('modal-max-quantity').innerText = totalOwned;
    
    qInput.value = isEquip ? 1 : totalOwned;
    qInput.disabled = isEquip;
    pInput.value = 1000;

    modal.style.display = 'block';

    confirmBtn.onclick = null;
    cancelBtn.onclick = null;

    cancelBtn.onclick = () => {
        modal.style.display = 'none';
    };

    confirmBtn.onclick = () => {
        const sellCount = parseInt(qInput.value);
        const price = parseInt(pInput.value);

        if (isNaN(sellCount) || sellCount <= 0 || sellCount > totalOwned) {
            alert("有効な数量を入力してください。");
            return;
        }
        if (isNaN(price) || price < 0) {
            alert("有効な価格を入力してください。");
            return;
        }

        const iconPath = item.imageName ? `${IMAGE_DOMAIN}item_assets/${item.imageName}.png` : `${IMAGE_DOMAIN}item_assets/${item.type}.png`;
        
        const itemToSend = { 
            ...item, 
            name: displayPromptName, 
            displayName: displayPromptName,
            iconUrl: iconPath,
            price: price,
            count: sellCount,
            originalIndex: clickedIndex 
        };

        console.log(`[Vending] 出品確定: ${displayPromptName} x${sellCount} @${price}G`);

        if (typeof addItemToVendingList === 'function') {
            addItemToVendingList(itemToSend);
            if (typeof playMouseClickSound === 'function') playMouseClickSound();
        }
		
        // 🌟 【追加】アイテムが追加された直後に、ボタンの状態を自動で再判定して正しく直す！
        if (typeof updateVendingMainButtonState === 'function') {
            updateVendingMainButtonState();
        }
		
        modal.style.display = 'none';
    };
}

// ============================================================
// 🌟 露店の開店状態に応じて、メインボタンの見た目と挙動を正しく切り替える関数
// ============================================================
function updateVendingMainButtonState() {
    const btn = document.getElementById('vending-confirm-btn');
    if (!btn) return;

    // 主人公がすでに露店を開いている（営業中）かどうかを判定
    const isShopActive = (typeof hero !== 'undefined' && hero && hero.is_vending);

    btn.disabled = false;
    btn.style.cursor = "pointer";

    if (isShopActive) {
        // すでに店を開いている状態（更新）＝ 綺麗な青グラデーション！
        btn.innerText = "🔄 露店情報を更新する";
        btn.setAttribute("onclick", "startVending()");
        btn.style.setProperty('background', 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', 'important');
        btn.style.setProperty('border-color', '#0284c7', 'important');
    } else {
        // まだ店を開いていない（準備中）の状態 ＝ スタイルをクリアしてデフォルトに！
        btn.innerText = "✨ この内容で露店を開く";
        btn.setAttribute("onclick", "startVending()");
        btn.style.removeProperty('background');
        btn.style.removeProperty('border-color');
    }
}

// ============================================================
// :::MOUSE_CLICK_CONTROLLER::: 🖱️ Canvas上のクリック操作一括制御
// ============================================================
canvas.addEventListener('mousedown', (event) => {

    if (window.isDisconnected) {
        return; 
    }
    
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    console.log(`[ClickEvent] Canvas(${Math.round(clickX)}, ${Math.round(clickY)})`);

    // 1. 🌟 重なりを考慮して、どのウィンドウがクリックされたか判定
    let priorityWindow = "none";
    
    for (let i = windowStack.length - 1; i >= 0; i--) {
        const name = windowStack[i];
        const win = gameWindows[name];
        
        if (win && win.isOpen) {
            if (clickX >= win.x && clickX <= win.x + win.w && 
                clickY >= win.y && clickY <= win.y + win.h) {
                priorityWindow = name;
                break; 
            }
        }
    }

    // 2. 🌟 ウィンドウを触った場合の共通処理
    if (priorityWindow !== "none") {
        const win = gameWindows[priorityWindow];

        windowStack = windowStack.filter(item => item !== priorityWindow);
        windowStack.push(priorityWindow);

        if (win.isMouseOverClose(clickX, clickY)) {
            win.isOpen = false;
            if (typeof playMenuDownSound === 'function') playMenuDownSound();
            return;
        }

        // ステータスウィンドウ
        if (priorityWindow === "status") {
            const startY = win.y + 55;
            const gap = 20;
            const halfWidth = (win.w - 28) / 2;
            const leftX = win.x + 14;
            const col1Labels = ["名前", "職業", "レベル", "ギルド", "HP", "MP", "経験値", "人気度", "STR", "DEX", "INT", "LUK"];
            
            for (let i = 0; i < col1Labels.length; i++) {
                const label = col1Labels[i];
                const currentY = startY + (gap * i);
                if (label === "STR" || label === "DEX" || label === "INT" || label === "LUK") {
                    const statKey = label.toLowerCase();
                    const btnW = 38, btnH = 16;
                    const btnX = leftX + halfWidth - 46;
                    const btnY = currentY - 12;

                    if (clickX >= btnX && clickX <= btnX + btnW && clickY >= btnY && clickY <= btnY + btnH) {
                        if (hero.ap > 0) {
                            socket.emit('upgrade_stat', { type: statKey });
                            if (typeof playMouseClickSound === 'function') playMouseClickSound();
                        } else {
                            if (typeof playMenuDownSound === 'function') playMenuDownSound();
                        }
                        return;
                    }
                }
            }
        }

        // 🌟 インベントリ（バッグ）ウィンドウ
        // メインCanvas側のバッグスロットクリックは停止し、#inventoryCanvas 側に一本化する
        if (priorityWindow === "inventory" && win.isOpen) {
            const hasDomInventoryCanvas = Boolean(document.getElementById('inventoryCanvas'));
            const isMainBagDisabled = Boolean(win.isHidden || hasDomInventoryCanvas);

            if (!isMainBagDisabled) {
                let bagX = win.x, bagY = win.y, cols = 5, slotSize = 40, spacing = 5;
                let startX = bagX + 20, startY = bagY + 70;
                let scrollRow = win.scrollY || 0;
                let maxVisibleRows = 6, maxTotalSlots = 50;

                let clickedSlotIndex = -1;
                let drawnIndex = 0;
                let startIndex = scrollRow * cols;
                let endIndex = startIndex + (cols * maxVisibleRows);

                for (let i = 0; i < maxTotalSlots; i++) {
                    if (i < startIndex || i >= endIndex) continue;

                    let col = drawnIndex % cols;
                    let row = Math.floor(drawnIndex / cols);
                    let x = startX + col * (slotSize + spacing);
                    let y = startY + row * (slotSize + spacing);

                    if (clickX >= x && clickX <= x + slotSize && clickY >= y && clickY <= y + slotSize) {
                        clickedSlotIndex = i;
                        break;
                    }
                    drawnIndex++;
                }

                if (clickedSlotIndex !== -1) {
                    const item = hero && hero.inventory && hero.inventory[clickedSlotIndex];
                    const vendingWin = document.getElementById('vending-window');
                    const isVendingOpen = vendingWin && vendingWin.style.display === 'block';

                    // 🌟 露店出品モード（共通関数を呼び出し）
                    if (item && isVendingOpen) {
                        openVendingQuantityModal(item, item.count || 1, clickedSlotIndex);
                        return;
                    }

                    // アイテム移動・スワップロジック
                    if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1 && selectedSlotIndex !== clickedSlotIndex) {
                        socket.emit('swapItems', { from: selectedSlotIndex, to: clickedSlotIndex });
                        if (typeof playDropSound === 'function') playDropSound();
                        selectedSlotIndex = -1;
                        canvas.style.cursor = "grab"; 
                    } else if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex === clickedSlotIndex) {
                        selectedSlotIndex = -1; 
                        canvas.style.cursor = "grab";
                        if (typeof playDropSound === 'function') playDropSound();
                    } else if (item) {
                        selectedSlotIndex = clickedSlotIndex; 
                        canvas.style.cursor = "grabbing"; 
                        if (typeof playHoverSound === 'function') playHoverSound();
                    }
                    return;
                } else {
                    if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1) {
                        const item = hero.inventory[selectedSlotIndex];
                        if (item && typeof openDropForm === 'function') {
                            openDropForm(selectedSlotIndex, item);
                            selectedSlotIndex = -1;
                            canvas.style.cursor = "grab";
                            return;
                        }
                    }
                }
            }
        }

        if (win.isMouseOverHeader(clickX, clickY)) {
            win.isDragging = true;
            win.dragOffsetX = clickX - win.x;
            win.dragOffsetY = clickY - win.y;
            return;
        }
        return; 
    }

    // 3. 🎒 10スロットインベントリ判定
    if (clickY >= 130 && clickY <= 170) {
        const index = Math.floor((clickX - 20) / 48);
        if (index >= 0 && index < 10) {
            const item = inventoryVisualBuffer && inventoryVisualBuffer[index];
            const vendingWin = document.getElementById('vending-window');
            const isVendingOpen = vendingWin && vendingWin.style.display === 'block';

            // 🌟 露店出品モード（共通関数を呼び出し）
            if (item && isVendingOpen) {
                openVendingQuantityModal(item, item.count || 1, index);
                return;
            }

            // アイテム移動・スワップロジック（10スロット用）
            if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1 && selectedSlotIndex !== index) {
                socket.emit('swapItems', { from: selectedSlotIndex, to: index });
                if (typeof playDropSound === 'function') playDropSound();
                selectedSlotIndex = -1;
                canvas.style.cursor = "grab"; 
            } else if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex === index) {
                selectedSlotIndex = -1; 
                canvas.style.cursor = "grab";
                if (typeof playDropSound === 'function') playDropSound();
            } else if (item) {
                selectedSlotIndex = index; 
                canvas.style.cursor = "grabbing"; 
                if (typeof playHoverSound === 'function') playHoverSound();
            }
            return; 
        }
    } else {
        if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1) {
            const item = inventoryVisualBuffer && inventoryVisualBuffer[selectedSlotIndex];
            if (item && typeof openDropForm === 'function') {
                openDropForm(selectedSlotIndex, item);
                selectedSlotIndex = -1;
                canvas.style.cursor = "grab";
                return;
            }
        }
    }

    // ============================================================
// 4. 🏪 露店看板クリック判定（カスタムアラート通知・入室ブロック版）
// ============================================================
if (typeof activeOfflineShops !== 'undefined' && activeOfflineShops.length > 0) {
    // 🌟 今自分がいるチャンネルを正確に取得する
    const myCurrentChannel = (typeof hero !== 'undefined' && hero.channel !== undefined) ? Number(hero.channel) : 1;

    for (let shop of activeOfflineShops) {
        
        // 🌟 1. ショップのターゲットチャンネルを取得
        const shopTargetChannel = Number(shop.channel ?? shop.channelId ?? shop.ch ?? 1);

        // 🌟 2. 【チャンネルガード】自分と違うチャンネルのショップなら、この判定を完全にスキップ！
        if (myCurrentChannel !== shopTargetChannel) {
            continue; // 🛑 別のチャンネルなのでクリック判定を行わない
        }

        const boxWidth = 140, boxHeight = 110;
        const boxX = (shop.x || 0) - (boxWidth / 2);
        const boxY = (shop.y || 0) - 85;

        if (clickX >= boxX && clickX <= boxX + boxWidth &&
            clickY >= boxY && clickY <= boxY + boxHeight) {
            
            // 🛑 【超重要ガード】今まさに「赤丸禁止マーク」の状態（他人が編集中、または自分がすでに編集中）かどうかを判定
            const isMyStore = (typeof hero !== 'undefined' && (shop.owner_id === hero.dbId || shop.dbId === hero.dbId));
            const isShopBeingEdited = shop.isEditing || (isMyStore && window.isVendingWindowOpen === true);

            if (isShopBeingEdited) {
                console.log("🚫 [VENDING] この店舗は現在編集中（赤丸禁止マーク）のため、入室できません。");
                
                // 🌟 【ここを追加】入室できない旨をカスタムアラートで表示する
                if (typeof showCustomAlert === 'function') {
                    showCustomAlert("この店舗は現在設定・編集中（赤丸状態）のため入室できません。");
                }

                return; // 👈 ここで処理を完全にストップし、入室やウィンドウ展開を阻止！
            }

            if (typeof playMouseClickSound === 'function') playMouseClickSound();

            const shopOwnerId = shop.owner_id ?? shop.dbId ?? shop.id;
            const hasHero = !!hero;
            const isMyShop = hasHero && (hero.dbId != null) && (Number(shopOwnerId) === Number(hero.dbId));

            if (isMyShop) {
                // 🌟 ここで「自分の露店ウィンドウが開いた」というグローバルフラグを立てる！
                window.isVendingWindowOpen = true;
                
                setupMyShopManagementUI(shop);
                if (typeof openVendingMenu === 'function') {
                    openVendingMenu();
                } else {
                    const myWin = document.getElementById('vending-window');
                    if (myWin) myWin.style.display = 'block';
                }

                if (typeof socket !== 'undefined' && socket && socket.connected) {
                    // 🌟 【ここを追加】サーバーへ「この店を編集中にしたよ」と送信する
                    const currentShopId = shop.id || shop.owner_id || shop.dbId;
                    socket.emit('vending_editing_status_change', { 
                        shopId: currentShopId, 
                        isEditing: true 
                    });

                    socket.emit('request_latest_shop_data', { shopId: shop.id, ownerId: shopOwnerId });
                }
                return;
            } else {
                const fallbackItems = shop.items || [];
                if (typeof socket !== 'undefined' && socket && socket.connected) {
                    socket.emit('request_latest_shop_data', { shopId: shop.id || shop.owner_id, ownerId: shopOwnerId });
                    const latestDataHandler = (data) => {
                        if (data && data.items && String(data.ownerId || data.shopId) === String(shop.owner_id)) {
                            shop.items = data.items; 
                            const shopDataForWindow = {
                                id: shop.owner_id,
                                vending_title: shop.title,
                                items: data.items
                            };
                            if (typeof openOtherPlayerVending === 'function') {
                                openOtherPlayerVending(shopDataForWindow);
                            }
                            socket.off('vending_latest_data_res', latestDataHandler);
                        }
                    };
                    socket.off('vending_latest_data_res');
                    socket.on('vending_latest_data_res', latestDataHandler);
                } else {
                    const shopDataForWindow = {
                        id: shop.owner_id,
                        vending_title: shop.title,
                        items: fallbackItems
                    };
                    if (typeof openOtherPlayerVending === 'function') {
                        openOtherPlayerVending(shopDataForWindow);
                    }
                }
            }
            return;
        }
    }
}

    // B. 有人露店看板のクリック判定
    const targetPlayers = (typeof others !== 'undefined') ? others : (typeof players !== 'undefined') ? players : {};
    for (let id in targetPlayers) {
        const p = targetPlayers[id];
        if (p.is_vending && p.id !== hero.id) {
            if (p.vending_rect) {
                const r = p.vending_rect;
                if (clickX >= r.x && clickX <= r.x + r.w && clickY >= r.y && clickY <= r.y + r.h) {
                    if (typeof playMouseClickSound === 'function') playMouseClickSound();
                    if (typeof openOtherPlayerVending === 'function') {
                        openOtherPlayerVending(p); 
                    }
                    return; 
                }
            }
        }
    }
});

// サーバーから最新のショップデータを受け取ったイベント
socket.on('latest_shop_data_response', (latestShopData) => {
    if (latestShopData) {
        console.log("📥 データベース（vending_shops）から最新の店舗データを適用しました:", latestShopData);
        // 現在露店管理ウィンドウが開いている、または自分の店であればUIを更新
        setupMyShopManagementUI(latestShopData);
    }
});

// ============================================================
// :::MOUSE_MOVE_CURSOR_CONTROLLER::: 🖱️ チャンネル厳格ガード版
// ============================================================
canvas.addEventListener('mousemove', (event) => {
    if (window.isDisconnected) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // 🌟 今自分がいるチャンネルを正確に取得する
    const myCurrentChannel = (typeof hero !== 'undefined' && hero.channel !== undefined) ? Number(hero.channel) : 1;

    let isOverPointer = false;

    // 1. 無人露店の判定（チャンネルガード追加）
    if (typeof activeOfflineShops !== 'undefined' && activeOfflineShops.length > 0) {
        for (let shop of activeOfflineShops) {
            // ショップのターゲットチャンネルを取得
            const shopTargetChannel = Number(shop.channel ?? shop.channelId ?? shop.ch ?? 1);

            // 🌟 違うチャンネルならホバー判定をスキップ！
            if (myCurrentChannel !== shopTargetChannel) {
                continue;
            }

            const boxWidth = 140;  
            const boxHeight = 110; 
            const boxX = (shop.x || 0) - (boxWidth / 2);
            const boxY = (shop.y || 0) - 85;  

            if (mouseX >= boxX && mouseX <= boxX + boxWidth &&
                mouseY >= boxY && mouseY <= boxY + boxHeight) {
                isOverPointer = true;
                break;
            }
        }
    }

    // 2. 有人露店の判定（チャンネルガード追加）
    if (!isOverPointer) {
        const targetPlayers = (typeof others !== 'undefined') ? others : (typeof players !== 'undefined') ? players : {};
        for (let id in targetPlayers) {
            const p = targetPlayers[id];
            
            // 🌟 プレイヤーのチャンネルを取得（未定義の場合は 1 とする）
            const playerChannel = (p.channel !== undefined) ? Number(p.channel) : 1;

            // 🌟 違うチャンネルならホバー判定をスキップ！
            if (myCurrentChannel !== playerChannel) {
                continue;
            }

            if (p.is_vending && p.id !== hero.id && p.vending_rect) {
                const r = p.vending_rect;
                if (mouseX >= r.x && mouseX <= r.x + r.w && mouseY >= r.y && mouseY <= r.y + r.h) {
                    isOverPointer = true;
                    break;
                }
            }
        }
    }

    // 3. 🌟 ドラッグ中でなければ、クラスの有無を切り替えるだけ
    if (canvas.style.cursor !== "grabbing" && canvas.style.cursor !== "grab") {
        canvas.classList.toggle('is-pointer', isOverPointer);
    }
});

// ============================================================
// :::GET_PRIORITY_WINDOW::: 🖱️ 最前面ウィンドウと操作領域の特定
// ============================================================
/**
 * 役割：
 * - 各ウィンドウの表示状態(isOpen)と座標(x, y, w, h)から、マウス直下のウィンドウを抽出
 * - windowStackに基づき、重なり順で最も手前にあるものを優先
 * - ウィンドウ内の「ヘッダー領域(上部30px)」かどうかを判定
 * - 操作対象（ウィンドウIDと領域タイプ）をオブジェクトで返却
 */
function getPriorityWindow(mx, my) {
    // 1. 各ウィンドウの「全体」にマウスが乗っているか判定
    const isOverStats = (gameWindows.status.isOpen && 
        mx >= gameWindows.status.x && mx <= gameWindows.status.x + 300 && 
        my >= gameWindows.status.y && my <= gameWindows.status.y + 250);
        
    const isOverInv = (gameWindows.inventory.isOpen && 
        mx >= gameWindows.inventory.x && mx <= gameWindows.inventory.x + gameWindows.inventory.w && 
        my >= gameWindows.inventory.y && my <= gameWindows.inventory.y + gameWindows.inventory.h);
        
    const isOverExtra = (gameWindows.extra.isOpen && 
        mx >= gameWindows.extra.x && mx <= gameWindows.extra.x + gameWindows.extra.w && 
        my >= gameWindows.extra.y && my <= gameWindows.extra.y + gameWindows.extra.h);

    // 🌟 重なっている窓を特定（元のロジックを維持）
    let activeWindows = [];
    if (isOverStats) activeWindows.push("status");
    if (isOverInv) activeWindows.push("inventory");
    if (isOverExtra) activeWindows.push("extra");

    if (activeWindows.length > 0) {
        // stack の中で一番後ろ（＝手前）にあるものを特定
        for (let i = windowStack.length - 1; i >= 0; i--) {
            const winId = windowStack[i];
            if (activeWindows.includes(winId)) {
                
                // 🌟 追加：特定したウィンドウの「ヘッダー部分(上部30px)」にマウスがあるか判定
                const win = gameWindows[winId];
                // gameWindows.status のように個別に幅が指定されている場合を考慮
                const winW = (winId === "status") ? 300 : win.w;
                
                const isHeader = (my >= win.y && my <= win.y + 30);

                // 文字列だけでなく、情報を持たせたオブジェクトを返す
                return { id: winId, isHeader: isHeader };
            }
        }
    }
    return { id: "none", isHeader: false };
}

// ============================================================
// 📡 [SECTION 6: NETWORK] 通信・同期
// 役割: サーバー(Socket.io)とのパケット送受信
// ============================================================
// ============================================================
// :::SOCKET_CHAT_HANDLER::: 💬 チャットメッセージ受信と表示フィルタリング
// ============================================================
/**
 * 役割：
 * - 受信データの振り分け：内緒話やグループ会話などを画面上の吹き出しから除外
 * - 重なり防止：同一プレイヤーの既存の吹き出し(data.id)を検索・削除し、最新メッセージのみを保持
 * - 表示用データの格納：メッセージ内容(text)と生存時間(timer)を吹き出し描画リストに追加
 */
socket.on('chat', data => {
  // 🌟【修正】内緒話（whisper）の場合は、描画リストに追加しない
  // これにより、画面上の吹き出しとして描画されるのを防ぎます
  if (data.type === 'whisper' || data.type === 'group' || data.type === 'friend') return;

  // 🌟【追加：重なり防止】
  // 同じプレイヤー(data.id)の古い吹き出しが配列に残っていたら、新しいのを入れる前に削除する
  chatMessages = chatMessages.filter(msg => msg.id !== data.id);

  // id, text に加えて type も保存しておくと、後で描画時に色を変えられます
  chatMessages.push({ 
    id: data.id, 
    text: data.text, 
    type: data.type,
    timer: VIEW_CONFIG.chatTimer 
  });
});

// ============================================================
// :::SOCKET_YOUR_ID::: 🆔 自身のソケットID受信とHeroへの反映
// ============================================================
/**
 * 役割：
 * - サーバー接続時に割り当てられた一意のIDを受け取る
 * - 自身のゲーム内キャラクター（hero）へIDを保持させ、ネットワーク上での自身を定義する
 * - 通信プロトコルの最初の一歩として、プレイヤーの認識を確実にする
 */
socket.on('your_id', id => {
  console.log("My socket ID is:", id);
  // もし hero オブジェクトが既にあるなら ID を覚えさせる
  if (typeof hero !== 'undefined') hero.id = id;
});

function handleServerEvents(data) {
    if (!data.lastPickedItems || data.lastPickedItems.length === 0) return;

    data.lastPickedItems.forEach(picked => {
        // --- 🌟 ボーナス色の計算（詳細な8段階ランク判定） ---
        let bonusColor = '#ffffff'; // デフォルトは白
        if (picked.totalALLStats !== undefined && picked.totalFirstStats !== undefined) {
            const bonus = picked.totalALLStats - picked.totalFirstStats;
            
            // 灰 < 白 < 橙 < 青 < 紫 < 黄 < 緑 < 赤 の順に判定
            if (bonus >= 30) {
                bonusColor = "#ff0000"; // 神級 (赤)
            } else if (bonus >= 25) {
                bonusColor = "#00ff00"; // 超伝説 (緑)
            } else if (bonus >= 20) {
                bonusColor = "#ffff00"; // 極上 (黄)
            } else if (bonus >= 15) {
                bonusColor = "#ff00ff"; // 伝説 (紫)
            } else if (bonus >= 10) {
                bonusColor = "#00ccff"; // 希少 (青)
            } else if (bonus >= 5) {
                bonusColor = "#ff9900"; // 良品 (橙)
            } else if (bonus >= 0) {
                bonusColor = "#ffffff"; // 標準 (白)
            } else {
                bonusColor = "#aaaaaa"; // 粗悪 (灰)
            }
        }

        // 📷 写真ドロップ情報の引き継ぎ
        const isPhoto = Boolean(
            picked.isPhoto ||
            picked.type === 'photo_drop' ||
            picked.category === 'photo' ||
            picked.photo_src ||
            picked.photoSrc
        );
        const resolvedPhotoSrc = isPhoto
            ? (
                picked.photo_src ||
                picked.photoSrc ||
                window._lastPickedPhotoSrc ||
                (window._lastCollectedPhoto && window._lastCollectedPhoto.src) ||
                ''
            )
            : '';

        // ① 吸い込みエフェクトの追加
        const effObj = {
            type: picked.type,
            timer: VIEW_CONFIG.pickupEffect.duration,
            startX: picked.x + 20,
            startY: (picked.y > VIEW_CONFIG.groundThreshold) 
                ? (VIEW_CONFIG.groundY - 20) 
                : picked.y,
            targetPlayerId: picked.pickerId,
            // 🌟 決定した詳細ランク色をエフェクト情報に追加
            effectColor: bonusColor,
            // 🌟 モンスターカードの識別情報・ランク・アイコンを確実にエフェクトへ引き継ぐ
            monsterKey: picked.monsterKey || (picked.type !== 'monster_card' ? picked.type : null),
            name: picked.name || picked.monsterKey || picked.type,
            iconUrl: picked.iconUrl || picked.icon_url || null,
            cardId: picked.cardId,
            cardRank: picked.cardRank !== undefined ? picked.cardRank : picked.rank,
            // 🌟 写真ドロップの識別情報・画像ソースを引き継ぐ
            isPhoto: isPhoto,
            category: picked.category || (isPhoto ? 'photo' : undefined),
            photo_src: resolvedPhotoSrc
        };

        console.log('🧲 [DBG-CLIENT pickingUpEffects.push]', {
            pickedRaw: picked,
            effObj
        });

        pickingUpEffects.push(effObj);

        // ② アイテム取得ログ（省略・維持）
        /*
        if (picked.pickerId === socket.id) {
            if (picked.type !== 'medal1') {
                const config = ITEM_CONFIG[picked.type] || { name: 'アイテム' };
                itemLogs.push({
                    text: `Bag: ${config.name} を手に入れました`,
                    timer: VIEW_CONFIG.log.displayTime
                });
                if (itemLogs.length > VIEW_CONFIG.log.maxCount) {
                    itemLogs.shift();
                }
            }
        }
        */

        // ③ 取得音の再生
        if (typeof playItemSound === 'function') {
            playItemSound();
        }
    });
}

// 1. 通知を保存しておくための配列（空のリスト）
let gameNotifications = [];

// ============================================================
// :::ADD_NOTIFICATION::: 🔔 通知ログの追加と表示管理
// ============================================================
/**
 * 役割：
 * - 通知メッセージ（text）と色（color）をリストに追加
 * - 表示期間(timer)と透明度(alpha)の初期化
 * - 画面占有を防ぐための最大件数（5件）制限
 */
function addNotification(text, color = "#ffffff") {
    gameNotifications.push({
        text: text,
        color: color,
        timer: 180, // 約3秒間表示
        alpha: 1.0  // 最初はくっきり表示
    });

    // メッセージが溜まりすぎると画面が埋まるので、5件までに制限
    if (gameNotifications.length > 5) {
        gameNotifications.shift(); // 一番古いものを消す
    }
    
    console.log("通知ログを追加しました:", text); // 確認用
}

// ============================================================
// :::DRAW_NOTIFICATION_AREA::: 🔔 通知エリアのレンダリング処理
// ============================================================
/**
 * 役割：
 * - 通知リストが空の場合は描画をスキップ
 * - 右寄せ（textAlign: right）配置と、影付きテキストの描画
 * - タイマーに応じたフェードアウト（alpha減少）処理
 * - 描画終了後の古い通知リストのクリーンアップ（filter）
 */
function drawNotificationArea(ctx, canvasWidth, canvasHeight) {
    if (gameNotifications.length === 0) return; // 通知がなければ何もしない

    const paddingRight = 20;
    const paddingBottom = 40; 
    const lineHeight = 25;

    ctx.save();
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "right"; // 右側に揃える

    gameNotifications.forEach((note, index) => {
        // 新しいものほど下に、古いものほど上に押し上げられる計算
        const y = canvasHeight - paddingBottom - ((gameNotifications.length - 1 - index) * lineHeight);
        const x = canvasWidth - paddingRight;

        ctx.globalAlpha = note.alpha;

        // 文字の影を描く（読みやすくするため）
        ctx.fillStyle = "black";
        ctx.fillText(note.text, x + 1, y + 1);

        // 文字の本体を描く
        ctx.fillStyle = note.color;
        ctx.fillText(note.text, x, y);

        // 時間を減らして、終わり際に少しずつ透明にする
        note.timer--;
        if (note.timer < 30) {
            note.alpha -= 0.03;
        }
    });

    ctx.restore();

    // 表示時間が終わった通知をリストから削除する
    gameNotifications = gameNotifications.filter(note => note.timer > 0);
}

// 🌟 ファイルの冒頭（socket.on の外）
if (typeof window.currentChannelId === 'undefined') {
    window.currentChannelId = null;
}
if (typeof window.prevPlayerIds === 'undefined') {
    window.prevPlayerIds = new Set();
}

// 🌟 追加：ログイン通知が出たばかりの人を一時的に記憶するセット（2重通知防止用）
if (typeof window.recentLoginIds === 'undefined') {
    window.recentLoginIds = new Set();
}

// ============================================================
// :::DRAW_NOTIFICATIONS_UI::: 🍁 メイプル風ミニウィンドウ通知の描画
// ============================================================
/**
 * 役割：
 * - 描画コンテキスト(ctx)の生存確認とエラーハンドリング
 * - ウィンドウの座標計算と、配列データの生存期間(timer/alpha)管理
 * - グラデーション背景、枠線、ハイライト、テキストの重畳描画
 * - メッセージのフェードアウト処理と、描画終了後のクリーンアップ(splice)
 */
function drawNotifications(ctx) {
    // 🚨 デバッグ1: そもそも関数が毎フレーム呼ばれているかチェック
    // (コンソールが埋まるのを防ぐため、通知がある時だけログを出します)
    if (gameNotifications && gameNotifications.length > 0) {
        console.log(`[DEBUG 1] drawNotificationsが実行されました。現在蓄積されている通知数: ${gameNotifications.length}件`);
    } else {
        return; // 通知が空ならここで終了
    }

    // 🚨 デバッグ2: 引数として渡された ctx (キャンバスのコンテキスト) が正常かチェック
    if (!ctx) {
        console.error("❌ [DEBUG 2] エラー: 引数 'ctx' が空っぽです！描画するためのコンテキストが渡されていません。");
        return;
    } else {
        // コンテキストが正常なら、念のため canvas オブジェクトが紐づいているか確認
        if (!ctx.canvas) {
            console.warn("⚠️ [DEBUG 2] 警告: ctx は存在しますが、ctx.canvas が未定義です。座標計算でエラーが起きる可能性があります。");
        }
    }

    // 🎨 メイプル風ミニウィンドウのサイズ・配置設定
    const winWidth = 230;
    const winHeight = 45;
    const gap = 6; 

    // 📍 座標の計算（ここでキャンバスの幅・高さが正しく取得できているか）
    const canvasWidth = ctx.canvas ? ctx.canvas.width : 800;  // フォールバック付き
    const canvasHeight = ctx.canvas ? ctx.canvas.height : 600; // フォールバック付き
    
    // 🌟 修正：Y座標が1135だと画面外に消えてしまうため、基準値を250px上に引き上げました
    const startX = canvasWidth - winWidth - 20; 
    let startY = canvasHeight - winHeight - 250; 

    // 💡 もし右側で他のUI（チャット等）と被る場合は、下の2行のコメントアウト(//)を外すと左上に強制固定できます
    // const startX = 20;
    // let startY = 120;

    // 配列の更新（タイマー減少とフェードアウト処理）
    for (let i = gameNotifications.length - 1; i >= 0; i--) {
        const notif = gameNotifications[i];
        notif.timer--;

        if (notif.timer <= 30) {
            notif.alpha = notif.timer / 30;
        }

        if (notif.timer <= 0) {
            gameNotifications.splice(i, 1);
            continue;
        }
    }

    // 🖌️ 通知ウィンドウを1件ずつレンダリング
    gameNotifications.forEach((notif, index) => {
        // 🚨 デバッグ3: 各通知データの中身と、計算された描画座標を監視
        const x = startX;
        const y = startY - (index * (winHeight + gap));
        console.log(`[DEBUG 3] 通知[${index}]を描画します。文字: "${notif.text}", 色: ${notif.color}, 透過度(alpha): ${notif.alpha}, 描画位置: (X: ${x}, Y: ${y})`);

        ctx.save();
        
        ctx.globalAlpha = notif.alpha; 

        // --------------------------------------------------------
        // 🍁 1. メイプル風ネイビーブルーの背景グラデーション
        // --------------------------------------------------------
        try {
            const gradient = ctx.createLinearGradient(x, y, x, y + winHeight);
            gradient.addColorStop(0, "rgba(13, 23, 44, 0.85)");  
            gradient.addColorStop(1, "rgba(31, 52, 90, 0.85)");  
            ctx.fillStyle = gradient;
            
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(x, y, winWidth, winHeight, 4);
            } else {
                ctx.rect(x, y, winWidth, winHeight);
            }
            ctx.fill();
			ctx.fillStyle = "red";
            ctx.fillRect(x, y, 100, 40);
            // 🚨 デバッグ4: 背景の四角形（fill）がエラーなく通過したか
            // console.log(`[DEBUG 4] 背景四角形の描画処理を通過しました。`);
        } catch (err) {
            console.error("❌ [DEBUG 4] エラー: 背景ウィンドウの四角形描画中に例外が発生しました:", err.message);
        }

        // --------------------------------------------------------
        // 🍁 2. 外枠
        // --------------------------------------------------------
        ctx.strokeStyle = "rgba(16, 16, 16, 0.9)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // --------------------------------------------------------
        // 🍁 3. 内側のハイライト
        // --------------------------------------------------------
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, y + 1, winWidth - 2, winHeight - 2);

        // --------------------------------------------------------
        // 🍁 4. メッセージテキストの描画
        // --------------------------------------------------------
        ctx.font = "bold 12px 'Arial', 'Hiragino Kaku Gothic ProN', sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";

        // 黒いフチ
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillText(notif.text, x + 15, y + (winHeight / 2) + 1);

        // メイン文字色
        ctx.fillStyle = notif.color;
        ctx.fillText(notif.text, x + 14, y + (winHeight / 2));

        ctx.restore();
    });
}

// 吹き出しを閉じる関数
function closeMaplePopup() {
    const popup = document.getElementById('maple-popup-bubble');
    if (popup) {
        popup.style.display = 'none';
    }
}

// 🌐 グローバル通知の受信と制御
socket.on('globalNotification', (data) => {
    if (data && data.senderId === socket.id) {
        return; 
    }

    if (data && data.message) {
        // 右下のログエリアに表示
        if (typeof addNotification === 'function') {
            const targetColor = (data.type === 'LOGIN') ? "#FFF677" : (data.color || "#FFFFFF");
            addNotification(data.message, targetColor);
        }
        
        // ログイン音を鳴らす
        if (typeof playInviteSound === 'function') {
            playInviteSound();
        }

        // 🌟 画像のようなメイプル風吹き出しポップアップを表示する
        const popup = document.getElementById('maple-popup-bubble');
        const popupText = document.getElementById('maple-popup-text');
        
        if (popup && popupText) {
            popupText.textContent = data.message;
            popup.style.display = 'block';

            // （オプション）一定時間（例：5秒後）に自動で消したい場合はコメントアウトを外す
            /*
            clearTimeout(window._maplePopupTimer);
            window._maplePopupTimer = setTimeout(() => {
                closeMaplePopup();
            }, 5000);
            */
        }

        // 🌟 ログイン通知（type: 'LOGIN'）の場合、そのIDを一時的に記録する
        if (data.type === 'LOGIN' && data.senderId) {
            window.recentLoginIds.add(data.senderId);
            setTimeout(() => {
                window.recentLoginIds.delete(data.senderId);
            }, 500);
        }
    }
});

// 🌟 サーバーから届いたリストを保持するための変数（関数の外に置く）
let currentOnlinePlayers = [];

// ============================================================
// :::SOCKET_UPDATE_PLAYER_LIST::: 👥 オンラインプレイヤーリストの同期
// ============================================================
/**
 * 役割：
 * - サーバー側で管理されている現在のオンラインプレイヤー一覧を受信
 * - クライアント側のデータ保持変数(currentOnlinePlayers)を最新の情報へ書き換える
 * - 💡 【修正】既存の露店データ（modeやmonsterTypeなど）が消えてしまわないよう確実にマージする！
 */
socket.on('updatePlayerList', (playerList) => {
    if (!Array.isArray(playerList)) return;

    // 既存のプレイヤーデータをマップ化して保持しておく（IDをキーにする）
    const existingMap = new Map();
    if (Array.isArray(currentOnlinePlayers)) {
        currentOnlinePlayers.forEach(p => {
            const pid = p.dbId || p.id || p.socketId;
            if (pid) existingMap.set(pid, p);
        });
    }

    // 新しいリストをベースにしつつ、既存の露店プロパティが undefined なら絶対に保護する
    currentOnlinePlayers = playerList.map(newP => {
        const pid = newP.dbId || newP.id || newP.socketId;
        const oldP = pid ? existingMap.get(pid) : null;

        if (oldP) {
            return {
                ...oldP,
                ...newP,

                domain: newP.domain || oldP.domain || "", // 🌟 念のため既存domainも保護
                mode: newP.mode || oldP.mode || oldP.vending_mode || 'monster',
                vending_mode: newP.vending_mode || oldP.vending_mode || newP.mode || 'monster',
                monsterType: newP.monsterType || oldP.monsterType || oldP.monster_type || 'Monster5',
                monster_type: newP.monster_type || oldP.monster_type || newP.monsterType || 'Monster5',
                is_vending: newP.is_vending !== undefined ? newP.is_vending : (oldP.is_vending || false)
            };
        }

        return {
            ...newP,
            domain: newP.domain || "", // 🌟 空文字に正規化
            mode: newP.mode || newP.vending_mode || 'monster',
            vending_mode: newP.vending_mode || newP.mode || 'monster',
            monsterType: newP.monsterType || newP.monster_type || 'Monster5',
            monster_type: newP.monster_type || newP.monsterType || 'Monster5',
            is_vending: newP.is_vending || false
        };
    });
});

// ==========================================
// 1. 共通のオフセット計算ヘルパー関数（外側に分離）
// ==========================================
function getButtonOffsetY(y, isHovered, isPressed) {
    if (isPressed) return y; // アクティブ時は沈む分なし
    return isHovered ? y - 1 : y; // ホバー時は -1px
}

// ==========================================
// 2. 状態初期化 & イベントリスナー
// ==========================================
if (typeof GLOBAL_UI_STATE === 'undefined') {
    GLOBAL_UI_STATE = {};
}
GLOBAL_UI_STATE.globalEventBtn = { x: 20, y: 0, w: 76, h: 28, hovered: false, pressed: false };
GLOBAL_UI_STATE.globalLibraryBtn = { x: 106, y: 0, w: 76, h: 28, hovered: false, pressed: false }; // 💡 変更
GLOBAL_UI_STATE.globalGalleryBtn = { x: 192, y: 0, w: 92, h: 28, hovered: false, pressed: false };
// ※もし「本を書く」ボタンも併用する場合はこちらを生かしてください
// GLOBAL_UI_STATE.globalWriteBookBtn = { x: 192, y: 0, w: 76, h: 28, hovered: false, pressed: false };

if (!window._canvasUIEventsAttached) {
    window._canvasUIEventsAttached = true;
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        
        const eb = GLOBAL_UI_STATE.globalEventBtn;
        if (eb) eb.hovered = (mx >= eb.x && mx <= eb.x + eb.w && my >= eb.y && my <= eb.y + eb.h);
        
        const lb = GLOBAL_UI_STATE.globalLibraryBtn;
        if (lb) lb.hovered = (mx >= lb.x && mx <= lb.x + lb.w && my >= lb.y && my <= lb.y + lb.h);

        const gb = GLOBAL_UI_STATE.globalGalleryBtn;
        if (gb) gb.hovered = (mx >= gb.x && mx <= gb.x + gb.w && my >= gb.y && my <= gb.y + gb.h);
    });
    
    canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        
        const eb = GLOBAL_UI_STATE.globalEventBtn;
        if (eb && eb.hovered) eb.pressed = true;
        
        const lb = GLOBAL_UI_STATE.globalLibraryBtn;
        if (lb && lb.hovered) lb.pressed = true;

        const gb = GLOBAL_UI_STATE.globalGalleryBtn;
        if (gb && gb.hovered) gb.pressed = true;
    });
    
    window.addEventListener('mouseup', () => {
        // 🎁 イベントボタンの処理
        const eb = GLOBAL_UI_STATE.globalEventBtn;
        if (eb) {
            if (eb.pressed && eb.hovered) {
                console.log('「イベント」ボタンがクリックされました！');
                if (typeof gameWindows !== 'undefined' && gameWindows.event) {
                    gameWindows.event.isOpen = !gameWindows.event.isOpen;
                    // 🌟 開いた状態になったら最前面へ移動
                    if (gameWindows.event.isOpen) {
                        windowStack = windowStack.filter(item => item !== "event");
                        windowStack.push("event");
                    }
                }
            }
            eb.pressed = false;
        }
        
        // 📚 図書館ボタンの処理
        const lb = GLOBAL_UI_STATE.globalLibraryBtn;
        if (lb) {
            if (lb.pressed && lb.hovered) {
                console.log('「図書館」ボタンがクリックされました！');
                if (typeof gameWindows !== 'undefined' && gameWindows.library) {
                    gameWindows.library.isOpen = !gameWindows.library.isOpen;
                    // 🌟 開いた状態になったら最前面へ移動
                    if (gameWindows.library.isOpen) {
                        windowStack = windowStack.filter(item => item !== "library");
                        windowStack.push("library");
                    }
                }
            }
            lb.pressed = false;
        }

        // 🖼️ ギャラリーボタンの処理
        const gb = GLOBAL_UI_STATE.globalGalleryBtn;
        if (gb) {
            if (gb.pressed && gb.hovered) {
                console.log('「ギャラリー」ボタンがクリックされました！');
                if (typeof gameWindows !== 'undefined' && gameWindows.gallery) {
                    gameWindows.gallery.isOpen = !gameWindows.gallery.isOpen;
                    // 🌟 開いた状態になったら最前面へ移動
                    if (gameWindows.gallery.isOpen) {
                        windowStack = windowStack.filter(item => item !== "gallery");
                        windowStack.push("gallery");
                    }
                }
            }
            gb.pressed = false;
        }
    });
}

// ==========================================
// 3. 各ボタンの描画関数
// ==========================================

function drawCanvasLeftEdgeEventButton(ctx) {
    const btnW = 76;
    const btnH = 26;
    const btnX = 20;
    const screenH = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.SCREEN_HEIGHT) 
        ? VIEW_CONFIG.SCREEN_HEIGHT 
        : (ctx.canvas ? ctx.canvas.height : 600);
    const baseY = screenH - 420;

    const eb = GLOBAL_UI_STATE.globalEventBtn || { hovered: false, pressed: false };
    const isHovered = eb.hovered;
    const isPressed = eb.pressed;

    let drawY = getButtonOffsetY(baseY, isHovered, isPressed);

    eb.x = btnX; eb.y = drawY; eb.w = btnW; eb.h = btnH;
    GLOBAL_UI_STATE.globalEventBtn = eb;

    ctx.save();

    if (isPressed) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
    } else if (isHovered) {
        ctx.shadowColor = 'rgba(56, 189, 248, 0.4)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
    }

    const grad = ctx.createLinearGradient(btnX, drawY, btnX, drawY + btnH);
    if (isHovered) {
        grad.addColorStop(0, 'rgba(51, 65, 85, 0.9)');
        grad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
    } else {
        grad.addColorStop(0, 'rgba(30, 41, 59, 0.8)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.9)');
    }

    const r = 5;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(btnX, drawY, btnW, btnH, r);
    } else {
        ctx.rect(btnX, drawY, btnW, btnH);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.strokeStyle = isHovered ? '#38bdf8' : 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (!isHovered && !isPressed) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(btnX + 1.5, drawY + 1.5, btnW - 3, btnH - 3);
    }

    ctx.fillStyle = isHovered ? '#ffffff' : '#60a5fa';
    ctx.font = '600 12px "Segoe UI", Tahoma, Geneva, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎁 イベント', btnX + btnW / 2, drawY + btnH / 2);

    ctx.restore();
}

function drawCanvasLibraryButton(ctx) {
    const btnW = 76;
    const btnH = 26;
    const btnX = 106; 
    const screenH = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.SCREEN_HEIGHT) 
        ? VIEW_CONFIG.SCREEN_HEIGHT 
        : (ctx.canvas ? ctx.canvas.height : 600);
    const baseY = screenH - 420;

    // 💡 globalLibraryBtn を使うように変更
    const lb = GLOBAL_UI_STATE.globalLibraryBtn || { hovered: false, pressed: false };
    const isHovered = lb.hovered;
    const isPressed = lb.pressed;

    let drawY = getButtonOffsetY(baseY, isHovered, isPressed);

    lb.x = btnX; lb.y = drawY; lb.w = btnW; lb.h = btnH;
    GLOBAL_UI_STATE.globalLibraryBtn = lb;

    ctx.save();

    if (isPressed) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
    } else if (isHovered) {
        ctx.shadowColor = 'rgba(56, 189, 248, 0.4)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
    }

    const grad = ctx.createLinearGradient(btnX, drawY, btnX, drawY + btnH);
    if (isHovered) {
        grad.addColorStop(0, 'rgba(51, 65, 85, 0.9)');
        grad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
    } else {
        grad.addColorStop(0, 'rgba(30, 41, 59, 0.8)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.9)');
    }

    const r = 5;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(btnX, drawY, btnW, btnH, r);
    } else {
        ctx.rect(btnX, drawY, btnW, btnH);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.strokeStyle = isHovered ? '#38bdf8' : 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (!isHovered && !isPressed) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(btnX + 1.5, drawY + 1.5, btnW - 3, btnH - 3);
    }

    ctx.fillStyle = isHovered ? '#ffffff' : '#60a5fa';
    ctx.font = '600 12px "Segoe UI", Tahoma, Geneva, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📚 図書館', btnX + btnW / 2, drawY + btnH / 2);

    ctx.restore();
}

function drawCanvasGalleryButton(ctx) {
    const btnW = 92;
    const btnH = 26;
    const btnX = 192; 
    const screenH = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.SCREEN_HEIGHT) 
        ? VIEW_CONFIG.SCREEN_HEIGHT 
        : (ctx.canvas ? ctx.canvas.height : 600);
    const baseY = screenH - 420;

    const gb = GLOBAL_UI_STATE.globalGalleryBtn || { hovered: false, pressed: false };
    const isHovered = gb.hovered;
    const isPressed = gb.pressed;

    let drawY = getButtonOffsetY(baseY, isHovered, isPressed);

    gb.x = btnX; gb.y = drawY; gb.w = btnW; gb.h = btnH;
    GLOBAL_UI_STATE.globalGalleryBtn = gb;

    ctx.save();

    if (isPressed) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
    } else if (isHovered) {
        ctx.shadowColor = 'rgba(56, 189, 248, 0.4)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
    }

    const grad = ctx.createLinearGradient(btnX, drawY, btnX, drawY + btnH);
    if (isHovered) {
        grad.addColorStop(0, 'rgba(51, 65, 85, 0.9)');
        grad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
    } else {
        grad.addColorStop(0, 'rgba(30, 41, 59, 0.8)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.9)');
    }

    const r = 5;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(btnX, drawY, btnW, btnH, r);
    } else {
        ctx.rect(btnX, drawY, btnW, btnH);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.strokeStyle = isHovered ? '#38bdf8' : 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (!isHovered && !isPressed) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(btnX + 1.5, drawY + 1.5, btnW - 3, btnH - 3);
    }

    ctx.fillStyle = isHovered ? '#ffffff' : '#60a5fa';
    ctx.font = '600 12px "Segoe UI", Tahoma, Geneva, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🖼️ ギャラリー', btnX + btnW / 2 - 40, drawY + btnH / 2);

    ctx.restore();
}

function makeWindowDraggableWithDebug(windowElement, headerElement) {
    if (!windowElement) {
        console.error("❌ [Debug] windowElement が見つかりません！");
        return;
    }
    if (!headerElement) {
        console.error("❌ [Debug] headerElement が見つかりません！");
        return;
    }

    console.log("✅ [Debug] ドラッグ機能を初期化しました。要素:", windowElement);

    let isDragging = false;
    let startX, startY;
    let initialLeft, initialTop;

    // 1. mousedownイベントの監視
    headerElement.addEventListener('mousedown', (e) => {
        console.log("🖱️ [Debug] mousedown検知. ターゲット:", e.target);

        if (e.target.id === 'profile-close-btn') {
            console.log("⚠️ [Debug] 閉じるボタンが押されたためドラッグをキャンセルします。");
            return;
        }

        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        console.log(`📌 [Debug] ドラッグ開始座標 -> startX: ${startX}, startY: ${startY}`);

        // 現在のCSSと位置の確認
        const computed = window.getComputedStyle(windowElement);
        console.log(`🔍 [Debug] 開始前のCSS position: ${computed.position}, transform: ${computed.transform}, left: ${computed.left}, top: ${computed.top}`);

        const rect = windowElement.getBoundingClientRect();
        console.log(`📐 [Debug] getBoundingClientRect() -> left: ${rect.left}, top: ${rect.top}, width: ${rect.width}, height: ${rect.height}`);

        // スタイルの強制適用
        windowElement.style.transform = 'none';
        windowElement.style.position = 'fixed';
        windowElement.style.left = `${rect.left}px`;
        windowElement.style.top = `${rect.top}px`;

        initialLeft = rect.left;
        initialTop = rect.top;
        console.log(`🔧 [Debug] 強制適用後のスタイル -> left: ${windowElement.style.left}, top: ${windowElement.style.top}`);

        e.preventDefault();
    });

    // 2. mousemoveイベントの監視
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return; // 引っ張っていない時は何もしない

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const newLeft = initialLeft + dx;
        const newTop = initialTop + dy;

        console.log(`🏃‍♂️ [Debug] ドラッグ中 -> dx: ${dx}, dy: ${dy} ==> 新座標(left: ${newLeft}, top: ${newTop})`);

        windowElement.style.left = `${newLeft}px`;
        windowElement.style.top = `${newTop}px`;
    });

    // 3. mouseupイベントの監視
    document.addEventListener('mouseup', () => {
        if (isDragging) {
            console.log("🛑 [Debug] mouseup検知. ドラッグ終了。");
        }
        isDragging = false;
    });
}

// 実行
window.addEventListener('DOMContentLoaded', () => {
    const profileWin = document.getElementById('profile-window');
    const profileHeader = profileWin ? profileWin.querySelector('.profile-header') : null;
    
    makeWindowDraggableWithDebug(profileWin, profileHeader);
});

// 画面全体のどこがクリックされても監視し、アイテム交換ボタンなら反応する
document.addEventListener("click", (event) => {
    // クリックされた要素が #profile-btn-trade、またはその中身の場合
    const tradeBtn = event.target.closest("#profile-btn-trade");
    if (!tradeBtn) return; // 違う場所なら何もしない

    const targetPlayer = window._selectedProfilePlayer;
    if (!targetPlayer) {
        console.log("選択中のプレイヤーがいません");
        return;
    }

    console.log(`${targetPlayer.name} へアイテム交換申し込み（イベント委譲経由）`);

    // 1. サーバーへトレード要求を送信
    if (typeof socket !== 'undefined' && targetPlayer.id) {
        const myHero = window.hero;
        socket.emit('sendTradeRequest', {
            targetId: targetPlayer.id,
            senderName: myHero ? myHero.name : "自分",
            model_id: myHero ? (myHero.model_id !== undefined ? myHero.model_id : (myHero.group || 0)) : 0,
            charVar: myHero ? (myHero.charVar || 1) : 1
        });
    }

    // 2. トレードウィンドウ側の自分の名前を設定
    const myNameEl = document.getElementById("trade-my-name");
    if (myNameEl) {
        myNameEl.textContent = (typeof hero !== 'undefined' && hero && hero.name) ? hero.name : "自分";
    }

    // 3. トレードウィンドウを表示
    const tradeWindow = document.getElementById("trade-window");
    if (tradeWindow) {
        tradeWindow.style.display = "block";
        
        if (typeof initTradeSlots === 'function') initTradeSlots();
        if (typeof drawMyTradeAvatar === 'function') drawMyTradeAvatar(window.hero);
    }

    // 4. システムメッセージを表示
    if (typeof addSystemMessage === 'function') {
        addSystemMessage(`${targetPlayer.name}との交換を申し込みました。相手の参加を待っています...`);
    }

    // 5. プロフィールウィンドウを閉じる
    window._isProfileWindowOpen = false;
    window._selectedProfilePlayer = null;
    
    const profileWin = document.getElementById("profile-window");
    if (profileWin) {
        profileWin.style.display = "none";
    }
});

// ============================================================
// 🤝 友達申請ボタンがクリックされたときの処理（イベント委譲経由）
// ============================================================
document.addEventListener("click", (event) => {
    // クリックされた要素が #profile-btn-friend、またはその中身の場合
    const friendBtn = event.target.closest("#profile-btn-friend");
    if (!friendBtn) return; // 違う場所なら何もしない

    const targetPlayer = window._selectedProfilePlayer;
    if (!targetPlayer) {
        console.log("選択中のプレイヤーがいません");
        return;
    }

    console.log(`${targetPlayer.name} へ友達申請を送信（イベント委譲経由）`);

    // 1. サーバーへフレンド申請を送信
    if (typeof socket !== 'undefined' && targetPlayer.username) {
        socket.emit('send_friend_request', { 
            targetUsername: targetPlayer.username 
        });
    } else {
        // もし username がなく name のみ保存されている場合のフォールバック
        socket.emit('send_friend_request', { 
            targetUsername: targetPlayer.name 
        });
    }

    // 2. システムメッセージを表示
    if (typeof addSystemMessage === 'function') {
        addSystemMessage(`${targetPlayer.name} にフレンド申請を送りました！`);
    }

    // 3. プロフィールウィンドウを閉じる
    window._isProfileWindowOpen = false;
    window._selectedProfilePlayer = null;
    
    const profileWin = document.getElementById("profile-window");
    if (profileWin) {
        profileWin.style.display = "none";
    }
});

// 確実に対象要素を取得してドラッグを有効化する即時実行関数
(function() {
    window.addEventListener('DOMContentLoaded', initProfileWindow);
    setTimeout(initProfileWindow, 500); // タイミングズレ対策

    function initProfileWindow() {
        const profileWin = document.getElementById('profile-window');
        if (!profileWin) return;

        // 二重初期化の防止
        if (profileWin.dataset.windowInitialized === "true") return;
        profileWin.dataset.windowInitialized = "true";

        const profileHeader = profileWin.querySelector('.profile-header');
        const closeBtn = document.getElementById('profile-close-btn');

        if (!profileHeader) {
            console.warn("⚠️️ .profile-header が見つかりませんでした。");
            return;
        }

        console.log("✅ プロフィールウィンドウの制御スクリプトが初期化されました！");

        // --- 1. 閉じるボタンの処理 ---
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                console.log("❌ 閉じるボタンが押されました。ウィンドウを非表示にします。");
                profileWin.style.display = 'none';
            });
        } else {
            console.warn("⚠️ #profile-close-btn が見つかりませんでした。");
        }

        // --- 2. ドラッグ移動の処理 ---
        let isDragging = false;
        let startX, startY;
        let initialLeft, initialTop;

        profileHeader.addEventListener('mousedown', (e) => {
            // 閉じるボタンが押されたときはドラッグさせない
            if (e.target.id === 'profile-close-btn') return;

            console.log("🖱️ タイトルバーを掴みました。");
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;

            // 現在の正確な画面位置を取得してピクセル固定に切り替え
            const rect = profileWin.getBoundingClientRect();
            profileWin.style.transform = 'none';
            profileWin.style.position = 'fixed';
            profileWin.style.left = `${rect.left}px`;
            profileWin.style.top = `${rect.top}px`;

            initialLeft = rect.left;
            initialTop = rect.top;

            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            profileWin.style.left = `${initialLeft + dx}px`;
            profileWin.style.top = `${initialTop + dy}px`;
        });

        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
    }
})();

// マウスが乗っている装備アイテムを一時保存する変数
let activeHoverEquipment = null;

function updateProfileEquipment(p) {
    const container = document.getElementById("profile-equip-slots");
    if (!container) return;

    const latestHero = (typeof hero !== 'undefined' && hero && typeof hero === 'object')
        ? hero
        : ((typeof window !== 'undefined' && window.hero && typeof window.hero === 'object') ? window.hero : null);

    // 表示対象 p が自分自身かどうかを判定
    const isSelf = Boolean(
        p && latestHero && (
            p === latestHero ||
            (p.id !== undefined && latestHero.id !== undefined && String(p.id) === String(latestHero.id)) ||
            (p.dbId !== undefined && latestHero.dbId !== undefined && String(p.dbId) === String(latestHero.dbId)) ||
            (p.userId !== undefined && latestHero.userId !== undefined && String(p.userId) === String(latestHero.userId))
        )
    );

    // 自分自身のときだけ最新の hero 状態を優先し、他プレイヤーは p 自身のデータのみを使う
    const targetPlayer = isSelf
        ? Object.assign({}, p, latestHero, {
            inventory: Array.isArray(latestHero.inventory)
                ? latestHero.inventory
                : (Array.isArray(p.inventory) ? p.inventory : []),
            equipment: (latestHero.equipment && typeof latestHero.equipment === 'object')
                ? latestHero.equipment
                : p.equipment
        })
        : (p || {});

    // 一旦中身をクリア
    container.innerHTML = "";

    const equipSlots = [
        { label: "剣", types: ["sword", "weapon"] },
        { label: "盾", types: ["shield"] },
        { label: "マント", types: ["cloak", "cape"] },
        { label: "ペンダント", types: ["pendant", "necklace"] },
        { label: "指輪", types: ["ring"] },
        { label: "ベルト", types: ["belt"] },
        { label: "アバター", types: ["avatar"] }
    ];

    // 🌟 装備の現在ステータス合計と BONUS 値・グロー色を算出するヘルパー
    const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];
    const calcProfileStatsSum = (obj) => {
        if (!obj || typeof obj !== 'object') return 0;
        return statKeys.reduce((acc, key) => {
            let val = parseInt(obj[key], 10);
            if (Number.isNaN(val)) val = 0;
            if (key === 'maxHp' || key === 'maxMp') val = val / 10;
            return acc + val;
        }, 0);
    };

    const resolveProfileGlowCssColor = (targetItem, slotObj) => {
        if (!targetItem || typeof targetItem !== 'object') return null;
        if (slotObj && Array.isArray(slotObj.types) && slotObj.types.includes("avatar")) return null;

        // count が明示的に 0 以下なら非表示（未定義や 1 以上は許可）
        if (targetItem.count !== undefined && targetItem.count !== null && Number(targetItem.count) <= 0) {
            return null;
        }

        // 🌟 古い totalALLStats ではなく、現在の各ステータス合計値（calcProfileStatsSum）を基準にする
        const currentAllStats = calcProfileStatsSum(targetItem);

        let baseStats = targetItem.totalFirstStats;
        if (baseStats === undefined || baseStats === null || Number.isNaN(Number(baseStats))) {
            const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
            if (typeof ITEM_CATALOG !== 'undefined' && catalogId && ITEM_CATALOG[catalogId]) {
                baseStats = calcProfileStatsSum(ITEM_CATALOG[catalogId]);
            } else {
                baseStats = currentAllStats;
            }
        }

        const bonus = currentAllStats - Number(baseStats || 0);

        if (bonus >= 30) return "#ff0000"; // 神級
        if (bonus >= 25) return "#00ff00"; // 超伝説
        if (bonus >= 20) return "#ffff00"; // 極上
        if (bonus >= 15) return "#ff00ff"; // 伝説
        if (bonus >= 10) return "#00ccff"; // 希少
        return null;
    };

    equipSlots.forEach(slot => {
        const slotEl = document.createElement("div");
        slotEl.className = "profile-slot-item";
        slotEl.style.overflow = "visible";

        // ============================================================
        // 🌟 配列 inventory 優先 ＋ 配列/オブジェクト両対応の equipment から装備品を探す
        // ============================================================
        let equippedItem = null;

        if (targetPlayer && Array.isArray(targetPlayer.inventory)) {
            equippedItem = targetPlayer.inventory.find(inv => {
                if (!inv || typeof inv !== 'object') return false;
                const isEq = inv.isEquipped === true || inv.is_equipped === 1 || inv.is_equipped === true;
                if (!isEq) return false;

                const invType = String(inv.item_type || inv.type || inv.name || "").toLowerCase();
                return slot.types.some(t => invType.includes(t));
            });
        }

        if (!equippedItem && targetPlayer && targetPlayer.equipment && typeof targetPlayer.equipment === 'object') {
            const eqEntries = Array.isArray(targetPlayer.equipment) ? targetPlayer.equipment : Object.values(targetPlayer.equipment);
            equippedItem = eqEntries.find(eq => {
                if (!eq || typeof eq !== 'object') return false;
                const eqType = String(eq.item_type || eq.type || eq.name || "").toLowerCase();
                return slot.types.some(t => eqType.includes(t));
            });
        }
        // ============================================================

        const glowCssColor = resolveProfileGlowCssColor(equippedItem, slot);

        // 🌟 スロット自体の背景は常にノーマル（null）で生成
        const setSlotBackground = (isHovered) => {
            if (typeof getCachedBagSlotImage === 'function') {
                const canvas = getCachedBagSlotImage(38, null, isHovered);
                if (canvas) {
                    slotEl.style.backgroundImage = `url(${canvas.toDataURL()})`;
                    slotEl.style.backgroundSize = "50px 50px";
                    slotEl.style.backgroundPosition = "-6px -6px";
                }
            }
        };

        // 初期状態（通常時）の背景をセット
        setSlotBackground(false);

        // 描画および表示内容の分岐（未装備 or アイテム画像）
        if (!equippedItem) {
            const span = document.createElement("span");
            span.className = "profile-slot-empty";
            span.textContent = slot.label;
            slotEl.appendChild(span);
        } else {
            // 🌟 imageKey も item_id (例: "102") や item_type に対応させる
            const imageKey = equippedItem.image || equippedItem.type || equippedItem.item_type || equippedItem.name || equippedItem.item_id;
            let imgObj = (typeof itemImages !== 'undefined') ? itemImages[imageKey] : null;

            if (imgObj && imgObj.complete && imgObj.naturalWidth > 0) {
                const img = document.createElement("img");
                img.src = imgObj.src;
                img.style.width = "32px";
                img.style.height = "32px";
                img.style.objectFit = "contain";
                img.style.position = "relative";
                img.style.zIndex = "1";
                img.style.imageRendering = "-webkit-optimize-contrast";
                img.style.imageRendering = "crisp-edges";
                img.style.imageRendering = "pixelated";

                // 🌟 アイテムの縁にだけレアリティのグロー効果を適用
                if (glowCssColor) {
                    img.style.filter = `drop-shadow(0 0 6px ${glowCssColor}) drop-shadow(0 0 2px ${glowCssColor})`;
                } else {
                    img.style.filter = "none";
                }

                slotEl.appendChild(img);
            } else {
                const span = document.createElement("span");
                span.className = "profile-slot-text";
                span.textContent = slot.label;
                slotEl.appendChild(span);
            }
        }

        // マウスホバー・移動・離脱の処理
        slotEl.onmouseenter = () => {
            if (typeof activeHoverEquipment !== 'undefined') {
                activeHoverEquipment = equippedItem || null;
            }
            setSlotBackground(true);
        };

        slotEl.onmousemove = (e) => {
            const stageCanvas = document.getElementById('stage');
            let nextX;
            let nextY;
            if (stageCanvas) {
                const stageRect = stageCanvas.getBoundingClientRect();
                nextX = e.clientX - stageRect.left;
                nextY = e.clientY - stageRect.top;
            } else {
                nextX = e.clientX + window.scrollX;
                nextY = e.clientY + window.scrollY;
            }
            if (typeof mouseX !== 'undefined') mouseX = nextX;
            if (typeof mouseY !== 'undefined') mouseY = nextY;
            window.mouseX = nextX;
            window.mouseY = nextY;
        };

        slotEl.onmouseleave = () => {
            if (typeof activeHoverEquipment !== 'undefined') {
                activeHoverEquipment = null;
            }
            setSlotBackground(false);
        };

        container.appendChild(slotEl);
    });
}

// カードBOOK側と完全に同じ「左上が切れた」角切り＆角丸パス生成関数
function _profileCardPath(ctx, x, y, w, h, cut, radius) {
    ctx.beginPath();
    // スタートを左上の角切りの右側から開始
    ctx.moveTo(x + cut, y);
    // 右上へ
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    // 右下へ
    ctx.lineTo(x + w, y + h - radius);
    ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
    // 左下へ
    ctx.lineTo(x + radius, y + h);
    ctx.arcTo(x, y + h, x, y + h - radius, radius);
    // 左上へ向かい、左上の角切り斜め線へ
    ctx.lineTo(x, y + cut);
    ctx.lineTo(x + cut, y);
    ctx.closePath();
}

function updateProfileCardCollection(p) {
    const container = document.getElementById("profile-card-ranks");
    if (!container) return;

    container.innerHTML = "";

    const bookRanks = [
        { id: 1, color: "#fb923c" },
        { id: 2, color: "#cbd5e1" },
        { id: 3, color: "#fde047" },
        { id: 4, color: "#ffffff" },
        { id: 5, color: "#38bdf8" },
        { id: 6, color: "#ff77ff" }
    ];

    let totalCompletedMonsters = 0;
    let totalUniqueUnlocked = 0; 

    // 各ランクごとの所持数をカウントするためのオブジェクト
    const rankCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

    const targetCollection = p.playerCardCollection || p.cardCollection || (typeof playerCardCollection !== 'undefined' ? playerCardCollection : null);
    
    if (targetCollection) {
        Object.keys(targetCollection).forEach(monsterKey => {
            const ranks = targetCollection[monsterKey];
            if (ranks) {
                let isMonsterUnlocked = false;
                let hasAllRanks = true;

                for (let r = 1; r <= 6; r++) {
                    let rankData = null;
                    if (Array.isArray(ranks)) {
                        rankData = ranks[r] || ranks[r - 1];
                    } else if (typeof ranks === 'object') {
                        rankData = ranks[r] || ranks[String(r)];
                    }

                    const isUnlocked = rankData && (rankData.unlocked === true || rankData.unlocked === 1 || rankData > 0);
                    
                    if (isUnlocked) {
                        isMonsterUnlocked = true;
                        // 各ランクごとの所持数を加算
                        rankCounts[r]++;
                    } else {
                        hasAllRanks = false;
                    }
                }

                if (isMonsterUnlocked) {
                    totalUniqueUnlocked++; 
                }

                if (hasAllRanks) {
                    totalCompletedMonsters++;
                }
            }
        });
    }

    const maxCards = 102; // 総数（モンスターの種類数）

    // --- 全体のタイトル・コンプ数の表示処理（1箇所にまとめる） ---
    const titleContainer = document.getElementById("profile-collection-title"); 
    if (titleContainer) {
        const existingInfo = titleContainer.querySelector(".collection-comp-info");
        if (existingInfo) existingInfo.remove();

        const overallPercentage = Math.round((totalUniqueUnlocked / maxCards) * 100);

        const compInfoEl = document.createElement("span");
        compInfoEl.className = "collection-comp-info";
        compInfoEl.textContent = ` コンプ数：${totalCompletedMonsters}（全体進捗: ${overallPercentage}%）`;
        compInfoEl.style.marginLeft = "8px";
        compInfoEl.style.fontSize = "0.9em";
        compInfoEl.style.color = "#fbbf24"; 
        compInfoEl.style.fontWeight = "normal";
        titleContainer.appendChild(compInfoEl);
    }

    const canvasW = 38; 
    const canvasH = 50; 
    const cutSize = 4.5; 
    const outerRadius = 1.5;

    bookRanks.forEach(rInfo => {
        const boxEl = document.createElement("div");
        boxEl.className = "card-rank-box";
        
        boxEl.style.position = "relative";
        boxEl.style.overflow = "hidden";
        boxEl.style.display = "flex";
        boxEl.style.flexDirection = "column";
        boxEl.style.alignItems = "center";
        boxEl.style.justifyContent = "center";
        boxEl.style.boxSizing = "border-box";
        boxEl.style.border = "none";
        boxEl.style.width = `${canvasW}px`;
        boxEl.style.height = `${canvasH}px`;

        const canvas = document.createElement("canvas");
        canvas.width = canvasW;
        canvas.height = canvasH;
        canvas.style.position = "absolute";
        canvas.style.top = "0";
        canvas.style.left = "0";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.pointerEvents = "none";
        boxEl.appendChild(canvas);

        const c = canvas.getContext("2d");
        c.imageSmoothingEnabled = false;

        // 各ランクごとの所持数を表示するよう修正
        const displayCount = rankCounts[rInfo.id] || 0; 
        const hasUnlockedAny = displayCount > 0;

        const cardDrawX = 1;
        const cardDrawY = 1;
        const cardW = canvasW - 2;
        const cardH = canvasH - 2;

        if (hasUnlockedAny) {
            let theme = {
                glowColor: "#f59e0b", lightBorder: "#fef08a",
                gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207",
                innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9",
                isDiamond: false, isPlatinum: false, isRainbow: false
            };

            if (rInfo.id === 1) {
                theme = { glowColor: "#b45309", lightBorder: "#fed7aa", gradTop: "#fb923c", gradMid: "#c2410c", gradBottom: "#7c2d12", innerTop: "#ffedd5", innerMid: "#fed7aa", innerBottom: "#c2410c", isDiamond: false, isRainbow: false, isPlatinum: false };
            } else if (rInfo.id === 2) {
                theme = { glowColor: "#94a3b8", lightBorder: "#e2e8f0", gradTop: "#cbd5e1", gradMid: "#64748b", gradBottom: "#334155", innerTop: "#f1f5f9", innerMid: "#cbd5e1", innerBottom: "#64748b", isDiamond: false, isRainbow: false, isPlatinum: false };
            } else if (rInfo.id === 3) {
                theme = { glowColor: "#f59e0b", lightBorder: "#fef08a", gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207", innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9", isDiamond: false, isRainbow: false, isPlatinum: false };
            } else if (rInfo.id === 4) {
                theme = { glowColor: "#e2e8f0", lightBorder: "#ffffff", gradTop: "#ffffff", gradMid: "#cbd5e1", gradBottom: "#64748b", innerTop: "#ffffff", innerMid: "#e2e8f0", innerBottom: "#cbd5e1", isDiamond: false, isPlatinum: true, isRainbow: false };
            } else if (rInfo.id === 5) {
                theme = { glowColor: "#6ee7b7", lightBorder: "#ffffff", gradTop: "#7dd3fc", gradMid: "#0d9488", gradBottom: "#042f2e", innerTop: "#ffffff", innerMid: "#2dd4bf", innerBottom: "#0f766e", isDiamond: true, isRainbow: false, isPlatinum: false };
            } else if (rInfo.id === 6) {
                theme = { glowColor: "#ff33ff", lightBorder: "#ffffff", gradTop: "#ffffff", gradMid: "#ff00aa", gradBottom: "#4400aa", innerTop: "#ffffff", innerMid: "#00ffff", innerBottom: "#ffdd00", isDiamond: false, isRainbow: true, isPlatinum: false };
            }

            // 外側の光彩
            c.strokeStyle = theme.glowColor;
            c.lineWidth = theme.isRainbow ? 4.5 : 3.5;
            c.globalAlpha = theme.isRainbow ? 0.6 : 0.35;
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, cardDrawX - 1, cardDrawY - 1, cardW + 2, cardH + 2, cutSize + 1, outerRadius + 1);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, cardDrawX - 1, cardDrawY - 1, cardW + 2, cardH + 2, cutSize + 1, outerRadius + 1);
            }
            c.stroke();

            c.lineWidth = theme.isRainbow ? 2.5 : 2;
            c.globalAlpha = theme.isRainbow ? 0.85 : 0.6;
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, cardDrawX - 0.5, cardDrawY - 0.5, cardW + 1, cardH + 1, cutSize, outerRadius);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, cardDrawX - 0.5, cardDrawY - 0.5, cardW + 1, cardH + 1, cutSize, outerRadius);
            }
            c.stroke();
            c.globalAlpha = 1.0;

            // フレームのグラデーション描画
            const frameGrad = c.createLinearGradient(cardDrawX, cardDrawY, cardDrawX, cardDrawY + cardH);
            if (theme.isRainbow) {
                frameGrad.addColorStop(0.00, "#ff2266");
                frameGrad.addColorStop(0.20, "#ff8800");
                frameGrad.addColorStop(0.40, "#ffee00");
                frameGrad.addColorStop(0.60, "#00ffcc");
                frameGrad.addColorStop(0.80, "#0088ff");
                frameGrad.addColorStop(1.00, "#aa00ff");
            } else if (theme.isDiamond) {
                frameGrad.addColorStop(0.00, "#7dd3fc");
                frameGrad.addColorStop(0.50, "#0284c7");
                frameGrad.addColorStop(1.00, "#0369a1");
            } else {
                frameGrad.addColorStop(0, theme.gradTop);
                frameGrad.addColorStop(0.5, theme.gradMid);
                frameGrad.addColorStop(1, theme.gradBottom);
            }
            c.fillStyle = frameGrad;
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            }
            c.fill();

            c.strokeStyle = theme.lightBorder;
            c.lineWidth = theme.isRainbow ? 1.5 : 1;
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            }
            c.stroke();

            // インナー領域
            const innerMargin = 1.5;
            const innerX = cardDrawX + innerMargin;
            const innerY = cardDrawY + innerMargin;
            const innerW = cardW - innerMargin * 2;
            const innerH = cardH - innerMargin * 2;
            const innerCut = Math.max(0, cutSize - innerMargin);
            const innerRadius = Math.max(0, outerRadius - innerMargin);

            const innerGrad = c.createLinearGradient(innerX, innerY, innerX, innerY + innerH);
            if (theme.isRainbow) {
                innerGrad.addColorStop(0.00, "#ffffff");
                innerGrad.addColorStop(0.25, "#ff99ff");
                innerGrad.addColorStop(0.50, "#00ffff");
                innerGrad.addColorStop(0.75, "#ffff66");
                innerGrad.addColorStop(1.00, "#ff6600");
            } else if (theme.isDiamond) {
                innerGrad.addColorStop(0.00, "#e0f2fe");
                innerGrad.addColorStop(0.25, "#bae6fd");
                innerGrad.addColorStop(0.50, "#38bdf8");
                innerGrad.addColorStop(0.75, "#0284c7");
                innerGrad.addColorStop(1.00, "#0369a1");
            } else {
                innerGrad.addColorStop(0, theme.innerTop);
                innerGrad.addColorStop(0.5, theme.innerMid);
                innerGrad.addColorStop(1, theme.innerBottom);
            }
            c.fillStyle = innerGrad;
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
            }
            c.fill();

            // ハイライト各種
            if (theme.isDiamond) {
                c.save();
                if (typeof _profileCardPath === 'function') {
                    _profileCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                } else if (typeof _bookCardPath === 'function') {
                    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                }
                c.clip();
                const shineGrad = c.createLinearGradient(innerX + innerW * 0.9, innerY + innerH * 0.1, innerX + innerW * 0.1, innerY + innerH * 0.9);
                shineGrad.addColorStop(0.00, "rgba(255, 255, 255, 0.0)");
                shineGrad.addColorStop(0.40, "rgba(255, 255, 255, 0.30)");
                shineGrad.addColorStop(0.50, "rgba(255, 255, 255, 0.60)");
                shineGrad.addColorStop(0.60, "rgba(255, 255, 255, 0.30)");
                shineGrad.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");
                c.fillStyle = shineGrad;
                c.fillRect(innerX, innerY, innerW, innerH);
                c.restore();
            }

            if (theme.isRainbow) {
                c.save();
                if (typeof _profileCardPath === 'function') {
                    _profileCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                } else if (typeof _bookCardPath === 'function') {
                    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                }
                c.clip();

                const rainbowShine = c.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
                rainbowShine.addColorStop(0.00, "rgba(255, 255, 255, 0.7)");
                rainbowShine.addColorStop(0.25, "rgba(255, 100, 255, 0.4)");
                rainbowShine.addColorStop(0.50, "rgba(255, 255, 255, 0.8)");
                rainbowShine.addColorStop(0.75, "rgba(0, 255, 255, 0.4)");
                rainbowShine.addColorStop(1.00, "rgba(255, 255, 255, 0.7)");
                c.fillStyle = rainbowShine;
                c.fillRect(innerX, innerY, innerW, innerH);

                c.shadowColor = "rgba(255, 0, 255, 0.9)";
                c.shadowBlur = 12;
                c.strokeStyle = "rgba(255, 255, 255, 0.9)";
                c.lineWidth = 1.2;
                if (typeof _profileCardPath === 'function') {
                    _profileCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                } else if (typeof _bookCardPath === 'function') {
                    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                }
                c.stroke();
                c.restore();
            }

            if (theme.isPlatinum) {
                c.save();
                if (typeof _profileCardPath === 'function') {
                    _profileCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                } else if (typeof _bookCardPath === 'function') {
                    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                }
                c.clip();
                const platShine = c.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
                platShine.addColorStop(0.00, "rgba(255, 255, 255, 0.35)");
                platShine.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
                platShine.addColorStop(0.55, "rgba(255, 255, 255, 0.10)");
                platShine.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");
                c.fillStyle = platShine;
                c.fillRect(innerX, innerY, innerW, innerH);
                c.restore();
            }

        } else {
            c.fillStyle = "rgba(15, 12, 10, 0.9)";
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            }
            c.fill();
            c.strokeStyle = "rgba(100, 90, 80, 0.3)";
            c.lineWidth = 1;
            if (typeof _profileCardPath === 'function') {
                _profileCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            } else if (typeof _bookCardPath === 'function') {
                _bookCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
            }
            c.stroke();
        }

        // 分数風レイアウトの構築
        const textShadow = "0 1px 3px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.85)";

        const numeratorEl = document.createElement("span");
        numeratorEl.className = "card-rank-num";
        numeratorEl.textContent = displayCount;
        numeratorEl.style.fontSize = "10.5px";
        numeratorEl.style.fontWeight = "900";
        numeratorEl.style.color = rInfo.id === 6 ? "#fffbcc" : "#ffffff"; 
        numeratorEl.style.lineHeight = "1.0";
        numeratorEl.style.zIndex = "1";
        numeratorEl.style.textShadow = rInfo.id === 6 ? "0 1px 4px rgba(255,0,255,0.9), 0 0 6px rgba(0,255,255,0.8)" : textShadow;

        const fractionLine = document.createElement("div");
        fractionLine.style.width = "18px";
        fractionLine.style.height = "1.5px";
        fractionLine.style.backgroundColor = rInfo.id === 6 ? "rgba(255, 255, 255, 0.95)" : "rgba(255, 255, 255, 0.75)";
        fractionLine.style.margin = "2px 0";
        fractionLine.style.zIndex = "1";
        fractionLine.style.boxShadow = "0 1px 2px rgba(0,0,0,0.9)";

        const denominatorEl = document.createElement("span");
        denominatorEl.className = "card-rank-den";
        denominatorEl.textContent = maxCards;
        denominatorEl.style.fontSize = "8px";
        denominatorEl.style.fontWeight = "bold";
        denominatorEl.style.color = "rgba(255, 255, 255, 0.9)";
        denominatorEl.style.lineHeight = "1.0";
        denominatorEl.style.zIndex = "1";
        denominatorEl.style.textShadow = textShadow;

        boxEl.appendChild(numeratorEl);
        boxEl.appendChild(fractionLine);
        boxEl.appendChild(denominatorEl);
        
        container.appendChild(boxEl);
    });
}

// ==========================================
// プロフィール用・リッチモンスターカード描画関数
// ==========================================
function drawProfileCard20261006(c, x, y, w, h, rank, isUnlocked, rankCard) {
    const cutSize = 4;     // 角の削りサイズ
    const outerRadius = 2; // 外周の角丸

    // 1. レア度ごとのテーマ設定（BOOK版の美しさを踏襲）
    let theme = {
        glowColor: "#f59e0b", lightBorder: "#fef08a",
        gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207",
        innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9",
        isDiamond: false, isPlatinum: false, isRainbow: false
    };

    if (rank === 1) {
        // 銅
        theme = { glowColor: "#b45309", lightBorder: "#fed7aa", gradTop: "#fb923c", gradMid: "#c2410c", gradBottom: "#7c2d12", innerTop: "#ffedd5", innerMid: "#fed7aa", innerBottom: "#c2410c", isDiamond: false, isPlatinum: false, isRainbow: false };
    } else if (rank === 2) {
        // 銀
        theme = { glowColor: "#94a3b8", lightBorder: "#e2e8f0", gradTop: "#cbd5e1", gradMid: "#64748b", gradBottom: "#334155", innerTop: "#f1f5f9", innerMid: "#cbd5e1", innerBottom: "#64748b", isDiamond: false, isPlatinum: false, isRainbow: false };
    } else if (rank === 3) {
        // 金
        theme = { glowColor: "#f59e0b", lightBorder: "#fef08a", gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207", innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9", isDiamond: false, isPlatinum: false, isRainbow: false };
    } else if (rank === 4) {
        // Pt（プラチナ）
        theme = { glowColor: "#e2e8f0", lightBorder: "#ffffff", gradTop: "#ffffff", gradMid: "#cbd5e1", gradBottom: "#64748b", innerTop: "#ffffff", innerMid: "#e2e8f0", innerBottom: "#cbd5e1", isDiamond: false, isPlatinum: true, isRainbow: false };
    } else if (rank === 5) {
        // Dia（ダイヤモンド）
        theme = { glowColor: "#6ee7b7", lightBorder: "#ffffff", gradTop: "#7dd3fc", gradMid: "#0d9488", gradBottom: "#042f2e", innerTop: "#ffffff", innerMid: "#2dd4bf", innerBottom: "#0f766e", isDiamond: true, isPlatinum: false, isRainbow: false };
    } else if (rank === 6) {
        // 虹
        theme = { glowColor: "#ffeedd", lightBorder: "#ffffff", gradTop: "#ffffff", gradMid: "#ff77ff", gradBottom: "#220044", innerTop: "#ffffff", innerMid: "#00ffff", innerBottom: "#ffdd00", isDiamond: false, isPlatinum: false, isRainbow: true };
    }

    // 2. 未ロック時の処理
    if (!isUnlocked) {
        c.fillStyle = "rgba(10, 8, 6, 0.8)";
        c.strokeStyle = "rgba(100, 90, 80, 0.3)";
        c.lineWidth = 1;
        _bookCardPath(c, x, y, w, h, cutSize, outerRadius);
        c.fill();
        c.stroke();
        return;
    }

    // 3. 外側のグロー（光彩）エフェクト
    c.save();
    c.strokeStyle = theme.glowColor;
    c.lineWidth = 3;
    c.globalAlpha = 0.4;
    _bookCardPath(c, x - 1, y - 1, w + 2, h + 2, cutSize + 1, outerRadius + 1);
    c.stroke();
    c.restore();

    // 4. フレーム（外枠）のグラデーション描画
    const frameGrad = c.createLinearGradient(x, y, x, y + h);
    if (theme.isRainbow) {
        frameGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
        frameGrad.addColorStop(0.20, "rgba(255, 200, 90, 1.0)");
        frameGrad.addColorStop(0.40, "rgba(255, 255, 120, 1.0)");
        frameGrad.addColorStop(0.60, "rgba(90, 255, 150, 1.0)");
        frameGrad.addColorStop(0.80, "rgba(90, 230, 255, 1.0)");
        frameGrad.addColorStop(1.00, "rgba(200, 120, 255, 1.0)");
    } else if (theme.isDiamond) {
        frameGrad.addColorStop(0.00, "#7dd3fc");
        frameGrad.addColorStop(0.50, "#0284c7");
        frameGrad.addColorStop(1.00, "#0369a1");
    } else {
        frameGrad.addColorStop(0, theme.gradTop);
        frameGrad.addColorStop(0.5, theme.gradMid);
        frameGrad.addColorStop(1, theme.gradBottom);
    }
    c.fillStyle = frameGrad;
    _bookCardPath(c, x, y, w, h, cutSize, outerRadius);
    c.fill();

    // 5. 内側（インナー）の描画
    const innerMargin = 1.5;
    const innerX = x + innerMargin;
    const innerY = y + innerMargin;
    const innerW = w - innerMargin * 2;
    const innerH = h - innerMargin * 2;
    const innerCut = Math.max(0, cutSize - innerMargin);
    const innerRadius = Math.max(0, outerRadius - innerMargin);

    const innerGrad = c.createLinearGradient(innerX + innerW, innerY, innerX, innerY + innerH);
    if (theme.isRainbow) {
        innerGrad.addColorStop(0.00, "rgba(255, 150, 150, 1.0)");
        innerGrad.addColorStop(0.50, "rgba(100, 255, 200, 1.0)");
        innerGrad.addColorStop(1.00, "rgba(200, 150, 255, 1.0)");
    } else if (theme.isDiamond) {
        innerGrad.addColorStop(0.00, "#e0f2fe");
        innerGrad.addColorStop(0.50, "#38bdf8");
        innerGrad.addColorStop(1.00, "#0369a1");
    } else {
        innerGrad.addColorStop(0, theme.innerTop);
        innerGrad.addColorStop(0.5, theme.innerMid);
        innerGrad.addColorStop(1, theme.innerBottom);
    }
    c.fillStyle = innerGrad;
    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
    c.fill();

    // 6. ダイヤモンド・プラチナ・虹の特別オーラ・光沢表現
    if (theme.isDiamond) {
        c.save();
        _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
        c.clip();
        const shineGrad = c.createLinearGradient(innerX + innerW * 0.9, innerY + innerH * 0.1, innerX + innerW * 0.1, innerY + innerH * 0.9);
        shineGrad.addColorStop(0.40, "rgba(255, 255, 255, 0.30)");
        shineGrad.addColorStop(0.50, "rgba(255, 255, 255, 0.60)");
        shineGrad.addColorStop(0.60, "rgba(255, 255, 255, 0.30)");
        c.fillStyle = shineGrad;
        c.fillRect(innerX, innerY, innerW, innerH);
        c.restore();
    } else if (theme.isRainbow) {
        c.save();
        c.shadowColor = "rgba(255, 255, 255, 0.7)";
        c.shadowBlur = 12;
        _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
        c.strokeStyle = "rgba(255, 255, 255, 0.45)";
        c.lineWidth = 1.0;
        c.stroke();
        c.restore();
    } else if (theme.isPlatinum) {
        c.save();
        _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
        c.clip();
        const platShine = c.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
        platShine.addColorStop(0.00, "rgba(255, 255, 255, 0.35)");
        platShine.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
        platShine.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");
        c.fillStyle = platShine;
        c.fillRect(innerX, innerY, innerW, innerH);
        c.restore();
    }
}
// ※ ここにあった重複元の `_bookCardPath` の定義を完全に削除しました。

// ============================================================
// :::DRAW_ONLINE_LIST::: 👥 オンラインプレイヤー名簿（折りたたみ機能付き）
// ============================================================

// アイコン画像のキャッシュと開閉状態の初期化
if (!window._onlineIconCache) {
    window._onlineIconCache = {};
    const iconPaths = {
        profile: "//imgv.jp/photo/Photo0/UserIcon/none_100x100.png",
        achievement: "//imgv.jp/photo/Photo0/MenuIcon_16x16/create3.png",
        gallery: "//imgv.jp/photo/Photo0/MenuIcon_16x16/gallery2.png"
    };

    for (let key in iconPaths) {
        const img = new Image();
        img.src = iconPaths[key];
        window._onlineIconCache[key] = img;
    }
}

// 🌟 リストの開閉状態（初期値は開いた状態: true）
if (typeof window._isOnlineListOpen === 'undefined') {
    window._isOnlineListOpen = true;
}

function drawOnlineList(ctx) {
    if (!currentOnlinePlayers || currentOnlinePlayers.length === 0) return;

    // 📐 レイアウト基準値（2段表示用に rowHeight を少し広げる）
    const padding = 12;
    const headerHeight = 28;
    const rowHeight = 38;
    const bgWidth = 240;

    // 🌟 開閉状態によって高さを切り替える
    const isOpen = window._isOnlineListOpen;
    const bgHeight = isOpen
        ? headerHeight + (currentOnlinePlayers.length * rowHeight) + (padding * 2)
        : headerHeight; // 閉じているときはヘッダーの高さのみ

    const startX = VIEW_CONFIG.SCREEN_WIDTH - bgWidth - 15;
    const startY = 80;
    const cornerRadius = 10;

    // オンラインリスト矩形の当たり判定ヘルパー（他箇所からも参照可能）
    window.isPointInOnlineList = function (x, y) {
        if (!currentOnlinePlayers || currentOnlinePlayers.length === 0) return false;
        if (typeof x !== 'number' || typeof y !== 'number') return false;
        return (
            x >= startX &&
            x <= startX + bgWidth &&
            y >= startY &&
            y <= startY + bgHeight
        );
    };

    // マウス位置の判定
    let hoveredRowIndex = -1;
    let hoveredButtonType = -1; // -2: ヘッダー(開閉), 0: プロフ, 1: 成果, 2: ギャラリー
    let isHeaderHovered = false;

    const iconSize = 16;
    const btnGap = 6;
    const rightBtnAreaWidth = (iconSize * 2) + btnGap;
    const rightBtnStartX = startX + bgWidth - padding - rightBtnAreaWidth;

    if (typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
        if (mouseX >= startX && mouseX <= startX + bgWidth && mouseY >= startY && mouseY <= startY + bgHeight) {
            // オンラインリスト上にマウスがある間はモンスター名ポップを消去
            window._hoveredEnemyInfo = null;

            // ヘッダー部分にマウスがあるか
            if (mouseY >= startY && mouseY <= startY + headerHeight) {
                isHeaderHovered = true;
                hoveredButtonType = -2; // ヘッダークリック用
            }
            // リストが開いていて、各プレイヤー行にマウスがある場合
            else if (isOpen) {
                currentOnlinePlayers.forEach((p, index) => {
                    const rowY = startY + headerHeight + padding + (index * rowHeight);
                    if (mouseY >= rowY && mouseY <= rowY + rowHeight) {
                        hoveredRowIndex = index;

                        const relX = mouseX - startX;
                        if (relX < rightBtnStartX - startX - 4) {
                            hoveredButtonType = 0; // 左側（プロフィール）
                        } else {
                            const btnRelX = mouseX - rightBtnStartX;
                            if (btnRelX >= 0 && btnRelX <= rightBtnAreaWidth) {
                                const bIdx = Math.floor(btnRelX / (iconSize + btnGap));
                                hoveredButtonType = Math.min(bIdx + 1, 2); // 1: 成果, 2: ギャラリー
                            }
                        }
                    }
                });
            }
        }
    }
    window._hoveredOnlineRow = hoveredRowIndex;
    window._hoveredOnlineBtn = hoveredButtonType;
    window._isHeaderHovered = isHeaderHovered;

    ctx.save();

    // 1. 背景パネル
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(startX, startY, bgWidth, bgHeight, cornerRadius);
    } else {
        ctx.rect(startX, startY, bgWidth, bgHeight);
    }
    ctx.fill();

    // 2. 枠線
    ctx.strokeStyle = isHeaderHovered ? "#38bdf8" : "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = isHeaderHovered ? 1.5 : 1;
    ctx.strokeRect(startX, startY, bgWidth, bgHeight);

    // 3. ヘッダー "ONLINE (人数) [▼/▲]"
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isHeaderHovered ? "#ffffff" : "#FFD700";

    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 3;

    // 開閉アイコン（▼ または ▲）を添える
    const toggleIcon = isOpen ? "▲ 閉じる" : "▼ 開く";
    ctx.fillText(`ONLINE (${currentOnlinePlayers.length})`, startX + padding, startY + (headerHeight / 2) + 2);

    // 右側に開閉の状態を表示
    ctx.font = "10px Arial";
    ctx.textAlign = "right";
    ctx.fillStyle = isHeaderHovered ? "#38bdf8" : "#aaaaaa";
    ctx.fillText(toggleIcon, startX + bgWidth - padding, startY + (headerHeight / 2) + 2);

    ctx.shadowBlur = 0; // 影をリセット

    // 🌟 リストが閉じている場合はここで終了
    if (!isOpen) {
        ctx.restore();
        return;
    }

    // ヘッダー下のすっきりした区切り線
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(startX + padding, startY + headerHeight);
    ctx.lineTo(startX + bgWidth - padding, startY + headerHeight);
    ctx.stroke();

    // 4. 各プレイヤーの描画ループ（開いているときのみ描画）
    currentOnlinePlayers.forEach((p, index) => {
        const rowY = startY + headerHeight + padding + (index * rowHeight);
        const isRowHovered = (window._hoveredOnlineRow === index);

        if (isRowHovered) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
            ctx.fillRect(startX + 6, rowY + 2, bgWidth - 12, rowHeight - 4);
        }

        const centerY = rowY + (rowHeight / 2);
        const upperY = centerY - 6;
        const lowerY = centerY + 8;

        // ユーザーアイコン
        const userImg = window._onlineIconCache.profile;
        const iconRadius = 9;
        const iconX = startX + padding + iconRadius;

        ctx.save();
        ctx.beginPath();
        ctx.arc(iconX, centerY, iconRadius, 0, Math.PI * 2);
        ctx.clip();

        if (userImg && userImg.complete && userImg.naturalWidth > 0) {
            ctx.drawImage(userImg, iconX - iconRadius, centerY - iconRadius, iconRadius * 2, iconRadius * 2);
        } else {
            ctx.fillStyle = "#333333";
            ctx.fillRect(iconX - iconRadius, centerY - iconRadius, iconRadius * 2, iconRadius * 2);
        }
        ctx.restore();

        ctx.strokeStyle = isRowHovered && window._hoveredOnlineBtn === 0 ? "#38bdf8" : "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(iconX, centerY, iconRadius, 0, Math.PI * 2);
        ctx.stroke();

        // 上段左：チャンネル番号
        ctx.font = "10px Arial";
        ctx.fillStyle = "#7dd3fc";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(`CH.${p.channel}`, startX + 34, upperY);

        // 上段中：各プレイヤーのレベル表記
        const playerLevel = p.level !== undefined ? p.level : (p.lv !== undefined ? p.lv : 1);
        ctx.fillStyle = "#fde047";
        ctx.fillText(`Lv.${playerLevel}`, startX + 78, upperY);

        // 上段右：プレイヤー名
        const isAnyElementHovered = isRowHovered;
        ctx.font = isAnyElementHovered ? "bold 11px Arial" : "11px Arial";
        ctx.fillStyle = isAnyElementHovered ? "#ffffff" : "#e2e8f0";
        ctx.fillText(p.name, startX + 115, upperY);

        // 🌟 下段：login_logs の最新 LOGIN ドメイン表記
        if (p.domain) {
            ctx.font = "9px Arial";
            ctx.fillStyle = isRowHovered ? "#cbd5e1" : "#94a3b8";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(p.domain, startX + 34, lowerY);
        }

        // 右側の2つのボタン（成果・ギャラリー）
        const rightIcons = [
            window._onlineIconCache.achievement,
            window._onlineIconCache.gallery
        ];

        rightIcons.forEach((iconImg, bIdx) => {
            const bx = rightBtnStartX + (bIdx * (iconSize + btnGap));
            const by = centerY - (iconSize / 2);
            const isBtnHovered = isRowHovered && (window._hoveredOnlineBtn === bIdx + 1);

            if (isBtnHovered) {
                ctx.fillStyle = "rgba(56, 189, 248, 0.3)";
                ctx.fillRect(bx - 3, by - 3, iconSize + 6, iconSize + 6);
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 1;
                ctx.strokeRect(bx - 3, by - 3, iconSize + 6, iconSize + 6);
            }

            if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
                ctx.drawImage(iconImg, bx, by, iconSize, iconSize);
            }
        });
    });

    ctx.restore();
}


// プロフィールウィンドウの開閉状態と対象プレイヤーの保持
if (typeof window._isProfileWindowOpen === 'undefined') {
    window._isProfileWindowOpen = false;
}
if (typeof window._selectedProfilePlayer === 'undefined') {
    window._selectedProfilePlayer = null;
}

canvas.addEventListener('click', (e) => {
    // 🌟 プロフィールウィンドウが開いている場合の操作判定
    if (window._isProfileWindowOpen && window._selectedProfilePlayer) {
        const bgWidth = 640; // 2カラム対応のため幅を拡張
        const bgHeight = 540; 
        const startX = (VIEW_CONFIG.SCREEN_WIDTH - bgWidth) / 2;
        const startY = (VIEW_CONFIG.SCREEN_HEIGHT - bgHeight) / 2;

        // 1. ×ボタン（閉じる）の判定
        const closeBtnX = startX + bgWidth - 28;
        const closeBtnY = startY + 10;
        if (mouseX >= closeBtnX && mouseX <= closeBtnX + 18 && mouseY >= closeBtnY && mouseY <= closeBtnY + 18) {
            window._isProfileWindowOpen = false;
            window._selectedProfilePlayer = null;
            return;
        }

        // 2. 人気度＋1ボタンの判定（1カラム目配置に対応）
        const popBtnX = startX + 115;
        const popBtnY = startY + 99;
        const popBtnW = 68;
        const popBtnH = 18;
        if (mouseX >= popBtnX && mouseX <= popBtnX + popBtnW && mouseY >= popBtnY && mouseY <= popBtnY + popBtnH) {
            const target = window._selectedProfilePlayer;
            target.popularity = (target.popularity || 0) + 1;
            console.log(`${target.name} の人気度が上昇！現在: ${target.popularity}`);
            return;
        }

        // 3. 下部アクションボタン（友達・グループ・カード交換・アイテム交換）の判定
        const btnWidth = 142;
        const btnHeight = 32;
        const btnY = startY + bgHeight - 48;
        const btnGap = 8;
        
        const friendBtnX = startX + 16;
        const groupBtnX = friendBtnX + btnWidth + btnGap;
        const cardTradeBtnX = groupBtnX + btnWidth + btnGap;
        const tradeBtnX = cardTradeBtnX + btnWidth + btnGap;

        // ① 友達申請
        if (mouseX >= friendBtnX && mouseX <= friendBtnX + btnWidth && mouseY >= btnY && mouseY <= btnY + btnHeight) {
            const targetPlayer = window._selectedProfilePlayer;
            console.log(`${targetPlayer.name} へ友達申請`);
            return;
        }

        // ② グループ申し込み
        if (mouseX >= groupBtnX && mouseX <= groupBtnX + btnWidth && mouseY >= btnY && mouseY <= btnY + btnHeight) {
            const targetPlayer = window._selectedProfilePlayer;
            if (!targetPlayer) return;

            const targetName = targetPlayer.name || "相手";
            const senderName = typeof getMyGroupDisplayName === 'function' ? getMyGroupDisplayName() : "自分";
            const senderId = typeof getCurrentGroupPlayerId === 'function' ? getCurrentGroupPlayerId() : null;
            const myMeta = typeof getMyGroupMeta === 'function' ? getMyGroupMeta() : { level: null, model_id: '' };

            if (targetPlayer.id && targetName && typeof setGroupMemberName === 'function') {
                setGroupMemberName(targetPlayer.id, targetName);
            }

            console.log(`${targetName} へグループ申し込み`);
            console.log('画面Aから送信する targetId:', targetPlayer.id);

            if (typeof socket !== 'undefined' && targetPlayer.id) {
                socket.emit('sendGroupInvite', {
                    targetId: targetPlayer.id,
                    senderId,
                    senderName,
                    senderLevel: myMeta.level,
                    senderModelId: myMeta.model_id
                });
            }

            if (typeof addSystemMessage === 'function') {
                addSystemMessage(`${targetName} にグループ招待を送信しました。`);
            }

            window._isProfileWindowOpen = false;
            window._selectedProfilePlayer = null;
            return;
        }

        // ③ カード交換申し込み
        if (mouseX >= cardTradeBtnX && mouseX <= cardTradeBtnX + btnWidth && mouseY >= btnY && mouseY <= btnY + btnHeight) {
            const targetPlayer = window._selectedProfilePlayer;
            console.log(`${targetPlayer.name} へカード交換申し込み`);
            
            window._isProfileWindowOpen = false;
            window._selectedProfilePlayer = null;
            return;
        }

        // ④ アイテム交換申し込み
        if (mouseX >= tradeBtnX && mouseX <= tradeBtnX + btnWidth && mouseY >= btnY && mouseY <= btnY + btnHeight) {
            const targetPlayer = window._selectedProfilePlayer;
            console.log(`${targetPlayer.name} へアイテム交換申し込み`);
            
            if (typeof socket !== 'undefined' && targetPlayer.id) {
                const myHero = window.hero;
                socket.emit('sendTradeRequest', {
                    targetId: targetPlayer.id,
                    senderName: myHero ? myHero.name : "自分",
                    model_id: myHero ? (myHero.model_id !== undefined ? myHero.model_id : (myHero.group || 0)) : 0,
                    charVar: myHero ? (myHero.charVar || 1) : 1
                });
            }

            const myNameEl = document.getElementById("trade-my-name");
            if (myNameEl) {
                myNameEl.textContent = (typeof hero !== 'undefined' && hero && hero.name) ? hero.name : "自分";
            }

            const tradeWindow = document.getElementById("trade-window");
            if (tradeWindow) {
                tradeWindow.style.display = "block";
                
                if (typeof initTradeSlots === 'function') initTradeSlots();
                if (typeof drawMyTradeAvatar === 'function') drawMyTradeAvatar(window.hero);
            }

            if (typeof addSystemMessage === 'function') {
                addSystemMessage(`${targetPlayer.name}との交換を申し込みました。相手の参加を待っています...`);
            }

            window._isProfileWindowOpen = false;
            window._selectedProfilePlayer = null;
            return;
        }

        return;
    }
    
    if (typeof window._isHeaderHovered !== 'undefined' && window._isHeaderHovered) {
        window._isOnlineListOpen = !window._isOnlineListOpen;
        return;
    }

	if (window._isOnlineListOpen && typeof window._hoveredOnlineRow !== 'undefined' && window._hoveredOnlineRow >= 0) {
    const targetPlayer = currentOnlinePlayers[window._hoveredOnlineRow];
    const actionType = window._hoveredOnlineBtn;

    if (targetPlayer && actionType >= 0) {
        if (actionType === 0) {
            // 🌟 共通関数を呼ぶだけ！
            openPlayerProfile(targetPlayer);

        } else if (actionType === 1) {
            console.log(`${targetPlayer.name} の成果を開く`);
        } else if (actionType === 2) {
            console.log(`${targetPlayer.name} のギャラリーを開く`);
        }
    }
}
});

// ============================================================
// 🌟 プレイヤーのプロフィールを開く共通関数（オンライン・フレンド共用）
// ============================================================
function openPlayerProfile(targetPlayer) {
    if (!targetPlayer) return;

    // 🌟 フレンド等の装備データ（DB由来）を、クライアント側が扱いやすい形に一括正規化する
    if (targetPlayer.equipment && Array.isArray(targetPlayer.equipment)) {
        targetPlayer.equipment = targetPlayer.equipment.map(item => ({
            ...item,
            // データベースのカラム名や別名を、ゲーム内の標準プロパティに統一
            image: item.image || item.image_name || item.display_name || item.name,
            type: item.type || item.item_type,
            count: item.count !== undefined ? item.count : 1,
            isEquipped: item.isEquipped !== undefined ? item.isEquipped : (item.is_equipped === 1 || item.is_equipped === true)
        }));
    }

    window._selectedProfilePlayer = targetPlayer;
    window._isProfileWindowOpen = true;
    
    // currentProfileUserId に代入する
    currentProfileUserId = targetPlayer.id || targetPlayer.dbId;
    
    // handleProfileClick() を使うための合わせ技
    window.selectedPlayer = targetPlayer; 
    handleProfileClick(); 
    
    // ============================================================
    // 🕵️‍♂️ ガチガチのデバッグ行（人気度0崩壊トルネードデバッグ）
    // ============================================================
    const popularitySpan = document.getElementById('profile-popularity');

    console.group("⭐ [DEBUG] 人気度反映・ガチガチデバッグ開始");
    console.log("1. クリックされた targetPlayer のオブジェクト:", targetPlayer);
    console.log("2. targetPlayer.id / dbId:", targetPlayer ? targetPlayer.id : "不明", targetPlayer ? targetPlayer.dbId : "不明");
    console.log("3. targetPlayer.popularity の値:", targetPlayer ? targetPlayer.popularity : "対象なし");
    console.log("4. targetPlayer.fame の値:", targetPlayer ? targetPlayer.fame : "対象なし");
    console.log("5. 検出された #profile-popularity 要素:", popularitySpan);

    if (popularitySpan) {
        let finalPop = 0;
        if (targetPlayer) {
            if (targetPlayer.popularity !== undefined && targetPlayer.popularity !== null) {
                finalPop = targetPlayer.popularity;
                console.log("👉 判定: targetPlayer.popularity を採用:", finalPop);
            } else if (targetPlayer.fame !== undefined && targetPlayer.fame !== null) {
                finalPop = targetPlayer.fame;
                console.log("👉 判定: targetPlayer.fame を採用:", finalPop);
            } else {
                console.warn("⚠️ 警告: targetPlayer に popularity も fame も存在しません！オブジェクトの全キー一覧:", Object.keys(targetPlayer));
            }
        } else {
            console.error("❌ エラー: targetPlayer が null または undefined です！");
        }

        popularitySpan.innerText = finalPop;
        console.log(`✅ 最終的に画面（#profile-popularity）に書き込んだ値: ${finalPop}`);
    } else {
        console.error("❌ エラー: DOM上に #profile-popularity 要素が見つかりません！HTMLのIDを確認してください。");
    }
    console.groupEnd();
    // ============================================================
    
    // ============================================================
    // 🌟 プロフィール画面を開いた瞬間に装備スロットを綺麗に描画する
    // ============================================================
    if (typeof updateProfileEquipment === 'function') {
        updateProfileEquipment(targetPlayer);
        console.log("🛡️ [Profile] プレイヤーの装備スロットを描画しました:", targetPlayer.equipment);
    }
    // ============================================================

    // ============================================================
    // 🌟 【ここを追加！】プロフィール画面を開いた瞬間にカードコレクションも描画する
    // ============================================================
    if (typeof updateProfileCardCollection === 'function') {
        updateProfileCardCollection(targetPlayer);
        console.log("🃏 [Profile] プレイヤーのカードコレクションを描画しました:", targetPlayer.playerCardCollection || targetPlayer.cardCollection);
    }
    // ============================================================

    console.log(`${targetPlayer.name || targetPlayer.username} のプロフィールウィンドウを開きます`);
}

if (typeof openPlayerProfile === 'function') {
    const _origOpenPlayerProfile = openPlayerProfile;
    openPlayerProfile = function (targetPlayer) {
        const res = _origOpenPlayerProfile.apply(this, arguments);
        const p = targetPlayer || window._selectedProfilePlayer;
        const pid = p && (p.id || p.playerId || p.socketId);
        if (p && pid) {
            window.__groupMemberMeta = window.__groupMemberMeta || {};
            window.__groupMemberMeta[String(pid)] = {
                ...(window.__groupMemberMeta[String(pid)] || {}),
                id: String(pid),
                name: p.name ?? window.__groupMemberMeta[String(pid)]?.name,
                level: p.level ?? p.lv ?? window.__groupMemberMeta[String(pid)]?.level,
                model_id: (p.model_id !== undefined && p.model_id !== '')
                    ? p.model_id
                    : (p.modelId ?? window.__groupMemberMeta[String(pid)]?.model_id)
            };
        }
        return res;
    };
}

// プロフィールウィンドウのドラッグ用状態変数
let profileWindowX = null; 
let profileWindowY = null;
let isDraggingProfile = false;
let profileDragOffsetX = 0;
let profileDragOffsetY = 0;

// ============================================================
// :::DRAW_PROFILE_WINDOW::: 👤 拡張プレイヤープロフィールウィンドウ（2カラム対応版）
// ============================================================

// 1. 動物マッピングデータ（定数）
const ANIMAL_MAP = {
    0: "あひる", 1: "あらいぐま", 2: "いぬ", 3: "うさぎ", 4: "カピバラ",
    5: "きのこ", 6: "くま", 7: "コアラ", 8: "ねこ", 9: "パンダ",
    10: "ビーバー", 11: "ひよこ", 12: "ぶた", 13: "ペンギン", 14: "ラクーン", 15: "りす"
};

// 2. メインの描画関数
function drawProfileWindow(tCtx) {
    if (!window._isProfileWindowOpen || !window._selectedProfilePlayer) {
        isDraggingProfile = false;
        return;
    }

    let p = window._selectedProfilePlayer;
    if (window.hero && (p === window.hero || (p.id && window.hero.id && p.id === window.hero.id))) {
        p = window.hero;
    }

    const bgWidth = 640;
    const bgHeight = 540; 
    const cornerRadius = 12;

    if (profileWindowX === null || profileWindowY === null) {
        profileWindowX = (VIEW_CONFIG.SCREEN_WIDTH - bgWidth) / 2;
        profileWindowY = (VIEW_CONFIG.SCREEN_HEIGHT - bgHeight) / 2;
    }

    if (isDraggingProfile && typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
        profileWindowX = mouseX - profileDragOffsetX;
        profileWindowY = mouseY - profileDragOffsetY;
    }

    const startX = profileWindowX;
    const startY = profileWindowY;

    ctx.save();

    // ウィンドウ背景・枠線・タイトルの描画
    drawProfileWindowBackground(startX, startY, bgWidth, bgHeight, cornerRadius);

    // 1カラム目（左側）：基本情報
    drawProfileHeaderInfo(startX, startY, p);
    
    // カラム間の境界線
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(startX + 215, startY + 46);
    ctx.lineTo(startX + 215, startY + bgHeight - 60);
    ctx.stroke();

    // 2カラム目（右側）：装備・メダル・図鑑・討伐履歴を各ボタン風パネルとして配置
    const rightColX = startX + 230;
    const rightColWidth = 390;

    const hoverData = drawProfileEquipment(rightColX, startY + 44, rightColWidth, p);
    drawProfileMedals(rightColX, startY + 164, rightColWidth, p);
    drawProfileCardCollection(rightColX, startY + 242, rightColWidth, p);
    drawProfileHuntHistory(rightColX, startY + 346, rightColWidth, p);

    // 下部アクションボタン
    drawProfileButtons(startX, startY, bgWidth, bgHeight);

    // マウスカーソル追尾型ポップアップの描画
    drawProfileTooltips(tCtx, hoverData.hoveredEquippedItem, hoverData.hoveredSlotInfo);

    ctx.restore();
}


// ============================================================
// サブ関数群（2カラムレイアウト対応版）
// ============================================================

// ウィンドウ背景・枠線・タイトル・閉じるボタン
function drawProfileWindowBackground(startX, startY, bgWidth, bgHeight, cornerRadius) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(startX, startY, bgWidth, bgHeight, cornerRadius);
    } else {
        ctx.rect(startX, startY, bgWidth, bgHeight);
    }
    ctx.fill();

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(startX, startY, bgWidth, 36, [cornerRadius, cornerRadius, 0, 0]);
    } else {
        ctx.rect(startX, startY, bgWidth, 36);
    }
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("プレイヤープロフィール", startX + 15, startY + 18);

    const closeBtnX = startX + bgWidth - 28;
    const closeBtnY = startY + 10;
    ctx.fillStyle = "rgba(239, 68, 68, 0.8)";
    ctx.fillRect(closeBtnX, closeBtnY, 18, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("×", closeBtnX + 9, closeBtnY + 9);
}


// 1カラム目：アイコンと基本ステータス情報
function drawProfileHeaderInfo(startX, startY, p) {
    const iconX = startX + 45;
    const iconY = startY + 75;
    const iconRadius = 24;

    ctx.save();
    ctx.beginPath();
    ctx.arc(iconX, iconY, iconRadius, 0, Math.PI * 2);
    ctx.clip();
    const userImg = window._onlineIconCache ? window._onlineIconCache.profile : null;
    if (userImg && userImg.complete && userImg.naturalWidth > 0) {
        ctx.drawImage(userImg, iconX - iconRadius, iconY - iconRadius, iconRadius * 2, iconRadius * 2);
    } else {
        ctx.fillStyle = "#333333";
        ctx.fillRect(iconX - iconRadius, iconY - iconRadius, iconRadius * 2, iconRadius * 2);
    }
    ctx.restore();

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(iconX, iconY, iconRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    
    ctx.font = "bold 15px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(p.name || "Player", startX + 82, startY + 48);

    ctx.font = "11px Arial";
    ctx.fillStyle = "#fde047";
    ctx.fillText(`Lv.${p.level !== undefined ? p.level : 1}`, startX + 82, startY + 68);

    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(`CH.${p.channel || 1}`, startX + 130, startY + 68);

    const rawModelId = (p.model_id !== undefined && p.model_id !== null) ? p.model_id : "";
    const animalName = ANIMAL_MAP[String(rawModelId)] !== undefined ? ANIMAL_MAP[String(rawModelId)] : (rawModelId !== "" ? `ID:${rawModelId}` : "なし");

    const popularity = p.popularity !== undefined ? p.popularity : 0;
    const guildName = p.guild || "無所属";

    const rawTime = p.playTime !== undefined ? p.playTime : (p.totalTime !== undefined ? p.totalTime : 0);
    const totalMinutes = Math.floor(rawTime / 60); 
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const timeText = hours > 0 ? `${hours}時間 ${minutes}分` : `${minutes}分`;

    const communityName = p.community || p.communityName || "未加入";
    const homepageUrl = p.homepage || p.website || p.url || "";
    const homepageText = homepageUrl ? (homepageUrl.length > 18 ? homepageUrl.substring(0, 16) + "..." : homepageUrl) : "未設定";

    const historyData = p.history || p.recentLocations || p.viewHistory || "";
    let historyText = "なし";
    if (Array.isArray(historyData) && historyData.length > 0) {
        historyText = historyData[historyData.length - 1];
    } else if (typeof historyData === 'string' && historyData.trim() !== "") {
        historyText = historyData;
    }
    if (historyText.length > 16) historyText = historyText.substring(0, 14) + "...";

    const contributionData = p.contributions || p.articles || p.postHistory || "";
    let contributionText = "なし";
    if (Array.isArray(contributionData) && contributionData.length > 0) {
        contributionText = contributionData[contributionData.length - 1];
    } else if (typeof contributionData === 'string' && contributionData.trim() !== "") {
        contributionText = contributionData;
    }
    if (contributionText.length > 16) contributionText = contributionText.substring(0, 14) + "...";

    ctx.font = "11px Arial";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(`🐾 アニマル: ${animalName}`, startX + 16, startY + 124);
    ctx.fillText(`⭐ 人気度: ${popularity}`, startX + 16, startY + 144);
    ctx.fillText(`🛡️ ギルド: ${guildName}`, startX + 16, startY + 164);
    ctx.fillText(`⏱️ プレイ時間: ${timeText}`, startX + 16, startY + 184);
    ctx.fillText(`🌐 コミュニティ: ${communityName}`, startX + 16, startY + 204);
    ctx.fillText(`🏠 HP: ${homepageText}`, startX + 16, startY + 224);
    ctx.fillText(`📖 閲覧履歴: ${historyText}`, startX + 16, startY + 244);
    ctx.fillText(`✍️ 寄稿履歴: ${contributionText}`, startX + 16, startY + 264);

    // 人気度アップボタン
    const popBtnX = startX + 115;
    const popBtnY = startY + 95;
    const popBtnW = 68;
    const popBtnH = 18;
    ctx.fillStyle = "rgba(74, 222, 128, 0.25)";
    ctx.fillRect(popBtnX, popBtnY, popBtnW, popBtnH);
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 1;
    ctx.strokeRect(popBtnX, popBtnY, popBtnW, popBtnH);
    ctx.font = "9px Arial";
    ctx.fillStyle = "#4ade80";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👍 ＋1する", popBtnX + popBtnW / 2, popBtnY + popBtnH / 2);
}


// 2カラム目：装備アイテムセクション（単独ボタン風パネル）
function drawProfileEquipment(colX, topY, colWidth, p) {
    const panelHeight = 145; // 2段目（y + 72前後）まで収まるように少し広げる
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(colX, topY, colWidth, panelHeight);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, topY, colWidth, panelHeight);

    ctx.font = "bold 11px Arial";
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("装備アイテム2", colX + 10, topY + 8);

    const equipSlots = [
        { label: "剣", types: ["sword", "weapon"] },
        { label: "盾", types: ["shield"] },
        { label: "マント", types: ["cloak", "cape"] },
        { label: "ペンダント", types: ["pendant", "necklace"] },
        { label: "指輪", types: ["ring"] },
        { label: "ベルト", types: ["belt"] },
        { label: "アバター", types: ["avatar"] } // ← 7つ目を追加
    ];

    const slotSize = 30;
    const slotGapX = 10;
    const slotGapY = 12;
    const equipStartX = colX + 12;
    const equipStartY = topY + 26;

    let hoveredEquippedItem = null;
    let hoveredSlotInfo = null;

    equipSlots.forEach((slot, idx) => {
        const col = idx % 6;
        const row = Math.floor(idx / 6); // 0が1段目、1が2段目
        const sx = equipStartX + col * (slotSize + slotGapX);
        const sy = equipStartY + row * (slotSize + slotGapY);

        const isHover = (typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined' &&
                         mouseX >= sx && mouseX <= sx + slotSize &&
                         mouseY >= sy && mouseY <= sy + slotSize);

        ctx.fillStyle = isHover ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.4)";
        ctx.fillRect(sx, sy, slotSize, slotSize);
        ctx.strokeStyle = isHover ? "#fbbf24" : "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = isHover ? 1.5 : 1;
        ctx.strokeRect(sx, sy, slotSize, slotSize);

        let equippedItem = null;
        if (p.inventory && Array.isArray(p.inventory)) {
            equippedItem = p.inventory.find(inv => {
                if (!inv || !inv.isEquipped) return false;
                const invType = String(inv.type || inv.name || "").toLowerCase();
                return slot.types.some(t => invType.includes(t));
            });
        }

        if (isHover) {
            if (equippedItem) {
                hoveredEquippedItem = equippedItem;
            } else {
                hoveredSlotInfo = `未装備 (${slot.label})`;
            }
        }

        if (!equippedItem) {
            ctx.font = "8px Arial";
            ctx.fillStyle = "#94a3b8";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(slot.label, sx + slotSize / 2, sy + slotSize / 2);
        } else {
            const imageKey = equippedItem.image || equippedItem.type || equippedItem.name;
            let img = (typeof itemImages !== 'undefined') ? itemImages[imageKey] : null;

            if (img && img.complete && img.naturalWidth > 0) {
                const padding = 2;
                const imgW = slotSize - padding * 2;
                const imgH = slotSize - padding * 2;
                const glowCol = typeof getEquipGlowColor === 'function' ? getEquipGlowColor(equippedItem) : null;

                ctx.save();
                if (glowCol) {
                    ctx.shadowBlur = 6;
                    ctx.shadowColor = glowCol;
                    ctx.strokeStyle = glowCol;
                    ctx.lineWidth = 2;
                    if (ctx.roundRect) {
                        ctx.beginPath();
                        ctx.roundRect(sx + 2, sy + 2, slotSize - 4, slotSize - 4, 3);
                        ctx.stroke();
                    }
                }
                ctx.drawImage(img, sx + padding, sy + padding, imgW, imgH);
                ctx.restore();
            } else {
                ctx.font = "7px Arial";
                ctx.fillStyle = "#facc15";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(slot.label, sx + slotSize / 2, sy + slotSize / 2);
            }
        }
    });

    return { hoveredEquippedItem, hoveredSlotInfo };
}


// 2カラム目：所持メダルセクション（単独ボタン風パネル）
function drawProfileMedals(colX, topY, colWidth, p) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(colX, topY, colWidth, 68);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, topY, colWidth, 68);

    ctx.font = "bold 11px Arial";
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("所持メダル2", colX + 10, topY + 8);

    const medals = [
        { key: "goldMedal", label: "金メダル", color: "#fde047" },
        { key: "silverMedal", label: "銀メダル", color: "#cbd5e1" },
        { key: "bronzeMedal", label: "銅メダル", color: "#fb923c" }
    ];

    const medalBoxW = 118;
    const medalBoxH = 26;
    const medalBoxGap = 8;
    const medalStartX = colX + 12;
    const medalStartY = topY + 28;

    medals.forEach((mInfo, idx) => {
        const mx = medalStartX + idx * (medalBoxW + medalBoxGap);
        const my = medalStartY;

        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(mx, my, medalBoxW, medalBoxH);
        ctx.strokeStyle = mInfo.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(mx, my, medalBoxW, medalBoxH);

        let medalCount = 0;
        if (p.medals && typeof p.medals[mInfo.key] === 'number') {
            medalCount = p.medals[mInfo.key];
        } else if (typeof p[mInfo.key] === 'number') {
            medalCount = p[mInfo.key];
        }

        ctx.font = "bold 10px Arial";
        ctx.fillStyle = mInfo.color;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(mInfo.label, mx + 8, my + medalBoxH / 2);

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "right";
        ctx.fillText(`${medalCount}枚`, mx + medalBoxW - 8, my + medalBoxH / 2);
    });
}


// 2カラム目：モンスターカード図鑑収集状況セクション（単独ボタン風パネル）
function drawProfileCardCollection(colX, topY, colWidth, p) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(colX, topY, colWidth, 94);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, topY, colWidth, 94);

    ctx.font = "bold 11px Arial";
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("モンスターカード図鑑 収集状況", colX + 10, topY + 8);

    const bookRanks = [
        { id: 1, label: "銅", color: "#fb923c" },
        { id: 2, label: "銀", color: "#cbd5e1" },
        { id: 3, label: "金", color: "#fde047" },
        { id: 4, label: "Pt", color: "#ffffff" },
        { id: 5, label: "Dia", color: "#38bdf8" },
        { id: 6, label: "虹", color: "#ff77ff" }
    ];

    const rankCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    const targetCollection = p.playerCardCollection || (typeof playerCardCollection !== 'undefined' ? playerCardCollection : null);
    
    if (targetCollection) {
        Object.keys(targetCollection).forEach(monsterKey => {
            const ranks = targetCollection[monsterKey];
            if (ranks) {
                for (let r = 1; r <= 6; r++) {
                    if (ranks[r] && ranks[r].unlocked) {
                        rankCounts[r]++;
                    }
                }
            }
        });
    }

    const cardBoxW = 57;
    const cardBoxH = 44;
    const cardBoxGap = 8;
    const cardStartX = colX + 12;
    const cardStartY = topY + 32;

    bookRanks.forEach((rInfo, idx) => {
        const bx = cardStartX + idx * (cardBoxW + cardBoxGap);
        const by = cardStartY;

        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(bx, by, cardBoxW, cardBoxH);
        ctx.strokeStyle = rInfo.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, cardBoxW, cardBoxH);

        ctx.font = "bold 9px Arial";
        ctx.fillStyle = rInfo.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(rInfo.label, bx + cardBoxW / 2, by + 6);

        const count = rankCounts[rInfo.id] || 0;
        ctx.font = "bold 12px Arial";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(count, bx + cardBoxW / 2, by + 22);
    });
}


// 2カラム目：討伐履歴セクション（単独ボタン風パネル）
function drawProfileHuntHistory(colX, topY, colWidth, p) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(colX, topY, colWidth, 84);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, topY, colWidth, 84);

    ctx.font = "bold 11px Arial";
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("討伐履歴（直近の戦果）", colX + 10, topY + 8);

    const huntBoxW = colWidth - 24;
    const huntBoxH = 42;
    const huntBoxX = colX + 12;
    const huntBoxY = topY + 28;

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(huntBoxX, huntBoxY, huntBoxW, huntBoxH);
    ctx.strokeStyle = "rgba(248, 113, 113, 0.4)";
    ctx.lineWidth = 1;
    ctx.strokeRect(huntBoxX, huntBoxY, huntBoxW, huntBoxH);

    const huntData = p.huntHistory || p.recentHunts || p.defeatedMonsters || p.bossHistory || [];
    let huntText1 = "最近の討伐記録はありません";
    let huntText2 = "強敵に挑んで歴史に名を刻もう！";

    if (Array.isArray(huntData) && huntData.length > 0) {
        const latest = huntData[huntData.length - 1];
        const secondLatest = huntData.length >= 2 ? huntData[huntData.length - 2] : null;

        huntText1 = typeof latest === 'string' ? latest : (latest.name ? `${latest.name} （Lv.${latest.level || 1}）を討伐` : JSON.stringify(latest));
        if (secondLatest) {
            huntText2 = typeof secondLatest === 'string' ? secondLatest : (secondLatest.name ? `${secondLatest.name} （Lv.${secondLatest.level || 1}）を討伐` : "");
        } else {
            huntText2 = "";
        }
    } else if (typeof huntData === 'string' && huntData.trim() !== "") {
        huntText1 = huntData;
        huntText2 = "";
    }

    ctx.font = "10px Arial";
    ctx.fillStyle = "#fca5a5";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`⚔️ ${huntText1}`, huntBoxX + 8, huntBoxY + 6);

    if (huntText2) {
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(`📜 ${huntText2}`, huntBoxX + 8, huntBoxY + 22);
    }
}


// 下部アクションボタン
function drawProfileButtons(startX, startY, bgWidth, bgHeight) {
    const btnWidth = 142;  
    const btnHeight = 32;
    const btnY = startY + bgHeight - 48;  
    const btnGap = 8;    
    
    const friendBtnX = startX + 16;
    const groupBtnX = friendBtnX + btnWidth + btnGap;
    const cardTradeBtnX = groupBtnX + btnWidth + btnGap;
    const tradeBtnX = cardTradeBtnX + btnWidth + btnGap;
    
    // ① 友達申請ボタン
    ctx.fillStyle = "rgba(244, 114, 182, 0.2)";
    ctx.fillRect(friendBtnX, btnY, btnWidth, btnHeight);
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 1;
    ctx.strokeRect(friendBtnX, btnY, btnWidth, btnHeight);
    
    ctx.font = "bold 10px Arial";
    ctx.fillStyle = "#f472b6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🤝 友達申請", friendBtnX + btnWidth / 2, btnY + btnHeight / 2);

    // ② グループボタン
    ctx.fillStyle = "rgba(56, 189, 248, 0.2)";
    ctx.fillRect(groupBtnX, btnY, btnWidth, btnHeight);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.strokeRect(groupBtnX, btnY, btnWidth, btnHeight);
    
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("👥 グループ申し込み", groupBtnX + btnWidth / 2, btnY + btnHeight / 2);

    // ③ カード交換ボタン
    ctx.fillStyle = "rgba(168, 85, 247, 0.2)";
    ctx.fillRect(cardTradeBtnX, btnY, btnWidth, btnHeight);
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 1;
    ctx.strokeRect(cardTradeBtnX, btnY, btnWidth, btnHeight);

    ctx.fillStyle = "#a855f7";
    ctx.fillText("🃏 カード交換", cardTradeBtnX + btnWidth / 2, btnY + btnHeight / 2);

    // ④ アイテム交換ボタン
    ctx.fillStyle = "rgba(250, 204, 21, 0.2)";
    ctx.fillRect(tradeBtnX, btnY, btnWidth, btnHeight);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1;
    ctx.strokeRect(tradeBtnX, btnY, btnWidth, btnHeight);

    ctx.fillStyle = "#facc15";
    ctx.fillText("🔄 アイテム交換", tradeBtnX + btnWidth / 2, btnY + btnHeight / 2);
}


// マウスカーソル追尾型ポップアップ
function drawProfileTooltips(tCtx, hoveredEquippedItem, hoveredSlotInfo) {
    if (typeof mouseX === 'undefined' || typeof mouseY === 'undefined') return;

    if (hoveredEquippedItem && typeof drawItemTooltip === 'function') {
        // 🌟 補正：フレンドのDBデータ形式（equipment_instances）を
        //    drawItemTooltip が期待する形式に安全に変換（マッピング）する
        const normalizedItem = {
            ...hoveredEquippedItem,
            // image がなければ image_name や display_name から補完
            image: hoveredEquippedItem.image || hoveredEquippedItem.image_name || hoveredEquippedItem.display_name || hoveredEquippedItem.name,
            // type がなければ item_type から補完
            type: hoveredEquippedItem.type || hoveredEquippedItem.item_type,
            // count がなければ 1 をデフォルトにする
            count: hoveredEquippedItem.count !== undefined ? hoveredEquippedItem.count : 1
        };

        drawItemTooltip(tCtx, normalizedItem, mouseX + 12, mouseY + 12);
    } else if (hoveredSlotInfo) {
        ctx.save();
        ctx.font = "11px 'Segoe UI', sans-serif";
        const textMetrics = ctx.measureText(hoveredSlotInfo);
        const boxW = textMetrics.width + 12;
        const boxH = 20;
        
        const boxX = mouseX + 12;
        const boxY = mouseY + 12;

        ctx.fillStyle = "rgba(12, 17, 28, 0.92)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 1;
        
        if (ctx.roundRect) {
            ctx.beginPath();
            ctx.roundRect(boxX, boxY, boxW, boxH, 4);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.fillRect(boxX, boxY, boxW, boxH);
            ctx.strokeRect(boxX, boxY, boxW, boxH);
        }

        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(hoveredSlotInfo, boxX + boxW / 2, boxY + boxH / 2);
        ctx.restore();
    }
}

// マウスを押したとき（プロフィールのタイトルバー上ならドラッグ開始）
window.addEventListener('mousedown', (e) => {
    if (!window._isProfileWindowOpen) return;
    
    const bgWidth = 640;
    const bgHeight = 540;
    const startX = profileWindowX;
    const startY = profileWindowY;

    const rect = canvas.getBoundingClientRect();
    const currentMouseX = e.clientX - rect.left;
    const currentMouseY = e.clientY - rect.top;

    // ① 閉じる「×」ボタンが押されたか判定
    const closeBtnX = startX + bgWidth - 28;
    const closeBtnY = startY + 10;
    if (currentMouseX >= closeBtnX && currentMouseX <= closeBtnX + 18 &&
        currentMouseY >= closeBtnY && currentMouseY <= closeBtnY + 18) {
        window._isProfileWindowOpen = false;
        return;
    }

    // ② タイトルバー（高さ36px）の範囲内をクリックしたか判定
    if (currentMouseX >= startX && currentMouseX <= startX + bgWidth &&
        currentMouseY >= startY && currentMouseY <= startY + 36) {
        isDraggingProfile = true;
        profileDragOffsetX = currentMouseX - startX;
        profileDragOffsetY = currentMouseY - startY;
    }
});

// マウスを離したとき（ドラッグ終了）
window.addEventListener('mouseup', () => {
    isDraggingProfile = false;
});

/*
// 🌟 サーバーからプレイヤーリストを受け取る
socket.on('updatePlayerList', (playerList) => {
    updateOnlineListUI(playerList);
});

// 🌟 一覧を画面に表示するための関数
function updateOnlineListUI(playerList) {
    // 画面に一覧を表示する要素がなければ作る（例：IDが 'online-list' の div）
    let listDiv = document.getElementById('online-list');
    
    if (!listDiv) {
        listDiv = document.createElement('div');
        listDiv.id = 'online-list';
        listDiv.style = "position:fixed; top:10px; left:10px; background:rgba(0,0,0,0.6); color:white; padding:10px; border-radius:5px; font-size:12px; pointer-events:none; z-index:1000;";
        document.body.appendChild(listDiv);
    }

    // 中身を書き換え
    let html = `<strong>ログイン中 (${playerList.length}名)</strong><br>`;
    playerList.forEach(p => {
        html += `[ch${p.channel}] ${p.name}<br>`;
    });
    listDiv.innerHTML = html;
}
*/

/*
socket.on('state', (data) => {
    // 1. 受信確認
    if (!data) return;
    
    handleServerEvents(data);

    // 🌟 【最優先】アイテムの判定
    const allItemsFromServer = data.items || [];
    const currentItems = allItemsFromServer.filter(it => !it.isPickedUp);
    const currentTotalCount = allItemsFromServer.length;

    // 🌟 自分のデータから現在のチャンネルを取得
    const myHeroData = data.players[socket.id];
    const serverChannel = myHeroData ? myHeroData.channel : null;

    // --- 🔊 ドロップ音・入室音の判定 (既存ロジックを完全維持) ---
    let isChannelJustChanged = false;
    if (serverChannel !== window.currentChannelId || typeof window.lastCount === 'undefined') {
        window.lastCount = currentTotalCount;
        window.currentChannelId = serverChannel;
        isChannelJustChanged = true; 
        console.log("📥 チャンネル切り替え検知：基準値を同期しました");
    } else {
        if (currentTotalCount > window.lastCount) {
            console.log("🌟 AAA：アイテムドロップ検知！"); 
            if (typeof playDropSound === 'function') playDropSound(); 
        }
        window.lastCount = currentTotalCount;
    }

    const currentPlayerIdsInMyChannel = new Set();
    let hasNewArrival = false;
    if (myHeroData) {
        for (let id in data.players) {
            if (id === socket.id) continue;
            const p = data.players[id];
            if (p.channel === serverChannel) {
                currentPlayerIdsInMyChannel.add(id);
                if (!window.prevPlayerIds.has(id)) {
                    if (!isChannelJustChanged && !window.recentLoginIds.has(id)) {
                        hasNewArrival = true;
                        const arrivalName = p.name || "Player";
                        addNotification(`${arrivalName} が入室しました。`, "#66FF66");
                    }
                }
            }
        }
        if (hasNewArrival && !isChannelJustChanged) {
            if (typeof playInviteSound === 'function') playInviteSound();
        }
    }
    window.prevPlayerIds = currentPlayerIdsInMyChannel;

    //console.log("⭐️確認の表示1");
    
    // ✋ 自分のデータがない場合は終了
    if (!myHeroData) return;

    // 🌟 重要：上書きされる前の「詳細なインベントリ」をJSONコピーで完全に保護
    // upsertUserInventoryでは保存されない「性能数値」をここで保持します
    const oldInventory = (window.hero && window.hero.inventory) ? JSON.parse(JSON.stringify(window.hero.inventory)) : [];
    
    const myHero = myHeroData;

    // ==================================================
    // 🛡️ 【詳細消失対策：ID/スロット二重照合版】
    // ==================================================
    if (myHero.inventory && Array.isArray(myHero.inventory)) {
        
        //console.log("--- [GRID DRAW CHECK] ---", myHero.inventory);

        myHero.inventory.forEach((newItem) => {
            if (!newItem) return;

            // 🌟 紐付けキー(ID)の特定
            const newKey = newItem.equipment_id || newItem.instanceId;

            // 古いデータから同じ装備を探す（ID一致を最優先、次にスロット番号）
            const oldItem = oldInventory.find(old => {
                const oldKey = old.equipment_id || old.instanceId;
                const isIdMatch = (newKey && oldKey && String(newKey) === String(oldKey));
                const isSlotMatch = (newItem.slot_index === old.slot_index && newItem.id === old.id);
                return isIdMatch || isSlotMatch;
            });

            // 詳細データ（totalALLStats）が消えて届いた場合に復元
            if (oldItem) {
                const isDataLost = (typeof newItem.totalALLStats === 'undefined' || newItem.totalALLStats === 0);
                
                if (isDataLost && oldItem.totalALLStats > 0) {
                    // loadUserInventory の JOIN 結果に含まれるすべての詳細項目を復元
                    const props = [
                        'name', 'displayName', 'imageName', 'atk', 'matk', 'def',
                        'str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 
                        'totalFirstStats', 'totalALLStats'
                    ];

                    props.forEach(p => {
                        // 新しいデータに値がない、または 0 の場合のみ上書き
                        if (newItem[p] === undefined || newItem[p] === 0 || newItem[p] === "") {
                            newItem[p] = oldItem[p];
                        }
                    });

                    // ID項目の相互補完（サーバーとクライアントの名称差異を吸収）
                    if (!newItem.instanceId && oldItem.instanceId) newItem.instanceId = oldItem.instanceId;
                    if (!newItem.equipment_id && oldItem.equipment_id) newItem.equipment_id = oldItem.equipment_id;
                    if (!newItem.type && oldItem.type) newItem.type = oldItem.type;

                    console.log(`🔧 Slot:${newItem.slot_index} (ID:${newKey}) の詳細データを救出しました`);
                }
            }
        });

        // 描画用のバッファを最新（復元済み）の状態に更新
        if (typeof inventoryVisualBuffer !== 'undefined') {
            inventoryVisualBuffer = myHero.inventory;
        }
    }
    // ==================================================

    // 最後にグローバル変数を更新
    window.hero = myHero;
});
*/

// ============================================================
// :::SOCKET_EXP_LOG::: ⚡ 経験値獲得ログの受信と管理
// ============================================================
/**
 * 役割：
 * - サーバーからの経験値獲得量（data.amount）の受信
 * - 表示用メッセージの生成と itemLogs リストへの格納
 * - ログ表示件数（上限5件）の制限によるメモリとUIの最適化
 * - ログ蓄積状態のコンソール監視
 */
socket.on('exp_log', (data) => {
    console.log("経験値の電波を受信しました！", data);
    
    // アイテムログを表示する「本物の箱」にデータを入れます
    if (typeof itemLogs !== 'undefined') {
        itemLogs.push({
            //text: `✨ Exp: 経験値を ${data.amount} 獲得した！`,
            text: `経験値を得ました。 (+${data.amount})`,
            timer: 500 // 3秒間
        });

        // ログが溜まりすぎないように調整
        if (itemLogs.length > 5) {
            itemLogs.shift();
        }
        
        console.log("ログの箱に入れました。現在の数:", itemLogs.length);
    }
});

// ============================================================
// :::SOCKET_GOLD_LOG::: 💰 ゴールド獲得ログの受信と管理
// ============================================================
/**
 * 役割：
 * - サーバーからの獲得金額（data.amount）の受信
 * - 表示用メッセージの生成と itemLogs リストへの格納
 * - ログ表示件数（上限5件）の制限によるUI表示の最適化
 * - ログ蓄積状態のコンソール監視
 */
socket.on('gold_log', (data) => {
    console.log("お金の電波を受信しました！", data);
    
    if (typeof itemLogs !== 'undefined') {
        itemLogs.push({
            //text: `💰 Gold: ${data.amount} GOLD 手に入れました！`, // ← ここを書き換え
            text: `コインを得ました。(+${data.amount})`, // ← ここを書き換え
            timer: 500 
        });

        if (itemLogs.length > 5) {
            itemLogs.shift();
        }
        
        console.log("お金ログを箱に入れました。");
    }
});

// ============================================================
// :::SOCKET_UPDATE_PLAYER_VISUAL::: 🎭 他プレイヤーの外見変更同期
// ============================================================
/**
 * 役割：
 * - 受信した見た目データ(group, charVar)に基づき、未読み込みのキャラ画像をロード
 * - 保持しているプレイヤーリスト(players)の情報を書き換え、描画内容を最新化
 * - プレイヤーが「着替えた！」という変化を画面上で瞬時に反映させる
 */
socket.on('update_player_visual', (data) => {
    // data = { id: "相手のID", group: 5, charVar: 1 } のような形式
    
    // 相手が選んだ新しいグループの画像をロードしておく（まだ読み込んでいない場合のみ動く）
    if (data.group !== undefined && data.charVar !== undefined) {
        loadCharFrames(data.group, data.charVar);
    }

    // クライアント側で保持している他プレイヤーリストの情報を書き換える
    if (players && players[data.id]) {
        players[data.id].group = data.group;
        players[data.id].charVar = data.charVar;
    }
});

socket.on('inventory_update', (data) => {
    console.log("🎒 アイテム専用窓口で更新を受け取りました！", data);

    // 🌟 data が配列そのもの、あるいは data.inventory のどちらでも対応できるようにする
    const newInventory = Array.isArray(data) ? data : (data && data.inventory ? data.inventory : null);

    if (newInventory) {
        const statKeysForFirst = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def', 'pdef', 'mdef'];
        const equipTypesSet = new Set(['sword', 'weapon', 'shield', 'cape', 'cloak', 'ring', 'pendant', 'necklace', 'belt', 'helmet', 'armor', 'gloves', 'shoes']);

        newInventory.forEach(item => {
            if (!item || typeof item !== 'object') return;
            const itemIdNum = Number(item.item_id ?? item.itemId ?? item.id ?? 0);
            const itemTypeLower = String(item.type || item.item_type || "").toLowerCase();
            const itemCatLower = String(item.category || "").toLowerCase();

            const isEquipLike = (
                itemIdNum === 10035 ||
                itemIdNum === 30005 ||
                equipTypesSet.has(itemTypeLower) ||
                equipTypesSet.has(itemCatLower) ||
                itemTypeLower.startsWith('sword_') ||
                itemTypeLower.startsWith('ring_') ||
                itemTypeLower.startsWith('shield_')
            );

            if (isEquipLike) {
                const rawFirst = item.totalFirstStats ?? item.total_first_stats;
                const firstNum = Number(rawFirst);
                if (rawFirst === undefined || rawFirst === null || Number.isNaN(firstNum) || firstNum === 0) {
                    const computedFirst = statKeysForFirst.reduce((acc, key) => {
                        const rawVal = item[key] ?? (key === 'maxHp' ? item.max_hp : (key === 'maxMp' ? item.max_mp : undefined));
                        const numVal = Number(rawVal);
                        if (rawVal === undefined || rawVal === null || rawVal === '' || Number.isNaN(numVal)) {
                            return acc;
                        }
                        if (key === 'maxHp' || key === 'maxMp') {
                            return acc + Math.floor(numVal / 10);
                        }
                        return acc + numVal;
                    }, 0);

                    if (computedFirst !== 0) {
                        item.totalFirstStats = computedFirst;
                    }
                }
            }
        });

        // 1. 表示用のバッファを更新
        if (typeof inventoryVisualBuffer !== 'undefined') {
            inventoryVisualBuffer = newInventory;
        }

        const targetHero = (typeof window.hero !== 'undefined' && window.hero)
            ? window.hero
            : ((typeof hero !== 'undefined' && hero) ? hero : null);

        // 2. プレイヤー本体のデータも更新 (重要！)
        if (targetHero) {
            targetHero.inventory = newInventory;
            if (typeof window.hero !== 'undefined') {
                window.hero = targetHero;
            }
            if (typeof hero !== 'undefined') {
                hero = targetHero;
            }

            // ==========================================
            // 🛡️ 装備中のアイテムを検知して装備ウィンドウ用に振り分ける
            // ==========================================
            targetHero.equipment = {
                pendant: null,
                ring: null,
                belt: null,
                weapon: null,
                shield: null,
                cape: null
            };
            targetHero.equippedRing = null;
            targetHero.ringKey = null;
            if (!targetHero.equipped || typeof targetHero.equipped !== 'object') {
                targetHero.equipped = {};
            }
            targetHero.equipped.ring = null;

            const resolveEquippedRingKey = (eqItem) => {
                if (!eqItem) return null;
                const rawId = Number(eqItem.item_id ?? eqItem.itemId ?? eqItem.id ?? 0);
                const candidates = [
                    eqItem.item_key,
                    eqItem.itemKey,
                    eqItem.equip_key,
                    eqItem.equipKey,
                    eqItem.type,
                    eqItem.item_type,
                    eqItem.name,
                    eqItem.code,
                    eqItem.slug,
                ];
                for (const c of candidates) {
                    if (typeof c === 'string' && c.trim() !== '') {
                        const lower = c.trim().toLowerCase();
                        if (lower === 'ring_emerald' || lower.startsWith('ring_')) {
                            return lower;
                        }
                    }
                }
                if (rawId === 30005) return 'ring_emerald';
                return 'ring';
            };

            // インベントリから装備中（isEquipped または is_equipped === 1）のものを探してセット
            newInventory.forEach(item => {
                if (item && (item.isEquipped === true || item.is_equipped === 1 || item.is_equipped === true)) {
                    const itemIdNum = Number(item.item_id ?? item.itemId ?? item.id ?? 0);
                    const itemType = String(item.type || item.item_type || "").toLowerCase();
                    const itemCat = String(item.category || "").toLowerCase();

                    if (
                        itemIdNum === 10035 ||
                        itemType === 'sword' ||
                        itemType === 'weapon' ||
                        itemType.startsWith('sword_') ||
                        itemCat === 'sword' ||
                        itemCat === 'weapon'
                    ) {
                        targetHero.equipment.weapon = item;
                    } else if (itemType === 'shield' || itemCat === 'shield') {
                        targetHero.equipment.shield = item;
                    } else if (itemType === 'pendant' || itemType === 'necklace' || itemCat === 'pendant') {
                        targetHero.equipment.pendant = item;
                    } else if (itemType === 'belt' || itemCat === 'belt') {
                        targetHero.equipment.belt = item;
                    } else if (itemIdNum === 30005 || itemType === 'ring' || itemType.startsWith('ring_') || itemCat === 'ring') {
                        targetHero.equipment.ring = item;
                        const ringKey = resolveEquippedRingKey(item);
                        targetHero.equippedRing = ringKey;
                        targetHero.ringKey = ringKey;
                        targetHero.equipped.ring = ringKey;
                    } else if (itemType === 'cape' || itemType === 'cloak' || itemCat === 'cape') {
                        targetHero.equipment.cape = item;
                    }
                }
            });
            console.log("🛡️ [Equip Sync] 装備ウィンドウ用のデータを同期しました:", targetHero.equipment);

            // 3. プロフィールウィンドウが開いていれば即時反映
            const profileWin = document.getElementById("profile-window");
            if (profileWin && window.getComputedStyle(profileWin).display !== "none" && typeof updateProfileEquipment === 'function') {
                const selected = window._selectedProfilePlayer || window.selectedPlayer;
                const isSelfProfile = !selected
                    || selected === targetHero
                    || (selected.id && targetHero.id && selected.id === targetHero.id)
                    || (selected.dbId && targetHero.dbId && selected.dbId === targetHero.dbId);

                if (isSelfProfile) {
                    window._selectedProfilePlayer = targetHero;
                    window.selectedPlayer = targetHero;
                    updateProfileEquipment(targetHero);
                }
            }
        }

        // 4. もしインベントリ画面を開いているなら、再描画関数を呼ぶ
        if (typeof renderInventory === 'function') {
            renderInventory();
        }

        console.log("✅ インベントリデータを同期しました:", newInventory);
    } else {
        console.warn("⚠️ 予期せぬインベントリデータ形式です:", data);
    }
});

function findTargetPlayerByPayload(payload) {
    if (!payload) return null;

    const candidatePools = [];
    if (typeof others !== 'undefined' && others && typeof others === 'object') {
        candidatePools.push(others);
    }
    if (typeof players !== 'undefined' && players && typeof players === 'object') {
        candidatePools.push(players);
    }
    if (window.others && typeof window.others === 'object') {
        candidatePools.push(window.others);
    }
    if (window.players && typeof window.players === 'object') {
        candidatePools.push(window.players);
    }

    for (const poolObj of candidatePools) {
        if (payload.playerId && poolObj[payload.playerId]) {
            return poolObj[payload.playerId];
        }
        const list = Array.isArray(poolObj) ? poolObj : Object.values(poolObj);
        const found = list.find(p => {
            if (!p || typeof p !== 'object') return false;
            if (payload.playerId && (p.id === payload.playerId || p.socketId === payload.playerId)) return true;
            if (payload.dbId && (p.dbId === payload.dbId || p.userId === payload.dbId)) return true;
            return false;
        });
        if (found) return found;
    }

    return null;
}

socket.on('other_player_equip_update', (payload) => {
    if (!payload) return;

    const selected = window._selectedProfilePlayer || window.selectedPlayer || null;
    const isSameAsSelected = (p) => {
        if (!p || typeof p !== 'object') return false;
        if (payload.playerId && (p.id === payload.playerId || p.socketId === payload.playerId)) return true;
        if (payload.dbId && (p.dbId === payload.dbId || p.userId === payload.dbId)) return true;
        return false;
    };

    let targetPlayer = (typeof findTargetPlayerByPayload === 'function')
        ? findTargetPlayerByPayload(payload)
        : null;

    // 別チャンネルで others 側にいない場合でも、現在プロフィール表示中の対象と一致すれば反映する
    if (!targetPlayer && isSameAsSelected(selected)) {
        targetPlayer = selected;
    }

    if (!targetPlayer) return;

    if (Array.isArray(payload.inventory)) {
        targetPlayer.inventory = payload.inventory;
    }
    if (Array.isArray(payload.equipment)) {
        targetPlayer.equipment = payload.equipment;
    }
    if (payload.channel !== undefined && payload.channel !== null) {
        targetPlayer.channel = payload.channel;
    }

    const profileWin = document.getElementById("profile-window");
    if (profileWin && window.getComputedStyle(profileWin).display !== "none" && typeof updateProfileEquipment === 'function') {
        const isViewingTarget = selected && (selected === targetPlayer || isSameAsSelected(selected));

        if (isViewingTarget) {
            window._selectedProfilePlayer = targetPlayer;
            window.selectedPlayer = targetPlayer;
            updateProfileEquipment(targetPlayer);
        }
    }
});

// ============================================================
// :::SOCKET_PLAYER_DIE_SOUND::: 💀 プレイヤー死亡時のサウンド演出
// ============================================================
/**
 * 役割：
 * - サーバー側での死亡イベント通知を受信
 * - クライアント側で死亡時の効果音（playDieSound）をトリガーする
 * - 視覚だけでなく聴覚を通じたフィードバックにより、ゲーム体験の整合性を保つ
 */
socket.on('player_die_sound', () => {
    if (typeof playDieSound === 'function') playDieSound();
});

// ============================================================
// :::SOCKET_PLAYER_JOINED_SOUND::: 🔔 入室時のサウンド演出制御
// ============================================================
/**
 * 役割：
 * - サーバーからの「他のプレイヤー入室」イベントを受信
 * - 演出関数(playInviteSound)を呼び出し、音によるフィードバックを提供
 * - 現在は二重再生防止等のためコメントアウト中ですが、将来のトリガーポイントとして保持
 */
socket.on('player_joined_sound', () => {
    // 指定された playInviteSound() を実行
    if (typeof playInviteSound === 'function') {
	    // socket.on('state',で鳴らしている
        //playInviteSound();
    } else {
        console.warn("playInviteSound が定義されていません。");
    }
});

let myDebugData = null;
let serverItemCount = 0; // アイテム数を入れる変数
// サーバーからのデバッグ専用データを受信
let serverDebugInfo = {};

// ============================================================
// :::SOCKET_TSUCHIDA_DEBUG* ::: 🛠️ サーバーデバッグ情報の同期
// ============================================================
/**
 * 役割：
 * - プレイヤー自身のデバッグ用状態(myDebugData)の抽出・保存
 * - サーバー上のアイテム総数(serverItemCount)の同期
 * - デバッグ情報全体(serverDebugInfo)の保持
 * - 開発中の異常検知や挙動確認のための重要な観測地点
 */
socket.on('tsuchida_debug', (data) => {
    if (data && data.players && socket.id) {
        myDebugData = data.players[socket.id];
    }
    // ここでアイテム数を受け取っています
    if (data && typeof data.itemCount !== 'undefined') {
        serverItemCount = data.itemCount;
    }
	serverDebugInfo = data;
});

// ============================================================
// :::SOCKET_ENEMY_HIT_SYNC::: ⚔️ 敵の被弾・撃破時のサウンド演出
// ============================================================
/**
 * 役割：
 * - 自身の攻撃が命中したかどうかのフィルタリング(attackerIdチェック)
 * - サーバーのデータとローカルの敵リスト(enemies)の突合
 * - 撃破(isDead)か被弾かによるサウンドの出し分け
 * - プレイヤーの攻撃成功を聴覚でフィードバックする
 */
socket.on('enemy_hit_sync', (data) => {
    // 自分の攻撃が当たった時だけ処理
    if (data.attackerId !== socket.id) return;

    // 🌟 【修正】id ではなく unique_id で敵を探す
    const target = enemies.find(e => e.unique_id === data.enemyId);
    
    if (!target) {
        console.log(`⚠️ 敵が見つかりません (ID: ${data.enemyId})`);
        return;
    }

    // 🌟 【重要】ここで状態も更新する（もし他の同期処理がない場合）
    if (data.isDead) {
        target.alive = false;     // 死亡状態にする
        target.isFading = true;   // フェードアウト開始
        target.deathFrame = 0;    // 死亡アニメーション開始
        
        if (typeof playEnemyDieSound === 'function') playEnemyDieSound(target);
    } else {
        // まだ生きている場合（被弾時）
        if (typeof playEnemyHitSound === 'function') playEnemyHitSound(target);
    }
});

// モーダルのDOM要素を取得
const deathModal = document.getElementById('death-modal');
const respawnBtn = document.getElementById('respawn-button');
const deathMsg = document.getElementById('death-message');

// サーバーから死亡通知が来たとき
socket.on('show_death_dialog', (data) => {
    if (deathMsg) deathMsg.innerText = data.message; // メッセージを反映
    if (deathModal) deathModal.style.display = 'flex'; // モーダルを表示
});

// 🌟 復活ボタンが存在する場合のみイベントを登録する（エラー防止）
if (respawnBtn) {
    respawnBtn.addEventListener('click', () => {
        // サーバーに復活リクエストを送る
        socket.emit('request_respawn');
        
        // モーダルを隠す
        if (deathModal) deathModal.style.display = 'none';
    });
}

// ============================================================
// :::SOCKET_ITEM_PICKUP_LOG::: 🎒 アイテム取得ログの受信と管理
// ============================================================
/**
 * 役割：
 * - 受信したアイテムデータから取得メッセージを構築（複数個対応）
 * - itemLogs リストへの正規化されたデータの格納
 * - 他のログイベント（EXP/GOLD）と足並みを揃えた生存期間(timer)設定
 * - 画面占有を防ぐためのログ件数(最大5件)のガード処理
 */
socket.on('item_pickup_log', (data) => {
    console.log("ログ受信成功:", data);

    // 1. メッセージを作成
    let logMsg = data.amount >= 2 
        ? `アイテムを得ました。(${data.itemName} ${data.amount}個)` 
        : `アイテムを得ました。(${data.itemName})`;

    if (typeof itemLogs !== 'undefined') {
        // 2. 🌟 exp_logと同じ形式（timer）でデータを追加します
        itemLogs.push({
            text: logMsg,
            timer: 500,        // 🌟 ここを time ではなく exp_log と同じ timer に合わせます
            color: '#ffeb3b'   // ゴールドの色
        });

        // 3. ログが溜まりすぎないように調整
        if (itemLogs.length > 5) {
            itemLogs.shift();
        }
        
        console.log("アイテムログを箱に入れました。現在の数:", itemLogs.length);
    }
});

// ============================================================
// :::SOCKET_CARD_PICKUP_LOG::: 🃏 カード取得専用ログの受信と管理
// ============================================================
socket.on('card_pickup_log', (data) => {
    console.log("カードログ受信成功:", data);

    // ランクに応じたカラーやテキストの装飾（お好みで調整できます）
    let rankColor = '#ffeb3b'; // デフォルト金色
    if (data.cardRank === 6) rankColor = '#ff00ff'; // 虹色っぽく
    else if (data.cardRank === 5) rankColor = '#38bdf8'; // ダイヤモンド（スカイブルー）
    else if (data.cardRank === 4) rankColor = '#e2e8f0'; // プラチナ

    let logMsg = `🃏 ${data.monsterName} [${data.rankName}] を入手！（累計: ${data.count}枚）`;

    if (typeof itemLogs !== 'undefined') {
        itemLogs.push({
            text: logMsg,
            timer: 600,            // 少し長めに表示させても映えます
            color: rankColor       // レア度に応じたカラー
        });

        // ログが溜まりすぎないように調整（最大5件）
        if (itemLogs.length > 5) {
            itemLogs.shift();
        }
        
        console.log("カードログを箱に入れました。現在の数:", itemLogs.length);
    }
});

// クライアント側：サーバーからの返事を受け取って表示を更新する
socket.on('account_info_response', (data) => {
    console.log("【受信成功】サーバーからデータが届いた:", data);

    // 1. 設定画面（UI用）の更新
    if (gameWindows.options) {
        gameWindows.options.wikiId = data.wikiId;
        gameWindows.options.isLinked = data.isLinked; 
        gameWindows.options.isOnline = data.isOnline; 
    }

    // 2. 自キャラ（hero）の状態を更新
    if (typeof hero !== 'undefined') {
        hero.isLinked = data.isLinked;
        hero.isOnline = data.isOnline;
        console.log("【確認】heroのステータスを更新しました:", hero.isLinked);
    }

    // 💡 3. 【修正版】ループを使わず、直接IDを指定して同期する
    // players がオブジェクト `{ "socketID": { ... } }` であるなら、これで一発です
    if (typeof players !== 'undefined' && hero && hero.id) {
        if (players[hero.id]) {
            players[hero.id].isLinked = data.isLinked;
            players[hero.id].isOnline = data.isOnline;
        } else {
            console.warn("⚠️ プレイヤーリストに自分のIDが見つかりませんでした:", hero.id);
        }
    }
});

// ============================================================
// 🌀 ポータルVFX & ✨ 発生源をほんの少し上に微調整したパーティクル管理
// ============================================================

// --- 1. 画像素材の準備 ---
const portalImg = new Image();
portalImg.src = '//imglive.net/portal_assets/Flare_Open_BOX_Blue.png';

const starSheetImg = new Image();
starSheetImg.src = '//imglive.net/portal_assets/Star_Sheet_Blue.png'; // 2x2スプライトシート[cite: 1]

const sparkImg = new Image();
sparkImg.src = '//imglive.net/portal_assets/Spark_Blue.png'; // 丸い光の粒

let portalAnimationTime = 0;
let portalParticles = []; // パーティクルを管理する配列

/**
 * ✨ 発生源の位置をほんの、ほんの少し上に微調整した生成関数
 */
function createPortalParticle(x, y, portalWidth, portalHeight) {
    // 左右どちら側に偏っているか (-1:左端 〜 1:右端)
    const side = (Math.random() - 0.5) * 2; 

    // 🌟 微調整：0.15 からほんの少し上げて「0.12」に設定
    const spawnY = y + (portalHeight * 0.09); 
    const startX = x + side * (portalWidth * 0.2 * Math.random());
    const startY = spawnY - Math.random() * 10;

    // 50%の確率で「星(star)」か「丸い粒(spark)」かを決定
    const particleType = Math.random() < 0.5 ? 'star' : 'spark';

    // サイズを大きくばらつかせる計算（Math.powで小さな粒が多く、時々大きな星が混ざる）
    const rand = Math.pow(Math.random(), 3); 
    const variedSize = 10 + rand * 20; // 10px 〜 30px

    portalParticles.push({
        type: particleType, 
        baseX: x, 
        baseY: spawnY, 
        x: startX,
        y: startY,
        side: side, 
        
        // 星の場合に使うスプライトのランダム選択 (0〜3)[cite: 1]
        frameX: Math.floor(Math.random() * 2), 
        frameY: Math.floor(Math.random() * 2), 
        
        // --- ゆっくり優雅なスピード設定 ---
        speedY: 0.8 + Math.random() * 1.2, 
        spreadFactor: 0.25 + Math.random() * 0.1, 
        
        // --- サイズと寿命 ---
        size: variedSize, 
        life: 1.0, 
        // 🌟 寿命の減衰スピードを少し速く（数値を大きく）して、消えるのを早めました
        decay: (0.012 + Math.random() * 0.012) / (variedSize / 15)
    });
}

/**
 * ポータル本体と、星＆Sparkのパーティクルをまとめて更新・描画する統合関数（安全ガード強化版）
 */
function updateAndDrawPortalVFX(ctx, x, y) {
    // 🛡️【安全ガード】portalImg が未ロード、または読み込み失敗（broken）状態なら描画をスキップ
    if (!portalImg || !portalImg.complete || portalImg.naturalWidth === 0) {
        return;
    }

    portalAnimationTime += 0.04;

    // --- 1. ポータル本体（Flare_Open_BOX_Blue.png）の描画 ---
    const alpha = 0.75 + Math.sin(portalAnimationTime * 2) * 0.25; 
    const scale = 1 + Math.sin(portalAnimationTime * 1.5) * 0.02; 
    const baseWidth = 170; // ご希望のサイズ
    const baseHeight = (portalImg.height / portalImg.width) * baseWidth;
    const drawWidth = baseWidth * scale;
    const drawHeight = baseHeight * scale;

    ctx.save();
    
    // 座標の中心をポータルの位置に固定（上下移動なし）
    ctx.translate(x, y);

    // 🌟 1. 背面の光の広がり（グロー効果）
    ctx.save();
    ctx.globalAlpha = alpha * 0.35;
    ctx.globalCompositeOperation = 'lighter';
    const glowScale = 1.15;
    ctx.drawImage(
        portalImg,
        - (drawWidth * glowScale) / 2,
        - (drawHeight * glowScale) / 2,
        drawWidth * glowScale,
        drawHeight * glowScale
    );
    ctx.restore();

    // 🌟 2. メインのポータル本体
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(
        portalImg,
        -drawWidth / 2,
        -drawHeight / 2,
        drawWidth,
        drawHeight
    );
    ctx.restore();

    ctx.restore(); // ポータルの座標復元

    // --- ✨ 2. 星 ＆ Spark のパーティクルシステム ---
    // パーティクル用画像が正常な場合のみパーティクル処理を実行
    const isStarSheetValid = starSheetImg && starSheetImg.complete && starSheetImg.naturalWidth > 0;
    const isSparkValid = sparkImg && sparkImg.complete && sparkImg.naturalWidth > 0;

    if (!isStarSheetValid || !isSparkValid) return;

    // 生成頻度（40%の確率で生成）
    if (Math.random() < 0.40) {
        createPortalParticle(x, y, drawWidth, drawHeight); 
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const spriteW = starSheetImg.width / 2;
    const spriteH = starSheetImg.height / 2;

    // --- ✨ パーティクルの更新と描画 ---
    for (let i = portalParticles.length - 1; i >= 0; i--) {
        const p = portalParticles[i];

        p.life -= p.decay;
        if (p.life <= 0) {
            portalParticles.splice(i, 1);
            continue;
        }

        // --- 🌟 ハの字の角度に沿った移動計算（ゆっくり上昇） ---
        p.y -= p.speedY; 
        
        // 基準位置から上へ進んだ距離を計算
        const riseDistance = p.baseY - p.y; 

        // 上昇するにつれて、ポータルのハの字の角度に沿って外側へ広がる
        p.x = (p.baseX + p.side * (drawWidth * 0.1)) + (p.side * riseDistance * p.spreadFactor);

        // --- 🌟 描画 ---
        ctx.globalAlpha = p.life * (0.6 + (p.size < 20 ? 0.2 : 0)); 
        const currentDrawSize = p.size * (0.6 + p.life * 0.4); 

        // 🌟 種類（星か丸い粒か）によって描画方法を切り替え
        if (p.type === 'star') {
            // 星の描画（スプライトシートから切り出し）
            ctx.drawImage(
                starSheetImg,
                p.frameX * spriteW, p.frameY * spriteH,
                spriteW, spriteH,
                p.x - currentDrawSize / 2, p.y - currentDrawSize / 2,
                currentDrawSize, currentDrawSize
            );
        } else {
            // Sparkの描画（丸い光の粒をそのまま描画）
            ctx.drawImage(
                sparkImg,
                p.x - currentDrawSize / 2, p.y - currentDrawSize / 2,
                currentDrawSize, currentDrawSize
            );
        }
    }

    ctx.restore();
}

// ============================================================
// 🎨 [SECTION 7: RENDER] 描画エンジン
// 役割: Canvasへの描画処理とメインループ(60FPS)
// ============================================================
// ============================================================
// :::DRAW_GAME::: 🎨 ゲーム描画の総司令塔（レンダリングループ）
// ============================================================
/**
 * 役割：
 * - 描画パイプラインの管理：毎フレームの更新から描画までを統括
 * - 階層構造の維持：背景、キャラクター、UI、通知、デバッグ情報の順に重ねて描画
 * - 状態の更新：タイマー、経験値演出、UI状態の同期
 * - デバッグ支援：開発モード時の当たり判定可視化処理
 */
function drawGame(hero, others, enemies, items, platforms, ladders, damageTexts, frame) {
    // 1. データの事前更新（タイマー・経験値演出など）
    updateTimers();
    updateUIState(hero);
    updateExpAnimation(hero); // 🌟 経験値の数値を滑らかにする計算を分離
    
    // 2. 画面のリセット
    ctx.clearRect(0, 0, VIEW_CONFIG.SCREEN_WIDTH, VIEW_CONFIG.SCREEN_HEIGHT);

    // 3. 背景・マップの描画
    drawMap(platforms, ladders);
	
	// ==========================================
    // 🌟 【ここに追加！】マップ上の特定位置にポータルを描画する
    // ==========================================
    //drawPortalOnScreen(ctx, 680, 530);
	// ==========================================
    // 🌟 【ここに配置！】ポータル ＆ 星のシュワシュワエフェクト
    // ==========================================
    updateAndDrawPortalVFX(ctx, 680, 531);
	
	// 🌟 【追加】ここで無人露店の看板を描画する！
    if (typeof renderOfflineVendingSigns === 'function' && typeof ctx !== 'undefined') {
        renderOfflineVendingSigns(ctx, frame);
    }

    // 4. 動体（エンティティ）の描画
    drawEntities(hero, others, enemies, items, frame);

    // 5. エフェクトの描画
    drawEffects(damageTexts, hero, others);

    // 6. 各種UIボタンの描画（🌟 ウィンドウの背後に隠れるように、ここで先に描画します！）
    drawCanvasLeftEdgeEventButton(ctx);
    drawCanvasLibraryButton(ctx);
    //drawCanvasWriteBookButton(ctx);
    drawCanvasGalleryButton(ctx);
	
	// 🌟 【HP・経験値バーの高さ（例: 24px）と外枠を完全統一してすぐ右に配置】
    // ※「バーの右端のX座標」「バーのY座標」「バーの高さ」を合わせて指定します
    // 🌟 【時計をウィンドウの背後に配置】
    // ウィンドウ（drawUIOverlayやdrawProfileWindow）よりも前に描画することで、ウィンドウが上に覆いかぶさります
    drawBarMatchedAnalogClock(ctx, 310, 20, 72);

    // 7. UI（ウィンドウ等を含む最前面レイヤー）の描画（🌟 ボタンの「あと」に描画するため、ウィンドウが上に覆いかぶさります）
    drawUIOverlay(hero);
    
    drawActiveItemHUD(hero);
    
    // 7. 特殊UI表示（チャンネル表示・マウス追従アイテム）
    //drawChannelHUD(hero);
    
    // 🌟 tCtx が存在する場合だけ安全に実行する
    if (typeof tCtx !== 'undefined' && tCtx !== null) {
        drawProfileWindow(tCtx);
    }
    
    drawHeldItem();
	
	// 🌟 装備ウィンドウや他UIより手前に掴みホバー中の半透明アイコンを描画
    if (!window.isDisconnected && typeof window._grabbedEquipHover !== 'undefined' && window._grabbedEquipHover && window._grabbedEquipHover.data) {
        const grabbedEquip = window._grabbedEquipHover.data;
        const mX = (typeof window.mouseX !== 'undefined') ? window.mouseX : (typeof mouseX !== 'undefined' ? mouseX : -1);
        const mY = (typeof window.mouseY !== 'undefined') ? window.mouseY : (typeof mouseY !== 'undefined' ? mouseY : -1);

        if (mX >= 0 && mY >= 0) {
            const candidates = [
                grabbedEquip.image_name,
                grabbedEquip.image,
                grabbedEquip.type,
                grabbedEquip.item_id,
                grabbedEquip.name
            ].filter(Boolean);

            let ghostImg = null;
            if (typeof itemImages !== 'undefined') {
                for (const key of candidates) {
                    if (itemImages[key]) {
                        ghostImg = itemImages[key];
                        break;
                    }
                }
            }
            if (!ghostImg && typeof sprites !== 'undefined' && sprites.items) {
                for (const key of candidates) {
                    const sp = sprites.items[key];
                    if (sp) {
                        ghostImg = Array.isArray(sp) ? sp[0] : sp;
                        break;
                    }
                }
            }

            if (ghostImg && ghostImg.complete && ghostImg.naturalWidth > 0) {
                const ghostSize = 36;
                ctx.save();
                ctx.globalAlpha = 0.55;

                const numId = Number(grabbedEquip.item_id || grabbedEquip.itemId || grabbedEquip.id || 0);
                const isAvatar = Boolean(
                    grabbedEquip.isCircleIcon ||
                    grabbedEquip.iconUrl ||
                    grabbedEquip.icon_url ||
                    (numId >= 50000 && numId < 60000) ||
                    String(grabbedEquip.type || '').toLowerCase().startsWith('avatar_')
                );

                if (isAvatar) {
                    const radius = ghostSize / 2;
                    ctx.beginPath();
                    ctx.arc(mX, mY, radius, 0, Math.PI * 2);
                    ctx.clip();

                    const natW = ghostImg.naturalWidth || ghostSize;
                    const natH = ghostImg.naturalHeight || ghostSize;
                    const cropScale = Number(grabbedEquip.cropScale ?? 1.2);
                    const cropX = Number(grabbedEquip.cropX ?? 0.5);
                    const cropY = Number(grabbedEquip.cropY ?? 0.25);

                    const drawW = ghostSize * cropScale;
                    const drawH = ghostSize * cropScale * (natH / natW);
                    ctx.drawImage(ghostImg, mX - drawW * cropX, mY - drawH * cropY, drawW, drawH);
                } else {
                    ctx.drawImage(ghostImg, mX - ghostSize / 2, mY - ghostSize / 2, ghostSize, ghostSize);
                }

                ctx.restore();
            }
        }
    }
    
    // 🌟 ここに追加！一番手前に通知を出す
    if (typeof drawNotificationArea === 'function') {
        drawNotificationArea(ctx, VIEW_CONFIG.SCREEN_WIDTH, VIEW_CONFIG.SCREEN_HEIGHT);
    }
	
	if (typeof drawNotifications === 'function' && typeof ctx !== 'undefined') {
        drawNotifications(ctx);
    }
    
    // ==========================================
    // 🌟 【ここに追加！】トレード中のツールチップ描画
    // ==========================================
    if (typeof renderTradeTooltips === 'function') {
        renderTradeTooltips(ctx, hero);
    }
    
    // ==========================================
    // 🛠️ デバッグ表示（DEBUG_MODE が true の時のみ実行）
    // ==========================================
    if (DEBUG_MODE) {
        drawDebugLayer(hero, enemies, items, platforms);
        // 🌟 追記：他プレイヤーの判定枠をメインCanvasに描く
        if (typeof others !== 'undefined') {
            // ctx は drawGame 内で使っているメインの Context を使用してください
            for (let id in others) {
                const p = others[id];
                
                ctx.strokeStyle = "red";
                ctx.lineWidth = 2;
                // キャラクターの座標(p.x, p.y)を中心に100pxの枠
                ctx.strokeRect(p.x - 30, p.y - 50, 100, 100);
                
                // 座標点（黄色いドット）
                ctx.fillStyle = "yellow";
                ctx.beginPath();
                ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
	
	// ==========================================
        // 🌟 無人露店のクリック判定エリア（赤枠）の可視化
        // ==========================================
		/*
        if (typeof activeOfflineShops !== 'undefined' && activeOfflineShops.length > 0) {
            ctx.save();
            for (let shop of activeOfflineShops) {
                // 🌟 クリック判定と同じ数値を指定
                const boxWidth = 140;
                const boxHeight = 110;
                const boxX = (shop.x || 0) - (boxWidth / 2);
                const boxY = (shop.y || 0) - 85;

                // 半透明の赤で塗りつぶし
                ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
                ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

                // 赤い枠線
                ctx.strokeStyle = 'red';
                ctx.lineWidth = 2;
                ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);
            }
            ctx.restore();
        }
		*/
    
    // 🌟 接続切れ時の描画（アニメーション付き ＆ 再接続ボタン追加版）
    if (window.isDisconnected) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0); // 座標リセット
        
        // 画面全体を覆う背景
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(0, 0, canvas.width, canvas.height); 
        
        const pulse = 0.5 + 0.4 * Math.abs(Math.sin(Date.now() / 500));
        ctx.globalAlpha = pulse;
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        // 1. メインテキスト（黒の影）
        ctx.fillStyle = "#000000";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 40px 'Segoe UI', sans-serif";
        ctx.fillText("接続が切れました", centerX + 2, centerY + 2);
        
        // 2. メインテキスト（白）
        ctx.fillStyle = "#ffffff";
        ctx.fillText("接続が切れました", centerX, centerY);
        
        // 3. サブテキスト（再接続を促す文言）
        ctx.font = "20px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#000000";
        ctx.fillText("下のボタンを押して再接続を試みるか、リロードしてください", centerX + 2, centerY + 52);
        ctx.fillStyle = "#ffffff";
        ctx.fillText("下のボタンを押して再接続を試みるか、リロードしてください", centerX, centerY + 50);
        
        // 🌟 4. 【追加】再接続ボタンの描画
        ctx.globalAlpha = 1.0; // ボタンは明滅させない
        const btnWidth = 200;
        const btnHeight = 50;
        const btnX = centerX - (btnWidth / 2);
        const btnY = centerY + 90;

        // ボタンの背景（青色）
        ctx.fillStyle = "#2563eb";
        ctx.fillRect(btnX, btnY, btnWidth, btnHeight);
        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnWidth, btnHeight);

        // ボタンの文字
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px 'Segoe UI', sans-serif";
        ctx.fillText("🔄 再接続する", centerX, btnY + (btnHeight / 2));

        ctx.restore();
    }
	
	// プロフィールウィンドウが閉じられたときはツールチップも消す
const profileWin = document.getElementById("profile-window");
if (profileWin && profileWin.style.display === "none") {
    activeHoverEquipment = null;
}

// 🌟 マウスが乗っている装備品があれば、ご提示いただいたリッチなツールチップを描画する！
if (activeHoverEquipment && typeof drawItemTooltip === 'function') {
    // 引数: (描画するキャンバスのctx, アイテムデータ, マウスX座標, マウスY座標, 自分のヒーロー情報)
    drawItemTooltip(tCtx, activeHoverEquipment, mouseX, mouseY, window.hero);
}

// 🌟 【ツールチップ描画】バッグと装備の両方に対応
    if (typeof tCtx !== 'undefined') {
        // バッグ用(hoveringSlot) または 装備用(hoveredEquipItem) のどちらかを取得
        const activeItem = (typeof hoveringSlot !== 'undefined' && hoveringSlot) || 
                           (typeof hoveredEquipItem !== 'undefined' && hoveredEquipItem);
		
		// 🌟 デバッグ用：何が判定されているかコンソールに出してみる
        if (typeof hoveredEquipItem !== 'undefined') {
			// 停止 2026-9-5
            //console.log("hoveredEquipItem:", hoveredEquipItem);
        }

        if (activeItem && typeof drawItemTooltip === 'function') {
            // 🌟 window.mouseX を優先して取得するように変更
            const mX = (window.mouseX !== undefined) ? window.mouseX : mouseX;
            const mY = (window.mouseY !== undefined) ? window.mouseY : mouseY;
            
            drawItemTooltip(tCtx, activeItem, mX, mY, hero);
        }
    }
    // --- [描画処理：ここまで] ---
}

canvas.addEventListener('click', (event) => {
    // 💡 接続が切れている状態のときだけ判定
    if (window.isDisconnected) {
        const rect = canvas.getBoundingClientRect();
        const clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
        const clickY = (event.clientY - rect.top) * (canvas.height / rect.height);

        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const btnWidth = 200;
        const btnHeight = 50;
        const btnX = centerX - (btnWidth / 2);
        const btnY = centerY + 90;

        // 「再接続する」ボタンの範囲内がクリックされたか判定
        if (clickX >= btnX && clickX <= btnX + btnWidth && clickY >= btnY && clickY <= btnY + btnHeight) {
            console.log("🔄 再接続ボタンが押されました。ページをリロードして安全に復帰します...");
            
            // ローディングカバーを表示状態に戻してからリロード（自然な見た目にするため）
            const loadingCover = document.getElementById('loading-cover');
            if (loadingCover) loadingCover.style.display = 'flex';

            // 💾 トークンは localStorage に残っているため、リロードしても自動ログインがそのまま走ります！
            location.reload();
        }
    }
});

// ============================================================
// :::DRAW_ACTIVE_ITEM_HUD::: 🧪 複数使用中アイテムの並び描画（特定アイテム限定版）
// ============================================================
function drawActiveItemHUD(hero) {
    if (typeof hero === 'undefined' || !hero) return;

    const activeItems = hero.activeItems || (hero.activeItem ? [hero.activeItem] : []);
    if (activeItems.length === 0) return;

    ctx.save();

    const iconSize = 32;       // アイコンのサイズ
    const spacing = 6;         // アイコン同士の間隔
    const rightMargin = 20;    // 画面右端からのマージン
    const topY = 20;           // 描画するY座標

    // 🌟 【特定アイテム限定のホワイトリスト】
    // ここに登録されているアイテム名（item.name）だけがHUDに描画されます
    const allowedActiveItems = [
        'speed',
        'clear'
    ];

    // 1. 描画対象のアイテムだけにフィルターをかける（存在しないものや許可されていないものを除外）
    const filteredItems = activeItems.filter(item => {
        const itemKey = item.name;
        if (!itemKey) return false;
        // ホワイトリストに含まれているかチェック
        return allowedActiveItems.includes(itemKey);
    });

    // 2. 🌟 新しく使ったものが右側（末尾）に来るように重複を排除しつつ順序を維持する
    const validItems = [];
    for (let i = filteredItems.length - 1; i >= 0; i--) {
        const item = filteredItems[i];
        // すでに配列に同じ名前のアイテムがなければ追加
        if (!validItems.some(existing => existing.name === item.name)) {
            validItems.unshift(item); // 前に追加していくことで元の時系列順を復元
        }
    }

    // 💡 画面上のクリック判定（右クリック削除）や他の場所から参照できるように、
    // heroオブジェクト等に現在の表示用リストを一時保存しておきます
    hero._renderActiveItems = validItems;

    if (validItems.length === 0) {
        ctx.restore();
        return;
    }

    // フィルター＆重複排除済みの有効なアイテム数をもとに右端から並べる
    validItems.forEach((item, index) => {
        const itemKey = item.name;

        if (typeof sprites !== 'undefined' && sprites.items && sprites.items[itemKey]) {
            const iconImg = sprites.items[itemKey];

            if (iconImg.complete && iconImg.naturalWidth > 0) {
                const iconX = VIEW_CONFIG.SCREEN_WIDTH - rightMargin - ((validItems.length - index) * (iconSize + spacing));
                const iconY = topY;

                // アイコンの背景・枠組み
                ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
                ctx.fillRect(iconX, iconY, iconSize, iconSize);
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 1;
                ctx.strokeRect(iconX, iconY, iconSize, iconSize);

                // アイコン画像の描画
                ctx.drawImage(iconImg, iconX, iconY, iconSize, iconSize);
            }
        }
    });

    ctx.restore();
}

// サーバーから「使用中のアイテムが更新されたよ」という通知を受け取る
socket.on('active_items_update', (items) => {
    if (typeof hero !== 'undefined' && hero) {
        hero.activeItems = items;
    }
});

// ============================================================
// :::DRAW_CHANNEL_HUD::: 📡 チャンネル表示（HUD）の描画（グロー装飾版）
// ============================================================
/**
 * 役割：
 * - 現在のプレイヤー所属チャンネル(hero.channel)の取得と表示
 * - フォントスタイル（bold 16px）および右寄せ配置の管理
 * - 黒い縁取りによる高い視認性の確保
 * - 💛 ぼかし（シャドウ）を使ったグロー（発光）演出の追加
 */
function drawChannelHUD(hero) {
    // heroが存在しない場合や、channelが設定されていない場合は「1」として表示する
    if (typeof hero !== 'undefined') {
        const channelNum = hero.channel || 1;

        ctx.save();
        
        const x = VIEW_CONFIG.SCREEN_WIDTH - 20;
        const y = 35;
        const text = `CH.${channelNum}`;

        // フォント設定
        ctx.font = "bold 16px 'Arial', sans-serif";
        ctx.textAlign = "right"; 

        // 🌟 【グロー（発光）設定】
        // 発光させたい色（黄色やオレンジなど）をシャドウカラーに指定します
        ctx.shadowColor = "#fbbf24"; 
        ctx.shadowBlur = 8;          // 光の広がり具合（数字が大きいほどぼやけます）

        // 🖤 黒い縁取り（視認性の確保）
        ctx.strokeStyle = "black";
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.strokeText(text, x, y);

        // 💛 メインの文字色（金色のグラデーション風 ＋ 発光）
        ctx.fillStyle = "#fbbf24"; 
        ctx.fillText(text, x, y);

        ctx.restore();
    }
}

// ============================================================
// :::DRAW_HELD_ITEM::: 🖐️ マウス追従アイテム（ドラッグ中）の描画
// ============================================================
/**
- 役割：
- - ドラッグ操作中（isDiscardingがfalse）かつアイテムが選択されているかを判定
- - マウス座標(mouseX, mouseY)を基準にしたアイテム画像のレンダリング
- - 半透明処理(globalAlpha = 0.6)による「掴んでいる感」の演出
- - 描画コンテキストの保存・復元による環境汚染の防止
 */
function drawHeldItem() {
    if (window.isHoveringInventoryCanvas) return;

    /*
    const isBagHidden = Boolean(
        (typeof gameWindows !== 'undefined' && gameWindows && gameWindows.inventory && gameWindows.inventory.isHidden) ||
        window.isInventoryCanvasHidden
    );
    if (isBagHidden) return;
    */

    // 捨てる動作中でなく、有効なスロットが選択されている場合
    if (!isDiscarding && typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1) {
        const sourceList = (window.hero && Array.isArray(window.hero.inventory))
            ? window.hero.inventory
            : ((typeof inventoryVisualBuffer !== 'undefined') ? inventoryVisualBuffer : null);

        if (sourceList && sourceList[selectedSlotIndex]) {
            const item = sourceList[selectedSlotIndex];
            if (!item || !item.type) return;

            const catalogId = item.item_id || item.itemId || item.id;
            const catalogEntry =
                (catalogId && typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) ||
                (item.type && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[item.type]) ||
                null;

            const numericId = Number(catalogId || catalogEntry?.item_id || 0);
            const keyName = String(item.type || item.name || catalogEntry?.name || '');

            const isCircleAvatar = Boolean(
                item.isCircleIcon ||
                catalogEntry?.isCircleIcon ||
                item.iconUrl ||
                item.icon_url ||
                catalogEntry?.iconUrl ||
                catalogEntry?.icon_url ||
                (numericId >= 50000 && numericId < 60000) ||
                keyName.startsWith('avatar_')
            );

            let itemImg = null;
            if (isCircleAvatar) {
                const rawUrl =
                    item.iconUrl ||
                    item.icon_url ||
                    catalogEntry?.iconUrl ||
                    catalogEntry?.icon_url ||
                    null;

                if (rawUrl) {
                    let resolvedSrc = String(rawUrl);
                    if (typeof IMAGE_DOMAIN !== 'undefined' && IMAGE_DOMAIN !== "") {
                        if (resolvedSrc.startsWith('/') && IMAGE_DOMAIN.endsWith('/')) {
                            resolvedSrc = resolvedSrc.substring(1);
                        }
                        if (!resolvedSrc.startsWith('http://') && !resolvedSrc.startsWith('https://')) {
                            resolvedSrc = IMAGE_DOMAIN + resolvedSrc;
                        }
                    } else if (!resolvedSrc.startsWith('/') && !resolvedSrc.startsWith('http://') && !resolvedSrc.startsWith('https://')) {
                        resolvedSrc = '/' + resolvedSrc;
                    }

                    if (!window.itemImageCache) window.itemImageCache = {};
                    if (!window.itemImageCache[resolvedSrc]) {
                        const img = new Image();
                        img.crossOrigin = "anonymous";
                        img.src = resolvedSrc;
                        window.itemImageCache[resolvedSrc] = img;
                    }
                    itemImg = window.itemImageCache[resolvedSrc];
                }
            }

            if (!itemImg && item.image) {
                itemImg = item.image;
            } else if (!itemImg && typeof itemImages !== 'undefined' && itemImages[item.type]) {
                itemImg = itemImages[item.type];
            } else if (!itemImg && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[item.type]) {
                const config = ITEM_CONFIG[item.type];
                itemImg = config.isAnimated ? (config.images ? config.images[0] : null) : config.image;
            }

            const isImgReady = Boolean(
                itemImg &&
                (typeof itemImg.complete === 'undefined' || itemImg.complete) &&
                (typeof itemImg.naturalWidth === 'undefined' || itemImg.naturalWidth > 0)
            );

            if (isImgReady) {
                const drawSize = 30; // スロット内アイコン（slotSize=40, m=5 → 30x30）と一致
                const drawX = mouseX - drawSize / 2;
                const drawY = mouseY - drawSize / 2;

                ctx.save();
                ctx.globalAlpha = 0.6; // 掴んでいる感を出すための半透明

                if (isCircleAvatar) {
                    const cropX = Number(item.cropX ?? item.crop_x ?? catalogEntry?.cropX ?? catalogEntry?.crop_x ?? 0.5);
                    const cropY = Number(item.cropY ?? item.crop_y ?? catalogEntry?.cropY ?? catalogEntry?.crop_y ?? 0.25);
                    const cropScale = Number(item.cropScale ?? item.crop_scale ?? catalogEntry?.cropScale ?? catalogEntry?.crop_scale ?? 1.5);

                    const radius = drawSize / 2;
                    const cx = drawX + radius;
                    const cy = drawY + radius;

                    ctx.beginPath();
                    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                    ctx.closePath();
                    ctx.clip();

                    const natW = itemImg.naturalWidth || drawSize;
                    const natH = itemImg.naturalHeight || drawSize;
                    const imgDrawW = drawSize * cropScale;
                    const imgDrawH = drawSize * cropScale * (natH / natW);
                    const imgDrawX = cx - imgDrawW * cropX;
                    const imgDrawY = cy - imgDrawH * cropY;

                    ctx.drawImage(itemImg, imgDrawX, imgDrawY, imgDrawW, imgDrawH);
                } else {
                    // マウス座標を中心に描画
                    ctx.drawImage(itemImg, drawX, drawY, drawSize, drawSize);
                }

                ctx.restore();
            }
        }
    }
}

// ============================================================
// :::DRAW_DEBUG_LAYER::: 🛠️ 開発者用・当たり判定の可視化レイヤー
// ============================================================
/**
 * 役割：
 * - プレイヤー/敵/アイテムの当たり判定（矩形）を色分け表示
 * - サーバー側との地面判定（ライン）の可視化
 * - 攻撃判定エリアのリアルタイム追従描画
 * - 露店（vending_rect）の有効範囲をマゼンタで強調表示
 * - 開発中の異常検知を容易にし、物理挙動のデバッグ効率を最大化する
 */
function drawDebugLayer(hero, enemies, items, platforms) {
    ctx.save();

    // --- A. プレイヤーの判定（緑色） ---
    ctx.strokeStyle = "lime";
    ctx.lineWidth = 2;
    const visualCenterX = hero.x + 20; 
    const visualWidth = 20; 
    
    ctx.strokeRect(
        visualCenterX - visualWidth, 
        hero.y + 58, 
        visualWidth * 2, 
        4
    );

    // --- B. 足場の判定（赤色） ---
    platforms.forEach(p => {
        ctx.strokeStyle = "red";
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.w, 8);
        
        ctx.fillStyle = "rgba(255, 0, 0, 0.15)";
        const margin = 50; 
        ctx.fillRect(p.x - margin, p.y, p.w + (margin * 2), 20);
        
        ctx.strokeStyle = "rgba(255, 0, 0, 0.5)";
        ctx.strokeRect(p.x - margin, p.y, p.w + (margin * 2), 20);
    });

    // --- C. アイテムの判定（青色） ---
    if (items && items.length > 0) {
        items.forEach(it => {
            const itemSize = 32; 
            ctx.strokeStyle = "cyan";
            ctx.lineWidth = 1;
            ctx.strokeRect(it.x, it.y, itemSize, itemSize);

            ctx.fillStyle = "blue";
            ctx.beginPath();
            ctx.arc(it.x + itemSize/2, it.y + itemSize/2, 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.strokeStyle = "blue";
            ctx.moveTo(it.x, it.y + itemSize);
            ctx.lineTo(it.x + itemSize, it.y + itemSize);
            ctx.stroke();
            
            if (it.vy !== 0) {
                ctx.fillStyle = "white";
                ctx.font = "10px Arial";
                ctx.fillText(`vy: ${it.vy.toFixed(1)}`, it.x, it.y - 5);
            }
        });
    }
    
    // --- D. 敵の判定（赤色） ---
    if (enemies) {
        Object.values(enemies).forEach(en => {
            const debugVisualY = en.y + (en.jumpY || 0);
            ctx.strokeStyle = "red";
            ctx.lineWidth = 1;
            ctx.strokeRect(en.x, debugVisualY, en.w || 40, en.h || 40);
            
            ctx.fillStyle = "red";
            ctx.font = "10px Arial";
            ctx.fillText(`HP: ${en.hp}`, en.x, debugVisualY - 5);
        });
    }
    
    // --- E. 地面判定ラインの可視化 ---
    const serverGroundY = 565; 
    ctx.strokeStyle = "yellow";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]); 
    ctx.beginPath();
    ctx.moveTo(0, serverGroundY);
    ctx.lineTo(VIEW_CONFIG.SCREEN_WIDTH, serverGroundY);
    ctx.stroke();
    
    ctx.fillStyle = "yellow";
    ctx.font = "bold 12px Arial";
    ctx.fillText(`サーバーの地面判定: ${serverGroundY}px`, 10, serverGroundY - 5);

    // --- F. 攻撃判定の可視化（オレンジ色） ---
    if (hero.isAttacking > 0) {
        ctx.save();
        ctx.strokeStyle = "orange";
        ctx.lineWidth = 3;
        ctx.fillStyle = "rgba(255, 165, 0, 0.3)";

        const atkWidth = 80;
        const atkHeight = 100; 
        const offsetX = (hero.dir === 1) ? 60 : -(atkWidth + 20);
        const atkX = hero.x + offsetX;

        let atkY;
        const groundThreshold = 450; 
        if (hero.y >= groundThreshold) {
            atkY = hero.y - 85; 
        } else {
            atkY = hero.y - 50;
        }

        ctx.strokeRect(atkX, atkY, atkWidth, atkHeight);
        ctx.fillRect(atkX, atkY, atkWidth, atkHeight);

        ctx.fillStyle = "white";
        ctx.font = "bold 12px Arial";
        ctx.fillText(`Attack: ${hero.isAttacking}`, atkX, atkY - 5);
        ctx.restore();
    }
	
	// --- G. 他プレイヤーの露店判定の可視化（マゼンタ色） ---
    // others は drawGame から渡される他プレイヤーのリストを想定
    if (typeof others !== 'undefined') {
        Object.values(others).forEach(p => {
            if (p.is_vending && p.vending_rect) {
                const r = p.vending_rect;
                
                // 判定エリアを枠線で表示
                ctx.strokeStyle = "magenta";
                ctx.lineWidth = 2;
                ctx.setLineDash([]); // 点線を解除
                ctx.strokeRect(r.x, r.y, r.w, r.h);

                // 塗りつぶし（半透明）
                ctx.fillStyle = "rgba(255, 0, 255, 0.2)";
                ctx.fillRect(r.x, r.y, r.w, r.h);

                // 座標情報のテキスト
                ctx.fillStyle = "magenta";
                ctx.font = "bold 10px Arial";
                ctx.fillText(`Shop: ${p.vending_title || 'No Title'}`, r.x, r.y - 15);
                ctx.fillText(`Rect: ${Math.round(r.x)},${Math.round(r.y)}`, r.x, r.y - 5);
            }
        });
    }

    ctx.restore();
}

// ============================================================
// :::DRAW_ENTITIES::: 🏃 動体（エンティティ）の一括レンダリング（鉄壁モード・欠損ガード版）
// ============================================================
function drawEntities(hero, others, enemies, items, frame) {

    // デバッグ：配列の中に何体いるか確認
    if (frame % 180 === 0) {
        const activeEnemies = enemies.filter(e => e.alive);
		// 停止 2026-9-24
        //console.log(`現在の敵の総数: ${enemies.length}, 生きている敵の数: ${activeEnemies.length}`);
    }
    
    // -------------------------------------------------------
    // 1. 敵（モンスター）を描画
    // -------------------------------------------------------
    drawEnemies(enemies, hero, frame);

    // -------------------------------------------------------
    // 2. 他のプレイヤーを描画
    // -------------------------------------------------------
    for (let id in others) {
        const p = others[id];
        
        if (p && id !== socket.id && p.channel === hero.channel) {
            
            // 🛡️ 【超重要防衛ガード】描画・看板評価の直前で mode や monsterType の欠損を強制死守！
            if (p.is_vending) {
                if (!p.mode) p.mode = p.vending_mode || 'monster';
                if (!p.vending_mode) p.vending_mode = p.mode || 'monster';
                if (!p.monsterType) p.monsterType = p.monster_type || 'Monster5';
                if (!p.monster_type) p.monster_type = p.monsterType || 'Monster5';
            }

            drawPlayerObj(p, false, id);

            // 🏪 他人の露店看板を表示（開店中の場合のみ）
            if (p.is_vending) {
                drawVendingSign(p);
            }

            // エモーション描画
            drawEmotionIcon(ctx, p);
        }
    }

    // -------------------------------------------------------
    // 3. 自分自身を描画
    // -------------------------------------------------------
    if (hero && hero.is_vending) {
        if (!hero.mode) hero.mode = hero.vending_mode || 'monster';
        if (!hero.vending_mode) hero.vending_mode = hero.mode || 'monster';
        if (!hero.monsterType) hero.monsterType = hero.monster_type || 'Monster5';
        if (!hero.monster_type) hero.monster_type = hero.monsterType || 'Monster5';
    }

    drawPlayerObj(hero, true);

    // 🏪 自分の露店看板を表示（自分が開店中の場合）
    if (hero && hero.is_vending) {
        drawVendingSign(hero);
    }

    // エモーション描画
    drawEmotionIcon(ctx, hero);

    // -------------------------------------------------------
    // 4. アイテム（地面に落ちているもの）を描画
    // -------------------------------------------------------
    drawItems(items, frame);
    
    // -------------------------------------------------------
    // 5. レベルアップエフェクトの同期描画
    // -------------------------------------------------------
    levelUpEffects.forEach((eff, index) => {
        const p = (hero && hero.id === eff.playerId) ? hero : (others ? others[eff.playerId] : null);
        
        if (p && p.channel === hero.channel) {
            ctx.save();
            
            ctx.font = "bold 60px 'Arial Black'"; 
            ctx.fillStyle = "#80FF00";   
            ctx.strokeStyle = "#004400"; 
            ctx.lineWidth = 4;
            ctx.textAlign = "center";

            let offset = 0;
            if (hero.id !== eff.playerId) {
                offset = 130; 
            }

            const drawX = (p.x + (p.w || 40) / 2) - offset;
            const drawY = p.y - 60 - (120 - eff.timer) * 0.8;

            ctx.strokeText("LEVEL UP !!", drawX, drawY);
            ctx.fillText("LEVEL UP !!", drawX, drawY);
            
            ctx.restore();
        }

        eff.timer--;
        if (eff.timer <= 0) {
            levelUpEffects.splice(index, 1);
        }
    });
}

VIEW_CONFIG.emotion = {
    offsetY: -65 // 💡 この数値を大きくすると下がり、小さくすると上がります（まずはここで一括調整）
};

// 🌟 キャラクターごとのエモーション状態を保持するグローバルマップ（オブジェクト再生成によるリセットを完全防止）
if (typeof window.emotionStateStore === 'undefined') {
    window.emotionStateStore = {};
}

// ============================================================
// :::DRAW_EMOTION_ICON::: 😊 エモーションアイコンの共通描画
// ============================================================
function drawEmotionIcon(ctx, entity) {
    if (!entity || !entity.emotionId || typeof emotionImages === 'undefined' || !emotionImages[entity.emotionId]) {
        if (entity && entity.id) {
            delete window.emotionStateStore[entity.id];
        }
        return;
    }

    // キャラクターを一意に識別するID（id、なければ代わりのプロパティ）
    const entityKey = entity.id || entity.name || entity.socketId || 'unknown_entity';

    // 🌟 マップに存在しない、または感情が変わった場合のみタイマーを新規作成
    if (!window.emotionStateStore[entityKey] || window.emotionStateStore[entityKey].emotionId !== entity.emotionId) {
        window.emotionStateStore[entityKey] = {
            emotionId: entity.emotionId,
            timer: 180
        };
    }

    const state = window.emotionStateStore[entityKey];
    state.timer--;
    
    if (state.timer <= 0) {
        entity.emotionId = null;
        delete window.emotionStateStore[entityKey];
        return;
    }

    const emotionImg = emotionImages[entity.emotionId];
    const drawX = entity.x + 36; 

    // キャラクター本体の「描画用のY座標」を計算
    const g = entity.model_id !== undefined ? entity.model_id : (entity.group || 0);
    let footOffset = VIEW_CONFIG.player.visualOffset + (VIEW_CONFIG.groupOffsets[g] || 0);
    if (entity.y > VIEW_CONFIG.groundThreshold) {
        footOffset += VIEW_CONFIG.player.groundExtraOffset;
    }
    const spriteDrawY = entity.y + VIEW_CONFIG.player.hitboxH - VIEW_CONFIG.player.drawH + footOffset;

    // 🌟 設定ファイル（VIEW_CONFIG）のオフセットを引くことで、理想の位置に調整
    const emotionOffset = VIEW_CONFIG.emotion ? VIEW_CONFIG.emotion.offsetY : 15;
    const drawY = spriteDrawY - emotionOffset;
    
    // フェードイン・フェードアウトの計算（グローバルな state.timer を基準にする）
    const maxTimer = 180;
    const fadeDuration = 20;
    let alpha = 1.0;

    if (state.timer < fadeDuration) {
        alpha = state.timer / fadeDuration; // フェードアウト
    } else {
        const elapsed = maxTimer - state.timer;
        if (elapsed < fadeDuration) {
            alpha = elapsed / fadeDuration; // フェードイン
        }
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.drawImage(emotionImg, drawX, drawY, 32, 32);
    ctx.restore();
}

// 現在招待を送ってきた相手の識別用（必要に応じて保持）
let currentInviterName = "";

/**
 * 💡 他ユーザーからグループ招待が届いたときに呼び出す関数
 * @param {string} inviterName 招待してきたプレイヤーの名前
 */
function showGroupInvitePopup(inviterName) {
    currentInviterName = inviterName || "プレイヤー";
    
    // テキストを動的に書き換える
    const textSpan = document.getElementById("group-invite-text");
    if (textSpan) {
        textSpan.textContent = `'${currentInviterName}'様からグループの招待です`;
    }

    // ポップアップを表示する
    const popup = document.getElementById("group-invite-popup");
    if (popup) {
        popup.style.display = "block";
    }
}

function getMyGroupMeta() {
    const me =
        (typeof hero !== 'undefined' && hero) ||
        (typeof window !== 'undefined' && window.hero) ||
        (typeof players !== 'undefined' && players && typeof getCurrentGroupPlayerId === 'function'
            ? players[getCurrentGroupPlayerId()]
            : null) ||
        null;

    const level = (me && me.level !== undefined && me.level !== null) ? me.level : null;
    const modelId = (me && (me.model_id !== undefined && me.model_id !== null && me.model_id !== ''))
        ? me.model_id
        : (me && me.modelId !== undefined ? me.modelId : '');

    return { level, model_id: modelId };
}

function acceptGroupInvite() {
    const popup = document.getElementById("group-invite-popup");
    if (popup) popup.style.display = "none";

    const inviteData = window._currentInviteData || null;
    const inviterId = inviteData ? inviteData.senderId : null;
    const inviterName = typeof currentInviterName !== 'undefined' && currentInviterName
        ? currentInviterName
        : (inviteData ? inviteData.senderName : "相手");

    // 招待元の名前を覚えておく（グループウィンドウ表示用）
    if (inviterId && inviterName && typeof setGroupMemberName === 'function') {
        setGroupMemberName(inviterId, inviterName);
    }

    const myId = typeof getCurrentGroupPlayerId === 'function'
        ? getCurrentGroupPlayerId()
        : (typeof socket !== 'undefined' ? socket.id : null);
    const myName = typeof getMyGroupDisplayName === 'function'
        ? getMyGroupDisplayName()
        : "メンバー";
    const myMeta = getMyGroupMeta();

    // 🌟 1. サーバーへ「受諾した」旨を伝える通信処理（自分の level / model_id も添える）
    if (typeof socket !== 'undefined' && inviteData) {
        socket.emit('acceptGroupInvite', {
            targetId: inviteData.senderId, // 招待を送ってきた人のID
            accepterId: myId,
            accepterName: myName,
            accepterLevel: myMeta.level,
            accepterModelId: myMeta.model_id
        });
    }

    // 🌟 2. ローカルのグループ状態とグループウィンドウに反映（招待元の level / model_id も渡す）
    const inviterMeta = inviteData ? {
        id: inviterId,
        name: inviterName,
        level: inviteData.senderLevel ?? inviteData.level ?? null,
        model_id: inviteData.senderModelId ?? inviteData.model_id ?? inviteData.modelId ?? ''
    } : null;

    if (typeof joinInvitedGroup === 'function') {
        joinInvitedGroup(inviterId, inviterName, inviterMeta);
    }

    // 🌟 3. 受諾直後にグループウィンドウを開く
    const groupWindow = document.getElementById("group-window");
    if (groupWindow) {
        groupWindow.style.display = "block";
    }
    if (typeof window._isGroupWindowOpen !== 'undefined') {
        window._isGroupWindowOpen = true;
    }
    if (typeof renderGroupWindow === 'function') {
        renderGroupWindow();
    }

    console.log(`${inviterName}からのグループ招待を受諾しました`);

    // チャット欄などにシステムメッセージとして流す場合
    if (typeof addSystemMessage === 'function') {
        addSystemMessage(`${inviterName}のグループに参加しました。`);
    }

    // 使い終わった一時データをクリア
    if (typeof currentInviterName !== 'undefined') {
        currentInviterName = "";
    }
    window._currentInviteData = null;
}

/**
 * ❌ 招待を拒否したときの処理
 */
function rejectGroupInvite() {
    const popup = document.getElementById("group-invite-popup");
    if (popup) popup.style.display = "none";

    // 🌟 1. サーバーへ「拒否した」旨を伝える通信処理
    if (typeof socket !== 'undefined' && window._currentInviteData) {
        socket.emit('rejectGroupInvite', {
            targetId: window._currentInviteData.senderId // 招待を送ってきた人のID
        });
    }

    // 2. 名前の取得
    const inviterName = typeof currentInviterName !== 'undefined' 
        ? currentInviterName 
        : (window._currentInviteData ? window._currentInviteData.senderName : "相手");

    console.log(`${inviterName}からのグループ招待を拒否しました`);

    // 使い終わった一時データをクリア
    window._currentInviteData = null;
}

function requestGroupInvite(targetPlayer) {
    const target = targetPlayer || window._selectedProfilePlayer;
    if (!target) return;

    const targetId = target.id || target.playerId || target.socketId;
    const targetName = target.name || "相手";
    const senderName = typeof getMyGroupDisplayName === 'function' ? getMyGroupDisplayName() : "自分";
    const senderId = typeof getCurrentGroupPlayerId === 'function' ? getCurrentGroupPlayerId() : null;
    const myMeta = typeof getMyGroupMeta === 'function' ? getMyGroupMeta() : { level: null, model_id: '' };

    // 招待した相手の名前をあとで表示できるように控えておく
    if (targetId && targetName && typeof setGroupMemberName === 'function') {
        setGroupMemberName(targetId, targetName);
    }

    console.log(`${targetName} へグループ申し込み`);
    console.log('requestGroupInvite 送信 targetId:', targetId);

    if (typeof socket !== 'undefined' && targetId) {
        socket.emit('sendGroupInvite', {
            targetId,
            senderId,
            senderName,
            senderLevel: myMeta.level,
            senderModelId: myMeta.model_id
        });
    }

    if (typeof addSystemMessage === 'function') {
        addSystemMessage(`${targetName} にグループ招待を送信しました。`);
    }

    window._isProfileWindowOpen = false;
    window._selectedProfilePlayer = null;
}

// DOMボタン（#profile-btn-group）押下時のハンドラ
document.addEventListener('click', (event) => {
    const groupBtn = event.target && event.target.closest
        ? event.target.closest('#profile-btn-group')
        : null;
    if (!groupBtn) return;

    event.preventDefault();
    event.stopPropagation();

    requestGroupInvite(window._selectedProfilePlayer);
}, true);

// 1. 表示・非表示の切り替え
function setGroupWindowOpen(isOpen) {
    const winEl = document.getElementById('group-window');
    if (!winEl) return;

    if (!winEl.style.left) winEl.style.left = '340px';
    if (!winEl.style.top) winEl.style.top = '80px';
    winEl.style.display = isOpen ? 'block' : 'none';
}

function toggleGroupWindow() {
    const winEl = document.getElementById('group-window');
    if (!winEl) return;
    const isOpen = getComputedStyle(winEl).display !== 'none';
    setGroupWindowOpen(!isOpen);
}

// 2. ×ボタンで閉じる（イベント委譲）
document.addEventListener('click', (event) => {
    const closeBtn = event.target.closest ? event.target.closest('#group-close-btn') : null;
    if (!closeBtn) return;
    setGroupWindowOpen(false);
});

// 3. ヘッダーのドラッグ移動
(() => {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    document.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        const header = event.target.closest ? event.target.closest('#group-window .grp-header') : null;
        if (!header) return;
        if (event.target.closest('button, input, textarea, select, a')) return;

        const winEl = header.closest('#group-window');
        if (!winEl) return;

        const rect = winEl.getBoundingClientRect();
        dragging = true;
        offsetX = event.clientX - rect.left;
        offsetY = event.clientY - rect.top;
        winEl.classList.add('is-dragging');
        event.preventDefault();
    });

    document.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        const winEl = document.getElementById('group-window');
        if (!winEl) return;

        const rect = winEl.getBoundingClientRect();
        const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
        const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
        const nextLeft = Math.min(Math.max(event.clientX - offsetX, 8), maxLeft);
        const nextTop = Math.min(Math.max(event.clientY - offsetY, 8), maxTop);

        winEl.style.left = `${Math.round(nextLeft)}px`;
        winEl.style.top = `${Math.round(nextTop)}px`;
    });

    function stopDrag() {
        if (!dragging) return;
        dragging = false;
        const winEl = document.getElementById('group-window');
        if (winEl) winEl.classList.remove('is-dragging');
    }

    document.addEventListener('pointerup', stopDrag);
    document.addEventListener('pointercancel', stopDrag);
    window.addEventListener('blur', stopDrag);
})();

function getCurrentGroupPlayerId() {
    if (window.__TEST_GROUP_ID__) {
        return String(window.__TEST_GROUP_ID__);
    }
    if (window.hero && (window.hero.id || window.hero.playerId)) {
        return String(window.hero.id || window.hero.playerId);
    }
    if (typeof window.myPlayerId !== 'undefined' && window.myPlayerId) {
        return String(window.myPlayerId);
    }
    return 'p1';
}

function setTestGroupId(id) {
    if (id) {
        window.__TEST_GROUP_ID__ = String(id);
    } else {
        delete window.__TEST_GROUP_ID__;
    }
    if (typeof renderGroupWindow === 'function') {
        renderGroupWindow();
    }
    return getCurrentGroupPlayerId();
}

const groupMemberNameMap = new Map();

function setGroupMemberName(playerId, name) {
    if (!playerId || !name) return;
    groupMemberNameMap.set(String(playerId), String(name));
}

function escapeGroupHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        //.replace(/"/g, '&quot;')
        //.replace(/'/g, '&#39;');
}

function getGroupMemberDisplayName(playerId) {
    const id = String(playerId || '');
    if (!id) return '不明なプレイヤー';

    // 1. 招待受諾などで記録した名前があれば優先
    if (groupMemberNameMap.has(id)) {
        return groupMemberNameMap.get(id);
    }

    // 2. テスト用ID
    if (id === 'leader_1') return 'リーダー(テスト)';
    if (id === 'member_2') return 'メンバー2(テスト)';

    // 3. 自分自身の名前（よくある変数名・プロパティを順番に確認）
    const myId = typeof getCurrentGroupPlayerId === 'function'
        ? String(getCurrentGroupPlayerId())
        : '';
    if (id === myId) {
        if (window.hero && (window.hero.name || window.hero.playerName || window.hero.userName)) {
            return String(window.hero.name || window.hero.playerName || window.hero.userName);
        }
        if (typeof window.myPlayerName !== 'undefined' && window.myPlayerName) {
            return String(window.myPlayerName);
        }
    }

    // 4. 画面上の他プレイヤー管理オブジェクトから探す
    if (typeof window.players === 'object' && window.players && window.players[id]) {
        const p = window.players[id];
        if (p.name || p.playerName || p.userName) {
            return String(p.name || p.playerName || p.userName);
        }
    }
    if (typeof window.otherPlayers === 'object' && window.otherPlayers && window.otherPlayers[id]) {
        const p = window.otherPlayers[id];
        if (p.name || p.playerName || p.userName) {
            return String(p.name || p.playerName || p.userName);
        }
    }

    // 5. 見つからなければIDをそのまま返す
    return id;
}

function getMyGroupDisplayName() {
    if (window.hero && (window.hero.name || window.hero.playerName || window.hero.userName)) {
        return String(window.hero.name || window.hero.playerName || window.hero.userName);
    }
    if (typeof window.myPlayerName !== 'undefined' && window.myPlayerName) {
        return String(window.myPlayerName);
    }
    if (typeof window.playerName !== 'undefined' && window.playerName) {
        return String(window.playerName);
    }
    return typeof getCurrentGroupPlayerId === 'function'
        ? String(getCurrentGroupPlayerId())
        : 'プレイヤー';
}

function formatGroupAnimalName(playerObj) {
    if (!playerObj) return 'なし';

    const rawModelId = (playerObj.model_id !== undefined && playerObj.model_id !== null)
        ? playerObj.model_id
        : (playerObj.animal ?? playerObj.avatar ?? playerObj.animalType ?? playerObj.pet ?? '');

    if (typeof ANIMAL_MAP !== 'undefined' && ANIMAL_MAP && ANIMAL_MAP[String(rawModelId)] !== undefined) {
        return ANIMAL_MAP[String(rawModelId)];
    }

    if (rawModelId !== '' && rawModelId !== null && rawModelId !== undefined) {
        return `ID:${rawModelId}`;
    }

    return 'なし';
}

function getGroupMemberMeta(memberId, group, myId) {
    const metaFromCache =
        (typeof window !== 'undefined' && window.__groupMemberMeta && window.__groupMemberMeta[memberId]) || null;

    const rawObj =
        (typeof players !== 'undefined' && players && players[memberId]) ||
        (memberId === myId && typeof hero !== 'undefined' && hero) ||
        (group && group.memberDetails && group.memberDetails[memberId]) ||
        metaFromCache ||
        null;

    const playerObj = rawObj && rawObj.meta && typeof rawObj.meta === 'object'
        ? { ...rawObj.meta, ...rawObj }
        : rawObj;

    if (memberId !== myId) {
        console.log('🔎 [GRP-META] 他メンバー参照:', {
            memberId,
            myId,
            groupMembers: group ? group.members : null,
            playerObj
        });
        if (playerObj) {
            console.log('🔎 [GRP-META] playerObj詳細:', {
                level: playerObj.level,
                lv: playerObj.lv,
                senderLevel: playerObj.senderLevel,
                model_id: playerObj.model_id,
                modelId: playerObj.modelId,
                senderModelId: playerObj.senderModelId,
                animal: playerObj.animal,
                raw: playerObj
            });
        }
    }

    const rawLevel = playerObj
        ? (playerObj.level ?? playerObj.lv ?? playerObj.senderLevel ?? null)
        : null;

    const rawModelId = playerObj
        ? (playerObj.model_id ?? playerObj.modelId ?? playerObj.senderModelId ?? '')
        : '';

    const normalizedObj = playerObj
        ? { ...playerObj, level: rawLevel, model_id: rawModelId }
        : null;

    const levelText = (rawLevel !== undefined && rawLevel !== null && rawLevel !== '')
        ? `Lv.${rawLevel}`
        : 'Lv.?';

    const animalText = formatGroupAnimalName(normalizedObj);

    return { levelText, animalText };
}

function renderGroupWindow() {
    const bodyEl = document.getElementById('group-body');
    if (!bodyEl) return;

    const myId = getCurrentGroupPlayerId();
    const group = typeof getPlayerGroup === 'function' ? getPlayerGroup(myId) : null;

    if (!group) {
        bodyEl.innerHTML = `
            <div style="color: #94a3b8; margin-bottom: 10px;">現在グループに所属していません。</div>
            <button id="group-create-btn" type="button" class="grp-btn">グループを作成</button>
        `;

        const createBtn = document.getElementById('group-create-btn');
        if (createBtn && typeof createGroup === 'function') {
            createBtn.addEventListener('click', () => {
                createGroup(myId);
                renderGroupWindow();
            });
        }
        return;
    }

    const memberItemsHtml = group.members.map((memberId) => {
        const isLeader = memberId === group.leaderId;
        const badge = isLeader ? `<span class="grp-leader-badge">LEADER</span>` : '';
        const displayName = escapeGroupHtml(getGroupMemberDisplayName(memberId));
        const { levelText, animalText } = getGroupMemberMeta(memberId, group, myId);
        const safeLevel = escapeGroupHtml(levelText);
        const safeAnimal = escapeGroupHtml(animalText);

        return `
            <li class="grp-member-item" title="${escapeGroupHtml(memberId)}">
                <span>${displayName}</span>
                <span class="grp-member-meta" style="font-size: 11px; color: #cbd5e1; margin-left: 6px;">${safeLevel} / アニマル: ${safeAnimal}</span>
                ${badge}
            </li>
        `;
    }).join('');

    bodyEl.innerHTML = `
        <div style="color: #cbd5e1; font-size: 11px;">メンバー (${group.members.length}人)</div>
        <ul class="grp-member-list">${memberItemsHtml}</ul>
        <button id="group-leave-btn" type="button" class="grp-btn grp-btn-leave">グループから抜ける</button>
    `;

    const leaveBtn = document.getElementById('group-leave-btn');
    if (leaveBtn && typeof leaveGroup === 'function') {
        leaveBtn.addEventListener('click', () => {
            leaveGroup(myId);
            renderGroupWindow();
        });
    }
}

// ウィンドウを開くときに最新状態を描画する
const _origSetGroupWindowOpen = setGroupWindowOpen;
setGroupWindowOpen = function(isOpen) {
    _origSetGroupWindowOpen(isOpen);
    if (isOpen) {
        renderGroupWindow();
    }
};

// ==========================================
// グループ基本ロジック（最小セット）
// ==========================================
const groups = new Map();
const playerGroupMap = new Map();

function getPlayerGroup(playerId) {
    if (!playerId) return null;
    const groupId = playerGroupMap.get(String(playerId));
    if (!groupId) return null;
    return groups.get(groupId) || null;
}

// 相手がすでにグループを作成しているなどで招待できなかったときの通知
if (typeof socket !== 'undefined' && socket) {
    socket.on('groupInviteError', (data) => {
        const msg = (data && data.message)
            ? data.message
            : '相手はすでにグループを作成しているため、招待できません。';

        if (typeof addSystemMessage === 'function') {
            addSystemMessage(msg);
        } else {
            console.warn(msg);
        }
    });
}

function createGroup(leaderId) {
    const idStr = String(leaderId || '');
    if (!idStr) return { ok: false, reason: 'INVALID_PLAYER_ID' };
    if (playerGroupMap.has(idStr)) {
        return { ok: false, reason: 'ALREADY_IN_GROUP', group: getPlayerGroup(idStr) };
    }

    const groupId = `group_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const group = {
        id: groupId,
        leaderId: idStr,
        members: [idStr]
    };

    groups.set(groupId, group);
    playerGroupMap.set(idStr, groupId);

    if (typeof socket !== 'undefined' && socket) {
        socket.emit('groupCreated', {
            groupId: groupId,
            leaderId: idStr
        });
    }

    // 🌟 グループ作成完了のアラートを表示
    if (typeof showCustomAlert === 'function') {
        showCustomAlert('グループを作成しました！', true);
    }

    return { ok: true, group };
}

function leaveGroup(playerId) {
    const idStr = String(playerId || '');
    const group = getPlayerGroup(idStr);
    if (!group) return { ok: false, reason: 'NOT_IN_GROUP' };

    group.members = group.members.filter((m) => m !== idStr);
    playerGroupMap.delete(idStr);

    if (group.members.length === 0) {
        groups.delete(group.id);

        if (typeof socket !== 'undefined' && socket) {
            socket.emit('groupLeft', {
                playerId: idStr,
                groupId: group.id,
                disbanded: true
            });
        }

        // 🌟 0人になって解散・脱退したときの表示
        if (typeof showCustomAlert === 'function') {
            showCustomAlert('グループから抜けました', true);
        }

        if (typeof renderGroupWindow === 'function') {
            renderGroupWindow();
        }

        return { ok: true, disbanded: true };
    }

    if (group.leaderId === idStr) {
        group.leaderId = group.members[0];
    }

    if (typeof socket !== 'undefined' && socket) {
        socket.emit('groupLeft', {
            playerId: idStr,
            groupId: group.id,
            disbanded: false
        });
    }

    // 🌟 メンバーが残った状態で抜けたときの表示
    if (typeof showCustomAlert === 'function') {
        showCustomAlert('グループから抜けました', true);
    }

    if (typeof renderGroupWindow === 'function') {
        renderGroupWindow();
    }

    return { ok: true, group };
}

function joinInvitedGroup(inviterId, inviterName, inviterMeta = null) {
    const myId = getCurrentGroupPlayerId();
    const inviterKey = String(inviterId || inviterName || 'inviter');

    // すでに自分が所属していなければ、一旦招待元のグループ（仮ID）に参加させる形にする
    if (!getPlayerGroup(myId)) {
        const groupId = `group_${inviterKey}`;
        let group = groups.get(groupId);
        if (!group) {
            group = {
                id: groupId,
                leaderId: inviterKey,
                members: [inviterKey],
                memberDetails: {}
            };
            groups.set(groupId, group);
        }
        if (!group.members.includes(myId)) {
            group.members.push(myId);
        }
        playerGroupMap.set(myId, groupId);

        // 招待元のメタ情報（level / model_id / name）を保存・反映
        const cachedMeta =
            (typeof window !== 'undefined' && window.__groupMemberMeta && window.__groupMemberMeta[inviterKey]) ||
            (typeof players !== 'undefined' && players && players[inviterKey]) ||
            null;

        const mergedInviter = {
            ...(cachedMeta || {}),
            ...(inviterMeta || {}),
            id: inviterKey,
            name: inviterMeta?.name ?? cachedMeta?.name ?? inviterName,
            level: inviterMeta?.level ?? cachedMeta?.level,
            model_id:
                (inviterMeta?.model_id !== undefined && inviterMeta?.model_id !== '')
                    ? inviterMeta.model_id
                    : (inviterMeta?.modelId ?? cachedMeta?.model_id ?? cachedMeta?.modelId)
        };

        if (typeof window !== 'undefined') {
            window.__groupMemberMeta = window.__groupMemberMeta || {};
            window.__groupMemberMeta[inviterKey] = {
                ...(window.__groupMemberMeta[inviterKey] || {}),
                ...mergedInviter
            };
        }

        group.memberDetails = group.memberDetails || {};
        group.memberDetails[inviterKey] = {
            ...(group.memberDetails[inviterKey] || {}),
            ...mergedInviter
        };
    }

    if (typeof renderGroupWindow === 'function') {
        renderGroupWindow();
    }
}

function addAcceptedMemberToMyGroup(memberId) {
    const myId = getCurrentGroupPlayerId();
    const targetId = String(memberId || '');
    if (!targetId) return;

    let group = getPlayerGroup(myId);
    if (!group && typeof createGroup === 'function') {
        const created = createGroup(myId);
        if (created && created.ok) {
            group = created.group;
        }
    }
    if (!group) return;

    if (!group.members.includes(targetId)) {
        group.members.push(targetId);
    }
    playerGroupMap.set(targetId, group.id);

    if (typeof renderGroupWindow === 'function') {
        renderGroupWindow();
    }
}

function acceptTradeRequest() {
    console.log("👉 acceptTradeRequest が実行されました");

    // 🔍 デバッグ：現在保持されているトレードデータの中身を丸ごと確認
    console.log("🔍 window._currentTradeData の中身:", window._currentTradeData);

    const popup = document.getElementById("trade-invite-popup");
    if (popup) popup.style.display = "none";
	
	// 🌟 【追加】ここで誘ってきた相手のIDを window._currentTradePartnerId にしっかり保存する！
    if (window._currentTradeData && window._currentTradeData.senderId) {
        window._currentTradePartnerId = window._currentTradeData.senderId;
        console.log("🤝 誘われた側：トレード相手のIDを保持しました:", window._currentTradePartnerId);
    }

    // 1. サーバーへ受諾を通知
    if (typeof socket !== 'undefined' && window._currentTradeData) {
        console.log("📡 サーバーへ acceptTradeRequest を送信します。targetId:", window._currentTradeData.senderId);
        socket.emit('acceptTradeRequest', {
            targetId: window._currentTradeData.senderId
        });
    } else {
        console.warn("⚠️ socket または window._currentTradeData が存在しないため、サーバーへの送信がスキップされました");
    }

    // 2. トレード窓を開く
    const tradeWindow = document.getElementById("trade-window");
    if (tradeWindow) {
        tradeWindow.style.display = "block";
        console.log("🪟 #trade-window を display: block にしました");
    } else {
        console.warn("⚠️ #trade-window が見つかりませんでした");
    }

    // 3. 【左側】相手の名前をセット
    const targetNameEl = document.getElementById("trade-target-name");
    if (targetNameEl && window._currentTradeData) {
        targetNameEl.textContent = window._currentTradeData.senderName;
        console.log("👤 相手の名前をセットしました:", window._currentTradeData.senderName);
    } else {
        console.warn("⚠️ trade-target-name 要素、または window._currentTradeData がありません");
    }

    if (window._currentTradeData && typeof setupOpponentTrade === 'function') {
        console.log("🎨 setupOpponentTrade を実行します。渡すデータ:", window._currentTradeData);
        setupOpponentTrade(window._currentTradeData);
    } else {
        console.warn("⚠️ setupOpponentTrade 関数が存在しない、または window._currentTradeData がないためスキップされました");
    }

    // 4. 【右側】自分の名前とアバターをセット（player ではなく window.hero を使用）
    const myHero = typeof window.hero !== 'undefined' ? window.hero : null;
    console.log("🦸 取得した myHero (window.hero):", myHero);
    
    const myNameEl = document.getElementById("trade-my-name");
    if (myNameEl && myHero) {
        myNameEl.textContent = myHero.name || "自分";
    }

    if (myHero && typeof drawMyTradeAvatar === 'function') {
        drawMyTradeAvatar(myHero);
        console.log("🖼️ drawMyTradeAvatar を実行しました");
    } else {
        console.warn("⚠️ window.hero が見つからないため、自分のアバターを描画できませんでした");
    }

    // データをクリア
    console.log("🧹 window._currentTradeData をクリアします");
    window._currentTradeData = null;
	
	// 🌟 3x3スロットを初期化・表示する！
    if (typeof initTradeSlots === 'function') {
        initTradeSlots();
        console.log("✅ 3x3トレードスロットを初期化しました");
    }
}

/**
 * ❌ 交換申し込みを拒否したとき
 */
function rejectTradeRequest() {
    const popup = document.getElementById("trade-invite-popup");
    if (popup) popup.style.display = "none";

    if (typeof socket !== 'undefined' && window._currentTradeData) {
        socket.emit('rejectTradeRequest', {
            targetId: window._currentTradeData.senderId
        });
    }

    const requesterName = window._currentTradeData ? window._currentTradeData.senderName : "相手";
    console.log(`${requesterName}からの交換を拒否しました`);

    window._currentTradeData = null;
}

/**
 * ❌ 交換窓を閉じる（キャンセルする）ときの処理
 */
function closeTradeWindow() {

	console.log("🛠 closeTradeWindow が呼ばれました！"); // 🌟 ここを追加
    console.log("現在保持している targetId:", window._currentTradeTargetId); // 🌟 ここを追加
    console.log("socketの状態:", typeof socket); // 🌟 ここを追加
	
    const tradeWindow = document.getElementById("trade-window");
    if (tradeWindow) {
        tradeWindow.style.display = "none";
    }

    // 自分と相手の「白薄（オーバーレイ）」を強制的に非表示にしてリセット
    window._isMyTradeLocked = false;
    const myOverlay = document.getElementById('my-trade-overlay');
    const opponentOverlay = document.getElementById('opponent-trade-overlay');
    
    if (myOverlay) myOverlay.style.display = 'none';
    if (opponentOverlay) opponentOverlay.style.display = 'none';

    // もし相手と通信中であれば、サーバーにキャンセルを伝える
    if (typeof socket !== 'undefined' && window._currentTradePartnerId) {
        socket.emit('cancelTrade', {
            targetId: window._currentTradePartnerId
        });
    }

    if (typeof addSystemMessage === 'function') {
        addSystemMessage("交換をキャンセルしました。");
    }

    // 🌟 1. 相手の名前欄を初期値の「（待機中...）」に戻す
    const targetNameEl = document.getElementById('trade-target-name');
    if (targetNameEl) {
        targetNameEl.innerText = "（待機中...）";
    }

    // 🌟 2. 相手のアバター描画ループ停止・状態リセット・キャンバス消去
    if (typeof clearOpponentTradeAvatar === 'function') {
        clearOpponentTradeAvatar();
    } else {
        const oppAvatarCanvas = document.getElementById('trade-opponent-avatar-canvas');
        if (oppAvatarCanvas) {
            oppAvatarCanvas._latestOpponentData = null;
            oppAvatarCanvas._isAnimLoopRunning = false;
            if (oppAvatarCanvas._vendingAnimState) {
                oppAvatarCanvas._vendingAnimState.lastCharKey = '';
                oppAvatarCanvas._vendingAnimState.cache = [];
                oppAvatarCanvas._vendingAnimState.internalFrame = 0;
                oppAvatarCanvas._vendingAnimState.commonBox = null;
            }
            const ctx = oppAvatarCanvas.getContext('2d');
            if (ctx) {
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, oppAvatarCanvas.width, oppAvatarCanvas.height);
                ctx.restore();
            }
        }
    }

    // トレード関連の保持データをクリア ＆ IDもリセット
    window._currentTradeTargetId = null;
    window._currentTradePartnerId = null;

    // 🌟 3. 提示していた金額も 0 にリセットして表示を更新
    myTradeCurrency = 0;
    opponentTradeCurrency = 0;
    if (typeof updateTradeCurrencyDisplay === 'function') {
        updateTradeCurrencyDisplay();
    }

    if (typeof resetTradeSlots === 'function') {
        resetTradeSlots();
    } else {
        myTradeSlots = [null, null, null, null, null, null, null, null, null];
        opponentTradeSlots = [null, null, null, null, null, null, null, null, null];
        updateMyTradeDisplay();
        updateOpponentTradeDisplay();
    }
}

// 💬 アラートの代わりにHTMLモーダルを表示する関数（自動生成版）
function showTradeAlert(message) {
    // 既存のカスタムダイアログがあれば削除（二重表示防止）
    const existingDialog = document.getElementById('custom-trade-alert-dialog');
    if (existingDialog) {
        existingDialog.remove();
    }

    // オーバーレイ（背景の半透明ブラック）
    const overlay = document.createElement('div');
    overlay.id = 'custom-trade-alert-dialog';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 99999;
        animation: fadeIn 0.2s ease-out;
    `;

    // ダイアログボックス本体
    const box = document.createElement('div');
    box.style.cssText = `
        background: #2a2a2a;
        color: #ffffff;
        padding: 24px 32px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        text-align: center;
        max-width: 380px;
        width: 90%;
        border: 1px solid #444;
        font-family: sans-serif;
    `;

    // メッセージテキスト
    const text = document.createElement('p');
    text.style.cssText = `
        margin: 0 0 20px 0;
        font-size: 16px;
        line-height: 1.5;
        color: #f0f0f0;
    `;
    text.textContent = message;

    // 閉じるボタン
    const button = document.createElement('button');
    button.style.cssText = `
        background: #4a90e2;
        color: white;
        border: none;
        padding: 10px 24px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: bold;
        cursor: pointer;
        transition: background 0.2s;
    `;
    button.innerText = "閉じる";
    button.onmouseover = () => button.style.background = "#357abd";
    button.onmouseout = () => button.style.background = "#4a90e2";
    
    // ボタンを押したらダイアログを消す
    const closeDialog = () => {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 200);
    };
    button.onclick = closeDialog;
    overlay.onclick = (e) => {
        if (e.target === overlay) closeDialog(); // 背景クリックでも閉じられるように
    };

    box.appendChild(text);
    box.appendChild(button);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
}

let myTradeCurrency = 0;       // 自分がトレードに出している金額
let opponentTradeCurrency = 0; // 相手がトレードに出している金額

// 自分の通貨入力ダイアログを開く関数
function openTradeCurrencyInput() {
    console.log("🔍 openTradeCurrencyInput が呼ばれました！"); // ← ここを追加

    const modal = document.getElementById('trade-currency-modal');
    const titleEl = document.getElementById('trade-currency-title');
    const inputEl = document.getElementById('trade-currency-input');
    const confirmBtn = document.getElementById('trade-currency-confirm');
    const cancelBtn = document.getElementById('trade-currency-cancel');

    if (!modal) {
        console.error("❌ trade-currency-modal が見つかりません！");
        return;
    }
    if (!confirmBtn) {
        console.error("❌ trade-currency-confirm ボタンが見つかりません！");
        return;
    }

    // 相手が入室しているかチェック
    const targetNameEl = document.getElementById('trade-target-name');
    const nameText = targetNameEl ? targetNameEl.innerText.trim() : "";
    const hasOpponent = nameText !== "" && !nameText.includes("待機中");

    if (!hasOpponent) {
        console.log("⚠️ 相手が入室するまで金額を提示することはできません。");
        if (typeof showTradeAlert === 'function') {
            showTradeAlert("相手の入室を待っています...");
        }
        return;
    }

    titleEl.textContent = "金額を入力";
    inputEl.value = myTradeCurrency;
    modal.style.display = 'block';
    inputEl.focus();
    inputEl.select();

    confirmBtn.onclick = null;
    cancelBtn.onclick = null;

    cancelBtn.onclick = () => {
        modal.style.display = 'none';
    };

    // 決定ボタン
    confirmBtn.onclick = () => {
        console.log("🔍 決定ボタンがクリックされました！"); // ← ここを追加

        let amount = parseInt(inputEl.value, 10);
        
        if (isNaN(amount) || amount < 0) {
            showTradeAlert("有効な数値を入力してください。");
            return;
        }
        
        const currentMeso = (typeof hero !== 'undefined' && hero.gold !== undefined) ? hero.gold : 0;
        
        if (amount > currentMeso) {
            showTradeAlert("所持金が足りません！");
            return;
        }
        
        if (amount < myTradeCurrency) {
            showTradeAlert("一度トレードに提示した金額を減らすことはできません！");
            return;
        }
        
        myTradeCurrency = amount;
        updateTradeCurrencyDisplay();
        
        console.log("📤 サーバーへ updateTradeOffer を送信します, gold:", myTradeCurrency); // ← ここを追加
        
        if (typeof socket !== 'undefined') {
            socket.emit('updateTradeOffer', { 
                tradeSlots: (typeof myTradeSlots !== 'undefined' ? myTradeSlots : []),
                gold: myTradeCurrency,
                targetId: window._currentTradePartnerId || null
            });
        }

        modal.style.display = 'none';
    };
}

// 通貨の表示を更新する関数（単位なし版）
function updateTradeCurrencyDisplay() {
    const myCurrencyEl = document.getElementById('trade-my-meso'); 
    if (myCurrencyEl) {
        myCurrencyEl.innerText = myTradeCurrency.toLocaleString();
    }
    
    const oppCurrencyEl = document.getElementById('trade-opponent-meso');
    if (oppCurrencyEl) {
        oppCurrencyEl.innerText = opponentTradeCurrency.toLocaleString();
    }
}

// 🤝 トレードの陳列データおよび画面を完全にリセットする関数
function resetTradeSlots() {
    // 自分のトレードスロットをすべて空にする
    myTradeSlots = [null, null, null, null, null, null, null, null, null];
    // 相手のトレードスロットも安全のためリセット
    opponentTradeSlots = [null, null, null, null, null, null, null, null, null];

    // 🌟 通貨（ゴールド等）の金額もリセット
    myTradeCurrency = 0;
    opponentTradeCurrency = 0;

    // 画面の見た目を更新して綺麗にする
    updateMyTradeDisplay();
    updateOpponentTradeDisplay();
    updateTradeCurrencyDisplay(); // 🌟 金額の表示も「0 Gold」などにリセット

    console.log("[Trade] トレードウィンドウが閉じられたため、陳列アイテムと通貨をリセットしました。");
}

// ============================================================
// 💡 ヘルパー関数：はみ出る文字を「...」に省略する関数
// ============================================================
function getEllipsisText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let truncated = text;
    while (truncated.length > 0 && ctx.measureText(truncated + "...").width > maxWidth) {
        truncated = truncated.slice(0, -1);
    }
    return truncated + "...";
}

// ============================================================
// :::DRAW_VENDING_SIGN::: 🏪 露店看板のレンダリング（メイプル風・固定特大サイズ版）
// ============================================================
/**
 * 役割：
 * - プレイヤーの開店状態(is_vending)の監視とレンダリングのトリガー
 * - タイトルテキストの長さに関わらず、キャラ約2体分の固定幅（160px）箱を生成
 * - 他プレイヤー表示時の座標ズレ補正（manualOffsetX）の適用
 * - 看板エリアのクリック判定用データ（p.vending_rect）のCanvasへの登録
 * - 2行対応：長すぎるテキストは指定幅で折り返し、はみ出る分は「...」に省略
 */
function drawVendingSign(p) {
    // 🌟 露店フラグを絶対条件にします
    if (!p || !p.is_vending) return;
    
    // ==========================================
    // 🔍 【ガチガチ・デバッグ監視ブロック】
    // ==========================================
    //console.group(`🚨 [VENDING DEBUG] 看板評価チェッカー: キャラ名 [${p.name || '不明'}] (ID: ${p.id})`);
    /*
	console.log("・raw p object:", {
        is_vending: p.is_vending,
        mode: p.mode,
        vending_mode: p.vending_mode,
        monsterType: p.monsterType,
        merchantType: p.merchantType,
        monster_type: p.monster_type,
        vending_type: p.vending_type,
        is_offline: p.is_offline,
        channel: p.channel,
        currentHeroChannel: (typeof hero !== 'undefined' ? hero.channel : 'hero不明'),
        title: p.vending_title,
        itemsCount: Array.isArray(p.vending_items) ? p.vending_items.length : 'not array'
    });
	*/

    const ch_check = (p.channel !== undefined && p.channel !== null && Number(p.channel) !== Number(typeof hero !== 'undefined' ? hero.channel : 1));
    const mode_check = String(p.mode || p.vending_mode || '').toLowerCase();
    const merchant_check = p.monsterType || p.merchantType || p.monster_type || p.vending_type || '';
    const offline_check = (p.is_offline === true || p.is_offline === 1 || p.is_offline === "1");

	/*
    console.log("👉 評価結果:", {
        "【破綻要因1】チャンネル違いか？": ch_check,
        "【破綻要因2】無人モード判定(monster等)か？": ['monster', 'offline', 'npc', 'kiosk'].includes(mode_check),
        "【破綻要因3】マーチャント/モンスタータイプがあるか？": merchant_check !== '',
        "【破綻要因4】オフラインフラグがあるか？": offline_check
    });
    console.groupEnd();
	*/
    // ==========================================

    // 🌟 【超重要チャンネルガード】もしキャラクターのチャンネル情報が存在し、かつ今の自分のチャンネルと違う場合は絶対に描画しない！
    const currentHeroChannel = (typeof hero !== 'undefined' && hero.channel !== undefined) ? Number(hero.channel) : 1;
    if (p.channel !== undefined && p.channel !== null && Number(p.channel) !== currentHeroChannel) {
        return; // 別のチャンネルにいるプレイヤーの露店看板は描画スキップ！
    }

    // 🌟 【完全ガード】中身（タイトルや商品データ）が空っぽの「幽霊データ」の場合は描画しない（移動できるバグを防止）
    const hasValidTitle = (p.vending_title && String(p.vending_title).trim() !== "");
    const hasValidItems = (Array.isArray(p.vending_items) && p.vending_items.length > 0);
    if (!hasValidTitle && !hasValidItems && p.id !== (typeof hero !== 'undefined' ? hero.id : null)) {
        return; // 有効な情報がないのに `is_vending` だけが立っているゴースト表示を弾く
    }

    // 🌟 【強化】無人モード、またはモンスター名・雇用商人のタイプを持っている場合は有人用看板を描画しない
    const mode = String(p.mode || p.vending_mode || '').toLowerCase();
    const merchantType = p.monsterType || p.merchantType || p.monster_type || p.vending_type || '';
    const isOfflineShop = (p.is_offline === true || p.is_offline === 1 || p.is_offline === "1");
    
    // 無人露店（monster等）や、明確に有人店舗ではないフラグがある場合は即リターン
    if (mode === 'monster' || mode === 'offline' || mode === 'npc' || mode === 'kiosk' || merchantType !== '' || isOfflineShop) {
        return;
    }

    // 同期処理で守られた p.vending_title を参照
    const title = p.vending_title || ""; 

    ctx.save();
    
    // 文字の長さに合わせて看板のサイズを自動調整（メイプル風のフォント設定）
    ctx.font = "12px sans-serif";
    
    // 🌟 描画用の変数：中身が空の場合のみ、見た目上のフォールバックを表示
    let displayTitle = title;
    if (!title || title === "") {
        displayTitle = "いらっしゃいませ！"; 
    }

    // 🌟 📏 【サイズ固定】どんなタイトルでも常に固定幅・固定高さ
    const signW = 160; 
    const paddingH = 20;
    
    // 🌟 看板の高さ（2行表示に対応するため 80px）
    const signH = 80;

    // 🛠 手動調整用パラメータ
    let manualOffsetX = 0;
    if (typeof hero !== 'undefined' && p.id !== hero.id) {
        manualOffsetX = -130; 
    }

    // 表示位置：キャラクターの頭上
    const charCenter = p.x + (p.w || 40) / 2 + manualOffsetX;
    const signX = charCenter - (signW / 2);
    const signY = p.y - 125; // 頭上の位置
    const rectY = signY - 25; // 四角形の描画開始位置

    // ------------------------------------------------------------
    // 🌟 【メイプル風レトロフキ出しデザインへ変更】
    // ------------------------------------------------------------
    // 看板の影（ふんわりと浮いている上品な影）
    ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    // 背景色：薄いブルーベリー/アイスブルー色
    ctx.fillStyle = "#F3F4FB"; 
    
    // フチ取り設定（濃いブルーグレー）
    ctx.strokeStyle = "#475569"; 
    ctx.lineWidth = 2;

    // 💡 尻尾（三角のツメ）つきの吹き出しパスを描く
    const radius = 4; // ドット風に見せるため角丸は小さめに
    const tailW = 20;  // 尻尾の幅
    const tailH = 12;  // 尻尾の高さ
    
    ctx.beginPath();
    ctx.moveTo(signX + radius, rectY);
    ctx.lineTo(signX + signW - radius, rectY);
    ctx.quadraticCurveTo(signX + signW, rectY, signX + signW, rectY + radius);
    ctx.lineTo(signX + signW, rectY + signH - radius);
    ctx.quadraticCurveTo(signX + signW, rectY + signH, signX + signW - radius, rectY + signH);
    
    // ▼ 尻尾の頂点（下部中央からピョコっと飛び出る）
    ctx.lineTo(signX + (signW / 2) + (tailW / 2), rectY + signH);
    ctx.lineTo(signX + (signW / 2), rectY + signH + tailH); // 尻尾の尖っている先
    ctx.lineTo(signX + (signW / 2) - (tailW / 2), rectY + signH);
    
    ctx.lineTo(signX + radius, rectY + signH);
    ctx.quadraticCurveTo(signX, rectY + signH, signX, rectY + signH - radius);
    ctx.lineTo(signX, rectY + radius);
    ctx.quadraticCurveTo(signX, rectY, signX + radius, rectY);
    
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // ------------------------------------------------------------

    // 🌟 【メイプル風UI装飾の描画】
    ctx.shadowBlur = 0; // 以降の描画には影をつけない

    // 下部インナーバーの境界線
    ctx.beginPath();
    ctx.moveTo(signX + 4, rectY + signH - 24);
    ctx.lineTo(signX + signW - 4, rectY + signH - 24);
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 1;
    ctx.stroke();

    // 🟡 左側のメルコインアイコン（黄色い丸とフチ）
    ctx.beginPath();
    ctx.arc(signX + 20, rectY + signH - 12, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#EAB308"; // 黄色
    ctx.fill();
    ctx.strokeStyle = "#A16207";
    ctx.stroke();
    
    // 🔒 鍵アイコン等のプレースホルダー
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(signX + 38, rectY + signH - 18, 10, 12);

    // 🔵 中央のステータス/丸いUIボタン
    ctx.beginPath();
    ctx.arc(signX + 90, rectY + signH - 12, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#0EA5E9"; // メイプルブルーのフチ
    ctx.stroke();

    // 🟠 右下のオレンジ色の小さな三角形（インジケータ）
    ctx.beginPath();
    ctx.moveTo(signX + signW - 16, rectY + signH - 8);
    ctx.lineTo(signX + signW - 8, rectY + signH - 8);
    ctx.lineTo(signX + signW - 8, rectY + signH - 16);
    ctx.closePath();
    ctx.fillStyle = "#F97316";
    ctx.fill();

    // --- 看板の文字 ---
    ctx.fillStyle = "#0F172A"; // 文字色：くっきり見やすい濃い色
    ctx.textAlign = "left"; 
    
    // 💡 2行表示のロジック（固定幅から余白を引いた幅を基準に判定）
    const availableW = signW - (paddingH * 2);
    const lineHeight = 20; // 文字描画間隔をUIに合わせて調整

    if (ctx.measureText(displayTitle).width > availableW) {
        // ざっくり真ん中で文字を分割
        const midIndex = Math.floor(displayTitle.length / 2);
        const line1 = displayTitle.slice(0, midIndex).trim();
        const line2 = displayTitle.slice(midIndex).trim();

        // それぞれ省略処理をかける（外出したヘルパー関数を使用）
        const safeLine1 = getEllipsisText(ctx, line1, availableW);
        const safeLine2 = getEllipsisText(ctx, line2, availableW);

        // 装飾エリアと被らないようにY座標を計算して描画
        ctx.fillText(safeLine1, signX + paddingH, signY - (lineHeight / 2) - 2);
        ctx.fillText(safeLine2, signX + paddingH, signY + (lineHeight / 2) - 2);
    } else {
        // 収まる場合は中央上部に1行で描画
        ctx.fillText(displayTitle, signX + paddingH, signY + 2);
    }

    // --- 💡 クリック判定用の座標データ（尻尾の高さまで含めて判定させる） ---
    p.vending_rect = {
        x: signX,
        y: rectY,
        w: signW,
        h: signH + tailH
    };
    
    ctx.restore();
}

function updateVendingModeUI(radio) {
    const monsterLabel = document.getElementById('vending-mode-monster-label');
    const playerLabel = document.getElementById('vending-mode-player-label');
    if (!monsterLabel || !playerLabel) return;

    if (radio.value === 'monster') {
        // 無人選択時（手前）
        monsterLabel.style.background = '#ffffff';
        monsterLabel.style.color = '#1e293b';
        monsterLabel.style.borderColor = '#94a3b8';
        monsterLabel.style.borderBottom = '2px solid #ffffff';
        monsterLabel.style.zIndex = '3';
        monsterLabel.style.marginTop = '0px';
        monsterLabel.style.padding = '4px 12px';
        monsterLabel.style.boxShadow = '0 -2px 4px rgba(0,0,0,0.05)';

        // 有人非選択時（奥）
        playerLabel.style.background = '#cbd5e1';
        playerLabel.style.color = '#64748b';
        playerLabel.style.borderColor = '#94a3b8';
        playerLabel.style.borderBottom = '1px solid #94a3b8';
        playerLabel.style.zIndex = '1';
        playerLabel.style.marginTop = '3px';
        playerLabel.style.padding = '3px 12px';
        playerLabel.style.boxShadow = 'none';
    } else {
        // 有人選択時（手前）
        playerLabel.style.background = '#ffffff';
        playerLabel.style.color = '#1e293b';
        playerLabel.style.borderColor = '#94a3b8';
        playerLabel.style.borderBottom = '2px solid #ffffff';
        playerLabel.style.zIndex = '3';
        playerLabel.style.marginTop = '0px';
        playerLabel.style.padding = '4px 12px';
        playerLabel.style.boxShadow = '0 -2px 4px rgba(0,0,0,0.05)';

        // 無人非選択時（奥）
        monsterLabel.style.background = '#cbd5e1';
        monsterLabel.style.color = '#64748b';
        monsterLabel.style.borderColor = '#94a3b8';
        monsterLabel.style.borderBottom = '1px solid #94a3b8';
        monsterLabel.style.zIndex = '1';
        monsterLabel.style.marginTop = '3px';
        monsterLabel.style.padding = '3px 12px';
        monsterLabel.style.boxShadow = 'none';
    }
}

function switchVendingTab(mode) {
    const monsterLabel = document.getElementById('vending-mode-monster-label');
    const playerLabel = document.getElementById('vending-mode-player-label');
    if (!monsterLabel || !playerLabel) return;

    const monsterRadio = monsterLabel.querySelector('input[type="radio"]');
    const playerRadio = playerLabel.querySelector('input[type="radio"]');

    if (mode === 'monster') {
        if (monsterRadio) monsterRadio.checked = true;
    } else {
        if (playerRadio) playerRadio.checked = true;
    }

    // 共通のUI更新関数を呼ぶことで、どこから切り替えても同じ見た目に同期させる
    if (typeof updateVendingModeUI === 'function') {
        updateVendingModeUI(mode === 'monster' ? monsterRadio : playerRadio);
    }
}

// 🏪 指定したキャンバスにモンスターのプレビューを綺麗に描画する共通関数（Monster1〜102対応）
function renderVendingMerchantPreview(monsterType = "Monster1", targetCanvasId = "vending-merchant-preview-canvas") {
    const canvas = document.getElementById(targetCanvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // 枠のクリア
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 🌟 IDの正規化（数値や "1"〜"102" が渡されても "MonsterN" に自動変換）
    let strType = String(monsterType).trim();
    if (/^\d+$/.test(strType)) {
        strType = "Monster" + strType;
    }
    const resolvedType = strType;

    // モンスター設定の取得
    const monsterConf = (typeof MONSTER_CONFIGS !== 'undefined') 
        ? MONSTER_CONFIGS.find(conf => String(conf.id) === resolvedType || String(conf.id) === String(monsterType) || conf.name === resolvedType || conf.name === String(monsterType)) 
        : null;

    const dummyEnemy = {
        id: resolvedType,
        type: resolvedType,
        name: resolvedType,
        scale: monsterConf ? (monsterConf.scale || 1.0) : 1.0,
        x: 0,
        y: 0,
        w: monsterConf ? (monsterConf.w || 50) : 50,
        h: monsterConf ? (monsterConf.h || 50) : 50,
        kbV: 0,
        isFading: false,
        waitTimer: 999
    };

    const checkKey = resolvedType + "Idle";
    if (typeof sprites !== 'undefined' && (!sprites[checkKey] || sprites[checkKey].length === 0)) {
        if (typeof ensureEnemySpritesLoaded === 'function') {
            ensureEnemySpritesLoaded(resolvedType, resolvedType);
        }
    }

    const currentFrame = (typeof window !== 'undefined' && window.gameFrame) ? window.gameFrame : 0;
    
    if (typeof getEnemyVisualData === 'function' && typeof sprites !== 'undefined') {
        let { img } = getEnemyVisualData(dummyEnemy, sprites, currentFrame, null);

        if (img && img.complete && img.naturalWidth !== 0) {
            const natW = img.naturalWidth;
            const natH = img.naturalHeight;

            // 1. 仮想キャンバスに原寸描画して余白を自動カット
            const offCanvas = document.createElement('canvas');
            offCanvas.width = natW;
            offCanvas.height = natH;
            const offCtx = offCanvas.getContext('2d');
            offCtx.imageSmoothingEnabled = false;
            offCtx.drawImage(img, 0, 0, natW, natH);

            let minX = natW, minY = natH, maxX = 0, maxY = 0;
            try {
                const imgData = offCtx.getImageData(0, 0, natW, natH);
                const data = imgData.data;
                let hasPixels = false;

                for (let y = 0; y < natH; y++) {
                    for (let x = 0; x < natW; x++) {
                        const alpha = data[(y * natW + x) * 4 + 3];
                        if (alpha > 10) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                            hasPixels = true;
                        }
                    }
                }
                if (!hasPixels) { minX = 0; minY = 0; maxX = natW; maxY = natH; }
            } catch (e) {
                minX = 0; minY = 0; maxX = natW; maxY = natH;
            }

            const cropW = maxX - minX + 1;
            const cropH = maxY - minY + 1;

            ctx.save();
            
            // 🌟 枠サイズに対してぴったり収まる倍率を計算
            const maxBoxSize = 64; 
            const scale = Math.min(maxBoxSize / cropW, maxBoxSize / cropH);
            
            if (scale >= 1) {
                ctx.imageSmoothingEnabled = false;
            } else {
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
            }

            const scaledW = Math.round(cropW * scale);
            const scaledH = Math.round(cropH * scale);

            // キャンバスの中央に正確に配置
            const destX = Math.round((canvas.width - scaledW) / 2);
            const destY = Math.round((canvas.height - scaledH) / 2);

            ctx.drawImage(offCanvas, minX, minY, cropW, cropH, destX, destY, scaledW, scaledH);
            ctx.restore();
            return;
        }
    }

    // ロード中のフォールバック
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👾", canvas.width / 2, canvas.height / 2);
}

// 🌟 露店ウィンドウが開いている間、プレビューを毎フレーム更新する関数（修正版）
function updateVendingUIFrame() {
    // ==========================================
    // 📝 【モンスターの番号宣言・設定エリア】
    // ==========================================
    const DEFAULT_MY_MONSTER = "Monster5";       // 自分の露店のデフォルト番号
    const DEFAULT_OTHER_MONSTER = "Monster5";    // 他プレイヤーのデフォルト番号

    // 1. 自分の露店管理ウィンドウのプレビュー更新
    const vendingWindow = document.getElementById('vending-window');
    if (vendingWindow && vendingWindow.style.display !== 'none') {
        if (typeof renderVendingMerchantPreview === 'function') {
            // 🌟 優先順位: 選択中変数 ＞ グローバルID ＞ デフォルト値
            const myMonsterId = (typeof selectedVendingMonsterType !== 'undefined' && selectedVendingMonsterType)
                ? selectedVendingMonsterType
                : ((typeof currentVendingMonsterId !== 'undefined' && currentVendingMonsterId)
                    ? currentVendingMonsterId
                    : DEFAULT_MY_MONSTER);
                
            renderVendingMerchantPreview(myMonsterId, "vending-merchant-preview-canvas"); 
        }
    }

    // 2. 他プレイヤーの露店閲覧ウィンドウが開いている場合のプレビュー更新
    const otherVendingWindow = document.getElementById('other-vending-window');
    if (otherVendingWindow && otherVendingWindow.style.display !== 'none') {
        if (typeof renderVendingMerchantPreview === 'function') {
            const targetMonsterType = (typeof otherPlayerMonsterType !== 'undefined' && otherPlayerMonsterType) 
                ? otherPlayerMonsterType 
                : DEFAULT_OTHER_MONSTER;
                
            renderVendingMerchantPreview(targetMonsterType, "other-vending-merchant-preview-canvas");
        }
    }
}

// ============================================================
// :::DRAW_EFFECTS::: ✨ 戦闘・交流・収集演出の統括レンダリング
// ============================================================
/**
 * 役割：
 * - 演出レイヤーの統合管理（ダメージ表示、吹き出し、吸い込み演出）
 * - 描画スタックの維持（キャラクターの上にこれらの演出を重ねる）
 * - 各演出コンポーネント（damageTexts, bubbles, pickup）の描画トリガー
 */
function drawEffects(damageTexts, hero, others) {
    drawDamageTexts(damageTexts);    // ダメージ数字
    drawChatBubbles(hero, others);   // チャット吹き出し
    drawPickupEffects(hero, others); // アイテム吸い込み
}

// ============================================================
// :::DRAW_SIMPLE_WINDOW::: 🍁 メイプル調UIウィンドウの描画
// ============================================================
/**
 * 役割：
 * - 青白いグラデーション背景と茶色の外枠を用いたメイプル調ウィンドウの描画
 * - タイトルバーのレンダリングおよび影付きテキストによる高い視認性の確保
 * - 閉じるボタン（円形・ホバー反応付き）のレンダリングとインタラクション処理
 * - ウィンドウ下部の装飾領域（所持金表示など）の確保
 */
function drawSimpleWindow1(title, x, y, w, h) {
    // 🌟 描画状態を保存
    ctx.save();

    // --- 1. 外枠と背景（メイプル特有の青白いグラデーション） ---
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, "#e8f1f8"); // 上部：明るい白青
    bgGrad.addColorStop(1, "#99b6d6"); // 下部：落ち着いた青
    
    ctx.fillStyle = bgGrad;
    // メイプル風の濃い茶色の外枠
    ctx.strokeStyle = "#4d3d2d"; 
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6); // 少し角を丸く
    ctx.fill();
    ctx.stroke();

    // 🌟 メイプル感を出す「内側の黄色い縁取り」
    ctx.strokeStyle = "#f9d448"; 
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

    // --- 2. タイトルバー（濃い青の光沢グラデーション） ---
    const titleBarH = 30;
    const titleGrad = ctx.createLinearGradient(x, y, x, y + titleBarH);
    titleGrad.addColorStop(0, "#5b7da3"); // 上：明るめの青
    titleGrad.addColorStop(1, "#36557a"); // 下：濃い青
    
    ctx.fillStyle = titleGrad;
    ctx.beginPath();
    // タイトルバーも少し内側に配置して余白を作る
    ctx.roundRect(x + 4, y + 4, w - 8, titleBarH - 4, 3);
    ctx.fill();
    
    // タイトルバーの下の細い光（立体感）
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.beginPath();
    ctx.moveTo(x + 5, y + titleBarH);
    ctx.lineTo(x + w - 5, y + titleBarH);
    ctx.stroke();

    // --- ❌ 閉じるボタンの判定と描画（ぷにっとした赤い円形デザイン） ---
    const btnSize = 18;
    const btnX = x + w - 24;
    const btnY = y + 8;

    // 🖱️ マウスホバーチェック
    const isHoveringClose = (mouseX >= btnX && mouseX <= btnX + btnSize &&
                             mouseY >= btnY && mouseY <= btnY + btnSize);

    // ホバー時は明るい赤、通常時はメイプル風の落ち着いた赤
    ctx.fillStyle = isHoveringClose ? "#ff6b6b" : "#d94a4a";
    ctx.beginPath();
    // 円形ボタンにして可愛く
    ctx.arc(btnX + btnSize/2, btnY + btnSize/2, btnSize/2, 0, Math.PI * 2);
    ctx.fill();

    // ボタンに小さなハイライトを追加（おもちゃのような質感）
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.beginPath();
    ctx.arc(btnX + btnSize/3.5, btnY + btnSize/3.5, btnSize/5, 0, Math.PI * 2);
    ctx.fill();

    // 🌟 閉じる文字「×」
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("×", btnX + btnSize/2, btnY + btnSize/2);
    // ---------------------------------

    // --- 3. タイトル文字（影付きの白文字で視認性アップ） ---
    ctx.textAlign = "left"; 
    ctx.textBaseline = "middle";
    ctx.font = "bold 14px 'MS PGothic', sans-serif";
    
    // 文字の影（少し下にずらす）
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillText(title, x + 13, y + titleBarH / 2 + 3);

    // 文字本体
    ctx.fillStyle = "#ffffff";
    ctx.fillText(title, x + 12, y + titleBarH / 2 + 2);

    // 🌟 ホバー時にカーソルを指マークに変える
    if (isHoveringClose) {
        canvas.style.cursor = "pointer";
    }

    // --- 4. ウィンドウ下部の装飾（所持金などを入れるスペース感） ---
    ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
    ctx.beginPath();
    ctx.roundRect(x + 6, y + h - 30, w - 12, 24, 4);
    ctx.fill();

    // 🌟 元の状態に戻す
    ctx.restore();
}

/**
 * 🎨 drawGorgeousWindow (HTMLのモダンリッチ仕様をCanvasに再現)
 */
function drawSimpleWindow(title, x, y, w, h) {
    ctx.save();

    // --- 1. ウィンドウ全体の背景と外枠 ---
    // 本体背景（明るいモダングレー）
    ctx.fillStyle = "#f8fafc";
    // 外枠（高級感のあるダークスレート＆微かなシャドウ）
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // 外側に薄いグロー（影の代わり）を演出
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;

    // --- 2. ヘッダー（重厚感のあるダークグラデーション） ---
    const headerH = 36;
    const headerGrad = ctx.createLinearGradient(x, y, x, y + headerH);
    headerGrad.addColorStop(0, "#1e293b"); // 上部：ダークスレート
    headerGrad.addColorStop(1, "#0f172a"); // 下部：さらに深い黒に近い紺
    
    ctx.fillStyle = headerGrad;
    ctx.beginPath();
    // 上側の角だけ丸くする
    ctx.roundRect(x, y, w, headerH, [8, 8, 0, 0]);
    ctx.fill();

    // ヘッダー下部の境界線
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + headerH);
    ctx.lineTo(x + w, y + headerH);
    ctx.stroke();

    // --- 3. 閉じるボタン（リッチな赤系グラデーション） ---
    const btnSize = 20;
    const btnX = x + w - 28;
    const btnY = y + 8;
    
    const isHoveringClose = (mouseX >= btnX && mouseX <= btnX + btnSize &&
                             mouseY >= btnY && mouseY <= btnY + btnSize);

    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnSize);
    btnGrad.addColorStop(0, isHoveringClose ? "#f87171" : "#ef4444");
    btnGrad.addColorStop(1, isHoveringClose ? "#dc2626" : "#b91c1c");

    ctx.fillStyle = btnGrad;
    ctx.strokeStyle = "#991b1b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnSize, btnSize, 4);
    ctx.fill();
    ctx.stroke();

    // 「×」文字
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✕", btnX + btnSize / 2, btnY + btnSize / 2 + 0.5);

    // --- 4. ヘッダータイトル文字 ---
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "bold 12px 'Segoe UI', Tahoma, sans-serif";
    
    // 文字の影
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillText(title, x + 15, y + headerH / 2 + 1);
    // 白文字本体
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(title, x + 14, y + headerH / 2);

    if (isHoveringClose) canvas.style.cursor = "pointer";

    ctx.restore();
}

// ============================================================
// :::DRAW_GOLD_UI::: 💰 所持金表示UIのレンダリング（2.14G対応・プロ風デザイン）
// ============================================================
/**
 * 役割：
 * - 2,147,483,647（32bit上限）までの大容量ゴールドの安全な描画
 * - 桁数に応じたフォントサイズ自動スケーリングによるはみ出し防止
 * - プロのMMORPG風のリッチで引き締まったUIデザイン
 */
function drawGoldUI(hero) {
    if (!hero) return;

    ctx.save();

    // --- 1. 座標とサイズの設定（バッグ等の下部に配置する基準） ---
    // ※インベントリ内に組み込む場合は drawBagGrid の中から bagX, bagY をベースに呼び出してください
    const drawX = 20;
    const drawY = 95; 
    const barW = 185; // 10桁の数字がゆったり収まるように少し幅を拡張
    const barH = 30;
    const radius = 5; // すっきり見せるためのシャープな角丸

    // --- 2. プロ風の高級感ある背景枠（ダーク＆ゴールドフレーム） ---
    const bgGrad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + barH);
    bgGrad.addColorStop(0, "rgba(18, 18, 24, 0.95)");  // 上部は引き締まったダークネイビー
    bgGrad.addColorStop(1, "rgba(8, 8, 12, 0.98)");     // 下部は重厚感のある黒
    
    ctx.fillStyle = bgGrad;
    ctx.strokeStyle = "rgba(212, 175, 55, 0.8)"; // 落ち着いたアンティークゴールドの枠線
    ctx.lineWidth = 1.5;

    // 角丸パス描画
    ctx.beginPath();
    ctx.moveTo(drawX + radius, drawY);
    ctx.lineTo(drawX + barW - radius, drawY);
    ctx.quadraticCurveTo(drawX + barW, drawY, drawX + barW, drawY + radius);
    ctx.lineTo(drawX + barW, drawY + barH - radius);
    ctx.quadraticCurveTo(drawX + barW, drawY + barH, drawX + barW - radius, drawY + barH);
    ctx.lineTo(drawX + radius, drawY + barH);
    ctx.quadraticCurveTo(drawX, drawY + barH, drawX, drawY + barH - radius);
    ctx.lineTo(drawX, drawY + radius);
    ctx.quadraticCurveTo(drawX, drawY, drawX + radius, drawY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // --- 3. 立体感のあるコインアイコン ---
    const iconX = drawX + 18; 
    const iconY = drawY + barH / 2;
    
    // コインの影
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 2;

    ctx.beginPath();
    ctx.arc(iconX, iconY, 9, 0, Math.PI * 2);
    const coinGrad = ctx.createRadialGradient(iconX - 2, iconY - 2, 1, iconX, iconY, 9);
    coinGrad.addColorStop(0, "#fff8c4"); 
    coinGrad.addColorStop(0.5, "#ffd700");
    coinGrad.addColorStop(1, "#cca100"); 
    ctx.fillStyle = coinGrad;
    ctx.fill();
    
    ctx.shadowBlur = 0; // 影をリセット
    ctx.shadowOffsetY = 0;

    ctx.strokeStyle = "#996515"; // コインの縁
    ctx.lineWidth = 1;
    ctx.stroke();

    // コイン内側の光沢リング
    ctx.beginPath();
    ctx.arc(iconX, iconY, 6, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.stroke();

    // "G" テキスト
    ctx.fillStyle = "#5c3a00";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("G", iconX, iconY);

    // --- 4. 2.14G対応・可変フォントサイズによる数値表示 ---
    const goldVal = hero.gold || 0;
    const goldText = goldVal.toLocaleString() + " C"; 

    // 桁数（文字数）に応じてフォントサイズを自動調整し、はみ出しを防ぐ
    let fontSize = 16;
    if (goldText.length > 12) {
        fontSize = 13; // 21億などの最大値付近でも綺麗に収まるサイズ
    } else if (goldText.length > 9) {
        fontSize = 14;
    }

    ctx.font = `bold ${fontSize}px sans-serif`; 
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    
    // 視認性を高めるためのシャープな黒フチ
    ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
    ctx.lineWidth = 3;
    ctx.strokeText(goldText, drawX + barW - 12, drawY + barH / 2 + 0.5);
    
    // リッチなゴールドグラデーション文字
    const textGrad = ctx.createLinearGradient(0, drawY, 0, drawY + barH);
    textGrad.addColorStop(0, "#fffae6");
    textGrad.addColorStop(0.5, "#ffd700");
    textGrad.addColorStop(1, "#e6ac00");
    ctx.fillStyle = textGrad;
    
    ctx.fillText(goldText, drawX + barW - 12, drawY + barH / 2 + 0.5);

    ctx.restore();
}

// ============================================================
// :::DRAW_GAME_WINDOWS::: 🪟 ウィンドウ階層と描画の司令塔
// ============================================================
/**
 * 役割：
 * - windowStack に基づくウィンドウの描画順序（Z-Order）管理
 * - 各ウィンドウの表示状態(isOpen)チェック
 * - 共通描画コンテキストのリセットおよび描画関数の呼び出し
 * - メインステータスからシステム設定まで、多岐にわたるUIの一括統括
 */
function drawGameWindows(hero) {
    windowStack.forEach(windowName => {
        const win = gameWindows[windowName];
        if (!win || !win.isOpen) return;

        // 🌟 共通の描画リセット処理
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        
        if (!window.hoverFlags) {
            window.hoverFlags = { str: false, dex: false, luk: false };
        }

        // --- ウィンドウ別の描画関数呼び出し ---
        // 1. メインステータス・成長系
        if (windowName === "status") {
            if (hero) drawStatusWindow(); 
        } 
        else if (windowName === "equipment") {
            drawEquipmentWindow();
        }
        else if (windowName === "inventory") {
            drawInventoryWindow();
        } 
        else if (windowName === "skill") {
            drawSkillWindow();
        }
        else if (windowName === "avatar") {
            drawAvatarWindow();
        }
        else if (windowName === "upgrade") {
            drawUpgradeWindow();
        }

        // 2. 冒険・ナビゲーション系
        else if (windowName === "quest") {
            drawQuestWindow();
        }
        else if (windowName === "worldmap") {
            drawWorldMapWindow();
        }
        else if (windowName === "minimap") {
            drawMiniMapWindow();
        }
        else if (windowName === "journal") {
            drawJournalWindow();
        }
        else if (windowName === "book") {
            drawBookWindow();
        } // 📚 🖼️ 新しく追加するウィンドウの描画分岐
        else if (windowName === "library") {
            drawLibraryWindow();
        }
        else if (windowName === "gallery") {
            drawGalleryWindow();
        }

        // 3. ソーシャル・コミュニティ系
        else if (windowName === "guild") {
            drawGuildWindow();
        }
        else if (windowName === "friend") {
            drawFriendWindow();
        }
        else if (windowName === "party") {
            drawPartyWindow();
        }
        else if (windowName === "trade") {
            drawTradeWindow();
        }

        // 4. システム・ログ・通知系
        else if (windowName === "log") {
            drawLogWindow();
        }
        else if (windowName === "event") {
            drawEventWindow();
        }
        else if (windowName === "options") {
            drawOptionsWindow();
        }
        else if (windowName === "help") {
            drawHelpWindow();
        }

        // 5. 特殊・予約枠
        else if (windowName === "extra") {
            drawExtraWindow();
        }
        else if (windowName === "reserved_d") {
            drawReservedDWindow();
        }
        else if (windowName === "reserved_v") {
            drawReservedVWindow();
        }
    });
}

// ============================================================
// :::DRAW_UI_OVERLAY::: 🎨 UIレイヤー全体の総合レンダリング司令塔
// ============================================================
function drawUIOverlay(hero) {
    if (!hero) return;

    // 基本UIパーツの描画
    drawItemLogsUI();
    drawTopStatusUI(hero);
    drawGoldUI(hero);

    if (window.isDisconnected) {
        window.hoveredItemForTooltip = null;
    } else {
        window.hoveredItemForTooltip = null;
    }

    if (hero && hero.inventory) {
        drawInventoryGrid(ctx, hero.inventory);

        const startX = 20;
        const startY = 130;
        const slotSize = 40;
        const spacing = 8;

        // 🛡️ インベントリの上に「開いているウィンドウ」が被っているか一発判定
        const isAnyWindowCovering = !window.isDisconnected && isMouseOverAnyWindow(mouseX, mouseY);

        hero.inventory.forEach((slot, index) => {
            // 🌟 【超重要】画面上のホットバーは最初の10スロット（0〜9）までなので、それ以降は絶対に処理しない！
            if (index >= 10) return;

            if (!slot || !slot.type || slot.count <= 0) return;
            const x = startX + (index * (slotSize + spacing));
            const y = startY;

            if (slot.isEquipped) {
                ctx.save();
                
                // 🌟 プロ風ミニバッジのデザイン定数
                const badgeW = 16;
                const badgeH = 15;
                const badgeX = x + slotSize - badgeW - 2; // スロットの右上
                const badgeY = y + 2;
                const radius = 3; // 角丸の半径

                // 1. バッジの背景（半透明のダークカラーでアイコンとの視認性を確保）
                ctx.fillStyle = 'rgba(10, 15, 25, 0.85)';
                // 2. バッジの枠線（スタイリッシュなネオンシアン。ゴールドにしたい場合は '#ffd700' など）
                ctx.strokeStyle = '#00ffcc'; 
                ctx.lineWidth = 1;

                // 角丸四角形の描画
                ctx.beginPath();
                if (ctx.roundRect) {
                    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
                } else {
                    ctx.rect(badgeX, badgeY, badgeW, badgeH); // フォールバック用
                }
                ctx.fill();
                ctx.stroke();

                // 3. 「E」文字の描画（中央寄せで美しく配置）
                ctx.font = 'bold 10px sans-serif';
                ctx.fillStyle = '#00ffcc'; // 文字色もシアンで統一
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('E', badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
                
                ctx.restore();
            }

            // 接続中で、かつ上にウィンドウが被っていない場合のみホバー判定を行う
            if (!window.isDisconnected && !isAnyWindowCovering) {
                if (mouseX >= x && mouseX <= (x + slotSize) &&
                    mouseY >= y && mouseY <= (y + slotSize)) {
                    window.hoveredItemForTooltip = slot;
                }
            }
        });
    }
	
	// ----------------------------------------------------
	// 🛡️ 【追加】装備ウィンドウのアイテムホバー判定（ステータス完全版）
	// ----------------------------------------------------
	const equipWin = typeof gameWindows !== 'undefined' ? (gameWindows["equip"] || gameWindows["equipment"]) : null;
	if (!window.isDisconnected && equipWin && equipWin.isOpen && equipWin.slotHitAreas) {
		// マウスが装備ウィンドウの範囲内にあるか軽く確認
		if (mouseX >= equipWin.x && mouseX <= equipWin.x + equipWin.w &&
			mouseY >= equipWin.y && mouseY <= equipWin.y + equipWin.h) {
			
			for (const slotArea of equipWin.slotHitAreas) {
				if (mouseX >= slotArea.x && mouseX <= slotArea.x + slotArea.w &&
					mouseY >= slotArea.y && mouseY <= slotArea.y + slotArea.h) {
					
					const heroEquips = (hero && hero.equipment) ? hero.equipment : {};
					const equippedItemType = heroEquips[slotArea.slotType];
					
					if (equippedItemType) {
						// 🌟 インベントリ（hero.inventory）の中から、この装備スロットに対応する「ステータス入り実体アイテム」を探す！
						let fullItemData = null;
						if (hero.inventory && Array.isArray(hero.inventory)) {
							fullItemData = hero.inventory.find(invItem => 
								invItem && invItem.isEquipped && (invItem.type === equippedItemType || invItem.slotType === slotArea.slotType)
							);
						}

						// 見つかればその実体データを、なければ最低限のオブジェクトをセット
						window.hoveredItemForTooltip = fullItemData || (typeof equippedItemType === 'object' ? equippedItemType : { type: equippedItemType, name: equippedItemType, count: 1 });
					}
					break;
				}
			}
		}
	}
	
	if (typeof drawOnlineList === 'function') {
        drawOnlineList(ctx);
    }

    // ウィンドウ群の描画
    drawGameWindows(hero);
	
	// バッグスロットのホバー判定（isHidden中でも有効にする）
    if (typeof updateBagSlotHover === 'function') {
        updateBagSlotHover();
    }
    
    // ツールチップ描画の実行
    if (!window.isDisconnected && typeof tCtx !== 'undefined') {
        if (window.hoveredItemForTooltip) {
            const invWin = (typeof gameWindows !== 'undefined' && gameWindows) ? gameWindows.inventory : null;
            const isMainBagHidden = Boolean(invWin && invWin.isHidden);
            const bagW = (invWin && typeof invWin.w === 'number') ? invWin.w : 260;
            const bagH = (invWin && typeof invWin.h === 'number') ? invWin.h : 400;

            // 画面基準（clientX/clientY）と stage基準（rawClientX/rawClientY）の両方を用意
            const screenX = window.lastClientX !== undefined ? window.lastClientX : window.rawClientX;
            const screenY = window.lastClientY !== undefined ? window.lastClientY : window.rawClientY;

            const invCanvas = document.getElementById('inventoryCanvas');
            const canvasRect = invCanvas ? invCanvas.getBoundingClientRect() : null;

            const isOverInvCanvas = Boolean(
                canvasRect &&
                screenX !== undefined &&
                screenY !== undefined &&
                screenX >= canvasRect.left &&
                screenX <= canvasRect.right &&
                screenY >= canvasRect.top &&
                screenY <= canvasRect.bottom
            );

            // メインCanvas側の隠れたバッグ枠上（かつ #inventoryCanvas 外）でのみツールチップをブロック
            const isOverHiddenMainBag = Boolean(
                isMainBagHidden &&
                !isOverInvCanvas &&
                invWin &&
                typeof invWin.x === 'number' &&
                typeof invWin.y === 'number' &&
                mouseX >= invWin.x &&
                mouseX <= invWin.x + bagW &&
                mouseY >= invWin.y &&
                mouseY <= invWin.y + bagH
            );

            if (!isOverHiddenMainBag) {
                const tooltipX = window.rawClientX !== undefined ? window.rawClientX : mouseX;
                const tooltipY = window.rawClientY !== undefined ? window.rawClientY : mouseY;
                drawItemTooltip(tCtx, window.hoveredItemForTooltip, tooltipX, tooltipY, hero);
            }
        }
    }
}

// ============================================================
// :::DRAW_ITEM_TOOLTIP::: 🎨 アイテム詳細情報のツールチップ表示 (REQ関係＋中央揃え・リッチ版)
// ============================================================
function drawItemTooltip(ctx, slot, mouseX, mouseY, hero) {

    if (!slot) return;

    // 🌟 最新の hero.inventory インスタンスがあれば優先参照（古い参照・キャッシュ対策）
    if (typeof hero !== 'undefined' && hero && Array.isArray(hero.inventory)) {
        const latestItem = hero.inventory.find(inv => {
            if (!inv || typeof inv !== 'object') return false;
            if (slot.instanceId !== undefined && slot.instanceId !== null && inv.instanceId !== undefined) {
                return Number(inv.instanceId) === Number(slot.instanceId);
            }
            if (slot.db_id !== undefined && slot.db_id !== null && inv.db_id !== undefined) {
                return Number(inv.db_id) === Number(slot.db_id);
            }
            return inv === slot;
        });
        if (latestItem) {
            slot = latestItem;
        }
    }

    // 🛡️ 1. 現在のCanvas状態をすべて保存
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const candidateIds = [
        slot.item_id,
        slot.itemId,
        slot.catalog_id,
        slot.template_id,
        slot.base_item_id,
        slot.id
    ].filter(v => v !== undefined && v !== null && String(v) !== '');

    let catalogEntry = null;
    if (typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG) {
        for (const idKey of candidateIds) {
            if (ITEM_CATALOG[idKey]) {
                catalogEntry = ITEM_CATALOG[idKey];
                break;
            }
            if (ITEM_CATALOG[String(idKey)]) {
                catalogEntry = ITEM_CATALOG[String(idKey)];
                break;
            }
        }
    }
    if (!catalogEntry && slot.type && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG) {
        catalogEntry = ITEM_CONFIG[slot.type] || ITEM_CONFIG[String(slot.type)] || null;
    }

    const catalogId = candidateIds[0] ?? null;

    const rawCategoryHints = [
        slot.category,
        slot.subCategory,
        slot.equipType,
        slot.slotType,
        slot.item_type,
        slot.type,
        catalogEntry?.category,
        catalogEntry?.subCategory,
        catalogEntry?.equipType,
        catalogEntry?.slotType,
        catalogEntry?.item_type,
        catalogEntry?.type,
        slot.image_name,
        slot.imageName,
        catalogEntry?.image_name,
        catalogEntry?.imageName,
        slot.name,
        catalogEntry?.name
    ]
        .filter(v => v !== undefined && v !== null && String(v).trim() !== '')
        .map(v => String(v).trim().toLowerCase());

    const slotTypeStr = String(
        slot.type || slot.item_type || slot.name || slot.imageName || slot.image_name || catalogEntry?.name || ''
    ).toLowerCase();
    const slotCatStr = String(slot.category || slot.item_type || catalogEntry?.category || '').toLowerCase();

    const matchesHint = (exactList, prefixList = []) => {
        return rawCategoryHints.some(h =>
            exactList.includes(h) || prefixList.some(p => h.startsWith(p))
        );
    };

    // 🌟 片手剣判定（sword / sword_r5_07 などの sword_ プレフィックス / category === 'sword' / weapon1）
    const isOneHandSword = matchesHint(
        ['sword', 'onehand_sword', 'one_hand_sword', 'weapon1', 'weapon'],
        ['sword_', 'onehand_sword_']
    );

    // 🌟 盾判定（shield / shield_xxx などの shield_ プレフィックス / category === 'shield' / shield1）
    const isShieldItem = matchesHint(
        ['shield', 'shield1'],
        ['shield_']
    );

    // 🌟 指輪判定
    const isRingItem = matchesHint(
        ['ring'],
        ['ring_']
    );

    // 🌟 マント判定
    const isCapeItem = matchesHint(
        ['cape', 'mantle'],
        ['cape_', 'mantle_']
    );

    // 装備判定の拡張（片手剣・盾・マント・指輪・防具類・図鑑の装備表記を装備扱いにする）
    const isEquipment = (
        isOneHandSword ||
        isShieldItem ||
        isCapeItem ||
        isRingItem ||
        ['equip', 'equipment', 'weapon', 'weapon1', 'armor', 'armor1', 'sword', 'shield', 'cape', 'ring', 'helmet', 'gloves', 'shoes'].includes(slotTypeStr) ||
        ['equip', 'equipment', 'weapon', 'weapon1', 'armor', 'armor1', 'sword', 'shield', 'cape', 'ring', 'helmet', 'gloves', 'shoes'].includes(slotCatStr) ||
        ['sword', 'shield', 'cape', 'ring', 'helmet', 'armor', 'gloves', 'shoes'].includes(slot.item_type) ||
        ['sword', 'shield', 'cape', 'ring', 'helmet', 'armor', 'gloves', 'shoes'].includes(slot.category) ||
        String(slot.mainCategory || catalogEntry?.mainCategory || '').toUpperCase() === 'EQUIP'
    );

    // --- 🌟 動的ステータス計算ロジック ---
    let totalFirstStats = slot.totalFirstStats;
    let totalALLStats = slot.totalALLStats;
    const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def', 'pdef', 'mdef'];

    // slot に個別ステータスがない場合、カタログ値から補完
    const effectiveStats = {};
    statKeys.forEach(key => {
        const rawSlotVal = slot[key];
        if (rawSlotVal !== undefined && rawSlotVal !== null && rawSlotVal !== '') {
            effectiveStats[key] = rawSlotVal;
        } else if (catalogEntry && catalogEntry[key] !== undefined && catalogEntry[key] !== null) {
            effectiveStats[key] = catalogEntry[key];
        } else {
            effectiveStats[key] = 0;
        }
    });

    if (isEquipment) {
        if (totalFirstStats === undefined) {
            const baseSource = catalogEntry || slot;
            totalFirstStats = statKeys.reduce((acc, key) => {
                let val = (Number(baseSource[key]) || 0);
                if (key === 'maxHp' || key === 'maxMp') val = Math.floor(val / 10);
                return acc + val;
            }, 0);
        }
        // 🌟 強化などでステータスが増えたときも反映されるよう現在値から再計算（整数切り捨て）
        totalALLStats = statKeys.reduce((acc, key) => {
            let val = (parseInt(effectiveStats[key], 10) || 0);
            if (key === 'maxHp' || key === 'maxMp') val = Math.floor(val / 10);
            return acc + val;
        }, 0);
    }

    // --- ランク・名称解決（DBの equipment_instances.star / maxStar を反映） ---
    let reqLevel = (slot.lv !== undefined && slot.lv !== null)
        ? parseInt(slot.lv, 10)
        : ((catalogEntry && catalogEntry.lv !== undefined && catalogEntry.lv !== null) ? parseInt(catalogEntry.lv, 10) : 7);

    const rawStar = (slot.star !== undefined && slot.star !== null && slot.star !== '')
        ? slot.star
        : ((catalogEntry && catalogEntry.star !== undefined && catalogEntry.star !== null && catalogEntry.star !== '')
            ? catalogEntry.star
            : 0);
    const parsedStar = parseInt(rawStar, 10);
    let starCount = (!isNaN(parsedStar) && parsedStar > 0) ? parsedStar : 0;

    const rawMaxStar = (slot.maxStar !== undefined && slot.maxStar !== null && slot.maxStar !== '')
        ? slot.maxStar
        : ((slot.max_star !== undefined && slot.max_star !== null && slot.max_star !== '')
            ? slot.max_star
            : ((catalogEntry && catalogEntry.maxStar !== undefined && catalogEntry.maxStar !== null && catalogEntry.maxStar !== '')
                ? catalogEntry.maxStar
                : ((catalogEntry && catalogEntry.max_star !== undefined && catalogEntry.max_star !== null && catalogEntry.max_star !== '')
                    ? catalogEntry.max_star
                    : 7)));
    const parsedMaxStar = parseInt(rawMaxStar, 10);
    let maxStarCount = (!isNaN(parsedMaxStar) && parsedMaxStar > 0) ? parsedMaxStar : 7;
    if (starCount > maxStarCount) {
        maxStarCount = starCount;
    }
    const emptyStarCount = Math.max(0, maxStarCount - starCount);

    let successCount = (slot.successCount !== undefined) ? parseInt(slot.successCount, 10) : 0;

    // 分類名の解決
    let categoryName = "装備";
    if (isEquipment) {
        const catMap = {
            "weapon": "片手剣", "weapon1": "片手剣",
            "shield": "盾", "shield1": "盾",
            "armor": "防具", "armor1": "防具",
            "cape": "マント", "mantle": "マント",
            "ring": "指輪",
            "helmet": "兜", "hat": "兜",
            "gloves": "手袋", "glove": "手袋",
            "shoes": "靴", "shoe": "靴", "boots": "靴"
        };

        let mappedFromHint = null;
        for (const h of rawCategoryHints) {
            if (catMap[h]) {
                mappedFromHint = catMap[h];
                break;
            }
            const prefixEntry = Object.entries(catMap).find(([k]) => h.startsWith(`${k}_`));
            if (prefixEntry) {
                mappedFromHint = prefixEntry[1];
                break;
            }
        }

        const explicitCatName = (typeof slot.categoryName === 'string' && slot.categoryName.trim() !== '' && slot.categoryName.trim() !== '装備')
            ? slot.categoryName.trim()
            : null;

        categoryName =
            (isOneHandSword ? "片手剣" : null) ||
            (isShieldItem ? "盾" : null) ||
            (isRingItem ? "指輪" : null) ||
            (isCapeItem ? "マント" : null) ||
            mappedFromHint ||
            explicitCatName ||
            "装備";
    } else {
        const itemCat = (typeof itemCategories !== 'undefined') ? itemCategories[slot.type] : slot.category;
        if (itemCat === 'ETC') categoryName = "ETC";
        else if (itemCat === 'USE') categoryName = "消費アイテム";
        else categoryName = "アイテム";
    }

    const genericNames = ['盾', '剣', 'マント', '指輪', 'sword', 'shield', 'cape', 'ring', 'アイテム'];
    const isUsableName = (val) => typeof val === 'string' && val.trim() !== '' && !genericNames.includes(val.trim());

    const rawNameCandidates = [
        slot.displayName,
        slot.display_name,
        slot.item_name,
        slot.name,
        catalogEntry?.display_name,
        catalogEntry?.displayName,
        catalogEntry?.item_name,
        catalogEntry?.name
    ];

    let baseItemName = rawNameCandidates.find(isUsableName) || null;

    if (!baseItemName) {
        if (isCapeItem) {
            baseItemName = "イデタチのマント";
        } else if (isOneHandSword) {
            baseItemName = "マニアックソード";
        } else if (isShieldItem) {
            baseItemName = "トリシールド";
        } else {
            baseItemName = slot.name || "アイテム";
        }
    }

    if (isEquipment && successCount > 0) {
        if (!baseItemName.includes("(+")) {
            baseItemName = `${baseItemName} (+${successCount})`;
        }
    }

    let itemName = baseItemName;
    let statusText = "";
    let displayColor = "#ffffff";
    let glowColor = null;

    if (isEquipment && totalALLStats !== undefined && totalFirstStats !== undefined) {
        const bonus = Math.floor(totalALLStats) - Math.floor(totalFirstStats);
        if (bonus >= 30) { displayColor = "#ff0000"; glowColor = displayColor; }
        else if (bonus >= 25) { displayColor = "#00ff00"; glowColor = displayColor; }
        else if (bonus >= 20) { displayColor = "#ffff00"; glowColor = displayColor; }
        else if (bonus >= 15) { displayColor = "#ff00ff"; glowColor = displayColor; }
        else if (bonus >= 10) { displayColor = "#00ccff"; glowColor = displayColor; }
        else if (bonus >= 5) { displayColor = "#fb923c"; }
        else { displayColor = "#ffffff"; }
    } else {
        if (slot.description) {
            statusText = slot.description;
        } else if (typeof itemDescriptions !== 'undefined' && itemDescriptions[slot.type]) {
            statusText = itemDescriptions[slot.type];
        } else {
            statusText = `個数 : ${slot.count || slot.quantity || 1}`;
        }
    }

    let activeStats = isEquipment ? statKeys.filter(k => {
        let val = parseInt(effectiveStats[k], 10);
        return !isNaN(val) && val !== 0;
    }) : [];

    // --- 📐 レイアウト定数（ポップ拡大版） ---
    let padding = 20;
    let iconSize = 72;
    let lineHeight = 22;
    let boxWidth = 330;

    // 通常アイテム説明文の折り返し行数を概算
    const wrapTooltipText = (text, maxWidth, fontStr) => {
        if (!text) return [""];
        ctx.save();
        ctx.font = fontStr;
        const lines = [];
        for (const rawLine of String(text).split('\n')) {
            let current = '';
            for (const ch of rawLine) {
                const test = current + ch;
                if (ctx.measureText(test).width > maxWidth && current.length > 0) {
                    lines.push(current);
                    current = ch;
                } else {
                    current = test;
                }
            }
            lines.push(current);
        }
        ctx.restore();
        return lines.length > 0 ? lines : [""];
    };

    const statusLines = !isEquipment ? wrapTooltipText(statusText, boxWidth - padding * 2, '13px sans-serif') : [];

    // --- ↕️ 高さの積み上げ計算 ---
    let currentHeight = padding;

    if (isEquipment) {
        if (maxStarCount > 0) currentHeight += 20;
        currentHeight += iconSize;
        currentHeight += 14;
        currentHeight += 24;
        currentHeight += 20;
        currentHeight += 12;

        // REQ系行数 (REQ LEV, REQ First, REQ ALL, BONUS)
        let reqLinesCount = 1;
        if (totalFirstStats !== undefined) reqLinesCount++;
        if (totalALLStats !== undefined) reqLinesCount++;
        if (totalALLStats !== undefined && totalFirstStats !== undefined) reqLinesCount++;
        currentHeight += (reqLinesCount * lineHeight + 10);

        currentHeight += 12;
        // ステータス行数
        currentHeight += (activeStats.length * lineHeight);

        currentHeight += 12;
        currentHeight += 22;
    } else {
        currentHeight += iconSize;
        currentHeight += 14;
        currentHeight += 24;
        currentHeight += statusLines.length * lineHeight + 6;
    }

    let boxHeight = currentHeight + padding;

    let popupX = mouseX + 16;
    let popupY = mouseY + 16;

    if (popupX + boxWidth > window.innerWidth) popupX = mouseX - boxWidth - 16;
    if (popupY + boxHeight > window.innerHeight) popupY = window.innerHeight - boxHeight - 10;
    if (popupX < 10) popupX = 10;
    if (popupY < 10) popupY = 10;

    // --- 🖼️ ウィンドウ背景の描画 ---
    ctx.save();
    let bgGrad = ctx.createLinearGradient(popupX, popupY, popupX, popupY + boxHeight);
    bgGrad.addColorStop(0, "rgba(15, 20, 30, 0.96)");
    bgGrad.addColorStop(1, "rgba(8, 11, 16, 0.98)");
    ctx.fillStyle = bgGrad;

    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(popupX, popupY, boxWidth, boxHeight, 10);
    } else {
        ctx.rect(popupX, popupY, boxWidth, boxHeight);
    }
    ctx.fill();

    ctx.strokeStyle = 'rgba(100, 150, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 12;
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.stroke();
    ctx.restore();

    let cursorY = popupY + padding;
    let centerX = popupX + boxWidth / 2;

    // 🌟 スター描画（光っている★ ＋ 光っていない☆ を並べる）
    if (isEquipment && maxStarCount > 0) {
        const litStars = "★".repeat(starCount);
        const dimStars = "☆".repeat(emptyStarCount);

        ctx.save();
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const litWidth = litStars ? ctx.measureText(litStars).width : 0;
        const dimWidth = dimStars ? ctx.measureText(dimStars).width : 0;
        const totalStarWidth = litWidth + dimWidth;
        let starX = centerX - (totalStarWidth / 2);

        if (litStars) {
            ctx.fillStyle = '#facc15';
            ctx.shadowBlur = 8;
            ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
            ctx.fillText(litStars, starX, cursorY);
            starX += litWidth;
        }

        if (dimStars) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(148, 163, 184, 0.38)';
            ctx.fillText(dimStars, starX, cursorY);
        }

        ctx.restore();
        cursorY += 20;
    }

    // --- アイコンスロット ---
    let iconSlotX = centerX - (iconSize / 2);
    let iconSlotY = cursorY;

    ctx.save();
    let slotGrad = ctx.createLinearGradient(iconSlotX, iconSlotY, iconSlotX, iconSlotY + iconSize);
    slotGrad.addColorStop(0, "rgba(25, 32, 44, 0.95)");
    slotGrad.addColorStop(1, "rgba(10, 14, 20, 0.95)");
    ctx.fillStyle = slotGrad;
    ctx.strokeStyle = "rgba(100, 116, 139, 0.5)";
    ctx.lineWidth = 1;

    if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(iconSlotX, iconSlotY, iconSize, iconSize, 8);
        ctx.fill();
        ctx.stroke();
    } else {
        ctx.fillRect(iconSlotX, iconSlotY, iconSize, iconSize);
        ctx.strokeRect(iconSlotX, iconSlotY, iconSize, iconSize);
    }
    ctx.restore();

    // アイコン画像描画
    let itemImg = slot.img || ((typeof itemImages !== 'undefined') ? itemImages[slot.type] : null);
    const rawIconUrl = slot.iconUrl || slot.icon_url;
    if (!itemImg && rawIconUrl) {
        const normalizedUrl = String(rawIconUrl).startsWith('/') || String(rawIconUrl).startsWith('http')
            ? String(rawIconUrl)
            : `/${rawIconUrl}`;
        if (!window.itemImageCache) window.itemImageCache = {};
        if (window.itemImageCache[normalizedUrl]) {
            itemImg = window.itemImageCache[normalizedUrl];
        } else {
            let img = new Image();
            img.crossOrigin = "anonymous";
            img.src = normalizedUrl;
            window.itemImageCache[normalizedUrl] = img;
            itemImg = img;
        }
    }

    if (itemImg && itemImg.complete && typeof itemImg.naturalWidth === 'number' && itemImg.naturalWidth > 0) {
        let margin = 6;
        let imgX = iconSlotX + margin, imgY = iconSlotY + margin;
        let imgW = iconSize - (margin * 2), imgH = iconSize - (margin * 2);

        const numericId = Number(catalogId || catalogEntry?.item_id || 0);
        const keyName = String(slot.type || slot.name || catalogEntry?.name || '');

        const isCircleAvatar = Boolean(
            slot.isCircleIcon ||
            catalogEntry?.isCircleIcon ||
            slot.iconUrl ||
            slot.icon_url ||
            catalogEntry?.iconUrl ||
            catalogEntry?.icon_url ||
            (numericId >= 50000 && numericId < 60000) ||
            keyName.startsWith('avatar_')
        );

        ctx.save();
        if (glowColor) {
            ctx.shadowBlur = 20;
            ctx.shadowColor = glowColor;
        } else {
            ctx.shadowBlur = 8;
            ctx.shadowColor = "rgba(255, 255, 255, 0.95)";
        }

        if (isCircleAvatar) {
            const cropX = Number(slot.cropX ?? slot.crop_x ?? catalogEntry?.cropX ?? catalogEntry?.crop_x ?? 0.5);
            const cropY = Number(slot.cropY ?? slot.crop_y ?? catalogEntry?.cropY ?? catalogEntry?.crop_y ?? 0.6);
            const cropScale = Number(slot.cropScale ?? slot.crop_scale ?? catalogEntry?.cropScale ?? catalogEntry?.crop_scale ?? 3.0);

            const radius = Math.min(imgW, imgH) / 2;
            const cx = imgX + imgW / 2;
            const cy = imgY + imgH / 2;

            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();

            const natW = itemImg.naturalWidth || imgW;
            const natH = itemImg.naturalHeight || imgH;
            const drawW = imgW * cropScale;
            const drawH = imgW * cropScale * (natH / natW);
            const drawX = cx - drawW * cropX;
            const drawY = cy - drawH * cropY;

            ctx.drawImage(itemImg, drawX, drawY, drawW, drawH);
        } else {
            ctx.drawImage(itemImg, imgX, imgY, imgW, imgH);
        }

        ctx.restore();
    }

    cursorY += iconSize + 14;

    // --- アイテム名 ---
    ctx.textBaseline = 'top';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = displayColor;
    ctx.textAlign = 'center';
    ctx.fillText(itemName, centerX, cursorY);
    cursorY += 24;

    if (isEquipment) {
        // --- 装備の分類 ---
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`装備の分類：${categoryName}`, centerX, cursorY);
        cursorY += 20;

        // 区切り線
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(popupX + padding, cursorY);
        ctx.lineTo(popupX + boxWidth - padding, cursorY);
        ctx.stroke();
        ctx.restore();

        cursorY += 12;

        // --- REQ関係 (すべて中央揃え) ---
        let heroLevel = hero ? (hero.level || 0) : 0;
        ctx.font = '13px sans-serif';

        // REQ LEV
        ctx.fillStyle = (heroLevel < reqLevel) ? '#f87171' : '#fbbf24';
        ctx.fillText(`REQ LEV：${reqLevel}`, centerX, cursorY);
        cursorY += lineHeight;

        // REQ First
        if (totalFirstStats !== undefined) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(`REQ First：${Math.floor(totalFirstStats)}`, centerX, cursorY);
            cursorY += lineHeight;
        }
        // REQ ALL
        if (totalALLStats !== undefined) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(`REQ ALL：${Math.floor(totalALLStats)}`, centerX, cursorY);
            cursorY += lineHeight;
        }
        // BONUS
        if (totalALLStats !== undefined && totalFirstStats !== undefined) {
            let bonus = Math.floor(totalALLStats) - Math.floor(totalFirstStats);
            ctx.fillStyle = displayColor;
            ctx.fillText(`BONUS：${(bonus >= 0 ? "+" : "") + bonus}`, centerX, cursorY);
            cursorY += lineHeight;
        }

        // 区切り線
        cursorY += 4;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(popupX + padding, cursorY);
        ctx.lineTo(popupX + boxWidth - padding, cursorY);
        ctx.stroke();
        ctx.restore();

        cursorY += 12;

        // --- アクティブステータス (例: STR：+1, 攻撃力：+10) ---
        activeStats.forEach(key => {
            let labelMap = {
                str: "STR", dex: "DEX", int: "INT", luk: "LUK",
                maxHp: "最大HP", maxMp: "最大MP",
                atk: "攻撃力", matk: "魔力", def: "物理防御力",
                pdef: "物理防御力", mdef: "魔法防御力"
            };
            let label = labelMap[key] || key.toUpperCase();
            let val = effectiveStats[key];
            let valStr = (val > 0 ? `+${val}` : `${val}`);

            ctx.fillStyle = '#f8fafc';
            ctx.fillText(`${label}：${valStr}`, centerX, cursorY);
            cursorY += lineHeight;
        });

        // 区切り線
        cursorY += 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(popupX + padding, cursorY);
        ctx.lineTo(popupX + boxWidth - padding, cursorY);
        ctx.stroke();
        ctx.restore();

        cursorY += 12;

        // --- アップグレード可能回数 ---
        let total = slot.totalUpgrade || 7;
        let used = (slot.successCount || 0) + (slot.failCount || 0);
        let remainUpgrade = Math.max(0, total - used);

        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#facc15';
        ctx.fillText(`アップグレード可能回数：${remainUpgrade}`, centerX, cursorY);

    } else {
        // 通常アイテム
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#cbd5e1';
        statusLines.forEach((lineText) => {
            ctx.fillText(lineText, centerX, cursorY);
            cursorY += lineHeight;
        });
    }

    // 🛡️ 2. 元の状態に復元
    ctx.restore();
}

// ============================================================
// :::IS_MOUSE_OVER_ANY_WINDOW::: 🖱️ ウィンドウとの重なり判定（共通関数）
// ============================================================
function isMouseOverAnyWindow(mouseX, mouseY) {
    if (typeof gameWindows === 'undefined') return false;

    for (const [key, win] of Object.entries(gameWindows)) {
        // ウィンドウが存在し、かつ開いている（isOpen === true）場合のみ判定
        if (win && win.isOpen) {
            const winX = win.x;
            const winY = win.y;
            const winW = win.w || 200;
            const winH = win.h || 300;

            // マウス座標がウィンドウの矩形内に入っているか
            if (mouseX >= winX && mouseX <= winX + winW &&
                mouseY >= winY && mouseY <= winY + winH) {
                return true; // どのウィンドウであれ重なっていれば true
            }
        }
    }
    return false;
}

// ============================================================
// ⚔️ 攻撃力およびステータス計算用ユーティリティ
// ============================================================
function calculateTotalAtk(hero) {
    const baseAtk = hero.atk || 13; 
    const weaponAtk = hero.weaponAtk || 0;
    const str = hero.str || 4;
    const strBonus = Math.floor(str * 0.2); 
    return baseAtk + weaponAtk + strBonus;
}

// ============================================================
// :::DRAW_STATUS_WINDOW::: 📊 キャラクター情報ウィンドウの描画と操作判定
// ============================================================
function drawStatusWindow() {
    const win = gameWindows.status;
    
    // 窓枠の描画（背景を上質なダークテーマ＆シャドウ調に）
    ctx.save();
    
    // ウィンドウ全体の背景＆枠線
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)"; // ディープダークネイビー
    ctx.fillRect(win.x, win.y, win.w, win.h);
    
    ctx.strokeStyle = "rgba(51, 65, 85, 0.8)"; // 上品なエッジライン
    ctx.lineWidth = 1.5;
    ctx.strokeRect(win.x, win.y, win.w, win.h);

    // ヘッダー部分の背景装飾
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, 36);

    // タイトルテキスト
    ctx.font = "bold 12px 'Segoe UI', Tahoma, sans-serif";
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("📊 Character Status", win.x + 12, win.y + 23);

    // 最前面ウィンドウ判定
    const isStatusPriority = (() => {
        const overStats = (mouseX >= win.x && mouseX <= win.x + win.w && mouseY >= win.y && mouseY <= win.y + win.h);
        const topWindow = windowStack[windowStack.length - 1];
        return overStats && topWindow === "status";
    })();

    if (!window.hoverFlags) window.hoverFlags = {};

    // 🌟 右上の閉じるボタン（バツボタン：×）の描画
    const closeBtnSize = 20;
    const closeBtnX = win.x + win.w - closeBtnSize - 8;
    const closeBtnY = win.y + 8;
    const isCloseHover = isStatusPriority && (
        mouseX >= closeBtnX && mouseX <= closeBtnX + closeBtnSize &&
        mouseY >= closeBtnY && mouseY <= closeBtnY + closeBtnSize
    );

    if (isCloseHover) {
        canvas.style.cursor = "pointer";
        if (!window.hoverFlags.statusClose) {
            if (typeof playMouseOver1Sound === 'function') playMouseOver1Sound();
            window.hoverFlags.statusClose = true;
        }
    } else {
        window.hoverFlags.statusClose = false;
    }

    ctx.fillStyle = isCloseHover ? "rgba(239, 68, 68, 0.85)" : "rgba(51, 65, 85, 0.7)";
    ctx.strokeStyle = isCloseHover ? "#f87171" : "#64748b";
    ctx.lineWidth = 1;
    ctx.fillRect(closeBtnX, closeBtnY, closeBtnSize, closeBtnSize);
    ctx.strokeRect(closeBtnX, closeBtnY, closeBtnSize, closeBtnSize);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 13px 'Segoe UI', Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("×", closeBtnX + closeBtnSize / 2, closeBtnY + closeBtnSize / 2 + 0.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // --- 2カラム用のレイアウト設定 ---
    const startY = win.y + 62;
    const gap = 20; // 行間
    const halfWidth = (win.w - 28) / 2;
    const leftX = win.x + 14;
    const rightX = leftX + halfWidth + 8;

    // 🌟 ステータスの表示文字列を生成するヘルパー関数
    const formatStatWithBonus = (total, base, bonus) => {
        const b = bonus || 0;
        const bs = base !== undefined ? base : (total - b);
        return b > 0 ? `${total} (${bs}+${b})` : total;
    };

    // --- 経験値のパーセンテージ計算（小数点以下切り捨て） ---
    const currentExp = hero.exp || 0;
    const requiredExp = hero.requiredExp || hero.maxExp || 100; 
    const expPercent = requiredExp > 0 
        ? Math.floor(Math.min(100, Math.max(0, (currentExp / requiredExp) * 100))) 
        : 0;

    // --- カラム1（左側：12項目）のデータ定義 ---
    const col1Labels = ["名前", "職業", "レベル", "ギルド", "HP", "MP", "経験値", "人気度", "STR", "DEX", "INT", "LUK"];
    const col1Values = [
        hero.name || "Adventurer",
        hero.job || "初心者",
        hero.lv || hero.level || 1,
        hero.guild || "なし",
        `${hero.hp || 0} / ${hero.maxHp || 100}`,
        `${hero.mp || 0} / ${hero.maxMp || 100}`,
        `${currentExp} (${expPercent}%)`,
        hero.fame || 0,
        formatStatWithBonus(hero.str, hero.baseStr, hero.bonusStr),
        formatStatWithBonus(hero.dex, hero.baseDex, hero.bonusDex),
        formatStatWithBonus(hero.int, hero.baseInt, hero.bonusInt),
        formatStatWithBonus(hero.luk, hero.baseLuk, hero.bonusLuk)
    ];

    // --- カラム2（右側）：攻撃力を「攻撃力(内訳)」と「最小最大」の2行に分割 ---
    const finalAtkVal = hero.atk || 13;
    const baseAtkVal = hero.baseAtk !== undefined ? hero.baseAtk : 13;
    const weaponAtkVal = hero.weaponAtk || 0;

    // 1行目用：攻撃力の数値 ＋ 基礎+武器の内訳表示
    const atkDetailStr = weaponAtkVal > 0 
        ? `${finalAtkVal} (${baseAtkVal}+${weaponAtkVal})` 
        : `${finalAtkVal}`;

    // 2行目用：最小攻撃力 〜 最大攻撃力 のレンジ表示
    const minAtkVal = hero.minAtk !== undefined ? hero.minAtk : Math.floor(finalAtkVal * 0.7);
    const maxAtkVal = hero.maxAtk !== undefined ? hero.maxAtk : finalAtkVal;
    const atkRangeStr = `${minAtkVal} 〜 ${maxAtkVal}`;
    
    // ラベル構成：「攻撃力」と「ダメージレンジ」（お好みに応じて「攻撃範囲」などに変更も可能です）
    const col2Labels = ["攻撃力", "ダメージ", "物理防御力", "魔力", "魔法防御力", "命中率", "回避率", "器用さ", "移動速度", "ジャンプ力"];
    const col2Values = [
        atkDetailStr,
        atkRangeStr,
        hero.def || 0,
        hero.matk || 0,
        hero.mdef || 0,
        hero.acc || 0,
        hero.eva || 0,
        hero.craft || hero.dex || 0,
        hero.speed || 5.0,
        hero.jumpPower || 10.0
    ];

    // --- 1. カラム1（左側）の描画 ＆ ステータス行の「+1」ボタン配置 ---
    col1Labels.forEach((label, i) => {
        const currentY = startY + (gap * i);

        // ラベル名
        ctx.font = "500 11px 'Segoe UI', Tahoma, sans-serif";
        ctx.fillStyle = "#94a3b8"; // 洗練されたスレートグレー
        ctx.textAlign = "left";
        ctx.fillText(label, leftX, currentY);

        const isTargetStat = (label === "STR" || label === "DEX" || label === "INT" || label === "LUK");
        const statKey = label.toLowerCase();

        if (isTargetStat) {
            ctx.font = "600 12px 'Segoe UI', Tahoma, sans-serif";
            ctx.fillStyle = "#f1f5f9";
            ctx.textAlign = "right";
            
            const valEndX = leftX + halfWidth - 52;
            ctx.fillText(col1Values[i], valEndX, currentY);

            // 「+1」ボタンの座標
            const btnW = 38;
            const btnH = 16;
            const btnX = leftX + halfWidth - 46;
            const btnY = currentY - 12; 

            const isHover = isStatusPriority && (mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + btnH);

            if (isHover) {
                canvas.style.cursor = "pointer";
                if (!window.hoverFlags[statKey]) {
                    if (typeof playMouseOver1Sound === 'function') playMouseOver1Sound();
                    window.hoverFlags[statKey] = true;
                }
            } else {
                window.hoverFlags[statKey] = false;
            }

            // ボタン描画（モダン・ダークアクセント）
            ctx.fillStyle = isHover ? "#3b82f6" : "#1e293b"; // ホバー時は洗練されたブルー
            ctx.strokeStyle = isHover ? "#60a5fa" : "#475569";
            ctx.lineWidth = 1;
            ctx.fillRect(btnX, btnY, btnW, btnH);
            ctx.strokeRect(btnX, btnY, btnW, btnH);

            ctx.fillStyle = isHover ? "#ffffff" : "#cbd5e1";
            ctx.font = "bold 10px 'Segoe UI', Tahoma, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("+1", btnX + (btnW / 2), btnY + 12);
            ctx.textAlign = "left";

        } else {
            ctx.font = "600 12px 'Segoe UI', Tahoma, sans-serif";
            ctx.textAlign = "right";
            const valX = leftX + halfWidth - 6;

            if (label === "HP") {
                ctx.fillStyle = "#f87171"; // 明るく見やすいソフトレッド
            } else if (label === "MP") {
                ctx.fillStyle = "#60a5fa"; // ソフトブルー
            } else {
                ctx.fillStyle = "#f1f5f9"; // 基本のオフホワイト
            }

            ctx.fillText(col1Values[i], valX, currentY);
        }
    });

    // --- 2. カラム2（右側）の描画 ---
    col2Labels.forEach((label, i) => {
        const currentY = startY + (gap * i);

        ctx.font = "500 11px 'Segoe UI', Tahoma, sans-serif";
        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = "left";
        ctx.fillText(label, rightX, currentY);

        // 文字列の長さに合わせてフォントサイズを微調整
        if (label === "攻撃力") {
            ctx.font = "600 11px 'Segoe UI', Tahoma, sans-serif";
        } else if (label === "ダメージ") {
            ctx.font = "600 11px 'Segoe UI', Tahoma, sans-serif";
        } else {
            ctx.font = "600 12px 'Segoe UI', Tahoma, sans-serif";
        }

        ctx.textAlign = "right";
        const valX = rightX + halfWidth - 6;

        if (label === "攻撃力" || label === "ダメージ" || label === "魔力") {
            ctx.fillStyle = "#34d399"; // エメラルドグリーン
        } else if (label === "移動速度" || label === "ジャンプ力") {
            ctx.fillStyle = "#60a5fa"; // スカイブルー
        } else {
            ctx.fillStyle = "#f1f5f9";
        }

        ctx.fillText(col2Values[i], valX, currentY);
    });

    // --- 3. 左右カラムを分ける中央のセパレーター線 ---
    ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const dividerX = leftX + halfWidth + 4;
    ctx.moveTo(dividerX, win.y + 45);
    ctx.lineTo(dividerX, win.y + win.h - 25);
    ctx.stroke();

    // --- 4. 利用可能AP（Available AP）の表示エリア ---
    ctx.fillStyle = "rgba(30, 41, 59, 0.6)";
    ctx.fillRect(win.x + 1, win.y + win.h - 32, win.w - 2, 31);

    ctx.strokeStyle = "rgba(51, 65, 85, 0.8)";
    ctx.beginPath();
    ctx.moveTo(win.x, win.y + win.h - 32);
    ctx.lineTo(win.x + win.w, win.y + win.h - 32);
    ctx.stroke();

    ctx.fillStyle = "#fbbf24"; // リッチゴールド
    ctx.font = "bold 12px 'Segoe UI', Tahoma, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Available AP: ${hero.ap || 0}`, win.x + 14, win.y + win.h - 12);

    ctx.restore();
}

// ============================================================
// :::DRAW_MAP::: 🗺️ マップ環境オブジェクトのレンダリング
// ============================================================
/**
 * 役割：
 * - 空中の足場レンダリング：設定値に応じた天面と側面の色分け
 * - 最下層の地面レンダリング：画面幅に応じた動的配置とレイヤー管理
 * - ハシゴの描画：柱（side）と横ざん（step）の反復描画による構築
 * - コンフィグ依存：色・サイズ情報を一括管理（VIEW_CONFIG）
 */
function drawMap(platforms, ladders) {
    // --- A. 空中の足場 (Platforms) ---
    platforms.forEach(p => { 
        ctx.fillStyle = VIEW_CONFIG.colorMapGround; 
        ctx.fillRect(p.x, p.y, p.w, p.h); 
        ctx.fillStyle = VIEW_CONFIG.colorMapTop; 
        ctx.fillRect(p.x, p.y, p.w, VIEW_CONFIG.ladder.columnWidth);
    });

    // --- B. 最下層の地面 ---
    const groundY = VIEW_CONFIG.groundY - GROUND_LIFT_OFFSET;
    const groundHeight = VIEW_CONFIG.SCREEN_HEIGHT - groundY;

    ctx.fillStyle = VIEW_CONFIG.colorMapGround;
    ctx.fillRect(0, groundY, VIEW_CONFIG.SCREEN_WIDTH, groundHeight);

    ctx.fillStyle = VIEW_CONFIG.colorMapTop;
    ctx.fillRect(0, groundY, VIEW_CONFIG.SCREEN_WIDTH, 4);

    // --- C. 🪜 ハシゴ (Ladders) ---
ladders.forEach(l => { 
    const ladderW = VIEW_CONFIG.ladder.width; // 30
    
    // 柱の描画
    ctx.fillStyle = VIEW_CONFIG.ladder.colorSide; // '#94a3b8'
    const colW = VIEW_CONFIG.ladder.columnWidth;  // 4
    ctx.fillRect(l.x, l.y1, colW, l.y2 - l.y1);   // 左の柱
    ctx.fillRect(l.x + ladderW - colW, l.y1, colW, l.y2 - l.y1); // 右の柱

    // 横ざん（ステップ）の描画
    ctx.fillStyle = VIEW_CONFIG.ladder.colorStep; // '#cbd5e1'
    const stepH = VIEW_CONFIG.ladder.stepHeight;  // 3
    for (let hy = l.y1 + VIEW_CONFIG.ladder.stepInterval; hy < l.y2; hy += VIEW_CONFIG.ladder.stepInterval) {
        ctx.fillRect(l.x, hy, ladderW, stepH);
    }
});
}

function drawPlayerObj(p, isMe, id) {
    if (!p) return;

    // 🌟 チャンネルチェックの門番
    if (!isMe && typeof hero !== 'undefined') {
        const myChan = hero.channel || 1;
        const opChan = p.channel || 1;
        if (opChan !== myChan) return;
    }

    // 1. 🎭 キャラクター設定の決定
    let g = isMe ? (typeof selectedGroup !== 'undefined' ? selectedGroup : 0) : (p.model_id !== undefined ? p.model_id : (p.group || 0));
    let v = isMe ? (typeof selectedCharVar !== 'undefined' ? selectedCharVar : 1) : (p.charVar !== undefined ? p.charVar : 1);

    // 🌟 アバター装備中の見た目があれば g, v を優先上書き
    const activeAvatarVisual = (p && p.avatarVisual)
        ? p.avatarVisual
        : ((isMe && typeof hero !== 'undefined' && hero.avatarVisual) ? hero.avatarVisual : null);

    if (activeAvatarVisual) {
        if (activeAvatarVisual.groupIndex !== null && activeAvatarVisual.groupIndex !== undefined) {
            g = Number(activeAvatarVisual.groupIndex);
        }
        if (activeAvatarVisual.charIndex !== null && activeAvatarVisual.charIndex !== undefined) {
            v = Number(activeAvatarVisual.charIndex);
        }
    }

    // 🌟 ロードチェック：g, v の組み合わせが未ロードなら実行
    if (!playerSprites[g] || !playerSprites[g][v]) {
        loadCharFrames(g, v);
    }

    // 2. 🎨 描画準備
    const visualData = calculatePlayerVisuals(p, g, isMe);

    // 3. 🖼️ 表示する画像の決定
    const currentImg = getPlayerCurrentImg(p, g, v, frame, sprites, playerSprites, isMe);

    // 4. 🖼️ 描画
    if (currentImg && !(p.invincible > 0 && Math.floor(frame / 4) % 2 === 0)) {
        renderPlayerSprite(ctx, p, currentImg, visualData);
    } else if (!isMe) {
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillText("Loading image...", p.x, p.y - 10);
    }

    // 5. 📊 UI（HPバーと名前）の描画
    const pW = VIEW_CONFIG.player.hitboxW;
    drawPlayerUI(ctx, p, isMe, pW, frame);
}

// ============================================================
// :::CALCULATE_PLAYER_VISUALS::: 📏 キャラクター描画座標の計算
// ============================================================
/**
 * 役割：
 * - ヒットボックス座標(p.x, p.y)からの描画基準点算出
 * - キャラクターグループ(g)ごとのオフセット調整（見た目のズレ補正）
 * - 地面判定(groundThreshold)に基づく微細な高さ補正
 * - 描画用データオブジェクト（drawX, drawY, drawW, drawH）の生成
 */
function calculatePlayerVisuals(p, g, isMe) {
    const drawW = VIEW_CONFIG.player.drawW;
    const drawH = VIEW_CONFIG.player.drawH;
    const pW = VIEW_CONFIG.player.hitboxW;
    const pH = VIEW_CONFIG.player.hitboxH;

    // 足元の高さ調整ロジックを継承
    let footOffset = VIEW_CONFIG.player.visualOffset + (VIEW_CONFIG.groupOffsets[g] || 0);
    if (p.y > VIEW_CONFIG.groundThreshold) footOffset += VIEW_CONFIG.player.groundExtraOffset;

    const drawX = p.x + (pW / 2) - (drawW / 2);
    const drawY = p.y + pH - drawH + footOffset;

    return { drawX, drawY, drawW, drawH };
}

// ============================================================
// :::RENDER_PLAYER_SPRITE::: 🖌️ スプライト画像のCanvas転写処理
// ============================================================
function renderPlayerSprite(ctx, p, img, vData) {
    if (!img || !img.complete) return;

    const drawFocusBrackets = (target, timeMs = performance.now(), options = {}) => {
        if (!ctx || !target) return;

        const x = target.x ?? (target.cx - (target.width || 48) / 2);
        const y = target.y ?? (target.cy - (target.height || 48) / 2);
        const w = target.width ?? 48;
        const h = target.height ?? 48;

        const pulse = Math.sin(timeMs * 0.008) * 1.5;
        const pad = (options.padding ?? 3) + pulse;

        const left = x - pad;
        const top = y - pad;
        const right = x + w + pad;
        const bottom = y + h + pad;

        const bracketLen = Math.max(8, Math.min(w, h) * 0.26);
        const mainColor = options.color ?? '#ffd166';
        const shadowColor = options.shadowColor ?? 'rgba(0, 10, 20, 0.85)';

        ctx.save();
        ctx.lineCap = 'square';
        ctx.lineJoin = 'miter';

        ctx.fillStyle = options.fillColor ?? 'rgba(255, 209, 102, 0.08)';
        ctx.fillRect(left, top, right - left, bottom - top);

        const strokeBrackets = (lineWidth, strokeStyle, glowBlur = 0, glowColor = mainColor) => {
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = strokeStyle;
            ctx.shadowBlur = glowBlur;
            ctx.shadowColor = glowColor;

            ctx.beginPath();
            // 左上 ⌜
            ctx.moveTo(left, top + bracketLen);
            ctx.lineTo(left, top);
            ctx.lineTo(left + bracketLen, top);

            // 右上 ⌝
            ctx.moveTo(right - bracketLen, top);
            ctx.lineTo(right, top);
            ctx.lineTo(right, top + bracketLen);

            // 左下 ⌞
            ctx.moveTo(left, bottom - bracketLen);
            ctx.lineTo(left, bottom);
            ctx.lineTo(left + bracketLen, bottom);

            // 右下 ⌟
            ctx.moveTo(right - bracketLen, bottom);
            ctx.lineTo(right, bottom);
            ctx.lineTo(right, bottom - bracketLen);

            ctx.stroke();
        };

        strokeBrackets(4, shadowColor, 0);
        strokeBrackets(2, mainColor, 10, mainColor);

        ctx.restore();
    };

    ctx.save();

    // --- 🌟 無敵状態（ゴッドモード）なら半透明にする ---
    if (p.isInvincible) {
        ctx.globalAlpha = 0.5; // 0.0（完全透明）～ 1.0（不透明）でお好みで調整
    }

    // --- 🌟 視認性向上：グロー（影・縁取り）設定 ---
    ctx.shadowColor = "rgba(255, 255, 255, 1.0)"; 
    ctx.shadowBlur = 3;                       
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    // -------------------------------------------------

    if (p.dir === -1) {
        // 反転描画
        ctx.translate(vData.drawX + vData.drawW / 2, vData.drawY + vData.drawH / 2);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -vData.drawW / 2, -vData.drawH / 2, vData.drawW, vData.drawH);
    } else {
        // 通常描画
        ctx.drawImage(img, vData.drawX, vData.drawY, vData.drawW, vData.drawH);
    }

    ctx.restore();

    // 🎯 プレイヤー（自キャラ・他ユーザー）オンマウス時の鍵かっこ枠描画（余白除外）
    if (
        typeof mouseX === 'number' &&
        typeof mouseY === 'number' &&
        vData &&
        typeof vData.drawX === 'number' &&
        typeof vData.drawY === 'number' &&
        typeof vData.drawW === 'number' &&
        typeof vData.drawH === 'number'
    ) {
        const isOverOnlineList = (
            typeof window.isPointInOnlineList === 'function' &&
            window.isPointInOnlineList(mouseX, mouseY)
        );

        if (!isOverOnlineList) {
            let left = vData.drawX;
            let right = vData.drawX + vData.drawW;
            let top = vData.drawY;
            let bottom = vData.drawY + vData.drawH;

            const boundsRatio = (typeof getSpriteOpaqueBoundsRatio === 'function')
                ? getSpriteOpaqueBoundsRatio(img)
                : null;

            if (boundsRatio) {
                const shouldFlip = (p.dir === -1);
                const rLeft = shouldFlip ? (1 - boundsRatio.right) : boundsRatio.left;
                const rRight = shouldFlip ? (1 - boundsRatio.left) : boundsRatio.right;

                left = Math.round(vData.drawX + vData.drawW * rLeft);
                right = Math.round(vData.drawX + vData.drawW * rRight);
                top = Math.round(vData.drawY + vData.drawH * boundsRatio.top);
                bottom = Math.round(vData.drawY + vData.drawH * boundsRatio.bottom);
            } else {
                left = Math.round(left);
                right = Math.round(right);
                top = Math.round(top);
                bottom = Math.round(bottom);
            }

            if (mouseX >= left && mouseX <= right && mouseY >= top && mouseY <= bottom) {
                const isSelf = (typeof hero !== 'undefined' && p === hero) || Boolean(p.isMe);
                drawFocusBrackets(
                    {
                        x: left,
                        y: top,
                        width: Math.max(8, right - left),
                        height: Math.max(8, bottom - top)
                    },
                    performance.now(),
                    isSelf
                        ? {
                            color: '#ffd166',
                            fillColor: 'rgba(255, 209, 102, 0.08)'
                        }
                        : {
                            color: '#7ef9a9',
                            fillColor: 'rgba(126, 249, 169, 0.08)'
                        }
                );
            }
        }
    }
}

/**
 * 文字列から固有の数値を生成するハッシュ関数
 * キャラクターごとに異なるオフセット値を生み出すために使用します
 */
function hashCode(str) {
    let hash = 0;
    if (!str || str.length === 0) return hash;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // 32bit 整数に変換
    }
    return Math.abs(hash);
}

window.deathStates = {};

// ============================================================
// :::GET_PLAYER_CURRENT_IMG::: 🎬 アニメーション状態解析と画像特定
// ============================================================
/**
 * 役割：
 * - 状態管理の優先順位判定（攻撃 > ハシゴ > 無敵 > ジャンプ > 移動 > 待機）
 * - 状態に応じたフレームアニメーションの計算（イージング調整やループ計算）
 * - キャラクターデータ(playerSprites)と共通リソース(sprites)の統合
 * - 各種状態での描画フォールバック（画像が取得できない場合の安全対策）
 */
function getPlayerCurrentImg(p, g, v, frame, sprites, playerSprites, isMe) {
    // 🌟 速度の取得を安定化
    const speed = isMe ? (typeof hero !== 'undefined' ? hero.vx : 0) : (p.vx || 0);
    const isMoving = Math.abs(speed) > 0.1;
    const isGrounded = !p.jumping;

    // 引数として渡された g と v を使ってデータにアクセス
    const characterData = (playerSprites[g] && playerSprites[g][v]);
	
	// --- 0. 👻 死亡中 ---
    if (p.hp <= 0) {
        const frames = characterData?.["Dead"];
        if (frames && frames.length > 0) {
            
            // 💡 修正：p.id をキーにして deathStates に記録する
            if (!window.deathStates[p.id]) {
                window.deathStates[p.id] = frame; 
            }

            // 経過時間を計算
            const deathDuration = frame - window.deathStates[p.id];
            
            // アニメーション速度（3 を変更して調整）
            const animIdx = Math.floor(deathDuration / 3);
            
            // 最後まで行ったらそのコマで固定
            const idx = Math.min(animIdx, frames.length - 1);
            
            return frames[idx];
        }
        return sprites.playerA; 
    } else {
        // 💡 修正：生きている場合は、念のため死亡記録を消しておく
        // これで復活した時にまた最初から再生されます
        if (window.deathStates[p.id]) {
            delete window.deathStates[p.id];
        }
    }

    // --- 1. ⚔️ 攻撃中 (最優先) ---
    if (p.isAttacking > 0) {
        const frames = characterData ? characterData["Hit"] : null;
        if (frames && frames.length > 0) {
            const maxDuration = 40; 
            const currentStep = Math.max(0, maxDuration - p.isAttacking);
            let progress = currentStep / maxDuration;

            // 🌟 緩急（イージング）の調整
            let easingProgress = Math.pow(progress, 1.2); 

            let atkIdx = Math.floor(easingProgress * (frames.length - 1));
            atkIdx = Math.max(0, Math.min(atkIdx, frames.length - 1));

            return frames[atkIdx];
        }
    }

    // --- 2. 🌀 ダウン（ロール）中 ---
    /*
    if (p.isDown) {
        return AnimUtils.getFrame(characterData?.["Roll"], 0, sprites.playerDown);
    }
    */

    // --- 3. 🪜 ハシゴ登り ---
if (p.climbing) {
    const frames = characterData?.["Fly"];
    const isMovingClimb = (Math.abs(p.vy || 0) > 0.1);

    // 🌟 オンオフ切り替え用のフラグ（trueなら常にアニメーション、falseなら停止時は0コマ目で固定）
    const ALWAYS_ANIMATE_CLIMB = true; 

    const idx = (ALWAYS_ANIMATE_CLIMB || isMovingClimb) 
        ? AnimUtils.getIdx(frame, 5, frames?.length || 0) 
        : 0;

    return AnimUtils.getFrame(frames, idx, sprites.playerClimb[0]);
}

    // --- 4. 💫 無敵（スタン）状態 ---
    if (p.invincible > 0 && !p.isInvincible) {
        const frames = characterData?.["Stuned"];
        return AnimUtils.getFrame(frames, AnimUtils.getIdx(frame, 3, frames?.length || 0), sprites.playerA);
    }

    // --- 5. 🚀 ジャンプ中（空中） ---
    if (!isGrounded) {
        const frames = characterData?.["Jump"];
        const jf = p.jumpFrame || 0;
        const jumpIdx = (p.vy < 0) ? (Math.floor(jf / 6) % 10) : (10 + (Math.floor(jf / 6) % 10));
        return AnimUtils.getFrame(frames, jumpIdx, sprites.playerA);
    }

    // --- 6. 🏃 移動中 (歩き) ---
    if (isMoving) {
        return AnimUtils.getFrame(characterData?.["Walk"], AnimUtils.getIdx(frame, 1, characterData?.["Walk"]?.length || 0), sprites.playerA);
    }

    // --- 7. 🧘 待機状態 (Idle) ---
    const frames = characterData?.["Idle"];
    
    // 💡 昔のメイプルのようにキャラごとに待機モーションのタイミングをバラつかせるため、
    // キャラクターの固有ID（p.idや名前など）をハッシュ化した値をオフセットとして加算します。
    // （※お使いの環境のプレイヤーブルオブジェクト構造に合わせて `p.id` の部分は適宜書き換えてください）
    const uniqueId = p.id || (g + "_" + v); // IDがない場合はグループと番号から生成
    const offset = hashCode(String(uniqueId));
    
    return AnimUtils.getFrame(
        frames, 
        AnimUtils.getIdx(frame + offset, 6, frames?.length || 0), 
        sprites.playerA
    );

    // 最終バックアップ
    return sprites.playerA;
}

// ★ バッジ用の画像オブジェクトを生成して読み込みます
// 💡 const ではなく window.badgeImg にする
window.badgeImg = new Image();
window.isBadgeLoaded = false; 

window.badgeImg.onload = () => { 
    window.isBadgeLoaded = true; 
};
window.badgeImg.src = '//imglive.net/badge.png';

// ============================================================
// :::PLAYER_NAME_STYLE::: ✨ プレイヤー名装飾設定
// ============================================================
// 'default' / 'gold' / 'neon' / 'sakura' / 'crimson'
let PLAYER_NAME_STYLE_PRESET = 'default';

const PLAYER_NAME_STYLES = {
    default: {
        bgFill: 'rgba(0, 0, 0, 0.5)',
        borderColor: null,
        textColor: ({ currentOnline }) => (currentOnline ? '#ffd700' : '#ffffff'),
        strokeColor: null,
        strokeWidth: 0,
        glowColor: null,
        glowBlur: 0
    },
    gold: {
        bgFill: 'rgba(28, 20, 4, 0.72)',
        borderColor: 'rgba(250, 204, 21, 0.65)',
        textColor: '#fef08a',
        strokeColor: 'rgba(120, 53, 15, 0.9)',
        strokeWidth: 3,
        glowColor: 'rgba(250, 204, 21, 0.75)',
        glowBlur: 8
    },
    neon: {
        bgFill: 'rgba(8, 20, 38, 0.78)',
        borderColor: 'rgba(56, 189, 248, 0.7)',
        textColor: '#e0f2fe',
        strokeColor: 'rgba(2, 132, 199, 0.85)',
        strokeWidth: 2.5,
        glowColor: '#38bdf8',
        glowBlur: 10
    },
    sakura: {
        bgFill: 'rgba(38, 12, 26, 0.72)',
        borderColor: 'rgba(244, 114, 182, 0.65)',
        textColor: '#fce7f3',
        strokeColor: 'rgba(157, 23, 77, 0.85)',
        strokeWidth: 2.5,
        glowColor: 'rgba(244, 114, 182, 0.7)',
        glowBlur: 7
    },
    crimson: {
        bgFill: 'rgba(35, 7, 10, 0.82)',
        borderColor: 'rgba(248, 113, 113, 0.75)',
        textColor: '#fecaca',
        strokeColor: 'rgba(127, 29, 29, 0.95)',
        strokeWidth: 3,
        glowColor: '#ef4444',
        glowBlur: 9
    },
    emerald: {
        bgFill: 'rgba(6, 28, 20, 0.76)',
        borderColor: 'rgba(52, 211, 153, 0.68)',
        textColor: '#d1fae5',
        strokeColor: 'rgba(6, 95, 70, 0.9)',
        strokeWidth: 2.5,
        glowColor: 'rgba(16, 185, 129, 0.75)',
        glowBlur: 8
    },
    amethyst: {
        bgFill: 'rgba(24, 10, 42, 0.78)',
        borderColor: 'rgba(192, 132, 252, 0.7)',
        textColor: '#f3e8ff',
        strokeColor: 'rgba(88, 28, 135, 0.92)',
        strokeWidth: 2.5,
        glowColor: 'rgba(168, 85, 247, 0.78)',
        glowBlur: 9
    },
    silver: {
        bgFill: 'rgba(24, 28, 36, 0.76)',
        borderColor: 'rgba(203, 213, 225, 0.68)',
        textColor: '#f8fafc',
        strokeColor: 'rgba(51, 65, 85, 0.92)',
        strokeWidth: 2.5,
        glowColor: 'rgba(226, 232, 240, 0.65)',
        glowBlur: 7
    },
    amber: {
        bgFill: 'rgba(36, 17, 4, 0.76)',
        borderColor: 'rgba(251, 146, 60, 0.68)',
        textColor: '#ffedd5',
        strokeColor: 'rgba(154, 52, 18, 0.92)',
        strokeWidth: 3,
        glowColor: 'rgba(249, 115, 22, 0.75)',
        glowBlur: 8
    },
    ice: {
        bgFill: 'rgba(7, 24, 44, 0.76)',
        borderColor: 'rgba(125, 211, 252, 0.72)',
        textColor: '#f0f9ff',
        strokeColor: 'rgba(3, 105, 161, 0.88)',
        strokeWidth: 2.5,
        glowColor: 'rgba(186, 230, 253, 0.8)',
        glowBlur: 9
    },
    obsidian: {
        bgFill: 'rgba(10, 10, 14, 0.88)',
        borderColor: 'rgba(148, 163, 184, 0.45)',
        textColor: '#e2e8f0',
        strokeColor: 'rgba(15, 23, 42, 0.98)',
        strokeWidth: 3,
        glowColor: 'rgba(148, 163, 184, 0.35)',
        glowBlur: 5
    }
};

function setPlayerNameStyle(presetName) {
    if (PLAYER_NAME_STYLES[presetName]) {
        PLAYER_NAME_STYLE_PRESET = presetName;
    }
    return PLAYER_NAME_STYLE_PRESET;
}

const RING_ITEMS = new Set([
    'ring_silver',
    'ring_amber',
    'ring_amethyst',
    'ring_crimson',
    'ring_emerald',
    'ring_gold',
    'ring_ice',
    'ring_neon',
    'ring_obsidian',
    'ring_sakura'
]);

function isAnyRingEquipped(p, isMe, targetRings = RING_ITEMS) {
    const target = isMe ? ((typeof hero !== 'undefined' && hero) ? hero : p) : p;
    if (!target) return false;

    const ringSet = (targetRings instanceof Set)
        ? targetRings
        : new Set(Array.isArray(targetRings) ? targetRings : [targetRings]);

    const matchesRing = (entry) => {
        if (!entry) return false;

        if (typeof entry === 'string') {
            return ringSet.has(entry) || entry.startsWith('ring_');
        }

        if (typeof entry === 'object') {
            const candidates = [
                entry.id,
                entry.item_id,
                entry.itemId,
                entry.code,
                entry.name
            ];
            if (candidates.some((v) => v !== undefined && v !== null && ringSet.has(String(v)))) {
                return true;
            }
            if (entry.category === 'ring') {
                return true;
            }
            if (typeof entry.name === 'string' && entry.name.startsWith('ring_')) {
                return true;
            }
        }

        return false;
    };

    const eq = target.equipped ?? target.equipment ?? target.equip ?? null;
    if (!eq) return false;

    if (Array.isArray(eq)) {
        return eq.some(matchesRing);
    }

    if (typeof eq === 'object') {
        return Object.values(eq).some(matchesRing);
    }

    return false;
}

// 既存の関数名で呼び出している箇所がある場合の後方互換ラッパー
function isRingEmeraldEquipped(p, isMe) {
    return isAnyRingEquipped(p, isMe, RING_ITEMS);
}

// ============================================================
// :::PLAYER_NAME_STYLE_CMD::: 💬 /namestyle チャットコマンド処理
// ============================================================
function handlePlayerNameStyleCommand(text) {
    if (typeof text !== 'string') return false;

    const trimmed = text.trim();
    const match = trimmed.match(/^\/namestyle(?:\s+(\S+))?$/i);
    if (!match) return false;

    const keys = Object.keys(PLAYER_NAME_STYLES);
    const arg = match[1] ? match[1].toLowerCase() : null;

    if (!arg) {
        const currentIdx = keys.indexOf(PLAYER_NAME_STYLE_PRESET);
        const nextKey = keys[(currentIdx + 1) % keys.length];
        setPlayerNameStyle(nextKey);
        return true;
    }

    if (arg === 'list' || arg === 'help') {
        console.log('✨ 利用可能な名前スタイル:', keys.join(', '));
        return true;
    }

    if (PLAYER_NAME_STYLES[arg]) {
        setPlayerNameStyle(arg);
        return true;
    }

    console.warn(`⚠️ 不明な名前スタイルです: "${arg}"（利用可能: ${keys.join(', ')}）`);
    return true;
}

// ============================================================
// :::DRAW_PLAYER_UI::: 🏷️ キャラクター頭上UI（HPバー・名前）の表示
// ============================================================
const RING_STYLE_MAP = {
    '30001': 'silver',
    '30002': 'amber',
    '30003': 'amethyst',
    '30004': 'crimson',
    '30005': 'emerald',
    '30006': 'gold',
    '30007': 'ice',
    '30008': 'neon',
    '30009': 'obsidian',
    '30010': 'sakura',
    ring_silver: 'silver',
    ring_amber: 'amber',
    ring_amethyst: 'amethyst',
    ring_crimson: 'crimson',
    ring_emerald: 'emerald',
    ring_gold: 'gold',
    ring_ice: 'ice',
    ring_neon: 'neon',
    ring_obsidian: 'obsidian',
    ring_sakura: 'sakura'
};

function resolveEquippedRingStyleKey(p, isMe) {
    const target = isMe ? ((typeof hero !== 'undefined' && hero) ? hero : p) : p;
    if (!target) return null;

    const eq = target.equipped ?? target.equipment ?? target.equip ?? null;
    if (!eq) return null;

    const entries = Array.isArray(eq) ? eq : Object.values(eq);

    for (const entry of entries) {
        if (!entry) continue;

        if (typeof entry === 'string') {
            if (RING_STYLE_MAP[entry]) return RING_STYLE_MAP[entry];
            if (entry.startsWith('ring_')) {
                const suffix = entry.slice('ring_'.length);
                if (typeof PLAYER_NAME_STYLES !== 'undefined' && PLAYER_NAME_STYLES[suffix]) {
                    return suffix;
                }
            }
        } else if (typeof entry === 'object') {
            const keys = [entry.id, entry.item_id, entry.itemId, entry.code, entry.name];
            for (const k of keys) {
                if (k !== undefined && k !== null && RING_STYLE_MAP[String(k)]) {
                    return RING_STYLE_MAP[String(k)];
                }
            }
            if (typeof entry.name === 'string' && entry.name.startsWith('ring_')) {
                const suffix = entry.name.slice('ring_'.length);
                if (typeof PLAYER_NAME_STYLES !== 'undefined' && PLAYER_NAME_STYLES[suffix]) {
                    return suffix;
                }
            }
        }
    }

    return null;
}

function drawPlayerUI(ctx, p, isMe, pW, frame) {

    // 💡 自分(isMe)なら hero を、他人なら p を参照するステータス判定
    const currentLinked = isMe ? (typeof hero !== 'undefined' && hero.isLinked) : (p.isLinked || false);
    const currentOnline = isMe ? (typeof hero !== 'undefined' && hero.isOnline) : (p.isOnline || false);

    // --- 1. HPバーの描画 (自分以外のプレイヤーのみ表示) ---
    if (!isMe) {
        const barW = VIEW_CONFIG.hpBar.width; 
        const barH = VIEW_CONFIG.hpBar.height;
        
        const barX = p.x + (VIEW_CONFIG.player.hitboxW / 2) - (barW / 2);
        
        const currentBaseY = (p.y > VIEW_CONFIG.groundThreshold) 
            ? VIEW_CONFIG.groundY 
            : (p.y + VIEW_CONFIG.player.drawH * 0.4);
        
        const currentDrawH = 60; 
        const barY = currentBaseY - currentDrawH - (p.jumpY || 0) - 25;
        
        const hpRate = Math.max(0, Math.min(1, p.hp / 100));
        let hpColor = (hpRate <= 0.2) ? "#ff0000" : (hpRate <= 0.5 ? "#ffff00" : "#00ff00");
        
        ctx.fillStyle = "black";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        
        ctx.fillStyle = hpColor;
        ctx.fillRect(barX, barY, barW * hpRate, barH);
    }

    // --- 2. 装飾プリセットと表示名の決定 ---
    const ringStyleKey = resolveEquippedRingStyleKey(p, isMe);
    const activeStyleKey = (ringStyleKey && PLAYER_NAME_STYLES[ringStyleKey])
        ? ringStyleKey
        : PLAYER_NAME_STYLE_PRESET;
    const styleCfg = PLAYER_NAME_STYLES[activeStyleKey] || PLAYER_NAME_STYLES.default;
    const rawName = p.name || "Player";
    
    // フォントの設定
    ctx.font = `bold ${VIEW_CONFIG.playerName.fontSize} Arial`;
    
    const imgW = 16;
    const imgH = 16;
    
    const badgeW = currentLinked ? (imgW + 4) : 0;
    const nameWidth = ctx.measureText(rawName).width;
    
    // 背景帯の合計幅
    const totalW = nameWidth + badgeW + VIEW_CONFIG.playerName.paddingW;
    
    // 名前のベース位置を計算
    let nameY = p.y + ((p.y > VIEW_CONFIG.groundThreshold) 
        ? VIEW_CONFIG.playerName.offsetY_ground 
        : VIEW_CONFIG.playerName.offsetY_air) - 5;
    
    if (nameY < VIEW_CONFIG.playerName.safeMargin) {
        nameY = VIEW_CONFIG.playerName.safeMargin;
    }
    
    // --- 3. 角丸の背景＆枠線を描画 ---
    const bgX = p.x + pW / 2 - totalW / 2;
    const bgH = 22;
    const bgY = nameY - 12;
    const bgW = totalW;
    const radius = 4;

    ctx.save();
    ctx.fillStyle = styleCfg.bgFill || "rgba(0, 0, 0, 0.5)";
    ctx.beginPath();
    ctx.moveTo(bgX + radius, bgY);
    ctx.lineTo(bgX + bgW - radius, bgY);
    ctx.quadraticCurveTo(bgX + bgW, bgY, bgX + bgW, bgY + radius);
    ctx.lineTo(bgX + bgW, bgY + bgH - radius);
    ctx.quadraticCurveTo(bgX + bgW, bgY + bgH, bgX + bgW - radius, bgY + bgH);
    ctx.lineTo(bgX + radius, bgY + bgH);
    ctx.quadraticCurveTo(bgX, bgY + bgH, bgX, bgY + bgH - radius);
    ctx.lineTo(bgX, bgY + radius);
    ctx.quadraticCurveTo(bgX, bgY, bgX + radius, bgY);
    ctx.closePath();
    ctx.fill();

    if (styleCfg.borderColor) {
        ctx.strokeStyle = styleCfg.borderColor;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    ctx.restore();
    
    // --- 4. バッジ画像と名前テキストの描画 ---
    let currentX = p.x + pW / 2 - totalW / 2 + (VIEW_CONFIG.playerName.paddingW / 2);
    
    ctx.textBaseline = "middle";
    const centerY = bgY + (bgH / 2);

    if (currentLinked && window.badgeImg && (window.badgeImg.complete || window.isBadgeLoaded)) {
        ctx.drawImage(window.badgeImg, currentX, centerY - (imgH / 2), imgW, imgH);
        currentX += imgW + 4; 
    }
    
    // --- 5. 名前のテキスト描画（縁取り・グロー対応） ---
    const resolvedTextColor = (typeof styleCfg.textColor === 'function')
        ? styleCfg.textColor({ p, isMe, currentOnline, currentLinked })
        : (styleCfg.textColor || (currentOnline ? "#ffd700" : "#ffffff"));

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    if (styleCfg.glowColor && styleCfg.glowBlur > 0) {
        ctx.shadowColor = styleCfg.glowColor;
        ctx.shadowBlur = styleCfg.glowBlur;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    }

    if (styleCfg.strokeColor && styleCfg.strokeWidth > 0) {
        ctx.strokeStyle = styleCfg.strokeColor;
        ctx.lineWidth = styleCfg.strokeWidth;
        ctx.lineJoin = 'round';
        ctx.strokeText(rawName, currentX, centerY - 1);
    }

    ctx.fillStyle = resolvedTextColor;
    // 調整2026-9-2
    ctx.fillText(rawName, currentX, centerY - 1);
    ctx.restore();
    
    // 他の描画に影響を与えないようベースラインをデフォルトに戻す
    ctx.textBaseline = "alphabetic";
}

// モンスターの数を保持する変数（ファイルの先頭付近で安全に初期化）
if (typeof window.lastEnemyCount === 'undefined') {
    window.lastEnemyCount = 0;
}

// 🌟 ファイルの先頭（drawEnemiesの外）に置いておくメモ帳
if (typeof window.enemyAuraCache === 'undefined') {
    window.enemyAuraCache = {};
}

/**
 * 🕰️ アナログ時計のなかにデジタル表記（HH:MM）を融合させた描画関数（ログイン間ハイライト対応版）
 * @param {CanvasRenderingContext2D} ctx 
 * @param {number} x 配置するX座標
 * @param {number} y 配置するY座標
 * @param {number} size 時計ボックス全体のサイズ（デフォルト72px）
 */
function drawBarMatchedAnalogClock(ctx, x, y, size = 72) {
    if (typeof ctx === 'undefined') return;

    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    ctx.save();

    // 1. ボックスの外枠と背景
    const radius = size / 2 - 5;

    const bgGrad = ctx.createLinearGradient(x, y, x, y + size);
    bgGrad.addColorStop(0, "rgba(30, 41, 59, 0.95)");
    bgGrad.addColorStop(1, "rgba(15, 23, 42, 0.95)");

    ctx.fillStyle = bgGrad;
    ctx.strokeStyle = "rgba(100, 116, 139, 0.8)";
    ctx.lineWidth = 1.5;

    const boxRadius = 6;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, size, size, boxRadius);
    } else {
        ctx.rect(x, y, size, size);
    }
    ctx.fill();
    ctx.stroke();

    // 2. 時計の中心座標
    const centerX = x + size / 2;
    const centerY = y + size / 2;

    // 3. 文字盤の目盛り（12, 3, 6, 9時）
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        const innerR = radius - 7;
        const outerR = radius - 2;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(angle) * innerR, centerY + Math.sin(angle) * innerR);
        ctx.lineTo(centerX + Math.cos(angle) * outerR, centerY + Math.sin(angle) * outerR);
        ctx.stroke();
    }

    // 4. 針の角度計算
    const secondAngle = (seconds * Math.PI) / 30 - Math.PI / 2;
    const minuteAngle = (minutes * Math.PI) / 30 + (seconds * Math.PI) / 1800 - Math.PI / 2;
    const hourAngle = ((hours % 12) * Math.PI) / 6 + (minutes * Math.PI) / 360 - Math.PI / 2;

    // 🌟 【追加】ログイン時（またはセッション開始時）の短針の位置と現在の短針の間のエリアに色を塗る
    // ※ グローバル変数などにログイン時の時間が保存されていればそれを使用（例: window.loginHour）
    // なければ初回実行時の時間を自動でログイン時として保持します
    if (typeof window.loginHour === 'undefined') {
        window.loginHour = hours; 
    }
    
    // ログイン時の短針の角度を計算
    const loginHourAngle = ((window.loginHour % 12) * Math.PI) / 6 - Math.PI / 2;

    // ログイン時の角度から現在の短針の角度までを扇状にハイライト
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    const highlightRadius = radius * 0.45; // 時針が届く長さに合わせる
    ctx.arc(centerX, centerY, highlightRadius, loginHourAngle, hourAngle, false);
    ctx.closePath();
    
    // 半透明の黄金色のハイライトで塗りつぶし
    ctx.fillStyle = "rgba(250, 204, 21, 0.2)"; 
    ctx.fill();

    // 縁取りに少しだけラインを入れて美しく見せる
    ctx.strokeStyle = "rgba(250, 204, 21, 0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // 時針
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(hourAngle) * (radius * 0.45), centerY + Math.sin(hourAngle) * (radius * 0.45));
    ctx.stroke();

    // 分針
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(minuteAngle) * (radius * 0.7), centerY + Math.sin(minuteAngle) * (radius * 0.7));
    ctx.stroke();

    // 秒針（赤のアクセント）
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(secondAngle) * (radius * 0.8), centerY + Math.sin(secondAngle) * (radius * 0.8));
    ctx.stroke();

    // 中心ポッチ
    ctx.beginPath();
    ctx.arc(centerX, centerY, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();

    // 🌟 5. デジタル表記の追加（文字盤の下部に小さく HH:MM を表示）
    const dispHours = String(hours).padStart(2, '0');
    const dispMinutes = String(minutes).padStart(2, '0');
    const timeText = `${dispHours}:${dispMinutes}`;

    ctx.font = "bold 10px 'Segoe UI', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // 読みやすくするためにテキストの背景にわずかに暗い帯または影を引く
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.fillRect(centerX - 18, centerY + (radius * 0.35), 36, 14);

    ctx.fillStyle = "#38bdf8"; // デジタル部分はスカイブルーで計器感アップ
    ctx.fillText(timeText, centerX, centerY + (radius * 0.35) + 7);

    ctx.restore();
}

// ============================================================
// ⚙️ 【設定】オーラの有効/無効をここで一発切り替え
// ============================================================
const ENABLE_ENEMY_AURAS = true; // false にすればオーラ機能を丸ごとOFFにできます

// ============================================================
// 🌟 【変更】サーバーから送られてきた auraType をそのまま取得する関数
// ============================================================
function getOrAssignEnemyAura(en) {
    // サーバー（initMonsters）で決定され、通信で送られてきた en.auraType をそのまま使う！
    // データがない場合の安全策として 'none' を返す
    return (en && en.auraType) ? en.auraType : 'none';
}

// ============================================================
// 🎨 【別関数化】オーラのグロー描画を適用する関数
// ============================================================
function applyEnemyAuraEffect(auraType, drawFunction) {
    // 機能がOFF、または 'none' の場合はそのまま普通に描画する
    if (!ENABLE_ENEMY_AURAS || auraType === 'none') {
        drawFunction();
        return;
    }

    ctx.save();

    const baseAlpha = ctx.globalAlpha;
    if (baseAlpha <= 0) {
        ctx.restore();
        return;
    }

    // 🌟 オーラのカラー（CSSカラー）
    let glowColor = "#ffffff";
    if (auraType === 'gold') glowColor = "#ffcc00";
    else if (auraType === 'red') glowColor = "#ff4444";
    else if (auraType === 'blue') glowColor = "#00ccff";

    // 1. 背後にオーラの光（シャドウ）を落とす
    // ※光量を強くするため、不透明度を高めに調整（baseAlpha * 0.9）
    ctx.globalAlpha = baseAlpha * 0.9; 
    
    // ※光量を強くするため、shadowBlurを 10 から 20 に拡大して発光感をアップ
    ctx.shadowBlur = 20;
    ctx.shadowColor = glowColor;

    // 🌟 構造をそのまま踏襲：影のグロー効果を出すための1回目の描画
    ctx.save();
    drawFunction();
    ctx.restore();

    ctx.restore(); // 一度ここで状態を完全にリセット

    // 2. 最後に通常通り、くっきりとした本体を1回だけ描画する
    drawFunction();
}

function drawMonsterFocusBrackets(ctx, target, timeMs = performance.now(), options = {}) {
    if (!ctx || !target) return;

    const x = target.x ?? (target.cx - (target.width || 48) / 2);
    const y = target.y ?? (target.cy - (target.height || 48) / 2);
    const w = target.width ?? 48;
    const h = target.height ?? 48;

    const pulse = Math.sin(timeMs * 0.008) * 1.5;
    const pad = (options.padding ?? 5) + pulse;

    const left = x - pad;
    const top = y - pad;
    const right = x + w + pad;
    const bottom = y + h + pad;

    const bracketLen = Math.max(8, Math.min(w, h) * 0.26);
    const mainColor = options.color ?? '#5ef2ff';
    const shadowColor = options.shadowColor ?? 'rgba(0, 10, 20, 0.85)';

    ctx.save();
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';

    ctx.fillStyle = options.fillColor ?? 'rgba(94, 242, 255, 0.06)';
    ctx.fillRect(left, top, right - left, bottom - top);

    const strokeBrackets = (lineWidth, strokeStyle, glowBlur = 0, glowColor = mainColor) => {
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = strokeStyle;
        ctx.shadowBlur = glowBlur;
        ctx.shadowColor = glowColor;

        ctx.beginPath();
        // 左上 ⌜
        ctx.moveTo(left, top + bracketLen);
        ctx.lineTo(left, top);
        ctx.lineTo(left + bracketLen, top);

        // 右上 ⌝
        ctx.moveTo(right - bracketLen, top);
        ctx.lineTo(right, top);
        ctx.lineTo(right, top + bracketLen);

        // 左下 ⌞
        ctx.moveTo(left, bottom - bracketLen);
        ctx.lineTo(left, bottom);
        ctx.lineTo(left + bracketLen, bottom);

        // 右下 ⌟
        ctx.moveTo(right - bracketLen, bottom);
        ctx.lineTo(right, bottom);
        ctx.lineTo(right, bottom - bracketLen);

        ctx.stroke();
    };

    strokeBrackets(4, shadowColor, 0);
    strokeBrackets(2, mainColor, 10, mainColor);

    ctx.restore();
}

// ============================================================
// :::DRAW_ENEMIES::: 👾 敵キャラクターの全軍レンダリング管理
// ============================================================
/**
- 役割：
- - 生存・消滅状態の管理：フェードイン/アウト処理と死亡演出のトリガー
- - 状態演出：被ダメージ時の点滅（ノックバック演出）
- - 座標計算：浮遊系(Floating)と地上系(Grounded)で基準位置を切り替え
- - デバッグ支援：攻撃判定枠(Hitbox)の可視化とログ出力による描画エラー追跡
- - UI統合：敵HPバー(drawEnemyHPBar)の同期描画
 */
function drawEnemies(enemies, hero, frame) {

	window._enemyHitBoxes = [];
	
	// 2026-9-5停止
	//console.log("🎨 描画ループ開始！ 現在の敵の数:", enemies.length);
	
	// 🌟 10秒ごと（60FPSなら約600フレーム）にログを出す
    if (frame % 600 === 0) {
		// 停止 2026-9-24
        //console.log("--- ⏰ 10秒ごとの敵配列スナップショット ---");
        //console.table(enemies);
    }
	
	// 描画ループの中など
if (enemies.length !== window.lastEnemyCount) {

	window._enemyHitBoxes = [];
    //console.log(`⚠️ 敵の数が変化しました: ${window.lastEnemyCount} → ${enemies.length}`);
	const aliveEnemies = enemies.filter(e => e && e.alive);
	// 停止 2026-9-24
	//console.log("⚠️ 現在の生存している敵の数:", aliveEnemies.length);
	// もしここで 7 と出るなら、なぜ配列の長さが 8 なのに生きているのが 7 なのかがわかります
	// 停止 2026-9-24
	//console.log("死んでいる敵:", enemies.filter(e => !e.alive));
    window.lastEnemyCount = enemies.length;
}
	
	// --- 🚨 【強制可視化テスト】 🚨 ---
    // 画像もエフェクトも無視して、とりあえず赤い四角を強制描画する
    enemies.forEach(en => {
		// --- 🚨 【最終診断】 🚨 ---
        // 強制的に生存フラグを立てて、消える原因を探る
        if (!en.alive) {
             //console.log(`❌ ID:${en.id} が消えた理由: alive=${en.alive}, hp=${en.hp}, isFading=${en.isFading}`);
             //en.alive = true; // 強制的に生き返らせる
        }
        //ctx.save();
        //ctx.fillStyle = "red"; // モンスターの場所に赤い四角を描く
        //ctx.fillRect(en.x, en.y, 50, 50); 
        //ctx.restore();
    });
    // ----------------------------------
	
    enemies.forEach(en => {
	
		// 💡 🌟ここに強制ロードのチェックを仕込みます！
        if (en && en.id) {
            const enemyName = en.name || en.type; // 敵の名前またはタイプ
            const checkKey = enemyName + (en.action || 'Idle');
            
            // まだスプライト（画像配列）が存在しない、または空の場合
            if (!sprites[checkKey] || sprites[checkKey].length === 0) {
                // リロード直後などで消えている画像を今すぐロードする！
                loadSingleEnemyImages(en);
            }
        }
        
        // --- 1. 🛑 描画判定 ---
        if (!en.alive && !en.isFading) return;

        // --- 2. 💫 点滅エフェクト ---
        if (!en.isFading && Math.abs(en.kbV) > 2.0 && Math.floor(frame / 4) % 2 === 0) return;

        ctx.save();

        // --- 3. ✨ 透明度設定 ---
        if (en.isFading) {
            // 死亡演出中は deathFrame を使う
            ctx.globalAlpha = Math.max(0, 1 - (en.deathFrame / VIEW_CONFIG.enemy.deathAnimDuration));
        } else {
            // 🌟 修正：spawnAlpha ではなく opacity を使うように変更！
            // opacity があればそれを使う、なければ 1 (不透明) にする
            ctx.globalAlpha = (en.opacity !== undefined) ? en.opacity : 1;
        }

        // --- 4. 🖼️ 画像とサイズの準備 (footYを追加) ---
        let { img, drawW, drawH, footY } = getEnemyVisualData(en, sprites, frame, hero);

        const isMonsterType = (String(en.id).includes("Monster") || String(en.type).includes("Monster"));

        // 💀 死亡時ログ出力ロジック (既存を踏襲)
        if (en.isFading && isMonsterType) {
            const nameKey = en.name || en.type || "Monster";
            const deathKey = nameKey + "Death";
            const deathSprites = sprites[deathKey];
            
            if (en.deathFrame === 1) {
                let statusMsg = "";
                if (!deathSprites) statusMsg = `⚠️ [Error] ${deathKey} が sprites にありません (Name:${en.name})`;
                else if (deathSprites.length === 0) statusMsg = `⚠️ [Warning] ${deathKey} は空(0枚)です`;
                else statusMsg = `✅ [Info] ${deathKey} 再生開始 (${deathSprites.length}枚)`;
                
                if (typeof debugChat === 'function') debugChat(statusMsg);
                else if (typeof addChatLog === 'function') addChatLog(statusMsg, 'system');
                console.log(statusMsg);
            }
        }

        // --- 5. 📏 描画位置の計算と実行 ---
        if (img && img.complete && img.naturalWidth !== 0) {
            const baseX = en.x + en.w / 2;

            // 🌟 【修正：判定の強化】大文字小文字を区別せず 'monster16' かチェック
            const typeLower = String(en.type).toLowerCase();
            const isFloatingUnit = (typeLower === 'monster16');

            let baseY;
            if (isFloatingUnit) {
                // 🚀 浮遊系はサーバーの y 座標を信じ、地面吸着ロジックを完全にスルーする
                baseY = en.y + en.h;
            } else {
                // それ以外の地上系モンスター
                let enemyFootOffset = 0;
                if (en.y > VIEW_CONFIG.groundThreshold) {
                    enemyFootOffset = VIEW_CONFIG.groupOffsets[en.type] || -7;
                }

                // 地面基準か、空中（サーバーy）基準かを判定
const adjustedGroundY = VIEW_CONFIG.groundY - GROUND_LIFT_OFFSET;
baseY = (typeLower === 'monster3' || en.y > VIEW_CONFIG.groundThreshold)
    ? adjustedGroundY
    : (en.y + en.h + enemyFootOffset);
            }

            const finalY = baseY + (en.jumpY || 0);

            // 描画のガタつきを防ぐため、整数座標に丸める
            ctx.translate(Math.round(baseX), Math.round(finalY));
			
			const centerX = Math.round(baseX);
            const bottomY = Math.round(finalY);
            const topY = bottomY - (footY || drawH);

            // 🌟 反転判定を先に確定させてから余白除外枠を計算する
            let shouldFlip = (en.dir === 1);
            if (isMonsterType) shouldFlip = !shouldFlip;
			
			// 🌟 画像の余白を除いた実描画枠を計算
            const imgLeft = centerX - drawW / 2;
            const imgTop = bottomY - (footY || drawH);
            let hitLeft = imgLeft;
            let hitRight = imgLeft + drawW;
            let hitTop = topY;
            let hitBottom = bottomY;

            const boundsRatio = (typeof getSpriteOpaqueBoundsRatio === 'function')
                ? getSpriteOpaqueBoundsRatio(img)
                : null;
            if (boundsRatio) {
                const rLeft = shouldFlip ? (1 - boundsRatio.right) : boundsRatio.left;
                const rRight = shouldFlip ? (1 - boundsRatio.left) : boundsRatio.right;

                hitLeft = Math.round(imgLeft + drawW * rLeft);
                hitRight = Math.round(imgLeft + drawW * rRight);
                hitTop = Math.round(imgTop + drawH * boundsRatio.top);
                hitBottom = Math.round(imgTop + drawH * boundsRatio.bottom);
            }
			
            window._enemyHitBoxes.push({
                name: en.name || en.type || "Monster",
                left: hitLeft,
                right: hitRight,
                top: hitTop,
                bottom: hitBottom
            });

            if (shouldFlip) ctx.scale(-1, 1);

            // 🌟 オーラの決定と、別関数を使った描画のラップ
            const auraType = getOrAssignEnemyAura(en);

            applyEnemyAuraEffect(auraType, () => {
                // 🖼️ 画像の描画 (基準点 footY で位置を合わせる)
                ctx.drawImage(img, -drawW / 2, -footY, drawW, drawH);
            });

            // 🔍 【攻撃判定枠（Attack Box）】
            if (en.isAttackingHitFrame) {
                ctx.save();
                ctx.strokeStyle = "rgba(255, 0, 0, 0.8)";
                ctx.lineWidth = 2;
                let swordRange = 60; 
                ctx.strokeRect(-drawW / 2 + drawW * 0.5, -footY, swordRange, drawH);
                ctx.fillStyle = "rgba(255, 0, 0, 0.2)";
                ctx.fillRect(-drawW / 2 + drawW * 0.5, -footY, swordRange, drawH);
                ctx.restore();
            }

            // 🔍 【攻撃カウント表示】
            if (en.isAttacking > 0) {
                ctx.save();
                if (shouldFlip) ctx.scale(-1, 1);
                ctx.fillStyle = "#ffffff";
                ctx.strokeStyle = "#000000";
                ctx.lineWidth = 3;
                ctx.font = "bold 16px Arial";
                ctx.textAlign = "center";
                const countText = `AtkCount: ${en.isAttacking}`;
                ctx.strokeText(countText, 0, -footY - 30);
                ctx.fillText(countText, 0, -footY - 30);
                ctx.restore();
            }

        } else {
            if (en.isFading && isMonsterType && en.deathFrame === 1) {
                const failMsg = `❌ [Fail] ${en.type} 描画条件未達 (img exists: ${!!img})`;
                if (typeof debugChat === 'function') debugChat(failMsg);
                else if (typeof addChatLog === 'function') addChatLog(failMsg, 'system');
            }
        }

        ctx.restore();

        // 💥 共通デスエフェクト
        if (en.isFading && !isMonsterType) {
            if (typeof drawCommonDeathEffect === 'function') drawCommonDeathEffect(en);
        }

        // 🏥 HPバー描画
        drawEnemyHPBar(en, frame);
    });

    // オンラインリスト上にマウスがあるときはモンスターのホバー情報・枠・ポップを消去
    const isOverOnlineList = (
        typeof mouseX === 'number' &&
        typeof mouseY === 'number' &&
        typeof window.isPointInOnlineList === 'function' &&
        window.isPointInOnlineList(mouseX, mouseY)
    );

    if (isOverOnlineList) {
        window._hoveredEnemyInfo = null;
    } else if (typeof mouseX === 'number' && typeof mouseY === 'number' && Array.isArray(window._enemyHitBoxes)) {
        // マウス座標が現在フレームのどのモンスターエリア内にあるかを毎フレーム再判定
        // 重なり時は手前に描画された敵を優先するため後ろから検索
        let hitBox = null;
        for (let i = window._enemyHitBoxes.length - 1; i >= 0; i--) {
            const box = window._enemyHitBoxes[i];
            if (
                box &&
                mouseX >= box.left &&
                mouseX <= box.right &&
                mouseY >= box.top &&
                mouseY <= box.bottom
            ) {
                hitBox = box;
                break;
            }
        }

        if (hitBox) {
            window._hoveredEnemyInfo = {
                name: hitBox.name,
                left: hitBox.left,
                right: hitBox.right,
                top: hitBox.top,
                bottom: hitBox.bottom
            };

            // 🎯 オンマウス中のモンスターに四方鉤括弧（フォーカス枠）を描画
            drawMonsterFocusBrackets(
                ctx,
                {
                    x: hitBox.left,
                    y: hitBox.top,
                    width: hitBox.right - hitBox.left,
                    height: hitBox.bottom - hitBox.top
                },
                performance.now()
            );
        } else {
            window._hoveredEnemyInfo = null;
        }
    }

    // 👇 ここからステップ3の名前枠描画を追加
    if (!isOverOnlineList && window._hoveredEnemyInfo && typeof mouseX === 'number' && typeof mouseY === 'number') {
        const label = `👾 ${window._hoveredEnemyInfo.name}`;

        ctx.save();
        ctx.font = "bold 13px sans-serif";
        const padX = 10;
        const boxW = Math.ceil(ctx.measureText(label).width + padX * 2);
        const boxH = 24;

        let boxX = Math.round(mouseX + 12);
        let boxY = Math.round(mouseY - boxH - 8);

        if (boxX + boxW > VIEW_CONFIG.SCREEN_WIDTH - 8) {
            boxX = Math.round(mouseX - boxW - 12);
        }
        if (boxX < 8) boxX = 8;

        if (boxY < 8) {
            boxY = Math.round(mouseY + 14);
        }
        if (boxY + boxH > VIEW_CONFIG.SCREEN_HEIGHT - 8) {
            boxY = VIEW_CONFIG.SCREEN_HEIGHT - boxH - 8;
        }

        ctx.fillStyle = "rgba(18, 22, 30, 0.88)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, boxX + padX, boxY + boxH / 2 + 0.5);
        ctx.restore();
    }
}

function getSpriteOpaqueBoundsRatio(img) {
    if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
        return null;
    }

    if (!window._spriteOpaqueBoundsCache) {
        window._spriteOpaqueBoundsCache = new WeakMap();
    }
    if (window._spriteOpaqueBoundsCache.has(img)) {
        return window._spriteOpaqueBoundsCache.get(img);
    }

    const w = img.naturalWidth;
    const h = img.naturalHeight;

    try {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = w;
        offCanvas.height = h;
        const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
        if (!offCtx) {
            window._spriteOpaqueBoundsCache.set(img, null);
            return null;
        }

        offCtx.clearRect(0, 0, w, h);
        offCtx.drawImage(img, 0, 0, w, h);

        const data = offCtx.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        const alphaThreshold = 16;

        for (let y = 0; y < h; y++) {
            const rowOffset = y * w * 4;
            for (let x = 0; x < w; x++) {
                const alpha = data[rowOffset + x * 4 + 3];
                if (alpha > alphaThreshold) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX < minX || maxY < minY) {
            const fallback = { left: 0, right: 1, top: 0, bottom: 1 };
            window._spriteOpaqueBoundsCache.set(img, fallback);
            return fallback;
        }

        const ratios = {
            left: minX / w,
            right: (maxX + 1) / w,
            top: minY / h,
            bottom: (maxY + 1) / h
        };
        window._spriteOpaqueBoundsCache.set(img, ratios);
        return ratios;
    } catch (err) {
        // CORS等で読めない画像はキャッシュして繰り返しエラーが出ないようにする
        window._spriteOpaqueBoundsCache.set(img, null);
        return null;
    }
}

function loadSingleEnemyImages(enemy) {
    // すでにロード中やロード済みなら二重でやらないためのガード
    const actionKey = enemy.name + 'Idle';
    if (sprites[actionKey] && sprites[actionKey].length > 0) return;

    // MONSTER_CONFIGS から該当する設定を探す
    const m = MONSTER_CONFIGS.find(conf => String(conf.id) === String(enemy.id) || conf.name === enemy.name);
    if (!m) return; // コンフィグが見つからない場合はスキップ

    const basePath = `${IMAGE_DOMAIN}char_assets_enemy/${m.id}`;
    let fName = m.id.startsWith("Monster") || /^\d+$/.test(String(m.id)) ? "tile" : "skeleton";

    const loadSet = (actionName, folderName) => {
        const key = m.name + actionName;
        if (sprites[key] && sprites[key].length > 0) return;
        
        sprites[key] = [];
        let count = 0;

        if (m.id === "Monster1") {
            if (actionName === 'Idle')   count = 27;
            if (actionName === 'Walk')   count = 20;
            if (actionName === 'Attack') count = 17;
            if (actionName === 'Death')  count = 27;
            if (actionName === 'Jump')   count = 0;
        } else {
            const lowerName = actionName.toLowerCase();      
            count = m["anim_" + lowerName] || m[lowerName] || 0;
        }

        for (let i = 0; i < count; i++) {
            const img = new Image();
            img.crossOrigin = "anonymous"; 
            img.src = `${basePath}/${folderName}/${fName}${String(i).padStart(3, '0')}.png`;
            img.onload = () => {
                img.autoPaddingY = getBottomTransparentPadding(img, 10);
            };
            sprites[key].push(img);
        }
    };

    // 各アクションの画像を読み込む
    loadSet('Walk',   'Walk');
    loadSet('Attack', 'Attack');
    loadSet('Idle',   'Idle');
    loadSet('Jump',   'Jump');
    loadSet('Death',  'Death'); 

    // ベースの1枚絵も念のため
    const idleKey = (m.id.startsWith("Monster") || /^\d+$/.test(String(m.id))) ? 'tile000' : `${fName}-Idle_0`;
    const baseImg = new Image();
    baseImg.crossOrigin = "anonymous";
    baseImg.src = `${basePath}/Idle/${idleKey}.png`;
    sprites[m.name] = [baseImg];
}

// ============================================================
// :::GET_VISUAL_FOOT_Y::: 📏 画像の足元（接地点）自動検出処理
// ============================================================
/**
 * 役割：
 * - キャンバス解析による実体ピクセルのスキャン
 * - アルファチャンネル閾値(>20)判定によるキャラクター足元の自動特定
 * - 計算結果のキャッシュ(img._footY)：初回解析後の高速化
 * - 安全装置：解析失敗時やデータ不備時のフォールバック(naturalHeight)実装
 */
function getVisualFootY(img) {
    if (img._footY !== undefined) return img._footY;

    try {
        const tempCanvas = document.createElement('canvas');
        const tCtx = tempCanvas.getContext('2d', { willReadFrequently: true });
        tempCanvas.width = img.naturalWidth;
        tempCanvas.height = img.naturalHeight;
        tCtx.drawImage(img, 0, 0);

        const pixels = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;
        
        for (let y = tempCanvas.height - 1; y >= 0; y--) {
            for (let x = 0; x < tempCanvas.width; x++) {
                const alpha = pixels[(y * tempCanvas.width + x) * 4 + 3];
                if (alpha > 20) {
                    img._footY = y; 
                    return y;
                }
            }
        }
    } catch (e) {
        console.warn("Foot detection failed:", e);
    }
    
    img._footY = img.naturalHeight;
    return img._footY;
}

// ============================================================
// :::GET_ENEMY_VISUAL_DATA::: 👾 敵キャラクターの視覚データ算出
// ============================================================
/**
 * 役割：
 * - 状態に基づくリソース特定（死亡・ジャンプ・攻撃・移動・待機・ダメージ）
 * - 描画データの最終化(finalize)：スケーリング、余白補正、浮遊オフセットの適用
 * - 状態優先順位の管理：状態によって異なるアニメーションフレームの計算
 * - 共通機能の集約：モンスタータイプと共通デスエフェクトの判定
 */
function getEnemyVisualData(en, sprites, frame, hero) {
    let img = null;
    const isDamaged = Math.abs(en.kbV) > 1.5;
    const isMonsterType = (String(en.id).includes("Monster") || String(en.type).includes("Monster"));
    const monsterScale = (en.scale || 1.0) * 0.25;

    // --- 内部処理用：画像決定後の共通サイズ計算関数 ---
    const finalize = (targetImg, scale) => {
        if (!targetImg) return { img: null, drawW: en.w, drawH: en.h, footY: en.h };
        const s = scale;
        const w = targetImg.naturalWidth * s;
        const h = targetImg.naturalHeight * s;
        
        // 💡 画像が記憶している「透明な余白」の数値を取得（なければ0）
        const autoPaddingY = targetImg.autoPaddingY || 0;
        
        // 🌟 画像の本来の縦幅から、透明な余白の分を引き算して足元を決定！
        const rawFoot = targetImg.naturalHeight - autoPaddingY;
        
        // 🌟 浮遊系の場合、さらに浮かせるためのオフセットを適用（既存のロジックを踏襲）
        const typeLower = String(en.type).toLowerCase();
        let floatOffset = (typeLower === 'monster16') ? -40 : 0; 

        return { img: targetImg, drawW: w, drawH: h, footY: (rawFoot * s) - floatOffset };
    };

    // --- 1. 💀 死亡・消滅アニメーション ---
    if (en.isFading) {
        if (isMonsterType) {
            const nameKey = en.name || en.type || "Monster";
            const ds = sprites[nameKey + "Death"];
            if (ds && ds.length > 0) {
                const progress = en.deathFrame / VIEW_CONFIG.enemy.deathAnimDuration;
                const safeIdx = Math.min(Math.floor(progress * ds.length), ds.length - 1);
                return finalize(ds[safeIdx], monsterScale);
            }
        } else {
            const ds = sprites["commonDeath"];
            if (ds && ds.length > 0) {
                const frameInterval = 40 / ds.length;
                const safeIdx = Math.min(Math.floor(en.deathFrame / frameInterval), ds.length - 1);
                img = ds[safeIdx];
                return { img, drawW: VIEW_CONFIG.enemy.commonDeathSize.w, drawH: VIEW_CONFIG.enemy.commonDeathSize.h, footY: VIEW_CONFIG.enemy.commonDeathSize.h };
            }
        }
        return finalize(img, monsterScale);
    }

    // --- 2. 🦘 ジャンプ中 ---
    if ((en.jumpY || 0) < -1) {
        const jumps = sprites[en.type + "Jump"];
        if (jumps && jumps.length > 0) {
            img = jumps[Math.floor((en.jumpFrame || 0) / 6) % jumps.length];
        } else {
            const walks = sprites[en.type + "Walk"];
            img = (walks && walks.length > 0) ? walks[0] : sprites[en.type];
        }
        return finalize(img, monsterScale);
    }

    // --- 3. 💢 激昂 ---
    if (en.isEnraged) {
        const dx = hero ? Math.abs(en.x - hero.x) : 999;
        const dy = hero ? Math.abs(en.y - hero.y) : 999;
        if (dx < VIEW_CONFIG.enemy.enragedRangeX && dy < VIEW_CONFIG.enemy.enragedRangeY) {
            const atk = sprites[en.type + "Attack"];
            img = (atk && atk.length > 0) ? atk[Math.floor(frame / 3) % atk.length] : sprites[en.type];
        } else {
            const sKey = en.waitTimer > 0 ? en.type + "Idle" : en.type + "Walk";
            const anims = sprites[sKey];
            img = (anims && anims.length > 0) ? anims[Math.floor(frame / 8) % anims.length] : sprites[en.type];
        }
        return finalize(img, monsterScale);
    }

    // --- 4. ⚔️ 攻撃中 ---
    if (en.isAttacking > 0) {
        const atk = sprites[en.type + "Attack"];
        if (atk && atk.length > 0) {
            const currentFrame = 22 - en.isAttacking;
            img = atk[Math.max(0, Math.min(currentFrame, atk.length - 1))];
        }
        return finalize(img, monsterScale);
    }

    // --- 5. 🤕 ダメージ ---
    if (isDamaged) {
        img = sprites[en.type + "Damage"];
        return finalize(img, monsterScale);
    }

    // --- 6. 💤 待機 ---
    if (en.waitTimer > 0) {
        const idles = sprites[en.type + "Idle"];
        if (idles && idles.length > 0) {
            let total = isMonsterType ? idles.length : Math.min(idles.length, 3);
            img = idles[AnimUtils.getIdx(frame, 12, total)];
        } else {
            img = sprites[en.type];
        }
        return finalize(img, monsterScale);
    }

    // --- 7. 🚶 通常移動 ---
    const walks = sprites[en.type + "Walk"];
    img = (walks && walks.length > 0) ? walks[Math.floor(frame / 2) % walks.length] : sprites[en.type];
    
    return finalize(img, monsterScale);
}

const inventoryWindowEl = document.getElementById('inventory-window');

if (inventoryWindowEl) {
    // インベントリウィンドウにカーソルが入った瞬間にモンスター名ポップを消す
    inventoryWindowEl.addEventListener('mouseenter', () => {
        window._hoveredEnemyInfo = null;
    });

    // インベントリ上でマウスを動かしている間も再表示されないようにする
    inventoryWindowEl.addEventListener('mousemove', () => {
        window._hoveredEnemyInfo = null;
    });
}

// ============================================================
// :::DRAW_ENEMY_HP_BAR::: 🏥 敵HPバーの描画と残像演出
// ============================================================
/**
 * 役割：
 * - ステータス表示の条件判定：満タン時は非表示、負傷時にバーを表示
 * - ダメージ演出：displayHp を用いた残像バーの減衰アニメーション（滑らかな追従）
 * - ステータス視覚化：HP比率に基づく色分け（Low HP時の点滅演出含む）
 * - 描画設定：VIEW_CONFIG を介した一貫したサイズ・オフセット管理
 */
function drawEnemyHPBar(en, frame) {

	if (frame % 180 === 0) {
		// 停止 2026-9-24
		//console.log(`🔍 [Debug] ID:${en.id} HP:${en.hp} / Max:${en.maxHp}`);
	}
	
    if (en.isFading) return;

    // 🌟 修正ポイント：固定値 (2000, 500, 200) ではなく、
    // サーバーの Enemy クラスで設定された個別の maxHp を参照するようにします。
    let maxHp = en.maxHp || 200; 

    if (en.hp < maxHp) {
        if (en.displayHp === undefined) en.displayHp = en.hp;
        
        // ダメージ時の白いバーが追いつくアニメーションロジックを維持
        en.displayHp = (en.displayHp > en.hp) ? Math.max(en.hp, en.displayHp - 2) : en.hp;
        
        const hpRatio = Math.max(0, en.hp / maxHp);
        const displayRatio = Math.max(0, en.displayHp / maxHp);
        const debugVisualY = en.y + (en.jumpY || 0);
        const barW = en.w;
        const barH = VIEW_CONFIG.enemy.hpBar.height;
        const barX = en.x;
        const barY = debugVisualY + VIEW_CONFIG.enemy.hpBar.offsetY;

        // 背景と枠の描画
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(barX, barY, barW, barH);

        // ダメージ残像（白いバー）の描画
        if (displayRatio > hpRatio) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
            ctx.fillRect(barX, barY, barW * displayRatio, barH);
        }

        // 残りHPに応じた色決定ロジックを維持
        let c1 = (hpRatio > 0.5) ? VIEW_CONFIG.enemy.hpBar.colorHigh : 
                 (hpRatio > 0.2 ? VIEW_CONFIG.enemy.hpBar.colorMid : 
                 (Math.floor(frame / 10) % 2 === 0 ? VIEW_CONFIG.enemy.hpBar.colorLow : VIEW_CONFIG.enemy.hpBar.colorMid));
        
        ctx.fillStyle = c1;
        ctx.fillRect(barX, barY, barW * hpRatio, barH);
    }
}

// ============================================================
// :::DRAW_DAMAGE_TEXTS::: 💥 ダメージ数値の視覚化と演出処理
// ============================================================
/**
 * 役割：
 * - 描画パイプライン：タイマーによる透明度減衰(alpha)の適用
 * - 画像スキン描画：ダメージ数値を個別の数字画像(0-9)に分解し、間隔を調整して整列表示
 * - 演出：クリティカル時の赤色オーバーレイ(source-atop)と影処理
 * - 堅牢性：画像リソース欠損時のテキストベース描画（フォールバック）への切り替え
 */
function drawDamageTexts(damageTexts) {
    damageTexts.forEach(t => {
        ctx.save(); 
        
        // 1. 透明度の設定（タイマーに応じてふわっと消える）
        ctx.globalAlpha = t.timer / VIEW_CONFIG.damageText.duration; 

        // 🌟 判定：被ダメージ(player_hit)か、あるいは画像が使えない状況か
        let shouldDrawImage = (t.type !== 'player_hit');

        if (shouldDrawImage) {
            // 🌟 画像スキンの描画設定
            const damageStr = t.val.toString(); // 数字を1文字ずつ分解
            const charWidth = 24;  // 数字1文字の表示幅
            const charHeight = 32; // 数字1文字の表示高さ
            const spacing = -1;    // 間隔の微調整

            // 🌟 縁取りのON/OFF（現在はOFF）
            const useShadow = false; 

            // 全体の幅を計算して、中央揃えにするための開始X座標を割り出す
            const totalWidth = damageStr.length * (charWidth + spacing) - spacing;
            let currentX = t.x - totalWidth / 2;

            // 2. 1文字ずつ画像として描画
            let drawSuccess = true;
            
            // 🌟 描画順：左から右へループすることで、右側の数字が「後から描画」され、前面に重なります
            for (let char of damageStr) {
                const img = damageImages[char]; // 事前に読み込んだ画像(00.png〜09.png)
                
                if (img && img.complete && img.width > 0) {
                    
                    // --- ➕ 縁取り設定（useShadowがtrueの時のみ反映） ---
                    if (useShadow) {
                        ctx.shadowColor = "rgba(0, 0, 0, 0.8)"; 
                        ctx.shadowBlur = 4; 
                    }

                    // 画像を描画
                    ctx.drawImage(img, currentX, t.y - charHeight / 2, charWidth, charHeight);
                    
                    // --- ➕ 赤みの付与（合成描画） ---
                    ctx.save();
                    // 「描画された画像の形」にだけ色を乗せる設定
                    ctx.globalCompositeOperation = "source-atop";
                    // クリティカルなら赤を濃く(0.4)、通常ならごく薄く(0.15)
                    const redAlpha = t.isCritical ? 0.4 : 0.15;
                    ctx.fillStyle = `rgba(255, 0, 0, ${redAlpha})`;
                    ctx.fillRect(currentX, t.y - charHeight / 2, charWidth, charHeight);
                    ctx.restore();

                    // シャドウのリセット
                    if (useShadow) {
                        ctx.shadowBlur = 0;
                    }

                    // 次の文字のX座標を更新
                    currentX += (charWidth + spacing);
                } else {
                    drawSuccess = false; // 1枚でも画像がなければ失敗フラグ
                    break;
                }
            }
            
            // 画像描画に成功した場合は、この後のテキスト処理をスキップ
            if (drawSuccess) shouldDrawImage = true; 
            else shouldDrawImage = false;
        }

        // 🛡️ 3. 画像を使わない設定、または画像が読み込めていない場合のバックアップ
        if (!shouldDrawImage) {
            ctx.textAlign = "center";
            // 色の設定を VIEW_CONFIG から取得
            ctx.fillStyle = t.type === 'player_hit' 
                ? VIEW_CONFIG.damageText.colorPlayerHit 
                : (t.isCritical ? VIEW_CONFIG.damageText.colorCritical : VIEW_CONFIG.damageText.colorDefault);
            
            // フォントを VIEW_CONFIG から取得
            ctx.font = VIEW_CONFIG.damageText.fontSize; 
            ctx.fillText(t.val, t.x, t.y); 
        }

        ctx.restore();
    });
}

// ============================================================
// :::DRAW_CHAT_BUBBLES::: 💬 チャット吹き出しの表示とライフサイクル管理
// ============================================================
/**
 * 役割：
 * - メッセージの生存確認：chatMessages の各要素を巡回
 * - 発言者の特定：hero(自分)およびothers(他者)のID照合によるターゲット判定
 * - 描画の実行：対象プレイヤーの頭上への描画命令(drawChatBubble)
 * - タイマーの減算：吹き出しが消えるまでの時間管理
 */
function drawChatBubbles(hero, others) {
    chatMessages.forEach(msg => {
        let target = (hero.id === msg.id) ? hero : others[msg.id];
        if (target) { drawChatBubble(target, msg.text); }
        msg.timer--; 
    });
}

// ============================================================
// :::DRAW_PICKUP_EFFECTS::: 💎 アイテム収集時の吸い込みエフェクト（図鑑・フィールド完全同期版）
// ============================================================
function drawPickupEffects(hero, others) {
    if (!pickingUpEffects || !Array.isArray(pickingUpEffects)) return;

    pickingUpEffects.forEach((eff) => {
        const maxTime = VIEW_CONFIG.pickupEffect.duration;
        
        if (eff.timer === maxTime) {
            console.log(`[EffectStart] Drawing with Color: ${eff.effectColor}, Type: ${eff.type}, Rank: ${eff.cardRank}`);
        }
        
        const t = Math.pow((maxTime - eff.timer) / maxTime, 2);

        ctx.save();
        
        const dpr = window.devicePixelRatio || 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); 

        let target = (eff.targetPlayerId === socket.id) ? hero : others[eff.targetPlayerId];
        if (!target) target = hero;

        const tx = target.x + 20;
        const ty = target.y;
        
        const midY = Math.min(target.y + 5, ty) - VIEW_CONFIG.pickupEffect.arcHeight;
        const dx = (1 - t) * (1 - t) * eff.startX + 2 * (1 - t) * t * ((eff.startX + tx) / 2) + t * t * tx;
        const dy = (1 - t) * (1 - t) * (target.y + 5) + 2 * (1 - t) * t * midY + t * t * ty;

        const alpha = Math.max(0, 1 - t);
        ctx.globalAlpha = alpha;
        ctx.translate(dx, dy);

        const category = typeof itemCategories !== 'undefined' ? itemCategories[eff.type] : "ETC";
        const isExcludedColor = (eff.effectColor === '#ffffff' || eff.effectColor === '#aaaaaa' || eff.effectColor === '#ff9900');
        const showColorEffect = (category === "EQUIP") && eff.effectColor && !isExcludedColor;

        ctx.imageSmoothingEnabled = true;

        // 🌟 【完全防御】未登録のアイテムでも絶対にエラーにさせない安全ガード
        const rawConfig = typeof ITEM_CONFIG !== 'undefined' ? ITEM_CONFIG[eff.type] : null;
        const config = rawConfig || { name: eff.type, isAnimated: false };

        const numericEffId = Number(eff.item_id || eff.itemId || 0);
        // 🌟 モンスターカードかどうかの厳密な判定（通常アイテムを誤判定しないように限定）
        const isMonsterCard = Boolean(
            eff.cardId ||
            eff.type === 'monster_card' ||
            eff.category === 'card' ||
            (eff.type && String(eff.type).toLowerCase().startsWith('monster'))
        );
        const isPhotoEffect = !isMonsterCard && Boolean(
            eff.isPhoto ||
            eff.type === 'photo_drop' ||
            eff.category === 'photo' ||
            eff.photo_src ||
            eff.photoSrc
        );
        const isAvatarEffect = !isMonsterCard && !isPhotoEffect && Boolean(
            eff.isCircleIcon ||
            eff.iconUrl ||
            eff.icon_url ||
            (numericEffId >= 50000 && numericEffId < 60000) ||
            String(eff.type || '').startsWith('avatar_')
        );
        
        let img = null;
        if (isMonsterCard) {
            const rawKey = eff.monsterKey
                || (eff.name && eff.name !== 'monster_card' ? eff.name : null)
                || (eff.type && eff.type !== 'monster_card' ? eff.type : null);
            const mKey = rawKey ? String(rawKey) : null;
            const capitalizedKey = mKey ? (mKey.charAt(0).toUpperCase() + mKey.slice(1)) : null;

            const resolvedSrc = capitalizedKey ? `/card_assets/${capitalizedKey}.png` : null;

            if (resolvedSrc) {
                if (!window.itemImageCache) window.itemImageCache = {};
                if (!window.itemImageCache[resolvedSrc]) {
                    const cardImg = new Image();
                    cardImg.crossOrigin = "anonymous";
                    cardImg.src = resolvedSrc;
                    window.itemImageCache[resolvedSrc] = cardImg;
                }
                img = window.itemImageCache[resolvedSrc];
            }
        } else if (isPhotoEffect) {
            let rawPhotoSrc = eff.photo_src || eff.photoSrc || '';
            const targetPhotoId = eff.photo_id ?? eff.wiki_image_id ?? eff.image_id ?? null;

            if (!rawPhotoSrc && targetPhotoId != null) {
                const poolList = Array.isArray(window.clientPhotoPool) && window.clientPhotoPool.length > 0
                    ? window.clientPhotoPool
                    : ((typeof currentPhotoItems !== 'undefined' && Array.isArray(currentPhotoItems)) ? currentPhotoItems : []);

                const matched = poolList.find(p => {
                    if (!p || typeof p !== 'object') return false;
                    const pId = p.photo_id ?? p.wiki_image_id ?? p.image_id ?? p.id;
                    return pId != null && String(pId) === String(targetPhotoId);
                });

                if (matched) {
                    const matchedSrc = matched.photo_src || matched.image_data || matched.image_url || '';
                    if (matchedSrc) {
                        rawPhotoSrc = matchedSrc;
                        eff.photo_src = matchedSrc;
                        if (!eff.name && (matched.photo_name || matched.title || matched.file_name)) {
                            eff.name = matched.photo_name || matched.title || matched.file_name;
                        }
                    }
                }
            }

            const resolvedPhotoSrc = rawPhotoSrc
                ? (typeof normalizePhotoSrc === 'function' ? normalizePhotoSrc(rawPhotoSrc) : String(rawPhotoSrc))
                : '';

            if (resolvedPhotoSrc) {
                window.photoDropImageCache = window.photoDropImageCache || {};
                if (!window.photoDropImageCache[resolvedPhotoSrc]) {
                    const pImg = new Image();
                    if (!resolvedPhotoSrc.startsWith('data:') && resolvedPhotoSrc.startsWith('http')) {
                        try {
                            const urlObj = new URL(resolvedPhotoSrc);
                            if (urlObj.origin === window.location.origin) {
                                pImg.crossOrigin = 'anonymous';
                            }
                        } catch (_) {}
                    }
                    pImg.src = resolvedPhotoSrc;
                    window.photoDropImageCache[resolvedPhotoSrc] = pImg;
                }
                const candidate = window.photoDropImageCache[resolvedPhotoSrc];
                if (
                    candidate &&
                    candidate.complete &&
                    typeof candidate.naturalWidth === 'number' &&
                    candidate.naturalWidth > 0 &&
                    typeof candidate.naturalHeight === 'number' &&
                    candidate.naturalHeight > 0
                ) {
                    img = candidate;
                }
            }
        } else if (isAvatarEffect) {
            const rawIconUrl = eff.iconUrl || eff.icon_url || (
                numericEffId === 50001
                    ? '/char_assets/11/11/Idle/Characters-Character11-Idle_00.png'
                    : null
            );
            if (rawIconUrl) {
                const resolvedSrc = (String(rawIconUrl).startsWith('/') || String(rawIconUrl).startsWith('http'))
                    ? String(rawIconUrl)
                    : `/${rawIconUrl}`;
                if (!window.itemImageCache) window.itemImageCache = {};
                if (!window.itemImageCache[resolvedSrc]) {
                    const avatarImg = new Image();
                    avatarImg.crossOrigin = "anonymous";
                    avatarImg.src = resolvedSrc;
                    window.itemImageCache[resolvedSrc] = avatarImg;
                }
                img = window.itemImageCache[resolvedSrc];
            }
        }

        const spriteName = config.name || eff.type;
        if (!img && !isPhotoEffect && typeof sprites !== 'undefined' && sprites.items && sprites.items[spriteName]) {
            const itemSprite = sprites.items[spriteName];
            img = config.isAnimated && Array.isArray(itemSprite) ? itemSprite[0] : itemSprite;
        }

        const isImageSafe = img && 
                            img.complete && 
                            typeof img.naturalWidth === 'number' && 
                            img.naturalWidth > 0 && 
                            img.naturalHeight > 0;

        if (isPhotoEffect) {
            // --- 📷 吸い込み中の写真ドロップ（丸枠＋写真サムネイル） ---
            const circleSize = Number(eff.dropSize || eff.iconSize || Math.max(VIEW_CONFIG.pickupEffect.size || 24, 34));
            const radius = circleSize / 2;

            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            ctx.fill();
            ctx.closePath();
            ctx.clip();

            if (isImageSafe) {
                const natW = img.naturalWidth;
                const natH = img.naturalHeight;
                const coverScale = Math.max(circleSize / natW, circleSize / natH);
                const imgDrawW = natW * coverScale;
                const imgDrawH = natH * coverScale;
                ctx.drawImage(img, -imgDrawW / 2, -imgDrawH / 2, imgDrawW, imgDrawH);
            } else {
                ctx.font = `${Math.max(11, Math.round(circleSize * 0.42))}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#ffffff';
                ctx.fillText('📷', 0, 0.5);
            }
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        } else if (isImageSafe) {
            if (isMonsterCard) {
                // --- 🃏 吸い込み中のモンスターカード（図鑑＆フィールドと完全同一のランク別プレミアムデザイン） ---
                ctx.imageSmoothingEnabled = false; // ドット絵をシャープに保つ

                const cardW = 32;  
                const cardH = 44;

                const cardX = -cardW / 2;
                const cardY = -cardH / 2;
                const cutSize = 5;  
                const outerRadius = 2;  

                // 📐 角丸付き斜めカットパス生成関数（図鑑・フィールドと完全共通）
                const makeRoundedBevelPath = (x, y, w, h, cut, r) => {
                    ctx.beginPath();
                    ctx.moveTo(x, y + cut);
                    ctx.lineTo(x + cut, y);
                    ctx.lineTo(x + w - r, y);
                    ctx.arcTo(x + w, y, x + w, y + r, r);
                    ctx.lineTo(x + w, y + h - r);
                    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
                    ctx.lineTo(x + r, y + h);
                    ctx.arcTo(x, y + h, x, y + h - r, r);
                    ctx.closePath();
                };

                const rank = eff.cardRank || 1;

                // 🌟 【図鑑・フィールドと完全共通のランク別カラーテーマ定義】
                let theme = {
                    glowColor: "#f59e0b",      
                    lightBorder: "#fef08a",    
                    gradTop: "#fde047",        
                    gradMid: "#eab308",        
                    gradBottom: "#a16207",     
                    innerTop: "#fef3c7",       
                    innerMid: "#fde68a",       
                    innerBottom: "#d1c4a9",
                    isDiamond: false,
                    isPlatinum: false,
                    isRainbow: false
                };

                if (rank === 1) {
                    theme = { glowColor: "#b45309", lightBorder: "#fed7aa", gradTop: "#fb923c", gradMid: "#c2410c", gradBottom: "#7c2d12", innerTop: "#ffedd5", innerMid: "#fed7aa", innerBottom: "#c2410c", isDiamond: false, isPlatinum: false, isRainbow: false };
                } else if (rank === 2) {
                    theme = { glowColor: "#94a3b8", lightBorder: "#e2e8f0", gradTop: "#cbd5e1", gradMid: "#64748b", gradBottom: "#334155", innerTop: "#f1f5f9", innerMid: "#cbd5e1", innerBottom: "#64748b", isDiamond: false, isPlatinum: false, isRainbow: false };
                } else if (rank === 3) {
                    theme = { glowColor: "#f59e0b", lightBorder: "#fef08a", gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207", innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9", isDiamond: false, isPlatinum: false, isRainbow: false };
                } else if (rank === 4) {
                    theme = { glowColor: "#e2e8f0", lightBorder: "#ffffff", gradTop: "#ffffff", gradMid: "#cbd5e1", gradBottom: "#64748b", innerTop: "#ffffff", innerMid: "#e2e8f0", innerBottom: "#cbd5e1", isDiamond: false, isPlatinum: true, isRainbow: false };
                } else if (rank === 5) {
                    theme = { glowColor: "#6ee7b7", lightBorder: "#ffffff", gradTop: "#7dd3fc", gradMid: "#0d9488", gradBottom: "#042f2e", innerTop: "#ffffff", innerMid: "#2dd4bf", innerBottom: "#0f766e", isDiamond: true, isPlatinum: false, isRainbow: false };
                } else if (rank >= 6) {
                    const frameGlobal = typeof frame !== 'undefined' ? frame : 0;
                    const hue = (frameGlobal * 3) % 360;
                    theme = {
                        glowColor: `hsl(${hue}, 100%, 65%)`,
                        lightBorder: "#ffffff",
                        gradTop: `hsl(${hue}, 90%, 75%)`,
                        gradMid: `hsl(${(hue + 60) % 360}, 90%, 50%)`,
                        gradBottom: `hsl(${(hue + 120) % 360}, 90%, 30%)`,
                        innerTop: "#ffffff",
                        innerMid: `hsl(${hue}, 70%, 90%)`,
                        innerBottom: `hsl(${(hue + 60) % 360}, 50%, 80%)`,
                        isDiamond: false,
                        isPlatinum: false,
                        isRainbow: true
                    };
                }

                // 0. 外側の輝き・グロー演出（フィールド描画と完全同期）
                ctx.save();
                ctx.strokeStyle = theme.glowColor;
                ctx.lineWidth = 3.5;
                ctx.globalAlpha = 0.35;
                makeRoundedBevelPath(cardX - 1, cardY - 1, cardW + 2, cardH + 2, cutSize + 1, outerRadius + 1);
                ctx.stroke();

                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.6;
                makeRoundedBevelPath(cardX - 0.5, cardY - 0.5, cardW + 1, cardH + 1, cutSize, outerRadius);
                ctx.stroke();
                ctx.restore();

                // 1. フレーム（枠）のグラデーション描画
                const frameGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
                if (theme.isRainbow) {
                    frameGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
                    frameGrad.addColorStop(0.16, "rgba(255, 200, 90,  1.0)");
                    frameGrad.addColorStop(0.33, "rgba(255, 255, 120, 1.0)");
                    frameGrad.addColorStop(0.50, "rgba(90,  255, 150, 1.0)");
                    frameGrad.addColorStop(0.66, "rgba(90,  230, 255, 1.0)");
                    frameGrad.addColorStop(0.83, "rgba(200, 120, 255, 1.0)");
                    frameGrad.addColorStop(1.00, "rgba(255, 120, 210, 1.0)");
                } else if (theme.isDiamond) {
                    frameGrad.addColorStop(0.00, "#7dd3fc");
                    frameGrad.addColorStop(0.50, "#0284c7");
                    frameGrad.addColorStop(1.00, "#0369a1");
                } else {
                    frameGrad.addColorStop(0, theme.gradTop); 
                    frameGrad.addColorStop(0.5, theme.gradMid); 
                    frameGrad.addColorStop(1, theme.gradBottom); 
                }
                
                ctx.fillStyle = frameGrad;
                makeRoundedBevelPath(cardX, cardY, cardW, cardH, cutSize, outerRadius);
                ctx.fill();

                ctx.lineWidth = 1.0;
                ctx.strokeStyle = theme.lightBorder;
                makeRoundedBevelPath(cardX, cardY, cardW, cardH, cutSize, outerRadius);
                ctx.stroke();

                // 2. 内側エリアの生成
                const innerMargin = 1.5; 
                const innerX = cardX + innerMargin;
                const innerY = cardY + innerMargin;
                const innerW = cardW - innerMargin * 2;
                const innerH = cardH - innerMargin * 2;
                const innerCut = Math.max(0, cutSize - innerMargin);
                const innerRadius = Math.max(0, outerRadius - innerMargin);

                const makeInnerRoundedBevelPath = (x, y, w, h, cut, r) => {
                    ctx.beginPath();
                    if (cut > 0) {
                        ctx.moveTo(x, y + cut);
                        ctx.lineTo(x + cut, y);
                    } else {
                        ctx.moveTo(x, y);
                    }
                    ctx.lineTo(x + w - r, y);
                    if (r > 0) ctx.arcTo(x + w, y, x + w, y + r, r);
                    else ctx.lineTo(x+w,y);
                    ctx.lineTo(x + w, y + h - r);
                    if (r > 0) ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
                    else ctx.lineTo(x+w,y+h);
                    ctx.lineTo(x + r, y + h);
                    if (r > 0) ctx.arcTo(x, y + h, x, y + h - r, r);
                    else ctx.lineTo(x,y+h);
                    ctx.closePath();
                };

                const innerGrad = ctx.createLinearGradient(innerX + innerW, innerY, innerX, innerY + innerH);
                if (theme.isRainbow) {
                    innerGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
                    innerGrad.addColorStop(0.16, "rgba(255, 200, 90,  1.0)");
                    innerGrad.addColorStop(0.33, "rgba(255, 255, 120, 1.0)");
                    innerGrad.addColorStop(0.50, "rgba(90,  255, 150, 1.0)");
                    innerGrad.addColorStop(0.66, "rgba(90,  230, 255, 1.0)");
                    innerGrad.addColorStop(0.83, "rgba(200, 120, 255, 1.0)");
                    innerGrad.addColorStop(1.00, "rgba(255, 120, 210, 1.0)");
                } else if (theme.isDiamond) {
                    innerGrad.addColorStop(0.00, "#e0f2fe");
                    innerGrad.addColorStop(0.25, "#bae6fd");
                    innerGrad.addColorStop(0.50, "#38bdf8");
                    innerGrad.addColorStop(0.75, "#0284c7");
                    innerGrad.addColorStop(1.00, "#0369a1");
                } else {
                    innerGrad.addColorStop(0, theme.innerTop); 
                    innerGrad.addColorStop(0.5, theme.innerMid); 
                    innerGrad.addColorStop(1, theme.innerBottom);    
                }
                
                ctx.fillStyle = innerGrad;
                makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
                ctx.fill();

                // 3. モンスター画像描画（クリッピング ＆ 左右反転 ＆ フィールドと同一のスケーリング）
                ctx.save();
                makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
                ctx.clip();

                const imgWidth = img.naturalWidth || img.width;
                const imgHeight = img.naturalHeight || img.height;
                const imgAspect = imgWidth / imgHeight;

                const centerX_img = Math.round(innerX + innerW / 2);
                const centerY_img = Math.round(innerY + innerH / 2);
                ctx.translate(centerX_img, centerY_img);
                ctx.scale(-1, 1); // 左右反転

                const baseSize = Math.min(innerW, innerH);
                let drawImgW, drawImgH;
                if (imgAspect > 1) {
                    drawImgW = Math.round(baseSize * 1.35);
                    drawImgH = Math.round(drawImgW / imgAspect);
                } else if (imgAspect < 1) {
                    drawImgH = Math.round(baseSize * 1.40);
                    drawImgW = Math.round(drawImgH * imgAspect);
                } else {
                    drawImgW = Math.round(baseSize * 1.35);
                    drawImgH = Math.round(baseSize * 1.35);
                }

                ctx.drawImage(
                    img, 
                    -Math.round(drawImgW / 2), 
                    -Math.round(drawImgH / 2), 
                    drawImgW, 
                    drawImgH
                );

                ctx.restore(); // クリッピング・反転の復元

                // ==========================================
                // ★ ダイヤモンド専用：太くまろやかに広がる光の帯
                // ==========================================
                if (theme.isDiamond) {
                    ctx.save();
                    makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
                    ctx.clip();

                    const shineGrad = ctx.createLinearGradient(innerX + innerW * 0.9, innerY + innerH * 0.1, innerX + innerW * 0.1, innerY + innerH * 0.9);
                    shineGrad.addColorStop(0.00, "rgba(255, 255, 255, 0.0)");
                    shineGrad.addColorStop(0.25, "rgba(255, 255, 255, 0.02)");
                    shineGrad.addColorStop(0.40, "rgba(255, 255, 255, 0.30)"); 
                    shineGrad.addColorStop(0.50, "rgba(255, 255, 255, 0.60)"); 
                    shineGrad.addColorStop(0.60, "rgba(255, 255, 255, 0.30)"); 
                    shineGrad.addColorStop(0.75, "rgba(255, 255, 255, 0.02)");
                    shineGrad.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");

                    ctx.fillStyle = shineGrad;
                    ctx.fillRect(innerX, innerY, innerW, innerH);
                    ctx.restore();
                }

                // ==========================================
                // ★ ランク6（レインボー）専用：十字を使わない、ほんのりと気高い最高峰オーラ
                // ==========================================
                if (theme.isRainbow) {
                    ctx.save();
                    ctx.shadowColor = "rgba(255, 255, 255, 0.7)"; 
                    ctx.shadowBlur = 18;                          
                    ctx.shadowOffsetX = 0;
                    ctx.shadowOffsetY = 0;

                    makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)"; 
                    ctx.lineWidth = 1.0;
                    ctx.stroke();
                    ctx.restore();
                }

                // ==========================================
                // ★ プラチナ専用：ほんのちょっぴり白い上品な光沢
                // ==========================================
                if (theme.isPlatinum) {
                    ctx.save();
                    makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
                    ctx.clip();

                    const platShine = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
                    platShine.addColorStop(0.00, "rgba(255, 255, 255, 0.35)"); 
                    platShine.addColorStop(0.35, "rgba(255, 255, 255, 0.45)"); 
                    platShine.addColorStop(0.55, "rgba(255, 255, 255, 0.10)");
                    platShine.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");

                    ctx.fillStyle = platShine;
                    ctx.fillRect(innerX, innerY, innerW, innerH);
                    ctx.restore();
                }

                // 4. カード表面のツヤ（ハイライト反射）
                ctx.save();
                makeRoundedBevelPath(cardX, cardY, cardW, cardH, cutSize, outerRadius);
                ctx.clip();

                const sheenGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
                sheenGrad.addColorStop(0, "rgba(255, 255, 255, 0.40)"); 
                sheenGrad.addColorStop(0.3, "rgba(255, 255, 255, 0.0)");
                sheenGrad.addColorStop(1, "rgba(255, 255, 255, 0.0)");

                ctx.fillStyle = sheenGrad;
                ctx.fillRect(cardX, cardY, cardW, cardH);
                ctx.restore();

            } else if (isAvatarEffect) {
                // --- 🟢 吸い込み中のアバターアイコン（丸切り抜き） ---
                const circleSize = Number(eff.dropSize || eff.iconSize || Math.max(VIEW_CONFIG.pickupEffect.size || 24, 36));
                const radius = circleSize / 2;
                const cropX = Number(eff.cropX ?? eff.crop_x ?? 0.5);
                const cropY = Number(eff.cropY ?? eff.crop_y ?? 0.6);
                const cropScale = Number(eff.cropScale ?? eff.crop_scale ?? 3);

                ctx.save();
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();

                const natW = img.naturalWidth || circleSize;
                const natH = img.naturalHeight || circleSize;
                const imgDrawW = circleSize * cropScale;
                const imgDrawH = circleSize * cropScale * (natH / natW);
                const imgDrawX = -imgDrawW * cropX;
                const imgDrawY = -imgDrawH * cropY;

                ctx.drawImage(img, imgDrawX, imgDrawY, imgDrawW, imgDrawH);
                ctx.restore();

                ctx.save();
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.restore();
            } else {
                // --- 通常アイテムの吸い込み描画 ---
                const nw = img.naturalWidth;
                const nh = img.naturalHeight;
                
                const targetHeight = VIEW_CONFIG.pickupEffect.size; 
                const targetWidth = targetHeight * (nw / nh);
                
                if (showColorEffect) {
                    ctx.save();
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = eff.effectColor;
                    ctx.shadowOffsetX = 0;
                    ctx.shadowOffsetY = 0;
                    ctx.drawImage(img, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);
                    
                    ctx.shadowBlur = 5;
                    ctx.drawImage(img, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);
                    ctx.restore();
                } else {
                    ctx.drawImage(img, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);
                }
            }
        } else {
            // 💡 画像未ロード時の安全フォールバック（金色の四角形）
            ctx.fillStyle = "#ffd700";
            ctx.fillRect(-8, -8, 16, 16);
        }

        ctx.imageSmoothingEnabled = false;
        ctx.restore();
        
        eff.timer--;
    });
    pickingUpEffects = pickingUpEffects.filter(eff => eff.timer > 0);
}

// ============================================================
// :::DRAW_ITEM_LOGS_UI::: 📜 アイテム獲得ログの画面表示管理
// ============================================================
/**
 * 役割：
 * - ライフサイクル管理：itemLogsのタイマー監視と配列フィルタリングによるクリーンアップ
 * - レイアウト制御：SCREEN_WIDTH/HEIGHTを基準とした、ログの積み上げ表示
 * - 視覚演出：出現時と消滅時のアルファ値フェード（滑らかな表示体験）
 * - 高解像度対応：DPRを考慮したテキストのシャープな描画
 */
function drawItemLogsUI() {
    if (itemLogs.length === 0) return;

    ctx.save();
    
    // 🌟 高画質モード（DPR）の倍率を考慮してリセット
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); 

    ctx.font = "bold 16px sans-serif"; 
    ctx.textAlign = "right";

    itemLogs.forEach((log, i) => {
        if (typeof log.timer !== 'number') log.timer = 600;

        // 🌟 ここが修正ポイント！
        // canvas.width (1600等) を使わず、固定の 800 と 600 を基準にします
        const x = VIEW_CONFIG.SCREEN_WIDTH - 20; 
        const y = VIEW_CONFIG.SCREEN_HEIGHT - 70 - ((itemLogs.length - 1 - i) * 25);

        let alpha = (log.timer > 560) ? (600 - log.timer) / 40 : (log.timer < 150 ? log.timer / 150 : 1.0);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

        ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
        ctx.lineWidth = 3;
        ctx.strokeText(log.text, x, y);

        ctx.fillStyle = "white"; 
        ctx.fillText(log.text, x, y);

        log.timer -= 1; 
    });

    itemLogs = itemLogs.filter(l => l.timer > 0);
    ctx.restore();
}

// ============================================================
// :::DRAW_TOP_STATUS_UI::: 📊 プレイヤー・ステータスUIのレンダリング
// ============================================================
function drawTopStatusUI(hero) {
    if (!hero) return;

    // 🌟 1. なめらか表示の計算処理（HP）
    if (typeof displayHp === 'undefined') displayHp = hero.hp;
    const hpDiff = hero.hp - displayHp;
    if (Math.abs(hpDiff) > 0.1) {
        displayHp += hpDiff * 0.1;
    } else {
        displayHp = hero.hp;
    }

    // 🌟 2. なめらか表示の計算処理（EXP）
    if (typeof displayExp === 'undefined') displayExp = hero.exp;
    const expDiff = (hero.exp || 0) - displayExp;
    if (Math.abs(expDiff) > 0.1) {
        displayExp += expDiff * 0.1;
    } else {
        displayExp = hero.exp;
    }

    const nextMaxExp = hero.maxExp || 200;

    // 配置設定
    const x = 20; 
    const y = 20; 
    const barWidth = 200; 
    const barHeight = 18;
    const panelW = barWidth + 80;
    const panelH = 70;

    // 🌟 角丸の半径
    const cornerRadius = 3;

    // 🌟 HPバーのフラグ・カウントダウン
    let isHpFlashing = false;
    if (hero && hero.hpFlashTimer && hero.hpFlashTimer > 0) {
        isHpFlashing = true;
        hero.hpFlashTimer--;
    }

    // 🌟 【追加】EXPバーの一時的な変色（フラグ）のカウントダウン処理
    let isExpFlashing = false;
    if (hero && hero.expFlashTimer && hero.expFlashTimer > 0) {
        isExpFlashing = true;
        hero.expFlashTimer--;
    }

    ctx.save();

    // 1. 背景パネル
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, panelW, panelH, 10);
    } else {
        ctx.rect(x, y, panelW, panelH);
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.stroke();

    // 2. LV表示
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(`Lv.${hero.level || 1}`, x + 15, y + 30);

    // ==========================================
    // 3. HPバー
    // ==========================================
    const hpRate = Math.max(0, displayHp / (hero.maxHp || 100));
    const hpBarX = x + 70;
    const hpBarY = y + 15;
    
    ctx.fillStyle = "#222222";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(hpBarX, hpBarY, barWidth, barHeight, cornerRadius);
    } else {
        ctx.rect(hpBarX, hpBarY, barWidth, barHeight);
    }
    ctx.fill();
    
    const currentHpW = Math.max(0, barWidth * hpRate);
    if (currentHpW > 0) {
        if (isHpFlashing) {
            const isWhite = Math.floor(hero.hpFlashTimer / 10) % 2 === 0;
            ctx.fillStyle = isWhite ? "#ffffff" : "#2ecc71";
        } else {
            ctx.fillStyle = hpRate > 0.3 ? "#2ecc71" : "#e74c3c";
        }

        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(hpBarX, hpBarY, Math.max(cornerRadius, currentHpW), barHeight, cornerRadius);
        } else {
            ctx.rect(hpBarX, hpBarY, currentHpW, barHeight);
        }
        ctx.fill();

        // 光沢ハイライト
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(hpBarX, hpBarY, Math.max(cornerRadius, currentHpW), barHeight, cornerRadius);
        } else {
            ctx.rect(hpBarX, hpBarY, currentHpW, barHeight);
        }
        ctx.clip();
        
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.beginPath();
        ctx.moveTo(hpBarX, hpBarY);
        ctx.lineTo(hpBarX + currentHpW, hpBarY);
        ctx.lineTo(hpBarX + currentHpW, hpBarY + (barHeight / 2.5));
        ctx.lineTo(hpBarX, hpBarY + (barHeight / 2.5));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(hpBarX, hpBarY, barWidth, barHeight, cornerRadius);
    } else {
        ctx.rect(hpBarX, hpBarY, barWidth, barHeight);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 1;
    const hpTickStart = hpBarY + (barHeight / 2);
    for (let i = 1; i < 10; i++) {
        const tickX = hpBarX + (barWidth / 10) * i;
        ctx.beginPath();
        ctx.moveTo(tickX, hpTickStart);
        ctx.lineTo(tickX, hpBarY + barHeight);
        ctx.stroke();
    }
    
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 3;
    ctx.fillText(`${Math.floor(hero.hp)} / ${hero.maxHp}`, hpBarX + barWidth / 2, hpBarY + barHeight / 2);
    ctx.shadowBlur = 0;

    // ==========================================
    // 4. EXPバー
    // ==========================================
    const expRate = Math.min(1, displayExp / nextMaxExp); 
    const expBarH = barHeight - 4;
    const expBarY = y + 40;
    
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#222222";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(hpBarX, expBarY, barWidth, expBarH, cornerRadius);
    } else {
        ctx.rect(hpBarX, expBarY, barWidth, expBarH);
    }
    ctx.fill();
    
    const currentExpW = Math.max(0, barWidth * expRate);
    if (currentExpW > 0) {
        // 🌟 【変更】経験値フラグが立っている間は白と通常黄色(#f1c40f)に点滅させる！
        if (isExpFlashing) {
            const isWhite = Math.floor(hero.expFlashTimer / 10) % 2 === 0;
            ctx.fillStyle = isWhite ? "#ffffff" : "#f1c40f";
        } else {
            ctx.fillStyle = "#f1c40f"; 
        }

        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(hpBarX, expBarY, Math.max(cornerRadius, currentExpW), expBarH, cornerRadius);
        } else {
            ctx.rect(hpBarX, expBarY, currentExpW, expBarH);
        }
        ctx.fill();

        // 光沢ハイライト
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(hpBarX, expBarY, Math.max(cornerRadius, currentExpW), expBarH, cornerRadius);
        } else {
            ctx.rect(hpBarX, expBarY, currentExpW, expBarH);
        }
        ctx.clip();
        
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        ctx.beginPath();
        ctx.moveTo(hpBarX, expBarY);
        ctx.lineTo(hpBarX + currentExpW, expBarY);
        ctx.lineTo(hpBarX + currentExpW, expBarY + (expBarH / 2.5));
        ctx.lineTo(hpBarX, expBarY + (expBarH / 2.5));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(hpBarX, expBarY, barWidth, expBarH, cornerRadius);
    } else {
        ctx.rect(hpBarX, expBarY, barWidth, expBarH);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 1;
    const expTickStart = expBarY + (expBarH / 2);
    for (let i = 1; i < 10; i++) {
        const tickX = hpBarX + (barWidth / 10) * i;
        ctx.beginPath();
        ctx.moveTo(tickX, expTickStart);
        ctx.lineTo(tickX, expBarY + expBarH);
        ctx.stroke();
    }
    
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px Arial";
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 3;
    ctx.fillText("EXP", hpBarX - 30, expBarY + 11);

    const expPercent = Math.min(100, (displayExp / nextMaxExp) * 100).toFixed(1);
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${Math.floor(displayExp)} / ${nextMaxExp} (${expPercent}%)`, hpBarX + barWidth / 2, expBarY + expBarH / 2);
    ctx.shadowBlur = 0;

    ctx.restore();
    
    // アラートタイマー処理
    if (typeof window.healAlertTimer !== 'undefined' && window.healAlertTimer > 0) {
        window.healAlertTimer--;

        ctx.save();
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const centerX = ctx.canvas.width / 2;
        const centerY = ctx.canvas.height / 2 - 50; 
        const floatOffsetY = (60 - window.healAlertTimer) * 0.5;

        ctx.fillStyle = "black";
        ctx.fillText(window.healAlertText, centerX, centerY - floatOffsetY);

        ctx.fillStyle = "#00ff66";
        ctx.fillText(window.healAlertText, centerX, centerY - floatOffsetY);

        ctx.restore();
    }
}

socket.on('player_healed', (data) => {
    if (typeof hero !== 'undefined' && hero) {
        hero.hp = data.hp;
        
        // 既存の文字用アラート
        //window.healAlertText = `+${data.healAmount} HP RECOVERED!`;
        //window.healAlertTimer = 60; 

        // 🌟 HPバーを一時的に変色させるフラグ（60フレーム ＝ 約1秒間持続）
        hero.hpFlashTimer = 60; 
    }
});

socket.on('exp_updated', (data) => {
    hero.exp = data.exp;
    hero.level = data.level;
    hero.maxExp = data.maxExp;
    
    // 🌟 経験値バーを白と黄色に点滅させる（60フレーム ＝ 約1秒間）
    hero.expFlashTimer = 60;
});

// ============================================================
// :::DRAW_PLAYER_HP::: 🛡️ プレイヤーHPバーのレンダリング管理
// ============================================================
/**
 * 役割：
 * - ステータス表示：背景パネル、外枠、数値テキストの一括描画
 * - 動的フィードバック：HP比率に応じたカラーグラデーションの切り替え（緑→黄→赤）
 * - アニメーション演出：displayRatio を用いたダメージ残像（白バー）の滑らかな追従
 * - メンテナンス性：マジックナンバーを廃し、すべて VIEW_CONFIG に集約
 */
function drawPlayerHP20260913(hero) {
    const uiX = VIEW_CONFIG.ui.paddingX;
    const uiY = VIEW_CONFIG.ui.paddingY;
    const barW = VIEW_CONFIG.ui.hpBarWidth;
    const barH = VIEW_CONFIG.ui.hpBarHeight;

    const maxHp = hero.maxHp || 100;
    const hpRatio = Math.max(0, hero.hp / maxHp);
    const displayRatio = Math.max(0, hero.displayHp / maxHp);

    // 2. 背景のパネル
    ctx.fillStyle = VIEW_CONFIG.ui.panelColor; 
    ctx.beginPath();

    // マジックナンバーを VIEW_CONFIG の項目に置き換え
    ctx.roundRect(
        uiX - 10,                     // パネルの開始位置（少し左に広げる）
        uiY - 25,                     // パネルの開始位置（少し上に広げる）
        VIEW_CONFIG.ui.panelW,        // 設定した幅 (160 + 20 = 180 くらいが目安)
        VIEW_CONFIG.ui.panelH,        // 設定した高さ (55)
        VIEW_CONFIG.ui.borderRadius   // 設定した角丸 (10)
    );
    ctx.fill();

    // 3. "PLAYER HP" の文字
    ctx.textAlign = "left";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("PLAYER HP", uiX, uiY - 8);

    // 4. HPバーの土台
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(uiX, uiY, barW, barH);

    // 5. 🌟 リッチ演出：ダメージの残像
    if (displayRatio > hpRatio) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.fillRect(uiX, uiY, barW * displayRatio, barH);
    }

    // 6. 🌟 リッチ演出：メインのHPバー
    let color1, color2;
    if (hpRatio > 0.5) {
        color1 = "#22c55e"; color2 = "#15803d";
    } else if (hpRatio > 0.2) {
        color1 = "#facc15"; color2 = "#a16207";
    } else {
        color1 = "#ef4444"; color2 = "#991b1b";
    }

    const grad = ctx.createLinearGradient(uiX, uiY, uiX, uiY + barH);
    grad.addColorStop(0, color1); 
    grad.addColorStop(1, color2); 
    ctx.fillStyle = grad;
    ctx.fillRect(uiX, uiY, barW * hpRatio, barH);

    // 7. 外枠
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(uiX, uiY, barW, barH);

    // 8. 数値のテキスト
    ctx.fillStyle = "white";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "black";
    ctx.shadowBlur = 2; 
    ctx.fillText(`${Math.ceil(hero.hp)} / ${maxHp}`, uiX + (barW / 2), uiY + 12);
    ctx.shadowBlur = 0; 
}

/** 2. カバンUI（元のコードの9番に相当） */
/*
function drawBagUI(hero) {
    const inv = hero.inventory || [];
    const counts = {
        gold: inv.filter(t => t === 'gold').length,
        m1: inv.filter(t => t === 'money1').length,
        m3: inv.filter(t => t === 'money3').length
    };

    const invPos = VIEW_CONFIG.ui.inventoryPanelPos; 
    ctx.fillStyle = VIEW_CONFIG.ui.panelColor;
    ctx.beginPath();
    ctx.roundRect(invPos.x, invPos.y, invPos.w, invPos.h, 8);
    ctx.fill();

    ctx.textAlign = "right";
    ctx.font = "bold 14px sans-serif";
    ctx.fillStyle = "white";
    ctx.fillText(`Bag: 🏆x${counts.gold} 💵x${counts.m1} 💰x${counts.m3}`, 780, 578);
}
*/

/** 3. 経験値とデバッグ（元のコードの後半部分に相当） */
/*
function drawExpAndDebug(hero) {
    const expBarX = 20;
    const expBarY = 110; 
    const expBarW = VIEW_CONFIG.ui.expBarWidth; 
    const expBarH = VIEW_CONFIG.ui.expBarHeight;

    // 🌟 全体のズレを防止するため、描画開始時に基準をリセット
    ctx.textBaseline = "alphabetic"; 

    // 1. スコアとレベル
    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(`Score: ${hero.score || 0}`, expBarX, expBarY - 25);
    ctx.fillText(`Lv. ${hero.level || 1}`, expBarX, expBarY - 5);

    // 2. 経験値バーの土台
    ctx.fillStyle = "black";
    ctx.fillRect(expBarX, expBarY, expBarW, expBarH);

    // 3. 経験値の計算
    const currentExp = displayExp || 0; 
    const maxExp = hero.maxExp || 100;
    const expRate = Math.min(1, currentExp / maxExp);

    // 4. 経験値の中身
    ctx.fillStyle = VIEW_CONFIG.ui.expBarColor;  
    ctx.fillRect(expBarX + 1, expBarY + 1, (expBarW - 2) * expRate, expBarH - 2);
    
    // 🌟 5. 経験値バーの中に数値を表示 (追加)
    ctx.save(); // 現在の設定（leftなど）を保存
    ctx.fillStyle = "white"; // 文字色
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center"; // バーの中央に配置するため
    ctx.textBaseline = "middle"; // ⚠️ これがズレの原因だったので、ここでだけ使う
    
    // 整数で表示（アニメーション中の displayExp を四捨五入）
    const displayText = `${Math.round(currentExp)} / ${maxExp}`;
    
    // バーの中心（横：X + 幅の半分、縦：Y + 高さの半分）に描画
    ctx.fillText(displayText, expBarX + expBarW / 2, expBarY + expBarH / 2);
    ctx.restore(); // 保存していた設定に戻す（これで middle が解除される）

    // --- デバッグとRaw表示 ---
    // 🌟 他の描画に影響しないよう、基準をデフォルトに戻しておく
    ctx.textBaseline = "alphabetic"; 
    ctx.textAlign = "left"; 

    ctx.fillStyle = "white";
    ctx.font = "14px monospace";
    //ctx.fillText(`Raw EXP: ${hero.exp || 0}`, 20, 140); 
    //ctx.fillText(`Max EXP: ${hero.maxExp || 100}`, 20, 155);
    
    ctx.save(); 
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)"; 
    //ctx.fillRect(10, 150, 200, 60); 

    ctx.fillStyle = "#00ff00"; 
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "left";

    //ctx.fillText(`DEBUG hero.exp: ${hero.exp}`, 20, 175);
    //ctx.fillText(`DEBUG hero.level: ${hero.level}`, 20, 195);

    ctx.restore(); 
}
*/

// ============================================================
// :::DRAW_CHAT_BUBBLE::: 💬 キャラクター頭上の吹き出しレンダリング（猫魅力強化版）
// ============================================================
// 👇 ここを 'cat' または 'default' に書き換えてスキンを切り替えます
const CHAT_BUBBLE_SKIN = 'cat'; // 'default' | 'cat'

function drawChatBubble(p, text) {
    ctx.save();

    const isCat = (CHAT_BUBBLE_SKIN === 'cat');

    // 1. プレイヤー名と全角コロンを含めた表示テキストを構築
    const playerName = p.name || "名無し";
    const fullText = `${playerName}：${text}`;

    // 2. フォント設定とメトリクス取得
    const fontSize = VIEW_CONFIG.chat.fontSize || 12;
    ctx.font = `500 ${fontSize}px 'Segoe UI', sans-serif`;
    const textWidth = ctx.measureText(fullText).width;

    const paddingX = isCat ? 18 : 14;
    const bw = textWidth + (paddingX * 2);
    const bh = isCat ? 28 : 26;

    // 3. キャラクターの正確な足元・描画Y座標を計算
    const g = p.model_id !== undefined ? p.model_id : (p.group || 0);
    let footOffset = VIEW_CONFIG.player.visualOffset + (VIEW_CONFIG.groupOffsets[g] || 0);
    if (p.y > VIEW_CONFIG.groundThreshold) {
        footOffset += VIEW_CONFIG.player.groundExtraOffset;
    }
    const spriteDrawY = p.y + VIEW_CONFIG.player.hitboxH - VIEW_CONFIG.player.drawH + footOffset;

    // 4. 吹き出しの位置決定（猫耳とくるんしっぽの余白を確保）
    const earExtraY = isCat ? 10 : 0;
    const bx = p.x + 20 - bw / 2;
    const by = spriteDrawY + 70 - bh - earExtraY;

    // 5. 視覚的レイヤー（ドロップシャドウ）
    ctx.shadowColor = isCat ? "rgba(120, 65, 45, 0.22)" : "rgba(0, 0, 0, 0.25)";
    ctx.shadowBlur = 9;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;

    // 6. 背景パネルと枠線
    if (isCat) {
        const bgGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
        bgGrad.addColorStop(0, "#fffdf7");
        bgGrad.addColorStop(1, "#fff2e2");
        ctx.fillStyle = bgGrad;
        ctx.strokeStyle = "#c97b5d";
        ctx.lineWidth = 1.8;
    } else {
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.15)";
        ctx.lineWidth = 1;
    }

    const radius = isCat ? 11 : 6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, radius);
    ctx.fill();
    ctx.stroke();

    // 7. 以降の装飾・文字にはドロップシャドウを継承させない
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    const centerX = bx + bw / 2;

    if (isCat) {
        // 🐱 猫耳（左右2つ＋ピンクの内耳＋小さなハイライト）
        const drawCatEar = (earCenterX, dirSign) => {
            ctx.save();
            ctx.translate(earCenterX, by + 2);
            ctx.rotate(dirSign * 0.14);

            // 外側の耳
            ctx.fillStyle = "#fff9ef";
            ctx.strokeStyle = "#c97b5d";
            ctx.lineWidth = 1.8;
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(-7.5, 2);
            ctx.quadraticCurveTo(-5.5, -10.5, 0, -12.5);
            ctx.quadraticCurveTo(5.5, -10.5, 7.5, 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 内側のピンク耳
            ctx.fillStyle = "#f9a8b8";
            ctx.beginPath();
            ctx.moveTo(-4, 0.5);
            ctx.quadraticCurveTo(-2.5, -6.8, 0, -8.2);
            ctx.quadraticCurveTo(2.5, -6.8, 4, 0.5);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        };

        const earOffset = Math.min(22, Math.max(12, bw * 0.24));
        drawCatEar(bx + earOffset, -1);
        drawCatEar(bx + bw - earOffset, 1);

        // 🌸 ほっぺのチーク（左右）
        ctx.fillStyle = "rgba(251, 146, 172, 0.35)";
        ctx.beginPath();
        ctx.ellipse(bx + 10, by + bh * 0.65, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.ellipse(bx + bw - 10, by + bh * 0.65, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // 🐾 ちょこんと猫ひげ（左右1本ずつ、文字と被らない端っこに控えめに）
        ctx.strokeStyle = "rgba(156, 95, 72, 0.45)";
        ctx.lineWidth = 1.1;
        ctx.lineCap = "round";
        ctx.beginPath();
        // 左ひげ
        ctx.moveTo(bx + 3, by + bh * 0.46);
        ctx.quadraticCurveTo(bx + 7, by + bh * 0.42, bx + 11, by + bh * 0.47);
        // 右ひげ
        ctx.moveTo(bx + bw - 3, by + bh * 0.46);
        ctx.quadraticCurveTo(bx + bw - 7, by + bh * 0.42, bx + bw - 11, by + bh * 0.47);
        ctx.stroke();

        // ➰ 下辺の「くるん」とした猫しっぽ
        ctx.save();
        ctx.strokeStyle = "#c97b5d";
        ctx.fillStyle = "#fff4e6";
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // 根元から少し下へ出て、くるっと丸まるしっぽ
        ctx.beginPath();
        ctx.moveTo(centerX - 3, by + bh - 0.5);
        ctx.quadraticCurveTo(centerX - 2, by + bh + 6, centerX + 4, by + bh + 6.5);
        ctx.arc(centerX + 5.5, by + bh + 4.5, 2.8, Math.PI * 0.5, Math.PI * 2.15, false);
        ctx.stroke();

        // しっぽ先の小さな肉球/クリーム点
        ctx.fillStyle = "#f9a8b8";
        ctx.beginPath();
        ctx.arc(centerX + 5.5, by + bh + 4.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 😺 下中央に小さな「ω」マークをさりげなく添える
        ctx.save();
        ctx.strokeStyle = "rgba(185, 106, 78, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(centerX - 4.5, by + bh - 2.5);
        ctx.quadraticCurveTo(centerX - 2.2, by + bh - 0.3, centerX, by + bh - 2.5);
        ctx.quadraticCurveTo(centerX + 2.2, by + bh - 0.3, centerX + 4.5, by + bh - 2.5);
        ctx.stroke();
        ctx.restore();
    } else {
        // 8. 通常のしっぽ描画
        const tailWidth = 8;
        const tailHeight = 5;

        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.beginPath();
        ctx.moveTo(centerX - tailWidth / 2, by + bh);
        ctx.lineTo(centerX + tailWidth / 2, by + bh);
        ctx.lineTo(centerX, by + bh + tailHeight);
        ctx.closePath();
        ctx.fill();
    }

    // 9. テキスト描画
    ctx.fillStyle = isCat ? "#4a2c2a" : "#222222";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(fullText, centerX, by + bh / 2);

    ctx.restore();
}

// ============================================================
// :::LOAD_CATALOG::: 🗄️ DB読み込み・カタログ成形・ステータス計算
// ============================================================
async function loadItemCatalogFromDB() {
    try {
        const formattedCatalog = {};
        
        // 各カテゴリの名簿を構築するための一時的な箱
        const newEquipNames = {};
        const newConsumeNames = {};
        const newEtcNames = {};
        const newCardNames = {}; // 🌟 モンスターカード名簿用の箱

        // itemCategoriesを構築するための一時的な箱
        const newItemCategories = {};

        // 画像パス構築のための一時的な箱
        const newItemImages = {};

        // 解説文構築のための一時的な箱
        const newItemDescriptions = {};

        // --- A. 🛡️ 装備品 (item_equip_catalog) の読み込み ---
        const [equipResults] = await pool.query("SELECT * FROM item_equip_catalog");
        equipResults.forEach(row => {
            formattedCatalog[row.item_id] = {
                ...row,
                displayName: row.display_name || row.name,
                mainCategory: 'EQUIP', 
                isTradeable: Boolean(row.isTradeable),
                int: row.int 
            };

            if (row.name && row.display_name) {
                newEquipNames[row.name] = row.display_name;
            }

            if (row.name) {
                newItemCategories[row.name] = "EQUIP";
                newItemImages[row.name] = row.image_name ? `/item_assets/${row.image_name}.png` : `/item_assets/${row.name}.png`;
                newItemDescriptions[row.name] = row.description || "特別な効果はないようだ。";
            }
        });

        // --- B. 💊 消費アイテム (item_consume_catalog) の読み込み ---
        const [consumeResults] = await pool.query("SELECT * FROM item_consume_catalog");
        consumeResults.forEach(row => {
            formattedCatalog[row.item_id] = {
                ...row,
                displayName: row.display_name || row.name,
                mainCategory: 'CONSUME',
                isTradeable: row.isTradeable !== undefined ? Boolean(row.isTradeable) : true
            };

            if (row.name && row.display_name) {
                newConsumeNames[row.name] = row.display_name;
            }

            if (row.name) {
                newItemCategories[row.name] = "USE";
                newItemImages[row.name] = row.image_name ? `/item_assets/${row.image_name}.png` : `/item_assets/${row.name}.png`;
                newItemDescriptions[row.name] = row.description || "特別な効果はないようだ。";
            }
        });

        // --- C. 🍁 ETCアイテム (item_etc_catalog) の読み込み ---
        const [etcResults] = await pool.query("SELECT * FROM item_etc_catalog");
        etcResults.forEach(row => {
            formattedCatalog[row.item_id] = {
                ...row,
                displayName: row.display_name || row.name,
                mainCategory: 'ETC',
                isTradeable: row.isTradeable !== undefined ? Boolean(row.isTradeable) : true
            };

            if (row.name && row.display_name) {
                newEtcNames[row.name] = row.display_name;
            }

            if (row.name) {
                newItemCategories[row.name] = "ETC";
                newItemImages[row.name] = row.image_name ? `/item_assets/${row.image_name}.png` : `/item_assets/${row.name}.png`;
                newItemDescriptions[row.name] = row.description || "特別な効果はないようだ。";
            }
        });
        
        // --- D. 🃏 モンスターカード (monster_card_catalog) の読み込み ---
        const [cardResults] = await pool.query("SELECT * FROM monster_card_catalog");
        console.log("🔍 DBから取得したカード一覧:", cardResults);

        cardResults.forEach(row => {
            formattedCatalog[row.item_id] = {
                ...row,
                displayName: row.display_name || row.monster_key,
                mainCategory: 'MONSTER_CARD',
                isTradeable: true
            };

            if (row.monster_key && row.display_name) {
                newCardNames[row.monster_key] = row.display_name;
            }

            if (row.monster_key) {
                // 🌟 モンスターのキー（例: 'monster1' -> 'Monster1'）に変換してご指定のパスを組み立て
                const capitalizedKey = row.monster_key.charAt(0).toUpperCase() + row.monster_key.slice(1);

                newItemCategories[row.monster_key] = "ETC";
                newItemImages[row.monster_key] = `/card_assets/${capitalizedKey}.png`;
                newItemDescriptions[row.monster_key] = row.description || "モンスターの生態が記された貴重なカード。";
            }
        });

        // 1. メモリ上のカタログと各名簿を更新
        ITEM_CATALOG = formattedCatalog;
        EQUIP_NAMES = newEquipNames;
        CONSUME_NAMES = newConsumeNames;
        ETC_NAMES = newEtcNames;
        ITEM_NAMES_CARD = newCardNames; 

        itemCategories = newItemCategories;
        ITEM_IMAGES = newItemImages;
        ITEM_DESCRIPTIONS = newItemDescriptions;

        SERVER_ITEM_NAMES = {
            ...EQUIP_NAMES,
            ...CONSUME_NAMES,
            ...ETC_NAMES,
            ...newCardNames
        };

        // --- 🌟 ITEM_NAMES 形式を動的に生成 ---
        const nextItemNames = {};
        Object.entries(SERVER_ITEM_NAMES).forEach(([key, disp]) => {
            nextItemNames[key] = {
                disp: disp,
                type: itemCategories[key] || "ETC"
            };
        });
        ITEM_NAMES = nextItemNames;

        // --- 🌟 STATIC_ITEMS 形式を動的に生成（isAnimated: false） ---
        STATIC_ITEMS = Object.fromEntries(
            Object.entries(ITEM_NAMES).map(([key, info]) => [
                key,
                {
                    type: info.type,
                    name: key,
                    display_name: info.disp,
                    src: ITEM_IMAGES[key], 
                    isAnimated: false
                }
            ])
        );

        // --- 🌟 🎬 アニメーション項目の定義 ---
        const ANIMATED_ITEMS = {
            "medal1":     { "type": "ETC", "name": "medal1", "display_name": "メダル1", "src": "item_assets/GoldOne_", "isAnimated": true },
            "money5":     { "type": "ETC", "name": "money5", "display_name": "金メダル1", "src": "item_assets/Gold_", "isAnimated": true },
            "money6":     { "type": "ETC", "name": "money6", "display_name": "銀メダル1", "src": "item_assets/Silver_", "isAnimated": true },
            "normal_gold":   { "type": "ETC", "name": "normal_gold", "display_name": "ふつうのお金", "src": "item_assets/GoldOne_", "isAnimated": true },
            "gold_heart": { "type": "ETC", "name": "gold_heart", "display_name": "ハートメダル(金)1", "src": "item_assets/GoldHeart_", "isAnimated": true },
        };

        // --- 🌟 📦 送信用に合体させる ---
        ITEM_CONFIG = { ...ANIMATED_ITEMS, ...STATIC_ITEMS };

        // --- 🛡️ 描画側 (sprites.items) への流し込み（修正版） ---
        if (typeof sprites !== 'undefined' && sprites.items) {
            Object.keys(ITEM_CONFIG).forEach(key => {
                const data = ITEM_CONFIG[key];
                if (!sprites.items[key]) {
                    const img = new Image();
                    img.src = data.src;
                    
                    if (data.isAnimated) {
                        // アニメーションアイテムは従来通り配列として保持
                        sprites.items[key] = [img]; 
                    } else {
                        // 🌟 通常アイテム・モンスターカードは「単体 Image オブジェクト」として登録！
                        sprites.items[key] = img; 
                    }
                }
            });
        }

        // 2. 合計ステータスの計算を実行
        const targetKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];

        Object.keys(ITEM_CATALOG).forEach(id => {
            const item = ITEM_CATALOG[id];
            
            if (item.mainCategory === 'EQUIP') {
                const sum = targetKeys.reduce((acc, key) => {
                    let val = (item[key] || 0);
                    if (key === 'maxHp' || key === 'maxMp') {
                        val = val / 10;
                    }
                    return acc + val;
                }, 0);
                
                item.totalFirstStats = sum;
            } else {
                item.totalFirstStats = 0;
            }
        });

        console.log("✅ ITEM_CATALOG, ITEM_NAMES, STATIC_ITEMS, ITEM_CONFIG の同期が完了しました");
        console.log(`現在の画像パス登録数: ${Object.keys(ITEM_IMAGES).length}件`);
        console.log(`現在の設定(ITEM_CONFIG)登録数: ${Object.keys(ITEM_CONFIG).length}件`);
        
    } catch (err) {
        console.error("❌ アイテムカタログの取得に失敗:", err);
        throw err;
    }
}


// ============================================================
// 🃏 モンスターカード描画ヘルパー
// ============================================================
function drawMonsterCardDrop(ctx, item, img, isImageSafe, pulse, frame) {
    ctx.imageSmoothingEnabled = false;

    const cardW = 32;
    const cardH = 44;

    const cardX = -cardW / 2;
    const cardY = -cardH / 2;
    const cutSize = 5;
    const outerRadius = 2;

    const makeRoundedBevelPath = (x, y, w, h, cut, r) => {
        ctx.beginPath();
        ctx.moveTo(x, y + cut);
        ctx.lineTo(x + cut, y);
        ctx.lineTo(x + w - r, y);
        ctx.arcTo(x + w, y, x + w, y + r, r);
        ctx.lineTo(x + w, y + h - r);
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        ctx.lineTo(x + r, y + h);
        ctx.arcTo(x, y + h, x, y + h - r, r);
        ctx.closePath();
    };

    const rank = Number(item.cardRank ?? item.rank ?? 1);

    let theme = {
        glowColor: "#f59e0b",
        lightBorder: "#fef08a",
        gradTop: "#fde047",
        gradMid: "#eab308",
        gradBottom: "#a16207",
        innerTop: "#fef3c7",
        innerMid: "#fde68a",
        innerBottom: "#d1c4a9",
        isDiamond: false,
        isPlatinum: false,
        isRainbow: false
    };

    if (rank === 1) {
        theme = { glowColor: "#b45309", lightBorder: "#fed7aa", gradTop: "#fb923c", gradMid: "#c2410c", gradBottom: "#7c2d12", innerTop: "#ffedd5", innerMid: "#fed7aa", innerBottom: "#c2410c", isDiamond: false, isPlatinum: false, isRainbow: false };
    } else if (rank === 2) {
        theme = { glowColor: "#94a3b8", lightBorder: "#e2e8f0", gradTop: "#cbd5e1", gradMid: "#64748b", gradBottom: "#334155", innerTop: "#f1f5f9", innerMid: "#cbd5e1", innerBottom: "#64748b", isDiamond: false, isPlatinum: false, isRainbow: false };
    } else if (rank === 3) {
        theme = { glowColor: "#f59e0b", lightBorder: "#fef08a", gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207", innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9", isDiamond: false, isPlatinum: false, isRainbow: false };
    } else if (rank === 4) {
        theme = { glowColor: "#e2e8f0", lightBorder: "#ffffff", gradTop: "#ffffff", gradMid: "#cbd5e1", gradBottom: "#64748b", innerTop: "#ffffff", innerMid: "#e2e8f0", innerBottom: "#cbd5e1", isDiamond: false, isPlatinum: true, isRainbow: false };
    } else if (rank === 5) {
        theme = { glowColor: "#6ee7b7", lightBorder: "#ffffff", gradTop: "#7dd3fc", gradMid: "#0d9488", gradBottom: "#042f2e", innerTop: "#ffffff", innerMid: "#2dd4bf", innerBottom: "#0f766e", isDiamond: true, isPlatinum: false, isRainbow: false };
    } else if (rank >= 6) {
        const hue = ((frame || 0) * 3) % 360;
        theme = {
            glowColor: `hsl(${hue}, 100%, 65%)`,
            lightBorder: "#ffffff",
            gradTop: `hsl(${hue}, 90%, 75%)`,
            gradMid: `hsl(${(hue + 60) % 360}, 90%, 50%)`,
            gradBottom: `hsl(${(hue + 120) % 360}, 90%, 30%)`,
            innerTop: "#ffffff",
            innerMid: `hsl(${hue}, 70%, 90%)`,
            innerBottom: `hsl(${(hue + 60) % 360}, 50%, 80%)`,
            isDiamond: false,
            isPlatinum: false,
            isRainbow: true
        };
    }

    ctx.save();
    ctx.strokeStyle = theme.glowColor;
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.35 + pulse * 0.12;
    makeRoundedBevelPath(cardX - 1, cardY - 1, cardW + 2, cardH + 2, cutSize + 1, outerRadius + 1);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6 + pulse * 0.15;
    makeRoundedBevelPath(cardX - 0.5, cardY - 0.5, cardW + 1, cardH + 1, cutSize, outerRadius);
    ctx.stroke();
    ctx.restore();

    const frameGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    if (theme.isRainbow) {
        frameGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
        frameGrad.addColorStop(0.16, "rgba(255, 200, 90,  1.0)");
        frameGrad.addColorStop(0.33, "rgba(255, 255, 120, 1.0)");
        frameGrad.addColorStop(0.50, "rgba(90,  255, 150, 1.0)");
        frameGrad.addColorStop(0.66, "rgba(90,  230, 255, 1.0)");
        frameGrad.addColorStop(0.83, "rgba(200, 120, 255, 1.0)");
        frameGrad.addColorStop(1.00, "rgba(255, 120, 210, 1.0)");
    } else if (theme.isDiamond) {
        frameGrad.addColorStop(0.00, "#7dd3fc");
        frameGrad.addColorStop(0.50, "#0284c7");
        frameGrad.addColorStop(1.00, "#0369a1");
    } else {
        frameGrad.addColorStop(0, theme.gradTop);
        frameGrad.addColorStop(0.5, theme.gradMid);
        frameGrad.addColorStop(1, theme.gradBottom);
    }

    ctx.fillStyle = frameGrad;
    makeRoundedBevelPath(cardX, cardY, cardW, cardH, cutSize, outerRadius);
    ctx.fill();

    ctx.lineWidth = 1.0;
    ctx.strokeStyle = theme.lightBorder;
    makeRoundedBevelPath(cardX, cardY, cardW, cardH, cutSize, outerRadius);
    ctx.stroke();

    const innerMargin = 1.5;
    const innerX = cardX + innerMargin;
    const innerY = cardY + innerMargin;
    const innerW = cardW - innerMargin * 2;
    const innerH = cardH - innerMargin * 2;
    const innerCut = Math.max(0, cutSize - innerMargin);
    const innerRadius = Math.max(0, outerRadius - innerMargin);

    const makeInnerRoundedBevelPath = (x, y, w, h, cut, r) => {
        ctx.beginPath();
        if (cut > 0) {
            ctx.moveTo(x, y + cut);
            ctx.lineTo(x + cut, y);
        } else {
            ctx.moveTo(x, y);
        }
        ctx.lineTo(x + w - r, y);
        if (r > 0) ctx.arcTo(x + w, y, x + w, y + r, r);
        else ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h - r);
        if (r > 0) ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        else ctx.lineTo(x + w, y + h);
        ctx.lineTo(x + r, y + h);
        if (r > 0) ctx.arcTo(x, y + h, x, y + h - r, r);
        else ctx.lineTo(x, y + h);
        ctx.closePath();
    };

    const innerGrad = ctx.createLinearGradient(innerX + innerW, innerY, innerX, innerY + innerH);
    if (theme.isRainbow) {
        innerGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
        innerGrad.addColorStop(0.16, "rgba(255, 200, 90,  1.0)");
        innerGrad.addColorStop(0.33, "rgba(255, 255, 120, 1.0)");
        innerGrad.addColorStop(0.50, "rgba(90,  255, 150, 1.0)");
        innerGrad.addColorStop(0.66, "rgba(90,  230, 255, 1.0)");
        innerGrad.addColorStop(0.83, "rgba(200, 120, 255, 1.0)");
        innerGrad.addColorStop(1.00, "rgba(255, 120, 210, 1.0)");
    } else if (theme.isDiamond) {
        innerGrad.addColorStop(0.00, "#e0f2fe");
        innerGrad.addColorStop(0.25, "#bae6fd");
        innerGrad.addColorStop(0.50, "#38bdf8");
        innerGrad.addColorStop(0.75, "#0284c7");
        innerGrad.addColorStop(1.00, "#0369a1");
    } else {
        innerGrad.addColorStop(0, theme.innerTop);
        innerGrad.addColorStop(0.5, theme.innerMid);
        innerGrad.addColorStop(1, theme.innerBottom);
    }

    ctx.fillStyle = innerGrad;
    makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
    ctx.fill();

    if (isImageSafe) {
        ctx.save();
        makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
        ctx.clip();

        const imgWidth = img.naturalWidth || img.width;
        const imgHeight = img.naturalHeight || img.height;
        const imgAspect = imgWidth / imgHeight;

        const centerX_img = Math.round(innerX + innerW / 2);
        const centerY_img = Math.round(innerY + innerH / 2);
        ctx.translate(centerX_img, centerY_img);
        ctx.scale(-1, 1);

        const baseSize = Math.min(innerW, innerH);
        let drawImgW, drawImgH;
        if (imgAspect > 1) {
            drawImgW = Math.round(baseSize * 1.35);
            drawImgH = Math.round(drawImgW / imgAspect);
        } else if (imgAspect < 1) {
            drawImgH = Math.round(baseSize * 1.40);
            drawImgW = Math.round(drawImgH * imgAspect);
        } else {
            drawImgW = Math.round(baseSize * 1.35);
            drawImgH = Math.round(baseSize * 1.35);
        }

        ctx.drawImage(
            img,
            -Math.round(drawImgW / 2),
            -Math.round(drawImgH / 2),
            drawImgW,
            drawImgH
        );

        ctx.restore();
    }

    if (theme.isDiamond) {
        ctx.save();
        makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
        ctx.clip();

        const shineGrad = ctx.createLinearGradient(innerX + innerW * 0.9, innerY + innerH * 0.1, innerX + innerW * 0.1, innerY + innerH * 0.9);
        shineGrad.addColorStop(0.00, "rgba(255, 255, 255, 0.0)");
        shineGrad.addColorStop(0.25, "rgba(255, 255, 255, 0.02)");
        shineGrad.addColorStop(0.40, "rgba(255, 255, 255, 0.30)");
        shineGrad.addColorStop(0.50, "rgba(255, 255, 255, 0.60)");
        shineGrad.addColorStop(0.60, "rgba(255, 255, 255, 0.30)");
        shineGrad.addColorStop(0.75, "rgba(255, 255, 255, 0.02)");
        shineGrad.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");

        ctx.fillStyle = shineGrad;
        ctx.fillRect(innerX, innerY, innerW, innerH);
        ctx.restore();
    }

    if (theme.isRainbow) {
        ctx.save();
        ctx.shadowColor = "rgba(255, 255, 255, 0.7)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();
    }

    if (theme.isPlatinum) {
        ctx.save();
        makeInnerRoundedBevelPath(innerX, innerY, innerW, innerH, innerCut, innerRadius);
        ctx.clip();

        const platShine = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
        platShine.addColorStop(0.00, "rgba(255, 255, 255, 0.35)");
        platShine.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
        platShine.addColorStop(0.55, "rgba(255, 255, 255, 0.10)");
        platShine.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");

        ctx.fillStyle = platShine;
        ctx.fillRect(innerX, innerY, innerW, innerH);
        ctx.restore();
    }

    ctx.save();
    makeRoundedBevelPath(cardX, cardY, cardW, cardH, cutSize, outerRadius);
    ctx.clip();

    const sheenGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    sheenGrad.addColorStop(0, "rgba(255, 255, 255, 0.40)");
    sheenGrad.addColorStop(0.3, "rgba(255, 255, 255, 0.0)");
    sheenGrad.addColorStop(1, "rgba(255, 255, 255, 0.0)");

    ctx.fillStyle = sheenGrad;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.restore();

    const dropCount = Number(item.count || 1);
    if (dropCount > 1) {
        ctx.save();
        const badgeText = `x${dropCount}`;
        ctx.font = "bold 9px 'Segoe UI', sans-serif";
        const textW = ctx.measureText(badgeText).width;
        const bw = Math.max(18, textW + 8);
        const bh = 13;
        const bx = (cardW / 2) - bw + 2;
        const by = (cardH / 2) - bh + 2;

        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(bx, by, bw, bh, 3);
        } else {
            ctx.rect(bx, by, bw, bh);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 0.5);
        ctx.restore();
    }
}

// ============================================================
// 🟢 アバター・通常アイテム描画ヘルパー
// ============================================================
function drawAvatarOrStandardDrop(ctx, item, img, isImageSafe, isAvatarItem, drawSize, halfSize, pulse, offset, frame, rawConfig, config) {
    if (isImageSafe) {
        if (isAvatarItem) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const circleSize = drawSize;
            const radius = circleSize / 2;
            const cropX = Number(item.cropX ?? item.crop_x ?? 0.5);
            const cropY = Number(item.cropY ?? item.crop_y ?? 0.6);
            const cropScale = Number(item.cropScale ?? item.crop_scale ?? 3);

            const circleSheetSrc = '//imglive.net/item_assets/Circle1_Sheet_Yellow.png';
            if (!window.itemImageCache) window.itemImageCache = {};
            if (!window.itemImageCache[circleSheetSrc]) {
                const sheetImg = new Image();
                sheetImg.crossOrigin = "anonymous";
                sheetImg.src = circleSheetSrc;
                window.itemImageCache[circleSheetSrc] = sheetImg;
            }
            const circleSheetImg = window.itemImageCache[circleSheetSrc];

            if (
                circleSheetImg &&
                circleSheetImg.complete &&
                typeof circleSheetImg.naturalWidth === 'number' &&
                circleSheetImg.naturalWidth > 0 &&
                typeof circleSheetImg.naturalHeight === 'number' &&
                circleSheetImg.naturalHeight > 0
            ) {
                const cols = 5;
                const rows = 5;
                const totalFrames = cols * rows;
                item._avatarEffectTick = (item._avatarEffectTick || 0) + 1;

                const phaseOffset = Math.abs(Math.floor(Number(offset) || 0));
                const animFrame = (Math.floor(item._avatarEffectTick / 2) + phaseOffset) % totalFrames;

                const col = animFrame % cols;
                const row = Math.floor(animFrame / cols);
                const cellW = circleSheetImg.naturalWidth / cols;
                const cellH = circleSheetImg.naturalHeight / rows;
                const effectSize = circleSize * 1.65;

                ctx.save();
                ctx.rotate(-item.angle);
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = 0.78;
                ctx.drawImage(
                    circleSheetImg,
                    col * cellW,
                    row * cellH,
                    cellW,
                    cellH,
                    -effectSize / 2,
                    -effectSize / 2,
                    effectSize,
                    effectSize
                );
                ctx.restore();
            }

            ctx.save();
            const outerGlow = ctx.createRadialGradient(0, 0, radius * 0.7, 0, 0, radius + 9 + pulse * 3.5);
            outerGlow.addColorStop(0, `rgba(253, 224, 71, ${0.26 + pulse * 0.14})`);
            outerGlow.addColorStop(0.6, `rgba(125, 211, 252, ${0.18 + pulse * 0.12})`);
            outerGlow.addColorStop(1, "rgba(125, 211, 252, 0)");
            ctx.fillStyle = outerGlow;
            ctx.beginPath();
            ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
            ctx.fill();
            ctx.closePath();
            ctx.clip();

            const natW = img.naturalWidth || circleSize;
            const natH = img.naturalHeight || circleSize;
            const imgDrawW = circleSize * cropScale;
            const imgDrawH = circleSize * cropScale * (natH / natW);
            const imgDrawX = -imgDrawW * cropX;
            const imgDrawY = -imgDrawH * cropY;

            ctx.drawImage(img, imgDrawX, imgDrawY, imgDrawW, imgDrawH);

            const glossGrad = ctx.createLinearGradient(0, -radius, 0, radius * 0.55);
            glossGrad.addColorStop(0, "rgba(255, 255, 255, 0.34)");
            glossGrad.addColorStop(0.45, "rgba(255, 255, 255, 0.08)");
            glossGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = glossGrad;
            ctx.fillRect(-radius, -radius, circleSize, circleSize);
            ctx.restore();

            const ringGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
            ringGrad.addColorStop(0, "#fef08a");
            ringGrad.addColorStop(0.5, "#f59e0b");
            ringGrad.addColorStop(1, "#fde047");

            ctx.save();
            ctx.shadowColor = `rgba(251, 191, 36, ${0.45 + pulse * 0.25})`;
            ctx.shadowBlur = 7 + pulse * 3;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.strokeStyle = ringGrad;
            ctx.lineWidth = 2.2;
            ctx.stroke();

            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(1, radius - 2.2), 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.restore();

            const sparkleAlpha = 0.45 + 0.55 * Math.sin((frame || 0) * 0.14 + offset);
            const sx = -radius * 0.62;
            const sy = -radius * 0.62;
            const sr = 3.2 + pulse * 0.8;
            ctx.save();
            ctx.globalAlpha = sparkleAlpha;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.moveTo(sx, sy - sr);
            ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
            ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
            ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
            ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
            ctx.fill();
            ctx.restore();

            ctx.imageSmoothingEnabled = false;
        } else {
            const targetHeight = drawSize;
            const targetWidth = targetHeight * (img.naturalWidth / img.naturalHeight);

            let glowColor = null;
            if ((item.type === 'sword' || item.type === 'shield') &&
                item.totalALLStats !== undefined &&
                item.totalFirstStats !== undefined) {

                const bonus = item.totalALLStats - item.totalFirstStats;

                if (bonus >= 30) {
                    glowColor = "#ff0000";
                } else if (bonus >= 25) {
                    glowColor = "#00ff00";
                } else if (bonus >= 20) {
                    glowColor = "#ffff00";
                } else if (bonus >= 15) {
                    glowColor = "#ff00ff";
                } else if (bonus >= 10) {
                    glowColor = "#00ccff";
                }
            }

            ctx.imageSmoothingEnabled = true;

            if (glowColor) {
                ctx.save();
                ctx.shadowBlur = 20 + pulse * 5;
                ctx.shadowColor = glowColor;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 0;
                ctx.drawImage(img, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);

                ctx.shadowBlur = 5;
                ctx.drawImage(img, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);
                ctx.restore();
            } else {
                ctx.save();
                ctx.shadowBlur = 8 + pulse * 4;
                ctx.shadowColor = "rgba(254, 240, 138, 0.55)";
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 0;
                ctx.drawImage(img, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);
                ctx.restore();
            }

            ctx.imageSmoothingEnabled = false;
        }

        const dropCount = Number(item.count || 1);
        if (dropCount > 1) {
            ctx.save();
            const badgeText = `x${dropCount}`;
            ctx.font = "bold 9px 'Segoe UI', sans-serif";
            const textW = ctx.measureText(badgeText).width;
            const bw = Math.max(18, textW + 8);
            const bh = 13;
            const bx = halfSize - bw + 2;
            const by = halfSize - bh + 2;

            ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
            ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(bx, by, bw, bh, 3);
            } else {
                ctx.rect(bx, by, bw, bh);
            }
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#fef08a";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 0.5);
            ctx.restore();
        }
    } else {
        if (item.type && (item.type.toLowerCase().includes('monster') || item.type === 'monster_card' || item.cardId)) {
            console.warn(`⚠️ [Item Fallback Debug] アイテム '${item.type}' (名前: ${item.name}) が黄色い四角で描画されました。`, {
                configExists: !!rawConfig,
                configSrc: config.src,
                imgExists: !!img,
                imgComplete: img ? img.complete : 'N/A',
                imgSrc: img ? img.src : 'N/A',
                naturalWidth: img ? img.naturalWidth : 'N/A',
                naturalHeight: img ? img.naturalHeight : 'N/A'
            });
        }

        ctx.fillStyle = "#ffd700";
        ctx.fillRect(-8, -8, 16, 16);
    }
}

// ============================================================
// :::DRAW_ITEMS::: 💎 フィールド上のドロップアイテム描画 (丸枠＆アイテム感マシマシ版)
// ============================================================
function drawItems(items, frame) {
    if (!items || !Array.isArray(items) || items.length === 0) return;

    if (!window.itemImageCache) window.itemImageCache = {};
    if (!window.photoDropImageCache) window.photoDropImageCache = {};

    const safeFrame = frame || 0;
    const baseDrawSize = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.item && VIEW_CONFIG.item.drawSize) || 32;
    const floatSpeed = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.item && VIEW_CONFIG.item.floatSpeed) || 0.08;
    const floatAmplitude = (typeof VIEW_CONFIG !== 'undefined' && VIEW_CONFIG.item && VIEW_CONFIG.item.floatAmplitude) || 3;

    for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        if (!item || item.isPickedUp) continue;

        ctx.save();

        const offset = item.id || (item.x + item.y);
        const pulse = 0.5 + 0.5 * Math.sin(safeFrame * 0.08 + offset);
        const floatY = item.landed
            ? -Math.abs(Math.sin(safeFrame * floatSpeed + offset) * floatAmplitude)
            : 0;

        const numericItemId = Number(item.item_id || item.itemId || 0);
        const typeStr = item.type ? String(item.type) : '';
        const typeLower = typeStr.toLowerCase();

        const isMonsterCard = Boolean(
            item.cardId ||
            typeStr === 'monster_card' ||
            item.category === 'card' ||
            typeLower.startsWith('monster')
        );
        const isPhotoDrop = !isMonsterCard && Boolean(
            item.isPhoto ||
            typeStr === 'photo_drop' ||
            item.category === 'photo'
        );
        const isAvatarItem = !isMonsterCard && !isPhotoDrop && Boolean(
            item.isCircleIcon ||
            item.iconUrl ||
            item.icon_url ||
            (numericItemId >= 50000 && numericItemId < 60000) ||
            typeStr.startsWith('avatar_')
        );

        const drawSize = (isAvatarItem || isPhotoDrop)
            ? Number(item.dropSize || item.iconSize || (isPhotoDrop ? 42 : 44))
            : baseDrawSize;
        const halfSize = drawSize / 2;

        const centerX = item.x + halfSize;
        const centerY = item.y + halfSize;

        ctx.translate(centerX, centerY + floatY);

        if (item.rotateSpeed && item.rotateSpeed !== 0 && !item.landed) {
            item.angle = (item.angle || 0) - item.rotateSpeed;
            ctx.rotate(item.angle);
        } else {
            item.angle = 0;
        }

        const rawConfig = (typeof ITEM_CONFIG !== 'undefined') ? ITEM_CONFIG[item.type] : null;
        const config = rawConfig || {
            name: item.type,
            display_name: item.name || "不明なアイテム",
            src: "",
            isAnimated: false
        };

        let img = null;
        if (isMonsterCard) {
            const rawKey = item.monsterKey || item.name || (item.type !== 'monster_card' ? item.type : null);
            const mKey = rawKey ? String(rawKey) : null;
            const capitalizedKey = mKey ? (mKey.charAt(0).toUpperCase() + mKey.slice(1)) : null;

            const primarySrc = capitalizedKey ? `/card_assets/${capitalizedKey}.png` : null;
            const fallbackIcon = item.iconUrl || item.icon_url || null;
            const fallbackSrc = fallbackIcon
                ? ((String(fallbackIcon).startsWith('/') || String(fallbackIcon).startsWith('http'))
                    ? String(fallbackIcon)
                    : `/${fallbackIcon}`)
                : null;

            const resolvedSrc = primarySrc || fallbackSrc;

            if (resolvedSrc) {
                if (!window.itemImageCache[resolvedSrc]) {
                    const cardImg = new Image();
                    cardImg.crossOrigin = "anonymous";
                    if (fallbackSrc && fallbackSrc !== resolvedSrc) {
                        cardImg.onerror = () => {
                            if (!cardImg._triedFallback) {
                                cardImg._triedFallback = true;
                                cardImg.src = fallbackSrc;
                            }
                        };
                    }
                    cardImg.src = resolvedSrc;
                    window.itemImageCache[resolvedSrc] = cardImg;
                }
                img = window.itemImageCache[resolvedSrc];
            }
        } else if (isPhotoDrop) {
            let rawPhotoSrc = item.photo_src || item.photoSrc || '';

            // photo_src が空の場合、clientPhotoPool から1回だけ補完を試みる（描画ループの負荷・連発を防止）
            if (!rawPhotoSrc && !item._photoPoolTried && Array.isArray(window.clientPhotoPool) && window.clientPhotoPool.length > 0) {
                item._photoPoolTried = true;
                for (let pIdx = 0; pIdx < window.clientPhotoPool.length; pIdx++) {
                    const p = window.clientPhotoPool[pIdx];
                    if (p && p.photo_src) {
                        rawPhotoSrc = p.photo_src;
                        item.photo_src = p.photo_src;
                        if (!item.name && p.photo_name) item.name = p.photo_name;
                        if (!item.photo_id && p.photo_id) item.photo_id = p.photo_id;
                        break;
                    }
                }
            }

            const normalizedPhotoSrc = rawPhotoSrc
                ? (typeof normalizePhotoSrc === 'function' ? normalizePhotoSrc(rawPhotoSrc) : String(rawPhotoSrc))
                : '';

            if (normalizedPhotoSrc) {
                if (!window.itemImageCache[normalizedPhotoSrc]) {
                    const newPhotoImg = new Image();
                    if (!normalizedPhotoSrc.startsWith('data:') && normalizedPhotoSrc.startsWith('http')) {
                        try {
                            const urlObj = new URL(normalizedPhotoSrc);
                            if (urlObj.origin === window.location.origin) {
                                newPhotoImg.crossOrigin = 'anonymous';
                            }
                        } catch (_) {}
                    }
                    newPhotoImg._photoLoadStatus = 'loading';
                    newPhotoImg.onload = () => {
                        newPhotoImg._photoLoadStatus = 'loaded';
                        newPhotoImg._photoReady = true;
                    };
                    newPhotoImg.onerror = () => {
                        newPhotoImg._photoLoadStatus = 'error';
                        newPhotoImg._photoError = true;
                    };
                    newPhotoImg.src = normalizedPhotoSrc;
                    window.itemImageCache[normalizedPhotoSrc] = newPhotoImg;
                }
                img = window.itemImageCache[normalizedPhotoSrc];
                if (!window.photoDropImageCache[normalizedPhotoSrc]) {
                    window.photoDropImageCache[normalizedPhotoSrc] = img;
                }
            }
        }

        if (!img && typeof sprites !== 'undefined' && sprites.items && config.name && sprites.items[config.name]) {
            img = config.isAnimated && Array.isArray(sprites.items[config.name])
                ? sprites.items[config.name][Math.floor((safeFrame + (offset * 10)) / 10) % 10]
                : sprites.items[config.name];
        }

        const isImageSafe = Boolean(
            img &&
            img.complete &&
            typeof img.naturalWidth === 'number' &&
            img.naturalWidth > 0 &&
            typeof img.naturalHeight === 'number' &&
            img.naturalHeight > 0
        );

        if (isMonsterCard) {
            drawMonsterCardDrop(ctx, item, img, isImageSafe, pulse, safeFrame);
        } else if (isPhotoDrop) {
            drawPhotoDropItem(ctx, item, drawSize, pulse, offset, safeFrame);
        } else {
            drawAvatarOrStandardDrop(ctx, item, img, isImageSafe, isAvatarItem, drawSize, halfSize, pulse, offset, safeFrame, rawConfig, config);
        }

        ctx.restore();
    }
	
	if (typeof drawPhotoSuctions === 'function') {
        drawPhotoSuctions(ctx, ctx.canvas.width * 0.5, ctx.canvas.height * 0.5);
    }
}

// ============================================================
// 📷 写真ドロップ描画ヘルパー（ID経由ロード ＋ 1回焼き込み版）
// ============================================================
function getOrCreateBakedPhotoDrop(item, circleSize, photoImg) {
    const cacheKeyId = String(
        item.image_id ?? item.wiki_image_id ?? item.photo_id ?? item.id ?? ''
    );
    const hasPhoto = Boolean(
        photoImg &&
        !photoImg._photoError &&
        photoImg.complete &&
        photoImg.naturalWidth > 0 &&
        photoImg.naturalHeight > 0
    );
    const readyKey = hasPhoto ? 'ready' : 'pending';
    const key = `${cacheKeyId}_${circleSize}_${readyKey}`;

    if (!window._photoBakedCache) window._photoBakedCache = Object.create(null);
    if (window._photoBakedCache[key]) {
        return window._photoBakedCache[key];
    }

    const pad = 16;
    const bCanvas = document.createElement('canvas');
    bCanvas.width = Math.ceil(circleSize + pad * 2);
    bCanvas.height = Math.ceil(circleSize + pad * 2);
    const bCtx = bCanvas.getContext('2d');

    const cx = bCanvas.width / 2;
    const cy = bCanvas.height / 2;
    const radius = circleSize / 2;

    bCtx.imageSmoothingEnabled = true;
    bCtx.imageSmoothingQuality = 'high';

    // 1. 外側グロー（焼き込み時に1回だけ）
    const outerGlow = bCtx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius + 11);
    outerGlow.addColorStop(0, 'rgba(125, 211, 252, 0.34)');
    outerGlow.addColorStop(0.65, 'rgba(167, 243, 208, 0.20)');
    outerGlow.addColorStop(1, 'rgba(125, 211, 252, 0)');
    bCtx.fillStyle = outerGlow;
    bCtx.beginPath();
    bCtx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
    bCtx.fill();

    // 2. 円形クリップ内に実写真（ロード前・エラー時は📷）
    bCtx.save();
    bCtx.beginPath();
    bCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    bCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    bCtx.fill();
    bCtx.clip();

    if (hasPhoto) {
        const natW = photoImg.naturalWidth;
        const natH = photoImg.naturalHeight;
        const coverScale = Math.max(circleSize / natW, circleSize / natH);
        const imgDrawW = natW * coverScale;
        const imgDrawH = natH * coverScale;
        bCtx.drawImage(photoImg, cx - imgDrawW / 2, cy - imgDrawH / 2, imgDrawW, imgDrawH);
    } else {
        bCtx.font = `${Math.max(12, Math.round(circleSize * 0.45))}px sans-serif`;
        bCtx.textAlign = 'center';
        bCtx.textBaseline = 'middle';
        bCtx.fillStyle = '#ffffff';
        bCtx.fillText('📷', cx, cy + 0.5);
    }

    // 光沢
    const glossGrad = bCtx.createLinearGradient(cx, cy - radius, cx, cy + radius * 0.55);
    glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
    glossGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
    glossGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    bCtx.fillStyle = glossGrad;
    bCtx.fillRect(cx - radius, cy - radius, circleSize, circleSize);
    bCtx.restore();

    // 3. 外枠リング
    const ringGrad = bCtx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    ringGrad.addColorStop(0, '#e0f2fe');
    ringGrad.addColorStop(0.5, '#38bdf8');
    ringGrad.addColorStop(1, '#bae6fd');

    bCtx.save();
    bCtx.shadowColor = 'rgba(56, 189, 248, 0.55)';
    bCtx.shadowBlur = 8;
    bCtx.beginPath();
    bCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    bCtx.strokeStyle = ringGrad;
    bCtx.lineWidth = 2.2;
    bCtx.stroke();

    bCtx.shadowBlur = 0;
    bCtx.beginPath();
    bCtx.arc(cx, cy, Math.max(1, radius - 2.2), 0, Math.PI * 2);
    bCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    bCtx.lineWidth = 0.8;
    bCtx.stroke();
    bCtx.restore();

    // キャッシュ上限管理（80件）
    const keys = Object.keys(window._photoBakedCache);
    if (keys.length > 80) {
        delete window._photoBakedCache[keys[0]];
    }

    const entry = { canvas: bCanvas, pad };
    window._photoBakedCache[key] = entry;
    return entry;
}

function requestWikiPhotoCatalogOnce() {
    if (window._wikiPhotoCatalogRequested) return;
    if (typeof socket === 'undefined' || !socket || typeof socket.emit !== 'function') return;

    window._wikiPhotoCatalogRequested = true;
    if (!window.photoSrcMapById) window.photoSrcMapById = Object.create(null);

    const invalidateGroundPhotoCache = () => {
        if (window._photoBakedCache && typeof window._photoBakedCache === 'object') {
            Object.keys(window._photoBakedCache).forEach((k) => {
                delete window._photoBakedCache[k];
            });
        }
        if (window.photoDropImageCache && typeof window.photoDropImageCache === 'object') {
            Object.keys(window.photoDropImageCache).forEach((k) => {
                delete window.photoDropImageCache[k];
            });
        }
    };

    const handlePhotoData = (payload) => {
        const list = Array.isArray(payload?.photos) ? payload.photos : [];
        let updatedAny = false;

        for (const p of list) {
            if (!p || typeof p !== 'object') continue;
            const src = (typeof p.photo_src === 'string' && p.photo_src.trim())
                ? p.photo_src.trim()
                : ((typeof p.image_url === 'string' && p.image_url.trim())
                    ? p.image_url.trim()
                    : ((typeof p.image_data === 'string' && p.image_data.trim()) ? p.image_data.trim() : ''));
            if (!src) continue;

            const keys = [p.image_id, p.photo_id, p.id].filter(v => v !== null && v !== undefined && v !== '');
            for (const k of keys) {
                window.photoSrcMapById[String(k)] = src;
                updatedAny = true;
            }
        }

        if (updatedAny) {
            invalidateGroundPhotoCache();
        }
    };

    if (typeof socket.on === 'function') {
        socket.on('receive_photo_data', handlePhotoData);
    } else if (typeof socket.once === 'function') {
        socket.once('receive_photo_data', handlePhotoData);
    }

    socket.emit('request_photo_data');
}

function resolveDropPhotoSrc(item, idKey) {
    const normalizedIdKey = (idKey !== undefined && idKey !== null) ? String(idKey).trim() : '';

    // 1. まずは ID から photoSrcMapById を探す
    if (normalizedIdKey && window.photoSrcMapById && typeof window.photoSrcMapById[normalizedIdKey] === 'string') {
        const mapped = window.photoSrcMapById[normalizedIdKey].trim();
        if (mapped) {
            if (item) item._fixedPhotoSrc = mapped;
            return mapped;
        }
    }

    // 2. アイテム自身に直接持っている画像ソースを確認
    const direct = item?.photo_src || item?.photoSrc || item?.image_url || item?.image_data || item?.photo_url || '';
    if (typeof direct === 'string' && direct.trim()) {
        const trimmedDirect = direct.trim();
        if (item) item._fixedPhotoSrc = trimmedDirect;
        return trimmedDirect;
    }

    // 3. clientPhotoPool から idKey に一致する写真を探す
    if (normalizedIdKey && Array.isArray(window.clientPhotoPool) && window.clientPhotoPool.length > 0) {
        const matched = window.clientPhotoPool.find(
            entry => entry && String(entry.photo_id ?? entry.image_id ?? entry.wiki_image_id ?? entry.id ?? '').trim() === normalizedIdKey
        );
        if (matched) {
            const matchedSrc = matched.photo_src || matched.photoSrc || matched.image_url || matched.image_data || '';
            if (typeof matchedSrc === 'string' && matchedSrc.trim()) {
                const trimmedMatched = matchedSrc.trim();
                if (item) item._fixedPhotoSrc = trimmedMatched;
                return trimmedMatched;
            }
        }
    }

    // 4. すでにアイテムごとに確定済みのソースがあればそれを返す（パラパラ切り替わり防止）
    if (item && typeof item._fixedPhotoSrc === 'string' && item._fixedPhotoSrc.trim()) {
        return item._fixedPhotoSrc.trim();
    }

    // 5. idKey が未指定のときだけフォールバックで1件選ぶ（idKey があるのに未解決のときは一瞬の誤表示を防ぐため空文字を返す）
    if (!normalizedIdKey) {
        if (window.photoSrcMapById && typeof window.photoSrcMapById === 'object') {
            const values = Object.values(window.photoSrcMapById).filter(v => typeof v === 'string' && v.trim());
            if (values.length > 0) {
                const seed = Number(item?.id) || Math.floor(Math.random() * 100000);
                const picked = values[Math.abs(Math.floor(seed)) % values.length].trim();
                if (item) item._fixedPhotoSrc = picked;
                return picked;
            }
        }
        if (Array.isArray(window.clientPhotoPool) && window.clientPhotoPool.length > 0) {
            const p = window.clientPhotoPool.find(entry => entry && (entry.photo_src || entry.image_url || entry.image_data));
            if (p) {
                const picked = String(p.photo_src || p.image_url || p.image_data).trim();
                if (item) item._fixedPhotoSrc = picked;
                return picked;
            }
        }
    }

    return '';
}

function drawPhotoSuctions(ctx, targetX, targetY, dt = 1 / 60) {
  const list = window._photoSuctionEffects;
  if (!ctx || !Array.isArray(list) || list.length === 0) return;

  for (let i = list.length - 1; i >= 0; i--) {
    const fx = list[i];
    fx.elapsed += Math.min(Math.max(dt, 0.001), 0.1);

    const t = Math.min(fx.elapsed / fx.duration, 1);
    const ease = t * t;

    const sx = typeof fx.startX === 'number' ? fx.startX : targetX;
    const sy = typeof fx.startY === 'number' ? fx.startY : targetY - 24;

    const x = sx + (targetX - sx) * ease;
    const y = sy + (targetY - sy) * ease;
    const scale = 1 - 0.7 * ease;
    const radius = Math.max(6, (fx.size * 0.5) * scale);
    const alpha = 1 - 0.85 * ease;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();

    if (fx.img && !fx.img._photoError && fx.img.complete && fx.img.naturalWidth > 0) {
      const d = radius * 2;
      const cover = Math.max(d / fx.img.naturalWidth, d / fx.img.naturalHeight);
      const dw = fx.img.naturalWidth * cover;
      const dh = fx.img.naturalHeight * cover;
      ctx.drawImage(fx.img, x - dw / 2, y - dh / 2, dw, dh);
    }
    ctx.restore();

    if (t >= 1) {
      list.splice(i, 1);
    }
  }
}

function drawPhotoDropItem(ctx, item, drawSize, pulse, offset, frame) {
    const circleSize = drawSize;
    const rawId = item.image_id ?? item.wiki_image_id ?? item.photo_id ?? null;
    const idKey = (rawId !== null && rawId !== undefined && rawId !== '') ? String(rawId) : '';

    if (!window.photoDropImageCache) window.photoDropImageCache = Object.create(null);
    if (idKey && typeof requestWikiPhotoCatalogOnce === 'function') {
        requestWikiPhotoCatalogOnce();
    }

    const src = typeof resolveDropPhotoSrc === 'function' ? resolveDropPhotoSrc(item, idKey) : '';
    const cacheKey = idKey || (src ? `src_${src.slice(0, 48)}` : '');

    let photoImg = null;
    if (cacheKey) {
        const existingImg = window.photoDropImageCache[cacheKey];
        if (src && (!existingImg || existingImg._boundSrc !== src)) {
            const pImg = new Image();
            pImg.crossOrigin = 'anonymous';
            pImg._boundSrc = src;
            pImg._photoIdKey = cacheKey;
            pImg.onload = () => {
                pImg._photoReady = true;
                if (window._photoBakedCache && typeof window._photoBakedCache === 'object') {
                    Object.keys(window._photoBakedCache).forEach((k) => {
                        if (k.startsWith(`${cacheKey}_`) || (item && item.id != null && k.startsWith(`${String(item.id)}_`))) {
                            delete window._photoBakedCache[k];
                        }
                    });
                }
            };
            pImg.onerror = () => {
                pImg._photoError = true;
            };
            pImg.src = src;
            window.photoDropImageCache[cacheKey] = pImg;
        }
        photoImg = window.photoDropImageCache[cacheKey] || null;
    }

    const isPhotoReady = Boolean(
        photoImg &&
        !photoImg._photoError &&
        photoImg.complete &&
        typeof photoImg.naturalWidth === 'number' &&
        photoImg.naturalWidth > 0 &&
        typeof photoImg.naturalHeight === 'number' &&
        photoImg.naturalHeight > 0
    );

    if (isPhotoReady && !photoImg._bakedClearedOnce && window._photoBakedCache) {
        photoImg._bakedClearedOnce = true;
        Object.keys(window._photoBakedCache).forEach((k) => {
            if ((cacheKey && k.startsWith(`${cacheKey}_`)) || (item && item.id != null && k.startsWith(`${String(item.id)}_`))) {
                delete window._photoBakedCache[k];
            }
        });
    }

    // 🌟 4x4 スプライトシート（Select_FX_5_Sheet_Blue.png）枠拡大版
    const blueSheetSrc = '//imglive.net/item_assets/Select_FX_5_Sheet_Blue.png';
    if (!window.itemImageCache) window.itemImageCache = {};
    if (!window.itemImageCache[blueSheetSrc]) {
        const sheetImg = new Image();
        sheetImg.crossOrigin = "anonymous";
        sheetImg.src = blueSheetSrc;
        window.itemImageCache[blueSheetSrc] = sheetImg;
    }
    const blueSheetImg = window.itemImageCache[blueSheetSrc];

    if (
        blueSheetImg &&
        blueSheetImg.complete &&
        typeof blueSheetImg.naturalWidth === 'number' &&
        blueSheetImg.naturalWidth > 0 &&
        typeof blueSheetImg.naturalHeight === 'number' &&
        blueSheetImg.naturalHeight > 0
    ) {
        const cols = 4;
        const rows = 4;
        const totalFrames = cols * rows;
        item._photoEffectTick = (item._photoEffectTick || 0) + 1;

        const phaseOffset = Math.abs(Math.floor(Number(offset) || 0));
        const animFrame = (Math.floor(item._photoEffectTick / 2) + phaseOffset) % totalFrames;

        const col = animFrame % cols;
        const row = Math.floor(animFrame / cols);
        const cellW = blueSheetImg.naturalWidth / cols;
        const cellH = blueSheetImg.naturalHeight / rows;
        const effectSize = circleSize * 2.1;

        ctx.save();
        ctx.rotate(-(item.angle || 0));
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.78;
        ctx.drawImage(
            blueSheetImg,
            col * cellW,
            row * cellH,
            cellW,
            cellH,
            -effectSize / 2,
            -effectSize / 2,
            effectSize,
            effectSize
        );
        ctx.restore();
    }

    const baked = getOrCreateBakedPhotoDrop(item, circleSize, isPhotoReady ? photoImg : null);
    const scale = 1 + (Number(pulse) || 0) * 0.04;
    const drawW = baked.canvas.width * scale;
    const drawH = baked.canvas.height * scale;

    ctx.save();
    ctx.drawImage(baked.canvas, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
}

// --- ホットバー専用のキャッシュ用キャンバス ---
let _hotbarCacheCanvas = null;
let _hotbarCacheCtx = null;
let _lastHotbarStateKey = "";

/**
- 🎒 ホットバー／ショートカット用インベントリ描画（バッグ側と完全統一の高精細版）
 */
function drawInventoryGrid(ctx, inventory) {
    if (!ctx || !inventory) return;

    const slotSize = 40;
    const padding = 8;
    const startX = 20;
    const startY = 130;
    const totalSlots = 10;
    const slotPadding = 6;

    let mX = (typeof mouseX !== 'undefined') ? mouseX : -1;
    let mY = (typeof mouseY !== 'undefined') ? mouseY : -1;

    // ホバーされているスロットのインデックスを判定
    let hoveredSlotIndex = -1;
    for (let i = 0; i < totalSlots; i++) {
        const x = startX + (slotSize + padding) * i;
        const y = startY;
        if (!window.isDisconnected && mX >= x && mX <= x + slotSize && mY >= y && mY <= y + slotSize) {
            hoveredSlotIndex = i;
            break;
        }
    }

    // 🌟 装備の現在ステータス合計と BONUS 値・グロー色を算出するヘルパー
    const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];
    const calcStatsSum = (obj) => {
        if (!obj || typeof obj !== 'object') return 0;
        return statKeys.reduce((acc, key) => {
            let val = parseInt(obj[key], 10);
            if (Number.isNaN(val)) val = 0;
            if (key === 'maxHp' || key === 'maxMp') val = val / 10;
            return acc + val;
        }, 0);
    };

    const getEquipGlowInfo = (targetItem) => {
        if (!targetItem || typeof targetItem !== 'object') {
            return { currentAllStats: 0, bonus: 0, glowColor: null };
        }

        const isEquip = (
            targetItem.type === 'sword' ||
            targetItem.type === 'shield' ||
            targetItem.type === 'cape' ||
            ['sword', 'shield', 'cape', 'helmet', 'armor', 'gloves', 'shoes'].includes(targetItem.item_type) ||
            Boolean(targetItem.equipment_id)
        );

        if (!isEquip) {
            return { currentAllStats: 0, bonus: 0, glowColor: null };
        }

        const currentAllStats = calcStatsSum(targetItem);

        let baseStats = targetItem.totalFirstStats;
        if (baseStats === undefined || baseStats === null || Number.isNaN(Number(baseStats))) {
            const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
            if (typeof ITEM_CATALOG !== 'undefined' && catalogId && ITEM_CATALOG[catalogId]) {
                baseStats = calcStatsSum(ITEM_CATALOG[catalogId]);
            } else {
                baseStats = currentAllStats;
            }
        }

        const bonus = currentAllStats - Number(baseStats || 0);

        let glowColor = null;
        if (bonus >= 30) glowColor = "#ff0000";      // 神級
        else if (bonus >= 25) glowColor = "#00ff00"; // 超伝説
        else if (bonus >= 20) glowColor = "#ffff00"; // 極上
        else if (bonus >= 15) glowColor = "#ff00ff"; // 伝説
        else if (bonus >= 10) glowColor = "#00ccff"; // 希少

        return { currentAllStats, bonus, glowColor };
    };

    // 🌟 アバターアイテム用：iconUrl から画像を解決・キャッシュするヘルパー
    const resolveHotbarAvatarImage = (targetItem) => {
        if (!targetItem) return null;
        const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
        const catalogEntry =
            (catalogId && typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) ||
            (targetItem.type && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[targetItem.type]) ||
            null;

        const rawUrl =
            targetItem.iconUrl ||
            targetItem.icon_url ||
            catalogEntry?.iconUrl ||
            catalogEntry?.icon_url ||
            null;

        if (!rawUrl) return null;

        let resolvedSrc = String(rawUrl);
        if (typeof IMAGE_DOMAIN !== 'undefined' && IMAGE_DOMAIN !== "") {
            if (resolvedSrc.startsWith('/') && IMAGE_DOMAIN.endsWith('/')) {
                resolvedSrc = resolvedSrc.substring(1);
            }
            if (!resolvedSrc.startsWith('http://') && !resolvedSrc.startsWith('https://')) {
                resolvedSrc = IMAGE_DOMAIN + resolvedSrc;
            }
        } else if (!resolvedSrc.startsWith('/') && !resolvedSrc.startsWith('http://') && !resolvedSrc.startsWith('https://')) {
            resolvedSrc = '/' + resolvedSrc;
        }

        if (!window.itemImageCache) window.itemImageCache = {};
        if (!window.itemImageCache[resolvedSrc]) {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                _lastHotbarStateKey = "";
            };
            img.src = resolvedSrc;
            window.itemImageCache[resolvedSrc] = img;
        }
        return window.itemImageCache[resolvedSrc];
    };

    // 🌟 スロット表示用画像の解決ヘルパー
    const resolveHotbarSlotImage = (targetItem, isAvatarItem) => {
        if (!targetItem || !targetItem.type) return null;
        const type = targetItem.type;
        let displayImg = null;

        if (isAvatarItem) {
            displayImg = resolveHotbarAvatarImage(targetItem);
        }
        if (!displayImg && targetItem.image) {
            displayImg = targetItem.image;
        } else if (!displayImg && typeof itemImages !== 'undefined' && itemImages[type]) {
            displayImg = itemImages[type];
        } else if (!displayImg && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[type]) {
            let config = ITEM_CONFIG[type];
            displayImg = config.isAnimated ? (config.images ? config.images[0] : null) : config.image;

            if (!displayImg && config.src) {
                if (!config._tempImg) {
                    config._tempImg = new Image();
                    config._tempImg.crossOrigin = "anonymous";
                    let baseSrc = config.src;
                    if (typeof IMAGE_DOMAIN !== 'undefined' && IMAGE_DOMAIN !== "") {
                        if (baseSrc.startsWith('/') && IMAGE_DOMAIN.endsWith('/')) {
                            baseSrc = baseSrc.substring(1);
                        }
                        baseSrc = IMAGE_DOMAIN + baseSrc;
                    }
                    config._tempImg.src = baseSrc;
                }
                displayImg = config._tempImg;
            }
        }
        return displayImg;
    };

    // 🌟 アバター丸アイコン判定＆クロップ設定取得ヘルパー
    const getHotbarCircleAvatarInfo = (targetItem) => {
        if (!targetItem) return null;
        const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
        const catalogEntry =
            (catalogId && typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) ||
            (targetItem.type && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[targetItem.type]) ||
            null;

        const numericId = Number(catalogId || catalogEntry?.item_id || 0);
        const keyName = String(targetItem.type || targetItem.name || catalogEntry?.name || '');

        const isCircleAvatar = Boolean(
            targetItem.isCircleIcon ||
            catalogEntry?.isCircleIcon ||
            targetItem.iconUrl ||
            targetItem.icon_url ||
            catalogEntry?.iconUrl ||
            catalogEntry?.icon_url ||
            (numericId >= 50000 && numericId < 60000) ||
            keyName.startsWith('avatar_')
        );

        if (!isCircleAvatar) return null;

        return {
            cropX: Number(targetItem.cropX ?? targetItem.crop_x ?? catalogEntry?.cropX ?? catalogEntry?.crop_x ?? 0.5),
            cropY: Number(targetItem.cropY ?? targetItem.crop_y ?? catalogEntry?.cropY ?? catalogEntry?.crop_y ?? 0.25),
            cropScale: Number(targetItem.cropScale ?? targetItem.crop_scale ?? catalogEntry?.cropScale ?? catalogEntry?.crop_scale ?? 1.5)
        };
    };

    // 🌟 丸切り抜き描画ヘルパー
    const drawHotbarIconWithOptionalCircle = (targetCtx, targetImg, targetItem, drawX, drawY, drawW, drawH, shadowBlurMain, shadowBlurSub, shadowCol) => {
        const circleInfo = getHotbarCircleAvatarInfo(targetItem);

        targetCtx.save();

        if (circleInfo) {
            const radius = Math.min(drawW, drawH) / 2;
            const cx = drawX + drawW / 2;
            const cy = drawY + drawH / 2;

            targetCtx.beginPath();
            targetCtx.arc(cx, cy, radius, 0, Math.PI * 2);
            targetCtx.closePath();
            targetCtx.clip();

            const natW = targetImg.naturalWidth || drawW;
            const natH = targetImg.naturalHeight || drawH;
            const imgDrawW = drawW * circleInfo.cropScale;
            const imgDrawH = drawW * circleInfo.cropScale * (natH / natW);
            const imgDrawX = cx - imgDrawW * circleInfo.cropX;
            const imgDrawY = cy - imgDrawH * circleInfo.cropY;

            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(targetImg, imgDrawX, imgDrawY, imgDrawW, imgDrawH);
        } else if (shadowBlurMain > 0) {
            targetCtx.shadowBlur = shadowBlurMain;
            targetCtx.shadowColor = shadowCol;
            targetCtx.shadowOffsetX = 0;
            targetCtx.shadowOffsetY = 0;
            targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);

            if (shadowBlurSub > 0) {
                targetCtx.shadowBlur = shadowBlurSub;
                targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);
            }

            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);
        } else {
            targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);
        }

        targetCtx.restore();
    };

    // キャッシュキーの生成（アイテムの種類、個数、装備状態、強化 BONUS・グロー色、アイコンURL、画像読み込み完了状態、ホバー状態の変化を検知）
    let inventoryStateStr = "";
    let imageReadyStr = "";
    for (let i = 0; i < totalSlots; i++) {
        let item = inventory[i];
        if (item && item.type) {
            const imgKey = item.iconUrl || item.icon_url || '';
            const glowInfo = getEquipGlowInfo(item);
            const succKey = Number(item.successCount || 0);
            inventoryStateStr += `${i}:${item.type}_${item.item_id || item.id || ''}_${item.count || 0}_${item.isEquipped ? 1 : 0}_${glowInfo.currentAllStats}_${succKey}_${glowInfo.glowColor || 'none'}_${imgKey},`;

            const itemNumId = Number(item.item_id || item.itemId || item.id || 0);
            const isAvatarItem = Boolean(
                item.isCircleIcon ||
                item.iconUrl ||
                item.icon_url ||
                (itemNumId >= 50000 && itemNumId < 60000) ||
                String(item.type).startsWith('avatar_')
            );
            const candidateImg = resolveHotbarSlotImage(item, isAvatarItem);
            const isImgReady = Boolean(candidateImg && candidateImg.complete && typeof candidateImg.naturalWidth === 'number' && candidateImg.naturalWidth > 0);
            imageReadyStr += `${i}:${isImgReady ? 1 : 0},`;
        } else {
            inventoryStateStr += `${i}:empty,`;
            imageReadyStr += `${i}:0,`;
        }
    }
    let currentStateKey = `${inventoryStateStr}|img:${imageReadyStr}|hover:${hoveredSlotIndex}`;

    let dpr = window.devicePixelRatio || 1;
    let gridWidth = totalSlots * slotSize + (totalSlots - 1) * padding + (slotPadding * 2); 
    let gridHeight = slotSize + (slotPadding * 2); 

    if (!_hotbarCacheCanvas) {
        _hotbarCacheCanvas = document.createElement('canvas');
        _hotbarCacheCtx = _hotbarCacheCanvas.getContext('2d');
    }

    if (_hotbarCacheCanvas.width !== gridWidth * dpr || _hotbarCacheCanvas.height !== gridHeight * dpr) {
        _hotbarCacheCanvas.width = gridWidth * dpr;
        _hotbarCacheCanvas.height = gridHeight * dpr;
        _lastHotbarStateKey = "";
    }

    // --- 状態が変わった時だけ裏で重い描画を実行し、キャッシュを更新 ---
    if (currentStateKey !== _lastHotbarStateKey) {
        _lastHotbarStateKey = currentStateKey;

        let bc = _hotbarCacheCtx;
        bc.save();
        bc.setTransform(dpr, 0, 0, dpr, 0, 0);
        bc.imageSmoothingEnabled = true;
        bc.imageSmoothingQuality = 'high';

        bc.clearRect(0, 0, gridWidth, gridHeight);

        const cStartX = slotPadding;
        const cStartY = slotPadding;
        const alreadyDrawn = new Set();

        for (let i = 0; i < totalSlots; i++) {
            const x = cStartX + (slotSize + padding) * i;
            const y = cStartY;

            const itemData = inventory[i];
            const isHovered = (i === hoveredSlotIndex);

            // 🌟 強化 BONUS に応じたグローカラーの判定
            let glowColor = null;
            if (itemData && itemData.type && (itemData.count || 0) > 0) {
                glowColor = getEquipGlowInfo(itemData).glowColor;
            }

            // 🎯 1. スロット背景＆枠：常にレア度カラーを反映させずノーマル（null）で描画
            let cachedSlotImg = getCachedBagSlotImage(slotSize, null, isHovered);
            bc.drawImage(cachedSlotImg, x - slotPadding, y - slotPadding);

            // 2. アイテムがいれば中身を描画
            if (itemData && itemData.type) {
                let type = itemData.type;

                // 🌟 アバターアイテムはスロットごとに独立描画（ETC重複スキップ対象外）
                const itemNumId = Number(itemData.item_id || itemData.itemId || itemData.id || 0);
                const isAvatarItem = Boolean(
                    itemData.isCircleIcon ||
                    itemData.iconUrl ||
                    itemData.icon_url ||
                    (itemNumId >= 50000 && itemNumId < 60000) ||
                    String(type).startsWith('avatar_')
                );

                let count = Number(itemData.count) || (isAvatarItem ? 1 : 0);

                if (count > 0) {
                    let category = (typeof itemCategories !== 'undefined') ? itemCategories[type] : null;

                    let isDuplicateETC = false;
                    if (!isAvatarItem && category === 'ETC') {
                        if (alreadyDrawn.has(type)) {
                            isDuplicateETC = true;
                        } else {
                            alreadyDrawn.add(type);
                        }
                    }

                    if (!isDuplicateETC) {
                        let displayImg = resolveHotbarSlotImage(itemData, isAvatarItem);

                        // アイテム画像の描画（🌟 アイテム自体のグロー発光＆丸切り抜きを維持）
                        if (displayImg && displayImg.complete && typeof displayImg.naturalWidth === 'number' && displayImg.naturalWidth > 0) {
                            let m = 5;
                            let imgX = x + m;
                            let imgY = y + m;
                            let imgW = slotSize - m * 2;
                            let imgH = slotSize - m * 2;

                            if (glowColor) {
                                drawHotbarIconWithOptionalCircle(bc, displayImg, itemData, imgX, imgY, imgW, imgH, 24, 8, glowColor);
                            } else {
                                drawHotbarIconWithOptionalCircle(bc, displayImg, itemData, imgX, imgY, imgW, imgH, 8, 3, "rgba(255, 255, 255, 0.95)");
                            }

                            // 3. 装備中バッジ（E）
                            if (itemData.isEquipped) {
                                bc.save();
                                const badgeW = 16;
                                const badgeH = 15;
                                const badgeX = x + slotSize - badgeW - 2;
                                const badgeY = y + 2;
                                const radius = 3;

                                bc.fillStyle = 'rgba(10, 15, 25, 0.85)';
                                bc.strokeStyle = '#34d399'; 
                                bc.lineWidth = 1;

                                bc.beginPath();
                                if (bc.roundRect) {
                                    bc.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
                                } else {
                                    bc.rect(badgeX, badgeY, badgeW, badgeH);
                                }
                                bc.fill();
                                bc.stroke();

                                bc.font = 'bold 10px "Segoe UI", sans-serif';
                                bc.fillStyle = '#34d399';
                                bc.textAlign = 'center';
                                bc.textBaseline = 'middle';
                                bc.fillText('E', badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
                                bc.restore();
                            }

                            // 4. 個数表示バッジ
                            const isStackItem = (category === 'ETC' || category === 'USE');
                            if (((isStackItem || isAvatarItem) && count >= 1) || count > 1) {
                                bc.save();
                                let countStr = String(count);
                                let fontSize = countStr.length >= 4 ? 9 : (countStr.length === 3 ? 10 : 11);
                                bc.font = `bold ${fontSize}px 'Segoe UI', sans-serif`;
                                bc.textAlign = "right";
                                bc.textBaseline = "middle";

                                let padX = 5;
                                let badgeW = Math.max(18, countStr.length * 7 + padX * 2);
                                let badgeH = 15;
                                
                                let badgeX = (x + slotSize) - badgeW - 2;
                                let badgeY = (y + slotSize) - badgeH - 2;
                                let radius = 3.5;

                                bc.shadowColor = "rgba(0, 0, 0, 0.4)";
                                bc.shadowBlur = 3;
                                bc.shadowOffsetY = 1;

                                bc.fillStyle = "rgba(10, 15, 25, 0.85)";
                                bc.strokeStyle = "rgba(100, 116, 139, 0.6)";
                                bc.lineWidth = 1;

                                bc.beginPath();
                                if (bc.roundRect) {
                                    bc.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
                                } else {
                                    bc.rect(badgeX, badgeY, badgeW, badgeH);
                                }
                                bc.fill();
                                bc.stroke();

                                bc.shadowBlur = 0;
                                bc.shadowOffsetY = 0;

                                bc.fillStyle = "#ffffff";
                                bc.fillText(countStr, badgeX + badgeW - padX, badgeY + badgeH / 2 + 0.5);
                                bc.restore();
                            }
                        }
                    }
                }
            }
        }
        bc.restore();
    }

    // 🚀 メイン画面への高精細一括描画
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(_hotbarCacheCanvas, 0, 0, gridWidth * dpr, gridHeight * dpr, startX - slotPadding, startY - slotPadding, gridWidth, gridHeight);

    // 🌟 装備ウィンドウで掴みホバー中のアイテムをメイン ctx 上にうっすら追尾描画
    const grabbedEquip = (typeof window !== 'undefined' && window._grabbedEquipHover)
        ? window._grabbedEquipHover.data
        : null;

    if (grabbedEquip && mX >= 0 && mY >= 0) {
        const numId = Number(grabbedEquip.item_id || grabbedEquip.itemId || grabbedEquip.id || 0);
        const isAvatar = Boolean(
            grabbedEquip.isCircleIcon ||
            grabbedEquip.iconUrl ||
            grabbedEquip.icon_url ||
            (numId >= 50000 && numId < 60000) ||
            String(grabbedEquip.type || '').startsWith('avatar_')
        );
        const ghostImg = resolveHotbarSlotImage(grabbedEquip, isAvatar);
        if (ghostImg && ghostImg.complete && ghostImg.naturalWidth > 0) {
            const ghostSize = 36;
            ctx.globalAlpha = 0.55;
            drawHotbarIconWithOptionalCircle(
                ctx,
                ghostImg,
                grabbedEquip,
                mX - ghostSize / 2,
                mY - ghostSize / 2,
                ghostSize,
                ghostSize,
                0,
                0,
                null
            );
        }
    }

    ctx.restore();
}

// ============================================================
// :::DRAW_DEBUG_INFO::: 🖥️ デバッグ情報モニタリングパネル
// ============================================================
/**
 * 役割：
 * - パネル描画：半透明の背景と枠線（枠線は視覚的な区切りとして機能）
 * - 状態監視：マウス座標(mouseX, mouseY)のリアルタイム表示
 * - プレイヤー追跡：socket.id を基にしたプレイヤー座標の取得と表示
 * - リソース監視：サーバー上の droppedItems 数をカウントし、メモリや通信状況のヒントを提供
 */
function drawDebugInfo() {
    // 1. 表示設定
    const padding = 10;
    const width = 180;
    const height = 85;
    const x = canvas.width - width - padding; // 画面右上に配置
    const y = padding;

    // 2. 半透明の背景（これがあると文字が読みやすいです）
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.strokeStyle = "#00ff00"; // デバッグっぽく緑の枠線
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x, y, width, height);

    // 3. 文字の描画
    ctx.fillStyle = "#00ff00"; // 昔のパソコンのような緑色
    ctx.font = "12px monospace";
    ctx.textAlign = "left";

    let lineY = y + 20;
    ctx.fillText(`🖱️ Mouse : ${Math.round(mouseX)}, ${Math.round(mouseY)}`, x + 10, lineY);
    
    lineY += 20;
    // localPlayer のデータがある場合
    if (typeof players !== 'undefined' && socket.id && players[socket.id]) {
        const p = players[socket.id];
        ctx.fillText(`🏃 Player: ${Math.round(p.x)}, ${Math.round(p.y)}`, x + 10, lineY);
    } else {
        ctx.fillText(`🏃 Player: (座標取得中...)`, x + 10, lineY);
    }

    lineY += 20;
    // 🌟 server.jsのdroppedItemsと連動（アイテム数表示）
    const itemCount = (typeof droppedItems !== 'undefined') ? droppedItems.length : 0;
    ctx.fillText(`📦 Items : ${itemCount}個`, x + 10, lineY);

    ctx.restore();
}

// ============================================================
// :::DEBUG_LOOP::: 🔍 開発用デバッグ情報監視ループ
// ============================================================
/**
 * 役割：
 * - 継続的モニタリング：requestAnimationFrame による毎フレームのデバッグ描画実行
 * - 依存関係の解決：外部関数(drawDebugInfo, drawDebugWindow)の存在確認後の実行
 * - 状態安全チェック：プレイヤーやアイテムデータの存在を確認してから情報を渡す堅牢性
 */
function debugLoop() {
    // デバッグ表示を実行
    if (typeof drawDebugInfo === 'function') {
        drawDebugInfo();
    }
	if (typeof hero !== 'undefined' && typeof droppedItems !== 'undefined') {
        drawDebugWindow(ctx, mouseX, mouseY, hero, droppedItems);
    }
    // 次のフレームも実行
    requestAnimationFrame(debugLoop);
}

// 🚀 ページを読み込んだら、すぐにデバッグループを開始する
debugLoop();

// ============================================================
// :::SIMPLE_DEBUG_RENDER::: 🛠️ 簡易デバッグ情報の表示処理
// ============================================================
/**
 * 役割：
 * - パネル描画：半透明の背景による可読性の確保
 * - 入力モニタリング：現在のマウス座標のリアルタイム表示
 * - 同期監視：myDebugData（プレイヤー状態）および serverItemCount（ドロップアイテム数）の可視化
 * - ステータス通知：ログイン状態や通信状況のフィードバック
 */
function simpleDebugRender() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(10, 10, 250, 105); // 少し縦を広げました

    ctx.fillStyle = "#00ff00";
    ctx.font = "14px monospace";

    ctx.fillText(`🖱️ Mouse : ${Math.round(mouseX)}, ${Math.round(mouseY)}`, 20, 35);
    
    if (myDebugData) {
        ctx.fillText(`🏃 Player: ${Math.round(myDebugData.x)}, ${Math.round(myDebugData.y)}`, 20, 55);
        // 🌟 アイテム数を表示
        ctx.fillText(`📦 Items : ${serverItemCount} 個`, 20, 75);
        ctx.fillText(`✨ 専用通信：成功！`, 20, 95);
    } else {
        ctx.fillText(`🏃 Player: 通信待機中...`, 20, 55);
        ctx.fillText(`📢 ログインしてください`, 20, 95);
    }

    //requestAnimationFrame(simpleDebugRender);
}

// 実行
simpleDebugRender();

// ============================================================
// :::DRAW_DEBUG_WINDOW::: 📊 開発用デバッグ情報ウィンドウ
// ============================================================
/**
 * 役割：
 * - パネル描画：半透明の背景と枠線（デバッグ情報を際立たせる）
 * - 情報集約：マウス位置、プレイヤーのHP、位置座標、アイテム生成数、APを一覧表示
 * - 柔軟なレイアウト：drawLine関数を用いたテキスト行の動的生成
 */
function drawDebugWindow(ctx, mouseX, mouseY, hero, items) {
    if (!showDebugWindow) return;

    const x = 10; // 表示位置（左上）
    const y = 50;
    const w = 200;
    const h = 120;

    // --- 📦 ウィンドウの背景 ---
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)"; // 半透明の黒
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#00ff00"; // デバッグっぽい緑色
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // --- 📝 テキスト情報 ---
    ctx.fillStyle = "#00ff00";
    ctx.font = "12px monospace";
    
    let line = 0;
    const lineHeight = 18;
    const drawLine = (text) => {
        ctx.fillText(text, x + 10, y + 25 + (line * lineHeight));
        line++;
    };

    drawLine(`[Mouse] X:${Math.floor(mouseX)} Y:${Math.floor(mouseY)}`);
    drawLine(`[Player] HP:${hero.hp}/${hero.maxHp}`);
    drawLine(`[Player] Pos: ${Math.floor(hero.x)}, ${Math.floor(hero.y)}`);
    drawLine(`[Items]  Count: ${items ? items.length : 0}`);
    drawLine(`[AP]     Remaining: ${hero.ap || 0}`);
}

// ============================================================
// :::DEBUG_WINDOW_STATE::: 🚩 デバッグ表示の可視化フラグ
// ============================================================
/**
 * 役割：
 * - 状態スイッチ：trueの場合はデバッグウィンドウを表示、falseで非表示に切り替える
 * - 安全定義：既に定義済みかを判定し、二重定義を防ぐ設計
 */
if (typeof showDebugWindow === 'undefined') {
    var showDebugWindow = true; 
}

// スクロールバーのドラッグ状態管理用
let isDraggingScrollbar = false;
let scrollbarDragStartY = 0;
let scrollbarStartScrollY = 0;
let dragStartY = 0;

/**
 * インベントリを開いたまま、描画だけ表示・非表示を切り替える
 * @param {boolean} hidden - true で隠す、false で表示する
 */
function setInventoryCanvasHidden(hidden) {
    if (!window.gameWindows) window.gameWindows = {};
    if (!gameWindows.inventory) gameWindows.inventory = {};
    gameWindows.inventory.isHidden = Boolean(hidden);
}

// ============================================================
// :::DRAW_INVENTORY_WINDOW::: 🎒 インベントリウィンドウの呼び出し
// ============================================================
/**
 * 役割：
 * - 状態確認：gameWindows.inventory.isOpen を参照して開閉を判定
 * - 描画委譲：ウィンドウの座標・サイズ（x, y, w, h）を `drawSimpleWindow` に引き渡し
 * - 簡潔性：描画の詳細をカプセル化することで、メイン描画ループをスッキリと保つ
 */
function drawInventoryWindow() {
    if (!gameWindows.inventory.isOpen) return;
    if (gameWindows.inventory.isHidden) return;

    gameWindows.inventory.scrollY = gameWindows.inventory.scrollY || 0;

    if (typeof drawSimpleWindow === 'function') {
        drawSimpleWindow(
            "🎒 Items & Equipment",
            gameWindows.inventory.x,
            gameWindows.inventory.y,
            gameWindows.inventory.w,
            gameWindows.inventory.h
        );
    }

    drawBagTabs();
    drawBagGrid();
}

/**
 * 🎒 バッグ専用：タブを描画する関数
 */
function drawBagTabs() {
    if (typeof ctx === 'undefined') return;

    let bagX = gameWindows.inventory.x;
    let bagY = gameWindows.inventory.y;
    
    // タブの定義（bagTabs という独立した変数名）
    let bagTabs = [
        { id: "equip", label: "装備", offsetX: 15 },
        { id: "consume", label: "消費", offsetX: 80 },
        { id: "etc", label: "ETC", offsetX: 145 }
    ];

    let tabY = bagY + 35;
    let tabW = 60;
    let tabH = 22;

    for (let i = 0; i < bagTabs.length; i++) {
        let tab = bagTabs[i];
        let tX = bagX + tab.offsetX;

        // 現在選択中のタブかどうか（currentTab は inventory の設定を利用）
        let isSelected = (gameWindows.inventory.currentTab === tab.id);

        if (isSelected) {
            // 選択中のタブ：少し手前に浮き出るようなリッチな配色
            ctx.fillStyle = "#3b3b4f";
            ctx.fillRect(tX, tabY, tabW, tabH + 2);
            ctx.strokeStyle = "#7a7a9e";
            ctx.strokeRect(tX, tabY, tabW, tabH + 2);
            ctx.fillStyle = "#ffffff";
        } else {
            // 非選択のタブ
            ctx.fillStyle = "#22222f";
            ctx.fillRect(tX, tabY + 2, tabW, tabH - 2);
            ctx.strokeStyle = "#444455";
            ctx.strokeRect(tX, tabY + 2, tabW, tabH - 2);
            ctx.fillStyle = "#9999aa";
        }

        // タブの文字
        ctx.font = "11px sans-serif";
        ctx.fillText(tab.label, tX + 16, tabY + 16);
    }
}

let isDragging = false;
let activeWindow = null;
let startX = 0;
let startY = 0;
let initialLeft = 0;
let initialTop = 0;

// 1. タイトルバーを押した瞬間（イベント委任：document全体で監視）
document.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; // 左クリックのみ

    // クリックされた場所が「インベントリのタイトルバー（またはその中の要素）」か判定
    const windowHeader = e.target.closest('#inventory-window .window-header');
    if (!windowHeader) return;

    // 対象のインベントリウィンドウを取得
    activeWindow = windowHeader.closest('#inventory-window');
    if (!activeWindow) return;

    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;

    // 現在の位置（viewport基準）を取得
    const rect = activeWindow.getBoundingClientRect();

    activeWindow.style.left = `${rect.left}px`;
    activeWindow.style.top = `${rect.top}px`;
    activeWindow.style.transform = 'none';

    initialLeft = rect.left;
    initialTop = rect.top;

    e.stopPropagation();
    e.preventDefault();
});

// 2. マウスを動かしている最中
document.addEventListener('mousemove', (e) => {
    if (!isDragging || !activeWindow) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    activeWindow.style.left = `${initialLeft + dx}px`;
    activeWindow.style.top = `${initialTop + dy}px`;
});

// 3. マウスを離したとき
document.addEventListener('mouseup', () => {
    isDragging = false;
    activeWindow = null;
});

// 🎒 スロットの背景・枠・ハイライトをキャッシュするための保持用変数
// varで宣言することで巻き上げ（Hoisting）が効き、定義前に関数から呼ばれてもReferenceErrorになりません
if (typeof _cachedBagSlotImages === 'undefined') {
    var _cachedBagSlotImages = {};
}

function getCachedBagSlotImage(slotSize, glowColor, isHovered) {
    // 🌟 万が一、何らかのタイミングで変数がロストしていた場合の二重安全ガード
    if (typeof _cachedBagSlotImages === 'undefined') {
        window._cachedBagSlotImages = window._cachedBagSlotImages || {};
        var _cachedBagSlotImages = window._cachedBagSlotImages;
    }

    const cacheKey = `${slotSize}_${glowColor || 'default'}_${isHovered ? 'h' : 'n'}`;
    if (_cachedBagSlotImages[cacheKey]) {
        return _cachedBagSlotImages[cacheKey];
    }

    // パディング（外側のドロップシャドウやボーダーのはみ出し分を考慮）
    const padding = 6;
    const canvasSize = slotSize + padding * 2;
    
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx2d = canvas.getContext('2d');

    const x = padding;
    const y = padding;

    // --- 1. スロットカラーの決定 ---
    let slotBgColor = "rgba(12, 17, 26, 0.99)";      // デフォルト背景（漆黒）
    let slotCenterColor = "rgba(32, 41, 60, 0.98)";   // デフォルト中央用
    let slotBorderColor = "rgba(71, 85, 105, 0.85)";   // デフォルト枠

    if (glowColor === '#ff0000') { // 神級
        slotBgColor = "rgba(45, 12, 15, 0.95)";
        slotCenterColor = "rgba(85, 25, 32, 0.95)";
        slotBorderColor = "#ff4444";
    } else if (glowColor === '#00ff00') { // 超伝説
        slotBgColor = "rgba(12, 35, 20, 0.95)";
        slotCenterColor = "rgba(25, 75, 42, 0.95)";
        slotBorderColor = "#44ff44";
    } else if (glowColor === '#ffff00') { // 極上
        slotBgColor = "rgba(35, 32, 12, 0.95)";
        slotCenterColor = "rgba(75, 68, 25, 0.95)";
        slotBorderColor = "#ffdd44";
    } else if (glowColor === '#ff00ff') { // 伝説
        slotBgColor = "rgba(35, 12, 35, 0.95)";
        slotCenterColor = "rgba(75, 25, 75, 0.95)";
        slotBorderColor = "#ff44ff";
    } else if (glowColor === '#00ccff') { // 希少
        slotBgColor = "rgba(12, 28, 42, 0.95)";
        slotCenterColor = "rgba(25, 60, 90, 0.95)";
        slotBorderColor = "#44ccff";
    }

    // --- 2. 高級感のあるスロット背景＆多層枠の描画 ---
    ctx2d.save();
    
    // ① 外側のドロップシャドウ
    ctx2d.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx2d.shadowBlur = 6;
    ctx2d.shadowOffsetX = 0;
    ctx2d.shadowOffsetY = 2;

    // ② 重厚なダークグラデーション
    let slotGrad = ctx2d.createLinearGradient(x, y, x, y + slotSize);
    if (glowColor) {
        slotGrad.addColorStop(0, slotCenterColor);
        slotGrad.addColorStop(1, slotBgColor);
    } else {
        slotGrad.addColorStop(0, "rgba(32, 41, 60, 0.98)");
        slotGrad.addColorStop(1, "rgba(12, 17, 26, 0.99)");
    }
    ctx2d.fillStyle = slotGrad;

    // ③ 上品なメタルボーダー
    ctx2d.strokeStyle = glowColor ? slotBorderColor : "rgba(71, 85, 105, 0.85)";
    ctx2d.lineWidth = glowColor ? 2 : 1.2;

    if (ctx2d.roundRect) {
        ctx2d.beginPath();
        ctx2d.roundRect(x, y, slotSize, slotSize, 4);
        ctx2d.fill();
        ctx2d.stroke();
    } else {
        ctx2d.fillRect(x, y, slotSize, slotSize);
        ctx2d.strokeRect(x, y, slotSize, slotSize);
    }
    ctx2d.restore();

    // --- 3. 物理的な光の反射（トップハイライト＆インナーシャドウ） ---
    ctx2d.save();
    if (ctx2d.roundRect) {
        ctx2d.beginPath();
        ctx2d.roundRect(x + 1, y + 1, slotSize - 2, slotSize - 2, 3);
        ctx2d.clip();
    }

    let topLight = ctx2d.createLinearGradient(x, y, x, y + slotSize * 0.5);
    topLight.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    topLight.addColorStop(1, "rgba(255, 255, 255, 0.0)");
    ctx2d.fillStyle = topLight;
    ctx2d.fillRect(x, y, slotSize, slotSize * 0.5);

    let bottomShadow = ctx2d.createLinearGradient(x, y + slotSize * 0.5, x, y + slotSize);
    bottomShadow.addColorStop(0, "rgba(0, 0, 0, 0.0)");
    bottomShadow.addColorStop(1, "rgba(0, 0, 0, 0.45)");
    ctx2d.fillStyle = bottomShadow;
    ctx2d.fillRect(x, y + slotSize * 0.5, slotSize, slotSize * 0.5);

    if (isHovered) {
        ctx2d.fillStyle = "rgba(255, 255, 255, 0.15)";
        ctx2d.fillRect(x, y, slotSize, slotSize);
    }

    ctx2d.restore();

    _cachedBagSlotImages[cacheKey] = canvas;
    return canvas;
}

// --- インベントリ専用のキャッシュ用キャンバス（高解像度対応） ---
let _bagCacheCanvas = null;
let _bagCacheCtx = null;
let _lastBagStateKey = "";

/**
- 🎒 バッグ専用：アイテムグリッドを描画する関数（高精細・キャッシュ最適化版）
 */
function drawBagGrid() {
    if (typeof ctx === 'undefined') return;

    let bagX = gameWindows.inventory.x;
    let bagY = gameWindows.inventory.y;
    let bagW = gameWindows.inventory.w || 240;
    
    let cols = 5;
    let slotSize = 40;
    let spacing = 5;
    let startX = bagX + 20;
    let startY = bagY + 70;

    let bagSource = (window.hero && window.hero.inventory) ? window.hero.inventory : 
                    ((typeof inventoryVisualBuffer !== 'undefined') ? inventoryVisualBuffer : []);

    let scrollRow = gameWindows.inventory.scrollY || 0;
    let maxVisibleRows = 6;
    let maxTotalSlots = 50;

    let startIndex = scrollRow * cols;
    let endIndex = startIndex + (cols * maxVisibleRows);

    let mX = (typeof mouseX !== 'undefined') ? mouseX : -1;
    let mY = (typeof mouseY !== 'undefined') ? mouseY : -1;

    let goldVal = (window.hero && window.hero.gold) ? window.hero.gold : 0;

    // ホバーインデックスの特定
    let hoveredSlotIndex = -1;
    for (let i = 0; i < maxTotalSlots; i++) {
        if (i < startIndex || i >= endIndex) continue;
        let drawnIdx = i - startIndex;
        let col = drawnIdx % cols;
        let row = Math.floor(drawnIdx / cols);
        let x = startX + col * (slotSize + spacing);
        let y = startY + row * (slotSize + spacing);
        if (!window.isDisconnected && mX >= x && mX <= x + slotSize && mY >= y && mY <= y + slotSize) {
            hoveredSlotIndex = i;
            break;
        }
    }

    // 🌟 装備の現在ステータス合計と BONUS 値・グロー色を算出するヘルパー
    const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];
    const calcBagStatsSum = (obj) => {
        if (!obj || typeof obj !== 'object') return 0;
        return statKeys.reduce((acc, key) => {
            let val = parseInt(obj[key], 10);
            if (Number.isNaN(val)) val = 0;
            if (key === 'maxHp' || key === 'maxMp') val = val / 10;
            return acc + val;
        }, 0);
    };

    const getBagEquipGlowInfo = (targetItem) => {
        if (!targetItem || typeof targetItem !== 'object') {
            return { currentAllStats: 0, bonus: 0, glowColor: null };
        }

        const isEquip = (
            targetItem.type === 'sword' ||
            targetItem.type === 'shield' ||
            targetItem.type === 'cape' ||
            ['sword', 'shield', 'cape', 'helmet', 'armor', 'gloves', 'shoes'].includes(targetItem.item_type) ||
            Boolean(targetItem.equipment_id)
        );

        if (!isEquip) {
            return { currentAllStats: 0, bonus: 0, glowColor: null };
        }

        const currentAllStats = calcBagStatsSum(targetItem);

        let baseStats = targetItem.totalFirstStats;
        if (baseStats === undefined || baseStats === null || Number.isNaN(Number(baseStats))) {
            const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
            if (typeof ITEM_CATALOG !== 'undefined' && catalogId && ITEM_CATALOG[catalogId]) {
                baseStats = calcBagStatsSum(ITEM_CATALOG[catalogId]);
            } else {
                baseStats = currentAllStats;
            }
        }

        const bonus = currentAllStats - Number(baseStats || 0);

        let glowColor = null;
        if (bonus >= 30) glowColor = "#ff0000";      // 神級
        else if (bonus >= 25) glowColor = "#00ff00"; // 超伝説
        else if (bonus >= 20) glowColor = "#ffff00"; // 極上
        else if (bonus >= 15) glowColor = "#ff00ff"; // 伝説
        else if (bonus >= 10) glowColor = "#00ccff"; // 希少

        return { currentAllStats, bonus, glowColor };
    };

    // 🌟 アバターアイテム用：iconUrl から画像を解決・キャッシュするヘルパー
    const resolveAvatarImage = (targetItem) => {
        if (!targetItem) return null;
        const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
        const catalogEntry =
            (catalogId && typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) ||
            (targetItem.type && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[targetItem.type]) ||
            null;

        const rawUrl =
            targetItem.iconUrl ||
            targetItem.icon_url ||
            catalogEntry?.iconUrl ||
            catalogEntry?.icon_url ||
            null;

        if (!rawUrl) return null;

        let resolvedSrc = String(rawUrl);
        if (typeof IMAGE_DOMAIN !== 'undefined' && IMAGE_DOMAIN !== "") {
            if (resolvedSrc.startsWith('/') && IMAGE_DOMAIN.endsWith('/')) {
                resolvedSrc = resolvedSrc.substring(1);
            }
            if (!resolvedSrc.startsWith('http://') && !resolvedSrc.startsWith('https://')) {
                resolvedSrc = IMAGE_DOMAIN + resolvedSrc;
            }
        } else if (!resolvedSrc.startsWith('/') && !resolvedSrc.startsWith('http://') && !resolvedSrc.startsWith('https://')) {
            resolvedSrc = '/' + resolvedSrc;
        }

        if (!window.itemImageCache) window.itemImageCache = {};
        if (!window.itemImageCache[resolvedSrc]) {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                _lastBagStateKey = "";
            };
            img.src = resolvedSrc;
            window.itemImageCache[resolvedSrc] = img;
        }
        return window.itemImageCache[resolvedSrc];
    };

    // 🌟 アバター丸アイコン判定＆クロップ設定取得ヘルパー
    const getCircleAvatarInfo = (targetItem) => {
        if (!targetItem) return null;
        const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
        const catalogEntry =
            (catalogId && typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) ||
            (targetItem.type && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[targetItem.type]) ||
            null;

        const numericId = Number(catalogId || catalogEntry?.item_id || 0);
        const keyName = String(targetItem.type || targetItem.name || catalogEntry?.name || '');

        const isCircleAvatar = Boolean(
            targetItem.isCircleIcon ||
            catalogEntry?.isCircleIcon ||
            targetItem.iconUrl ||
            targetItem.icon_url ||
            catalogEntry?.iconUrl ||
            catalogEntry?.icon_url ||
            (numericId >= 50000 && numericId < 60000) ||
            keyName.startsWith('avatar_')
        );

        if (!isCircleAvatar) return null;

        return {
            cropX: Number(targetItem.cropX ?? targetItem.crop_x ?? catalogEntry?.cropX ?? catalogEntry?.crop_x ?? 0.5),
            cropY: Number(targetItem.cropY ?? targetItem.crop_y ?? catalogEntry?.cropY ?? catalogEntry?.crop_y ?? 0.25),
            cropScale: Number(targetItem.cropScale ?? targetItem.crop_scale ?? catalogEntry?.cropScale ?? catalogEntry?.crop_scale ?? 1.5)
        };
    };

    // 🌟 丸切り抜き描画ヘルパー（Canvas任意コンテキスト対応）
    const drawItemIconWithOptionalCircle = (targetCtx, targetImg, targetItem, drawX, drawY, drawW, drawH, shadowBlurMain, shadowBlurSub, shadowCol, alphaVal = 1) => {
        const circleInfo = getCircleAvatarInfo(targetItem);

        targetCtx.save();
        targetCtx.globalAlpha = alphaVal;

        if (circleInfo) {
            const radius = Math.min(drawW, drawH) / 2;
            const cx = drawX + drawW / 2;
            const cy = drawY + drawH / 2;

            targetCtx.beginPath();
            targetCtx.arc(cx, cy, radius, 0, Math.PI * 2);
            targetCtx.closePath();
            targetCtx.clip();

            const natW = targetImg.naturalWidth || drawW;
            const natH = targetImg.naturalHeight || drawH;
            const imgDrawW = drawW * circleInfo.cropScale;
            const imgDrawH = drawW * circleInfo.cropScale * (natH / natW);
            const imgDrawX = cx - imgDrawW * circleInfo.cropX;
            const imgDrawY = cy - imgDrawH * circleInfo.cropY;

            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(targetImg, imgDrawX, imgDrawY, imgDrawW, imgDrawH);
        } else if (shadowBlurMain > 0) {
            targetCtx.shadowBlur = shadowBlurMain;
            targetCtx.shadowColor = shadowCol;
            targetCtx.shadowOffsetX = 0;
            targetCtx.shadowOffsetY = 0;
            targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);

            if (shadowBlurSub > 0) {
                targetCtx.shadowBlur = shadowBlurSub;
                targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);
            }

            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);
        } else {
            targetCtx.drawImage(targetImg, drawX, drawY, drawW, drawH);
        }

        targetCtx.restore();
    };

    let itemsStateStr = bagSource.slice(startIndex, endIndex).map(item => {
        if (!item) return 'empty';
        const imgKey = item.iconUrl || item.icon_url || '';
        const glowInfo = getBagEquipGlowInfo(item);
        const succKey = Number(item.successCount || 0);
        return `${item.type}_${item.item_id || item.id || ''}_${item.count}_${item.isEquipped}_${glowInfo.currentAllStats}_${succKey}_${glowInfo.glowColor || 'none'}_${imgKey}`;
    }).join(',');
    let currentStateKey = `${scrollRow}_${goldVal}_${itemsStateStr}_${hoveredSlotIndex}`;

    // 🌟 メイン画面のデバイスピクセル比（Retina対応など）を取得して高解像度化
    let dpr = window.devicePixelRatio || 1;
    let cacheWidth = 300;
    let cacheHeight = 400;

    // オフスクリーンキャンバスの初期化（解像度をDPR倍にしてぼやけを防ぐ）
    if (!_bagCacheCanvas) {
        _bagCacheCanvas = document.createElement('canvas');
        _bagCacheCtx = _bagCacheCanvas.getContext('2d');
    }

    if (_bagCacheCanvas.width !== cacheWidth * dpr || _bagCacheCanvas.height !== cacheHeight * dpr) {
        _bagCacheCanvas.width = cacheWidth * dpr;
        _bagCacheCanvas.height = cacheHeight * dpr;
        _lastBagStateKey = ""; // サイズ変更時はキャッシュを強制リフレッシュ
    }

    // --- 状態が変わった時だけ裏で重い描画を実行し、キャッシュを更新 ---
    if (currentStateKey !== _lastBagStateKey) {
        _lastBagStateKey = currentStateKey;
        
        let bc = _bagCacheCtx;
        bc.save();
        
        // DPRにあわせてスケールを調整
        bc.setTransform(dpr, 0, 0, dpr, 0, 0);
        bc.imageSmoothingEnabled = true;
        bc.imageSmoothingQuality = 'high';

        bc.clearRect(0, 0, cacheWidth, cacheHeight);

        let cBagX = 0; 
        let cBagY = 0;
        let cStartX = 20;
        let cStartY = 70;
        let drawnIndex = 0;
        let alreadyDrawn = new Set();
        let padding = 6;

        for (let i = 0; i < maxTotalSlots; i++) {
            let item = bagSource[i];

            if (i < startIndex || i >= endIndex) {
                continue;
            }

            let col = drawnIndex % cols;
            let row = Math.floor(drawnIndex / cols);
            
            let x = cStartX + col * (slotSize + spacing);
            let y = cStartY + row * (slotSize + spacing);

            let isHovered = (i === hoveredSlotIndex);

            // 1. 強化 BONUS に応じたグローカラーの判定（アイテム側のグローカラー用）
            let glowColor = null;
            if (item && item.type && item.count > 0) {
                glowColor = getBagEquipGlowInfo(item).glowColor;
            }

            // 🌟 2. スロット背景＆枠：常にレア度カラーを反映させずノーマル（null）で描画
            let cachedSlotImg = getCachedBagSlotImage(slotSize, null, isHovered);
            bc.drawImage(cachedSlotImg, x - padding, y - padding);

            // 3. アイテムがいれば中身を描画
            if (item && item.type) {
                let type = item.type;

                // 🌟 アバターアイテム（50000番台 / avatar_ 等）はスロットごとに独立描画（ETC重複スキップ対象外）
                const itemNumId = Number(item.item_id || item.itemId || item.id || 0);
                const isAvatarItem = Boolean(
                    item.isCircleIcon ||
                    item.iconUrl ||
                    item.icon_url ||
                    (itemNumId >= 50000 && itemNumId < 60000) ||
                    String(type).startsWith('avatar_')
                );

                let count = Number(item.count) || (isAvatarItem ? 1 : 0);

                if (count > 0) {
                    let category = (typeof itemCategories !== 'undefined') ? itemCategories[type] : null;

                    let isDuplicateETC = false;
                    if (!isAvatarItem && category === 'ETC') {
                        if (alreadyDrawn.has(type)) {
                            isDuplicateETC = true;
                        } else {
                            alreadyDrawn.add(type);
                        }
                    }

                    if (!isDuplicateETC) {
                        let displayImg = null;
                        if (isAvatarItem) {
                            displayImg = resolveAvatarImage(item);
                        }
                        if (!displayImg && item.image) {
                            displayImg = item.image;
                        } else if (!displayImg && typeof itemImages !== 'undefined' && itemImages[type]) {
                            displayImg = itemImages[type];
                        } else if (!displayImg && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[type]) {
                            let config = ITEM_CONFIG[type];
                            displayImg = config.isAnimated ? (config.images ? config.images[0] : null) : config.image;

                            if (!displayImg && config.src) {
                                if (!config._tempImg) {
                                    config._tempImg = new Image();
                                    config._tempImg.crossOrigin = "anonymous";
                                    let baseSrc = config.src;
                                    if (typeof IMAGE_DOMAIN !== 'undefined' && IMAGE_DOMAIN !== "") {
                                        if (baseSrc.startsWith('/') && IMAGE_DOMAIN.endsWith('/')) {
                                            baseSrc = baseSrc.substring(1);
                                        }
                                        baseSrc = IMAGE_DOMAIN + baseSrc;
                                    }
                                    config._tempImg.src = baseSrc;
                                }
                                displayImg = config._tempImg;
                            }
                        }

                        // 画像の描画（🌟 アイテム自体のグロー発光＆丸切り抜きを維持）
                        if (displayImg && displayImg.complete && typeof displayImg.naturalWidth === 'number' && displayImg.naturalWidth > 0) {
                            let m = 5;
                            let imgX = x + m;
                            let imgY = y + m;
                            let imgW = slotSize - m * 2;
                            let imgH = slotSize - m * 2;

                            if (glowColor) {
                                drawItemIconWithOptionalCircle(bc, displayImg, item, imgX, imgY, imgW, imgH, 24, 8, glowColor, 1);
                            } else {
                                drawItemIconWithOptionalCircle(bc, displayImg, item, imgX, imgY, imgW, imgH, 6, 2, "rgba(255, 255, 255, 0.9)", 1);
                            }

                            // 装備中バッジ（E）
                            if (item.isEquipped) {
                                bc.save();
                                const badgeW = 16;
                                const badgeH = 15;
                                const badgeX = x + slotSize - badgeW - 2;
                                const badgeY = y + 2;
                                const radius = 3;

                                bc.fillStyle = 'rgba(10, 15, 25, 0.85)';
                                bc.strokeStyle = '#34d399'; 
                                bc.lineWidth = 1;

                                bc.beginPath();
                                if (bc.roundRect) {
                                    bc.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
                                } else {
                                    bc.rect(badgeX, badgeY, badgeW, badgeH);
                                }
                                bc.fill();
                                bc.stroke();

                                bc.font = 'bold 10px "Segoe UI", sans-serif';
                                bc.fillStyle = '#34d399';
                                bc.textAlign = 'center';
                                bc.textBaseline = 'middle';
                                bc.fillText('E', badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
                                bc.restore();
                            }

                            // 個数表示バッジ
                            const isStackItem = (category === 'ETC' || category === 'USE');
                            if (((isStackItem || isAvatarItem) && count >= 1) || count > 1) {
                                bc.save();
                                let countStr = String(count);
                                let fontSize = countStr.length >= 4 ? 9 : (countStr.length === 3 ? 10 : 11);
                                bc.font = `bold ${fontSize}px 'Segoe UI', sans-serif`;
                                bc.textAlign = "right";
                                bc.textBaseline = "middle";

                                let padX = 5;
                                let badgeW = Math.max(18, countStr.length * 7 + padX * 2);
                                let badgeH = 15;
                                
                                let badgeX = (x + slotSize) - badgeW - 2;
                                let badgeY = (y + slotSize) - badgeH - 2;
                                let radius = 3.5;

                                bc.shadowColor = "rgba(0, 0, 0, 0.4)";
                                bc.shadowBlur = 3;
                                bc.shadowOffsetY = 1;

                                bc.fillStyle = "rgba(10, 15, 25, 0.85)";
                                bc.strokeStyle = "rgba(100, 116, 139, 0.6)";
                                bc.lineWidth = 1;

                                bc.beginPath();
                                if (bc.roundRect) {
                                    bc.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
                                } else {
                                    bc.rect(badgeX, badgeY, badgeW, badgeH);
                                }
                                bc.fill();
                                bc.stroke();

                                bc.shadowBlur = 0;
                                bc.shadowOffsetY = 0;

                                bc.fillStyle = "#ffffff";
                                bc.fillText(countStr, badgeX + badgeW - padX, badgeY + badgeH / 2 + 0.5);
                                bc.restore();
                            }
                        }
                    }
                }
            }
            drawnIndex++;
        }

        // --- 4. スクロールバーの描画（キャッシュ内） ---
        let scrollBarX = cBagX + bagW - 18; 
        let scrollBarY = cStartY;
        let scrollBarW = 8;
        let scrollBarH = maxVisibleRows * (slotSize + spacing) - spacing; 

        bc.fillStyle = "rgba(15, 23, 42, 0.8)";
        bc.fillRect(scrollBarX, scrollBarY, scrollBarW, scrollBarH);
        bc.strokeStyle = "rgba(51, 65, 85, 0.6)";
        bc.lineWidth = 1;
        bc.strokeRect(scrollBarX, scrollBarY, scrollBarW, scrollBarH);

        let maxScrollRow = 4; 
        let knobH = Math.max(20, scrollBarH / (maxScrollRow + 1)); 
        let availableMove = scrollBarH - knobH; 
        
        let knobY = scrollBarY;
        if (maxScrollRow > 0) {
            let scrollRatio = Math.min(1, Math.max(0, scrollRow / maxScrollRow));
            knobY += scrollRatio * availableMove;
        }

        bc.fillStyle = "#475569";
        bc.fillRect(scrollBarX + 1, knobY, scrollBarW - 2, knobH);
        bc.strokeStyle = "#64748b";
        bc.strokeRect(scrollBarX + 1, knobY, scrollBarW - 2, knobH);

        // --- 5. 所持金UIの描画（キャッシュ内） ---
        if (window.hero) {
            const goldBarW = 215; 
            const goldBarH = 28;  
            const goldDrawX = cBagX + 20;
            const goldDrawY = cStartY + maxVisibleRows * (slotSize + spacing); 
            const radius = 6;
			
			// クリック判定用に所持金バーの座標を保存
            window._bagGoldHitBox = {
                x: goldDrawX,
                y: goldDrawY,
                w: goldBarW,
                h: goldBarH
            };

            bc.save();
            const bgGrad = bc.createLinearGradient(goldDrawX, goldDrawY, goldDrawX, goldDrawY + goldBarH);
            bgGrad.addColorStop(0, "rgba(30, 41, 59, 0.95)"); 
            bgGrad.addColorStop(1, "rgba(15, 23, 42, 0.95)");    
            
            bc.fillStyle = bgGrad;
            bc.strokeStyle = "rgba(51, 65, 85, 0.8)"; 
            bc.lineWidth = 1;

            bc.beginPath();
            if (bc.roundRect) {
                bc.roundRect(goldDrawX, goldDrawY, goldBarW, goldBarH, radius);
            } else {
                bc.rect(goldDrawX, goldDrawY, goldBarW, goldBarH);
            }
            bc.fill();
            bc.stroke();

            const iconX = goldDrawX + 16;
            const iconY = goldDrawY + goldBarH / 2;
            
            bc.shadowColor = "rgba(0, 0, 0, 0.4)";
            bc.shadowBlur = 4;
            bc.shadowOffsetY = 2;

            bc.beginPath();
            bc.arc(iconX, iconY, 8.5, 0, Math.PI * 2);
            const coinGrad = bc.createRadialGradient(iconX - 2, iconY - 2, 1.5, iconX, iconY, 8.5);
            coinGrad.addColorStop(0, "#fef08a");
            coinGrad.addColorStop(1, "#fbbf24");
            bc.fillStyle = coinGrad;
            bc.fill();
            
            bc.shadowBlur = 0;
            bc.shadowOffsetY = 0;

            bc.strokeStyle = "#d97706";
            bc.lineWidth = 1;
            bc.stroke();

            bc.fillStyle = "#78350f";
            bc.font = "bold 10px 'Segoe UI', sans-serif";
            bc.textAlign = "center";
            bc.textBaseline = "middle";
            bc.fillText("G", iconX, iconY);

            bc.font = "bold 14px 'Segoe UI', sans-serif"; 
            bc.textAlign = "right";
            bc.textBaseline = "middle";
            
            const goldText = goldVal.toLocaleString() + " G"; 
            
            bc.strokeStyle = "#0f172a";
            bc.lineWidth = 3;
            bc.strokeText(goldText, goldDrawX + goldBarW - 12, goldDrawY + goldBarH / 2);
            
            bc.fillStyle = "#fef08a";
            bc.fillText(goldText, goldDrawX + goldBarW - 12, goldDrawY + goldBarH / 2);

            bc.restore();
        }

        bc.restore();
    }
	
	// 🚀 インベントリ専用HTML Canvasへの描画
    const targetCanvas = document.getElementById('inventoryCanvas');
    if (targetCanvas) {
        const targetCtx = targetCanvas.getContext('2d');
        targetCtx.save();
        targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
        
        // アンチエイリアスを有効にしてくっきり描画させる
        targetCtx.imageSmoothingEnabled = true;
        targetCtx.imageSmoothingQuality = 'high';
        
        // キャッシュ（高解像度）をターゲットCanvasのCSSサイズ（300x400）に合わせて綺麗に流し込む
        targetCtx.drawImage(
            _bagCacheCanvas, 
            0, 0, _bagCacheCanvas.width, _bagCacheCanvas.height, 
            0, 0, 300, 400 // CSS上の表示サイズに合わせる
        );

        // ==========================================================
        // 🌟 【追加】inventoryCanvas内でアイテムを掴んで追尾させる描画処理
        // ==========================================================
        if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1) {
            const heldItem = bagSource[selectedSlotIndex];
            if (heldItem && heldItem.type) {
                const localMouseX = mX - bagX;
                const localMouseY = mY - bagY;

                const iconDrawSize = 32;
                const drawX = localMouseX - iconDrawSize / 2;
                const drawY = localMouseY - iconDrawSize / 2;

                let displayImg = null;
                if (getCircleAvatarInfo(heldItem)) {
                    displayImg = resolveAvatarImage(heldItem);
                }
                if (!displayImg && heldItem.image) {
                    displayImg = heldItem.image;
                } else if (!displayImg && typeof itemImages !== 'undefined' && itemImages[heldItem.type]) {
                    displayImg = itemImages[heldItem.type];
                } else if (!displayImg && typeof ITEM_CONFIG !== 'undefined' && ITEM_CONFIG[heldItem.type]) {
                    let config = ITEM_CONFIG[heldItem.type];
                    displayImg = config.isAnimated ? (config.images ? config.images[0] : null) : config.image;
                }

                if (displayImg && displayImg.complete && displayImg.naturalWidth > 0) {
                    drawItemIconWithOptionalCircle(targetCtx, displayImg, heldItem, drawX, drawY, iconDrawSize, iconDrawSize, 0, 0, null, 0.65);
                }
            }
        }

        targetCtx.restore();
    }
	
    // ツールチップ用のホバーアイテム設定
    if (hoveredSlotIndex !== -1 && bagSource[hoveredSlotIndex]) {
        window.hoveredItemForTooltip = bagSource[hoveredSlotIndex];
    }
}

function updateBagSlotHover() {
    if (window.isDisconnected) return;
    if (!gameWindows || !gameWindows.inventory || !gameWindows.inventory.isOpen) return;

    const bagX = gameWindows.inventory.x;
    const bagY = gameWindows.inventory.y;
    const cols = 5;
    const slotSize = 40;
    const spacing = 5;
    const startX = bagX + 20;
    const startY = bagY + 70;

    const bagSource = (window.hero && window.hero.inventory) ? window.hero.inventory :
                      ((typeof inventoryVisualBuffer !== 'undefined') ? inventoryVisualBuffer : []);

    const scrollRow = gameWindows.inventory.scrollY || 0;
    const maxVisibleRows = 6;
    const maxTotalSlots = 50;
    const startIndex = scrollRow * cols;
    const endIndex = startIndex + (cols * maxVisibleRows);

    const mX = (typeof mouseX !== 'undefined') ? mouseX : -1;
    const mY = (typeof mouseY !== 'undefined') ? mouseY : -1;

    let hoveredSlotIndex = -1;
    for (let i = 0; i < maxTotalSlots; i++) {
        if (i < startIndex || i >= endIndex) continue;
        const drawnIdx = i - startIndex;
        const col = drawnIdx % cols;
        const row = Math.floor(drawnIdx / cols);
        const x = startX + col * (slotSize + spacing);
        const y = startY + row * (slotSize + spacing);

        if (mX >= x && mX <= x + slotSize && mY >= y && mY <= y + slotSize) {
            hoveredSlotIndex = i;
            break;
        }
    }

    if (hoveredSlotIndex !== -1 && bagSource[hoveredSlotIndex]) {
        window.hoveredItemForTooltip = bagSource[hoveredSlotIndex];
    }
}

// ============================================================
// :::BAG_GOLD_UI_CONTROLLER::: 💰 インベントリ内所持金UIのクリック判定
// ============================================================
(function attachInventoryGoldClickHandler() {
    const bindClick = () => {
        const invCanvas = document.getElementById('inventoryCanvas');
        if (!invCanvas) {
            setTimeout(bindClick, 200);
            return;
        }

        if (invCanvas._hasGoldClickListener) return;
        invCanvas._hasGoldClickListener = true;

        invCanvas.addEventListener('click', (event) => {
            const box = window._bagGoldHitBox;
            if (!box) return;

            const rect = invCanvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const clickX = (event.clientX - rect.left) * (300 / rect.width);
            const clickY = (event.clientY - rect.top) * (400 / rect.height);

            if (clickX >= box.x && clickX <= box.x + box.w &&
    clickY >= box.y && clickY <= box.y + box.h) {
    console.log("💰 バッグ内所持金UIがクリックされました！");

    const currentGold = (typeof hero !== 'undefined' && hero && typeof hero.gold === 'number')
        ? hero.gold
        : ((window.hero && typeof window.hero.gold === 'number') ? window.hero.gold : null);

    if (typeof openGoldDropModal === 'function') {
        openGoldDropModal(currentGold, (amount) => {
            if (typeof socket !== 'undefined') {
                socket.emit('chat', { text: `/dropgold ${amount}` });
            }
        });
    } else if (typeof openDropGoldWindow === 'function') {
        openDropGoldWindow();
    } else {
        console.warn("⚠️ openGoldDropModal が見つかりません。定義順やスコープを確認してください。");
    }
}
        });
    };

    bindClick();
})();

// ============================================================
// :::INVENTORY_CANVAS_CONTROLLER::: 🖱️ インベントリ操作一括制御（inventoryCanvas + window 両立版・DBG強化）
// ============================================================
const invDbgNow = () => {
    try {
        return new Date().toISOString().split('T')[1].replace('Z', '');
    } catch (_) {
        return '';
    }
};

const invDbgSnapshot = (tag, extra = {}) => {
    const c = document.getElementById('inventoryCanvas');
    const wDom = document.getElementById('inventory-window');
    const gWin = (typeof gameWindows !== 'undefined' && gameWindows) ? gameWindows.inventory : null;
    console.log(`🔎 [${invDbgNow()}][INV_DBG][${tag}]`, {
        readyState: document.readyState,
        hasCanvas: !!c,
        canvasRect: c ? c.getBoundingClientRect() : null,
        canvasDims: c ? { attrW: c.getAttribute('width'), attrH: c.getAttribute('height'), propW: c.width, propH: c.height } : null,
        hasWinDom: !!wDom,
        winDomStyleDisplay: wDom ? wDom.style.display : null,
        winDomComputedDisplay: wDom ? getComputedStyle(wDom).display : null,
        hasGameWindows: typeof gameWindows !== 'undefined' && !!gameWindows,
        gWin: gWin ? { isOpen: gWin.isOpen, x: gWin.x, y: gWin.y, w: gWin.w, h: gWin.h, scrollY: gWin.scrollY } : null,
        hasHero: typeof hero !== 'undefined' && !!hero,
        invLen: (typeof hero !== 'undefined' && hero && Array.isArray(hero.inventory)) ? hero.inventory.length : null,
        selectedSlotIndex: (typeof selectedSlotIndex !== 'undefined') ? selectedSlotIndex : 'UNDEF',
        isDisconnected: (typeof window !== 'undefined') ? window.isDisconnected : 'UNDEF',
        ...extra
    });
};

// ダブルクリック判定用の変数（重複定義を防ぐため typeof でガード）
if (typeof lastBagClickTime === 'undefined') {
    var lastBagClickTime = 0;
    var lastBagClickIndex = -1;
}

const attachInventoryCanvasHoverListeners = () => {
    const c = document.getElementById('inventoryCanvas');
    if (!c || c.dataset.invHoverBound === '1') {
        return !!c;
    }
    c.dataset.invHoverBound = '1';

    console.log(`✅ [${invDbgNow()}][INV_DBG][00_REGISTERED] #inventoryCanvas（mousemove/mouseleave）を登録します`, {
        widthAttr: c.getAttribute('width'),
        heightAttr: c.getAttribute('height'),
        rect: c.getBoundingClientRect()
    });
    invDbgSnapshot('00_INIT_SNAPSHOT');

    // 🌟 1. ホバー・ポップアップ追尾は inventoryCanvas 側の mousemove / mouseleave で担当
    c.addEventListener('mousemove', (event) => {
        window.isHoveringInventoryCanvas = true;

        const win = (typeof gameWindows !== 'undefined' && gameWindows) ? gameWindows.inventory : null;
        const winX = (win && typeof win.x === 'number') ? win.x : 0;
        const winY = (win && typeof win.y === 'number') ? win.y : 0;
        const rect = c.getBoundingClientRect();

        mouseX = event.clientX - rect.left + winX;
        mouseY = event.clientY - rect.top + winY;

        // 画面上の生座標（canvasRect との比較用）
        window.lastClientX = event.clientX;
        window.lastClientY = event.clientY;

        const stageCanvas = document.getElementById('stage');
        if (stageCanvas) {
            const stageRect = stageCanvas.getBoundingClientRect();
            window.rawClientX = event.clientX - stageRect.left;
            window.rawClientY = event.clientY - stageRect.top;
        } else {
            window.rawClientX = event.clientX + window.scrollX;
            window.rawClientY = event.clientY + window.scrollY;
        }

        if (typeof drawBagGrid === 'function') {
            drawBagGrid();
        }
    });

    c.addEventListener('mouseleave', () => {
        window.isHoveringInventoryCanvas = false;

        mouseX = -1;
        mouseY = -1;
        window.lastClientX = undefined;
        window.lastClientY = undefined;
        window.rawClientX = undefined;
        window.rawClientY = undefined;
        window.hoveredItemForTooltip = null;

        if (typeof drawBagGrid === 'function') {
            drawBagGrid();
        }
    });

    return true;
};

if (!attachInventoryCanvasHoverListeners()) {
    console.warn(`🛑 [${invDbgNow()}][INV_DBG][00_NO_CANVAS] #inventoryCanvas が未生成のためDOM監視で待機します`);
    invDbgSnapshot('00_NO_CANVAS_DETAIL');
    document.addEventListener('DOMContentLoaded', () => {
        attachInventoryCanvasHoverListeners();
    });
}

// 🌟 2. クリック・ダブルクリック・掴み・スワップ・ドロップは window 側で担当（mousedown は1つに集約）
window.addEventListener('mousedown', (event) => {
    attachInventoryCanvasHoverListeners();

    const targetCanvas = document.getElementById('inventoryCanvas');
    if (!targetCanvas) {
        console.warn(`🛑 [${invDbgNow()}][INV_DBG][01_NO_TARGET_CANVAS] mousedown時に #inventoryCanvas が見つかりません`);
        return;
    }

    const invDom = document.getElementById('inventory-window');
    const computedDisplay = invDom ? getComputedStyle(invDom).display : 'NO_DOM';
    const isDomVisible = !invDom || (invDom.style.display !== 'none' && computedDisplay !== 'none');

    const gwObj = (typeof gameWindows !== 'undefined' && gameWindows)
        ? gameWindows
        : ((typeof window !== 'undefined' && window.gameWindows) ? window.gameWindows : null);

    const rawWin = (gwObj && gwObj.inventory) ? gwObj.inventory : null;

    // gameWindows.inventory が未取得でも、インベントリDOMが表示中なら最低限の初期値で通す
    const win = rawWin || (isDomVisible ? { isOpen: true, x: 0, y: 0, scrollY: 0 } : null);

    if (!win || !isDomVisible) {
        console.log(`⏭️ [${invDbgNow()}][INV_DBG][01_GUARD_CLOSED] バッグ非表示/未初期化のため通過`, {
            hasGwObj: !!gwObj,
            hasWin: !!rawWin,
            winIsOpen: rawWin ? rawWin.isOpen : undefined,
            isDomVisible,
            invDomStyleDisplay: invDom ? invDom.style.display : undefined,
            computedDisplay,
            clientX: event.clientX,
            clientY: event.clientY
        });
        return;
    }

    const rect = targetCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
        console.warn(`🛑 [${invDbgNow()}][INV_DBG][01_GUARD_ZERO_RECT] rectサイズが0以下`, {
            rect,
            computedDisplay
        });
        return;
    }

    const isInsideCanvasRect =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;

    const hasGrabbedItem = (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1);

    // 🌟 10スロット（画面上部固定枠）のクリックは canvas 側の制御に委ね、ここで誤ドロップしない
    const stageCanvas = document.getElementById('stage') || document.querySelector('canvas');
    if (stageCanvas && !isInsideCanvasRect) {
        const stageRect = stageCanvas.getBoundingClientRect();
        const rawX = event.clientX - stageRect.left;
        const rawY = event.clientY - stageRect.top;
        const topBarIndex = Math.floor((rawX - 20) / 48);
        const isTopBarClick = (rawY >= 130 && rawY <= 170 && topBarIndex >= 0 && topBarIndex < 10);
        if (isTopBarClick) {
            console.log(`⏭️ [${invDbgNow()}][INV_DBG][01_TOPBAR_DELEGATE] 10スロット領域のため委譲`, {
                rawX, rawY, topBarIndex, hasGrabbedItem
            });
            return;
        }
    }

    if (!isInsideCanvasRect && !hasGrabbedItem) {
        console.log(`⏭️ [${invDbgNow()}][INV_DBG][01_OUTSIDE_NO_GRAB] canvas外かつ掴みアイテムなし`, {
            clientX: event.clientX, clientY: event.clientY, rect
        });
        return;
    }

    if (event.target && event.target.closest && event.target.closest('#trade-quantity-modal, #vending-window')) {
        console.log(`⏭️ [${invDbgNow()}][INV_DBG][01_MODAL_BLOCK] モーダル/露店ウィンドウ内のため通過`, {
            targetId: event.target.id
        });
        return;
    }

    console.log(`🖱️ [${invDbgNow()}][INV_DBG][01_START] mousedown 発火`, {
        button: event.button,
        buttons: event.buttons,
        clientX: event.clientX,
        clientY: event.clientY,
        targetTag: event.target && event.target.tagName,
        targetId: event.target && event.target.id,
        isInsideCanvasRect,
        hasGrabbedItem,
        isDisconnected: window.isDisconnected
    });

    if (window.isDisconnected) {
        console.warn(`🛑 [${invDbgNow()}][INV_DBG][01_STOP] window.isDisconnected が true のため終了`);
        return;
    }

    // mousemove と同じ inventoryCanvas 基準のローカル座標に統一
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    console.log(`[InventoryClick] (${Math.round(clickX)}, ${Math.round(clickY)})`, {
        rectLeft: rect.left,
        rectTop: rect.top,
        rectWidth: rect.width,
        rectHeight: rect.height,
        canvasWidthAttr: targetCanvas.width,
        canvasHeightAttr: targetCanvas.height
    });

    let cols = 5;
    let slotSize = 40;
    let spacing = 5;
    let startX = 20;
    let startY = 70;
    let scrollRow = win.scrollY || 0;
    let maxVisibleRows = 6;
    let maxTotalSlots = 50;

    let clickedSlotIndex = -1;
    let drawnIndex = 0;
    let startIndex = scrollRow * cols;
    let endIndex = startIndex + (cols * maxVisibleRows);

    let alreadyCheckedETC = new Set();

    console.log(`📐 [${invDbgNow()}][INV_DBG][03_GRID] スロット判定パラメータ`, {
        startX, startY, slotSize, spacing,
        scrollRow, startIndex, endIndex,
        hasHero: typeof hero !== 'undefined' && !!hero,
        hasInventory: typeof hero !== 'undefined' && !!(hero && hero.inventory),
        inventoryLen: (typeof hero !== 'undefined' && hero && hero.inventory) ? hero.inventory.length : -1
    });

    if (isInsideCanvasRect) {
        for (let i = 0; i < maxTotalSlots; i++) {
            let item = (typeof hero !== 'undefined' && hero && hero.inventory) ? hero.inventory[i] : null;

            if (i < startIndex || i >= endIndex) {
                continue;
            }

            let col = drawnIndex % cols;
            let row = Math.floor(drawnIndex / cols);
            let x = startX + col * (slotSize + spacing);
            let y = startY + row * (slotSize + spacing);

            if (clickX >= x && clickX <= x + slotSize && clickY >= y && clickY <= y + slotSize) {
                if (item && item.type) {
                    let category = (typeof itemCategories !== 'undefined') ? itemCategories[item.type] : null;
                    if (category === 'ETC') {
                        if (!alreadyCheckedETC.has(item.type)) {
                            alreadyCheckedETC.add(item.type);
                        }
                    }
                }
                clickedSlotIndex = i;
                console.log(`🎯 [${invDbgNow()}][INV_DBG][04_HIT] スロットヒット`, {
                    clickedSlotIndex, col, row, x, y,
                    xMax: x + slotSize, yMax: y + slotSize, item
                });
                break;
            }
            drawnIndex++;
        }
        if (clickedSlotIndex === -1) {
            console.log(`❌ [${invDbgNow()}][INV_DBG][04_MISS] スロット判定ミス（枠外または座標ズレ）`, {
                clickX, clickY, startX, startY,
                gridRight: startX + cols * (slotSize + spacing),
                gridBottom: startY + maxVisibleRows * (slotSize + spacing)
            });
        }
    }

    // トレード中の操作可否チェック共通ヘルパー
    const checkTradeActionBlocked = (modeLabel) => {
        const tradeEl = document.getElementById('trade-window');
        const isTradeOpen = (tradeEl && tradeEl.style.display !== 'none' && tradeEl.style.display !== '');
        if (!isTradeOpen) return false;

        const targetNameEl = document.getElementById('trade-target-name');
        const nameText = targetNameEl ? targetNameEl.innerText.trim() : "";
        const hasOpponent = nameText !== "" && !nameText.includes("待機中");

        const myOverlay = document.getElementById('my-trade-overlay');
        const isMyLocked = myOverlay && myOverlay.style.display === 'block';

        console.log(`🤝 [${invDbgNow()}][INV_DBG][06_TRADE_GUARD] トレード状態チェック`, {
            modeLabel, isTradeOpen, nameText, hasOpponent, isMyLocked
        });

        if (!hasOpponent) {
            console.log(`⚠️ 相手が入室するまでアイテムを${modeLabel}することはできません。`);
            if (typeof showTradeAlert === 'function') {
                showTradeAlert("相手の入室を待っています...");
            }
            return true;
        }

        if (isMyLocked) {
            console.log(`⚠️ すでに準備完了（ロック）しているため、アイテムを${modeLabel}できません。`);
            if (typeof showTradeAlert === 'function') {
                showTradeAlert("すでに準備完了しています");
            }
            return true;
        }

        return false;
    };

    // バッグ内のスロットがクリックされた場合
    if (clickedSlotIndex !== -1) {
        console.log(`[ClickDebug] バッグスロットIndex: ${clickedSlotIndex} をクリック.`);

        const item = (typeof hero !== 'undefined' && hero && hero.inventory) ? hero.inventory[clickedSlotIndex] : null;
        const vendingWin = document.getElementById('vending-window');
        const isVendingOpen = vendingWin && vendingWin.style.display === 'block';

        console.log(`📦 [${invDbgNow()}][INV_DBG][05_SLOT_DETAIL] クリック対象アイテム状態`, {
            clickedSlotIndex,
            hasItem: !!item,
            item,
            isVendingOpen,
            selectedSlotIndex: (typeof selectedSlotIndex !== 'undefined') ? selectedSlotIndex : 'UNDEF'
        });

        // 🌟 トレードが開いていて、未入室またはロック済みの場合は操作をブロック
        if (checkTradeActionBlocked('操作')) {
            return;
        }

        // 🌟 露店出品モード（共通関数を呼び出し！）
        if (item && isVendingOpen) {
            console.log(`🏪 [${invDbgNow()}][INV_DBG][07_VENDING] 露店数量モーダル起動`, { item, clickedSlotIndex });
            openVendingQuantityModal(item, item.count || 1, clickedSlotIndex);
            return;
        }

        // ------------------------------------------------------------
        // 🌟 ダブルクリックの判定処理 (露店モードオフ時)
        // ------------------------------------------------------------
        const currentTime = Date.now();
        const timeDiff = currentTime - lastBagClickTime;

        console.log(`⏱️ [${invDbgNow()}][INV_DBG][08_DBLCLICK_CHECK] ダブルクリック判定値`, {
            currentTime, lastBagClickTime, timeDiff,
            lastBagClickIndex, clickedSlotIndex
        });

        if (lastBagClickIndex === clickedSlotIndex && timeDiff < 400 && timeDiff > 50) {
            console.log(`[Doubleclick] バッグスロット ${clickedSlotIndex} のダブルクリックを検知！`);

            if (!item) {
                console.warn(`🛑 [${invDbgNow()}][INV_DBG][08_DBL_STOP] ダブルクリック時 item が空のため終了`);
                lastBagClickTime = 0;
                lastBagClickIndex = -1;
                return;
            }

            // 4. トレードウィンドウが開いている場合の割り込み処理
            const tradeEl = document.getElementById('trade-window');
            const isTradeOpen = (tradeEl && tradeEl.style.display !== 'none' && tradeEl.style.display !== '');

            if (isTradeOpen) {
                if (checkTradeActionBlocked('陳列')) {
                    lastBagClickTime = 0;
                    lastBagClickIndex = -1;
                    return;
                }

                const alreadyExists = myTradeSlots.some(slot => slot && slot.slot_index === clickedSlotIndex);
                if (alreadyExists) {
                    console.log("⚠️ このアイテムはすでにトレードスロットに陳列されています！");
                    lastBagClickTime = 0;
                    lastBagClickIndex = -1;
                    return;
                }

                const emptySlotIndex = myTradeSlots.findIndex(slot => slot === null);
                if (emptySlotIndex === -1) {
                    console.log("⚠️ トレードスロットがいっぱいです（最大9個まで）！");
                    lastBagClickTime = 0;
                    lastBagClickIndex = -1;
                    return;
                }

                // 🌟 複数所持している場合はトレード専用の数量選択モーダルを表示する
                const totalOwned = item.count || 1;

                if (totalOwned <= 1) {
                    const directEmptyCheck = myTradeSlots.findIndex(slot => slot === null);
                    if (directEmptyCheck === -1) {
                        console.log("⚠️ トレードスロットがいっぱいです（最大9個まで）！");
                        lastBagClickTime = 0;
                        lastBagClickIndex = -1;
                        return;
                    }

                    console.log(`[Trade] トレードスロットへアイテムを追加します: スロット ${clickedSlotIndex}`);

                    myTradeSlots[directEmptyCheck] = { ...item, slot_index: clickedSlotIndex, count: 1 };
                    updateMyTradeDisplay();

                    socket.emit('updateTradeOffer', {
                        tradeSlots: myTradeSlots,
                        targetId: window._currentTradePartnerId || null
                    });
                } else {
                    const modal = document.getElementById('trade-quantity-modal');
                    const qInput = document.getElementById('trade-modal-quantity-input');
                    const confirmBtn = document.getElementById('trade-modal-confirm-btn');
                    const cancelBtn = document.getElementById('trade-modal-cancel-btn');

                    if (modal && qInput) {
                        document.getElementById('trade-modal-item-name').innerText = item.name || item.type || "アイテム";
                        document.getElementById('trade-modal-max-quantity').innerText = totalOwned;

                        qInput.value = totalOwned;
                        qInput.disabled = false;
                        modal.style.display = 'block';

                        confirmBtn.onclick = null;
                        cancelBtn.onclick = null;

                        cancelBtn.onclick = () => {
                            modal.style.display = 'none';
                        };

                        confirmBtn.onclick = () => {
                            const tradeCount = parseInt(qInput.value, 10);

                            if (isNaN(tradeCount) || tradeCount <= 0 || tradeCount > totalOwned) {
                                alert("有効な数量を入力してください。");
                                return;
                            }

                            const currentEmptyIndex = myTradeSlots.findIndex(slot => slot === null);
                            if (currentEmptyIndex === -1) {
                                alert("トレードスロットがいっぱいです！");
                                modal.style.display = 'none';
                                return;
                            }

                            myTradeSlots[currentEmptyIndex] = {
                                ...item,
                                slot_index: clickedSlotIndex,
                                count: tradeCount
                            };
                            updateMyTradeDisplay();

                            socket.emit('updateTradeOffer', {
                                tradeSlots: myTradeSlots,
                                targetId: window._currentTradePartnerId || null
                            });

                            if (typeof playMouseClickSound === 'function') playMouseClickSound();
                            modal.style.display = 'none';
                        };
                    }
                }

                selectedSlotIndex = -1;
                lastBagClickTime = 0;
                lastBagClickIndex = -1;
                if (typeof drawBagGrid === 'function') {
                    drawBagGrid();
                }
                return;
            }

            // アイテムの装備品判定（指輪 30005 / ring / ring_emerald も装備扱い）
            const rawItemId = Number(item.item_id ?? item.itemId ?? item.id ?? 0);
            const itemName = (item.name || "").toLowerCase();
            const itemType = (item.type || "").toLowerCase();
            const itemCat = (item.category || item.item_type || "").toLowerCase();

            const isRing = (
                rawItemId === 30005 ||
                itemType === 'ring' ||
                itemType === 'ring_emerald' ||
                itemType.startsWith('ring_') ||
                itemCat === 'ring' ||
                itemName.includes('ring') ||
                itemName.includes('指輪')
            );

            const isEquipment = (
                isRing ||
                rawItemId === 101 ||
                rawItemId === 102 ||
                itemType === 'sword' ||
                itemType === 'shield' ||
                itemCat === 'sword' ||
                itemCat === 'shield' ||
                itemName.includes('剣') ||
                itemName.includes('盾') ||
                itemName.includes('sword') ||
                itemName.includes('shield')
            );

            if (isEquipment) {
                console.log(`[Equip] スロット ${clickedSlotIndex} の装備品を脱着します: ${item.name || item.type || itemName}`);
                socket.emit('equipItem', { slotIndex: clickedSlotIndex });
            } else {
                const targetItemName = item.name || item.type || "";
                console.log(`[ItemUse] スロット ${clickedSlotIndex} の消費アイテムを使用します: ${targetItemName}`);
                socket.emit('useConsumableItem', {
                    slotIndex: clickedSlotIndex,
                    item: item,
                    itemName: targetItemName
                });
            }

            if (typeof playEquipSound === 'function') playEquipSound();

            selectedSlotIndex = -1;
            lastBagClickTime = 0;
            lastBagClickIndex = -1;
            targetCanvas.style.cursor = "grab";
            if (typeof drawBagGrid === 'function') {
                drawBagGrid();
            }
            return;
        } else {
            lastBagClickTime = currentTime;
            lastBagClickIndex = clickedSlotIndex;
            console.log(`📝 [${invDbgNow()}][INV_DBG][08_FIRST_CLICK] 1回目クリック記録`, {
                lastBagClickTime, lastBagClickIndex
            });
        }
        // ------------------------------------------------------------

        // 🌟 アイテムを掴む・スワップするロジック
        if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1 && selectedSlotIndex !== clickedSlotIndex) {
            console.log(`🔄 [${invDbgNow()}][INV_DBG][09_SWAP] スワップ送信`, { from: selectedSlotIndex, to: clickedSlotIndex });
            socket.emit('swapItems', { from: selectedSlotIndex, to: clickedSlotIndex });
            if (typeof playDropSound === 'function') playDropSound();
            selectedSlotIndex = -1;
            targetCanvas.style.cursor = "grab";
            if (typeof drawBagGrid === 'function') {
                drawBagGrid();
            }
        } else if (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex === clickedSlotIndex) {
            console.log(`↩️ [${invDbgNow()}][INV_DBG][09_DESELECT] 同一スロット再クリックで選択解除`, { clickedSlotIndex });
            selectedSlotIndex = -1;
            targetCanvas.style.cursor = "grab";
            if (typeof playDropSound === 'function') playDropSound();
            if (typeof drawBagGrid === 'function') {
                drawBagGrid();
            }
        } else if (item) {
            selectedSlotIndex = clickedSlotIndex;
            targetCanvas.style.cursor = "grabbing";

            // 掴んだ瞬間にマウスを動かさなくても即座に描画・ホバー状態へ反映
            window.isHoveringInventoryCanvas = true;
            window.lastClientX = event.clientX;
            window.lastClientY = event.clientY;

            const winX = (win && typeof win.x === 'number') ? win.x : 0;
            const winY = (win && typeof win.y === 'number') ? win.y : 0;
            if (typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
                mouseX = clickX + winX;
                mouseY = clickY + winY;
            }

            const stageCanvasForCoord = document.getElementById('stage');
            if (stageCanvasForCoord) {
                const stageRect = stageCanvasForCoord.getBoundingClientRect();
                window.rawClientX = event.clientX - stageRect.left;
                window.rawClientY = event.clientY - stageRect.top;
            }

            if (typeof drawBagGrid === 'function') {
                drawBagGrid();
            }

            console.log(`✊ [${invDbgNow()}][INV_DBG][09_GRAB] アイテム選択（掴み）`, { selectedSlotIndex, item });
            if (typeof playHoverSound === 'function') playHoverSound();
        } else {
            console.log(`⬜ [${invDbgNow()}][INV_DBG][09_EMPTY_SLOT] 空スロットをクリック（何もしない）`, {
                clickedSlotIndex,
                selectedSlotIndex: (typeof selectedSlotIndex !== 'undefined') ? selectedSlotIndex : 'UNDEF'
            });
        }
        return;
    } else if (isInsideCanvasRect) {
        lastBagClickIndex = -1;

        let isInsideBagWindow = false;
        if (win && isDomVisible) {
            let totalBagWidth = 300;
            let totalBagHeight = 400;

            if (clickX >= 0 && clickX <= totalBagWidth && clickY >= 0 && clickY <= totalBagHeight) {
                isInsideBagWindow = true;
            }
        }

        console.log(`🌐 [${invDbgNow()}][INV_DBG][10_OUTSIDE_SLOT] スロット外クリック判定`, {
            clickX, clickY, isInsideBagWindow,
            selectedSlotIndex: (typeof selectedSlotIndex !== 'undefined') ? selectedSlotIndex : 'UNDEF'
        });

        if (!isInsideBagWindow && typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1) {
            const item = (typeof hero !== 'undefined' && hero && hero.inventory) ? hero.inventory[selectedSlotIndex] : null;
            console.log(`🗑️ [${invDbgNow()}][INV_DBG][10_DROP_CHECK] ドロップフォーム判定`, {
                selectedSlotIndex, item, hasOpenDropForm: typeof openDropForm === 'function'
            });
            if (item && typeof openDropForm === 'function') {
                openDropForm(selectedSlotIndex, item);
                selectedSlotIndex = -1;
                targetCanvas.style.cursor = "grab";
                if (typeof drawBagGrid === 'function') {
                    drawBagGrid();
                }
                return;
            }
        }
    } else if (hasGrabbedItem) {
        const item = (typeof hero !== 'undefined' && hero && hero.inventory) ? hero.inventory[selectedSlotIndex] : null;
        console.log(`🗑️ [${invDbgNow()}][INV_DBG][11_OUTSIDE_CANVAS_DROP] canvas外クリックでドロップ判定`, {
            selectedSlotIndex, item, hasOpenDropForm: typeof openDropForm === 'function'
        });

        // 🌟 [EQ-HIT] 側で掴みアイテムを参照できるよう、リセット前に退避する
        window._pendingGrabbedSlotIndex = selectedSlotIndex;

        // 装備ウィンドウのスロット上をクリックした場合は openDropForm を出さない
        const eqWin = (typeof gameWindows !== 'undefined') ? gameWindows["equipment"] : null;
        const stCanvas = document.getElementById('stage') || document.querySelector('canvas');
        let isClickingEquipSlot = false;

        if (eqWin && eqWin.isOpen && Array.isArray(eqWin.slotHitAreas) && stCanvas) {
            const stRect = stCanvas.getBoundingClientRect();
            const sx = event.clientX - stRect.left;
            const sy = event.clientY - stRect.top;
            isClickingEquipSlot = eqWin.slotHitAreas.some(area =>
                sx >= area.x &&
                sx <= area.x + area.w &&
                sy >= area.y &&
                sy <= area.y + area.h
            );
        }

        if (item && typeof openDropForm === 'function' && !isClickingEquipSlot) {
            openDropForm(selectedSlotIndex, item);
        }

        selectedSlotIndex = -1;
        targetCanvas.style.cursor = "grab";
        if (typeof drawBagGrid === 'function') {
            drawBagGrid();
        }
    }

});

/**
 * 🖱️ バッグ専用：タブがクリックされたかを判定し、切り替える関数
 */
function handleBagTabClick(mx, my) {
    if (!gameWindows.inventory.isOpen) return false;

    let bagX = gameWindows.inventory.x;
    let bagY = gameWindows.inventory.y;

    let tabY = bagY + 35;
    let tabW = 60;
    let tabH = 22;

    let bagTabList = [
        { id: "equip", offsetX: 15 },
        { id: "consume", offsetX: 80 },
        { id: "etc", offsetX: 145 }
    ];

    for (let i = 0; i < bagTabList.length; i++) {
        let tab = bagTabList[i];
        let tX = bagX + tab.offsetX;

        if (mx >= tX && mx <= tX + tabW && my >= tabY && my <= tabY + tabH) {
            gameWindows.inventory.currentTab = tab.id;
            return true;
        }
    }

    return false;
}

/**
 * 🖱️ バッグ専用：アイテムグリッドのどのスロットがクリックされたかを判定する関数
 */
function handleBagSlotClick(mx, my) {
    if (!gameWindows.inventory.isOpen) return -1;

    let bagX = gameWindows.inventory.x;
    let bagY = gameWindows.inventory.y;

    let cols = 5;
    let slotSize = 40;
    let startX = bagX + 20;
    let startY = bagY + 70;

    let bagSource = (typeof inventoryVisualBuffer !== 'undefined') ? inventoryVisualBuffer : [];
    let currentTab = gameWindows.inventory.currentTab;

    let slotIndex = 0;

    for (let i = 0; i < bagSource.length; i++) {
        let item = bagSource[i];

        if (item && item.type !== currentTab) {
            continue;
        }

        let col = slotIndex % cols;
        let row = Math.floor(slotIndex / cols);
        let x = startX + col * (slotSize + 5);
        let y = startY + row * (slotSize + 5);

        if (mx >= x && mx <= x + slotSize && my >= y && my <= y + slotSize) {
            return i;
        }

        slotIndex++;
        if (slotIndex >= 25) break;
    }

    return -1;
}

// クリック時の統合処理
function handleBagMouseDown(mx, my) {
    // 🌟 0. スクロールバー（ドラッグ開始判定）
    if (handleBagScrollbarClick(mx, my)) {
        return; 
    }

    // 1. タブ
    if (handleBagTabClick(mx, my)) {
        console.log("バッグのタブが切り替わりました:", gameWindows.inventory.currentTab);
        return;
    }

    // 2. グリッド
    let clickedSlotIndex = handleBagSlotClick(mx, my);
    if (clickedSlotIndex !== -1) {
        console.log("クリックされたスロットのインデックス:", clickedSlotIndex);
    }
}

/**
 * 🖱️ バッグ専用：スクロールバーがクリックされたとき ＆ ドラッグ開始処理
 */
function handleBagScrollbarClick(mx, my) {
    if (!gameWindows || !gameWindows.inventory || !gameWindows.inventory.isOpen) return false;

    let bagX = gameWindows.inventory.x;
    let bagY = gameWindows.inventory.y;
    let slotSize = 40;
    let maxVisibleRows = 6;
    let startY = bagY + 70;

    let scrollBarX = bagX + gameWindows.inventory.w - 18;
    let scrollBarY = startY;
    let scrollBarW = 8;
    let scrollBarH = maxVisibleRows * (slotSize + 5) - 5;

    // クリック判定を少し広げて押しやすくする
    let testHitX1 = scrollBarX - 10;
    let testHitX2 = scrollBarX + scrollBarW + 10;
    let testHitY1 = scrollBarY - 5;
    let testHitY2 = scrollBarY + scrollBarH + 5;

    if (mx >= testHitX1 && mx <= testHitX2 && my >= testHitY1 && my <= testHitY2) {
        // 🌟 ドラッグ開始フラグをONにし、位置を即座に更新
        isDraggingScrollbar = true;
        updateScrollByMouseY(my, scrollBarY, scrollBarH);
        return true;
    }

    return false;
}

/**
 * 🖱️ マウス移動時の処理（ドラッグ中ならスクロールを追従させる）
 */
window.addEventListener('mousemove', (event) => {
    if (!isDraggingScrollbar) return;
    if (!gameWindows || !gameWindows.inventory || !gameWindows.inventory.isOpen) {
        isDraggingScrollbar = false;
        return;
    }

    let targetCanvas = document.querySelector('canvas');
    if (!targetCanvas) return;

    let rect = targetCanvas.getBoundingClientRect();
    let my = event.clientY - rect.top;

    let bagX = gameWindows.inventory.x;
    let bagY = gameWindows.inventory.y;
    let slotSize = 40;
    let maxVisibleRows = 6;
    let startY = bagY + 70;
    let scrollBarY = startY;
    let scrollBarH = maxVisibleRows * (slotSize + 5) - 5;

    // ドラッグ中にスクロール位置をリアルタイム更新
    updateScrollByMouseY(my, scrollBarY, scrollBarH);
});

/**
 * 🖱️ マウスボタンを離したとき（ドラッグ終了）
 */
window.addEventListener('mouseup', () => {
    isDraggingScrollbar = false;
});

/**
 * 📊 マウスのY座標からスクロール位置（scrollY）を計算して更新する共通関数
 */
function updateScrollByMouseY(my, scrollBarY, scrollBarH) {
    let clickRatio = (my - scrollBarY) / scrollBarH;
    clickRatio = Math.max(0, Math.min(1, clickRatio));
    
    let maxScrollRow = 4; // 最大スクロール行数（0〜4）
    gameWindows.inventory.scrollY = Math.round(clickRatio * maxScrollRow);
}

function initInventoryCanvasResolution() {
    const canvas = document.getElementById('inventoryCanvas');
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    
    // 表示サイズ（CSS上の大きさ）
    const displayWidth = 300;
    const displayHeight = 400;

    // 内部の描画ピクセル数をDPR倍にして高精細化する
    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;

    const ctx = canvas.getContext('2d');
    // 描画倍率をスケーリングしておく
    ctx.scale(dpr, dpr);
}

// 起動時に一度呼ぶ
initInventoryCanvasResolution();

// ============================================================
// 🖱️ マウスホイールイベント（キャンバス内限定・完全共存版）
// ============================================================
/*
window.addEventListener('wheel', (event) => {
    if (!gameWindows || !gameWindows.inventory || !gameWindows.inventory.isOpen) return;

    const targetElement = event.target;

    // 1. ショップや図鑑などのHTMLウィンドウが開いていて、その上にある場合はそちらを優先
    const shopOverlay = document.getElementById('shop-overlay');
    const mzukanOverlay = document.getElementById('mzukan-overlay');
    const zukanOverlay = document.getElementById('zukan-overlay');

    const isShopOpen = shopOverlay && shopOverlay.style.display !== 'none';
    const isMzukanOpen = mzukanOverlay && mzukanOverlay.style.display !== 'none';
    const isZukanOpen = zukanOverlay && zukanOverlay.style.display !== 'none';

    if (
        (isShopOpen && targetElement.closest('#shop-overlay')) ||
        (isMzukanOpen && targetElement.closest('#mzukan-overlay')) ||
        (isZukanOpen && targetElement.closest('#zukan-overlay'))
    ) {
        return; // 他のHTMLウィンドウのスクロールを邪魔しない
    }

    // 2. 🌟 マウスがゲームのメインキャンバス（#stage）の外にある場合は何もしない（ブラウザ自体のスクロールを許可）
    if (targetElement.id !== 'stage') {
        return;
    }

    // --- ここから下は「ショップ等の外」かつ「#stageキャンバスの上」にマウスがある状態 ---
    event.preventDefault();

    gameWindows.inventory.scrollY = gameWindows.inventory.scrollY || 0;
    let maxScrollRow = 4;

    if (event.deltaY > 0) {
        gameWindows.inventory.scrollY = Math.min(gameWindows.inventory.scrollY + 1, maxScrollRow);
    } else {
        gameWindows.inventory.scrollY = Math.max(gameWindows.inventory.scrollY - 1, 0);
    }
}, { passive: false });
*/

// ============================================================
// 🖱️ マウスホイールイベント（ちょうど良いスピード調整版）
// ============================================================
if (typeof window._scrollAccumulator === 'undefined') {
    window._scrollAccumulator = 0;
}

window.addEventListener('wheel', (event) => {
    const inventoryWindow = document.getElementById('inventory-window');
    
    // 1. インベントリウィンドウが存在しない、または非表示なら何もしない
    if (!inventoryWindow || inventoryWindow.style.display === 'none') {
        return;
    }

    const targetElement = event.target;

    // 2. マウスがインベントリの内部にあるか判定
    if (!inventoryWindow.contains(targetElement)) {
        return; 
    }

    event.preventDefault(); // ページ全体の予期せぬスクロールを防止

    // gameWindows.inventory と scrollY の安全確保
    if (typeof gameWindows === 'undefined') window.gameWindows = {};
    if (!gameWindows.inventory) gameWindows.inventory = {};
    gameWindows.inventory.scrollY = gameWindows.inventory.scrollY || 0;
    window._scrollAccumulator = Number(window._scrollAccumulator) || 0;
    
    let maxScrollRow = 4; // スクロール可能な最大行数

    // 🌟 【ここがポイント】ホイールの感度（標準的な1ノッチで反応するように調整）
    // 数字を小さくすると軽くなり、大きくすると重くなります（おすすめは 30〜50 前後）
    const scrollThreshold = 40; 

    window._scrollAccumulator += event.deltaY;

    if (window._scrollAccumulator >= scrollThreshold) {
        // 下に1行スクロール
        gameWindows.inventory.scrollY = Math.min(gameWindows.inventory.scrollY + 1, maxScrollRow);
        window._scrollAccumulator = 0; // リセット
        console.log('isHidden:', gameWindows.inventory.isHidden, 'scrollY:', gameWindows.inventory.scrollY);
        if (typeof drawBagGrid === 'function') drawBagGrid();
    } else if (window._scrollAccumulator <= -scrollThreshold) {
        // 上に1行スクロール
        gameWindows.inventory.scrollY = Math.max(gameWindows.inventory.scrollY - 1, 0);
        window._scrollAccumulator = 0; // リセット
        console.log('isHidden:', gameWindows.inventory.isHidden, 'scrollY:', gameWindows.inventory.scrollY);
        if (typeof drawBagGrid === 'function') drawBagGrid();
    }
}, { passive: false });

// ============================================================
// :::INVENTORY_MOUSE_MOVE::: 📦 インベントリのウィンドウ対応マウス移動判定（デバッグ版）
// ============================================================
window.addEventListener('mousemove', (e) => {
    if (window.isDisconnected) return;

    const inventoryWindow = document.getElementById('inventory-window');
    const targetCanvas = document.getElementById('inventoryCanvas');

    // 1. 存在・非表示チェック
    if (!inventoryWindow || inventoryWindow.style.display === 'none' || !targetCanvas) {
        return; // ここで引っかかっている場合は、ID名や display の値が違います
    }

    // 2. マウスがインベントリウィンドウの内部にあるか判定
    const targetElement = e.target;
    if (!inventoryWindow.contains(targetElement)) {
        return; // 🛑 【原因候補A】ここで弾かれている場合、inventoryWindow の範囲判定がDOMの構造とズレています
    }

	// 2026-9-20停止
    //console.log("🟢 [DEBUG] マウスがインベントリ領域内に入りました！ target:", targetElement);

    // 3. inventoryCanvas基準のローカル座標を算出
    const rect = targetCanvas.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
	
	// 2026-9-20停止
    //console.log(`📍 [DEBUG] 座標計算 -> localX: ${localX.toFixed(1)}, localY: ${localY.toFixed(1)} (clientX: ${e.clientX}, rect.left: ${rect.left.toFixed(1)})`);

    const invWin = gameWindows["inventory"];
    if (!invWin) {
        console.log("❌ [DEBUG] gameWindows['inventory'] が見つかりません！");
        return;
    }

    // 閉じるボタンやヘッダーの判定
    if (invWin.isMouseOverClose && invWin.isMouseOverClose(localX, localY)) {
        console.log("🔴 [DEBUG] 閉じるボタンの上です");
        targetCanvas.style.cursor = "pointer";
        return;
    }
    if (invWin.isMouseOverHeader && invWin.isMouseOverHeader(localX, localY)) {
        console.log("🟠 [DEBUG] ヘッダーの上です");
        targetCanvas.style.cursor = "move";
        return;
    }

    // 4. バッグ内スロットの判定
    let cols = 5;
    let slotSize = 40;
    let spacing = 5;
    let startX = 20;
    let startY = 70;
    let scrollRow = invWin.scrollY || 0;
    let maxVisibleRows = 6;
    let maxTotalSlots = 50;

    let drawnIndex = 0;
    let startIndex = scrollRow * cols;
    let endIndex = startIndex + (cols * maxVisibleRows);
    let isOverBagItem = false;
    let alreadyCheckedETC = new Set();

    for (let i = 0; i < maxTotalSlots; i++) {
        if (i < startIndex || i >= endIndex) {
            continue;
        }

        let item = (hero && hero.inventory) ? hero.inventory[i] : null;
        let col = drawnIndex % cols;
        let row = Math.floor(drawnIndex / cols);
        let x = startX + col * (slotSize + spacing);
        let y = startY + row * (slotSize + spacing);

        // スロットの範囲内かチェック
        if (localX >= x && localX <= x + slotSize && localY >= y && localY <= y + slotSize) {
		
			// 2026-9-20停止
            //console.log(`🎯 [DEBUG] スロット #${i} (行列: ${col},${row}) の上にヒットしました！ item:`, item);
            if (item) {
                let category = (typeof itemCategories !== 'undefined') ? itemCategories[item.type] : null;
                // 2026-9-20停止
				//console.log(`🏷️ [DEBUG] アイテム情報 -> type: ${item.type}, category: ${category}`);
                if (category === 'ETC') {
                    if (!alreadyCheckedETC.has(item.type)) {
                        alreadyCheckedETC.add(item.type);
                        isOverBagItem = true;
                    }
                } else {
                    isOverBagItem = true;
                }
            } else {
                console.log(`📭 [DEBUG] スロット #${i} は空です`);
            }
            break;
        }
        drawnIndex++;
    }

	// 2026-9-20停止
    //console.log(`✨ [DEBUG] 最終判定 -> isOverBagItem: ${isOverBagItem}, selectedSlotIndex: ${selectedSlotIndex}`);

    // カーソルの切り替え
    if (isOverBagItem || selectedSlotIndex !== -1) {
        targetCanvas.style.cursor = selectedSlotIndex !== -1 ? "grabbing" : "grab";
		// 2026-9-20停止
        //console.log("👉 [DEBUG] カーソルを grab に変更しました");
    } else {
        targetCanvas.style.cursor = "default";
    }
});

// ============================================================
// ⌨️ キーボード全体でのブラウザスクロール防止
// ============================================================
window.addEventListener('keydown', (event) => {
    // 上下キー（ArrowUp, ArrowDown）が押されたら、インベントリの有無に関わらずブラウザのスクロールを常に止める
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        // ※もしフォーム入力中などで邪魔になる場合は除外できますが、通常ゲーム画面ならこれで完全に止まります
        event.preventDefault();
    }
}, { passive: false });

/**
 * 🖱️ キーボードイベント
 */
window.addEventListener('keydown', (event) => {
    if (!gameWindows || !gameWindows.inventory || !gameWindows.inventory.isOpen) return;

    gameWindows.inventory.scrollY = gameWindows.inventory.scrollY || 0;
    let maxScrollRow = 4;

    if (event.key === 'ArrowDown') {
        gameWindows.inventory.scrollY = Math.min(gameWindows.inventory.scrollY + 1, maxScrollRow);
    } else if (event.key === 'ArrowUp') {
        gameWindows.inventory.scrollY = Math.max(gameWindows.inventory.scrollY - 1, 0);
    }
});

/**
 * 🖱️ マウスダウンイベント（座標のズレを解消した実測値ベース）
 */
window.addEventListener('mousedown', (event) => {
    if (!gameWindows || !gameWindows.inventory || !gameWindows.inventory.isOpen) return;

    let targetCanvas = event.target;
    if (!targetCanvas || targetCanvas.tagName !== 'CANVAS') {
        targetCanvas = document.querySelector('canvas');
    }

    if (targetCanvas) {
        let rect = targetCanvas.getBoundingClientRect();
        let mx = event.clientX - rect.left;
        let my = event.clientY - rect.top;

        handleBagMouseDown(mx, my);
    } else {
        handleBagMouseDown(event.clientX, event.clientY);
    }
});

// ============================================================
// 🎒 インベントリの開閉を完全に一元管理する関数
// ============================================================
function toggleInventoryWindow(forceOpen) {
    if (!gameWindows) window.gameWindows = {};
    if (!gameWindows.inventory) gameWindows.inventory = {};

    // 開閉状態を決定（強制指定がなければ反転）
    const nextState = (typeof forceOpen === 'boolean') ? forceOpen : !gameWindows.inventory.isOpen;
    
    // 1. JS側のフラグを同期
    gameWindows.inventory.isOpen = nextState;

    // 2. HTMLウィンドウの表示/非表示を同期
    const inventoryWindow = document.getElementById('inventory-window');
    if (inventoryWindow) {
        inventoryWindow.style.display = nextState ? 'block' : 'none';
    }

    // 3. 開いたときにCanvasの解像度を整える
    if (nextState) {
        if (typeof initInventoryCanvasResolution === 'function') initInventoryCanvasResolution();
        if (typeof drawBagGrid === 'function') drawBagGrid();
    }
}

// ============================================================
// :::DRAW_EXTRA_WINDOW::: 🛠️ デバッグメニューウィンドウの描画管理
// ============================================================
/**
 * 役割：
 * - 状態管理：gameWindows.extra.isOpen による開閉制御
 * - UI描画：drawSimpleWindow を介した標準化された枠組みの描画
 * - 情報モニタリング：マウス座標、プレイヤー状況、アイテム数、サーバー同期状態の可視化
 * - 堅牢性：try-catch による予期せぬデータエラーの遮断（ゲームの安定稼働を優先）
 */
function drawExtraWindow() {
    // ウィンドウが開いていない場合は何もしない
    if (!gameWindows.extra.isOpen) return;

    try {
        if (typeof ctx !== 'undefined' && typeof hero !== 'undefined') {
            // 🌟 共通関数 drawSimpleWindow を使用して枠とタイトルを描画
            // タイトルは元のデバッグ表示を意識して「🛠️ Debug Menu」としています
            if (typeof drawSimpleWindow === 'function') {
                drawSimpleWindow("🛠️ Debug Menu", gameWindows.extra.x, gameWindows.extra.y, gameWindows.extra.w, gameWindows.extra.h);
            }

            // --- 🎨 文字の描画設定（元のコードを踏襲） ---
            ctx.save();
            ctx.fillStyle = "#00ff00"; // デバッググリーンの色
            ctx.font = "14px monospace";
            
            let line = 0;
            const draw = (txt) => {
                // eWinX, eWinY を基準に、タイトルバー(30px)の下から描画を開始
                ctx.fillText(txt, gameWindows.extra.x + 15, gameWindows.extra.y + 50 + (line * 20));
                line++;
            };

            // --- 🔍 アイテム数の判定ロジック（元のコードを完全踏襲） ---
            let itemCount = 0;
            if (typeof droppedItems !== 'undefined' && droppedItems) {
                itemCount = Array.isArray(droppedItems) ? droppedItems.length : Object.keys(droppedItems).length;
            } else if (typeof items !== 'undefined' && items) {
                itemCount = Array.isArray(items) ? items.length : Object.keys(items).length;
            }

            // --- 📝 各情報の表示（元のコードを踏襲） ---
            draw(`[Mouse]  X:${Math.floor(mouseX)} Y:${Math.floor(mouseY)}`);
            draw(`[Player] HP:${hero.hp}/${hero.maxHp}`);
            draw(`[Pos]    X:${Math.floor(hero.x)} Y:${Math.floor(hero.y)}`);
            draw(`[Items]  Dropped: ${itemCount}`);
            
            // Server情報の安全なチェック
            const serverStatus = (typeof serverDebugInfo !== 'undefined' && serverDebugInfo.players) ? "Sync: OK" : "Sync: Waiting";
            draw(`[Server] ${serverStatus}`);
            
            draw(`[AP]     Points: ${hero.ap || 0}`);
            draw(`[Status] ${gameWindows.status.isOpen ? "UI:Open" : "UI:Closed"}`);

            ctx.restore();
        }
    } catch (err) {
        // エラー時は静かに終了（体調が優れない時はログも無視して大丈夫です）
    }
}

// ============================================================
// :::DRAW_WINDOWS::: 🪟 全ウィンドウのZ-Index描画制御
// ============================================================
/**
 * 役割：
 * - 階層管理：windowStackに従い、奥から手前へと順次ウィンドウを描画
 * - ディスパッチャー：winTypeに基づいて適切な描画関数を呼び出す司令塔
 * - 安全性：各描画関数内での isOpen チェックを前提としつつ、
 * 効率的なレンダリングパイプラインを形成
 */
function drawWindows() {
    // windowStackは「開いている/存在する」ウィンドウのIDが重なり順に並んだ配列
    // 配列の後ろにあるものほど、後から描画される（＝手前に表示される）
    windowStack.forEach(winType => {
        
        // 各ウィンドウID（winType）に応じて、個別の描画関数を呼び出す
        // ※各関数内で if (!gameWindows[winType].isOpen) return; している前提、
        // もしくはここで if (gameWindows[winType].isOpen) で囲むとより安全です。

        // --- メインステータス・成長系 ---
        if (winType === "status")    drawStatusWindow();    // [S] ステータス
        if (winType === "equipment") drawEquipmentWindow(); // [E] 装備
        if (winType === "inventory") drawInventoryWindow(); // [I] インベントリ
        if (winType === "skill")     drawSkillWindow();     // [K] スキル
        if (winType === "avatar")    drawAvatarWindow();    // [A] アバター
        if (winType === "upgrade")   drawUpgradeWindow();   // [U] アップグレード

        // --- 冒険・ナビゲーション系 ---
        if (winType === "quest")     drawQuestWindow();     // [Q] クエスト
        if (winType === "worldmap")  drawWorldMapWindow();  // [W] ワールドマップ
        if (winType === "minimap")   drawMiniMapWindow();   // [M] ミニマップ
        if (winType === "journal")   drawJournalWindow();   // [J] 日記
        if (winType === "book")      drawBookWindow();      // [B] ブック
		// 📚 🖼️ 新しく追加するウィンドウの描画分岐
        if (winType === "library")  drawLibraryWindow();   // 図書館
        if (winType === "gallery")  drawGalleryWindow();   // ギャラリー

        // --- ソーシャル・コミュニティ系 ---
        if (winType === "guild")     drawGuildWindow();     // [G] ギルド
        if (winType === "friend")    drawFriendWindow();    // [F] フレンドリスト
        if (winType === "party")     drawPartyWindow();     // [P] パーティ
        if (winType === "trade")     drawTradeWindow();     // [T] トレード

        // --- システム・ログ・通知系 ---
        if (winType === "log")       drawLogWindow();       // [L] ログ
        if (winType === "event")     drawEventWindow();     // [N] イベント
        if (winType === "options")   drawOptionsWindow();   // [O] オプション
        if (winType === "help")      drawHelpWindow();      // [H] ヘルプ

        // --- 特殊・戦略的予約枠 ---
        if (winType === "extra")      drawExtraWindow();     // 特殊枠
        if (winType === "reserved_d") drawReservedDWindow(); // [D] 予備
        if (winType === "reserved_v") drawReservedVWindow(); // [V] 予備
    });
}

// --- 📊 メインステータス・成長系 ---
/*
function drawStatusWindow() {
    const win = gameWindows.status;
    if (!win.isOpen) return;
    // Statusは既に詳細な実装があるため、既存のコードをここに統合してください
    drawSimpleWindow("📊 Player Status", win.x, win.y, win.w, win.h);
}
*/

// ============================================================
// :::DRAW_EQUIPMENT_WINDOW::: 🛡️ 装備ウィンドウの描画管理（マウス追尾ポップアップ版）
// ============================================================
const EQUIPMENT_SLOTS = [
    // 上段：メイン装備（剣・盾・マント）
    { x: 14,  y: 44,  type: 'weapon',  label: '剣', name: '武器' },
    { x: 62,  y: 44,  type: 'shield',  label: '盾', name: '盾' },
    { x: 110, y: 44,  type: 'cape',    label: 'マ', name: 'マント' },
    
    // 中段：アクセサリー系（ペンダント・指輪・帯）
    { x: 14,  y: 92,  type: 'pendant', label: 'ペ', name: 'ペンダント' },
    { x: 62,  y: 92,  type: 'ring',    label: '指', name: '指輪' },
    { x: 110, y: 92,  type: 'belt',    label: '帯', name: 'ベルト' },

    // 下段：アバター系
    { x: 14,  y: 140, type: 'avatar',  label: 'ア', name: 'アバター' }
];

// 🌟 レア度カラー算出関数（パフォーマンスとスコープの観点から外側に配置）
function getEquipGlowColor(item) {
    if (!item) return null;
    const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];
    let totalFirst = item.totalFirstStats;
    let totalAll = item.totalALLStats;

    if (totalFirst === undefined && typeof ITEM_CATALOG !== 'undefined') {
        const catItem = ITEM_CATALOG[item.id || item.item_id];
        if (catItem) {
            totalFirst = statKeys.reduce((acc, k) => acc + (Number(catItem[k]) || 0), 0);
        }
    }
    if (totalAll === undefined) {
        totalAll = statKeys.reduce((acc, k) => acc + (Number(item[k]) || 0), 0);
    }

    if (totalAll !== undefined && totalFirst !== undefined) {
        const bonus = totalAll - totalFirst;
        if (bonus >= 30) return "#ff4d4d";
        if (bonus >= 25) return "#4ade80";
        if (bonus >= 20) return "#facc15";
        if (bonus >= 15) return "#e879f9";
        if (bonus >= 10) return "#38bdf8";
    }
    return null;
}

function drawEquipmentWindow() {
    const win = gameWindows.equipment;
    if (!win || !win.isOpen) return;

    const targetCtx = typeof ctx !== 'undefined' ? ctx : (window.ctx || null);
    if (!targetCtx) return;

    if (typeof win.x !== 'number') win.x = 100;
    if (typeof win.y !== 'number') win.y = 100;

    const slotSize = 42;
    const headerH = 28;
    const panelPadX = 10;      // ウィンドウ左右端からインナーパネルまでの余白
    const panelTopY = 38;       // インナーパネルの上端位置
    const innerPad = 8;         // インナーパネル内側の余白（スロット群の周囲）
    const bottomMargin = 14;    // インナーパネル下端からウィンドウ下端までの余白

    const slotsList = (typeof EQUIPMENT_SLOTS !== 'undefined' && Array.isArray(EQUIPMENT_SLOTS))
        ? EQUIPMENT_SLOTS
        : [];

    // スロット群の最大右端・最大下端を求める
    let maxSlotRight = 0;
    let maxSlotBottom = 0;
    slotsList.forEach(slot => {
        const right = (slot.x || 0) + slotSize;
        const bottom = (slot.y || 0) + slotSize;
        if (right > maxSlotRight) maxSlotRight = right;
        if (bottom > maxSlotBottom) maxSlotBottom = bottom;
    });

    // スロットが空でも最低限の枠サイズを確保しつつ、全スロットが収まるサイズに調整
    const panelX = panelPadX;
    const panelY = panelTopY;
    const minContentW = 126;
    const minContentH = 82;

    const contentW = Math.max(minContentW, (maxSlotRight > 0 ? maxSlotRight + innerPad : minContentW) - panelX);
    const contentH = Math.max(minContentH, (maxSlotBottom > 0 ? maxSlotBottom + innerPad : minContentH) - panelY);

    win.w = panelX + contentW + panelPadX;
    win.h = panelY + contentH + bottomMargin;

    // 🌟 装備中アイテムの BONUS 値とグロー色を算出するヘルパー
    const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];
    const calcEquipStatsSum = (obj) => {
        if (!obj || typeof obj !== 'object') return 0;
        return statKeys.reduce((acc, key) => {
            let val = parseInt(obj[key], 10);
            if (Number.isNaN(val)) val = 0;
            if (key === 'maxHp' || key === 'maxMp') val = val / 10;
            return acc + val;
        }, 0);
    };

    const resolveSlotGlowColor = (targetItem) => {
        if (!targetItem || typeof targetItem !== 'object') return null;

        const currentAllStats = calcEquipStatsSum(targetItem);

        let baseStats = targetItem.totalFirstStats;
        if (baseStats === undefined || baseStats === null || Number.isNaN(Number(baseStats))) {
            const catalogId = targetItem.item_id || targetItem.itemId || targetItem.id;
            if (typeof ITEM_CATALOG !== 'undefined' && catalogId && ITEM_CATALOG[catalogId]) {
                baseStats = calcEquipStatsSum(ITEM_CATALOG[catalogId]);
            } else {
                baseStats = currentAllStats;
            }
        }

        const bonus = currentAllStats - Number(baseStats || 0);

        if (bonus >= 30) return "#ff0000";      // 神級
        if (bonus >= 25) return "#00ff00";      // 超伝説
        if (bonus >= 20) return "#ffff00";      // 極上
        if (bonus >= 15) return "#ff00ff";      // 伝説
        if (bonus >= 10) return "#00ccff";      // 希少
        return null;
    };

    // 1. メインウィンドウ背景
    targetCtx.save();
    let winGrad = targetCtx.createLinearGradient(win.x, win.y, win.x, win.y + win.h);
    winGrad.addColorStop(0, "rgba(18, 24, 38, 0.95)");
    winGrad.addColorStop(1, "rgba(10, 13, 20, 0.95)");
    targetCtx.fillStyle = winGrad;

    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(win.x, win.y, win.w, win.h, 8);
        targetCtx.fill();
    } else {
        targetCtx.fillRect(win.x, win.y, win.w, win.h);
    }

    targetCtx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    targetCtx.lineWidth = 1;
    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(win.x, win.y, win.w, win.h, 8);
        targetCtx.stroke();
    } else {
        targetCtx.strokeRect(win.x, win.y, win.w, win.h);
    }
    targetCtx.restore();

    // ヘッダー部
    targetCtx.fillStyle = "rgba(30, 40, 60, 0.6)";
    targetCtx.fillRect(win.x + 1, win.y + 1, win.w - 2, headerH);

    targetCtx.fillStyle = "#f8fafc";
    targetCtx.font = "bold 12px 'Segoe UI', sans-serif";
    targetCtx.textAlign = "left";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText("🛡️ EQUIPMENT", win.x + 12, win.y + headerH / 2);

    // 閉じるボタン [X]
    const closeBtnX = win.x + win.w - 22;
    const closeBtnY = win.y + 5;
    const closeBtnW = 18;
    const closeBtnH = 18;

    targetCtx.fillStyle = win.isMouseOverClose(mouseX, mouseY) ? "#ef4444" : "rgba(255,255,255,0.1)";
    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH, 4);
        targetCtx.fill();
    } else {
        targetCtx.fillRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH);
    }

    targetCtx.fillStyle = "#ffffff";
    targetCtx.font = "bold 10px sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText("✕", closeBtnX + closeBtnW / 2, closeBtnY + closeBtnH / 2);

    win.closeButtonArea = { x: closeBtnX, y: closeBtnY, w: closeBtnW, h: closeBtnH };

    // ------------------------------------------------
    // 2. スロット配置エリアのインナーパネル
    // ------------------------------------------------
    targetCtx.save();
    targetCtx.translate(win.x, win.y);

    targetCtx.fillStyle = "rgba(8, 11, 16, 0.6)";
    targetCtx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    targetCtx.lineWidth = 1;
    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(panelX, panelY, contentW, contentH, 6);
        targetCtx.fill();
        targetCtx.stroke();
    } else {
        targetCtx.fillRect(panelX, panelY, contentW, contentH);
        targetCtx.strokeRect(panelX, panelY, contentW, contentH);
    }

    const heroEquips = (typeof hero !== 'undefined' && hero && hero.equipment) ? hero.equipment : {};
    const heroInvList = (typeof hero !== 'undefined' && hero && Array.isArray(hero.inventory)) ? hero.inventory : [];
    const hitAreas = [];

    // ホバーされた未装備スロットのテキストを保持
    let hoveredSlotName = null;
    let hoveredTooltipSlot = null;

    // 指輪アイテム判定ヘルパー（30005 / ring / ring_emerald / category: 'ring'）
    const isRingItemObj = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        const idNum = Number(obj.item_id ?? obj.itemId ?? obj.id ?? 0);
        const tStr = String(obj.type || obj.name || '').toLowerCase();
        const cStr = String(obj.category || obj.slotType || obj.item_type || '').toLowerCase();
        return idNum === 30005 || tStr === 'ring' || tStr === 'ring_emerald' || tStr.startsWith('ring_') || cStr === 'ring';
    };

    const equippedRingInv = heroInvList.find(inv => inv && (inv.isEquipped || inv.equipped) && isRingItemObj(inv)) || null;

    // 現在装備中のアバターアイテムをインベントリから探すヘルパー
    const equippedAvatarInv = heroInvList.find(inv => {
        if (!inv || !inv.isEquipped) return false;
        const k = String(inv.name || inv.type || inv.avatar_key || '').toLowerCase();
        return k.startsWith('avatar_');
    }) || null;

    const equippedAvatarKey = equippedAvatarInv
        ? (equippedAvatarInv.name || equippedAvatarInv.type || equippedAvatarInv.avatar_key)
        : (typeof hero !== 'undefined' && hero && (hero.equippedAvatar || hero.avatarKey) ? (hero.equippedAvatar || hero.avatarKey) : null);

    slotsList.forEach(slot => {
        const { x, y, type, label, name } = slot;
        const isAvatarSlot = (type === 'avatar') || (label === 'あ');
        const typeLower = String(type || '').toLowerCase();
        const isRingSlot = (typeLower === 'ring' || typeLower.startsWith('ring_') || typeLower.startsWith('ring') || String(label || '').includes('指'));

        targetCtx.fillStyle = "rgba(20, 27, 40, 0.7)";
        targetCtx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        targetCtx.lineWidth = 1;

        const isHover = typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined' &&
                        mouseX >= win.x + x && mouseX <= win.x + x + slotSize &&
                        mouseY >= win.y + y && mouseY <= win.y + y + slotSize;

        const rawEquipSlotVal =
            heroEquips[type] ??
            (isRingSlot ? (heroEquips.ring ?? heroEquips.ring1 ?? heroEquips.ring_emerald ?? null) : null);

        const equipKeyFromObj = (rawEquipSlotVal && typeof rawEquipSlotVal === 'object')
            ? (rawEquipSlotVal.type || rawEquipSlotVal.name || rawEquipSlotVal.item_id || rawEquipSlotVal.id || type)
            : rawEquipSlotVal;

        const fallbackRingKey = isRingSlot && equippedRingInv
            ? (equippedRingInv.type || equippedRingInv.name || equippedRingInv.item_id || equippedRingInv.id || 'ring_emerald')
            : null;

        const displayTarget = isAvatarSlot ? equippedAvatarKey : (equipKeyFromObj || fallbackRingKey);

        let equippedItemData = null;
        if (isAvatarSlot) {
            equippedItemData = equippedAvatarInv || null;
        } else if (displayTarget) {
            const matchedInv = heroInvList.find(inv => {
                if (!inv || !(inv.isEquipped || inv.equipped)) return false;
                if (isRingSlot && isRingItemObj(inv)) return true;
                return (
                    inv.type === displayTarget ||
                    inv.name === displayTarget ||
                    String(inv.item_id ?? inv.id ?? '') === String(displayTarget) ||
                    inv.slotType === type
                );
            });
            if (matchedInv && rawEquipSlotVal && typeof rawEquipSlotVal === 'object') {
                equippedItemData = Object.assign({}, matchedInv, rawEquipSlotVal);
            } else if (matchedInv) {
                equippedItemData = matchedInv;
            } else if (rawEquipSlotVal && typeof rawEquipSlotVal === 'object') {
                equippedItemData = rawEquipSlotVal;
            } else if (isRingSlot && equippedRingInv) {
                equippedItemData = equippedRingInv;
            }
        }

        if (isHover) {
            targetCtx.fillStyle = "rgba(255, 255, 255, 0.15)";
            targetCtx.strokeStyle = "#fbbf24";

            if (isAvatarSlot && displayTarget) {
                const invData = equippedAvatarInv || {};
                hoveredTooltipSlot = {
                    ...invData,
                    type: invData.type || displayTarget,
                    item_id: invData.item_id || invData.itemId || invData.id || displayTarget,
                    name: invData.displayName || invData.display_name || invData.name || invData.label || displayTarget,
                    displayName: invData.displayName || invData.display_name || invData.name || displayTarget,
                    description: invData.description || (typeof itemDescriptions !== 'undefined' && (itemDescriptions[displayTarget] || itemDescriptions[invData.type])) || "アバター",
                    isCircleIcon: true
                };
            } else if (equippedItemData && displayTarget) {
                hoveredTooltipSlot = equippedItemData;
            } else if (!displayTarget) {
                hoveredSlotName = name;
            }
        }

        if (targetCtx.roundRect) {
            targetCtx.beginPath();
            targetCtx.roundRect(x, y, slotSize, slotSize, 5);
            targetCtx.fill();
            targetCtx.stroke();
        } else {
            targetCtx.fillRect(x, y, slotSize, slotSize);
            targetCtx.strokeRect(x, y, slotSize, slotSize);
        }

        if (!displayTarget) {
            targetCtx.fillStyle = "rgba(255, 255, 255, 0.35)";
            targetCtx.font = "10px 'Segoe UI', sans-serif";
            targetCtx.textAlign = "center";
            targetCtx.textBaseline = "middle";
            targetCtx.fillText(label, x + slotSize / 2, y + slotSize / 2);
        } else {
            const imgKey = (equippedItemData && (equippedItemData.type || equippedItemData.imageName)) || displayTarget;
            let img = (typeof itemImages !== 'undefined') ? (itemImages[imgKey] || itemImages[displayTarget]) : null;
            if (!img && typeof sprites !== 'undefined' && sprites.items && (sprites.items[imgKey] || sprites.items[displayTarget])) {
                const spriteEntry = sprites.items[imgKey] || sprites.items[displayTarget];
                img = Array.isArray(spriteEntry) ? spriteEntry[0] : spriteEntry;
            }

            if (img && img.complete && img.naturalWidth > 0) {
                const padding = 4;
                const imgW = slotSize - padding * 2;
                const imgH = slotSize - padding * 2;

                const glowCol = resolveSlotGlowColor(equippedItemData);

                targetCtx.save();

                if (isAvatarSlot) {
                    const cx = x + slotSize / 2;
                    const cy = y + slotSize / 2;
                    const radius = Math.min(imgW, imgH) / 2;

                    targetCtx.beginPath();
                    targetCtx.arc(cx, cy, radius, 0, Math.PI * 2);
                    targetCtx.clip();

                    const natW = img.naturalWidth || imgW;
                    const natH = img.naturalHeight || imgH;
                    const aspect = natW / natH;

                    const cropX = (equippedItemData && equippedItemData.cropX !== undefined) ? equippedItemData.cropX : 0.5;
                    const cropY = (equippedItemData && equippedItemData.cropY !== undefined) ? equippedItemData.cropY : 0.25;
                    const cropScale = (equippedItemData && equippedItemData.cropScale !== undefined) ? equippedItemData.cropScale : 1.2;

                    let baseW = imgW;
                    let baseH = imgH;
                    if (aspect > 1) {
                        baseH = imgH;
                        baseW = imgH * aspect;
                    } else if (aspect < 1) {
                        baseW = imgW;
                        baseH = imgW / aspect;
                    }

                    const drawW = baseW * cropScale;
                    const drawH = baseH * cropScale;

                    const drawX = cx - drawW * cropX;
                    const drawY = cy - drawH * cropY;

                    targetCtx.drawImage(img, drawX, drawY, drawW, drawH);
                } else {
                    if (glowCol) {
                        targetCtx.shadowBlur = 22;
                        targetCtx.shadowColor = glowCol;
                        targetCtx.shadowOffsetX = 0;
                        targetCtx.shadowOffsetY = 0;
                        targetCtx.drawImage(img, x + padding, y + padding, imgW, imgH);

                        targetCtx.shadowBlur = 8;
                        targetCtx.drawImage(img, x + padding, y + padding, imgW, imgH);

                        targetCtx.shadowBlur = 0;
                        targetCtx.drawImage(img, x + padding, y + padding, imgW, imgH);
                    } else {
                        targetCtx.shadowBlur = 3;
                        targetCtx.shadowColor = "rgba(0,0,0,0.4)";
                        targetCtx.drawImage(img, x + padding, y + padding, imgW, imgH);
                    }
                }
                targetCtx.restore();
            }
        }

        hitAreas.push({
            type: 'equipmentSlot',
            slotType: type,
            x: win.x + x,
            y: win.y + y,
            w: slotSize,
            h: slotSize
        });
    });

    targetCtx.restore(); // 一度ウィンドウ内の平行移動を解除

    // 3. #tooltip-layer 側へのツールチップ情報受け渡しと描画
    const tooltipCanvas = (typeof document !== 'undefined') ? document.getElementById('tooltip-layer') : null;
    const tipCtx = tooltipCanvas ? tooltipCanvas.getContext('2d') : (typeof tCtx !== 'undefined' ? tCtx : null);

    if (hoveredTooltipSlot && typeof drawItemTooltip === 'function' && typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
        window.currentHoverSlot = hoveredTooltipSlot;
        window.hoveredItemForTooltip = hoveredTooltipSlot;

        if (tooltipCanvas && tipCtx) {
            const rect = tooltipCanvas.getBoundingClientRect();
            const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
            const targetW = Math.max(1, Math.round((rect.width || (typeof window !== 'undefined' ? window.innerWidth : 800)) * dpr));
            const targetH = Math.max(1, Math.round((rect.height || (typeof window !== 'undefined' ? window.innerHeight : 600)) * dpr));

            if (tooltipCanvas.width !== targetW || tooltipCanvas.height !== targetH) {
                tooltipCanvas.width = targetW;
                tooltipCanvas.height = targetH;
            }

            const scaleX = targetW / (rect.width || targetW);
            const scaleY = targetH / (rect.height || targetH);
            const tipX = (((typeof window.rawMouseX === 'number' ? window.rawMouseX : mouseX) - (rect.left || 0)) * scaleX);
            const tipY = (((typeof window.rawMouseY === 'number' ? window.rawMouseY : mouseY) - (rect.top || 0)) * scaleY);

            tipCtx.save();
            tipCtx.setTransform(1, 0, 0, 1, 0, 0);
            tipCtx.clearRect(0, 0, tooltipCanvas.width, tooltipCanvas.height);
			// 停止(2026-12-16)
            //drawItemTooltip(tipCtx, hoveredTooltipSlot, tipX, tipY, (typeof hero !== 'undefined' ? hero : null));
            tipCtx.restore();
        }
    } else {
        if (window.currentHoverSlot && window.currentHoverSlot._fromEquipWindow) {
            window.currentHoverSlot = null;
        }
        if (window.hoveredItemForTooltip && window.hoveredItemForTooltip._fromEquipWindow) {
            window.hoveredItemForTooltip = null;
        }
        if (tooltipCanvas && tipCtx) {
            tipCtx.save();
            tipCtx.setTransform(1, 0, 0, 1, 0, 0);
            tipCtx.clearRect(0, 0, tooltipCanvas.width, tooltipCanvas.height);
            tipCtx.restore();
        }

        if (hoveredSlotName && typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
            targetCtx.save();
            targetCtx.font = "11px 'Segoe UI', sans-serif";
            const textMetrics = targetCtx.measureText(hoveredSlotName);
            const boxW = textMetrics.width + 12;
            const boxH = 20;

            const boxX = mouseX + 12;
            const boxY = mouseY + 12;

            targetCtx.fillStyle = "rgba(12, 17, 28, 0.92)";
            targetCtx.strokeStyle = "rgba(255, 255, 255, 0.25)";
            targetCtx.lineWidth = 1;

            if (targetCtx.roundRect) {
                targetCtx.beginPath();
                targetCtx.roundRect(boxX, boxY, boxW, boxH, 4);
                targetCtx.fill();
                targetCtx.stroke();
            } else {
                targetCtx.fillRect(boxX, boxY, boxW, boxH);
                targetCtx.strokeRect(boxX, boxY, boxW, boxH);
            }

            targetCtx.fillStyle = "#f8fafc";
            targetCtx.textAlign = "center";
            targetCtx.textBaseline = "middle";
            targetCtx.fillText(hoveredSlotName, boxX + boxW / 2, boxY + boxH / 2);
            targetCtx.restore();
        }
    }

    if (hoveredTooltipSlot) {
        hoveredTooltipSlot._fromEquipWindow = true;
    }

    win.slotHitAreas = hitAreas;
}

/*
function drawInventoryWindow() {
    const win = gameWindows.inventory;
    if (!win.isOpen) return;
    // Inventoryは既存の drawNewInventoryWindow() 等があればそちらを呼び出してください
    drawSimpleWindow("🎒 Inventory", win.x, win.y, win.w, win.h);
}
*/

function drawSkillWindow() {
    const win = gameWindows.skill;
    if (!win.isOpen) return;
    drawSimpleWindow("📜 Skill", win.x, win.y, win.w, win.h);
}

function drawAvatarWindow() {
    const win = gameWindows.avatar;
    if (!win.isOpen) return;
    drawSimpleWindow("👕 Avatar", win.x, win.y, win.w, win.h);
}

function drawUpgradeWindow() {
    const win = gameWindows.upgrade;
    if (!win.isOpen) return;
    drawSimpleWindow("💎 Upgrade", win.x, win.y, win.w, win.h);
}

// --- 🗺️ 冒険・ナビゲーション系 ---
function drawQuestWindow() {
    const win = gameWindows.quest;
    if (!win.isOpen) return;
    drawSimpleWindow("❓ Quest", win.x, win.y, win.w, win.h);
}

// マップボタンの当たり判定やクリック処理用（必要に応じて別ファイルやイベントで参照してください）
let worldMapButtons = [];

function drawWorldMapWindow() {
    const win = gameWindows.worldmap;
    if (!win.isOpen) return;

    // 1. ウィンドウ本体の描画
    drawSimpleWindow("🗺️ World Map - エリア選択", win.x, win.y, win.w, win.h);

    // 2. 12マップ分のグリッド設定 (4列 × 3行)
    const cols = 4;
    const rows = 3;
    const startX = win.x + 35;
    const startY = win.y + 65;
    const btnWidth = 140;
    const btnHeight = 92;
    const gapX = 18;
    const gapY = 16;

    // クリック判定用に配列をリセット
    worldMapButtons = [];

    // マウス座標（グローバル変数 mouseX, mouseY がある前提。無い場合は適宜修正してください）
    const mx = typeof mouseX !== 'undefined' ? mouseX : -1;
    const my = typeof mouseY !== 'undefined' ? mouseY : -1;

    ctx.save();
    for (let i = 0; i < 12; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const bx = startX + col * (btnWidth + gapX);
        const by = startY + row * (btnHeight + gapY);

        // ホバー判定
        const isHovered = mx >= bx && mx <= bx + btnWidth && my >= by && my <= by + btnHeight;

        // ボタン情報を保持（クリック時のマップ移動などに使えます）
        worldMapButtons.push({ mapId: i + 1, x: bx, y: by, w: btnWidth, h: btnHeight });

        // 🌟 マップカードの背景グラデーション
        const grad = ctx.createLinearGradient(bx, by, bx, by + btnHeight);
        if (isHovered) {
            grad.addColorStop(0, 'rgba(51, 65, 85, 0.95)');
            grad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
            ctx.strokeStyle = '#38bdf8'; // ホバー時はシアンに光る
            ctx.lineWidth = 2;
            ctx.shadowColor = 'rgba(56, 189, 248, 0.5)';
            ctx.shadowBlur = 10;
        } else {
            grad.addColorStop(0, 'rgba(30, 41, 59, 0.85)');
            grad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
            ctx.strokeStyle = 'rgba(96, 165, 250, 0.3)';
            ctx.lineWidth = 1;
            ctx.shadowBlur = 0;
        }

        // カード本体の描画（角丸）
        ctx.fillStyle = grad;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(bx, by, btnWidth, btnHeight, 8);
        } else {
            ctx.rect(bx, by, btnWidth, btnHeight); // roundRect非対応ブラウザ用フォールバック
        }
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0; // 影をリセット

        // マップ名テキスト
        ctx.fillStyle = isHovered ? '#ffffff' : '#93c5fd';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`マップ ${i + 1}`, bx + btnWidth / 2, by + btnHeight / 2 - 8);

        // サブテキスト（難易度やステータス感の演出用）
        ctx.fillStyle = '#64748b';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Area 0${i + 1}`, bx + btnWidth / 2, by + btnHeight / 2 + 16);
    }
    ctx.restore();
}

function drawMiniMapWindow(hero) {
    const win = gameWindows?.minimap;
    if (!win || !win.isOpen) return;

    // 基本ウィンドウ枠（タイトルバー込み）
    if (typeof drawSimpleWindow === 'function') {
        drawSimpleWindow("📍 Mini Map", win.x, win.y, win.w, win.h);
    } else {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(win.x, win.y, win.w, win.h);
    }

    const headerHeight = 26;
    const padding = 8;
    const mapArea = {
        x: win.x + padding,
        y: win.y + headerHeight + padding,
        w: Math.max(40, win.w - padding * 2),
        h: Math.max(40, win.h - headerHeight - padding * 2)
    };

    ctx.save();
    
    // 領域外への描画はみ出しを防止
    ctx.beginPath();
    ctx.rect(mapArea.x, mapArea.y, mapArea.w, mapArea.h);
    ctx.clip();

    // 暗いRPG風ミニマップ背景
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(mapArea.x, mapArea.y, mapArea.w, mapArea.h);

    // マップデータ安全取得 ＋ 空データならデフォルトフォールバック
    let currentMap = (typeof MAP_DATA !== 'undefined' && MAP_DATA) ? MAP_DATA : null;
    if (!currentMap || !Array.isArray(currentMap.platforms) || currentMap.platforms.length === 0) {
        currentMap = {
            platforms: [
                { x: 50,  y: 450, w: 180, h: 20 },
                { x: 300, y: 300, w: 200, h: 20 }, 
                { x: 550, y: 150, w: 200, h: 20 } 
            ],
            ladders: [{ x: 580, y1: 130, y2: 565 }]
        };
    }

    // 実際の要素からワールドの端を動적算出
    let maxW = 800;
    let maxH = 600;
    if (Array.isArray(currentMap.platforms)) {
        for (const p of currentMap.platforms) {
            maxW = Math.max(maxW, (p.x || 0) + (p.w || 0) + 40);
            maxH = Math.max(maxH, (p.y || 0) + (p.h || 0) + 40);
        }
    }
    if (Array.isArray(currentMap.ladders)) {
        for (const l of currentMap.ladders) {
            maxW = Math.max(maxW, (l.x || 0) + 40);
            maxH = Math.max(maxH, Math.max(l.y1 || 0, l.y2 || 0) + 40);
        }
    }
    const groundYSetting = SETTINGS?.SYSTEM?.GROUND_Y || 565;
    maxH = Math.max(maxH, groundYSetting + 50);

    const WORLD_W = currentMap.width || maxW;
    const WORLD_H = currentMap.height || maxH;

    const scaleX = mapArea.w / WORLD_W;
    const scaleY = mapArea.h / WORLD_H;

    // 地面
    const gx = mapArea.x;
    const gy = mapArea.y + groundYSetting * scaleY;
    const gw = mapArea.w;
    const gh = Math.max(4, (WORLD_H - groundYSetting + 40) * scaleY);

    ctx.fillStyle = '#334155';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(gx, gy, gw, Math.max(2, gh * 0.18));

    // はしご
    if (Array.isArray(currentMap.ladders)) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = Math.max(1.5, 2 * scaleX);
        for (const l of currentMap.ladders) {
            const lx = mapArea.x + (l.x || 0) * scaleX;
            const ly1 = mapArea.y + (l.y1 || 0) * scaleY;
            const ly2 = mapArea.y + (l.y2 || 0) * scaleY;
            ctx.beginPath();
            ctx.moveTo(lx, ly1);
            ctx.lineTo(lx, ly2);
            ctx.stroke();
        }
    }

    // 足場
    if (Array.isArray(currentMap.platforms)) {
        ctx.fillStyle = '#cbd5e1';
        for (const p of currentMap.platforms) {
            const px = mapArea.x + (p.x || 0) * scaleX;
            const py = mapArea.y + (p.y || 0) * scaleY;
            const pw = Math.max(3, (p.w || 50) * scaleX);
            const ph = Math.max(3, (p.h || 10) * scaleY);
            ctx.fillRect(px, py, pw, ph);
        }
    }

    // 🌟 ネスト構造対応のプレイヤー検出 & 手動オフセット調整
    const rawHero = hero 
        || (typeof player !== 'undefined' ? player : null)
        || (typeof localPlayer !== 'undefined' ? localPlayer : null)
        || (typeof myPlayer !== 'undefined' ? myPlayer : null)
        || (typeof window !== 'undefined' ? (window.player || window.hero || window.localPlayer) : null);

    const hxVal = rawHero ? (rawHero.x ?? rawHero.pos?.x ?? rawHero.position?.x) : undefined;
    const hyVal = rawHero ? (rawHero.y ?? rawHero.pos?.y ?? rawHero.position?.y) : undefined;

    if (rawHero && typeof hxVal === 'number' && typeof hyVal === 'number') {
        // 🔧 【手動調整用】足場にぴったり乗せるためのピクセル補正
        const manualOffsetX = 0;
        const manualOffsetY = 25; // 浮きが気になる場合はここを調整（プラスで下へ、マイナスで上へ：例: 15〜25など）

        const targetX = hxVal + manualOffsetX;
        const targetY = hyVal + manualOffsetY;

        const hx = mapArea.x + targetX * scaleX;
        const hy = mapArea.y + targetY * scaleY;

        ctx.fillStyle = '#f43f5e'; // ピンクドット
        ctx.beginPath();
        ctx.arc(hx, hy, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    ctx.restore();

    // ミニマップ内周りのボーダー
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mapArea.x, mapArea.y, mapArea.w, mapArea.h);
    ctx.restore();
}

function drawJournalWindow() {
    const win = gameWindows.journal;
    if (!win.isOpen) return;
    drawSimpleWindow("📖 Journal", win.x, win.y, win.w, win.h);
}

// モンスターごとの「黒枠付き画像」を保存しておく倉庫
const monsterOutlineCache = {};

// ============================================================
// 🎨 事前計算用キャッシュ（初期化時に一度だけ作る、または使い回す）
// ============================================================
const slotCacheCanvas = document.createElement('canvas');
slotCacheCanvas.width = 42;
slotCacheCanvas.height = 42;
const cacheCtx = slotCacheCanvas.getContext('2d');

// 角丸付き斜めカットパスの共通ヘルパー
const makeRoundedBevelPath = (c, x, y, w, h, cut, r) => {
    c.beginPath();
    c.moveTo(x, y + cut);
    c.lineTo(x + cut, y);
    c.lineTo(x + w - r, y);
    c.arcTo(x + w, y, x + w, y + r, r);
    c.lineTo(x + w, y + h - r);
    c.arcTo(x + w, y + h, x + w - r, y + h, r);
    c.lineTo(x + r, y + h);
    c.arcTo(x, y + h, x, y + h - r, r);
    c.closePath();
};

// ============================================================
// :::DRAW_BOOK_WINDOW::: 📕 モンスター図鑑（キー完全同期・クリック掴み対応版）
// ============================================================
const _staticMonsterKeys = Array.from({ length: 102 }, (_, i) => `monster${i + 1}`);

// マウススクロール操作用の状態管理変数
if (typeof isDraggingBookScroll === 'undefined') {
    var isDraggingBookScroll = false;
    var bookScrollDragStartY = 0;
    var bookScrollStartScrollY = 0;
}

// 取得済みカード「クリック掴み」用の状態管理変数
if (typeof grabbedBookCard === 'undefined') {
    var grabbedBookCard = null; // { monsterKey, rank, count, displayName, cardW, cardH, theme }
}
if (typeof _bookCardHitBoxes === 'undefined') {
    var _bookCardHitBoxes = [];
}
if (typeof _bookPointer === 'undefined') {
    var _bookPointer = { x: 0, y: 0, hasPointer: false };
}

const _bookCardPath = (c, x, y, w, h, cut, r) => {
    c.beginPath();
    c.moveTo(x, y + cut);
    c.lineTo(x + cut, y);
    c.lineTo(x + w - r, y);
    if (r > 0) c.arcTo(x + w, y, x + w, y + r, r);
    else c.lineTo(x + w, y);
    c.lineTo(x + w, y + h - r);
    if (r > 0) c.arcTo(x + w, y + h, x + w - r, y + h, r);
    else c.lineTo(x + w, y + h);
    c.lineTo(x + r, y + h);
    if (r > 0) c.arcTo(x, y + h, x, y + h - r, r);
    else c.lineTo(x, y + h);
    c.closePath();
};

// デバッグ用：コンソールで window._bookCursorDbg = true にすると毎フレームの判定を出せます
    if (typeof window._bookCursorDbg === 'undefined') {
        window._bookCursorDbg = false;
    }

    // 取得済みカードの上にカーソルが乗っているか判定するヘルパー
    const _isHoveringBookCard = (mouseX, mouseY) => {
        if (typeof gameWindows === 'undefined' || !gameWindows.book || !gameWindows.book.isOpen) {
            return false;
        }
        if (typeof _bookCardHitBoxes === 'undefined' || !Array.isArray(_bookCardHitBoxes)) {
            return false;
        }
        for (let i = _bookCardHitBoxes.length - 1; i >= 0; i--) {
            const box = _bookCardHitBoxes[i];
            if (mouseX >= box.x && mouseX <= box.x + box.w && mouseY >= box.y && mouseY <= box.y + box.h) {
                return true;
            }
        }
        return false;
    };
	
if (typeof window._bookLastHoveringCard === 'undefined') {
        window._bookLastHoveringCard = false;
    }

    // 掴み状態・オンマウス状態に応じてカーソルを一貫管理するヘルパー
    const _syncBookGrabCursor = (canvasEl, isHoveringCard = false) => {
        const isBookOpen = (typeof gameWindows !== 'undefined' && gameWindows.book && gameWindows.book.isOpen);
        const activeHover = isBookOpen ? Boolean(isHoveringCard) : false;
        window._bookLastHoveringCard = activeHover;

        const targetCanvas = canvasEl || ((typeof canvas !== 'undefined' && canvas)
            ? canvas
            : (document.getElementById('stage') || document.querySelector('canvas')));

        let desiredCursor = '';
        if (typeof grabbedBookCard !== 'undefined' && grabbedBookCard && isBookOpen) {
            desiredCursor = 'grabbing';
        } else if (activeHover) {
            desiredCursor = 'grab';
        }

        const isTenSlotGrabbing = (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1) ||
            Boolean(window._tenSlotCursorMode === 'grabbing');
        const isTenSlotGrab = Boolean(window._tenSlotCursorMode === 'grab');

        if (desiredCursor) {
            if (targetCanvas && targetCanvas.style.cursor !== desiredCursor) {
                targetCanvas.style.cursor = desiredCursor;
            }
            if (document.body && document.body.style.cursor !== desiredCursor) {
                document.body.style.cursor = desiredCursor;
            }
        } else {
            // 10スロット側で "grab" / "grabbing" を設定中のときは空文字で消さない
            if (!isTenSlotGrabbing && !isTenSlotGrab) {
                if (targetCanvas && (targetCanvas.style.cursor === 'grabbing' || targetCanvas.style.cursor === 'grab')) {
                    targetCanvas.style.cursor = '';
                }
            }
            if (document.body && (document.body.style.cursor === 'grabbing' || document.body.style.cursor === 'grab')) {
                document.body.style.cursor = '';
            }
        }
    };

// ==========================================
// カードBOOKキャッシュ用変数（ファイル上部の適切な位置に置いてください）
// ==========================================
let _bookContentCacheCanvas = null;
let _bookCacheLastDataHash = "";

function drawBookWindow() {

    //console.log("📖 カードBOOK描画中...");
    
    const win = gameWindows.book;
    if (!win.isOpen) return;

    if (typeof playerCardCollection === 'undefined') {
        return;
    }

    // 毎フレームの取得済みカード当たり判定をリセット
    _bookCardHitBoxes = [];

    // 1. ベースウィンドウ
    drawHeavyBookWindow("📕 Monster Collection Book", win.x, win.y, win.w, win.h);

    ctx.save();
	
	// 1.1 ヘッダー右上の閉じるボタン（×）描画
    const bookHeaderH = 40;
    const closeBtnSize = 20;
    const closeBtnX = win.x + win.w - closeBtnSize - 10;
    const closeBtnY = win.y + Math.round((bookHeaderH - closeBtnSize) / 2);

    ctx.save();
    ctx.fillStyle = "rgba(35, 24, 16, 0.92)";
    ctx.strokeStyle = "rgba(212, 181, 114, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(closeBtnX, closeBtnY, closeBtnSize, closeBtnSize, 4);
    } else {
        ctx.rect(closeBtnX, closeBtnY, closeBtnSize, closeBtnSize);
    }
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    const pad = 5;
    ctx.beginPath();
    ctx.moveTo(closeBtnX + pad, closeBtnY + pad);
    ctx.lineTo(closeBtnX + closeBtnSize - pad, closeBtnY + closeBtnSize - pad);
    ctx.moveTo(closeBtnX + closeBtnSize - pad, closeBtnY + pad);
    ctx.lineTo(closeBtnX + pad, closeBtnY + closeBtnSize - pad);
    ctx.stroke();
    ctx.restore();

    // 2. レイアウト計算 ＆ スクロールバー領域の確保
    const paddingX = 12;
    const headerH = 40;  
    const footerH = 30;  
    const scrollbarW = 12; 
    
    const contentX = win.x + paddingX;
    const contentY = win.y + headerH;
    const contentW = win.w - (paddingX * 2) - scrollbarW - 6; 
    const contentH = win.h - headerH - footerH - 6;

    // クリッピング領域（本文のみ）
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(contentX, contentY, contentW, contentH, 4);
    } else {
        ctx.rect(contentX, contentY, contentW, contentH);
    }
    ctx.clip(); 

    const startX = 4;  
    const startY = 10;
    
    const baseItemSize = typeof drawSize !== 'undefined' ? drawSize : 40; 
    
    const slotsPerRow = 6;  
    const hGap = 4;         
    const vGapRow = 12;     
    
    const cardW = baseItemSize * 0.88; 
    const cardH = baseItemSize * 1.15;
    
    const blockPadTop = 26; 
    const blockPadBottom = 14; 
    
    const innerCardBlockWidth = (slotsPerRow * baseItemSize) + (slotsPerRow - 1) * hGap;
    const availableWidth = contentW - 8; 
    const monsterBlockWidth = availableWidth; 
    const monsterBlockHeight = cardH + blockPadTop + blockPadBottom; 
    const blockPadX = (monsterBlockWidth - innerCardBlockWidth) / 2;

    // メインキャンバスのドット絵補間を無効化
    ctx.imageSmoothingEnabled = false;

    const cutSize = 5;      
    const outerRadius = 2;  

    // No.1〜No.102の固定スロット配列
    const TOTAL_BOOK_SLOTS = 102;
    
    if (typeof _cachedBookMonsterKeys === 'undefined' || !_cachedBookMonsterKeys) {
        const slots = new Array(TOTAL_BOOK_SLOTS);
        for (let i = 0; i < TOTAL_BOOK_SLOTS; i++) {
            slots[i] = `empty_slot_${i + 1}`;
        }

        Object.keys(playerCardCollection).forEach(key => {
            const match = key.match(/(\d+)/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (num >= 1 && num <= TOTAL_BOOK_SLOTS) {
                    slots[num - 1] = key; 
                }
            }
        });
        _cachedBookMonsterKeys = slots;
    }
    const monsterKeys = _cachedBookMonsterKeys;

    if (typeof win.scrollY === 'undefined') win.scrollY = 0;

    const blockTotalHeight = monsterBlockHeight + vGapRow;
    const totalContentHeight = monsterKeys.length * blockTotalHeight + 20;
    const maxScrollY = Math.max(0, Math.ceil((totalContentHeight - contentH) / blockTotalHeight));
    
    // スクロール位置のクランプ
    win.scrollY = Math.max(0, Math.min(win.scrollY, maxScrollY));

    // 所持数の集計
    let ownedMonsterCount = 0;
    monsterKeys.forEach(monsterKey => {
        if (!monsterKey.startsWith('empty_slot_')) {
            const ranks = playerCardCollection[monsterKey];
            if (ranks) {
                const hasAnyCard = Object.values(ranks).some(r => r && r.unlocked);
                if (hasAnyCard) {
                    ownedMonsterCount++;
                }
            }
        }
    });

    // ==========================================
    // 3. 安全なハッシュ生成によるキャッシュ判定（JSON.stringify不使用）
    // ==========================================
    let currentDataHash = "";
    monsterKeys.forEach(monsterKey => {
        if (!monsterKey.startsWith('empty_slot_') && playerCardCollection[monsterKey]) {
            const ranks = playerCardCollection[monsterKey];
            for (let r = 1; r <= 6; r++) {
                if (ranks[r]) {
                    currentDataHash += `${r}:${ranks[r].unlocked ? 1 : 0}:${ranks[r].count || 0}|`;
                }
            }
        }
    });

    if (!_bookContentCacheCanvas || _bookCacheLastDataHash !== currentDataHash) {
        _bookCacheLastDataHash = currentDataHash;
        
        if (!_bookContentCacheCanvas) {
            _bookContentCacheCanvas = document.createElement('canvas');
        }
        _bookContentCacheCanvas.width = contentW;
        _bookContentCacheCanvas.height = totalContentHeight;
        const c = _bookContentCacheCanvas.getContext('2d');
        
        // キャッシュ側の基本設定
        c.imageSmoothingEnabled = false;
        if (typeof c.webkitImageSmoothingEnabled !== 'undefined') c.webkitImageSmoothingEnabled = false;
        if (typeof c.mozImageSmoothingEnabled !== 'undefined') c.mozImageSmoothingEnabled = false;
        if (typeof c.msImageSmoothingEnabled !== 'undefined') c.msImageSmoothingEnabled = false;

        // 全モンスターブロックをキャッシュに描き込む
        monsterKeys.forEach((monsterKey, globalIndex) => {
            const blockX = startX; 
            const blockY = startY + (globalIndex * blockTotalHeight);
            const isEmptyBlock = monsterKey.startsWith('empty_slot_');
            const slotNumber = globalIndex + 1;

            // モンスターブロック下敷き
            c.fillStyle = isEmptyBlock ? "rgba(15, 12, 10, 0.6)" : "rgba(22, 16, 11, 0.92)";
            c.strokeStyle = isEmptyBlock ? "rgba(100, 90, 80, 0.15)" : "rgba(190, 150, 100, 0.25)";
            c.lineWidth = 1;
            c.beginPath();
            if (typeof c.roundRect === 'function') {
                c.roundRect(blockX, blockY, monsterBlockWidth, monsterBlockHeight, 6);
            } else {
                c.rect(blockX, blockY, monsterBlockWidth, monsterBlockHeight);
            }
            c.fill();
            c.stroke();

            // モンスター名
            c.fillStyle = isEmptyBlock ? "#6b7280" : "#fde047"; 
            c.font = "bold 11px sans-serif";
            c.textAlign = "center";
            
            let displayName = `No. ${slotNumber}`;
            if (!isEmptyBlock) {
                if (typeof SERVER_ITEM_NAMES !== 'undefined' && SERVER_ITEM_NAMES[monsterKey]) {
                     displayName = SERVER_ITEM_NAMES[monsterKey].replace('カード', '').trim();
                } else if (typeof getMonsterDisplayName === 'function') {
                     displayName = getMonsterDisplayName(monsterKey);
                } else {
                     displayName = monsterKey; 
                }
            } else {
                displayName = `--- ??? [${slotNumber}] ---`;
            }
            
            c.fillText(displayName, blockX + monsterBlockWidth / 2, blockY + 16);

            // 6つのランクスロットを描画
            const rankList = [1, 2, 3, 4, 5, 6];
            const firstSlotX = blockX + blockPadX;
            const slotsStartY = blockY + blockPadTop; 

            rankList.forEach((rank, rankIndex) => {
                const slotX = firstSlotX + rankIndex * (baseItemSize + hGap);
                const slotY = slotsStartY;

                const cardDrawX = slotX + (baseItemSize - cardW) / 2;
                const cardDrawY = slotY + (baseItemSize - cardH) / 2;

                const ranks = !isEmptyBlock ? playerCardCollection[monsterKey] : null;
                const rankCard = ranks ? ranks[rank] : null; 
                const isUnlocked = rankCard && rankCard.unlocked;

                if (isUnlocked) {
                    let theme = {
                        glowColor: "#f59e0b", lightBorder: "#fef08a",
                        gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207",
                        innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9",
                        isDiamond: false,
                        isRainbow: false
                    };

                    if (rank === 1) {
                        theme = { glowColor: "#b45309", lightBorder: "#fed7aa", gradTop: "#fb923c", gradMid: "#c2410c", gradBottom: "#7c2d12", innerTop: "#ffedd5", innerMid: "#fed7aa", innerBottom: "#c2410c", isDiamond: false, isRainbow: false };
                    } else if (rank === 2) {
                        theme = { 
                            glowColor: "#94a3b8", 
                            lightBorder: "#e2e8f0", 
                            gradTop: "#cbd5e1", 
                            gradMid: "#64748b", 
                            gradBottom: "#334155", 
                            innerTop: "#f1f5f9", 
                            innerMid: "#cbd5e1", 
                            innerBottom: "#64748b", 
                            isDiamond: false, 
                            isRainbow: false 
                        };
                    } else if (rank === 3) {
                        theme = { glowColor: "#f59e0b", lightBorder: "#fef08a", gradTop: "#fde047", gradMid: "#eab308", gradBottom: "#a16207", innerTop: "#fef3c7", innerMid: "#fde68a", innerBottom: "#d1c4a9", isDiamond: false, isRainbow: false };
                    } else if (rank === 4) {
                        theme = { 
                            glowColor: "#e2e8f0", 
                            lightBorder: "#ffffff", 
                            gradTop: "#ffffff",
                            gradMid: "#cbd5e1",
                            gradBottom: "#64748b",
                            innerTop: "#ffffff",  
                            innerMid: "#e2e8f0",  
                            innerBottom: "#cbd5e1",
                            isDiamond: false, 
                            isPlatinum: true, 
                            isRainbow: false 
                        };
                    } else if (rank === 5) {
                        theme = { 
                            glowColor: "#6ee7b7",
                            lightBorder: "#ffffff",
                            gradTop: "#7dd3fc",
                            gradMid: "#0d9488",
                            gradBottom: "#042f2e",
                            innerTop: "#ffffff",
                            innerMid: "#2dd4bf",
                            innerBottom: "#0f766e",
                            isDiamond: true,  
                            isRainbow: false 
                        };
                    } else if (rank === 6) {
                        theme = { 
                            glowColor: "#ffeedd",
                            lightBorder: "#ffffff",
                            gradTop: "#ffffff",
                            gradMid: "#ff77ff",
                            gradBottom: "#220044",
                            innerTop: "#ffffff",
                            innerMid: "#00ffff",
                            innerBottom: "#ffdd00",
                            isDiamond: false,  
                            isRainbow: true
                        };
                    }

                    c.strokeStyle = theme.glowColor;
                    c.lineWidth = 3.5;
                    c.globalAlpha = 0.35;
                    _bookCardPath(c, cardDrawX - 1, cardDrawY - 1, cardW + 2, cardH + 2, cutSize + 1, outerRadius + 1);
                    c.stroke();

                    c.lineWidth = 2;
                    c.globalAlpha = 0.6;
                    _bookCardPath(c, cardDrawX - 0.5, cardDrawY - 0.5, cardW + 1, cardH + 1, cutSize, outerRadius);
                    c.stroke();
                    
                    c.globalAlpha = 1.0;

                    const frameGrad = c.createLinearGradient(cardDrawX, cardDrawY, cardDrawX, cardDrawY + cardH);
                    if (theme.isRainbow) {
                        frameGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
                        frameGrad.addColorStop(0.16, "rgba(255, 200, 90,  1.0)");
                        frameGrad.addColorStop(0.33, "rgba(255, 255, 120, 1.0)");
                        frameGrad.addColorStop(0.50, "rgba(90,  255, 150, 1.0)");
                        frameGrad.addColorStop(0.66, "rgba(90,  230, 255, 1.0)");
                        frameGrad.addColorStop(0.83, "rgba(200, 120, 255, 1.0)");
                        frameGrad.addColorStop(1.00, "rgba(255, 120, 210, 1.0)");
                    } else if (theme.isDiamond) {
                        frameGrad.addColorStop(0.00, "#7dd3fc");
                        frameGrad.addColorStop(0.50, "#0284c7");
                        frameGrad.addColorStop(1.00, "#0369a1");
                    } else {
                        frameGrad.addColorStop(0, theme.gradTop); 
                        frameGrad.addColorStop(0.5, theme.gradMid); 
                        frameGrad.addColorStop(1, theme.gradBottom); 
                    }
                    c.fillStyle = frameGrad;
                    _bookCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
                    c.fill();

                    c.strokeStyle = theme.lightBorder;
                    c.lineWidth = 1;
                    _bookCardPath(c, cardDrawX, cardDrawY, cardW, cardH, cutSize, outerRadius);
                    c.stroke();

                    const innerMargin = 1.5; 
                    const innerX = cardDrawX + innerMargin;
                    const innerY = cardDrawY + innerMargin;
                    const innerW = cardW - innerMargin * 2;
                    const innerH = cardH - innerMargin * 2;
                    const innerCut = Math.max(0, cutSize - innerMargin);
                    const innerRadius = Math.max(0, outerRadius - innerMargin);

                    const innerGrad = c.createLinearGradient(innerX + innerW, innerY, innerX, innerY + innerH);
                    if (theme.isRainbow) {
                        frameGrad.addColorStop(0.00, "rgba(255, 120, 120, 1.0)");
                        frameGrad.addColorStop(0.16, "rgba(255, 200, 90,  1.0)");
                        frameGrad.addColorStop(0.33, "rgba(255, 255, 120, 1.0)");
                        frameGrad.addColorStop(0.50, "rgba(90,  255, 150, 1.0)");
                        frameGrad.addColorStop(0.66, "rgba(90,  230, 255, 1.0)");
                        frameGrad.addColorStop(0.83, "rgba(200, 120, 255, 1.0)");
                        frameGrad.addColorStop(1.00, "rgba(255, 120, 210, 1.0)");
                    } else if (theme.isDiamond) {
                        innerGrad.addColorStop(0.00, "#e0f2fe");
                        innerGrad.addColorStop(0.25, "#bae6fd");
                        innerGrad.addColorStop(0.50, "#38bdf8");
                        innerGrad.addColorStop(0.75, "#0284c7");
                        innerGrad.addColorStop(1.00, "#0369a1");
                    } else {
                        innerGrad.addColorStop(0, theme.innerTop); 
                        innerGrad.addColorStop(0.5, theme.innerMid); 
                        innerGrad.addColorStop(1, theme.innerBottom);     
                    }
                    c.fillStyle = innerGrad;
                    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                    c.fill();

                    const spriteName = monsterKey; 
                    if (typeof sprites !== 'undefined' && sprites.items && sprites.items[spriteName]) {
                        const img = sprites.items[spriteName];
                        if (img && img.complete && img.naturalWidth > 0) {
                            c.save();
                            _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                            c.clip(); 
                            
                            const centerX = Math.round(innerX + innerW / 2);
                            const centerY = Math.round(innerY + innerH / 2);
                            c.translate(centerX, centerY);
                            c.scale(-1, 1);
                            
                            const imgWidth = img.naturalWidth || img.width;
                            const imgHeight = img.naturalHeight || img.height;
                            const imgAspect = imgWidth / imgHeight;
                            
                            let drawImgW, drawImgH;
                            const baseSize = Math.min(innerW, innerH);
                            if (imgAspect > 1) {
                                drawImgW = Math.round(baseSize * 1.35);
                                drawImgH = Math.round(drawImgW / imgAspect);
                            } else if (imgAspect < 1) {
                                drawImgH = Math.round(baseSize * 1.40);
                                drawImgW = Math.round(drawImgH * imgAspect);
                            } else {
                                drawImgW = Math.round(baseSize * 1.35);
                                drawImgH = Math.round(baseSize * 1.35);
                            }

                            if (!img._crispCacheCanvas) {
                                img._crispCacheCanvas = document.createElement('canvas');
                                img._crispCacheCanvas.width = drawImgW;
                                img._crispCacheCanvas.height = drawImgH;
                                
                                const rc = img._crispCacheCanvas.getContext('2d');
                                rc.imageSmoothingEnabled = true;
                                rc.imageSmoothingQuality = 'high';
                                if (typeof rc.webkitImageSmoothingEnabled !== 'undefined') rc.webkitImageSmoothingEnabled = true;
                                if (typeof rc.mozImageSmoothingEnabled !== 'undefined') rc.mozImageSmoothingEnabled = true;
                                
                                rc.drawImage(img, 0, 0, imgWidth, imgHeight, 0, 0, drawImgW, drawImgH);
                            }

                            c.drawImage(
                                img._crispCacheCanvas, 
                                -Math.round(drawImgW / 2), 
                                -Math.round(drawImgH / 2), 
                                drawImgW, 
                                drawImgH
                            );
                            
                            c.restore();
                        }
                    }

                    if (theme.isDiamond) {
                        c.save();
                        _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                        c.clip();

                        const shineGrad = c.createLinearGradient(innerX + innerW * 0.9, innerY + innerH * 0.1, innerX + innerW * 0.1, innerY + innerH * 0.9);
                        shineGrad.addColorStop(0.00, "rgba(255, 255, 255, 0.0)");
                        shineGrad.addColorStop(0.25, "rgba(255, 255, 255, 0.02)");
                        shineGrad.addColorStop(0.40, "rgba(255, 255, 255, 0.30)");
                        shineGrad.addColorStop(0.50, "rgba(255, 255, 255, 0.60)");
                        shineGrad.addColorStop(0.60, "rgba(255, 255, 255, 0.30)");
                        shineGrad.addColorStop(0.75, "rgba(255, 255, 255, 0.02)");
                        shineGrad.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");

                        c.fillStyle = shineGrad;
                        c.fillRect(innerX, innerY, innerW, innerH);
                        c.restore();
                    }
					
                    if (theme.isRainbow) {
                        c.save();
                        c.shadowColor = "rgba(255, 255, 255, 0.7)";
                        c.shadowBlur = 18;
                        c.shadowOffsetX = 0;
                        c.shadowOffsetY = 0;

                        _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                        c.strokeStyle = "rgba(255, 255, 255, 0.45)";
                        c.lineWidth = 1.0;
                        c.stroke();
                        c.restore();
                    }
					
                    if (theme.isPlatinum) {
                        c.save();
                        _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
                        c.clip();

                        const platShine = c.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
                        platShine.addColorStop(0.00, "rgba(255, 255, 255, 0.35)");
                        platShine.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
                        platShine.addColorStop(0.55, "rgba(255, 255, 255, 0.10)");
                        platShine.addColorStop(1.00, "rgba(255, 255, 255, 0.0)");

                        c.fillStyle = platShine;
                        c.fillRect(innerX, innerY, innerW, innerH);
                        c.restore();
                    }

                    // ==========================================
                    // ★ 完全ドット直描きによるクッキリ個数表示
                    // ==========================================
                    if (rankCard.count > 0) {
                        const countStr = `x${rankCard.count}`;
                        
                        const charW = 4; 
                        const charH = 5; 
                        const charGap = 1; 
                        const totalTextW = countStr.length * charW + (countStr.length - 1) * charGap;
                        
                        const labelW = totalTextW + 6;
                        const labelH = 11; 
                        const labelX = cardDrawX + cardW - labelW - 2;
                        const labelY = cardDrawY + cardH - labelH - 2;

                        c.fillStyle = "rgba(5, 3, 2, 0.95)";
                        c.strokeStyle = theme.glowColor;
                        c.lineWidth = 1;

                        c.beginPath();
                        if (typeof c.roundRect === 'function') {
                            c.roundRect(labelX, labelY, labelW, labelH, 2);
                        } else {
                            c.rect(labelX, labelY, labelW, labelH);
                        }
                        c.fill();
                        c.stroke();

                        const fontMap = {
                            'x': [1,0,1, 0,1,0, 0,1,0, 0,1,0, 1,0,1],
                            '0': [1,1,1, 1,0,1, 1,0,1, 1,0,1, 1,1,1],
                            '1': [0,1,0, 1,1,0, 0,1,0, 0,1,0, 1,1,1],
                            '2': [1,1,1, 0,0,1, 1,1,1, 1,0,0, 1,1,1],
                            '3': [1,1,1, 0,0,1, 1,1,1, 0,0,1, 1,1,1],
                            '4': [1,0,1, 1,0,1, 1,1,1, 0,0,1, 0,0,1],
                            '5': [1,1,1, 1,0,0, 1,1,1, 0,0,1, 1,1,1],
                            '6': [1,1,1, 1,0,0, 1,1,1, 1,0,1, 1,1,1],
                            '7': [1,1,1, 0,0,1, 0,1,0, 0,1,0, 0,1,0],
                            '8': [1,1,1, 1,0,1, 1,1,1, 1,0,1, 1,1,1],
                            '9': [1,1,1, 1,0,1, 1,1,1, 0,0,1, 1,1,1]
                        };

                        let drawCursorX = labelX + 3;
                        let drawCursorY = labelY + 3;

                        for (let i = 0; i < countStr.length; i++) {
                            const char = countStr[i];
                            const pattern = fontMap[char] || fontMap['0'];
                            
                            c.fillStyle = "#ffffff"; 
                            
                            for (let py = 0; py < charH; py++) {
                                for (let px = 0; px < 3; px++) {
                                    if (pattern[py * 3 + px] === 1) {
                                        c.fillRect(Math.round(drawCursorX + px), Math.round(drawCursorY + py), 1, 1);
                                    }
                                }
                            }
                            drawCursorX += charW + charGap;
                        }
                    }

                } else {
                    const cachedImg = getUnopenedCardImage(cardW, cardH, cutSize, outerRadius);
                    c.drawImage(cachedImg, cardDrawX - 5, cardDrawY - 5);
                }
            });
        });
    }

    // メイン画面へキャッシュされたコンテンツをスクロール位置に合わせて描画
    if (_bookContentCacheCanvas) {
        const srcY = win.scrollY * blockTotalHeight;
        ctx.drawImage(
            _bookContentCacheCanvas,
            0, srcY, contentW, contentH,
            contentX, contentY, contentW, contentH
        );

        // 現在のスクロール位置で表示されている「取得済みカード」の画面座標を記録
        monsterKeys.forEach((monsterKey, globalIndex) => {
            if (monsterKey.startsWith('empty_slot_')) return;
            const ranks = playerCardCollection[monsterKey];
            if (!ranks) return;

            const blockY = startY + (globalIndex * blockTotalHeight);
            const slotsStartY = blockY + blockPadTop;
            const blockX = startX;
            const firstSlotX = blockX + blockPadX;
            const slotNumber = globalIndex + 1;

            let displayName = `No. ${slotNumber}`;
            if (typeof SERVER_ITEM_NAMES !== 'undefined' && SERVER_ITEM_NAMES[monsterKey]) {
                displayName = SERVER_ITEM_NAMES[monsterKey].replace('カード', '').trim();
            } else if (typeof getMonsterDisplayName === 'function') {
                displayName = getMonsterDisplayName(monsterKey);
            } else {
                displayName = monsterKey;
            }

            for (let rankIndex = 0; rankIndex < 6; rankIndex++) {
                const rank = rankIndex + 1;
                const rankCard = ranks[rank];
                if (!rankCard || !rankCard.unlocked) continue;

                const slotX = firstSlotX + rankIndex * (baseItemSize + hGap);
                const cardDrawX = slotX + (baseItemSize - cardW) / 2;
                const cardDrawY = slotsStartY + (baseItemSize - cardH) / 2;

                const screenX = contentX + cardDrawX;
                const screenY = contentY + cardDrawY - srcY;

                if (
                    screenY + cardH >= contentY &&
                    screenY <= contentY + contentH &&
                    screenX + cardW >= contentX &&
                    screenX <= contentX + contentW
                ) {
                    _bookCardHitBoxes.push({
                        monsterKey,
                        rank,
                        count: rankCard.count || 1,
                        displayName,
                        x: screenX,
                        y: screenY,
                        w: cardW,
                        h: cardH,
                        cutSize,
                        outerRadius
                    });
                }
            }
        });
    }

    // クリッピングを解除してUI（スクロールバー・フッター）を描画
    ctx.restore(); 

    // ==========================================
    // 4. スクロールバー ＆ 上下ボタンの描画
    // ==========================================
    const sbX = contentX + contentW + 6;
    const sbY = contentY;
    const sbH = contentH;
    const btnSize = 14; 

    ctx.fillStyle = "rgba(10, 8, 6, 0.7)";
    ctx.strokeStyle = "rgba(150, 120, 80, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(sbX, sbY, scrollbarW, sbH, 3);
    } else {
        ctx.rect(sbX, sbY, scrollbarW, sbH);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d4b572";
    ctx.font = "9px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("▲", sbX + scrollbarW / 2, sbY + btnSize / 2);
    ctx.fillText("▼", sbX + scrollbarW / 2, sbY + sbH - btnSize / 2);

    const trackStartY = sbY + btnSize + 2;
    const trackHeight = sbH - (btnSize * 2) - 4;
    
    if (maxScrollY > 0) {
        const thumbH = Math.max(20, trackHeight * (contentH / totalContentHeight));
        const scrollRatio = win.scrollY / maxScrollY;
        const thumbY = trackStartY + (trackHeight - thumbH) * scrollRatio;

        ctx.fillStyle = "rgba(212, 181, 114, 0.65)";
        ctx.strokeStyle = "rgba(253, 224, 71, 0.4)";
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(sbX + 2, thumbY, scrollbarW - 4, thumbH, 2);
        } else {
            ctx.rect(sbX + 2, thumbY, scrollbarW - 4, thumbH);
        }
        ctx.fill();
        ctx.stroke();
    }

    // ==========================================
    // 5. フッターカウンターの描画
    // ==========================================
    const footerY = win.y + win.h - footerH - 6;
    const footerW = win.w - (paddingX * 2);
    const footerX = win.x + paddingX;

    ctx.fillStyle = "rgba(15, 11, 8, 0.85)";
    ctx.strokeStyle = "rgba(180, 140, 90, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(footerX, footerY, footerW, 22, 3);
    } else {
        ctx.rect(footerX, footerY, footerW, 22);
    }
    ctx.fill();
    ctx.stroke();

    const completionRate = Math.floor((ownedMonsterCount / TOTAL_BOOK_SLOTS) * 100);
    const counterText = `Collection: ${ownedMonsterCount} / ${TOTAL_BOOK_SLOTS} (${completionRate}%)`;

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(counterText, footerX + footerW / 2, footerY + 11);

    // ==========================================
    // 6. 掴んでいる図鑑カードのカーソル追従描画
    // ==========================================
    if (grabbedBookCard && _bookPointer && _bookPointer.hasPointer) {
        const gW = grabbedBookCard.w || cardW;
        const gH = grabbedBookCard.h || cardH;
        const gCut = grabbedBookCard.cutSize || cutSize;
        const gRad = grabbedBookCard.outerRadius || outerRadius;
        const drawX = Math.round(_bookPointer.x - gW / 2);
        const drawY = Math.round(_bookPointer.y - gH / 2);

        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.shadowColor = "rgba(253, 224, 71, 0.55)";
        ctx.shadowBlur = 12;

        ctx.fillStyle = "rgba(28, 20, 14, 0.96)";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.5;
        _bookCardPath(ctx, drawX, drawY, gW, gH, gCut, gRad);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        const spriteName = grabbedBookCard.monsterKey;
        if (typeof sprites !== 'undefined' && sprites.items && sprites.items[spriteName]) {
            const img = sprites.items[spriteName];
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.save();
                _bookCardPath(ctx, drawX + 2, drawY + 2, gW - 4, gH - 4, Math.max(0, gCut - 1), Math.max(0, gRad - 1));
                ctx.clip();
                ctx.translate(Math.round(drawX + gW / 2), Math.round(drawY + gH / 2));
                ctx.scale(-1, 1);
                ctx.drawImage(img, -Math.round((gW - 8) / 2), -Math.round((gH - 8) / 2), gW - 8, gH - 8);
                ctx.restore();
            }
        }

        ctx.fillStyle = "#fde047";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(`★${grabbedBookCard.rank}`, drawX + gW / 2, drawY + gH - 2);
        ctx.restore();
    }
	
	if (typeof _syncBookGrabCursor === 'function') {
        const hoverNow = (typeof _isHoveringBookCard === 'function' && typeof _bookPointer !== 'undefined' && _bookPointer && _bookPointer.hasPointer)
            ? _isHoveringBookCard(_bookPointer.x, _bookPointer.y)
            : Boolean(window._bookLastHoveringCard);
        _syncBookGrabCursor(null, hoverNow);
    }
}

function _drawSparkle(c, x, y, color) {
    c.save();
    c.fillStyle = color;
    c.shadowColor = color;
    c.shadowBlur = 6;
    // 小さな十字のきらめき
    c.fillRect(x - 4, y - 1, 8, 2);
    c.fillRect(x - 1, y - 4, 2, 8);
    c.restore();
}

// ------------------------------------------------------------
// 📚 重厚なアンティーク手帳ウィンドウ背景描画ヘルパー（クリック掴み状態表示対応版）
// ------------------------------------------------------------
function drawHeavyBookWindow(title, x, y, w, h) {
    ctx.save();

    ctx.shadowBlur = 15;
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";

    const borderGrad = ctx.createLinearGradient(x, y, x, y + h);
    borderGrad.addColorStop(0, "#d4af37"); 
    borderGrad.addColorStop(0.15, "#856514");
    borderGrad.addColorStop(0.5, "#42310a");
    borderGrad.addColorStop(0.85, "#856514");
    borderGrad.addColorStop(1, "#d4af37");

    ctx.fillStyle = borderGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    const innerX = x + 3;
    const innerY = y + 3;
    const innerW = w - 6;
    const innerH = h - 6;

    const leatherGrad = ctx.createRadialGradient(
        x + w / 2, y + h / 2, 20,
        x + w / 2, y + h / 2, Math.max(w, h) * 0.8
    );
    leatherGrad.addColorStop(0, "#3d291d"); 
    leatherGrad.addColorStop(1, "#18100b"); 

    ctx.shadowColor = "transparent";
    ctx.fillStyle = leatherGrad;
    ctx.beginPath();
    ctx.roundRect(innerX, innerY, innerW, innerH, 6);
    ctx.fill();

    const titleBarH = 34;
    const barGrad = ctx.createLinearGradient(innerX, innerY, innerX, innerY + titleBarH);
    barGrad.addColorStop(0, "rgba(70, 50, 35, 0.85)");
    barGrad.addColorStop(1, "rgba(35, 24, 16, 0.95)");

    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(innerX + 4, innerY + 4, innerW - 8, titleBarH, 4);
    ctx.fill();

    ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(innerX + 12, innerY + titleBarH + 4);
    ctx.lineTo(innerX + innerW - 12, innerY + titleBarH + 4);
    ctx.stroke();

    ctx.shadowBlur = 4;
    ctx.shadowColor = "#000000";
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 13px 'Arial Black', Gadget, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, innerX + 16, innerY + 21);

    // 掴んでいるカードがあるとき、タイトルバー右側に状態バッジを表示
    if (typeof grabbedBookCard !== 'undefined' && grabbedBookCard) {
        const badgeText = `✊ ${grabbedBookCard.displayName || grabbedBookCard.monsterKey} ★${grabbedBookCard.rank}`;
        ctx.font = "bold 10px sans-serif";
        const badgeW = Math.min(130, ctx.measureText(badgeText).width + 12);
        const badgeH = 18;
        const badgeX = innerX + innerW - badgeW - 12;
        const badgeY = innerY + 12;

        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(253, 224, 71, 0.18)";
        ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 3);
        } else {
            ctx.rect(badgeX, badgeY, badgeW, badgeH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5, badgeW - 6);
    }

    ctx.restore();
}

// ============================================================
// 📚 BOOK用スクロール設定＋ウィンドウ移動＋カードクリック掴み操作（背後貫通防止・DBG強化版）
// ============================================================
if (typeof window !== 'undefined') {
    if (typeof window._bookScrollAccumulator === 'undefined') {
        window._bookScrollAccumulator = 0;
    }

    let isDraggingBookWindow = false;
    let bookWindowDragOffsetX = 0;
    let bookWindowDragOffsetY = 0;

    const _bookDbgNow = () => {
        try {
            return new Date().toISOString().split('T')[1].replace('Z', '');
        } catch (_) {
            return '';
        }
    };

    const _getBookCanvasPos = (e) => {
        const stageEl = (typeof canvas !== 'undefined' && canvas)
            ? canvas
            : (document.getElementById('stage') || document.querySelector('canvas'));
        if (!stageEl) {
            return { x: e.clientX, y: e.clientY, canvasEl: null, scaleX: 1, scaleY: 1, rect: null };
        }
        const rect = stageEl.getBoundingClientRect();
        // drawBookWindow() の win.x / win.y / win.w / win.h と同じCSSピクセル座標系で判定する
        const cssX = e.clientX - rect.left;
        const cssY = e.clientY - rect.top;
        return {
            x: cssX,
            y: cssY,
            canvasEl: stageEl,
            scaleX: 1,
            scaleY: 1,
            rect
        };
    };

    const _isInsideBookWindow = (mouseX, mouseY) => {
        if (typeof gameWindows === 'undefined' || !gameWindows.book || !gameWindows.book.isOpen) {
            return false;
        }
        const win = gameWindows.book;
        return (mouseX >= win.x && mouseX <= win.x + win.w && mouseY >= win.y && mouseY <= win.y + win.h);
    };

    const _stopEventPropagation = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
        }
    };

    if (!window._bookWheelBound) {
        window._bookWheelBound = true;
        window.addEventListener('wheel', (e) => {
            if (typeof gameWindows !== 'undefined' && gameWindows.book && gameWindows.book.isOpen) {
                const win = gameWindows.book;
                const pos = _getBookCanvasPos(e);
                const mouseX = pos.x;
                const mouseY = pos.y;

                if (_isInsideBookWindow(mouseX, mouseY)) {
                    _stopEventPropagation(e);

                    if (typeof win.scrollY === 'undefined') win.scrollY = 0;
                    const blockTotalHeight = (typeof drawSize !== 'undefined' ? drawSize : 40) * 1.15 + 26 + 14 + 12;
                    const headerH = 40;
                    const footerH = 30;
                    const contentH = win.h - headerH - footerH - 6;
                    const totalContentHeight = 102 * blockTotalHeight;
                    const maxScrollY = Math.max(0, Math.ceil((totalContentHeight - contentH) / blockTotalHeight));

                    const scrollThreshold = 40;
                    window._bookScrollAccumulator += e.deltaY;

                    if (window._bookScrollAccumulator >= scrollThreshold) {
                        win.scrollY = Math.min(maxScrollY, win.scrollY + 1);
                        window._bookScrollAccumulator = 0;
                    } else if (window._bookScrollAccumulator <= -scrollThreshold) {
                        win.scrollY = Math.max(0, win.scrollY - 1);
                        window._bookScrollAccumulator = 0;
                    }
                }
            }
        }, { passive: false, capture: true });
    }

    const _discardGrabbedBookCard = (canvasEl, mouseX, mouseY) => {
        if (typeof grabbedBookCard === 'undefined' || !grabbedBookCard) return false;

        const targetCard = grabbedBookCard;
        const { monsterKey, rank, displayName } = targetCard;

        let currentCount = targetCard.count || 1;
        if (typeof playerCardCollection !== 'undefined' && playerCardCollection?.[monsterKey]?.[rank]) {
            const entry = playerCardCollection[monsterKey][rank];
            currentCount = typeof entry.count === 'number' ? entry.count : (entry.unlocked ? 1 : 0);
        }

        // 掴み状態解除＆カーソル復帰
        grabbedBookCard = null;
        window._bookDiscardCursorGuardUntil = Date.now() + 200;
        if (canvasEl) canvasEl.style.cursor = '';
        if (document.body) document.body.style.cursor = '';
        const hoverNow = (typeof _isHoveringBookCard === 'function')
            ? _isHoveringBookCard(mouseX, mouseY)
            : false;
        _syncBookGrabCursor(canvasEl, hoverNow);
        if (typeof playDropSound === 'function') playDropSound();

        if (currentCount > 1 && typeof openDropForm === 'function') {
            openDropForm(-1, { count: currentCount, name: displayName }, {
                isCard: true,
                onConfirmDrop: (amount) => {
                    emitDropBookCard({ monsterKey, rank, displayName, amount, mouseX, mouseY });
                },
                onClose: () => {
                    if (typeof drawBookWindow === 'function') drawBookWindow();
                }
            });
        } else {
            emitDropBookCard({ monsterKey, rank, displayName, amount: 1, mouseX, mouseY });
        }

        return true;
    };

    // 以前のバブル側・キャプチャ側ハンドラが残っていれば解除
    if (window._bookMouseDownHandler) {
        window.removeEventListener('mousedown', window._bookMouseDownHandler, false);
        window.removeEventListener('mousedown', window._bookMouseDownHandler, true);
    }

    window._bookMouseDownHandler = (e) => {
        const pos = _getBookCanvasPos(e);
        const mouseX = pos.x;
        const mouseY = pos.y;
        const isBookOpen = Boolean(typeof gameWindows !== 'undefined' && gameWindows.book && gameWindows.book.isOpen);
        const hasGrabbed = Boolean(typeof grabbedBookCard !== 'undefined' && grabbedBookCard);
        const isInside = isBookOpen ? _isInsideBookWindow(mouseX, mouseY) : false;

        if (isBookOpen || hasGrabbed) {
            console.log(`🖱️ [${_bookDbgNow()}][BOOK_GRAB_DBG][00_ENTRY]`, {
                button: e.button,
                isBookOpen,
                hasGrabbed,
                isInside,
                mouseX: Math.round(mouseX),
                mouseY: Math.round(mouseY),
                win: gameWindows && gameWindows.book ? {
                    x: gameWindows.book.x,
                    y: gameWindows.book.y,
                    w: gameWindows.book.w,
                    h: gameWindows.book.h
                } : null
            });
        }

        if (e.button !== 0) return;

        // 掴み中に図鑑ウィンドウ外をクリックした場合はカードを破棄
        if (hasGrabbed && (!isBookOpen || !isInside)) {
            _stopEventPropagation(e);
            _discardGrabbedBookCard(pos.canvasEl, mouseX, mouseY);
            return;
        }

        if (!isBookOpen || !isInside) {
            return;
        }

        // 図鑑ウィンドウ内のクリックは背後（スロット・ボタン・他リスナー）へ抜けないよう遮断
        _stopEventPropagation(e);

        if (typeof _bookPointer !== 'undefined' && _bookPointer) {
            _bookPointer.x = mouseX;
            _bookPointer.y = mouseY;
            _bookPointer.hasPointer = true;
        }

        const win = gameWindows.book;
        const paddingX = 12;
        const headerH = 40;
        const footerH = 30;
        const scrollbarW = 12;
		
		const _isOnBookCloseButton = (win, mouseX, mouseY, headerH = 40) => {
        if (!win) return false;
        const closeBtnSize = 20;
        const closeBtnX = win.x + win.w - closeBtnSize - 10;
        const closeBtnY = win.y + Math.round((headerH - closeBtnSize) / 2);
        return (
            mouseX >= closeBtnX &&
            mouseX <= closeBtnX + closeBtnSize &&
            mouseY >= closeBtnY &&
            mouseY <= closeBtnY + closeBtnSize
        );
    };
	
	// ヘッダー右上の閉じるボタン（×）クリック時はウィンドウを閉じてリセット
        if (_isOnBookCloseButton(win, mouseX, mouseY, headerH)) {
            isDraggingBookWindow = false;
            isDraggingBookScroll = false;
            if (typeof grabbedBookCard !== 'undefined') {
                grabbedBookCard = null;
            }
            win.isOpen = false;
            if (pos.canvasEl) pos.canvasEl.style.cursor = '';
            if (document.body) document.body.style.cursor = '';
            if (typeof _syncBookGrabCursor === 'function') {
                _syncBookGrabCursor(pos.canvasEl, false);
            }
            if (typeof playDropSound === 'function') playDropSound();
            return;
        }

        // ヘッダー領域ドラッグでウィンドウ移動を開始
        const isOnHeader = (mouseX >= win.x && mouseX <= win.x + win.w && mouseY >= win.y && mouseY <= win.y + headerH);
        if (isOnHeader) {
            isDraggingBookWindow = true;
            bookWindowDragOffsetX = mouseX - win.x;
            bookWindowDragOffsetY = mouseY - win.y;
            if (typeof _syncBookGrabCursor === 'function') {
                _syncBookGrabCursor(pos.canvasEl, false);
            }
            return;
        }

        const contentX = win.x + paddingX;
        const contentY = win.y + headerH;
        const contentW = win.w - (paddingX * 2) - scrollbarW - 6;
        const contentH = win.h - headerH - footerH - 6;

        const sbX = contentX + contentW + 6;
        const sbY = contentY;
        const sbH = contentH;
        const btnSize = 14;

        console.log(`📕 [${_bookDbgNow()}][BOOK_GRAB_DBG][01_DOWN] 図鑑ウィンドウ内のクリック`, {
            clientX: e.clientX,
            clientY: e.clientY,
            canvasMouseX: Math.round(mouseX),
            canvasMouseY: Math.round(mouseY),
            scaleX: pos.scaleX,
            scaleY: pos.scaleY,
            win: { x: win.x, y: win.y, w: win.w, h: win.h, scrollY: win.scrollY },
            contentRect: { contentX, contentY, contentW, contentH },
            hitBoxCount: (typeof _bookCardHitBoxes !== 'undefined' && Array.isArray(_bookCardHitBoxes)) ? _bookCardHitBoxes.length : -1,
            sampleBoxes: (typeof _bookCardHitBoxes !== 'undefined' && Array.isArray(_bookCardHitBoxes)) ? _bookCardHitBoxes.slice(0, 3) : []
        });

        const isOnScrollbar = (mouseX >= sbX && mouseX <= sbX + scrollbarW && mouseY >= sbY && mouseY <= sbY + sbH);
        if (isOnScrollbar) {
            const blockTotalHeight = (typeof drawSize !== 'undefined' ? drawSize : 40) * 1.15 + 26 + 14 + 12;
            const totalContentHeight = 102 * blockTotalHeight;
            const maxScrollY = Math.max(0, Math.ceil((totalContentHeight - contentH) / blockTotalHeight));

            if (mouseY >= sbY && mouseY <= sbY + btnSize) {
                win.scrollY = Math.max(0, win.scrollY - 1);
                return;
            }
            if (mouseY >= sbY + sbH - btnSize && mouseY <= sbY + sbH) {
                win.scrollY = Math.min(maxScrollY, win.scrollY + 1);
                return;
            }

            const trackStartY = sbY + btnSize + 2;
            const trackHeight = sbH - (btnSize * 2) - 4;

            if (maxScrollY > 0) {
                const thumbH = Math.max(20, trackHeight * (contentH / totalContentHeight));
                const scrollRatio = maxScrollY > 0 ? win.scrollY / maxScrollY : 0;
                const thumbY = trackStartY + (trackHeight - thumbH) * scrollRatio;

                if (mouseY >= thumbY && mouseY <= thumbY + thumbH) {
                    isDraggingBookScroll = true;
                    bookScrollDragStartY = mouseY;
                    bookScrollStartScrollY = win.scrollY;
                } else {
                    const clickRatio = Math.max(0, Math.min(1, (mouseY - trackStartY - thumbH / 2) / (trackHeight - thumbH)));
                    win.scrollY = Math.round(clickRatio * maxScrollY);
                }
            }
            return;
        }

        let hitCard = null;
        if (typeof _bookCardHitBoxes !== 'undefined' && Array.isArray(_bookCardHitBoxes)) {
            for (let i = _bookCardHitBoxes.length - 1; i >= 0; i--) {
                const box = _bookCardHitBoxes[i];
                if (mouseX >= box.x && mouseX <= box.x + box.w && mouseY >= box.y && mouseY <= box.y + box.h) {
                    hitCard = box;
                    break;
                }
            }
        }

        if (hitCard) {
            const isSameCard =
                grabbedBookCard &&
                grabbedBookCard.monsterKey === hitCard.monsterKey &&
                grabbedBookCard.rank === hitCard.rank;

            if (isSameCard) {
                grabbedBookCard = null;
                _syncBookGrabCursor(pos.canvasEl, _isHoveringBookCard(mouseX, mouseY));
                console.log(`↩️ [${_bookDbgNow()}][BOOK_GRAB_DBG][02_RELEASE] 同一カード再クリックで掴み解除`, hitCard);
                if (typeof playDropSound === 'function') playDropSound();
            } else {
                grabbedBookCard = {
                    monsterKey: hitCard.monsterKey,
                    rank: hitCard.rank,
                    count: hitCard.count,
                    displayName: hitCard.displayName,
                    w: hitCard.w,
                    h: hitCard.h,
                    cutSize: hitCard.cutSize,
                    outerRadius: hitCard.outerRadius
                };
                _syncBookGrabCursor(pos.canvasEl, true);
                console.log(`✊ [${_bookDbgNow()}][BOOK_GRAB_DBG][02_GRAB] カード掴み成功！`, grabbedBookCard);
                if (typeof playHoverSound === 'function') playHoverSound();
            }

            if (typeof drawBookWindow === 'function') {
                drawBookWindow();
            }
            return;
        }

        console.log(`❌ [${_bookDbgNow()}][BOOK_GRAB_DBG][02_MISS] カードヒットせず`, {
            canvasMouseX: Math.round(mouseX),
            canvasMouseY: Math.round(mouseY),
            hitBoxCount: (typeof _bookCardHitBoxes !== 'undefined' && Array.isArray(_bookCardHitBoxes)) ? _bookCardHitBoxes.length : -1
        });

        if (grabbedBookCard) {
            grabbedBookCard = null;
            _syncBookGrabCursor(pos.canvasEl, _isHoveringBookCard(mouseX, mouseY));
            console.log(`↩️ [${_bookDbgNow()}][BOOK_GRAB_DBG][03_INSIDE_RELEASE] 図鑑内のカード外クリックで掴み解除`);
            if (typeof playDropSound === 'function') playDropSound();
            if (typeof drawBookWindow === 'function') {
                drawBookWindow();
            }
        }
    };
    // キャプチャフェーズ（true）で登録し、背後のリスナーより先に図鑑内クリックを処理＆遮断
    window.addEventListener('mousedown', window._bookMouseDownHandler, true);

    // 図鑑ウィンドウ内の click イベントもキャプチャフェーズで背後に抜けないよう遮断
    if (window._bookClickBlockHandler) {
        document.removeEventListener('click', window._bookClickBlockHandler, true);
    }
    window._bookClickBlockHandler = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        const pos = _getBookCanvasPos(e);
        if (_isInsideBookWindow(pos.x, pos.y) || (typeof grabbedBookCard !== 'undefined' && grabbedBookCard)) {
            _stopEventPropagation(e);
        }
    };
    document.addEventListener('click', window._bookClickBlockHandler, true);

    if (window._bookMouseMoveHandler) {
        window.removeEventListener('mousemove', window._bookMouseMoveHandler, false);
        window.removeEventListener('mousemove', window._bookMouseMoveHandler, true);
    }
    window._bookMouseMoveHandler = (e) => {
        const pos = _getBookCanvasPos(e);
        const mouseX = pos.x;
        const mouseY = pos.y;
        if (typeof _bookPointer !== 'undefined' && _bookPointer) {
            _bookPointer.x = mouseX;
            _bookPointer.y = mouseY;
            _bookPointer.hasPointer = true;
        }

        const isBookOpen = Boolean(typeof gameWindows !== 'undefined' && gameWindows.book && gameWindows.book.isOpen);
        if (grabbedBookCard && !isBookOpen) {
            grabbedBookCard = null;
            _syncBookGrabCursor(pos.canvasEl, false);
        }

        if (isDraggingBookWindow) {
            const win = gameWindows.book;
            if (!win || !win.isOpen) {
                isDraggingBookWindow = false;
                return;
            }
            _stopEventPropagation(e);

            const rect = pos.rect;
            const maxX = rect ? Math.max(0, rect.width - 60) : 2000;
            const maxY = rect ? Math.max(0, rect.height - 40) : 2000;
            const minX = rect ? -(win.w - 60) : -1000;

            win.x = Math.max(minX, Math.min(maxX, Math.round(mouseX - bookWindowDragOffsetX)));
            win.y = Math.max(0, Math.min(maxY, Math.round(mouseY - bookWindowDragOffsetY)));
            return;
        }

        if (isDraggingBookScroll) {
            const win = gameWindows.book;
            if (!win || !win.isOpen) return;

            _stopEventPropagation(e);

            const contentH = win.h - 40 - 30 - 6;
            const blockTotalHeight = (typeof drawSize !== 'undefined' ? drawSize : 40) * 1.15 + 26 + 14 + 12;
            const totalContentHeight = 102 * blockTotalHeight;
            const maxScrollY = Math.max(0, Math.ceil((totalContentHeight - contentH) / blockTotalHeight));

            const btnSize = 14;
            const trackHeight = contentH - (btnSize * 2) - 4;
            const thumbH = Math.max(20, trackHeight * (contentH / totalContentHeight));
            const effectiveTrackHeight = trackHeight - thumbH;

            if (effectiveTrackHeight > 0) {
                const deltaY = mouseY - bookScrollDragStartY;
                const deltaScrollRatio = deltaY / effectiveTrackHeight;
                const newScrollY = bookScrollStartScrollY + (deltaScrollRatio * maxScrollY);
                win.scrollY = Math.max(0, Math.min(maxScrollY, Math.round(newScrollY)));
            }
            return;
        }

        const hoveringCard = isBookOpen ? _isHoveringBookCard(mouseX, mouseY) : false;

        if (window._bookCursorDbg && isBookOpen) {
            const nowMs = Date.now();
            if (!window._bookLastDbgMs || nowMs - window._bookLastDbgMs > 250) {
                window._bookLastDbgMs = nowMs;
                console.log('📍 [BOOK_MOVE_DBG]', {
                    mouseX: Math.round(mouseX),
                    mouseY: Math.round(mouseY),
                    hoveringCard,
                    hitBoxLen: (typeof _bookCardHitBoxes !== 'undefined' && Array.isArray(_bookCardHitBoxes)) ? _bookCardHitBoxes.length : -1,
                    firstBox: (typeof _bookCardHitBoxes !== 'undefined' && Array.isArray(_bookCardHitBoxes) && _bookCardHitBoxes[0]) ? _bookCardHitBoxes[0] : null,
                    targetTag: e.target ? e.target.tagName : null,
                    targetId: e.target ? e.target.id : null
                });
            }
        }

        _syncBookGrabCursor(pos.canvasEl, hoveringCard);

        if (grabbedBookCard && isBookOpen) {
            if (typeof drawBookWindow === 'function') {
                drawBookWindow();
            }
        }
    };
    window.addEventListener('mousemove', window._bookMouseMoveHandler, true);

    if (window._bookMouseUpHandler) {
        window.removeEventListener('mouseup', window._bookMouseUpHandler, false);
        window.removeEventListener('mouseup', window._bookMouseUpHandler, true);
    }
    window._bookMouseUpHandler = (e) => {
        if (isDraggingBookWindow) {
            isDraggingBookWindow = false;
            _stopEventPropagation(e);
            return;
        }
        if (isDraggingBookScroll) {
            isDraggingBookScroll = false;
            return;
        }
        const pos = _getBookCanvasPos(e);
        if (_isInsideBookWindow(pos.x, pos.y)) {
            _stopEventPropagation(e);
        }
    };
    window.addEventListener('mouseup', window._bookMouseUpHandler, true);
}

// キャッシュ生成用関数群
const _cachedUnlockedCardImages = {};
function getUnlockedCardImage(rank, w, h, cut, r) {
    if (_cachedUnlockedCardImages[rank]) return _cachedUnlockedCardImages[rank];

    const canvas = document.createElement('canvas');
    canvas.width = w + 6;
    canvas.height = h + 6;
    const c = canvas.getContext('2d');

    const cardDrawX = 3;
    const cardDrawY = 3;

    let glowColor, lightBorder, cTop, cMid, cBot;
    if (rank === 1) { glowColor = "#b45309"; lightBorder = "#fed7aa"; cTop = "#fdba74"; cMid = "#c2410c"; cBot = "#7c2d12"; }
    else if (rank === 2) { glowColor = "#94a3b8"; lightBorder = "#ffffff"; cTop = "#f8fafc"; cMid = "#94a3b8"; cBot = "#334155"; }
    else if (rank === 3) { glowColor = "#f59e0b"; lightBorder = "#fef08a"; cTop = "#fde047"; cMid = "#d97706"; cBot = "#78350f"; }
    else if (rank === 4) { glowColor = "#38bdf8"; lightBorder = "#bae6fd"; cTop = "#7dd3fc"; cMid = "#0284c7"; cBot = "#0369a1"; }
    else if (rank === 5) { glowColor = "#c084fc"; lightBorder = "#f3e8ff"; cTop = "#f0abfc"; cMid = "#9333ea"; cBot = "#581c87"; }
    else { glowColor = "#f43f5e"; lightBorder = "#ffffff"; cTop = "#fda4af"; cMid = "#e11d48"; cBot = "#881337"; }

    c.strokeStyle = glowColor;
    c.lineWidth = 2;
    c.globalAlpha = 0.6;
    _bookCardPath(c, cardDrawX - 0.5, cardDrawY - 0.5, w + 1, h + 1, cut, r);
    c.stroke();
    c.globalAlpha = 1.0;

    const frameGrad = c.createLinearGradient(cardDrawX, cardDrawY, cardDrawX, cardDrawY + h);
    frameGrad.addColorStop(0, cTop); 
    frameGrad.addColorStop(0.5, cMid); 
    frameGrad.addColorStop(1, cBot); 
    c.fillStyle = frameGrad;
    _bookCardPath(c, cardDrawX, cardDrawY, w, h, cut, r);
    c.fill();

    c.strokeStyle = lightBorder;
    c.lineWidth = 1;
    _bookCardPath(c, cardDrawX, cardDrawY, w, h, cut, r);
    c.stroke();

    const innerMargin = 1.5; 
    const innerX = cardDrawX + innerMargin;
    const innerY = cardDrawY + innerMargin;
    const innerW = w - innerMargin * 2;
    const innerH = h - innerMargin * 2;
    const innerCut = Math.max(0, cut - innerMargin);
    const innerRadius = Math.max(0, r - innerMargin);

    const innerGrad = c.createLinearGradient(innerX, innerY, innerX, innerY + innerH);
    innerGrad.addColorStop(0, "#ffffff"); 
    innerGrad.addColorStop(0.5, cTop); 
    innerGrad.addColorStop(1, cMid);     
    c.fillStyle = innerGrad;
    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
    c.fill();

    _cachedUnlockedCardImages[rank] = canvas;
    return canvas;
}

let _cachedUnopenedCardImage = null;
function getUnopenedCardImage(w, h, cut, r) {
    if (_cachedUnopenedCardImage && _cachedUnopenedCardImage.width === w + 10) {
        return _cachedUnopenedCardImage;
    }

    const canvas = document.createElement('canvas');
    canvas.width = w + 10; 
    canvas.height = h + 10;
    const c = canvas.getContext('2d');

    const cardDrawX = 5;
    const cardDrawY = 5;

    const frameGrad = c.createLinearGradient(cardDrawX, cardDrawY, cardDrawX, cardDrawY + h);
    frameGrad.addColorStop(0, "#826953");  
    frameGrad.addColorStop(0.5, "#594738"); 
    frameGrad.addColorStop(1, "#382b21");  

    c.fillStyle = frameGrad;
    _bookCardPath(c, cardDrawX, cardDrawY, w, h, cut, r);
    c.fill();

    c.lineWidth = 1;
    c.strokeStyle = "#b09375";
    _bookCardPath(c, cardDrawX, cardDrawY, w, h, cut, r);
    c.stroke();

    const innerMargin = 1.5; 
    const innerX = cardDrawX + innerMargin;
    const innerY = cardDrawY + innerMargin;
    const innerW = w - innerMargin * 2;
    const innerH = h - innerMargin * 2;
    const innerCut = Math.max(0, cut - innerMargin);
    const innerRadius = Math.max(0, r - innerMargin);

    const pitGrad = c.createLinearGradient(innerX, innerY, innerX, innerY + innerH);
    pitGrad.addColorStop(0, "#382c23"); 
    pitGrad.addColorStop(1, "#493b30");

    c.fillStyle = pitGrad;
    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
    c.fill();

    c.lineWidth = 1;
    c.strokeStyle = "#1a130f";
    _bookCardPath(c, innerX, innerY, innerW, innerH, innerCut, innerRadius);
    c.stroke();

    c.fillStyle = "rgba(215, 190, 160, 0.75)";
    c.font = "bold 11px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    
    // 🌟 視覚的な中心に合わせるため、Y座標に「+2」のオフセットを追加
    c.fillText("?", cardDrawX + w / 2, cardDrawY + h / 2 + 2);

    _cachedUnopenedCardImage = canvas;
    return canvas;
}

socket.on('card_collection_update', (collectionData) => {
    playerCardCollection = collectionData;
    grabbedBookCard = null;
    _bookCacheLastDataHash = "";
});

// ==========================================
// カードBOOKウィンドウ ドラッグ移動制御
// ==========================================
(() => {
    if (window._bookWindowDragInitialized) return;
    window._bookWindowDragInitialized = true;

    const BOOK_HEADER_H = 40;
    const dragState = {
        active: false,
        offsetX: 0,
        offsetY: 0
    };
    window._bookWindowDragState = dragState;

    const getCanvasPoint = (e, targetCanvas) => {
        const rect = targetCanvas.getBoundingClientRect();
        const scaleX = rect.width ? (targetCanvas.width / rect.width) : 1;
        const scaleY = rect.height ? (targetCanvas.height / rect.height) : 1;
        const dpr = window.devicePixelRatio || 1;
        return {
            x: ((e.clientX - rect.left) * scaleX) / dpr,
            y: ((e.clientY - rect.top) * scaleY) / dpr
        };
    };

    const resolveTargetCanvas = () => {
        if (typeof canvas !== 'undefined' && canvas && canvas.getBoundingClientRect) return canvas;
        return document.getElementById('stage') || document.querySelector('canvas');
    };

    window.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (typeof gameWindows === 'undefined' || !gameWindows.book || !gameWindows.book.isOpen) return;

        const targetCanvas = resolveTargetCanvas();
        if (!targetCanvas || e.target !== targetCanvas) return;

        const win = gameWindows.book;
        const pt = getCanvasPoint(e, targetCanvas);

        const inHeader =
            pt.x >= win.x &&
            pt.x <= win.x + win.w &&
            pt.y >= win.y &&
            pt.y <= win.y + BOOK_HEADER_H;
			
		console.log('[BOOK_DRAG_CHK]', { pt, win: { x: win.x, y: win.y, w: win.w, h: win.h } });

        if (inHeader) {
            dragState.active = true;
            dragState.offsetX = pt.x - win.x;
            dragState.offsetY = pt.y - win.y;
            e.stopImmediatePropagation();
        }
    }, true);

    window.addEventListener('mousemove', (e) => {
        if (!dragState.active) return;
        if (typeof gameWindows === 'undefined' || !gameWindows.book || !gameWindows.book.isOpen) {
            dragState.active = false;
            return;
        }

        const targetCanvas = resolveTargetCanvas();
        if (!targetCanvas) return;

        const win = gameWindows.book;
        const pt = getCanvasPoint(e, targetCanvas);

        const logicalW = targetCanvas.width / (window.devicePixelRatio || 1);
        const logicalH = targetCanvas.height / (window.devicePixelRatio || 1);

        let nextX = pt.x - dragState.offsetX;
        let nextY = pt.y - dragState.offsetY;

        // 画面外に消えないように範囲制限
        nextX = Math.max(-win.w + 60, Math.min(logicalW - 60, nextX));
        nextY = Math.max(0, Math.min(logicalH - BOOK_HEADER_H, nextY));

        win.x = Math.round(nextX);
        win.y = Math.round(nextY);

        e.stopImmediatePropagation();
    }, true);

    window.addEventListener('mouseup', () => {
        if (dragState.active) {
            dragState.active = false;
        }
    }, true);
})();

// --- 👥 ソーシャル・コミュニティ系 ---
function drawGuildWindow() {
    const win = gameWindows.guild;
    if (!win.isOpen) return;
    drawSimpleWindow("🏰 Guild", win.x, win.y, win.w, win.h);
}

// クライアント側：サーバーから送られてきたフレンド一覧・申請一覧を保存する変数
let friendsList = [];
let pendingRequestsList = [];
// 🌟 画面上に描画されているボタンの位置を覚えておく箱
let requestButtonHitboxes = [];

// サーバーからのデータ受信を受け取る
socket.on('friend_list_data', (data) => {
    if (data.success) {
        friendsList = data.friends;             // 承認済みフレンド
        pendingRequestsList = data.pendingRequests; // 届いている申請 ＆ 送信中の申請
        console.log("📥 フレンドリスト更新:", friendsList);
        console.log("📥 【確認】届いている申請の配列:", data.pendingRequests);
        console.log("📥 【確認】受け取ったデータ全体:", data);
    }
});

// 🌟 サーバーから「フレンドの状態が変わったよ！」とお知らせが来たときのリクエスト
socket.on('refresh_friend_list', () => {
    // 自動的に最新のフレンド一覧をサーバーに再要求する
    socket.emit('get_friend_list');
    console.log("🔄 フレンドのステータス変更を検知したため、リストを自動更新します。");
});

// ============================================================
// 📌 フレンドウィンドウの描画処理
// ============================================================
function drawFriendWindow() {
    const win = gameWindows.friend;
    if (!win.isOpen) return;
    
    // 🌟 ウィンドウを描き始める前に、古いボタンの位置情報を一度リセットする
    requestButtonHitboxes = [];

    // 🌟 画面外へのはみ出し防止クランプ
    if (typeof VIEW_CONFIG !== 'undefined') {
        if (win.x + win.w > VIEW_CONFIG.SCREEN_WIDTH) win.x = VIEW_CONFIG.SCREEN_WIDTH - win.w - 20;
        if (win.y + win.h > VIEW_CONFIG.SCREEN_HEIGHT) win.y = VIEW_CONFIG.SCREEN_HEIGHT - win.h - 20;
        if (win.x < 0) win.x = 20;
        if (win.y < 0) win.y = 20;
    }

    // 1. ウィンドウのベースを描画（ゴージャスなウィンドウ枠）
    drawSimpleWindow("Friend List", win.x, win.y, win.w, win.h);

    const startX = win.x + 12;
    let startY = win.y + 48; 
    const listWidth = win.w - 24;
    const listHeight = win.h - 64; 

    // --- ① プレミアム感のある背景ベース ---
    ctx.fillStyle = '#121620';
    ctx.fillRect(startX, startY, listWidth, listHeight);

    // 二重のインセット枠（ゴールド＆シャドウ風）
    ctx.strokeStyle = '#080a0e';
    ctx.strokeRect(startX, startY, listWidth, listHeight);
    ctx.strokeStyle = '#3b485e';
    ctx.strokeRect(startX + 1, startY + 1, listWidth - 2, listHeight - 2);

    const contentStartX = startX + 8;
    const rowWidth = listWidth - 16;
    let currentY = startY + 10;

    // 🌟 1. 届いているフレンド申請セクション（存在する場合のみ表示）
    if (typeof pendingRequestsList !== 'undefined' && pendingRequestsList.length > 0) {
        currentY = drawSectionHeader("🔔 フレンドリクエスト", pendingRequestsList.length, contentStartX, currentY, rowWidth, '#3d2a18', '#ed8936');
        
        pendingRequestsList.forEach(request => {
            currentY = drawRequestRow(request, contentStartX, currentY, rowWidth);
        });

        currentY += 8; // セクション間の余白
    }

    // friendsList が存在する場合の処理
    if (typeof friendsList !== 'undefined' && friendsList.length > 0) {
        // オンラインとオフラインに振り分け
        const onlineFriends = friendsList.filter(f => f.isOnline);
        const offlineFriends = friendsList.filter(f => !f.isOnline);

        // --- ② オンラインセクション ---
        currentY = drawSectionHeader("🟢 ONLINE MEMBERS", onlineFriends.length, contentStartX, currentY, rowWidth, '#2a3d2c', '#48bb78');
        
        if (onlineFriends.length > 0) {
            onlineFriends.forEach(friend => {
                currentY = drawFriendRow(friend, contentStartX, currentY, rowWidth, true);
            });
        } else {
            currentY = drawEmptyRow("オンラインのフレンドはいません", contentStartX, currentY, rowWidth);
        }

        currentY += 8; // セクション間の余白

        // --- ③ オフラインセクション ---
        currentY = drawSectionHeader("⚪ OFFLINE MEMBERS", offlineFriends.length, contentStartX, currentY, rowWidth, '#252930', '#718096');
        
        if (offlineFriends.length > 0) {
            offlineFriends.forEach(friend => {
                currentY = drawFriendRow(friend, contentStartX, currentY, rowWidth, false);
            });
        } else {
            currentY = drawEmptyRow("オフラインのフレンドはいません", contentStartX, currentY, rowWidth);
        }

    } else {
        if (!pendingRequestsList || pendingRequestsList.length === 0) {
            ctx.fillStyle = '#a0aec0';
            ctx.font = '12px sans-serif';
            ctx.fillText("フレンドが登録されていません。", contentStartX + 10, currentY + 20);
        }
    }
	
	// 🔍 カーソル形状の制御（ボタンの上にマウスがあれば指マークにする）
    if (typeof canvas !== 'undefined' && canvas && typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
        let isHoveringFriendButton = false;

        if (typeof requestButtonHitboxes !== 'undefined' && Array.isArray(requestButtonHitboxes)) {
            isHoveringFriendButton = requestButtonHitboxes.some(box => 
                mouseX >= box.x && mouseX <= box.x + box.w &&
                mouseY >= box.y && mouseY <= box.y + box.h
            );
        }

        // フレンドウィンドウの範囲内かつボタン上にある場合のみポインターにする
        const win = gameWindows.friend;
        const isMouseInWindow = (mouseX >= win.x && mouseX <= win.x + win.w && mouseY >= win.y && mouseY <= win.y + win.h);

        if (isHoveringFriendButton) {
            canvas.style.cursor = 'pointer';
        } else if (isMouseInWindow) {
            canvas.style.cursor = 'default';
        }
    }
	
	console.log("🛠️ 現在登録されているヒットボックスの数:", typeof requestButtonHitboxes !== 'undefined' ? requestButtonHitboxes.length : "未定義");
}

// ============================================================
// 👥 フレンドウィンドウ専用のクリックリスナー（独立）
// ============================================================
canvas.addEventListener('click', (event) => {
    const win = gameWindows.friend;
    if (!win || !win.isOpen) return; // ウィンドウが閉じていれば何もしない

    const rect = canvas.getBoundingClientRect();
    
    // 🌟 スケールを掛けず、CSS表示サイズ上のそのままの座標（ボタンの描画位置と合わせる）
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;
    
    console.log("🖱️ クリック座標(CSS基準):", clickX, clickY);
    console.log("📦 現在のヒットボックス一覧:", requestButtonHitboxes);
    
    // ヒットテストと実行
    if (typeof requestButtonHitboxes !== 'undefined' && Array.isArray(requestButtonHitboxes)) {
        const clickedBox = requestButtonHitboxes.find(box => {
            const isHit = (clickX >= box.x && clickX <= box.x + box.w && clickY >= box.y && clickY <= box.y + box.h);
            console.log(`🔍 判定中: ボタン(x:${Math.round(box.x)}, y:${Math.round(box.y)}, w:${box.w}, h:${box.h}) → ヒット:${isHit}`);
            return isHit;
        });

        if (clickedBox) {
            console.log("🎯 【ヒット成功】詳細ボタンが押されました！");
            clickedBox.onClick(); // プロフィールを開く処理を実行！
        }
    }
});

// 📌 セクションヘッダー（見出し）を描画するヘルパー関数
function drawSectionHeader(title, count, x, y, width, bgColor, textColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, width, 22);
    
    ctx.strokeStyle = '#1b232f';
    ctx.strokeRect(x, y, width, 22);

    ctx.fillStyle = textColor;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${title} (${count})`, x + 8, y + 15);

    return y + 26; // 次のY座標を返す
}

// ============================================================
// 📌 1人分のフレンド行を描画するヘルパー関数（修正完了版）
// ============================================================
function drawFriendRow(friend, x, y, width, isOnline) {
    const rowHeight = 34;

    // 行の背景
    ctx.fillStyle = isOnline ? '#182432' : '#141820';
    ctx.fillRect(x, y, width, rowHeight - 3);

    ctx.strokeStyle = isOnline ? '#243447' : '#1b222d';
    ctx.strokeRect(x, y, width, rowHeight - 3);

    const centerY = y + (rowHeight - 3) / 2;

    // 1. ステータスインジケーター（オンライン・オフラインのドット）
    const dotX = x + 12;
    ctx.fillStyle = isOnline ? '#00ff88' : '#555555';
    ctx.fillRect(dotX - 3, centerY - 3, 6, 6);
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(dotX - 3, centerY - 3, 6, 6);

    // 2. チャンネル番号（オンラインの場合のみ表示）
    if (isOnline) {
        ctx.font = '10px Arial';
        ctx.fillStyle = '#7dd3fc';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const channelNum = friend.channel !== undefined ? friend.channel : 1;
        ctx.fillText(`CH.${channelNum}`, x + 26, centerY);
    }

    // 3. レベル表記（存在する場合：オンライン・オフライン両方で表示）
    const rawLevel =
        friend.level !== undefined
            ? friend.level
            : (friend.lv !== undefined
                ? friend.lv
                : (friend.player_level !== undefined
                    ? friend.player_level
                    : (friend.stats && friend.stats.level !== undefined ? friend.stats.level : null)));
    const playerLevel = (rawLevel !== null && rawLevel !== undefined && String(rawLevel).trim() !== '') ? rawLevel : null;

    if (playerLevel !== null) {
        ctx.font = '10px Arial';
        ctx.fillStyle = isOnline ? '#fde047' : '#94a3b8';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Lv.${playerLevel}`, x + (isOnline ? 68 : 26), centerY);
    }

    // 🐾 アニマル名の解決
    let animalLabel = "";
    if (friend.animalName && friend.animalName !== "なし") {
        animalLabel = String(friend.animalName);
    } else {
        const rawModelId =
            friend.model_id !== undefined && friend.model_id !== null
                ? friend.model_id
                : (friend.animal_id !== undefined && friend.animal_id !== null ? friend.animal_id : "");

        if (typeof ANIMAL_MAP !== 'undefined' && ANIMAL_MAP[String(rawModelId)] !== undefined) {
            const mapped = ANIMAL_MAP[String(rawModelId)];
            if (mapped && mapped !== "なし") animalLabel = String(mapped);
        } else if (rawModelId !== "" && String(rawModelId).trim() !== "") {
            animalLabel = `ID:${rawModelId}`;
        }
    }

    // 「詳細」ボタンの座標を先に算出（名前＋アニマルの右端制限に使う）
    const btnW = 46;
    const btnH = 18;
    const btnX = x + width - btnW - 6;
    const btnY = centerY - (btnH / 2);

    // 4. ユーザー名（＋右横にアニマル種別）
    const userName = friend.username || friend.name || "Player";
    let nameX = x + 26;
    if (isOnline && playerLevel !== null) {
        nameX = x + 105;
    } else if (isOnline || playerLevel !== null) {
        nameX = x + 72;
    }
    const maxTextAreaWidth = Math.max(40, btnX - nameX - 8);

    ctx.save();
    ctx.font = isOnline ? 'bold 11px Arial' : '11px Arial';
    ctx.fillStyle = isOnline ? '#ffffff' : '#8899aa';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    let displayName = userName;
    let displayAnimalText = animalLabel ? ` [${animalLabel}]` : "";

    ctx.font = isOnline ? 'bold 10px Arial' : '10px Arial';
    const animalTextWidth = displayAnimalText ? ctx.measureText(displayAnimalText).width : 0;

    ctx.font = isOnline ? 'bold 11px Arial' : '11px Arial';
    const maxNameWidth = Math.max(24, maxTextAreaWidth - animalTextWidth);
    let nameWidth = ctx.measureText(displayName).width;

    if (nameWidth > maxNameWidth) {
        while (displayName.length > 1 && ctx.measureText(displayName + "…").width > maxNameWidth) {
            displayName = displayName.slice(0, -1);
        }
        displayName += "…";
        nameWidth = ctx.measureText(displayName).width;
    }

    ctx.fillText(displayName, nameX, centerY);

    if (displayAnimalText && nameWidth + animalTextWidth <= maxTextAreaWidth) {
        ctx.font = isOnline ? 'bold 10px Arial' : '10px Arial';
        ctx.fillStyle = isOnline ? '#fde047' : '#94a3b8';
        ctx.fillText(displayAnimalText, nameX + nameWidth, centerY + 0.5);
    }
    ctx.restore();

    // 5. 「詳細」ボタン（右側に配置）
    ctx.fillStyle = isOnline ? '#2b5078' : '#2d3748';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    
    ctx.strokeStyle = isOnline ? '#4a7bb0' : '#4a5568';
    ctx.beginPath();
    ctx.moveTo(btnX, btnY + btnH); ctx.lineTo(btnX, btnY); ctx.lineTo(btnX + btnW, btnY);
    ctx.stroke();
    ctx.strokeStyle = isOnline ? '#15283c' : '#1a202c';
    ctx.beginPath();
    ctx.moveTo(btnX + btnW, btnY); ctx.lineTo(btnX + btnW, btnY + btnH); ctx.lineTo(btnX, btnY + btnH);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('詳細', btnX + 11, btnY + 13);

    // 🌟 【最重要】ここでヒットボックスを登録する！
    if (typeof requestButtonHitboxes !== 'undefined') {
        requestButtonHitboxes.push({
            x: btnX,
            y: btnY,
            w: btnW,
            h: btnH,
            onClick: () => {
                console.log(`🎯 ${friend.username} の詳細ボタンがクリックされました！`);

                // ============================================================
                // 🕵️‍♂️ フレンドデータ・ガチガチデバッグ行
                // ============================================================
                console.group("🐾 [DEBUG] フレンド詳細クリック・データ構造チェック");
                console.log("1.渡された friend オブジェクト全体:", friend);
                console.log("2.ID系チェック (id / dbId / userId):", friend.id, friend.dbId, friend.userId);
                console.log("3.名前系チェック (username / name):", friend.username, friend.name);
                console.log("4.アニマル・ペット関連:", friend.animal, friend.pet, friend.animal_id);
                console.log("5.装備・アバター関連:", friend.equipment, friend.avatar, friend.model_id);
                console.log("6.保持している全キー一覧:", Object.keys(friend));
                console.groupEnd();
                // ============================================================

                // 作成した共通関数を呼び出す
                if (typeof openPlayerProfile === 'function') {
                    openPlayerProfile(friend);
                } else {
                    console.error("❌ エラー: openPlayerProfile 関数が見つかりません！");
                }
            }
        });
    }

    return y + rowHeight;
}

// 📌 申請行（受信・送信）を描画するヘルパー関数
function drawRequestRow(request, x, y, width) {
    const rowHeight = 34;

    // 背景
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(x, y, width, rowHeight - 3);
    ctx.strokeStyle = '#3a322b';
    ctx.strokeRect(x, y, width, rowHeight - 3);

    const centerY = y + (rowHeight - 3) / 2;
    const isSent = (request.type === 'sent');

    if (isSent) {
        // --- 📤 「自分が送った申請（申請中）」の場合 ---
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(x + 8, centerY - 8, 48, 16);
        ctx.strokeStyle = '#2d3748';
        ctx.strokeRect(x + 8, centerY - 8, 48, 16);

        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('申請中', x + 32, centerY + 1);

        ctx.font = '11px Arial';
        ctx.fillStyle = '#cbd5e0';
        ctx.textAlign = 'left';
        ctx.fillText(request.username + " へ申請中...", x + 62, centerY + 1);

        // 「取消」ボタン
        const btnW = 52;
        const btnH = 18;
        const cancelBtnX = x + width - btnW - 6;
        const cancelBtnY = centerY - (btnH / 2);

        ctx.fillStyle = '#4a5568';
        ctx.fillRect(cancelBtnX, cancelBtnY, btnW, btnH);
        ctx.strokeStyle = '#718096';
        ctx.strokeRect(cancelBtnX, cancelBtnY, btnW, btnH);

        ctx.fillStyle = '#ffffff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('取消', cancelBtnX + (btnW / 2), centerY + 1);

        // 🌟 【ここを追加】「取消」ボタンの位置を箱に記録する
        requestButtonHitboxes.push({
            x: cancelBtnX,
            y: cancelBtnY,
            w: btnW,
            h: btnH,
            action: 'cancel',
            receiverId: request.receiverId
        });

    } else {
        // --- 📥 「相手から届いた申請（申請受信）」の場合 ---
        ctx.fillStyle = '#d69e2e';
        ctx.fillRect(x + 8, centerY - 8, 48, 16);
        ctx.strokeStyle = '#b7791f';
        ctx.strokeRect(x + 8, centerY - 8, 48, 16);

        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('申請受信', x + 32, centerY + 1);

        ctx.font = 'bold 11px Arial';
        ctx.fillStyle = '#fbd38d';
        ctx.textAlign = 'left';
        ctx.fillText(request.username, x + 62, centerY + 1);

        const btnW = 38;
        const btnH = 18;
        
        // 拒否ボタン
        const rejectBtnX = x + width - btnW - 6;
        const rejectBtnY = centerY - (btnH / 2);
        ctx.fillStyle = '#742a2a';
        ctx.fillRect(rejectBtnX, rejectBtnY, btnW, btnH);
        ctx.strokeStyle = '#9b2c2c';
        ctx.strokeRect(rejectBtnX, rejectBtnY, btnW, btnH);

        ctx.fillStyle = '#ffffff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('拒否', rejectBtnX + (btnW / 2), centerY + 1);

        // 承認ボタン
        const acceptBtnX = rejectBtnX - btnW - 4;
        const acceptBtnY = centerY - (btnH / 2);
        ctx.fillStyle = '#276749';
        ctx.fillRect(acceptBtnX, acceptBtnY, btnW, btnH);
        ctx.strokeStyle = '#2f855a';
        ctx.strokeRect(acceptBtnX, acceptBtnY, btnW, btnH);

        ctx.fillStyle = '#ffffff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('承認', acceptBtnX + (btnW / 2), centerY + 1);

        // 🌟 【ここを追加】「承認」ボタンの位置を箱に記録する
        requestButtonHitboxes.push({
            x: acceptBtnX,
            y: acceptBtnY,
            w: btnW,
            h: btnH,
            action: 'accept',
            senderId: request.senderId
        });

        // 🌟 【ここを追加】「拒否」ボタンの位置を箱に記録する
        requestButtonHitboxes.push({
            x: rejectBtnX,
            y: rejectBtnY,
            w: btnW,
            h: btnH,
            action: 'reject',
            senderId: request.senderId
        });
    }

    return y + rowHeight;
}

// 📌 フレンドがいない場合のプレースホルダー行
function drawEmptyRow(text, x, y, width) {
    const rowHeight = 26;
    ctx.fillStyle = '#161b22';
    ctx.fillRect(x, y, width, rowHeight - 2);

    ctx.fillStyle = '#667788';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x + 12, y + 17);

    return y + rowHeight;
}

// 🌟 画面（キャンバス）がクリックされたときの処理
canvas.addEventListener('click', (event) => {
    // フレンドウィンドウが開いていないなら何もしない
    if (!gameWindows.friend || !gameWindows.friend.isOpen) return;

    // クリックされた位置（キャンバス上の座標）を計算
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // 覚えているすべてのボタンの位置をチェックする
    for (const box of requestButtonHitboxes) {
        // もしクリックされた位置がボタンの範囲内だったら
        if (mouseX >= box.x && mouseX <= box.x + box.w &&
            mouseY >= box.y && mouseY <= box.y + box.h) {
            
            // アクションに応じてサーバーへ信号を送る
            if (box.action === 'accept') {
                console.log(`📤 承認ボタンクリック: senderId = ${box.senderId}`);
                socket.emit('accept_friend_request', { senderId: box.senderId });
            } 
            else if (box.action === 'reject') {
                console.log(`📤 拒否ボタンクリック: senderId = ${box.senderId}`);
                socket.emit('reject_friend_request', { senderId: box.senderId });
            } 
            else if (box.action === 'cancel') {
                console.log(`📤 取消ボタンクリック: receiverId = ${box.receiverId}`);
                socket.emit('cancel_friend_request', { receiverId: box.receiverId });
            }
            
            break; // 1つ見つかったらループを抜ける
        }
    }
});

function drawPartyWindow() {
    const win = gameWindows.party;
    if (!win.isOpen) return;
    drawSimpleWindow("⚔️ Party", win.x, win.y, win.w, win.h);
}

function drawLibraryWindow() {
    const win = gameWindows.library;
    if (!win.isOpen) return;
    
    // 1. ウィンドウの基本枠を描画
    drawSimpleWindow("📚 Library", win.x, win.y, win.w, win.h);

    // 2. ボタン3つ用のレイアウト設定（長めのテキストに合わせて幅とすき間を調整）
    const btnW = 102;   // ボタンの幅
    const btnH = 34;    // ボタンの高さ
    const spacing = 6;  // ボタン同士のすき間
    const totalW = (btnW * 3) + (spacing * 2);
    
    // ウィンドウの中央に3つのボタンを配置するための開始X座標
    const startX = win.x + (win.w - totalW) / 2;
    const btnY = win.y + win.h - 60; // ウィンドウの下部から少し上

    // ----------------------------------------------------
    // ボタン①：「本を探す」
    // ----------------------------------------------------
    const searchX = startX;
    drawStyledButton(searchX, btnY, btnW, btnH, '📖 本を探す');

    // ----------------------------------------------------
    // ボタン②：「シリーズから探す」
    // ----------------------------------------------------
    const seriesX = startX + btnW + spacing;
    drawStyledButton(seriesX, btnY, btnW, btnH, '📚 シリーズから探す');

    // ----------------------------------------------------
    // ボタン③：「寄稿する」
    // ----------------------------------------------------
    const contributeX = startX + (btnW + spacing) * 2;
    drawStyledButton(contributeX, btnY, btnW, btnH, '✍️ 寄稿する');
}

// 💡 共通のボタン描画用ヘルパー関数（コードをスッキリさせるため）
function drawStyledButton(x, y, w, h, text) {
    ctx.save();

    // ボタンの背景グラデーション
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(30, 41, 59, 0.85)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');

    const r = 6;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, w, h, r);
    } else {
        ctx.rect(x, y, w, h);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // ボタンの枠線
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // ボタンの文字
    ctx.fillStyle = '#60a5fa';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2);

    ctx.restore();
}

function drawGalleryWindow() {
    const win = gameWindows.gallery;
    if (!win.isOpen) return;
    
    // 1. ウィンドウの基本枠を描画
    drawSimpleWindow("🖼 Gallery", win.x, win.y, win.w, win.h);

    // 2. ボタン2つ用のレイアウト設定（ウィンドウの下部付近に横並び）
    const btnW = 120;   // ボタンの幅
    const btnH = 34;    // ボタンの高さ
    const spacing = 10; // ボタン同士のすき間
    const totalW = (btnW * 2) + spacing;
    
    // ウィンドウの中央に2つのボタンを配置するための開始X座標
    const startX = win.x + (win.w - totalW) / 2;
    const btnY = win.y + win.h - 60; // ウィンドウの下部から少し上

    // ----------------------------------------------------
    // ボタン①：「寄贈したイメージ」
    // ----------------------------------------------------
    const listX = startX;
    drawStyledButton(listX, btnY, btnW, btnH, '🖼 寄贈したイメージ');

    // ----------------------------------------------------
    // ボタン②：「寄贈する」
    // ----------------------------------------------------
    const donateX = startX + btnW + spacing;
    drawStyledButton(donateX, btnY, btnW, btnH, '🎁 寄贈する');
}

function drawTradeWindow() {
    const win = gameWindows.trade;
    if (!win.isOpen) return;
    drawSimpleWindow("🤝 Trade", win.x, win.y, win.w, win.h);
}

// --- ⚙️ システム・ログ・通知系 ---
function drawLogWindow() {
    const win = gameWindows.log;
    if (!win.isOpen) return;
    drawSimpleWindow("📝 System Log", win.x, win.y, win.w, win.h);
}

function drawEventWindow() {
    const win = gameWindows.event;
    if (!win.isOpen) return;
    
    // 1. ウィンドウの基本枠を描画
    drawSimpleWindow("🎁 Event", win.x, win.y, win.w, win.h);

    // 2. 「開催中のイベント」ボタンのレイアウト計算（少し長めのテキストに合わせて幅を調整）
    const btnW = 140;
    const btnH = 34;
    const btnX = win.x + (win.w - btnW) / 2; // ウィンドウの中央
    const btnY = win.y + win.h - 60;          // ウィンドウの下部から少し上

    // 共通のボタン描画関数を使用
    drawStyledButton(btnX, btnY, btnW, btnH, '📅 開催中のイベント');
}

// ============================================================
// 🔄 キーコンフィグをデフォルト初期状態にリセットする関数
// ============================================================
function resetKeyConfigToDefault() {
    if (!confirm("キーコンフィグを初期状態に戻しますか？")) {
        return;
    }

    // 🌟 あなたの定義している正式な初期配置マスターデータ
    const defaultKeyConfig = {
        pickup:      { label: '拾う',        key: 'pickup',    keyName: 'Z' },
        attack:      { label: '攻撃',        key: 'attack',    keyName: 'X' },
        jump:        { label: 'ジャンプ',    key: 'jump',      keyName: 'C' },
        
        status:      { label: 'ステータス',    key: 's', keyName: 'S' },
        equipment:   { label: '装備',          key: 'e', keyName: 'E' },
        inventory:   { label: 'インベントリ',    key: 'i', keyName: 'I' },
        skill:       { label: 'スキル',        key: 'k', keyName: 'K' },
        avatar:      { label: 'アバター',      key: 'a', keyName: 'A' },
        upgrade:     { label: 'アップグレード', key: 'u', keyName: 'U' },
        quest:       { label: 'クエスト',      key: 'q', keyName: 'Q' },
        worldmap:    { label: 'ワールドマップ', key: 'w', keyName: 'W' },
        minimap:     { label: 'ミニマップ',    key: 'm', keyName: 'M' },
        journal:     { label: '日記',          key: 'j', keyName: 'J' },
        book:        { label: 'ブック',        key: 'b', keyName: 'B' },
        guild:       { label: 'ギルド',        key: 'g', keyName: 'G' },
        friend:      { label: 'フレンドリスト', key: 'f', keyName: 'F' },
        party:       { label: 'パーティ',      key: 'p', keyName: 'P' },
        trade:       { label: 'トレード',      key: 't', keyName: 'T' },
        log:         { label: 'ログ',          key: 'l', keyName: 'L' },
        event:       { label: 'イベント',      key: 'n', keyName: null }, // 最初からプール
        options:     { label: 'オプション',    key: 'o', keyName: 'O' },
        help:        { label: 'ヘルプ',        key: 'h', keyName: 'H' }
    };

    // 1. 現在のコンフィグを初期状態のコピーで上書きリセット
    currentKeyConfig = JSON.parse(JSON.stringify(defaultKeyConfig));

    // 2. 予備ボックス（プール）を再初期化する
    if (typeof initKeyConfigPool === 'function') {
        initKeyConfigPool();
    }

    // 3. 画面を再描画し、操作マッピングを更新する
    if (typeof renderKeyboard === 'function') renderKeyboard();
    if (typeof renderPool === 'function') renderPool();
    if (typeof updateKeyMapFromConfig === 'function') updateKeyMapFromConfig();

    // 4. 即座にサーバーへセーブを走らせてデータベース側も同期する
    if (typeof saveGameData === 'function') {
        saveGameData();
    }

    console.log("🔄 キーコンフィグをデフォルトに初期化しました");
    alert("キーコンフィグを初期状態に戻しました！");
}

// ============================================================
// 🌟 プール配列の安全な初期化（二重宣言を防ぐため let はつけない）
// ============================================================
//if (typeof poolActions === 'undefined') {
//    var poolActions = [];
//}

// ============================================================
// 🌟 プール配列の安全な初期化（重複を完全に防ぐ版）
// ============================================================
function initKeyConfigPool() {
    poolActions = []; // 既存の中身をクリアして再構築
    
    // 💡 すでにプールに追加したアクションの重複を防ぐためのセット
    const seenActionKeys = new Set();

    for (const [actionKey, config] of Object.entries(currentKeyConfig)) {
        // キー名が割り当てられておらず、かつまだプールに追加されていない場合のみ追加
        if ((!config.keyName || config.keyName === '') && !seenActionKeys.has(actionKey)) {
            seenActionKeys.add(actionKey);
            poolActions.push({
                actionKey: actionKey,
                label: config.label
            });
        }
    }
}

// 起動時に必ずプールを作る
initKeyConfigPool();

let waitingForKeyChange = null; 
let isKeyConfigOpen = false;
let optionsHitAreas = [];

// ============================================================
// 💡 確実に安全に keyMap を初期化・更新する関数
// ============================================================
function updateKeyMapFromConfig() {
    if (typeof window.keyMap !== 'object' || window.keyMap === null) {
        window.keyMap = {};
    } else {
        for (const k in window.keyMap) {
            delete window.keyMap[k];
        }
    }

    for (const [actionKey, config] of Object.entries(currentKeyConfig)) {
        if (config && config.keyName) {
            window.keyMap[config.keyName.toLowerCase()] = actionKey;
        }
    }
    
    console.log("🔄 keyMap が現在のコンフィグから更新されました:", window.keyMap);
}

// グローバルスコープにも keyMap を紐付け
if (typeof window.keyMap === 'undefined') {
    window.keyMap = {};
}

// 初回起動時にマッピングを作成
updateKeyMapFromConfig();

// ============================================================
// :::DRAW_OPTIONS_WINDOW::: ⚙️ 黄金＆ダーク仕様オプション画面（右側はみ出し完全防止版）
// ============================================================
function drawOptionsWindow() {
    const win = gameWindows.options;
    if (!win.isOpen) return;

    const targetCtx = typeof ctx !== 'undefined' ? ctx : (window.ctx || null);
    if (!targetCtx) return;

    targetCtx.save();
    drawSimpleWindow("⚙️ Options", win.x, win.y, win.w, win.h);
    optionsHitAreas = [];

    // --- 【サブ画面：キーコンフィグ設定画面】 ---
    if (isKeyConfigOpen) {
        targetCtx.textAlign = "left";
        targetCtx.textBaseline = "top";
        targetCtx.font = "12px 'MS PGothic', sans-serif";

        let startY = win.y + 30;
        const startX = win.x + 12;
        const rowW = win.w - 24; 

        targetCtx.fillStyle = "#fbbf24";
        targetCtx.fillText("【 キーコンフィグ設定 】", startX, startY);
        startY += 18;

        if (waitingForKeyChange) {
            targetCtx.fillStyle = "#ef4444";
            targetCtx.fillText("変更するキーを押してください...", startX, startY);
        } else {
            targetCtx.fillStyle = "#94a3b8";
            targetCtx.fillText("変更したい項目をクリックしてね", startX, startY);
        }
        startY += 16;

        for (const [actionKey, config] of Object.entries(currentKeyConfig)) {
            targetCtx.fillStyle = "rgba(30, 41, 59, 0.8)";
            targetCtx.strokeStyle = "rgba(251, 191, 36, 0.3)";
            targetCtx.lineWidth = 1;
            
            const rowX = startX;
            const rowY = startY;
            const rowH = 19; 

            if (targetCtx.roundRect) {
                targetCtx.beginPath();
                targetCtx.roundRect(rowX, rowY, rowW, rowH, 3);
                targetCtx.fill();
                targetCtx.stroke();
            } else {
                targetCtx.fillRect(rowX, rowY, rowW, rowH);
                targetCtx.strokeRect(rowX, rowY, rowW, rowH);
            }

            // 🌟 【右側のはみ出し対策】キーボックスのサイズと配置を固定し、ラベルの描画最大幅を制限する
            const keyBoxW = 45;
            const keyBoxH = 13;
            const keyBoxX = rowX + rowW - keyBoxW - 6; // 右端から綺麗に配置
            const keyBoxY = rowY + 3;

            // ラベルがキーボックスに重ならないよう、描画幅の限界（Max Width）を設定するか文字を切り詰める配慮
            targetCtx.fillStyle = "#ffffff";
            
            // canvasで文字が右側のキーボックスに被らないように安全マージン（キーボックスの手前まで）を計算
            const maxLabelWidth = (keyBoxX - 6) - (rowX + 6);
            
            // もし文字が長すぎる場合に備えて、必要なら安全にレンダリング
            targetCtx.save();
            targetCtx.beginPath();
            targetCtx.rect(rowX + 6, rowY + 4, maxLabelWidth, rowH - 4);
            targetCtx.clip(); // 萬が一はみ出しそうになってもこの領域でクリップしてブロックする
            
            targetCtx.fillText(config.label, rowX + 6, rowY + 4);
            targetCtx.restore();

            // 🌟 キー表示ボックス
            targetCtx.fillStyle = (waitingForKeyChange === actionKey) ? "#ef4444" : "rgba(15, 23, 42, 0.9)";
            targetCtx.strokeStyle = "#fbbf24";
            targetCtx.strokeRect(keyBoxX, keyBoxY, keyBoxW, keyBoxH);
            targetCtx.fillRect(keyBoxX, keyBoxY, keyBoxW, keyBoxH);

            targetCtx.fillStyle = "#fbbf24";
            targetCtx.textAlign = "center";
            targetCtx.fillText(config.keyName, keyBoxX + keyBoxW / 2, keyBoxY + 2);
            targetCtx.textAlign = "left";

            optionsHitAreas.push({
                type: 'keyConfigItem',
                action: actionKey,
                x: rowX, y: rowY, w: rowW, h: rowH
            });

            startY += 21; 
        }

        const backBtnX = win.x + 12;
        const backBtnY = win.y + win.h - 28;
        const backBtnW = 60;
        const backBtnH = 20;

        targetCtx.fillStyle = "rgba(71, 85, 105, 0.9)";
        targetCtx.strokeStyle = "#94a3b8";
        targetCtx.strokeRect(backBtnX, backBtnY, backBtnW, backBtnH);
        targetCtx.fillRect(backBtnX, backBtnY, backBtnW, backBtnH);
        targetCtx.fillStyle = "#ffffff";
        targetCtx.textAlign = "center";
        targetCtx.fillText("◀ 戻る", backBtnX + backBtnW / 2, backBtnY + 4);

        optionsHitAreas.push({
            type: 'backToOptions',
            x: backBtnX, y: backBtnY, w: backBtnW, h: backBtnH
        });

        targetCtx.restore();
        return;
    }

    // --- 【通常オプション画面（黄金＆ダーク仕様）】 ---
    targetCtx.textAlign = "left";
    targetCtx.textBaseline = "top";
    targetCtx.font = "12px 'MS PGothic', sans-serif";

    const startX = win.x + 15;
    let currentY = win.y + 40;

    const panelW = win.w - 30;
    const panelH = 55;

    targetCtx.fillStyle = "rgba(15, 23, 42, 0.85)";
    targetCtx.strokeStyle = "#fbbf24";
    targetCtx.lineWidth = 1.5;

    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(startX, currentY, panelW, panelH, 6);
        targetCtx.fill();
        targetCtx.stroke();
    } else {
        targetCtx.fillRect(startX, currentY, panelW, panelH);
        targetCtx.strokeRect(startX, currentY, panelW, panelH);
    }

    targetCtx.fillStyle = "#fbbf24";
    targetCtx.font = "bold 11px 'MS PGothic', sans-serif";
    targetCtx.fillText("🔗 Wiki連携キー", startX + 10, currentY + 8);

    targetCtx.fillStyle = "#f8fafc";
    targetCtx.font = "12px 'MS PGothic', sans-serif";
    const wikiIdText = win.wikiId || "読み込み中...";
    targetCtx.fillText(wikiIdText, startX + 10, currentY + 28);

    const copyBtnW = 60;
    const copyBtnH = 22;
    const copyBtnX = startX + panelW - copyBtnW - 8;
    const copyBtnY = currentY + 24;

    const isCopied = win.copySuccess;

    targetCtx.fillStyle = isCopied ? "#15803d" : "#b45309"; 
    targetCtx.strokeStyle = isCopied ? "#4ade80" : "#fde047"; 
    targetCtx.lineWidth = 1;

    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(copyBtnX, copyBtnY, copyBtnW, copyBtnH, 4);
        targetCtx.fill();
        targetCtx.stroke();
    } else {
        targetCtx.fillRect(copyBtnX, copyBtnY, copyBtnW, copyBtnH);
        targetCtx.strokeRect(copyBtnX, copyBtnY, copyBtnW, copyBtnH);
    }

    targetCtx.fillStyle = "#ffffff";
    targetCtx.font = "bold 11px 'MS PGothic', sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.fillText(isCopied ? "✨ 完了！" : "📋 コピー", copyBtnX + copyBtnW / 2, copyBtnY + 5);
    targetCtx.textAlign = "left";

    optionsHitAreas.push({
        type: 'copyWikiId',
        x: copyBtnX, y: copyBtnY, w: copyBtnW, h: copyBtnH
    });

    currentY += panelH + 15;

    const cfgBtnX = startX;
    const cfgBtnY = currentY;
    const cfgBtnW = panelW;
    const cfgBtnH = 34;

    targetCtx.fillStyle = "rgba(30, 41, 59, 0.95)";
    targetCtx.strokeStyle = "rgba(251, 191, 36, 0.5)";
    targetCtx.lineWidth = 1;

    if (targetCtx.roundRect) {
        targetCtx.beginPath();
        targetCtx.roundRect(cfgBtnX, cfgBtnY, cfgBtnW, cfgBtnH, 6);
        targetCtx.fill();
        targetCtx.stroke();
    } else {
        targetCtx.fillRect(cfgBtnX, cfgBtnY, cfgBtnW, cfgBtnH);
        targetCtx.strokeRect(cfgBtnX, cfgBtnY, cfgBtnW, cfgBtnH);
    }

    targetCtx.fillStyle = "#38bdf8";
    targetCtx.font = "bold 12px 'MS PGothic', sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.fillText("⌨ キーボードコンフィグ設定", cfgBtnX + cfgBtnW / 2, cfgBtnY + 10);

    optionsHitAreas.push({
        type: 'openKeyConfig',
        x: cfgBtnX, y: cfgBtnY, w: cfgBtnW, h: cfgBtnH
    });

    targetCtx.restore();
}

// ============================================================
// :::OPTIONS_CLICK_HANDLER::: 🖱 オプション画面のクリック処理（デバッグ版）
// ============================================================
function handleOptionsClick(clickX, clickY) {
    const win = gameWindows.options;
    if (!win.isOpen) return false;

    // 🌟 クリック位置と現在のヒットエリアの数をコンソールに出力
    console.log(`【クリック検出】 X: ${clickX}, Y: ${clickY}`);
    console.log("現在の登録ヒットエリア数:", optionsHitAreas.length);

    // HTMLモーダルの要素を取得しておく
    const keyConfigModal = document.getElementById('keyconfig-modal');

    for (const area of optionsHitAreas) {
        if (clickX >= area.x && clickX <= area.x + area.w &&
            clickY >= area.y && clickY <= area.y + area.h) {
            
            console.log(`🎯 ヒットしました！ エリアタイプ: [${area.type}]`);

            if (area.type === 'openKeyConfig') {
                console.log("【デバッグ】キーコンフィグボタンが押されました！");
                isKeyConfigOpen = true;
                
                if (keyConfigModal) {
                    console.log("【デバッグ】モーダル要素を発見しました！");
                    keyConfigModal.style.display = 'block';
                } else {
                    console.error("【エラー】'keyconfig-modal' が見つかりません！");
                }
                
                renderKeyboard();
                return true;

            } else if (area.type === 'backToOptions') {
                console.log("【デバッグ】「戻る」ボタンが押されました");
                isKeyConfigOpen = false;
                waitingForKeyChange = null;

                if (keyConfigModal) keyConfigModal.style.display = 'none';
                return true;

            } else if (area.type === 'keyConfigItem') {
                console.log("【デバッグ】個別のキー設定項目がクリックされました:", area.action);
                waitingForKeyChange = area.action;
                return true;

            } else if (area.type === 'copyWikiId') {
                console.log("【デバッグ】Wiki IDコピーボタンが押されました");
                if (win.wikiId && navigator.clipboard) {
                    navigator.clipboard.writeText(win.wikiId).then(() => {
                        win.copySuccess = true;
                        if (win.copyTimer) clearTimeout(win.copyTimer);
                        win.copyTimer = setTimeout(() => {
                            win.copySuccess = false;
                        }, 1500);
                    }).catch(err => {
                        console.error("コピーに失敗しました:", err);
                    });
                }
                return true;
            }
        }
    }
    
    console.log("⚠️ どのヒットエリアにも当たりませんでした。");
    return false;
}

function drawHelpWindow() {
    const win = gameWindows.help;
    if (!win.isOpen) return;
    drawSimpleWindow("❓ Help", win.x, win.y, win.w, win.h);
}

// --- 🌟 特殊・予約枠 ---
function drawExtraWindow() {
    const win = gameWindows.extra;
    if (!win.isOpen) return;
    drawSimpleWindow("✨ Extra", win.x, win.y, win.w, win.h);
}

function drawReservedDWindow() {
    const win = gameWindows.reserved_d;
    if (!win.isOpen) return;
    drawSimpleWindow("🛠️ Reserved (D)", win.x, win.y, win.w, win.h);
}

function drawReservedVWindow() {
    const win = gameWindows.reserved_v;
    if (!win.isOpen) return;
    drawSimpleWindow("🛠️ Reserved (V)", win.x, win.y, win.w, win.h);
}

// ============================================================
// :::CREATE_CHAR_SELECTOR::: 🎭 キャラクター選択画面の動的構築
// ============================================================
/**
 * 役割：
 * - UI構築：radial-gradient を用いたスタイリッシュなオーバーレイの生成
 * - アニメーション管理：各キャラクターボタンの個別アニメーション（setInterval）の実行と停止
 * - リソース最適化：各キャラのIdleフレーム（20枚）を事前にプリロード
 * - インタラクション：マウスホバー時のスケール拡大・発光演出
 * - フロー制御：ログイン情報を統合し、キャラクター情報をサーバーへ直接送信してゲームを開始
 */
const createCharSelector = () => {
    const overlay = document.createElement('div');
    overlay.id = 'char-selector-overlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: radial-gradient(circle, #222 0%, #050505 100%);
        display: flex; flex-direction: column;
        align-items: center; justify-content: center; z-index: 10000;
    `;

    const title = document.createElement('h2');
    title.innerText = "CHARACTER SELECT"; 
    title.style.cssText = "color: #fff; margin-bottom: 40px; font-family: sans-serif; letter-spacing: 6px; text-shadow: 0 0 10px rgba(0,255,204,0.5); font-weight: lighter;";
    overlay.appendChild(title);

    const grid = document.createElement('div');
    grid.style.cssText = `
        display: grid; grid-template-columns: repeat(4, 110px);
        grid-template-rows: repeat(4, 110px); gap: 20px;
    `;

    const animTimers = [];

    for (let i = 1; i <= 16; i++) {
        const btn = document.createElement('button');
        const folderIdStr = String(i - 1).padStart(2, '0'); 
        const displayNumStr = String(i).padStart(2, '0'); 
        const charFileNameId = "01"; 

        let currentFrame = 0;
        const totalFrames = 20;

        const getIdlePath = (frame) => {
            const frameStr = String(frame).padStart(2, '0');
            return `${IMAGE_DOMAIN}char_assets/${folderIdStr}/01/Idle/Characters-Character${charFileNameId}-Idle_${frameStr}.png`;
        };

        const preloadLinks = [];
        for (let f = 0; f < totalFrames; f++) {
            const img = new Image();
            img.src = getIdlePath(f);
            preloadLinks.push(img);
        }

        const nameTag = document.createElement('div');
        nameTag.innerText = `Chara ${displayNumStr}`; 
        nameTag.style.cssText = `
            position: absolute; top: 8px; left: 0; width: 100%;
            color: #888; font-size: 11px; text-align: center;
            transition: all 0.3s; font-family: 'Courier New', monospace;
            letter-spacing: 1px;
            z-index: 10;
        `;

        btn.style.cssText = `
            position: relative;
            width: 100%; height: 100%; cursor: pointer; 
            border: 1px solid #333; 
            background-color: rgba(30, 30, 30, 0.8); 
            transition: all 0.3s ease; border-radius: 8px;
            overflow: hidden;
            background-image: url('${getIdlePath(0)}');
            background-size: 180%;
            background-repeat: no-repeat;
            background-position: center bottom;
            image-rendering: pixelated;
            box-shadow: inset 0 0 15px rgba(0,0,0,0.6);
        `;

        const timer = setInterval(() => {
            currentFrame = (currentFrame + 1) % totalFrames;
            btn.style.backgroundImage = `url('${preloadLinks[currentFrame].src}')`;
        }, 100);
        animTimers.push(timer);

        btn.onmouseover = () => { 
            btn.style.backgroundColor = "#444"; 
            btn.style.borderColor = "#00ffcc";
            btn.style.transform = "scale(1.1) translateY(-5px)";
            btn.style.boxShadow = "0 5px 15px rgba(0, 255, 204, 0.3)";
            btn.style.backgroundSize = "200%";
            nameTag.style.color = "#00ffcc";
            nameTag.style.transform = "scale(1.1)";
        };

        btn.onmouseout = () => { 
            btn.style.backgroundColor = "rgba(30, 30, 30, 0.8)"; 
            btn.style.borderColor = "#333";
            btn.style.transform = "scale(1.0) translateY(0)";
            btn.style.boxShadow = "inset 0 0 15px rgba(0,0,0,0.6)";
            btn.style.backgroundSize = "180%";
            nameTag.style.color = "#888";
            nameTag.style.transform = "scale(1.0)";
        };

        btn.onclick = () => {
    // すべてのアニメーションタイマーを停止
    animTimers.forEach(t => clearInterval(t));
    
    // 選択したモデルIDと、初期スタイルID「1」を渡す
    const selectedModelId = i - 1;
    const initialStyleId = 1; // 🌟 ここで明示的に定義
    
    console.log(`🎭 キャラクター選択: Model=${selectedModelId}, Style=${initialStyleId}`);

    // 関数へ渡す
    selectCharacterAndLogin(selectedModelId, initialStyleId);
    
    // オーバーレイを削除
    overlay.remove();
};

        btn.appendChild(nameTag);
        grid.appendChild(btn);
    }

    overlay.appendChild(grid);
    document.body.appendChild(overlay);
};

const createCharSelector2 = (currentModelId) => {
    const overlay = document.createElement('div');
    overlay.id = 'char-selector-overlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: radial-gradient(circle, #222 0%, #050505 100%);
        display: flex; flex-direction: column;
        align-items: center; justify-content: center; z-index: 10000;
    `;

    const title = document.createElement('h2');
    title.innerText = "CHARACTER STYLE SELECT"; 
    title.style.cssText = "color: #fff; margin-bottom: 40px; font-family: sans-serif; letter-spacing: 6px; text-shadow: 0 0 10px rgba(0,255,204,0.5); font-weight: lighter;";
    overlay.appendChild(title);

    const grid = document.createElement('div');
    grid.style.cssText = `
        display: grid; grid-template-columns: repeat(4, 110px);
        grid-template-rows: repeat(4, 110px); gap: 20px;
    `;

    const animTimers = [];

    for (let i = 1; i <= 15; i++) {
        const btn = document.createElement('button');
        const folderIdStr = String(i).padStart(2, '0'); 
        const displayNumStr = String(i).padStart(2, '0'); 
		const modelDir = String(currentModelId).padStart(2, '0');
        const charFileNameId = "01"; 

        let currentFrame = 0;
        const totalFrames = 20;

        const getIdlePath = (frame) => {
            const frameStr = String(frame).padStart(2, '0');
            //return `${IMAGE_DOMAIN}char_assets/${folderIdStr}/01/Idle/Characters-Character${charFileNameId}-Idle_${frameStr}.png`;
            return `${IMAGE_DOMAIN}char_assets/${modelDir}/${folderIdStr}/Idle/Characters-Character${folderIdStr}-Idle_${frameStr}.png`;
        };

        const preloadLinks = [];
        for (let f = 0; f < totalFrames; f++) {
            const img = new Image();
            img.src = getIdlePath(f);
            preloadLinks.push(img);
        }

        const nameTag = document.createElement('div');
        nameTag.innerText = `Chara ${displayNumStr}`; 
        nameTag.style.cssText = `
            position: absolute; top: 8px; left: 0; width: 100%;
            color: #888; font-size: 11px; text-align: center;
            transition: all 0.3s; font-family: 'Courier New', monospace;
            letter-spacing: 1px;
            z-index: 10;
        `;

        btn.style.cssText = `
            position: relative;
            width: 100%; height: 100%; cursor: pointer; 
            border: 1px solid #333; 
            background-color: rgba(30, 30, 30, 0.8); 
            transition: all 0.3s ease; border-radius: 8px;
            overflow: hidden;
            background-image: url('${getIdlePath(0)}');
            background-size: 180%;
            background-repeat: no-repeat;
            background-position: center bottom;
            image-rendering: pixelated;
            box-shadow: inset 0 0 15px rgba(0,0,0,0.6);
        `;

        const timer = setInterval(() => {
            currentFrame = (currentFrame + 1) % totalFrames;
            btn.style.backgroundImage = `url('${preloadLinks[currentFrame].src}')`;
        }, 100);
        animTimers.push(timer);

        btn.onmouseover = () => { 
            btn.style.backgroundColor = "#444"; 
            btn.style.borderColor = "#00ffcc";
            btn.style.transform = "scale(1.1) translateY(-5px)";
            btn.style.boxShadow = "0 5px 15px rgba(0, 255, 204, 0.3)";
            btn.style.backgroundSize = "200%";
            nameTag.style.color = "#00ffcc";
            nameTag.style.transform = "scale(1.1)";
        };

        btn.onmouseout = () => { 
            btn.style.backgroundColor = "rgba(30, 30, 30, 0.8)"; 
            btn.style.borderColor = "#333";
            btn.style.transform = "scale(1.0) translateY(0)";
            btn.style.boxShadow = "inset 0 0 15px rgba(0,0,0,0.6)";
            btn.style.backgroundSize = "180%";
            nameTag.style.color = "#888";
            nameTag.style.transform = "scale(1.0)";
        };

        btn.onclick = () => {
    // すべてのアニメーションタイマーを停止
    animTimers.forEach(t => clearInterval(t));
    
    // 選択したモデルIDと、初期スタイルID「1」を渡す
    const selectedModelId = currentModelId;
    const initialStyleId = i; // 🌟 ここで明示的に定義
    
    console.log(`🎭 キャラクター選択: Model=${selectedModelId}, Style=${initialStyleId}`);

    // 関数へ渡す
    selectCharacterAndLogin(selectedModelId, initialStyleId);
    
    // オーバーレイを削除
    overlay.remove();
};

        btn.appendChild(nameTag);
        grid.appendChild(btn);
    }

    overlay.appendChild(grid);
    document.body.appendChild(overlay);
};

/**
 * 修正後の役割：
 * - ログイン済みかどうかを判定し、ログインなら変更リクエスト、そうでなければ通常ログインを送信
 */
function selectCharacterAndLogin(groupIndex, styleIndex) {
    console.log("🔥 [着火] キャラ選択を実行しました");
	
	// 🔊 キャラ選択・決定時の効果音を再生
    if (typeof playLoginSound === 'function') {
        playLoginSound();
    }
    
    selectedGroup = groupIndex;
    selectedCharVar = styleIndex;

    if (typeof loadCharFrames === 'function') {
        loadCharFrames(selectedGroup, selectedCharVar);
    }

    // ログイン済み(ゲーム中)かどうかの判定
    const isAlreadyLoggedIn = window.isGameStarted;

    if (typeof socket !== 'undefined' && socket.connected) {
        if (isAlreadyLoggedIn) {
            // 🌟 【パターンA】ゲーム中なら「アバター変更」リクエストを送る
            socket.emit('change_model', { 
                modelId: selectedGroup,
				styleId: selectedCharVar
            });
            console.log(`✨ アバター変更リクエスト送信: Model ID ${selectedGroup}`);
        } else {
            // 🌟 【パターンB】ログイン前なら「ログイン」リクエストを送る
            const nameInput = document.getElementById('user-name-input');
            const passInput = document.getElementById('user-pass-input');
            
            socket.emit('login', {
                username: nameInput ? nameInput.value.trim() : "",
                password: passInput ? passInput.value : "",
                channel: typeof selectedChannel !== 'undefined' ? selectedChannel : 1,
                group: selectedGroup,
                charVar: selectedCharVar,
                model_id: selectedGroup 
            });
            console.log("🚀 ログインリクエスト送信");
        }
    }

    // ゲーム開始フラグは初回ログイン時のみ立てる
    if (!isAlreadyLoggedIn) {
        window.isGameStarted = true;
    }
}

socket.on('request_char_select', () => {
    // 既存のキャラ選択関数を再実行
    if (typeof createCharSelector === 'function') {
        createCharSelector();
    }
});

socket.on('request_char_select2', (data) => {
    // 🌟 値がない場合、現在の hero の情報を参照して補完する
    let modelId = data ? data.modelId : null;
    
    if (modelId === null || modelId === undefined) {
        // もしデータがなければ、クライアント側で把握している hero から取得
        if (typeof hero !== 'undefined' && hero.model_id !== undefined) {
            modelId = hero.model_id;
        } else {
            modelId = 8; // 最悪のケースのデフォルト値
        }
    }

    if (typeof createCharSelector2 === 'function') {
        createCharSelector2(modelId);
    }
});

socket.on('avatar_equipped', (data) => {
    console.log('🎭 [Client] avatar_equipped 受信:', data);

    // 1. サーバーから届いた見た目情報を優先し、無ければ既存情報で補完
    const appearance = (data && (data.avatarAppearance || data.avatarVisual)) || {
        key: data ? data.avatarKey : null,
        displayName: data ? data.displayName : null,
        iconUrl: data ? data.iconUrl : null,
        assetBaseDir: data ? data.assetBaseDir : null,
        groupIndex: data ? data.groupIndex : null,
        charIndex: data ? data.charIndex : null,
        cropX: (data && data.cropX !== undefined) ? data.cropX : 0.5,
        cropY: (data && data.cropY !== undefined) ? data.cropY : 0.6,
        cropScale: (data && data.cropScale !== undefined) ? data.cropScale : 3
    };

    const incomingSocketId = data ? data.socketId : null;
    const incomingPlayerId = data ? data.playerId : null;
    const incomingDbId = data ? data.dbId : null;

    // 識別子がない場合は自分向けイベントとみなす
    const isSelf =
        (!incomingSocketId && !incomingPlayerId && !incomingDbId) ||
        (typeof myId !== 'undefined' && (incomingSocketId === myId || incomingPlayerId === myId)) ||
        (typeof hero !== 'undefined' && incomingDbId !== null && (hero.dbId === incomingDbId || hero.db_id === incomingDbId));

    // 2. 自分の操作キャラ（hero）に反映
    if (isSelf && typeof hero !== 'undefined') {
        hero.equippedAvatar = appearance.key;
        hero.avatarKey = appearance.key;
        hero.avatarAppearance = appearance;
        hero.avatarVisual = appearance;
    }

    // 3. players オブジェクト/配列から該当プレイヤー（自分・他者）を探して反映
    if (typeof players !== 'undefined' && players) {
        if (!Array.isArray(players) && incomingSocketId && players[incomingSocketId]) {
            players[incomingSocketId].equippedAvatar = appearance.key;
            players[incomingSocketId].avatarKey = appearance.key;
            players[incomingSocketId].avatarAppearance = appearance;
            players[incomingSocketId].avatarVisual = appearance;
        }

        const list = Array.isArray(players) ? players : Object.values(players);
        list.forEach((p) => {
            if (!p) return;
            const matched =
                (isSelf && typeof myId !== 'undefined' && (p === players[myId] || p.id === myId || p.socketId === myId)) ||
                (incomingSocketId && (p.socketId === incomingSocketId || p.id === incomingSocketId)) ||
                (incomingPlayerId && (p.id === incomingPlayerId || p.socketId === incomingPlayerId)) ||
                (incomingDbId && (p.dbId === incomingDbId || p.db_id === incomingDbId));

            if (matched) {
                p.equippedAvatar = appearance.key;
                p.avatarKey = appearance.key;
                p.avatarAppearance = appearance;
                p.avatarVisual = appearance;
            }
        });
    }

    // 4. 自分のときだけ自キャラ専用ヘルパーを呼ぶ（描画自体は drawPlayerObj が p.avatarVisual を見て行う）
    if (isSelf && typeof applyAvatarVisualToHero === 'function') {
        applyAvatarVisualToHero(appearance);
    }
});

socket.on('avatar_unequipped', () => {
    if (typeof hero !== 'undefined') {
        hero.equippedAvatar = null;
        hero.avatarKey = null;
        hero.avatarAppearance = null;
    }
    if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) {
        players[myId].equippedAvatar = null;
        players[myId].avatarKey = null;
        players[myId].avatarAppearance = null;
    }

    if (typeof clearAvatarVisualFromHero === 'function') {
        clearAvatarVisualFromHero();
    }
});

// 🌟 アバター見た目を hero / players[myId] に反映する
function applyAvatarVisualToHero(appearance) {
    if (!appearance) return;

    const groupIndex = (appearance.groupIndex !== null && appearance.groupIndex !== undefined)
        ? Number(appearance.groupIndex)
        : null;
    const charIndex = (appearance.charIndex !== null && appearance.charIndex !== undefined)
        ? Number(appearance.charIndex)
        : null;

    let baseDir = appearance.assetBaseDir;
    if (!baseDir && groupIndex !== null && charIndex !== null) {
        const gStr = String(groupIndex).padStart(2, '0');
        const cStr = String(charIndex).padStart(2, '0');
        baseDir = `char_assets/${gStr}/${cStr}`;
    }

    const domain = (typeof IMAGE_DOMAIN !== 'undefined') ? IMAGE_DOMAIN : '';
    const previewUrl = appearance.iconUrl
        ? (appearance.iconUrl.startsWith('http') ? appearance.iconUrl : `${domain}${appearance.iconUrl}`)
        : (baseDir ? `${domain}${baseDir}/Idle/Characters-Character${String(charIndex || 1).padStart(2, '0')}-Idle_00.png` : null);

    const visualState = {
        key: appearance.key,
        displayName: appearance.displayName,
        baseDir: baseDir,
        groupIndex: groupIndex,
        charIndex: charIndex,
        previewUrl: previewUrl,
        cropX: appearance.cropX ?? 0.5,
        cropY: appearance.cropY ?? 0.6,
        cropScale: appearance.cropScale ?? 3
    };

    // 🌟 1. 該当グループ・キャラのスプライトフレームを playerSprites にロード
    if (typeof loadCharFrames === 'function' && groupIndex !== null && charIndex !== null) {
        loadCharFrames(groupIndex, charIndex);
    }

    // 🌟 2. hero / players[myId] に見た目を反映
    if (typeof hero !== 'undefined') {
        hero.avatarVisual = visualState;
        if (groupIndex !== null) {
            if (hero._prevModelId === undefined) hero._prevModelId = hero.model_id;
            hero.model_id = groupIndex;
            hero.group = groupIndex;
        }
        if (charIndex !== null) {
            if (hero._prevStyleId === undefined) hero._prevStyleId = hero.styleId;
            hero.styleId = charIndex;
            hero.variantIndex = charIndex;
        }
    }

    if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) {
        players[myId].avatarVisual = visualState;
        if (groupIndex !== null) {
            players[myId].model_id = groupIndex;
            players[myId].group = groupIndex;
        }
        if (charIndex !== null) {
            players[myId].styleId = charIndex;
            players[myId].variantIndex = charIndex;
        }
    }

    console.log('🐾 [AvatarVisual] 見た目を反映しました:', visualState);
}

// 🌟 アバター見た目を解除して元の状態へ戻す
function clearAvatarVisualFromHero() {
    if (typeof hero !== 'undefined') {
        hero.avatarVisual = null;
        hero.equippedAvatar = null;
        hero.avatarKey = null;
        hero.avatarAppearance = null;

        if (hero._prevModelId !== undefined) {
            hero.model_id = hero._prevModelId;
            delete hero._prevModelId;
        }
        if (hero._prevStyleId !== undefined) {
            hero.styleId = hero._prevStyleId;
            delete hero._prevStyleId;
        }
    }

    if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) {
        players[myId].avatarVisual = null;
        players[myId].equippedAvatar = null;
        players[myId].avatarKey = null;
        players[myId].avatarAppearance = null;
    }

    console.log('🐾 [AvatarVisual] 見た目を元に戻しました');
}

function resolveAvatarStyleFromData(data) {
    const appearance = (data && data.avatarAppearance) || data || {};
    const key = String(appearance.avatarKey || appearance.key || '');
    const iconUrl = String(appearance.iconUrl || '');

    // 1. avatar_x00_y12 形式から抽出を試みる
    const keyMatch = key.match(/^avatar_x(\d+)_y(\d+)$/i);
    if (keyMatch) {
        return {
            modelId: Number(keyMatch[1]),
            styleId: Number(keyMatch[2]),
            iconUrl: iconUrl || null
        };
    }

    // 2. iconUrl (char_assets/00/12/...) から抽出を試みる
    const pathMatch = iconUrl.match(/char_assets\/(\d+)\/(\d+)\//);
    if (pathMatch) {
        return {
            modelId: Number(pathMatch[1]),
            styleId: Number(pathMatch[2]),
            iconUrl: iconUrl
        };
    }

    return {
        modelId: appearance.groupIndex ?? null,
        styleId: appearance.charIndex ?? null,
        iconUrl: iconUrl || null
    };
}

// view.js の一番下に記述
socket.onAny((event, ...args) => {
    window.lastReceivedTime = Date.now();
    //window.isDisconnected = false;
});

socket.on('model_changed', (data) => {
    console.log("📩 サーバーから model_changed を受信:", data);

    // 1. プレイヤーリスト(players)を更新
    if (players[data.playerId]) {
        players[data.playerId].model_id = data.modelId;
        //players[data.playerId].style_id = data.styleId; // 🌟 スタイルも更新
        players[data.playerId].style_id = data.modelId; // 🌟 スタイルも更新
        players[data.playerId].charVar = data.modelId;
		
        console.log(`🔄 プレイヤー ${data.playerId} の見た目を更新しました: Model=${data.modelId}, Style=${data.styleId}`);
        
        // 2. もし独自にキャラの画像パスをプリロードしている場合は、ここで再読み込みが必要かもしれません
        // 必要であれば、ここで描画フラグを立てるか描画関数を呼び出します
        // e.g., updatePlayerSprite(data.playerId);
    } else {
        console.warn(`⚠️ プレイヤー ${data.playerId} はローカルのplayersリストに存在しません`);
    }
});

// 実行
//createCharSelector();

// インスタンス化（既存の初期値をセット）
/*
const gameWindows = {
    status: new GameWindow("status", 100, 100, 300, 250),
    inventory: new GameWindow("inventory", 400, 100, 250, 350),
    extra: new GameWindow("extra", 200, 200, 300, 200)
};
*/

// ============================================================
// 分解する
// ============================================================
// ============================================================
// :::MOUSE_MOVE_HANDLER::: 🖱️ マウス移動とインタラクション判定（バッグ＆装備対応版）
// ============================================================
canvas.addEventListener('mousemove', (e) => {

    if (window.isDisconnected) {
        canvas.style.cursor = "default";
        return;
    }

    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;

    const screenW = rect.width;
    const screenH = rect.height;
    const offset = 8;

    const hasGrabbedEquip = Boolean(
        typeof window !== 'undefined' &&
        window._grabbedEquipHover &&
        window._grabbedEquipHover.data
    );

    // ------------------------------------------
    // 📊 ドラッグ移動処理（全ウィンドウ共通）
    // ------------------------------------------
    Object.values(gameWindows).forEach(win => {
        if (win.isDragging) {
            let nextX = mouseX - win.dragOffsetX;
            let nextY = mouseY - win.dragOffsetY;

            if (nextX < 0) nextX = 0;
            if (nextY < 0) nextY = 0;
            if (nextX > screenW - win.w - offset) nextX = screenW - win.w - offset;
            if (nextY > screenH - win.h - offset) nextY = screenH - win.h - offset;

            win.x = nextX;
            win.y = nextY;
        }
    });

    // ------------------------------------------
    // 🪟 ウィンドウ関連のカーソル判定
    // ------------------------------------------
    let foundWindow = false;
    let isOverBagItem = false;

    // 1. まずバッグウィンドウ（inventory）のアイテムスロット上にあるかチェック
    // メインCanvas側のバッグ描画が非表示（isHidden）のときはスキップして default を維持する
    const invWin = gameWindows["inventory"];
    if (invWin && invWin.isOpen && !invWin.isHidden) {
        if (mouseX >= invWin.x && mouseX <= invWin.x + invWin.w &&
            mouseY >= invWin.y && mouseY <= invWin.y + invWin.h) {

            // 閉じるボタンやヘッダーに重なっていないか確認
            if (invWin.isMouseOverClose(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "pointer";
                return;
            }
            if (invWin.isMouseOverHeader(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "move";
                return;
            }

            // バッグ内のスロット座標計算
            let bagX = invWin.x;
            let bagY = invWin.y;
            let cols = 5;
            let slotSize = 40;
            let spacing = 5;
            let startX = bagX + 20;
            let startY = bagY + 70;
            let scrollRow = invWin.scrollY || 0;
            let maxVisibleRows = 6;
            let maxTotalSlots = 50;

            let drawnIndex = 0;
            let startIndex = scrollRow * cols;
            let endIndex = startIndex + (cols * maxVisibleRows);
            let alreadyCheckedETC = new Set();

            for (let i = 0; i < maxTotalSlots; i++) {
                let item = (hero && hero.inventory) ? hero.inventory[i] : null;
                if (i < startIndex || i >= endIndex) continue;

                let col = drawnIndex % cols;
                let row = Math.floor(drawnIndex / cols);
                let x = startX + col * (slotSize + spacing);
                let y = startY + row * (slotSize + spacing);

                if (mouseX >= x && mouseX <= x + slotSize && mouseY >= y && mouseY <= y + slotSize) {
                    if (item) {
                        let category = (typeof itemCategories !== 'undefined') ? itemCategories[item.type] : null;
                        if (category === 'ETC') {
                            if (!alreadyCheckedETC.has(item.type)) {
                                alreadyCheckedETC.add(item.type);
                                isOverBagItem = true;
                            }
                        } else {
                            isOverBagItem = true;
                        }
                    }
                    break;
                }
                drawnIndex++;
            }

            if (isOverBagItem || selectedSlotIndex !== -1 || hasGrabbedEquip) {
                canvas.style.cursor = (selectedSlotIndex !== -1 || hasGrabbedEquip) ? "grabbing" : "grab";
                return;
            }
        }
    }

    // 1.5. 次に装備ウィンドウ（equipment）の装備スロット上にあるかチェック
    const equipWin = gameWindows["equipment"];
    let isOverEquipItem = false;

    const isRingItemForCursor = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        const idNum = Number(obj.item_id ?? obj.itemId ?? obj.id ?? 0);
        const tStr = String(obj.type || obj.name || '').toLowerCase();
        const cStr = String(obj.category || obj.slotType || obj.item_type || '').toLowerCase();
        return (
            idNum === 30005 ||
            tStr === 'ring' ||
            tStr === 'ring_emerald' ||
            tStr.startsWith('ring_') ||
            cStr === 'ring' ||
            tStr.includes('ring') ||
            tStr.includes('指輪')
        );
    };

    if (equipWin && equipWin.isOpen) {
        if (mouseX >= equipWin.x && mouseX <= equipWin.x + equipWin.w &&
            mouseY >= equipWin.y && mouseY <= equipWin.y + equipWin.h) {

            // 閉じるボタンやヘッダーに重なっていないか確認
            if (equipWin.isMouseOverClose(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "pointer";
                return;
            }
            if (equipWin.isMouseOverHeader(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "move";
                return;
            }

            // 🌟 描画関数が作ってくれた `slotHitAreas` を利用して厳密に判定！
            if (equipWin.slotHitAreas && Array.isArray(equipWin.slotHitAreas)) {
                for (const slotArea of equipWin.slotHitAreas) {
                    if (mouseX >= slotArea.x && mouseX <= slotArea.x + slotArea.w &&
                        mouseY >= slotArea.y && mouseY <= slotArea.y + slotArea.h) {

                        const heroEquips = (hero && hero.equipment) ? hero.equipment : {};
                        const invArray = (hero && Array.isArray(hero.inventory)) ? hero.inventory : [];
                        const slotTypeStr = String(slotArea.slotType || '');
                        const slotTypeLower = slotTypeStr.toLowerCase();
                        const isAvatarSlot = (slotArea.slotType === 'avatar');
                        const isRingSlot = Boolean(
                            slotArea.isRingSlot ||
                            slotTypeLower === 'ring' ||
                            slotTypeLower.startsWith('ring_') ||
                            slotTypeLower.startsWith('ring')
                        );

                        let itemType = null;
                        if (isAvatarSlot) {
                            itemType = ((hero && (hero.equippedAvatar || hero.avatarKey)) ||
                                invArray.find(inv => inv && inv.isEquipped && String(inv.name || inv.type || inv.avatar_key || '').toLowerCase().startsWith('avatar_')));
                        } else if (isRingSlot) {
                            const equippedRingInv = invArray.find(inv => inv && (inv.isEquipped || inv.equipped) && isRingItemForCursor(inv));
                            itemType = heroEquips[slotArea.slotType] ??
                                heroEquips.ring ??
                                heroEquips.ring1 ??
                                heroEquips.ring_emerald ??
                                equippedRingInv ??
                                null;
                        } else {
                            itemType = heroEquips[slotArea.slotType] ?? null;
                        }

                        if (itemType) {
                            isOverEquipItem = true;
                        }
                        break;
                    }
                }
            }

            if (hasGrabbedEquip) {
                canvas.style.cursor = "grabbing";
                return;
            }
            if (isOverEquipItem) {
                canvas.style.cursor = "grab";
                return;
            }
        }
    }

    // 2. その他のウィンドウ（ステータスなど）の判定
    const winList = Object.values(gameWindows).reverse();
    for (const win of winList) {
        if (win.isOpen && !win.isHidden) {
            if (win.isMouseOverClose(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "pointer";
                foundWindow = true;
                break;
            }
            if (win.isMouseOverHeader(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "move";
                foundWindow = true;
                break;
            }
            if (win.isMouseOverWindow(mouseX, mouseY)) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "default";
                foundWindow = true;
                break;
            }
        }
    }

    if (foundWindow) return;

    // ------------------------------------------
    // 🧪 右上のアクティブアイテムHUDのホバー判定 ＆ ツールチップ表示
    // ------------------------------------------
    let foundActiveItemHUD = false;
    const tooltip = document.getElementById('item-tooltip');

    if (tooltip && typeof hero !== 'undefined' && hero && hero._renderActiveItems && hero._renderActiveItems.length > 0) {
        let isWindowCoveringHUD = false;
        for (const win of Object.values(gameWindows)) {
            if (win && win.isOpen && !win.isHidden) {
                if (win.x < VIEW_CONFIG.SCREEN_WIDTH - 20 && win.x + win.w > VIEW_CONFIG.SCREEN_WIDTH - 200 &&
                    win.y < 80 && win.y + win.h > 0) {
                    isWindowCoveringHUD = true;
                    break;
                }
            }
        }

        if (!isWindowCoveringHUD) {
            const iconSize = 32;
            const spacing = 6;
            const rightMargin = 20;
            const topY = 20;

            let hoveredItem = null;

            hero._renderActiveItems.forEach((item, index) => {
                const iconX = VIEW_CONFIG.SCREEN_WIDTH - rightMargin - ((hero._renderActiveItems.length - index) * (iconSize + spacing));
                const iconY = topY;

                if (mouseX >= iconX && mouseX <= iconX + iconSize &&
                    mouseY >= iconY && mouseY <= iconY + iconSize) {
                    hoveredItem = item;
                }
            });

            if (hoveredItem) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "pointer";
                foundActiveItemHUD = true;

                const itemNames = {
                    'speed': 'スピードアップ (移動速度増加)',
                    'clear': 'クリアエフェクト'
                };
                const displayName = itemNames[hoveredItem.name] || hoveredItem.name;

                tooltip.innerText = displayName;
                tooltip.style.display = 'block';
                tooltip.style.left = (e.clientX + 12) + 'px';
                tooltip.style.top = (e.clientY + 12) + 'px';
            }
        }
    }

    if (!foundActiveItemHUD && tooltip) {
        tooltip.style.display = 'none';
    }

    if (foundActiveItemHUD) return;

    // ------------------------------------------
    // 🏪 露店看板の判定
    // ------------------------------------------
    let foundVending = false;
    const targetList = (typeof otherPlayers !== 'undefined') ? otherPlayers : (typeof others !== 'undefined' ? others : {});

    for (let id in targetList) {
        const p = targetList[id];
        if (p.is_vending) {
            const signW = 120;
            const signH = 40;
            const signX = p.x - signW / 2;
            const signY = p.y - 80;

            if (mouseX >= signX && mouseX <= signX + signW &&
                mouseY >= signY && mouseY <= signY + signH) {
                canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "pointer";
                foundVending = true;
                break;
            }
        }
    }

    if (foundVending) return;

    // ------------------------------------------
    // 📦 10スロットインベントリ・アイテム判定
    // ------------------------------------------
    let isAnyWindowCovering = false;
    for (const win of Object.values(gameWindows)) {
        if (win && win.isOpen && !win.isHidden) {
            if (mouseX >= win.x && mouseX <= win.x + (win.w || 200) &&
                mouseY >= win.y && mouseY <= win.y + (win.h || 300)) {
                isAnyWindowCovering = true;
                break;
            }
        }
    }

    if (isDiscarding) {
        window._tenSlotCursorMode = 'default';
        canvas.style.cursor = hasGrabbedEquip ? "grabbing" : "default";
    } else if (selectedSlotIndex !== -1 || hasGrabbedEquip) {
        window._tenSlotCursorMode = 'grabbing';
        canvas.style.cursor = "grabbing";
    } else if (!isAnyWindowCovering && mouseY >= 130 && mouseY <= 170) {
        const hoverIndex = Math.floor((mouseX - 20) / 48);
        if (hoverIndex >= 0 && hoverIndex < 10 && inventoryVisualBuffer && inventoryVisualBuffer[hoverIndex]) {
            window._tenSlotCursorMode = 'grab';
            canvas.style.cursor = "grab";
        } else {
            window._tenSlotCursorMode = 'default';
            canvas.style.cursor = "default";
        }
    } else {
        window._tenSlotCursorMode = 'default';
        canvas.style.cursor = "default";
    }

    // ------------------------------------------
    // 👾 モンスターのオンマウス判定
    // ------------------------------------------
    window._hoveredEnemyInfo = null;

    if (!foundWindow && !foundActiveItemHUD && !foundVending && !isAnyWindowCovering && Array.isArray(window._enemyHitBoxes)) {
        for (let i = window._enemyHitBoxes.length - 1; i >= 0; i--) {
            const box = window._enemyHitBoxes[i];
            if (mouseX >= box.left && mouseX <= box.right && mouseY >= box.top && mouseY <= box.bottom) {
                window._hoveredEnemyInfo = box;
                if (!isDiscarding && selectedSlotIndex === -1 && !hasGrabbedEquip) {
                    canvas.style.cursor = "pointer";
                }
                break;
            }
        }
    }

    if (hasGrabbedEquip) {
        canvas.style.cursor = "grabbing";
    }
});

// 既存の怪しい設定を上書きして固定する
window.tCanvas = document.getElementById('tooltip-layer');
window.tCtx = window.tCanvas.getContext('2d');

// 🌟 サイズを強制再固定
window.tCanvas.width = 800;
window.tCanvas.height = 600;

/*
function drawDebug() {
    // 1. 前のフレームを消去
    tCtx.clearRect(0, 0, 800, 600);

    // 2. 左上に青い四角（レイヤーが生きている証拠）
    tCtx.fillStyle = "blue";
    tCtx.fillRect(10, 10, 30, 30);

    // 3. マウス位置に赤い点
    if (typeof window.mouseX !== 'undefined') {
        tCtx.beginPath();
        tCtx.arc(window.mouseX, window.mouseY, 10, 0, Math.PI * 2);
        tCtx.fillStyle = "red";
        tCtx.fill();
        tCtx.closePath();
    }

    requestAnimationFrame(drawDebug);
}
drawDebug();
*/

/*
// マウス位置を更新する専用の窓口
document.addEventListener('mousemove', (e) => {
    const rect = tCanvas.getBoundingClientRect();
    window.mouseX = e.clientX - rect.left;
    window.mouseY = e.clientY - rect.top;
});
*/

// ==========================================
// 📋 2. 表示に関する基本設定（VIEW_CONFIG）
// 役割：画面上の見た目や判定の基準となる数値をまとめて管理します
// ==========================================

// ==========================================
// 🛠️ AnimUtils: 計算を楽にする共通ツール
// ==========================================

// ==========================================
// 📦 画像コンテナの自動生成
// ==========================================

// 👾 モンスター用の箱を名簿から「自動で」作成

// 数字とファイルパスの対応表

// 画像オブジェクトを格納する箱

// すべての数字画像を読み込む

// ==========================================
// 🚀 3. 画像の読み込み（新パス形式：自動処理）
// ==========================================

/**
 * 🌟 自動画像読み込み関数（404エラー防止版）
 */

// 実行（これで読み込みが始まります）

// view.js の冒頭

// 🌟 ソースから直接入力（ここを修正すれば確実に動きます）


// 画像を一斉にロード

// ==========================================
// 👤 プレイヤー・キャラクター設定
// ==========================================

// ==========================================
// 📜 システム設定（ログなど）
// ==========================================

// view.js

// ==========================================
// 🎨 メインの描画司令塔
// ==========================================

// ==========================================
// 📈 補助：経験値の表示アニメーション計算
// ==========================================

// ==========================================
// 📡 補助：HUD・特殊UI描画
// ==========================================

// ==========================================
// 🛠️ 補助：デバッグ専用描画レイヤー
// ==========================================

// --- 以下、分割された専門関数 ---

// ==========================================
// 💥 6. テキスト・エフェクト関連
// ==========================================

// ==========================================
// 📊 UI描画の司令塔（ここですべてを呼び出す）
// ==========================================
/*
function drawUI(hero) {
    if (!hero) return; // 🌟 heroが空っぽの時は何もしない（これでエラーを防ぐ）

    // 1. HPバーの描画（背景パネルを含む）
    //drawPlayerHP(hero);

    // 2. カバンUIの描画
    //drawBagUI(hero);

    // 3. 経験値とレベル・デバッグ表示
    //drawExpAndDebug(hero);
	
	//drawTopStatusUI(hero);
}
*/

// view.js の一番下などに追加
/*
canvas.addEventListener('dblclick', (event) => {
    // 1. クリックされた場所（座標）を取得
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // 2. インベントリの範囲内かチェック (y座標が 130～170 の間くらい)
    if (clickY >= 130 && clickY <= 170) {
        const slotSize = 40;
        const padding = 8;
        const startX = 20;

        // 3. 何番目のスロットをクリックしたか計算
        const index = Math.floor((clickX - startX) / (slotSize + padding));

        // 0番目〜9番目の範囲内なら、サーバーに通知
        if (index >= 0 && index < 10) {
            console.log(index + "番目のアイテムを捨てます");
            socket.emit('dropItem', index); // サーバーに「この番号を捨てて」と送る
			if (typeof playDropSound === 'function') {
			    // stateで音が鳴るのでコメントアウト
                //playDropSound();
            }
        }
    }
});
*/

// ==========================================
// 判定用の変数（データの比較に使用）
// ==========================================

// ==========================================
// 📡 サーバーからのデータ（state）を受け取る窓口
// ==========================================
// view.js の socket.on('state', ...) の部分をこれに差し替えてください

// 🌟 関数の外側に「一瞬前のデータ」を保存する場所を作ります
//let inventoryVisualBuffer = null;

// 🌟 修正：itemLogs を「window.itemLogs」として扱うとより確実です

// 🌟 真似して作った「お金ログ」の受信処理

// ==========================================
// 🎒 アイテム取得時の右下ログ通知を受け取る
// ==========================================
/*
socket.on('item_pickup_log', (data) => {
    // 1. 表示するメッセージを作る
    let logMsg = "";
    if (data.amount >= 2) {
        logMsg = `${data.itemName}を${data.amount}個手に入れました`;
    } else {
        logMsg = `${data.itemName}を手に入れました`;
    }

    // 2. 右下ログ用の配列（itemLogs）にデータを追加する
    // view.js 内で itemLogs が定義されていることを前提としています
    if (typeof itemLogs !== 'undefined') {
        itemLogs.push({
            text: logMsg,
            time: Date.now(),
            color: '#ffeb3b' // ゴールドっぽい黄色
        });

        // ログが溜まりすぎないように古いものを消す（最大5件など）
        if (itemLogs.length > 5) {
            itemLogs.shift();
        }
    } else {
        // もし itemLogs が見つからない場合、コンソールで教えてくれるようにします
        console.error("右下ログ用の配列 'itemLogs' が見つかりません。");
    }
});
*/

/*
window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'd') {
        showDebugWindow = !showDebugWindow; // DキーでON/OFF
        console.log("Debug Window:", showDebugWindow);
    }
});
*/

// ============================================================
// :::DOUBLE_CLICK_CONTROLLER::: 🖱️ 10スロット ＆ 50スロットバッグのダブルクリック判定
// ============================================================
if (typeof lastClickTime === 'undefined') {
    var lastClickTime = 0;
    var lastClickIndex = -1;
    var lastClickWindow = ''; // どこをクリックしたかを区別 ('top_bar' or 'bag_window')
}

// ============================================================
// :::DOUBLE_CLICK_CONTROLLER::: 🖱️ 10スロット ＆ 50スロットバッグのダブルクリック判定
// ============================================================
if (typeof lastClickTime === 'undefined') {
    var lastClickTime = 0;
    var lastClickIndex = -1;
    var lastClickWindow = ''; // どこをクリックしたかを区別 ('top_bar' or 'bag_window')
}

// 🌟 トレード用アイテム配列の定義（まだ定義していなければここで初期化）
/*
if (typeof myTradeSlots === 'undefined') {
    var myTradeSlots = [null, null, null, null, null, null, null, null, null];
}

// 🌟 自分のトレードスロット（3x3）の見た目を更新する関数
function updateMyTradeDisplay() {
    const myGrid = document.getElementById('my-slot-grid');
    if (!myGrid) return;
    
    const slots = myGrid.children;
    for (let i = 0; i < 9; i++) {
        const slotEl = slots[i];
        if (!slotEl) continue;
        
        const item = myTradeSlots[i];
        slotEl.innerHTML = ''; // 一度中身をクリア
        slotEl.style.position = 'relative'; // 個数表示用
        
        if (item) {
            const img = document.createElement('img');
            
            // 🌟 教えていただいた確実なパス生成ロジック
            const imgName = item.image_name || item.type || item.id;
            img.src = `${IMAGE_DOMAIN}item_assets/${imgName}.png`;
            
            img.style.width = '32px';
            img.style.height = '32px';
            img.style.margin = '4px';
            img.style.display = 'block';
			
			// 🌟 ここを追加！ドット絵をくっきり表示する魔法のCSS
            img.style.imageRendering = 'pixelated';
            img.style.imageRendering = '-moz-crisp-edges';
            img.style.imageRendering = 'crisp-edges';
			
            slotEl.appendChild(img);
            
            // ついでに個数（count）が1より多ければ、右下に個数を表示
            if (item.count && item.count > 1) {
                const countBadge = document.createElement('span');
                countBadge.innerText = item.count;
                countBadge.style.cssText = "position: absolute; bottom: 2px; right: 4px; font-size: 10px; font-weight: bold; color: white; text-shadow: 1px 1px 1px black;";
                slotEl.appendChild(countBadge);
            }
        }
    }
}
*/

// ============================================================
// :::TRADE_SYSTEM::: 🤝 トレード用配列 ＆ 描画関数（カーソル制御・完全同期版）
// ============================================================
if (typeof myTradeSlots === 'undefined') {
    var myTradeSlots = [null, null, null, null, null, null, null, null, null];
}

// 自分のトレードスロット更新関数
function updateMyTradeDisplay() {
    const myGrid = document.getElementById('my-slot-grid');
    if (!myGrid) return;
    
    const slots = myGrid.children;
    for (let i = 0; i < 9; i++) {
        const slotEl = slots[i];
        if (!slotEl) continue;
        
        const item = myTradeSlots[i];
        slotEl.innerHTML = '';
        slotEl.style.position = 'relative';
        slotEl.style.width = '48px';
        slotEl.style.height = '48px';
        slotEl.style.boxSizing = 'border-box';
        
        // 🌟 カーソル制御: アイテムの有無で切り替え
        if (item && item.type) {
            slotEl.style.cursor = 'pointer'; // 陳列されている場合は人差し指
        } else {
            slotEl.style.cursor = 'default'; // 空きスロットはデフォルト（通常の矢印）
        }
        
        // 🌟 1. 先にこのアイテムのレア度（グローカラー）を1箇所で完全に計算・決定する
        let sharedGlowColor = null;
        if (item && item.type) {
            if (item.glowColor) {
                sharedGlowColor = item.glowColor;
            } else if ((item.type === 'sword' || item.type === 'shield') && 
                       item.totalALLStats !== undefined && 
                       item.totalFirstStats !== undefined) {
                
                let bonus = item.totalALLStats - item.totalFirstStats;
                if (bonus >= 30) {
                    sharedGlowColor = "rgba(255, 0, 0, 0.8)";       // 神級（赤）
                } else if (bonus >= 25) {
                    sharedGlowColor = "rgba(0, 255, 0, 0.8)";       // 超伝説（緑）
                } else if (bonus >= 20) {
                    sharedGlowColor = "rgba(255, 255, 0, 0.8)";     // 極上（黄）
                } else if (bonus >= 15) {
                    sharedGlowColor = "rgba(255, 0, 255, 0.8)";     // 伝説（紫）
                } else if (bonus >= 10) {
                    sharedGlowColor = "rgba(0, 204, 255, 0.8)";     // 希少（青）
                }
            }
        }

        // 🌟 2. 背景スロットの描画（共通化したグローカラーを渡すので1個目から正確に光る）
        if (typeof getCachedBagSlotImage === 'function') {
            const slotBgCanvas = getCachedBagSlotImage(40, sharedGlowColor, false, true);
            slotEl.style.backgroundImage = `url(${slotBgCanvas.toDataURL()})`;
            slotEl.style.backgroundSize = 'cover';
        }
        
        // 🌟 3. アイテム画像の作成と輪郭発光の適用
        if (item && item.type) {
            const img = document.createElement('img');
            let imgName = item.image_name || item.type || item.id;
            img.src = `${IMAGE_DOMAIN}item_assets/${imgName}.png`;

            // バッグと同じ 30px × 30px にサイズ統一
            img.style.width = '30px';
            img.style.height = '30px';
            img.style.position = 'absolute';
            img.style.top = '50%';
            img.style.left = '50%';
            img.style.transform = 'translate(-50%, -50%)';
            img.style.display = 'block';
            
            // ドット絵くっきり設定
            img.style.imageRendering = 'pixelated';
            img.style.imageRendering = '-moz-crisp-edges';
            img.style.imageRendering = 'crisp-edges';

            // レア度に応じたグロー（影）をアイテムの輪郭に沿って反映
            if (sharedGlowColor) {
                img.style.filter = `drop-shadow(0 0 4px ${sharedGlowColor}) drop-shadow(0 0 8px ${sharedGlowColor})`;
            } else {
                img.style.filter = 'drop-shadow(0 0 2px rgba(255,255,255,0.8))';
            }

            slotEl.appendChild(img);
            
            // 個数表示（縦横バランス最適化版）
            if (item.count && item.count > 1) {
                const countBadge = document.createElement('span');
                let countStr = String(item.count);
                let fontSize = countStr.length >= 4 ? 9 : (countStr.length === 3 ? 10 : 11);
                
                countBadge.innerText = countStr;
                countBadge.style.cssText = `
                    position: absolute;
                    bottom: 2px;
                    right: 2px;
                    height: 14px;
                    padding: 0 3px;
                    font-size: ${fontSize}px;
                    font-family: 'Segoe UI', -apple-system, sans-serif;
                    font-weight: bold;
                    color: #ffffff;
                    background-color: rgba(10, 15, 25, 0.85);
                    border: 1px solid rgba(100, 116, 139, 0.6);
                    border-radius: 3px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
                    box-sizing: border-box;
                    pointer-events: none;
                    transform: scale(0.8, 0.95);
                    transform-origin: bottom right;
                `;
                slotEl.appendChild(countBadge);
            }
        }
    }
}

// 相手のトレードスロットデータ
if (typeof opponentTradeSlots === 'undefined') {
    var opponentTradeSlots = [null, null, null, null, null, null, null, null, null];
}

// 相手のトレードスロット更新関数（自分側と完全に同じロジック）
function updateOpponentTradeDisplay() {
    const oppGrid = document.getElementById('opponent-slot-grid');
    if (!oppGrid) return;
    
    const slots = oppGrid.children;
    for (let i = 0; i < 9; i++) {
        const slotEl = slots[i];
        if (!slotEl) continue;
        
        const item = opponentTradeSlots[i];
        slotEl.innerHTML = '';
        slotEl.style.position = 'relative';
        slotEl.style.width = '48px';
        slotEl.style.height = '48px';
        slotEl.style.boxSizing = 'border-box';
        
        // 🌟 カーソル制御: アイテムの有無で切り替え
        if (item && item.type) {
            slotEl.style.cursor = 'pointer'; // 陳列されている場合は人差し指
        } else {
            slotEl.style.cursor = 'default'; // 空きスロットはデフォルト
        }
        
        // 1. レア度カラーの共通計算
        let sharedGlowColor = null;
        if (item && item.type) {
            if (item.glowColor) {
                sharedGlowColor = item.glowColor;
            } else if ((item.type === 'sword' || item.type === 'shield') && 
                       item.totalALLStats !== undefined && 
                       item.totalFirstStats !== undefined) {
                
                let bonus = item.totalALLStats - item.totalFirstStats;
                if (bonus >= 30) {
                    sharedGlowColor = "rgba(255, 0, 0, 0.8)";
                } else if (bonus >= 25) {
                    sharedGlowColor = "rgba(0, 255, 0, 0.8)";
                } else if (bonus >= 20) {
                    sharedGlowColor = "rgba(255, 255, 0, 0.8)";
                } else if (bonus >= 15) {
                    sharedGlowColor = "rgba(255, 0, 255, 0.8)";
                } else if (bonus >= 10) {
                    sharedGlowColor = "rgba(0, 204, 255, 0.8)";
                }
            }
        }

        // 2. 背景スロットの描画
        if (typeof getCachedBagSlotImage === 'function') {
            const slotBgCanvas = getCachedBagSlotImage(40, sharedGlowColor, false, true);
            slotEl.style.backgroundImage = `url(${slotBgCanvas.toDataURL()})`;
            slotEl.style.backgroundSize = 'cover';
        }
        
        // 3. アイテム画像の描画
        if (item && item.type) {
            const img = document.createElement('img');
            let imgName = item.image_name || item.type || item.id;
            img.src = `${IMAGE_DOMAIN}item_assets/${imgName}.png`;

            img.style.width = '30px';
            img.style.height = '30px';
            img.style.position = 'absolute';
            img.style.top = '50%';
            img.style.left = '50%';
            img.style.transform = 'translate(-50%, -50%)';
            img.style.display = 'block';
            
            img.style.imageRendering = 'pixelated';
            img.style.imageRendering = '-moz-crisp-edges';
            img.style.imageRendering = 'crisp-edges';

            if (sharedGlowColor) {
                img.style.filter = `drop-shadow(0 0 4px ${sharedGlowColor}) drop-shadow(0 0 8px ${sharedGlowColor})`;
            } else {
                img.style.filter = 'drop-shadow(0 0 2px rgba(255,255,255,0.8))';
            }

            slotEl.appendChild(img);
            
            // 個数表示（縦横バランス最適化版）
            if (item.count && item.count > 1) {
                const countBadge = document.createElement('span');
                let countStr = String(item.count);
                let fontSize = countStr.length >= 4 ? 9 : (countStr.length === 3 ? 10 : 11);
                
                countBadge.innerText = countStr;
                countBadge.style.cssText = `
                    position: absolute;
                    bottom: 2px;
                    right: 2px;
                    height: 14px;
                    padding: 0 3px;
                    font-size: ${fontSize}px;
                    font-family: 'Segoe UI', -apple-system, sans-serif;
                    font-weight: bold;
                    color: #ffffff;
                    background-color: rgba(10, 15, 25, 0.85);
                    border: 1px solid rgba(100, 116, 139, 0.6);
                    border-radius: 3px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
                    box-sizing: border-box;
                    pointer-events: none;
                    transform: scale(0.8, 0.95);
                    transform-origin: bottom right;
                `;
                slotEl.appendChild(countBadge);
            }
        }
    }
}

// ============================================================
// :::MOUSE_POSITION_TRACKER::: 🖱️ マウス座標の追跡用変数 & リスナー
// ============================================================
let currentMouseX = 0;
let currentMouseY = 0;

canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    currentMouseX = event.clientX - rect.left;
    currentMouseY = event.clientY - rect.top;
});

// ============================================================
// :::DOUBLE_CLICK_CONTROLLER::: 🖱️ 10スロット ＆ 50スロットバッグのダブルクリック判定
// ============================================================
if (typeof lastClickTime === 'undefined') {
    var lastClickTime = 0;
    var lastClickIndex = -1;
    var lastClickWindow = ''; // どこをクリックしたかを区別 ('top_bar' or 'bag_window')
}

// ============================================================
// :::DOUBLE_CLICK_CONTROLLER::: 🖱️ 10スロット ＆ 50スロットバッグのダブルクリック判定
// ============================================================
if (typeof lastClickTime === 'undefined') {
    var lastClickTime = 0;
    var lastClickIndex = -1;
    var lastClickWindow = ''; // どこをクリックしたかを区別 ('top_bar' or 'bag_window')
}

canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    let targetIndex = -1;
    let clickedWindowType = '';

    // ------------------------------------------------------------
    // 1. 画面上部の10スロット（固定枠）の判定
    // ------------------------------------------------------------
    if (clickY >= 130 && clickY <= 170) {
        const index = Math.floor((clickX - 20) / 48);
        if (index >= 0 && index < 10) {
            targetIndex = index;
            clickedWindowType = 'top_bar';
        }
    }

    // ------------------------------------------------------------
    // 2. 50スロットバッグウィンドウが開いている場合の判定
    // メインCanvas側のバッグ描画が非表示（isHidden）または #inventoryCanvas 利用中は停止
    // ------------------------------------------------------------
    const inventoryWin = (typeof gameWindows !== 'undefined') ? gameWindows["inventory"] : null;
    const hasDomInventoryCanvas = Boolean(document.getElementById('inventoryCanvas'));
    const isMainBagDisabled = Boolean(inventoryWin && (inventoryWin.isHidden || hasDomInventoryCanvas));

    if (targetIndex === -1 && inventoryWin && inventoryWin.isOpen && !isMainBagDisabled) {
        let bagX = inventoryWin.x;
        let bagY = inventoryWin.y;
        let cols = 5;
        let slotSize = 40;
        let spacing = 5;
        let startX = bagX + 20;
        let startY = bagY + 70;
        let scrollRow = inventoryWin.scrollY || 0;
        let maxVisibleRows = 6;
        let maxTotalSlots = 50;

        let drawnIndex = 0;
        let startIndex = scrollRow * cols;
        let endIndex = startIndex + (cols * maxVisibleRows);

        for (let i = 0; i < maxTotalSlots; i++) {
            if (i < startIndex || i >= endIndex) {
                continue;
            }

            let col = drawnIndex % cols;
            let row = Math.floor(drawnIndex / cols);
            let x = startX + col * (slotSize + spacing);
            let y = startY + row * (slotSize + spacing);

            if (clickX >= x && clickX <= x + slotSize && clickY >= y && clickY <= y + slotSize) {
                targetIndex = i; // 0 〜 49 の正確なインデックス
                clickedWindowType = 'bag_window';
                break;
            }
            drawnIndex++;
        }
    }

        // ------------------------------------------------------------
    // 2.5. 装備ウィンドウが開いている場合の判定
    // ------------------------------------------------------------
    const equipWin = (typeof gameWindows !== 'undefined') ? gameWindows["equipment"] : null;
    let equipSlotType = '';

    const isRingLikeItem = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        const idNum = Number(obj.item_id ?? obj.itemId ?? obj.id ?? 0);
        const tStr = String(obj.type || obj.name || '').toLowerCase();
        const cStr = String(obj.category || obj.slotType || obj.item_type || '').toLowerCase();
        return (
            idNum === 30005 ||
            tStr === 'ring' ||
            tStr === 'ring_emerald' ||
            tStr.startsWith('ring_') ||
            cStr === 'ring' ||
            tStr.includes('ring') ||
            tStr.includes('指輪')
        );
    };

    if (targetIndex === -1 && equipWin && equipWin.isOpen && Array.isArray(equipWin.slotHitAreas)) {
        const hitArea = equipWin.slotHitAreas.find(area =>
            clickX >= area.x &&
            clickX <= area.x + area.w &&
            clickY >= area.y &&
            clickY <= area.y + area.h
        );

        if (hitArea && hitArea.slotType) {
            equipSlotType = String(hitArea.slotType);
            clickedWindowType = 'equipment_window';

            const equipSlotLower = equipSlotType.toLowerCase();
            const isRingSlotClick = Boolean(
                hitArea.isRingSlot ||
                equipSlotLower === 'ring' ||
                equipSlotLower.startsWith('ring_') ||
                equipSlotLower.startsWith('ring')
            );
            const isWeaponSlotClick = (
                equipSlotLower === 'weapon' ||
                equipSlotLower === 'sword' ||
                equipSlotLower.includes('sword') ||
                equipSlotLower.includes('weapon')
            );
            const isShieldSlotClick = (
                equipSlotLower === 'shield' ||
                equipSlotLower.includes('shield')
            );

            const slotIndexMap = {
                weapon: 100,
                sword: 100,
                shield: 101,
                cape: 102,
                avatar: 103,
                ring: 104,
                ring1: 104,
                ring_emerald: 104
            };
            targetIndex = isRingSlotClick
                ? 104
                : (slotIndexMap[equipSlotType] !== undefined ? slotIndexMap[equipSlotType] : 200);
            console.log('🖱️ [EQ-HIT] スロットヒット:', { clickX, clickY, hitArea, targetIndex });

            // 🌟 分離したドロップ判定を呼び出し（対象アイテムをドロップした場合はここで終了）
            if (handleEquipSlotDropTest(equipSlotType, targetIndex)) {
                return;
            }

            window._pendingGrabbedSlotIndex = -1;

            // 🌟 装備中アイテムを掴みホバー切り替え（同じスロット再クリックで解除）
            const slotKey = `${equipSlotType}_${targetIndex}`;
            const heroEquips = (typeof hero !== 'undefined' && hero && hero.equipment) ? hero.equipment : {};
            const heroInvList = (typeof hero !== 'undefined' && hero && Array.isArray(hero.inventory)) ? hero.inventory : [];
            const isAvatarSlot = (equipSlotType === 'avatar');
            const isEquippedItem = (inv) => Boolean(inv && (inv.isEquipped || inv.equipped));

            const equippedAvatarInv = heroInvList.find(inv => {
                if (!isEquippedItem(inv)) return false;
                const k = String(inv.name || inv.type || inv.avatar_key || '').toLowerCase();
                return k.startsWith('avatar_');
            }) || null;

            const equippedAvatarKey = equippedAvatarInv
                ? (equippedAvatarInv.name || equippedAvatarInv.type || equippedAvatarInv.avatar_key)
                : (typeof hero !== 'undefined' && hero && (hero.equippedAvatar || hero.avatarKey) ? (hero.equippedAvatar || hero.avatarKey) : null);

            const equippedRingInv = isRingSlotClick
                ? (heroInvList.find(inv => isEquippedItem(inv) && isRingLikeItem(inv)) || null)
                : null;

            const equippedWeaponInv = isWeaponSlotClick
                ? (heroInvList.find(inv => {
                    if (!isEquippedItem(inv)) return false;
                    const st = String(inv.slotType || '').toLowerCase();
                    const tp = String(inv.type || '').toLowerCase();
                    const nm = String(inv.name || '').toLowerCase();
                    return st === 'weapon' || st === 'sword' || tp.includes('sword') || tp.includes('weapon') || nm.includes('剣') || nm.includes('ソード');
                }) || null)
                : null;

            const equippedShieldInv = isShieldSlotClick
                ? (heroInvList.find(inv => {
                    if (!isEquippedItem(inv)) return false;
                    const st = String(inv.slotType || '').toLowerCase();
                    const tp = String(inv.type || '').toLowerCase();
                    const nm = String(inv.name || '').toLowerCase();
                    return st === 'shield' || tp.includes('shield') || nm.includes('盾') || nm.includes('シールド');
                }) || null)
                : null;

            const rawSlotEquip = heroEquips[equipSlotType]
                ?? (isWeaponSlotClick ? (heroEquips.weapon ?? heroEquips.sword ?? null) : null)
                ?? (isShieldSlotClick ? (heroEquips.shield ?? null) : null);

            const slotEquipKey = (rawSlotEquip && typeof rawSlotEquip === 'object')
                ? (rawSlotEquip.type || rawSlotEquip.name || rawSlotEquip.item_id || rawSlotEquip.id || null)
                : rawSlotEquip;

            const fallbackEquipObj = equippedWeaponInv || equippedShieldInv || null;
            const fallbackEquipKey = fallbackEquipObj
                ? (fallbackEquipObj.type || fallbackEquipObj.name || fallbackEquipObj.item_id || fallbackEquipObj.id || null)
                : null;

            const displayTarget = isAvatarSlot
                ? equippedAvatarKey
                : (
                    slotEquipKey ??
                    fallbackEquipKey ??
                    (isRingSlotClick
                        ? (heroEquips.ring ?? heroEquips.ring1 ?? heroEquips.ring_emerald ?? (equippedRingInv ? (equippedRingInv.type || equippedRingInv.name || 'ring_emerald') : null))
                        : null)
                );

            if (window._grabbedEquipHover && window._grabbedEquipHover.slotKey === slotKey) {
                window._grabbedEquipHover = null;
                canvas.style.cursor = "grab";
            } else if (displayTarget) {
                const invMatch = isAvatarSlot
                    ? equippedAvatarInv
                    : (
                        heroInvList.find(inv => {
                            if (!isEquippedItem(inv)) return false;
                            if (isRingSlotClick && isRingLikeItem(inv)) return true;
                            if (isWeaponSlotClick && inv === equippedWeaponInv) return true;
                            if (isShieldSlotClick && inv === equippedShieldInv) return true;
                            const targetStr = String(displayTarget).toLowerCase();
                            return (
                                String(inv.type || '').toLowerCase() === targetStr ||
                                String(inv.name || '').toLowerCase() === targetStr ||
                                String(inv.item_id ?? inv.id ?? '').toLowerCase() === targetStr ||
                                String(inv.slotType || '').toLowerCase() === equipSlotLower
                            );
                        }) || (rawSlotEquip && typeof rawSlotEquip === 'object' ? rawSlotEquip : fallbackEquipObj)
                    );

                window._grabbedEquipHover = {
                    slotKey,
                    data: {
                        ...(invMatch || {}),
                        type: (invMatch && invMatch.type) || displayTarget,
                        item_id: (invMatch && (invMatch.item_id || invMatch.itemId || invMatch.id)) || displayTarget,
                        name: (invMatch && (invMatch.displayName || invMatch.display_name || invMatch.name || invMatch.label)) || displayTarget,
                        isCircleIcon: isAvatarSlot ? true : Boolean(invMatch && invMatch.isCircleIcon)
                    }
                };
                canvas.style.cursor = "grabbing";
            } else {
                window._grabbedEquipHover = null;
                canvas.style.cursor = "pointer";
            }
        }
    }

    // ------------------------------------------------------------
    // 3. ダブルクリックの実行判定 (共通ロジック)
    // ------------------------------------------------------------
    if (targetIndex !== -1) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastClickTime;

        // 🌟 「同じウィンドウの同じスロット」を「400ミリ秒以内」に2回クリックしたか？
        if (lastClickIndex === targetIndex && lastClickWindow === clickedWindowType && timeDiff < 400 && timeDiff > 50) {
            console.log(`[Doubleclick] (${clickedWindowType}) スロット ${targetIndex} のダブルクリックを検知！`);

            if (clickedWindowType === 'equipment_window') {
                console.log('🔍 [EQ-DEBUG] equipSlotType:', equipSlotType);
                console.log('🔍 [EQ-DEBUG] hero.equipment:', typeof hero !== 'undefined' ? hero?.equipment : 'hero undefined');

                const invList = (typeof hero !== 'undefined' && hero && Array.isArray(hero.inventory))
                    ? hero.inventory
                    : [];

                console.log(
                    '🔍 [EQ-DEBUG] inventory 一覧:',
                    invList.map((inv, idx) => ({
                        idx,
                        name: inv?.name,
                        type: inv?.type,
                        slotType: inv?.slotType,
                        isEquipped: inv?.isEquipped
                    }))
                );

                const target = String(equipSlotType || '').toLowerCase();
                const isAvatarSlot = (target === 'avatar');
                const isRingSlot = (target === 'ring' || target.startsWith('ring_') || target.startsWith('ring'));
                const heroEquips = (typeof hero !== 'undefined' && hero && hero.equipment)
                    ? hero.equipment
                    : {};
                const equippedRef =
                    heroEquips[equipSlotType] ??
                    (isRingSlot ? (heroEquips.ring ?? heroEquips.ring1 ?? heroEquips.ring_emerald ?? null) : null);

                const invIndex = invList.findIndex(inv => {
                    if (!inv) return false;
                    const invSlotType = String(inv.slotType || '').toLowerCase();
                    const invType = String(inv.type || '').toLowerCase();
                    const invName = String(inv.name || '').toLowerCase();
                    const invCat = String(inv.category || inv.item_type || '').toLowerCase();
                    const invAvatarKey = String(inv.avatar_key || inv.avatarKey || '').toLowerCase();
                    const invId = String(inv.id || inv.item_id || inv.itemId || '').toLowerCase();
                    const invIdNum = Number(inv.item_id ?? inv.itemId ?? inv.id ?? 0);

                    if (isAvatarSlot) {
                        const isAvatarItem =
                            Boolean(inv.isCircleIcon) ||
                            invSlotType === 'avatar' ||
                            invType === 'avatar' ||
                            invType.startsWith('avatar_') ||
                            invName.startsWith('avatar_') ||
                            invAvatarKey.startsWith('avatar_');

                        if (isAvatarItem) {
                            console.log('🎯 [EQ-DEBUG] アバター候補アイテム発見:', {
                                isEquipped: inv.isEquipped,
                                inv
                            });
                        }
                        return Boolean(inv.isEquipped) && isAvatarItem;
                    }

                    if (isRingSlot) {
                        const isRingItem =
                            invIdNum === 30005 ||
                            invSlotType === 'ring' ||
                            invSlotType.startsWith('ring_') ||
                            invType === 'ring' ||
                            invType === 'ring_emerald' ||
                            invType.startsWith('ring_') ||
                            invCat === 'ring' ||
                            invName.includes('ring') ||
                            invName.includes('指輪');

                        if (isRingItem) {
                            console.log('🎯 [EQ-DEBUG] 指輪候補アイテム発見:', {
                                isEquipped: inv.isEquipped || inv.equipped,
                                inv
                            });
                        }
                        return Boolean(inv.isEquipped || inv.equipped) && isRingItem;
                    }

                    const isWeaponSlot = (target === 'weapon' || target === 'sword');
                    const matchedType = (
                        invSlotType === target ||
                        invType === target ||
                        (isWeaponSlot && (
                            invSlotType === 'sword' ||
                            invSlotType === 'weapon' ||
                            invType.includes('sword') ||
                            invType.includes('weapon') ||
                            invName.includes('剣') ||
                            invName.includes('ソード')
                        ))
                    );

                    const refStr = (typeof equippedRef === 'string')
                        ? equippedRef.toLowerCase()
                        : (equippedRef ? String(equippedRef.name || equippedRef.type || equippedRef.id || '').toLowerCase() : '');

                    const matchedRef = Boolean(refStr) && (
                        invType === refStr ||
                        invName === refStr ||
                        invId === refStr ||
                        (refStr === 'sword' && isWeaponSlot && (
                            invType.includes('sword') ||
                            invType.includes('weapon') ||
                            invName.includes('剣') ||
                            invName.includes('ソード')
                        ))
                    );

                    if (matchedType || matchedRef) {
                        console.log('🎯 [EQ-DEBUG] 候補アイテム発見:', {
                            matchedType,
                            matchedRef,
                            isEquipped: inv.isEquipped,
                            inv
                        });
                    }

                    return Boolean(inv.isEquipped) && (matchedType || matchedRef);
                });

                console.log('🔍 [EQ-DEBUG] 最終 invIndex:', invIndex);

                if (isAvatarSlot) {
                    if (invIndex !== -1 && invList[invIndex]) {
                        invList[invIndex].isEquipped = false;
                        invList[invIndex].equipped = false;
                    }
                    if (typeof hero !== 'undefined' && hero) {
                        if (hero.equipment && typeof hero.equipment === 'object' && 'avatar' in hero.equipment) {
                            hero.equipment.avatar = null;
                        }
                        hero.equippedAvatar = null;
                        hero.avatarKey = null;
                        hero.avatarVisual = null;
                    }
                    if (typeof window !== 'undefined') {
                        window._grabbedEquipHover = null;
                    }
                    canvas.style.cursor = "grab";
                }

                if (invIndex !== -1 && typeof socket !== 'undefined' && socket) {
                    console.log(`🚀 [EQ-DEBUG] socket.emit("equipItem") 送信 -> slotIndex: ${invIndex}`);
                    socket.emit('equipItem', { slotIndex: invIndex });
                    if (typeof playEquipSound === 'function') playEquipSound();
                } else if (isAvatarSlot && typeof socket !== 'undefined' && socket) {
                    console.log('🚀 [EQ-DEBUG] socket.emit("unequip_avatar") 送信');
                    socket.emit('unequip_avatar', { slotType: 'avatar' });
                    if (typeof playEquipSound === 'function') playEquipSound();
                } else {
                    console.warn('⚠️ [EQ-DEBUG] 送信スキップ:', {
                        invIndex,
                        hasSocket: typeof socket !== 'undefined' && Boolean(socket)
                    });
                }

                if (isAvatarSlot) {
                    if (typeof updateProfileEquipment === 'function' && typeof hero !== 'undefined') {
                        updateProfileEquipment(hero);
                    }
                    if (typeof drawBagGrid === 'function') {
                        drawBagGrid();
                    }
                }

                lastClickTime = 0;
                lastClickIndex = -1;
                lastClickWindow = '';
                return;
            }

            // ヒーローのインベントリ配列からアイテムを取得（10枠・50枠どちらも hero.inventory を参照）
            const item = (hero && hero.inventory) ? hero.inventory[targetIndex] : (typeof inventoryVisualBuffer !== 'undefined' ? inventoryVisualBuffer[targetIndex] : null);

            if (!item) {
                lastClickTime = 0;
                lastClickIndex = -1;
                lastClickWindow = '';
                return;
            }

            console.log(`${targetIndex}番のアイテム:`, item);

            // ------------------------------------------------------------
            // 🌟 4. トレードウィンドウが開いている場合の割り込み処理
            // ------------------------------------------------------------
            const tradeEl = document.getElementById('trade-window');
            const isTradeOpen = (tradeEl && tradeEl.style.display !== 'none' && tradeEl.style.display !== '');

            if (isTradeOpen) {
                // 🔒 自分が交換ロック済み（#my-trade-overlay 表示中）なら陳列不可
                const myOverlay = document.getElementById('my-trade-overlay');
                const isLocked = (window._isMyTradeLocked === true) ||
                    (myOverlay && (myOverlay.style.display === 'block' || (myOverlay.style.display === '' && window.getComputedStyle(myOverlay).display !== 'none')));

                if (isLocked) {
                    console.log("⚠️ 交換確定（ロック）中のためアイテムを陳列できません。");
                    lastClickTime = 0;
                    lastClickIndex = -1;
                    lastClickWindow = '';
                    return;
                }

                // 相手が入室しているかチェック（「（待機中...）」や空欄のときはガードする）
                const targetNameEl = document.getElementById('trade-target-name');
                const nameText = targetNameEl ? targetNameEl.innerText.trim() : "";
                const hasOpponent = nameText !== "" && !nameText.includes("待機中");

                if (!hasOpponent) {
                    console.log("⚠️ 相手が入室するまでアイテムを陳列することはできません。");
                    lastClickTime = 0;
                    lastClickIndex = -1;
                    lastClickWindow = '';
                    return;
                }

                // すでに同じインベントリスロットのアイテムがトレード枠に置いてあるかチェック
                const alreadyExists = myTradeSlots.some(slot => slot && slot.slot_index === targetIndex);
                if (alreadyExists) {
                    console.log("⚠️ このアイテムはすでにトレードスロットに陳列されています！");
                    lastClickTime = 0;
                    lastClickIndex = -1;
                    lastClickWindow = '';
                    return;
                }

                // 🌟 トレードスロット（9枠）がすべて埋まっていないかチェック
                const emptySlotIndex = myTradeSlots.findIndex(slot => slot === null);
                if (emptySlotIndex === -1) {
                    console.log("⚠️ トレードスロットがいっぱいです（最大9個まで）！");
                    lastClickTime = 0;
                    lastClickIndex = -1;
                    lastClickWindow = '';
                    return;
                }

                // 🌟 5. 個数が2個以上、かつ装備品以外なら数量選択モーダルを表示
                const itemCount = Number(item.count) || 1;
                const rawItemIdTrade = Number(item.item_id ?? item.itemId ?? item.id ?? 0);
                const itemTypeTrade = (item.type || "").toLowerCase();
                const itemCatTrade = (item.category || item.item_type || "").toLowerCase();
                const isEquipment = (
                    itemTypeTrade === 'sword' ||
                    itemTypeTrade === 'armor' ||
                    itemTypeTrade === 'helmet' ||
                    itemTypeTrade === 'shield' ||
                    itemTypeTrade === 'ring' ||
                    itemTypeTrade.startsWith('ring_') ||
                    itemCatTrade === 'ring' ||
                    rawItemIdTrade === 30005
                );

                if (itemCount > 1 && !isEquipment) {
                    if (typeof openTradeQuantityModal === 'function') {
                        openTradeQuantityModal(item, itemCount, (selectedQty) => {
                            // モーダル確定時点でもロック状態と空きスロットを再確認
                            const currentOverlay = document.getElementById('my-trade-overlay');
                            const stillLocked = (window._isMyTradeLocked === true) ||
                                (currentOverlay && (currentOverlay.style.display === 'block' || (currentOverlay.style.display === '' && window.getComputedStyle(currentOverlay).display !== 'none')));
                            if (stillLocked) {
                                console.log("⚠️ 交換確定（ロック）中のためアイテムを陳列できません。");
                                return;
                            }

                            // モーダル内で空きスロットを再確認して安全に追加
                            const currentEmptyCheck = myTradeSlots.findIndex(slot => slot === null);
                            if (currentEmptyCheck === -1) {
                                console.log("⚠️ トレードスロットがいっぱいです（最大9個まで）！");
                                return;
                            }

                            const tradeItem = { ...item };
                            tradeItem.count = selectedQty;
                            tradeItem.slot_index = targetIndex;

                            myTradeSlots[currentEmptyCheck] = tradeItem;
                            updateMyTradeDisplay();

                            socket.emit('updateTradeOffer', {
                                tradeSlots: myTradeSlots,
                                targetId: window._currentTradePartnerId || null
                            });
                        });

                        selectedSlotIndex = -1;
                        lastClickTime = 0;
                        lastClickIndex = -1;
                        lastClickWindow = '';
                        return;
                    } else {
                        console.error("❌ openTradeQuantityModal 関数が見つかりません！");
                    }
                }

                // 🌟 【修正箇所】直接追加ルートでも常に最新の空きスロットインデックスを再取得して安全に代入
                const directEmptyCheck = myTradeSlots.findIndex(slot => slot === null);
                if (directEmptyCheck === -1) {
                    console.log("⚠️ トレードスロットがいっぱいです（最大9個まで）！");
                    lastClickTime = 0;
                    lastClickIndex = -1;
                    lastClickWindow = '';
                    return;
                }

                console.log(`[Trade] トレードスロットへアイテムを追加します: スロット ${targetIndex}`);

                const tradeItemDirect = { ...item };
                tradeItemDirect.slot_index = targetIndex;
                myTradeSlots[directEmptyCheck] = tradeItemDirect;
                updateMyTradeDisplay();

                socket.emit('updateTradeOffer', {
                    tradeSlots: myTradeSlots,
                    targetId: window._currentTradePartnerId || null
                });

                selectedSlotIndex = -1;

                lastClickTime = 0;
                lastClickIndex = -1;
                lastClickWindow = '';
                return;
            }

            // アイテムの識別名やカテゴリを取得
            const itemName = (item.name || "").toLowerCase();
            const itemType = (item.type || "").toLowerCase();
            const itemCat = (item.category || item.item_type || "").toLowerCase();
            const rawItemId = Number(item.item_id ?? item.itemId ?? item.id ?? 0);

            const isRing = (
                rawItemId === 30005 ||
                itemType === 'ring' ||
                itemType === 'ring_emerald' ||
                itemType.startsWith('ring_') ||
                itemCat === 'ring' ||
                itemName.includes('ring') ||
                itemName.includes('指輪')
            );

            const isEquipment = (
                isRing ||
                itemType === 'sword' ||
                itemType === 'shield' ||
                itemName.includes('剣') ||
                itemName.includes('盾') ||
                itemName.includes('sword') ||
                itemName.includes('shield')
            );

            if (isEquipment) {
                console.log(`[Equip] スロット ${targetIndex} の装備品を脱着します: ${itemName}`);
                socket.emit('equipItem', { slotIndex: targetIndex });
            } else {
                const targetItemName = item.name || item.type || "";
                console.log(`[ItemUse] スロット ${targetIndex} の消費アイテムを使用します: ${targetItemName}`);

                socket.emit('useConsumableItem', {
                    slotIndex: targetIndex,
                    item: item,
                    itemName: targetItemName
                });
            }

            if (typeof playEquipSound === 'function') playEquipSound();

            selectedSlotIndex = -1;

            lastClickTime = 0;
            lastClickIndex = -1;
            lastClickWindow = '';
        } else {
            lastClickTime = currentTime;
            lastClickIndex = targetIndex;
            lastClickWindow = clickedWindowType;
        }
    } else {
        lastClickIndex = -1;
        lastClickWindow = '';
    }
});

// ============================================================
// :::EQUIP_SLOT_DROP_TEST::: 装備スロットへの強化書ドロップ判定・強化適用
// ============================================================
function handleEquipSlotDropTest(equipSlotType, targetIndex) {
    const grabbedSlotIdx = (typeof selectedSlotIndex !== 'undefined' && selectedSlotIndex !== -1)
        ? selectedSlotIndex
        : ((typeof window._pendingGrabbedSlotIndex === 'number') ? window._pendingGrabbedSlotIndex : -1);

    const grabbedItem = (grabbedSlotIdx !== -1 && typeof hero !== 'undefined' && hero && Array.isArray(hero.inventory))
        ? hero.inventory[grabbedSlotIdx]
        : null;

    const rawScrollId = grabbedItem
        ? (grabbedItem.item_id ?? grabbedItem.id ?? grabbedItem.type)
        : null;
    const numericScrollId = Number(rawScrollId);

    const scrollSpecs = {
        2000001: {
            targetCategory: 'sword',
            successRate: 0.30,
            destroyRate: 0.50,
            statBonus: { atk: 5, str: 3, def: 1 }
        },
        2100001: {
            targetCategory: 'sword',
            successRate: 0.60,
            destroyRate: 0.00,
            statBonus: { atk: 2, str: 1, def: 0 }
        },
        2000002: {
            targetCategory: 'shield',
            successRate: 0.30,
            destroyRate: 0.50,
            statBonus: { atk: 3, str: 2, def: 0 }
        },
        2100002: {
            targetCategory: 'shield',
            successRate: 0.60,
            destroyRate: 0.00,
            statBonus: { atk: 2, str: 1, def: 0 }
        },
        3000001: {
            targetCategory: 'all_equip',
            isStarScroll: true,
            successRate: 0.60,
            destroyRate: 0.00,
            starBonus: 1,
            statBonus: { atk: 0, str: 0, def: 0 }
        }
    };

    const scrollSpec = grabbedItem ? (scrollSpecs[numericScrollId] || scrollSpecs[String(rawScrollId)]) : null;
    if (!scrollSpec) {
        return false;
    }

    const logChat = (msg) => {
        if (typeof appendLocalSystemChat === 'function') {
            appendLocalSystemChat(msg);
        } else if (typeof addChatMessage === 'function') {
            addChatMessage(msg, 'system');
        } else {
            console.log(msg);
        }
    };

    const resetGrabState = () => {
        if (typeof selectedSlotIndex !== 'undefined') selectedSlotIndex = -1;
        window._pendingGrabbedSlotIndex = -1;
        if (typeof lastBagClickTime !== 'undefined') lastBagClickTime = 0;
        if (typeof lastBagClickIndex !== 'undefined') lastBagClickIndex = -1;
        window._grabbedEquipHover = null;
        if (typeof canvas !== 'undefined' && canvas && canvas.style) {
            canvas.style.cursor = 'grab';
        }
        if (typeof drawBagGrid === 'function') {
            drawBagGrid();
        }
    };

    const isStarScroll = Boolean(scrollSpec.isStarScroll);
    const slotStr = String(equipSlotType || '').toLowerCase();
    const isShieldTarget = scrollSpec.targetCategory === 'shield';
    const isSwordSlot = ['weapon', 'sword', 'onehandsword', 'mainhand', 'equip_weapon', 'equip_sword'].includes(slotStr);
    const isShieldSlot = ['shield', 'offhand', 'subhand', 'equip_shield', 'equip_offhand'].includes(slotStr);
    const isAnyEquipSlot = isSwordSlot || isShieldSlot || ['cape', 'ring', 'helmet', 'armor', 'gloves', 'shoes', 'equip', 'equipment', 'accessory'].includes(slotStr);

    // 1. ドロップ先スロットと強化書の対象部位チェック
    if (isStarScroll) {
        if (!isAnyEquipSlot) {
            logChat('スターの書は装備スロットにのみ使用できます。');
            resetGrabState();
            return true;
        }
    } else {
        if (isShieldTarget && !isShieldSlot) {
            logChat('この書は盾にのみ使用できます。');
            resetGrabState();
            return true;
        }
        if (!isShieldTarget && !isSwordSlot) {
            logChat('この書は片手剣にのみ使用できます。');
            resetGrabState();
            return true;
        }
    }

    const matchesCategoryItem = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        const t = String(obj.type || obj.category || obj.itemType || obj.item_type || obj.name || '').toLowerCase();
        const slot = String(obj.slotType || obj.equipSlot || obj.slot || '').toLowerCase();

        if (isStarScroll) {
            const equipTokens = ['sword', 'weapon', 'shield', 'offhand', 'cape', 'mantle', 'ring', 'helmet', 'hat', 'armor', 'gloves', 'glove', 'shoes', 'shoe', 'boots', 'equip'];
            const matchesSlot = isShieldSlot
                ? (t.includes('shield') || slot.includes('shield') || slot.includes('offhand'))
                : isSwordSlot
                    ? (!t.includes('shield') && !slot.includes('shield') && !slot.includes('offhand'))
                    : true;
            return matchesSlot && (
                Boolean(obj.equipment_id || obj.equipmentId) ||
                equipTokens.some(tok => t.includes(tok) || slot.includes(tok))
            );
        }

        if (isShieldTarget) {
            return t === 'shield' || t.includes('shield') || slot.includes('shield') || slot.includes('offhand');
        }
        if (t === 'shield' || t.includes('shield') || slot.includes('shield') || slot.includes('offhand')) {
            return false;
        }
        return t === 'sword' || t === 'weapon' || t.includes('sword') || t.includes('weapon') || slot.includes('weapon') || slot.includes('sword') || slot.includes('mainhand');
    };

    // 2. 対象装備の実体を厳密に特定
    let targetEquipObj = null;
    let targetEquipInvIndex = -1;
    let resolvedEquipKey = null;

    const slotKeysByCategory = isStarScroll
        ? (isShieldSlot
            ? ['shield', 'offHand', 'subHand']
            : (isSwordSlot
                ? ['weapon', 'sword', 'oneHandSword', 'mainHand']
                : [equipSlotType, 'weapon', 'sword', 'shield', 'cape', 'ring', 'helmet', 'armor', 'gloves', 'shoes'].filter(Boolean)))
        : (isShieldTarget
            ? ['shield', 'offHand', 'subHand']
            : ['weapon', 'sword', 'oneHandSword', 'mainHand']);

    if (typeof hero !== 'undefined' && hero) {
        // まず hero.equipment 側から該当カテゴリのスロットを探す
        if (hero.equipment && typeof hero.equipment === 'object') {
            for (const key of slotKeysByCategory) {
                const val = hero.equipment[key];
                if (val && typeof val === 'object' && matchesCategoryItem(val)) {
                    targetEquipObj = val;
                    resolvedEquipKey = key;
                    break;
                }
            }
        }

        // 次に hero.inventory 側から該当カテゴリかつ装備中のアイテムを探す
        if (Array.isArray(hero.inventory)) {
            targetEquipInvIndex = hero.inventory.findIndex((inv) => {
                if (!inv || typeof inv !== 'object') return false;
                if (!inv.isEquipped && !inv.equipped) return false;
                if (!matchesCategoryItem(inv)) return false;

                if (targetEquipObj && inv === targetEquipObj) return true;
                if (
                    targetEquipObj &&
                    (targetEquipObj.instanceId || targetEquipObj.equipment_id || targetEquipObj.db_id)
                ) {
                    if (targetEquipObj.instanceId && inv.instanceId === targetEquipObj.instanceId) return true;
                    if ((targetEquipObj.equipment_id || targetEquipObj.equipmentId) &&
                        Number(inv.equipment_id || inv.equipmentId) === Number(targetEquipObj.equipment_id || targetEquipObj.equipmentId)) {
                        return true;
                    }
                    if (targetEquipObj.db_id && Number(inv.db_id) === Number(targetEquipObj.db_id)) return true;
                }
                return !targetEquipObj;
            });

            if (targetEquipInvIndex !== -1) {
                const invObj = hero.inventory[targetEquipInvIndex];
                if (targetEquipObj && targetEquipObj !== invObj) {
                    // 装備スロット側の強化値があればインベントリ側へ同期して同一参照に揃える
                    Object.assign(invObj, {
                        atk: targetEquipObj.atk ?? invObj.atk,
                        str: targetEquipObj.str ?? invObj.str,
                        def: targetEquipObj.def ?? invObj.def,
                        star: targetEquipObj.star ?? invObj.star,
                        successCount: targetEquipObj.successCount ?? invObj.successCount,
                        failCount: targetEquipObj.failCount ?? invObj.failCount
                    });
                }
                targetEquipObj = invObj;
                if (resolvedEquipKey && hero.equipment) {
                    hero.equipment[resolvedEquipKey] = targetEquipObj;
                }
            }
        }
    }

    if (!targetEquipObj || typeof targetEquipObj !== 'object' || !matchesCategoryItem(targetEquipObj)) {
        if (isStarScroll) {
            logChat('スターの書を貼る装備が装備されていません。');
        } else {
            logChat(isShieldTarget ? '強化対象の盾が装備されていません。' : '強化対象の片手剣が装備されていません。');
        }
        resetGrabState();
        return true;
    }

    const totalUpgradeMax = Number(targetEquipObj.totalUpgrade ?? 7);
    const usedUpgradeCount = Number(targetEquipObj.successCount || 0) + Number(targetEquipObj.failCount || 0);
    const remainUpgrade = Math.max(0, totalUpgradeMax - usedUpgradeCount);

    // スター書はアップグレード可能回数を消費しないため、通常強化書のみ残り回数チェック
    if (!isStarScroll && remainUpgrade <= 0) {
        resetGrabState();
        return true;
    }

    // 3. 強化書のスペック定義
    const defaultLabel = isShieldTarget ? '盾' : (isSwordSlot ? '片手剣' : '装備');
    const equipName = targetEquipObj.displayName || targetEquipObj.name || targetEquipObj.type || defaultLabel;
    const equipInstanceId = targetEquipObj.instanceId || null;
    const resolvedEquipId =
        (targetEquipObj && (targetEquipObj.equipment_id || targetEquipObj.equipmentId)) ||
        null;
    const scrollDbId = grabbedItem.db_id || null;
    const scrollInstanceId = grabbedItem.instanceId || null;

    // 4. 強化書を1枚消費
    let remainingScrollCount = 0;
    if (hero && Array.isArray(hero.inventory) && grabbedSlotIdx !== -1 && hero.inventory[grabbedSlotIdx]) {
        const scrollItem = hero.inventory[grabbedSlotIdx];
        const curCount = Number(scrollItem.count ?? scrollItem.quantity ?? 1);
        if (curCount > 1) {
            remainingScrollCount = curCount - 1;
            scrollItem.count = remainingScrollCount;
            scrollItem.quantity = remainingScrollCount;
        } else {
            remainingScrollCount = 0;
            scrollItem.count = 0;
            scrollItem.quantity = 0;
            hero.inventory[grabbedSlotIdx] = null;
        }
    }

    // 5. 成功・失敗・破壊の確率判定
    const isSuccess = Math.random() < scrollSpec.successRate;
    let isDestroyed = false;

    const bonusAtk = Number(scrollSpec.statBonus.atk || 0);
    const bonusStr = Number(scrollSpec.statBonus.str || 0);
    const bonusDef = Number(scrollSpec.statBonus.def || 0);
    const bonusStar = Number(scrollSpec.starBonus || 0);

    if (isSuccess) {
        if (isStarScroll) {
            targetEquipObj.star = Number(targetEquipObj.star || 0) + bonusStar;
        } else {
            targetEquipObj.atk = Number(targetEquipObj.atk || 0) + bonusAtk;
            targetEquipObj.str = Number(targetEquipObj.str || 0) + bonusStr;
            targetEquipObj.def = Number(targetEquipObj.def || 0) + bonusDef;
            targetEquipObj.successCount = Number(targetEquipObj.successCount || 0) + 1;
        }

        if (targetEquipInvIndex !== -1 && Array.isArray(hero.inventory)) {
            hero.inventory[targetEquipInvIndex] = targetEquipObj;
        }
        if (resolvedEquipKey && hero.equipment && hero.equipment[resolvedEquipKey]) {
            hero.equipment[resolvedEquipKey] = targetEquipObj;
        }

        if (typeof recalculateHeroStats === 'function') {
            recalculateHeroStats(hero);
        } else if (typeof updateHeroStats === 'function') {
            updateHeroStats(hero);
        }

        if (typeof playEnhanceSuccessSound === 'function') {
            playEnhanceSuccessSound();
        } else if (typeof playEffect === 'function' && typeof soundBuffers !== 'undefined' && soundBuffers && soundBuffers.enhanceSuccess) {
            playEffect(soundBuffers.enhanceSuccess, 0.5);
        }

        if (isStarScroll) {
            logChat(`★ スターが宿り、${equipName} のスターが +${bonusStar} されました！（現在 ★${targetEquipObj.star}）`);
        } else {
            const bonusParts = [];
            if (bonusAtk > 0) bonusParts.push(`物理攻撃力+${bonusAtk}`);
            if (bonusStr > 0) bonusParts.push(`STR+${bonusStr}`);
            if (bonusDef > 0) bonusParts.push(`物理防御力+${bonusDef}`);
            const bonusText = bonusParts.length > 0 ? `（${bonusParts.join(', ')}）` : '';

            logChat(`✨ 書が光り輝き、神秘的な力が ${equipName} に伝わりました。${bonusText}`);
        }
    } else {
        // スター書は失敗しても破壊されず、アップグレード可能回数（failCount）も消費しない
        if (!isStarScroll) {
            targetEquipObj.failCount = Number(targetEquipObj.failCount || 0) + 1;
            const effectiveDestroyRate = Number(scrollSpec.destroyRate || 0);
            isDestroyed = effectiveDestroyRate > 0 && (Math.random() < effectiveDestroyRate);
        }

        if (targetEquipInvIndex !== -1 && Array.isArray(hero.inventory)) {
            hero.inventory[targetEquipInvIndex] = targetEquipObj;
        }
        if (resolvedEquipKey && hero.equipment && hero.equipment[resolvedEquipKey]) {
            hero.equipment[resolvedEquipKey] = targetEquipObj;
        }

        if (typeof playEnhanceFailSound === 'function') {
            playEnhanceFailSound();
        } else if (typeof playEffect === 'function' && typeof soundBuffers !== 'undefined' && soundBuffers && soundBuffers.enhanceFail) {
            playEffect(soundBuffers.enhanceFail, 0.5);
        }

        if (isDestroyed) {
            if (targetEquipInvIndex !== -1 && Array.isArray(hero.inventory) && hero.inventory[targetEquipInvIndex] === targetEquipObj) {
                hero.inventory[targetEquipInvIndex] = null;
            }
            if (resolvedEquipKey && hero.equipment && hero.equipment[resolvedEquipKey] === targetEquipObj) {
                hero.equipment[resolvedEquipKey] = null;
            }
            logChat(`💥 呪いにより ${equipName} は跡形もなく破壊されました…。`);
        } else if (isStarScroll) {
            logChat(`💨 スターは宿りませんでしたが、${equipName} は無事でした（アップグレード回数は減りません）。`);
        } else {
            logChat(`💨 書が光り輝きましたが、${equipName} には何の変化も起きませんでした。`);
        }
    }

    // 6. サーバー側へ結果を送信
    if (typeof socket !== 'undefined' && socket && typeof socket.emit === 'function') {
        socket.emit('enhance_equip', {
            scrollId: Number.isFinite(numericScrollId) ? numericScrollId : rawScrollId,
            scrollItemId: Number.isFinite(numericScrollId) ? numericScrollId : rawScrollId,
            scrollDbId,
            scrollInstanceId,
            remainingScrollCount,
            equipmentId: resolvedEquipId,
            instanceId: equipInstanceId,
            equipSlotType: resolvedEquipKey || equipSlotType || (isShieldTarget ? 'shield' : 'weapon'),
            targetIndex: targetEquipInvIndex !== -1 ? targetEquipInvIndex : targetIndex,
            scrollSlotIndex: grabbedSlotIdx,
            equipInvIndex: targetEquipInvIndex,
            isStarScroll,
            isSuccess,
            isDestroyed,
            star: Number(targetEquipObj.star || 0),
            statBonus: isSuccess ? scrollSpec.statBonus : null,
            updatedItem: isDestroyed ? null : Object.assign({}, targetEquipObj, {
                equipment_id: resolvedEquipId,
                star: Number(targetEquipObj.star || 0),
                slot_index: targetEquipInvIndex !== -1 ? targetEquipInvIndex : targetEquipObj.slot_index
            })
        });
    }

    resetGrabState();
    return true;
}

// トレード用の数量選択モーダルを表示する関数
function openTradeQuantityModal(item, maxCount, onComplete) {
    // すでに開いているモーダルがあれば削除
    const existing = document.getElementById('trade-qty-modal');
    if (existing) existing.remove();

    // モーダルのHTML要素を動的生成
    const modal = document.createElement('div');
    modal.id = 'trade-qty-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.6); display: flex; justify-content: center; align-items: center; z-index: 9999;
    `;

    modal.innerHTML = `
        <div style="background: #1e293b; padding: 20px; border-radius: 8px; color: #fff; width: 280px; text-align: center; border: 1px solid #475569;">
            <h3 style="margin-top: 0; font-size: 16px;">数量を選択 (${item.name || item.type})</h3>
            <p style="font-size: 13px; color: #94a3b8;">所持数: ${maxCount}</p>
            <input type="number" id="trade-qty-input" value="1" min="1" max="${maxCount}" style="width: 80px; padding: 6px; font-size: 16px; text-align: center; background: #0f172a; color: #fff; border: 1px solid #64748b; border-radius: 4px;">
            <div style="margin-top: 20px; display: flex; justify-content: space-around;">
                <button id="trade-qty-cancel" style="padding: 6px 14px; background: #64748b; color: #fff; border: none; border-radius: 4px; cursor: pointer;">キャンセル</button>
                <button id="trade-qty-ok" style="padding: 6px 14px; background: #3b82f6; color: #fff; border: none; border-radius: 4px; cursor: pointer;">決定</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const input = document.getElementById('trade-qty-input');
    input.focus();
    input.select();

    // 決定ボタン
    document.getElementById('trade-qty-ok').onclick = () => {
        let val = parseInt(input.value, 10);
        if (isNaN(val) || val < 1) val = 1;
        if (val > maxCount) val = maxCount;
        modal.remove();
        onComplete(val);
    };

    // キャンセルボタン
    document.getElementById('trade-qty-cancel').onclick = () => {
        modal.remove();
    };
}

// ============================================================
// :::TRADE_TOOLTIP_RENDERER::: 🎨 ツールチップ描画処理（相手の変数名自動対応版）
// ============================================================
let hoveredTradeItem = null;
let tooltipMouseX = 0;
let tooltipMouseY = 0;

function setupTradeGridListeners() {
    const myGrid = document.getElementById('my-slot-grid');
    const oppGrid = document.getElementById('opponent-slot-grid');

    // 🌟 1. 自分のトレード枠の紐付け
    if (myGrid && !myGrid.dataset.listenerAttached) {
        myGrid.dataset.listenerAttached = "true";
        
        myGrid.addEventListener('mousemove', (e) => {
            const rect = myGrid.getBoundingClientRect();
            const localX = e.clientX - rect.left;
            const localY = e.clientY - rect.top;
            const col = Math.floor(localX / (rect.width / 3));
            const row = Math.floor(localY / (rect.height / 3));
            const slotIndex = row * 3 + col;

            const currentMySlots = typeof myTradeSlots !== 'undefined' ? myTradeSlots : [];
            if (currentMySlots[slotIndex]) {
                hoveredTradeItem = currentMySlots[slotIndex];
                tooltipMouseX = e.clientX;
                tooltipMouseY = e.clientY;
            } else {
                hoveredTradeItem = null;
            }
        });

        myGrid.addEventListener('mouseleave', () => {
            hoveredTradeItem = null;
        });
    }

    // 🌟 2. 相手のトレード枠の紐付け（複数の変数名を自動で探す安全設計）
    if (oppGrid && !oppGrid.dataset.listenerAttached) {
        oppGrid.dataset.listenerAttached = "true";
        
        oppGrid.addEventListener('mousemove', (e) => {
            const rect = oppGrid.getBoundingClientRect();
            const localX = e.clientX - rect.left;
            const localY = e.clientY - rect.top;
            const col = Math.floor(localX / (rect.width / 3));
            const row = Math.floor(localY / (rect.height / 3));
            const slotIndex = row * 3 + col;

            // 相手のアイテムが入っていそうなグローバル変数を片っ端からチェック
            const currentOppSlots = 
                (typeof opponentTradeSlots !== 'undefined' && opponentTradeSlots) ? opponentTradeSlots :
                (typeof otherTradeSlots !== 'undefined' && otherTradeSlots) ? otherTradeSlots :
                (typeof partnerTradeSlots !== 'undefined' && partnerTradeSlots) ? partnerTradeSlots :
                (typeof targetTradeSlots !== 'undefined' && targetTradeSlots) ? targetTradeSlots : [];

            if (currentOppSlots[slotIndex]) {
                hoveredTradeItem = currentOppSlots[slotIndex];
                tooltipMouseX = e.clientX;
                tooltipMouseY = e.clientY;
            } else {
                hoveredTradeItem = null;
            }
        });

        oppGrid.addEventListener('mouseleave', () => {
            hoveredTradeItem = null;
        });
    }
}

// 毎フレームの描画ループ（drawGame内）で呼び出す関数
function renderTradeTooltips(ctx, hero) {
    const tradeEl = document.getElementById('trade-window');
    const isTradeOpen = (tradeEl && tradeEl.style.display !== 'none' && tradeEl.style.display !== '');

    if (!isTradeOpen) {
        hoveredTradeItem = null; // ウィンドウが閉じたらクリア
        return;
    }

    setupTradeGridListeners();

    if (!hoveredTradeItem || typeof drawItemTooltip !== 'function') {
        return;
    }

    const canvasRect = canvas.getBoundingClientRect();
    const renderX = tooltipMouseX - canvasRect.left;
    const renderY = tooltipMouseY - canvasRect.top;

    // ※もし tCtx が定義されていない環境であれば ctx に書き換えてください
    const tooltipCtx = typeof tCtx !== 'undefined' ? tCtx : ctx;
    drawItemTooltip(tooltipCtx, hoveredTradeItem, renderX, renderY, hero);
}

// 相手がトレード枠や金額を変更したときに関係データを受け取る
socket.on('syncOpponentTrade', (data) => {
    if (!data) return;

    // 1. アイテムスロットの更新
    if (data.tradeSlots) {
        opponentTradeSlots = data.tradeSlots;
        updateOpponentTradeDisplay(); // 相手のアイテム画面を更新
    }

    // 🌟 2. 【追加】金額の更新を反映する
    if (data.gold !== undefined && data.gold !== null) {
        opponentTradeCurrency = Number(data.gold) || 0;
        
        // 金額の表示を更新する関数を呼ぶ（関数名が違っていたらお手元の名前に合わせてください）
        if (typeof updateTradeCurrencyDisplay === 'function') {
            updateTradeCurrencyDisplay();
        }
    }
});

// 相手の切断などによりトレードがキャンセルされたとき
socket.on('tradeCancelled', (data) => {
    console.log("⚠️ 相手が切断したため、トレードがキャンセルされました。");
    
    // トレードウィンドウを非表示にする
    const tradeEl = document.getElementById('trade-window');
    if (tradeEl) tradeEl.style.display = 'none';
    
    // 自分側のトレードスロットや相手のスロット配列をクリアしておく
    if (typeof myTradeSlots !== 'undefined') myTradeSlots = [null, null, null, null, null, null, null, null, null];
    if (typeof opponentTradeSlots !== 'undefined') opponentTradeSlots = [null, null, null, null, null, null, null, null, null];
    
    // 必要なら画面表示もリフレッシュ
    if (typeof updateMyTradeDisplay === 'function') updateMyTradeDisplay();
    if (typeof updateOpponentTradeDisplay === 'function') updateOpponentTradeDisplay();
});

// ============================================================
// :::TRADE_WINDOW_DRAG::: 🖱️ トレードウィンドウのドラッグ移動機能
// ============================================================
function initTradeWindowDrag() {
    const tradeWindow = document.getElementById('trade-window');
    const tradeHeader = document.getElementById('trade-header');

    if (!tradeWindow || !tradeHeader) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    tradeHeader.addEventListener('mousedown', (e) => {
        // ボタンや閉じるボタンを押した時はドラッグを開始しない
        if (e.target.tagName === 'BUTTON') return;

        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;

        // 現在の中央配置（transform）を解除し、現在のピクセル座標を絶対位置に固定する
        const rect = tradeWindow.getBoundingClientRect();
        tradeWindow.style.transform = 'none';
        tradeWindow.style.left = rect.left + 'px';
        tradeWindow.style.top = rect.top + 'px';

        initialLeft = rect.left;
        initialTop = rect.top;

        // テキスト選択などを防ぐ
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;

        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;

        tradeWindow.style.left = (initialLeft + deltaX) + 'px';
        tradeWindow.style.top = (initialTop + deltaY) + 'px';
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
    });
}

// ページ読み込み完了時やスクリプト実行時に有効化
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initTradeWindowDrag();
} else {
    document.addEventListener('DOMContentLoaded', initTradeWindowDrag);
}

// ============================================================
// :::GOLD_DROP_MODAL::: 💰 数量指定ドロップ用オリジナルUI
// ============================================================
function openGoldDropModal(currentGold = null, onConfirm = null) {
    // すでに開いている場合は一度閉じて重複を防ぐ
    const existing = document.getElementById('custom-gold-drop-modal');
    if (existing) {
        existing.remove();
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'custom-gold-drop-modal';
    backdrop.style.cssText = [
        'position: fixed',
        'inset: 0',
        'background: rgba(10, 15, 28, 0.72)',
        'display: flex',
        'align-items: center',
        'justify-content: center',
        'z-index: 2147483647',
        'backdrop-filter: blur(2px)'
    ].join(';');

    const panel = document.createElement('div');
    panel.style.cssText = [
        'width: 300px',
        'background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
        'border: 1px solid rgba(250, 204, 21, 0.45)',
        'border-radius: 10px',
        'padding: 18px',
        'color: #f8fafc',
        'box-shadow: 0 14px 34px rgba(0, 0, 0, 0.55)',
        'font-family: sans-serif'
    ].join(';');

    // ダイアログ内の操作が背面へ伝播・貫通しないように停止
    const stopEvent = (e) => {
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
        }
    };

    ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel'].forEach((eventName) => {
        panel.addEventListener(eventName, stopEvent);
        if (eventName !== 'click') {
            backdrop.addEventListener(eventName, stopEvent);
        }
    });

    const titleEl = document.createElement('div');
    titleEl.textContent = '💰 所持金を捨てる';
    titleEl.style.cssText = 'font-size: 15px; font-weight: bold; color: #facc15; margin-bottom: 6px;';

    const goldInfoEl = document.createElement('div');
    goldInfoEl.textContent = currentGold !== null ? `現在の所持金: ${currentGold} G` : '捨てる数量を入力してください';
    goldInfoEl.style.cssText = 'font-size: 12px; color: #94a3b8; margin-bottom: 12px;';

    const inputEl = document.createElement('input');
    inputEl.type = 'number';
    inputEl.min = '1';
    if (currentGold !== null) {
        inputEl.max = String(currentGold);
    }
    inputEl.value = currentGold !== null ? String(Math.min(100, Math.max(1, currentGold))) : '100';
    inputEl.style.cssText = [
        'width: 100%',
        'box-sizing: border-box',
        'padding: 8px 10px',
        'border-radius: 6px',
        'border: 1px solid #475569',
        'background: #020617',
        'color: #f8fafc',
        'font-size: 15px',
        'font-weight: bold',
        'outline: none',
        'margin-bottom: 8px'
    ].join(';');

    // クイック選択ボタン（10 / 100 / 全額）
    const quickRow = document.createElement('div');
    quickRow.style.cssText = 'display: flex; gap: 6px; margin-bottom: 12px;';

    const makeQuickBtn = (label, getValue) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.style.cssText = [
            'flex: 1',
            'padding: 4px 6px',
            'font-size: 11px',
            'border-radius: 5px',
            'border: 1px solid #334155',
            'background: #1e293b',
            'color: #e2e8f0',
            'cursor: pointer'
        ].join(';');
        btn.onclick = (e) => {
            stopEvent(e);
            const val = getValue();
            if (val !== null && val > 0) {
                inputEl.value = String(val);
                errorEl.textContent = '';
            }
        };
        return btn;
    };

    quickRow.appendChild(makeQuickBtn('10', () => 10));
    quickRow.appendChild(makeQuickBtn('100', () => 100));
    if (currentGold !== null && currentGold > 0) {
        quickRow.appendChild(makeQuickBtn('全額', () => currentGold));
    }

    const errorEl = document.createElement('div');
    errorEl.style.cssText = 'min-height: 16px; font-size: 11px; color: #f87171; margin-bottom: 10px;';

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display: flex; justify-content: flex-end; gap: 8px;';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'キャンセル';
    cancelBtn.style.cssText = [
        'padding: 7px 12px',
        'border-radius: 6px',
        'border: 1px solid #475569',
        'background: transparent',
        'color: #cbd5e1',
        'font-size: 12px',
        'cursor: pointer'
    ].join(';');

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.textContent = '捨てる';
    confirmBtn.style.cssText = [
        'padding: 7px 14px',
        'border-radius: 6px',
        'border: none',
        'background: #eab308',
        'color: #0f172a',
        'font-weight: bold',
        'font-size: 12px',
        'cursor: pointer'
    ].join(';');

    const closeModal = () => {
        window.removeEventListener('keydown', onKeyDown);
        backdrop.remove();
    };

    const submitAmount = () => {
        const amount = Math.floor(Number(inputEl.value));
        if (!Number.isFinite(amount) || amount <= 0) {
            errorEl.textContent = '1以上の金額を入力してください。';
            return;
        }
        if (currentGold !== null && amount > currentGold) {
            errorEl.textContent = '所持金を超える金額は指定できません。';
            return;
        }
        closeModal();
        if (typeof onConfirm === 'function') {
            onConfirm(amount);
        }
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape') {
            closeModal();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            submitAmount();
        }
    };

    cancelBtn.onclick = (e) => {
        stopEvent(e);
        closeModal();
    };
    confirmBtn.onclick = (e) => {
        stopEvent(e);
        submitAmount();
    };
    backdrop.addEventListener('click', (e) => {
        stopEvent(e);
        if (e.target === backdrop) {
            closeModal();
        }
    });
    window.addEventListener('keydown', onKeyDown);

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(confirmBtn);

    panel.appendChild(titleEl);
    panel.appendChild(goldInfoEl);
    panel.appendChild(inputEl);
    panel.appendChild(quickRow);
    panel.appendChild(errorEl);
    panel.appendChild(btnRow);
    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);

    inputEl.focus();
    inputEl.select();
}

// ============================================================
// :::GOLD_UI_CONTROLLER::: 💰 所持金UIのクリック判定
// ============================================================
canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    const drawX = 25;
    const drawY = 90;
    const barW = 150;
    const barH = 32;

    if (clickX >= drawX && clickX <= drawX + barW &&
        clickY >= drawY && clickY <= drawY + barH) {
        
        console.log("💰 所持金UIがクリックされました！");

        const currentGold = (typeof hero !== 'undefined' && hero && typeof hero.gold === 'number')
            ? hero.gold
            : null;

        openGoldDropModal(currentGold, (amount) => {
            if (typeof socket !== 'undefined') {
                socket.emit('chat', { text: `/dropgold ${amount}` });
            }
        });
    }
});

// 🛡️ 装備着脱などでステータスが更新された時の受け取り
// 🖥️ クライアント側の受信処理の例
socket.on('player_status_update', (data) => {
    if (!hero || !data) return;

    // 🌟 サーバーから送られてきたすべてのステータス（baseStrやbonusStrを含む）を hero に反映！
    Object.assign(hero, data);

    if ('equippedRing' in data) {
        hero.equippedRing = data.equippedRing;
        hero.ringKey = data.equippedRing;
    }
    if (data.equipped && typeof data.equipped === 'object') {
        hero.equipped = Object.assign({}, hero.equipped || {}, data.equipped);
    }

    console.log('[StatusUpdate Received]', hero);
});

// 🌟 サーバーの通信とは「別ルート」でホバーを描画する専用ループ
// view.js 内の drawItemHoverLoop を修正
/*
function drawItemHoverLoop() {
    if (selectedSlotIndex === -1) {
        requestAnimationFrame(drawItemHoverLoop);
        return;
    }

    const item = inventoryVisualBuffer[selectedSlotIndex];
    if (item) {
        ctx.save();
        
        // 🌟 ここで透明度を設定（0.0が透明、1.0が不透明）
        // 0.6 にすると、後ろが少し透けて「掴んでいる感」が出ます
        ctx.globalAlpha = 0.6;

        const displaySize = 30; 
        const itemImg = itemImages[item.type];

        if (itemImg && itemImg.complete && itemImg.width > 0) {
            // 中心を合わせて描画
            ctx.drawImage(
                itemImg, 
                mouseX - (displaySize / 2), 
                mouseY - (displaySize / 2), 
                displaySize, 
                displaySize
            );
        } else {
            // 予備の枠も少し薄く出す
            ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
            ctx.strokeRect(mouseX - 15, mouseY - 15, 30, 30);
        }

        // 📝 文字も少しだけ薄くして、画像に合わせます
        //ctx.globalAlpha = 0.8; 
        //ctx.fillStyle = "white";
        //ctx.font = "bold 14px Arial";
        //ctx.textAlign = "center";
        //ctx.shadowBlur = 4;
        //ctx.shadowColor = "black";
        //ctx.fillText(item.type, mouseX, mouseY + 30);
        
        ctx.restore(); // 🌟 restoreを呼ぶことで、他の描画まで薄くなるのを防ぎます
    }
		
    requestAnimationFrame(drawItemHoverLoop);
}
*/

// 🌟 そして一番最後に、このループを最初に1回だけ動かします
//drawItemHoverLoop();

//inventoryVisualBuffer[0] = { type: 'My Sword', def: 50 };

// view.js の一番下（書き換え）

// デバッグウィンドウを表示するかどうかのスイッチ
//let showDebugWindow = true; 

// 🛠️ 開発用：現在のUIの状態を可視化する
/*
function drawUIDebugInfo() {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(10, canvas.height - 120, 200, 110); // 左下に黒い枠を表示

    ctx.fillStyle = "#00ff00"; // デバッグ文字は緑色
    ctx.font = "12px monospace";
    ctx.fillText("--- UI DEBUG ---", 20, canvas.height - 100);
    ctx.fillText(`Window Open : ${gameWindows.status.isOpen}`, 20, canvas.height - 85);
    ctx.fillText(`Current Tab : ${currentTab}`, 20, canvas.height - 70);
    ctx.fillText(`Available AP: ${apPoints}`, 20, canvas.height - 55);
    ctx.fillText(`Is Dragging : ${isDragging}`, 20, canvas.height - 40);
    ctx.fillText(`Win Pos     : ${Math.round(winX)}, ${Math.round(winY)}`, 20, canvas.height - 25);
    ctx.restore();
}
*/

// ==========================================
// 🛠️ デバッグ表示の強制実行コード
// ==========================================

// 2. 既存の描画に割り込んでデバッグを表示する
// このコードは 1秒間に 60回、画面の一番手前にデバッグ情報を上書きします。
// ==========================================
// 🛠️ デバッグ表示の修正版（アイテム数取得を強化）
// ==========================================
/*
function autoDebugRender() {
    try {
        if (typeof ctx !== 'undefined' && typeof hero !== 'undefined') {
            if (showDebugWindow) {
                const x = 10;
                const y = 50;
                const w = 220;
                const h = 160; // 少し広げました

                // 背景
                ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
                ctx.fillRect(x, y, w, h);
                ctx.strokeStyle = "#00ff00";
                ctx.lineWidth = 2;
                ctx.strokeRect(x, y, w, h);

                // 文字
                ctx.fillStyle = "#00ff00";
                ctx.font = "14px monospace";
                
                let line = 0;
                const draw = (txt) => {
                    ctx.fillText(txt, x + 10, y + 25 + (line * 20));
                    line++;
                };

                // --- アイテム数の判定ロジック ---
                //droppedItems, items, allItems のどれかにデータが入っているかチェック
                let itemCount = 0;
                if (typeof droppedItems !== 'undefined' && droppedItems) {
                    itemCount = Array.isArray(droppedItems) ? droppedItems.length : Object.keys(droppedItems).length;
                } else if (typeof items !== 'undefined' && items) {
                    itemCount = Array.isArray(items) ? items.length : Object.keys(items).length;
                }

                draw(`[Mouse]  X:${Math.floor(mouseX)} Y:${Math.floor(mouseY)}`);
                draw(`[Player] HP:${hero.hp}/${hero.maxHp}`);
                draw(`[Pos]    X:${Math.floor(hero.x)} Y:${Math.floor(hero.y)}`);
                draw(`[Items]  Dropped: ${itemCount}`); // 修正したカウントを表示
                draw(`[Server] ${serverDebugInfo.players ? "Sync: OK" : "Sync: Waiting"}`);
                draw(`[AP]     Points: ${hero.ap || 0}`);
                draw(`[Status] ${gameWindows.status.isOpen ? "UI:Open" : "UI:Closed"}`);
            }
        }
    } catch (err) {
        // エラーログ（疲れている時は無理に見なくて大丈夫です）
    }
    requestAnimationFrame(autoDebugRender);
}

// 実行開始
autoDebugRender();
*/

// 'D'キーで表示切り替え
/*
window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'd') {
        showDebugWindow = !showDebugWindow;
        console.log("Debug Window:", showDebugWindow);
    }
});
*/

// ==========================================
// 🛡️ 究極の安定版：STRUPボタン・ホバー音システム
// ==========================================
/*
(function() {
    let wasHover = false; // 「前のフレームでマウスが乗っていたか」を記憶

    // ゲームのメイン描画（requestAnimationFrame）に同期させる
    function updateHoverSystem() {
        try {
            // ステータス画面が開いている時だけ処理
            if (typeof gameWindows.status.isOpen !== 'undefined' && gameWindows.status.isOpen) {
                
                // ボタンの当たり判定（座標のズレをなくすため毎回計算）
                const bX = winX + 160; 
                const bY = winY + 55;
                const bW = 40; 
                const bH = 20;

                // 今この瞬間のマウス座標と比較（1フレームに1回だけ判定）
                const isOver = (mouseX >= bX && mouseX <= bX + bW && 
                               mouseY >= bY && mouseY <= bY + bH);

                if (isOver) {
                    // 「さっきまで外にいて、今中に入った」瞬間だけ音を鳴らす
                    if (!wasHover) {
                        if (typeof playMouseOver1Sound === 'function') {
                            playMouseOver1Sound();
                        }
                        wasHover = true; // 旗を立てる
                    }
                } else {
                    // 外に出たら即座に旗を下ろす
                    wasHover = false;
                }
            } else {
                wasHover = false;
            }
        } catch (e) {
            // エラーを握りつぶしてゲームを止めない
        }
        // 画面の更新（60fps）に合わせて実行
        requestAnimationFrame(updateHoverSystem);
    }

    updateHoverSystem();
})();
*/

/*
window.addEventListener('keydown', (event) => {
    if (event.key === 'i' || event.key === 'I') {
        // インベントリのスイッチを反転させる
        isInventoryOpen = !isInventoryOpen;
        
        // コンソールに状態を出して確認（F12で見れます）
        console.log("Inventory Window State:", isInventoryOpen);
    }
});
*/

// 💡 補足：
// 元の autoDebugRender() 内にあった requestAnimationFrame(autoDebugRender); は不要になります。
// 代わりに、drawUIOverlay() などのメインの描画ループの中で 
// windowStack を通じて drawExtraWindow(); が呼ばれるようにしてください。

/**
 * 📺 画面上に現在のチャンネルを表示する
 */
 /*
function drawCurrentChannel() {
    // 自分のキャラ(hero)が存在し、チャンネル情報を持っているか確認
    if (typeof hero !== 'undefined' && hero.channel) {
        ctx.save(); // 現在の描画状態を保存

        // 文字のスタイル設定
        ctx.font = "bold 18px 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        ctx.textAlign = "left";
        
        // 少し影をつけて見やすくする
        ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        // 文字の色（少し目立つ色にすると良いです）
        ctx.fillStyle = "#fbbf24"; // 黄色っぽい色
        
        // 画面の左上に表示（座標 x: 20, y: 35 くらい）
        ctx.fillText(`📡 Channel: ${hero.channel}`, 20, 35);

        ctx.restore(); // 描画状態を元に戻す
    }
}
*/

(function () {
  const overlay = document.getElementById('login-overlay');
  const shell = overlay ? overlay.querySelector('.login-shell.ac-shell') : null;
  const loginPanel = document.getElementById('login-tab-panel-login');
  const newsPanel = document.getElementById('login-tab-panel-news');
  const rankingPanel = document.getElementById('login-tab-panel-ranking');
  const loginBtn = document.getElementById('tab-btn-login');
  const newsBtn = document.getElementById('tab-btn-news');
  const rankingBtn = document.getElementById('tab-btn-ranking');
  if (!overlay || !shell || !loginPanel) return;

  const secondaryPanels = [newsPanel, rankingPanel].filter(Boolean);
  const secondaryBtns = [newsBtn, rankingBtn].filter(Boolean);

  let lockedHeight = 0;
  let isApplying = false;

  function isPanelVisible(panel) {
    if (!panel) return false;
    if (panel.hasAttribute('hidden')) return false;
    const style = window.getComputedStyle(panel);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function isSecondaryTabActive() {
    if (secondaryBtns.some((btn) => btn.getAttribute('aria-selected') === 'true' || btn.classList.contains('is-active'))) {
      return true;
    }
    return secondaryPanels.some((panel) => isPanelVisible(panel));
  }

  function isOverlayVisible() {
    const style = window.getComputedStyle(overlay);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function captureLoginHeight() {
    if (!isOverlayVisible() || isSecondaryTabActive()) return lockedHeight;

    // 固定解除した状態で実際のログインタブ外枠高さを計測
    shell.style.removeProperty('height');
    shell.style.removeProperty('min-height');
    shell.style.setProperty('max-height', '96vh', 'important');

    const rect = shell.getBoundingClientRect();
    const maxCap = Math.floor(window.innerHeight * 0.96);
    const measured = Math.min(Math.round(rect.height), maxCap);

    if (measured > 200) {
      lockedHeight = measured;
      shell.dataset.loginLockedHeight = String(measured);
    }
    return lockedHeight;
  }

  function enforceHeight() {
    if (isApplying) return;
    isApplying = true;
    try {
      if (!isOverlayVisible()) return;

      if (isSecondaryTabActive()) {
        const h = lockedHeight || Number(shell.dataset.loginLockedHeight) || captureLoginHeight();
        if (h > 200) {
          const px = `${h}px`;
          if (shell.style.getPropertyValue('height') !== px) {
            shell.style.setProperty('height', px, 'important');
          }
          if (shell.style.getPropertyValue('min-height') !== px) {
            shell.style.setProperty('min-height', px, 'important');
          }
          if (shell.style.getPropertyValue('max-height') !== px) {
            shell.style.setProperty('max-height', px, 'important');
          }
        }
      } else {
        shell.style.removeProperty('height');
        shell.style.removeProperty('min-height');
        shell.style.setProperty('max-height', '96vh', 'important');
        captureLoginHeight();
      }
    } finally {
      isApplying = false;
    }
  }

  function runSync() {
    if (!isSecondaryTabActive()) {
      captureLoginHeight();
    }
    enforceHeight();
    requestAnimationFrame(() => {
      if (!isSecondaryTabActive()) captureLoginHeight();
      enforceHeight();
    });
  }

  if (typeof window.switchLoginOverlayTab === 'function' && !window.switchLoginOverlayTab._heightGuardWrapped) {
    const origSwitch = window.switchLoginOverlayTab;
    window.switchLoginOverlayTab = function (tabName) {
      if (tabName === 'login' && !isSecondaryTabActive()) {
        captureLoginHeight();
      }
      const res = origSwitch.apply(this, arguments);
      runSync();
      setTimeout(runSync, 30);
      setTimeout(runSync, 120);
      return res;
    };
    window.switchLoginOverlayTab._heightGuardWrapped = true;
  }

  const attrObserver = new MutationObserver(() => {
    runSync();
  });
  attrObserver.observe(overlay, { attributes: true, attributeFilter: ['style', 'class'] });
  attrObserver.observe(loginPanel, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
  secondaryPanels.forEach((panel) => {
    attrObserver.observe(panel, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
  });
  if (loginBtn) attrObserver.observe(loginBtn, { attributes: true, attributeFilter: ['aria-selected', 'class'] });
  secondaryBtns.forEach((btn) => {
    attrObserver.observe(btn, { attributes: true, attributeFilter: ['aria-selected', 'class'] });
  });

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      if (isApplying) return;
      if (!isSecondaryTabActive()) {
        captureLoginHeight();
      } else {
        const h = lockedHeight || Number(shell.dataset.loginLockedHeight);
        if (h > 200 && Math.round(shell.getBoundingClientRect().height) !== h) {
          enforceHeight();
        }
      }
    });
    ro.observe(shell);
  }

  window.addEventListener('resize', () => {
    lockedHeight = 0;
    delete shell.dataset.loginLockedHeight;
    runSync();
  });

  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest('#tab-btn-login, #tab-btn-news, #tab-btn-ranking, [onclick*="switchLoginOverlayTab"]')) {
      runSync();
      setTimeout(runSync, 50);
    }
  });

  runSync();
})();

(function () {
  const searchBtn = document.getElementById('wiki-hero-search-btn');
  const searchInput = document.getElementById('wiki-hero-search-input');
  const resultsBox = document.getElementById('wiki-hero-search-results');
  const resultsList = document.getElementById('wiki-search-results-list');
  const metaLabel = document.getElementById('wiki-search-meta');
  const closeBtn = document.getElementById('wiki-search-close-btn');
  const scopeContainer = document.getElementById('ac-wiki-search-scope');

  // 非表示にするエリア（情報ゲート / 何しに来た？）
  const gateSection = document.querySelector('#login-tab-panel-login .ac-gate-section');
  const purposeBox = document.querySelector('#login-tab-panel-login .purpose-box.ac-purpose-box');

  if (!searchBtn || !searchInput || !resultsBox || !resultsList) return;

  let currentScope = 'all';
  let searchSeq = 0;

  if (scopeContainer) {
    scopeContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.ac-wiki-scope-btn');
      if (!btn) return;
      currentScope = btn.dataset.scope || 'all';
      scopeContainer.querySelectorAll('.ac-wiki-scope-btn').forEach((el) => {
        const active = el === btn;
        el.classList.toggle('is-active', active);
        el.style.background = active ? '#236327' : '#ffffff';
        el.style.color = active ? '#ffffff' : '#235327';
        el.style.borderColor = active ? '#236327' : '#68a36c';
      });
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const rightPanel = resultsBox.closest('.ac-panel');
  let savedRightPanelHeight = 0;

  function setSearchMode(isSearching) {
    if (isSearching) {
      // 情報ゲート等を隠す「前」に現在の右カラムの高さを記憶して固定
      if (rightPanel && resultsBox.style.display === 'none') {
        const rect = rightPanel.getBoundingClientRect();
        if (rect.height > 100) {
          savedRightPanelHeight = Math.round(rect.height);
          rightPanel.style.minHeight = `${savedRightPanelHeight}px`;
        }
      }
      resultsBox.style.display = 'flex';
      if (gateSection) gateSection.style.display = 'none';
      if (purposeBox) purposeBox.style.display = 'none';
    } else {
      // 元のメニューに戻る時に高さ固定を解除
      resultsBox.style.display = 'none';
      if (gateSection) gateSection.style.display = '';
      if (purposeBox) purposeBox.style.display = '';
      if (rightPanel) {
        rightPanel.style.minHeight = '';
      }
      savedRightPanelHeight = 0;
    }
  }

  function buildExcerpt(text, keyword) {
    if (!text) return '';
    const plain = String(text).replace(/\s+/g, ' ').trim();
    if (!plain) return '';
    if (!keyword) {
      return plain.length > 60 ? `${plain.slice(0, 60)}…` : plain;
    }
    const lowerPlain = plain.toLowerCase();
    const lowerKw = keyword.toLowerCase();
    const idx = lowerPlain.indexOf(lowerKw);
    if (idx === -1) {
      return plain.length > 60 ? `${plain.slice(0, 60)}…` : plain;
    }
    const start = Math.max(0, idx - 16);
    const end = Math.min(plain.length, idx + keyword.length + 34);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < plain.length ? '…' : '';
    return `${prefix}${plain.slice(start, end)}${suffix}`;
  }

  function renderCombinedResults(keyword, items) {
    if (!Array.isArray(items) || items.length === 0) {
      const trimmedKeyword = (keyword || '').trim();
      const createHref = trimmedKeyword
        ? `/wiki/new?title=${encodeURIComponent(trimmedKeyword)}`
        : '/wiki/new';
      const createLabel = trimmedKeyword
        ? `「${escapeHtml(trimmedKeyword)}」のページを作成`
        : '新しいページを作成';

      resultsList.innerHTML = `
        <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 10px 12px; color: #475569;">
          <div style="font-size: 11px; margin-bottom: 6px;">
            ${trimmedKeyword
              ? `「${escapeHtml(trimmedKeyword)}」に一致するページ・コラム・シリーズ・アプリは見つかりませんでした。`
              : '一致するページ・コラム・シリーズ・アプリは見つかりませんでした。'}
          </div>
          <a href="${escapeHtml(createHref)}"
             data-create-title="${escapeHtml(trimmedKeyword)}"
             style="display: inline-block; font-size: 10.5px; font-weight: 700; color: #236327; text-decoration: none; padding: 4px 8px; background: #ffffff; border: 1px solid #b7dfb0; border-radius: 6px;">
            + ${createLabel}
          </a>
        </div>
      `;
      return;
    }

    resultsList.innerHTML = items.map((item) => {
      const resultType = item.resultType || 'page';
      const readingText = item.reading ? `（${item.reading}）` : '';

      if (resultType === 'app') {
        const titleText = item.title || '無題アプリ';
        const appHref = item.app_url
          ? item.app_url
          : (item.app_id ? `/app/${encodeURIComponent(item.app_id)}` : '#');
        const isExternal = /^https?:\/\//i.test(appHref);
        const summaryExcerpt = buildExcerpt(item.summary, keyword);
        const subInfo = item.category
          ? `カテゴリ: ${item.category}${summaryExcerpt ? ` / ${summaryExcerpt}` : ''}`
          : summaryExcerpt;

        return `
          <a href="${escapeHtml(appHref)}"
             ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}
             data-result-type="app"
             data-app-id="${escapeHtml(item.app_id || '')}"
             style="display: block; text-decoration: none; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 9px 12px; margin-bottom: 6px; color: inherit;">
            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
              <div style="font-weight: 900; color: #0f766e; font-size: 12.5px;">
                <span style="display: inline-block; font-size: 9.5px; font-weight: 800; background: #ccfbf1; color: #115e59; padding: 1px 6px; border-radius: 4px; margin-right: 5px; vertical-align: middle;">アプリ</span>
                ${escapeHtml(titleText)}
              </div>
              ${item.category ? `
                <span style="font-size: 10px; color: #0f766e; white-space: nowrap;">
                  ${escapeHtml(item.category)}
                </span>
              ` : ''}
            </div>
            ${subInfo ? `
              <div style="font-size: 10.5px; color: #334155; margin-top: 3px;">
                ${escapeHtml(subInfo)}
              </div>
            ` : ''}
            <div style="font-size: 10px; color: #6b7280; margin-top: 3px;">
              ID: ${escapeHtml(item.app_id || '')}
            </div>
          </a>
        `;
      }

      if (resultType === 'series') {
        const titleText = item.title || '無題シリーズ';
        const serHref = item.series_id ? `/series/${encodeURIComponent(item.series_id)}` : '#';
        const descExcerpt = buildExcerpt(item.description, keyword);
        const subInfo = item.category ? `カテゴリ: ${item.category}${descExcerpt ? ` / ${descExcerpt}` : ''}` : descExcerpt;

        return `
          <a href="${escapeHtml(serHref)}"
             data-result-type="series"
             data-series-id="${escapeHtml(item.series_id || '')}"
             style="display: block; text-decoration: none; background: #fdf7ff; border: 1px solid #e9d5ff; border-radius: 8px; padding: 9px 12px; margin-bottom: 6px; color: inherit;">
            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
              <div style="font-weight: 900; color: #6b21a8; font-size: 12.5px;">
                <span style="display: inline-block; font-size: 9.5px; font-weight: 800; background: #f3e8ff; color: #6b21a8; padding: 1px 6px; border-radius: 4px; margin-right: 5px; vertical-align: middle;">シリーズ</span>
                ${escapeHtml(titleText)}
                ${readingText ? `<span style="font-weight: 600; color: #8648c4; font-size: 11px;">${escapeHtml(readingText)}</span>` : ''}
              </div>
              <span style="font-size: 10px; color: #64748b; white-space: nowrap;">
                PT: ${Number(item.total_pt || 0)}
              </span>
            </div>
            ${subInfo ? `
              <div style="font-size: 10.5px; color: #4a3520; margin-top: 3px;">
                ${escapeHtml(subInfo)}
              </div>
            ` : ''}
            <div style="font-size: 10px; color: #6b7280; margin-top: 3px;">
              ID: ${escapeHtml(item.series_id || '')}
            </div>
          </a>
        `;
      }

      if (resultType === 'column') {
        const titleText = item.title || '無題コラム';
        const colHref = item.column_id ? `/column/${encodeURIComponent(item.column_id)}` : '#';
        const excerpt = buildExcerpt(item.body, keyword);
        const subInfo = item.category ? `カテゴリ: ${item.category}` : excerpt;

        return `
          <a href="${escapeHtml(colHref)}"
             data-result-type="column"
             data-column-id="${escapeHtml(item.column_id || '')}"
             style="display: block; text-decoration: none; background: #f5f8ff; border: 1px solid #c7d7fe; border-radius: 8px; padding: 9px 12px; margin-bottom: 6px; color: inherit;">
            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
              <div style="font-weight: 900; color: #1d4ed8; font-size: 12.5px;">
                <span style="display: inline-block; font-size: 9.5px; font-weight: 800; background: #dbeafe; color: #1e40af; padding: 1px 6px; border-radius: 4px; margin-right: 5px; vertical-align: middle;">コラム</span>
                ${escapeHtml(titleText)}
                ${readingText ? `<span style="font-weight: 600; color: #3b66b5; font-size: 11px;">${escapeHtml(readingText)}</span>` : ''}
              </div>
              <span style="font-size: 10px; color: #64748b; white-space: nowrap;">
                PT: ${Number(item.total_pt || 0)}
              </span>
            </div>
            ${subInfo ? `
              <div style="font-size: 10.5px; color: #334155; margin-top: 3px;">
                ${escapeHtml(subInfo)}
              </div>
            ` : ''}
            <div style="font-size: 10px; color: #6b7280; margin-top: 3px;">
              ID: ${escapeHtml(item.column_id || '')}
            </div>
          </a>
        `;
      }

      const titleText = item.title || '無題ページ';
      const pageHref = item.page_id ? `/wiki/${encodeURIComponent(item.page_id)}` : '#';
      const subText = item.subtitle || item.label_text || item.logo_text || '';

      return `
        <a href="${escapeHtml(pageHref)}"
           data-result-type="page"
           data-page-id="${escapeHtml(item.page_id || '')}"
           style="display: block; text-decoration: none; background: #f4fbf2; border: 1px solid #b7dfb0; border-radius: 8px; padding: 9px 12px; margin-bottom: 6px; color: inherit;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
            <div style="font-weight: 900; color: #236327; font-size: 12.5px;">
              <span style="display: inline-block; font-size: 9.5px; font-weight: 800; background: #dcfce7; color: #166534; padding: 1px 6px; border-radius: 4px; margin-right: 5px; vertical-align: middle;">ページ</span>
              ${escapeHtml(titleText)}
              ${readingText ? `<span style="font-weight: 600; color: #4c7c50; font-size: 11px;">${escapeHtml(readingText)}</span>` : ''}
            </div>
            <span style="font-size: 10px; color: #64748b; white-space: nowrap;">
              PT: ${Number(item.total_pt || 0)}
            </span>
          </div>
          ${subText ? `
            <div style="font-size: 10.5px; color: #4a3520; margin-top: 3px;">
              ${escapeHtml(subText)}
            </div>
          ` : ''}
          <div style="font-size: 10px; color: #6b7280; margin-top: 3px;">
            ID: ${escapeHtml(item.page_id || '')}
          </div>
        </a>
      `;
    }).join('');
  }

  function getActiveSocket() {
    if (window.socket && typeof window.socket.emit === 'function') return window.socket;
    if (typeof socket !== 'undefined' && socket && typeof socket.emit === 'function') return socket;
    return null;
  }

  function requestWikiSearchViaSocket(keyword, scope, reqId) {
    return new Promise((resolve, reject) => {
      const sock = getActiveSocket();
      if (!sock) {
        reject(new Error('Socket instance not found'));
        return;
      }
      if (sock.connected === false) {
        reject(new Error('Socket disconnected'));
        return;
      }

      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        if (typeof sock.off === 'function') {
          sock.off('wiki:search:result', onResultEvent);
        }
        reject(new Error('Socket search timeout'));
      }, 8000);

      function finishResolve(data) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (typeof sock.off === 'function') {
          sock.off('wiki:search:result', onResultEvent);
        }
        if (!data || data.ok === false) {
          reject(new Error(data?.error || 'Wiki search failed'));
          return;
        }
        resolve(data);
      }

      function onResultEvent(data) {
        if (data && data.reqId != null && data.reqId !== reqId) return;
        finishResolve(data);
      }

      if (typeof sock.once === 'function') {
        sock.once('wiki:search:result', onResultEvent);
      }

      sock.emit('wiki:search', { q: keyword, scope, reqId }, (ackData) => {
        if (ackData) {
          finishResolve(ackData);
        }
      });
    });
  }

  async function openAndRenderSearch() {
    const keyword = searchInput.value.trim();
    const currentSeq = ++searchSeq;
    setSearchMode(true);

    if (metaLabel) {
      metaLabel.textContent = `条件: ${currentScope} / キーワード: ${keyword || '（未入力）'} / Socket検索中...`;
    }

    resultsList.innerHTML = `
      <div style="background: #f4fbf2; border: 1px solid #b7dfb0; border-radius: 8px; padding: 10px 12px; font-size: 11px; color: #236327;">
        ページ・コラム・シリーズ・アプリを検索しています...
      </div>
    `;

    try {
      const data = await requestWikiSearchViaSocket(keyword, currentScope, currentSeq);
      if (currentSeq !== searchSeq) return;

      const items = Array.isArray(data.results)
        ? data.results
        : [
            ...(Array.isArray(data.pages) ? data.pages.map((p) => ({ ...p, resultType: 'page' })) : []),
            ...(Array.isArray(data.columns) ? data.columns.map((c) => ({ ...c, resultType: 'column' })) : []),
            ...(Array.isArray(data.series) ? data.series.map((s) => ({ ...s, resultType: 'series' })) : []),
            ...(Array.isArray(data.apps) ? data.apps.map((a) => ({ ...a, resultType: 'app' })) : [])
          ];

      const pageCount = typeof data.pageCount === 'number'
        ? data.pageCount
        : items.filter((i) => i.resultType === 'page').length;
      const columnCount = typeof data.columnCount === 'number'
        ? data.columnCount
        : items.filter((i) => i.resultType === 'column').length;
      const seriesCount = typeof data.seriesCount === 'number'
        ? data.seriesCount
        : items.filter((i) => i.resultType === 'series').length;
      const appCount = typeof data.appCount === 'number'
        ? data.appCount
        : items.filter((i) => i.resultType === 'app').length;

      if (metaLabel) {
        metaLabel.textContent = `条件: ${currentScope} / キーワード: ${keyword || '（未入力）'} / ${items.length}件（ページ:${pageCount} / コラム:${columnCount} / シリーズ:${seriesCount} / アプリ:${appCount}）`;
      }
      renderCombinedResults(keyword, items);
    } catch (err) {
      if (currentSeq !== searchSeq) return;
      if (metaLabel) {
        metaLabel.textContent = `条件: ${currentScope} / キーワード: ${keyword || '（未入力）'} / Socketエラー`;
      }
      resultsList.innerHTML = `
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; font-size: 11px; color: #991b1b;">
          Socket検索中にエラーが発生しました（${escapeHtml(err?.message || '通信エラー')}）。Socket接続とサーバー側の「wiki:search」ハンドラを確認してください。
        </div>
      `;
    }
  }

  searchBtn.addEventListener('click', openAndRenderSearch);

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      openAndRenderSearch();
    }
  });

  document.querySelectorAll('.ac-wiki-quick-tag').forEach((tagBtn) => {
    tagBtn.addEventListener('click', () => {
      const q = tagBtn.dataset.query || tagBtn.textContent.replace(/^#/, '').trim();
      searchInput.value = q;
      openAndRenderSearch();
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      setSearchMode(false);
    });
  }
})();

(function updateTopbarDomainTitle() {
    const titleEl = document.getElementById('topbar-domain-title');
    if (!titleEl) return;

    const rawHost = (window.location && window.location.hostname) ? String(window.location.hostname).trim() : '';
    const isLocalHost =
      !rawHost ||
      rawHost === 'localhost' ||
      rawHost === '127.0.0.1' ||
      rawHost === '0.0.0.0' ||
      rawHost === '[::1]' ||
      rawHost.endsWith('.local');

    titleEl.textContent = isLocalHost ? 'localhost' : rawHost;
  })();

  (function applyRandomWikiImageBadge() {
  const badgeEl = document.getElementById('topbar-char-badge');
  const wikiImg = document.getElementById('topbar-wiki-img');
  if (!badgeEl || !wikiImg) return;

  const fallbackToLeaf = () => {
    wikiImg.style.display = 'none';
    badgeEl.textContent = '🍃';
  };

  // image_data の形式を判定して img.src に使える文字列へ変換
  const normalizeImageData = (raw) => {
    if (!raw) return null;

    // Buffer / Uint8Array 形式で返ってきた場合の対応
    if (typeof raw === 'object' && Array.isArray(raw.data)) {
      const bytes = new Uint8Array(raw.data);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return `data:image/png;base64,${btoa(binary)}`;
    }

    const str = String(raw).trim();
    if (!str) return null;

    // すでに data: URL または http(s): / 相対パスになっている場合
    if (
      str.startsWith('data:image/') ||
      str.startsWith('http://') ||
      str.startsWith('https://') ||
      str.startsWith('/') ||
      str.startsWith('./')
    ) {
      return str;
    }

    // プレフィックス無しの Base64 文字列だった場合
    const cleanBase64 = str.replace(/\s+/g, '');
    const mime = cleanBase64.startsWith('/9j/')
      ? 'image/jpeg'
      : cleanBase64.startsWith('R0lGOD')
        ? 'image/gif'
        : cleanBase64.startsWith('UklGR')
          ? 'image/webp'
          : 'image/png';

    return `data:${mime};base64,${cleanBase64}`;
  };

  const getActiveSocket = () => {
    if (window.socket && typeof window.socket.emit === 'function') return window.socket;
    if (typeof socket !== 'undefined' && socket && typeof socket.emit === 'function') return socket;
    return null;
  };

  const requestRandomWikiImageViaSocket = (sock, reqId = Date.now()) =>
    new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        if (typeof sock.off === 'function') {
          sock.off('wiki:random-image:result', onResultEvent);
        }
        reject(new Error('Socket random image timeout'));
      }, 8000);

      function finishResolve(data) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (typeof sock.off === 'function') {
          sock.off('wiki:random-image:result', onResultEvent);
        }
        if (!data || data.ok === false) {
          reject(new Error(data?.error || 'Failed to fetch random wiki image'));
          return;
        }
        resolve(data);
      }

      function onResultEvent(data) {
        if (data && data.reqId != null && data.reqId !== reqId) return;
        finishResolve(data);
      }

      if (typeof sock.once === 'function') {
        sock.once('wiki:random-image:result', onResultEvent);
      }

      sock.emit('wiki:random-image', { reqId }, (ackData) => {
        if (ackData) {
          finishResolve(ackData);
        }
      });
    });

  const applyDataToBadge = (data) => {
    const src = normalizeImageData(data && data.image_data);
    if (!src) {
      fallbackToLeaf();
      return;
    }

    wikiImg.onload = () => {
      wikiImg.style.display = 'block';
    };
    wikiImg.onerror = fallbackToLeaf;
    wikiImg.src = src;
  };

  const runFetch = () => {
    const sock = getActiveSocket();
    if (!sock) {
      fallbackToLeaf();
      return;
    }

    if (sock.connected) {
      requestRandomWikiImageViaSocket(sock)
        .then(applyDataToBadge)
        .catch(fallbackToLeaf);
      return;
    }

    if (typeof sock.once === 'function') {
      let connected = false;
      const waitTimer = setTimeout(() => {
        if (!connected) fallbackToLeaf();
      }, 5000);

      sock.once('connect', () => {
        connected = true;
        clearTimeout(waitTimer);
        requestRandomWikiImageViaSocket(sock)
          .then(applyDataToBadge)
          .catch(fallbackToLeaf);
      });
    } else {
      fallbackToLeaf();
    }
  };

  runFetch();
})();