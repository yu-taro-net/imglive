// server/wikiAndExternal.js
const crypto = require('crypto');

let cachedMergedPhotos = [];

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

async function fetchWikiImagesForDrop(poolArg) {
    const dbPool = poolArg || (typeof db !== 'undefined' ? db : null) || (typeof global !== 'undefined' ? global.pool : null);

    if (!dbPool || typeof dbPool.execute !== 'function') {
        console.error('❌ [PHOTO_DROP_WIKI_PREFETCH_ERROR]: pool が undefined です（spawnDropItems から pool を渡しているか確認してください）');
        return [];
    }

    const startAt = Date.now();
    const callerStack = new Error().stack
        ?.split('\n')
        .slice(1, 5)
        .map(line => line.trim());

    console.log('[IMAGE_DATA_FETCH_START]', {
        time: new Date().toISOString(),
        caller: callerStack,
    });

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

    const [rows] = await dbPool.execute(sql);
    const list = Array.isArray(rows) ? rows : [];

    let dataUrlCount = 0;
    let totalImageDataChars = 0;
    for (const r of list) {
        if (typeof r?.image_data === 'string' && r.image_data.length > 0) {
            dataUrlCount++;
            totalImageDataChars += r.image_data.length;
        }
    }

    console.log('[IMAGE_DATA_FETCH_DONE]', {
        elapsedMs: Date.now() - startAt,
        rowCount: list.length,
        dataUrlCount,
        totalImageDataChars,
        approxKB: Math.round(totalImageDataChars / 1024),
        caller: callerStack?.[0] || 'unknown',
    });

    if (list.length > 0) {
        if (typeof global !== 'undefined') {
            global.cachedWikiImages = list;
        }
    }

    return list;
}

async function fetchMergedPhotos() {
    // 停止中：imgv.jp からの取得は行わない
    cachedMergedPhotos = [];
    return [];
}

function registerWikiAndExternal(socket, ctx) {
    const {
        pool,
        players,
        droppedItems,
        getZukanData,
        createListHandler
    } = ctx;

    socket.on('request_zukan_data', async () => {
        const items = await getZukanData(pool, 'all');
        socket.emit('open_zukan', { items: items });
    });

    // 📖 サーバー側で全ページ・全テーブルのデータを要求する処理（全30テーブル完結版）
    socket.on('request_pages_data', async () => {
        console.log("📡 [DEBUG] ページデータの要求を受信しました");
        try {
            const response = await fetch('https://imgv.jp/get_pages2.php');
            const data = await response.json();

            console.log("📡 [DEBUG] ロリポップから全30テーブルのデータを取得成功しました！", data);

            if (data.status === 'success' && data.tables) {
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

                const summaryTable = data.tables['mysql_page_summary'] || [];
                const summaryLeaderTable = data.tables['mysql_page_summary_leader'] || [];
                const totalPointsTable = data.tables['mysql_page_total_points'] || [];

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

                const mergedPages = pagesTable.map((item) => {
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
                        page_summary: summaryInfo.page_summary,
                        summary_user_id: summaryInfo.user_id,
                        summary_update_num: summaryInfo.update_num,
                        summary_update_date: summaryInfo.update_date,
                        summary_leader_user_id: summaryLeaderMap[pId] || '未設定',
                        total_points: totalPointsMap[pId] !== undefined ? totalPointsMap[pId] : 0
                    };
                });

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
                const typeTable = data.tables['mysql_column_type'] || [];
                const versionTable = data.tables['mysql_column_version'] || [];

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

                const typeMap = {};
                typeTable.forEach(row => { if (row.column_id) typeMap[row.column_id] = row.column_type; });

                const versionMap = {};
                versionTable.forEach(row => { if (row.column_id) versionMap[row.column_id] = row.version; });

                const mergedColumns = columnTable.map((item) => {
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

    socket.on('request_series_data', async () => {
        console.log("📡 [DEBUG] シリーズデータの要求を受信しました");
        try {
            const response = await fetch('https://imgv.jp/get_series.php');
            const data = await response.json();

            console.log("📡 [DEBUG] ロリポップからシリーズの全テーブルデータを取得成功しました！", data);
            socket.emit('receive_series_data', data);
        } catch (err) {
            console.error("❌ シリーズデータの取得エラー:", err);
            socket.emit('receive_series_data', { status: 'error', tables: {} });
        }
    });

    socket.on('request_circle_data', async () => {
        console.log("📡 [DEBUG] サークルデータの要求を受信しました");
        try {
            const response = await fetch('https://imgv.jp/get_circle.php');
            const data = await response.json();

            console.log("📡 [DEBUG] ロリポップからサークルの全テーブルデータを取得成功しました！", data);
            socket.emit('receive_circle_data', data);
        } catch (err) {
            console.error("❌ サークルデータの取得エラー:", err);
            socket.emit('receive_circle_data', { status: 'error', tables: {} });
        }
    });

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

    // 📖 クライアントからの写真データ要求を受けて、wiki_images から取得して返す
    socket.on('request_photo_data', async () => {
        console.log("📡 [DEBUG] クライアントから写真データの要求を受信しました");
        try {
            const existingCache = (typeof global !== 'undefined' && Array.isArray(global.cachedWikiImages) && global.cachedWikiImages.length > 0)
                ? global.cachedWikiImages
                : null;

            const rawRows = existingCache || await fetchWikiImagesForDrop(pool);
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
            const response = await fetch('https://imgv.jp/get_users.php');
            const data = await response.json();

            if (data.status === 'success' && data.tables) {
                const userNameTable = data.tables['mysql_user_name'] || [];

                const ageTable = data.tables['mysql_user_age'] || [];
                const basePageTable = data.tables['mysql_user_base_page'] || [];
                const birthdayTable = data.tables['mysql_user_birthday'] || [];
                const blogUrlTable = data.tables['mysql_user_blog_url'] || [];
                const communityTable = data.tables['mysql_user_community'] || [];
                const conditionTable = data.tables['mysql_user_condition'] || [];
                const coverPhotoTable = data.tables['mysql_user_cover_photo'] || [];
                const degreeTable = data.tables['mysql_user_degree'] || [];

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

                const myKeywordTable = data.tables['mysql_user_my_keyword'] || [];
                const userNoTable = data.tables['mysql_user_no'] || [];
                const occupationTable = data.tables['mysql_user_occupation'] || [];
                const ownGameTable = data.tables['mysql_user_own_game'] || [];
                const petsTable = data.tables['mysql_user_pets'] || [];
                const planTable = data.tables['mysql_user_plan'] || [];
                const popularityTable = data.tables['mysql_user_popularity'] || [];
                const rankTable = data.tables['mysql_user_rank'] || [];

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

                const ageMap = {}; ageTable.forEach(row => { const k = row.user_id || row.id; if (k) ageMap[k] = { age: row.age !== undefined ? row.age : 0, status: row.status || 'public' }; });
                const basePageMap = {}; basePageTable.forEach(row => { const k = row.user_id || row.id; if (k) basePageMap[k] = { base_page_id: row.base_page_id || 'なし', status: row.status || 'public' }; });
                const birthdayMap = {}; birthdayTable.forEach(row => { const k = row.user_id || row.id; if (k) birthdayMap[k] = { birthday: row.birthday || '未設定', status: row.status || 'public' }; });
                const blogUrlMap = {}; blogUrlTable.forEach(row => { const k = row.user_id || row.id; if (k) blogUrlMap[k] = { url_id: row.url_id || null, status: row.status || 'public' }; });
                const communityMap = {}; communityTable.forEach(row => { const k = row.user_id || row.id; if (k) communityMap[k] = { community_id: row.community_id || 'なし', status: row.status || 'public' }; });
                const conditionMap = {}; conditionTable.forEach(row => { const k = row.user_id || row.id; if (k) conditionMap[k] = row.condition_percentage !== undefined ? row.condition_percentage : 100; });
                const coverPhotoMap = {}; coverPhotoTable.forEach(row => { const k = row.user_id || row.id; if (k) coverPhotoMap[k] = { photo_id: row.photo_id || null, status: row.status || 'public' }; });
                const degreeMap = {}; degreeTable.forEach(row => { const k = row.user_id || row.id; if (k) degreeMap[k] = { degree_id: row.degree_id || null, status: row.status || 'public' }; });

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

                const myKeywordMap = {}; myKeywordTable.forEach(row => { const k = row.user_id || row.id; if (k) myKeywordMap[k] = row.my_keyword || '未設定'; });
                const userNoMap = {}; userNoTable.forEach(row => { const k = row.user_id || row.id; if (k) userNoMap[k] = row.user_no || 0; });
                const occupationMap = {}; occupationTable.forEach(row => { const k = row.user_id || row.id; if (k) occupationMap[k] = row.occupation || '未設定'; });
                const ownGameMap = {}; ownGameTable.forEach(row => { const k = row.user_id || row.id; if (k) ownGameMap[k] = row.own_game_id || 'なし'; });
                const petsMap = {}; petsTable.forEach(row => { const k = row.user_id || row.id; if (k) petsMap[k] = row.pets_id || 'なし'; });
                const planMap = {}; planTable.forEach(row => { const k = row.user_id || row.id; if (k) planMap[k] = row.user_plan || 'regular'; });
                const popularityMap = {}; popularityTable.forEach(row => { const k = row.user_id || row.id; if (k) popularityMap[k] = row.user_popularity !== undefined ? row.user_popularity : 0; });
                const rankMap = {}; rankTable.forEach(row => { const k = row.user_id || row.id; if (k) rankMap[k] = row.user_rank || 'sky'; });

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

    socket.on('sync_photo_drop_src', (payload) => {
        if (!payload || !payload.itemId || !payload.photo_src) return;
        const player = players?.[socket.id];
        const chId = (player && player.channel) ? player.channel : 1;
        const list = droppedItems?.[chId];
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

            let insertedId = null;
            let generatedPageId = null;

            for (let attempt = 0; attempt < 3; attempt++) {
                generatedPageId = crypto.randomBytes(12).toString("hex");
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

            let insertedId = null;
            let generatedColumnId = null;

            for (let attempt = 0; attempt < 3; attempt++) {
                generatedColumnId = `col_${crypto.randomBytes(10).toString("hex")}`;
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
                generatedSeriesId = `ser_${crypto.randomBytes(10).toString("hex")}`;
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

            const authorId =
                socket.user?.id || socket.user?.user_id || socket.data?.userId || null;

            let insertedId = null;
            let generatedImageId = null;

            for (let attempt = 0; attempt < 3; attempt++) {
                generatedImageId = `img_${crypto.randomBytes(10).toString("hex")}`;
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

    if (typeof createListHandler === 'function') {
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
		
		    socket.on("list_users", async (payload, callback) => {
        try {
            const keyword =
                typeof payload?.keyword === "string" ? payload.keyword.trim() : "";

            // オンライン中プレイヤーの socketId / userId を収集
            const onlineUserIds = new Set();
            const onlineUsernames = new Set();
            if (players && typeof players === "object") {
                Object.values(players).forEach((p) => {
                    if (!p || typeof p !== "object") return;
                    if (p.userId !== undefined && p.userId !== null) onlineUserIds.add(String(p.userId));
                    if (p.user_id !== undefined && p.user_id !== null) onlineUserIds.add(String(p.user_id));
                    if (p.id !== undefined && p.id !== null) onlineUserIds.add(String(p.id));
                    if (typeof p.username === "string" && p.username) onlineUsernames.add(p.username);
                    if (typeof p.name === "string" && p.name) onlineUsernames.add(p.name);
                });
            }

            let rows = [];
            try {
                const sql = `
                    SELECT *
                    FROM users
                    ORDER BY id DESC
                    LIMIT 200
                `;
                const [dbRows] = await pool.query(sql);
                rows = Array.isArray(dbRows) ? dbRows : [];
            } catch (dbErr) {
                console.warn("[SERVER] list_users DB query fallback:", dbErr?.message || dbErr);
                rows = [];
            }

            let users = rows.map((row, idx) => {
                const rawId = row.user_id ?? row.id ?? (idx + 1);
                const idStr = String(rawId);
                const uname = row.username || row.user_name || row.name || "";
                const isOnlineFlag =
                    Number(row.is_online) === 1 ||
                    row.online === true ||
                    onlineUserIds.has(idStr) ||
                    (uname && onlineUsernames.has(uname));

                return {
                    ...row,
                    id: row.id ?? idx + 1,
                    user_id: rawId,
                    username: uname || "（名称未設定）",
                    is_online: isOnlineFlag ? 1 : 0,
                    last_login: row.last_login ?? row.last_access_time ?? row.updated_at ?? row.created_at ?? null,
                    fame: row.fame ?? row.pt ?? row.user_popularity ?? 0,
                };
            });

            // DBが空、またはテーブル未作成の場合のフォールバック（接続中プレイヤー一覧）
            if (users.length === 0 && players && typeof players === "object") {
                const seen = new Set();
                users = Object.entries(players)
                    .map(([sockId, p], idx) => {
                        if (!p || typeof p !== "object") return null;
                        const uid = p.userId ?? p.user_id ?? p.id ?? sockId;
                        const key = String(uid);
                        if (seen.has(key)) return null;
                        seen.add(key);
                        return {
                            id: idx + 1,
                            user_id: uid,
                            username: p.username || p.name || `プレイヤー_${idx + 1}`,
                            is_online: 1,
                            rank: p.rank || "オンライン",
                            last_login: new Date().toISOString(),
                            fame: p.fame ?? p.pt ?? 0,
                        };
                    })
                    .filter(Boolean);
            }

            if (keyword) {
                const q = keyword.toLowerCase();
                users = users.filter((u) => {
                    const hay = [
                        u.id,
                        u.user_id,
                        u.username,
                        u.name,
                        u.game_linked_wiki_id,
                        u.game_linked_wiki_name,
                        u.rank,
                        Number(u.is_online) === 1 ? "オンライン" : "オフライン",
                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();
                    return hay.includes(q);
                });
            }

            const response = { ok: true, users };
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
	
	// ============================================================
// 🔎 Socket版 Wiki 同時検索（wiki_pages / wiki_columns / wiki_series / wiki_apps）
// ============================================================
socket.on('wiki:search', async (payload = {}, ack) => {
    const reply = (data) => {
        if (typeof ack === 'function') {
            ack(data);
        } else {
            socket.emit('wiki:search:result', data);
        }
    };

    try {
        const rawQ = String(payload.q || '').trim();
        const scope = String(payload.scope || 'all').trim();
        const reqId = payload.reqId ?? null;

        const searchPages = scope === 'all' || scope === 'title' || scope === 'reading' || scope === 'page';
        const searchColumns = scope === 'all' || scope === 'title' || scope === 'reading' || scope === 'column';
        const searchSeries = scope === 'all' || scope === 'title' || scope === 'reading' || scope === 'series';
        const searchApps = scope === 'all' || scope === 'title' || scope === 'app';

        const errors = [];

        async function runSafeQuery(label, sql, params, mapFn) {
            try {
                const [rows] = await pool.query(sql, params);
                return Array.isArray(rows) ? rows.map(mapFn) : [];
            } catch (err) {
                console.error(`[wiki:search][${label}] SQLエラー:`, err.code || '', err.sqlMessage || err.message || err);
                errors.push({
                    target: label,
                    code: err.code || 'QUERY_ERROR',
                    message: err.sqlMessage || err.message || 'Query failed'
                });
                return [];
            }
        }

        // 1. wiki_pages
        const pageTask = (() => {
            if (!searchPages) return Promise.resolve([]);
            const where = ['is_public = 1'];
            const params = [];
            if (rawQ) {
                const likeVal = `%${rawQ}%`;
                if (scope === 'title') {
                    where.push('(title LIKE ? OR reading LIKE ?)');
                    params.push(likeVal, likeVal);
                } else if (scope === 'reading') {
                    where.push('reading LIKE ?');
                    params.push(likeVal);
                } else {
                    where.push('(title LIKE ? OR reading LIKE ? OR subtitle LIKE ? OR logo_text LIKE ? OR label_text LIKE ? OR page_id LIKE ?)');
                    params.push(likeVal, likeVal, likeVal, likeVal, likeVal, likeVal);
                }
            }
            const sql = `
                SELECT id, page_id, title, reading, subtitle, logo_text, label_text, rank_code, total_pt, favorite_count, created_at, updated_at
                FROM wiki_pages
                WHERE ${where.join(' AND ')}
                ORDER BY id ASC
                LIMIT 30
            `;
            return runSafeQuery('wiki_pages', sql, params, (r) => ({ ...r, resultType: 'page' }));
        })();

        // 2. wiki_columns
        const columnTask = (() => {
            if (!searchColumns) return Promise.resolve([]);
            const where = ['is_public = 1'];
            const params = [];
            if (rawQ) {
                const likeVal = `%${rawQ}%`;
                if (scope === 'title') {
                    where.push('(title LIKE ? OR reading LIKE ?)');
                    params.push(likeVal, likeVal);
                } else if (scope === 'reading') {
                    where.push('reading LIKE ?');
                    params.push(likeVal);
                } else {
                    where.push('(title LIKE ? OR reading LIKE ? OR category LIKE ? OR body LIKE ? OR column_id LIKE ?)');
                    params.push(likeVal, likeVal, likeVal, likeVal, likeVal);
                }
            }
            const sql = `
                SELECT id, column_id, title, reading, category, body, author_id, total_pt, created_at, updated_at
                FROM wiki_columns
                WHERE ${where.join(' AND ')}
                ORDER BY id ASC
                LIMIT 30
            `;
            return runSafeQuery('wiki_columns', sql, params, (r) => ({ ...r, resultType: 'column' }));
        })();

        // 3. wiki_series
        const seriesTask = (() => {
            if (!searchSeries) return Promise.resolve([]);
            const where = ['is_public = 1'];
            const params = [];
            if (rawQ) {
                const likeVal = `%${rawQ}%`;
                if (scope === 'title') {
                    where.push('(title LIKE ? OR reading LIKE ?)');
                    params.push(likeVal, likeVal);
                } else if (scope === 'reading') {
                    where.push('reading LIKE ?');
                    params.push(likeVal);
                } else {
                    where.push('(title LIKE ? OR reading LIKE ? OR category LIKE ? OR description LIKE ? OR series_id LIKE ?)');
                    params.push(likeVal, likeVal, likeVal, likeVal, likeVal);
                }
            }
            const sql = `
                SELECT id, series_id, title, reading, category, description, author_id, total_pt, created_at, updated_at
                FROM wiki_series
                WHERE ${where.join(' AND ')}
                ORDER BY id ASC
                LIMIT 30
            `;
            return runSafeQuery('wiki_series', sql, params, (r) => ({ ...r, resultType: 'series' }));
        })();

        // 4. wiki_apps
        const appTask = (() => {
            if (!searchApps) return Promise.resolve([]);
            const where = ['is_public = 1'];
            const params = [];
            if (rawQ) {
                const likeVal = `%${rawQ}%`;
                if (scope === 'title') {
                    where.push('title LIKE ?');
                    params.push(likeVal);
                } else {
                    where.push('(title LIKE ? OR category LIKE ? OR summary LIKE ? OR app_id LIKE ?)');
                    params.push(likeVal, likeVal, likeVal, likeVal);
                }
            }
            const sql = `
                SELECT id, app_id, title, category, summary, app_url, author_id, created_at, updated_at
                FROM wiki_apps
                WHERE ${where.join(' AND ')}
                ORDER BY id ASC
                LIMIT 30
            `;
            return runSafeQuery('wiki_apps', sql, params, (r) => ({ ...r, resultType: 'app' }));
        })();

        const [pages, columns, series, apps] = await Promise.all([pageTask, columnTask, seriesTask, appTask]);
        const combined = [...pages, ...columns, ...series, ...apps];

        reply({
            ok: true,
            reqId,
            query: rawQ,
            scope,
            count: combined.length,
            pageCount: pages.length,
            columnCount: columns.length,
            seriesCount: series.length,
            appCount: apps.length,
            pages,
            columns,
            series,
            apps,
            results: combined,
            partialErrors: errors
        });
    } catch (err) {
        console.error('[wiki:search] 予期せぬエラー:', err);
        reply({
            ok: false,
            reqId: payload?.reqId ?? null,
            error: 'Wiki socket search failed'
        });
    }
});

// ============================================================
// 🖼️ Socket版 wiki_images ランダム1件取得
// ============================================================
socket.on('wiki:random-image', async (payload = {}, ack) => {
    const reqId = payload && payload.reqId != null ? payload.reqId : null;
    const reply = (data) => {
        if (typeof ack === 'function') {
            ack(data);
        } else {
            socket.emit('wiki:random-image:result', data);
        }
    };

    try {
        const [rows] = await pool.query(
            `SELECT id, image_data
             FROM wiki_images
             WHERE image_data IS NOT NULL AND image_data != ''
             ORDER BY RAND()
             LIMIT 1`
        );

        if (!rows || rows.length === 0) {
            return reply({
                ok: false,
                reqId,
                code: 404,
                error: 'No wiki image found'
            });
        }

        reply({
            ok: true,
            reqId,
            id: rows[0].id,
            image_data: rows[0].image_data
        });
    } catch (err) {
        console.error('[wiki:random-image] 取得エラー:', err);
        reply({
            ok: false,
            reqId,
            code: 500,
            error: 'Failed to fetch random wiki image'
        });
    }
});


    }
}

module.exports = {
    registerWikiAndExternal,
    fetchWikiImagesForDrop,
    formatWikiPhotoForClient,
    resolveWikiPhotoSrc,
    fetchMergedPhotos
};
