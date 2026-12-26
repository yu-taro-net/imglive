/**
 * ==============================================================================
 * 🏰 GAME SERVER CORE - Tsuchida's Fortress
 * ==============================================================================
 * 🗺️ [灯台地図：主要ロジックへのアクセス拠点]
 * 
 * --- ⚙️ システム・メインループ ---
 * :::MAIN_LOOP        :: サーバー心臓部（更新・同期・デバッグ監視）
 * :::SOCKET_CONNECTION :: サーバー正門（接続・初期データ配信）
 * :::GET_JST           :: 時の基点（日本時間生成）
 * 
 * --- 👾 敵・キャラクター管理 ---
 * :::CLASS_ENEMY      :: 敵のAI・物理演算・生態定義
 * :::UPDATE_ENEMIES   :: 全チャンネルの敵更新・当たり判定
 * :::UPDATE_PLAYERS   :: プレイヤー行動タイマー・フレーム同期
 * 
 * --- ⚔️ 戦闘・物理演算 ---
 * :::CHECK_HIT        :: モンスターの当たり判定・被弾計算
 * :::CHECK_LANDING    :: アイテムの着地判定
 * :::IS_OVERLAP       :: 衝突判定の礎（四角形交差）
 * :::UPDATE_ITEMS     :: アイテム物理・着地同期
 * 
 * --- 📡 通信・状態同期 ---
 * :::SEND_STATE       :: チャンネル別状態同期
 * :::BROADCAST_COUNTS :: チャンネル別人数集計・放送
 * :::EMIT_PLAYER_LIST :: 冒険者リスト共有
 * 
 * --- 🛠️ ユーティリティ・基盤 ---
 * :::HANDLE_CHAT      :: 対話・ログ
 * :::HANDLE_DAMAGED   :: 被ダメージ・蘇生
 * :::SAVE_INV         :: インベントリ永続化
 * :::HANDLE_PICKUP    :: アイテム収集
 * :::HANDLE_ATTACK    :: 攻撃処理
 * :::HANDLE_JOIN      :: ログイン・初期化
 * :::EXEC_ADMIN_CMD   :: 管理コマンド
 * ==============================================================================
 */

// 🛠️ メンテナンス中フラグ（true にするとメンテナンス, false で通常営業）
const IS_MAINTENANCE = false;

// ============================================================
// ⚙️ [SECTION 1: CONFIG] サーバー設定・定数
// 役割: 接続ポート、セキュリティ(CORS)、ゲームの物理ルール等の固定値
// ============================================================
// Webサーバーを作るための定番フレームワーク
const express = require('express');

// MySQLデータベースとやり取りするためのライブラリ
const mysql = require('mysql2/promise');

//const util = require('util');

const bcrypt = require('bcrypt'); // 🌟 これを追加

// expressのメイン機能を「app」として使えるようにする
const app = express();

// HTTPサーバーを立てる（Socket.ioを動かすために必要）
const http = require('http').createServer(app);

// 🗄️ 1. ロリポップ！専用の接続プールを新しく定義（変数名を分ける）
const lolipopPool = mysql.createPool({
    host: 'mysql145.phy.lolipop.lan',
    user: 'LAA0388700',
    password: '9999',
    database: 'LAA0388700-column',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const playerStatusCache = {};

// ============================================================
// :::CORS::: 🌐 【動的CORS対応】50以上のドメインをDBから自動判定する関数
// ============================================================
const checkDynamicOrigin = async (origin, callback) => {

    // ⚙️ 【開発用テストスイッチ】
    // true : ローカル環境（localhost等）であっても、無条件通過させずに本番同様のDB照合テストを行います。
    // false: 本番環境用。ローカル環境からのアクセスは以下のセーフティネットで無条件許可されます。
    const IS_TEST_CORS_LIVE = true; 

    // 🛡️ 1. ローカル環境、またはoriginが未定義（同一サーバー内通信など）の場合は無条件で許可
    // 🌟 修正：テストスイッチが false のときだけ、このローカル自動通過ロジックが働きます。
    if (!IS_TEST_CORS_LIVE && (
        !origin || 
        origin.includes("localhost") || 
        origin.includes("127.0.0.1") || 
        origin.startsWith("file://")
    )) {
        
        // 📢 デバッグログ：ローカル環境のため自動通過したことを記録
        console.log(`[CORS LOCAL] 本物のローカル環境または内部通信のため無条件で許可しました: ${origin || '未定義(Internal)'}`);
        return callback(null, true);
    }

    try {
        // 🌟 テストモードかつoriginが空（同一サーバー内通信等）だった場合の安全なフォールバック
        const searchOrigin = origin || "http://localhost:3000";

        // 🗄️ 2. アクセスしてきたドメインが、MySQLの許可リストテーブルに登録されているか検索
        // ※「pool」または「db」など、お使いのmysql接続オブジェクト名に合わせてください
        const [rows] = await pool.query("SELECT id FROM allowed_domains WHERE domain = ? LIMIT 1", [searchOrigin]);
        
        // 📢 デバッグログ：実際にDBへ検証しに行ったドメインと、返ってきた行数を記録
		// 2026-8-5停止
        //console.log(`[CORS CHECK] DB照合中... 判定ドメイン: ${searchOrigin} / 登録一致数: ${rows.length}`);
        
        if (rows.length > 0) {
            // リストに存在すれば通信を許可！
            // 📢 デバッグログ：正常にDBに登録されていた場合
			// 2026-8-5停止
            //console.log(`[CORS SUCCESS] ✅ 通信許可: リストに登録されている正規のドメインです: ${searchOrigin}`);
            callback(null, true);
        } else {
            // リストにない怪しいドメインは遮断（セキュリティガード）
            // 📢 デバッグログ：リストになく遮断された場合（オリジナルを引き継ぎつつ強化）
            console.log(`[CORS BLOCK] ❌ 通信拒否: 許可リストにない未登録ドメインからのアクセスを遮断しました: ${searchOrigin}`);
            callback(new Error("Not allowed by CORS"), false);
        }
    } catch (err) {
        // 万が一、DBエラーが起きた場合は安全のために一旦ログを吐いて接続を拒否する、
        // もしくは開発中なら「callback(null, true)」にして救済する仕様にもできます
        console.error("CORS判定中のDBエラー:", err);
        callback(err, false);
    }
};

// ============================================================
// :::IO_CORS::: 🌐 【重要】リアルタイム通信（Socket.io）の設定（完全踏襲・動的CORS版）
// ============================================================
const io = require('socket.io')(http, {
  cors: {
    // 🌟 修正ポイント：固定の配列ではなく、上記の動的チェック関数を割り当てる
    origin: checkDynamicOrigin,
    // データのやり取り方法（GETとPOST）を許可（オリジナルを完全踏襲）
    methods: ["GET", "POST"],
    // クッキーなどの認証情報を送受信できるようにする（オリジナルを完全踏襲）
    credentials: true
  }
});

// ファイルの保存場所やパスを正しく扱うための便利な道具
const path = require('path');

// 🛠️ デバッグ支援：GRAY（グレー）を追加
const LOG = {
    SYS:       (txt) => debugChat(txt, 'info'),    // 青色：システム動作
    DB:        (txt) => debugChat(txt, 'db'),      // 紫色：データベース接続
    ERR:       (txt) => debugChat(txt, 'error'),   // 赤色：重大なエラー
    SUCCESS:   (txt) => debugChat(txt, 'success'), // 緑色：レベルアップやドロップ
    WARN:      (txt) => debugChat(txt, 'warn'),    // 黄色：ちょっとした警告
    ITEM:      (txt) => debugChat(txt, 'success'), // 🎁 アイテム用（緑色）
    GRAY:      (txt) => debugChat(txt, 'gray')     // 👈 追加：グレー用（※debugChat側に 'gray' のスタイル定義が必要です）
};

// ポート番号の設定（環境変数 PORT があればそれを使い、なければ 3000番を使用）
//const PORT = process.env.PORT || 3000;

// 「public」フォルダ内のファイルを自動で公開する設定
// これにより、index.html や view.js がブラウザから読み込めるようになります
app.use(express.static(path.join(__dirname, 'public')));

const SETTINGS = {
  CANVAS: { WIDTH: 800, HEIGHT: 600 },
  SYSTEM: { 
    GROUND_Y: 565,        // 一番下の地面の高さ
    GRAVITY: 0.5,         // 重力の強さ
    FRICTION: 0.98,       // 空中摩擦（1に近いほど止まらない）
    TICK_RATE: 40,         // 更新間隔（ミリ秒）
	// --- 🌟 追加：敵の移動制限範囲 ---
    ENEMY_MIN_X: 0,
    ENEMY_MAX_X: 800
  },
  PLAYER: {
    DEFAULT_W: 300,        // キャラクターの幅
    DEFAULT_H: 190,        // キャラクターの高さ
    SCALE: 1.0,
    MAX_HP: 100,          // 最大体力
    ATTACK_FRAME: 100,      // 攻撃の持続時間
	ATTACK_RANGE_X: 80,  // 横方向のリーチ
    ATTACK_RANGE_Y: 100  // 縦方向の判定幅
  },
  ITEM: {
    SIZE: 32,             // アイテムの見た目サイズ
    COLLISION_OFFSET: 15, // 当たり判定の幅（半分）
    SINK_Y: 0,            // 地面に少し埋まる深さ（大きくすると深く埋まる）
	PICKUP_RANGE_X: 60,   // 横方向にどのくらい近づけば拾えるか
    PICKUP_RANGE_Y: 40    // 縦方向にどのくらい近づけば拾えるか
  }
};

// 🛡️ 盾のレア度確率設定（合計が100以下になるようにします）
/*
const SHIELD_CHANCE = {
    LEGENDARY: 5,  // 💜 最高級が出る確率 (%)
    RARE:      15, // 💛 良品が出る確率 (%)
    // 残りの 80% は通常・壊れかけになります
};
*/

// ⚔️ 戦闘計算エンジン
const COMBAT_FORMULA = {
    // 熟練度（最小ダメージの割合。0.6 = 60%）
    MASTERY: 0.6,
    
    // 最大ダメージ計算 (STR*4 + DEX) * ATK / 10
    calcMaxDamage: (p) => {
        const str = p.str || 4;
        const dex = p.dex || 4;
        
        // 🌟 【修正】武器攻撃力だけでなく、DBやレベルから取得したプレイヤーの基礎ATK（p.atk）を反映させる
        const playerAtk = p.atk || 13; 
        const weaponAtk = p.weaponAtk || 10;
        
        // 例：基礎ATKと武器ATKを合算するか、ATK自体を計算式の係数として使うなどお好みのバランスに
        // ここでは p.atk をそのまま ATK 部分の数値として採用する例です
        return Math.floor(((str * 4) + dex) * playerAtk / 10);
    },

    // 最終ダメージ決定（振れ幅を含む）
    generateDamage: function(p) {
        const maxDmg = this.calcMaxDamage(p);
        const minDmg = Math.floor(maxDmg * this.MASTERY);
        const damage = Math.floor(Math.random() * (maxDmg - minDmg + 1)) + minDmg;
        
        return {
            val: damage,
            max: maxDmg,
            min: minDmg,
            isCritical: damage >= Math.floor(maxDmg * 0.9) // 最大の90%以上でクリ演出
        };
    }
};

//const loggedInUsers = new Set();

const activeLogins = {}; // 🌐 現在ログイン中のユーザーIDとsocket.idを管理するマップ

// ============================================================
// 【重要】既存のログイン処理を切り出した関数（修正版）
// ============================================================
async function performLogin(socket, user, token, channel, group, style_id, domain) {
    try {
        // 🔒 すでに同じユーザー（user.id）が別の場所でログインしていないかチェック
        const userId = user.id;
        if (activeLogins[userId]) {
            const existingSocketId = activeLogins[userId];
            
            // 既存の接続が自分自身でなければ、二重ログインとみなす
            if (existingSocketId !== socket.id) {
                console.log(`⚠️ 二重ログイン検知: ユーザーID ${userId} (${user.username}) は既に別の画面で接続中です。`);
                
                // 新しい方のログインを拒否
                socket.emit('login_response', { success: false, message: 'すでに他の場所（または別のタブ）でログインしています。' });
                return; // ⚠️ ここで処理を中断
            }
        }

        // 🟢 ログイン成功として、このユーザーIDと現在のソケットIDを紐づけて記録
        activeLogins[userId] = socket.id;

        // 🔌 この接続が切断されたとき（タブを閉じた時など）にリストから削除する
        socket.on('disconnect', () => {
            if (activeLogins[userId] === socket.id) {
                delete activeLogins[userId];
                console.log(`🔌 ログアウト/切断によるアクティブ解除: ${user.username}`);
            }
        });

        // キャラクター選択画面で送られてきた値をDBに反映
        if (group !== undefined || style_id !== undefined) {
            await pool.query(
                'UPDATE player_stats SET model_id = COALESCE(?, model_id), style_id = COALESCE(?, style_id) WHERE user_id = ?', 
                [group, style_id, user.id]
            );
        }

        const statsSql = 'SELECT *, model_id, style_id FROM player_stats WHERE user_id = ?';
        const [statsResults] = await pool.query(statsSql, [user.id]);

        if (statsResults.length === 0) {
            delete activeLogins[userId];
            socket.emit('login_response', { success: false, message: 'キャラクターデータの読み込みに失敗しました' });
            return;
        }

        // 🌟 ログインした瞬間の最新の連携状態と、人気度（fame）をDBから取得
        const [userStatusRows] = await pool.query('SELECT is_linked, fame FROM users WHERE id = ?', [user.id]);
        const isLinked = userStatusRows[0] ? (userStatusRows[0].is_linked === 1) : false;
        const userFame = userStatusRows[0] ? (userStatusRows[0].fame || 0) : 0; // 🌟 データベースから人気度を取得

        const stats = statsResults[0];
        const finalStyleId = (stats.style_id !== null && stats.style_id !== undefined) ? stats.style_id : 1;

        // 🌟 【追加】データベースから保存されていたキーコンフィグを安全に読み込む（空なら無視する安全ガード付き）
        let savedKeyConfig = null;
        try {
            const rawConfig = stats.key_config || stats.keyConfig;
            if (rawConfig) {
                const parsed = typeof rawConfig === 'string' ? JSON.parse(rawConfig) : rawConfig;
                if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
                    savedKeyConfig = parsed;
                }
            }
        } catch (kcErr) {
            console.error('⚠️ キーコンフィグのパースに失敗しました:', kcErr);
        }

        // インベントリロード
        const savedInventory = await loadUserInventory(user.id);
        const fixedInventory = Array(50).fill(null);
        
        savedInventory.forEach((item, index) => {
            if (!item) return;
            const sIdx = item.slot_index !== undefined ? item.slot_index : index;
            if (sIdx >= 0 && sIdx < 50) {
                fixedInventory[sIdx] = item;
            }
        });
        
        // 🌟 【追加①】ここで図鑑データをロードする！
        let playerCardCollection = {};
        try {
            const [cardRows] = await pool.query(
                'SELECT monster_id, card_rank, count, unlocked, is_favorite, kill_count, bonus_claimed, first_acquired_time, last_acquired_time FROM player_monster_cards WHERE user_id = ?', 
                [userId]
            );
            
            cardRows.forEach(row => {
                const monsterKey = row.monster_id.toLowerCase();
                const rank = row.card_rank; // 1〜6のランク

                // モンスターごとのオブジェクトがなければ作成
                if (!playerCardCollection[monsterKey]) {
                    playerCardCollection[monsterKey] = {};
                }

                // 🌟 ランクごとにデータを格納する（ネスト構造）
                playerCardCollection[monsterKey][rank] = {
                    count: row.count,
                    unlocked: row.unlocked === 1,
                    cardRank: rank, // 念のため保持
                    isFavorite: row.is_favorite === 1,
                    killCount: row.kill_count,
                    bonusClaimed: row.bonus_claimed === 1,
                    firstAcquiredTime: row.first_acquired_time,
                    lastAcquiredTime: row.last_acquired_time
                };
            });
        } catch (cardErr) {
            console.error('❌ ログイン時の図鑑データロードに失敗しました:', cardErr);
        }

        // 🌟 装備中のステータス合計
        let totalStr = 0;
        let totalDex = 0;
        let totalLuk = 0;
        let totalWeaponAtk = 0;
        let totalMaxHp = 0; // 🌟 追加：装備によるHPボーナス集計用
        let totalMaxMp = 0; // 🌟 追加：装備によるMPボーナス集計用

        fixedInventory.forEach((invItem, idx) => {
            if (invItem && invItem.isEquipped) {
                totalStr += Number(invItem.str) || 0;
                totalDex += Number(invItem.dex) || 0;
                totalLuk += Number(invItem.luk) || 0;
                totalWeaponAtk += Number(invItem.atk) || Number(invItem.power) || 0;
                totalMaxHp += Number(invItem.maxHp) || Number(invItem.hp) || 0; // 🌟 追加
                totalMaxMp += Number(invItem.maxMp) || Number(invItem.mp) || 0; // 🌟 追加
            }
        });

        // 基礎値 ＋ 装備ボーナス
        const baseStr = stats.str || 4;
        const baseDex = stats.dex || 4;
        const baseLuk = stats.luk || 4;

        const finalStr = baseStr + totalStr;
        const finalDex = baseDex + totalDex;
        const finalLuk = baseLuk + totalLuk;

        // 🌟 データベースの player_atk_table から現在のレベルに対応する ATK を取得
        let dbAtk = 13; // デフォルト値
        try {
            const [atkRows] = await pool.query(
                'SELECT atk FROM player_atk_table WHERE level = ?', 
                [stats.level]
            );
            if (atkRows && atkRows.length > 0) {
                dbAtk = atkRows[0].atk;
            } else {
                console.log(`⚠️ [DEBUG LOGIN] player_atk_table に level ${stats.level} が見つかりません`);
            }
        } catch (atkErr) {
            console.error('❌ ログイン時の ATK 取得に失敗しました:', atkErr);
        }

        // 🌟 経験値テーブル（player_exp_table）から必要な経験値を取得（UIの%表示用）
        let requiredExp = 100;
        try {
            const [expRows] = await pool.query(
                'SELECT required_exp FROM player_exp_table WHERE level = ?', 
                [stats.level]
            );
            if (expRows && expRows.length > 0) {
                requiredExp = expRows[0].required_exp;
            }
        } catch (expErr) {
            console.error('❌ ログイン時の required_exp 取得に失敗しました:', expErr);
        }

        const finalAtk = dbAtk + totalWeaponAtk;
        
        const selectedChannel = parseInt(channel) || 1;
        const roomName = `channel_${selectedChannel}`;
        
        // 🌟 データベースに保存されている max_hp をベース値として取得する
        const baseMaxHp = Number(stats.max_hp !== undefined ? stats.max_hp : (stats.maxhp !== undefined ? stats.maxhp : 100));
        const baseMaxMp = Number(stats.max_mp !== undefined ? stats.max_mp : (stats.maxmp !== undefined ? stats.maxmp : 50));
        
        // 🌟 基礎HP ＋ 現在装備しているアイテムの合計HPボーナスを足したものを最終最大HPにする
        const finalMaxHp = baseMaxHp + totalMaxHp;
        const finalMaxMp = baseMaxMp + totalMaxMp;

        // プレイヤーオブジェクト作成
        players[socket.id] = {
            dbId: user.id,
            id: user.id,
            name: user.username,
            popularity: userFame, // 🌟 【追加】ここでデータベースの人気度（fame）を保持する！
            channel: selectedChannel,
            gold: Number(stats.gold || 0),
            level: stats.level,
            exp: stats.exp,
            requiredExp: requiredExp, 
            hp: Math.min(stats.hp, finalMaxHp),
            
            // 🌟 HP・MPのベースと最終値を保持
            baseMaxHp: baseMaxHp,
            bonusMaxHp: totalMaxHp,
            maxHp: finalMaxHp,
            baseMaxMp: baseMaxMp,
            bonusMaxMp: totalMaxMp,
            maxMp: finalMaxMp, // (※もともとの記述に合わせた修正)

            mp: stats.mp,
            map_id: stats.map_id,
            x: stats.pos_x,
            y: stats.pos_y,
            job_id: stats.job_id,
            model_id: stats.model_id,
            style_id: finalStyleId,
            
            // ステータス関連
            baseStr: baseStr,
            bonusStr: totalStr,
            str: finalStr,

            baseDex: baseDex,
            bonusDex: totalDex,
            dex: finalDex,

            baseLuk: baseLuk,
            bonusLuk: totalLuk,
            luk: finalLuk,

            ap: stats.ap || 0,
            
            // 攻撃力関連
            baseAtk: dbAtk,
            weaponAtk: totalWeaponAtk,
            atk: finalAtk,

            speed: 5.0,
            jumpPower: 15.0,
            
            inventory: fixedInventory,
            cardCollection: playerCardCollection, // 🌟 【追加②】プレイヤーのデータに持たせる
            keyConfig: savedKeyConfig,            // 🌟 【追加】サーバーから読み込んだキーコンフィグをメモリに保持
            is_vending: false
        };

        socket.join(roomName);

        // 認証成功のレスポンス
        socket.emit('login_data', {
            success: true,
            id: user.id,
            username: user.username,
            popularity: userFame, // 🌟 クライアント側でも初期値として受け取れるように追加
            channel: selectedChannel,
            token: token,
            is_linked: isLinked,
            is_online: true,
            stats: {
                level: stats.level,
                popularity: userFame, // 🌟 stats内にも持たせておくと安心
                exp: stats.exp,
                requiredExp: requiredExp, 
                model_id: stats.model_id,
                style_id: finalStyleId,
                hp: players[socket.id].hp,
                max_hp: players[socket.id].maxHp,
                baseMaxHp: baseMaxHp,    
                bonusMaxHp: totalMaxHp,  
                mp: stats.mp,
                max_mp: players[socket.id].maxMp,
                baseMaxMp: baseMaxMp,    
                bonusMaxMp: totalMaxMp,  
                gold: stats.gold,
                map_id: stats.map_id,
                x: stats.pos_x,
                y: stats.pos_y,
                inventory: fixedInventory,
                
                // 各種ステータス
                str: finalStr,
                baseStr: baseStr,
                bonusStr: totalStr,

                dex: finalDex,
                baseDex: baseDex,
                bonusDex: totalDex,

                luk: finalLuk,
                baseLuk: baseLuk,
                bonusLuk: totalLuk,

                // 攻撃力
                atk: finalAtk,
                baseAtk: dbAtk,
                weaponAtk: totalWeaponAtk,

                speed: players[socket.id].speed,
                jumpPower: players[socket.id].jumpPower,

                // 🌟 キー設定が存在する場合のみ含めて送信
                ...(savedKeyConfig ? { keyConfig: savedKeyConfig } : {})
            },
            message: 'ログイン成功！'
        });
        
        socket.emit('inventory_update', fixedInventory);
        
        // 🌟 【追加③】クライアントへ最新の図鑑データを送信！
        socket.emit('card_collection_update', players[socket.id].cardCollection);
        
        socket.to(roomName).emit('player_joined', players[socket.id]);
        
        socket.username = user.username;
        
        // 🌟 【追加】ログインが完全に完了したので、フレンドたちに通知する！
        if (typeof notifyFriendsToRefresh === 'function') {
            await notifyFriendsToRefresh(user.id);
        }
		
		// 📝 ログイン履歴を login_logs に記録
        await saveLoginLog(user.id, user.username, 'LOGIN', selectedChannel, domain);
		
		await broadcastLoginLogs();

    } catch (err) {
        console.error("❌ performLogin処理エラー:", err);
        if (user && user.id) delete activeLogins[user.id];
        socket.emit('login_response', { success: false, message: 'ログイン後のデータ読み込みに失敗しました' });
    }
}

// サーバー側のどこか分かりやすい場所に用意しておく入れ物
const tradePartners = {};
// 🔒 トレードのペアごとのロック回数を記録する場所
const tradePairLocks = {};
// 📦 プレイヤーごとの出品中アイテムを一時保存するマップ
const tradeOffers = {};

// グループ作成済みのプレイヤーIDを管理するセット（まだ無ければ追加）
const createdGroupPlayers = new Set();

// ============================================================
// :::SOCKET_CONNECTION::: 📞 サーバー正門・新規接続処理・初期データ配信
// ============================================================
io.on('connection', socket => {
	// 🌟 これが全てのイベントの「検問所」になります
    socket.onAny((event, ...args) => {
		// move イベントは無視（除外）する
		if (event === 'move') return;
		// 2026-8-5停止
        //console.log(`📡 [DEBUG_ANY] イベント受信: "${event}"`, args);
    });
	
    // 🛡️ 通信の根本を try-catch で保護
    try {
		// 🚧 【追加】全体メンテナンスの強制シャットアウト・ゲートキーパー
        if (typeof IS_MAINTENANCE !== 'undefined' && IS_MAINTENANCE) {
            socket.emit('login_response', { 
                success: false, 
                message: '現在、サーバーはメンテナンス中です。終了までお待ちください。' 
            });
            return; // 正門の段階で処理をストップし、これ以降のログイン認証へ進ませない
        }
		
        // 新しいプレイヤーが接続したことを、接続した本人「以外」の全員に通知
        // socket.broadcast.emit('player_joined_sound');

        // 接続時にIDを通知
        socket.emit('your_id', socket.id);
		debugChat(`🔌 新しい接続(connection): socket.id->${socket.id}`);
		debugChat("[CONN] Connected | ID: " + socket.id);

        socket.emit('init_monster_configs', MONSTER_CONFIGS);
        socket.emit('init_item_config', ITEM_CONFIG);
        socket.emit('init_item_images', ITEM_IMAGES);
        socket.emit('init_item_categories', itemCategories);
        socket.emit('init_item_descriptions', ITEM_DESCRIPTIONS);

        // ============================================================
// :::LOGIN::: 🔑 ログイン (Login) 処理 [修正版]
// ============================================================
const crypto = require('crypto'); // 💡 上部でcryptoをインポートしてください

socket.on('login', async (data) => {
    const { username, password, channel, group, style_id } = data; 
    
    const isAlreadyLoggedIn = Object.values(players).some(p => p.name === username);
    if (isAlreadyLoggedIn) {
        socket.emit('login_response', { success: false, message: 'そのキャラクター名は現在接続中です' });
        return; 
    }

    try {
        const sql = 'SELECT * FROM users WHERE username = ?';
        const [userResults] = await pool.query(sql, [username]);

        if (userResults.length === 0) {
            socket.emit('login_response', { success: false, message: 'ユーザー名またはパスワードが違います' });
            return;
        }

        const user = userResults[0];
        const match = await bcrypt.compare(password, user.password_hash);

        if (match) {
            if (!socket.loginCount) socket.loginCount = 0;
            socket.loginCount++;

            const token = crypto.randomBytes(32).toString('hex');
            const expiry = new Date();
            expiry.setDate(expiry.getDate() + 30);

            await pool.query('UPDATE users SET remember_token = ?, token_expires = ? WHERE id = ?', [token, expiry, user.id]);

            if (socket.loginCount === 1) {
                // 1回目のダミー通信（コードはそのまま）
                const statsSql = 'SELECT model_id, style_id FROM player_stats WHERE user_id = ?';
                const [statsResults] = await pool.query(statsSql, [user.id]);
                const modelId = statsResults.length > 0 ? statsResults[0].model_id : -1;
                const styleId = statsResults.length > 0 ? (statsResults[0].style_id || 1) : 1;
                socket.emit('auth_response', { success: true, id: user.id, username: user.username, channel: parseInt(channel) || 1, token: token, model_id: modelId, style_id: styleId, message: '1回目認証成功' });
                return;
            }

            const rawHeader = socket.handshake?.headers?.origin || socket.handshake?.headers?.referer || socket.handshake?.headers?.host || '';
            let domain = rawHeader;
            try {
                if (rawHeader.startsWith('http')) {
                    domain = new URL(rawHeader).hostname;
                } else {
                    domain = rawHeader.split(':')[0];
                }
            } catch (_) {}
            domain = domain ? String(domain).toLowerCase() : null;

            // 🚀 2回目：共通関数でログイン処理
            await performLogin(socket, user, token, channel, group, style_id, domain);

        } else {
            socket.emit('login_response', { success: false, message: 'ユーザー名またはパスワードが違います' });
        }
    } catch (err) {
        console.error("❌ ログイン処理エラー:", err);
        socket.emit('login_response', { success: false, message: 'サーバーエラー' });
    }
});

socket.on('auto_login', async (data) => {
    const { token } = data;
    try {
        // トークンが有効かチェック
        const [rows] = await pool.query('SELECT * FROM users WHERE remember_token = ? AND token_expires > NOW() LIMIT 1', [token]);

        if (rows.length > 0) {
            const user = rows[0];

            const rawHeader = socket.handshake?.headers?.origin || socket.handshake?.headers?.referer || socket.handshake?.headers?.host || '';
            let domain = rawHeader;
            try {
                if (rawHeader.startsWith('http')) {
                    domain = new URL(rawHeader).hostname;
                } else {
                    domain = rawHeader.split(':')[0];
                }
            } catch (_) {}
            domain = domain ? String(domain).toLowerCase() : null;

            // 🚀 共通関数でログイン処理（第7引数に domain を渡す）
            await performLogin(socket, user, token, 1, null, null, domain); 
			// 2026-8-5停止
            //console.log(`✨ 自動ログイン成功: ${user.username}`);
        } else {
            socket.emit('login_required');
        }
    } catch (err) {
        console.error("❌ 自動ログインエラー:", err);
    }
});

socket.on('logout', async () => {
    // socket.username が存在する場合のみ実行
    if (socket.username) {
        try {
            // トークンをNULLにして、自動ログイン権限を破棄
            // ※ is_online = 0 は含めないようにしました
            await pool.query(
                'UPDATE users SET remember_token = NULL, token_expires = NULL WHERE username = ?',
                [socket.username]
            );
            
            console.log(`👋 ユーザー ${socket.username} の自動ログイン権限を破棄しました`);
            
            // 必要であれば、Socket.ioの管理オブジェクトからは削除
            // (まだゲームを続ける場合は、この delete は外してください)
            // delete players[socket.id]; 
            socket.username = null; 
            
        } catch (err) {
            console.error("❌ ログアウト処理エラー:", err);
        }
    }
});

function toJstSqlString(val) {
    if (!val) return '';

    // すでに文字列の場合（"2026-11-20T19:37:29.000Z" や "2026-11-20 19:37:29"）はTZ変換せずそのまま整形
    if (typeof val === 'string') {
        const clean = val.trim().replace('T', ' ').replace(/Z$/i, '').replace(/\.\d+$/, '');
        if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(clean)) {
            return clean;
        }
    }

    // Date オブジェクトの場合も、もしレンタルサーバー側で数字がそのまま入っているなら
    // タイムゾーン変換せず要素を並べるか、ローカル環境と合わせて調整します
    const dt = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(dt.getTime())) return String(val);

    const pad = (n) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

// ============================================================
// 📜 直近のログイン・ログアウト履歴を取得するイベント
// ============================================================
socket.on('request_login_logs', async (callback) => {
    try {
        const [rows] = await pool.query(
            `SELECT id, username, event_type, channel, domain, created_at
             FROM login_logs
             ORDER BY id DESC
             LIMIT 20`
        );
        // 古い順→新しい順に並べ替えて、下が最新になるようにする
        const logs = rows.reverse().map((row) => ({
            ...row,
            created_at: toJstSqlString(row.created_at)
        }));

        console.log('🧪 [SERVER logs[last]]', logs[logs.length - 1]);

        if (typeof callback === 'function') {
            callback({ success: true, logs });
        } else {
            socket.emit('login_logs_data', logs);
        }
    } catch (err) {
        console.error('❌ [LOGIN_LOG] 取得エラー:', err.message);
        if (typeof callback === 'function') {
            callback({ success: false, logs: [] });
        }
    }
});

// 📖 サーバー側で全ページ・全テーブルのデータを要求する処理（全30テーブル完結版）
socket.on('request_pages_data', async () => {
    console.log("📡 [DEBUG] ページデータの要求を受信しました");
    try {
        const response = await fetch('https://imgv.jp/get_pages2.php');
        const data = await response.json();

        console.log("📡 [DEBUG] ロリポップから全30テーブルのデータを取得成功しました！", data);
        
        if (data.status === 'success' && data.tables) {
            // 🌟 これまでのテーブル群
            const pagesTable = data.tables['mysql_page_name'] || [];
            const authorTable = data.tables['mysql_page_author'] || [];
            const commentPointTable = data.tables['mysql_page_comment_point'] || [];
            const insertionTable = data.tables['mysql_page_insertion'] || [];
            const coverStateTable = data.tables['mysql_page_cover_state'] || [];
            const createDateTable = data.tables['mysql_page_create_date'] || [];
            const donationTable = data.tables['mysql_page_donation'] || [];
            const editLeaderTable = data.tables['mysql_page_edit_leader'] || [];
            const favoriteNumTable = data.tables['mysql_page_favorite_num'] || [];
            const framesNumTable = data.tables['mysql_page_frames_num'] || [];
            const freezeLeaderTable = data.tables['mysql_page_freeze_leader'] || [];
            const freezeStateTable = data.tables['mysql_page_freeze_state'] || [];
            const historyTable = data.tables['mysql_page_history'] || [];
            const labelSrcTable = data.tables['mysql_page_id_label_src'] || [];
            const lastUpdateDayTable = data.tables['mysql_page_last_update_day'] || [];
            const leaderTable = data.tables['mysql_page_leader'] || [];
            const logoTable = data.tables['mysql_page_logo'] || [];
            const logoLeaderTable = data.tables['mysql_page_logo_leader'] || [];
            const logoMiniSrcTable = data.tables['mysql_page_logo_mini_src'] || [];
            const logoSrcTable = data.tables['mysql_page_logo_src'] || [];
            const memberPowerTable = data.tables['mysql_page_member_power'] || [];
            const photoMemberTable = data.tables['mysql_page_photo_member'] || [];
            const rankTable = data.tables['mysql_page_rank'] || [];
            const readingTable = data.tables['mysql_page_reading'] || [];
            const subTitleTable = data.tables['mysql_page_sub_title'] || [];
            const subTitleLeaderTable = data.tables['mysql_page_sub_title_leader'] || [];

            // 🌟 今回追加する最後の3つのテーブル
            const summaryTable = data.tables['mysql_page_summary'] || [];               // 要約詳細・更新回数等
            const summaryLeaderTable = data.tables['mysql_page_summary_leader'] || []; // 要約リーダー
            const totalPointsTable = data.tables['mysql_page_total_points'] || [];     // トータルポイント

            // 🌟 各種引き当てマップを作成
            const authorMap = {};
            authorTable.forEach(row => { if (row.page_id) authorMap[row.page_id] = row.author_user_id; });

            const commentPointMap = {};
            commentPointTable.forEach(row => { if (row.page_id) commentPointMap[row.page_id] = row.comment_point; });

            const insertionMap = {};
            insertionTable.forEach(row => { if (row.page_id) insertionMap[row.page_id] = row; });

            const coverStateMap = {};
            coverStateTable.forEach(row => { if (row.page_id) coverStateMap[row.page_id] = row.cover_state; });

            const createDateMap = {};
            createDateTable.forEach(row => { if (row.page_id) createDateMap[row.page_id] = row.create_date; });

            const donationMap = {};
            donationTable.forEach(row => { if (row.page_id) donationMap[row.page_id] = row.donation_amount; });

            const editLeaderMap = {};
            editLeaderTable.forEach(row => { if (row.page_id) editLeaderMap[row.page_id] = row.user_id; });

            const favoriteNumMap = {};
            favoriteNumTable.forEach(row => { if (row.page_id) favoriteNumMap[row.page_id] = row.favorite_num; });

            const framesNumMap = {};
            framesNumTable.forEach(row => { if (row.page_id) framesNumMap[row.page_id] = row.frames_num; });

            const freezeLeaderMap = {};
            freezeLeaderTable.forEach(row => { if (row.page_id) freezeLeaderMap[row.page_id] = row.user_id; });

            const freezeStateMap = {};
            freezeStateTable.forEach(row => { 
                if (row.page_id) {
                    freezeStateMap[row.page_id] = {
                        freeze_state: row.freeze_state || 'unfreeze',
                        freeze_pass: row.freeze_pass || '',
                        count_num: row.count_num || 0,
                        last_update: row.last_update || '未記録'
                    };
                }
            });

            const historyMap = {};
            historyTable.forEach(row => {
                if (row.page_id) {
                    if (!historyMap[row.page_id]) historyMap[row.page_id] = [];
                    historyMap[row.page_id].push(row);
                }
            });

            const labelSrcMap = {};
            labelSrcTable.forEach(row => { if (row.page_id) labelSrcMap[row.page_id] = row.label_src; });

            const lastUpdateDayMap = {};
            lastUpdateDayTable.forEach(row => { if (row.page_id) lastUpdateDayMap[row.page_id] = row.last_update_day; });

            const leaderMap = {};
            leaderTable.forEach(row => { if (row.page_id) leaderMap[row.page_id] = row.user_id; });

            const logoMap = {};
            logoTable.forEach(row => {
                if (row.page_id) {
                    logoMap[row.page_id] = {
                        photo_id: row.photo_id || null,
                        logo_frame_color: row.logo_frame_color || '',
                        last_update_date: row.last_update_date || '未記録'
                    };
                }
            });

            const logoLeaderMap = {};
            logoLeaderTable.forEach(row => { if (row.page_id) logoLeaderMap[row.page_id] = row.user_id; });

            const logoMiniSrcMap = {};
            logoMiniSrcTable.forEach(row => { if (row.page_id) logoMiniSrcMap[row.page_id] = row.logo_src; });

            const logoSrcMap = {};
            logoSrcTable.forEach(row => { if (row.page_id) logoSrcMap[row.page_id] = row.logo_src; });

            const memberPowerMap = {};
            memberPowerTable.forEach(row => { if (row.page_id) memberPowerMap[row.page_id] = row.member_power; });

            const photoMemberMap = {};
            photoMemberTable.forEach(row => {
                if (row.page_id) {
                    if (!photoMemberMap[row.page_id]) photoMemberMap[row.page_id] = [];
                    photoMemberMap[row.page_id].push(row);
                }
            });

            const rankMap = {};
            rankTable.forEach(row => { if (row.page_id) rankMap[row.page_id] = row.page_rank; });

            const readingMap = {};
            readingTable.forEach(row => { if (row.page_id) readingMap[row.page_id] = row.page_reading; });

            const subTitleMap = {};
            subTitleTable.forEach(row => {
                if (row.page_id) {
                    subTitleMap[row.page_id] = {
                        user_id: row.user_id || '未設定',
                        sub_title: row.sub_title || '',
                        last_update_date: row.last_update_date || '未記録'
                    };
                }
            });

            const subTitleLeaderMap = {};
            subTitleLeaderTable.forEach(row => { if (row.page_id) subTitleLeaderMap[row.page_id] = row.user_id; });

            // 🌟 最後の3テーブル分のマップ作成
            const summaryMap = {};
            summaryTable.forEach(row => {
                if (row.page_id) {
                    summaryMap[row.page_id] = {
                        user_id: row.user_id || '未設定',
                        page_summary: row.page_summary || '',
                        update_num: row.update_num !== undefined ? row.update_num : 0,
                        update_date: row.update_date || '未記録'
                    };
                }
            });

            const summaryLeaderMap = {};
            summaryLeaderTable.forEach(row => { if (row.page_id) summaryLeaderMap[row.page_id] = row.user_id; });

            const totalPointsMap = {};
            totalPointsTable.forEach(row => { if (row.page_id) totalPointsMap[row.page_id] = row.total_points; });

            // 🌟 各ページアイテムに全30テーブルのデータを合体させる
            const mergedPages = pagesTable.map((item, index) => {
                const pId = item.page_id || item.id;
                const freezeInfo = freezeStateMap[pId] || { freeze_state: 'unfreeze', freeze_pass: '', count_num: 0, last_update: '未記録' };
                const logoInfo = logoMap[pId] || { photo_id: null, logo_frame_color: '', last_update_date: '未記録' };
                const subTitleInfo = subTitleMap[pId] || { user_id: '未設定', sub_title: '', last_update_date: '未記録' };
                const summaryInfo = summaryMap[pId] || { user_id: '未設定', page_summary: 'なし', update_num: 0, update_date: '未記録' };

                return {
                    ...item,
                    page_id: pId,
                    page_name: item.page_name || item.name || ('ページ ID: ' + pId),
                    author_user_id: authorMap[pId] || '未設定',
                    comment_point: commentPointMap[pId] !== undefined ? commentPointMap[pId] : 0,
                    insertion: insertionMap[pId] || null,
                    cover_state: coverStateMap[pId] || 'no_cover',
                    create_date: createDateMap[pId] || '未設定',
                    donation_amount: donationMap[pId] !== undefined ? donationMap[pId] : 0,
                    edit_leader_user_id: editLeaderMap[pId] || '未設定',
                    favorite_num: favoriteNumMap[pId] !== undefined ? favoriteNumMap[pId] : 0,
                    frames_num: framesNumMap[pId] !== undefined ? framesNumMap[pId] : 0,
                    freeze_leader_user_id: freezeLeaderMap[pId] || '未設定',
                    freeze_state: freezeInfo.freeze_state,
                    freeze_pass: freezeInfo.freeze_pass,
                    freeze_count_num: freezeInfo.count_num,
                    freeze_last_update: freezeInfo.last_update,
                    history_list: historyMap[pId] || [],
                    label_src: labelSrcMap[pId] || null,
                    last_update_day: lastUpdateDayMap[pId] || '未設定',
                    leader_user_id: leaderMap[pId] || '未設定',
                    logo_photo_id: logoInfo.photo_id,
                    logo_frame_color: logoInfo.logo_frame_color,
                    logo_last_update_date: logoInfo.last_update_date,
                    logo_leader_user_id: logoLeaderMap[pId] || '未設定',
                    logo_mini_src: logoMiniSrcMap[pId] || null,
                    logo_src: logoSrcMap[pId] || null,
                    member_power: memberPowerMap[pId] !== undefined ? memberPowerMap[pId] : 0,
                    photo_member_list: photoMemberMap[pId] || [],
                    page_rank: rankMap[pId] || 'normal',
                    page_reading: readingMap[pId] || '',
                    sub_title: subTitleInfo.sub_title,
                    sub_title_user_id: subTitleInfo.user_id,
                    sub_title_last_update: subTitleInfo.last_update_date,
                    sub_title_leader_user_id: subTitleLeaderMap[pId] || '未設定',
                    // 🌟 最後の3テーブルフィールド
                    page_summary: summaryInfo.page_summary,
                    summary_user_id: summaryInfo.user_id,
                    summary_update_num: summaryInfo.update_num,
                    summary_update_date: summaryInfo.update_date,
                    summary_leader_user_id: summaryLeaderMap[pId] || '未設定',
                    total_points: totalPointsMap[pId] !== undefined ? totalPointsMap[pId] : 0
                };
            });

            // 統合したデータをクライアントへ送信
            socket.emit('receive_pages_data', {
                status: 'success',
                tables: data.tables,
                pages: mergedPages
            });
        } else {
            socket.emit('receive_pages_data', { status: 'error', tables: {} });
        }

    } catch (err) {
        console.error("❌ ページデータの取得エラー:", err);
        socket.emit('receive_pages_data', { status: 'error', tables: {} });
    }
});

// 📖 サーバー側でのコラムデータ要求処理（タイプ・バージョン追加版）
socket.on('request_column_data', async () => {
    console.log("📡 [DEBUG] コラムデータの要求を受信しました");
    try {
        const response = await fetch('https://imgv.jp/get_columns.php'); 
        const data = await response.json();

        if (data.status === 'success' && data.tables) {
            const columnTable = data.tables['mysql_column_name'] || []; 
            const authorTable = data.tables['mysql_column_author'] || []; 
            const dateTable = data.tables['mysql_column_create_date'] || [];
            const evalTable = data.tables['mysql_column_evaluation'] || [];
            const freezeTable = data.tables['mysql_column_freeze_state'] || [];     
            const lastUpdatedTable = data.tables['mysql_column_last_updated'] || []; 
            const noteTable = data.tables['mysql_column_note'] || [];               
            const openNumTable = data.tables['mysql_column_open_num'] || [];       
            const rankTable = data.tables['mysql_column_rank'] || [];               
            const readingTable = data.tables['mysql_column_reading'] || [];         
            const summaryTable = data.tables['mysql_column_summary'] || [];         
            const thumbnailTable = data.tables['mysql_column_thumbnail'] || [];     
            const typeTable = data.tables['mysql_column_type'] || [];               // 🌟 タイプ
            const versionTable = data.tables['mysql_column_version'] || [];         // 🌟 バージョン

            // 各種マップの作成
            const authorMap = {};
            authorTable.forEach(row => { if (row.column_id) authorMap[row.column_id] = row.author_user_id; });

            const dateMap = {};
            dateTable.forEach(row => { if (row.column_id) dateMap[row.column_id] = row.create_date; });

            const evalMap = {};
            evalTable.forEach(row => { if (row.column_id) evalMap[row.column_id] = row.column_evaluation; });

            const freezeMap = {};
            freezeTable.forEach(row => { if (row.column_id) freezeMap[row.column_id] = row.freeze_state; });

            const lastUpdatedMap = {};
            lastUpdatedTable.forEach(row => { if (row.column_id) lastUpdatedMap[row.column_id] = row.last_updated; });

            const noteMap = {};
            noteTable.forEach(row => { if (row.column_id) noteMap[row.column_id] = row.column_note; });

            const openNumMap = {};
            openNumTable.forEach(row => { if (row.column_id) openNumMap[row.column_id] = row.open_num; });

            const rankMap = {};
            rankTable.forEach(row => { if (row.column_id) rankMap[row.column_id] = row.column_rank; });

            const readingMap = {};
            readingTable.forEach(row => { if (row.column_id) readingMap[row.column_id] = row.column_reading; });

            const summaryMap = {};
            summaryTable.forEach(row => { if (row.column_id) summaryMap[row.column_id] = row.summary; });

            const thumbnailMap = {};
            thumbnailTable.forEach(row => { 
                if (row.column_id) {
                    thumbnailMap[row.column_id] = {
                        photo_id: row.photo_id || null,
                        logo_src: row.logo_src || null
                    };
                }
            });

            // 🌟 新規追加分のマップ作成
            const typeMap = {};
            typeTable.forEach(row => { if (row.column_id) typeMap[row.column_id] = row.column_type; });

            const versionMap = {};
            versionTable.forEach(row => { if (row.column_id) versionMap[row.column_id] = row.version; });

            // 各コラムアイテムに全情報を合体させる
            const mergedColumns = columnTable.map((item, index) => {
                const cId = item.column_id || item.id;
                const thumb = thumbnailMap[cId] || { photo_id: null, logo_src: null };
                
                return {
                    ...item,
                    column_id: cId,
                    author_user_id: authorMap[cId] || '未設定',
                    create_date: dateMap[cId] || '未設定',
                    column_evaluation: evalMap[cId] !== undefined ? evalMap[cId] : '0',
                    freeze_state: freezeMap[cId] || 'unfreeze',
                    last_updated: lastUpdatedMap[cId] || '未設定',
                    mysql_column_note: noteMap[cId] || item.mysql_column_memo || '本文データがありません。',
                    open_num: openNumMap[cId] !== undefined ? openNumMap[cId] : '0',
                    column_rank: rankMap[cId] || 'normal',
                    column_reading: readingMap[cId] || '',
                    mysql_column_summary: summaryMap[cId] || item.mysql_column_summary || 'なし',
                    thumbnail_photo_id: thumb.photo_id,
                    thumbnail_logo_src: thumb.logo_src,
                    column_type: typeMap[cId] || '未設定',
                    version: versionMap[cId] || '1.0'
                };
            });

            // 統合したデータをクライアントへ送信
            socket.emit('receive_column_data', {
                status: 'success',
                columns: mergedColumns
            });
        } else {
            socket.emit('receive_column_data', { status: 'success', columns: [] });
        }

    } catch (err) {
        console.error("❌ コラムデータの取得エラー:", err);
        socket.emit('receive_column_data', { status: 'success', columns: [] });
    }
});

// 📖 サーバー側でシリーズデータの要求を受信してロリポップから取得・送信する処理
socket.on('request_series_data', async () => {
    console.log("📡 [DEBUG] シリーズデータの要求を受信しました");
    try {
        // 先ほど作成したシリーズ用のPHPファイルを呼び出す
        const response = await fetch('https://imgv.jp/get_series.php'); // ※必要に応じてURLやファイル名を確認・調整してください
        const data = await response.json();

        console.log("📡 [DEBUG] ロリポップからシリーズの全テーブルデータを取得成功しました！", data);
        
        // クライアントへそのまま送信
        socket.emit('receive_series_data', data);
    } catch (err) {
        console.error("❌ シリーズデータの取得エラー:", err);
        socket.emit('receive_series_data', { status: 'error', tables: {} });
    }
});

// 📖 サーバー側でサークルデータの要求を受信してロリポップから取得・送信する処理
socket.on('request_circle_data', async () => {
    console.log("📡 [DEBUG] サークルデータの要求を受信しました");
    try {
        // サークル用のPHPファイルを呼び出す
        const response = await fetch('https://imgv.jp/get_circle.php'); // ※実際のファイル名やURLに合わせて調整してください
        const data = await response.json();

        console.log("📡 [DEBUG] ロリポップからサークルの全テーブルデータを取得成功しました！", data);
        
        // クライアントへ送信
        socket.emit('receive_circle_data', data);
    } catch (err) {
        console.error("❌ サークルデータの取得エラー:", err);
        socket.emit('receive_circle_data', { status: 'error', tables: {} });
    }
});

// 📖 サーバー側でコメントデータの要求を受信してロリポップから取得・送信する処理
socket.on('request_comment_data', async () => {
    console.log("📡 [DEBUG] コメントデータの要求を受信しました");
    try {
        const response = await fetch('https://imgv.jp/get_comment.php');
        const data = await response.json();

        console.log("📡 [DEBUG] ロリポップからコメントの全テーブルデータを取得成功しました！", data);
        
        socket.emit('receive_comment_data', data);
    } catch (err) {
        console.error("❌ コメントデータの取得エラー:", err);
        socket.emit('receive_comment_data', { status: 'error', tables: {} });
    }
});

socket.on('request_table_data', async () => {
    console.log("📡 [DEBUG] コメントデータの要求を受信しました");
    try {
        const response = await fetch('https://imgv.jp/get_tables.php');
        const data = await response.json();

        console.log("📡 [DEBUG] ロリポップからコメントの全テーブルデータを取得成功しました！", data);
        
        socket.emit('receive_table_data', data);
    } catch (err) {
        console.error("❌ コメントデータの取得エラー:", err);
        socket.emit('receive_table_data', { status: 'error', tables: {} });
    }
});

// ============================================================
// 🖼️ 写真データキャッシュ＆取得ヘルパー（サーバー側トップレベル）
// ============================================================
let cachedMergedPhotos = [];

async function fetchMergedPhotos() {
	// 停止中：imgv.jp からの取得は行わない
    cachedMergedPhotos = [];
    return [];
	
    const response = await fetch('https://imgv.jp/get_img_list.php');
    const data = await response.json();

    if (!(data && data.status === 'success' && data.tables)) {
        return [];
    }

    const namesTable = data.tables['mysql_new_photo_name'] || [];
    const srcsTable = data.tables['mysql_new_photo_src'] || [];
    const copyrightTable = data.tables['mysql_new_photo_copyright_user'] || [];
    const evaluationTable = data.tables['mysql_new_photo_evaluation'] || [];
    const lastUpdateTable = data.tables['mysql_new_photo_last_update_day'] || [];
    const levelTable = data.tables['mysql_new_photo_level'] || [];
    const niceTable = data.tables['mysql_new_photo_nice'] || [];
    const noteTable = data.tables['mysql_new_photo_note'] || [];
    const rankTable = data.tables['mysql_new_photo_rank'] || [];
    const rarityTable = data.tables['mysql_new_photo_rarity'] || [];
    const registDayTable = data.tables['mysql_new_photo_regist_day'] || [];
    const sizeTable = data.tables['mysql_new_photo_size'] || [];

    // 🌟 フォトテーブル
    const tipTable = data.tables['mysql_new_photo_tip'] || [];                 // チップ
    const toievaPointTable = data.tables['mysql_new_photo_toieva_point'] || []; // Toievaポイント
    const totalViewerTable = data.tables['mysql_new_photo_total_viewer'] || []; // 閲覧数
    const uploadUserTable = data.tables['mysql_new_photo_upload_user'] || [];   // アップロードユーザー

    // 🌟 各種マップの作成（photo_id または id をキーにする）
    const srcMap = {};
    srcsTable.forEach(s => {
        const key = s.photo_id || s.id;
        if (key) srcMap[key] = s.photo_src || s.src;
    });

    const copyrightMap = {};
    copyrightTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) {
            copyrightMap[key] = {
                page_id: row.page_id || null,
                photo_copyright_user_id: row.photo_copyright_user_id || '不明'
            };
        }
    });

    const evaluationMap = {};
    evaluationTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) {
            evaluationMap[key] = {
                eval1: row.photo_evaluation1 || 0,
                eval2: row.photo_evaluation2 || 0,
                eval3: row.photo_evaluation3 || 0,
                eval4: row.photo_evaluation4 || 0,
                eval5: row.photo_evaluation5 || 0
            };
        }
    });

    const lastUpdateMap = {};
    lastUpdateTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) lastUpdateMap[key] = row.photo_last_update_day || '未記録';
    });

    const levelMap = {};
    levelTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) levelMap[key] = row.photo_level || 1;
    });

    const niceMap = {};
    niceTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) niceMap[key] = row.photo_nice !== undefined ? row.photo_nice : 0;
    });

    const noteMap = {};
    noteTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) noteMap[key] = row.photo_note || '';
    });

    const rankMap = {};
    rankTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) rankMap[key] = row.photo_rank || 'sky';
    });

    const rarityMap = {};
    rarityTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) rarityMap[key] = row.photo_rarity || 'C';
    });

    const registDayMap = {};
    registDayTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) registDayMap[key] = row.regist_day || '未記録';
    });

    const sizeMap = {};
    sizeTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) {
            sizeMap[key] = {
                width: row.photo_width || 200,
                height: row.photo_height || 200
            };
        }
    });

    // 🌟 新規追加分のマップ作成
    const tipMap = {};
    tipTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) tipMap[key] = row.photo_tip !== undefined ? row.photo_tip : 0;
    });

    const toievaPointMap = {};
    toievaPointTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) {
            toievaPointMap[key] = {
                point: row.photo_toieva_point !== undefined ? row.photo_toieva_point : 0,
                last_click: row.last_click_date || '未記録'
            };
        }
    });

    const totalViewerMap = {};
    totalViewerTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) totalViewerMap[key] = row.photo_total_viewer !== undefined ? row.photo_total_viewer : 0;
    });

    const uploadUserMap = {};
    uploadUserTable.forEach(row => {
        const key = row.photo_id || row.id;
        if (key) {
            uploadUserMap[key] = {
                user_id: row.photo_upload_user_id || '不明',
                upload_date: row.upload_date || '未記録'
            };
        }
    });

    // 🌟 各写真アイテムに情報を合体（マージ）させる
    const mergedPhotos = namesTable.map((item, index) => {
        const pId = item.photo_id || item.id || ('photo_' + index);
        const cp = copyrightMap[pId] || { page_id: item.page_id || null, photo_copyright_user_id: '不明' };
        const ev = evaluationMap[pId] || { eval1: 0, eval2: 0, eval3: 0, eval4: 0, eval5: 0 };
        const sz = sizeMap[pId] || { width: 200, height: 200 };
        const tv = toievaPointMap[pId] || { point: 0, last_click: '未記録' };
        const uu = uploadUserMap[pId] || { user_id: '不明', upload_date: '未記録' };

        return {
            ...item,
            photo_id: pId,
            photo_no: item.photo_no || (index + 1),
            page_id: cp.page_id,
            photo_src: srcMap[pId] || item.photo_src || '',
            photo_name: item.photo_name || ('フォト：' + pId),
            photo_copyright_user_id: cp.photo_copyright_user_id,
            photo_evaluation1: ev.eval1,
            photo_evaluation2: ev.eval2,
            photo_evaluation3: ev.eval3,
            photo_evaluation4: ev.eval4,
            photo_evaluation5: ev.eval5,
            photo_last_update_day: lastUpdateMap[pId] || '未記録',
            photo_level: levelMap[pId] || 1,
            photo_nice: niceMap[pId] !== undefined ? niceMap[pId] : 0,
            photo_note: noteMap[pId] || '',
            photo_rank: rankMap[pId] || 'sky',
            photo_rarity: rarityMap[pId] || 'C',
            regist_day: registDayMap[pId] || '未記録',
            photo_width: sz.width,
            photo_height: sz.height,
            // 🌟 新規追加フィールド
            photo_tip: tipMap[pId] !== undefined ? tipMap[pId] : 0,
            photo_toieva_point: tv.point,
            toieva_last_click_date: tv.last_click,
            photo_total_viewer: totalViewerMap[pId] !== undefined ? totalViewerMap[pId] : 0,
            photo_upload_user_id: uu.user_id,
            upload_date: uu.upload_date
        };
    });

    if (mergedPhotos.length > 0) {
        cachedMergedPhotos = mergedPhotos;
    }

    return mergedPhotos;
}

// ============================================================
// :::SPAWN_DROP::: 🎁 アイテムの抽選・性能鑑定・チャンネル配置
// ============================================================
function resolveWikiPhotoSrc(row) {
    if (!row || typeof row !== 'object') return '';

    const directUrl = typeof row.image_url === 'string' ? row.image_url.trim() : '';
    if (directUrl) return directUrl;

    const rawData = typeof row.image_data === 'string'
        ? row.image_data.trim()
        : (typeof row.photo_src === 'string' ? row.photo_src.trim() : '');
    if (!rawData) return '';

    if (rawData.startsWith('data:') || rawData.startsWith('http://') || rawData.startsWith('https://') || rawData.startsWith('/')) {
        return rawData;
    }

    const mimeType = (typeof row.mime_type === 'string' && row.mime_type.trim()) ? row.mime_type.trim() : 'image/png';
    return `data:${mimeType};base64,${rawData}`;
}

function formatWikiPhotoForClient(row, index = 0) {
    const resolvedSrc = resolveWikiPhotoSrc(row);
    const resolvedId = row.image_id ?? row.id ?? `wiki_${index}`;
    const resolvedName = row.title || row.file_name || `フォト：${resolvedId}`;

    return {
        ...row,
        photo_id: resolvedId,
        image_id: row.image_id ?? resolvedId,
        photo_name: resolvedName,
        title: resolvedName,
        photo_src: resolvedSrc,
        photo_width: row.width || 200,
        photo_height: row.height || 200
    };
}

async function fetchWikiImagesForDrop() {
    const sql = `
        SELECT
            id,
            image_id,
            title,
            file_name,
            mime_type,
            width,
            height,
            file_size_bytes,
            storage_type,
            image_url,
            image_data,
            is_public,
            status,
            author_id,
            created_at,
            updated_at
        FROM wiki_images
        WHERE is_public = 1
          AND (
            (image_url IS NOT NULL AND image_url != '')
            OR (image_data IS NOT NULL AND image_data != '')
          )
        ORDER BY id DESC
        LIMIT 200
    `;

    const [rows] = await pool.execute(sql);
    const list = Array.isArray(rows) ? rows : [];

    if (list.length > 0) {
        if (typeof global !== 'undefined') {
            global.cachedWikiImages = list;
        }
        if (typeof cachedWikiImages !== 'undefined') {
            cachedWikiImages = list;
        }
    }

    return list;
}

// 📖 クライアントからの写真データ要求を受けて、wiki_images から取得して返す
socket.on('request_photo_data', async () => {
    console.log("📡 [DEBUG] クライアントから写真データの要求を受信しました");
    try {
        const existingCache = (typeof global !== 'undefined' && Array.isArray(global.cachedWikiImages) && global.cachedWikiImages.length > 0)
            ? global.cachedWikiImages
            : ((typeof cachedWikiImages !== 'undefined' && Array.isArray(cachedWikiImages) && cachedWikiImages.length > 0) ? cachedWikiImages : null);

        const rawRows = existingCache || await fetchWikiImagesForDrop();
        const formattedPhotos = Array.isArray(rawRows)
            ? rawRows
                .map((row, idx) => formatWikiPhotoForClient(row, idx))
                .filter(item => Boolean(item.photo_src))
            : [];

        if (formattedPhotos.length > 0) {
            console.log("📡 [DEBUG] wiki_images から写真データを " + formattedPhotos.length + " 件構築しました！");
            socket.emit('receive_photo_data', { photos: formattedPhotos });
        } else {
            socket.emit('receive_photo_data', { photos: [] });
        }
    } catch (err) {
        console.error("❌ 写真データ取得エラー:", err);
        socket.emit('receive_photo_data', { photos: [] });
    }
});

// 📖 クライアントからのユーザーデータ要求を受けて、PHP経由でロリポップのDBから取得する（全63テーブル完全統合版）
socket.on('request_users_data', async () => {
    console.log("📡 [DEBUG] クライアントからユーザーデータの要求を受信しました");
    try {
        const response = await fetch('https://imgv.jp/get_users.php'); // 実際のURL環境に合わせてください
        const data = await response.json();

        if (data.status === 'success' && data.tables) {
            const userNameTable = data.tables['mysql_user_name'] || [];
            
            // 既存テーブル群
            const ageTable = data.tables['mysql_user_age'] || [];
            const basePageTable = data.tables['mysql_user_base_page'] || [];
            const birthdayTable = data.tables['mysql_user_birthday'] || [];
            const blogUrlTable = data.tables['mysql_user_blog_url'] || [];
            const communityTable = data.tables['mysql_user_community'] || [];
            const conditionTable = data.tables['mysql_user_condition'] || [];
            const coverPhotoTable = data.tables['mysql_user_cover_photo'] || [];
            const degreeTable = data.tables['mysql_user_degree'] || [];

            // お気に入り系10テーブル
            const favAnimalTable = data.tables['mysql_user_favorite_animal'] || [];
            const favBookTable = data.tables['mysql_user_favorite_book'] || [];
            const favCharaTable = data.tables['mysql_user_favorite_chara'] || [];
            const favColorTable = data.tables['mysql_user_favorite_color'] || [];
            const favFoodTable = data.tables['mysql_user_favorite_food'] || [];
            const favPageTable = data.tables['mysql_user_favorite_page'] || [];
            const favPhotoTable = data.tables['mysql_user_favorite_photo'] || [];
            const favSloganTable = data.tables['mysql_user_favorite_slogan'] || [];
            const favThingTable = data.tables['mysql_user_favorite_thing'] || [];
            const favWordTable = data.tables['mysql_user_favorite_word'] || [];

            // 属性・リンク等11テーブル
            const fromTable = data.tables['mysql_user_from'] || [];
            const gameLinksTable = data.tables['mysql_user_game_links'] || [];
            const goalTable = data.tables['mysql_user_goal'] || [];
            const hobbyTable = data.tables['mysql_user_hobby'] || [];
            const hpUrlTable = data.tables['mysql_user_hp_url'] || [];
            const iconTable = data.tables['mysql_user_icon'] || [];
            const itemRateTable = data.tables['mysql_user_item_rate'] || [];
            const jobTable = data.tables['mysql_user_job'] || [];
            const lastAccessTable = data.tables['mysql_user_last_access_time'] || [];
            const levelTable = data.tables['mysql_user_level'] || [];
            const mailAddressTable = data.tables['mysql_user_mail_address'] || [];
            const mindsetTable = data.tables['mysql_user_mindset'] || [];

            // 追加8テーブル
            const myKeywordTable = data.tables['mysql_user_my_keyword'] || [];
            const userNoTable = data.tables['mysql_user_no'] || [];
            const occupationTable = data.tables['mysql_user_occupation'] || [];
            const ownGameTable = data.tables['mysql_user_own_game'] || [];
            const petsTable = data.tables['mysql_user_pets'] || [];
            const planTable = data.tables['mysql_user_plan'] || [];
            const popularityTable = data.tables['mysql_user_popularity'] || [];
            const rankTable = data.tables['mysql_user_rank'] || [];

            // 🌟 今回新規追加する14テーブル
            const registDateTable = data.tables['mysql_user_regist_date'] || [];
            const researchTable = data.tables['mysql_user_research'] || [];
            const respectedPageTable = data.tables['mysql_user_respected_page'] || [];
            const respectedSiteTable = data.tables['mysql_user_respected_site'] || [];
            const respectedUserTable = data.tables['mysql_user_respected_user'] || [];
            const routinePageTable = data.tables['mysql_user_routine_page'] || [];
            const selfIntroTable = data.tables['mysql_user_self_introduction'] || [];
            const signTable = data.tables['mysql_user_sign'] || [];
            const specializationTable = data.tables['mysql_user_specialization'] || [];
            const stateTable = data.tables['mysql_user_state'] || [];
            const taskTable = data.tables['mysql_user_task'] || [];
            const thumbnailTable = data.tables['mysql_user_thumbnail'] || [];
            const typeTable = data.tables['mysql_user_type'] || [];
            const zoneTable = data.tables['mysql_user_zone'] || [];

            // 各種引き当てマップの作成
            const ageMap = {}; ageTable.forEach(row => { const k = row.user_id || row.id; if (k) ageMap[k] = { age: row.age !== undefined ? row.age : 0, status: row.status || 'public' }; });
            const basePageMap = {}; basePageTable.forEach(row => { const k = row.user_id || row.id; if (k) basePageMap[k] = { base_page_id: row.base_page_id || 'なし', status: row.status || 'public' }; });
            const birthdayMap = {}; birthdayTable.forEach(row => { const k = row.user_id || row.id; if (k) birthdayMap[k] = { birthday: row.birthday || '未設定', status: row.status || 'public' }; });
            const blogUrlMap = {}; blogUrlTable.forEach(row => { const k = row.user_id || row.id; if (k) blogUrlMap[k] = { url_id: row.url_id || null, status: row.status || 'public' }; });
            const communityMap = {}; communityTable.forEach(row => { const k = row.user_id || row.id; if (k) communityMap[k] = { community_id: row.community_id || 'なし', status: row.status || 'public' }; });
            const conditionMap = {}; conditionTable.forEach(row => { const k = row.user_id || row.id; if (k) conditionMap[k] = row.condition_percentage !== undefined ? row.condition_percentage : 100; });
            const coverPhotoMap = {}; coverPhotoTable.forEach(row => { const k = row.user_id || row.id; if (k) coverPhotoMap[k] = { photo_id: row.photo_id || null, status: row.status || 'public' }; });
            const degreeMap = {}; degreeTable.forEach(row => { const k = row.user_id || row.id; if (k) degreeMap[k] = { degree_id: row.degree_id || null, status: row.status || 'public' }; });

            // お気に入りマップ
            const favAnimalMap = {}; favAnimalTable.forEach(row => { const k = row.user_id || row.id; if (k) favAnimalMap[k] = row.animal_id || null; });
            const favBookMap = {}; favBookTable.forEach(row => { const k = row.user_id || row.id; if (k) favBookMap[k] = row.book_id || null; });
            const favCharaMap = {}; favCharaTable.forEach(row => { const k = row.user_id || row.id; if (k) favCharaMap[k] = row.chara_id || null; });
            const favColorMap = {}; favColorTable.forEach(row => { const k = row.user_id || row.id; if (k) favColorMap[k] = row.color_id || null; });
            const favFoodMap = {}; favFoodTable.forEach(row => { const k = row.user_id || row.id; if (k) favFoodMap[k] = row.food_id || null; });
            const favPageMap = {}; favPageTable.forEach(row => { const k = row.user_id || row.id; if (k) favPageMap[k] = row.page_id || null; });
            const favPhotoMap = {}; favPhotoTable.forEach(row => { const k = row.user_id || row.id; if (k) favPhotoMap[k] = row.photo_id || null; });
            const favSloganMap = {}; favSloganTable.forEach(row => { const k = row.user_id || row.id; if (k) favSloganMap[k] = row.favorite_slogan || null; });
            const favThingMap = {}; favThingTable.forEach(row => { const k = row.user_id || row.id; if (k) favThingMap[k] = row.favorite_thing || null; });
            const favWordMap = {}; favWordTable.forEach(row => { const k = row.user_id || row.id; if (k) favWordMap[k] = row.favorite_word || null; });

            // 属性・リンク等マップ
            const fromMap = {}; fromTable.forEach(row => { const k = row.user_id || row.id; if (k) fromMap[k] = row.from_id || '未設定'; });
            const gameLinksMap = {}; gameLinksTable.forEach(row => { const k = row.user_id || row.id; if (k) gameLinksMap[k] = { game_link_id: row.game_link_id || 'なし', update_at: row.update_at || '未記録' }; });
            const goalMap = {}; goalTable.forEach(row => { const k = row.user_id || row.id; if (k) goalMap[k] = row.goal || '未設定'; });
            const hobbyMap = {}; hobbyTable.forEach(row => { const k = row.user_id || row.id; if (k) hobbyMap[k] = row.hobby_id || '未設定'; });
            const hpUrlMap = {}; hpUrlTable.forEach(row => { const k = row.user_id || row.id; if (k) hpUrlMap[k] = row.url_id || '未設定'; });
            const iconMap = {}; iconTable.forEach(row => { const k = row.user_id || row.id; if (k) iconMap[k] = row.src || 'no_icon'; });
            const itemRateMap = {}; itemRateTable.forEach(row => { const k = row.user_id || row.id; if (k) itemRateMap[k] = row.item_rate !== undefined ? row.item_rate : 0; });
            const jobMap = {}; jobTable.forEach(row => { const k = row.user_id || row.id; if (k) jobMap[k] = row.job_id || '未設定'; });
            const lastAccessMap = {}; lastAccessTable.forEach(row => { const k = row.user_id || row.id; if (k) lastAccessMap[k] = { time: row.last_access_time || '未記録', site: row.last_access_site || '不明', page_id: row.last_access_page_id || '不明' }; });
            const levelMap = {}; levelTable.forEach(row => { const k = row.user_id || row.id; if (k) levelMap[k] = row.user_level !== undefined ? row.user_level : 1; });
            const mailAddressMap = {}; mailAddressTable.forEach(row => { const k = row.user_id || row.id; if (k) mailAddressMap[k] = row.mail_address || '未設定'; });
            const mindsetMap = {}; mindsetTable.forEach(row => { const k = row.user_id || row.id; if (k) mindsetMap[k] = row.mindset || '未設定'; });

            // 追加8テーブルマップ
            const myKeywordMap = {}; myKeywordTable.forEach(row => { const k = row.user_id || row.id; if (k) myKeywordMap[k] = row.my_keyword || '未設定'; });
            const userNoMap = {}; userNoTable.forEach(row => { const k = row.user_id || row.id; if (k) userNoMap[k] = row.user_no || 0; });
            const occupationMap = {}; occupationTable.forEach(row => { const k = row.user_id || row.id; if (k) occupationMap[k] = row.occupation || '未設定'; });
            const ownGameMap = {}; ownGameTable.forEach(row => { const k = row.user_id || row.id; if (k) ownGameMap[k] = row.own_game_id || 'なし'; });
            const petsMap = {}; petsTable.forEach(row => { const k = row.user_id || row.id; if (k) petsMap[k] = row.pets_id || 'なし'; });
            const planMap = {}; planTable.forEach(row => { const k = row.user_id || row.id; if (k) planMap[k] = row.user_plan || 'regular'; });
            const popularityMap = {}; popularityTable.forEach(row => { const k = row.user_id || row.id; if (k) popularityMap[k] = row.user_popularity !== undefined ? row.user_popularity : 0; });
            const rankMap = {}; rankTable.forEach(row => { const k = row.user_id || row.id; if (k) rankMap[k] = row.user_rank || 'sky'; });

            // 🌟 新規追加14テーブルのマップ作成
            const registDateMap = {}; registDateTable.forEach(row => { const k = row.user_id || row.id; if (k) registDateMap[k] = row.regist_date || '未記録'; });
            const researchMap = {}; researchTable.forEach(row => { const k = row.user_id || row.id; if (k) researchMap[k] = row.research_id || '未設定'; });
            const respectedPageMap = {}; respectedPageTable.forEach(row => { const k = row.user_id || row.id; if (k) respectedPageMap[k] = row.respected_page_id || 'なし'; });
            const respectedSiteMap = {}; respectedSiteTable.forEach(row => { const k = row.user_id || row.id; if (k) respectedSiteMap[k] = row.respected_site_id || 'なし'; });
            const respectedUserMap = {}; respectedUserTable.forEach(row => { const k = row.user_id || row.id; if (k) respectedUserMap[k] = row.respected_user_id || 'なし'; });
            const routinePageMap = {}; routinePageTable.forEach(row => { const k = row.user_id || row.id; if (k) routinePageMap[k] = row.page_id || 'なし'; });
            const selfIntroMap = {}; selfIntroTable.forEach(row => { const k = row.user_id || row.id; if (k) selfIntroMap[k] = row.self_introduction || '未設定'; });
            const signMap = {}; signTable.forEach(row => { const k = row.user_id || row.id; if (k) signMap[k] = row.sign_src || 'no_sign'; });
            const specializationMap = {}; specializationTable.forEach(row => { const k = row.user_id || row.id; if (k) specializationMap[k] = row.specialization_id || '未設定'; });
            const stateMap = {}; stateTable.forEach(row => { const k = row.user_id || row.id; if (k) stateMap[k] = row.user_state || 'なし'; });
            const taskMap = {}; taskTable.forEach(row => { const k = row.user_id || row.id; if (k) taskMap[k] = row.task || 'なし'; });
            const thumbnailMap = {}; thumbnailTable.forEach(row => {
                const k = row.user_id || row.id;
                if (k) thumbnailMap[k] = { photo_id: row.photo_id || 'no_thumbnail', frame_color: row.frame_color || 'no_frame', last_update: row.last_update_date || '0000-00-00 00:00:00' };
            });
            const typeMap = {}; typeTable.forEach(row => { const k = row.user_id || row.id; if (k) typeMap[k] = row.type || '不明'; });
            const zoneMap = {}; zoneTable.forEach(row => { const k = row.user_id || row.id; if (k) zoneMap[k] = row.now_zone || '未設定'; });

            // 🌟 各ユーザーアイテムに情報を合体（マージ）させる
            const mergedUsers = userNameTable.map((item, index) => {
                const uId = item.user_id || item.id || ('user_' + index);
                const name = item.user_name || '名称なし';
                const userStatus = item.status || 'public';

                const ag = ageMap[uId] || { age: 0, status: 'public' };
                const bp = basePageMap[uId] || { base_page_id: 'なし', status: 'public' };
                const bd = birthdayMap[uId] || { birthday: '未設定', status: 'public' };
                const bu = blogUrlMap[uId] || { url_id: null, status: 'public' };
                const cm = communityMap[uId] || { community_id: 'なし', status: 'public' };
                const cp = coverPhotoMap[uId] || { photo_id: null, status: 'public' };
                const dg = degreeMap[uId] || { degree_id: null, status: 'public' };
                const gl = gameLinksMap[uId] || { game_link_id: 'なし', update_at: '未記録' };
                const la = lastAccessMap[uId] || { time: '未記録', site: '不明', page_id: '不明' };
                const tn = thumbnailMap[uId] || { photo_id: 'no_thumbnail', frame_color: 'no_frame', last_update: '0000-00-00 00:00:00' };

                return {
                    ...item,
                    user_id: uId,
                    user_name: name,
                    status: userStatus,
                    age: ag.age,
                    base_page_id: bp.base_page_id,
                    birthday: bd.birthday,
                    blog_url_id: bu.url_id,
                    community_id: cm.community_id,
                    condition_percentage: conditionMap[uId] !== undefined ? conditionMap[uId] : 100,
                    cover_photo_id: cp.photo_id,
                    degree_id: dg.degree_id,
                    favorite_animal_id: favAnimalMap[uId] || '未設定',
                    favorite_book_id: favBookMap[uId] || '未設定',
                    favorite_chara_id: favCharaMap[uId] || '未設定',
                    favorite_color_id: favColorMap[uId] || '未設定',
                    favorite_food_id: favFoodMap[uId] || '未設定',
                    favorite_page_id: favPageMap[uId] || '未設定',
                    favorite_photo_id: favPhotoMap[uId] || '未設定',
                    favorite_slogan: favSloganMap[uId] || '未設定',
                    favorite_thing: favThingMap[uId] || '未設定',
                    favorite_word: favWordMap[uId] || '未設定',
                    from_id: fromMap[uId] || '未設定',
                    game_link_id: gl.game_link_id,
                    game_link_update_at: gl.update_at,
                    goal: goalMap[uId] || '未設定',
                    hobby_id: hobbyMap[uId] || '未設定',
                    hp_url_id: hpUrlMap[uId] || '未設定',
                    user_icon_src: iconMap[uId] || 'no_icon',
                    item_rate: itemRateMap[uId] !== undefined ? itemRateMap[uId] : 0,
                    job_id: jobMap[uId] || '未設定',
                    last_access_time: la.time,
                    last_access_site: la.site,
                    last_access_page_id: la.page_id,
                    user_level: levelMap[uId] !== undefined ? levelMap[uId] : 1,
                    mail_address: mailAddressMap[uId] || '未設定',
                    mindset: mindsetMap[uId] || '未設定',
                    my_keyword: myKeywordMap[uId] || '未設定',
                    user_no: userNoMap[uId] || (index + 1),
                    occupation: occupationMap[uId] || '未設定',
                    own_game_id: ownGameMap[uId] || 'なし',
                    pets_id: petsMap[uId] || 'なし',
                    user_plan: planMap[uId] || 'regular',
                    user_popularity: popularityMap[uId] !== undefined ? popularityMap[uId] : 0,
                    user_rank: rankMap[uId] || 'sky',
                    // 🌟 新規追加14テーブルデータ
                    regist_date: registDateMap[uId] || '未記録',
                    research_id: researchMap[uId] || '未設定',
                    respected_page_id: respectedPageMap[uId] || 'なし',
                    respected_site_id: respectedSiteMap[uId] || 'なし',
                    respected_user_id: respectedUserMap[uId] || 'なし',
                    routine_page_id: routinePageMap[uId] || 'なし',
                    self_introduction: selfIntroMap[uId] || '未設定',
                    sign_src: signMap[uId] || 'no_sign',
                    specialization_id: specializationMap[uId] || '未設定',
                    user_state: stateMap[uId] || 'なし',
                    task: taskMap[uId] || 'なし',
                    thumbnail_photo_id: tn.photo_id,
                    thumbnail_frame_color: tn.frame_color,
                    thumbnail_last_update: tn.last_update,
                    user_type: typeMap[uId] || '不明',
                    now_zone: zoneMap[uId] || '未設定'
                };
            });

            console.log("📡 [DEBUG] ユーザーデータを " + mergedUsers.length + " 件構築しました！");
            socket.emit('receive_users_data', { status: 'success', users: mergedUsers, tables: data.tables });
        } else {
            socket.emit('receive_users_data', { status: 'error', users: [] });
        }
    } catch (err) {
        console.error("❌ ユーザーデータ取得エラー:", err);
        socket.emit('receive_users_data', { status: 'error', users: [] });
    }
});

// ==========================================
// 👤 プレイヤーの参加・変更セクション
// ==========================================

// ============================================================
// :::JOIN::: --- 参加処理（DBチャンネル完全取得・露店描画完全対応版 + isEditingデータベース完全連動版 + 装備中アバター＆リング復元版 + wiki_images事前ロード対応版） ---
// ============================================================
socket.on('join', data => {
    try {
        const userName = (typeof data === 'object') ? data.name : data;

        let selectedGroup = (typeof data === 'object' && data.group !== undefined) ? parseInt(data.group) : 0;
        let selectedCharVar = (typeof data === 'object' && data.charVar !== undefined) ? parseInt(data.charVar) : 0;

        let channel = (typeof data === 'object') ? parseInt(data.channel) : 1;
        if (isNaN(channel) || channel < 1 || channel > 5) channel = 1;

        const roomName = `channel_${channel}`;
        socket.join(roomName);

        handleJoin(socket, userName);

        const p = players[socket.id];
        if (p) {
            p.channel = channel;
            p.group = selectedGroup;
            p.charVar = selectedCharVar;

            if (selectedGroup !== 0) {
                p.job_id = selectedGroup;
            }

            // 🌟 【超重要】処理の順番を確実に保証するため、非同期処理をすべて await で待機させる！
            (async () => {
                const playerDbId = Number(p.dbId || p.user_id || p.id);

                try {
                    console.log(`🔍 [DEBUG JOIN START] ユーザー: ${userName} (DB_ID: ${playerDbId}), 要求チャンネル: ${channel}`);

                    // 🌟 【wiki_images 事前ロード】初回撃破時の空キャッシュ・遅延対策（参加処理をブロックしないよう裏側で実行）
                    if (typeof fetchWikiImagesForDrop === 'function') {
                        const existingWikiCache = (typeof global !== 'undefined' && Array.isArray(global.cachedWikiImages) && global.cachedWikiImages.length > 0)
                            ? global.cachedWikiImages
                            : ((typeof cachedWikiImages !== 'undefined' && Array.isArray(cachedWikiImages)) ? cachedWikiImages : []);

                        const hasValidWikiCache = existingWikiCache.some(r => {
                            if (!r || typeof r !== 'object') return false;
                            const src = r.image_url || r.image_data || r.photo_src || '';
                            return typeof src === 'string' && src.trim().length > 0;
                        });

                        if (!hasValidWikiCache) {
                            fetchWikiImagesForDrop()
                                .then(list => {
                                    const count = Array.isArray(list) ? list.length : 0;
                                    console.log(`🖼️ [JOIN WIKI_IMAGES] wiki_images 事前ロード完了: ${count} 件`);
                                })
                                .catch(wikiErr => {
                                    console.error('❌ [JOIN WIKI_IMAGES_ERROR]:', wikiErr);
                                });
                        }
                    }
                    
                    // 1. データベースの全露店を正確にロードし、active_venders に展開する
                    if (typeof active_venders !== 'undefined') {
                        // 🌟 【超重要】SELECT * で全てのカラム（channelやmonster_type、isEditingを含む）を確実に取得！
                        const [allShops] = await pool.query(
                            `SELECT * FROM vending_shops`
                        );
                        
                        console.log(`🔍 [DEBUG DB QUERY] vending_shops 取得件数: ${allShops ? allShops.length : 0} 件`);
                        
                        if (allShops && allShops.length > 0) {
                            allShops.forEach((dbShop, index) => {
                                let parsedItems = dbShop.items;
                                if (typeof parsedItems === 'string') {
                                    try { parsedItems = JSON.parse(parsedItems); } catch(e) { parsedItems = []; }
                                }
                                
                                const shopKey = `db_shop_${dbShop.user_id}`;
                                
                                // 🌟 DBの monster_type や mode を確実に取得し、undefined を絶対に防ぐ
                                const loadedMonsterType = dbShop.monster_type || dbShop.monsterType || 'Monster5';
                                const loadedMode = dbShop.mode || 'monster';
                                
                                // 🌟 【超重要】DBに保存されている本来のチャンネルを安全に数値化して採用！
                                const dbChannel = parseInt(dbShop.channel, 10);
                                const safeShopChannel = (!isNaN(dbChannel) && dbChannel >= 1 && dbChannel <= 5) ? dbChannel : 1;

                                // 🌟 【データベース完全連動】DBの isEditing (1 or 0, true/false) を確実に真偽値に変換！
                                const loadedIsEditing = dbShop.isEditing === 1 || dbShop.isEditing === true || dbShop.isEditing === 'true';

                                console.log(`🔍 [SHOP LOAD #${index}] ID:${dbShop.user_id}, 名前:${dbShop.owner_name}, DBチャンネル:${safeShopChannel}, 店番:${loadedMonsterType}, 編集状態:${loadedIsEditing}`);

                                active_venders[shopKey] = {
                                    dbId: dbShop.user_id,
                                    owner_id: dbShop.user_id,
                                    name: dbShop.owner_name || dbShop.name,
                                    vending_title: dbShop.title || "いらっしゃいませ！",
                                    mode: loadedMode,
                                    vending_mode: loadedMode,
                                    monsterType: loadedMonsterType, 
                                    monster_type: loadedMonsterType,
                                    channel: safeShopChannel, // 👈 🌟 ここでDB通りの正しいチャンネルを絶対に死守！
                                    x: dbShop.x,
                                    y: dbShop.y,
                                    items: parsedItems || [],
                                    unclaimed_gold: dbShop.unclaimed_gold || 0,
                                    isEditing: loadedIsEditing // 👈 🌟 【修正箇所①】データベースの編集状態をメモリに完全同期！
                                };
                            });
                            console.log(`🏪 [露店一括ロード] データベースから ${allShops.length} 件の露店情報を正しいチャンネルで展開しました。`);
                        } else {
                            console.log(`⚠️ [DEBUG WARNING] vending_shops テーブルが空です。`);
                        }
                    }

                    // 2. ログインした本人自身のデータもロード
                    if (playerDbId) {
                        // 🌟 【超重要】本人データロード時も `isEditing` を含めて SELECT する
                        const [shopRows] = await pool.query(
                            `SELECT unclaimed_gold, monster_type, title, mode, items, x, y, channel, isEditing FROM vending_shops WHERE user_id = ? LIMIT 1`,
                            [playerDbId]
                        );
                        
                        console.log(`🔍 [DEBUG MY SHOP] ユーザー自身のショップ行数: ${shopRows ? shopRows.length : 0}`);

                        if (shopRows && shopRows.length > 0) {
                            const shopData = shopRows[0];
                            
                            const loadedMonsterType = shopData.monster_type || 'Monster5';
                            const loadedMode = shopData.mode || 'monster';
                            const loadedIsEditing = shopData.isEditing === 1 || shopData.isEditing === true || shopData.isEditing === 'true';

                            p.unclaimed_gold = shopData.unclaimed_gold || 0;
                            p.monsterType = loadedMonsterType;
                            p.vending_title = shopData.title || "いらっしゃいませ！";
                            p.vending_mode = loadedMode;
                            p.mode = loadedMode;
                            p.is_vending = true;
                            p.isEditing = loadedIsEditing; // 自身にも反映

                            let shopItems = shopData.items;
                            if (typeof shopItems === 'string') {
                                try { shopItems = JSON.parse(shopItems); } catch(e) { shopItems = []; }
                            }
                            p.vending_items = shopItems || [];

                            // 🌟 本人自身の active_venders エントリも、DBのチャンネルや編集状態を確実に反映させる
                            if (typeof active_venders !== 'undefined') {
                                const myDbCh = parseInt(shopData.channel, 10);
                                const safeMyCh = (!isNaN(myDbCh) && myDbCh >= 1 && myDbCh <= 5) ? myDbCh : channel;

                                active_venders[socket.id] = {
                                    dbId: playerDbId,
                                    owner_id: playerDbId,
                                    name: p.name,
                                    vending_title: p.vending_title,
                                    mode: loadedMode,
                                    vending_mode: loadedMode,
                                    monsterType: loadedMonsterType,
                                    monster_type: loadedMonsterType,
                                    channel: safeMyCh, // 👈 自身の店舗もDBチャンネルを維持
                                    map_id: p.map_id,
                                    x: shopData.x !== null && shopData.x !== undefined ? shopData.x : p.x,
                                    y: shopData.y !== null && shopData.y !== undefined ? shopData.y : p.y,
                                    items: p.vending_items,
                                    unclaimed_gold: p.unclaimed_gold,
                                    isEditing: loadedIsEditing // 👈 本人自身の露店もDBから編集状態を復元
                                };
                                console.log(`💾 [DB復元成功] ユーザー (${p.name}) の露店データをメモリに完全ロードしました（店番: ${p.monsterType}, チャンネル: ${safeMyCh}, 編集中: ${loadedIsEditing}）`);
                            }
                        } else {
                            p.unclaimed_gold = 0;
                            p.monsterType = 'Monster5';
                            p.mode = 'monster';
                            p.vending_mode = 'monster';
                            console.log(`ℹ️ [DEBUG INFO] ユーザー (${p.name}) の露店データはDBに存在しません。`);
                        }
                    }

                    // 3. 🎭 ログインした本人の装備中アバター（is_equipped = 1）を復元
                    if (playerDbId) {
                        const dbConn = (typeof connection !== 'undefined' && connection) ? connection : pool;
                        let equippedAvatarKey = null;

                        // (a) まずメモリ上の p.inventory から装備中(isEquipped / is_equipped)を探す
                        if (Array.isArray(p.inventory)) {
                            const eqItem = p.inventory.find((invItem) => {
                                if (!invItem) return false;
                                const key = String(invItem.name || invItem.type || invItem.avatar_key || '').toLowerCase();
                                const isEq = Boolean(invItem.isEquipped || invItem.is_equipped);
                                return isEq && key.startsWith('avatar_');
                            });
                            if (eqItem) {
                                equippedAvatarKey = String(eqItem.name || eqItem.type || eqItem.avatar_key || '').toLowerCase();
                            }
                        }

                        // (b) 見つからなければ DB の user_inventory から直接検索
                        if (!equippedAvatarKey) {
                            const [eqRows] = await dbConn.query(
                                `SELECT * FROM user_inventory
                                 WHERE user_id = ? AND is_equipped = 1 AND LOWER(item_type) LIKE ?
                                 ORDER BY slot_index ASC LIMIT 1`,
                                [playerDbId, 'avatar_%']
                            );
                            if (eqRows && eqRows.length > 0) {
                                equippedAvatarKey = String(eqRows[0].item_type || eqRows[0].name || eqRows[0].avatar_key || '').toLowerCase();
                            }
                        }

                        // (c) 装備中アバターがあれば avatar_item_catalog から見た目情報を取得して p にセット
                        if (equippedAvatarKey) {
                            const [catRows] = await dbConn.query(
                                'SELECT * FROM avatar_item_catalog WHERE LOWER(avatar_key) = ? OR CAST(item_id AS CHAR) = ? LIMIT 1',
                                [equippedAvatarKey, equippedAvatarKey]
                            );

                            if (catRows && catRows.length > 0) {
                                const avatarAppearance = (typeof parseAvatarAppearance === 'function')
                                    ? parseAvatarAppearance(catRows[0], equippedAvatarKey)
                                    : {
                                        itemId: catRows[0].item_id,
                                        key: catRows[0].avatar_key || equippedAvatarKey,
                                        displayName: catRows[0].display_name || equippedAvatarKey,
                                        iconUrl: catRows[0].icon_url || null,
                                        assetBaseDir: null,
                                        groupIndex: null,
                                        charIndex: null,
                                        cropX: catRows[0].crop_x ?? 0.5,
                                        cropY: catRows[0].crop_y ?? 0.6,
                                        cropScale: catRows[0].crop_scale ?? 3
                                    };

                                p.equippedAvatar = avatarAppearance.key;
                                p.avatarKey = avatarAppearance.key;
                                p.avatarAppearance = avatarAppearance;
                                p.avatarVisual = avatarAppearance;
                                p._restoredAvatarAppearance = avatarAppearance;

                                console.log(`🎭 [JOIN AVATAR] (${p.name}) の装備中アバターを復元しました: ${avatarAppearance.displayName} (${avatarAppearance.key})`);
                            }
                        } else {
                            p.equippedAvatar = null;
                            p.avatarKey = null;
                            p.avatarAppearance = null;
                            p.avatarVisual = null;
                        }

                        // ==========================================
                        // 💍 ログインした本人の装備中リング（ring_emerald 等）を復元
                        // ==========================================
                        let equippedRingKey = null;

                        const detectRingKeyFromObj = (obj) => {
                            if (!obj) return null;
                            const rawId = Number(obj.item_id ?? obj.itemId ?? obj.id ?? 0);
                            const candidates = [
                                obj.item_key,
                                obj.itemKey,
                                obj.equip_key,
                                obj.equipKey,
                                obj.type,
                                obj.item_type,
                                obj.name,
                                obj.code,
                                obj.slug,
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
                            return null;
                        };

                        // (a) まずメモリ上の p.inventory から装備中(isEquipped / is_equipped)を探す
                        if (Array.isArray(p.inventory)) {
                            const eqRingItem = p.inventory.find((invItem) => {
                                if (!invItem) return false;
                                const isEq = invItem.isEquipped === true || invItem.is_equipped === 1 || invItem.isEquipped === 1;
                                if (!isEq) return false;

                                const rawId = Number(invItem.item_id ?? invItem.itemId ?? invItem.id ?? 0);
                                const tStr = String(invItem.type || invItem.item_type || '').toLowerCase();
                                const nStr = String(invItem.name || '').toLowerCase();
                                const sStr = String(invItem.slotType || '').toLowerCase();
                                const cStr = String(invItem.category || '').toLowerCase();

                                return (
                                    rawId === 30005 ||
                                    tStr === 'ring_emerald' ||
                                    tStr.startsWith('ring_') ||
                                    tStr === 'ring' ||
                                    nStr === 'ring_emerald' ||
                                    nStr.startsWith('ring_') ||
                                    sStr === 'ring' ||
                                    cStr === 'ring'
                                );
                            });

                            if (eqRingItem) {
                                equippedRingKey = detectRingKeyFromObj(eqRingItem) || 'ring';
                            }
                        }

                        // (b) 見つからなければ DB の user_inventory から直接検索
                        if (!equippedRingKey) {
                            const [ringRows] = await dbConn.query(
                                `SELECT * FROM user_inventory
                                 WHERE user_id = ? AND is_equipped = 1
                                   AND (
                                     LOWER(COALESCE(type, item_type, '')) = 'ring_emerald'
                                     OR LOWER(COALESCE(type, item_type, '')) LIKE 'ring_%'
                                     OR LOWER(COALESCE(name, '')) = 'ring_emerald'
                                     OR LOWER(COALESCE(name, '')) LIKE 'ring_%'
                                     OR item_id = 30005
                                   )
                                 ORDER BY slot_index ASC LIMIT 1`,
                                [playerDbId]
                            );
                            if (ringRows && ringRows.length > 0) {
                                equippedRingKey = detectRingKeyFromObj(ringRows[0]) || 'ring';
                            }
                        }

                        p.equippedRing = equippedRingKey;
                        p.ringKey = equippedRingKey;
                        if (!p.equipped || typeof p.equipped !== 'object') {
                            p.equipped = {};
                        }
                        p.equipped.ring = equippedRingKey;
                        if (p.equipment && typeof p.equipment === 'object') {
                            p.equipment.ring = equippedRingKey;
                        }

                        if (equippedRingKey) {
                            console.log(`💍 [JOIN RING] (${p.name}) の装備中リングを復元しました: ${equippedRingKey}`);
                        }
                    }

                } catch (goldErr) {
                    console.error("❌ [VENDING_ERROR] ログイン時のデータ復元に失敗しました:", goldErr.message, goldErr.stack);
                    p.unclaimed_gold = 0;
                    p.monsterType = 'Monster5';
                    p.mode = 'monster';
                    p.vending_mode = 'monster';
                }

                // ========================================================
                // 🚀 【非同期完了後】現在のプレイヤーのチャンネルと一致する露店だけを送信！
                // ========================================================
                socket.to(roomName).emit('player_joined_sound');

                io.emit('globalNotification', {
                    message: `${p.name} 様がログインしました。`,
                    color: "#FFFFFF",
                    senderId: socket.id,
                    type: 'LOGIN'
                });
                
                emitPlayerList();

                // 🎭 復元した装備中アバターがあればログイン直後の自キャラ見た目を同期
                if (p && p._restoredAvatarAppearance) {
                    const restored = p._restoredAvatarAppearance;
                    const restoredPayload = {
                        playerId: p.id || p.dbId || p.user_id || socket.id,
                        socketId: socket.id,
                        dbId: playerDbId || null,
                        avatarKey: restored.key,
                        displayName: restored.displayName,
                        iconUrl: restored.iconUrl,
                        assetBaseDir: restored.assetBaseDir,
                        groupIndex: restored.groupIndex,
                        charIndex: restored.charIndex,
                        cropX: restored.cropX,
                        cropY: restored.cropY,
                        cropScale: restored.cropScale,
                        avatarAppearance: restored,
                        avatarVisual: restored
                    };
                    socket.emit('avatar_equipped', restoredPayload);
                    delete p._restoredAvatarAppearance;
                }
                
                if (p && typeof active_venders !== 'undefined') {
                    console.log(`🔍 [DEBUG SEND START] active_venders 総数: ${Object.keys(active_venders).length}, プレイヤー参加チャンネル: ${channel}`);

                    Object.values(active_venders).forEach((shop, idx) => {
                        const shopCh = Number(shop.channel) || 1;
                        const currentCh = Number(channel) || 1;

                        console.log(`🔍 [DEBUG CHECK SHOP #${idx}] 店名: ${shop.name}, 店のch: ${shopCh}, ログインch: ${currentCh}, 一致するか: ${shopCh === currentCh}`);

                        // 🌟 データベース上のチャンネルと、今のログインチャンネルが完全一致するものだけを描画送信！
                        if (shopCh === currentCh) {
                            console.log(`🔍 [SERVER DEBUG] 露店送信 -> 店名:${shop.name}, 店番:${shop.monsterType}, チャンネル:${shopCh}`);

                            let shopItems = shop.items;
                            if (typeof shopItems === 'string') {
                                try { shopItems = JSON.parse(shopItems); } catch(e) { shopItems = []; }
                            }

                            const finalMode = shop.mode || shop.vending_mode || 'monster';
                            const finalMonsterType = shop.monsterType || shop.monster_type || 'Monster5';

                            // 送信パケットを一度変数にまとめる
                            const packetToSend = {
                                id: shop.dbId || shop.owner_id,
                                dbId: shop.dbId,
                                name: shop.name || shop.owner_name || p.name,
                                owner_name: shop.name || shop.owner_name || p.name,
                                vending_title: shop.vending_title || "いらっしゃいませ！",
                                title: shop.vending_title || "いらっしゃいませ！",
                                
                                // 🌟 【修正箇所②】ここでデータベース/メモリ側にある isEditing (1 or 0) を確実にパケットに乗せる！
                                isEditing: !!shop.isEditing,
                                
                                is_vending: true,
                                mode: finalMode,
                                vending_mode: finalMode,
                                items: shopItems,
                                x: shop.x,
                                y: shop.y,
                                unclaimed_gold: shop.unclaimed_gold || 0,
                                monsterType: finalMonsterType,
                                monster_type: finalMonsterType,
                                channel: shopCh
                            };

                            // 🚨 ここでガチガチに検査！
                            debugInspectVendingData("socket.emit('vending_opened') 直前", packetToSend);

                            socket.emit('vending_opened', packetToSend);
                        }
                    });
                }

                if (!socket.hasLoggedJoin) {
                    socket.hasLoggedJoin = true;
                    debugChat(`👋 ${userName} さんが チャンネル ${channel} に参加しました（キャラID: ${p.group}）`);
                }

                // 不在時売上の処理
                try {
                    if (playerDbId) {
                        // 🌟 【修正】l.* の中に created_at が含まれていますが、確実に取得できるように修正
                        const [salesLogs] = await pool.query(
                            `SELECT l.*, 
                                    COALESCE(c.image_name, ic.image_name, eq.image_name) AS catalog_image_name 
                             FROM offline_sales_log l
                             LEFT JOIN item_etc_catalog c ON l.item_name = c.display_name OR l.item_name = c.name
                             LEFT JOIN item_consume_catalog ic ON l.item_name = ic.display_name OR l.item_name = ic.name
                             LEFT JOIN item_equip_catalog eq ON l.item_name = eq.display_name OR l.item_name = eq.name
                             WHERE l.seller_user_id = ?`,
                            [playerDbId]
                        );

                        if (salesLogs && salesLogs.length > 0) {
                            let totalEarnings = 0;
                            let summaryList = [];

                            salesLogs.forEach(log => {
                                summaryList.push({
                                    buyerName: log.buyer_name,
                                    itemName: log.item_name,
                                    quantity: log.quantity,
                                    totalPrice: log.total_price,
                                    // 🌟 【超重要】データベースに保存されている売却時刻（created_at）をクライアントへ渡す！
                                    created_at: log.created_at,
                                    image_name: log.catalog_image_name || log.image_name || log.item_name
                                });
                                totalEarnings += log.total_price;
                            });

                            socket.emit('show_offline_sales_dialog', {
                                sales: summaryList,
                                totalEarnings: totalEarnings
                            });
                        }
                    }
                } catch (salesErr) {
                    console.error("❌ ログイン時売上通知取得エラー:", salesErr.message);
                }
            })();
        }
    } catch (e) {
        debugChat(`❌ joinエラー: ${e.message}`, 'error');
    }
});
		
        // ============================================================
// :::REGISTER::: 📝 ユーザー新規登録 (Register) + 徹底デバッグ版
// ============================================================
socket.on('register', async (data) => {
    // 💡 フロントから送られてくる email も受け取れるように拡張
    const { username, password, email } = data;
    console.log(`\n=== [DEBUG START] 登録プロセス開始: "${username}" ===`);

    // 簡単な入力チェック
    if (!username || !password || username.length < 2 || password.length < 4) {
        console.log(`[DEBUG ❌] 入力バリデーション不合格`);
        socket.emit('register_response', { success: false, message: '名前は2文字以上、パスワードは4文字以上で入力してください' });
        return;
    }

    try {
        // 1. パスワードを暗号化
        console.log(`[DEBUG 1] bcryptハッシュ化を開始します...`);
        const saltRounds = 10;
        const hash = await bcrypt.hash(password, saltRounds);
        console.log(`[DEBUG 1 ✅] パスワードハッシュ化完了`);

        // 🌟 タイムゾーン設定
        try {
            console.log(`[DEBUG 2] タイムゾーン設定(SET time_zone)を実行します...`);
            await pool.query("SET time_zone = '+09:00';");
            console.log(`[DEBUG 2 ✅] タイムゾーン設定クエリ成功`);
        } catch (tzErr) {
            console.error(`[DEBUG 2 ⚠️] タイムゾーン設定失敗(無視して続行):`, tzErr.message);
            if (typeof LOG !== 'undefined') LOG.DB(`タイムゾーン設定エラー: ${tzErr.message}`);
        }

        // 2. データベース(users)に保存
        console.log(`[DEBUG 3] usersテーブルへのINSERTを開始します...`);
        const crypto = require('crypto');
        
        // 10文字程度のランダムなIDを生成
        const wiki_id = crypto.randomBytes(6).toString('base64url');

        const sql = 'INSERT INTO users (username, password_hash, created_at, wiki_id) VALUES (?, ?, NOW(), ?)';
        
        // 🌟 修正ポイント: [username, hash, wiki_id] に変更
        const [result] = await pool.query(sql, [username, hash, wiki_id]);
        
        // 🌟 3. 新しく作成されたユーザーの ID を取得
        const newUserId = result.insertId;
        console.log(`[DEBUG 3 ✅] users保存成功。発行されたID: ${newUserId} (wiki_id: ${wiki_id})`);


        // ========================================================
        // 🌟 新しいデータベース(accounts)にも同時に保存
        // ========================================================
		/*
        console.log(`[DEBUG 3-2] accountsテーブルへのINSERTを開始します...`);
        const dummyEmail = email || `${username}@test.com`;
        
        const accountsSql = `
            INSERT INTO accounts (email, username, password_hash, created_at) 
            VALUES (?, ?, ?, NOW())
        `;

        try {
            const [accResult] = await pool.query(accountsSql, [dummyEmail, username, hash]);
            console.log(`[DEBUG 3-2 ✅] accounts保存成功。発行されたID: ${accResult.insertId}`);
        } catch (accErr) {
            console.error(`[DEBUG 3-2 ❌] accounts保存失敗の詳細原因:`, accErr.message);
            if (typeof LOG !== 'undefined') LOG.DB(`accounts追加エラー: ${accErr.message}`);
        }
		*/
        // ========================================================


        // 🌟 4. 初期ステータスの保存
        console.log(`[DEBUG 4] player_stats初期データ作成を開始します (ID: ${newUserId})...`);
        const statsSql = `
            INSERT INTO player_stats 
            (user_id, level, exp, gold, hp, max_hp, mp, max_mp, map_id, pos_x, pos_y, job_id, str, dex, luk, ap) 
            VALUES (?, 1, 0, 0, 100, 100, 50, 50, 1, 400.0, 300.0, 0, 4, 4, 4, 0)
        `;

        try {
            await pool.query(statsSql, [newUserId]);
            console.log(`[DEBUG 4 ✅] player_stats保存成功！`);
        } catch (statsErr) {
            console.error(`[DEBUG 4 ❌] player_stats保存失敗の詳細原因:`, statsErr);
            if (typeof LOG !== 'undefined') LOG.DB(`ステータス初期化エラー (ID: ${newUserId}): ${statsErr.message}`);
        }

        // 全て完了
        console.log(`=== [DEBUG SUCCESS] 全てのプロセスが完了しました: ${username} ===\n`);
        socket.emit('register_response', { success: true, message: '登録が完了しました！ログインしてください。' });
        if (typeof LOG !== 'undefined') LOG.DB(`新規ユーザー登録 & ステータス作成完了: ${username} (ID: ${newUserId})`);

    } catch (err) {
        // 🌟 致命的なエラーの正体をコンソールに完全に暴き出します
        console.error(`\n=== [DEBUG ❌ CRITICAL ERROR] ===`);
        console.error(`エラーコード: ${err.code}`);
        console.error(`メッセージ  : ${err.message}`);
        console.error(`発生箇所    : ${err.stack}`);
        console.error(`=================================\n`);

        if (err.code === 'ER_DUP_ENTRY') {
            console.log(`[DEBUG] エラー判定: ユーザー名の重複`);
            socket.emit('register_response', { success: false, message: 'その名前は既に登録されています' });
        } else {
            if (typeof LOG !== 'undefined') LOG.SYS(`登録エラー: ${err.message}`);
            socket.emit('register_response', { success: false, message: 'サーバー内でエラーが発生しました' });
        }
    }
});

        // ============================================================
// :::SAVE::: 💾 ステータス保存 (Save Data) 処理（キーコンフィグ対応版）
// ============================================================
socket.on('save_player_data', async (data) => {
    // 🌟 data から keyConfig も受け取るように追加
    const { userId, level, exp, gold, hp, maxHp, mp, maxMp, mapId, x, y, str, dex, luk, ap, keyConfig } = data;

    if (!userId) return;

    // クライアントから送られた userId ではなく、socket.id から本人を特定
    const player = players[socket.id]; 

    if (!player || !player.dbId) {
        // ログインが完了していない場合は保存をスキップ
        return;
    }

    const dbUserId = player.dbId; 

    // 🌟 【安全ガード】DBには必ず「素のステータス（ベース値）」を保存する
    const saveStr = player.baseStr !== undefined ? player.baseStr : str;
    const saveDex = player.baseDex !== undefined ? player.baseDex : dex;
    const saveLuk = player.baseLuk !== undefined ? player.baseLuk : luk;
    
    // 🌟 【安全ガード追加】HPとMPも装備ボーナスを含まない「ベース値」を確実に保存する
    const saveMaxHp = player.baseMaxHp !== undefined ? player.baseMaxHp : maxHp;
    const saveMaxMp = player.baseMaxMp !== undefined ? player.baseMaxMp : maxMp;
    
    // 🌟 【重要】セーブ時の最新レベルに対応する ATK を `player_atk_table` から確実に取得する
    let saveAtk = 13;
    try {
        const [atkRows] = await pool.query(
            'SELECT atk FROM player_atk_table WHERE level = ?', 
            [level]
        );
        if (atkRows && atkRows.length > 0) {
            saveAtk = atkRows[0].atk;
        }
    } catch (atkErr) {
        console.error(`❌ [DB ERROR] レベル ${level} の ATK 取得に失敗しました:`, atkErr.message);
        saveAtk = player.baseAtk !== undefined ? player.baseAtk : 13;
    }

    // プレイヤーオブジェクト側のベース攻撃力も最新に更新しておく
    player.baseAtk = saveAtk;

    // 🌟 キーコンフィグが送られてきている場合、プレイヤーメモリ側も更新＆JSON化して保存準備
    let saveKeyConfigJson = null;
    if (keyConfig) {
        player.keyConfig = keyConfig; // メモリ側も更新
        saveKeyConfigJson = typeof keyConfig === 'string' ? keyConfig : JSON.stringify(keyConfig);
    } else if (player.keyConfig) {
        saveKeyConfigJson = typeof player.keyConfig === 'string' ? player.keyConfig : JSON.stringify(player.keyConfig);
    }

    // 🌟 SQLに送るパラメータの配列に `saveKeyConfigJson` を追加
    const saveParams = [
        level, exp, gold, hp, saveMaxHp, mp, saveMaxMp, 
        mapId, x, y, saveStr, saveDex, saveLuk, saveAtk, ap, 
        saveKeyConfigJson, // 🌟 追加パラメータ
        dbUserId
    ];

    // 🌟 UPDATE文に `key_config = ?` を追加
    // ※もしデータベース側のカラム名が `keyconfig` の場合は `keyconfig = ?` に書き換えてください
    const sql = `
        UPDATE player_stats 
        SET level = ?, exp = ?, gold = ?, hp = ?, max_hp = ?, mp = ?, max_mp = ?, 
            map_id = ?, pos_x = ?, pos_y = ?, str = ?, dex = ?, luk = ?, atk = ?, ap = ?,
            key_config = ?
        WHERE user_id = ?
    `;

    try {
        const [result] = await pool.query(sql, saveParams);

        if (result && result.affectedRows > 0) {
            // 保存成功（必要に応じてログ出力）
        } else {
            console.warn(`⚠️ [SAVE WARNING] DB ID: ${dbUserId} が見つかりませんでした (affectedRows: 0)`);
        }
    } catch (err) {
        if (typeof LOG !== 'undefined' && LOG.DB) {
            LOG.DB(`セーブ失敗 (DB_ID: ${dbUserId}): ${err.message}`);
        } else {
            console.error(`[DB ERROR] セーブ失敗 (DB_ID: ${dbUserId}): ${err.message}`);
        }
    }
});

socket.on('request_zukan_data', async () => {
    const items = await getZukanData(pool, 'all');
    socket.emit('open_zukan', { items: items });
});

// 🔄 交換申し込みをクライアントから受け取ったとき
socket.on('sendTradeRequest', (data) => {
    if (data.targetId) {
        const senderPlayer = players[socket.id];
        const senderAvatar = senderPlayer
            ? (senderPlayer.avatarVisual || senderPlayer.avatarAppearance || null)
            : null;

        io.to(data.targetId).emit('receiveTradeRequest', {
            senderId: socket.id,
            senderName: senderPlayer ? senderPlayer.name : (data.senderName || "プレイヤー"),
            model_id: senderPlayer ? senderPlayer.model_id : (data.model_id || 0),
            charVar: senderPlayer ? senderPlayer.charVar : (data.charVar || 1),
            avatarVisual: senderAvatar,
            avatarAppearance: senderAvatar
        });
    }
});

// 交換受諾の返信を転送
socket.on('acceptTradeRequest', (data) => {
    if (data.targetId) {
        const acceptingPlayer = players[socket.id]; // 承諾した人（自分）
        const requesterSocketId = data.targetId;    // 招待を送った人（相手）
        const acceptingAvatar = acceptingPlayer
            ? (acceptingPlayer.avatarVisual || acceptingPlayer.avatarAppearance || null)
            : null;

        // お互いをトレードパートナーとして記憶させる
        tradePartners[socket.id] = requesterSocketId;
        tradePartners[requesterSocketId] = socket.id;

        // 1. 🌟 招待した側（targetId）へ、承諾した人のデータと「相手のID」を教える
        io.to(requesterSocketId).emit('tradeRequestAccepted', {
            senderId: socket.id,
            partnerId: socket.id, // 🌟 ここを追加！招待した側も相手のIDを把握できるようにする
            name: acceptingPlayer ? acceptingPlayer.name : "相手",
            model_id: acceptingPlayer ? acceptingPlayer.model_id : 0,
            charVar: acceptingPlayer ? acceptingPlayer.charVar : 1,
            avatarVisual: acceptingAvatar,
            avatarAppearance: acceptingAvatar
        });
        
        // 2. 承諾した側（自分）に対しても「トレードが始まったよ」と通知を送る
        socket.emit('tradeStarted', {
            partnerId: requesterSocketId
        });
        
        console.log(`[Trade] 成立: ${socket.id} と ${requesterSocketId} がトレードを開始しました`);
    }
});

// 🌟 トレード枠の更新処理
socket.on('updateTradeOffer', (data) => {
    console.log(`[Server DEBUG] updateTradeOffer 受信: 送信元=${socket.id}, data.targetId=${data.targetId}, gold=${data.gold}`);

    // まだオブジェクトがなければ初期化
    if (!tradeOffers[socket.id]) {
        tradeOffers[socket.id] = { tradeSlots: [], gold: 0 };
    }

    // 1. アイテムスロットは常に更新
    tradeOffers[socket.id].tradeSlots = data.tradeSlots || [];

    // 🌟 【修正】data.gold が明確に送られてきている場合だけ上書きし、なければ既存の gold を維持する
    if (data.gold !== undefined && data.gold !== null) {
        tradeOffers[socket.id].gold = Number(data.gold) || 0;
    }

    // tradePartners から相手を引く
    let partnerSocketId = tradePartners[socket.id];
    
    // もし tradePartners にいなくても、クライアントから targetId が送られてきているならそれを補佐的に使う
    if (!partnerSocketId && data.targetId) {
        partnerSocketId = data.targetId;
    }

    console.log(`[Server DEBUG] 宛先パートナーID: ${partnerSocketId}`);

    if (partnerSocketId) {
        // 相手側にもアイテムと現在のゴールド情報を送る
        io.to(partnerSocketId).emit('syncOpponentTrade', {
            tradeSlots: tradeOffers[socket.id].tradeSlots,
            gold: tradeOffers[socket.id].gold
        });
        console.log(`[Server] トレード枠の更新を相手 (${partnerSocketId}) に送信しました`);
    } else {
        console.warn(`[Server Warning] ${socket.id} のトレード相手が見つかりませんでした！ tradePartners:`, tradePartners);
    }
});

// 💰 トレード金額の更新を相手に同期する
socket.on('updateTradeCurrency', (data) => {
    const amount = Number(data.currency) || 0;
    console.log(`[Server DEBUG] updateTradeCurrency 受信: 送信元=${socket.id}, 金額=${amount}, data.targetId=${data.targetId}`);

    // 🌟 【追加】サーバー側でも、このユーザーが出品したゴールドを記憶しておく
    if (!tradeOffers[socket.id]) {
        tradeOffers[socket.id] = { tradeSlots: [], gold: 0 };
    }
    tradeOffers[socket.id].gold = amount;

    // tradePartners から相手を引く
    let partnerSocketId = tradePartners[socket.id];
    
    // もし tradePartners にいなくても、クライアントから targetId が送られてきているならそれを補佐的に使う
    if (!partnerSocketId && data.targetId) {
        partnerSocketId = data.targetId;
    }

    console.log(`[Server DEBUG] 宛先パートナーID (金額): ${partnerSocketId}`);

    if (partnerSocketId) {
        // 相手へ「相手側の画面に表示すべき金額」として送る
        io.to(partnerSocketId).emit('syncOpponentCurrency', {
            currency: amount
        });
        console.log(`[Server] 金額の更新を相手 (${partnerSocketId}) に送信しました: ${amount}`);
    } else {
        console.warn(`[Server Warning] ${socket.id} のトレード金額の相手が見つかりませんでした！ tradePartners:`, tradePartners);
    }
});

// 💬 トレード用チャットのメッセージを同期する
socket.on('tradeChatMessage', (data) => {
    console.log(`[Server DEBUG] tradeChatMessage 受信: 送信元=${socket.id}, メッセージ=${data.text}`);

    // tradePartners から相手を引く
    let partnerSocketId = tradePartners[socket.id];
    
    // 見つからない場合はクライアントから送られてきた targetId を補佐的に使う
    if (!partnerSocketId && data.targetId) {
        partnerSocketId = data.targetId;
    }

    if (partnerSocketId) {
        // 送信元のプレイヤー名を取得（サーバー側の管理方法に合わせてください）
        const senderPlayer = players[socket.id];
        const senderName = senderPlayer ? senderPlayer.name : "相手";

        // 相手の画面へイベントとメッセージ、送信者名を送信
        io.to(partnerSocketId).emit('syncTradeChatMessage', {
            senderName: senderName,
            text: data.text
        });
        console.log(`[Server] チャットを相手 (${partnerSocketId}) に転送しました`);
    } else {
        console.warn(`[Server Warning] ${socket.id} のチャット送信先パートナーが見つかりませんでした！`);
    }
});

// 🔒 トレードの準備完了（ロック）状態を同期する
socket.on('updateTradeLock', (data) => {
    let partnerSocketId = tradePartners[socket.id];
    if (!partnerSocketId && data.targetId) {
        partnerSocketId = data.targetId;
    }

    if (partnerSocketId) {
        io.to(partnerSocketId).emit('syncOpponentLock', {
            isLocked: data.isLocked
        });
        console.log(`[Server] ロック状態の更新を相手 (${partnerSocketId}) に送信しました: ${data.isLocked}`);

        const sortedIds = [socket.id, partnerSocketId].sort();
        const pairKey = `${sortedIds[0]}_${sortedIds[1]}`;

        if (!tradePairLocks[pairKey]) {
            tradePairLocks[pairKey] = { count: 0, lockedUsers: new Set() };
        }

        // 🌟 まだこの人がロックしていなければカウントを増やす（同じ人が連打しても2回にならないようにする）
        if (!tradePairLocks[pairKey].lockedUsers.has(socket.id)) {
            tradePairLocks[pairKey].lockedUsers.add(socket.id);
            tradePairLocks[pairKey].count++;
        }

        console.log(`🔍 [Debug] ペア (${pairKey}) のロック人数: ${tradePairLocks[pairKey].count} / 2`);

        // 🌟 2人分揃ったら完了！
        if (tradePairLocks[pairKey].count >= 2) {
            console.log(`[Server] 🎉 双方のロックが完了しました！ (${pairKey})`);
            
            // 🌟 【追加】実際にアイテムを交換してインベントリを更新する
            executeItemTrade(sortedIds[0], sortedIds[1]);

            io.to(sortedIds[0]).emit('tradeBothLocked');
            io.to(sortedIds[1]).emit('tradeBothLocked');

            delete tradePairLocks[pairKey];
            delete tradePartners[sortedIds[0]];
            delete tradePartners[sortedIds[1]];

            // 🧹 【追加】一時保存していた出品データも綺麗に掃除しておく
            delete tradeOffers[sortedIds[0]];
            delete tradeOffers[sortedIds[1]];
        }
    }
});

socket.on('cancelTrade', (data) => {
    console.log("【サーバー】cancelTradeを受信しました。data:", data); // 🌟 これを追加
    const targetId = data.targetId;
    if (targetId) {
        console.log("【サーバー】相手へ tradeCancelledByPartner を送信します:", targetId); // 🌟 これを追加
        io.to(targetId).emit('tradeCancelledByPartner', {
            message: "相手がトレードをキャンセルしました。"
        });
    } else {
        console.log("⚠️ targetId が存在しないため、相手に通知できませんでした。"); // 🌟 これを追加
    }
});

// ============================================================
// 🧹 インベントリ整理：サーバー側（DBの個数死守 ＆ メモリの画像保持・エラー解消版）
// ============================================================
socket.on('organizeInventory', async () => {
    try {
        const player = players[socket.id];
        const userId = player ? (player.dbId || player.db_id) : null;
        if (!player || !player.inventory || !userId) return;

        const maxSlots = 50;
        const currentInventory = player.inventory; // 現在のメモリ上のデータ（画像データなどを含む）

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // 🌟 1. まずデータベースから、本当の個数（quantity）を含めた最新データを取得！
            const [dbRows] = await connection.query(
                'SELECT * FROM user_inventory WHERE user_id = ?',
                [userId]
            );

            // 2. DBの正しい個数と、メモリ上の画像データを完璧にマージする
            const validItems = dbRows.filter(row => row && row.item_type).map(row => {
                // メモリ上から、同じアイテム（IDやスロットが一致するもの）を探して画像データを拝借する
                const memoryItem = currentInventory.find(it => it && (it.id === row.id || it.slot_index === row.slot_index)) || {};

                return {
                    ...memoryItem,                        // 🌟 メモリから「画像データや名前」を完璧に引き継ぐ！
                    ...row,                               // 🌟 DBから最新のIDやフラグを引き継ぐ
                    quantity: Number(row.quantity) || 1,  // 🌟 数量は絶対にDBの正しい値を死守する！
                    type: row.item_type                   // 表記ゆれ対策
                };
            });

            // 3. 新しいインベントリ配列を作成（最大50スロット）
            const newInventory = new Array(maxSlots).fill(null);
            
            for (let i = 0; i < maxSlots; i++) {
                if (i < validItems.length) {
                    const item = { ...validItems[i] };
                    item.slot_index = i; // スロット番号を綺麗に振り直す
                    newInventory[i] = item;
                } else {
                    newInventory[i] = null;
                }
            }

            // 4. 一旦、現在のインベントリデータをDBからすべて削除
            await connection.query('DELETE FROM user_inventory WHERE user_id = ?', [userId]);

            // 5. 綺麗に並び替えたデータを、正しい個数とスロット番号でDBに再インサート
            for (let i = 0; i < validItems.length; i++) {
                const item = validItems[i];
                const safeItemId = item.item_id || item.id || item.type || 'unknown';

                await connection.query(
                    `INSERT INTO user_inventory 
                    (user_id, item_type, slot_index, item_id, quantity, is_equipped, instance_id, equipment_id) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        userId,
                        item.item_type || item.type,
                        i, // 綺麗に並べたスロット番号
                        safeItemId,
                        item.quantity, // 🌟 DBから取ってきた正しい個数を書き込む！
                        item.is_equipped ? 1 : 0,
                        item.instance_id || null,
                        item.equipment_id || null
                    ]
                );
            }

            await connection.commit();
            
            // 6. プレイヤーのメモリ上のインベントリを更新
            player.inventory = newInventory;

        } catch (dbErr) {
            await connection.rollback();
            throw dbErr;
        } finally {
            connection.release();
        }

        // 7. クライアントへ完了の合図を送信
        socket.emit('inventory_update', player.inventory);
        socket.emit('organizeComplete', player.inventory);

        if (typeof sendState === 'function') {
            sendState();
        }

        if (typeof debugChat === 'function') {
            debugChat(`🧹 [Server] インベントリの整理（DBの個数死守 ＆ 画像保持）が完了しました。`);
        }

    } catch (e) {
        if (typeof debugChat === 'function') {
            debugChat(`❌ organizeInventoryエラー: ${e.message}`, 'error');
        } else {
            console.error(`❌ organizeInventoryエラー: ${e.message}`);
        }
    }
});

        // ============================================================
// :::DISCONNECT::: 👋 接続解除 (Disconnect) 処理（キー完全統一・座標保持・isEditing解除版）
// ============================================================
socket.on('disconnect', async () => {
    LOG.SYS(`ユーザーが切断しました: ${socket.id}`);
    debugChat("[DISCONN] Disconnected | ID: " + socket.id);
    
    try {
        const p = players[socket.id];
        const name = p ? p.name : (socket.username || socket.id);
        const targetDbId = (p && p.dbId) || socket.vendingEditingUserId || null;

		// 📝 切断（ログアウト）履歴を login_logs に記録
        if (p && p.name) {
            await saveLoginLog(p.dbId, p.name, 'LOGOUT', p.channel);
        } else if (socket.username) {
            await saveLoginLog(null, socket.username, 'LOGOUT', null);
        }
		
		await broadcastLoginLogs();
		
        // 🔓 切断時に vending_shops の isEditing を 0 に戻す（無人露店は維持したまま編集フラグだけ解除）
        if (targetDbId) {
            try {
                const [res] = await pool.query(
                    `UPDATE vending_shops SET isEditing = 0 WHERE user_id = ? AND isEditing != 0`,
                    [targetDbId]
                );
                if (res && res.affectedRows > 0) {
                    LOG.SYS(`[Vending] ${name} (user_id: ${targetDbId}) の切断に伴い vending_shops.isEditing を 0 にリセットしました。`);
                }
            } catch (dbErr) {
                console.error(`❌ [Vending] isEditing リセットエラー (user_id: ${targetDbId}):`, dbErr.message);
            }
        }

        if (p && p.dbId) {
            await notifyFriendsToRefresh(p.dbId);
        }

        const partnerSocketId = tradePartners[socket.id];
        if (partnerSocketId) {
            io.to(partnerSocketId).emit('tradeCancelled', { reason: 'opponent_disconnected' });
            delete tradePartners[partnerSocketId];
            LOG.SYS(`[Trade] 切断に伴いトレードを中止しました（相手: ${partnerSocketId}）`);
        }
        delete tradePartners[socket.id];

        // 🌟 露店を開設していた場合の処理（shop_${dbId} キー統一 & 座標死守版）
        if (p && p.is_vending && p.dbId) {
            const shopKey = `shop_${p.dbId}`; // 👈 キーをユーザーIDベースに完全統一！
            
            // 💡 既存の active_venders から過去の座標やチャンネル、モンスタータイプを確実に回収する
            let existingX = p.x;
            let existingY = p.y;
            let existingChannel = p.channel || 1;
            let existingMonsterType = p.monsterType || 'Monster5';

            // 旧キー（socket.id）や新キー（shop_${dbId}）のどちらにデータがあっても確実に救出
            for (const key in active_venders) {
                const shop = active_venders[key];
                if (shop.dbId === p.dbId || key === socket.id) {
                    if (shop.x !== undefined) existingX = shop.x;
                    if (shop.y !== undefined) existingY = shop.y;
                    if (shop.channel !== undefined) existingChannel = shop.channel;
                    if (shop.monsterType !== undefined) existingMonsterType = shop.monsterType;
                }
            }

            // 🧹 過去に残ってしまった不要な古い socket.id ベースのエントリを掃除する
            for (const key in active_venders) {
                if (active_venders[key].dbId === p.dbId && key !== shopKey) {
                    delete active_venders[key];
                }
            }

            // 切断時：固定キー `shop_${p.dbId}` で最新の状態をきれいに維持する
            active_venders[shopKey] = {
                dbId: p.dbId,
                owner_id: p.dbId,
                name: p.name,
                x: existingX, // 👈 過去の固定座標を死守！
                y: existingY, // 👈 過去の固定座標を死守！
                channel: existingChannel,
                monsterType: existingMonsterType,
                vending_title: p.vending_title,
                is_vending: true,
                vending_items: p.vending_items ? JSON.parse(JSON.stringify(p.vending_items)) : [],
                inventory: p.inventory ? JSON.parse(JSON.stringify(p.inventory)) : []
            };

            LOG.SYS(`[Vending] ${name} が切断しましたが、無人露店（shop_${p.dbId}, 初期位置 X=${existingX}, Y=${existingY}）を維持します。`);
        } else if (socket.id && active_venders[socket.id]) {
            // 万が一旧キーで残っているものがあれば救済しつつ shopKey に移行する処理
            const oldShop = active_venders[socket.id];
            if (oldShop.dbId) {
                const shopKey = `shop_${oldShop.dbId}`;
                active_venders[shopKey] = { ...oldShop };
                delete active_venders[socket.id];
            }
        }

        debugChat(`📴 切断されました: ${name}`);

        delete players[socket.id];

        if (socket.username) {
            delete socket.username;
        }

        emitPlayerList();

    } catch (e) {
        debugChat(`❌ disconnectエラー: ${e.message}`, 'error');
    }
});

        // ============================================================
// :::VISUAL::: --- 2. 見た目の変更を全ユーザーに同期する ---
// ============================================================
        socket.on('change_char', (data) => {
            const p = players[socket.id];
            if (p) {
                p.group = data.group;
                p.charVar = data.charVar;

                const roomName = `channel_${p.channel}`;
                socket.to(roomName).emit('update_player_visual', {
                    id: socket.id,
                    group: data.group,
                    charVar: data.charVar
                });

                LOG.SYS(`🎨 Player[${p.name}] が見た目を変更: Group ${data.group}`);
            }
        });

// ============================================================
// :::MOVE_SYNC::: 🏃‍♂️ プレイヤー移動・状態同期（完全統合版）
// ============================================================
socket.on('move', (data) => {
    const p = players[socket.id];
    if (p) {
        // 基本移動同期
        p.x = data.x;
        p.y = data.y;
        p.vx = data.vx;
        p.dir = data.dir;
        p.jumping = data.jumping;
        p.isAttacking = data.isAttacking;
        p.invincible = data.invincible;
        p.climbing = data.climbing;
        
        // 連携状態の同期
        if (data.isLinked !== undefined) {
            p.isLinked = data.isLinked;
        }
        
        // オンライン状態の同期
        if (data.isOnline !== undefined) {
            p.isOnline = data.isOnline;
        }

        // 🌟 修正：店名が勝手に上書きされないようガードをかける
        if (data.vending_title !== undefined && data.vending_title !== "") {
            p.vending_title = data.vending_title;
        }
        
        // 露店フラグの同期
        if (data.is_vending !== undefined) {
            p.is_vending = data.is_vending;
            
            if (p.is_vending && (!p.vending_title || p.vending_title === "")) {
                p.vending_title = p.vending_title || ""; 
            }
        }

        // 🌟 プレイヤーのエモーションIDを同期
        if (data.emotionId !== undefined) {
            p.emotionId = data.emotionId;
        }

        // 🌟【ここが重要】店番モンスターIDの同期と active_venders への反映
        if (data.monsterType !== undefined && data.monsterType !== "") {
            p.monsterType = data.monsterType;
            if (active_venders[socket.id]) {
                active_venders[socket.id].monsterType = data.monsterType;
            }
        }
    }
});

        // ============================================================
// :::ATTACK::: ⚔️ 攻撃イベントの中継（攻撃のキレを良くするため）
// ============================================================
        socket.on('player_attack', (data) => {
            socket.broadcast.emit('player_attack', data);
        });

        // ============================================================
// :::ATTACK_EXEC::: ⚔️ 3. 攻撃ロジックの呼び出し
// ============================================================
        socket.on('attack', data => {
            try {
                handleAttack(socket, data);
            } catch (e) {
                debugChat(`❌ 攻撃処理エラー: ${e.message}`, 'error');
            }
        });

        // ============================================================
// :::PICKUP::: 💎 4. アイテム拾得処理
// ============================================================
        socket.on('pickup', itemId => {
            try {
                handlePickup(socket, itemId);
            } catch (e) {
                debugChat(`❌ pickupエラー: ${e.message}`, 'error');
            }
        });

        // ============================================================
// :::DAMAGED::: ❤️ 5. 被ダメージ処理
// ============================================================
        socket.on('player_damaged', data => {
            try {
                handlePlayerDamaged(socket, data);
            } catch (e) {
                debugChat(`❌ damagedエラー: ${e.message}`, 'error');
            }
        });

        // ============================================================
// :::CHAT::: 💬 チャット受信（メイン処理）
// ============================================================
socket.on('chat', (data) => {
    const p = players[socket.id];
    if (!p) return;

    // クライアントから届いたデータを解析
    const chatObj = (typeof data === 'object') ? data : { text: data, type: 'all' };

    // 🌟 追加：まず「コマンド」かどうかを判定する
    // executeAdminCommand が true を返せば、以降のチャット配信処理をスキップします
    if (executeAdminCommand(socket, p, chatObj.text)) {
        return; 
    }

    // 🌟 修正ポイント：payloadのtypeをchatObj.typeで確実に設定する
    const payload = {
        id: socket.id,
        name: p.name,
        text: chatObj.text,
        type: chatObj.type || 'all', 
        time: new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })
    };

    if (chatObj.type === 'whisper' && chatObj.targetName) {
        // --- 1. 内緒話の処理 ---
        const targetEntry = Object.entries(players).find(([id, player]) => player.name === chatObj.targetName);
        const whisperColor = "#00ff00"; // メイプル本来の緑

        if (targetEntry) {
            const [targetSocketId, targetPlayer] = targetEntry;
            
            // 🌟 修正： .ch ではなく .channel を参照するように書き換え
            const targetChNum = targetPlayer.channel || 1;
            const myChNum = p.channel || 1;

            const targetCh = `[CH.${targetChNum}]`;
            const myCh = `[CH.${myChNum}]`;

            // 受信相手への送信
            io.to(targetSocketId).emit('chat', {
                ...payload,
                name: `${p.name} ${myCh} >> `, 
                color: whisperColor,
                isWhisper: true 
            });

            // 自分への表示
            socket.emit('chat', {
                ...payload,
                name: `${chatObj.targetName} ${targetCh} << `, 
                color: whisperColor,
                isWhisper: true 
            });
        } else {
            // 相手が見つからない場合
            // 🌟 ここも自分の現在のチャンネルを出すように修正
            const myChNum = p.channel || 1;
            socket.emit('chat', {
                ...payload,
                name: `${chatObj.targetName} [CH.1] << `,
                color: whisperColor,
                isWhisper: true
            });
            
            socket.emit('chat', {
                name: 'System',
                text: `${chatObj.targetName} さんは見つかりませんでした`,
                type: 'system',
                time: new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })
            });
        }
    } else if (chatObj.type === 'friend') {
        // --- 2. 友達（フレンド）チャット ---
        // 🌟 ここも .channel を参照
        const myChNum = p.channel || 1;
        const myCh = `[CH.${myChNum}]`;
        const friendColor = "#ff9900"; // メイプル風オレンジ

        io.emit('chat', {
            ...payload,
            name: p.name,
            type: 'friend', // 🌟 明示的に指定してフロント側のオレンジ判定を動かす
            color: friendColor
        });
    } else if (chatObj.type === 'group') {
        // --- 3. グループチャット ---
        io.emit('chat', {
            ...payload,
            type: 'group' // 🌟 これによりフロント側でピンク色になる
        });
    } else {
        // --- 4. 通常の全体チャット ---
        io.emit('chat', payload);
    }
});

        // ============================================================
// :::GROUP::: 👥 9. グループ変更処理
// ============================================================
        socket.on('change_group', data => {
            try {
                if (players[socket.id]) {
                    players[socket.id].group = data.group;
                    io.emit('update_players', players);
                    debugChat(`👥 グループ変更: ${players[socket.id].name} -> ${data.group}`);
                }
            } catch (e) {
                debugChat(`❌ change_groupエラー: ${e.message}`, 'error');
            }
        });
		
		// ============================================================
// :::CHANNEL::: --- チャンネル変更処理（詳細デバッグログ追加版） ---
// ============================================================
socket.on('change_channel', async (data) => {
    const { newChannel } = data;
    const player = players[socket.id];
    
    if (!player) return;

    console.log(`🔍 [DEBUG CHANGE_CHANNEL START] プレイヤー: ${player.name} (DB_ID: ${player.dbId}), 要求チャンネル: ${newChannel}`);

    // 1. 古い部屋を抜ける
    const oldRoom = `channel_${player.channel}`;
    socket.leave(oldRoom);
    socket.to(oldRoom).emit('player_left', socket.id);

    // 2. プレイヤー情報のチャンネルを更新
    const parsedNewChannel = parseInt(newChannel);
    player.channel = isNaN(parsedNewChannel) ? 1 : parsedNewChannel;
    const newRoom = `channel_${player.channel}`;

    // 3. 新しい部屋に入る
    socket.join(newRoom);

    // 4. 新しい部屋の「最新の住人リスト」を作成する
    const roomPlayers = {};
    for (const id in players) {
        if (players[id].channel === player.channel) {
            roomPlayers[id] = players[id];
        }
    }

    // 5. 本人に「完了通知」を送る
    socket.emit('change_channel_response', {
        success: true,
        channel: player.channel,
        roomPlayers: roomPlayers
    });

    // 🌟 5.1. 【超重要・重複一掃】DBから最新データを読み込む前に、古い active_venders メモリを完全にリフレッシュする！
    if (typeof active_venders !== 'undefined') {
        for (let key in active_venders) {
            delete active_venders[key];
        }
    }

    if (typeof pool !== 'undefined' && typeof active_venders !== 'undefined') {
        try {
            const [dbShops] = await pool.query(`SELECT * FROM vending_shops`);
            console.log(`🔍 [DB QUERY RESULT] vending_shops 取得件数: ${dbShops ? dbShops.length : 0} 件`);

            if (dbShops && dbShops.length > 0) {
                dbShops.forEach((dbShop, idx) => {
                    const shopKey = `db_shop_${dbShop.user_id}`;
                    let parsedItems = dbShop.items;
                    if (typeof parsedItems === 'string') {
                        try { parsedItems = JSON.parse(parsedItems); } catch(e) { parsedItems = []; }
                    }

                    // 確実に真偽値（true / false）に変換
                    const evaluatedIsEditing = dbShop.isEditing === 1 || dbShop.isEditing === true || dbShop.isEditing === 'true';

                    active_venders[shopKey] = {
                        dbId: dbShop.user_id,
                        owner_id: dbShop.user_id,
                        name: dbShop.owner_name,
                        vending_title: dbShop.title,
                        mode: dbShop.mode || 'monster',
                        vending_mode: dbShop.mode || 'monster',
                        monsterType: dbShop.monster_type || 'Monster5',
                        monster_type: dbShop.monster_type || 'Monster5',
                        channel: Number(dbShop.channel) || 1,
                        x: dbShop.x,
                        y: dbShop.y,
                        items: parsedItems,
                        unclaimed_gold: dbShop.unclaimed_gold || 0,
                        isEditing: evaluatedIsEditing,
                        isLocked: dbShop.isLocked === 1 || dbShop.isLocked === true || dbShop.isLocked === 'true'
                    };
                });
                console.log(`🏪 [DB SYNC ON CHANNEL CHANGE] 古いメモリを一掃し、DBから最新の ${dbShops.length} 件を正確に再構築しました。`);
            }
        } catch (dbReloadErr) {
            console.error(`❌ [DB SYNC ERROR] チャンネル移動時の露店データ再読み込みに失敗しました:`, dbReloadErr.message);
        }
    }

    // 🌟 5.5. 【デバッグ強化】クライアントへ送信する直前のパケット内容を確認
    if (typeof active_venders !== 'undefined') {
        Object.values(active_venders).forEach((shop, idx) => {
            const shopCh = Number(shop.channel) || 1;
            const currentCh = Number(player.channel) || 1;

            if (shopCh === currentCh) {
                let shopItems = shop.items;
                if (typeof shopItems === 'string') {
                    try { shopItems = JSON.parse(shopItems); } catch(e) { shopItems = []; }
                }

                const finalIsEditing = !!shop.isEditing;

                // 🚨 送信直前のパケット内の isEditing がどうなっているかログ出力！
                console.log(`📤 [PACKET SEND #${idx}] 店名:${shop.name}, ch:${shopCh} == currentCh:${currentCh} -> 送信す isEditing:`, finalIsEditing);

                socket.emit('vending_opened', {
                    id: shop.dbId || shop.owner_id,
                    dbId: shop.dbId,
                    name: shop.name || shop.owner_name || player.name,
                    owner_name: shop.name || shop.owner_name || player.name,
                    vending_title: shop.vending_title,
                    title: shop.vending_title,
                    mode: shop.mode || 'monster',
                    vending_mode: shop.vending_mode || 'monster',
                    items: shopItems,
                    x: shop.x,
                    y: shop.y,
                    unclaimed_gold: shop.unclaimed_gold || 0,
                    monsterType: shop.monsterType || 'Monster5',
                    channel: shopCh,
                    isEditing: finalIsEditing,
                    isLocked: !!shop.isLocked
                });
            }
        });
    }

    // 6. 新しい部屋の住人に通知
    socket.to(newRoom).emit('player_joined', player);

    if (typeof emitPlayerList === 'function') {
        emitPlayerList();
    }

    if (player.dbId && typeof notifyFriendsToRefresh === 'function') {
        await notifyFriendsToRefresh(player.dbId);
    }
    
    console.log(`[Channel] ${player.name} moved to ${newRoom}.`);
});

// ============================================================
// :::REQ_CHANNEL::: 🚪 チャンネル変更リクエスト（プレイヤー移動のみ・露店保護版）
// ============================================================
socket.on('request_change_channel', (data) => {
    const { targetChannel } = data;
    
    // 送られてきたIDを信じず、通信している本人(socket.id)のデータを探す
    const actualId = socket.id; 

    if (players[actualId]) {
        const parsedTargetChannel = parseInt(targetChannel);
        players[actualId].channel = isNaN(parsedTargetChannel) ? 1 : parsedTargetChannel;
        
        console.log(`【成功】${players[actualId].name} を CH.${players[actualId].channel} に変更`);

        // ❌ 【削除完了】ここでもデータベースの露店チャンネルを勝手に書き換える処理は除外しました！

        io.emit('player_moved_channel', {
            userId: actualId,
            newChannel: players[actualId].channel
        });
    }
});

// ============================================================
// :::DROP_GOLD::: 💰 通貨ドロップ処理（所持金減算・地面生成）
// ============================================================
socket.on('drop_gold', (data) => {
    const player = players[socket.id];
    if (!player) return;

    const amount = parseInt(data.amount);
    
    // 🌟 不正チェック
    if (isNaN(amount) || amount <= 0) return;
    if (player.gold < amount) {
        socket.emit('chat', { 
            id: 'SYSTEM_LOG', 
            name: '⚠️ 警告', 
            text: `[${new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })}] 所持金が足りません！`
        });
        return;
    }

    // 1. プレイヤーの所持金を減らす
    player.gold -= amount;

    // 2. 地面にアイテムとして生成（droppedItemsに追加）
    const chId = player.channel || 1;
    const newItem = {
        id: Date.now() + Math.random(), // 固有ID
        type: 'medal1',                // ゴールド用の見た目タイプ
        goldValue: amount,             // 拾った時に増える金額
        isPlayerDrop: true,            // 🌟 プレイヤーが捨てたものだと判別するためのフラグ
        x: player.x,
        y: player.y,
        landed: true,
        isPickedUp: false
    };

    if (!droppedItems[chId]) droppedItems[chId] = [];
    droppedItems[chId].push(newItem);

    // 3. 全員に更新を通知
    io.to(`channel_${chId}`).emit('item_dropped', newItem);
    socket.emit('player_update', player); // 自分の所持金表示を更新

    // 🌟 修正：「-100G手に入れました」と出ないように gold_log を無効化し、チャット通知にする
    // socket.emit('gold_log', { amount: -amount }); 
    socket.emit('chat', { 
        id: 'SYSTEM_LOG', 
        name: '情報', 
        text: `[${new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })}] ${amount}コインを捨てました。`
    });
});

        // ============================================================
// :::DROP_ITEM::: 🗑️ 10. アイテム廃棄処理（複数個対応・DB同期）
// ============================================================
socket.on('dropItem', async (data) => {
    try {
        const player = players[socket.id];
        // プレイヤーが存在しない、またはDB IDがない場合は中断
        if (!player || !player.inventory || !player.dbId) return;

        const chId = player.channel || 1;
        const index = (typeof data === 'object') ? data.index : data;
        const requestedAmount = (typeof data === 'object') ? data.amount : null;

        if (player.inventory[index]) {
            const itemToDrop = player.inventory[index];
            const maxCount = itemToDrop.count || itemToDrop.amount || 1;
            const actualDropCount = (requestedAmount !== null)
                ? Math.min(Math.max(1, requestedAmount), maxCount)
                : maxCount;

            // 🌟 修正：アイテム種別の判定とIDの取得
            const isEquipment = ['sword', 'shield'].includes(String(itemToDrop.type).toLowerCase());
            // instanceId, id, db_id のいずれかからIDを取得
            const targetDbId = itemToDrop.instanceId || itemToDrop.id || itemToDrop.db_id;
            const resolvedItemId = itemToDrop.item_id || itemToDrop.itemId || itemToDrop.id || null;

            // 🚨 装備品なのにIDがどこにもない場合のみエラーを投げる
            if (isEquipment && !targetDbId) {
                throw new Error(`DB更新用IDが見つかりません (Item: ${itemToDrop.type})`);
            }

            // ------------------------------------------------------------
            // 🗄️ データベース同期処理 (user_inventoryテーブルの更新)
            // ------------------------------------------------------------
            // 🌟 修正：カラム名を 'user_id' と 'slot_index' に統一して操作
            if (actualDropCount >= maxCount) {
                // 全数捨てる場合はレコードを削除
                await pool.query(
                    'DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ?', 
                    [player.dbId, index]
                );
            } else {
                // 一部捨てる場合は数量を減らす更新
                await pool.query(
                    'UPDATE user_inventory SET quantity = quantity - ? WHERE user_id = ? AND slot_index = ?', 
                    [actualDropCount, player.dbId, index]
                );
            }

            // ------------------------------------------------------------
            // 🌟 踏襲：ログ用メッセージ作成
            // ------------------------------------------------------------
            let itemName = itemToDrop.displayName || itemToDrop.display_name
                            || (typeof SERVER_ITEM_NAMES !== 'undefined' && SERVER_ITEM_NAMES[itemToDrop.type])
                            || itemToDrop.name || 'アイテム';
            const dropLogMsg = actualDropCount >= 2
                ? `${itemName}を${actualDropCount}個捨てました`
                : `${itemName}を捨てました`;

            const catalogId = (itemToDrop.type === 'sword') ? 101 : (itemToDrop.type === 'shield' ? 102 : null);
            const catalogBase = (catalogId && typeof ITEM_CATALOG !== 'undefined') ? ITEM_CATALOG[catalogId] : {};

            const rawIconUrl = itemToDrop.iconUrl || itemToDrop.icon_url || null;
            const normalizedIconUrl = rawIconUrl
                ? (String(rawIconUrl).startsWith('/') ? String(rawIconUrl) : `/${String(rawIconUrl)}`)
                : null;

            // ------------------------------------------------------------
            // 🌟 踏襲：フィールドにドロップするアイテムオブジェクト(newItem)作成
            // ------------------------------------------------------------
            const newItem = {
                id: Math.floor(Math.random() * 1000000), // フィールド上の識別用
                item_id: resolvedItemId ? String(resolvedItemId) : null,
                itemId: resolvedItemId ? String(resolvedItemId) : null,
                type: itemToDrop.type,
                name: itemToDrop.name || itemToDrop.type,
                displayName: itemToDrop.displayName || itemToDrop.display_name || itemName,
                display_name: itemToDrop.displayName || itemToDrop.display_name || itemName,
                description: itemToDrop.description || null,
                ...(normalizedIconUrl ? {
                    iconUrl: normalizedIconUrl,
                    icon_url: normalizedIconUrl
                } : {}),
                ...(itemToDrop.isCircleIcon !== undefined ? { isCircleIcon: itemToDrop.isCircleIcon } : {}),
                ...(itemToDrop.cropX !== undefined ? { cropX: itemToDrop.cropX } : (itemToDrop.crop_x !== undefined ? { cropX: itemToDrop.crop_x } : {})),
                ...(itemToDrop.cropY !== undefined ? { cropY: itemToDrop.cropY } : (itemToDrop.crop_y !== undefined ? { cropY: itemToDrop.crop_y } : {})),
                ...(itemToDrop.cropScale !== undefined ? { cropScale: itemToDrop.cropScale } : (itemToDrop.crop_scale !== undefined ? { cropScale: itemToDrop.crop_scale } : {})),
                x: player.x,
                y: player.y + 12,
                vx: 0,
                vy: -12,
                landed: false,
                ch: chId,
                lv: itemToDrop.lv !== undefined ? itemToDrop.lv : (catalogBase.lv || 0),
                category: itemToDrop.category || catalogBase.category || "",
                str: itemToDrop.str !== undefined ? itemToDrop.str : (catalogBase.str || 0),
                dex: itemToDrop.dex !== undefined ? itemToDrop.dex : (catalogBase.dex || 0),
                int: itemToDrop.int !== undefined ? itemToDrop.int : (catalogBase.int || 0),
                luk: itemToDrop.luk !== undefined ? itemToDrop.luk : (catalogBase.luk || 0),
                maxHp: itemToDrop.maxHp !== undefined ? itemToDrop.maxHp : (catalogBase.maxHp || 0),
                maxMp: itemToDrop.maxMp !== undefined ? itemToDrop.maxMp : (catalogBase.maxMp || 0),
                atk: itemToDrop.atk !== undefined ? itemToDrop.atk : (catalogBase.atk || 0),
                matk: itemToDrop.matk !== undefined ? itemToDrop.matk : (catalogBase.matk || 0),
                def: itemToDrop.def !== undefined ? itemToDrop.def : (catalogBase.def || 0),
                star: itemToDrop.star || 0,
                successCount: itemToDrop.successCount || 0,
                failCount: itemToDrop.failCount || 0,
                totalUpgrade: itemToDrop.totalUpgrade !== undefined ? itemToDrop.totalUpgrade : (catalogBase.totalUpgrade || 7),
                count: actualDropCount,
                value: (itemToDrop.type === 'money3' ? 100 : 10),
                isStatic: true,
                angle: 0,
                rotateSpeed: 0.15,
                isTradeable: itemToDrop.isTradeable !== undefined ? itemToDrop.isTradeable : (catalogBase.isTradeable !== undefined ? catalogBase.isTradeable : true),
                totalFirstStats: (itemToDrop.totalFirstStats !== undefined) ? itemToDrop.totalFirstStats : (catalogBase.totalFirstStats || 0),
                totalALLStats: (
                    (itemToDrop.str !== undefined ? itemToDrop.str : (catalogBase.str || 0)) +
                    (itemToDrop.dex !== undefined ? itemToDrop.dex : (catalogBase.dex || 0)) +
                    (itemToDrop.int !== undefined ? itemToDrop.int : (catalogBase.int || 0)) +
                    (itemToDrop.luk !== undefined ? itemToDrop.luk : (catalogBase.luk || 0)) +
                    ((itemToDrop.maxHp !== undefined ? itemToDrop.maxHp : (catalogBase.maxHp || 0)) / 10) +
                    ((itemToDrop.maxMp !== undefined ? itemToDrop.maxMp : (catalogBase.maxMp || 0)) / 10) +
                    (itemToDrop.atk !== undefined ? itemToDrop.atk : (catalogBase.atk || 0)) +
                    (itemToDrop.matk !== undefined ? itemToDrop.matk : (catalogBase.matk || 0)) +
                    (itemToDrop.def !== undefined ? itemToDrop.def : (catalogBase.def || 0))
                ),
                instanceId: isEquipment ? targetDbId : null // 🌟 拾い直し用にIDを保持
            };

            // フィールドリストに追加と通知
            if (droppedItems[chId]) {
                droppedItems[chId].push(newItem);
                socket.emit('chat', {
                    id: 'SYSTEM_LOG',
                    name: '🗑️ 廃棄',
                    text: `[${new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })}] ${dropLogMsg}`
                });
                io.to(`channel_${chId}`).emit('item_spawned', newItem);
            }

            // ------------------------------------------------------------
            // 🌟 踏襲：サーバーメモリ(inventory配列)の更新
            // ------------------------------------------------------------
            if (actualDropCount < maxCount) {
                // 部分廃棄の場合
                if (itemToDrop.count !== undefined) {
                    itemToDrop.count -= actualDropCount;
                } else if (itemToDrop.amount !== undefined) {
                    itemToDrop.amount -= actualDropCount;
                } else {
                    player.inventory[index] = null;
                }
            } else {
                // 全数廃棄の場合
                player.inventory[index] = null;
            }

            // クライアントへ同期
            socket.emit('inventory_update', player.inventory);
            if (typeof sendState === 'function') sendState();
            
            // ログ出力（既存の形式を維持）
            if (typeof LOG !== 'undefined' && LOG.DB) {
                LOG.DB(`アイテムドロップ完了(DB同期済み): ${player.name} が ${itemName} x ${actualDropCount} を捨てました。`);
            } else {
                console.log(`[DROP_DONE] ${player.name} が ${itemName} x ${actualDropCount} を捨てました。`);
            }
        }
    } catch (e) {
        if (typeof debugChat === 'function') {
            debugChat(`❌ dropItemエラー: ${e.message}`, 'error');
        } else {
            console.error(`❌ dropItemエラー: ${e.message}`);
        }
    }
});

// ============================================================
// :::DROP_BOOK_CARD::: 🃏 モンスターカード廃棄・地面ドロップ処理（DB同期）
// ============================================================
socket.on('dropBookCard', async (data) => {
    try {
        const player = players[socket.id];
        if (!player || !player.dbId) return;

        const monsterKey = data && data.monsterKey ? String(data.monsterKey) : null;
        const rank = (data && data.rank !== undefined && data.rank !== null) ? Number(data.rank) : 1;
        const requestedAmount = (data && typeof data.amount === 'number') ? data.amount : 1;

        if (!monsterKey) return;

        const chId = player.channel || 1;

        // 1. monster_card_catalog からカードマスタ情報を取得
        let catalogRow = null;
        if (typeof cardCatalogByKey !== 'undefined' && cardCatalogByKey && cardCatalogByKey[monsterKey]) {
            catalogRow = cardCatalogByKey[monsterKey];
        } else if (typeof pool !== 'undefined' && pool) {
            const [catRows] = await pool.query(
                'SELECT item_id, monster_key, display_name, description, icon_url FROM monster_card_catalog WHERE monster_key = ? LIMIT 1',
                [monsterKey]
            );
            if (Array.isArray(catRows) && catRows.length > 0) {
                catalogRow = catRows[0];
            }
        }

        // 2. DBから現在の player_monster_cards 所持数を取得（サーバー権威）
        let dbCount = null;
        if (typeof pool !== 'undefined' && pool) {
            const [cardRows] = await pool.query(
                'SELECT id, count, unlocked FROM player_monster_cards WHERE user_id = ? AND monster_id = ? AND card_rank = ? LIMIT 1',
                [player.dbId, monsterKey, rank]
            );
            if (Array.isArray(cardRows) && cardRows.length > 0) {
                dbCount = Number(cardRows[0].count || 0);
            } else {
                dbCount = 0;
            }
        }

        // サーバーメモリ側の所持数も参照
        const cardCollection = player.cardCollection || player.monsterCards || null;
        const cardEntry = cardCollection && cardCollection[monsterKey] && cardCollection[monsterKey][rank];
        const memCount = cardEntry
            ? (typeof cardEntry.count === 'number' ? cardEntry.count : (cardEntry.unlocked ? 1 : 0))
            : null;

        const maxCount = (dbCount !== null) ? dbCount : (memCount !== null ? memCount : 0);
        if (maxCount <= 0) {
            return;
        }

        const actualDropCount = Math.min(Math.max(1, requestedAmount), maxCount);
        const nextCount = Math.max(0, maxCount - actualDropCount);

        // 3. player_monster_cards テーブルを更新
        if (typeof pool !== 'undefined' && pool) {
            if (nextCount <= 0) {
                // 履歴を残したい場合は DELETE ではなく UPDATE player_monster_cards SET count = 0, unlocked = 0 ... に変更してください
                await pool.query(
                    'DELETE FROM player_monster_cards WHERE user_id = ? AND monster_id = ? AND card_rank = ?',
                    [player.dbId, monsterKey, rank]
                );
            } else {
                await pool.query(
                    'UPDATE player_monster_cards SET count = count - ? WHERE user_id = ? AND monster_id = ? AND card_rank = ?',
                    [actualDropCount, player.dbId, monsterKey, rank]
                );
            }
        }

        // 4. サーバーメモリ上の所持数も更新
        if (cardCollection && cardCollection[monsterKey]) {
            if (nextCount <= 0) {
                delete cardCollection[monsterKey][rank];
            } else if (cardEntry) {
                cardEntry.count = nextCount;
                cardEntry.unlocked = true;
            }
        }

        const baseDisplayName = (catalogRow && catalogRow.display_name)
            || (data && data.displayName)
            || (cardEntry && cardEntry.displayName)
            || `${monsterKey}カード`;

        const cardLabel = rank ? `${baseDisplayName} (Rank ${rank})` : baseDisplayName;
        const dropLogMsg = actualDropCount >= 2
            ? `${cardLabel}を${actualDropCount}枚捨てました`
            : `${cardLabel}を捨てました`;

        const rawIconUrl = (catalogRow && catalogRow.icon_url) || `images/monsters/${monsterKey}.png`;
        const normalizedIconUrl = String(rawIconUrl).startsWith('/')
            ? String(rawIconUrl)
            : `/${String(rawIconUrl)}`;

        const catalogItemId = catalogRow && catalogRow.item_id ? Number(catalogRow.item_id) : null;

                // 5. フィールドにドロップするカードオブジェクト(newItem)作成（他のドロップアイテムと同じ放物線・初速に統一）
        const currentChannelItems = (typeof droppedItems !== 'undefined' && Array.isArray(droppedItems[chId]))
            ? droppedItems[chId]
            : [];
        const existingCount = currentChannelItems.length;
        const stepX = existingCount > 10 ? 7 : (existingCount > 5 ? 9 : 11);
        const centeredIndex = (existingCount % 5) - 2;
        const offsetX = centeredIndex * stepX;
        const ratio = centeredIndex / 2;
        const outwardVx = ratio * 2.0;
        const outwardVy = -4.2 - Math.abs(ratio) * 0.8;

        const playerWidth = player.w || 32;
        const playerHeight = player.h || 32;
        const originX = player.x + playerWidth / 2;
        const originY = player.y + playerHeight / 2;
        const fixedSpawnY = originY - 12;

        const newItem = {
            id: Math.floor(Math.random() * 1000000),
            item_id: catalogItemId ? String(catalogItemId) : null,
            itemId: catalogItemId ? String(catalogItemId) : null,
            type: 'monster_card',
            category: 'card',
            isCard: true,
            monsterKey,
            rank,
            cardRank: rank,
            name: monsterKey,
            displayName: cardLabel,
            display_name: cardLabel,
            description: (catalogRow && catalogRow.description) || null,
            iconUrl: normalizedIconUrl,
            icon_url: normalizedIconUrl,
            x: originX + offsetX,
            y: fixedSpawnY - Math.abs(centeredIndex) * 1.2,
            vx: outwardVx,
            vy: outwardVy,
            landed: false,
            phase: Math.random() * Math.PI * 2,
            ch: chId,
            count: actualDropCount,
            value: 10,
            isStatic: true,
            angle: 0,
            rotateSpeed: 0,
            isTradeable: true
        };

        if (typeof droppedItems !== 'undefined' && droppedItems[chId]) {
            droppedItems[chId].push(newItem);
            socket.emit('chat', {
                id: 'SYSTEM_LOG',
                name: '🗑️ 廃棄',
                text: `[${new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })}] ${dropLogMsg}`
            });
            io.to(`channel_${chId}`).emit('item_spawned', newItem);
        }

        if (cardCollection) {
            socket.emit('card_collection_update', cardCollection);
        }
        if (typeof sendState === 'function') sendState();

        if (typeof LOG !== 'undefined' && LOG.DB) {
            LOG.DB(`カードドロップ完了(DB同期済み): ${player.name} が ${cardLabel} x ${actualDropCount} を捨てました。`);
        } else {
            console.log(`[CARD_DROP_DONE] ${player.name} が ${cardLabel} x ${actualDropCount} を捨てました。`);
        }
    } catch (e) {
        if (typeof debugChat === 'function') {
            debugChat(`❌ dropBookCardエラー: ${e.message}`, 'error');
        } else {
            console.error(`❌ dropBookCardエラー: ${e.message}`);
        }
    }
});

        // ============================================================
// :::SWAP::: 🔄 11. アイテム入れ替え処理 (Slot Swap & DB Transaction)
// ============================================================
socket.on('swapItems', async (data) => {
    try {
        const player = players[socket.id];
        // 🌟 プレイヤーが存在しない、またはDBのIDが特定できない場合は中断
        // player.dbId または player.db_id のどちらかに有効な数値が入っていることを前提とします
        const userId = player.dbId || player.db_id;
        if (!player || !player.inventory || !userId) return;

        const from = parseInt(data.from);
        const to = parseInt(data.to);

        // 範囲チェック（0〜49枠）かつ、同じ場所への移動でないこと
        if (from >= 0 && from < 50 && to >= 0 && to < 50 && from !== to) {
            
            const itemFrom = player.inventory[from];
            const itemTo = player.inventory[to];

            // ------------------------------------------------------------
            // 🗄️ データベース同期処理
            // ------------------------------------------------------------
            const connection = await pool.getConnection();
            try {
                // 片方だけ成功してデータが重複するのを防ぐためトランザクションを開始
                await connection.beginTransaction();

                // 🌟 戦略: 個別ID(db_id)ではなく [user_id + slot_index] を条件にします。
                // これにより、メモリ上のIDが最新でなくても、DB上の「その場所」にあるデータを確実に操作できます。

                // 1. 移動元(from)を一旦スロット -1 へ退避（これで from 番が一時的に空く）
                // itemFromが存在する場合のみ実行
                if (itemFrom) {
                    await connection.query(
                        'UPDATE user_inventory SET slot_index = -1 WHERE user_id = ? AND slot_index = ?',
                        [userId, from]
                    );
                }

                // 2. 移動先(to)にアイテムがあった場合、それを from 番へ移動
                if (itemTo) {
                    await connection.query(
                        'UPDATE user_inventory SET slot_index = ? WHERE user_id = ? AND slot_index = ?',
                        [from, userId, to]
                    );
                }

                // 3. 一時退避させていたアイテム(-1番)を本来の目的地(to)へ移動
                if (itemFrom) {
                    await connection.query(
                        'UPDATE user_inventory SET slot_index = ? WHERE user_id = ? AND slot_index = -1',
                        [to, userId]
                    );
                }

                await connection.commit();
            } catch (dbErr) {
                // DB更新に失敗した場合はロールバックしてエラーを投げる
                await connection.rollback();
                throw dbErr;
            } finally {
                connection.release();
            }

            // ------------------------------------------------------------
            // 🌟 サーバーメモリ上の配列(inventory)を入れ替え
            // ------------------------------------------------------------
            const temp = player.inventory[from];
            player.inventory[from] = player.inventory[to];
            player.inventory[to] = temp;

            // アイテムオブジェクトが保持している slot_index プロパティも最新にする
            if (player.inventory[from]) player.inventory[from].slot_index = from;
            if (player.inventory[to]) player.inventory[to].slot_index = to;

            // ------------------------------------------------------------
            // 📢 クライアントへの通知 (既存の踏襲)
            // ------------------------------------------------------------
            socket.emit('inventory_update', player.inventory);
            
            if (typeof sendState === 'function') {
                sendState();
            }
            
            if (typeof debugChat === 'function') {
                debugChat(`🔄 [SWAP] ${from}番と${to}番を入れ替え (50スロット対応・DB保存完了)`);
            }
        }
    } catch (e) {
        // エラーハンドリング (既存の踏襲)
        if (typeof debugChat === 'function') {
            debugChat(`❌ swapItemsエラー: ${e.message}`, 'error');
        } else {
            console.error(`❌ swapItemsエラー: ${e.message}`);
        }
    }
});

// ============================================================
// :::BUY_ITEM::: 🛒 アイテム購入リクエスト処理（個数指定・スタック・装備生成）
// ============================================================
socket.on('buy_request', async (data) => {
    console.log("--- サーバーで購入リクエストを受信 ---");
    
    const p = players[socket.id];
    if (!p) {
        console.log("エラー: プレイヤーが見つかりません");
        return;
    }

    // 🌟 クライアントから送られてきた個数を取得（数値変換し、最低1を保証）
    const buyQty = Math.max(1, parseInt(data.quantity) || 1);

    console.log("購入者:", p.name, " ID変数の中身:", { dbId: p.dbId, socketId: socket.id }, "購入個数:", buyQty);

    try {
        const reqItemId = String(data.itemId);
        const targetDbId = p.dbId;

        if (!targetDbId) {
            console.error("エラー: dbId が特定できません。");
			// 2026-8-9停止
			//socket.emit('chat', { id: 'SYSTEM_LOG', name: '店主', text: `あんた、誰だい？（ID不明エラー）` });
            return;
        }

        // --- 1. カタログからアイテム情報を取得 ---
        let item = null;
        let detectedType = '';
        let isEquipment = false;

        const [consumeRows] = await pool.query('SELECT * FROM item_consume_catalog WHERE item_id = ?', [reqItemId]);
        const [etcRows] = await pool.query('SELECT * FROM item_etc_catalog WHERE item_id = ?', [reqItemId]);
        const [equipRows] = await pool.query('SELECT * FROM item_equip_catalog WHERE item_id = ?', [reqItemId]);

        if (consumeRows.length > 0) {
            item = consumeRows[0];
            detectedType = item.name;
        } else if (etcRows.length > 0) {
            item = etcRows[0];
            detectedType = item.name;
        } else if (equipRows.length > 0) {
            item = equipRows[0];
            detectedType = item.category;
            isEquipment = true;
        }

        if (!item) {
            console.log(`[SHOP] 商品ID ${reqItemId} はどのカタログにも存在しません`);
            return;
        }

        // --- 2. 所持金チェック ---
        // 🌟 単価 × 個数 で計算
        const totalPrice = item.price * buyQty;
        if (p.gold < totalPrice) {
            // 🌟 所持金不足時は購入音を鳴らさないようにクライアントへ失敗を通知
            socket.emit('shop_purchase_failed', { reason: 'not_enough_gold' });
            return;
        }

        // --- 3. インベントリへの追加ロジック ---
        let existingInvSlot = null;

        // 装備品以外はスタック（重ねがけ）可能かチェック
        if (!isEquipment) {
            const [rows] = await pool.query(
                'SELECT slot_index FROM user_inventory WHERE user_id = ? AND item_id = ? AND item_type = ? LIMIT 1',
                [targetDbId, reqItemId, detectedType]
            );
            if (rows.length > 0) {
                existingInvSlot = rows[0].slot_index;
            }
        }

        if (existingInvSlot !== null) {
            // 🌟 既存スロットに個数を加算
            await pool.query(`
                UPDATE user_inventory 
                SET quantity = quantity + ? 
                WHERE user_id = ? AND item_id = ? AND item_type = ? AND slot_index = ?
            `, [buyQty, targetDbId, reqItemId, detectedType, existingInvSlot]);

        } else {
            const [usedSlots] = await pool.query(
                'SELECT slot_index FROM user_inventory WHERE user_id = ? ORDER BY slot_index ASC',
                [targetDbId]
            );
            const usedIndexes = usedSlots.map(r => r.slot_index);
            let newSlotIndex = 0;
            while (usedIndexes.includes(newSlotIndex)) {
                newSlotIndex++;
            }

            // 🌟 上限を 10 から 50 に変更（バッグ対応）
            if (newSlotIndex >= 50) {
                // 🌟 バッグがいっぱい時も購入音を鳴らさないように失敗を通知
                socket.emit('shop_purchase_failed', { reason: 'inventory_full' });
                return;
            }

            if (isEquipment) {
                // 装備品の場合は、原則1個ずつ（buyQtyは無視して1個として処理）
                const statKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];
                let sumStats = 0;
                statKeys.forEach(key => {
                    let val = Number(item[key] || 0);
                    if (key === 'maxHp' || key === 'maxMp') val = Math.floor(val / 10);
                    sumStats += val;
                });

                const [eqResult] = await pool.query(`
                    INSERT INTO equipment_instances (
                        player_id, item_id, name, display_name, image_name, category,
                        lv, str, dex, \`int\`, luk, maxHp, maxMp, atk, matk, def,
                        moveSpeed, jumpPower, atkSpeed, star, maxStar,
                        totalUpgrade, successCount, failCount,
                        totalFirstStats, totalALLStats
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    targetDbId, reqItemId, item.name, item.display_name, item.image_name, item.category,
                    item.lv || 0, item.str || 0, item.dex || 0, item.int || 0, item.luk || 0,
                    item.maxHp || 0, item.maxMp || 0, item.atk || 0, item.matk || 0, item.def || 0,
                    item.moveSpeed || 0, item.jumpPower || 0, item.atkSpeed || 1, 
                    item.star || 0, item.maxStar || 0, 
                    item.totalUpgrade || 7, 0, 0,
                    sumStats, sumStats
                ]);

                await pool.query(`
                    INSERT INTO user_inventory (user_id, item_type, slot_index, item_id, quantity, is_equipped, equipment_id) 
                    VALUES (?, ?, ?, ?, 1, 0, ?)
                `, [targetDbId, detectedType, newSlotIndex, reqItemId, eqResult.insertId]);
            } else {
                // 🌟 新規枠に指定個数で挿入
                await pool.query(`
                    INSERT INTO user_inventory (user_id, item_type, slot_index, item_id, quantity, is_equipped) 
                    VALUES (?, ?, ?, ?, ?, 0)
                `, [targetDbId, detectedType, newSlotIndex, reqItemId, buyQty]);
            }
        }

        // --- 4. 成功後の処理 ---
        // 🌟 合計金額をマイナス
        p.gold -= totalPrice; 
        await pool.query('UPDATE player_stats SET gold = ? WHERE user_id = ?', [p.gold, targetDbId]);
		// 2026-8-9停止
		/*
        socket.emit('chat', {
            id: 'SYSTEM_LOG',
            name: '店主',
            text: `${item.display_name}を ${buyQty}個 バッグに入れたよ！大切に使いな。`
        });
		*/
		
        // --- 5. インベントリ画面のリアルタイム更新 ---
        // 🌟 独自の長いクエリを書く代わりに、共通関数 loadUserInventory を使う！
        const fixedInventoryArray = await loadUserInventory(targetDbId);
        
        const fixedInventory = Array(50).fill(null);
        fixedInventoryArray.forEach((item) => {
            // 🌟 読み込み範囲を 0〜9 から 0〜49（全50枠）に拡張
            if (item.slot_index >= 0 && item.slot_index < 50) {
                fixedInventory[item.slot_index] = item;
            }
        });

        p.inventory = fixedInventory;
        
        socket.emit('player_update', p); 
        socket.emit('inventory_update', p.inventory);
        
        // ショップ陳列データの再取得
        const allShopItems = await getShopInventory(pool);

        socket.emit('update_shop', { 
            inventory: allShopItems, 
            myItems: p.inventory,    
            gold: p.gold            
        });
		
		// 🌟 【追加】クライアントに「購入が成功したこと」を伝えるシグナルを送る
		socket.emit('shop_purchase_success');

        console.log(`[SUCCESS] ${p.name} の購入処理完了 (${buyQty}個)。`);
            
    } catch (err) {
        console.error("購入エラー詳細:", err);
    }
});

// ============================================================
// :::SELL_ITEM::: 💰 アイテム売却リクエスト処理（個数指定・DB同期）
// ============================================================
socket.on('sell_request', async (data) => {
    console.log("--- サーバーで売却リクエストを受信 ---");
    
    const p = players[socket.id];
    if (!p) return;

    try {
        const reqId = String(data.itemId); 
        const slotIndex = Number(data.slotIndex);
        const sellQty = Math.max(1, parseInt(data.quantity) || 1);
        const targetDbId = p.dbId;

        // --- 1. インベントリから該当アイテムが存在するか確認 ---
        const [invRows] = await pool.query(
            `SELECT * FROM user_inventory 
             WHERE user_id = ? AND slot_index = ? 
             AND (item_id = ? OR equipment_id = ?)`,
            [targetDbId, slotIndex, reqId, reqId]
        );

        if (invRows.length === 0) {
            console.log("売却エラー: 指定されたスロットに一致するアイテムがありません。");
            return;
        }

        const invItem = invRows[0];
        const actualItemId = invItem.item_id;

        // 🌟 所持数チェック
        if (invItem.quantity < sellQty) {
            console.log("売却エラー: 所持数以上の指定。");
            return;
        }

        // --- 2. カタログから売却価格と表示名を取得 ---
        let catalogItem = null;
        const [consume] = await pool.query('SELECT price, display_name FROM item_consume_catalog WHERE item_id = ?', [actualItemId]);
        const [etc] = await pool.query('SELECT price, display_name FROM item_etc_catalog WHERE item_id = ?', [actualItemId]);
        const [equip] = await pool.query('SELECT price, display_name FROM item_equip_catalog WHERE item_id = ?', [actualItemId]);

        catalogItem = consume[0] || etc[0] || equip[0];
        
        if (!catalogItem) {
            console.log("売却エラー: カタログ未存在 ID:", actualItemId);
            return;
        }

        // 🌟 単価の決定
        let unitPrice = Math.floor(catalogItem.price * 0.5);
        if (actualItemId === '301') unitPrice = 500;  // gold
        if (actualItemId === '302') unitPrice = 2500; // treasure

        // 🌟 合計売却額の計算
        const totalEarned = unitPrice * sellQty;

        // --- 3. DB更新（数量減らす or 削除） ---
        if (invItem.quantity > sellQty) {
            await pool.query(
                'UPDATE user_inventory SET quantity = quantity - ? WHERE id = ?',
                [sellQty, invItem.id]
            );
        } else {
            await pool.query('DELETE FROM user_inventory WHERE id = ?', [invItem.id]);
            
            if (invItem.equipment_id) {
                await pool.query('DELETE FROM equipment_instances WHERE id = ?', [invItem.equipment_id]);
            }
        }

        // --- 4. 所持金の更新 ---
        p.gold += totalEarned;
        await pool.query('UPDATE player_stats SET gold = ? WHERE user_id = ?', [p.gold, targetDbId]);
		// 2026-8-9停止
		/*
        socket.emit('chat', {
            id: 'SYSTEM_LOG',
            name: '店主',
            text: `${catalogItem.display_name}を${sellQty}個売って、${totalEarned}コイン受け取ったよ。`
        });
		*/
		
        // --- 5. 画面更新用データの再送信 ---
        // 🌟 ここも同様に共通関数 loadUserInventory を使う！
        const fixedInventoryArray = await loadUserInventory(targetDbId);
        
        const fixedInventory = Array(50).fill(null);
        fixedInventoryArray.forEach((item) => {
            // 🌟 50スロット（0〜49）すべてを正しく反映するように修正
            if (item.slot_index >= 0 && item.slot_index < 50) {
                fixedInventory[item.slot_index] = item;
            }
        });

        p.inventory = fixedInventory;
        socket.emit('player_update', p); 
        socket.emit('inventory_update', p.inventory);

        const allShopItems = await getShopInventory(pool);
        socket.emit('update_shop', { 
            inventory: allShopItems, 
            myItems: p.inventory, 
            gold: p.gold 
        });

        console.log(`[SELL SUCCESS] ${p.name} が ${catalogItem.display_name} を ${sellQty}個 売却。`);

    } catch (err) {
        console.error("売却エラー詳細:", err);
    }
});

// ============================================================
// 🏪 [SECTION 6: INTERACTION] 露店開設リクエスト
// 役割: クライアントからの開店要請を受け、状態を全ユーザーに同期する
// ============================================================

// ============================================================
// :::OPEN_VENDING::: 🛒 サーバー側露店開設イベント (monsterType・チャンネル・isEditing完全対応版)
// ============================================================
socket.on('open_vending', async (data) => {
    const p = players[socket.id];
    
    // 🌟 【デバッグ1】イベント受信時：プレイヤー情報が存在するか確認
    console.log(`\n=================== [SHOP DEBUG SERVER: START] ===================`);
    console.log(`1. open_vending 受信 | socket.id: ${socket.id}`);
    console.log(`    p (プレイヤーデータ) 存在: ${!!p}`);
    if (p) {
        console.log(`    p.name: "${p.name}" | p.dbId: ${p.dbId} | p.vending_title: "${p.vending_title}"`);
    } else {
        console.error(`❌ エラー: players[${socket.id}] が見つかりません！`);
        return;
    }

    // 🌟 【超重要・追加】クライアントから送られてきたチャンネル情報があれば、サーバー側のp.channelを確実に更新する！
    if (data.channel !== undefined) {
        p.channel = Number(data.channel);
        console.log(`    📌 プレイヤーのチャンネルをクライアント要求に合わせて更新: CH.${p.channel}`);
    }

    // 🌟 店名を確定させてサーバー側の変数に保存
    const inputTitle = data.title || data.vending_title || p.vending_title || "No Name Shop";
    p.vending_title = inputTitle;

    // 🌟 クライアントから送られたモード（有人/無人）を保存（デフォルトは monster）
    const vendingMode = data.mode || data.vending_mode || 'monster';
    p.vending_mode = vendingMode;
    p.mode = vendingMode;

    // 👾 【追加】クライアントから送られたモンスターIDを取得・正規化（未指定なら "Monster5"）
    const rawMonsterType = data.monsterType || p.monsterType || "Monster5";
    let strType = String(rawMonsterType).trim();
    if (/^\d+$/.test(strType)) {
        strType = "Monster" + strType;
    }
    const finalMonsterType = strType;
    p.monsterType = finalMonsterType;

    // 🌟 【チャンネル個別例外対応】オーナー名またはタイトルが "SSDD" の場合は強制的にチャンネル3にする
    const ownerNameCheck = String(p.name || "").trim();
    const shopTitleCheck = String(p.vending_title || "");
    let assignedChannel = Number(p.channel || 1);
    
    p.channel = assignedChannel; // プレイヤー自身のチャンネルも確実に同期

    // --- 🌟 座標の固定処理（クライアントから送られた中心座標を最優先で採用） ---
    let shopX = (typeof data.x === 'number' && !isNaN(data.x)) ? data.x : p.x;
    let shopY = (typeof data.y === 'number' && !isNaN(data.y)) ? data.y : p.y;

    const ownerUniqueId = p.dbId ? String(p.dbId) : null;
    let existingVenderKey = null;

    // 💰 【重要】既存の unclaimed_gold をあらかじめデータベースやメモリから死守して引き継ぐ
    let currentUnclaimedGold = 0;
    if (p.dbId && typeof pool !== 'undefined') {
        try {
            const [existingShop] = await pool.query(`SELECT unclaimed_gold FROM vending_shops WHERE user_id = ?`, [p.dbId]);
            if (existingShop && existingShop.length > 0) {
                currentUnclaimedGold = existingShop[0].unclaimed_gold || 0;
            }
        } catch (e) {
            console.error("❌ 既存unclaimed_goldの取得に失敗:", e.message);
        }
    }
    // メモリ上にすでにあればそちらも優先
    if (active_venders[socket.id] && active_venders[socket.id].unclaimed_gold !== undefined) {
        currentUnclaimedGold = active_venders[socket.id].unclaimed_gold;
    }
    p.unclaimed_gold = currentUnclaimedGold;

    if (ownerUniqueId) {
        for (const key in active_venders) {
            const v = active_venders[key];
            const vDbId = v.dbId ? String(v.dbId) : null;
            if ((vDbId === ownerUniqueId || String(v.owner_id) === ownerUniqueId) && (v.mode === 'monster' || v.vending_mode === 'monster')) {
                existingVenderKey = key;
                break;
            }
        }
    }

    if (vendingMode === 'monster' && existingVenderKey) {
        shopX = active_venders[existingVenderKey].x;
        shopY = active_venders[existingVenderKey].y;
        console.log(`2. 既存無人店舗の座標を保持: (X=${shopX}, Y=${shopY})`);
        if (existingVenderKey !== socket.id) {
            delete active_venders[existingVenderKey];
        }
    } else {
        const COLLISION_DISTANCE = 160;

        for (const key in active_venders) {
            const otherShop = active_venders[key];

            if (key === socket.id) continue;
            if (String(otherShop.channel) !== String(p.channel)) continue;
            if (otherShop.map_id !== undefined && p.map_id !== undefined && String(otherShop.map_id) !== String(p.map_id)) continue;

            const otherX = typeof otherShop.x === 'number' ? otherShop.x : shopX;
            const otherY = typeof otherShop.y === 'number' ? otherShop.y : shopY;

            const dx = otherX - shopX;
            const dy = otherY - shopY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < COLLISION_DISTANCE) {
                socket.emit('vending_error', {
                    message: `近くに他の露店 (${otherShop.name}) があるため、ここには出店できません！`
                });
                console.log(`=================== [SHOP DEBUG SERVER: END] ===================\n`);
                return;
            }
        }
        console.log(`2. 新規無人店舗の登録: (初期位置 X=${shopX}, Y=${shopY})`);
    }

    // --- 準備中（アイテム0）なら状態更新も通知もしない ---
    if (!data.items || data.items.length === 0) {
        p.is_vending = false; 
        p.vending_items = []; 

        active_venders[socket.id] = {
            dbId: p.dbId,
            owner_id: p.dbId || socket.id,
            name: p.name,
            vending_title: p.vending_title,        
            mode: vendingMode,        
            vending_mode: vendingMode,
            monsterType: finalMonsterType,
            channel: p.channel,
            map_id: p.map_id, 
            x: shopX, 
            y: shopY,
            items: [],
            unclaimed_gold: currentUnclaimedGold,
            isEditing: false // 👈 準備中なので false
        };

        console.log(`3. 準備中のため同期通知スキップ`);
        console.log(`=================== [SHOP DEBUG SERVER: END] ===================\n`);
        return; 
    }

    const formattedVendingItems = data.items.map(vItem => {
        const invItem = p.inventory[vItem.originalIndex];
        if (invItem) {
            return {
                ...invItem,      
                count: vItem.count, 
                price: vItem.price, 
                originalIndex: vItem.originalIndex 
            };
        }
        return null;
    }).filter(i => i !== null);

    p.is_vending = true;
    p.vending_items = formattedVendingItems;

    // 🌟 既存のメモリ上に設定されていた isEditing があれば維持、なければ false
    const existingIsEditing = active_venders[socket.id] ? !!active_venders[socket.id].isEditing : false;

    active_venders[socket.id] = {
        dbId: p.dbId,
        owner_id: p.dbId || socket.id,
        name: p.name,
        vending_title: p.vending_title,
        mode: vendingMode,        
        vending_mode: vendingMode,
        monsterType: finalMonsterType, 
        channel: p.channel,          
        map_id: p.map_id, 
        x: shopX, 
        y: shopY,
        items: formattedVendingItems,
        unclaimed_gold: currentUnclaimedGold,
        isEditing: existingIsEditing // 👈 【追加】メモリ上でも編集状態を確実に保持
    };

    console.log(`3. active_venders[${socket.id}] に登録した内容:`, active_venders[socket.id]);

    // 🌟 【データベース永続化】isEditing も含めて保存する！
    if (p.dbId && typeof pool !== 'undefined') {
        try {
            await pool.query(
                `REPLACE INTO vending_shops (user_id, owner_name, title, mode, items, unclaimed_gold, monster_type, x, y, channel, isEditing) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    p.dbId,
                    p.name,
                    p.vending_title,
                    vendingMode,
                    JSON.stringify(formattedVendingItems),
                    currentUnclaimedGold,
                    finalMonsterType, 
                    shopX,
                    shopY,
                    p.channel,
                    existingIsEditing ? 1 : 0 // 👈 【追加】DBの isEditing カラムへ保存
                ]
            );
            console.log(`💾 [DB永続化成功] ユーザー (${p.name}, DB ID:${p.dbId}) の露店データを保存しました（店番: ${finalMonsterType}, チャンネル: ${p.channel}, 編集中: ${existingIsEditing}）`);
        } catch (dbSaveErr) {
            console.error(`❌ [DB永続化エラー] 露店データの保存に失敗しました:`, dbSaveErr.message);
        }
    }

    // 3. 全員（同じチャンネルの人）に送信するペイロードオブジェクトを作成
    const emitPayload = {
        id: p.dbId || socket.id,
        dbId: p.dbId,
        name: p.name, 
        owner_name: p.name,
        vending_title: p.vending_title,
        title: p.vending_title,
        mode: vendingMode,        
        vending_mode: vendingMode,
        monsterType: finalMonsterType, 
        items: formattedVendingItems, 
        x: shopX, 
        y: shopY,
        unclaimed_gold: currentUnclaimedGold,
        channel: p.channel,          
        channelId: p.channel,
        ch: p.channel,
        
        // 🌟 【超重要】ここでサーバーの真実の編集状態を確実にクライアントへ送り届ける！
        isEditing: existingIsEditing
    };

    console.log(`4. vending_opened で送信(emit)するデータ:`, emitPayload);
    console.log(`=================== [SHOP DEBUG SERVER: END] ===================\n`);

    io.to(`channel_${p.channel}`).emit('vending_opened', emitPayload);
});

// ============================================================
// :::REQUEST_MY_VENDING_INFO::: 🛒 クライアントからの最新ショップデータ要求に応答
// ============================================================
socket.on('request_my_vending_info', async (callback) => {
    const p = players[socket.id];
    if (!p || !p.dbId) {
        if (typeof callback === 'function') callback({ success: false });
        return;
    }

    try {
        // データベースから最新の unclaimed_gold や items を直接引く
        const [rows] = await pool.query(`SELECT * FROM vending_shops WHERE user_id = ?`, [p.dbId]);
        if (rows && rows.length > 0) {
            const shop = rows[0];
            let parsedItems = [];
            try {
                parsedItems = typeof shop.items === 'string' ? JSON.parse(shop.items) : (shop.items || []);
            } catch (e) {
                parsedItems = [];
            }

            // 🌟 チャンネルの判定ロジック（SSDDなら強制3、それ以外はDBの値）
            const ownerName = String(shop.owner_name || "").trim();
            const shopTitle = String(shop.title || "");
            let assignedChannel = Number(shop.channel || 1);
            //if (ownerName.toLowerCase() === "ssdd" || shopTitle.includes("SSDD")) {
            //    assignedChannel = 3;
            //}

            const shopData = {
                id: shop.user_id,
                dbId: shop.user_id,
                owner_id: shop.user_id,
                name: shop.owner_name,
                title: shop.title,
                vending_title: shop.title,
                mode: shop.mode,
                items: parsedItems,
                unclaimed_gold: Number(shop.unclaimed_gold || 0), // 🌟 データベースの真実の値をそのまま返す
                x: shop.x,
                y: shop.y,
                channel: assignedChannel,   // 🌟 【追加】正しいチャンネル情報を返す
                channelId: assignedChannel, // 念のため
                ch: assignedChannel
            };

            // 📣 【ステップ2追加】管理者本人が露店管理メニュー（陳列・確認）に入ったことを通知
            const kickPayload = {
                ownerId: String(shop.user_id ?? p.dbId),
                owner_id: String(shop.user_id ?? p.dbId),
                shopId: shop.user_id ?? p.dbId,
                channel: assignedChannel,
                message: `${shop.owner_name || "管理者"}が陳列のため入室したため、無人露店から退室しました。`,
                timestamp: new Date().toISOString()
            };

            console.log("📣 [SERVER][VENDING_KICK] 管理者入室を通知します:", {
                ownerId: kickPayload.ownerId,
                ownerName: shop.owner_name,
                channel: assignedChannel,
                socketId: socket.id
            });

            // 同じチャンネル（またはルーム）に配信したい場合は io.to(...) へ調整可能
            if (typeof io !== 'undefined' && io) {
                io.emit('vending_owner_entered', kickPayload);
            } else {
                socket.broadcast.emit('vending_owner_entered', kickPayload);
            }

            if (typeof callback === 'function') {
                callback({ success: true, shopData: shopData });
            }
        } else {
            if (typeof callback === 'function') callback({ success: false });
        }
    } catch (err) {
        console.error("❌ [RequestMyVendingInfo Error]:", err.message);
        if (typeof callback === 'function') callback({ success: false });
    }
});

socket.on('request_vending_data', async (data) => {
    const ownerId = String(data.ownerId); // 文字列に統一して比較
    
    console.log(`\n========== 🔍 [VENDING_DEBUG] 📦 商品データ要求を受信: ownerId = ${ownerId} ==========`);

    // 1. onlineOwner のチェック
    let onlineOwner = players[ownerId];
    if (!onlineOwner) {
        // もし ownerId がソケットIDではなくキャラID等の場合も考慮して players から探す
        for (let sId in players) {
            const p = players[sId];
            if (sId === ownerId || String(p.dbId) === ownerId || String(p.id) === ownerId) {
                onlineOwner = p;
                break;
            }
        }
    }

    // 2. offlineShop (active_venders) のチェック（キーや内部の dbId, owner_id を総当たりで探す）
    let offlineShop = null;
    if (typeof active_venders !== 'undefined') {
        for (let key in active_venders) {
            const shop = active_venders[key];
            if (key === ownerId || String(shop.dbId) === ownerId || String(shop.owner_id) === ownerId) {
                offlineShop = shop;
                break;
            }
        }
    }

    console.log(`[DEBUG] onlineOwner 発見?:`, !!onlineOwner);
    console.log(`[DEBUG] offlineShop 発見?:`, !!offlineShop);

    if ((onlineOwner && onlineOwner.is_vending) || offlineShop) {
        console.log(`[Vending] ${ownerId} の商品リストをカタログ情報を紐付けて返信します`);

        const rawItemsList = onlineOwner ? (onlineOwner.vending_items || []) : (offlineShop.items || []);
        console.log(`[DEBUG] 処理対象の生アイテムリスト数:`, rawItemsList.length);

        const itemsWithDetails = await Promise.all(rawItemsList.map(async (vItem, idx) => {
            if (!vItem) return null;

            const rawId = vItem.id || vItem.item_id || vItem.data?.item_id;
            const resolvedId = (rawId !== undefined && rawId !== null) ? Number(rawId) : 0;

            let dbMaster = null;
            let tableName = "";

            if (resolvedId > 0) {
                if (resolvedId >= 100 && resolvedId < 200) {
                    tableName = "item_equip_catalog";
                } else if (resolvedId >= 200 && resolvedId < 300) {
                    tableName = "item_consume_catalog";
                } else if (resolvedId >= 300 && resolvedId < 400) {
                    tableName = "item_etc_catalog";
                }

                if (tableName) {
                    try {
                        const [rows] = await pool.query(`SELECT * FROM ${tableName} WHERE item_id = ?`, [resolvedId]);
                        if (rows && rows.length > 0) {
                            dbMaster = rows[0];
                        }
                    } catch (dbErr) {
                        console.error(`[DEBUG] SQLエラー:`, dbErr.message);
                    }
                }
            }

            const resItem = {
                ...vItem,
                data: {
                    item_id: resolvedId,
                    display_name: dbMaster?.display_name || dbMaster?.name || vItem.display_name || vItem.name || vItem.data?.display_name || `不明(ID:${resolvedId})`,
                    image_name: dbMaster?.image_name || vItem.image_name || vItem.imageName || vItem.data?.image_name || "default",
                    type: dbMaster?.type || vItem.type || vItem.data?.type || 'item',
                    totalALLStats: vItem.totalALLStats ?? vItem.data?.totalALLStats,
                    totalFirstStats: vItem.totalFirstStats ?? vItem.data?.totalFirstStats
                }
            };

            return resItem;
        }));

        const finalItems = itemsWithDetails.filter(i => i !== null);
        // 🌟 オーナーの名前（店主名）を取得する（onlineOwner から、または offlineShop から）
        const ownerName = (onlineOwner && onlineOwner.name) 
                       || (offlineShop && (offlineShop.owner_name || offlineShop.name)) 
                       || "名無し";

        console.log(`[Vending] 送信準備完了: ${finalItems.length}件のアイテム (店主: ${ownerName})`);

        socket.emit('vending_data_res', {
            ownerId: data.ownerId,
            owner_name: ownerName,  // 🌟 ここを追加！
            name: ownerName,        // 🌟 念のため両方のキーで持たせておくと安心
            items: finalItems 
        });
    } else {
        console.warn(`❌ [Vending] 店主 ${ownerId} が見つからないか、閉店しています`);
        socket.emit('vending_data_res', { ownerId: data.ownerId, items: [] });
    }
});

// 【サーバー側処理イメージ】
socket.on('vendingChatMessage', (data) => {
    const senderName = socket.characterName || "ゲスト"; // 送信者の名前
    const roomId = `vending_shop_${data.ownerId}`;

    // 露店ルーム内の全員にメッセージを配信
    io.to(roomId).emit('syncVendingChatMessage', {
        senderName: senderName,
        text: data.text
    });
});

// ============================================================
// :::VENDING_EDITING_STATUS_CHANGE::: 🛒 露店の編集状態（赤丸/通常）をDB保存・周囲に通知する
// ============================================================
socket.on('vending_editing_status_change', async (data) => {
    const { shopId, isEditing } = data;
    const newIsEditing = !!isEditing;
    const dbValue = newIsEditing ? 1 : 0; // データベース保存用の 1 または 0

    // 🌟 1. サーバー側の真実のデータ置き場（active_venders）の該当ショップを確実に更新する！
    let found = false;
    let targetShop = null;

    if (typeof active_venders !== 'undefined') {
        for (let key in active_venders) {
            let shop = active_venders[key];
            const currentShopId = String(shop.dbId || shop.owner_id || shop.id || '');
            if (currentShopId === String(shopId)) {
                shop.isEditing = newIsEditing; // 👈 メモリ上の保存
                targetShop = shop;
                found = true;
                console.log(`📝 [SERVER EDIT] ショップ (ID:${shopId}, 名前:${shop.name}) の isEditing を ${newIsEditing} に更新しました。`);
                break;
            }
        }
    }

    if (!found) {
        console.warn(`❌ [SERVER WARNING] 編集状態を変更しようとしたショップ (ID:${shopId}) が active_venders 内に見つかりませんでした。`);
        return;
    }

    // 🌟 2. 【超重要】データベース（vending_shops テーブル）の isEditing カラムを確実に更新する！
    if (shopId && typeof pool !== 'undefined') {
        try {
            await pool.query(
                `UPDATE vending_shops SET isEditing = ? WHERE user_id = ?`,
                [dbValue, shopId]
            );
            console.log(`💾 [DB UPDATE] データベース上の shopId:${shopId} の isEditing を ${dbValue} に更新しました。`);
        } catch (dbErr) {
            console.error(`❌ [DB UPDATE ERROR] 編集状態のDB保存に失敗しました:`, dbErr.message);
        }
    }

    // 🌟 3. 全プレイヤーの画面に向けて「このショップの編集状態が変わったよ！」と一斉配信する
    // ※チャンネルが分かれている場合は io.to(`channel_${targetShop.channel}`).emit のほうが安全ですが、
    //   既存の io.emit のままでも動作します。必要に応じてチャンネル絞り込みに変更可能です。
    const targetChannel = targetShop.channel || 1;
    io.to(`channel_${targetChannel}`).emit('vending_editing_status_update', {
        shopId: shopId,
        isEditing: newIsEditing
    });
});

// ============================================================
// :::VENDING_BUY::: 🛒 露店でのアイテム購入・在庫連動・自動閉店（数量指定対応・完全版）
// ============================================================
socket.on('vending_buy_req', async (data) => {
    // 1. 受信直後のログ
    console.log("\n%c========== 🔍 [VENDING_DEBUG] 🚀 購入リクエスト開始 ==========", "color: #3498db; font-weight: bold;");
    console.log("├─ [1.受信データ]:", JSON.stringify(data));
    
    const ownerId = data.ownerId;
    const dbIdRaw = data.dbId; 
    const buyerId = socket.id;

    if (ownerId === buyerId) {
        console.warn("└─ [中止] 自分の店の商品は購入できません。");
        return;
    }

    const buyer = players[buyerId];
    // 🌟 修正：オンラインの players にいなければ、active_venders から店主データを安全に取得する
    let seller = players[ownerId];
    if (!seller && typeof active_venders !== 'undefined') {
        for (let key in active_venders) {
            const shop = active_venders[key];
            if (key === String(ownerId) || String(shop.dbId) === String(ownerId) || String(shop.owner_id) === String(ownerId) || String(shop.id) === String(ownerId)) {
                seller = shop;
                break;
            }
        }
    }

    if (!buyer || !seller) {
        console.error("└─ [エラー] プレイヤーデータが見つかりません. buyer:", !!buyer, "seller:", !!seller);
        socket.emit('system_message', { text: "通信エラーが発生しました。" });
        return;
    }

    // 🌟 【超重要】vending_items または items のどちらに入っていても確実に取得できるように正規化する！
    if (!seller.vending_items && seller.items) {
        seller.vending_items = seller.items;
    } else if (!seller.items && seller.vending_items) {
        seller.items = seller.vending_items;
    }

    // 🌟 データベース接続を先に取得
    const connection = await pool.getConnection(); 
    try {
        await connection.beginTransaction();

        // 🌟 IDの参照と数値化
        let buyerDbId = Number(buyer.db_id || buyer.user_id || buyer.player_id || buyer.id);
        let sellerDbId = Number(seller.db_id || seller.user_id || seller.player_id || seller.id || seller.owner_id);

        if (isNaN(buyerDbId) || buyerDbId === 0) {
            const [rows] = await connection.query("SELECT id FROM users WHERE username = ?", [buyer.name]);
            if (rows.length > 0) buyerDbId = rows[0].id;
        }
        if (isNaN(sellerDbId) || sellerDbId === 0) {
            const [rows] = await connection.query("SELECT id FROM users WHERE username = ?", [seller.name || seller.owner_name]);
            if (rows.length > 0) sellerDbId = rows[0].id;
        }

        console.log(`├─ [2.ID検証完了]: BuyerDBID=${buyerDbId}, SellerDBID=${sellerDbId}`);

        if (!buyerDbId || !sellerDbId) throw new Error(`数値ID特定不可`);

        // 🌟 【調査用】保持されている vending_items の中身を丸ごとログに出力して確認
        console.log("├─ [DEBUG] 保持されている vending_items 一覧:", JSON.stringify(seller.vending_items));

        // 🌟 修正：多様なIDの持ち方に対応して柔軟にメモリ照合する
        const itemInVending = seller.vending_items?.find(i => {
            if (!i) return false;
            const targetId = String(dbIdRaw);
            return (
                String(i.db_id) === targetId ||
                String(i.id) === targetId ||
                String(i.item_id) === targetId ||
                String(i.data?.item_id) === targetId ||
                String(i.originalIndex) === targetId ||
                String(i.dbId) === targetId
            );
        });
        console.log("├─ [3.露店メモリ照合]:", itemInVending ? "✅ 発見" : "❌ 未発見", itemInVending);

        if (!itemInVending) throw new Error("VENDING_DATA_MISMATCH");

        // 🌟 DB上の本物のIDを「スロット番号」から再特定
        const originalSlot = itemInVending.originalIndex ?? itemInVending.slot_index ?? 0;
        const [invRows] = await connection.query(
            "SELECT * FROM user_inventory WHERE user_id = ? AND slot_index = ? LIMIT 1",
            [sellerDbId, originalSlot]
        );

        if (invRows.length === 0) throw new Error("ITEM_NOT_FOUND_IN_DB_BY_SLOT");

        const itemData = invRows[0];
        const realDbId = itemData.id; 
        const equipmentId = itemData.equipment_id || null;
        const numericItemId = Number(itemData.item_id);
        const itemType = (itemData.item_type || "item").toLowerCase();

        // 🌟🌟🌟 【修正・数量と価格の算出】クライアントから送られた数量（data.quantity）を反映 🌟🌟🌟
        const requestedQty = Number(data.quantity) || 1;
        const maxAvailableQty = Number(itemInVending.count || itemInVending.quantity || itemData.quantity || 1);
        
        // 希望数と実際の在庫数の小さい方を今回の購入数量とする（不正防止）
        const buyQty = Math.max(1, Math.min(requestedQty, maxAvailableQty));
        const pricePerOne = Number(itemInVending.price); 
        const totalPrice = pricePerOne * buyQty;        

        console.log(`├─ [数量計算]: ユーザー希望=${requestedQty}, 在庫上限=${maxAvailableQty} -> 決定購入数=${buyQty}, 単価=${pricePerOne}, 総額=${totalPrice}`);

        // 🌟🌟🌟 【新規追加】所持金が足りているかの厳密なチェック 🌟🌟🌟
        const currentBuyerGold = buyer.gold !== undefined ? Number(buyer.gold) : (Number(buyer.money) || 0);
        console.log(`├─ [4.所持金チェック]: 所持金=${currentBuyerGold}, 必要金額=${totalPrice}`);

        if (currentBuyerGold < totalPrice) {
            throw new Error("NOT_ENOUGH_GOLD");
        }

        // 判定：装備品かどうか
        const isEquipment = itemType.includes('shield') || itemType.includes('sword');
        let finalSlotIndex = -1;
        let isNewSlot = true;
        let mergedDbId = null;

        // スタック合流判定
        if (!isEquipment) {
            const [existingItems] = await connection.query(
                "SELECT id, slot_index FROM user_inventory WHERE user_id = ? AND item_id = ? AND is_equipped = 0 LIMIT 1",
                [buyerDbId, numericItemId]
            );
            if (existingItems.length > 0) {
                finalSlotIndex = existingItems[0].slot_index;
                mergedDbId = existingItems[0].id;
                isNewSlot = false;
            }
        }

        // 新規スロット決定
        if (isNewSlot) {
            const [slots] = await connection.query("SELECT slot_index FROM user_inventory WHERE user_id = ? ORDER BY slot_index ASC", [buyerDbId]);
            const usedSlots = slots.map(s => Number(s.slot_index));
            let nextSlot = 0; 
            while (usedSlots.includes(nextSlot)) { 
                nextSlot++; 
            }
            
            const MAX_SLOTS = 50; 
            if (nextSlot >= MAX_SLOTS) {
                throw new Error("INVENTORY_FULL");
            }
            
            finalSlotIndex = nextSlot;
        }

        // 🌟 A & B. ゴールド更新（購入者は手持ちからマイナス）
        await connection.query("UPDATE player_stats SET gold = gold - ? WHERE user_id = ?", [totalPrice, buyerDbId]);
        
        // 🛒 【ここに追加！】店主の未受取売上金（unclaimed_gold）に総額を加算する！
        await connection.query(
            "UPDATE vending_shops SET unclaimed_gold = unclaimed_gold + ? WHERE user_id = ? OR id = ?",
            [totalPrice, sellerDbId, sellerDbId]
        );

        // 🌟 C. アイテム移動
        await connection.query("UPDATE user_inventory SET quantity = quantity - ? WHERE id = ?", [buyQty, realDbId]);
        await connection.query("DELETE FROM user_inventory WHERE id = ? AND quantity <= 0", [realDbId]);

        if (isNewSlot) {
            const [resIns] = await connection.query(
                `INSERT INTO user_inventory (user_id, item_type, quantity, slot_index, item_id, is_equipped, equipment_id) VALUES (?, ?, ?, ?, ?, 0, ?)`,
                [buyerDbId, itemData.item_type, buyQty, finalSlotIndex, numericItemId, equipmentId]
            );
            mergedDbId = resIns.insertId;
        } else {
            await connection.query("UPDATE user_inventory SET quantity = quantity + ? WHERE id = ?", [buyQty, mergedDbId]);
        }

        await connection.commit();

        // --- ✅ 🧠 メモリ上のデータ「完全同期」 ---
        if (buyer.gold !== undefined) buyer.gold -= totalPrice;
        else if (buyer.money !== undefined) buyer.money -= totalPrice;

        // 🛒 店主側のメモリでも未受取売上金を加算する
        seller.unclaimed_gold = (seller.unclaimed_gold || 0) + totalPrice;

        // 1. 【販売者側メモリ】
        if (Array.isArray(seller.inventory)) {
            const sIdx = itemInVending.originalIndex;
            if (sIdx !== undefined && seller.inventory[sIdx]) {
                const currentQty = Number(seller.inventory[sIdx].quantity || seller.inventory[sIdx].count || 0) - buyQty;
                if (currentQty <= 0) { seller.inventory[sIdx] = null; } 
                else { 
                    seller.inventory[sIdx].quantity = currentQty; 
                    seller.inventory[sIdx].count = currentQty; 
                }
            }
        }
        
        // 🌟 販売中リストの更新（購入された商品の数量を減らし、0になったら isSoldOut: true にする）
        if (seller.vending_items) {
            seller.vending_items = seller.vending_items
                .map(i => {
                    if (String(i.db_id || i.id || i.dbId) === String(dbIdRaw)) {
                        const newQty = Number(i.count || i.quantity || 0) - buyQty;
                        // 🌟 残数が0以下になったら isSoldOut を true にし、個数を 0 に固定して残す
                        return newQty > 0 
                            ? { ...i, count: newQty, quantity: newQty, isSoldOut: false }
                            : { ...i, count: 0, quantity: 0, isSoldOut: true };
                    }
                    return i;
                });

            seller.items = seller.vending_items; // 同期

            // 🛒 --- データベースの vending_shops テーブルを更新して売り切れ状態を永続化する ---
            const updatedItemsJson = JSON.stringify(seller.vending_items);
            await connection.query(
                "UPDATE vending_shops SET items = ? WHERE id = ? OR user_id = ?",
                [updatedItemsJson, sellerDbId, sellerDbId]
            );
            console.log(`│ [VENDING] 購入に伴い、DBの露店アイテム情報(SOLD OUT状態)を更新しました (Seller DB ID: ${sellerDbId})`);

            for (let vItem of seller.vending_items) {
                const tid = Number(vItem.item_id || vItem.id);
                let catTable = (tid >= 100 && tid < 200) ? "item_equip_catalog" : (tid >= 200 && tid < 300) ? "item_consume_catalog" : (tid >= 300 && tid < 400) ? "item_etc_catalog" : "";
                if (catTable) {
                    const [cRows] = await connection.query(`SELECT display_name, image_name FROM ${catTable} WHERE item_id = ?`, [tid]);
                    if (cRows.length > 0) {
                        vItem.name = cRows[0].display_name;
                        vItem.display_name = cRows[0].display_name;
                        vItem.image_name = cRows[0].image_name;
                    }
                }
            }
        }

        // 2. 【購入者側メモリ更新】
        if (!Array.isArray(buyer.inventory)) buyer.inventory = new Array(50).fill(null);
        
        if (!isNewSlot && buyer.inventory[finalSlotIndex]) {
            const target = buyer.inventory[finalSlotIndex];
            const oldQty = Number(target.quantity || target.count || 0);
            const newQty = oldQty + buyQty;
            target.quantity = newQty;
            target.count = newQty;
            console.log(`│ [DEBUG] 合流更新完了: Slot ${finalSlotIndex} (${oldQty} -> ${newQty})`);
        } else {
            const newItemForBuyer = { ...itemInVending, db_id: mergedDbId, id: mergedDbId, quantity: buyQty, count: buyQty, slot_index: finalSlotIndex, is_equipped: 0, equipment_id: equipmentId };
            delete newItemForBuyer.price; delete newItemForBuyer.originalIndex;
            buyer.inventory[finalSlotIndex] = newItemForBuyer;
            console.log(`│ [DEBUG] 新規スロット追加: Slot ${finalSlotIndex}`);
        }

        // 🌟🌟🌟 【ピンポイント名称再補完】 🌟🌟🌟
        const targetItem = buyer.inventory[finalSlotIndex];
        if (targetItem) {
            const tid = Number(numericItemId);
            let catalogTable = (tid >= 100 && tid < 200) ? "item_equip_catalog" : (tid >= 200 && tid < 300) ? "item_consume_catalog" : (tid >= 300 && tid < 400) ? "item_etc_catalog" : "";
            if (catalogTable) {
                const [catRows] = await connection.query(`SELECT display_name, image_name FROM ${catalogTable} WHERE item_id = ?`, [tid]);
                if (catRows.length > 0) {
                    targetItem.name = catRows[0].display_name;
                    targetItem.display_name = catRows[0].display_name;
                    targetItem.image_name = catRows[0].image_name;
                }
            }
        }

        const purchasedName = targetItem?.display_name || targetItem?.name || "アイテム";

        // ========================================================
        // 🌟 販売者がオフライン（無人露店）の場合、売上ログをDBに保存する
        // ========================================================
        const isSellerOffline = !players[ownerId]; // オンラインの players にいなければオフライン（無人）
        if (isSellerOffline) {
            try {
                const jstNowStr = new Intl.DateTimeFormat('sv-SE', {
                    timeZone: 'Asia/Tokyo',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false
                }).format(new Date());

                await connection.query(
                    `INSERT INTO offline_sales_log (seller_user_id, buyer_name, item_name, quantity, total_price, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
                    [sellerDbId, buyer.name, purchasedName, buyQty, totalPrice, jstNowStr]
                );
                console.log(`│ [VENDING] オフライン中の店主(DB ID:${sellerDbId})宛ての売上ログを保存しました (JST: ${jstNowStr})`);
            } catch (logErr) {
                console.error(`❌ [VENDING_ERROR] 売上ログの保存に失敗しました:`, logErr.message);
            }
        }
        // ========================================================

        // --- ✅ 📡 クライアント送信 ---
        const finalGold = buyer.gold !== undefined ? buyer.gold : (buyer.money || 0);

        socket.emit('vending_buy_success', { dbId: dbIdRaw, newMoney: finalGold });
        socket.emit('inventory_update', { inventory: buyer.inventory }); 
        socket.emit('system_message', { text: `${purchasedName} x${buyQty} を購入しました。` });

        io.to(ownerId).emit('vending_item_sold', { dbId: dbIdRaw, buyerName: buyer.name });
        io.to(ownerId).emit('inventory_update', { inventory: seller.inventory });

        // 🛒 店主の管理画面へ「未受取売上金がいくら増えたか」のリアルタイム通知を送信！
        io.to(ownerId).emit('vending_revenue_updated', {
            earnedGold: totalPrice,
            unclaimedGold: seller.unclaimed_gold || 0
        });

        // 🌟🌟🌟 【完売チェック：自動閉店ロジック ＆ リアルタイム同期】 🌟🌟🌟
        if (!seller.vending_items || seller.vending_items.length === 0 || seller.vending_items.every(i => i.isSoldOut)) {
            console.log(`│ [VENDING] ${seller.name || "無人露店"} の露店は完売しました。自動終了します。`);
            seller.is_vending = false;
            seller.vending_title = "";
            if (typeof active_venders !== 'undefined' && active_venders[ownerId]) {
                delete active_venders[ownerId];
            }
            io.emit('vending_closed', { id: ownerId, reason: 'sold_out' });
            io.to(ownerId).emit('system_message', { text: "商品が完売したため、露店を終了しました。" });
        } else {
            io.to(ownerId).emit('vending_data_res', { ownerId: ownerId, items: seller.vending_items });
            io.emit('vending_data_res', { ownerId: ownerId, items: seller.vending_items });
        }

        console.log(`%c========== 🔍 [VENDING_DEBUG] ✨ 正常終了: ${purchasedName} ==========`, "color: #2ecc71; font-weight: bold;");

    } catch (err) {
        if (connection) await connection.rollback();
        console.error("❌ [VENDING_ERROR]:", err);

        let errorMsg = `購入エラー: ${err.message}`;
        if (err.message === "NOT_ENOUGH_GOLD") {
            errorMsg = "所持金が足りません。";
            socket.emit('vending_alert', { type: 'NOT_ENOUGH_GOLD', text: "所持金が不足しているため購入できません。" });
        }
        socket.emit('system_message', { text: errorMsg });
    } finally {
        if (connection) connection.release();
    }
});

// ============================================================
// :::UPDATE_VENDING_MONSTER::: 👾 雇用商人（店番モンスター）が変更されたときのデータベース更新処理（+ isEditing同梱対応）
// ============================================================
socket.on('update_vending_monster', async (data) => {
    try {
        const p = players[socket.id];
        // プレイヤーオブジェクト、または送信されたデータから必死に dbId を割り出す
        const playerDbId = Number(data.dbId || (p ? (p.dbId || p.user_id || p.id) : 0));
        const newMonsterType = data.monsterType;

        console.log(`🔍 [DEBUG update_vending_monster 受信] socket.id: ${socket.id}, playerDbId: ${playerDbId}, newMonsterType: ${newMonsterType}`);

        if (!playerDbId || !newMonsterType) {
            console.warn("⚠️ [VENDING] モンスター更新データが不正またはdbIdが取得できません:", { data, playerDbId, p });
            return;
        }

        // 1. データベースの vending_shops テーブルを更新
        const [updateResult] = await pool.query(
            `UPDATE vending_shops SET monster_type = ? WHERE user_id = ?`,
            [newMonsterType, playerDbId]
        );

        console.log(`📊 [DB UPDATE結果] 影響を受けた行数: ${updateResult.affectedRows}`);

        // 2. プレイヤーデータやメモリ（active_venders）も同期
        if (p) {
            p.monsterType = newMonsterType;
        }
        if (typeof active_venders !== 'undefined') {
            for (const key in active_venders) {
                const v = active_venders[key];
                if (String(v.dbId) === String(playerDbId) || key === socket.id) {
                    v.monsterType = newMonsterType;
                }
            }
        }

        console.log(`✨ [DB更新成功] ユーザー (DB ID: ${playerDbId}) の店番モンスターを "${newMonsterType}" に更新しました。`);

        // 3. 同じチャンネル（部屋）にいる全員に、店の店番変更を通知（再描画のため）
        const [shopRows] = await pool.query(
            `SELECT * FROM vending_shops WHERE user_id = ? LIMIT 1`,
            [playerDbId]
        );

        if (shopRows && shopRows.length > 0) {
            const shop = shopRows[0];
            let parsedItems = shop.items;
            if (typeof parsedItems === 'string') {
                try { parsedItems = JSON.parse(parsedItems); } catch(e) { parsedItems = []; }
            }

            // 🌟 チャンネルの判定ロジック（SSDDなら強制3、それ以外はDBの値またはプレイヤーのチャンネル）
            const ownerName = String(shop.owner_name || "").trim();
            const shopTitle = String(shop.title || "");
            let assignedChannel = Number(shop.channel || (p ? p.channel : 1));
            
            //if (ownerName.toLowerCase() === "ssdd" || shopTitle.includes("SSDD")) {
            //    assignedChannel = 3;
            //}

            const roomName = `channel_${assignedChannel}`; // 🌟 正しいチャンネルの部屋へ通知！

            io.to(roomName).emit('vending_opened', {
                id: shop.user_id,
                dbId: shop.user_id,
                name: shop.owner_name,
                owner_name: shop.owner_name,
                vending_title: shop.title,
                title: shop.title,
                mode: shop.mode || 'monster',
                vending_mode: shop.mode || 'monster',
                items: parsedItems,
                x: shop.x,
                y: shop.y,
                unclaimed_gold: shop.unclaimed_gold || 0,
                monsterType: shop.monster_type, // 👈 更新された新しいモンスターID！
                
                // 🌟 【超重要】ここでサーバー側が保持している isEditing 状態を確実にパケットに相乗りさせる！
                isEditing: !!shop.isEditing,

                channel: assignedChannel,       // 🌟 正しいチャンネル情報を付与
                channelId: assignedChannel,
                ch: assignedChannel
            });
        }

    } catch (err) {
        console.error("❌ [VENDING_ERROR] 店番モンスターのDB更新に失敗しました:", err.message);
    }
});

// ============================================================
// :::CLAIM_VENDING_GOLD::: 💰 未受取売上金の回収処理（サーバー側）
// ============================================================
socket.on('claim_vending_gold', async () => {
    const p = players[socket.id];
    if (!p || !p.dbId) return;

    try {
        // 1. データベースから現在の未受取金と、現在の陳列アイテム（items）を取得
        const [rows] = await pool.query(`SELECT unclaimed_gold, items FROM vending_shops WHERE user_id = ?`, [p.dbId]);
        if (!rows || rows.length === 0) return;

        const unclaimed = Number(rows[0].unclaimed_gold || 0);
        if (unclaimed <= 0) {
            socket.emit('globalNotification', { message: "受け取れる売上金はありません。", color: "#ff6b6b" });
            return;
        }

        // ============================================================
        // 🌟 【追加】売り切れ品（isSoldOut: true）を陳列から除外する処理
        // ============================================================
        let items = [];
        try {
            items = typeof rows[0].items === 'string' ? JSON.parse(rows[0].items) : (rows[0].items || []);
        } catch (e) {
            items = [];
        }

        // 売り切れではない（isSoldOut が true ではない）アイテムだけを残す
        const activeItems = items.filter(item => item.isSoldOut !== true);
        const removedCount = items.length - activeItems.length;
        if (removedCount > 0) {
            console.log(`🧹 [Vending] ${p.name} (ID: ${p.dbId}) の露店から売り切れ品 ${removedCount}件を陳列から除外します。`);
        }
        // ============================================================

        // 2. プレイヤーの所持金（gold）に加算し、データベースの unclaimed_gold を 0 にリセット & items を更新
        p.gold = (p.gold || 0) + unclaimed;

        await pool.query(
            `UPDATE vending_shops SET unclaimed_gold = 0, items = ? WHERE user_id = ?`,
            [JSON.stringify(activeItems), p.dbId]
        );
        
        // 🌟 プレイヤーのステータス（player_stats）の gold を更新
        await pool.query(
            `UPDATE player_stats SET gold = ? WHERE user_id = ?`,
            [p.gold, p.dbId]
        );

        // 3. メモリ上のショップデータも更新
        if (active_venders[socket.id]) {
            active_venders[socket.id].unclaimed_gold = 0;
            active_venders[socket.id].items = activeItems; // メモリ上のアイテムリストも最新化
        }

        // 4. クライアントへ回収成功と最新の所持金・未受取金を通知（必要に応じて更新後の items も送る）
        socket.emit('vending_gold_claimed', {
            claimed: unclaimed,
            newGold: p.gold,
            unclaimed_gold: 0,
            items: activeItems // 🌟 クライアント側で棚の表示を即座に更新できるようにするため
        });

        // 画面の表示を更新するための通知
        socket.emit('globalNotification', { message: `💰 ${unclaimed.toLocaleString()} コインを受け取りました！(売り切れ品を片付けました)`, color: "#2ecc71" });
        console.log(`[Vending] ${p.name} が ${unclaimed} コインを回収しました。`);

    } catch (err) {
        console.error("❌ [CLAIM_GOLD_ERROR]:", err.message);
    }
});

// ============================================================
// :::CLOSE_VENDING::: 🛑 露店閉鎖・管理リスト削除・DB削除・閉店通知 (堅牢版)
// ============================================================
socket.on('close_vending', async () => { // 🌟 async を追加
    const p = players[socket.id];
    if (!p) return;

    // 1. サーバー側のプレイヤー状態を「非開店」に更新
    p.is_vending = false;
    p.vending_items = [];
    p.vending_title = "";

    // 2. active_venders リストから socket.id または dbId が一致するものを全削除
    if (active_venders[socket.id]) {
        delete active_venders[socket.id];
    }

    const ownerUniqueId = p.dbId ? String(p.dbId) : null;
    if (ownerUniqueId) {
        for (const key in active_venders) {
            const v = active_venders[key];
            const vDbId = v.dbId ? String(v.dbId) : null;
            if (vDbId === ownerUniqueId || String(v.owner_id) === ownerUniqueId) {
                delete active_venders[key];
            }
        }
    }

    // 🌟 【追加】データベース（vending_shops）からも露店データを完全に削除する
    if (p.dbId && typeof pool !== 'undefined') {
        try {
            await pool.query(`DELETE FROM vending_shops WHERE user_id = ?`, [p.dbId]);
            console.log(`🗑️ [DB削除成功] ユーザー (${p.name}, DB ID:${p.dbId}) の露店データを vending_shops から削除しました。`);
        } catch (dbErr) {
            console.error(`❌ [DB削除エラー] 露店データの削除に失敗しました:`, dbErr.message);
        }
    }

    // 3. 同じチャンネルの全員に「看板を消して」と通知
    io.to(`channel_${p.channel}`).emit('vending_closed', {
        id: socket.id,
        dbId: p.dbId,
        owner_id: p.dbId || socket.id
    });

    console.log(`[Vending] ${p.name} が露店を完全に閉じました。`);
});

// ============================================================
// :::UPDATE_VENDING_ITEMS::: 🔄 露店の陳列アイテム更新・DB即時反映（+ isEditing同梱対応）
// ============================================================
socket.on('update_vending_items', async (data) => {
    const p = players[socket.id];
    if (!p) return;

    const updatedItems = data.items || [];
    
    // メモリ側のデータを最新に更新
    p.vending_items = updatedItems;
    if (active_venders[socket.id]) {
        active_venders[socket.id].items = updatedItems;
    }

    // データベース（vending_shops）を更新
    if (p.dbId && typeof pool !== 'undefined') {
        try {
            await pool.query(
                `UPDATE vending_shops SET items = ? WHERE user_id = ?`,
                [JSON.stringify(updatedItems), p.dbId]
            );
            console.log(`💾 [DB即時更新成功] ユーザー (${p.name}) の露店アイテムを更新しました（全 ${updatedItems.length} 個）`);
        } catch (dbErr) {
            console.error(`❌ [DB更新エラー]:`, dbErr.message);
        }
    }

    // 🌟 【超重要】メモリだけでなく、グローバル管理やプレイヤーデータからも厳密に既存座標を探す
    let shopX = p.x;
    let shopY = p.y;

    if (active_venders[socket.id] && active_venders[socket.id].x !== undefined) {
        shopX = active_venders[socket.id].x;
        shopY = active_venders[socket.id].y;
    } else if (p.vending_x !== undefined) {
        // もしプレイヤーデータに保持させている場合
        shopX = p.vending_x;
        shopY = p.vending_y;
    } else {
        // 🚨 ログイン直後などで見つからない場合、データベースから直接最新の座標を引くか、
        // あるいは現在メモリ上にある他プレイヤー向け同期データから自分のdbIdのものを探す
        const found = Object.values(active_venders).find(s => s.dbId === p.dbId);
        if (found) {
            shopX = found.x;
            shopY = found.y;
            // ついでに active_venders[socket.id] も修復しておく
            active_venders[socket.id] = found;
        }
    }

    // 🌟 サーバー側のメモリ（active_venders）から現在の isEditing 状態を安全に取得
    const currentIsEditing = active_venders[socket.id] ? !!active_venders[socket.id].isEditing : false;

    // 周囲に同期
    io.to(`channel_${p.channel}`).emit('vending_opened', {
        id: p.dbId || socket.id,
        dbId: p.dbId,
        name: p.name,
        owner_name: p.name,
        vending_title: p.vending_title,
        title: p.vending_title,
        mode: p.vending_mode || 'monster',
        vending_mode: p.vending_mode || 'monster',
        items: updatedItems,
        x: shopX, // 👈 確実に死守したX座標
        y: shopY,  // 👈 確実に死守したY座標
        unclaimed_gold: active_venders[socket.id]?.unclaimed_gold || p.unclaimed_gold || 0, // 💰 未受取金
        
        // 🌟 【超重要】アイテムを更新して再同期するときも、現在の編集状態（赤丸）を絶対に途切れさせない！
        isEditing: currentIsEditing
    });
});

// サーバー側で現在展開されている無人露店をすべて保存しておく配列
const offlineVendingShops = [];

// ============================================================
// :::OPEN_OFFLINE_VENDING::: 🛒 無人露店の開設・更新通知（デバッグ強化版）
// ============================================================
socket.on('open_offline_vending', (data) => {
    const p = players[socket.id];
    
    // 🛑 デバッグログ 1: イベント受信時の基本情報
    console.log("--------------------------------------------------育");
    console.log("[DEBUG 1: 受信データ]", {
        socketId: socket.id,
        playerFound: !!p,
        dbId: p ? p.dbId : "不明",
        playerName: p ? p.name : "不明",
        receivedX: data.x,
        receivedY: data.y,
        shopTitle: data.title
    });

    if (!p) {
        console.log("❌ [DEBUG ERROR] プレイヤーデータが存在しないため処理を中断します。");
        return;
    }

    const ownerUniqueId = p.dbId || socket.id; 
    let existingShop = offlineVendingShops.find(shop => shop.owner_id === ownerUniqueId);
    const shopMode = data.mode || data.vending_mode || 'monster';
    
    // 🛑 デバッグログ 2: 既存店舗の検索結果
    console.log("[DEBUG 2: 既存店舗検索]", {
        ownerUniqueId: ownerUniqueId,
        shopAlreadyExists: !!existingShop,
        previousShopCoords: existingShop ? { x: existingShop.x, y: existingShop.y } : "なし"
    });

    if (existingShop) {
        // 🛑 デバッグログ 3: 上書き前の確認
        console.log("[DEBUG 3: 既存店舗の更新処理]", {
            action: "タイトルや商品は更新しますが、座標(x,y)は固定を維持します",
            oldX: existingShop.x,
            oldY: existingShop.y,
            ignoredNewX: data.x, // 上書きせずに無視するはずの座標
            ignoredNewY: data.y
        });

        existingShop.title = data.title;
        existingShop.items = data.items;
        existingShop.mode = shopMode;
        existingShop.socket_id = socket.id;

        // 💡 万が一ここで座標が書き換わっていないか確認するため、あえて既存の x, y を死守するログ
        console.log("[DEBUG 3-完了] 保持中の固定座標:", { x: existingShop.x, y: existingShop.y });

    } else {
        // 🛑 デバッグログ 4: 新規作成
        console.log("[DEBUG 4: 新規店舗の登録]", {
            registerX: data.x || 0,
            registerY: data.y || 0
        });

        offlineVendingShops.push({
            owner_id: ownerUniqueId, 
            socket_id: socket.id,
            owner_name: p.name || socket.playerName || "名無し",
            title: data.title || "いらっしゃいませ！",
            items: data.items || [],
            mode: shopMode,
            vending_mode: shopMode,
            x: data.x || 0, 
            y: data.y || 0  
        });
    }

    // 🛑 デバッグログ 5: 現在の全店舗リストの座標一覧を出力
    console.log("[DEBUG 5: 現在管理されている全無人店舗の座標リスト]", 
        offlineVendingShops.map(s => ({ id: s.owner_id, name: s.owner_name, x: s.x, y: s.y }))
    );
    console.log("----------------------------------------------------");

    // マップにいる全員に最新の露店一覧をブロードキャスト送信
    io.emit('sync_offline_vending_shops', offlineVendingShops);
});

// 📜 自分の露店の売上履歴を取得するリクエスト（堅牢・自動補完版）
socket.on('get_vending_sales_log', async () => {
    const player = players[socket.id];
    if (!player) {
        console.warn("⚠️ [VENDING_LOG] プレイヤーデータが見つかりません. socket.id:", socket.id);
        return;
    }

    // 1. まずオブジェクト内からIDを探す
    let userDbId = Number(player.db_id || player.user_id || player.id);

    // 2. もし数値のIDが見つからず、名前（player.name）がある場合はデータベースから直接IDを調べる
    if ((!userDbId || isNaN(userDbId)) && player.name) {
        try {
            const [userRows] = await pool.query("SELECT id FROM users WHERE username = ?", [player.name]);
            if (userRows.length > 0) {
                userDbId = userRows[0].id;
                console.log(`💡 [VENDING_LOG] プレイヤー名 "${player.name}" からデータベースのID ${userDbId} を特定しました。`);
            }
        } catch (dbErr) {
            console.error("❌ [VENDING_ERROR] ユーザーIDの逆引きに失敗しました:", dbErr.message);
        }
    }

    console.log(`🔍 [VENDING_LOG] 売上履歴取得要求: プレイヤー名=${player.name}, 最終判定されたDB ID=${userDbId}`);

    if (!userDbId || isNaN(userDbId)) {
        console.error("❌ [VENDING_LOG] 有効なユーザーDB IDが特定できませんでした！");
        socket.emit('vending_sales_log_res', { logs: [] });
        return;
    }

    try {
        const [logs] = await pool.query(
            `SELECT * FROM offline_sales_log WHERE seller_user_id = ? ORDER BY created_at DESC LIMIT 50`,
            [userDbId]
        );
        console.log(`✅ [VENDING_LOG] DBから取得した売上ログ件数: ${logs.length}件 (seller_user_id: ${userDbId})`);
        socket.emit('vending_sales_log_res', { logs: logs });
    } catch (err) {
        console.error("❌ [VENDING_ERROR] 売上ログの取得に失敗しました:", err.message);
        socket.emit('vending_sales_log_res', { logs: [] });
    }
});

// クライアントから最新のショップデータが要求されたとき
socket.on('request_latest_shop_data', async (data) => {
    try {
        const shopId = data.shopId || data.ownerId;
        if (!shopId) return;

        // データベースから該当する露店の最新データを取得
        // ※ テーブル名やカラム名はお使いの環境（vending_shops, user_id, items 等）に合わせて調整してください
        const [rows] = await pool.query(
            "SELECT items FROM vending_shops WHERE id = ? OR user_id = ?", 
            [shopId, shopId]
        );

        if (rows.length > 0 && rows[0].items) {
            // データベースのJSONデータをパース（文字列であればパースする）
            let latestItems = typeof rows[0].items === 'string' ? JSON.parse(rows[0].items) : rows[0].items;

            // クライアントへ最新のアイテム配列を返信する
            socket.emit('vending_latest_data_res', {
                shopId: shopId,
                ownerId: shopId,
                items: latestItems
            });
        }
    } catch (err) {
        console.error("❌ 露店最新データの取得エラー:", err);
    }
});

// ============================================================
// 📣 管理者本人の陳列入室を閲覧中クライアントへ通知する関数（ステップ2）
// ============================================================
function emitVendingOwnerEntered(io, ownerId, extra = {}) {
    if (!io || !ownerId) return;

    const payload = {
        ownerId: String(ownerId),
        owner_id: String(ownerId),
        shopId: extra.shopId ?? null,
        message: extra.message || "管理者が陳列のため入室したため、無人露店から退室しました。",
        timestamp: new Date().toISOString()
    };

    console.log("📣 [SERVER][VENDING_KICK] 管理者入室をブロードキャスト:", payload);
    io.emit("vending_owner_entered", payload);
}

// ============================================================
// 🚨 【ガチガチ・デバッグチェッカー】データの汚染・消滅を完全特定する
// ============================================================
function debugInspectVendingData(contextLabel, targetObj) {
    //console.log(`\n========================================`);
    //console.log(`🔍 [DEBUG TRACE] 評価ポイント: ${contextLabel}`);
    //console.log(`========================================`);

    if (!targetObj) {
        console.error(`❌ [ERROR] 対象オブジェクトが null または undefined です！`);
        return;
    }

    // オブジェクトが持つすべてのキーと値を詳細に出力
    //console.log(`🔑 保持しているキー一覧:`, Object.keys(targetObj));
    //console.log(`📦 生データ (JSON):`, JSON.stringify(targetObj, null, 2));

    // 個別の重要プロパティの生存確認と型の検査
    const checks = {
        'is_vending': targetObj.is_vending,
        'mode': targetObj.mode,
        'vending_mode': targetObj.vending_mode,
        'monsterType': targetObj.monsterType,
        'monster_type': targetObj.monster_type,
        'vending_title': targetObj.vending_title || targetObj.title
    };

    let hasUndefined = false;
    for (const [key, val] of Object.entries(checks)) {
        const isUndef = (val === undefined);
        if (isUndef) hasUndefined = true;
        //console.log(`  - ${key}: ${val} (${isUndef ? '❌ UNDEFINED!' : typeof val})`);
    }

    if (hasUndefined) {
        //console.warn(`⚠️ [WARNING] 上記の通り、${contextLabel} の時点で一部のプロパティが undefined になっています！`);
        // スタックトレースを出力して「どこから呼ばれたデータか」を強制的に特定する
        //console.trace(`📍 [STACK TRACE] このデータが作られた/渡された経路:`);
    } else {
        //console.log(`✅ [OK] ${contextLabel} のデータ構造は完全です。`);
    }
    //console.log(`========================================\n`);
}

// 🛒 露店を閉じる（削除する）ときのサーバー側処理
async function closeVendingShop(userId, socketId) {
    // 1. メモリ上の active_venders から削除
    delete active_venders[userId];
    // socket.id をキーにしている場合の保険
    if (socketId && active_venders[socketId]) {
        delete active_venders[socketId];
    }

    // 2. データベース（vending_shops）からも完全に削除！
    if (userId && typeof pool !== 'undefined') {
        try {
            await pool.query(`DELETE FROM vending_shops WHERE user_id = ?`, [userId]);
            console.log(`🗑️ [DB削除成功] ユーザーID ${userId} の露店データを vending_shops から削除しました。`);
        } catch (dbErr) {
            console.error(`❌ [DB削除エラー]:`, dbErr.message);
        }
    }
}

// ============================================================
// :::RESTORE_VENDING_SHOPS::: 🛒 サーバー起動時の無人露店復元処理（unclaimed_gold・チャンネル対応版）
// ============================================================
async function restoreVendingShops() {
    try {
        const [rows] = await pool.query("SELECT * FROM vending_shops");
        rows.forEach(shop => {
            let parsedItems = [];
            try {
                let rawItems = shop.items;
                // 文字列の場合はパースを試みる（二重パース対策も含める）
                if (typeof rawItems === 'string') {
                    parsedItems = JSON.parse(rawItems);
                    // もしまだ文字列のまま返ってきた場合はもう一度パース
                    if (typeof parsedItems === 'string') {
                        parsedItems = JSON.parse(parsedItems);
                    }
                } else if (Array.isArray(rawItems)) {
                    parsedItems = rawItems;
                }
            } catch (e) {
                console.error("❌ [Vending復元] アイテムJSONのパースに失敗しました:", e.message);
                parsedItems = [];
            }

            // 🌟 チャンネルの判定ロジック
            const ownerName = String(shop.owner_name || "").trim();
            const shopTitle = String(shop.title || "");
            
            let assignedChannel = Number(shop.channel || 1); // まずはDBの値をみる（なければ1）
            
            // オーナー名またはタイトルに "SSDD" が含まれている場合は強制的にチャンネル3にする
            //if (ownerName.toLowerCase() === "ssdd" || shopTitle.includes("SSDD")) {
            //    assignedChannel = 3;
            //}

            // active_venders に復元登録
            active_venders[shop.user_id] = {
                dbId: shop.user_id,
                owner_id: shop.user_id,
                name: shop.owner_name,
                vending_title: shop.title,
                mode: shop.mode,
                vending_mode: shop.mode,
                channel: assignedChannel, // 🌟 データベースのチャンネル（またはSSDDなら3）を反映！
                map_id: 1,  
                x: shop.x,
                y: shop.y,
                items: parsedItems, // 👈 確実に配列化されたアイテムリストを格納
                unclaimed_gold: shop.unclaimed_gold || 0 // 💰 未受取売上金をしっかり引き継ぐ！
            };
        });
        console.log(`✅ [Vending] データベースから ${rows.length}件の無人露店を復元しました！`);
    } catch (err) {
        console.error(`❌ [Vending復元エラー]:`, err.message);
    }
}

// サーバー起動時に呼び出す
restoreVendingShops();

// ------------------------------------------------------------
// 🏃 [SECTION 6: MOVEMENT] 移動同期
// ------------------------------------------------------------

// サーバー側 (server.js)
socket.on('change_model', async (data) => {
    console.log(`🔍 [DEBUG] change_model received:`, data);

    // 🌟 クライアントから送られてきた modelId を使う
    const modelId = data.modelId;
    
    // 🌟 【修正】クライアントが何を言おうと、styleId を強制的に 1 に固定する
    const styleId = data.styleId; 
    
    const userId = players[socket.id]?.dbId;

    if (userId) {
        console.log(`🔍 [DEBUG] Before Update - Memory: model_id=${players[socket.id].model_id}, style_id=${players[socket.id].style_id}`);

        // 🌟 DBを更新 (style_id は常に 1)
        await pool.query(
            'UPDATE player_stats SET model_id = ?, style_id = ? WHERE user_id = ?', 
            [modelId, styleId, userId]
        );
        
        // 🌟 メモリの値を更新
        players[socket.id].model_id = modelId;
        players[socket.id].style_id = styleId; // 常に 1
		players[socket.id].charVar = styleId;
        
        console.log(`🔍 [DEBUG] After Update - Memory: model_id=${players[socket.id].model_id}, style_id=${players[socket.id].style_id}`);

        // 🌟 全員に通知 (Style: 1 を送信)
        io.to(`channel_${players[socket.id].channel}`).emit('model_changed', {
            playerId: socket.id,
            modelId: players[socket.id].model_id,
            styleId: players[socket.id].style_id, // 常に 1 が届く
			charVar: players[socket.id].charVar
        });
        
        console.log(`✨ ID: ${userId} のアバターを Model:${modelId} Style:${styleId} に更新しました`);
    } else {
        console.warn(`⚠️ [DEBUG] change_model failed: userId not found for socket ${socket.id}`);
    }
});

socket.on('get_account_info', async () => {
    const username = socket.username;
    if (!username) return;

    try {
        const [rows] = await pool.query('SELECT wiki_id, is_linked, is_online FROM users WHERE username = ?', [username]);
        
        if (rows.length > 0) {
            const currentStatus = {
                wikiId: rows[0].wiki_id,
                isLinked: !!rows[0].is_linked,
                isOnline: !!rows[0].is_online
            };

            // 💡 修正：キャッシュの有無に関わらず、リクエストがあれば必ず最新を送る
            // キャッシュは「変更があったかどうかの判定」だけに使い、送信は強制実行する
            const cacheKey = username;
            
            // 必要であればキャッシュは更新だけ行う
            playerStatusCache[cacheKey] = currentStatus;
            
            // 💡 ここで return せず、必ず送信する
            socket.emit('account_info_response', currentStatus);
			// 2026-8-5停止
            //console.log(`[通信] ${username} へ最新の連携情報を送信しました`);
        }
    } catch (err) {
        console.error("アカウント情報取得エラー:", err);
    }
});

// 2. 追加：右クリック用・ターゲットのWiki情報取得
// クライアントの foundPlayer.id を受け取って、そのユーザーのWiki情報を返す
// サーバー側：game_linked_wiki_id で直接検索するように変更
socket.on('get_target_account_info', async (targetName) => {
    console.log("【サーバー受診】リクエストが来ました！名前:", targetName);
    
    try {
        const [rows] = await pool.query(
            'SELECT game_linked_wiki_id, game_linked_wiki_name FROM users WHERE username = ?', 
            [targetName]
        );
        
        console.log("【DB検索結果】行数:", rows.length);
        
        if (rows.length > 0) {
            console.log("【DBデータ発見】:", rows[0]);
            socket.emit('target_account_info_response', { 
                wikiId: rows[0].game_linked_wiki_id,
                wikiName: rows[0].game_linked_wiki_name
            });
        } else {
            console.log("【DBエラー】その名前のユーザーがいません:", targetName);
            socket.emit('target_account_info_response', { wikiId: null, wikiName: null });
        }
    } catch (err) {
        console.error("【サーバー致命的エラー】:", err);
    }
});

        // ============================================================
// :::UPGRADE_STAT::: 📈 ステータス強化リクエスト（AP消費・能力値加算）
// ============================================================
socket.on('upgrade_stat', (data) => {
    const player = players[socket.id];
    if (!player || player.ap <= 0) return;

    // 1. 安全のためにベース値のプロパティがなければ初期化する
    if (player.baseStr === undefined) player.baseStr = player.str || 4;
    if (player.baseDex === undefined) player.baseDex = player.dex || 4;
    if (player.baseInt === undefined) player.baseInt = player.int || 4;
    if (player.baseLuk === undefined) player.baseLuk = player.luk || 4;

    // 2. 該当するステータスの「ベース値」を +1 し、APを消費する
    if (data.type === 'str') {
        player.ap -= 1;
        player.baseStr += 1;
        console.log(`[成長] ${player.name}: baseStr -> ${player.baseStr}`);
    } else if (data.type === 'dex') {
        player.ap -= 1;
        player.baseDex += 1;
        console.log(`[成長] ${player.name}: baseDex -> ${player.baseDex}`);
    } else if (data.type === 'int') {
        player.ap -= 1;
        player.baseInt += 1;
        console.log(`[成長] ${player.name}: baseInt -> ${player.baseInt}`);
    } else if (data.type === 'luk') {
        player.ap -= 1;
        player.baseLuk += 1;
        console.log(`[成長] ${player.name}: baseLuk -> ${player.baseLuk}`);
    } else {
        return; // 無効なタイプなら何もしない
    }

    // 3. インベントリ内の装備ボーナスを再集計して、トータルの値を正しく更新する
    let totalWeaponAtk = 0;
    let totalStr = 0;
    let totalDex = 0;
    let totalInt = 0;
    let totalLuk = 0;

    if (player.inventory) {
        player.inventory.forEach((invItem) => {
            if (invItem && invItem.isEquipped) {
                totalWeaponAtk += Number(invItem.atk) || Number(invItem.power) || 0;
                totalStr += Number(invItem.str) || 0;
                totalDex += Number(invItem.dex) || 0;
                totalInt += Number(invItem.int) || 0;
                totalLuk += Number(invItem.luk) || 0;
            }
        });
    }

    player.str = player.baseStr + totalStr;
    player.dex = player.baseDex + totalDex;
    player.int = player.baseInt + totalInt;
    player.luk = player.baseLuk + totalLuk;

    // 4. クライアントへ最新のステータスと内訳を一斉送信
    socket.emit('player_status_update', {
        atk: player.atk, 
        baseAtk: player.baseAtk || 13, 
        weaponAtk: totalWeaponAtk,
        str: player.str, 
        baseStr: player.baseStr, 
        bonusStr: totalStr,
        dex: player.dex, 
        baseDex: player.baseDex, 
        bonusDex: totalDex,
        int: player.int, 
        baseInt: player.baseInt, 
        bonusInt: totalInt,
        luk: player.luk, 
        baseLuk: player.baseLuk, 
        bonusLuk: totalLuk,
        maxHp: player.maxHp,
        ap: player.ap // 残りAPも更新して送る
    });
});
		
		/*
		socket.on('update_model_id', async (data) => {
    const { model_id } = data;
    
    // 【デバッグ1】イベントの受信確認と誰からのリクエストかを表示
    console.log("🔥 [DEBUG:UPDATE_MODEL] 受信イベント:", { 
        socketId: socket.id, 
        receivedModelId: model_id 
    });
    
    // 【デバッグ2】プレイヤーリストの検索状況を表示
    const playerExists = !!players[socket.id];
    console.log("🔍 [DEBUG:UPDATE_MODEL] プレイヤーリスト検索:", { 
        playerExists: playerExists,
        playersCount: Object.keys(players).length 
    });

    // プレイヤーIDの取得
    const userId = playerExists ? players[socket.id].dbId : null;

    if (!userId) {
        console.error("❌ [DEBUG:UPDATE_MODEL] エラー: playersリスト内にこのSocketIDが見つかりません。保存を中止します。");
        return;
    }

    try {
        // DBの model_id を更新
        console.log(`📝 [DEBUG:UPDATE_MODEL] SQL実行中... UserID: ${userId} -> ModelID: ${model_id}`);
        await pool.query('UPDATE player_stats SET model_id = ? WHERE user_id = ?', [model_id, userId]);
        
        // サーバー内のメモリ（players）も更新しておく
        players[socket.id].model_id = model_id;
        console.log("✅ [DEBUG:UPDATE_MODEL] メモリの更新完了");

        // 成功通知をクライアントへ返す
        console.log("📡 [DEBUG:UPDATE_MODEL] クライアントへ success 通知を送信します");
        socket.emit('update_model_success', { model_id: model_id });
        
    } catch (err) {
        console.error("🚨 [DEBUG:UPDATE_MODEL] DB更新エラー:", err);
    }
});
		*/
		
// サーバー側：クライアントからの「状態を再読み込みして」というお願いを受け取る
socket.on('request_online_refresh', (data) => {
    console.log("オンライン状態の更新リクエストを受信しました:", data.userId);

    // データベースから該当ユーザーの最新情報を取得するクエリ
    const query = "SELECT wiki_id, is_linked, is_online FROM users WHERE id = ?";
    db.query(query, [data.userId], (err, rows) => {
        if (err) {
            console.error("DBエラー:", err);
            return;
        }

        if (rows.length > 0) {
            // クライアントへ最新のステータス情報を送り返す
            socket.emit('account_info_response', { 
                wikiId: rows[0].wiki_id,
                isLinked: !!rows[0].is_linked,
                isOnline: !!rows[0].is_online  // DBの最新の is_online (0か1) を送信！
            });
            console.log("最新のオンライン状態をクライアントに返信しました:", rows[0].is_online);
        }
    });
});

socket.on('request_respawn', () => {
    const p = players[socket.id];
    if (p && p.hp <= 0) {
        p.hp = p.maxHp || 100; // ここでHPを回復
        // 必要に応じて復活地点へ移動させる処理をここへ書く
        if (typeof sendState === 'function') sendState();
    }
});

socket.on('enhance_equip', async (payload) => {
    try {
        if (!payload) return;

        const {
            isDestroyed,
            remainingScrollCount,
            scrollSlotIndex,
            scrollDbId,
            updatedItem
        } = payload;

        const ENHANCE_SCROLL_IDS = ['2000001', '2100001', '2000002', '2100002'];
        const rawScrollId = payload.scrollItemId ?? payload.scrollId ?? null;
        const targetScrollIds = rawScrollId && ENHANCE_SCROLL_IDS.includes(String(rawScrollId))
            ? [String(rawScrollId)]
            : ENHANCE_SCROLL_IDS;

        const player = players && players[socket.id];
        const rawUserId =
            (player && (player.userId ?? player.user_id ?? player.id)) ??
            (socket && (socket.userId ?? socket.user_id ?? socket.user?.id ?? socket.user?.userId)) ??
            null;
        const parsedUserId = Number(rawUserId);
        const hasValidUserId = rawUserId !== null && rawUserId !== undefined && rawUserId !== '' && Number.isFinite(parsedUserId);

        // 1. 強化書（2000001 / 2100001 / 2000002 / 2100002）の user_inventory.quantity を更新または削除
        const nextQty = Number(remainingScrollCount ?? 0);
        let scrollSqlHandled = false;

        if (scrollDbId && Number.isFinite(Number(scrollDbId))) {
            if (nextQty > 0) {
                const [updRes] = await pool.query(
                    'UPDATE user_inventory SET quantity = ? WHERE id = ?',
                    [nextQty, Number(scrollDbId)]
                );
                scrollSqlHandled = Boolean(updRes && updRes.affectedRows > 0);
            } else {
                const [delRes] = await pool.query(
                    'DELETE FROM user_inventory WHERE id = ?',
                    [Number(scrollDbId)]
                );
                scrollSqlHandled = Boolean(delRes && delRes.affectedRows > 0);
            }
        }

        if (!scrollSqlHandled && hasValidUserId && scrollSlotIndex !== undefined && Number(scrollSlotIndex) !== -1) {
            const placeholders = targetScrollIds.map(() => '?').join(', ');
            if (nextQty > 0) {
                const [updRes] = await pool.query(
                    `UPDATE user_inventory SET quantity = ? WHERE user_id = ? AND slot_index = ? AND item_id IN (${placeholders})`,
                    [nextQty, parsedUserId, Number(scrollSlotIndex), ...targetScrollIds]
                );
                scrollSqlHandled = Boolean(updRes && updRes.affectedRows > 0);
            } else {
                const [delRes] = await pool.query(
                    `DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ? AND item_id IN (${placeholders})`,
                    [parsedUserId, Number(scrollSlotIndex), ...targetScrollIds]
                );
                scrollSqlHandled = Boolean(delRes && delRes.affectedRows > 0);
            }
        }

        // slot_index や db_id がずれていた場合のフォールバック（該当ユーザーの強化書行を更新または削除）
        if (!scrollSqlHandled && hasValidUserId) {
            const placeholders = targetScrollIds.map(() => '?').join(', ');
            if (nextQty > 0) {
                await pool.query(
                    `UPDATE user_inventory SET quantity = ? WHERE user_id = ? AND item_id IN (${placeholders}) ORDER BY id ASC LIMIT 1`,
                    [nextQty, parsedUserId, ...targetScrollIds]
                );
            } else {
                await pool.query(
                    `DELETE FROM user_inventory WHERE user_id = ? AND item_id IN (${placeholders}) ORDER BY id ASC LIMIT 1`,
                    [parsedUserId, ...targetScrollIds]
                );
            }
        }

        // 2. 対象装備の equipment_instances.id を特定
        // ※ updatedItem は消滅時 null になるため、payload.equipmentId / payload.instanceId / player.inventory も参照する
        let equipInstanceId =
            (updatedItem && (updatedItem.equipment_id || updatedItem.equipmentId)) ||
            payload.equipmentId ||
            null;

        const equipInvIdx = Number(payload.equipInvIndex);
        const targetSlotIdx =
            Number.isFinite(equipInvIdx) && equipInvIdx >= 0
                ? equipInvIdx
                : ((updatedItem && updatedItem.slot_index !== undefined && updatedItem.slot_index !== null)
                    ? Number(updatedItem.slot_index)
                    : ((payload.targetIndex !== undefined && payload.targetIndex !== null && Number(payload.targetIndex) !== -1)
                        ? Number(payload.targetIndex)
                        : null));

        const slotTypeLower = String(payload.equipSlotType || (updatedItem && updatedItem.type) || '').toLowerCase();
        const expectsShield = slotTypeLower.includes('shield') || slotTypeLower.includes('offhand') || slotTypeLower.includes('subhand') || String(rawScrollId) === '2000002' || String(rawScrollId) === '2100002';

        const matchesExpectedSlotItem = (it) => {
            if (!it || typeof it !== 'object') return false;
            const t = String(it.type || it.category || it.name || '').toLowerCase();
            if (expectsShield) {
                return t.includes('shield');
            }
            if (t.includes('shield')) return false;
            return t.includes('sword') || t.includes('weapon');
        };

        // サーバー側メモリ（player.inventory）から対象スロット・対象部位の equipment_id を探す
        if (!equipInstanceId && player && Array.isArray(player.inventory)) {
            const memEquip = player.inventory.find((it, idx) => {
                if (!it || typeof it !== 'object') return false;
                if (targetSlotIdx !== null && idx === targetSlotIdx && it.equipment_id) return true;
                if (it.isEquipped && it.equipment_id && matchesExpectedSlotItem(it)) return true;
                return false;
            });
            if (memEquip && memEquip.equipment_id) {
                equipInstanceId = Number(memEquip.equipment_id);
            }
        }

        // 未取得なら user_inventory.id（db_id）または instanceId から equipment_id を逆引き
        if (!equipInstanceId) {
            const candidateInvId = (updatedItem && updatedItem.db_id) || payload.instanceId || null;
            if (candidateInvId && Number.isFinite(Number(candidateInvId))) {
                const [invRows] = await pool.query(
                    'SELECT equipment_id FROM user_inventory WHERE id = ? AND equipment_id IS NOT NULL LIMIT 1',
                    [Number(candidateInvId)]
                );
                if (invRows && invRows[0] && invRows[0].equipment_id) {
                    equipInstanceId = Number(invRows[0].equipment_id);
                }
            }
        }

        // hasValidUserId かつ targetSlotIdx が有効な場合のみ user_id で逆引き（NaN 防止）
        if (!equipInstanceId && hasValidUserId && targetSlotIdx !== null && Number.isFinite(targetSlotIdx)) {
            const [rows] = await pool.query(
                'SELECT equipment_id FROM user_inventory WHERE user_id = ? AND slot_index = ? AND equipment_id IS NOT NULL LIMIT 1',
                [parsedUserId, targetSlotIdx]
            );
            if (rows && rows[0] && rows[0].equipment_id) {
                equipInstanceId = Number(rows[0].equipment_id);
            }
        }

        const parsedEquipId = (equipInstanceId !== null && equipInstanceId !== undefined) ? Number(equipInstanceId) : null;
        const hasValidEquipId = parsedEquipId !== null && Number.isFinite(parsedEquipId) && parsedEquipId > 0;

        if (isDestroyed) {
            if (hasValidEquipId) {
                await pool.query(
                    'DELETE FROM user_inventory WHERE equipment_id = ?',
                    [parsedEquipId]
                );
                const [delEqRes] = await pool.query(
                    'DELETE FROM equipment_instances WHERE id = ?',
                    [parsedEquipId]
                );
                console.log(`[enhance_equip] 装備消滅 equipment_instances id=${parsedEquipId} 削除 rows=${delEqRes?.affectedRows ?? '?'}`);
            } else if (hasValidUserId && targetSlotIdx !== null && Number.isFinite(targetSlotIdx)) {
                await pool.query(
                    'DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ? AND equipment_id IS NOT NULL',
                    [parsedUserId, targetSlotIdx]
                );
                console.log(`[enhance_equip] 装備消滅 user_id=${parsedUserId} slot_index=${targetSlotIdx} 削除`);
            } else {
                console.warn('[enhance_equip] 消滅対象を特定できませんでした:', { payload, rawUserId, equipInstanceId });
            }
        } else if (updatedItem && hasValidEquipId) {
            const nextAtk = Number(updatedItem.atk || 0);
            const nextStr = Number(updatedItem.str || 0);
            const nextDef = Number(updatedItem.def || 0);
            const nextSuccessCount = Number(updatedItem.successCount || 0);
            const nextFailCount = Number(updatedItem.failCount || 0);

            const [[currentRow]] = await pool.query(
                'SELECT totalUpgrade, totalALLStats FROM equipment_instances WHERE id = ?',
                [parsedEquipId]
            );
            const nextTotalUpgrade =
                updatedItem.totalUpgrade !== undefined
                    ? Number(updatedItem.totalUpgrade)
                    : Number(currentRow?.totalUpgrade ?? 7);

            const bonusSum =
                Number(payload.statBonus?.atk || 0) +
                Number(payload.statBonus?.str || 0) +
                Number(payload.statBonus?.def || 0);
            const nextTotalAllStats =
                updatedItem.totalALLStats !== undefined
                    ? Number(updatedItem.totalALLStats)
                    : Number(currentRow?.totalALLStats || 0) + (payload.isSuccess ? bonusSum : 0);

            const [updRes] = await pool.query(
                `UPDATE equipment_instances
                 SET atk = ?,
                     str = ?,
                     def = ?,
                     successCount = ?,
                     failCount = ?,
                     totalUpgrade = ?,
                     totalALLStats = ?
                 WHERE id = ?`,
                [
                    nextAtk,
                    nextStr,
                    nextDef,
                    nextSuccessCount,
                    nextFailCount,
                    nextTotalUpgrade,
                    nextTotalAllStats,
                    parsedEquipId
                ]
            );
            console.log(`[enhance_equip] equipment_instances id=${parsedEquipId} 更新 rows=${updRes?.affectedRows ?? '?'}`);
        } else {
            console.warn('[enhance_equip] equipInstanceId を特定できませんでした:', { payload, equipInstanceId });
        }

        // 3. サーバー側メモリ上のプレイヤーインベントリも最新化
        if (player && Array.isArray(player.inventory)) {
            player.inventory.forEach((item, idx) => {
                if (!item) return;

                const itemIdStr = String(item.item_id || item.id || '');
                const isScrollMatch =
                    (scrollDbId && Number(item.db_id || item.id) === Number(scrollDbId)) ||
                    (scrollSlotIndex !== undefined && Number(item.slot_index) === Number(scrollSlotIndex) && targetScrollIds.includes(itemIdStr));

                if (isScrollMatch) {
                    if (nextQty > 0) {
                        item.count = nextQty;
                        item.quantity = nextQty;
                    } else {
                        player.inventory[idx] = null;
                    }
                }

                const isEquipMatch =
                    (hasValidEquipId && Number(item.equipment_id || item.equipmentId) === parsedEquipId) ||
                    (!hasValidEquipId && targetSlotIdx !== null && Number.isFinite(targetSlotIdx) && idx === targetSlotIdx && matchesExpectedSlotItem(item));

                if (isEquipMatch) {
                    if (isDestroyed) {
                        player.inventory[idx] = null;
                    } else if (updatedItem) {
                        item.atk = Number(updatedItem.atk || 0);
                        item.str = Number(updatedItem.str || 0);
                        item.def = Number(updatedItem.def || 0);
                        item.successCount = Number(updatedItem.successCount || 0);
                        item.failCount = Number(updatedItem.failCount || 0);
                        if (updatedItem.totalUpgrade !== undefined) {
                            item.totalUpgrade = Number(updatedItem.totalUpgrade);
                        }
                        item.totalALLStats = Number(updatedItem.totalALLStats ?? item.totalALLStats ?? 0);
                    }
                }
            });

            socket.emit('inventory_update', player.inventory);
        }
    } catch (err) {
        console.error('[enhance_equip] 永続更新エラー:', err);
    }
});

// ============================================================
// :::EQUIP_TOGGLE::: 🛡️ 装備品の着脱（同種装備の自動付け替え処理対応）
// ============================================================
socket.on('equipItem', async (data) => {
    try {
        const player = players[socket.id];
        if (!player || !player.inventory) return;

        const slotIndex = parseInt(data.slotIndex, 10);
        if (Number.isNaN(slotIndex) || slotIndex < 0 || slotIndex >= player.inventory.length) return;

        const item = player.inventory[slotIndex];
        if (!item) return;

        // 🛡️ 安全装置：過去のアイテムに isEquipped が無ければ補正する
        if (item.isEquipped === undefined) {
            item.isEquipped = false;
        }

        const resolveRingKey = (inv) => {
            if (!inv) return null;
            const candidates = [
                inv.item_key,
                inv.itemKey,
                inv.equip_key,
                inv.equipKey,
                inv.type,
                inv.name,
                inv.code,
                inv.slug,
            ];
            for (const c of candidates) {
                if (typeof c === 'string' && c.trim() !== '') {
                    const lower = c.trim().toLowerCase();
                    if (lower === 'ring_emerald' || lower.startsWith('ring_')) {
                        return lower;
                    }
                }
            }
            const rawId = Number(inv.item_id ?? inv.itemId ?? inv.id ?? 0);
            if (rawId === 30005) return 'ring_emerald';
            return null;
        };

        const getEquipCategory = (inv) => {
            const rawId = Number(inv.item_id ?? inv.itemId ?? inv.id ?? 0);
            const tStr = String(inv.type || "").toLowerCase();
            const nStr = String(inv.name || "").toLowerCase();
            const sStr = String(inv.slotType || "").toLowerCase();
            const cStr = String(inv.category || inv.item_type || "").toLowerCase();
            const aStr = String(inv.avatar_key || inv.avatarKey || "").toLowerCase();

            const isAvatar =
                Boolean(inv.isCircleIcon) ||
                sStr === 'avatar' ||
                tStr === 'avatar' ||
                tStr.startsWith('avatar_') ||
                nStr.startsWith('avatar_') ||
                aStr.startsWith('avatar_');

            if (isAvatar) return { category: 'avatar', isEquipment: true, isAvatar: true, isRing: false };

            const isRing =
                rawId === 30005 ||
                tStr === 'ring' ||
                tStr === 'ring_emerald' ||
                tStr.startsWith('ring_') ||
                nStr === 'ring' ||
                nStr === 'ring_emerald' ||
                nStr.startsWith('ring_') ||
                cStr === 'ring' ||
                sStr === 'ring';

            if (isRing) return { category: 'ring', isEquipment: true, isAvatar: false, isRing: true };

            const isSwordEquip =
                rawId === 10035 ||
                rawId === 101 ||
                tStr === 'sword' ||
                tStr === 'weapon' ||
                tStr === 'sword_r5_07' ||
                tStr.startsWith('sword_') ||
                nStr === 'sword_r5_07' ||
                cStr === 'sword' ||
                cStr === 'weapon' ||
                sStr === 'sword' ||
                sStr === 'weapon';

            if (isSwordEquip) {
                return { category: 'sword', isEquipment: true, isAvatar: false, isRing: false };
            }

            if (rawId === 102 || tStr === 'shield' || cStr === 'shield') {
                return { category: 'shield', isEquipment: true, isAvatar: false, isRing: false };
            }

            return { category: tStr, isEquipment: false, isAvatar: false, isRing: false };
        };

        const targetInfo = getEquipCategory(item);
        const isAvatarItem = targetInfo.isAvatar;
        const isRingItem = targetInfo.isRing;
        const normalizedCategory = targetInfo.category;
        const isEquipment = targetInfo.isEquipment;

        if (!isEquipment) {
            return;
        }

        // 🌟 これから「装備しようとする」場合（現在 false / 0 で、これから true にしようとする時）
        const willEquip = !Boolean(item.isEquipped);

        if (willEquip) {
            // 同じタイプ（例: 'sword' 同士、'ring' 同士、'avatar' 同士）のアイテムがすでに装備されていたら強制的に外す
            for (const [idx, invItem] of player.inventory.entries()) {
                if (invItem && invItem.isEquipped && idx !== slotIndex) {
                    const invInfo = getEquipCategory(invItem);
                    const invCategory = invInfo.category;

                    // 同じ種類（タイプ）の装備品を見つけたら外す
                    if (invCategory === normalizedCategory) {
                        invItem.isEquipped = false;
                        console.log(`[Equip Swap] 既に装備中の同種アイテム（スロット ${idx}: ${invItem.name}）を外しました。`);

                        // 🌟 外された古い装備のデータベース側も 0 に更新する
                        if (invItem.db_id) {
                            await pool.query(
                                'UPDATE user_inventory SET is_equipped = 0 WHERE id = ?',
                                [invItem.db_id]
                            );
                            console.log(`[DB Sync] 外された古い装備（DB行ID: ${invItem.db_id}）の装備状態を 0 に更新しました。`);
                        }
                    }
                }
            }
        }

        // 🌟 フラグを反転させる（装備する ⇄ 外す）
        item.isEquipped = willEquip;

        // 指輪状態の反映・解除（クライアント側の名札装飾判定と同期）
        if (isRingItem) {
            const ringKey = willEquip ? (resolveRingKey(item) || 'ring') : null;
            player.equippedRing = ringKey;
            player.ringKey = ringKey;
            if (!player.equipped || typeof player.equipped !== 'object') {
                player.equipped = {};
            }
            player.equipped.ring = willEquip ? (ringKey || item) : null;
            if (player.equipment && typeof player.equipment === 'object') {
                player.equipment.ring = willEquip ? item : null;
            }
        }

        // アバター状態の反映・解除
        if (isAvatarItem) {
            if (willEquip) {
                const avatarKey = item.avatar_key || item.avatarKey || item.type || item.name || null;
                player.equippedAvatar = avatarKey;
                player.avatarKey = avatarKey;
                if (player.equipment && typeof player.equipment === 'object' && 'avatar' in player.equipment) {
                    player.equipment.avatar = item;
                }
            } else {
                player.equippedAvatar = null;
                player.avatarKey = null;
                player.avatarVisual = null;
                if (player.equipment && typeof player.equipment === 'object' && 'avatar' in player.equipment) {
                    player.equipment.avatar = null;
                }
            }
        }

        console.log(`[Equip] ${player.name} がスロット ${slotIndex} の ${item.name} の装備状態を ${item.isEquipped} に変更しました。`);

        // ==========================================
        // 📊 ステータス（基礎値）のベース取得
        // ==========================================
        let baseAtk = 13;
        try {
            const [atkRows] = await pool.query('SELECT atk FROM player_atk_table WHERE level = ?', [player.level]);
            if (atkRows && atkRows.length > 0) {
                baseAtk = atkRows[0].atk;
            }
        } catch (dbErr) {
            console.error('❌ 装備変更時の基礎ATK取得エラー:', dbErr);
        }

        // 🌟 プレイヤーオブジェクトのベース攻撃力を更新して保持
        player.baseAtk = baseAtk;

        // 🌟 インベントリ内で現在「装備中」のアイテムから、すべてのステータスボーナスを合計する
        let totalWeaponAtk = 0;
        let totalStr = 0;
        let totalDex = 0;
        let totalLuk = 0;
        let totalMaxHp = 0;
        let totalMaxMp = 0;

        player.inventory.forEach((invItem, idx) => {
            if (invItem && invItem.isEquipped) {
                const itemAtk = Number(invItem.atk) || Number(invItem.power) || 0;
                const itemStr = Number(invItem.str) || 0;
                const itemDex = Number(invItem.dex) || 0;
                const itemLuk = Number(invItem.luk) || 0;
                const itemHp  = Number(invItem.maxHp) || Number(invItem.hp) || 0;
                const itemMp  = Number(invItem.maxMp) || Number(invItem.mp) || 0;

                totalWeaponAtk += itemAtk;
                totalStr += itemStr;
                totalDex += itemDex;
                totalLuk += itemLuk;
                totalMaxHp += itemHp;
                totalMaxMp += itemMp;
            }
        });

        // 💡 基礎HP・MPのベース値
        // 🌟 修正：もし player.baseMaxHp が未定義なら、DBから直接ユーザーの max_hp を取得して復旧する
        if (player.baseMaxHp === undefined) {
            try {
                const [statRows] = await pool.query('SELECT max_hp FROM player_stats WHERE user_id = ?', [player.dbId]);
                if (statRows && statRows.length > 0) {
                    player.baseMaxHp = Number(statRows[0].max_hp) || 111;
                    console.log(`⚠️ [DB Recovery] player.baseMaxHp が消失していたため、DBから再取得しました: ${player.baseMaxHp}`);
                } else {
                    player.baseMaxHp = 111; // 万が一見つからない場合の最終フォールバック
                }
            } catch (dbErr) {
                console.error('❌ 装備変更時のベースHP再取得エラー:', dbErr);
                player.baseMaxHp = 111;
            }
        }
        const baseMaxHp = player.baseMaxHp;
        const baseMaxMp = player.baseMaxMp || 50;

        // ==========================================
        // 🐛 デバッグログ：装備着脱時の値チェック（値が確定したあとに表示）
        // ==========================================
        console.log(`--- [DEBUG EQUIP] アイテム名: ${item.name}, 装着状態: ${item.isEquipped} ---`);
        console.log(`算出された装備ボーナス HP (totalMaxHp): ${totalMaxHp}`);
        console.log(`ログイン時のベース HP (player.baseMaxHp): ${player.baseMaxHp}`);
        console.log(`計算される最終最大 HP (baseMaxHp + totalMaxHp): ${baseMaxHp + totalMaxHp}`);

        // 3. プレイヤーの最終ステータスを計算
        const baseStr = player.baseStr || 4;
        const baseDex = player.baseDex || 4;
        const baseLuk = player.baseLuk || 4;

        player.weaponAtk = totalWeaponAtk;
        player.atk = baseAtk + totalWeaponAtk;
        player.str = baseStr + totalStr;
        player.dex = baseDex + totalDex;
        player.luk = baseLuk + totalLuk;

        // 🌟 HPとMPの最終値を算出してプレイヤーオブジェクトに格納
        player.maxHp = baseMaxHp + totalMaxHp;
        player.maxMp = baseMaxMp + totalMaxMp;

        // 現在HPが新しい最大HPを超えていたら補正する
        if (player.hp > player.maxHp) {
            player.hp = player.maxHp;
        }

        console.log(`[Stats Updated] 最終ATK: ${player.atk}, 最大HP: ${player.maxHp} (STR: ${player.str}, DEX: ${player.dex}, LUK: ${player.luk})`);

        // 🌟 対象アイテム自体のデータベースの装備状態を更新する
        if (item.db_id) {
            await pool.query(
                'UPDATE user_inventory SET is_equipped = ? WHERE id = ?',
                [item.isEquipped ? 1 : 0, item.db_id]
            );
            console.log(`[DB Sync] スロット ${slotIndex} (DB行ID: ${item.db_id}) の装備状態を ${item.isEquipped ? 1 : 0} に更新しました。`);
        }

        // 🔄 クライアントへ最新のインベントリとステータスを送信
        socket.emit('inventory_update', player.inventory);

        // クライアント側へ合計値と内訳を一斉送信
        socket.emit('player_status_update', {
            atk: player.atk, baseAtk: baseAtk, weaponAtk: totalWeaponAtk,
            str: player.str, baseStr: baseStr, bonusStr: totalStr,
            dex: player.dex, baseDex: baseDex, bonusDex: totalDex,
            luk: player.luk, baseLuk: baseLuk, bonusLuk: totalLuk,
            maxHp: player.maxHp, baseMaxHp: baseMaxHp, bonusMaxHp: totalMaxHp,
            maxMp: player.maxMp, baseMaxMp: baseMaxMp, bonusMaxMp: totalMaxMp,
            hp: player.hp,
            equippedRing: player.equippedRing || null,
            equipped: player.equipped || null
        });

        // 🌟 チャンネルを問わず他ユーザー視点にも装備変更を反映させる
        const equippedOnly = player.inventory.filter(inv => inv && (inv.isEquipped === true || inv.is_equipped === 1));
        const otherUpdatePayload = {
            playerId: player.id || socket.id,
            socketId: socket.id,
            dbId: player.dbId || null,
            channel: player.channel || null,
            inventory: player.inventory,
            equipment: equippedOnly,
            equippedRing: player.equippedRing || null,
            equipped: player.equipped || null
        };

        socket.broadcast.emit('other_player_equip_update', otherUpdatePayload);

    } catch (e) {
        console.error(`❌ equipItemエラー: ${e.message}`);
    }
});

// ============================================================
// :::REMOVE_ACTIVE_ITEM::: 🧪 使用中アイテムの手動解除処理
// ============================================================
socket.on('remove_active_item', (data) => {
    const player = players[socket.id];
    if (!player || !player.activeItems) return;

    let removedItemName = "";

    // 💡 名前（name）が送られてきた場合は同名のものをすべて削除、indexの場合はsplice
    if (data.name) {
        removedItemName = (data.name || "").toLowerCase();
        // 重複している同名アイテムも含めてすべてスッキリ削除
        player.activeItems = player.activeItems.filter(item => (item.name || "").toLowerCase() !== removedItemName);
    } else if (typeof data.index === 'number') {
        const removed = player.activeItems.splice(data.index, 1)[0];
        if (removed) {
            removedItemName = (removed.name || "").toLowerCase();
        }
    }

    if (removedItemName) {
        // 🛡️ 1. clear（ゴッドモード）が解除された場合
        if (removedItemName === 'clear') {
            player.isInvincible = !player.isInvincible;
            const status = player.isInvincible ? "ON" : "OFF";
            if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                LOG.SUCCESS(`🛡️ ゴッドモードを ${status} にしました`);
            }
            socket.emit('player_update_godmode', { isInvincible: player.isInvincible });
        }

        // 🚀⚡ 2. speed（スピード＆ジャンプアップ系）が解除された場合、両方を元に戻す
        if (removedItemName === 'speed') {
            const defaultSpeed = 5.0;   // お使いのデフォルト速度
            const defaultJump = 15.0;   // お使いのデフォルトジャンプ力

            player.speed = defaultSpeed;
            player.jumpPower = defaultJump;

            console.log(`🚀 スピードとジャンプルの効果が解除されました！`);

            // それぞれクライアントへ通知
            socket.emit('update_player_speed', { speed: defaultSpeed });
            socket.emit('update_player_jump', { jumpPower: defaultJump });

            if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                LOG.SUCCESS(`⚡ スピード＆ジャンプアップの効果が切れました。`);
            }
        }

        // 最後にプレイヤーの最新アクティブアイテム一覧をクライアントへ同期
        socket.emit('active_items_update', player.activeItems);
    }
});

// 👥 グループ招待をクライアントから受け取ったとき
socket.on('sendGroupInvite', (data) => {
    console.log('[サーバー受信 sendGroupInvite]', {
        targetId: data && data.targetId,
        has: createdGroupPlayers.has(String(data && data.targetId ? data.targetId : ''))
    });
    const targetId = (data && data.targetId) ? String(data.targetId) : '';
    if (!targetId) return;

    // 相手がすでにグループを作成している場合は弾く
    if (createdGroupPlayers.has(targetId)) {
        socket.emit('groupInviteError', {
            targetId: targetId,
            message: '相手はすでにグループを作成しているため、招待できません。'
        });
        return;
    }

    const senderPlayer = (typeof players !== 'undefined' && players && players[socket.id]) || null;
    const senderLevel = (data && (data.senderLevel ?? data.level)) ?? (senderPlayer && senderPlayer.level) ?? null;
    const senderModelId =
        (data && data.senderModelId !== undefined && data.senderModelId !== '')
            ? data.senderModelId
            : ((data && data.model_id !== undefined && data.model_id !== '')
                ? data.model_id
                : ((senderPlayer && senderPlayer.model_id) ?? ''));

    // 相手に「グループ招待が来たよ」というイベント（receiveGroupInvite）を転送する
    io.to(targetId).emit('receiveGroupInvite', {
        senderId: socket.id, // 招待を送った人のIDを添えてあげる
        senderName: data && data.senderName ? data.senderName : ((senderPlayer && senderPlayer.name) || '誰か'),
        senderLevel: senderLevel,
        senderModelId: senderModelId
    });
});

socket.on('groupCreated', (data) => {
    const leaderId = (data && data.leaderId) ? String(data.leaderId) : '';
    const socketId = socket.id ? String(socket.id) : '';

    // プレイヤーIDとソケットIDの両方を記録しておくと、どちらで照合しても取りこぼしにくくなります
    if (leaderId) {
        createdGroupPlayers.add(leaderId);
    }
    if (socketId) {
        createdGroupPlayers.add(socketId);
    }

    console.log('グループ作成を記録:', { leaderId, socketId, all: Array.from(createdGroupPlayers) });
});

socket.on('groupLeft', (data) => {
    const playerId = (data && data.playerId) ? String(data.playerId) : '';
    const socketId = socket.id ? String(socket.id) : '';
    const groupId = (data && data.groupId) ? String(data.groupId) : null;

    if (playerId) {
        createdGroupPlayers.delete(playerId);
    }
    if (socketId) {
        createdGroupPlayers.delete(socketId);
    }

    socket.broadcast.emit('groupMemberLeft', {
        playerId: playerId || socketId,
        groupId: groupId,
        disbanded: Boolean(data && data.disbanded)
    });

    console.log('グループ離脱を記録:', {
        playerId,
        socketId,
        all: Array.from(createdGroupPlayers)
    });
});

// 🔄 交換申し込みをクライアントから受け取ったとき
/*
socket.on('sendTradeRequest', (data) => {
    if (data.targetId) {
        // 🌟 サーバー側が保持している送信者（自分）のデータを安全に引く
        const senderPlayer = players[socket.id];

        io.to(data.targetId).emit('receiveTradeRequest', {
            senderId: socket.id,
            senderName: senderPlayer ? senderPlayer.name : (data.senderName || "プレイヤー"),
            model_id: senderPlayer ? senderPlayer.model_id : (data.model_id || 0), // サーバー側を優先、なければデータから
            charVar: senderPlayer ? senderPlayer.charVar : (data.charVar || 1)     // サーバー側を優先、なければデータから
        });
    }
});
*/

// ⭕ グループ招待受諾の返信を処理する場合
socket.on('acceptGroupInvite', (data) => {
    if (data && data.targetId) {
        const accepterId = (data.accepterId) ? String(data.accepterId) : socket.id;
        const accepterName = data.accepterName || "メンバー";

        io.to(data.targetId).emit('groupInviteAccepted', {
            accepterId: accepterId,
            accepterName: accepterName
        });
    }
});

// ❌ グループ招待拒否の返信を処理する場合
socket.on('rejectGroupInvite', (data) => {
    if (data.targetId) {
        io.to(data.targetId).emit('groupInviteRejected', {
            // 必要に応じて拒否されたことを通知
        });
    }
});

// 交換受諾の返信を転送
/*
socket.on('acceptTradeRequest', (data) => {
    if (data.targetId) {
        const acceptingPlayer = players[socket.id]; // 承諾した人（自分）のデータ
        
        // 招待した側（targetId）へ、承諾した人のデータを送る
        io.to(data.targetId).emit('tradeRequestAccepted', {
            name: acceptingPlayer ? acceptingPlayer.name : "相手",
            model_id: acceptingPlayer ? acceptingPlayer.model_id : 0,
            charVar: acceptingPlayer ? acceptingPlayer.charVar : 1
        });
    }
});
*/

// 交換拒否の返信を転送
socket.on('rejectTradeRequest', (data) => {
    if (data.targetId) {
        io.to(data.targetId).emit('tradeRequestRejected', {});
    }
});

// プレイヤーがトレード枠を更新したとき
/*
socket.on('updateTradeOffer', (data) => {
    // 相手のソケットIDや、同じトレードルームにいる相手を探して送信する
    // ※ 現在のルーム管理の仕組みに合わせて書き換えてください
    const partnerSocketId = getTradePartnerSocketId(socket.id); // 例: 相手のIDを取得する関数
    
    if (partnerSocketId) {
        // 相手にだけ「syncOpponentTrade」というイベントでデータを飛ばす
        io.to(partnerSocketId).emit('syncOpponentTrade', {
            tradeSlots: data.tradeSlots
        });
        console.log(`[Server] トレード枠の更新を相手 (${partnerSocketId}) に送信しました`);
    }
});
*/

// サーバー側のイメージ
socket.on('request_idle_heal', () => {
    // 🌟 例1: playersオブジェクトから socket.id で取得する場合
    const player = players[socket.id]; 
    
    // 🌟 例2: もし socket に直接プレイヤーが紐づいているならこちらの場合もあります
    // const player = socket.player;

    if (!player) return; // プレイヤーが見つからなければ何もしない

    player.hp += 1;
    if (player.hp > player.maxHp) {
        player.hp = player.maxHp;
    }
    
    // クライアントへ送信
    socket.emit('player_healed', {
        hp: player.hp,
        healAmount: 1
    });
});

// ============================================================
// 🤝 フレンドシステム関連の Socket.io イベント
// ============================================================

// ============================================================
// 1. フレンド申請を送る処理
// ============================================================
socket.on('send_friend_request', async (data) => {
    console.log("==========================================");
    console.log("🔍 [DEBUG] 1. 'send_friend_request' 受信 (socket.id:", socket.id, ")");

    try {
        const senderPlayer = players[socket.id];
        if (!senderPlayer) {
            console.error("❌ [ERROR] players[socket.id] が見つかりません（未ログイン状態）");
            socket.emit('friend_response', { success: false, message: 'ログイン情報が確認できません。' });
            return;
        }

        const senderId = senderPlayer.dbId; 
        const senderUsername = senderPlayer.name;

        console.log(`🔍 [DEBUG] 送信者 -> dbId: ${senderId}, name: ${senderUsername}`);

        if (!senderId || !senderUsername) {
            socket.emit('friend_response', { success: false, message: 'ユーザー情報が不完全です。' });
            return;
        }

        const targetUsername = data.targetUsername ? data.targetUsername.trim() : '';
        console.log(`🔍 [DEBUG] 宛先ターゲット名: [${targetUsername}]`);

        if (!targetUsername) {
            socket.emit('friend_response', { success: false, message: '相手のユーザー名を入力してください。' });
            return;
        }

        if (targetUsername === senderUsername) {
            socket.emit('friend_response', { success: false, message: '自分自身にフレンド申請は送れません。' });
            return;
        }

        // 宛先ユーザー検索
        const [targetRows] = await pool.query('SELECT id, username FROM users WHERE username = ?', [targetUsername]);
        console.log(`🔍 [DEBUG] ユーザー検索結果:`, targetRows);

        if (targetRows.length === 0) {
            console.log(`⚠️ [DEBUG] 指定したユーザーが見つからないため中断します`);
            socket.emit('friend_response', { success: false, message: '指定したユーザーが見つかりません。' });
            return;
        }
        const receiverId = targetRows[0].id;
        console.log(`🔍 [DEBUG] 宛先 receiverId: ${receiverId}`);

        // 既存関係チェック
        const [existing] = await pool.query(
            `SELECT * FROM friendships 
             WHERE (sender_id = ? AND receiver_id = ?) 
                OR (sender_id = ? AND receiver_id = ?)`,
            [senderId, receiverId, receiverId, senderId]
        );
        console.log(`🔍 [DEBUG] 既存のフレンド関係チェック結果:`, existing);

        if (existing.length > 0) {
            const rel = existing[0];
            console.log(`⚠️ [DEBUG] すでに何らかの関係が存在します (status: ${rel.status})`);
            if (rel.status === 'accepted') {
                socket.emit('friend_response', { success: false, message: 'すでにフレンド登録されています。' });
            } else {
                socket.emit('friend_response', { success: false, message: 'すでにフレンド申請中、または保留中の関係があります。' });
            }
            return;
        }

        console.log(`🔍 [DEBUG] データベースに新規申請をインサートします...`);
        await pool.query(
            'INSERT INTO friendships (sender_id, receiver_id, status) VALUES (?, ?, ?)',
            [senderId, receiverId, 'pending']
        );

        socket.emit('friend_response', { success: true, message: `${targetUsername} さんにフレンド申請を送りました！` });

        // 宛先のオンライン判定と通知送信
        const receiverSocketId = activeLogins[receiverId];
        console.log(`🔍 [DEBUG] activeLogins 確認 -> receiverId(${receiverId}) の socketId:`, receiverSocketId);

        if (receiverSocketId) {
            io.to(receiverSocketId).emit('friend_request_received', {
                senderId: senderId,
                senderUsername: senderUsername
            });
            console.log(`🚀 相手 (${receiverSocketId}) へフレンド申請通知を送信しました！`);
        } else {
            console.log(`⚠️ 相手 (${targetUsername}) はオフライン（activeLoginsにいません）`);
        }
        console.log("==========================================");

    } catch (err) {
        console.error('❌ フレンド申請エラー:', err);
        socket.emit('friend_response', { success: false, message: 'フレンド申請の送信に失敗しました。' });
    }
});


// ============================================================
// 1. フレンド申請を「承認」する処理
// ============================================================
socket.on('accept_friend_request', async (data) => {
    try {
        const receiverPlayer = players[socket.id];
        if (!receiverPlayer) {
            console.error("❌ [ERROR] 承認時: players[socket.id] が見つかりません（未ログイン状態）");
            socket.emit('friend_response', { success: false, message: 'ログイン情報が確認できません。' });
            return;
        }

        const userId = receiverPlayer.dbId; // 承認する側（自分）のDB ID
        const currentUsername = receiverPlayer.name; // 自分の名前
        const senderId = data.senderId; // 申請を送ってきた人のDB ID

        if (!userId) {
            socket.emit('friend_response', { success: false, message: 'ユーザー情報が不完全です。' });
            return;
        }

        // 自分宛ての 'pending' な申請が存在するか確認
        const [rows] = await pool.query(
            'SELECT * FROM friendships WHERE sender_id = ? AND receiver_id = ? AND status = ?',
            [senderId, userId, 'pending']
        );

        if (rows.length === 0) {
            socket.emit('friend_response', { success: false, message: '有効なフレンド申請が見つかりません。' });
            return;
        }

        // ステータスを 'accepted' に更新
        await pool.query(
            'UPDATE friendships SET status = ? WHERE sender_id = ? AND receiver_id = ?',
            ['accepted', senderId, userId]
        );

        socket.emit('friend_response', { success: true, message: 'フレンド申請を承認しました！' });
        console.log(`✨ フレンド承認成功: user(${userId}) と sender(${senderId}) がフレンドになりました`);

        // 🌟 自分のフレンドリストを強制リフレッシュ
        socket.emit('refresh_friend_list');

        // 申請者側もオンラインなら、リアルタイムでフレンド成立を通知・更新させる
        const senderSocketId = activeLogins[senderId];
        if (senderSocketId) {
            io.to(senderSocketId).emit('friend_request_accepted', {
                friendId: userId,
                friendUsername: currentUsername
            });
            io.to(senderSocketId).emit('refresh_friend_list'); // 相手のリストも更新させる
            console.log(`🚀 申請者 (${senderSocketId}) へフレンド成立通知とリスト更新を送信しました！`);
        }

    } catch (err) {
        console.error('❌ フレンド承認エラー:', err);
        socket.emit('friend_response', { success: false, message: 'フレンドの承認に失敗しました。' });
    }
});

// ============================================================
// 2. フレンド申請を「拒否」する処理
// ============================================================
socket.on('reject_friend_request', async (data) => {
    try {
        const receiverPlayer = players[socket.id];
        if (!receiverPlayer) return;

        const receiverId = receiverPlayer.dbId;
        const senderId = data.senderId;

        // データベース上の 'pending' レコードを削除する
        await pool.query(
            `DELETE FROM friendships 
             WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'`,
            [senderId, receiverId]
        );

        socket.emit('friend_response', { success: true, message: 'フレンド申請を拒否しました。' });
        console.log(`🗑️ フレンド申請が拒否されたため、DBから削除しました (sender: ${senderId} -> receiver: ${receiverId})`);

        // 🌟 自分のフレンドリストをリフレッシュ
        socket.emit('refresh_friend_list');

        // 相手（送信者）もログインしていればリストを更新させる
        const senderSocketId = activeLogins[senderId];
        if (senderSocketId) {
            io.to(senderSocketId).emit('refresh_friend_list');
        }

    } catch (err) {
        console.error('❌ フレンド申請拒否エラー:', err);
        socket.emit('friend_response', { success: false, message: 'フレンド申請の拒否に失敗しました。' });
    }
});

// ============================================================
// 3. 自分で送った申請を「取消（キャンセル）」する処理 【新設】
// ============================================================
socket.on('cancel_friend_request', async (data) => {
    try {
        const senderPlayer = players[socket.id];
        if (!senderPlayer) {
            console.error("❌ [ERROR] 取消時: players[socket.id] が見つかりません（未ログイン状態）");
            socket.emit('friend_response', { success: false, message: 'ログイン情報が確認できません。' });
            return;
        }

        const senderId = senderPlayer.dbId; // 取消す側（自分 = 送信者）のDB ID
        const receiverId = data.receiverId; // 申請の宛先だった相手のDB ID

        if (!senderId || !receiverId) {
            socket.emit('friend_response', { success: false, message: 'ユーザー情報が不完全です。' });
            return;
        }

        // 自分（sender_id）から相手（receiver_id）への 'pending' な申請が存在するか確認＆削除
        const [result] = await pool.query(
            `DELETE FROM friendships 
             WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'`,
            [senderId, receiverId]
        );

        if (result.affectedRows === 0) {
            socket.emit('friend_response', { success: false, message: '該当する送信中の申請が見つかりません。' });
            return;
        }

        socket.emit('friend_response', { success: true, message: 'フレンド申請を取り消しました。' });
        console.log(`🗑️ 申請取消成功: sender(${senderId}) から receiver(${receiverId}) への申請を削除しました`);

        // 🌟 自分のフレンドリストをリフレッシュ
        socket.emit('refresh_friend_list');

        // 相手（受信予定だった側）もオンラインならリストを更新させる
        const receiverSocketId = activeLogins[receiverId];
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('refresh_friend_list');
            console.log(`🚀 相手 (${receiverSocketId}) のフレンドリスト更新通知を送信しました！`);
        }

    } catch (err) {
        console.error('❌ フレンド申請取消エラー:', err);
        socket.emit('friend_response', { success: false, message: 'フレンド申請の取消に失敗しました。' });
    }
});

// ============================================================
// 3. フレンド一覧・申請一覧を取得する処理（装備・ステータス完全対応版）
// ============================================================
socket.on('get_friend_list', async () => {
    try {
        const player = players[socket.id];
        if (!player) return;
        const userId = player.dbId;

        if (!userId) return;

        // 1. friendships テーブルからフレンド関係の行を取得
        const [friendRows] = await pool.query(
            `SELECT f.*, 
                    u1.username AS sender_username, 
                    u2.username AS receiver_username
               FROM friendships f
          LEFT JOIN users u1 ON f.sender_id = u1.id
          LEFT JOIN users u2 ON f.receiver_id = u2.id
              WHERE f.sender_id = ? OR f.receiver_id = ?`,
            [userId, userId]
        );

        const friends = [];
        const pendingRequests = [];

        for (const row of friendRows) {
            const isSender = (row.sender_id === userId);
            const otherId = isSender ? row.receiver_id : row.sender_id;

            if (row.status === 'accepted') {
                const onlineSocketId = activeLogins[otherId];
                const onlinePlayer = onlineSocketId ? players[onlineSocketId] : null;

                // 2. 相手の users テーブルのデータ（username, fame）を取得
                let dbUser = {};
                try {
                    const [userRows] = await pool.query(
                        `SELECT username, fame FROM users WHERE id = ? LIMIT 1`,
                        [otherId]
                    );
                    if (userRows && userRows.length > 0) {
                        dbUser = userRows[0];
                    }
                } catch (e) {
                    console.warn(`⚠️ ユーザーID ${otherId} の users 情報取得失敗:`, e.message);
                }

                // 3. 相手の player_stats テーブルのデータ（level, model_idなど）を取得
                let dbStats = {};
                try {
                    const [statsRows] = await pool.query(
                        `SELECT * FROM player_stats WHERE user_id = ? LIMIT 1`,
                        [otherId]
                    );
                    if (statsRows && statsRows.length > 0) {
                        dbStats = statsRows[0];
                    }
                } catch (e) {
                    console.warn(`⚠️ ユーザーID ${otherId} の player_stats 取得失敗:`, e.message);
                }

                // 4. 🌟 user_inventory と equipment_instances を結合して、装備中の詳細データを完全取得
                let equippedItems = [];
                try {
                    const [equipRows] = await pool.query(
                        `SELECT 
                            ui.item_type, 
                            ui.item_id, 
                            ui.equipment_id, 
                            ui.is_equipped,
                            ei.id AS instance_id,
                            ei.name,
                            ei.display_name,
                            ei.image_name,
                            ei.category,
                            ei.lv,
                            ei.str,
                            ei.dex,
                            ei.int,
                            ei.luk,
                            ei.maxHp,
                            ei.maxMp,
                            ei.atk,
                            ei.matk,
                            ei.def,
                            ei.moveSpeed,
                            ei.jumpPower,
                            ei.atkSpeed,
                            ei.star,
                            ei.maxStar,
                            ei.totalFirstStats,
                            ei.totalALLStats
                         FROM user_inventory ui
                    LEFT JOIN equipment_instances ei ON ui.equipment_id = ei.id
                        WHERE ui.user_id = ? AND ui.is_equipped = 1`,
                        [otherId]
                    );
                    equippedItems = equipRows || [];
                } catch (e) {
                    console.warn(`⚠️ ユーザーID ${otherId} の装備情報取得失敗:`, e.message);
                }

                // 5. 🌟 player_monster_cards からフレンドのカードコレクション情報を取得
                let friendCardCollection = {};
                try {
                    const [cardRows] = await pool.query(
                        `SELECT monster_id, card_rank, count, unlocked 
                         FROM player_monster_cards 
                         WHERE user_id = ?`,
                        [otherId]
                    );

                    if (cardRows && cardRows.length > 0) {
                        cardRows.forEach(cRecord => {
                            const mId = cRecord.monster_id; // 例: "monster1", "monster5"
                            const r = cRecord.card_rank;    // 例: 1〜6

                            if (!friendCardCollection[mId]) {
                                friendCardCollection[mId] = {};
                            }
                            friendCardCollection[mId][r] = {
                                unlocked: cRecord.unlocked === 1 || cRecord.unlocked === true,
                                count: cRecord.count || 0
                            };
                        });
                    }
                } catch (e) {
                    console.warn(`⚠️ ユーザーID ${otherId} のカードコレクション取得失敗:`, e.message);
                }

                // 名前の決定（username と name の両方に同じ値をセットして「Player」化を防ぐ）
                const otherName = dbUser.username || (isSender ? row.receiver_name : row.sender_name) || `User#${otherId}`;

                friends.push({
                    id: otherId,
                    username: otherName,
                    name: otherName, // 🌟 クライアント側の「Player」表示バグ防止用
                    isOnline: !!onlinePlayer,
                    channel: onlinePlayer ? (onlinePlayer.channel || 1) : 1,
                    // オンラインならその情報、オフラインならDBから取得した値を優先
                    level: onlinePlayer ? (onlinePlayer.level || 1) : (dbStats.level || 1),
                    model_id: onlinePlayer ? onlinePlayer.model_id : (dbStats.model_id !== undefined ? dbStats.model_id : -1),
                    popularity: onlinePlayer ? (onlinePlayer.popularity || onlinePlayer.fame || 0) : (dbUser.fame || 0),
                    guild: onlinePlayer ? (onlinePlayer.guild || "無所属") : (dbStats.guild || "無所属"),
                    playTime: dbStats.playTime || 0,
                    community: dbStats.community || "未加入",
                    homepage: dbStats.homepage || "",
                    history: dbStats.history || "",
                    contributions: dbStats.contributions || "",
                    // 🌟 装備中アイテムのインスタンス詳細リストをプロフィールに引き渡す
                    equipment: equippedItems,
                    // 🌟 プレイヤーのカードコレクションデータを引き渡す（オンラインならリアルタイム、オフラインならDBから）
                    playerCardCollection: onlinePlayer ? onlinePlayer.cardCollection : friendCardCollection
                });
            } else if (row.status === 'pending') {
                const otherName = isSender ? (row.receiver_name || `User#${row.receiver_id}`) : (row.sender_name || `User#${row.sender_id}`);
                if (!isSender) {
                    pendingRequests.push({
                        type: 'received',
                        senderId: row.sender_id,
                        username: otherName,
                        name: otherName,
                        created_at: row.created_at
                    });
                } else {
                    pendingRequests.push({
                        type: 'sent',
                        receiverId: row.receiver_id,
                        username: otherName,
                        name: otherName,
                        created_at: row.created_at
                    });
                }
            }
        }

        socket.emit('friend_list_data', {
            success: true,
            friends: friends,
            pendingRequests: pendingRequests
        });

    } catch (err) {
        console.error('❌ フレンド一覧取得エラー:', err);
        socket.emit('friend_response', { success: false, message: 'フレンド情報の取得に失敗しました。' });
    }
});

// ============================================================
// ⭐ 人気度（Fame）を上げる処理（1日1回制限付き）
// ============================================================
socket.on('increase_fame', async (data) => {
    try {
        const player = players[socket.id];
        if (!player) return;

        const myDbId = player.dbId; // 自分のDB ID
        const targetSocketId = data.targetId; // クライアントから送られてきた相手のsocket.id

        // 1. オンラインのプレイヤーリストから相手の情報を取得
        const targetPlayer = players[targetSocketId];
        if (!targetPlayer) {
            socket.emit('fame_response', { success: false, message: '対象のプレイヤーが見つかりません（オフラインの可能性）' });
            return;
        }

        const targetDbId = targetPlayer.dbId; // 相手のデータベース上のID

        // 2. 自分自身には上げられない
        if (myDbId === targetDbId) {
            socket.emit('fame_response', { success: false, message: '自分自身に人気度は上げられません。' });
            return;
        }

        // 🌟 3. 【追加】今日（直近24時間以内、または同日）すでにこの相手に人気度を上げていないかチェック
        // ※ ここでは「過去24時間以内」に同じ相手に送っていないかをチェックするクエリの例です
        const [existingLogs] = await pool.query(
            `SELECT * FROM fame_logs 
              WHERE giver_id = ? AND receiver_id = ? 
                AND created_at >= NOW() - INTERVAL 1 DAY`,
            [myDbId, targetDbId]
        );

        if (existingLogs.length > 0) {
            socket.emit('fame_response', { success: false, message: 'このプレイヤーには、本日の人気度をすでに上げています。' });
            return;
        }

        // 4. データベースから最新の情報を取得
        const [targetRows] = await pool.query('SELECT id, username, fame FROM users WHERE id = ?', [targetDbId]);
        if (targetRows.length === 0) {
            socket.emit('fame_response', { success: false, message: '対象のプレイヤーデータがデータベースに見つかりません。' });
            return;
        }

        // 5. データベースの fame を +1 更新
        await pool.query('UPDATE users SET fame = fame + 1 WHERE id = ?', [targetDbId]);
        
        // 🌟 6. 【追加】履歴テーブル（fame_logs）に今回の記録を保存する
        await pool.query(
            'INSERT INTO fame_logs (giver_id, receiver_id) VALUES (?, ?)',
            [myDbId, targetDbId]
        );

        const newFame = targetRows[0].fame + 1;

        // 本人へ成功を通知
        socket.emit('fame_response', { 
            success: true, 
            message: `${targetRows[0].username} の人気度を上げました！ (現在: ${newFame})` 
        });

        // 7. 相手がオンラインならリアルタイムで通知を送る
        io.to(targetSocketId).emit('fame_increased', {
            fromUsername: player.name,
            newFame: newFame
        });

        console.log(`⭐ 人気度アップ成功: ${player.name} -> ${targetRows[0].username} (Fame: ${newFame})`);

    } catch (err) {
        console.error('❌ 人気度アップエラー:', err);
        socket.emit('fame_response', { success: false, message: '人気度の変更に失敗しました。' });
    }
});

socket.on('sync_photo_drop_src', (payload) => {
    if (!payload || !payload.itemId || !payload.photo_src) return;
    const player = players[socket.id];
    const chId = (player && player.channel) ? player.channel : 1;
    const list = droppedItems[chId];
    if (!Array.isArray(list)) return;

    const target = list.find(it => it && String(it.id) === String(payload.itemId) && !it.isPickedUp);
    if (target) {
        target.photo_src = payload.photo_src;
        if (payload.photo_name) target.name = payload.photo_name;
        if (payload.photo_id) target.photo_id = payload.photo_id;
    }
});

socket.on("create_page", async (payload, callback) => {
  console.log("[SERVER] create_page 受信:", payload);

  try {
    const { page_name, page_reading, is_public } = payload ?? {};

    if (typeof page_name !== "string" || page_name.trim() === "") {
      const errMsg = "page_name は必須です";
      if (typeof callback === "function") callback({ ok: false, message: errMsg });
      return;
    }

    const cleanTitle = page_name.trim();
    const cleanReading =
      typeof page_reading === "string" && page_reading.trim() !== ""
        ? page_reading.trim()
        : null;
    const publicFlag =
      is_public === 0 || is_public === false || is_public === "0" ? 0 : 1;

    // varchar(32) に収まる一意の page_id を生成（重複時は念のため再生成）
    let insertedId = null;
    let generatedPageId = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      generatedPageId = crypto.randomBytes(12).toString("hex"); // 24文字
      try {
        const sql = `
          INSERT INTO wiki_pages (page_id, title, reading, is_public)
          VALUES (?, ?, ?, ?)
        `;
        const [result] = await pool.execute(sql, [
          generatedPageId,
          cleanTitle,
          cleanReading,
          publicFlag,
        ]);
        insertedId = result.insertId;
        break;
      } catch (dbErr) {
        if (dbErr?.code === "ER_DUP_ENTRY" && attempt < 2) {
          continue;
        }
        throw dbErr;
      }
    }

    console.log("[SERVER] INSERT 成功:", { id: insertedId, page_id: generatedPageId });

    const response = {
      ok: true,
      id: insertedId,
      page_id: generatedPageId,
      data: {
        page_id: generatedPageId,
        title: cleanTitle,
        reading: cleanReading,
        is_public: publicFlag,
      },
    };

    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("create_page_result", response);
    }
  } catch (err) {
    console.error("[SERVER] create_page INSERT エラー:", err);
    const errResponse = { ok: false, message: "DB登録中にエラーが発生しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("create_page_result", errResponse);
    }
  }
});

socket.on("list_pages", async (_payload, callback) => {
  try {
    const sql = `
      SELECT
        id,
        page_id,
        title,
        reading,
        is_public,
        status,
        rank_code,
        total_pt,
        comment_pt,
        frame_no,
        power_val,
        favorite_count,
        donation_yen,
        subtitle,
        sub_author_id,
        author_id,
        logo_text,
        label_text,
        photo_id,
        frame_color,
        insert_col1,
        insert_col2,
        last_extended_at,
        created_at,
        updated_at
      FROM wiki_pages
      ORDER BY id DESC
      LIMIT 200
    `;
    const [rows] = await pool.query(sql);

    if (typeof callback === "function") {
      callback({ ok: true, pages: rows });
    } else {
      socket.emit("list_pages_result", { ok: true, pages: rows });
    }
  } catch (err) {
    console.error("[SERVER] list_pages エラー:", err);
    if (typeof callback === "function") {
      callback({ ok: false, message: "ページ一覧の取得に失敗しました" });
    } else {
      socket.emit("list_pages_result", { ok: false, message: "ページ一覧の取得に失敗しました" });
    }
  }
});

socket.on("create_column", async (payload, callback) => {
  console.log("[SERVER] create_column 受信:", payload);

  try {
    const { title, reading, category, is_public, body } = payload ?? {};

    if (typeof title !== "string" || title.trim() === "") {
      const errMsg = "title は必須です";
      if (typeof callback === "function") callback({ ok: false, message: errMsg });
      return;
    }

    const cleanTitle = title.trim();
    const cleanReading =
      typeof reading === "string" && reading.trim() !== ""
        ? reading.trim()
        : null;
    const cleanCategory =
      typeof category === "string" && category.trim() !== ""
        ? category.trim()
        : null;
    const publicFlag =
      is_public === 0 || is_public === false || is_public === "0" ? 0 : 1;
    const cleanBody = typeof body === "string" ? body : "";

    // varchar(32) に収まる一意の column_id を生成（重複時は念のため再生成）
    let insertedId = null;
    let generatedColumnId = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      generatedColumnId = `col_${crypto.randomBytes(10).toString("hex")}`; // 24文字
      try {
        const sql = `
          INSERT INTO wiki_columns (column_id, title, reading, category, is_public, body)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await pool.execute(sql, [
          generatedColumnId,
          cleanTitle,
          cleanReading,
          cleanCategory,
          publicFlag,
          cleanBody,
        ]);
        insertedId = result.insertId;
        break;
      } catch (dbErr) {
        if (dbErr?.code === "ER_DUP_ENTRY" && attempt < 2) {
          continue;
        }
        throw dbErr;
      }
    }

    console.log("[SERVER] コラム INSERT 成功:", {
      id: insertedId,
      column_id: generatedColumnId,
    });

    const response = {
      ok: true,
      id: insertedId,
      column_id: generatedColumnId,
      data: {
        id: insertedId,
        column_id: generatedColumnId,
        title: cleanTitle,
        reading: cleanReading,
        category: cleanCategory,
        is_public: publicFlag,
        body: cleanBody,
      },
    };

    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("create_column_result", response);
    }
  } catch (err) {
    console.error("[SERVER] create_column INSERT エラー:", err);
    const errResponse = { ok: false, message: "DB登録中にエラーが発生しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("create_column_result", errResponse);
    }
  }
});

socket.on("list_columns", async (_payload, callback) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
         id,
         column_id,
         title,
         reading,
         category,
         is_public,
         status,
         author_id,
         total_pt,
         created_at,
         updated_at
       FROM wiki_columns
       ORDER BY id DESC
       LIMIT 200`
    );

    const response = { ok: true, columns: rows };
    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("list_columns_result", response);
    }
  } catch (err) {
    console.error("[SERVER] list_columns エラー:", err);
    const errResponse = { ok: false, message: "コラム一覧の取得に失敗しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("list_columns_result", errResponse);
    }
  }
});

socket.on("create_series", async (payload, callback) => {
  try {
    const { title, reading, category, is_public, description } = payload ?? {};

    if (typeof title !== "string" || title.trim() === "") {
      callback?.({ ok: false, message: "title は必須です" });
      return;
    }

    const cleanTitle = title.trim();
    const cleanReading =
      typeof reading === "string" && reading.trim() !== ""
        ? reading.trim()
        : null;
    const cleanCategory =
      typeof category === "string" && category.trim() !== ""
        ? category.trim()
        : null;
    const publicFlag =
      is_public === 0 || is_public === false || is_public === "0" ? 0 : 1;
    const cleanDesc = typeof description === "string" ? description : "";

    let insertedId = null;
    let generatedSeriesId = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      generatedSeriesId = `ser_${crypto.randomBytes(10).toString("hex")}`; // 24文字
      try {
        const sql = `
          INSERT INTO wiki_series (series_id, title, reading, category, is_public, description)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await pool.execute(sql, [
          generatedSeriesId,
          cleanTitle,
          cleanReading,
          cleanCategory,
          publicFlag,
          cleanDesc,
        ]);
        insertedId = result.insertId;
        break;
      } catch (dbErr) {
        if (dbErr?.code === "ER_DUP_ENTRY" && attempt < 2) {
          continue;
        }
        throw dbErr;
      }
    }

    const response = {
      ok: true,
      id: insertedId,
      series_id: generatedSeriesId,
      data: {
        id: insertedId,
        series_id: generatedSeriesId,
        title: cleanTitle,
        reading: cleanReading,
        category: cleanCategory,
        is_public: publicFlag,
        description: cleanDesc,
      },
    };

    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("create_series_result", response);
    }
  } catch (err) {
    console.error("[SERVER] create_series INSERT エラー:", err);
    const errResponse = { ok: false, message: "DB登録中にエラーが発生しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("create_series_result", errResponse);
    }
  }
});

socket.on("list_series", async (_payload, callback) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
         id,
         series_id,
         title,
         reading,
         category,
         is_public,
         status,
         author_id,
         total_pt,
         created_at,
         updated_at
       FROM wiki_series
       ORDER BY id DESC
       LIMIT 200`
    );

    const response = { ok: true, series: rows };
    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("list_series_result", response);
    }
  } catch (err) {
    console.error("[SERVER] list_series エラー:", err);
    const errResponse = { ok: false, message: "シリーズ一覧の取得に失敗しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("list_series_result", errResponse);
    }
  }
});

socket.on("create_image", async (payload, callback) => {
  try {
    const {
      title,
      file_name,
      mime_type,
      width,
      height,
      image_data,
      image_url,
      storage_type,
      is_public,
    } = payload ?? {};

    const allowedMimes = ["image/png", "image/jpeg", "image/webp"];
    const cleanMime = allowedMimes.includes(mime_type) ? mime_type : "image/png";

    const cleanTitle =
      typeof title === "string" && title.trim() !== ""
        ? title.trim()
        : (typeof file_name === "string" && file_name.trim() !== ""
            ? file_name.trim()
            : "無題の画像");

    const cleanFileName =
      typeof file_name === "string" && file_name.trim() !== ""
        ? file_name.trim()
        : null;

    const cleanWidth = Number.isFinite(Number(width)) && Number(width) > 0
      ? Math.round(Number(width))
      : 512;
    const cleanHeight = Number.isFinite(Number(height)) && Number(height) > 0
      ? Math.round(Number(height))
      : 512;

    const publicFlag =
      is_public === 0 || is_public === false || is_public === "0" ? 0 : 1;

    const mode = storage_type === "file" ? "file" : "data_url";
    const cleanUrl =
      typeof image_url === "string" && image_url.trim() !== ""
        ? image_url.trim()
        : null;
    const cleanData =
      typeof image_data === "string" && image_data.trim() !== ""
        ? image_data.trim()
        : null;

    if (mode === "data_url") {
      if (!cleanData || !cleanData.startsWith("data:image/")) {
        callback?.({ ok: false, message: "有効な画像データ（Data URL）がありません" });
        return;
      }
      // 概算バイト数チェック（Base64長 * 3/4、上限 5MB 目安）
      const base64Part = cleanData.split(",")[1] || "";
      const approxBytes = Math.floor((base64Part.length * 3) / 4);
      if (approxBytes > 5 * 1024 * 1024) {
        callback?.({ ok: false, message: "画像サイズが大きすぎます（5MB以下にしてください）" });
        return;
      }
    } else if (!cleanUrl) {
      callback?.({ ok: false, message: "画像URLまたは保存パスが必要です" });
      return;
    }

    let fileSizeBytes = null;
    if (cleanData && cleanData.includes(",")) {
      const b64 = cleanData.split(",")[1];
      fileSizeBytes = Math.floor((b64.length * 3) / 4);
    }

    // socket認証情報などから作成者IDを取得できる場合は適宜反映
    const authorId =
      socket.user?.id || socket.user?.user_id || socket.data?.userId || null;

    let insertedId = null;
    let generatedImageId = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      generatedImageId = `img_${crypto.randomBytes(10).toString("hex")}`; // 24文字
      try {
        const sql = `
          INSERT INTO wiki_images (
            image_id,
            title,
            file_name,
            mime_type,
            width,
            height,
            file_size_bytes,
            storage_type,
            image_url,
            image_data,
            is_public,
            status,
            author_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
        `;

        const [result] = await pool.execute(sql, [
          generatedImageId,
          cleanTitle,
          cleanFileName,
          cleanMime,
          cleanWidth,
          cleanHeight,
          fileSizeBytes,
          mode,
          cleanUrl,
          mode === "data_url" ? cleanData : null,
          publicFlag,
          authorId,
        ]);

        insertedId = result.insertId;
        break;
      } catch (dbErr) {
        if (dbErr?.code === "ER_DUP_ENTRY" && attempt < 2) {
          continue;
        }
        throw dbErr;
      }
    }

    const response = {
      ok: true,
      id: insertedId,
      image_id: generatedImageId,
      data: {
        id: insertedId,
        image_id: generatedImageId,
        title: cleanTitle,
        file_name: cleanFileName,
        mime_type: cleanMime,
        width: cleanWidth,
        height: cleanHeight,
        file_size_bytes: fileSizeBytes,
        storage_type: mode,
        image_url: cleanUrl,
        is_public: publicFlag,
        status: "published",
        author_id: authorId,
      },
    };

    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("create_image_result", response);
    }
  } catch (err) {
    console.error("[SERVER] create_image INSERT エラー:", err);
    const errResponse = { ok: false, message: "画像DB登録中にエラーが発生しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("create_image_result", errResponse);
    }
  }
});

socket.on("list_images", async (payload, callback) => {
  try {
    const isPublicFilter =
      payload?.is_public === 0 || payload?.is_public === 1
        ? Number(payload.is_public)
        : null;
    const keyword =
      typeof payload?.keyword === "string" ? payload.keyword.trim() : "";
    const likePattern = keyword ? `%${keyword}%` : null;

    const sql = `
      SELECT
        id,
        image_id,
        title,
        file_name,
        mime_type,
        width,
        height,
        file_size_bytes,
        storage_type,
        image_url,
        image_data,
        is_public,
        status,
        author_id,
        created_at,
        updated_at
      FROM wiki_images
      WHERE (? IS NULL OR is_public = ?)
        AND (
          ? IS NULL
          OR title LIKE ?
          OR file_name LIKE ?
          OR image_id LIKE ?
          OR author_id LIKE ?
        )
      ORDER BY id DESC
      LIMIT 200
    `;

    const [rows] = await pool.execute(sql, [
      isPublicFilter,
      isPublicFilter,
      likePattern,
      likePattern,
      likePattern,
      likePattern,
      likePattern,
    ]);

    const response = { ok: true, images: rows };
    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("list_images_result", response);
    }
  } catch (err) {
    console.error("[SERVER] list_images エラー:", err);
    const errResponse = { ok: false, message: "画像一覧の取得に失敗しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("list_images_result", errResponse);
    }
  }
});

socket.on("list_users", async (payload, callback) => {
  try {
    const keyword =
      typeof payload?.keyword === "string" ? payload.keyword.trim() : "";
    const likePattern = keyword ? `%${keyword}%` : null;

    const sql = `
      SELECT
        id,
        username,
        created_at,
        last_login,
        is_banned,
        wiki_id,
        is_linked,
        is_online,
        game_linked_wiki_id,
        game_linked_wiki_name,
        fame
      FROM users
      WHERE (
        ? IS NULL
        OR username LIKE ?
        OR CAST(id AS CHAR) LIKE ?
        OR wiki_id LIKE ?
        OR game_linked_wiki_id LIKE ?
        OR game_linked_wiki_name LIKE ?
      )
      ORDER BY id DESC
      LIMIT 200
    `;

    const [rows] = await pool.execute(sql, [
      likePattern,
      likePattern,
      likePattern,
      likePattern,
      likePattern,
      likePattern,
    ]);

    const response = { ok: true, users: rows };
    if (typeof callback === "function") {
      callback(response);
    } else {
      socket.emit("list_users_result", response);
    }
  } catch (err) {
    console.error("[SERVER] list_users エラー:", err);
    const errResponse = { ok: false, message: "ユーザ一覧の取得に失敗しました" };
    if (typeof callback === "function") {
      callback(errResponse);
    } else {
      socket.emit("list_users_result", errResponse);
    }
  }
});

// 1. アプリ一覧（wiki_apps）
socket.on(
  "list_apps",
  createListHandler({
    eventName: "list_apps",
    responseKey: "apps",
    tableName: "wiki_apps",
    selectColumns: [
      "id",
      "app_id",
      "title",
      "category",
      "summary",
      "app_url",
      "is_public",
      "status",
      "author_id",
      "created_at",
      "updated_at",
    ],
    searchColumns: ["title", "CAST(id AS CHAR)", "app_id", "category"],
    errorMessage: "アプリ一覧の取得に失敗しました",
  })
);

// 2. 本一覧（wiki_books）
socket.on(
  "list_books",
  createListHandler({
    eventName: "list_books",
    responseKey: "books",
    tableName: "wiki_books",
    selectColumns: [
      "id",
      "book_id",
      "title",
      "author",
      "category",
      "summary",
      "is_public",
      "status",
      "author_id",
      "created_at",
      "updated_at",
    ],
    searchColumns: ["title", "CAST(id AS CHAR)", "book_id", "author", "category"],
    errorMessage: "本一覧の取得に失敗しました",
  })
);

// 3. ゲーム一覧（wiki_games）
socket.on(
  "list_games",
  createListHandler({
    eventName: "list_games",
    responseKey: "games",
    tableName: "wiki_games",
    selectColumns: [
      "id",
      "game_id",
      "title",
      "genre",
      "summary",
      "game_url",
      "is_public",
      "status",
      "author_id",
      "created_at",
      "updated_at",
    ],
    searchColumns: ["title", "CAST(id AS CHAR)", "game_id", "genre"],
    errorMessage: "ゲーム一覧の取得に失敗しました",
  })
);

// 4. 動画一覧（wiki_videos）
socket.on(
  "list_videos",
  createListHandler({
    eventName: "list_videos",
    responseKey: "videos",
    tableName: "wiki_videos",
    selectColumns: [
      "id",
      "video_id",
      "title",
      "category",
      "tag",
      "video_url",
      "duration_sec",
      "is_public",
      "status",
      "author_id",
      "created_at",
      "updated_at",
    ],
    searchColumns: ["title", "CAST(id AS CHAR)", "video_id", "category", "tag"],
    errorMessage: "動画一覧の取得に失敗しました",
  })
);

// 5. 音楽一覧（wiki_music）
socket.on(
  "list_music",
  createListHandler({
    eventName: "list_music",
    responseKey: "music",
    tableName: "wiki_music",
    selectColumns: [
      "id",
      "music_id",
      "title",
      "artist",
      "genre",
      "audio_url",
      "duration_sec",
      "is_public",
      "status",
      "author_id",
      "created_at",
      "updated_at",
    ],
    searchColumns: ["title", "CAST(id AS CHAR)", "music_id", "artist", "genre"],
    errorMessage: "音楽一覧の取得に失敗しました",
  })
);

// ============================================================
// :::CONSUME::: 🧪 消費アイテムの使用処理（DBカタログ連動型）
// ============================================================
socket.on('useConsumableItem', async (data) => {
    try {
        const player = players[socket.id];
        const userId = player && (player.dbId || player.db_id);

        if (!player || !player.inventory || !userId) {
            return;
        }

        const slotIndex = parseInt(data.slotIndex, 10);
        const requestedItemName = (data.itemName || "").toLowerCase();

        if (Number.isNaN(slotIndex) || slotIndex < 0 || slotIndex >= 50) {
            console.log(`[ItemUse] 無効なスロットインデックスです: ${slotIndex}`);
            return;
        }

        const item = player.inventory[slotIndex];
        if (!item) {
            console.log(`[ItemUse] スロット ${slotIndex} にアイテムがありません。`);
            return;
        }

        const currentItemName = (item.name || item.type || "").toLowerCase();
        if (currentItemName !== requestedItemName) {
            console.log(`[ItemUse] アイテム名が一致しません (要求: ${requestedItemName}, 実際: ${currentItemName})`);
            return;
        }

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            let catalogItem = null;
            let catalogSource = null;

            if (typeof resolveItemCatalog === 'function') {
                const resolved = await resolveItemCatalog(connection, requestedItemName);
                catalogItem = resolved.catalogItem;
                catalogSource = resolved.catalogSource;
            } else {
                let [rows] = await connection.query(
                    'SELECT * FROM item_consume_catalog WHERE LOWER(name) = ? OR LOWER(display_name) = ? OR CAST(item_id AS CHAR) = ?',
                    [requestedItemName, requestedItemName, requestedItemName]
                );
                if (rows.length > 0) {
                    catalogItem = rows[0];
                    catalogSource = 'consume';
                } else {
                    [rows] = await connection.query(
                        'SELECT * FROM item_etc_catalog WHERE LOWER(name) = ? OR LOWER(display_name) = ? OR CAST(item_id AS CHAR) = ?',
                        [requestedItemName, requestedItemName, requestedItemName]
                    );
                    if (rows.length > 0) {
                        catalogItem = rows[0];
                        catalogSource = 'etc';
                    } else {
                        [rows] = await connection.query(
                            'SELECT * FROM item_equip_catalog WHERE LOWER(name) = ? OR LOWER(display_name) = ? OR CAST(item_id AS CHAR) = ?',
                            [requestedItemName, requestedItemName, requestedItemName]
                        );
                        if (rows.length > 0) {
                            catalogItem = rows[0];
                            catalogSource = 'equip';
                        } else {
                            [rows] = await connection.query(
                                'SELECT * FROM avatar_item_catalog WHERE LOWER(avatar_key) = ? OR LOWER(display_name) = ? OR CAST(item_id AS CHAR) = ?',
                                [requestedItemName, requestedItemName, requestedItemName]
                            );
                            if (rows.length > 0) {
                                catalogItem = rows[0];
                                catalogSource = 'avatar';
                            }
                        }
                    }
                }
            }

            if (!catalogItem) {
                console.log(`[Server] カタログに存在しないため使用できません: ${requestedItemName}`);
                await connection.rollback();
                return;
            }

            // 🛡️ 装備品（item_equip_catalog）や指輪（30005 / ring）は消費アイテムとして減算・削除しない
            const itemNumId = Number(item.item_id ?? item.itemId ?? item.id ?? catalogItem.item_id ?? 0);
            const itemTypeStr = String(item.type || "").toLowerCase();
            const itemCatStr = String(item.category || item.item_type || catalogItem.category || "").toLowerCase();
            const isRingOrEquip = (
                catalogSource === 'equip' ||
                itemNumId === 30005 ||
                itemTypeStr === 'ring' ||
                itemTypeStr === 'ring_emerald' ||
                itemTypeStr.startsWith('ring_') ||
                currentItemName === 'ring' ||
                currentItemName === 'ring_emerald' ||
                currentItemName.startsWith('ring_') ||
                itemCatStr === 'ring'
            );

            if (isRingOrEquip) {
                console.log(`🛡️ [ItemUse Guard] 装備/指輪 (${currentItemName}, ID:${itemNumId}) は消費対象外のため中断します。`);
                await connection.rollback();
                return;
            }

            const isAvatarItem = (catalogSource === 'avatar') || requestedItemName.startsWith('avatar_');

            let effectResult = null;
            if (requestedItemName === 'paper') {
                socket.emit('open_new_page_form', {
                    itemName: 'paper',
                    slotIndex
                });
                effectResult = { ok: true, openedNewPageForm: true };
            } else if (requestedItemName === 'paper2') {
                socket.emit('open_new_column_form', {
                    itemName: 'paper2',
                    slotIndex
                });
                effectResult = { ok: true, openedNewColumnForm: true };
            } else if (requestedItemName === 'paper3') {
                socket.emit('open_new_series_form', {
                    itemName: 'paper3',
                    slotIndex
                });
                effectResult = { ok: true, openedNewSeriesForm: true };
            } else if (typeof executeConsumableItemEffect === 'function') {
                effectResult = await executeConsumableItemEffect({
                    requestedItemName,
                    player,
                    socket,
                    connection,
                    item,
                    slotIndex,
                    catalogItem,
                    isAvatarItem
                });
            }

            if (effectResult && effectResult.aborted) {
                return;
            }

            // アバター着脱以外の消費アイテムは個数を1減らす（treasure は自前でスロット処理している場合は除外可）
            if (!isAvatarItem && requestedItemName !== 'treasure') {
                const currentQty = Number(item.quantity ?? item.count ?? 1);
                const nextQty = Math.max(0, currentQty - 1);

                if (nextQty > 0) {
                    if (item.quantity !== undefined) item.quantity = nextQty;
                    if (item.count !== undefined) item.count = nextQty;
                    if (item.quantity === undefined && item.count === undefined) {
                        item.quantity = nextQty;
                    }

                    await connection.query(
                        'UPDATE user_inventory SET quantity = ? WHERE user_id = ? AND slot_index = ?',
                        [nextQty, userId, slotIndex]
                    );
                } else {
                    player.inventory[slotIndex] = null;

                    await connection.query(
                        'DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ?',
                        [userId, slotIndex]
                    );
                }
            }

            await connection.commit();

            if (!isAvatarItem && requestedItemName !== 'treasure') {
                socket.emit('inventory_update', player.inventory);
            }
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error("❌ [ItemUse] 消費アイテム使用処理エラー:", err);
    }
});

    } catch (globalError) {
        // 🚨 接続時の根本的なエラーをキャッチ
        debugChat(`🚨 Socket接続処理で重大な不具合: ${globalError.message}`, 'error');
    }
});

function createListHandler({ eventName, responseKey, tableName, selectColumns, searchColumns, errorMessage }) {
  return async (payload, callback) => {
    try {
      const keyword =
        typeof payload?.keyword === "string" ? payload.keyword.trim() : "";
      const likePattern = keyword ? `%${keyword}%` : null;

      const whereClause =
        Array.isArray(searchColumns) && searchColumns.length > 0
          ? `
            WHERE (
              ? IS NULL
              ${searchColumns.map((col) => `OR ${col} LIKE ?`).join("\n              ")}
            )
          `
          : "";

      const sql = `
        SELECT
          ${selectColumns.join(",\n          ")}
        FROM ${tableName}
        ${whereClause}
        ORDER BY id DESC
        LIMIT 200
      `;

      const params =
        Array.isArray(searchColumns) && searchColumns.length > 0
          ? searchColumns.reduce((acc) => [...acc, likePattern], [likePattern])
          : [];

      const [rows] = await pool.execute(sql, params);

      const response = { ok: true, [responseKey]: rows };
      if (typeof callback === "function") {
        callback(response);
      } else {
        socket.emit(`${eventName}_result`, response);
      }
    } catch (err) {
      console.error(`[SERVER] ${eventName} エラー:`, err);
      const errResponse = { ok: false, message: errorMessage };
      if (typeof callback === "function") {
        callback(errResponse);
      } else {
        socket.emit(`${eventName}_result`, errResponse);
      }
    }
  };
}

// アバターアイテムの着脱処理
async function handleAvatarItemUse({ socket, player, connection, item, slotIndex, catalogItem, requestedItemName }) {
    const avatarKey = catalogItem.avatar_key || requestedItemName;
    const displayName = catalogItem.display_name || avatarKey;
    const isCurrentlyEquipped = Boolean(item.isEquipped || item.is_equipped);
    const userId = player && (player.dbId || player.db_id);

    // 装備しようとするとき（外すとき以外）にアニマル一致をチェック
    if (!isCurrentlyEquipped) {
        const avatarAppearancePreview = typeof parseAvatarAppearance === 'function'
            ? parseAvatarAppearance(catalogItem, avatarKey)
            : null;

        const currentAnimal =
            (player.model_id !== undefined && player.model_id !== null)
                ? Number(player.model_id)
                : (player.group !== undefined && player.group !== null)
                    ? Number(player.group)
                    : null;

        let targetAnimal = null;
        if (catalogItem.group_index !== undefined && catalogItem.group_index !== null) {
            targetAnimal = Number(catalogItem.group_index);
        } else if (catalogItem.groupIndex !== undefined && catalogItem.groupIndex !== null) {
            targetAnimal = Number(catalogItem.groupIndex);
        } else if (catalogItem.model_id !== undefined && catalogItem.model_id !== null) {
            targetAnimal = Number(catalogItem.model_id);
        } else if (avatarAppearancePreview && avatarAppearancePreview.groupIndex !== undefined && avatarAppearancePreview.groupIndex !== null) {
            targetAnimal = Number(avatarAppearancePreview.groupIndex);
        } else if (avatarKey) {
            const match = String(avatarKey).match(/x(\d+)/i);
            if (match) {
                targetAnimal = Number(match[1]);
            }
        }

        if (currentAnimal !== null && !Number.isNaN(currentAnimal) &&
            targetAnimal !== null && !Number.isNaN(targetAnimal) &&
            currentAnimal !== targetAnimal) {
            const denyMsg = `🚫 ${player.name || socket.id} はアニマル不一致のためアバター「${displayName}」を装備できませんでした`;
            if (typeof LOG !== 'undefined' && typeof LOG.WARN === 'function') {
                LOG.WARN(denyMsg);
            } else if (typeof LOG !== 'undefined' && typeof LOG.ERROR === 'function') {
                LOG.ERROR(denyMsg);
            } else {
                console.log(denyMsg);
            }

            await connection.rollback();
            socket.emit('avatar_equip_failed', {
                message: `このアバター「${displayName}」は現在のアニマルでは装備できません。`,
                avatarKey: avatarKey,
                slotIndex: slotIndex
            });
            return { handled: true, aborted: true };
        }
    }

    const targetPlayerId = player.id || player.dbId || player.db_id || socket.id;
    const targetRoom = player.roomId || player.channel || null;

    if (isCurrentlyEquipped) {
        item.isEquipped = 0;
        item.is_equipped = 0;
        player.equippedAvatar = null;
        player.avatarKey = null;
        player.avatarAppearance = null;
        player.avatarVisual = null;

        await connection.query(
            'UPDATE user_inventory SET is_equipped = 0 WHERE user_id = ? AND slot_index = ?',
            [userId, slotIndex]
        );

        if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
            LOG.SUCCESS(`🎭 ${player.name || socket.id} がアバター「${displayName}」を外しました`);
        } else {
            console.log(`🎭 ${player.name || socket.id} がアバター「${displayName}」を外しました`);
        }

        const unequipPayload = {
            playerId: targetPlayerId,
            socketId: socket.id,
            dbId: userId,
            avatarKey: avatarKey,
            displayName: displayName,
            slotIndex: slotIndex,
            avatarAppearance: null,
            avatarVisual: null
        };

        socket.emit('avatar_unequipped', unequipPayload);
        if (targetRoom) {
            socket.to(targetRoom).emit('avatar_unequipped', unequipPayload);
        } else {
            socket.broadcast.emit('avatar_unequipped', unequipPayload);
        }
    } else {
        const avatarAppearance = parseAvatarAppearance(catalogItem, avatarKey);

        player.equippedAvatar = avatarKey;
        player.avatarKey = avatarKey;
        player.avatarAppearance = avatarAppearance;
        player.avatarVisual = avatarAppearance;

        if (Array.isArray(player.inventory)) {
            player.inventory.forEach((invItem, idx) => {
                if (!invItem) return;
                const invKey = String(invItem.name || invItem.type || invItem.avatar_key || '').toLowerCase();
                if (invKey.startsWith('avatar_')) {
                    const flag = (idx === slotIndex) ? 1 : 0;
                    invItem.isEquipped = flag;
                    invItem.is_equipped = flag;
                }
            });
        }
        item.isEquipped = 1;
        item.is_equipped = 1;

        await connection.query(
            'UPDATE user_inventory SET is_equipped = 0 WHERE user_id = ? AND LOWER(item_type) LIKE ?',
            [userId, 'avatar_%']
        );
        await connection.query(
            'UPDATE user_inventory SET is_equipped = 1 WHERE user_id = ? AND slot_index = ?',
            [userId, slotIndex]
        );

        if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
            LOG.SUCCESS(`🎭 ${player.name || socket.id} がアバター「${displayName}」を装備しました`);
        } else {
            console.log(`🎭 ${player.name || socket.id} がアバター「${displayName}」を装備しました`);
        }

        const equipPayload = {
            playerId: targetPlayerId,
            socketId: socket.id,
            dbId: userId,
            avatarKey: avatarKey,
            displayName: displayName,
            slotIndex: slotIndex,
            iconUrl: avatarAppearance.iconUrl,
            assetBaseDir: avatarAppearance.assetBaseDir,
            groupIndex: avatarAppearance.groupIndex,
            charIndex: avatarAppearance.charIndex,
            cropX: avatarAppearance.cropX,
            cropY: avatarAppearance.cropY,
            cropScale: avatarAppearance.cropScale,
            avatarAppearance: avatarAppearance,
            avatarVisual: avatarAppearance
        };

        socket.emit('avatar_equipped', equipPayload);
        if (targetRoom) {
            socket.to(targetRoom).emit('avatar_equipped', equipPayload);
        } else {
            socket.broadcast.emit('avatar_equipped', equipPayload);
        }
    }

    return { handled: true, aborted: false };
}

// 効果ごとの個別処理（HP回復や特殊効果など）
async function executeConsumableItemEffect({ requestedItemName, player, socket, connection, item, slotIndex, catalogItem, isAvatarItem }) {
    let summonItemId = 2080;

    switch (requestedItemName) {
        case 'sweets':
            if (typeof player.hp !== 'undefined' && typeof player.maxHp !== 'undefined') {
                player.hp = Math.min(player.maxHp, player.hp + 50);
            }
            console.log(`[Server] プレイヤーが sweets を使用してHPが回復しました。`);
            socket.emit('player_healed', {
                hp: player.hp,
                healAmount: 50
            });
            break;

        case 'exp':
            console.log(`[Server] プレイヤーが exp アイテムを使用しました。`);
            if (player) {
                const expGainAmount = 100;
                if (typeof addExperience === 'function') {
                    addExperience(player, expGainAmount, socket);
                } else {
                    player.exp = (Number(player.exp) || 0) + expGainAmount;
                    socket.emit('player_exp_updated', {
                        exp: player.exp,
                        gainedExp: expGainAmount
                    });
                }

                if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                    LOG.SUCCESS(`✨ ${player.name || 'プレイヤー'} は経験値アイテムで EXP +${expGainAmount} を獲得した！`);
                }
            }
            break;

        case 'pouch':
            console.log(`[Server] プレイヤーが pouch（モンスターの包み）を開けました！`);
            summonItemId = 2080;
            if (typeof executeSummon === 'function') {
                (async () => {
                    try {
                        await executeSummon(socket, summonItemId);
                        console.log("✅ [Server] 包みからの召喚処理が完了しました！");
                        if (typeof LOG !== 'undefined' && LOG.GRAY) LOG.GRAY(`🎁 包みからの召喚処理が完了しました！`);
                    } catch (e) {
                        console.error("❌ [Server] 包みからの召喚でエラー発生:", e);
                    }
                })();
            }
            break;

        case 'pouch_slime':
            console.log(`[Server] プレイヤーが スライムの包み を開けました！`);
            const summonItemIds = [2080, 2090, 2100, 2110, 2120];
            if (typeof executeSummon === 'function') {
                (async () => {
                    try {
                        for (const id of summonItemIds) {
                            await executeSummon(socket, id);
                        }
                        console.log("✅ [Server] 包みからたくさんのモンスターが一斉に召喚されました！");
                        if (typeof LOG !== 'undefined' && LOG.GRAY) LOG.GRAY(`🎁 包みからたくさんのモンスターが飛び出した！`);
                    } catch (e) {
                        console.error("❌ [Server] 包みからの召喚でエラー発生:", e);
                    }
                })();
            }
            break;

        case 'milk_tea':
            if (typeof player.hp !== 'undefined' && typeof player.maxHp !== 'undefined') {
                player.hp = Math.min(player.maxHp, player.hp + 100);
            }
            console.log(`[Server] プレイヤーが 絶品ミルクティー を使用しました。`);
            socket.emit('player_healed', {
                hp: player.hp,
                healAmount: 100
            });
            break;

        case 'scroll_star':
            console.log(`[Server] プレイヤーが scroll_star を使用しました。`);
            break;

        case 'avatar': {
            const targetModelId = player.model_id || player.group || 8;
            if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                LOG.SUCCESS(`🎭 ${player.name} (ModelID: ${targetModelId}) のキャラ選択画面を呼び出します`);
            } else {
                console.log(`🎭 ${player.name} (ModelID: ${targetModelId}) のキャラ選択画面を呼び出します`);
            }
            socket.emit('request_char_select2', { modelId: targetModelId });
            player.isSelectingChar = true;
            console.log(`[Server] プレイヤーが avatar を使用しました。`);
            break;
        }

        case 'freemarket':
            console.log(`--- [Vending] ${player.name || socket.id} が露店アイテムを使用 ---`);
            socket.emit('request_open_vending_ui');
            if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                LOG.SUCCESS(`🏪 ${player.name || socket.id} の露店開設プロセスを開始しました`);
            }
            console.log(`[Server] プレイヤーが freemarket を使用しました。`);
            break;

        case 'levelup':
            console.log(`[Server] プレイヤーが levelup アイテムを使用しました。`);
            if (player) {
                const requiredExp = LEVEL_TABLE[player.level] || (player.level * 100);
                addExperience(player, requiredExp, socket);

                if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                    LOG.SUCCESS(`🆙 ${player.name || 'プレイヤー'} はレベルアップアイテムの効果で Lv.${player.level} に上がった！`);
                }
            }
            break;

        case 'clear': {
            console.log(`[Server] プレイヤーが clear アイテムを使用しました。`);
            player.isInvincible = true;
            const status = "ON";
            if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                LOG.SUCCESS(`🛡️ ゴッドモードを ${status} にしました`);
            } else {
                console.log(`🛡️ ゴッドモードを ${status} にしました`);
            }
            socket.emit('player_update_godmode', { isInvincible: player.isInvincible });
            break;
        }

        case 'treasure':
            console.log(`[Server] プレイヤーが 宝箱 を開封しました。ガチャ処理開始...`);
            if (typeof openTreasureChest === 'function') {
                await openTreasureChest({ socket, player, slotIndex });
            }
            break;

        case 'speed': {
            console.log(`[Server] プレイヤーが speed アイテムを使用しました。`);
            const boostSpeedValue = 10.0;
            const boostJumpValue = 20.0;
            if (player) {
                player.speed = boostSpeedValue;
                player.jumpPower = boostJumpValue;
                console.log(`🚀 移動速度を ${player.speed} に、🦘 ジャンプ力を ${player.jumpPower} に変更しました！`);
                socket.emit('update_player_speed', { speed: player.speed });
                socket.emit('update_player_jump', { jumpPower: player.jumpPower });

                if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                    LOG.SUCCESS(`⚡ ${player.name || 'プレイヤー'} はスピードアップ薬の効果で俊敏になった！`);
                }
            }
            break;
        }

        default:
            if (isAvatarItem) {
                return await handleAvatarItemUse({
                    socket,
                    player,
                    connection,
                    item,
                    slotIndex,
                    catalogItem,
                    requestedItemName
                });
            }
            break;
    }

    return { handled: true, aborted: false };
}

/**
 * avatar_item_catalog の行データから見た目情報を組み立てる
 */
function parseAvatarAppearance(catalogItem, fallbackKey) {
    const avatarKey = catalogItem.avatar_key || fallbackKey || '';
    const iconUrl = catalogItem.icon_url || '';

    // 例: "avatar_x00_y01" から x=0, y=1 を抽出（取れなければ null）
    const keyMatch = avatarKey.match(/^avatar_x(\d+)_y(\d+)$/i);
    const groupIndex = keyMatch ? Number(keyMatch[1]) : null;
    const charIndex = keyMatch ? Number(keyMatch[2]) : null;

    // 例: "char_assets/00/01/Idle/Characters-Character01-Idle_00.png" からベースディレクトリを抽出
    const assetDirMatch = iconUrl.match(/^(char_assets\/\d+\/\d+)\//);
    const assetBaseDir = assetDirMatch ? assetDirMatch[1] : null;

    return {
        itemId: catalogItem.item_id,
        key: avatarKey,
        displayName: catalogItem.display_name || avatarKey,
        iconUrl: iconUrl || null,
        assetBaseDir: assetBaseDir,
        groupIndex: groupIndex,
        charIndex: charIndex,
        cropX: catalogItem.crop_x ?? 0.5,
        cropY: catalogItem.crop_y ?? 0.6,
        cropScale: catalogItem.crop_scale ?? 3
    };
}

async function openTreasureChest({ socket, player, slotIndex }) {
    if (!player) return;

    const usedSlotIndex = typeof slotIndex !== 'undefined' ? slotIndex : -1;
    if (!Array.isArray(player.inventory)) player.inventory = Array(50).fill(null);

    // ------------------------------------------------------------
    // 🛡️ 事前チェック：インベントリバッグ（50枠）に空きがあるか確認
    // （宝箱を1個消費して空くスロットがあるかも考慮）
    // ------------------------------------------------------------
    const isSlotEmpty = (slot, idx) => {
        if (idx === usedSlotIndex && slot) {
            const boxQty = Number(slot.quantity ?? slot.count ?? 1);
            if (boxQty <= 1) return true;
        }
        return slot === null || slot === undefined || (typeof slot === 'object' && Object.keys(slot).length === 0);
    };

    const hasEmptySlot = player.inventory.some((slot, idx) => idx >= 0 && idx < 50 && isSlotEmpty(slot, idx));

    if (!hasEmptySlot) {
        const logMsg = 'バッグがいっぱいのため宝箱を開けられません！';
        console.warn(`⚠️ [TreasureChest] バッグ満杯のためオープン中止: player=${player.name || socket?.id || 'unknown'}, slotIndex=${usedSlotIndex}`);
        if (typeof LOG !== 'undefined' && LOG.GRAY) {
            LOG.GRAY(`⚠️ ${logMsg}`);
        }
        if (socket && typeof socket.emit === 'function') {
            socket.emit('chat', {
                id: 'SYSTEM_LOG',
                name: '⚠️ 警告',
                text: logMsg
            });
        }
        return;
    }

    const gachaPool = [
        { id: 213, category: 'consume' },
        { id: 214, category: 'consume' },
        { id: 215, category: 'consume' },
        { id: 216, category: 'consume' },
        { id: 217, category: 'consume' },
        { id: 218, category: 'consume' },
        { id: '101', category: 'sword' },
        { id: '102', category: 'shield' }
    ];

    const randomPick = gachaPool[Math.floor(Math.random() * gachaPool.length)];
    let wonItem = null;
    let isEquipment = false;

    if (randomPick.category === 'consume') {
        const [rows] = await pool.query('SELECT * FROM item_consume_catalog WHERE item_id = ?', [randomPick.id]);
        if (rows.length > 0) {
            const item = rows[0];
            wonItem = {
                item_id: String(randomPick.id),
                name: item.name,
                type: item.name,
                displayName: item.display_name,
                imageName: item.image_name || item.name,
                count: 1
            };
        }
    } else if (randomPick.category === 'sword' || randomPick.category === 'shield') {
        isEquipment = true;
        const isSword = randomPick.category === 'sword';
        const catalogId = isSword ? 101 : 102;
        const [catalogRows] = await pool.query('SELECT * FROM item_equip_catalog WHERE item_id = ?', [catalogId]);
        const dbCatalog = catalogRows.length > 0 ? catalogRows[0] : null;
        const catalogBase = dbCatalog || ((typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) ? ITEM_CATALOG[catalogId] : null);

        const stats = typeof identifyItem === 'function' ? identifyItem(randomPick.category) : {
            atk: 0, def: 0, matk: 0, str: 0, dex: 0, int: 0, luk: 0, maxHp: 0, maxMp: 0
        };

        const finalAtk = (stats.atk !== undefined) ? stats.atk : (catalogBase ? catalogBase.atk : (isSword ? 15 : 0));
        const finalDef = (stats.def !== undefined) ? stats.def : (catalogBase ? catalogBase.def : (isSword ? 0 : 10));
        const finalMatk = (stats.matk !== undefined) ? stats.matk : (catalogBase ? catalogBase.matk : 0);
        const finalStr = (stats.str !== undefined) ? stats.str : (catalogBase ? catalogBase.str : Math.floor(Math.random() * 3));
        const finalDex = (stats.dex !== undefined) ? stats.dex : (catalogBase ? catalogBase.dex : Math.floor(Math.random() * 3));
        const finalInt = (stats.int !== undefined) ? stats.int : (catalogBase ? catalogBase.int : 0);
        const finalLuk = (stats.luk !== undefined) ? stats.luk : (catalogBase ? catalogBase.luk : 0);
        const finalMaxHp = (stats.maxHp !== undefined) ? stats.maxHp : (catalogBase ? catalogBase.maxHp : 10);
        const finalMaxMp = (stats.maxMp !== undefined) ? stats.maxMp : (catalogBase ? catalogBase.maxMp : 10);

        const baseAtk = catalogBase ? (catalogBase.atk || 0) : 0;
        const baseDef = catalogBase ? (catalogBase.def || 0) : 0;
        const baseMatk = catalogBase ? (catalogBase.matk || 0) : 0;
        const baseStr = catalogBase ? (catalogBase.str || 0) : 0;
        const baseDex = catalogBase ? (catalogBase.dex || 0) : 0;
        const baseInt = catalogBase ? (catalogBase.int || 0) : 0;
        const baseLuk = catalogBase ? (catalogBase.luk || 0) : 0;
        const baseMaxHp = catalogBase ? (catalogBase.maxHp || 0) : 0;
        const baseMaxMp = catalogBase ? (catalogBase.maxMp || 0) : 0;

        const totalFirstStats = baseAtk + baseDef + baseMatk + baseStr + baseDex + baseInt + baseLuk + Math.floor(baseMaxHp / 10) + Math.floor(baseMaxMp / 10);
        const sumAllStats = finalAtk + finalDef + finalMatk + finalStr + finalDex + finalInt + finalLuk + Math.floor(finalMaxHp / 10) + Math.floor(finalMaxMp / 10);

        wonItem = {
            item_id: String(catalogId),
            type: isSword ? 'sword' : 'shield',
            name: isSword ? 'sword' : 'shield',
            displayName: isSword ? "マニアックソード" : "トリシールド",
            imageName: isSword ? "sword" : "shield",
            count: 1,
            isEquipped: 0,
            lv: (catalogBase && catalogBase.lv !== undefined) ? catalogBase.lv : 50,
            category: isSword ? 'sword' : 'shield',
            totalUpgrade: 7,
            star: 0,
            successCount: 0,
            failCount: 0,
            atk: finalAtk, def: finalDef, matk: finalMatk,
            str: finalStr, dex: finalDex, int: finalInt, luk: finalLuk,
            maxHp: finalMaxHp, maxMp: finalMaxMp,
            totalFirstStats,
            totalALLStats: sumAllStats
        };
    }

    if (!wonItem) return;

    if (typeof LOG !== 'undefined' && LOG.GRAY) {
        LOG.GRAY(`🎁 宝箱を開けたら ${wonItem.displayName} が出てきた！`);
    }
    console.log(`🎁 [TreasureChest] ${player.name || socket?.id || 'unknown'} が宝箱をオープン: ${wonItem.displayName} (id=${wonItem.item_id})`);

    const targetDbId = player.dbId || player.id;

    // 宝箱自体の個数を1減らす（残り1なら削除、2以上なら減算）
    if (usedSlotIndex >= 0 && usedSlotIndex < 50 && player.inventory[usedSlotIndex]) {
        const boxItem = player.inventory[usedSlotIndex];
        const boxQty = Number(boxItem.quantity ?? boxItem.count ?? 1);
        if (boxQty > 1) {
            const nextBoxQty = boxQty - 1;
            if (boxItem.quantity !== undefined) boxItem.quantity = nextBoxQty;
            if (boxItem.count !== undefined) boxItem.count = nextBoxQty;
            await pool.query(
                'UPDATE user_inventory SET quantity = ? WHERE user_id = ? AND slot_index = ?',
                [nextBoxQty, targetDbId, usedSlotIndex]
            );
        } else {
            player.inventory[usedSlotIndex] = null;
            await pool.query(
                'DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ?',
                [targetDbId, usedSlotIndex]
            );
        }
    }

    let existingStackSlot = -1;
    if (!isEquipment) {
        const targetIdStr = String(randomPick.id);
        for (let i = 0; i < 50; i++) {
            const slotItem = player.inventory[i];
            if (!slotItem || slotItem.equipment_id || slotItem.instanceId) continue;
            const slotItemIdStr = String(slotItem.item_id || slotItem.id || slotItem.catalog_id || '');
            if (slotItemIdStr === targetIdStr) {
                existingStackSlot = i;
                break;
            }
        }
    }

    let targetSlot = -1;
    if (!isEquipment && existingStackSlot !== -1) {
        targetSlot = existingStackSlot;
        const slotItem = player.inventory[targetSlot];
        const curQty = Number(slotItem.quantity ?? slotItem.count ?? 1);
        const nextQty = curQty + wonItem.count;
        if (slotItem.quantity !== undefined) slotItem.quantity = nextQty;
        if (slotItem.count !== undefined) slotItem.count = nextQty;
        await pool.query(
            'UPDATE user_inventory SET quantity = quantity + ? WHERE user_id = ? AND slot_index = ?',
            [wonItem.count, targetDbId, targetSlot]
        );
    } else {
        for (let i = 0; i < 50; i++) {
            if (!player.inventory[i]) {
                targetSlot = i;
                break;
            }
        }

        if (targetSlot !== -1) {
            if (isEquipment) {
                const [eqResult] = await pool.query(`
                    INSERT INTO equipment_instances (
                        player_id, item_id, name, display_name, image_name, category,
                        lv, str, dex, \`int\`, luk, maxHp, maxMp, atk, matk, def,
                        moveSpeed, jumpPower, atkSpeed, star, maxStar,
                        totalUpgrade, successCount, failCount,
                        totalFirstStats, totalALLStats
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    targetDbId, wonItem.item_id, wonItem.name, wonItem.displayName, wonItem.imageName, wonItem.category,
                    wonItem.lv || 0, wonItem.str || 0, wonItem.dex || 0, wonItem.int || 0, wonItem.luk || 0,
                    wonItem.maxHp || 0, wonItem.maxMp || 0, wonItem.atk || 0, wonItem.matk || 0, wonItem.def || 0,
                    0, 0, 1, 0, 7, wonItem.totalUpgrade || 7, 0, 0,
                    wonItem.totalFirstStats, wonItem.totalALLStats
                ]);

                wonItem.equipment_id = eqResult.insertId;
                wonItem.slot_index = targetSlot;
                player.inventory[targetSlot] = wonItem;

                await pool.query(`
                    INSERT INTO user_inventory (user_id, item_type, slot_index, item_id, quantity, is_equipped, equipment_id)
                    VALUES (?, ?, ?, ?, 1, 0, ?)
                `, [targetDbId, wonItem.type, targetSlot, wonItem.item_id, eqResult.insertId]);
            } else {
                wonItem.slot_index = targetSlot;
                player.inventory[targetSlot] = wonItem;

                await pool.query(`
                    INSERT INTO user_inventory (user_id, item_type, slot_index, item_id, quantity, is_equipped)
                    VALUES (?, ?, ?, ?, ?, 0)
                    ON DUPLICATE KEY UPDATE
                        quantity = quantity + VALUES(quantity),
                        item_id = VALUES(item_id),
                        item_type = VALUES(item_type)
                `, [targetDbId, wonItem.type, targetSlot, wonItem.item_id, wonItem.count]);
            }
        }
    }

    if (targetSlot !== -1) {
        const fixedInventoryArray = typeof loadUserInventory === 'function' ? await loadUserInventory(targetDbId) : null;
        if (fixedInventoryArray) {
            const fixedInventory = Array(50).fill(null);
            fixedInventoryArray.forEach((invItem) => {
                if (invItem.slot_index >= 0 && invItem.slot_index < 50) {
                    fixedInventory[invItem.slot_index] = invItem;
                }
            });
            player.inventory = fixedInventory;
        }
        socket.emit('inventory_update', player.inventory);
    }
}

// 📌 自分とフレンド関係の人たち全員に「リストを更新して！」と伝える関数
async function notifyFriendsToRefresh(userId) {
    try {
        // 1. データベースから「自分とフレンド関係（status = 'accepted'）」の人を全員探す
        const [rows] = await pool.query(
            `SELECT sender_id, receiver_id FROM friendships 
             WHERE (sender_id = ? OR receiver_id = ?) AND status = 'accepted'`,
            [userId, userId]
        );

        // 2. 見つかったフレンド一人ひとりを確認
        rows.forEach(row => {
            // フレンド側のDB IDを特定
            const friendDbId = (row.sender_id === userId) ? row.receiver_id : row.sender_id;
            
            // そのフレンドが今現在、オンライン（activeLoginsにいる）かチェック
            const friendSocketId = activeLogins[friendDbId]; 

            // フレンドがオンラインなら、その人の画面に向けて「フレンドリストを再取得して！」という合図を送る
            if (friendSocketId) {
                io.to(friendSocketId).emit('refresh_friend_list');
            }
        });
    } catch (err) {
        console.error('フレンドへの通知エラー:', err);
    }
}

// ============================================================
// 🧠 【安全版】スタックを考慮してインベントリに収まるかシミュレーションする関数
// ============================================================
function canAcceptTradeItems(player, receivingItems, givingOfferSlots) {
    let inventory = JSON.parse(JSON.stringify(player.inventory));

    // 1. 自分が手放すアイテムのぶんをインベントリから一旦空ける
    if (Array.isArray(givingOfferSlots)) {
        givingOfferSlots.forEach(slot => {
            if (slot && typeof slot.slot_index === 'number') {
                inventory[slot.slot_index] = null;
            }
        });
    }

    // 2. 相手から貰うアイテムを詰めていく
    if (Array.isArray(receivingItems)) {
        for (const item of receivingItems) {
            // ★【超重要】アイテムデータ自体が null や undefined の場合はスキップする
            if (!item) continue;

            let remainingCount = Number(item.count) || 1;

            // まず、すでに同じアイテム（idが一致）があるスロットを探して加算する
            for (let i = 0; i < inventory.length; i++) {
                if (inventory[i] !== null && inventory[i].id === item.id) {
                    inventory[i].count = (Number(inventory[i].count) || 1) + remainingCount;
                    remainingCount = 0;
                    break;
                }
            }

            // まだ入り切らなかった分は、空きスロット（null）に突っ込む
            if (remainingCount > 0) {
                let placed = false;
                for (let i = 0; i < inventory.length; i++) {
                    if (inventory[i] === null) {
                        inventory[i] = { 
                            id: item.id, 
                            type: item.type, 
                            count: remainingCount 
                        };
                        placed = true;
                        break;
                    }
                }
                // 空きスロットもスタック先もなかった場合は入り切らない！
                if (!placed) {
                    return false;
                }
            }
        }
    }

    return true; // すべてのアイテムが綺麗に収まった！
}

// ============================================================
// 🔄 修正版：安全にアイテムを交換・移動する関数（スタック考慮型）
// ============================================================
function executeItemTrade(socketIdA, socketIdB) {
    const playerA = players[socketIdA];
    const playerB = players[socketIdB];

    const offerA = tradeOffers[socketIdA] || { tradeSlots: [], gold: 0 };
    const offerB = tradeOffers[socketIdB] || { tradeSlots: [], gold: 0 };

    if (!playerA || !playerB) {
        console.warn("[Server Warning] トレード成立時、プレイヤーデータが見つかりませんでした");
        cleanupTrade(socketIdA, socketIdB);
        return;
    }

    // 🌟 【修正】単純な空き数比較から、スタックを考慮した賢い判定に置き換え！
    const canA = canAcceptTradeItems(playerA, offerB.tradeSlots, offerA.tradeSlots);
    const canB = canAcceptTradeItems(playerB, offerA.tradeSlots, offerB.tradeSlots);

    if (!canA || !canB) {
        console.log("[Server] ❌ 双方のインベントリに空き（またはスタックの余裕）がないため、トレードを中止します");

        const cancelMessage = 'インベントリの空きが足りないため、交換がキャンセルされました。';

        // キャンセル専用イベントで通知
        io.to(socketIdA).emit('tradeCancelledBySystem', { message: cancelMessage });
        io.to(socketIdB).emit('tradeCancelledBySystem', { message: cancelMessage });

        cleanupTrade(socketIdA, socketIdB);
        return; // トレード中断
    }

    // ==========================================
    // 以降は通常の安全なトレード処理（ゴールド、アイテム移動など）
    // ==========================================

    // 1. 💰 ゴールドの計算と保存
    const goldA = Number(offerA.gold) || 0;
    const goldB = Number(offerB.gold) || 0;

    playerA.gold = (Number(playerA.gold) || 0) - goldA + goldB;
    playerB.gold = (Number(playerB.gold) || 0) - goldB + goldA;

    const userIdA = playerA.dbId || playerA.db_id || playerA.id;
    const userIdB = playerB.dbId || playerB.db_id || playerB.id;

    if (userIdA && typeof pool !== 'undefined') {
        pool.query(`UPDATE player_stats SET gold = ? WHERE user_id = ?`, [playerA.gold, userIdA]).catch(err => console.error(err));
    }
    if (userIdB && typeof pool !== 'undefined') {
        pool.query(`UPDATE player_stats SET gold = ? WHERE user_id = ?`, [playerB.gold, userIdB]).catch(err => console.error(err));
    }

    // 🌟 【第1フェーズ】アイテムの消去
    removeOfferItemsFromPlayer(playerA, offerA.tradeSlots);
    removeOfferItemsFromPlayer(playerB, offerB.tradeSlots);

    // 🌟 【第2フェーズ】アイテムの配置
    addOfferItemsToPlayer(playerB, playerA, offerA.tradeSlots); 
    addOfferItemsToPlayer(playerA, playerB, offerB.tradeSlots); 

    // 3. クライアントに最新情報を送信
    io.to(socketIdA).emit('updateInventory', playerA.inventory);
    io.to(socketIdA).emit('updateGold', playerA.gold);

    io.to(socketIdB).emit('updateInventory', playerB.inventory);
    io.to(socketIdB).emit('updateGold', playerB.gold);

    // 4. 完了通知とウィンドウを閉じる
    io.to(socketIdA).emit('tradeCompleted', { message: 'トレードが正常に完了しました！' });
    io.to(socketIdB).emit('tradeCompleted', { message: 'トレードが正常に完了しました！' });

    io.to(socketIdA).emit('closeTradeWindow');
    io.to(socketIdB).emit('closeTradeWindow');

    cleanupTrade(socketIdA, socketIdB);
    console.log("[Server] 🎉 トレード完了（フェーズ分離による完全同期処理）");
}

// ── 補助関数1：アイテムを減らす・消すだけの処理 ──
function removeOfferItemsFromPlayer(player, offeredItems) {
    if (!player.inventory || !Array.isArray(player.inventory)) return;

    offeredItems.forEach(item => {
        if (!item) return;
        const tradeCount = item.count || 1;
        const slotIndex = item.slot_index !== undefined ? item.slot_index : player.inventory.findIndex(slot => slot && slot.type === item.type);

        if (slotIndex !== -1 && player.inventory[slotIndex]) {
            const sourceItem = player.inventory[slotIndex];
            const currentCount = sourceItem.count || 1;

            const userId = player.dbId || player.db_id || (typeof player.id === 'number' ? player.id : null);

            if (currentCount > tradeCount) {
                sourceItem.count = currentCount - tradeCount;
                if (userId && typeof pool !== 'undefined') {
                    pool.query(`UPDATE user_inventory SET count = ? WHERE user_id = ? AND slot_index = ?`, [sourceItem.count, userId, slotIndex]).catch(err => {});
                }
            } else {
                player.inventory[slotIndex] = null;
                if (userId && typeof pool !== 'undefined') {
                    pool.query(`DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ?`, [userId, slotIndex]).catch(err => {});
                }
            }
        }
    });
}

// ── 補助関数2：相手のアイテムを追加するだけの処理 ──
function addOfferItemsToPlayer(toPlayer, fromPlayer, offeredItems) {
    if (!toPlayer.inventory || !Array.isArray(toPlayer.inventory)) return;

    offeredItems.forEach(item => {
        if (!item) return;
        const tradeCount = item.count || 1;

        const cleanItem = { ...item };
        delete cleanItem.originalIndex;
        delete cleanItem.slot_index;
        cleanItem.count = tradeCount;
        cleanItem.isEquipped = false;
        cleanItem.equipped = false;
        cleanItem.eMark = false;

        const isEquip = cleanItem.type === 'sword' || cleanItem.type === 'shield' || 
                        (cleanItem.name && (cleanItem.name.includes('剣') || cleanItem.name.includes('盾')));

        let stackedIndex = -1;
        if (!isEquip) {
            stackedIndex = toPlayer.inventory.findIndex(slot => {
                if (!slot) return false;
                return slot.type === cleanItem.type && (slot.name === cleanItem.name);
            });
        }

        if (stackedIndex !== -1) {
            const existingItem = toPlayer.inventory[stackedIndex];
            existingItem.count = (existingItem.count || 1) + tradeCount;
            if (typeof saveInventoryToDB === 'function') {
                saveInventoryToDB(toPlayer, existingItem, stackedIndex);
            }
        } else {
            // 💡 ここで「自分がアイテムを出したことで確実に空いているスロット」が先頭から綺麗に空きとして見つかるようになります！
            const emptyIndex = toPlayer.inventory.findIndex(slot => slot === null);
            if (emptyIndex !== -1) {
                toPlayer.inventory[emptyIndex] = cleanItem;
                if (typeof saveInventoryToDB === 'function') {
                    saveInventoryToDB(toPlayer, cleanItem, emptyIndex);
                }
            }
        }
    });
}

// 🧹 トレード情報のクリーンアップ用ヘルパー関数
function cleanupTrade(socketIdA, socketIdB) {
    delete tradeOffers[socketIdA];
    delete tradeOffers[socketIdB];
    delete tradePartners[socketIdA];
    delete tradePartners[socketIdB];
}

// 📦 個別の移動処理（提供側から個数分減らし、受け取り側に追加するヘルパー）
function transferOfferToPlayer(fromPlayer, toPlayer, offeredItems) {
    offeredItems.forEach(item => {
        if (!item) return;

        const tradeCount = item.count || 1; // 提示された個数

        // ① 渡す側のインベントリから減算、または削除
        if (fromPlayer.inventory && Array.isArray(fromPlayer.inventory)) {
            // item.slot_index（元々のインベントリ上の位置）を使って正確に対象を特定する
            const slotIndex = item.slot_index !== undefined ? item.slot_index : fromPlayer.inventory.findIndex(slot => slot && slot.type === item.type);

            if (slotIndex !== -1 && fromPlayer.inventory[slotIndex]) {
                const sourceItem = fromPlayer.inventory[slotIndex];
                const currentCount = sourceItem.count || 1;

                if (currentCount > tradeCount) {
                    // 一部だけ渡した場合：持っていた側の個数を減らす
                    sourceItem.count = currentCount - tradeCount;
                    console.log(`[Server] 📉 渡した側のアイテム個数を減らしました (Slot: ${slotIndex}, 残り: ${sourceItem.count})`);

                    // DB側の個数も更新
                    const userId = fromPlayer.dbId || fromPlayer.db_id || (typeof fromPlayer.id === 'number' ? fromPlayer.id : null);
                    if (userId && typeof pool !== 'undefined') {
                        pool.query(`UPDATE user_inventory SET count = ? WHERE user_id = ? AND slot_index = ?`, [sourceItem.count, userId, slotIndex]).catch(err => {
                            console.error("[Server Error] 渡した側のDB個数更新に失敗しました:", err.message);
                        });
                    }
                } else {
                    // 全部渡した場合：スロットを空にする
                    fromPlayer.inventory[slotIndex] = null;
                    console.log(`[Server] 🗑️ 渡した側のインベントリからアイテムを削除しました (Index: ${slotIndex})`);

                    const userId = fromPlayer.dbId || fromPlayer.db_id || (typeof fromPlayer.id === 'number' ? fromPlayer.id : null);
                    if (userId && typeof pool !== 'undefined') {
                        const deleteSql = `DELETE FROM user_inventory WHERE user_id = ? AND slot_index = ?`;
                        pool.query(deleteSql, [userId, slotIndex]).catch(err => {
                            console.error("[Server Error] 渡した側のDBスロット削除に失敗しました:", err.message);
                        });
                    }
                }
            } else {
                console.warn("[Server Warning] 渡した側のインベントリから該当アイテムが見つかりませんでした");
            }
        }

        // ② 受け取る側のインベントリに追加（スタック、または空きスロットへ）
        if (toPlayer.inventory && Array.isArray(toPlayer.inventory)) {
            const cleanItem = { ...item };
            delete cleanItem.originalIndex;
            delete cleanItem.slot_index;
            cleanItem.count = tradeCount; // 渡された個数をセット
            
            cleanItem.isEquipped = false;
            cleanItem.equipped = false;
            cleanItem.eMark = false;

            // 🌟 装備品かどうかを判定する簡易関数（必要に応じて条件を調整してください）
            const isEquip = cleanItem.type === 'sword' || cleanItem.type === 'shield' || 
                            (cleanItem.name && (cleanItem.name.includes('剣') || cleanItem.name.includes('盾')));

            let stackedIndex = -1;

            // 1. 装備品以外で、すでに同じアイテムが相手のインベントリに存在するか探す
            if (!isEquip) {
                stackedIndex = toPlayer.inventory.findIndex(slot => {
                    if (!slot) return false;
                    return slot.type === cleanItem.type && (slot.name === cleanItem.name);
                });
            }

            if (stackedIndex !== -1) {
                // 💡 すでに持っている場合は個数をプラスして合算する
                const existingItem = toPlayer.inventory[stackedIndex];
                existingItem.count = (existingItem.count || 1) + tradeCount;
                console.log(`[Server] ➕ 既存のアイテムスロットに個数を加算しました (Index: ${stackedIndex}, 合計: ${existingItem.count})`);

                // データベース上の個数も更新
                if (typeof saveInventoryToDB === 'function') {
                    saveInventoryToDB(toPlayer, existingItem, stackedIndex);
                }
            } else {
                // 2. 同じものがない場合、または装備品の場合は通常の空きスロットを探して追加
                const emptyIndex = toPlayer.inventory.findIndex(slot => slot === null);
                if (emptyIndex !== -1) {
                    toPlayer.inventory[emptyIndex] = cleanItem;
                    console.log(`[Server] ✨ 受け取る側のインベントリに追加しました (Index: ${emptyIndex}, 個数: ${tradeCount})`);

                    if (typeof saveInventoryToDB === 'function') {
                        saveInventoryToDB(toPlayer, cleanItem, emptyIndex);
                    }
                } else {
                    console.warn("[Server Warning] 受け取り側のインベントリがいっぱいです！");
                }
            }
        }
    });
}

// ============================================================
// 📊 [SECTION 2: STATE] サーバー・ステート
// 役割: 全プレイヤー、モンスター、アイテムの「現在の数値」を保持する場所
// ============================================================
let players = {};         // 参加中のプレイヤーたち
let active_venders = {}; // 🌟 追加：キーをsocket.idにして、店名や座標、出品アイテムを格納
let lastPickedItems = []; // 🌟 拾われた情報を一時保存する箱（ここがベスト！）

// ============================================================
// 🔊 [SECTION 3: RESOURCES] データベース・マスターデータ
// 役割: MySQL接続、アイテムデータ表、モンスター出現表などの管理
// ============================================================
// 2. 接続設定
const dbConfig = process.env.MYSQL_URL || 'mysql://root:yWwJPVjrLsQDapTxfyBUHPkigNLFYpDg@ballast.proxy.rlwy.net:53684/railway';

// 3. プールを作成（promise版ならこれだけで await が使えます）
const pool = mysql.createPool(dbConfig);

let connection;

// サーバー側で保持するカタログ
let ITEM_CATALOG = {};
let EQUIP_NAMES = {};
let CONSUME_NAMES = {};
let ETC_NAMES = {};
let SERVER_ITEM_NAMES = {};
let itemCategories = {};

// 🌟 画像パスを保持する変数
let ITEM_IMAGES = {};

// 🌟 アイテム解説文を保持する変数
let ITEM_DESCRIPTIONS = {};

// 🌟 動的に生成されるアイテム名簿
let ITEM_NAMES = {};

// 🌟 動的に生成される共通設定オブジェクト
let STATIC_ITEMS = {};

// 🌟 合体後の最終的なアイテム設定
let ITEM_CONFIG = {};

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
        const newCardNames = {}; // 🌟 モンスターカード名簿用の箱を追加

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
        // 停止 2026-9-24
        //console.log("🔍 DBから取得したカード一覧:", cardResults);

        cardResults.forEach(row => {
            // 停止 2026-9-24
            //console.log(`カード処理中 -> item_id: ${row.item_id}, monster_key: "${row.monster_key}", display_name: "${row.display_name}"`);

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
                // 🌟 モンスターのキー（例: 'monster1'）から最初の文字を大文字にするなどしてフォルダ名に合わせる
                // 例: 'monster1' -> 'Monster1'
                const capitalizedKey = row.monster_key.charAt(0).toUpperCase() + row.monster_key.slice(1);

                newItemCategories[row.monster_key] = "ETC";
                // 🌟 ご指定のパス構造に動的に合わせる
                newItemImages[row.monster_key] = `/card_assets/${capitalizedKey}.png`;
                newItemDescriptions[row.monster_key] = row.description || "モンスターの生態が記された貴重なカード。";
            }
        });
        
        // --- E. 🎭 アバターアイテム (avatar_item_catalog) の読み込み ---
        const newAvatarNames = {};
        const [avatarResults] = await pool.query("SELECT * FROM avatar_item_catalog");

        avatarResults.forEach(row => {
            const avatarKey = row.avatar_key || `avatar_${row.item_id}`;
            const normalizedUrl = row.icon_url
                ? (row.icon_url.startsWith('/') ? row.icon_url : `/${row.icon_url}`)
                : `/char_assets/11/11/Idle/Characters-Character11-Idle_00.png`;

            formattedCatalog[row.item_id] = {
                ...row,
                name: row.name || avatarKey,
                displayName: row.display_name || avatarKey,
                mainCategory: 'EQUIP',   // 🌟 装備分類に統一
                subCategory: 'AVATAR',   // 元の種別も残しておくと区別しやすい
                isAvatar: true,
                isTradeable: row.isTradeable !== undefined ? Boolean(row.isTradeable) : true,
                isCircleIcon: true,
                cropX: row.crop_x ?? 0.5,
                cropY: row.crop_y ?? 0.25,
                cropScale: row.crop_scale ?? 1.5
            };

            if (row.display_name) {
                newAvatarNames[avatarKey] = row.display_name;
                // もし装備名簿にも含めたい場合は下を有効化
                // newEquipNames[avatarKey] = row.display_name;
            }

            newItemCategories[avatarKey] = "EQUIP"; // 🌟 インベントリ・種別判定を EQUIP に
            newItemImages[avatarKey] = normalizedUrl;
            newItemDescriptions[avatarKey] = row.description || "キャラクターの頭部を丸く切り抜いたアバターアイテム。";
        });
        
        // --- F. 🏅 モンスター討伐の証 (monster_proof_catalog) の読み込み ---
        const newProofNames = {};
        const [proofResults] = await pool.query("SELECT * FROM monster_proof_catalog");

        proofResults.forEach(row => {
            const proofKey = row.proof_key || `proof_${row.item_id}`;
            const normalizedUrl = row.icon_url
                ? (row.icon_url.startsWith('/') ? row.icon_url : `/${row.icon_url}`)
                : `/char_assets_enemy/Monster1/Idle/tile000.png`;

            formattedCatalog[row.item_id] = {
                ...row,
                name: row.name || proofKey,
                displayName: row.display_name || proofKey,
                mainCategory: 'MONSTER_PROOF',
                isTradeable: row.isTradeable !== undefined ? Boolean(row.isTradeable) : true,
                isCircleIcon: true,
                cropX: row.crop_x ?? 0.5,
                cropY: row.crop_y ?? 0.5,
                cropScale: row.crop_scale ?? 1.5
            };

            if (row.display_name) {
                newProofNames[proofKey] = row.display_name;
            }

            newItemCategories[proofKey] = "ETC";
            newItemImages[proofKey] = normalizedUrl;
            newItemDescriptions[proofKey] = row.description || "モンスターを討伐した証のコレクションアイテム。";
        });

        // 1. メモリ上のカタログと各名簿を更新
        ITEM_CATALOG = formattedCatalog;
        EQUIP_NAMES = newEquipNames;
        CONSUME_NAMES = newConsumeNames;
        ETC_NAMES = newEtcNames;
        // 🌟 モンスターカードも含めて一元管理
        ITEM_NAMES_CARD = newCardNames; 

        itemCategories = newItemCategories;
        ITEM_IMAGES = newItemImages;
        ITEM_DESCRIPTIONS = newItemDescriptions;

        SERVER_ITEM_NAMES = {
            ...EQUIP_NAMES,
            ...CONSUME_NAMES,
            ...ETC_NAMES,
            ...newCardNames, // 🌟 ここでサーバー側の名前リストにもカードを合流！
            ...newAvatarNames,
            ...newProofNames // 🌟 討伐の証も合流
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

        // --- 🌟 STATIC_ITEMS 形式を動的に生成 ---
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

        // --- 🛡️ 描画側 (sprites.items) への流し込み ---
        if (typeof sprites !== 'undefined' && sprites.items) {
            Object.keys(ITEM_CONFIG).forEach(key => {
                const data = ITEM_CONFIG[key];
                if (!sprites.items[key]) {
                    const img = new Image();
                    img.src = data.src;
                    sprites.items[key] = [img]; 
                }
            });
        }

        // 2. 合計ステータスの計算を実行
        const targetKeys = ['str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'atk', 'matk', 'def'];

        Object.keys(ITEM_CATALOG).forEach(id => {
            const item = ITEM_CATALOG[id];

            if (item.mainCategory === 'EQUIP' && !item.isAvatar) {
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

        // 3. 初期化完了ログ
        if (ITEM_CATALOG[101]) {
            const itemName = ITEM_CATALOG[101].displayName;
            const stats = ITEM_CATALOG[101].totalFirstStats;
            // 2026-8-5停止
            //console.log(`ITEM_CATALOGの初期化完了: ${itemName}(ID:101) 合計=${stats}`);
        }

        // デバッグログ
        console.log(`現在の画像パス登録数: ${Object.keys(ITEM_IMAGES).length}件`);
        console.log(`現在の設定(ITEM_CONFIG)登録数: ${Object.keys(ITEM_CONFIG).length}件`);
        
    } catch (err) {
        console.error("❌ アイテムカタログの取得に失敗:", err);
        throw err;
    }
}

// 🎬 1. アニメーションありの設定（連番画像用）
/*
const ANIMATED_ITEMS = {
    "medal1":     { "type": "", "name": "medal1", "display_name": "メダル1", "src": "/item_assets/GoldOne_", "isAnimated": true },
    "money5":     { "type": "", "name": "money5", "display_name": "金メダル1", "src": "/item_assets/Gold_", "isAnimated": true },
    "money6":     { "type": "", "name": "money6", "display_name": "銀メダル1", "src": "/item_assets/Silver_", "isAnimated": true },
    "money7":     { "type": "", "name": "money7", "display_name": "銅メダル1", "src": "/item_assets/Bronze_", "isAnimated": true },
    "gold_one":   { "type": "", "name": "gold_one", "display_name": "ワンメダル(金)1", "src": "/item_assets/GoldOne_", "isAnimated": true },
    "gold_heart": { "type": "", "name": "gold_heart", "display_name": "ハートメダル(金)1", "src": "/item_assets/GoldHeart_", "isAnimated": true },
    "money1":     { "type": "", "name": "money1", "display_name": "10ゴールド1", "src": "", "isAnimated": true },
    "money3":     { "type": "", "name": "money3", "display_name": "100ゴールド1", "src": "", "isAnimated": true },
};
*/

/*
const ITEM_NAMES = {
    "gold":     { disp: "金塊1",            type: "ETC" },
    "sword":    { disp: "マニアックソード1",  type: "EQUIP" },
    "shield":   { disp: "トリシールド1",     type: "EQUIP" },
    "treasure": { disp: "ひみつの宝箱1",     type: "ETC" },
    "sweets":   { disp: "おいしいケーキ1",    type: "CONSUME" }
};
*/

/*
// 共通設定を流し込んでオブジェクトを作る
const STATIC_ITEMS = Object.fromEntries(
    Object.entries(ITEM_NAMES).map(([key, info]) => [
        key,
        {
            type: info.type,           // 直接取り出すだけ！
            name: key,
            display_name: info.disp,   // 直接取り出すだけ！
            src: `/item_assets/${key}.png`,
            isAnimated: false
        }
    ])
);
*/

// 📦 3. 送信用に合体させる
//const ITEM_CONFIG = { ...ANIMATED_ITEMS, ...STATIC_ITEMS };

// 🌟 レベルアップに必要な経験値のリスト（テーブル）
// index 0は使わず、index 1 = Lv1→2に必要な経験値 ... と設定します
//let LEVEL_TABLE = [0, 12, 20, 35, 60, 100, 150, 250, 280, 360, 450];
let LEVEL_TABLE = [0]; // 最初は空に近い状態で用意

// ============================================================
// :::LOAD_EXP::: 📈 データベースからの経験値テーブル読み込み
// ============================================================
async function loadExperienceTable() {
    try {
        // level順に全てのデータを取得
        const [rows] = await pool.query('SELECT level, required_exp FROM player_exp_table ORDER BY level ASC');
        
        // 配列を一度リセット
        LEVEL_TABLE = [0]; 

        rows.forEach(row => {
            // LEVEL_TABLE[1] に Lv1の必要経験値が入るように格納
            LEVEL_TABLE[row.level] = Number(row.required_exp);
        });
		// 2026-8-5停止
        //console.log(`[System] 経験値テーブルをDBから読み込みました (${rows.length}レベル分)`);
        
        // デバッグ用：Lv.7 と Lv.200 の値を確認
		// 2026-8-5停止
        //if (LEVEL_TABLE[7]) console.log(`Lv.7  MaxExp: ${LEVEL_TABLE[7]}`);
        //if (LEVEL_TABLE[200]) console.log(`Lv.200 MaxExp: ${LEVEL_TABLE[200]}`);

    } catch (err) {
        console.error('❌ 経験値テーブルの読み込みに失敗しました:', err);
        // 失敗時のバックアップ（最低限の値を手動で入れておく）
        LEVEL_TABLE = [0, 12, 20, 35, 60, 100, 150, 210, 280, 360, 450];
    }
}

let MAX_HP_TABLE = [0]; // Lvごとの最大HPを格納する配列

// ============================================================
// :::LOAD_HP::: 🏥 データベースからの最大HPテーブル読み込み
// ============================================================
async function loadMaxHPTable() {
    try {
        // level順に全てのデータを取得
        const [rows] = await pool.query('SELECT level, max_hp FROM player_max_hp ORDER BY level ASC');
        
        // 配列を一度リセット
        MAX_HP_TABLE = [0]; 

        rows.forEach(row => {
            // MAX_HP_TABLE[row.level] にそのレベルのHPを格納
            MAX_HP_TABLE[row.level] = Number(row.max_hp);
        });
		// 2026-8-5停止
        //console.log(`[System] 最大HPテーブルをDBから読み込みました (${rows.length}レベル分)`);
        
        // デバッグ用確認
		// 2026-8-5停止
        //if (MAX_HP_TABLE[1]) console.log(`Lv.1   MaxHP: ${MAX_HP_TABLE[1]}`);
        //if (MAX_HP_TABLE[200]) console.log(`Lv.200 MaxHP: ${MAX_HP_TABLE[200]}`);

    } catch (err) {
        console.error('❌ 最大HPテーブルの読み込みに失敗しました:', err);
        // 失敗時のバックアップ（Lv1の最低値など）
        MAX_HP_TABLE = [0, 65]; 
    }
}

// マップの構造データ
const MAP_DATA = {
  platforms: [
    { x: 50,  y: 450, w: 180, h: 20 },
    { x: 300, y: 300, w: 200, h: 20 }, 
    { x: 550, y: 150, w: 200, h: 20 } 
  ],
  ladders: [{ x: 580, y1: 130, y2: 565 }] // はしご
};

// 🌟 プレイヤーが乗っているプラットフォームのインデックスを返す関数
function getPlatIndexFromCoords(x, y) {
    const footY = y + 20; 

    for (let i = 0; i < MAP_DATA.platforms.length; i++) {
        const p = MAP_DATA.platforms[i];
        
        // 1. 横幅の判定（少し広めに取ると安定します）
        const inRangeX = (x >= p.x - 20 && x <= (p.x + p.w + 20));
        
        // 2. 高低差の判定
        const diffY = Math.abs(footY - p.y);

        // 🌟 ここを 40 ではなく余裕を持って 50 に設定します
        if (inRangeX && diffY < 50) {
            return i; 
        }
    }
    return null; // どれにも該当しなければ地面
}

// プログラム全体で使う図鑑の変数（空で初期化）
let ENEMY_CATALOG = {};
// 🌟 外部から参照するための配列形式
let MONSTER_CONFIGS = [];

// ============================================================
// :::LOAD_ENEMY::: 👹 データベースからモンスター図鑑・設定読み込み
// ============================================================
async function loadEnemyCatalog() {
    try {
        // SQL発行（enemy_catalogテーブルから全カラム取得）
        const [rows] = await pool.query("SELECT * FROM enemy_catalog");

        // 読み込んだデータを保持するための一時的な箱
        const newCatalog = {};
        const newConfigs = []; // 🌟 配列形式用

        rows.forEach(row => {
            // 🌟 デバッグ行：ID 20 のモンスターが読み込まれた際にログを出す
            if (row.enemy_id === 20) {
                // 2026-8-5停止
                //console.log("--- 🐛 Debug: Monster ID 20 Data ---");
                //console.log("raw row data:", row);
                //console.log("expected image path:", `/assets/images/monsters/${row.image_folder}/${row.name}.png`);
                //console.log("-------------------------------------");
            }

            // 🌟 【ステップ1】モンスターごとにランダムでオーラの種類を決定する
            let assignedAura = 'none';
            const rand = Math.random();
            if (rand < 0.15) {
                assignedAura = 'gold';   // 15%: ゴールド
            } else if (rand < 0.25) {
                assignedAura = 'red';    // 10%: レッド (15%〜25%)
            } else if (rand < 0.35) {
                assignedAura = 'blue';   // 10%: ブルー (25%〜35%)
            }

            // 1. 従来の ID をキーにしたオブジェクト形式 (ENEMY_CATALOG用)
            newCatalog[row.enemy_id] = {
                // 基本情報
                type: row.type,
                name: row.name,
                image_folder: row.image_folder, // 🌟 追加：モンスター画像のフォルダ名
                level: row.level,              // 🌟 追加：レベル
                is_boss: Boolean(row.is_boss),  // 🌟 追加：ボス判定 (0/1をtrue/falseに変換)
                
                // ステータス
                hp: row.hp,
                exp: row.exp,
                atk: row.atk,
                def: row.def,
                money: row.money,
                speed: row.speed,
                
                // 描画サイズ設定
                scale: row.scale,
                w: row.w,
                h: row.h,

                // 🌟 追加：アニメーションフレーム設定
                anim_idle: row.anim_idle,
                anim_walk: row.anim_walk,
                anim_attack: row.anim_attack,
                anim_death: row.anim_death,
                anim_jump: row.anim_jump,

                // 🌟 追加：サーバー側で決定したオーラの種類
                auraType: assignedAura,

                // 🌟 追加：更新日時（デバッグやキャッシュ管理用）
                updated_at: row.updated_at
            };

            // 2. 🌟 出力例の MONSTER_CONFIGS 形式に合わせたオブジェクトを配列に追加（w と h を追加）
            newConfigs.push({
                name: row.type,          // 例: 'tier1_1'
                id: row.name,            // 例: 'Char10'
                folder: row.image_folder, // 🌟 追加：画像フォルダ名
                death: row.anim_death,   // 18
                idle: row.anim_idle,     // 18
                attack: row.anim_attack, // 18
                jump: row.anim_jump,     // 0
                walk: row.anim_walk,     // 18
                auraType: assignedAura,  // 🌟 追加：設定データ側にもオーラを保持
                w: row.w,                // 🌟 追加：描画幅
                h: row.h,                 // 🌟 追加：描画高さ
				scale: row.scale
            });
        });

        // グローバル変数（または上位スコープの変数）を更新
        ENEMY_CATALOG = newCatalog;
        MONSTER_CONFIGS = newConfigs; // 🌟 配列を反映
        
        console.log(`✅ モンスター図鑑を読み込みました (${Object.keys(ENEMY_CATALOG).length} 件)`);
        
        // 開発時の確認用（最初の1件のデータを表示）
        if (rows.length > 0) {
            const firstId = rows[0].enemy_id;
            // 2026-8-5停止
            //console.log(`📊 サンプルデータ確認 [ID:${firstId}]:`, ENEMY_CATALOG[firstId]);
            //console.log(`📊 MONSTER_CONFIGS 形式の確認:`, MONSTER_CONFIGS[0]);
        }
        
    } catch (error) {
        console.error("❌ モンスター図鑑の読み込みに失敗しました:", error);
        // 必要に応じて throw error; して呼び出し元に通知してください
    }
}

// サーバー起動時に実行
//loadEnemyCatalog();

const ENEMY_PLAN = [
  { plat: 0,    id: 2010 }, 
  //{ plat: 0,    id: 2160 }, 
  { plat: 1,    id: 2050 }, 
  { plat: 1,    id: 2020 }, 
  { plat: 2,    id: 2080 }, 
  { plat: 2,    id: 2080 }, 
  { plat: 2,    id: 2080 },
  { plat: null,    id: 2010 }
];

// ==========================================
// 🌟 モンスターごとのドロップ設定
// ==========================================
const DROP_DATABASE = {
  "Monster1":  { table: "Drop_Monster1"},
  "Monster2":  { table: "Drop_Monster2"},
  "Monster5":  { table: "Drop_Monster3"},
  "Monster8":  { table: "Drop_Monster8"},
  "Monster16":  { table: "Drop_Monster4"},
  "Monster30":  { table: "Drop_Monster4"},
  "Char13":  { table: "Drop_Monster2"},
  "Char10":  { table: "Drop_Monster4"  },
  "Char19":  { table: "Drop_Monster4"  },
  //"monster20": { table: "drop2"  },
};

const DROP_CHANCE_TABLES = {
  "Drop_Monster1": { "drop_rate": 100, "paper": 50, "paper2": 50, "paper3": 50, "sword_r5_07": 50, "ring_sakura": 50, "ring_emerald": 50, "shield": 80,　"sword": 80, "exp": 80, "scroll30_shield": 80, "scroll30_sword": 80, "avatar_x11_y15": 50, "proof_monster1": 80, "scroll60_shield": 50, "normal_gold": 70, "avatar": 10, "pouch": 10 }, // 50%でドロップ、そのうち20%で金塊
  //"Drop_Monster1": { "drop_rate": 100, "proof_monster1": 80}, // 50%でドロップ、そのうち20%で金塊
  "Drop_Monster2": { "drop_rate": 100, "normal_gold": 70, "shield": 100,　"sword": 100, "avatar_x11_y15": 80, "avatar_x07_y12": 80 },
  "Drop_Monster3": { "drop_rate": 100, "normal_gold": 50 },
  "Drop_Monster4": { "drop_rate": 100, "normal_gold": 80, "treasure": 80, "sweets": 80, "shield": 20 },
  "Drop_Monster8": { "drop_rate": 100, "ring_silver": 50, "ring_amber": 50, "ring_amethyst": 50, "ring_crimson": 50, "ring_emerald": 50, "ring_gold": 50, "ring_ice": 50, "ring_neon": 50, "ring_obsidian": 50, "ring_sakura": 50, "pouch_slime":50 },
  
  // --- 🌟 Drop1用のオーラテーブル ---
  "Drop_Monster1_Gold": { "drop_rate": 100, "treasure": 60 },
  "Drop_Monster1_Red":  { "drop_rate": 100, "avatar": 60 },
  "Drop_Monster1_Blue": { "drop_rate": 100, "milk_tea": 60 },

   // --- 🌟 Drop2用のオーラテーブル ---
   "Drop_Monster2_Gold": { "drop_rate": 100, "freemarket": 50 },
   "Drop_Monster2_Red":  { "drop_rate": 100, "freemarket": 40 },
   "Drop_Monster2_Blue": { "drop_rate": 100, "sweets": 30 },
};

// ============================================================
// 🧠 [SECTION 4: LOGIC] 計算エンジン・判定ロジック
// 役割: 当たり判定、経験値計算、ドロップ抽選など「正誤」を決める計算
// ============================================================
// ============================================================
// :::DEBUG_CHAT::: 🤖 サーバー状況の通知・コンソール出力・チャット同期
// ============================================================
function debugChat(message, type = 'info') {
    try {
        const time = new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' });
        
        let safeType = type;
        if (typeof type === 'boolean') {
            safeType = type ? 'error' : 'info';
        }
        safeType = safeType || 'info';

        let icon = '🤖';
        let color = '\x1b[36m';
        let cssColor = '#00bcd4'; // ブラウザ用のデフォルトカラー（シアン等）

        switch (safeType) {
            case 'error':   icon = '🚨'; color = '\x1b[31m'; cssColor = '#dc2626'; break; // 赤
            case 'success': icon = '🎊'; color = '\x1b[32m'; cssColor = '#16a34a'; break; // 緑
            case 'warn':    icon = '⚠️'; color = '\x1b[33m'; cssColor = '#ca8a04'; break; // 黄
            case 'db':      icon = '🗄️'; color = '\x1b[35m'; cssColor = '#9333ea'; break; // 紫
            case 'gray':    icon = '💬'; color = '\x1b[90m'; cssColor = '#6b7280'; break; // 👈 グレー（灰色）
            default:        icon = 'ℹ️'; color = '\x1b[36m'; cssColor = '#00bcd4'; safeType = 'info'; break;
        }

        // 📡 ブラウザ側のチャット画面（HTMLとして描画される場合、spanで文字色を指定）
        io.emit('chat', {
            id: 'SYSTEM_LOG',
            name: `${icon} ${safeType.toUpperCase()}`,
            text: `<span style="color: ${cssColor};">${message}</span>`,
            time: time // 👈 左側に表示するための時間を独立して渡す
        });

        // 💻 サーバー側の黒い画面（コンソール）
        console.log(`${color}[${safeType.toUpperCase()}] ${message}\x1b[0m`);

    } catch (e) {
        console.error("🚨 debugChat内部で深刻なエラー:", e);
    }
}

/*
function handleDisconnect() {
  // 接続の作成
  connection = mysql.createConnection(dbConfig);

  // 接続実行
  connection.connect(err => {
    if (err) {
      debugChat(`⚠️ DB接続失敗。2秒後に再試行します...`, 'error');
      setTimeout(handleDisconnect, 2000); // 失敗したら2秒後にやり直し
      return;
    }
    LOG.DB('✅ MySQLデータベースに無事つながりました！');
  });

  // 🌟 接続中のエラー（突然の切断など）を監視
  connection.on('error', err => {
    console.error('MySQL実行時エラー:', err);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
      debugChat('📡 DB接続が切れました。再接続中...', 'error');
      handleDisconnect(); // 切断されたら自動で繋ぎ直す
    } else {
      throw err; // それ以外の重大なエラーは投げる
    }
  });
}

// 最初の呼び出し
handleDisconnect();
*/

// ============================================================
// :::CLASS_ENEMY::: 👾 敵キャラクターの定義・AI・物理演算
// ============================================================
class Enemy {

  // 足場の湧き位置
  static PLAT_X = 60;
  // 地面の湧き位置
  static FIELD_X = 500;

  constructor(data) {
    // 🐣 デバッグ開始：出生の記録
	// 2026-8-5停止
    //console.group(`🐣 [Monster Constructor] ID:${data.id} 生成開始`);
    //console.log("   受信データ(data):", { ...data }); // 元データをコピーして表示

    // 1. 基本情報の抽出
    this.id = data.id;
    this.platIndex = data.platIndex;
	
	this.auraType = data.auraType || 'none';
	
    this.x = data.x;
    this.y = data.y;
	
	this.spawnX = data.x;
    this.spawnY = data.y;
    this.spawnOffset = 0;
    // 2026-8-5停止
    //console.log("   初期代入直後: x=", this.x, "y=", this.y);
    
    // 2. 🌟 オフセットの計算
    const p = (this.platIndex !== null && typeof MAP_DATA !== 'undefined') ? MAP_DATA.platforms[this.platIndex] : null;
    if (p) {
        this.offset = this.x - p.x;
        this.offset = Math.max(0, Math.min(p.w - (data.w || 50) * 0.2, this.offset));
    } else {
        this.offset = 0;
    }
	
	this.spawnOffset = this.offset;

    // 3. 描画ガードフラグ
    this.isJustSpawned = true;
    this.opacity = 0;
    
    // ジャンプ関連の初期化
    this.jumpY = 0;
    this.jumpV = 0;
    this.jumpFrame = 0;

    // ⚡⚡⚡ ここが重要：resetの前後を監視 ⚡⚡⚡
    // 2026-8-5停止
	//console.log("   reset() 実行前: x=", this.x, "y=", this.y);
    this.reset(data);
    // 2026-8-5停止
	//console.log("   reset() 実行後: x=", this.x, "y=", this.y);
    // ⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡
	
    // 🌟 最終防衛ライン
    if (data.x !== undefined) this.x = data.x;
    if (data.y !== undefined) this.y = data.y;
	
	// 2026-8-5停止
    //console.log(`[最終防衛ライン通過後] ID:${this.id} 確定座標: x=${this.x}, y=${this.y}, opacity=${this.opacity}`);
    console.groupEnd(); // デバッグ終了
  }

  // ==========================================
// 🔄 状態リセット（初期化）
// ==========================================
reset(data) {
  // 1. 表示・生存フラグ
  this.alive         = true;
  // 🌟 【最重要修正】
    // 召喚直後（isJustSpawned が true）なら、不透明（1）にしない！
    //if (this.isJustSpawned) {
        this.opacity = 0; 
    //} else {
    //    this.opacity = 1;
    //}
  this.isFading      = false;
  this.deathFrame    = 0;
  
  this.x = this.spawnX;
  this.y = this.spawnY;
  this.offset = this.spawnOffset;

  // 2. 動作・タイマー
  this.kbV           = 0;
  this.isAttacking   = 0;
  this.isEnraged     = false;
  this.respawnTimer  = 0;
  this.waitTimer     = 0;
  this.offset        = Enemy.PLAT_X;
  this.dir = Math.random() < 0.5 ? 1 : -1;

  // 3. 🛡️ ステータス読み込み（ENEMY_CATALOGから直接取得）
  // 自分のIDのデータがない場合は、安全のためにID:1のデータを参照
  const config = ENEMY_CATALOG[this.id] || ENEMY_CATALOG[1] || {};

  this.type  = config.type  || 'normal';
  this.scale = config.scale || 0.2;

  // DBの値を直接代入（値がない場合のデフォルト値を設定してエラーを防止）
  this.maxHp = config.hp    || 100;
  this.hp    = config.hp    || 100;
  this.atk   = config.atk   || 10;
  this.def   = config.def   || 0;
  this.speed = config.speed || 1.0;
  this.exp   = config.exp   || 0;
  this.money = config.money || 0;

  // 4. サイズ計算
  // ※ config.w や h が取得できなかった場合のためにデフォルトサイズ(50)を指定
  const baseW = config.w || 50;
  const baseH = config.h || 50;
  this.w = baseW * this.scale * 0.2;
  this.h = baseH * this.scale * 0.2;

  // 🌟 5. 【修正】ここがポイント！
    // 既に x, y が決まっているなら、initPosition（強制リセット）を実行しない！
    // 🌟 修正：isPatching フラグが立っている、または既に座標があるならスキップ！
    //if (this.isPatching || (this.x !== undefined && this.y !== undefined)) {
    //    console.log(`[デバッグ] ID:${this.id} はパッチ中または座標指定済みのため、位置リセットをスキップ`);
    //} else {
        this.initPosition();
    //}
	// 🌟 6. 復活時にオーラを新しくランダム抽選し直す
  const rand = Math.random();
  if (rand < 0.15) {
      this.auraType = 'gold';   // 15%: ゴールド
  } else if (rand < 0.25) {
      this.auraType = 'red';    // 10%: レッド
  } else if (rand < 0.35) {
      this.auraType = 'blue';   // 10%: ブルー
  } else {
      this.auraType = 'none';   // 65%: なし
  }
}

  // 初期位置を決める内部処理
  initPosition() {
    // 🌟 1. 【最強のガード】
    // 既に x, y が決まっているなら、初期化ロジック（足場計算含む）を完全にスキップ！
    //if (this.x !== undefined && this.y !== undefined) {
    //    console.log(`[デバッグ] ID:${this.id} は座標指定済みのため、初期化ロジックをスキップ`);
    //    return; 
    //}
	
	if (this.spawnX !== undefined) return;

    // 2. ここから下が「座標がない時」だけ動くロジック
    if (this.platIndex !== null) {
        const p = MAP_DATA.platforms[this.platIndex];
        this.x = p.x;
        this.y = p.y; // 👈 ここで強制リセットされていたのが犯人です
    } else {
        this.x = Enemy.FIELD_X;
        this.y = 550; // 地面
    }
}

  // ======================================================
  // ⚙️ フレームごとの更新処理
  // ======================================================
  update() {
    // 出現時のフェードイン
    if (this.spawnAlpha < 1) {
		this.spawnAlpha += 0.05; // 徐々に表示する
		this.opacity = this.spawnAlpha; // 描画時の不透明度に反映
	}

    // 1. 死亡・消滅・復活の管理
    if (this.handleDeathAndRespawn()) return;

    // 2. 物理計算（ノックバック・ジャンプ）
    this.applyKnockback();
    this.applyJumpPhysics();

    // 3. AI行動（移動ロジック）
    this.updateAI();

    // 4. 最終的な表示座標の計算
    this.calculateFinalPosition();
  }

  // --- 内部処理用メソッド（updateを小分けにしたもの） ---

  // 💀 死亡・復活管理
  handleDeathAndRespawn() {
    // 1. フェードアウト中（死亡演出中）の処理
    if (this.isFading) {
      if (++this.deathFrame > 40) {
        this.alive = false;          // 生存フラグをオフ
        this.isFading = false;       // フェード演出終了
        // プラットフォームの有無に応じて復活待機時間を設定
        this.respawnTimer = (this.platIndex === null) ? 300 : 150;
      }
      return true; // 死亡処理中のため、以降の更新をスキップ
    }

    // 2. 死亡状態（リスポーン待ち）の処理
    if (!this.alive) {
      if (--this.respawnTimer <= 0) {
        // --- 🔍 ここにデバッグ行を追加 ---
		// 停止 2026-9-24
        //console.group(`🔄 [Respawn Debug] ID:${this.id} 復活の瞬間`);
        //console.log("リセット前: opacity =", this.opacity, "alive =", this.alive);
        
        this.reset();
        
		// 停止 2026-9-24
        //console.log("リセット後: opacity =", this.opacity, "alive =", this.alive);
        console.groupEnd();
        // ------------------------------
        
        // 特定のプラットフォーム上の場合、念のためここでも透明化を保証
        if (this.platIndex !== null) this.opacity = 0;
      }
      return true;
    }

    // 生存中の場合は false を返し、通常の更新処理を続行
    return false;
  }

  // 💥 ノックバック処理
  applyKnockback() {
    // 1. ノックバック速度が十分に小さくなったら停止
    if (Math.abs(this.kbV) < 0.1) {
      this.kbV = 0;
      return;
    }

    // 現在乗っているプラットフォームのデータを取得
    const p = (this.platIndex !== null) ? MAP_DATA.platforms[this.platIndex] : null;

    if (!p) {
      // 2. 空中（または地面なし）の場合：ワールド座標(x)を直接動かす
      this.x += this.kbV;
      // 画面外（0〜800）に出ないようにクランプ
      this.x = Math.max(0, Math.min(800 - this.w, this.x));
    } else {
      // 3. プラットフォーム上の場合：プラットフォーム内での相対位置(offset)を動かす
      this.offset += this.kbV;
      // プラットフォームの端から落ちないように制限
      this.offset = Math.max(0, Math.min(p.w - this.w, this.offset));
    }

    // 4. 摩擦・空気抵抗による速度減衰（毎フレーム 15% 減少）
    this.kbV *= 0.85;
  }

  // 🌟 ジャンプ・物理演算
applyJumpPhysics() {
  // 1. 浮遊属性の判定
  // 1000番台の特定ID、または 2000番台すべて（2000〜2999）を対象にする
  const isFloating = [1010, 1020, 1030].includes(this.id) || (this.id >= 2000 && this.id < 3000);

  // 2. 空中にいる、またはジャンプ速度がある場合の処理
  if (this.jumpY < 0 || this.jumpV !== 0) {
    this.jumpV += 0.5;         // 重力を加算
    this.jumpY += this.jumpV;  // 座標を更新

    // 地面（y=0）に着地した判定
    if (this.jumpY >= 0) {
      this.jumpY = 0;          // 座標を地面に固定
      this.jumpV = 0;          // 速度をリセット
    }
  } 
  // 3. 地上にいて、かつ浮遊キャラでない場合、低確率(1%)でジャンプ
  else if (!isFloating && Math.random() < 0.01) {
    this.jumpV = -7;           // 上方向への初速を与える
  }
}

  // 🐾 AI移動ロジック
  updateAI() {
    // 1. 待機タイマーの処理（休憩中ならカウントダウンして終了）
    if (this.waitTimer > 0) {
      this.waitTimer--;
      return;
    }

    // プレイヤーリストを配列化して、最初のプレイヤーをターゲットに設定
    const playersArray = Object.values(players || {});
    const target = playersArray[0];

    // 2. 状態による分岐
    if (this.isEnraged && target) {
      // 怒り（追跡）状態：ターゲットに向かって移動
      this.moveTowardsTarget(target);
    } else {
      // 通常状態：巡回（パトロール）移動
      this.movePatrol();

      // 3. 巡回中の「気まぐれ」による状態変化（約1%の確率）
      if (Math.random() < 0.01) {
        // ランダムな待機時間を設定（50〜250フレーム）
        this.waitTimer = Math.floor(Math.random() * 200) + 50;
        // 次に動き出す時の向きをランダムに反転
        this.dir *= (Math.random() > 0.5 ? 1 : -1);
      }
    }
  }

  // 🏃 プレイヤーを追いかける（ピクピク修正・最適化版）
moveTowardsTarget(target) {
    // 💡 1. 到着時のピクピク防止（デッドゾーン設定）
    // プレイヤーとの距離が5px以内なら、それ以上移動計算を行わないことで
    // ターゲットと重なった時に向きが高速で反転する現象を防ぎます。
    const dx = target.x - this.x;
    if (Math.abs(dx) < 5) {
        return; // 移動処理を中断してその場で静止
    }

    // 2. ターゲットの方向（左:-1, 右:1）を決定
    this.dir = (dx < 0) ? -1 : 1;
    
    // 追跡時のスピード調整
    // 「のっそり」感が気になる場合は、この 1.5 の数値を 2.0 〜 2.5 に上げてください
    const moveStep = this.speed * 1.5 * this.dir;
    
    // 現在の足場情報を取得
    const p = (this.platIndex !== null) ? MAP_DATA.platforms[this.platIndex] : null;

    if (!p) {
        // 3. 空中（または地面なし）の場合の移動
        let nextX = this.x + moveStep;

        // ターゲットを通り過ぎないように位置を調整（追い越し防止）
        if (Math.abs(target.x - this.x) < Math.abs(moveStep)) {
            nextX = target.x;
        }

        // 指定された画面範囲内（400〜800-w）であれば座標を更新
        if (nextX > 400 && nextX < 800 - this.w) {
            this.x = nextX;
        }
    } else {
        // 4. プラットフォーム上の場合の移動
        this.offset += moveStep;

        // 足場の端に到達した場合の処理
        if (this.offset < 0 || this.offset > p.w - this.w) {
            // 座標を端に固定し、1秒間（60フレーム）立ち止まる
            this.offset = Math.max(0, Math.min(p.w - this.w, this.offset));
            this.waitTimer = 60;
        }
        
        // オフセットをワールド座標(x)に反映
        this.x = p.x + this.offset;
    }
}

  // 🚶 巡回移動（パトロール）
movePatrol() {
	// 🌟 これを追加（毎フレーム実行されます）
    if (this.id === 2160) {
        //console.log(`[監視中] ID:2160 現在地X:${this.x.toFixed(1)}, Dir:${this.dir}`);
    }
	
    // 現在乗っているプラットフォームのデータを取得
    const p = (this.platIndex !== null) ? MAP_DATA.platforms[this.platIndex] : null;

    // --- 🔍 デバッグ：巡回開始前の状態 ---
    // もしここでログが大量に出すぎる場合は、特定のIDの時だけ表示するように変更してください
    // console.log(`[Patrol] ID:${this.id} X:${this.x.toFixed(1)} platIndex:${this.platIndex} Dir:${this.dir}`);

    if (!p) {
        // 1. 地面がない（空中・自由移動）場合：画面の左右端で反転
        this.x += this.speed * this.dir;

        // 左端に到達
        if (this.x < SETTINGS.SYSTEM.ENEMY_MIN_X) {
            //console.log(`[Patrol Debug] ID:${this.id} 反転！左端到達. 現在X:${this.x.toFixed(1)}, MIN_X:${SETTINGS.SYSTEM.ENEMY_MIN_X}`);
            this.x = SETTINGS.SYSTEM.ENEMY_MIN_X;
            this.dir = 1; // 右へ反転
        }
        // 右端に到達
        else if (this.x > SETTINGS.SYSTEM.ENEMY_MAX_X - this.w) {
            //console.log(`[Patrol Debug] ID:${this.id} 反転！右端到達. 現在X:${this.x.toFixed(1)}, MAX_X:${SETTINGS.SYSTEM.ENEMY_MAX_X}`);
            this.x = SETTINGS.SYSTEM.ENEMY_MAX_X - this.w;
            this.dir = -1; // 左へ反転
        }
    } else {
        // 2. プラットフォーム上の場合：足場の端で反転＆一時停止
        this.offset += this.speed * this.dir;

        // 足場の左端に到達
        if (this.offset <= 0) {
            //console.log(`[Patrol Debug] ID:${this.id} 反転！プラットフォーム左端到達. Offset:${this.offset.toFixed(1)}`);
            this.offset = 0.5;    // めり込み防止の微調整
            this.dir = 1;         // 右へ反転
            this.waitTimer = 40;  // 立ち止まって考える時間
        }
        // 足場の右端に到達
        else if (this.offset >= p.w - this.w) {
            //console.log(`[Patrol Debug] ID:${this.id} 反転！プラットフォーム右端到達. Offset:${this.offset.toFixed(1)}`);
            this.offset = p.w - this.w - 0.5; // めり込み防止の微調整
            this.dir = -1;                    // 左へ反転
            this.waitTimer = 40;              // 立ち止まって考える時間
        }
    }
}

  // 🎯 最終座標の決定
  calculateFinalPosition() {
    // 1. キャラクターの特性（浮遊しているかどうか）を判定
    const isFloating = [1010, 1020, 1030].includes(this.id);
    const floatOffset = isFloating ? 12 : 0; // 浮遊キャラは地面から12px浮かせる

    // 🌟 どんな場所にいても、リスポーン直後はここで確実に透明度を徐々に上げる（0.02ずつ）
    if (this.opacity < 1) {
        this.opacity = Math.min(1, this.opacity + 0.03); // ちょっとキリ良く 0.03 にしても見栄えが良いです
    }
    
    // 現在の足場情報を取得
    const p = (this.platIndex !== null) ? MAP_DATA.platforms[this.platIndex] : null;

    if (!p) {
      // 2. 地面（プラットフォーム外）にいる場合
      // 基本の地面の高さから、自身の高さと浮遊オフセットを引く
      this.y = SETTINGS.SYSTEM.GROUND_Y - this.h - floatOffset;
    } else {
      // 3. プラットフォーム上にいる場合
      // 足場の位置とオフセットから現在地を算出
      this.x = p.x + this.offset;
      this.y = p.y - this.h - floatOffset;
    }

    // 4. ジャンプによる高さの変化を最終的なY座標に加算
    this.y += (this.jumpY || 0);
  }
}

// --- ⚙️ チャンネル設定 ---
const MAX_CHANNELS = 5; 
// [1, 2, 3, 4, 5] という配列を作る
const CHANNELS = Array.from({ length: MAX_CHANNELS }, (_, i) => i + 1);

// --- 👾 チャンネル別・自動生成システム ---
// 1つの配列ではなく、チャンネルIDをキーにした「箱（オブジェクト）」にします
let enemies = {};
let droppedItems = {};

// ============================================================
// :::INIT_MONSTER::: 👹 チャンネルごとの敵配置とドロップ枠初期化
// ============================================================
function initMonsters() {
    CHANNELS.forEach(chId => {
        enemies[chId] = ENEMY_PLAN.map(p => {
            // 図鑑やプランからオーラを決める、または抽選する
            let assignedAura = p.auraType || 'none';
            if (!p.auraType) {
                const rand = Math.random();
                if (rand < 0.15) assignedAura = 'gold';
                else if (rand < 0.25) assignedAura = 'red';
                else if (rand < 0.35) assignedAura = 'blue';
            }

            const enemy = new Enemy({ 
                id: p.id, 
                platIndex: p.plat,
                auraType: assignedAura // 🌟 個体にオーラをセット！
            });

            // 🔍 【デバッグ用】本当に生成時にオーラが入っているか確認
			// 2026-8-5停止
            //console.log(`[Step1 Spawn] 敵ID:${enemy.id} 型:${enemy.type} オーラ:${enemy.auraType}`);

            return enemy;
        });
        
        droppedItems[chId] = [];
    });

    LOG.SYS(`✅ ${MAX_CHANNELS}チャンネル分の敵・ドロップ情報を初期化しました`);
}

// ============================================================
// :::START_SERVER::: 🚀 起動シーケンス・全データ読み込み・サーバー待機
// ============================================================
async function startServer() {
    try {
        // --- 1. DBから全てのカタログを読み込む ---
		await loadFullItemCatalogs();
        await loadItemCatalogFromDB();
        await loadEnemyCatalog();

        // 🌟 【ここに追加！】DBから「インベントリに入るべきアイテム」を動的にロード
        const [consumeRows] = await pool.query("SELECT name FROM item_consume_catalog");
		const [equipRows] = await pool.query("SELECT name FROM item_equip_catalog");
		const [etcRows] = await pool.query("SELECT name FROM item_etc_catalog");

		inventoryTypes = new Set([
			...consumeRows.map(row => row.name),
			...equipRows.map(row => row.name),
			...etcRows.map(row => row.name)
		]);
        console.log(`✅ インベントリ対象アイテムのロード完了: ${inventoryTypes.size} 件`);

        // --- 2. データが揃った後にモンスターを配置 ---
        initMonsters();
        
        await loadExperienceTable();
        await loadMaxHPTable();

        // --- 3. 最後にサーバーを起動 ---
        const PORT = process.env.PORT || 3000;
        
        http.listen(PORT, () => {
            console.log(`-----------------------------------------`);
            console.log(`🚀 Server running on http://localhost:${PORT}`);
            console.log(`📦 Item Catalog: Synced`);
            console.log(`👾 Monster Catalog: Synced`);
            console.log(`-----------------------------------------`);
        });

    } catch (err) {
        console.error("❌ サーバーの起動に失敗しました:", err);
        process.exit(1);
    }
}

// ==========================================
// プログラムの実行開始
// ==========================================
startServer();

// ============================================================
// :::ADD_EXP::: 🌟 経験値加算・レベルアップ判定・HP/AP更新
// ============================================================
function addExperience(player, amount, socket) {
    // 🛡️ ガード：プレイヤーがいない、または加算量が数値でない場合は即終了
    if (!player || isNaN(amount)) return;

    try {
        // 数値であることを保証して計算
        player.exp = (Number(player.exp) || 0) + Number(amount);
    } catch (e) {
        console.error("❌ 経験値計算中にエラー:", e);
    }

    // 2. 現在のレベルに応じた必要経験値をテーブルから取得
    let requiredExp = LEVEL_TABLE[player.level] || (player.level * 100);
    player.maxExp = requiredExp;

    // 2026-8-30停止
    //debugChat(`[EXP] ${player.name}: +${amount} (Total: ${player.exp} / Next: ${requiredExp})`);

    let leveledUp = false; // 🌟 レベルアップ判定用フラグ

    // 3. レベルアップ判定（whileを使うと、一気に2レベル上がる場合にも対応できます）
    while (player.exp >= requiredExp) {
        player.exp -= requiredExp; // 経験値を引いて余りを繰り越す
        player.level = (Number(player.level) || 1) + 1;
        leveledUp = true; // 🌟 レベルアップ発生
        
        // 🌟 AP（能力ポイント）の加算
        player.ap = (Number(player.ap) || 0) + 5; 

        // 🌟 【修正箇所】固定値加算から「テーブル参照」に変更
        // テーブルにデータがあればそれを採用し、なければ安全策として+20する
        const nextMaxHP = MAX_HP_TABLE[player.level];
        if (nextMaxHP) {
            player.maxHp = nextMaxHP;
        } else {
            player.maxHp = (Number(player.maxHp) || 100) + 20; 
        }
        
        // 🌟 【修正箇所】新しい最大HPで全回復
        player.hp = player.maxHp;
        
        // 🌟 サーバーから「レベルアップしたよ！」と全員に合図を送る
        io.emit('level_up_effect', { 
            playerId: player.id 
        });
        
        // 次のレベルの必要量を再取得
        requiredExp = LEVEL_TABLE[player.level] || (player.level * 100);
        player.maxExp = requiredExp;

        console.log(`[LEVEL UP] ${player.name} が Lv.${player.level} になりました！ (MaxHP: ${player.maxHp})`);
        debugChat(`🎊${player.name}がレベル${player.level}に上がりました！最大HPが${player.maxHp}に増加し、体力が全回復しました！`);
    }

    // ==========================================
    // 🌟 【追加】計算とレベルアップ判定の最後にクライアントへ通知する
    // ==========================================
    if (socket) {
        socket.emit('exp_updated', {
            exp: player.exp,
            level: player.level,
            maxExp: player.maxExp,
            hp: player.hp,
            maxHp: player.maxHp,
            leveledUp: leveledUp
        });
    }
}

// ============================================================
// :::SPAWN_MONSTER_CARD_DROP::: 🃏 モンスターカードのドロップ処理（完全動的対応版）
// ============================================================
function spawnMonsterCardDrop(enemy, chId) {
    try {
        if (!enemy || !chId || !droppedItems[chId]) return;

        // --- 確率の判定 (例: 5.0 = 5%) ---
        const cardDropChance = 95.0; 
        if (Math.random() * 100 > cardDropChance) return;

        // 🌟 敵のタイプや名前から、自動で動的にキーと名称を生成する
        // 例: enemy.type が "GreenSlime" なら、monsterKey は "greenslime" になる
        let rawType = enemy.type || enemy.monsterKey || enemy.name || 'monster1';
        let monsterKey = String(rawType).toLowerCase().replace(/\s+/g, ''); // スペースや大文字を正規化

        // もし "monster1" のような形式ではなく名前そのもの（例: "slime" など）の場合、
        // データベースや図鑑で扱いやすいように "slimeカード" のような名前に整える
        let baseCardName = enemy.displayName || enemy.name || monsterKey;
        // 末尾に「カード」という文字がすでに入っていなければ綺麗につける
        if (!baseCardName.includes('カード')) {
            baseCardName += 'カード';
        }

        // 仮のカードID（ID管理が必要な場合は適当なハッシュや連番、またはenemy.id等から生成）
        let cardId = enemy.cardId || (40000 + Math.abs(hashCode(monsterKey)) % 1000);

        // 🌟 1〜6のランクを等確率で決定
        const cardRank = Math.floor(Math.random() * 6) + 1;
        const rankNames = { 1: 'ブロンズ', 2: 'シルバー', 3: 'ゴールド', 4: 'プラチナ', 5: 'ダイヤモンド', 6: '虹' };
        
        const finalCardName = `${baseCardName} (${rankNames[cardRank]})`;

        const fixedSpawnY = enemy.y + (enemy.h || 32) - 50;
        const centerX = enemy.x + (enemy.w || 32) / 2;

        const newCardItem = {
            id: Date.now() + Math.random(),
            x: centerX,
            y: fixedSpawnY,
            vx: (Math.random() - 0.5) * 4,
            vy: -4 - Math.random() * 2,
            type: monsterKey,          
            cardId: cardId,          
            name: finalCardName,       
            cardRank: cardRank,         // どのランクのカードか
            monsterKey: monsterKey,     // DB保存用のキー
            ch: chId,
            landed: false,
            phase: Math.random() * Math.PI * 2
        };

        droppedItems[chId].push(newCardItem);
        console.log(`[Card Drop] ch:${chId} に ${finalCardName} (ランク:${cardRank}) がドロップしました！`);

    } catch (error) {
        console.error("❌ spawnMonsterCardDropエラー:", error);
    }
}

// 補助関数：文字列から安定した数値IDを生成するハッシュ関数（カードID自動生成用）
function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}

function spawnDropItems(enemy, chId) {

	// 停止 2026-9-24
	//console.log(`[Debug] 撃破されたモンスター: ${enemy.type}, オーラ: ${enemy.auraType}`);
	
    try {
        // --- 1. 基本チェック ---
        // 🌟 修正：droppedItems[chId] が存在するかチェック
        if (!enemy || !chId || !droppedItems[chId]) return;

        // --- 2. ドロップテーブルの決定 ---
        const setting = DROP_DATABASE[enemy.type] || { table: "drop3" };
        const chances = DROP_CHANCE_TABLES[setting.table];
        if (!chances) return;

        // --- 3. ドロップするアイテムの抽選 ---
        let itemsToDrop = [];
        const dropRoll = Math.random() * 100;
        
        if (dropRoll <= (chances.drop_rate || 100)) {
            for (let type in chances) {
                if (type === "drop_rate") continue;
                if (Math.random() * 100 < chances[type]) {
                    itemsToDrop.push(type);
                }
            }
        }
		
		// ========================================================
        // 🌟 【ここに追加！】Drop1〜4ごとのオーラ別ドロップ抽選
        // ========================================================
        if (enemy.auraType && enemy.auraType !== 'none') {
            // 例: "Drop1" + "_" + "Red" -> "Drop1_Red" というテーブル名を作る
            const auraTableName = `${setting.table}_${enemy.auraType.charAt(0).toUpperCase() + enemy.auraType.slice(1)}`;
            
            if (DROP_CHANCE_TABLES[auraTableName]) {
                const auraTable = DROP_CHANCE_TABLES[auraTableName];
                const auraDropRoll = Math.random() * 100;

                if (auraDropRoll <= (auraTable.drop_rate || 100)) {
                    for (let type in auraTable) {
                        if (type === "drop_rate") continue;
                        if (Math.random() * 100 < auraTable[type]) {
                            itemsToDrop.push(type);
                        }
                    }
                }
            }
        }

        // --- 4. アイテムの生成と配置（モンスター基軸で均等＆コンパクトに拡散） ---
        const enemyWidth = enemy.w || 32;
        const enemyHeight = enemy.h || 32;
        const originX = enemy.x + enemyWidth / 2;
        const originY = enemy.y + enemyHeight / 2;
        const fixedSpawnY = originY - 12;

        // 🌟 wiki_images 専用：現在メモリにあるキャッシュのみを同期参照
        const rawWikiList = (typeof global !== 'undefined' && Array.isArray(global.cachedWikiImages) && global.cachedWikiImages.length > 0)
            ? global.cachedWikiImages
            : ((typeof cachedWikiImages !== 'undefined' && Array.isArray(cachedWikiImages)) ? cachedWikiImages : []);

        const validWikiPhotos = Array.isArray(rawWikiList)
            ? rawWikiList.filter(r => {
                if (!r || typeof r !== 'object') return false;
                const src = (typeof resolveWikiPhotoSrc === 'function')
                    ? resolveWikiPhotoSrc(r)
                    : (r.image_url || r.image_data || r.photo_src || '');
                return typeof src === 'string' && src.trim().length > 0;
            })
            : [];

        if (validWikiPhotos.length === 0 && typeof fetchWikiImagesForDrop === 'function') {
            fetchWikiImagesForDrop().catch(err => {
                console.error('❌ [PHOTO_DROP_WIKI_PREFETCH_ERROR]:', err);
            });
        }

        // ★ 100%ドロップ維持：wiki_images に有効な画像があるときのみ、他のアイテムと同時に追加
        if (validWikiPhotos.length > 0) {
            itemsToDrop.push('photo_drop');
        }

        // 🌟 モンスターカードも「他のアイテムと同じ並び」に入れるため itemsToDrop へ合流
        // （重複を許容して1枚〜2枚追加したい場合はここで push）
        const rawMonsterType = enemy.type || enemy.monsterKey || enemy.name || 'monster1';
        const monsterKey = String(rawMonsterType).toLowerCase().replace(/\s+/g, '');
        let baseCardName = enemy.displayName || enemy.name || monsterKey;
        if (!baseCardName.includes('カード')) {
            baseCardName += 'カード';
        }
        const cardId = enemy.cardId || (40000 + Math.abs(typeof hashCode === 'function' ? hashCode(monsterKey) : 0) % 1000);
        const rankNames = {
            1: 'ブロンズ',
            2: 'シルバー',
            3: 'ゴールド',
            4: 'プラチナ',
            5: 'ダイヤモンド',
            6: '虹'
        };

        const cardDropChance = 95.0; // 必要に応じて調整
        const cardRollCount = 1;    // 二つ出てもよい設定（1にすれば1枚）
        for (let c = 0; c < cardRollCount; c++) {
            if (Math.random() * 100 <= cardDropChance) {
                const cardRank = Math.floor(Math.random() * 6) + 1;
                itemsToDrop.push({
                    type: 'monster_card',
                    cardId: cardId,
                    cardRank: cardRank,
                    monsterKey: monsterKey,
                    name: `${baseCardName} (${rankNames[cardRank]})`,
                    displayName: `${baseCardName} (${rankNames[cardRank]})`,
                    display_name: `${baseCardName} (${rankNames[cardRank]})`,
                    iconUrl: `/card_assets/${monsterKey.charAt(0).toUpperCase() + monsterKey.slice(1)}.png`,
                    icon_url: `/card_assets/${monsterKey.charAt(0).toUpperCase() + monsterKey.slice(1)}.png`
                });
            }
        }

        if (itemsToDrop.length === 0) return;

        const totalCount = itemsToDrop.length;
        // 🌟 幅を節約しつつ、アイテム同士が少し重なる程度の均等間隔
        const stepX = totalCount > 10 ? 7 : (totalCount > 5 ? 9 : 11);
        const maxHalf = Math.max(1, (totalCount - 1) / 2);

        itemsToDrop.forEach((entry, i) => {
            const isCardDrop = Boolean(entry && typeof entry === 'object' && entry.type === 'monster_card');
            const type = isCardDrop ? entry.type : entry;

            // 🌟 モンスター中心（originX）を基準に全アイテム（カード含む）を均等な等間隔で配置
            const centeredIndex = i - (totalCount - 1) / 2;
            const offsetX = centeredIndex * stepX;

            // 🌟 中心からの均等な比率に合わせて横幅を抑えつつ外へ広がる初速を付与
            const ratio = centeredIndex / maxHalf;
            const outwardVx = ratio * 2.0;
            const outwardVy = -4.2 - Math.abs(ratio) * 0.8;

            // アイテムの個別性能鑑定 (既存のロジック)
            const stats = identifyItem(type);

            // 🌟 カタログ取得の判定をより確実に（ラストソード 10035 / 剣 101 / 盾 102 / エメラルドリング 30005）
            const typeLower = String(type || '').toLowerCase();
            const isLastSwordDrop = (typeLower === 'sword_r5_07' || typeLower === '10035');
            const isRingDrop = (typeLower === 'ring_emerald' || typeLower === 'ring' || typeLower.startsWith('ring_'));
            const catalogId =
                isLastSwordDrop ? 10035 :
                (type === 'sword') ? 101 :
                (type === 'shield') ? 102 :
                isRingDrop ? 30005 :
                null;
            const catalogBase = (catalogId && typeof ITEM_CATALOG !== 'undefined' && (ITEM_CATALOG[catalogId] || ITEM_CATALOG[String(catalogId)]))
                                ? (ITEM_CATALOG[catalogId] || ITEM_CATALOG[String(catalogId)])
                                : null;

            const initAtk = (stats.atk !== undefined) ? stats.atk : (catalogBase ? catalogBase.atk : 0);
            const initDef = (stats.def !== undefined) ? stats.def : (catalogBase ? catalogBase.def : 0);
            const initMatk = (stats.matk !== undefined) ? stats.matk : (catalogBase ? catalogBase.matk : 0);
            const initStr = (stats.str !== undefined) ? stats.str : (catalogBase ? catalogBase.str : 0);
            const initDex = (stats.dex !== undefined) ? stats.dex : (catalogBase ? catalogBase.dex : 0);
            const initInt = (stats.int !== undefined) ? stats.int : (catalogBase ? catalogBase.int : 0);
            const initLuk = (stats.luk !== undefined) ? stats.luk : (catalogBase ? catalogBase.luk : 0);
            const initMaxHp = (stats.maxHp !== undefined) ? stats.maxHp : (catalogBase ? catalogBase.maxHp : 0);
            const initMaxMp = (stats.maxMp !== undefined) ? stats.maxMp : (catalogBase ? catalogBase.maxMp : 0);

            const calcInitialStatTotal = Math.floor(
                (Number(initAtk) || 0) +
                (Number(initDef) || 0) +
                (Number(initMatk) || 0) +
                (Number(initStr) || 0) +
                (Number(initDex) || 0) +
                (Number(initInt) || 0) +
                (Number(initLuk) || 0) +
                Math.floor((Number(initMaxHp) || 0) / 10) +
                Math.floor((Number(initMaxMp) || 0) / 10)
            );

            const resolvedFirstStats = (
                catalogBase &&
                catalogBase.totalFirstStats !== undefined &&
                catalogBase.totalFirstStats !== null &&
                Number(catalogBase.totalFirstStats) !== 0
            )
                ? Math.floor(Number(catalogBase.totalFirstStats))
                : calcInitialStatTotal;

            const fallbackLv = isLastSwordDrop ? 20 : 50;

            // アイテムオブジェクトの組み立て
            const newItem = {
                id: Date.now() + Math.random() + i,
                x: originX + offsetX,
                y: fixedSpawnY - Math.abs(centeredIndex) * 1.2,
                vx: outwardVx,
                vy: outwardVy,
                type: type,
                ch: chId, // 🌟 どのチャンネルのアイテムか保持
				
				// 🌟 【ここに追加！】新しく生み出されたアイテムは最初はもちろん未装備
                isEquipped: false,

                // 🌟 ここで強制的に値を代入
                lv: (catalogBase && catalogBase.lv !== undefined) ? catalogBase.lv : fallbackLv,
                
				category: (catalogBase && catalogBase.category) ? catalogBase.category : ((isLastSwordDrop || type === 'sword') ? "sword" : (type === 'shield' ? "shield" : "")),
				totalUpgrade: (catalogBase && catalogBase.totalUpgrade !== undefined) ? catalogBase.totalUpgrade : 7,
                star: (catalogBase && catalogBase.star !== undefined) ? catalogBase.star : 0,
                successCount: 0,
                failCount: 0,
                isTradeable: (catalogBase && catalogBase.isTradeable !== undefined) ? catalogBase.isTradeable : true,

                // ステータス (鑑定結果 stats を優先、なければカタログ)
                atk: initAtk,
                def: initDef,
                matk: initMatk,

                // 詳細ステータス (0で上書きされないよう慎重に代入)
                str: initStr,
                dex: initDex,
                int: initInt,
                luk: initLuk,
                maxHp: initMaxHp,
                maxMp: initMaxMp,

                // 表示名と色
                name: (type === 'sword' ? "剣" : (type === 'shield' ? "盾" : type)) + stats.qualityLabel,
                color: stats.itemColor,

                phase: Math.random() * Math.PI * 2,
                landed: false,
                totalFirstStats: resolvedFirstStats,
                // 🌟 ログイン時・インベントリ構築時とアルゴリズムを統一（Math.floor で端数切り捨て）
                totalALLStats: calcInitialStatTotal
            };

            // カードドロップ時のプロパティ反映
            if (isCardDrop) {
                newItem.category = 'card';
                newItem.isCard = true;
                newItem.cardId = entry.cardId;
                newItem.cardRank = entry.cardRank;
                newItem.rank = entry.cardRank;
                newItem.monsterKey = entry.monsterKey;
                newItem.name = entry.name;
                newItem.displayName = entry.displayName;
                newItem.display_name = entry.display_name;
                newItem.iconUrl = entry.iconUrl;
                newItem.icon_url = entry.icon_url;
            }

            // 特殊処理（メダル・金塊・写真ドロップ）
            if (type === 'medal1') {
                newItem.goldValue = enemy.money;
            } else if (type === 'normal_gold') {
                newItem.goldValue = Math.floor(enemy.money * 1.5);
            } else if (type === 'gold_heart') {
                newItem.goldValue = enemy.money * 3;
            } else if (type === 'photo_drop') {
                const pickedPhoto = validWikiPhotos[Math.floor(Math.random() * validWikiPhotos.length)];
                const src = pickedPhoto
                    ? ((typeof resolveWikiPhotoSrc === 'function')
                        ? resolveWikiPhotoSrc(pickedPhoto)
                        : String(pickedPhoto.image_url || pickedPhoto.image_data || pickedPhoto.photo_src || '').trim())
                    : '';

                if (!pickedPhoto || !src) {
                    return;
                }

                const resolvedId = pickedPhoto.image_id ?? pickedPhoto.id ?? null;
                newItem.isPhoto = true;
                newItem.category = 'photo';
                newItem.sourceTable = 'wiki_images';
                newItem.wiki_image_id = resolvedId;
                newItem.photo_id = resolvedId;
                newItem.name = pickedPhoto.title || pickedPhoto.file_name || pickedPhoto.name || '拾った写真';
                newItem.photo_src = src;
                newItem.photoSrc = src;
                newItem.iconUrl = src;
                newItem.icon_url = src;

                console.log('🔍 [PHOTO_DROP_SERVER]', {
                    itemId: newItem.id,
                    sourceTable: newItem.sourceTable,
                    validPhotosCount: validWikiPhotos.length,
                    hasPhotoSrc: Boolean(newItem.photo_src),
                    pickedId: newItem.photo_id,
                    srcHead: String(src || '').slice(0, 80)
                });
            }

            // 🌟 修正：そのチャンネル専用のドロップリストに追加
            droppedItems[chId].push(newItem);
        });

    } catch (error) {
        console.error("❌ spawnDropItemsエラー:", error);
    }
}

// ============================================================
// :::IDENTIFY_ITEM::: 🔍 アイテム品質ランク決定・ステータス変動計算
// ============================================================
function identifyItem(type) {
    const typeStr = String(type || '').toLowerCase();

    let catalogId = (typeStr === 'sword') ? 101 : (typeStr === 'shield' ? 102 : null);
    let base = (typeof ITEM_CATALOG !== 'undefined' && catalogId && ITEM_CATALOG[catalogId])
        ? ITEM_CATALOG[catalogId]
        : null;

    // 🌟 ITEM_CATALOG から name / category 一致で装備を検索（ring_emerald 等に対応）
    if (!base && typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG && typeof ITEM_CATALOG === 'object') {
        const matchedEntry = Object.entries(ITEM_CATALOG).find(([id, entry]) => {
            if (!entry || entry.isAvatar) return false;
            const entryName = String(entry.name || '').toLowerCase();
            const entryCat = String(entry.category || '').toLowerCase();
            const entryMainCat = String(entry.mainCategory || '').toUpperCase();
            return entryName === typeStr || (entryCat && entryCat === typeStr && entryMainCat === 'EQUIP');
        });
        if (matchedEntry) {
            catalogId = matchedEntry[0];
            base = matchedEntry[1];
        }
    }

    if (!base) {
        base = { atk: 10, def: 0 };
    }

    const isIdentifiableEquip =
        typeStr === 'sword' ||
        typeStr === 'shield' ||
        typeStr === 'ring_emerald' ||
        Boolean(base && base.mainCategory === 'EQUIP' && !base.isAvatar);

    if (!isIdentifiableEquip) {
        return { ...base, itemColor: "#ffffff", qualityLabel: "" };
    }

    let res = { ...base, itemColor: "#ffffff", qualityLabel: "" };

    // --- 1. ランク決定ロジック（表示上のランクのみ決定） ---
    const roll = Math.random() * 100;
    if (roll < 5) {
        res.qualityLabel = "(超絶良品)";
        res.itemColor = "#ff00ff";
    } else if (roll < 15) {
        res.qualityLabel = "(最良品)";
        res.itemColor = "#ffcc00";
    } else if (roll < 40) {
        res.qualityLabel = "(良品)";
        res.itemColor = "#00ff00";
    } else if (roll < 70) {
        res.qualityLabel = ""; // (標準品)
        res.itemColor = "#ffffff";
    } else {
        res.qualityLabel = "(粗悪品)";
        res.itemColor = "#888888";
    }

    // --- 2. ステータス計算（基準値が0より大きい場合のみ ±5 変動） ---
    const targetKeys = ['atk', 'def', 'str', 'dex', 'int', 'luk', 'maxHp', 'maxMp', 'matk'];

    targetKeys.forEach(key => {
        const baseVal = base[key] || 0;

        // 🌟 修正：基準値が 0 より大きい場合のみ計算を行う
        if (baseVal > 0) {
            // HPとMPは10単位の重み(±50)、それ以外は1(±5)
            const multiplier = (key === 'maxHp' || key === 'maxMp') ? 10 : 1;

            // -5.4 〜 +5.4 の範囲で少数をランダム生成
            const range = 5.4;
            const drift = (Math.random() * (range * 2) - range) * multiplier;

            let newVal = baseVal + drift;

            // 整形処理
            if (key === 'maxHp' || key === 'maxMp') {
                newVal = Math.round(newVal / 10) * 10;
            } else {
                newVal = Math.round(newVal);
            }

            // 0 以下のマイナスになったら 0 に固定
            res[key] = Math.max(0, newVal);
        } else {
            // 🌟 基準値が 0 または undefined の場合は 0 固定
            res[key] = 0;
        }
    });

    // ログ出力（形式を完全維持）
    // 2026-8-7停止
    //LOG.ITEM(`🎁 [鑑定:${res.qualityLabel}] ${type} Atk:${res.atk} Matk:${res.matk || 0} Def:${res.def} Str:${res.str || 0} Dex:${res.dex || 0} Int:${res.int || 0} Luk:${res.luk || 0} HP:${res.maxHp || 0} MP:${res.maxMp || 0}`);

    return res;
}

// ============================================================
// 💡 ショップのラインナップと共通取得ロジック（グローバルスコープ）
// ============================================================
const SHOP_CONFIG = {
    targetIds: {
        consume: [201, 202, 203, 211, 213, 214, 215, 216, 217, 218],
        etc: [301, 302],
        equip: [
            101, 102,
            // 剣 (10001〜10035)
            10001, 10002, 10003, 10004, 10005, 10006, 10007,
            10008, 10009, 10010, 10011, 10012, 10013, 10014,
            10015, 10016, 10017, 10018, 10019, 10020, 10021,
            10022, 10023, 10024, 10025, 10026, 10027, 10028,
            10029, 10030, 10031, 10032, 10033, 10034, 10035,
            // 盾 (20001〜20029)
            20001, 20002, 20003, 20004, 20005, 20006,
            20007, 20008, 20009, 20010, 20011,
            20012, 20013, 20014, 20015, 20016, 20017,
            20018, 20019, 20020, 20021, 20022, 20023,
            20024, 20025, 20026, 20027, 20028, 20029,
            // 指輪 (30001〜30010)
            30001, 30002, 30003, 30004, 30005,
            30006, 30007, 30008, 30009, 30010
        ]
    }
};

// ============================================================
// :::GET_SHOP_INVENTORY::: 🛒 ショップの全カテゴリーデータ取得・整形
// ============================================================
async function getShopInventory(pool) {
    const { consume, etc, equip } = SHOP_CONFIG.targetIds;

    const query = `
        /* 消費アイテム */
        SELECT item_id as id, display_name as name, price, image_name, description, 'consume' as category,
               NULL as lv, NULL as str, NULL as dex, NULL as \`int\`, NULL as luk, NULL as atk, NULL as def,
               NULL as maxHp, NULL as maxMp
        FROM item_consume_catalog WHERE item_id IN (?)
        UNION ALL
        /* ETCアイテム */
        SELECT item_id as id, display_name as name, price, image_name, description, 'etc' as category,
               NULL as lv, NULL as str, NULL as dex, NULL as \`int\`, NULL as luk, NULL as atk, NULL as def,
               NULL as maxHp, NULL as maxMp
        FROM item_etc_catalog WHERE item_id IN (?)
        UNION ALL
        /* 装備アイテム */
        SELECT item_id as id, display_name as name, price, image_name, '装備アイテム' as description, category,
               lv, str, dex, \`int\`, luk, atk, def,
               maxHp, maxMp
        FROM item_equip_catalog WHERE item_id IN (?)
    `;

    // IN句に空配列を渡すとエラーになるため、空の場合は[0]を渡す
    const [results] = await pool.query(query, [
        consume.length ? consume : [0],
        etc.length ? etc : [0],
        equip.length ? equip : [0]
    ]);

    return results.map(item => {
        // 基本データ構造（全アイテム共通）
        let data = {
            id: item.id,
            name: item.name,
            price: item.price,
            image_name: item.image_name,
            description: item.description,
            category: item.category,
            item_type: item.category // 🌟 swordやshieldがそのまま入る（フロント判定用）
        };

        // 装備アイテム（lvが存在するもの）への追加ステータス反映
        if (item.lv !== null) {
            data.type = item.category;
            data.lv = item.lv;
            data.atk = item.atk || 0;
            data.def = item.def || 0;
            data.str = item.str || 0;
            data.dex = item.dex || 0;
            data.int = item.int || 0;
            data.luk = item.luk || 0;
            data.maxHp = item.maxHp || 0;
            data.maxMp = item.maxMp || 0;
            
            // 💡 ステータス合計の計算（HP/MPの1/10を追加）
            const sum = (item.str || 0) + (item.dex || 0) + (item.int || 0) + (item.luk || 0) + 
                        (item.atk || 0) + (item.def || 0) + 
                        Math.floor((item.maxHp || 0) / 10) + Math.floor((item.maxMp || 0) / 10);
            
            data.totalFirstStats = sum;
            data.totalALLStats = sum; // 初期状態はFirstと同じ
        }

        return data;
    });
}

// 💡 「召喚の包み」辞書
const SUMMON_MAP = {
    // アイテムID: 敵ID
    50001: 2010, // 50001を使うと、enemy_id 1010 が出る
    50002: 2020, // 50002を使うと、enemy_id 1020 が出る
    50030: 2300, // ボス召喚など
    50160: 2160  // ボス召喚など
};

// ============================================================
// :::EXEC_ADMIN_CMD::: 🛠️ 管理者コマンド・テスト・露店開設の司令塔
// ============================================================
function executeAdminCommand(socket, p, text) {
    // 🔍 【コマンド1】ステータス詳細
    if (text === '/check') {
        LOG.SYS(`--- 🔍 ${p.name}の状態 ---`);
        LOG.SYS(`HP: ${p.hp}/${p.maxHp} | Lv: ${p.level} | Gold: ${p.gold}`);
        LOG.SYS(`位置: (${Math.round(p.x)}, ${Math.round(p.y)})`);
        LOG.SYS(`現在のモンスター数: ${enemies.length}体`);
        return true; // 処理完了
    }
	
	if (text === '/godmode') {
        // 現在のフラグを反転（未設定ならfalseから始まるので true になる）
        p.isInvincible = !p.isInvincible;
        const status = p.isInvincible ? "ON" : "OFF";
        LOG.SUCCESS(`🛡️ ゴッドモードを ${status} にしました`);
		
		socket.emit('player_update_godmode', { isInvincible: p.isInvincible });
		
        return true;
    }

    // 💖 【コマンド2】全回復
    if (text === '/heal') {
        p.hp = p.maxHp || 100;
        LOG.SUCCESS(`💖 ${p.name} を全回復しました！`);
        sendState();
        return true;
    }

    // 🆙 【コマンド3】レベルアップテスト
    if (text === '/level') {
        p.level += 1;
        p.maxHp += 20;
        p.hp = p.maxHp;
        LOG.SUCCESS(`🆙 テスト：Lv.${p.level} にアップ！(HP+20)`);
        sendState();
        return true;
    }

    // 💰 【コマンド4】金策テスト
    if (text === '/money') {
        p.gold = (p.gold || 0) + 1000;
        LOG.SUCCESS(`💰 テスト：1000G 付与（現在: ${p.gold}G）`);
        sendState();
        return true;
    }

    // 👹 【コマンド5】モンスター召喚
	/*
    if (text === '/spawn') {
        const newEnemy = {
            id: Date.now(),
            x: p.x + 100,
            y: p.y - 50,
            hp: 50,
            maxHp: 50,
            name: "テスト用スライム",
            type: "slime",
            alive: true,
            state: 'idle',
            vx: 0,
            vy: 0
        };
        enemies.push(newEnemy);
        LOG.SUCCESS(`👹 ${newEnemy.name} を召喚しました！`);
        io.emit('enemies_update', enemies); 
        sendState();
        return true;
    }
	*/
	
    // 🎁 【コマンド6】テスト用アイテムをドロップ
    if (text === '/item') {
        const newItem = {
            id: Date.now(),
            x: p.x,
            y: p.y - 50,
            type: 'gold',
            amount: 100,
            vx: (Math.random() - 0.5) * 10,
            vy: -10,
            landed: false
        };
        
        if (typeof droppedItems !== 'undefined') {
            droppedItems.push(newItem);
            LOG.SUCCESS(`🎁 テスト用アイテム(100G)をドロップしました`);
            sendState();
        } else {
            LOG.ERR("アイテム管理用の変数が見つかりません");
        }
        return true;
    }
	
	// 💸 【コマンド7】金額指定ドロップ（垂直跳ね上げ・反時計回り回転版）
    if (text.startsWith('/dropgold ')) {
        const args = text.split(' ');
        const amount = parseInt(args[1]);

        // 1. バリデーション
        if (isNaN(amount) || amount <= 0) {
            socket.emit('chat', { 
                id: 'SYSTEM_LOG', 
                name: '⚠️ 失敗', 
                text: "金額を正しく入力してください（例: /dropgold 100）" 
            });
            return true;
        }

        // 2. 所持金チェック
        if ((p.gold || 0) < amount) {
            socket.emit('chat', { 
                id: 'SYSTEM_LOG', 
                name: '⚠️ 失敗', 
                text: "所持金が足りません！" 
            });
            return true;
        }

        // 3. 所持金を減らす
        p.gold -= amount;

        // 4. アイテムオブジェクト作成
        const chId = p.channel || 1;
        const newItem = {
            id: Math.floor(Math.random() * 1000000),
            type: 'medal1',
            x: p.x,
            y: p.y + 12,
            vx: 0,
            vy: -12,
            landed: false,
            ch: chId,
            goldValue: amount,
            isPlayerDrop: true,
            amount: amount,
            count: 1,
            isStatic: true,
            angle: 0,
            rotateSpeed: -0.15,
            isPickedUp: false
        };

        // 5. リスト追加と同期
        if (typeof droppedItems !== 'undefined') {
            if (!droppedItems[chId]) droppedItems[chId] = [];
            droppedItems[chId].push(newItem);
            
            socket.emit('chat', {
                id: 'SYSTEM_LOG',
                name: '💰 廃棄',
                text: `[${new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' })}] ${amount}Gを捨てました`
            });

            io.to(`channel_${chId}`).emit('item_spawned', newItem);
            socket.emit('player_update', p);
            
            if (typeof sendState === 'function') sendState();
            
            if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                LOG.SUCCESS(`💸 ${p.name} が ${amount}G をドロップしました`);
            }
        }
        return true;
    }
	
	// 🛒 【コマンド8】ショップ入室（修正版）
    if (text === '/shop') {
        console.log("--- [1] コマンド検知しました ---");
        (async () => {
            try {
                const shopInventory = await getShopInventory(pool);
                console.log("--- [2] DBからの応答を共通関数で処理完了 ---");

                // 🌟 プレイヤーがサーバーに存在するか確認
                const p = players[socket.id];
                if (!p) {
                    console.log("エラー: プレイヤーが見つかりません");
                    return;
                }

                // 🌟 開いた瞬間に自分のインベントリも最新のマスター辞書で安全に再構築しておく場合
                // （もし必要であればここで固定インベントリを整える）

                socket.emit('open_shop_ui', {
                    shopName: "よろず屋",
                    inventory: shopInventory,
                    myItems: p.inventory, // 🎒 自分のバッグの中身も一緒に渡す
                    gold: p.gold          // 💰 所持金も一緒に渡す
                });
                console.log(`--- [3] 全${shopInventory.length}件のアイテム送信完了 ---`);
            } catch (err) {
                console.error("❌ ショップ入室エラー:", err.message);
            }
        })();
        return true; 
    }

    // 🏪 【コマンド9】フリーマーケット（露店）開設 🌟新規追加
    if (text === '/freemarket') {
        console.log(`--- [Vending] ${p.name} が露店コマンドを入力 ---`);

        // クライアント側で店名入力プロンプトを出すためのトリガーを送信
        // または、デフォルト名で即時開店させる場合はサーバー側で完結させます
        socket.emit('request_open_vending_ui'); 
        
        if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
            LOG.SUCCESS(`🏪 ${p.name} の露店開設プロセスを開始しました`);
        }
        return true;
    }
	
	// 🎭 【コマンド10】キャラクター選択画面を再表示
    if (text === '/char') {
        LOG.SUCCESS(`🎭 ${p.name} のキャラ選択画面を呼び出します`);
        
        // 1. クライアントにキャラ選択UIの表示をリクエスト
        socket.emit('request_char_select'); 
        
        // 2. 状態のクリア（必要に応じて）
        // プレイヤーがキャラ選択中であることを示すフラグを立てることも可能です
        p.isSelectingChar = true; 
        
        return true;
    }
	
	// 🎭 【コマンド11】キャラクター選択画面を再表示
if (text === '/char2') {
    // 🌟 model_id があればそれを使う、なければ group を使う（両方なければ 8 を使う）
    const targetModelId = p.model_id || p.group || 8;

    LOG.SUCCESS(`🎭 ${p.name} (ModelID: ${targetModelId}) のキャラ選択画面を呼び出します`);
    
    // 🌟 決定した ID を送信
    socket.emit('request_char_select2', { modelId: targetModelId }); 
    
    p.isSelectingChar = true;
    return true;
}

if (text === '/zukan') {
    (async () => {
        // 全データを取得
        const items = await getZukanData(pool, 'all'); 
        console.log(`📡 [Debug] ${items.length} 件のアイテムを取得`);
        socket.emit('open_zukan', { items: items });
    })();
    return true;
}

// チャットコマンドの処理などの中に追加
if (text === '/mzukan') {
    (async () => {
        try {
            // 1. エネミー図鑑データを取得
            const [rows] = await pool.query('SELECT * FROM enemy_catalog ORDER BY enemy_id ASC');
            
            // 2. 各アイテムカタログからデータを一括取得
            const [consumeRows] = await pool.query('SELECT * FROM item_consume_catalog');
            const [equipRows] = await pool.query('SELECT * FROM item_equip_catalog');
            const [etcRows] = await pool.query('SELECT * FROM item_etc_catalog');

            // 3. 扱いやすいように一つのマスター辞書オブジェクトにまとめる
            const itemCatalogMap = {};
            
            [...consumeRows, ...equipRows, ...etcRows].forEach(item => {
                itemCatalogMap[item.name] = {
                    displayName: item.display_name || item.name,
                    imageName: item.image_name
                };
            });

            console.log(`📡 [Debug] ${rows.length} 件のエネミーとカタログデータを取得しました`);
            
            // 🌟 4. 各エネミーごとのオーラ別ドロップテーブル情報を事前に構築して送信
            // エネミーのtype (例: "Monster1") ごとに、Drop1_Gold などのテーブルを解決できるようにする
            const enemyAuraDropTables = {};
            rows.forEach(en => {
                const setting = DROP_DATABASE[en.type] || { table: "Drop3" };
                const baseTable = setting.table; // "Drop1", "Drop2" など

                enemyAuraDropTables[en.type] = {
                    gold: DROP_CHANCE_TABLES[`${baseTable}_Gold`] || {},
                    red:  DROP_CHANCE_TABLES[`${baseTable}_Red`] || {},
                    blue: DROP_CHANCE_TABLES[`${baseTable}_Blue`] || {}
                };
            });

            // 5. クライアントへ送信
            socket.emit('open_mzukan', { 
                enemies: rows,
                dropDatabase: DROP_DATABASE,      
                dropChanceTables: DROP_CHANCE_TABLES,
                itemCatalogMap: itemCatalogMap, // カタログ辞書
                
                // 🌟 テーブル連動型のオーラドロップ定義を渡す
                enemyAuraDropTables: enemyAuraDropTables
            });
        } catch (e) {
            console.error("❌ /mzukan エラー:", e);
        }
    })();
    return true;
}

// チャットコマンドの処理に追加
if (text.startsWith('/summon')) {
    console.log("🔍 [Debug] summonコマンドを検知しました！"); // 追加
    
    const parts = text.split(' ');
    const targetId = parseInt(parts[1]); // 入力された数値（敵IDなど）
    console.log("🔍 [Debug] 入力されたID:", targetId); // 追加

    // 入力値が有効な数値（NaNではない）かどうかチェック
    if (!isNaN(targetId)) {
        console.log("🔍 [Debug] 有効なIDが入力されました。召喚関数を呼び出します。"); // 追加
        (async () => {
            try {
                // SUMMON_MAPを介さず、入力された数値をそのまま渡す
                await executeSummon(socket, targetId);
                console.log("🔍 [Debug] executeSummon完了！"); // 追加
            } catch (e) {
                console.error("❌ [Debug] executeSummonでエラー発生:", e);
            }
        })();
    } else {
        console.log("⚠️ [Debug] 有効なIDが指定されていません。例: /summon 2010"); // 追加
    }
    return true;
}

if (text.startsWith('/speed')) {
    const parts = text.split(' ');
    const speedValue = parseFloat(parts[1]);
    const player = players[socket.id];

    if (player && !isNaN(speedValue)) {
        // コマンドで指定された数値を player.speed に代入する
        player.speed = speedValue; 
        console.log(`🚀 スピードを ${speedValue} に変更しました！`);
		socket.emit('update_player_speed', { speed: speedValue });
    }
    return type = true; // または return true;
}

if (text.startsWith('/jump')) {
    const parts = text.split(' ');
    const jumpValue = parseFloat(parts[1]);
    const player = players[socket.id];

    if (player && !isNaN(jumpValue)) {
        // コマンドで指定された数値を player.jumpPower に代入する
        player.jumpPower = jumpValue; 
        console.log(`🦘 ジャンプ力を ${jumpValue} に変更しました！`);
        
        // クライアント側に新しいジャンプ力を通知する
        socket.emit('update_player_jump', { jumpPower: jumpValue });
    }
    return true; 
}

if (text.startsWith('/levelup')) {
    const parts = text.split(' ');
    // 指定がなければ 1、数字が指定されていればその分だけレベルを上げる
    const levelsToAdd = parseInt(parts[1]) || 1; 
    const player = players[socket.id];

    if (player && !isNaN(levelsToAdd) && levelsToAdd > 0) {
        // 指定された回数分、レベルアップに必要な経験値を加算して一気に上げる
        for (let i = 0; i < levelsToAdd; i++) {
            // 現在のレベルに必要な経験値を取得
            const requiredExp = LEVEL_TABLE[player.level] || (player.level * 100);
            
            // addExperience を使って経験値を満たす（これで自動的にレベルアップ処理が走ります）
            addExperience(player, requiredExp, socket);
        }
        
        console.log(`🆙 プレイヤー ${player.name} のレベルを ${levelsToAdd} 上げました！（現在 Lv.${player.level}）`);
    }
    return type = true; // または return true;
}

if (text.startsWith('/fillbag')) {
    const player = players[socket.id];

    if (player && player.inventory && Array.isArray(player.inventory)) {
        let addedCount = 0;

        for (let i = 0; i < player.inventory.length; i++) {
            if (player.inventory[i] === null) {
                player.inventory[i] = {
                    type: 'paper',
                    count: 1
                };
                addedCount++;
            }
        }

        socket.emit('updateInventory', player.inventory);
        socket.emit('showSystemMessage', { message: `インベントリを埋め尽くしました！` });
    }
    return true;
}

if (text.startsWith('/gacha')) {
    (async () => {
        const player = players[socket.id];
        if (!player) return;

        try {
            // 🎁 ガチャプール（消費アイテム ＋ 装備品）
            const gachaPool = [
                { id: 213, category: 'consume' }, // 経験値の書
                { id: 214, category: 'consume' }, // レベルアップのカギ
                { id: 215, category: 'consume' }, // 透明の薬
                { id: 216, category: 'consume' }, // スピードアップの羽
                { id: 217, category: 'consume' }, // まろやかミルクコーヒー
                { id: 218, category: 'consume' }, // スライムの包み
                { id: '101', category: 'sword' },   // マニアックソード（装備品）
                { id: '102', category: 'shield' },  // トリシールド（装備品）
            ];

            const randomPick = gachaPool[Math.floor(Math.random() * gachaPool.length)];
            let wonItem = null;

            // 🍎 消費アイテムの場合
            if (randomPick.category === 'consume') {
                const [rows] = await pool.query('SELECT * FROM item_consume_catalog WHERE item_id = ?', [randomPick.id]);
                if (rows.length > 0) {
                    const item = rows[0];
                    wonItem = {
                        name: item.name,
                        type: item.name,
                        displayName: item.display_name,
                        imageName: item.image_name || item.name,
                        count: 1
                    };
                }
            } 
            // ⚔️ 装備品（剣・盾）の場合
else if (randomPick.category === 'sword' || randomPick.category === 'shield') {
    const isSword = randomPick.category === 'sword';
    
    // カタログIDの決定（ドロップ処理と同様に 101 または 102）
    const catalogId = isSword ? 101 : 102;
    const catalogBase = (typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[catalogId]) 
                        ? ITEM_CATALOG[catalogId] 
                        : null;

    // 個別性能鑑定
    const stats = typeof identifyItem === 'function' ? identifyItem(randomPick.category) : {
        qualityLabel: "",
        itemColor: "#ffffff",
        atk: 0, def: 0, matk: 0, str: 0, dex: 0, int: 0, luk: 0, maxHp: 0, maxMp: 0
    };

    // 🌟 先にステータスを変数として確定させる
    const finalAtk = (stats.atk !== undefined) ? stats.atk : (catalogBase ? catalogBase.atk : (isSword ? 15 : 0));
    const finalDef = (stats.def !== undefined) ? stats.def : (catalogBase ? catalogBase.def : (isSword ? 0 : 10));
    const finalMatk = (stats.matk !== undefined) ? stats.matk : (catalogBase ? catalogBase.matk : 0);
    const finalStr = (stats.str !== undefined) ? stats.str : (catalogBase ? catalogBase.str : Math.floor(Math.random() * 3));
    const finalDex = (stats.dex !== undefined) ? stats.dex : (catalogBase ? catalogBase.dex : Math.floor(Math.random() * 3));
    const finalInt = (stats.int !== undefined) ? stats.int : (catalogBase ? catalogBase.int : 0);
    const finalLuk = (stats.luk !== undefined) ? stats.luk : (catalogBase ? catalogBase.luk : 0);
    const finalMaxHp = (stats.maxHp !== undefined) ? stats.maxHp : (catalogBase ? catalogBase.maxHp : 10);
    const finalMaxMp = (stats.maxMp !== undefined) ? stats.maxMp : (catalogBase ? catalogBase.maxMp : 10);

    wonItem = {
        type: randomPick.category, // 'sword' または 'shield'
        name: (isSword ? "剣" : "盾") + (stats.qualityLabel || ""),
        displayName: isSword ? "マニアックソード" : "トリシールド",
        imageName: isSword ? "sword" : "shield",
        count: 1,
        isEquipped: false,
        
        lv: (catalogBase && catalogBase.lv !== undefined) ? catalogBase.lv : 50,
		category: (catalogBase && catalogBase.category) ? catalogBase.category : (isSword ? "sword" : "shield"),
		totalUpgrade: (catalogBase && catalogBase.totalUpgrade !== undefined) ? catalogBase.totalUpgrade : 7,
        star: (catalogBase && catalogBase.star !== undefined) ? catalogBase.star : 0,
        successCount: 0,
        failCount: 0,
        isTradeable: (catalogBase && catalogBase.isTradeable !== undefined) ? catalogBase.isTradeable : true,

        // ステータスを反映
        atk: finalAtk,
        def: finalDef,
        matk: finalMatk,
        str: finalStr,
        dex: finalDex,
        int: finalInt,
        luk: finalLuk,
        maxHp: finalMaxHp,
        maxMp: finalMaxMp,
        
        price: isSword ? 500 : 300,
        
        reqAll: (catalogBase && catalogBase.reqAll !== undefined) ? catalogBase.reqAll : ((catalogBase && catalogBase.lv) ? catalogBase.lv : 1),

        // 🌟 カタログの初期合計値
        totalFirstStats: (catalogBase && catalogBase.totalFirstStats !== undefined) 
                           ? catalogBase.totalFirstStats 
                           : 0,
                           
        // 🌟 現在の合計値
        totalALLStats: (
            finalAtk +
            finalDef +
            finalMatk +
            finalStr +
            finalDex +
            finalInt +
            finalLuk +
            (finalMaxHp / 10) +
            (finalMaxMp / 10)
        )
    };
}

            if (!wonItem) return;

            if (!player.inventory) player.inventory = {};

            let targetSlot = -1;
            let updatedItemData = null;

            // 【ステップ1】スタック可能なアイテム（消費アイテム等）なら既存スロットを探す
            // ※装備品は基本1つずつ独立させるため、スタックさせずに空きスロットへ入れます
            if (randomPick.category === 'consume') {
                for (let i = 0; i < 50; i++) {
                    const slotItem = player.inventory[i];
                    if (slotItem && slotItem.type === wonItem.type && !slotItem.instanceId) {
                        slotItem.count = (slotItem.count || 1) + wonItem.count;
                        targetSlot = i;
                        updatedItemData = slotItem;
                        break;
                    }
                }
            }

            // 【ステップ2】新規スロットへの格納（空きを探す）
            if (targetSlot === -1) {
                for (let i = 0; i < 50; i++) {
                    if (!player.inventory[i]) {
                        player.inventory[i] = { ...wonItem };
                        targetSlot = i;
                        updatedItemData = player.inventory[i];
                        break;
                    }
                }
            }

            if (targetSlot !== -1 && updatedItemData) {
                // 🌟 既存のDB永続化関数を呼び出し（装備品なら equipment_instances に INSERT されます）
                if (typeof saveInventoryToDB === 'function') {
                    saveInventoryToDB(player, updatedItemData, targetSlot);
                } else {
                    console.error("❌ saveInventoryToDB関数が見つかりません");
                }

                console.log(`🎁 [Gacha] ${player.name || socket.id} がガチャで「${wonItem.displayName}」を手に入れ、スロット[${targetSlot}]に保存しました！`);
                
                socket.emit('inventory_update', player.inventory);
                
                if (typeof LOG !== 'undefined' && LOG.SUCCESS) {
                    LOG.SUCCESS(`🎁 ガチャ結果：${wonItem.displayName} を手に入れた！`);
                }
            } else {
                console.log(`⚠️ [Gacha] インベントリがいっぱいでアイテムを入手できませんでした。`);
                if (typeof LOG !== 'undefined' && LOG.GRAY) {
                    LOG.GRAY(`⚠️ インベントリがいっぱいです！`);
                }
            }

        } catch (e) {
            console.error("❌ ガチャ処理エラー:", e);
        }
    })();

    return true;
}

    return false; // どのコマンドにも該当しなかった
}

// 図鑑用データを取得する関数
async function getZukanData(pool, category = 'all') {
    try {
        console.log(`🔍 [Debug] DB問い合わせ開始: カテゴリ=${category}`);

        // 全てのカラム構成を統一します (description を必ず入れる)
        const equipSql = `
            SELECT item_id as id, name, display_name, image_name, price, 'equip' as category, NULL as description,
                   lv, str, dex, \`int\`, luk, atk, def, maxHp, maxMp
            FROM item_equip_catalog`;

        const consumeSql = `
            SELECT item_id as id, name, display_name, image_name, price, 'consume' as category, description,
                   NULL as lv, NULL as str, NULL as dex, NULL as \`int\`, NULL as luk, NULL as atk, NULL as def,
                   NULL as maxHp, NULL as maxMp
            FROM item_consume_catalog`;

        const etcSql = `
            SELECT item_id as id, name, display_name, image_name, price, 'etc' as category, description,
                   NULL as lv, NULL as str, NULL as dex, NULL as \`int\`, NULL as luk, NULL as atk, NULL as def,
                   NULL as maxHp, NULL as maxMp
            FROM item_etc_catalog`;

        let sql = "";
        if (category === 'equip') sql = equipSql;
        else if (category === 'consume') sql = consumeSql;
        else if (category === 'etc') sql = etcSql;
        else sql = `${equipSql} UNION ALL ${consumeSql} UNION ALL ${etcSql}`;

        console.log("📝 [Debug] 実行するSQL:", sql);
        const [rows] = await pool.query(sql);

        // richData に変換する処理（そのまま）
        const richData = rows.map(item => {
            let data = {
                item_id: item.id,
                name: item.name,
                display_name: item.display_name,
                image_name: item.image_name,
                price: item.price,
                type: item.category,
                description: item.description || "" // descriptionがNULLなら空文字にする
            };

            if (item.lv !== null) {
                data.lv = item.lv;
                data.atk = item.atk || 0;
                data.def = item.def || 0;
                data.str = item.str || 0;
                data.dex = item.dex || 0;
                data.int = item.int || 0;
                data.luk = item.luk || 0;
                data.maxHp = item.maxHp || 0;
                data.maxMp = item.maxMp || 0;

                const sum = (item.str || 0) + (item.dex || 0) + (item.int || 0) + (item.luk || 0) + 
                            (item.atk || 0) + (item.def || 0) + 
                            Math.floor((item.maxHp || 0) / 10) + Math.floor((item.maxMp || 0) / 10);
                
                data.totalFirstStats = sum;
                data.totalALLStats = sum;
            }
            return data;
        });

        console.log(`✅ [Debug] リッチデータ取得成功: ${richData.length} 件`);
        return richData;

    } catch (err) {
        console.error("❌ [Debug] 図鑑DBエラー詳細:", err.message);
        return []; 
    }
}

async function executeSummon(socket, enemyId) {

    console.log("🛠️ [Debug] playersの中身:", typeof players, players);
    console.log("🛠️ [Debug] 取得する敵ID:", enemyId);
    
    // 💡 SUMMON_MAP を介さず、受け取ったIDをそのままチェック
    if (!enemyId || isNaN(enemyId)) {
        console.error("❌ [Debug] 有効な敵IDではありません:", enemyId);
        return;
    }

    // 💡 1. データベースから敵の能力値を一発で取得する！
    const [rows] = await pool.query("SELECT * FROM enemy_catalog WHERE enemy_id = ?", [enemyId]);
    const enemyData = rows[0]; // これで敵の全データが手に入る

    if (!enemyData) {
        console.error("モンスターデータが見つかりません:", enemyId);
        return;
    }

    // 💡 2. プレイヤーの座標などを取得
    const player = players[socket.id];
    if (!player) {
        console.error("プレイヤーデータが見つかりません:", socket.id);
        return;
    }

    // 💡 3. モンスターの配置座標と足場判定を計算
    const platIndex = getPlatIndexFromCoords(player.x, player.y);

    // 🌟 オーラの抽選処理を追加（既存の敵と同様の確率）
    const rand = Math.random();
    let assignedAura = 'none';
    if (rand < 0.15) {
        assignedAura = 'gold';   // 15%: ゴールド
    } else if (rand < 0.25) {
        assignedAura = 'red';    // 10%: レッド (15%〜25%)
    } else if (rand < 0.35) {
        assignedAura = 'blue';   // 10%: ブルー (25%〜35%)
    } else {
        assignedAura = 'none';   // 65%: なし
    }

    // 💡 4. モンスターをスポーンさせる
    const monsterObj = {
        ...enemyData,
        id: enemyData.enemy_id, // ← DBのIDをクライアントが期待する 'id' に合わせる
        alive: true,            // ← 明示的にデフォルト値を入れる
        isFading: false,        // ← 明示的にデフォルト値を入れる
        unique_id: Date.now() + Math.random(),
        x: player.x,            // プレイヤーのXと一致
        y: player.y,              // プレイヤーのY
        spawnX: player.x, 
        spawnY: player.y,
        platIndex: platIndex,   // 判定した足場Indexを反映
        currentHp: enemyData.hp,
        maxHp: enemyData.hp,
        opacity: 0,                     // 👈 最初は透明にする
        spawnAlpha: 0,
        jumpY: 0,
        jumpV: 0,
        jumpFrame: 0,
        isJustSpawned: true,
        deathFrame: 0,
        kbV: 0,
        isAttacking: 0,
        isEnraged: false,
        respawnTimer: 0,
        waitTimer: 0,
        auraType: assignedAura,  // 👈 抽選したオーラ属性を追加
		// 🌟 【超重要】クライアントが確実に画像を読み込めるように名前/アセットキーを明示する！
        // enemyData の中身（DBの列名）に合わせて調整してください（例: enemyData.name や enemyData.type など）
        name: enemyData.name || `Monster${enemyData.enemy_id}`, 
        type: enemyData.type || `monster${enemyData.enemy_id}`
    };

    // 💡 【重要】サーバー側の管理配列にモンスターを追加する（これがないと同期されません）
    if (!enemies[player.channel]) enemies[player.channel] = [];
    enemies[player.channel].push(monsterObj);
    
    // 💡 チャンネルIDを文字列の部屋名として統一（'channel_' 接頭辞を付与）
    const targetRoom = `channel_${player.channel}`; 

    // 💡 そのチャンネルの部屋にソケットを参加させる
    socket.join(targetRoom); 
    
    // 💡 その部屋（チャンネル）にいる人だけに送信！
    io.to(targetRoom).emit('spawn_monster', monsterObj);

    console.log(`🚀 [Debug] ${targetRoom} のプレイヤー全員に送信しました！ (敵ID: ${enemyId}, オーラ: ${assignedAura})`);
    console.log(`🚀 [Debug] 召喚後のチャンネル内敵数: ${enemies[player.channel].length}`);
}

// ============================================================
// :::HANDLE_LANDING::: 🔊 アイテム着地処理・位置固定・サウンド同期
// ============================================================
function handleItemLanding(it, groundY) {
    it.y = groundY - SETTINGS.ITEM.SIZE + SETTINGS.ITEM.SINK_Y;
    it.landed = true;
    it.vy = 0;
    it.vx = 0;
    io.emit('item_landed_sound');
}

// ============================================================
// :::CHECK_ATTACK::: ⚔️ 攻撃判定ボックス生成・モンスター接触判定
// ============================================================
function checkAttack(p, en) {
    const atkWidth = 80;  
    const atkHeight = 60;
    const offsetX = (p.dir === 1) ? 20 : -(atkWidth + 20);
    
    const atkBox = {
        x: p.x + offsetX,
        y: p.y - 10,
        w: atkWidth,
        h: atkHeight
    };

    const enemyY = en.y + (en.jumpY || 0);

    return (
        atkBox.x < en.x + (en.w || 40) &&
        atkBox.x + atkBox.w > en.x &&
        atkBox.y < enemyY + (en.h || 40) &&
        atkBox.y + atkBox.h > enemyY
    );
}

// ============================================================
// 🕹️ [SECTION 5: ACTION] プレイヤー行動・命令処理
// 役割: クライアントから届いた「攻撃」「取得」等の命令を実際に実行する場所
// ============================================================
// ============================================================
// :::HANDLE_JOIN::: 👤 プレイヤーログイン・データ初期化・チャンネル配置
// ============================================================
async function handleJoin(socket, name, channel) { // 🌟 async を追加
    const existingData = players[socket.id] || {};

    const currentLevel = (existingData.level !== undefined) ? existingData.level : 1;
    const correctMaxExp = (typeof LEVEL_TABLE !== 'undefined' && LEVEL_TABLE[currentLevel]) 
                        ? LEVEL_TABLE[currentLevel] 
                        : 100;

    // 🌟 【修正】すでに performLogin 等で読み込まれている atk があればそれを最優先で引き継ぐ！
    let dbAtk = 13; // デフォルト値
    if (existingData.baseAtk !== undefined && existingData.baseAtk !== null) {
        dbAtk = existingData.baseAtk;
    } else if (existingData.atk !== undefined && existingData.atk !== null) {
        dbAtk = existingData.atk;
    } else {
        // 万が一どちらもない場合のみ、データベースから安全に取得する
        try {
            if (typeof pool !== 'undefined' && pool) {
                const [rows] = await pool.query(
                    'SELECT atk FROM player_atk_table WHERE level = ?', 
                    [currentLevel]
                );
                if (rows && rows.length > 0) {
                    dbAtk = rows[0].atk;
                }
            }
        } catch (dbErr) {
            console.error('❌ データベースからの ATK 取得に失敗しました:', dbErr);
        }
    }

    // 🌟 プレイヤーデータの作成（既存の値を壊さないように引き継ぐ）
    players[socket.id] = {
        dbId: existingData.dbId || existingData.id || null,
        id: socket.id,
        name: name,
        channel: channel,
        
        // 🌟 【追加】既存データから model_id と style_id を確実に引き継ぎます
        model_id: (existingData.model_id !== undefined) ? existingData.model_id : 11,
        style_id: (existingData.style_id !== undefined) ? existingData.style_id : 1,

        x: (existingData.x !== undefined) ? existingData.x : 50,
        y: (existingData.y !== undefined) ? existingData.y : 500,
        dir: existingData.dir !== undefined ? existingData.dir : 1,

        gold: (existingData.gold !== undefined) ? existingData.gold : 0,
        score: (existingData.score !== undefined) ? existingData.score : 0,
        inventory: existingData.inventory || [],
        isAttacking: 0,
        
        level: currentLevel,
        exp: (existingData.exp !== undefined) ? existingData.exp : 0,
        maxExp: correctMaxExp,

        str: existingData.str || 50,
        dex: existingData.dex || 4,
        luk: existingData.luk || 4,
        ap: (existingData.ap !== undefined) ? existingData.ap : 0,
        
        weaponAtk: existingData.weaponAtk || 0, 
        
        // 🌟 引き継いだ正しい ATK をセット！
        atk: existingData.atk !== undefined ? existingData.atk : dbAtk,
        baseAtk: dbAtk,

        w: SETTINGS.PLAYER.DEFAULT_W * (SETTINGS.PLAYER.SCALE || 1.0),
        h: SETTINGS.PLAYER.DEFAULT_H * (SETTINGS.PLAYER.SCALE || 1.0),
        scale: SETTINGS.PLAYER.SCALE || 1.0,
        
        hp: (existingData.hp !== undefined) ? existingData.hp : 100,
        maxHp: (existingData.maxHp !== undefined) ? existingData.maxHp : 100,
        mp: (existingData.mp !== undefined) ? existingData.mp : 50,
        maxMp: (existingData.maxMp !== undefined) ? existingData.maxMp : 50,
        
        lastPickupTime: 0,

        // 🛡️ 【超重要】ここで最初から露店・モンスター看板のデフォルト値を絶対固定する！
        is_vending: (existingData.is_vending !== undefined) ? existingData.is_vending : false,
        mode: existingData.mode || existingData.vending_mode || 'monster',
        vending_mode: existingData.vending_mode || existingData.mode || 'monster',
        monsterType: existingData.monsterType || 'Monster5',
        vending_title: existingData.vending_title || ""
    };

    if (typeof emitPlayerUpdate === 'function') {
        emitPlayerUpdate(socket.id);
    }
}

// ============================================================
// :::HANDLE_ATTACK::: ⚔️ 攻撃処理・ダメージ計算・報酬配布の心臓部
// ============================================================
function handleAttack(socket, data) {
    const p = players[socket.id];
    if (!p) return; // プレイヤーがいなければ中止

    // 🌟 プレイヤーが所属しているチャンネルを取得
    const chId = p.channel || 1;
    // 🌟 そのチャンネルの敵リストのみを参照するように修正
    const currentEnemies = enemies[chId] || [];

    // 【ログ】ボタンが押されたことをサーバーが認識
	// 停止 2026-9-24
    //console.log(`[1.通信確認] ${p.name}(ch:${chId}) が攻撃しました`);

    // ハシゴを登っている間は攻撃できない
    if (p.isClimbing) return;

    // 🚩 サーバー側で「攻撃アニメーション中」のフラグを立てる（最新の攻撃で上書き）
    p.isAttacking = SETTINGS.PLAYER.ATTACK_FRAME;

    let targetsInRange = [];

    // --- ① 範囲内の敵をリストアップ ---
    const atkWidth = 80;  
    const atkHeight = 100; 

    // 左右のオフセット
    const offsetX = (p.dir === 1) ? 60 : -(atkWidth + 20);

    let atkY;
    const groundThreshold = 450; 

    if (p.y >= groundThreshold) {
        atkY = p.y - 85; 
    } else {
        atkY = p.y - 50;
    }

    const atkBox = {
        x: p.x + offsetX,
        y: atkY,
        w: atkWidth,
        h: atkHeight
    };

    // 🌟 修正：全体の enemies ではなく、現在のチャンネルの敵をループ
    currentEnemies.forEach((target) => {
        if (target.alive && !target.isFading) {
            const enemyW = target.w || 40;
            const enemyH = target.h || 40;
            const enemyY = target.y + (target.jumpY || 0);

            const isHit = atkBox.x < target.x + enemyW &&
                          atkBox.x + atkBox.w > target.x &&
                          atkBox.y < enemyY + enemyH &&
                          atkBox.y + atkBox.h > enemyY;

            if (isHit) {
                const dist = Math.sqrt(Math.pow(target.x - p.x, 2) + Math.pow(target.y - p.y, 2));
                targetsInRange.push({ enemy: target, dist: dist });
            }
        }
    });

    // --- ② 最も近い敵「だけ」にダメージを与える ---
    if (targetsInRange.length > 0) {
        targetsInRange.sort((a, b) => a.dist - b.dist);
        const nearest = targetsInRange[0].enemy;

        const wasAlive = nearest.alive;

        // 🌟 【COMBAT_FORMULA の導入】
        // 計算エンジンからダメージ結果を取得
        const dmgResult = COMBAT_FORMULA.generateDamage(p);
        const damage = dmgResult.val;
        
        nearest.hp -= damage; // 敵のHPを減らす

        // 🌟 【確定死亡判定】
        const isFatalBlow = (nearest.hp <= 0 && wasAlive);

        // 🌟 【音の同期用】同じ部屋(チャンネル)の全員にのみ「ヒット通知」を送る
        io.to(`channel_${chId}`).emit('enemy_hit_sync', { 
            enemyId: nearest.unique_id,
            attackerId: socket.id,
            isDead: isFatalBlow 
        });
        
		// 停止 2026-9-24
        //console.log(`[2.命中確認] ch:${chId}の${nearest.type}に${damage}ダメージ(幅:${dmgResult.min}-${dmgResult.max})。残りHP: ${nearest.hp}`);

        // 攻撃された敵を「怒り状態」にして反撃の準備をさせる
        nearest.isEnraged = true;

        if (nearest.isAttacking <= 0) {
            setTimeout(() => {
                if (nearest && nearest.hp > 0) {
                    nearest.isAttacking = 22;
                }
            }, 1000);
        }

        // 敵をノックバック
        nearest.kbV = p.dir * (nearest.type === 'monster3' ? 6 : 12);
        nearest.dir = (p.x < nearest.x) ? -1 : 1; 

        // 画面に「バシッ！」というダメージエフェクトを同じチャンネルの全員に送る
        io.to(`channel_${chId}`).emit('damage_effect', {
            x: nearest.x + (nearest.w || 40) / 2,
            y: nearest.y,
            val: damage,
            // 🌟 dmgResult からクリティカル判定を適用
            isCritical: dmgResult.isCritical, 
            type: 'enemy_hit'
        });

        // --- 💀 死亡判定と報酬処理 ---
if (isFatalBlow) {

	const enemyIndex = enemies[chId].indexOf(nearest); 
    
    if (enemyIndex >= 7) { 
        const fieldMonster = enemies[chId][0]; 
        console.log("=== 🔍 プロパティ比較テスト ===");
        console.log("【既存の敵】 update持ってる？:", typeof fieldMonster.update);
        console.log("【召喚獣】 update持ってる？:", typeof nearest.update);
        console.log("【既存の敵】 deathFrame:", fieldMonster.deathFrame);
        console.log("【召喚獣】 deathFrame:", nearest.deathFrame);
        console.log("===============================");
    }
	
    //nearest.alive = false;
    nearest.isFading = true; 
    nearest.hp = 0;
    nearest.deathFrame = 0;

    // 🌟 境界線の設定 (ここをそのチャンネルの「初期敵数」に合わせてください)
    // 例えば、初期配置の敵が10体なら、それより後の番号(10番目以降)はすべて召喚獣
    const FIELD_ENEMY_COUNT = 7; 

    // 現在のインデックスを取得
    const index = enemies[chId].indexOf(nearest);

    // 判定：インデックスが境界線以上なら「召喚獣」
    if (index >= FIELD_ENEMY_COUNT) {
        console.log(`[Server] 召喚獣(index:${index})を検知、2秒後に削除します`);
        
        setTimeout(() => {
            const list = enemies[chId];
            if (list) {
                const idx = list.indexOf(nearest); // 再取得して安全に削除
                if (idx !== -1) {
                    list.splice(idx, 1);
                }
            }
        }, 2000);
    } else {
        // フィールドの敵の場合：削除せず、リスポーン処理へ任せる（何もしない）
		// 停止 2026-9-24
        //console.log(`[Server] フィールド敵(index:${index})を検知、復活管理に委ねます`);
    }

    // --- 報酬処理（共通） ---
    const rewardExp = nearest.exp || 10; 
    socket.emit('exp_log', { amount: rewardExp }); 
    addExperience(p, rewardExp, socket);
    spawnDropItems(nearest, chId);
	
	// 🌟 【ここに追加！】モンスターカードのドロップ判定
    //spawnMonsterCardDrop(nearest, chId);
	
    p.score = (Number(p.score) || 0) + 100;
}
    }
}

// ============================================================
// :::HANDLE_PICKUP::: 📦 アイテム収集・スタック処理・DB永続化（ID＆カラム名 完全自動適応版）
// ============================================================

function isPickupCandidateInRange(player, it) {
    if (!it || it.isPickedUp) return false;

    let dx = Math.abs(player.x - it.x);
    let dy = Math.abs(player.y - it.y);

    if (!it.landed) {
        dx = 0;
        dy = 0;
    }

    return dx <= SETTINGS.ITEM.PICKUP_RANGE_X && dy <= SETTINGS.ITEM.PICKUP_RANGE_Y;
}

function canPickupInventoryItem(player, item) {
    if (!player.inventory) player.inventory = Array(50).fill(null);

    const itemNumId = Number(item.itemId || item.item_id || item.id || 0);
    const isAvatarRange = (itemNumId >= 50000 && itemNumId < 60000) || String(item.type || '').startsWith('avatar_');
    const isProofRange = (itemNumId >= 60000 && itemNumId < 70000) || String(item.type || '').startsWith('proof_');
    const isScrollRange = (itemNumId >= 2000000 && itemNumId < 3000000) || String(item.type || '').toLowerCase().includes('scroll');
    const isInventoryItem = inventoryTypes.has(item.type) || isAvatarRange || isProofRange || isScrollRange;

    if (!isInventoryItem) {
        return true;
    }

    let canPickupThis = false;
    const category = isAvatarRange
        ? 'AVATAR'
        : (isProofRange ? 'ETC' : (isScrollRange ? 'USE' : itemCategories[item.type]));

    // 🌟 消費アイテム(USE)とETC(ETC・討伐の証・強化書)は既存スロットと重ねられるかチェック（アバターは1個ずつ別スロット）
    if (category === 'ETC' || category === 'USE') {
        const stackIndex = player.inventory.findIndex(slot =>
            slot &&
            (
                slot.type === item.type ||
                (itemNumId > 0 && String(slot.item_id || slot.id || '') === String(itemNumId))
            )
        );
        if (stackIndex !== -1) canPickupThis = true;
    }

    if (!canPickupThis) {
        const emptySlotIndex = player.inventory.findIndex(slot =>
            slot === null || slot === undefined || (typeof slot === 'object' && Object.keys(slot).length === 0)
        );
        if (emptySlotIndex !== -1) canPickupThis = true;
    }

    return canPickupThis;
}

function selectPickupTarget(player, socket, candidates, now) {
    let targetItem = null;

    for (const item of candidates) {
        const isMonsterCard = item.type && (
            item.type.toLowerCase().startsWith('monster') ||
            item.isCard === true
        );

        const isPhotoDrop = item.type === 'photo_drop' || item.isPhoto === true;

        if (isMonsterCard || isPhotoDrop) {
            targetItem = item;
            break;
        }

        if (canPickupInventoryItem(player, item)) {
            targetItem = item;
            break;
        }
    }

    if (!targetItem) {
        if (!player.lastBagWarningTime || (now - player.lastBagWarningTime > 3000)) {
            player.lastBagWarningTime = now;
            console.log(`[DEBUG] バッグがいっぱいで拾えません (${player.name || socket.id})`);
            socket.emit('chat', {
                id: 'SYSTEM_LOG',
                name: '⚠️ 警告',
                text: `バッグがいっぱいで拾えません！`
            });
        }
        return null;
    }

    return targetItem;
}

function handlePhotoPickup(removedItem, player, socket, chId) {
    const resolvedPhotoSrc = removedItem.photo_src || removedItem.photoSrc || '';
    const photoName = removedItem.name || '拾った写真';
    const pickedCount = Math.max(1, Number(removedItem.count || removedItem.quantity || removedItem.amount || 1));

    if (typeof lastPickedItems !== 'undefined') {
        lastPickedItems.push({
            id: removedItem.id,
            type: removedItem.type,
            isPhoto: true,
            category: 'photo',
            photo_id: removedItem.photo_id || null,
            photo_src: resolvedPhotoSrc,
            photoSrc: resolvedPhotoSrc,
            name: photoName,
            iconUrl: removedItem.iconUrl || removedItem.icon_url || resolvedPhotoSrc || null,
            icon_url: removedItem.iconUrl || removedItem.icon_url || resolvedPhotoSrc || null,
            x: (removedItem.x && removedItem.x !== 0) ? removedItem.x : player.x,
            y: (removedItem.y && removedItem.y !== 0) ? removedItem.y : player.y,
            pickerId: socket.id,
            ch: chId
        });
    }

    socket.emit('play_item_sound');
    socket.emit('pickup_photo', {
        photo_id: removedItem.photo_id || null,
        photo_name: photoName,
        photo_src: resolvedPhotoSrc
    });
    socket.emit('item_pickup_log', {
        amount: pickedCount,
        itemName: photoName
    });
    socket.emit('chat', {
        id: 'SYSTEM_LOG',
        name: '📷 写真',
        text: `${photoName} を拾いました！`
    });

    if (typeof sendState === 'function') sendState();
}

async function handleMonsterCardPickup(removedItem, player, socket, chId) {
    // 🌟 正しくプレイヤー自身のデータベースID（dbId または id）を特定する
    const dbUserId = player.dbId || player.db_id || player.userId || (typeof player.id === 'number' ? player.id : null);

    if (!dbUserId) {
        console.error("❌ [Pickup Error] プレイヤーのデータベースIDが特定できません:", player.name);
        return;
    }

    // 🌟 【自動復元セーフガード】
    if (!player.cardCollection || typeof player.cardCollection !== 'object' || Object.keys(player.cardCollection).length === 0) {
        // 停止 2026-9-24
        //console.log(`⚠️ [Card Guard] プレイヤー ${player.name || socket.id} (DB_ID: ${dbUserId}) の cardCollection が消失しているため、DBから再ロードします。`);
        player.cardCollection = {};
        try {
            // 🌟 カラム名エラーを絶対に起こさないよう 'SELECT *' で全取得し、JS側で柔軟にマッピングする
            const [rows] = await pool.query(
                'SELECT * FROM player_monster_cards WHERE user_id = ?',
                [dbUserId]
            );
            for (const row of rows) {
                // どんなカラム名で保存されていても対応できるようにフォールバック
                const mKey = row.monster_key || row.monster_name || row.monster_id || row.monster;
                const rank = row.card_rank || row.rank;

                if (!mKey || !rank) continue;

                if (!player.cardCollection[mKey]) {
                    player.cardCollection[mKey] = {};
                }
                player.cardCollection[mKey][rank] = {
                    count: row.count || 1,
                    unlocked: Boolean(row.unlocked !== undefined ? row.unlocked : true),
                    firstAcquiredTime: row.first_acquired_time || row.created_at || Date.now()
                };
            }
            // 停止 2026-9-24
            //console.log(`✨ [Card Guard] DBからの動的再ロード完了: 取得レコード数: ${rows.length}`);
        } catch (err) {
            console.error("❌ カード自動復元DBエラー:", err);
        }
    }

    const monsterKey = removedItem.monsterKey || removedItem.type.toLowerCase();

    // 🌟 落ちているカードに指定されたランクがあれば維持（新規ドロップ等未指定時のみ1〜6を等確率抽選）
    const rawRank = (removedItem.cardRank !== undefined && removedItem.cardRank !== null)
        ? removedItem.cardRank
        : ((removedItem.rank !== undefined && removedItem.rank !== null) ? removedItem.rank : null);
    const parsedRank = rawRank !== null ? Number(rawRank) : NaN;
    const cardRank = (!Number.isNaN(parsedRank) && parsedRank >= 1 && parsedRank <= 6)
        ? parsedRank
        : (Math.floor(Math.random() * 6) + 1);

    const pickupCount = Math.max(1, Number(removedItem.count || removedItem.amount || 1));

    const rankNames = { 1: 'ブロンズ', 2: 'シルバー', 3: 'ゴールド', 4: 'プラチナ', 5: 'ダイヤモンド', 6: '虹' };
    const rankName = rankNames[cardRank] || `Rank ${cardRank}`;

    if (!player.cardCollection[monsterKey]) {
        player.cardCollection[monsterKey] = {};
    }
    if (!player.cardCollection[monsterKey][cardRank]) {
        player.cardCollection[monsterKey][cardRank] = {
            count: 0,
            unlocked: true,
            firstAcquiredTime: Date.now()
        };
    }
    player.cardCollection[monsterKey][cardRank].count =
        (player.cardCollection[monsterKey][cardRank].count || 0) + pickupCount;
    player.cardCollection[monsterKey][cardRank].unlocked = true;

    // データベースへ保存する処理
    if (typeof saveMonsterCardToDB === 'function') {
        await saveMonsterCardToDB(player, monsterKey, cardRank, pickupCount);
    } else {
        const nowTime = Date.now();
        await pool.query(`
            INSERT INTO player_monster_cards 
            (user_id, monster_key, card_rank, count, unlocked, first_acquired_time, last_acquired_time) 
            VALUES (?, ?, ?, ?, 1, ?, ?)
            ON DUPLICATE KEY UPDATE 
            count = count + ?, 
            unlocked = 1,
            last_acquired_time = VALUES(last_acquired_time)
        `, [dbUserId, monsterKey, cardRank, pickupCount, nowTime, nowTime, pickupCount]).catch(err => {
            console.error("❌ カードDB保存エラー:", err);
        });
    }

    const totalRankCount = player.cardCollection[monsterKey][cardRank].count;
    console.log(`[Card Pickup] 🃏 ${player.name || socket.id} が ${monsterKey} の 【${rankName}】 を ${pickupCount}枚 取得！ (当該ランク所持数: ${totalRankCount})`);

    if (typeof lastPickedItems !== 'undefined') {
        const resolvedMonsterKey = monsterKey || removedItem.monsterKey || removedItem.name || null;
        const resolvedCardName = removedItem.name || resolvedMonsterKey || removedItem.type;
        const resolvedIconUrl = removedItem.iconUrl || removedItem.icon_url || (
            resolvedMonsterKey
                ? `/card_assets/${String(resolvedMonsterKey).charAt(0).toUpperCase() + String(resolvedMonsterKey).slice(1)}.png`
                : null
        );

        lastPickedItems.push({
            type: removedItem.type,
            monsterKey: resolvedMonsterKey,
            name: resolvedCardName,
            iconUrl: resolvedIconUrl,
            icon_url: resolvedIconUrl,
            x: (removedItem.x && removedItem.x !== 0) ? removedItem.x : player.x,
            y: (removedItem.y && removedItem.y !== 0) ? removedItem.y : player.y,
            pickerId: socket.id,
            totalALLStats: removedItem.totalALLStats || 0,
            totalFirstStats: removedItem.totalFirstStats || 0,
            ch: chId,
            // 🌟 ここでカードのランク・ID・モンスター識別情報をエフェクト側に引き渡す！
            cardRank: cardRank,
            rank: cardRank,
            cardId: removedItem.cardId || true
        });
    }

    socket.emit('play_item_sound');
    socket.emit('card_collection_update', player.cardCollection);
    socket.emit('chat', {
        id: 'SYSTEM_LOG',
        name: '🃏 図鑑',
        text: `${removedItem.name || 'モンスターカード'} [${rankName}]${pickupCount > 1 ? ` x${pickupCount}` : ''} をMonster Bookに登録しました！（累計: ${totalRankCount}枚）`
    });

    // 🌟 【新規追加】画面上のフローティングログ等で使える専用ログイベントを送信
    socket.emit('card_pickup_log', {
        monsterName: removedItem.name || 'モンスターカード',
        rankName: rankName,
        cardRank: cardRank,
        count: totalRankCount,
        pickedCount: pickupCount
    });

    if (typeof sendState === 'function') sendState();
}

async function resolveInventoryCatalogInfo(removedItem, isAvatarRange, isProofRange, isScrollRange) {
    const reqItemId = String(removedItem.itemId || removedItem.item_id || removedItem.id || removedItem.type);
    let catalogItemId = removedItem.itemId || removedItem.item_id || removedItem.id || null;
    let catalogType = removedItem.type;
    let correctName = SERVER_ITEM_NAMES[removedItem.type] || removedItem.displayName || removedItem.display_name || removedItem.name || 'アイテム';
    let correctPrice = removedItem.price || 10;
    let avatarMeta = null;
    let proofMeta = null;
    let equipCatalogRow = null;

    try {
        let [rows] = await pool.query('SELECT item_id, price, name, display_name FROM item_consume_catalog WHERE item_id = ? OR name = ?', [reqItemId, removedItem.type]);
        if (rows.length === 0) {
            [rows] = await pool.query('SELECT item_id, price, name, display_name FROM item_etc_catalog WHERE item_id = ? OR name = ?', [reqItemId, removedItem.type]);
        }
        if (rows.length === 0) {
            [rows] = await pool.query('SELECT * FROM item_equip_catalog WHERE item_id = ? OR name = ? OR category = ?', [reqItemId, removedItem.type, removedItem.type]);
            if (rows.length > 0) {
                equipCatalogRow = rows[0];
            }
        }
        if (rows.length === 0 || isAvatarRange) {
            const [avatarRows] = await pool.query(
                'SELECT item_id, avatar_key, display_name, description, icon_url, crop_x, crop_y, crop_scale FROM avatar_item_catalog WHERE item_id = ? OR avatar_key = ?',
                [reqItemId, removedItem.type]
            );
            if (avatarRows.length > 0) {
                avatarMeta = avatarRows[0];
                rows = [{
                    item_id: avatarMeta.item_id,
                    price: 0,
                    name: avatarMeta.avatar_key,
                    display_name: avatarMeta.display_name
                }];
            }
        }
        if (rows.length === 0 || isProofRange) {
            const [proofRows] = await pool.query(
                'SELECT item_id, proof_key, display_name, description, icon_url, crop_x, crop_y, crop_scale FROM monster_proof_catalog WHERE item_id = ? OR proof_key = ?',
                [reqItemId, removedItem.type]
            );
            if (proofRows.length > 0) {
                proofMeta = proofRows[0];
                rows = [{
                    item_id: proofMeta.item_id,
                    price: 0,
                    name: proofMeta.proof_key,
                    display_name: proofMeta.display_name
                }];
            }
        }

        if (rows.length > 0) {
            if (rows[0].item_id !== undefined && rows[0].item_id !== null) {
                catalogItemId = String(rows[0].item_id);
            }
            if (rows[0].name) {
                catalogType = rows[0].name;
            }
            correctPrice = rows[0].price !== undefined ? rows[0].price : correctPrice;
            correctName = rows[0].display_name || rows[0].name || correctName;
        }
    } catch (dbErr) {
        console.error("⚠️ カタログからの価格・名称取得エラー:", dbErr);
    }

    const resolvedItemId = avatarMeta
        ? String(avatarMeta.item_id)
        : (proofMeta ? String(proofMeta.item_id) : String(catalogItemId || reqItemId));
    const resolvedType = avatarMeta
        ? avatarMeta.avatar_key
        : (proofMeta ? proofMeta.proof_key : (catalogType || removedItem.type || resolvedItemId));
    const resolvedIsAvatar = isAvatarRange || Boolean(avatarMeta) || String(resolvedType || '').startsWith('avatar_');
    const resolvedIsProof = isProofRange || Boolean(proofMeta) || String(resolvedType || '').startsWith('proof_');
    const category = resolvedIsAvatar
        ? 'AVATAR'
        : (resolvedIsProof ? 'ETC' : (isScrollRange ? 'USE' : (itemCategories[resolvedType] || itemCategories[removedItem.type] || (equipCatalogRow ? 'EQUIP' : 'USE'))));

    return {
        resolvedItemId,
        resolvedType,
        correctName,
        correctPrice,
        avatarMeta,
        proofMeta,
        equipCatalogRow,
        category
    };
}

function buildPickedInventoryEntry(removedItem, catalogInfo, emptySlotIndex, actualCount) {
    const {
        resolvedItemId,
        resolvedType,
        correctName,
        correctPrice,
        avatarMeta,
        proofMeta,
        equipCatalogRow,
        category
    } = catalogInfo;

    const isEquipItem = category === 'EQUIP' || Boolean(equipCatalogRow) || resolvedType === 'sword' || resolvedType === 'shield' || Boolean(removedItem.equipment_id);
    const baseCatalog = equipCatalogRow || ((typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG[resolvedItemId]) ? ITEM_CATALOG[resolvedItemId] : null) || {};

    const resolvedAtk = (removedItem.atk !== undefined) ? removedItem.atk : (baseCatalog.atk !== undefined ? baseCatalog.atk : (resolvedType === 'sword' ? 10 : 0));
    const resolvedDef = (removedItem.def !== undefined) ? removedItem.def : (baseCatalog.def !== undefined ? baseCatalog.def : (resolvedType === 'shield' ? 5 : 0));
    const resolvedMatk = (removedItem.matk !== undefined) ? removedItem.matk : (baseCatalog.matk ?? 0);
    const resolvedStr = (removedItem.str !== undefined) ? removedItem.str : (baseCatalog.str ?? 0);
    const resolvedDex = (removedItem.dex !== undefined) ? removedItem.dex : (baseCatalog.dex ?? 0);
    const resolvedInt = (removedItem.int !== undefined) ? removedItem.int : (baseCatalog.int ?? 0);
    const resolvedLuk = (removedItem.luk !== undefined) ? removedItem.luk : (baseCatalog.luk ?? 0);
    const resolvedMaxHp = (removedItem.maxHp !== undefined) ? removedItem.maxHp : (baseCatalog.maxHp ?? baseCatalog.max_hp ?? 0);
    const resolvedMaxMp = (removedItem.maxMp !== undefined) ? removedItem.maxMp : (baseCatalog.maxMp ?? baseCatalog.max_mp ?? 0);

    const baseFirstStats =
        Number(baseCatalog.atk || 0) +
        Number(baseCatalog.def || 0) +
        Number(baseCatalog.matk || 0) +
        Number(baseCatalog.str || 0) +
        Number(baseCatalog.dex || 0) +
        Number(baseCatalog.int || 0) +
        Number(baseCatalog.luk || 0) +
        Math.floor(Number(baseCatalog.maxHp ?? baseCatalog.max_hp ?? 0) / 10) +
        Math.floor(Number(baseCatalog.maxMp ?? baseCatalog.max_mp ?? 0) / 10);

    const currentAllStats =
        Number(resolvedAtk || 0) +
        Number(resolvedDef || 0) +
        Number(resolvedMatk || 0) +
        Number(resolvedStr || 0) +
        Number(resolvedDex || 0) +
        Number(resolvedInt || 0) +
        Number(resolvedLuk || 0) +
        Math.floor(Number(resolvedMaxHp || 0) / 10) +
        Math.floor(Number(resolvedMaxMp || 0) / 10);

    const resolvedTotalFirstStats = (removedItem.totalFirstStats !== undefined)
        ? removedItem.totalFirstStats
        : (removedItem.total_first_stats !== undefined ? removedItem.total_first_stats : (baseFirstStats || currentAllStats));
    const resolvedTotalAllStats = (removedItem.totalALLStats !== undefined)
        ? removedItem.totalALLStats
        : (removedItem.total_all_stats !== undefined ? removedItem.total_all_stats : currentAllStats);

    const resolvedLv = removedItem.lv ?? removedItem.reqLv ?? removedItem.req_lv ?? baseCatalog.lv ?? baseCatalog.reqLv ?? baseCatalog.req_lv;
    const resolvedReqStr = removedItem.reqStr ?? removedItem.req_str ?? baseCatalog.reqStr ?? baseCatalog.req_str;
    const resolvedReqDex = removedItem.reqDex ?? removedItem.req_dex ?? baseCatalog.reqDex ?? baseCatalog.req_dex;
    const resolvedReqInt = removedItem.reqInt ?? removedItem.req_int ?? baseCatalog.reqInt ?? baseCatalog.req_int;
    const resolvedReqLuk = removedItem.reqLuk ?? removedItem.req_luk ?? baseCatalog.reqLuk ?? baseCatalog.req_luk;
    const resolvedReqPop = removedItem.reqPop ?? removedItem.req_pop ?? baseCatalog.reqPop ?? baseCatalog.req_pop;
    const resolvedReqJob = removedItem.reqJob ?? removedItem.req_job ?? baseCatalog.reqJob ?? baseCatalog.req_job;

    // 🌟 フィールド上の座標・物理プロパティ(x, y, vx, vy等)を除き、装備REQ・First項目も含めて標準形式で格納
    return {
        item_id: resolvedItemId,
        id: resolvedItemId,
        instanceId: removedItem.instanceId || null,
        equipment_id: removedItem.equipment_id || null,
        db_id: removedItem.db_id || null,
        slot_index: emptySlotIndex,
        type: resolvedType,
        name: resolvedType,
        imageName: removedItem.imageName || removedItem.image_name || baseCatalog.image_name || resolvedType,
        category: removedItem.category || baseCatalog.category || (isEquipItem ? resolvedType : undefined),
        display_name: correctName,
        displayName: correctName,
        price: correctPrice,
        count: actualCount,
        quantity: actualCount,
        isEquipped: false,
        ...(isEquipItem || removedItem.atk !== undefined ? { atk: resolvedAtk } : {}),
        ...(isEquipItem || removedItem.def !== undefined ? { def: resolvedDef } : {}),
        ...(isEquipItem || removedItem.matk !== undefined ? { matk: resolvedMatk } : {}),
        ...(isEquipItem || removedItem.str !== undefined ? { str: resolvedStr } : {}),
        ...(isEquipItem || removedItem.dex !== undefined ? { dex: resolvedDex } : {}),
        ...(isEquipItem || removedItem.int !== undefined ? { int: resolvedInt } : {}),
        ...(isEquipItem || removedItem.luk !== undefined ? { luk: resolvedLuk } : {}),
        ...(isEquipItem || removedItem.maxHp !== undefined ? { maxHp: resolvedMaxHp } : {}),
        ...(isEquipItem || removedItem.maxMp !== undefined ? { maxMp: resolvedMaxMp } : {}),
        ...(resolvedLv !== undefined ? { lv: resolvedLv, reqLv: resolvedLv } : {}),
        ...(resolvedReqStr !== undefined ? { reqStr: resolvedReqStr } : {}),
        ...(resolvedReqDex !== undefined ? { reqDex: resolvedReqDex } : {}),
        ...(resolvedReqInt !== undefined ? { reqInt: resolvedReqInt } : {}),
        ...(resolvedReqLuk !== undefined ? { reqLuk: resolvedReqLuk } : {}),
        ...(resolvedReqPop !== undefined ? { reqPop: resolvedReqPop } : {}),
        ...(resolvedReqJob !== undefined ? { reqJob: resolvedReqJob } : {}),
        ...(isEquipItem || removedItem.totalFirstStats !== undefined || removedItem.total_first_stats !== undefined
            ? { totalFirstStats: resolvedTotalFirstStats, totalALLStats: resolvedTotalAllStats }
            : {}),
        ...(isEquipItem || removedItem.star !== undefined ? { star: removedItem.star ?? 0 } : {}),
        ...(isEquipItem || removedItem.maxStar !== undefined ? { maxStar: removedItem.maxStar ?? baseCatalog.maxStar ?? 7 } : {}),
        ...(isEquipItem || removedItem.totalUpgrade !== undefined ? { totalUpgrade: removedItem.totalUpgrade ?? baseCatalog.totalUpgrade ?? 7 } : {}),
        ...(isEquipItem || removedItem.successCount !== undefined ? { successCount: removedItem.successCount ?? 0 } : {}),
        ...(isEquipItem || removedItem.failCount !== undefined ? { failCount: removedItem.failCount ?? 0 } : {}),
        ...(removedItem.moveSpeed !== undefined ? { moveSpeed: removedItem.moveSpeed } : {}),
        ...(removedItem.jumpPower !== undefined ? { jumpPower: removedItem.jumpPower } : {}),
        ...(removedItem.atkSpeed !== undefined ? { atkSpeed: removedItem.atkSpeed } : {}),
        ...(avatarMeta ? {
            description: avatarMeta.description,
            iconUrl: avatarMeta.icon_url
                ? (avatarMeta.icon_url.startsWith('/') ? avatarMeta.icon_url : `/${avatarMeta.icon_url}`)
                : '/char_assets/11/11/Idle/Characters-Character11-Idle_00.png',
            isCircleIcon: true,
            cropX: avatarMeta.crop_x ?? 0.5,
            cropY: avatarMeta.crop_y ?? 0.25,
            cropScale: avatarMeta.crop_scale ?? 1.5
        } : {}),
        ...(proofMeta ? {
            description: proofMeta.description,
            iconUrl: proofMeta.icon_url
                ? (proofMeta.icon_url.startsWith('/') ? proofMeta.icon_url : `/${proofMeta.icon_url}`)
                : '/char_assets_enemy/Monster1/Idle/tile000.png',
            isCircleIcon: true,
            cropX: proofMeta.crop_x ?? 0.5,
            cropY: proofMeta.crop_y ?? 0.5,
            cropScale: proofMeta.crop_scale ?? 1.5
        } : {})
    };
}

async function handleStandardInventoryPickup(removedItem, player, socket, isAvatarRange, isProofRange, isScrollRange) {
    let stacked = false;
    const actualCount = Math.max(1, Number(removedItem.count || removedItem.quantity || removedItem.amount || 1));

    const catalogInfo = await resolveInventoryCatalogInfo(removedItem, isAvatarRange, isProofRange, isScrollRange);
    const { resolvedItemId, resolvedType, correctName, correctPrice, category } = catalogInfo;

    // 🌟 消費アイテム(USE)・ETC(ETC・討伐の証・強化書)のみ既存スロットへ束ねる（アバターは1個ずつ別スロット）
    if (category === 'ETC' || category === 'USE') {
        const stackIndex = player.inventory.findIndex(slot =>
            slot &&
            (
                slot.type === resolvedType ||
                slot.type === removedItem.type ||
                (resolvedItemId && String(slot.item_id || slot.id || '') === resolvedItemId)
            )
        );
        if (stackIndex !== -1) {
            const nextCount = Number(player.inventory[stackIndex].count ?? player.inventory[stackIndex].quantity ?? 0) + actualCount;
            player.inventory[stackIndex].count = nextCount;
            player.inventory[stackIndex].quantity = nextCount;
            player.inventory[stackIndex].slot_index = stackIndex;
            stacked = true;

            player.inventory[stackIndex].price = correctPrice;
            player.inventory[stackIndex].display_name = correctName;
            player.inventory[stackIndex].displayName = correctName;
            if (resolvedItemId) {
                player.inventory[stackIndex].item_id = resolvedItemId;
                player.inventory[stackIndex].id = resolvedItemId;
            }

            await Promise.resolve(saveInventoryToDB(player, player.inventory[stackIndex], stackIndex));
            socket.emit('item_pickup_log', { amount: actualCount, itemName: correctName });
        }
    }

    if (!stacked) {
        const emptySlotIndex = player.inventory.findIndex(slot =>
            slot === null || slot === undefined || (typeof slot === 'object' && Object.keys(slot).length === 0)
        );

        if (emptySlotIndex !== -1) {
            player.inventory[emptySlotIndex] = buildPickedInventoryEntry(removedItem, catalogInfo, emptySlotIndex, actualCount);

            await Promise.resolve(saveInventoryToDB(player, player.inventory[emptySlotIndex], emptySlotIndex));
            socket.emit('item_pickup_log', { amount: actualCount, itemName: correctName });

            if (emptySlotIndex >= 10) {
                console.log(`[DEBUG] ${correctName} がバッグ（スロット ${emptySlotIndex}）に移動しました！`);
                socket.emit('chat', {
                    id: 'SYSTEM_LOG',
                    name: '📦 バッグ',
                    text: `${correctName} をバッグに移動しました！`
                });
            }
        }
    }
}

async function handlePickup(socket) {
    try {
        const player = players[socket.id];
        if (!player) return;

        // 停止 2026-9-24
        //console.log(`--- [DEBUG: Pickup開始] Player: ${player.name || socket.id} ---`);

        const chId = player.channel || 1;
        const currentItems = droppedItems[chId] || [];

        const now = Date.now();
        if (player.lastPickupTime && (now - player.lastPickupTime < 150)) {
            // 停止 2026-9-24
            //console.log("DEBUG: クールタイム中のためスキップ");
            return;
        }

        if (!currentItems || currentItems.length === 0) return;

        // ------------------------------------------------------------
        // 🌟 足元にある拾える候補アイテムをすべて抽出
        // ------------------------------------------------------------
        const candidates = currentItems.filter(it => isPickupCandidateInRange(player, it));

        if (candidates.length === 0) {
            console.log("DEBUG: 拾える範囲にアイテムがありません");
            return;
        }

        // ------------------------------------------------------------
        // 🌟 重なっている中から「実際に拾えるもの」を一つ選ぶ
        // ------------------------------------------------------------
        const targetItem = selectPickupTarget(player, socket, candidates, now);
        if (!targetItem) return;

        targetItem.isPickedUp = true;
        player.lastPickupTime = now;

        const idx = currentItems.findIndex(it => it.id === targetItem.id);
        if (idx !== -1) {
            const removedItem = currentItems.splice(idx, 1)[0];
            if (!removedItem) return;

            // ============================================================
            // 🌟 写真ドロップ専用の処理
            // ============================================================
            const isPhotoDrop = removedItem.type === 'photo_drop' || removedItem.isPhoto === true;
            if (isPhotoDrop) {
                handlePhotoPickup(removedItem, player, socket, chId);
                return;
            }

            // ============================================================
            // 🌟 モンスターカード専用の処理（完全防御型セーフガード）
            // ============================================================
            const isMonsterCard = removedItem.type && (
                removedItem.type.toLowerCase().startsWith('monster') ||
                removedItem.isCard === true
            );

            if (isMonsterCard) {
                await handleMonsterCardPickup(removedItem, player, socket, chId);
                return;
            }
            // ============================================================

            // 金額・メダルの処理
            if (removedItem.type === 'medal1' || removedItem.goldValue) {
                const baseAmount = removedItem.goldValue || 10;
                let amount;

                if (removedItem.isPlayerDrop) {
                    amount = baseAmount;
                } else {
                    amount = Math.floor(baseAmount * (0.8 + Math.random() * 0.4));
                }

                player.gold = (player.gold || 0) + amount;
                socket.emit('gold_log', { amount: amount });
                io.to(`channel_${chId}`).emit('player_update', player);
            }

            if (typeof lastPickedItems !== 'undefined') {
                const resolvedIconUrl = removedItem.iconUrl || removedItem.icon_url || null;
                lastPickedItems.push({
                    type: removedItem.type,
                    monsterKey: removedItem.monsterKey || null,
                    name: removedItem.name || removedItem.type,
                    iconUrl: resolvedIconUrl,
                    icon_url: resolvedIconUrl,
                    x: (removedItem.x && removedItem.x !== 0) ? removedItem.x : player.x,
                    y: (removedItem.y && removedItem.y !== 0) ? removedItem.y : player.y,
                    pickerId: socket.id,
                    totalALLStats: removedItem.totalALLStats || 0,
                    totalFirstStats: removedItem.totalFirstStats || 0,
                    ch: chId
                });
            }

            const removedNumId = Number(removedItem.itemId || removedItem.item_id || removedItem.id || 0);
            const isAvatarRange = (removedNumId >= 50000 && removedNumId < 60000) || String(removedItem.type || '').startsWith('avatar_');
            const isProofRange = (removedNumId >= 60000 && removedNumId < 70000) || String(removedItem.type || '').startsWith('proof_');
            const isScrollRange = (removedNumId >= 2000000 && removedNumId < 3000000) || String(removedItem.type || '').toLowerCase().includes('scroll');
            const isInventoryItem = inventoryTypes.has(removedItem.type) || isAvatarRange || isProofRange || isScrollRange;

            if (isInventoryItem) {
                await handleStandardInventoryPickup(removedItem, player, socket, isAvatarRange, isProofRange, isScrollRange);
            } else if (!(removedItem.type === 'medal1' || removedItem.goldValue)) {
                player.score = (player.score || 0) + (removedItem.type === 'money3' ? 100 : 10);
            }

            socket.emit('inventory_update', player.inventory);
            if (typeof sendState === 'function') sendState();
        }
    } catch (error) {
        console.error("❌ handlePickup Error:", error);
    }
}

// 🃏 カードの取得・所持数をデータベースに保存（UPSERT）する関数（ランク・複数枚対応版）
async function saveMonsterCardToDB(playerOrUserId, monsterKey, cardRank, amount = 1) {
    try {
        let userId = null;

        if (typeof playerOrUserId === 'object' && playerOrUserId !== null) {
            userId = playerOrUserId.dbId || playerOrUserId.db_id || playerOrUserId.userId || (typeof playerOrUserId.id === 'number' ? playerOrUserId.id : null);
        } else if (typeof playerOrUserId === 'number') {
            userId = playerOrUserId;
        } else if (typeof playerOrUserId === 'string') {
            if (/^\d+$/.test(playerOrUserId)) {
                userId = parseInt(playerOrUserId, 10);
            } else if (typeof players !== 'undefined' && players[playerOrUserId]) {
                const p = players[playerOrUserId];
                userId = p.dbId || p.db_id || p.userId || (typeof p.id === 'number' ? p.id : null);
            }
        }

        if (!userId && typeof players !== 'undefined') {
            for (const socketId in players) {
                const p = players[socketId];
                if (socketId === playerOrUserId || p.id === playerOrUserId) {
                    userId = p.dbId || p.db_id || p.userId || (typeof p.id === 'number' ? p.id : null);
                    break;
                }
            }
        }

        const addCount = Math.max(1, Number(amount) || 1);

        // 🌟 【超重要】ここで実際にどんな値が渡され、何に解決されたかを出力する！
        console.log(`🔍 [DEBUG saveMonsterCard] 渡された引数:`, playerOrUserId, `→ 決定された userId:`, userId, `(モンスター: ${monsterKey}, ランク: ${cardRank}, 枚数: ${addCount})`);

        if (!userId || typeof userId !== 'number' || isNaN(userId)) {
            console.error("❌ カードDB保存エラー: 有効な数値のuser_idを特定できませんでした。渡された値:", playerOrUserId);
            return;
        }

        const now = Date.now();

        const query = `
            INSERT INTO player_monster_cards 
            (user_id, monster_id, card_rank, count, unlocked, first_acquired_time, last_acquired_time) 
            VALUES (?, ?, ?, ?, 1, ?, ?)
            ON DUPLICATE KEY UPDATE 
            count = count + VALUES(count), 
            unlocked = 1,
            last_acquired_time = VALUES(last_acquired_time)
        `;

        await pool.query(query, [userId, monsterKey, cardRank, addCount, now, now]);
        console.log(`[DB] ユーザー ${userId} のカード (${monsterKey} / ランク:${cardRank} / +${addCount}枚) をデータベースに保存/更新しました。`);
    } catch (error) {
        console.error("❌ カードのDB保存エラー:", error);
    }
}

// 📦 プレイヤーデータのロード処理内
async function loadPlayerCardCollection(player, dbUserId) {
    try {
        // 1. DBから該当ユーザーのカード一覧を一括取得
        const [rows] = await pool.query(
            `SELECT monster_id, card_rank, count, unlocked, first_acquired_time, last_acquired_time 
             FROM player_monster_cards 
             WHERE user_id = ?`,
            [dbUserId]
        );

        // 2. メモリ用の構造に再構築
        player.cardCollection = {};

        for (const row of rows) {
            const monsterKey = row.monster_id;
            const rank = row.card_rank;

            if (!player.cardCollection[monsterKey]) {
                player.cardCollection[monsterKey] = {};
            }

            player.cardCollection[monsterKey][rank] = {
                count: row.count,
                unlocked: Boolean(row.unlocked),
                firstAcquiredTime: row.first_acquired_time,
                lastAcquiredTime: row.last_acquired_time
            };
        }

        console.log(`[Card Load] ユーザー ID:${dbUserId} のカード図鑑をロードしました（種類数: ${Object.keys(player.cardCollection).length}）`);
    } catch (error) {
        console.error("❌ カード図鑑のロードエラー:", error);
        player.cardCollection = {};
    }
}

// ============================================================
// :::SAVE_INV::: 💾 インベントリDB永続化・ID紐付け・装備品管理
// ============================================================
function saveInventoryToDB(player, itemData, slotIdx) {
    // 🚨 UserID特定ロジック
    const userId = player.dbId || player.db_id || (typeof player.id === 'number' ? player.id : null);

    if (!userId) {
        console.error(`[SAVE_TRACE:ERR] !!! userIdの特定に失敗しました !!!`);
        console.error(`[SAVE_TRACE:ERR] 原因: player.dbId も player.db_id も数値ではありません。`);
        console.error(`[SAVE_TRACE:ERR] 現在のplayer.id(socket.id等): ${player.id} (Type: ${typeof player.id})`);
        return;
    }

    const rawId = itemData.item_id ?? itemData.itemId ?? itemData.id ?? null;
    const numId = Number(rawId);
    const type = String(itemData.type || '').toLowerCase();
    const itemCat = String(itemData.category || itemData.item_type || '').toLowerCase();

    const isSword = (numId === 101 || type === 'sword' || itemCat === 'sword');
    const isShield = (numId === 102 || type === 'shield' || itemCat === 'shield');
    const isRing = (numId === 30005 || type === 'ring_emerald' || type === 'ring' || itemCat === 'ring');

    // ⚔️ 1. 装備品（剣 101 / 盾 102 / 指輪 30005）の判定
    if (isSword || isShield || isRing) {

        // 🌟 追加ロジック: 既存IDの確認（拾い直し対応）
        const existingInstanceId = itemData.instanceId || itemData.db_id;

        if (existingInstanceId) {
            console.log(`[SAVE_TRACE:2-REUSE] 既存のInstanceID(${existingInstanceId})を検出しました。新規INSERTをスキップします。`);
            upsertUserInventory(userId, slotIdx, itemData, existingInstanceId);
            return;
        }

        console.log(`[SAVE_TRACE:2] 装備品ルート(新規)確定 - INSERT準備開始`);

        let dbItemId = rawId !== null && rawId !== undefined ? String(rawId) : type;
        let resolvedName = itemData.name;
        let resolvedDisplayName = itemData.displayName || itemData.display_name;
        let resolvedImageName = itemData.imageName || itemData.image_name;
        let resolvedCategory = itemData.category || itemCat;

        if (isSword) {
            dbItemId = '101';
            resolvedName = 'sword';
            resolvedDisplayName = itemData.displayName || itemData.display_name || 'マニアックソード';
            resolvedImageName = resolvedImageName || 'sword';
            resolvedCategory = 'sword';
        } else if (isShield) {
            dbItemId = '102';
            resolvedName = 'shield';
            resolvedDisplayName = itemData.displayName || itemData.display_name || 'トリシールド';
            resolvedImageName = resolvedImageName || 'shield';
            resolvedCategory = 'shield';
        } else if (isRing) {
            dbItemId = (rawId !== null && rawId !== undefined && String(rawId) !== '') ? String(rawId) : '30005';
            resolvedName = itemData.name || 'ring_emerald';
            resolvedDisplayName = itemData.displayName || itemData.display_name || 'エメラルドリング';
            resolvedImageName = resolvedImageName || 'ring_emerald';
            resolvedCategory = 'ring';
        }

        const catalogEntry =
            (typeof ITEM_CATALOG !== 'undefined' && ITEM_CATALOG && ITEM_CATALOG[dbItemId]) ||
            null;

        const pAtk = Number(itemData.atk ?? catalogEntry?.atk ?? 0) || 0;
        const pMatk = Number(itemData.matk ?? catalogEntry?.matk ?? 0) || 0;
        const pDef = Number(itemData.def ?? catalogEntry?.def ?? 0) || 0;
        const pStr = Number(itemData.str ?? catalogEntry?.str ?? 0) || 0;
        const pDex = Number(itemData.dex ?? catalogEntry?.dex ?? 0) || 0;
        const pInt = Number(itemData.int ?? catalogEntry?.int ?? 0) || 0;
        const pLuk = Number(itemData.luk ?? catalogEntry?.luk ?? 0) || 0;
        const pMaxHp = Number(itemData.maxHp ?? itemData.max_hp ?? catalogEntry?.maxHp ?? 0) || 0;
        const pMaxMp = Number(itemData.maxMp ?? itemData.max_mp ?? catalogEntry?.maxMp ?? 0) || 0;

        const computedStatSum = (
            pAtk +
            pMatk +
            pDef +
            pStr +
            pDex +
            pInt +
            pLuk +
            Math.floor(pMaxHp / 10) +
            Math.floor(pMaxMp / 10)
        );

        const rawFirstCandidate = itemData.totalFirstStats ?? itemData.total_first_stats ?? catalogEntry?.totalFirstStats ?? null;
        const pTotalFirstStats = (rawFirstCandidate !== null && rawFirstCandidate !== undefined && Number(rawFirstCandidate) !== 0)
            ? (Number(rawFirstCandidate) || 0)
            : computedStatSum;

        const rawAllCandidate = itemData.totalALLStats ?? itemData.total_all_stats ?? catalogEntry?.totalALLStats ?? null;
        const pTotalALLStats = (rawAllCandidate !== null && rawAllCandidate !== undefined && Number(rawAllCandidate) !== 0)
            ? (Number(rawAllCandidate) || 0)
            : computedStatSum;

        const eqSql = `INSERT INTO equipment_instances (
            player_id, item_id, name, display_name, image_name, 
            category, atk, matk, def, str, 
            dex, \`int\`, luk, maxHp, maxMp, 
            totalFirstStats, totalALLStats
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        const eqParams = [
            Number(userId),                                                                                    // player_id
            String(dbItemId),                                                                                  // item_id
            String(resolvedName),                                                                              // name
            String(resolvedDisplayName),                                                                       // display_name
            String(resolvedImageName || resolvedName),                                                         // image_name
            String(resolvedCategory),                                                                          // category
            pAtk,
            pMatk,
            pDef,
            pStr,
            pDex,
            pInt,
            pLuk,
            pMaxHp,
            pMaxMp,
            pTotalFirstStats,
            pTotalALLStats
        ];

        console.log("📝 【INSERT直前パラメータ確認】", {
            item_id: dbItemId,
            name: resolvedName,
            display_name: resolvedDisplayName,
            category: resolvedCategory,
            def: eqParams[8]
        });

        console.log(`[SAVE_TRACE:3] equipment_instancesへのpool.query実行直前 - ItemID: ${dbItemId}`);
        console.log(`[SAVE_TRACE:3-PARAM_CHECK] player_id(FirstParam): ${eqParams[0]}`);

        let isResponded = false;
        const safetyNet = setTimeout(() => {
            if (!isResponded) {
                console.warn(`[SAVE_TRACE:TIMEOUT] DB(equipment_instances)から3秒間応答がありません。`);
                console.warn(`[SAVE_TRACE:TIMEOUT] 救済措置としてInstanceID無しでインベントリ保存を試みます。`);
                upsertUserInventory(userId, slotIdx, itemData, null);
            }
        }, 3000);

        // 🌟 Promise形式
        pool.query(eqSql, eqParams)
            .then(([result]) => {
                isResponded = true;
                clearTimeout(safetyNet);

                const newEquipmentId = result.insertId;
                console.log(`[SAVE_TRACE:4] equipment_instances保存成功! NewInstanceID: ${newEquipmentId}`);

                // メモリ上の同期
                if (player.inventory && player.inventory[slotIdx]) {
                    player.inventory[slotIdx].instanceId = newEquipmentId;
                    console.log(`[SAVE_TRACE:4-MEM] メモリ上のスロット ${slotIdx} に InstanceID を紐付けました`);
                } else {
                    console.warn(`[SAVE_TRACE:4-WARN] メモリ上のスロット ${slotIdx} が既に行方不明です(ログアウト等)`);
                }

                console.log(`[SAVE_TRACE:5] 次のステップ: upsertUserInventory(User:${userId}, Slot:${slotIdx}) を呼び出します`);
                upsertUserInventory(userId, slotIdx, itemData, newEquipmentId);
            })
            .catch((err) => {
                isResponded = true;
                clearTimeout(safetyNet);
                console.error("❌ [SAVE_TRACE:ERR-SQL] equipment_instances 保存失敗:", err.message);
                console.error("❌ [SAVE_TRACE:ERR-SQL] 失敗したSQLパラメータ:", eqParams);
                // 失敗してもインベントリ枠だけは確保を試みる
                upsertUserInventory(userId, slotIdx, itemData, null);
            });

    } else {
        // 🍎 2. 消費・ETC（装備品以外）
        upsertUserInventory(userId, slotIdx, itemData, null);
    }
}

// ============================================================
// :::LOAD_INV::: 📜 インベントリ・装備データ読み込み・ステータス復元
// ============================================================
async function loadUserInventory(userId) {
    const sql = `
        SELECT 
            i.id AS db_slot_id, 
            i.slot_index, i.item_type, i.item_id, i.quantity, i.is_equipped, i.equipment_id,
            e.name, e.display_name, e.image_name, e.atk, e.matk, e.def, 
            e.str, e.dex, e.\`int\`, e.luk, e.maxHp, e.maxMp,
            e.lv,
            e.totalUpgrade, e.successCount, e.failCount,
            e.totalFirstStats, e.totalALLStats
        FROM user_inventory i
        LEFT JOIN equipment_instances e ON i.equipment_id = e.id
        WHERE i.user_id = ?
        ORDER BY i.slot_index ASC
    `;

    try {
        const [rows] = await pool.query(sql, [userId]);

        // 🌟 1行ずつDBからカタログ情報を引くため Promise.all に変更
        const inventory = await Promise.all(rows.map(async (row) => {
            const itemId = row.item_id;

            // 🌟 1. 各カタログテーブルから display_name と price（および装備lv）を検索
            let resolvedDisplayName = row.display_name || null;
            let resolvedPrice = 0;
            let catalogLv = null;
            let avatarMeta = null;
            let proofMeta = null;

            if (itemId) {
                const [consumeRows] = await pool.query('SELECT display_name, price FROM item_consume_catalog WHERE item_id = ?', [itemId]);
                const [etcRows]     = await pool.query('SELECT display_name, price FROM item_etc_catalog WHERE item_id = ?', [itemId]);
                const [equipRows]   = await pool.query('SELECT display_name, price, lv FROM item_equip_catalog WHERE item_id = ?', [itemId]);
                const [avatarRows]  = await pool.query(
                    'SELECT avatar_key, display_name, description, icon_url, crop_x, crop_y, crop_scale FROM avatar_item_catalog WHERE item_id = ?',
                    [itemId]
                );
                const [proofRows]   = await pool.query(
                    'SELECT proof_key, display_name, description, icon_url, crop_x, crop_y, crop_scale FROM monster_proof_catalog WHERE item_id = ?',
                    [itemId]
                );

                const catalogData = consumeRows[0] || etcRows[0] || equipRows[0] || avatarRows[0] || proofRows[0];
                if (catalogData) {
                    resolvedDisplayName = resolvedDisplayName || catalogData.display_name;
                    resolvedPrice = catalogData.price || 0;
                }
                if (equipRows[0] && equipRows[0].lv !== undefined && equipRows[0].lv !== null) {
                    catalogLv = Number(equipRows[0].lv);
                }
                if (avatarRows[0]) {
                    avatarMeta = avatarRows[0];
                }
                if (proofRows[0]) {
                    proofMeta = proofRows[0];
                }
            }

            // 🌟 カタログデータが見つからなかった場合の安全なフォールバック（日本語対応）
            let fallbackName = row.item_type;
            if (!avatarMeta && !proofMeta && (itemId === 'avatar' || Number(itemId) === 210)) {
                fallbackName = 'アバター変更チケット';
            } else if (itemId === 'sweets') {
                fallbackName = 'おいしいケーキ';
            } // (必要に応じて他の特殊なアイテムもここに追加可能)

            // 🌟 equipment_instances.lv が未設定または 0 の場合は item_equip_catalog.lv を優先
            const rowLvNum = (row.lv !== undefined && row.lv !== null) ? Number(row.lv) : null;
            const resolvedLv = (rowLvNum !== null && rowLvNum > 0)
                ? rowLvNum
                : (catalogLv !== null ? catalogLv : (rowLvNum ?? 0));

            const item = {
                slot_index: row.slot_index,
                type: avatarMeta ? avatarMeta.avatar_key : (proofMeta ? proofMeta.proof_key : row.item_type),
                id: row.item_id,
                db_id: row.db_slot_id,
                count: row.quantity,
                isEquipped: row.is_equipped === 1,
                instanceId: row.equipment_id,
                equipment_id: row.equipment_id,
                displayName: resolvedDisplayName || fallbackName, // 🌟 カタログが取れなくても日本語名になる！
                price: resolvedPrice,
                ...(catalogLv !== null ? { lv: resolvedLv, reqLv: resolvedLv } : {}),
                ...(avatarMeta ? {
                    description: avatarMeta.description,
                    iconUrl: avatarMeta.icon_url
                        ? (avatarMeta.icon_url.startsWith('/') ? avatarMeta.icon_url : `/${avatarMeta.icon_url}`)
                        : '/char_assets/11/11/Idle/Characters-Character11-Idle_00.png',
                    isCircleIcon: true,
                    cropX: avatarMeta.crop_x ?? 0.5,
                    cropY: avatarMeta.crop_y ?? 0.25,
                    cropScale: avatarMeta.crop_scale ?? 1.5
                } : {}),
                ...(proofMeta ? {
                    description: proofMeta.description,
                    iconUrl: proofMeta.icon_url
                        ? (proofMeta.icon_url.startsWith('/') ? proofMeta.icon_url : `/${proofMeta.icon_url}`)
                        : '/char_assets_enemy/Monster1/Idle/tile000.png',
                    isCircleIcon: true,
                    cropX: proofMeta.crop_x ?? 0.5,
                    cropY: proofMeta.crop_y ?? 0.5,
                    cropScale: proofMeta.crop_scale ?? 1.5
                } : {})
            };

            // 装備品（equipment_idがある場合）はステータスも付与
            if (row.equipment_id) {
                item.name = row.name;
                // 装備品固有の display_name がある場合はそちらを優先
                if (row.display_name) {
                    item.displayName = row.display_name;
                }
                item.imageName = row.image_name;
                item.atk = row.atk;
                item.matk = row.matk;
                item.def = row.def;
                item.str = row.str;
                item.dex = row.dex;
                item.int = row.int;
                item.luk = row.luk;
                item.maxHp = row.maxHp;
                item.maxMp = row.maxMp;

                item.lv = resolvedLv;
                item.reqLv = resolvedLv;
                item.totalUpgrade = row.totalUpgrade ?? 7;
                item.successCount = row.successCount ?? 0;
                item.failCount = row.failCount ?? 0;

                item.totalFirstStats = row.totalFirstStats;
                item.totalALLStats = row.totalALLStats;
            }

            return item;
        }));

        return inventory;

    } catch (err) {
        console.error(`\n❌ [LOAD_DEBUG: FATAL ERROR] インベントリ読み込みに失敗しました`);
        console.error(`エラー詳細: ${err.message}`);
        if (err.sqlState) console.error(`SQLの状態: ${err.sqlState}`);
        console.error(`==========================================================\n`);
        return [];
    }
}

// 📦 グローバル変数として定義
let itemCatalogMap = new Map(); // アイテム名やIDからカタログ情報を一発で引くためのマップ
let itemNameToIdMap = new Map(); // 名前からIDを引くマップ

// startServer 内、またはカタログロード処理内
async function loadFullItemCatalogs() {
    const [consumeRows] = await pool.query("SELECT item_id, name, display_name, image_name, price FROM item_consume_catalog");
    const [equipRows] = await pool.query("SELECT item_id, name, display_name, image_name, price FROM item_equip_catalog");
    const [etcRows] = await pool.query("SELECT item_id, name, display_name, image_name, price FROM item_etc_catalog");

    itemCatalogMap.clear();
    itemNameToIdMap.clear();

    const allItems = [...consumeRows, ...equipRows, ...etcRows];

    allItems.forEach(item => {
        // 名前とIDの双方で引き出せるようにマップに登録
        itemCatalogMap.set(String(item.name), item);
        itemCatalogMap.set(String(item.item_id), item);
        
        itemNameToIdMap.set(item.name, String(item.item_id));
    });

    console.log(`✅ フルアイテムカタログマップの構築完了: ${itemCatalogMap.size} エントリ`);
}

// ============================================================
// :::UPSERT_INV::: 💾 インベントリDB同期・ID変換ルール・永続化
// ============================================================
function upsertUserInventory(userId, slotIdx, itemData, equipmentId = null) {
    // 停止 2026-9-24
	//console.log(`>>> [UPSERT_TRACE:1] 開始 - User:${userId} Slot:${slotIdx} Type:${itemData.type} EquipID:${equipmentId}`);

    const sql = `
        INSERT INTO user_inventory 
            (user_id, item_type, slot_index, item_id, quantity, equipment_id)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
            item_type = VALUES(item_type),
            item_id = VALUES(item_id),
            quantity = VALUES(quantity),
            equipment_id = VALUES(equipment_id)
    `;

    // 🌟 DB連携：起動時にロードしたマップからアイテム名（type）に対応するIDを自動取得
    let finalItemId = null;
    if (typeof itemNameToIdMap !== 'undefined' && itemNameToIdMap.has(itemData.type)) {
        finalItemId = itemNameToIdMap.get(itemData.type);
    } else {
        // マップに無い場合のフォールバック（既存のIDやtypeを使用）
        finalItemId = String(itemData.itemId || itemData.item_id || itemData.id || itemData.type);
    }

    const params = [
        Number(userId), 
        String(itemData.type), 
        Number(slotIdx), 
        String(finalItemId), 
        Number(itemData.count || 1), 
        (equipmentId !== undefined ? equipmentId : null)
    ];

	// 停止 2026-9-24
    //console.log(`>>> [UPSERT_TRACE:2] user_inventoryへのpool.query実行直前 - FinalItemID: ${finalItemId}`);

    // 🌟 Promise環境に対応
    pool.query(sql, params)
        .then(() => {
            console.log(`✅ DB: user_inventory Slot ${slotIdx} 同期完了 [Type: ${itemData.type}, ItemID: ${finalItemId}, InstanceID: ${equipmentId}]`);
        })
        .catch((err) => {
            console.error(`❌ DB: user_inventory Slot ${slotIdx} 保存エラー:`, err.message);
            console.error(`   詳細データ: UserID=${userId}, ItemID=${finalItemId}, EquipID=${equipmentId}`);
        });
}

// ============================================================
// :::HANDLE_DAMAGED::: 🛡️ 被ダメージ判定・HP計算・死亡処理
// ============================================================
function handlePlayerDamaged(socket, data) {
    // 🛡️ 安全装置：関数全体をtry-catchで保護
    try {
        const p = players[socket.id];
        if (!p) return;
		
		// 🌟 ここに追加！【ゴッドモード判定】
        if (p.isInvincible) {
            console.log(`[Admin] ${p.name} は無敵なのでダメージを無視しました`);
            return; // 以下の処理を全てスキップ
        }
        
        // 🛡️ 死亡時はダメージ計算をスキップ
        if (p.hp <= 0) return;

        // 🌟 新機能：ダメージクールダウン (0.5秒間は重複ダメージを無視)
        const now = Date.now();
        const COOLDOWN_MS = 500; 
        if (p.lastDamageTime && (now - p.lastDamageTime) < COOLDOWN_MS) {
            // クールダウン中のため、今回はダメージを与えない
            return; 
        }
        // ダメージを与えたので時刻を更新
        p.lastDamageTime = now;

        // 🌟 プレイヤーの所属チャンネルを取得
        const chId = p.channel || 1;
        // 🌟 そのチャンネルの敵リストを特定
        const currentEnemies = enemies[chId] || [];

        // 🌟 修正：全体の enemies ではなく currentEnemies から探す
        let attacker = currentEnemies.find(en => en.id === data.monsterId);
        
        // もし ID で見つからなければ、近くにいる「生きている敵」を一人探す
        if (!attacker) {
            attacker = currentEnemies.find(en => en.alive && Math.abs(en.x - p.x) < 150);
        }
        
        // カタログの atk (50など) を優先し、なければ 10 にする
        const damageValue = attacker ? (attacker.atk || 5) : 10;
        
		// 2026-8-5停止
        //debugChat(`[ダメージ判定] ch:${chId} 攻撃者: ${attacker ? attacker.type : '不明'}, ダメージ: ${damageValue}`, 'error');

        // 🛡️ 数値のガード：HPが万が一 NaN(非数) にならないよう Number() で保証
        const currentHp = Number(p.hp) || 100;
        p.hp = Math.max(0, currentHp - damageValue);

        // 死亡時の処理
        if (p.hp <= 0) {
            console.log(`[DEATH] ${p.name} が倒れました。`);

            // 🌟 【DB連動】死亡した瞬間に経験値を5%減らす
            const EXP_LOSS_PERCENT = 5; // 減らす割合（5%）
            const userId = p.dbId || p.db_id;

            if (typeof p.exp === 'number' && p.exp > 0) {
                const loss = Math.floor(p.exp * (EXP_LOSS_PERCENT / 100));
                p.exp = Math.max(0, p.exp - loss);
                console.log(`[DEATH] 経験値ペナルティ適用: -${loss} (残りEXP: ${p.exp})`);

                // player_stats テーブルの exp をデータベース側でも更新する
                if (userId) {
                    (async () => {
                        try {
                            await pool.query(
                                'UPDATE player_stats SET exp = ? WHERE user_id = ?',
                                [p.exp, userId]
                            );
                            console.log(`[Database] user_id ${userId} の死亡ペナルティEXPを保存しました。`);
                        } catch (dbErr) {
                            console.error("❌ 経験値ペナルティのDB保存エラー:", dbErr);
                        }
                    })();
                }
            }

            // 死亡した瞬間にクライアントへ通知を送り、playDieSound() を発動させる
            socket.emit('player_die_sound');

            // 復活ダイアログの表示を指示する
            socket.emit('show_death_dialog', { 
                message: "力尽きました... 復活しますか？" 
            });

            // 死亡状態になったことを周囲に同期するため、状態更新は実行する
            if (typeof sendState === 'function') {
                sendState();
            }
        }

        // 🌟 修正：エフェクト表示を「そのチャンネルの部屋」だけに限定して送信
        io.to(`channel_${chId}`).emit('damage_effect', { 
            x: (Number(p.x) || 0) + 30, 
            y: (Number(p.y) || 0), 
            val: damageValue, 
            isCritical: false, 
            type: 'player_hit' 
        });

    } catch (e) {
        // 🚨 致命的なエラーが起きてもサーバーを落とさず、ログだけ残します
        console.error("❌ [CRITICAL] handlePlayerDamaged内でエラー:", e);
    }
}

// ============================================================
// :::HANDLE_CHAT::: 💬 チャンネル限定メッセージ・対話処理
// ============================================================
function handleChat(socket, text) {
    const p = players[socket.id];
    
    // プレイヤーが存在し、かつチャンネル情報を持っている場合
    if (p && p.channel) {
        const channelRoom = `channel_${p.channel}`;
        
        // 🌟 io.to(ルーム名).emit を使うことで、その部屋にいる人にだけ送る
        io.to(channelRoom).emit('chat', { 
            id: socket.id, 
            name: p.name || "Guest", 
            text: text 
        });
        
        // ログにもどのチャンネルでの発言か出すとデバッグしやすいです
        console.log(`[Ch ${p.channel}] ${p.name}: ${text}`);
    } else {
        // 念のため、チャンネル情報がない場合のフォールバック（全員送信）
        io.emit('chat', { 
            id: socket.id, 
            name: p?.name || "Guest", 
            text: text 
        });
    }
}

// ============================================================
// :::CHECK_LANDING::: 📐 アイテムと足場の着地判定ロジック
// ============================================================
function checkPlatformLanding(it, p) {
    const itemRightEdge = it.x + SETTINGS.ITEM.SIZE;
    const itemLeftEdge = it.x;
    
    return (
        it.vy > 0 && 
        itemRightEdge > p.x && 
        itemLeftEdge < p.x + p.w && 
        it.y + SETTINGS.ITEM.SIZE >= p.y && 
        it.y + SETTINGS.ITEM.SIZE <= p.y + 15
    );
}

// ============================================================
// :::BROADCAST_COUNTS::: 📊 チャンネル別人数集計・全ユーザー放送
// ============================================================
function broadcastUserCounts() {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    
    // 全プレイヤーをループしてカウント
    for (let id in players) {
        const ch = players[id].channel;
        if (counts[ch] !== undefined) {
            counts[ch]++;
        }
    }
    
    // 全員に現在の人数分布を放送
    io.emit('user_counts', counts);
}

// ============================================================
// 📡 [SECTION 6: NETWORK] 通信ハンドラ (Socket.io)
// 役割: クライアントとの接続(connection)やパケット送受信の窓口
// ============================================================


// ============================================================
// 🎨 [SECTION 7: BROADCAST] 同期エンジン・メインループ
// 役割: 全員へのデータ一斉送信と、時間経過による状態更新の定時実行
// ============================================================


// ============================================================
// :::SEND_STATE::: 📡 チャンネル別状態同期・世界状況の配信
// ============================================================
function sendState() {
    try {
        if (!players) return;

        // 🌟 1番から5番のチャンネルに対して送信
        for (let i = 1; i <= 5; i++) {
            const roomName = `channel_${i}`;

            // 👥 そのチャンネルにいるプレイヤーだけを抽出
            const roomPlayers = {};
            for (let id in players) {
                if (players[id].channel === i) {
                    const p = players[id];
                    const avatarVisual = p.avatarVisual || p.avatarAppearance || null;

                    // 🌟 元のデータをコピーしつつ、model_id / style_id とアバター見た目情報を同期
                    roomPlayers[id] = {
                        ...p,
                        model_id: p.model_id !== undefined ? p.model_id : 6,
                        style_id: p.style_id !== undefined ? p.style_id : 1,
                        equippedAvatar: p.equippedAvatar || (avatarVisual ? avatarVisual.key : null),
                        avatarKey: p.avatarKey || (avatarVisual ? avatarVisual.key : null),
                        avatarVisual: avatarVisual,
                        avatarAppearance: avatarVisual
                    };
                }
            }

            // 👾 そのチャンネルの敵データを取得（なければ空配列）
            const channelEnemies = enemies[i] || [];
            
            // 💎 そのチャンネルのドロップアイテムを取得（なければ空配列）
            const channelDrops = droppedItems[i] || [];

            // ✨ 🌟 そのチャンネルで発生したエフェクトだけを抽出
            const roomPickedItems = lastPickedItems.filter(item => item.ch === i);

            // 📡 この部屋（roomName）に入っている人だけに、足場や敵の情報を送る
            io.to(roomName).emit('state', {
                players: roomPlayers,
                items: channelDrops, 
                enemies: channelEnemies.map(en => ({
                    ...en,
                    jumpY: en.jumpY || 0,
                    isJumping: (en.jumpY || 0) !== 0
                })),
                platforms: MAP_DATA.platforms,
                ladders: MAP_DATA.ladders,
                lastPickedItems: roomPickedItems
            });
        }

        // リセット処理
        lastPickedItems = [];

    } catch (error) {
        console.error("❌ [CRITICAL] sendState関数内でエラーが発生しました:", error);
    }
}

setInterval(() => {
    // ...既存の処理...
    broadcastUserCounts(); // 🌟 人数情報を放送
}, 1000); // 1秒に1回くらいで十分です

// ============================================================
// :::UPDATE_ENEMIES::: 👾 全チャンネルの敵AI更新・当たり判定・同期
// ============================================================
function updateEnemies() {
    // 1. まず全チャンネル(1〜5)を順番にループする
    CHANNELS.forEach(chId => {
        const currentEnemies = enemies[chId];
        
        // 🛡️ ガード：そのチャンネルのデータがなければスキップ
        if (!currentEnemies || !Array.isArray(currentEnemies)) return;

        // 2. そのチャンネル内のモンスター配列をループする
        currentEnemies.forEach((e, index) => {
            try {
                // 🌟 【修正】メソッド移植パッチ（位置保護版）
                // :::UPDATE_ENEMIES::: 内のパッチ処理
if (e && typeof e.update !== 'function') {
    const template = currentEnemies[0]; 
    if (template) {
        // 1. プロトタイプ継承
        Object.setPrototypeOf(e, Object.getPrototypeOf(template));
        
        // 2. 🌟 座標と足場情報を一時保存
        // 💡 ポイント：undefinedなら0ではなく元の値を維持する処理に変更
        const savedX = (e.x !== undefined) ? e.x : 0;
        const savedY = (e.y !== undefined) ? e.y : 0;
        const savedPlat = e.platIndex;
        const savedOffset = (e.offset !== undefined) ? e.offset : 0;

        // 3. 機能を初期化（ここで reset が呼ばれる）
        if (typeof e.reset === 'function') {
            e.isPatching = true;
            e.reset();
            delete e.isPatching;
        }
        
        // 4. 🌟 座標と足場情報を復元
        // 💡 ポイント：無理やり上書きして、さらにoffsetを再計算させる
        e.x = savedX;
        e.y = savedY;
        e.platIndex = savedPlat;
        e.offset = savedOffset;

        // 🌟 【最重要】もし足場があるなら、offsetを再計算して強制的に合わせる！
        if (e.platIndex !== null && typeof MAP_DATA !== 'undefined' && MAP_DATA.platforms[e.platIndex]) {
            const p = MAP_DATA.platforms[e.platIndex];
            // プレイヤーのXが p.x + offset になるように逆算
            // もしxが0なら、足場の左端にしておく
            if (e.x === 0) e.x = p.x; 
            e.offset = e.x - p.x;
        }

        console.log(`[Patch] 召喚獣(ID:${e.id})を能力継承・位置復元しました: x=${e.x}, y=${e.y}, offset=${e.offset}`);
    }
}

                // 🛡️ ガード：データ破損チェック
                if (!e || typeof e.update !== 'function') return;

                // 🌟 【追加】召喚直後の位置保護（1フレームのみ物理演算をスキップ）
                if (e.isJustSpawned) {
                    e.isJustSpawned = false; // フラグを解除
                    return; // 物理処理（update）をスキップして終了
                }

                e.update(); // 動きの計算（ここで handleDeathAndRespawn が呼ばれ deathFrame が進む）

                // ダメージ点滅タイマー
                if (e.damageTimer > 0) e.damageTimer--;

                // --- 🌟 攻撃アニメーションと判定の管理 ---
                if (e.isAttacking > 0) {
                    e.isAttacking--;

                    // ⚔️ 振り下ろし判定
                    if (e.isAttacking <= 15 && e.isAttacking >= 8) {
                        e.isAttackingHitFrame = true;
                    } else {
                        e.isAttackingHitFrame = false;
                    }
                } else {
                    e.isAttackingHitFrame = false;
                    if (e.isEnraged) {
                        if (Math.random() < 0.01) e.isAttacking = 22;
                    }
                }

                // --- 🌟 プレイヤーへのダメージ判定処理 ---
                checkMonsterHitsPlayers(e, chId);

            } catch (err) {
                console.error(`[ENEMY ERROR] ch:${chId}, index:${index}, ID:${e.id}`, err);
            }
        });

        // 3. 🌟 重要：そのチャンネル（Room）にいるプレイヤーだけに、そのchの敵データを送る
        io.to(`channel_${chId}`).emit('update_enemies', currentEnemies);
    });
}

// ============================================================
// :::CHECK_HIT::: ⚔️ モンスターの当たり判定・プレイヤー被弾計算
// ============================================================
function checkMonsterHitsPlayers(enemy, chId) {
    // そのチャンネルにいるソケットIDのリストを取得
    const room = io.sockets.adapter.rooms.get(`channel_${chId}`);
    if (!room) return;

    room.forEach(socketId => {
        const player = players[socketId]; // サーバー側で保持しているプレイヤーデータ
        if (!player || player.hp <= 0) return;

        // 1. 本体の接触判定（常に有効）
        let isHit = isRectOverlapping(
            enemy.x, enemy.y, enemy.w, enemy.h,
            player.x, player.y, player.w, player.h
        );

        // 2. 🌟 攻撃判定フレーム中なら、剣の範囲(swordRange)を追加
        if (enemy.isAttackingHitFrame) {
            let swordRange = 60; // 剣の見た目に合わせた長さ
            // 向き(dir: 1が右, -1が左)に応じて、判定ボックスの位置をずらす
            let attackX = (enemy.dir === 1) ? (enemy.x + enemy.w) : (enemy.x - swordRange);
            
            let swordHit = isRectOverlapping(
                attackX, enemy.y, swordRange, enemy.h,
                player.x, player.y, player.w, player.h
            );

            if (swordHit) isHit = true;
        }

        // ヒットした場合の処理
        if (isHit) {
            // ここに player.hp -= 10; などのダメージ処理や、
            // io.to(socketId).emit('player_hit') などの通知を書きます
        }
    });
}

// ============================================================
// :::IS_OVERLAP::: 📐 汎用：四角形の衝突判定（当たり判定の礎）
// ============================================================
function isRectOverlapping(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

// ============================================================
// :::UPDATE_PLAYERS::: 👤 プレイヤー行動タイマー・同期フレーム更新
// ============================================================
function updatePlayers() {
    for (let id in players) {
        const p = players[id];
		
		// 🌟 関数で現在の足場を判定
        const currentPlat = getPlatIndexFromCoords(p.x, p.y);
        
        // 前回の判定結果と比較して、変わった時だけログを出す
        if (p.prevPlat !== currentPlat) {
            const label = currentPlat === null ? "地面(null)" : `足場${currentPlat + 1} (index:${currentPlat})`;
            // 2026-8-5停止
			//console.log(`[DEBUG_MY_POS] プレイヤー ${p.name} | 現在の高さ:${label} | X:${p.x} Y:${p.y}`);
            
			// 2026-8-22停止
			//LOG.SYS(`プレイヤー ${p.name} が ${label} に移動しました (X:${p.x} Y:${p.y})`);
			
			// 2. 🌟 チャットへの通知（追加！）
			// そのチャンネルにいる全員に「誰がどこに移動したか」を通知します
			io.to(`channel_${p.channel}`).emit('chat_message', {
				sender: "SYSTEM",
				text: `${p.name}さんが ${label} に移動しました。`
			});
			p.prevPlat = currentPlat; 
        }

        // 1. 攻撃タイマーの管理（既存ロジック）
        if (p.isAttacking > 0) {
            p.isAttacking--;
        }

        // 2. 🌟 アニメーションフレームの更新（共通カウント）
        // サーバー側では 0〜49 までをループさせます
        if (typeof p.frame === 'undefined') p.frame = 0;
        
        p.frame++;
        if (p.frame >= 50) {
            p.frame = 0;
        }

        // 💡 補足：攻撃を開始した瞬間に p.frame = 0 にリセットする処理を、
        // socket.on('attack') などの攻撃発生イベント側に入れておくと、
        // 攻撃の振り出しが全員でピタッと一致します。
    }
}

// ============================================================
// :::UPDATE_ITEMS::: 💎 全チャンネルのアイテム物理・着地同期
// ============================================================
function updateItems() {
    // 1. 全チャンネル(1〜5)を順番にループする
    CHANNELS.forEach(chId => {
        const currentItems = droppedItems[chId];

        // 🛡️ ガード：そのチャンネルのデータがなければスキップ
        if (!currentItems || !Array.isArray(currentItems)) return;

        // 2. そのチャンネル内のアイテム配列をループする
        currentItems.forEach((it) => {
            // landed（着地済み）なら物理計算をスキップ
            if (!it || it.landed) return;

            // --- 物理計算ロジック（そのまま踏襲） ---
            
            // 1. 移動計算 (数値は SETTINGS から取るのがベスト)
            it.vx = it.vx || 0;
            it.vy = it.vy || 0;
            it.x += it.vx;
            it.y += it.vy;
            it.vy += 0.5;  // 重力を 0.5 に統一
            it.vx *= 0.98; // 摩擦を 0.98 に統一

            const groundY = 565; // 正解の数値
            const itemSize = 32;
            const offset = 10;   // 足場判定の遊びを統一

            // 2. 地面着地
            if (it.y + itemSize > groundY && it.vy > 0) {
                it.y = groundY - itemSize;
                // 🌟 handleItemLanding内で landed=true になる仕様を維持
                handleItemLanding(it, groundY); 
                return;
            }

            // 3. 足場着地
            if (MAP_DATA && MAP_DATA.platforms) {
                for (const p of MAP_DATA.platforms) {
                    const isInsideX = (it.x + (itemSize - offset) > p.x) && (it.x + offset < p.x + p.w);
                    const isTouchingTop = (it.vy > 0 && (it.y + itemSize) >= p.y && (it.y + itemSize) <= p.y + 15);

                    if (isInsideX && isTouchingTop) {
                        it.y = p.y - itemSize;
                        handleItemLanding(it, p.y);
                        return;
                    }
                }
            }
        });

        // 3. 🌟 重要：そのチャンネル（Room）にいるプレイヤーだけに、そのchのドロップ情報を送る
        io.to(`channel_${chId}`).emit('update_drops', currentItems);
    });
}

// ============================================================
// :::GET_JST::: 🕒 日本時間生成・時の基点管理
// ============================================================
function getJSTDate() {
    const now = new Date();
    // 日本時間に変換したDateオブジェクトを返す
    return new Date(now.getTime() + (9 * 60 * 60 * 1000));
}

async function emitPlayerList() {
    try {
        const playerList = [];

        // オンライン中プレイヤーの dbId 一覧を集める
        const dbIds = Object.values(players)
            .map((p) => p.dbId)
            .filter((id) => id !== undefined && id !== null);

        // 🌟 login_logs から各 user_id の最新 LOGIN ドメインを一括取得
        const domainByUserId = new Map();
        if (dbIds.length > 0) {
            const placeholders = dbIds.map(() => '?').join(',');
            const [logRows] = await pool.query(
                `SELECT l.user_id, l.domain
                 FROM login_logs l
                 INNER JOIN (
                     SELECT user_id, MAX(id) AS max_id
                     FROM login_logs
                     WHERE event_type = 'LOGIN'
                       AND domain IS NOT NULL
                       AND domain != ''
                       AND user_id IN (${placeholders})
                     GROUP BY user_id
                 ) latest
                   ON l.user_id = latest.user_id
                  AND l.id = latest.max_id`,
                dbIds
            );

            for (const row of logRows) {
                if (row.user_id != null && row.domain) {
                    domainByUserId.set(Number(row.user_id), row.domain);
                }
            }
        }

        for (const socketId in players) {
            const p = players[socketId];

            // 🌟 念のため、毎回データベースの最新 fame を直接引いてくる（またはメモリの値を使う）
            let currentFame = p.popularity !== undefined ? p.popularity : 0;
            if (p.dbId) {
                const [rows] = await pool.query('SELECT fame FROM users WHERE id = ?', [p.dbId]);
                if (rows && rows.length > 0) {
                    currentFame = rows[0].fame || 0;
                    p.popularity = currentFame; // メモリも最新に更新
                }
            }

            // 🌟 最新ログインドメインを取得（なければメモリ上の p.domain をフォールバック）
            const latestDomain = (p.dbId != null && domainByUserId.get(Number(p.dbId))) || p.domain || "";

            playerList.push({
                id: p.id || p.dbId || socketId,
                dbId: p.dbId,
                name: p.name || 'Player',
                channel: p.channel || 1,
                level: p.level || 1,
                model_id: p.model_id || 1,
                popularity: currentFame, // 🌟 確実に入った人気度を渡す
                guild: p.guild || "無所属",
                inventory: p.inventory || [],
                domain: latestDomain, // 🌟 最新ログインドメインを追加

                // 🌟 【超重要】ここに露店・看板情報を確実に載せてブロードキャストする！
                is_vending: p.is_vending || false,
                mode: p.mode || p.vending_mode || 'monster',
                vending_mode: p.vending_mode || p.mode || 'monster',
                monsterType: p.monsterType || 'Monster5',
                vending_title: p.vending_title || ""
            });
        }
        io.emit('updatePlayerList', playerList);
    } catch (err) {
        console.error("❌ emitPlayerList エラー:", err);
    }
}

// ============================================================
// 📝 ログイン・ログアウトを login_logs に記録する関数
// ============================================================
const recentLoginLogCache = new Map();

async function saveLoginLog(userId, username, eventType, channel = null, domain = null) {
    if (!username || !eventType) return;

    const dedupeKey = `${String(username)}::${String(eventType)}`;
    const nowMs = Date.now();
    const lastMs = recentLoginLogCache.get(dedupeKey) || 0;

    // 3秒（3000ms）以内の同一ユーザー・同一イベントは重複とみなしてスキップ
    if (nowMs - lastMs < 3000) {
        return;
    }
    recentLoginLogCache.set(dedupeKey, nowMs);

    const jstNow = new Date(nowMs + 9 * 60 * 60 * 1000)
        .toISOString()
        .replace('T', ' ')
        .slice(0, 19);

    try {
        await pool.query(
        `INSERT INTO login_logs (user_id, username, event_type, channel, domain, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId || null, username, eventType, channel || null, domain || null, jstNow]
    );
    } catch (err) {
        console.error('❌ [LOGIN_LOG] 記録エラー:', err.message);
    }
}

async function broadcastLoginLogs(limit = 20) {
    try {
        const [rows] = await pool.query(
            `SELECT id, username, event_type, channel, domain, created_at
             FROM login_logs
             ORDER BY id DESC
             LIMIT ?`,
            [Number(limit) || 20]
        );
        io.emit('login_logs_updated', rows.reverse());
    } catch (err) {
        console.error('❌ [LOGIN_LOG] ブロードキャストエラー:', err.message);
    }
}

// 共通の登録処理（Socket.IO / ws どちらからでも呼べるようにする）
async function handleCreatePage(rawPayload) {
  const { page_name, page_reading, is_public } = rawPayload ?? {};

  if (typeof page_name !== "string" || page_name.trim() === "") {
    return { ok: false, message: "page_name は必須です" };
  }

  const cleanName = page_name.trim();
  const cleanReading = typeof page_reading === "string" ? page_reading.trim() : "";
  const publicFlag =
    is_public === 1 || is_public === true || is_public === "1" ? 1 : 0;

  // ※ テーブル名・カラム名・pool 変数は実際のDB構成に合わせて変更してください
  const [result] = await pool.execute(
    "INSERT INTO wiki_pages (page_name, page_reading, is_public) VALUES (?, ?, ?)",
    [cleanName, cleanReading, publicFlag]
  );

  return {
    ok: true,
    id: result.insertId,
    data: {
      page_name: cleanName,
      page_reading: cleanReading,
      is_public: publicFlag,
    },
  };
}

// ============================================================
// :::MAIN_LOOP::: 🔄 ゲームサーバー心臓部・状態更新・デバッグ同期
// ============================================================
setInterval(() => {
    
    // --- 1. ゲーム状態の更新処理 ---
    updateEnemies();   // 👾 敵の状態更新
    updatePlayers();   // 👤 プレイヤーのタイマー管理
    updateItems();     // 💎 落ちているアイテムの物理計算
    
    // 📡 全クライアントへ最新状態を送信
    sendState();

    // --- 2. デバッグ情報の送信処理（旧 setInterval からの統合） ---
    // どの名前でアイテムが管理されていても捕まえられるようにします
	/*
    let count = 0;
    if (typeof items !== 'undefined') {
        count = Object.keys(items).length;
    } else if (typeof allItems !== 'undefined') {
        count = Object.keys(allItems).length;
    } else if (typeof droppedItems !== 'undefined') {
        // server.js内では配列の場合があるため、安全に判定
        count = Array.isArray(droppedItems) ? droppedItems.length : Object.keys(droppedItems).length;
    }

    // プレイヤー情報が存在すれば、デバッグ用チャンネルで送信
    if (typeof players !== 'undefined') {
        io.emit('tsuchida_debug', { 
            players: players,
            itemCount: count // 捕まえたアイテム数を送る
        });
    }
	*/

}, SETTINGS.SYSTEM.TICK_RATE);

//http.listen(PORT, () => console.log('Server is running...'));

// ==========================================
// 📢 【最強のデバッグ関数・改】（安全装置つき）
// ==========================================

// ==========================================
// 🗄️ MySQLへの接続（ここが土田さんの言った部分です！）
// ==========================================
/*
const connection = mysql.createConnection(process.env.MYSQL_URL || {
    host: 'localhost',
    port: 8889,      // 🌟 MAMPのMySQLは通常「8889」を使います
    user: 'root',
    password: 'root',  // 🌟 MAMPの初期パスワードは「root」です
    database: 'my_game'   // 🌟 MAMPのphpMyAdminで「test」というDBを作っておく必要があります
});
*/
// ==========================================
// 🗄️ MySQLへの接続（改良版：自動再接続つき）
// ==========================================

// ==========================================
// ⚙️ 2. サーバーの基本設定
// ==========================================

// ==========================================
// 🚀 3. サーバーの起動
// ==========================================
// ※ この下に socket.io の通信処理（io.on('connection', ...) など）を記述します
// ※ 最後に http.listen(PORT, ...) で待ち受けを開始します

// ==========================================
// 🛠️ 【初心者用】ゲームの設定エリア
// ここを書き換えるだけで、ゲームのバランスが変わります
// ==========================================

// 確認用ログ（不要なら消してください）

// 🌟 【修正】サーバー側で名前を確実に解決する（sword を追加）

// モンスター名とIDを紐付ける名簿
/*
const ENEMY_ID = {
  A_DENDEN: 1,
  M_KINOKO: 2,
  GOLEM: 3
};
*/

// --- 👾 モンスターの配置設定 ---
/*
const ENEMY_PLAN = [
  { plat: 0,    id: 5 }, 
  { plat: 1,    id: 6 }, 
  { plat: 1,    id: 6 }, 
  { plat: 2,    id: 7 }, 
  { plat: null, id: 20 }
];
*/

// ==========================================
// 📞 イベントハンドラ（各アクションの具体的な中身）
// ==========================================

// 既存の setInterval の中（updatePlayersなどの後）に追加

// ==========================================
// 🛠️ 各更新処理の定義（関数化）
// ==========================================

// server.js の末尾など