// src/wiki-create.js（ページ作成・編集・ページ一覧(新)・コラム作成・コラム一覧(新)・シリーズ作成・シリーズ一覧(新)・新規画像作成・切り抜き画像一覧・ユーザ一覧(新) 統合版）
(() => {
  const MODAL_IDS = [
    "wikiCreatePageWrap",
    "wikiEditPageWrap",
    "wikiPageListNewWrap",
    "wikiCreateColumnWrap",
    "wikiColumnListNewWrap",
    "wikiCreateSeriesWrap",
    "wikiSeriesListNewWrap",
    "wikiCreateImageWrap",
    "wikiImageListNewWrap",
    "wikiEditProfileWrap",
    "wikiUserListWrap",
  ];

  const getSocket = () => window.socket || window.ws || null;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatShortId(id) {
    const s = String(id ?? "");
    if (!s) return "—";
    return s.length > 8 ? `${s.slice(0, 8)}…` : s;
  }

  function formatDateJa(val) {
    if (!val) return "—";
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // =========================================================
  // 共通：中央配置 ＆ ヘッダー（.np-head）ドラッグ移動
  // =========================================================
  function centerModal(wrap) {
    if (!wrap) return;
    wrap.classList.remove("is-dragging");
    wrap.style.left = "50%";
    wrap.style.top = "50%";
    wrap.style.transform = "translate(-50%, -50%)";
  }

  window.centerWikiModal = function (wrapId) {
    centerModal(document.getElementById(wrapId));
  };

  let draggingWrap = null;
  let offsetX = 0;
  let offsetY = 0;

  document.addEventListener("pointerdown", (e) => {
    const head = e.target.closest?.(".np-head");
    if (!head) return;
    if (e.target.closest?.("button, input, select, textarea, a")) return;

    const wrap = head.closest?.(MODAL_IDS.map((id) => `#${id}`).join(", "));
    if (!wrap || !wrap.classList.contains("is-open")) return;

    const rect = wrap.getBoundingClientRect();
    draggingWrap = wrap;
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    wrap.classList.add("is-dragging");
    wrap.style.left = `${rect.left}px`;
    wrap.style.top = `${rect.top}px`;
    wrap.style.transform = "none";

    head.setPointerCapture?.(e.pointerId);
  });

  document.addEventListener("pointermove", (e) => {
    if (!draggingWrap) return;
    const rect = draggingWrap.getBoundingClientRect();
    const maxX = Math.max(0, window.innerWidth - rect.width);
    const maxY = Math.max(0, window.innerHeight - rect.height);

    draggingWrap.style.left = `${Math.min(Math.max(0, e.clientX - offsetX), maxX)}px`;
    draggingWrap.style.top = `${Math.min(Math.max(0, e.clientY - offsetY), maxY)}px`;
  });

  function stopDrag() {
    if (!draggingWrap) return;
    draggingWrap.classList.remove("is-dragging");
    draggingWrap = null;
  }

  document.addEventListener("pointerup", stopDrag);
  document.addEventListener("pointercancel", stopDrag);

  MODAL_IDS.forEach((id) => centerModal(document.getElementById(id)));

  // =========================================================
  // 1. 新規ページ作成ウィンドウ
  // =========================================================
  const getCreateWrap = () => document.getElementById("wikiCreatePageWrap");
  const getCreateForm = () => document.getElementById("wikiCreatePageForm");

  function showCreatedPageMeta(pageNo, pageId) {
    const box = document.getElementById("wikiCreatedMetaBox");
    const noEl = document.getElementById("createdPageNo");
    const idEl = document.getElementById("createdPageId");
    if (!box || !noEl || !idEl) return;

    noEl.textContent = pageNo ?? "—";
    idEl.textContent = pageId ?? "—";
    box.style.display = "block";
  }

  window.toggleNewPageForm = function (forceState) {
    const wrap = getCreateWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) centerModal(wrap);
  };

  document.addEventListener("submit", (e) => {
    const form = getCreateForm();
    if (!form || e.target !== form) return;
    e.preventDefault();

    const pageName = (document.getElementById("pageName")?.value || "").trim();
    const pageReading = (document.getElementById("pageReading")?.value || "").trim();
    const isPublic = Number(document.getElementById("pagePublic")?.value ?? 1);

    if (!pageName) return;

    const payload = {
      page_name: pageName,
      page_reading: pageReading,
      is_public: isPublic,
    };

    const socket = getSocket();
    if (socket && typeof socket.emit === "function") {
      socket.emit("create_page", payload, (res) => {
        if (res?.ok) {
          showCreatedPageMeta(res.id, res.page_id);
          if (res.data) window.currentWikiPage = res.data;
        }
      });
    } else if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "create_page", payload }));
    }
  });

  // =========================================================
  // 2. ページ編集ウィンドウ
  // =========================================================
  const getEditWrap = () => document.getElementById("wikiEditPageWrap");
  const getEditForm = () => document.getElementById("wikiEditPageForm");

  window.openWikiEditForm = function (page = {}) {
    const wrap = getEditWrap();
    if (!wrap) return;

    window.currentWikiPage = page;

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    setVal("editPageId", page.page_id || "");
    setVal("editTitle", page.title || page.page_name || "");
    setVal("editReading", page.reading || page.page_reading || "");
    setVal("editSubtitle", page.subtitle || "");
    setVal("editSubAuthorId", page.sub_author_id || "");
    setVal("editIsPublic", String(page.is_public ?? 1));
    setVal("editStatus", page.status || "published");
    setVal("editRankCode", page.rank_code || "");
    setVal("editLogoText", page.logo_text || "");
    setVal("editLabelText", page.label_text || "");
    setVal("editPhotoId", page.photo_id || "");
    setVal("editFrameNo", String(page.frame_no ?? 0));
    setVal("editFrameColor", page.frame_color || "");
    setVal("editInsertCol1", page.insert_col1 || "");
    setVal("editInsertCol2", page.insert_col2 || "");
    setVal("editSummaryText", page.summary_text || "");

    wrap.classList.add("is-open");
    centerModal(wrap);
  };

  window.toggleWikiEditForm = function (forceState) {
    const wrap = getEditWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) centerModal(wrap);
  };

  window.handleOpenPageEdit = function () {
    const currentPage = window.currentWikiPage || {
      page_id: "",
      title: "",
      reading: "",
      is_public: 1,
      status: "published",
    };
    window.openWikiEditForm(currentPage);
  };

  document.addEventListener("submit", (e) => {
    const form = getEditForm();
    if (!form || e.target !== form) return;
    e.preventDefault();

    const getVal = (id) => (document.getElementById(id)?.value || "").trim();

    const payload = {
      page_id: getVal("editPageId"),
      title: getVal("editTitle"),
      reading: getVal("editReading") || null,
      subtitle: getVal("editSubtitle") || null,
      sub_author_id: getVal("editSubAuthorId") || null,
      is_public: Number(document.getElementById("editIsPublic")?.value ?? 1),
      status: document.getElementById("editStatus")?.value || "published",
      rank_code: getVal("editRankCode") || null,
      logo_text: getVal("editLogoText") || null,
      label_text: getVal("editLabelText") || null,
      photo_id: getVal("editPhotoId") || null,
      frame_no: Number(document.getElementById("editFrameNo")?.value || 0),
      frame_color: getVal("editFrameColor") || null,
      insert_col1: getVal("editInsertCol1") || null,
      insert_col2: getVal("editInsertCol2") || null,
      summary_text: getVal("editSummaryText"),
    };

    if (!payload.page_id || !payload.title) return;

    const socket = getSocket();
    if (socket && typeof socket.emit === "function") {
      socket.emit("update_page", payload, (res) => {
        if (res?.ok) {
          window.toggleWikiEditForm(false);
          if (getListWrap()?.classList.contains("is-open")) {
            window.requestWikiPageListNew();
          }
        }
      });
    }
  });

  // =========================================================
  // 3. ページ一覧(新) ウィンドウ（ID省略＋ホバー表示＋クリックコピー）
  // =========================================================
  const getListWrap = () => document.getElementById("wikiPageListNewWrap");
  const getListBody = () => document.getElementById("wikiPageListNewBody");
  const getListSearch = () => document.getElementById("wikiPageSearchNewInput");

  let newPagesCache = [];

  function renderNewPageRows(pages) {
    const tbody = getListBody();
    if (!tbody) return;

    if (!Array.isArray(pages) || pages.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">該当するページがありません</td></tr>`;
      return;
    }

    tbody.innerHTML = pages
      .map((page) => {
        const no = escapeHtml(page.id ?? "—");
        const title = escapeHtml(page.title ?? "（無題）");
        const rawPageId = String(page.page_id ?? "");
        const pageId = escapeHtml(rawPageId);
        const shortId = escapeHtml(formatShortId(rawPageId));
        const reading = page.reading ? ` / ${escapeHtml(page.reading)}` : "";
        const subtitle = page.subtitle
          ? `<span class="wl-sub">副題: ${escapeHtml(page.subtitle)}</span>`
          : "";

        const pubLabel = Number(page.is_public) === 1 ? "公開" : "非公開";
        const statusLabel = escapeHtml(page.status || "published");
        const rankLabel = page.rank_code ? ` / ${escapeHtml(page.rank_code)}` : "";

        const totalPt = escapeHtml(page.total_pt ?? 0);
        const commentPt = escapeHtml(page.comment_pt ?? 0);
        const favCount = escapeHtml(page.favorite_count ?? 0);
        const donation = escapeHtml(page.donation_yen ?? 0);

        const updatedStr = escapeHtml(formatDateJa(page.updated_at || page.created_at));

        return `
          <tr data-page-id="${pageId}">
            <td>${no}</td>
            <td>
              <strong>${title}</strong>
              <span class="wl-sub">
                ID: <code class="wl-id-badge" title="${pageId}" data-copy-id="${pageId}">${shortId}</code>${reading}
              </span>
              ${subtitle}
            </td>
            <td>
              <div>${escapeHtml(pubLabel)}（${statusLabel}${rankLabel}）</div>
              <span class="wl-sub">作成者: ${escapeHtml(page.author_id || "—")}</span>
            </td>
            <td>
              <div>Pt: ${totalPt} <span class="wl-sub">(コメ: ${commentPt})</span></div>
              <span class="wl-sub">❤️ ${favCount} / 💰 ${donation}円</span>
            </td>
            <td>${updatedStr}</td>
            <td>
              <button type="button" class="wl-btn" data-new-list-edit-id="${pageId}">編集</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function filterAndRenderNew() {
    const q = (getListSearch()?.value || "").trim().toLowerCase();
    if (!q) {
      renderNewPageRows(newPagesCache);
      return;
    }

    const filtered = newPagesCache.filter((p) => {
      const hay = [
        p.id,
        p.page_id,
        p.title,
        p.reading,
        p.subtitle,
        p.status,
        p.rank_code,
        p.author_id,
        p.sub_author_id,
        p.logo_text,
        p.label_text,
        p.photo_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    renderNewPageRows(filtered);
  }

  window.requestWikiPageListNew = function () {
    const tbody = getListBody();
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">読み込み中...</td></tr>`;
    }

    const socket = getSocket();
    if (socket && typeof socket.emit === "function") {
      socket.emit("list_pages", {}, (res) => {
        if (res?.ok && Array.isArray(res.pages)) {
          newPagesCache = res.pages;
          filterAndRenderNew();
        } else if (tbody) {
          tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">一覧の取得に失敗しました</td></tr>`;
        }
      });
    }
  };

  window.toggleNewPageListWindow = function (forceState) {
    const wrap = getListWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) {
      centerModal(wrap);
      window.requestWikiPageListNew();
    }
  };

  // =========================================================
  // 4. 新規コラム作成ウィンドウ
  // =========================================================
  const getColumnWrap = () => document.getElementById("wikiCreateColumnWrap");
  const getColumnForm = () => document.getElementById("wikiCreateColumnForm");

  function showCreatedColumnMeta(colNo, colId) {
    const box = document.getElementById("wikiCreatedColumnMetaBox");
    const noEl = document.getElementById("createdColumnNo");
    const idEl = document.getElementById("createdColumnId");
    if (!box || !noEl || !idEl) return;

    noEl.textContent = colNo ?? "—";
    idEl.textContent = colId ?? "—";
    box.style.display = "block";
  }

  window.toggleNewColumnForm = function (forceState) {
    const wrap = getColumnWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) centerModal(wrap);
  };

  document.addEventListener("submit", (e) => {
    const form = getColumnForm();
    if (!form || e.target !== form) return;
    e.preventDefault();

    const title = (document.getElementById("columnTitle")?.value || "").trim();
    const reading = (document.getElementById("columnReading")?.value || "").trim();
    const category = (document.getElementById("columnCategory")?.value || "").trim();
    const isPublic = Number(document.getElementById("columnPublic")?.value ?? 1);
    const body = (document.getElementById("columnBody")?.value || "").trim();

    if (!title) return;

    const payload = {
      title,
      reading: reading || null,
      category: category || null,
      is_public: isPublic,
      body,
    };

    const socket = getSocket();
    if (socket && typeof socket.emit === "function") {
      socket.emit("create_column", payload, (res) => {
        if (res?.ok) {
          showCreatedColumnMeta(res.id, res.column_id);
          if (res.data) window.currentWikiColumn = res.data;
          if (getColumnListWrap()?.classList.contains("is-open")) {
            window.requestWikiColumnListNew();
          }
        }
      });
    } else if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "create_column", payload }));
    }
  });

  // =========================================================
  // 5. コラム一覧(新) ウィンドウ（ID省略＋ホバー表示＋クリックコピー）
  // =========================================================
  const getColumnListWrap = () => document.getElementById("wikiColumnListNewWrap");
  const getColumnListBody = () => document.getElementById("wikiColumnListNewBody");
  const getColumnListSearch = () => document.getElementById("wikiColumnSearchNewInput");

  let newColumnsCache = [];

  function renderNewColumnRows(columns) {
    const tbody = getColumnListBody();
    if (!tbody) return;

    if (!Array.isArray(columns) || columns.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">該当するコラムがありません</td></tr>`;
      return;
    }

    tbody.innerHTML = columns
      .map((col) => {
        const no = escapeHtml(col.id ?? "—");
        const title = escapeHtml(col.title ?? "（無題）");
        const rawColId = String(col.column_id ?? "");
        const colId = escapeHtml(rawColId);
        const shortId = escapeHtml(formatShortId(rawColId));
        const reading = col.reading ? ` / ${escapeHtml(col.reading)}` : "";

        const category = escapeHtml(col.category || "—");
        const pubLabel = Number(col.is_public) === 1 ? "公開" : "非公開";
        const statusLabel = col.status ? `（${escapeHtml(col.status)}）` : "";
        const pt = escapeHtml(col.total_pt ?? 0);
        const updatedStr = escapeHtml(formatDateJa(col.updated_at || col.created_at));

        return `
          <tr data-column-id="${colId}">
            <td>${no}</td>
            <td>
              <strong>${title}</strong>
              <span class="wl-sub">
                ID: <code class="wl-id-badge" title="${colId}" data-copy-id="${colId}">${shortId}</code>${reading}
              </span>
            </td>
            <td>
              <div>${category}</div>
              <span class="wl-sub">${escapeHtml(pubLabel)}${statusLabel}</span>
            </td>
            <td>${pt} pt</td>
            <td>${updatedStr}</td>
            <td>
              <button type="button" class="wl-btn" data-new-col-detail-id="${colId}">詳細</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function filterAndRenderNewColumns() {
    const q = (getColumnListSearch()?.value || "").trim().toLowerCase();
    if (!q) {
      renderNewColumnRows(newColumnsCache);
      return;
    }

    const filtered = newColumnsCache.filter((c) => {
      const hay = [
        c.id,
        c.column_id,
        c.title,
        c.reading,
        c.category,
        c.status,
        c.author_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    renderNewColumnRows(filtered);
  }

  window.requestWikiColumnListNew = function () {
    const tbody = getColumnListBody();
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">読み込み中...</td></tr>`;
    }

    const socket = getSocket();
    if (!socket || typeof socket.emit !== "function") {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">Socket未接続です</td></tr>`;
      }
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">応答がありません（サーバー側の list_columns 実装を確認してください）</td></tr>`;
      }
    }, 5000);

    socket.emit("list_columns", {}, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (res?.ok && Array.isArray(res.columns)) {
        newColumnsCache = res.columns;
        filterAndRenderNewColumns();
      } else if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">${escapeHtml(res?.message || "一覧の取得に失敗しました")}</td></tr>`;
      }
    });
  };

  window.toggleNewColumnListWindow = function (forceState) {
    const wrap = getColumnListWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) {
      centerModal(wrap);
      window.requestWikiColumnListNew();
    }
  };

  // =========================================================
  // 6. 新規シリーズ作成ウィンドウ
  // =========================================================
  const getSeriesWrap = () => document.getElementById("wikiCreateSeriesWrap");
  const getSeriesForm = () => document.getElementById("wikiCreateSeriesForm");

  function showCreatedSeriesMeta(seriesNo, seriesId) {
    const box = document.getElementById("wikiCreatedSeriesMetaBox");
    const noEl = document.getElementById("createdSeriesNo");
    const idEl = document.getElementById("createdSeriesId");
    if (!box || !noEl || !idEl) return;

    noEl.textContent = seriesNo ?? "—";
    idEl.textContent = seriesId ?? "—";
    box.style.display = "block";
  }

  window.toggleNewSeriesForm = function (forceState) {
    const wrap = getSeriesWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) centerModal(wrap);
  };

  document.addEventListener("submit", (e) => {
    const form = getSeriesForm();
    if (!form || e.target !== form) return;
    e.preventDefault();

    const title = (document.getElementById("seriesTitle")?.value || "").trim();
    const reading = (document.getElementById("seriesReading")?.value || "").trim();
    const category = (document.getElementById("seriesCategory")?.value || "").trim();
    const isPublic = Number(document.getElementById("seriesPublic")?.value ?? 1);
    const description = (document.getElementById("seriesDescription")?.value || "").trim();

    console.log("[SERIES] 送信入力値:", { title, reading, category, isPublic, description });

    if (!title) {
      console.warn("[SERIES] title が空のため送信中止");
      return;
    }

    const payload = {
      title,
      reading: reading || null,
      category: category || null,
      is_public: isPublic,
      description,
    };

    const socket = getSocket();
    console.log("[SERIES] socket:", !!socket, "connected:", socket?.connected, "readyState:", socket?.readyState);

    if (socket && typeof socket.emit === "function") {
      socket.emit("create_series", payload, (res) => {
        console.log("[SERIES] サーバー応答:", res);
        if (res?.ok) {
          showCreatedSeriesMeta(res.id, res.series_id);
          if (res.data) window.currentWikiSeries = res.data;
          if (getSeriesListWrap()?.classList.contains("is-open")) {
            window.requestWikiSeriesListNew();
          }
        } else {
          console.error("[SERIES] 登録失敗:", res?.message);
        }
      });
    } else if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "create_series", payload }));
    } else {
      console.error("[SERIES] 送信可能なソケットがありません");
    }
  });

  // =========================================================
  // 7. シリーズ一覧(新) ウィンドウ（ID省略＋ホバー表示＋クリックコピー）
  // =========================================================
  const getSeriesListWrap = () => document.getElementById("wikiSeriesListNewWrap");
  const getSeriesListBody = () => document.getElementById("wikiSeriesListNewBody");
  const getSeriesListSearch = () => document.getElementById("wikiSeriesSearchNewInput");

  let newSeriesCache = [];

  function renderNewSeriesRows(seriesList) {
    const tbody = getSeriesListBody();
    if (!tbody) return;

    if (!Array.isArray(seriesList) || seriesList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">該当するシリーズがありません</td></tr>`;
      return;
    }

    tbody.innerHTML = seriesList
      .map((ser) => {
        const no = escapeHtml(ser.id ?? "—");
        const title = escapeHtml(ser.title ?? "（無題）");
        const rawSerId = String(ser.series_id ?? "");
        const serId = escapeHtml(rawSerId);
        const shortId = escapeHtml(formatShortId(rawSerId));
        const reading = ser.reading ? ` / ${escapeHtml(ser.reading)}` : "";

        const category = escapeHtml(ser.category || "—");
        const pubLabel = Number(ser.is_public) === 1 ? "公開" : "非公開";
        const statusLabel = ser.status ? `（${escapeHtml(ser.status)}）` : "";
        const pt = escapeHtml(ser.total_pt ?? 0);
        const updatedStr = escapeHtml(formatDateJa(ser.updated_at || ser.created_at));

        return `
          <tr data-series-id="${serId}">
            <td>${no}</td>
            <td>
              <strong>${title}</strong>
              <span class="wl-sub">
                ID: <code class="wl-id-badge" title="${serId}" data-copy-id="${serId}">${shortId}</code>${reading}
              </span>
            </td>
            <td>
              <div>${category}</div>
              <span class="wl-sub">${escapeHtml(pubLabel)}${statusLabel}</span>
            </td>
            <td>${pt} pt</td>
            <td>${updatedStr}</td>
            <td>
              <button type="button" class="wl-btn" data-new-ser-detail-id="${serId}">詳細</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function filterAndRenderNewSeries() {
    const q = (getSeriesListSearch()?.value || "").trim().toLowerCase();
    if (!q) {
      renderNewSeriesRows(newSeriesCache);
      return;
    }

    const filtered = newSeriesCache.filter((s) => {
      const hay = [
        s.id,
        s.series_id,
        s.title,
        s.reading,
        s.category,
        s.status,
        s.author_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    renderNewSeriesRows(filtered);
  }

  window.requestWikiSeriesListNew = function () {
    const tbody = getSeriesListBody();
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">読み込み中...</td></tr>`;
    }

    const socket = getSocket();
    if (!socket || typeof socket.emit !== "function") {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">Socket未接続です</td></tr>`;
      }
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">応答がありません（サーバー側の list_series 実装を確認してください）</td></tr>`;
      }
    }, 5000);

    socket.emit("list_series", {}, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (res?.ok && Array.isArray(res.series)) {
        newSeriesCache = res.series;
        filterAndRenderNewSeries();
      } else if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">${escapeHtml(res?.message || "一覧の取得に失敗しました")}</td></tr>`;
      }
    });
  };

  window.toggleNewSeriesListWindow = function (forceState) {
    const wrap = getSeriesListWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) {
      centerModal(wrap);
      window.requestWikiSeriesListNew();
    }
  };

  // =========================================================
  // 8. 新規画像作成（正方形カット＆DB保存）ウィンドウ
  // =========================================================
  const VIEWPORT_SIZE = 240;

  const getImageWrap = () => document.getElementById("wikiCreateImageWrap");
  const getCropViewport = () => document.getElementById("cropViewport");
  const getCropSourceImg = () => document.getElementById("cropSourceImg");
  const getCropZoomRange = () => document.getElementById("cropZoomRange");
  const getCropZoomValue = () => document.getElementById("cropZoomValue");

  let cropState = {
    naturalWidth: 0,
    naturalHeight: 0,
    baseScale: 1,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    isPanning: false,
    startX: 0,
    startY: 0,
    objectUrl: null,
  };

  function getEffectiveScale() {
    return cropState.baseScale * cropState.zoom;
  }

  function clampCropOffsets() {
    if (!cropState.naturalWidth || !cropState.naturalHeight) return;
    const scale = getEffectiveScale();
    const drawnW = cropState.naturalWidth * scale;
    const drawnH = cropState.naturalHeight * scale;

    if (drawnW <= VIEWPORT_SIZE) {
      cropState.offsetX = (VIEWPORT_SIZE - drawnW) / 2;
    } else {
      const minX = VIEWPORT_SIZE - drawnW;
      cropState.offsetX = Math.min(0, Math.max(minX, cropState.offsetX));
    }

    if (drawnH <= VIEWPORT_SIZE) {
      cropState.offsetY = (VIEWPORT_SIZE - drawnH) / 2;
    } else {
      const minY = VIEWPORT_SIZE - drawnH;
      cropState.offsetY = Math.min(0, Math.max(minY, cropState.offsetY));
    }
  }

  function applyCropTransform() {
    const img = getCropSourceImg();
    const zoomVal = getCropZoomValue();
    if (!img || !cropState.naturalWidth || !cropState.naturalHeight) return;

    clampCropOffsets();
    const scale = getEffectiveScale();

    img.style.width = `${cropState.naturalWidth}px`;
    img.style.height = `${cropState.naturalHeight}px`;
    img.style.transform = `translate(${cropState.offsetX}px, ${cropState.offsetY}px) scale(${scale})`;
    img.style.display = "block";

    if (zoomVal) {
      zoomVal.textContent = `${cropState.zoom.toFixed(2)}x`;
    }
  }

  function resetCropTransform(keepZoom = false) {
    if (!cropState.naturalWidth || !cropState.naturalHeight) return;

    cropState.baseScale = Math.max(
      VIEWPORT_SIZE / cropState.naturalWidth,
      VIEWPORT_SIZE / cropState.naturalHeight
    );

    if (!keepZoom) {
      cropState.zoom = 1;
      const range = getCropZoomRange();
      if (range) range.value = "1";
    }

    const scale = getEffectiveScale();
    const drawnW = cropState.naturalWidth * scale;
    const drawnH = cropState.naturalHeight * scale;
    cropState.offsetX = (VIEWPORT_SIZE - drawnW) / 2;
    cropState.offsetY = (VIEWPORT_SIZE - drawnH) / 2;

    applyCropTransform();
  }

  window.toggleNewImageForm = function (forceState) {
    const wrap = getImageWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) centerModal(wrap);
  };

  document.addEventListener("change", (e) => {
    if (!e.target || e.target.id !== "cropImageFile") return;
    const file = e.target.files?.[0];
    const img = getCropSourceImg();
    if (!file || !img) return;

    if (cropState.objectUrl) {
      URL.revokeObjectURL(cropState.objectUrl);
    }
    const url = URL.createObjectURL(file);
    cropState.objectUrl = url;

    img.onload = () => {
      cropState.naturalWidth = img.naturalWidth;
      cropState.naturalHeight = img.naturalHeight;
      resetCropTransform(false);
    };
    img.src = url;
  });

  document.addEventListener("input", (e) => {
    if (!e.target || e.target.id !== "cropZoomRange") return;
    if (!cropState.naturalWidth || !cropState.naturalHeight) return;

    const prevScale = getEffectiveScale();
    const nextZoom = Number(e.target.value || 1);
    const nextScale = cropState.baseScale * nextZoom;

    const center = VIEWPORT_SIZE / 2;
    const imgX = (center - cropState.offsetX) / prevScale;
    const imgY = (center - cropState.offsetY) / prevScale;

    cropState.zoom = nextZoom;
    cropState.offsetX = center - imgX * nextScale;
    cropState.offsetY = center - imgY * nextScale;

    applyCropTransform();
  });

  document.addEventListener("pointerdown", (e) => {
    const vp = e.target.closest?.("#cropViewport");
    if (!vp || !cropState.naturalWidth) return;

    cropState.isPanning = true;
    cropState.startX = e.clientX - cropState.offsetX;
    cropState.startY = e.clientY - cropState.offsetY;
    vp.classList.add("is-panning");
    vp.setPointerCapture?.(e.pointerId);
  });

  document.addEventListener("pointermove", (e) => {
    if (!cropState.isPanning) return;
    cropState.offsetX = e.clientX - cropState.startX;
    cropState.offsetY = e.clientY - cropState.startY;
    applyCropTransform();
  });

  function stopCropPan() {
    if (!cropState.isPanning) return;
    cropState.isPanning = false;
    getCropViewport()?.classList.remove("is-panning");
  }

  document.addEventListener("pointerup", stopCropPan);
  document.addEventListener("pointercancel", stopCropPan);

  document.addEventListener("click", (e) => {
    if (e.target?.closest?.("#cropResetBtn")) {
      resetCropTransform(false);
      return;
    }

    if (e.target?.closest?.("#cropDownloadBtn")) {
      const img = getCropSourceImg();
      if (!img || !cropState.naturalWidth || !cropState.naturalHeight) return;

      const outSize = Number(document.getElementById("cropOutputSize")?.value || 512);
      const mimeType = document.getElementById("cropOutputFormat")?.value || "image/png";
      const rawName = (document.getElementById("cropOutputName")?.value || "square_image")
        .trim()
        .replace(/\.(png|jpe?g|webp)$/i, "");

      const scale = getEffectiveScale();
      const sx = Math.max(0, -cropState.offsetX / scale);
      const sy = Math.max(0, -cropState.offsetY / scale);
      const sw = Math.min(cropState.naturalWidth - sx, VIEWPORT_SIZE / scale);
      const sh = Math.min(cropState.naturalHeight - sy, VIEWPORT_SIZE / scale);

      const canvas = document.createElement("canvas");
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (mimeType === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, outSize, outSize);
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outSize, outSize);

      const ext =
        mimeType === "image/jpeg" ? "jpg" : mimeType === "image/webp" ? "webp" : "png";
      const dataUrl = canvas.toDataURL(mimeType, 0.92);

      const resultBox = document.getElementById("cropResultBox");
      const resultImg = document.getElementById("cropResultImg");
      if (resultBox && resultImg) {
        resultImg.src = dataUrl;
        resultBox.style.display = "block";
      }

      const payload = {
        title: rawName || "square_image",
        file_name: `${rawName || "square_image"}.${ext}`,
        mime_type: mimeType,
        width: outSize,
        height: outSize,
        storage_type: "data_url",
        image_data: dataUrl,
        is_public: 1,
      };

      const socket = getSocket();
      if (socket && typeof socket.emit === "function") {
        socket.emit("create_image", payload, (res) => {
          console.log("[IMAGE] create_image 応答:", res);
          if (res?.ok) {
            window.currentWikiImage = res.data;
            if (getImageListWrap()?.classList.contains("is-open")) {
              window.requestWikiImageListNew();
            }
          } else {
            console.error("[IMAGE] DB登録失敗:", res?.message);
          }
        });
      } else if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "create_image", payload }));
      }
    }
  });

  // =========================================================
  // 9. 切り抜き画像一覧 ウィンドウ（ID省略＋ホバー表示＋クリックコピー＋拡大表示）
  // =========================================================
  const getImageListWrap = () => document.getElementById("wikiImageListNewWrap");
  const getImageListBody = () => document.getElementById("wikiImageListNewBody");
  const getImageListSearch = () => document.getElementById("wikiImageSearchNewInput");

  let newImagesCache = [];
  const imageSrcCache = new Map();

  function resolveImageSrc(img) {
    if (!img) return "";
    const direct =
      img.image_data ||
      img.image_url ||
      img.thumbnail_url ||
      img.thumb_url ||
      img.file_url ||
      img.url ||
      img.src ||
      "";
    if (direct) return direct;
    const key = String(img.image_id ?? img.id ?? "");
    return key ? (imageSrcCache.get(key) || "") : "";
  }

  function showImagePreview(img, src) {
    const box = document.getElementById("wikiImagePreviewBox");
    const titleEl = document.getElementById("wikiImagePreviewTitle");
    const imgEl = document.getElementById("wikiImagePreviewImg");
    const idEl = document.getElementById("wikiImagePreviewId");
    const specEl = document.getElementById("wikiImagePreviewSpec");
    if (!box || !img) return;

    if (titleEl) titleEl.textContent = img.title || img.file_name || "無題の画像";
    if (imgEl) imgEl.src = src || "";
    if (idEl) {
      idEl.textContent = img.image_id || "—";
      idEl.setAttribute("data-copy-id", img.image_id || "");
    }
    if (specEl) {
      const w = img.width ?? "—";
      const h = img.height ?? "—";
      const mime = img.mime_type || "—";
      const kb = img.file_size_bytes
        ? `${(Number(img.file_size_bytes) / 1024).toFixed(1)} KB`
        : "—";
      specEl.textContent = `${w} × ${h} px / ${mime} / ${kb}`;
    }

    box.style.display = "block";
  }

  function fetchSingleImageData(imageId, onLoaded) {
    const cached = imageSrcCache.get(String(imageId));
    if (cached) {
      onLoaded(cached);
      return;
    }

    const socket = getSocket();
    if (!socket || typeof socket.emit !== "function") {
      onLoaded("");
      return;
    }

    socket.emit("get_image", { image_id: imageId }, (res) => {
      const data = res?.image || res?.data || null;
      const src = data?.image_data || data?.image_url || "";
      if (src) {
        imageSrcCache.set(String(imageId), src);
      }
      onLoaded(src);
    });
  }

  function renderNewImageRows(images) {
    const tbody = getImageListBody();
    if (!tbody) return;

    if (!Array.isArray(images) || images.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">該当する画像がありません</td></tr>`;
      return;
    }

    tbody.innerHTML = images
      .map((img) => {
        const no = escapeHtml(img.id ?? "—");
        const title = escapeHtml(img.title || img.file_name || "（無題）");
        const rawImgId = String(img.image_id ?? img.id ?? "");
        const imgId = escapeHtml(rawImgId);
        const shortId = escapeHtml(formatShortId(rawImgId));
        const knownSrc = resolveImageSrc(img);
        const thumbHtml = knownSrc
          ? `<img src="${escapeHtml(knownSrc)}" class="wi-thumb" alt="${title}" loading="lazy" data-new-img-preview-id="${imgId}">`
          : `<span class="wi-thumb wi-thumb-empty" data-lazy-thumb-id="${imgId}" data-new-img-preview-id="${imgId}">—</span>`;

        const w = escapeHtml(img.width ?? "—");
        const h = escapeHtml(img.height ?? "—");
        const mime = escapeHtml(img.mime_type || "—");

        const pubLabel = Number(img.is_public) === 1 ? "公開" : "非公開";
        const author = escapeHtml(img.author_id || "—");
        const updatedStr = escapeHtml(formatDateJa(img.updated_at || img.created_at));

        return `
          <tr data-image-id="${imgId}">
            <td>${no}</td>
            <td>
              <div class="wi-cell-main">
                ${thumbHtml}
                <div class="wi-cell-meta">
                  <strong>${title}</strong>
                  <span class="wl-sub">
                    ID: <code class="wl-id-badge" title="${imgId}" data-copy-id="${imgId}">${shortId}</code>
                  </span>
                </div>
              </div>
            </td>
            <td>
              <div>${w} × ${h}</div>
              <span class="wl-sub">${mime}</span>
            </td>
            <td>
              <div>${escapeHtml(pubLabel)}</div>
              <span class="wl-sub">作成者: ${author}</span>
            </td>
            <td>${updatedStr}</td>
            <td>
              <button type="button" class="wl-btn" data-new-img-preview-id="${imgId}">表示</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function filterAndRenderNewImages() {
    const q = (getImageListSearch()?.value || "").trim().toLowerCase();
    if (!q) {
      renderNewImageRows(newImagesCache);
      return;
    }

    const filtered = newImagesCache.filter((img) => {
      const hay = [
        img.id,
        img.image_id,
        img.title,
        img.file_name,
        img.mime_type,
        img.author_id,
        img.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    renderNewImageRows(filtered);
  }

  window.requestWikiImageListNew = function () {
    const tbody = getImageListBody();
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">読み込み中...</td></tr>`;
    }

    const socket = getSocket();
    if (!socket || typeof socket.emit !== "function") {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">Socket未接続です</td></tr>`;
      }
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">応答がありません（サーバー側の list_images 実装を確認してください）</td></tr>`;
      }
    }, 5000);

    socket.emit("list_images", {}, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (res?.ok && Array.isArray(res.images)) {
        newImagesCache = res.images;
        filterAndRenderNewImages();
      } else if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="wl-empty">${escapeHtml(res?.message || "一覧の取得に失敗しました")}</td></tr>`;
      }
    });
  };

  window.toggleNewImageListWindow = function (forceState) {
    const wrap = getImageListWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) {
      centerModal(wrap);
      window.requestWikiImageListNew();
    }
  };

  // =========================================================
  // 10. ユーザ一覧(新) ウィンドウ（usersテーブル対応・ID省略＋ホバー表示＋クリックコピー）
  // =========================================================
  const getUserListWrap = () => document.getElementById("wikiUserListWrap");
  const getUserListBody = () => document.getElementById("wikiUserListBody");
  const getUserListSearch = () => document.getElementById("wikiUserSearchInput");

  let newUsersCache = [];

  function renderNewUserRows(users) {
    const tbody = getUserListBody();
    if (!tbody) return;

    if (!Array.isArray(users) || users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">該当するユーザがいません</td></tr>`;
      return;
    }

    tbody.innerHTML = users
      .map((u, idx) => {
        const no = escapeHtml(u.id ?? idx + 1);
        const username = escapeHtml(u.username || u.name || "（名称未設定）");
        const rawUserId = String(u.id ?? u.user_id ?? "");
        const userId = escapeHtml(rawUserId);
        const shortId = escapeHtml(formatShortId(rawUserId));

        const isOnline = Number(u.is_online) === 1 || u.online === true;
        const onlineLabel = isOnline ? "オンライン" : "オフライン";
        const linkLabel =
          u.game_linked_wiki_name ||
          (Number(u.is_linked) === 1 ? "連携済" : "未連携");
        const rankText = escapeHtml(u.rank || linkLabel);
        const lastLoginText = escapeHtml(formatDateJa(u.last_login));
        const famePt = Number(u.fame ?? u.pt ?? 0).toLocaleString();

        return `
          <tr data-user-id="${userId}">
            <td>${no}</td>
            <td>
              <strong>${username}</strong>
              <span class="wl-sub">
                ID: <code class="wl-id-badge" title="${userId}" data-copy-id="${userId}">${shortId}</code>
              </span>
            </td>
            <td>
              <div>${escapeHtml(onlineLabel)} / ${rankText}</div>
              <span class="wl-sub">最終ログイン: ${lastLoginText}</span>
            </td>
            <td>${escapeHtml(famePt)}</td>
            <td>
              <button type="button" class="wl-btn" data-user-detail-id="${userId}">表示</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function filterAndRenderNewUsers() {
    const q = (getUserListSearch()?.value || "").trim().toLowerCase();
    if (!q) {
      renderNewUserRows(newUsersCache);
      return;
    }

    const filtered = newUsersCache.filter((u) => {
      const hay = [
        u.id,
        u.username,
        u.name,
        u.wiki_id,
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

    renderNewUserRows(filtered);
  }

  window.requestWikiUserList = function () {
    const tbody = getUserListBody();
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">読み込み中...</td></tr>`;
    }

    const socket = getSocket();
    if (!socket || typeof socket.emit !== "function") {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">Socket未接続です</td></tr>`;
      }
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">応答がありません（サーバー側の list_users 実装を確認してください）</td></tr>`;
      }
    }, 5000);

    socket.emit("list_users", {}, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      const list = Array.isArray(res?.users) ? res.users : (Array.isArray(res) ? res : null);
      if (res?.ok !== false && Array.isArray(list)) {
        newUsersCache = list;
        filterAndRenderNewUsers();
      } else if (tbody) {
        tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">${escapeHtml(res?.message || "ユーザ一覧の取得に失敗しました")}</td></tr>`;
      }
    });
  };

  window.toggleUserListWindow = function (forceState) {
    const wrap = getUserListWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    if (nextOpen) {
      centerModal(wrap);
      window.requestWikiUserList();
    }
  };

  window.toggleNewUserListWindow = window.toggleUserListWindow;

  // =========================================================
  // 共通イベント（検索入力・編集/詳細/表示ボタン・IDコピー）
  // =========================================================
  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "wikiPageSearchNewInput") {
      filterAndRenderNew();
    } else if (e.target && e.target.id === "wikiColumnSearchNewInput") {
      filterAndRenderNewColumns();
    } else if (e.target && e.target.id === "wikiSeriesSearchNewInput") {
      filterAndRenderNewSeries();
    } else if (e.target && e.target.id === "wikiImageSearchNewInput") {
      filterAndRenderNewImages();
    } else if (e.target && e.target.id === "wikiUserSearchInput") {
      filterAndRenderNewUsers();
    }
  });

  document.addEventListener("click", (e) => {
    if (e.target?.closest?.("#wikiImagePreviewCloseBtn")) {
      const box = document.getElementById("wikiImagePreviewBox");
      if (box) box.style.display = "none";
      return;
    }

    const editBtn = e.target.closest?.("[data-new-list-edit-id]");
    if (editBtn) {
      const targetId = editBtn.getAttribute("data-new-list-edit-id");
      const targetPage = newPagesCache.find(
        (p) => String(p.page_id) === String(targetId)
      );
      if (targetPage) window.openWikiEditForm(targetPage);
      return;
    }

    const detailBtn = e.target.closest?.("[data-new-col-detail-id]");
    if (detailBtn) {
      const targetId = detailBtn.getAttribute("data-new-col-detail-id");
      const targetCol = newColumnsCache.find(
        (c) => String(c.column_id) === String(targetId)
      );
      if (targetCol) {
        window.currentWikiColumn = targetCol;
        if (typeof window.openWikiColumnDetail === "function") {
          window.openWikiColumnDetail(targetCol);
        }
      }
      return;
    }

    const serDetailBtn = e.target.closest?.("[data-new-ser-detail-id]");
    if (serDetailBtn) {
      const targetId = serDetailBtn.getAttribute("data-new-ser-detail-id");
      const targetSer = newSeriesCache.find(
        (s) => String(s.series_id) === String(targetId)
      );
      if (targetSer) {
        window.currentWikiSeries = targetSer;
        if (typeof window.openWikiSeriesDetail === "function") {
          window.openWikiSeriesDetail(targetSer);
        }
      }
      return;
    }

    const imgPreviewBtn = e.target.closest?.("[data-new-img-preview-id]");
    if (imgPreviewBtn) {
      const targetId = imgPreviewBtn.getAttribute("data-new-img-preview-id");
      const targetImg = newImagesCache.find(
        (item) => String(item.image_id) === String(targetId)
      );
      if (targetImg) {
        const existingSrc = resolveImageSrc(targetImg);
        if (existingSrc) {
          showImagePreview(targetImg, existingSrc);
        } else {
          fetchSingleImageData(targetId, (loadedSrc) => {
            showImagePreview(targetImg, loadedSrc);
          });
        }
      }
      return;
    }

    const userDetailBtn = e.target.closest?.("[data-user-detail-id]");
    if (userDetailBtn) {
      const targetId = userDetailBtn.getAttribute("data-user-detail-id");
      const targetUser = newUsersCache.find(
        (u) => String(u.id ?? u.user_id) === String(targetId)
      );
      if (targetUser) {
        window.selectedWikiUser = targetUser;
        if (typeof window.openUserProfile === "function") {
          window.openUserProfile(targetUser.id ?? targetUser.user_id, targetUser);
        } else if (typeof window.openWikiEditProfile === "function") {
          window.openWikiEditProfile(targetUser);
        }
      }
      return;
    }

    const badge = e.target.closest?.("[data-copy-id]");
    if (badge) {
      const fullId = badge.getAttribute("data-copy-id");
      if (fullId) {
        navigator.clipboard?.writeText(fullId).catch(() => {});
      }
    }
  });
})();

socket.on('open_new_page_form', (payload) => {
    if (typeof toggleNewPageForm === 'function') {
        toggleNewPageForm(payload);
    } else if (typeof openNewPageForm === 'function') {
        openNewPageForm(payload);
    } else {
        console.warn('⚠️ toggleNewPageForm が見つかりません:', payload);
    }
});

socket.on('open_new_column_form', (payload) => {
    if (typeof toggleNewColumnForm === 'function') {
        toggleNewColumnForm(payload);
    } else if (typeof openNewColumnForm === 'function') {
        openNewColumnForm(payload);
    } else {
        console.warn('⚠️ toggleNewColumnForm が見つかりません:', payload);
    }
});

socket.on('open_new_series_form', (payload) => {
    if (typeof toggleNewSeriesForm === 'function') {
        toggleNewSeriesForm(payload);
    } else if (typeof openNewSeriesForm === 'function') {
        openNewSeriesForm(payload);
    } else {
        console.warn('⚠️ toggleNewSeriesForm が見つかりません:', payload);
    }
});

function renderWikiImageListNewRows(items) {
    const tbody = document.getElementById('wikiImageListNewBody');
    if (!tbody) return;

    if (!Array.isArray(items) || items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="wl-empty">画像がありません。</td></tr>';
        return;
    }

    tbody.innerHTML = '';

    items.forEach((item, index) => {
        const tr = document.createElement('tr');
        const imgSrc = item.image_url || item.url || item.file_url || item.imageUrl || '';
        const title = item.title || item.name || '(無題)';
        const idText = item.id ?? item.image_id ?? '—';
        const specText = [
            (item.width && item.height) ? `${item.width}x${item.height}` : (item.size || ''),
            item.format || item.mime_type || ''
        ].filter(Boolean).join(' / ') || '—';
        const authorText = [
            item.is_public === 0 || item.is_public === false ? '非公開' : '公開',
            item.author_name || item.creator || item.user_name || ''
        ].filter(Boolean).join(' / ') || '—';
        const updatedText = item.updated_at || item.created_at || '—';

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>
                <div class="wi-cell-main">
                    ${imgSrc ? `<img src="${imgSrc}" alt="${title}" class="wi-thumb" loading="lazy">` : `<div class="wi-thumb"></div>`}
                    <div class="wi-cell-meta">
                        <span class="wi-cell-title">${title}</span>
                        <span class="wi-cell-sub">ID: <code>${idText}</code></span>
                    </div>
                </div>
            </td>
            <td>${specText}</td>
            <td>${authorText}</td>
            <td>${updatedText}</td>
            <td>
                <button type="button" class="wl-btn wi-preview-trigger">プレビュー</button>
            </td>
        `;

        const openPreview = () => {
            const box = document.getElementById('wikiImagePreviewBox');
            const pTitle = document.getElementById('wikiImagePreviewTitle');
            const pImg = document.getElementById('wikiImagePreviewImg');
            const pId = document.getElementById('wikiImagePreviewId');
            const pSpec = document.getElementById('wikiImagePreviewSpec');

            if (pTitle) pTitle.textContent = title;
            if (pImg && imgSrc) pImg.src = imgSrc;
            if (pId) pId.textContent = idText;
            if (pSpec) pSpec.textContent = specText;
            if (box) box.style.display = 'block';
        };

        const thumbEl = tr.querySelector('.wi-thumb');
        const previewBtn = tr.querySelector('.wi-preview-trigger');
        if (thumbEl) thumbEl.addEventListener('click', openPreview);
        if (previewBtn) previewBtn.addEventListener('click', openPreview);

        tbody.appendChild(tr);
    });
}

const getProfileEditWrap = () => document.getElementById("wikiEditProfileWrap");
const getProfileEditForm = () => document.getElementById("wikiEditProfileForm");

function setProfileInputValue(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (val === null || val === undefined || String(val).toLowerCase() === "null") {
    el.value = "";
    return;
  }
  el.value = String(val);
}

function setProfileText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val ?? "—";
}

window.openWikiEditProfile = function (profile = {}) {
  const wrap = getProfileEditWrap();
  if (!wrap) return;

  const p = profile && typeof profile === "object"
    ? profile
    : (window.currentUserProfile || window.hero || {});
  window.currentUserProfile = p;

  setProfileText("profMetaNo", p.no ?? p.id ?? "—");
  setProfileText("profMetaUserId", p.user_id ?? p.userId ?? "—");
  setProfileText("profMetaLv", p.lv ?? p.level ?? "—");
  setProfileText("profMetaRank", p.rank ?? "—");
  setProfileText("profMetaPop", p.popularity ?? p.pop ?? "—");
  setProfileText("profMetaCond", p.condition_pct ?? p.condition ?? "—");
  setProfileText("profMetaReg", p.registered_at ?? p.created_at ?? "—");
  setProfileText("profMetaLastAccess", p.last_access ?? "—");
  setProfileText("profMetaItemRate", p.item_rate ?? 0);

  setProfileInputValue("profUsername", p.username ?? p.name);
  setProfileInputValue("profStatus", p.status ?? "public");
  setProfileInputValue("profPlan", p.plan ?? "regular");
  setProfileInputValue("profType", p.type);
  setProfileInputValue("profBirthday", p.birthday);
  setProfileInputValue("profZone", p.zone);
  setProfileInputValue("profEmail", p.email);

  setProfileInputValue("profBirthplace", p.birthplace ?? p.hometown);
  setProfileInputValue("profOccupation", p.occupation);
  setProfileInputValue("profJobType", p.job_type ?? p.jobType);
  setProfileInputValue("profSpecialty", p.specialty);
  setProfileInputValue("profResearch", p.research);
  setProfileInputValue("profHobby", p.hobby);
  setProfileInputValue("profGoal", p.goal);
  setProfileInputValue("profMindset", p.mindset);
  setProfileInputValue("profKeyword", p.keyword);
  setProfileInputValue("profOwnedGameId", p.owned_game_id ?? p.ownedGameId);
  setProfileInputValue("profPetId", p.pet_id ?? p.petId);
  setProfileInputValue("profBasePageId", p.base_page_id ?? p.basePageId);
  setProfileInputValue("profCommunityId", p.community_id ?? p.communityId);

  setProfileInputValue("profBio", p.bio ?? p.introduction);
  setProfileInputValue("profRespectPerson", p.respect_person);
  setProfileInputValue("profRespectPage", p.respect_page);
  setProfileInputValue("profRespectGarden", p.respect_garden);
  setProfileInputValue("profRoutinePage", p.routine_page);
  setProfileInputValue("profTask", p.task);
  setProfileInputValue("profConditionText", p.condition_text ?? p.state_text);
  setProfileInputValue("profSign", p.sign ?? "no_sign");
  setProfileInputValue("profThumbnail", p.thumbnail ?? "no_thumbnail");
  setProfileInputValue("profFrame", p.frame ?? "no_frame");
  setProfileInputValue("profHpUrl", p.hp_url ?? p.hpUrl);
  setProfileInputValue("profBlogUrl", p.blog_url ?? p.blogUrl);
  setProfileInputValue("profGameLinkId", p.game_link_id ?? p.gameLinkId);

  setProfileInputValue("profFavAnimal", p.fav_animal ?? p.favorites?.animal);
  setProfileInputValue("profFavFood", p.fav_food ?? p.favorites?.food);
  setProfileInputValue("profFavPhoto", p.fav_photo ?? p.favorites?.photo);
  setProfileInputValue("profFavBook", p.fav_book ?? p.favorites?.book);
  setProfileInputValue("profFavCharacter", p.fav_character ?? p.favorites?.character);
  setProfileInputValue("profFavColor", p.fav_color ?? p.favorites?.color);
  setProfileInputValue("profFavPage", p.fav_page ?? p.favorites?.page);
  setProfileInputValue("profFavSlogan", p.fav_slogan ?? p.favorites?.slogan);
  setProfileInputValue("profFavTreasure", p.fav_treasure ?? p.favorites?.treasure);
  setProfileInputValue("profFavWord", p.fav_word ?? p.favorites?.word);

  wrap.classList.add("is-open");
  centerModal(wrap);
};

window.toggleWikiEditProfile = function (forceState) {
  const wrap = getProfileEditWrap();
  if (!wrap) return;

  const nextOpen =
    typeof forceState === "boolean"
      ? forceState
      : !wrap.classList.contains("is-open");

  if (nextOpen) {
    window.openWikiEditProfile(window.currentUserProfile || window.hero || {});
  } else {
    wrap.classList.remove("is-open");
  }
};

document.addEventListener("submit", (e) => {
  const form = getProfileEditForm();
  if (!form || e.target !== form) return;
  e.preventDefault();

  const readNullOrTrim = (id) => {
    const v = (document.getElementById(id)?.value || "").trim();
    return v === "" ? null : v;
  };

  const payload = {
    username: readNullOrTrim("profUsername"),
    status: readNullOrTrim("profStatus") || "public",
    plan: readNullOrTrim("profPlan") || "regular",
    type: readNullOrTrim("profType"),
    birthday: readNullOrTrim("profBirthday"),
    zone: readNullOrTrim("profZone"),
    email: readNullOrTrim("profEmail"),

    birthplace: readNullOrTrim("profBirthplace"),
    occupation: readNullOrTrim("profOccupation"),
    job_type: readNullOrTrim("profJobType"),
    specialty: readNullOrTrim("profSpecialty"),
    research: readNullOrTrim("profResearch"),
    hobby: readNullOrTrim("profHobby"),
    goal: readNullOrTrim("profGoal"),
    mindset: readNullOrTrim("profMindset"),
    keyword: readNullOrTrim("profKeyword"),
    owned_game_id: readNullOrTrim("profOwnedGameId"),
    pet_id: readNullOrTrim("profPetId"),
    base_page_id: readNullOrTrim("profBasePageId"),
    community_id: readNullOrTrim("profCommunityId"),

    bio: readNullOrTrim("profBio"),
    respect_person: readNullOrTrim("profRespectPerson"),
    respect_page: readNullOrTrim("profRespectPage"),
    respect_garden: readNullOrTrim("profRespectGarden"),
    routine_page: readNullOrTrim("profRoutinePage"),
    task: readNullOrTrim("profTask"),
    condition_text: readNullOrTrim("profConditionText"),
    sign: readNullOrTrim("profSign") || "no_sign",
    thumbnail: readNullOrTrim("profThumbnail") || "no_thumbnail",
    frame: readNullOrTrim("profFrame") || "no_frame",
    hp_url: readNullOrTrim("profHpUrl"),
    blog_url: readNullOrTrim("profBlogUrl"),
    game_link_id: readNullOrTrim("profGameLinkId"),

    fav_animal: readNullOrTrim("profFavAnimal"),
    fav_food: readNullOrTrim("profFavFood"),
    fav_photo: readNullOrTrim("profFavPhoto"),
    fav_book: readNullOrTrim("profFavBook"),
    fav_character: readNullOrTrim("profFavCharacter"),
    fav_color: readNullOrTrim("profFavColor"),
    fav_page: readNullOrTrim("profFavPage"),
    fav_slogan: readNullOrTrim("profFavSlogan"),
    fav_treasure: readNullOrTrim("profFavTreasure"),
    fav_word: readNullOrTrim("profFavWord"),
  };

  const socket = getSocket();
  if (socket && typeof socket.emit === "function") {
    socket.emit("update_profile", payload, (res) => {
      if (res?.ok) {
        if (res.profile) {
          window.currentUserProfile = res.profile;
        }
        window.toggleWikiEditProfile(false);
      } else {
        console.error("[PROFILE] 更新失敗:", res?.message);
      }
    });
  } else if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "update_profile", payload }));
  }
});

/*
```[cite: 4]

### 補足（CSS側の確認）
このコードでは他のウィンドウと同じく `.is-open` クラスで表示を切り替えています[cite: 4]。もし CSS 側で `#wikiUserListWrap` が `display: none` になっていて `.wiki-modal-wrap.is-open { display: block; }` のようなルールがない場合は、CSS側に `.wiki-modal-wrap.is-open { display: block; }` を入れておくと確実に表示されます。

サーバー側（Node.js / Socket.IO）の `list_users` イベント側の実装もあわせて用意しますか？
*/