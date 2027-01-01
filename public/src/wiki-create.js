// src/wiki-create.js（ページ作成・編集・ページ一覧(新)・コラム作成・コラム一覧(新)・シリーズ作成・シリーズ一覧(新)・新規画像作成・切り抜き画像一覧・ユーザ一覧(新)・アプリ/本/ゲーム/動画/音楽一覧 統合版）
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
    "wikiAppListWrap",
    "wikiBookListWrap",
    "wikiGameListWrap",
    "wikiVideoListWrap",
    "wikiMusicListWrap",
  ];

  const getSocket = () => window.socket || window.ws || null;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      //.replace(/"/g, "&quot;")
      //.replace(/'/g, "&#39;");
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = "flex";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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

    if (!title) return;

    const payload = {
      title,
      reading: reading || null,
      category: category || null,
      is_public: isPublic,
      description,
    };

    const socket = getSocket();
    if (socket && typeof socket.emit === "function") {
      socket.emit("create_series", payload, (res) => {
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    if (!box || !imgEl) return;

    if (titleEl) titleEl.textContent = img.title || img.file_name || "無題の画像";
    imgEl.src = src || "";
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
    wrap.style.display = nextOpen ? "flex" : "none";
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
    wrap.style.display = nextOpen ? "flex" : "none";

    if (nextOpen) {
      centerModal(wrap);
      window.requestWikiUserList();
    }
  };

  window.toggleNewUserListWindow = window.toggleUserListWindow;

  // =========================================================
  // 11. メディア一覧（アプリ・本・ゲーム・動画・音楽）コントローラ
  // =========================================================
  const mediaStores = new Map();

  function createMediaListController(cfg) {
    const getWrap = () => document.getElementById(cfg.wrapId);
    const getBody = () => document.getElementById(cfg.bodyId);
    const getSearch = () => document.getElementById(cfg.searchId);

    let cache = [];

    const store = {
      genre: cfg.genre,
      attrName: cfg.attrName,
      currentGlobalKey: cfg.currentGlobalKey,
      detailFnName: cfg.detailFnName,
      findById: (targetId) =>
        cache.find((item) => String(cfg.getItemId(item)) === String(targetId)) || null,
    };
    mediaStores.set(cfg.attrName, store);

    function renderRows(items) {
      const tbody = getBody();
      if (!tbody) return;

      if (!Array.isArray(items) || items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">${escapeHtml(cfg.emptyText)}</td></tr>`;
        return;
      }

      tbody.innerHTML = items
        .map((item, idx) => cfg.rowTemplate(item, idx))
        .join("");
    }

    function filterAndRender() {
      const q = (getSearch()?.value || "").trim().toLowerCase();
      if (!q) {
        renderRows(cache);
        return;
      }

      const filtered = cache.filter((item) =>
        cfg.searchFields(item)
          .filter((v) => v !== null && v !== undefined)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );

      renderRows(filtered);
    }

    const requestList = function () {
      const tbody = getBody();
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
          tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">応答がありません（${escapeHtml(cfg.socketEvent)} を確認してください）</td></tr>`;
        }
      }, 5000);

      socket.emit(cfg.socketEvent, {}, (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);

        const list = Array.isArray(res?.[cfg.responseKey])
          ? res[cfg.responseKey]
          : (Array.isArray(res) ? res : null);

        if (res?.ok !== false && Array.isArray(list)) {
          cache = list;
          filterAndRender();
        } else if (tbody) {
          tbody.innerHTML = `<tr><td colspan="5" class="wl-empty">${escapeHtml(res?.message || cfg.errorText)}</td></tr>`;
        }
      });
    };

    const toggleWindow = function (forceState) {
      const wrap = getWrap();
      if (!wrap) return;

      const nextOpen =
        typeof forceState === "boolean"
          ? forceState
          : !wrap.classList.contains("is-open");

      wrap.classList.toggle("is-open", nextOpen);
      wrap.style.display = nextOpen ? "flex" : "none";

      if (nextOpen) {
        centerModal(wrap);
        requestList();
      }
    };

    const searchEl = getSearch();
    if (searchEl) {
      searchEl.addEventListener("input", filterAndRender);
    }

    window[cfg.requestFnName] = requestList;
    window[cfg.toggleFnName] = toggleWindow;
  }

  createMediaListController({
    genre: "app",
    attrName: "data-app-id",
    currentGlobalKey: "currentWikiApp",
    detailFnName: "openWikiAppDetail",
    getItemId: (a) => a.app_id ?? a.id ?? "",
    wrapId: "wikiAppListWrap",
    bodyId: "wikiAppListBody",
    searchId: "wikiAppSearchInput",
    socketEvent: "list_apps",
    responseKey: "apps",
    requestFnName: "requestWikiAppList",
    toggleFnName: "toggleAppListWindow",
    emptyText: "該当するアプリがありません",
    errorText: "アプリ一覧の取得に失敗しました",
    searchFields: (a) => [a.id, a.app_id, a.title, a.name, a.category],
    rowTemplate: (a, idx) => {
      const rawId = String(a.app_id ?? a.id ?? "");
      return `
        <tr>
          <td>${escapeHtml(a.id ?? idx + 1)}</td>
          <td><strong>${escapeHtml(a.title || a.name || "（名称未設定）")}</strong> <code class="wl-id-badge" title="${escapeHtml(rawId)}" data-copy-id="${escapeHtml(rawId)}">${escapeHtml(formatShortId(rawId))}</code></td>
          <td>${escapeHtml(a.category || a.status || "-")}</td>
          <td>${escapeHtml(formatDateJa(a.updated_at || a.created_at))}</td>
          <td><button type="button" class="wl-btn" data-app-id="${escapeHtml(rawId)}">表示</button></td>
        </tr>
      `;
    },
  });

  createMediaListController({
    genre: "book",
    attrName: "data-book-id",
    currentGlobalKey: "currentWikiBook",
    detailFnName: "openWikiBookDetail",
    getItemId: (b) => b.book_id ?? b.id ?? "",
    wrapId: "wikiBookListWrap",
    bodyId: "wikiBookListBody",
    searchId: "wikiBookSearchInput",
    socketEvent: "list_books",
    responseKey: "books",
    requestFnName: "requestWikiBookList",
    toggleFnName: "toggleBookListWindow",
    emptyText: "該当する本がありません",
    errorText: "本一覧の取得に失敗しました",
    searchFields: (b) => [b.id, b.book_id, b.title, b.name, b.author],
    rowTemplate: (b, idx) => {
      const rawId = String(b.book_id ?? b.id ?? "");
      return `
        <tr>
          <td>${escapeHtml(b.id ?? idx + 1)}</td>
          <td><strong>${escapeHtml(b.title || b.name || "（名称未設定）")}</strong> <code class="wl-id-badge" title="${escapeHtml(rawId)}" data-copy-id="${escapeHtml(rawId)}">${escapeHtml(formatShortId(rawId))}</code></td>
          <td>${escapeHtml(b.author || b.status || "-")}</td>
          <td>${escapeHtml(formatDateJa(b.created_at || b.updated_at))}</td>
          <td><button type="button" class="wl-btn" data-book-id="${escapeHtml(rawId)}">表示</button></td>
        </tr>
      `;
    },
  });

  createMediaListController({
    genre: "game",
    attrName: "data-game-id",
    currentGlobalKey: "currentWikiGame",
    detailFnName: "openWikiGameDetail",
    getItemId: (g) => g.game_id ?? g.id ?? "",
    wrapId: "wikiGameListWrap",
    bodyId: "wikiGameListBody",
    searchId: "wikiGameSearchInput",
    socketEvent: "list_games",
    responseKey: "games",
    requestFnName: "requestWikiGameList",
    toggleFnName: "toggleGameListWindow",
    emptyText: "該当するゲームがありません",
    errorText: "ゲーム一覧の取得に失敗しました",
    searchFields: (g) => [g.id, g.game_id, g.title, g.name, g.genre],
    rowTemplate: (g, idx) => {
      const rawId = String(g.game_id ?? g.id ?? "");
      return `
        <tr>
          <td>${escapeHtml(g.id ?? idx + 1)}</td>
          <td><strong>${escapeHtml(g.title || g.name || "（名称未設定）")}</strong> <code class="wl-id-badge" title="${escapeHtml(rawId)}" data-copy-id="${escapeHtml(rawId)}">${escapeHtml(formatShortId(rawId))}</code></td>
          <td>${escapeHtml(g.genre || g.status || "-")}</td>
          <td>${escapeHtml(formatDateJa(g.updated_at || g.created_at))}</td>
          <td><button type="button" class="wl-btn" data-game-id="${escapeHtml(rawId)}">表示</button></td>
        </tr>
      `;
    },
  });

  createMediaListController({
    genre: "video",
    attrName: "data-video-id",
    currentGlobalKey: "currentWikiVideo",
    detailFnName: "openWikiVideoDetail",
    getItemId: (v) => v.video_id ?? v.id ?? "",
    wrapId: "wikiVideoListWrap",
    bodyId: "wikiVideoListBody",
    searchId: "wikiVideoSearchInput",
    socketEvent: "list_videos",
    responseKey: "videos",
    requestFnName: "requestWikiVideoList",
    toggleFnName: "toggleVideoListWindow",
    emptyText: "該当する動画がありません",
    errorText: "動画一覧の取得に失敗しました",
    searchFields: (v) => [v.id, v.video_id, v.title, v.name, v.category, v.tag],
    rowTemplate: (v, idx) => {
      const rawId = String(v.video_id ?? v.id ?? "");
      return `
        <tr>
          <td>${escapeHtml(v.id ?? idx + 1)}</td>
          <td><strong>${escapeHtml(v.title || v.name || "（名称未設定）")}</strong> <code class="wl-id-badge" title="${escapeHtml(rawId)}" data-copy-id="${escapeHtml(rawId)}">${escapeHtml(formatShortId(rawId))}</code></td>
          <td>${escapeHtml(v.category || v.status || "-")}</td>
          <td>${escapeHtml(formatDateJa(v.created_at || v.updated_at))}</td>
          <td><button type="button" class="wl-btn" data-video-id="${escapeHtml(rawId)}">表示</button></td>
        </tr>
      `;
    },
  });

  createMediaListController({
    genre: "music",
    attrName: "data-music-id",
    currentGlobalKey: "currentWikiMusic",
    detailFnName: "openWikiMusicDetail",
    getItemId: (m) => m.music_id ?? m.id ?? "",
    wrapId: "wikiMusicListWrap",
    bodyId: "wikiMusicListBody",
    searchId: "wikiMusicSearchInput",
    socketEvent: "list_music",
    responseKey: "music",
    requestFnName: "requestWikiMusicList",
    toggleFnName: "toggleMusicListWindow",
    emptyText: "該当する音楽がありません",
    errorText: "音楽一覧の取得に失敗しました",
    searchFields: (m) => [m.id, m.music_id, m.title, m.name, m.artist],
    rowTemplate: (m, idx) => {
      const rawId = String(m.music_id ?? m.id ?? "");
      return `
        <tr>
          <td>${escapeHtml(m.id ?? idx + 1)}</td>
          <td><strong>${escapeHtml(m.title || m.name || "（名称未設定）")}</strong> <code class="wl-id-badge" title="${escapeHtml(rawId)}" data-copy-id="${escapeHtml(rawId)}">${escapeHtml(formatShortId(rawId))}</code></td>
          <td>${escapeHtml(m.artist || m.genre || "-")}</td>
          <td>${escapeHtml(formatDateJa(m.created_at || m.updated_at))}</td>
          <td><button type="button" class="wl-btn" data-music-id="${escapeHtml(rawId)}">表示</button></td>
        </tr>
      `;
    },
  });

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

    for (const [attrName, store] of mediaStores.entries()) {
      const mediaBtn = e.target.closest?.(`[${attrName}]`);
      if (mediaBtn) {
        const targetId = mediaBtn.getAttribute(attrName);
        const item = store.findById(targetId);
        if (item) {
          window[store.currentGlobalKey] = item;
          if (typeof window[store.detailFnName] === "function") {
            window[store.detailFnName](item);
          } else {
            const socket = getSocket();
            if (socket && typeof socket.emit === "function") {
              socket.emit("open_wiki_media_detail", { genre: store.genre, item, id: targetId });
            }
          }
        }
        return;
      }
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

const socketRef = window.socket || window.ws || (typeof socket !== "undefined" ? socket : null);

if (socketRef && typeof socketRef.on === "function") {
  socketRef.on("open_new_page_form", (payload) => {
    if (typeof window.toggleNewPageForm === "function") {
      window.toggleNewPageForm(payload);
    } else {
      console.warn("⚠️ toggleNewPageForm が見つかりません:", payload);
    }
  });

  socketRef.on("open_new_column_form", (payload) => {
    if (typeof window.toggleNewColumnForm === "function") {
      window.toggleNewColumnForm(payload);
    } else {
      console.warn("⚠️ toggleNewColumnForm が見つかりません:", payload);
    }
  });

  socketRef.on("open_new_series_form", (payload) => {
    if (typeof window.toggleNewSeriesForm === "function") {
      window.toggleNewSeriesForm(payload);
    } else {
      console.warn("⚠️ toggleNewSeriesForm が見つかりません:", payload);
    }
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
  wrap.style.display = "flex";
  if (typeof window.centerWikiModal === "function") {
    window.centerWikiModal("wikiEditProfileWrap");
  }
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
    wrap.style.display = "none";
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

  const s = window.socket || window.ws || (typeof socket !== "undefined" ? socket : null);
  if (s && typeof s.emit === "function") {
    s.emit("update_profile", payload, (res) => {
      if (res?.ok) {
        if (res.profile) {
          window.currentUserProfile = res.profile;
        }
        window.toggleWikiEditProfile(false);
      } else {
        console.error("[PROFILE] 更新失敗:", res?.message);
      }
    });
  } else if (s && s.readyState === WebSocket.OPEN) {
    s.send(JSON.stringify({ type: "update_profile", payload }));
  }
});

function registerMediaCreateForm(cfg) {
  const getWrap = () => document.getElementById(cfg.wrapId);
  const getForm = () => document.getElementById(cfg.formId);

  function showCreatedMeta(noVal, idVal) {
    const box = document.getElementById(cfg.metaBoxId);
    const noEl = document.getElementById(cfg.noElId);
    const idEl = document.getElementById(cfg.idElId);
    if (!box || !noEl || !idEl) return;

    noEl.textContent = noVal ?? "—";
    idEl.textContent = idVal ?? "—";
    box.style.display = "block";
  }

  window[cfg.toggleFnName] = function (forceState) {
    const wrap = getWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    wrap.style.display = nextOpen ? "flex" : "none";
    if (nextOpen) centerModal(wrap);
  };

  document.addEventListener("submit", (e) => {
    const form = getForm();
    if (!form || e.target !== form) return;
    e.preventDefault();

    const payload = cfg.buildPayload();
    if (!payload) return;

    const socket = getSocket();
    if (socket && typeof socket.emit === "function") {
      socket.emit(cfg.socketEvent, payload, (res) => {
        if (res?.ok) {
          showCreatedMeta(res.id, res[cfg.idResponseKey]);
          if (res.data && cfg.currentGlobalKey) {
            window[cfg.currentGlobalKey] = res.data;
          }
          const listWrap = document.getElementById(cfg.listWrapId);
          if (listWrap?.classList.contains("is-open") && typeof window[cfg.refreshListFnName] === "function") {
            window[cfg.refreshListFnName]();
          }
        } else {
          console.error(`[${cfg.socketEvent}] 登録失敗:`, res?.message);
        }
      });
    } else if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: cfg.socketEvent, payload }));
    }
  });
}

const readTrim = (id) => (document.getElementById(id)?.value || "").trim();
const readNull = (id) => {
  const v = readTrim(id);
  return v === "" ? null : v;
};
const readNumOrNull = (id) => {
  const v = readTrim(id);
  if (v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
};

registerMediaCreateForm({
  wrapId: "wikiCreateAppWrap",
  formId: "wikiCreateAppForm",
  toggleFnName: "toggleNewAppForm",
  metaBoxId: "wikiCreatedAppMetaBox",
  noElId: "createdAppNo",
  idElId: "createdAppId",
  socketEvent: "create_app",
  idResponseKey: "app_id",
  currentGlobalKey: "currentWikiApp",
  listWrapId: "wikiAppListWrap",
  refreshListFnName: "requestWikiAppList",
  buildPayload: () => {
    const title = readTrim("appTitle");
    if (!title) return null;
    return {
      title,
      category: readNull("appCategory"),
      app_url: readNull("appUrl"),
      summary: readNull("appSummary"),
      is_public: Number(document.getElementById("appPublic")?.value ?? 1),
    };
  },
});

registerMediaCreateForm({
  wrapId: "wikiCreateBookWrap",
  formId: "wikiCreateBookForm",
  toggleFnName: "toggleNewBookForm",
  metaBoxId: "wikiCreatedBookMetaBox",
  noElId: "createdBookNo",
  idElId: "createdBookId",
  socketEvent: "create_book",
  idResponseKey: "book_id",
  currentGlobalKey: "currentWikiBook",
  listWrapId: "wikiBookListWrap",
  refreshListFnName: "requestWikiBookList",
  buildPayload: () => {
    const title = readTrim("bookTitle");
    if (!title) return null;
    return {
      title,
      author: readNull("bookAuthor"),
      category: readNull("bookCategory"),
      summary: readNull("bookSummary"),
      is_public: Number(document.getElementById("bookPublic")?.value ?? 1),
    };
  },
});

registerMediaCreateForm({
  wrapId: "wikiCreateGameWrap",
  formId: "wikiCreateGameForm",
  toggleFnName: "toggleNewGameForm",
  metaBoxId: "wikiCreatedGameMetaBox",
  noElId: "createdGameNo",
  idElId: "createdGameId",
  socketEvent: "create_game",
  idResponseKey: "game_id",
  currentGlobalKey: "currentWikiGame",
  listWrapId: "wikiGameListWrap",
  refreshListFnName: "requestWikiGameList",
  buildPayload: () => {
    const title = readTrim("gameTitle");
    if (!title) return null;
    return {
      title,
      genre: readNull("gameGenre"),
      game_url: readNull("gameUrl"),
      summary: readNull("gameSummary"),
      is_public: Number(document.getElementById("gamePublic")?.value ?? 1),
    };
  },
});

registerMediaCreateForm({
  wrapId: "wikiCreateVideoWrap",
  formId: "wikiCreateVideoForm",
  toggleFnName: "toggleNewVideoForm",
  metaBoxId: "wikiCreatedVideoMetaBox",
  noElId: "createdVideoNo",
  idElId: "createdVideoId",
  socketEvent: "create_video",
  idResponseKey: "video_id",
  currentGlobalKey: "currentWikiVideo",
  listWrapId: "wikiVideoListWrap",
  refreshListFnName: "requestWikiVideoList",
  buildPayload: () => {
    const title = readTrim("videoTitle");
    if (!title) return null;
    return {
      title,
      category: readNull("videoCategory"),
      tag: readNull("videoTag"),
      video_url: readNull("videoUrl"),
      duration_sec: readNumOrNull("videoDuration"),
      is_public: Number(document.getElementById("videoPublic")?.value ?? 1),
    };
  },
});

registerMediaCreateForm({
  wrapId: "wikiCreateMusicWrap",
  formId: "wikiCreateMusicForm",
  toggleFnName: "toggleNewMusicForm",
  metaBoxId: "wikiCreatedMusicMetaBox",
  noElId: "createdMusicNo",
  idElId: "createdMusicId",
  socketEvent: "create_music",
  idResponseKey: "music_id",
  currentGlobalKey: "currentWikiMusic",
  listWrapId: "wikiMusicListWrap",
  refreshListFnName: "requestWikiMusicList",
  buildPayload: () => {
    const title = readTrim("musicTitle");
    if (!title) return null;
    return {
      title,
      artist: readNull("musicArtist"),
      genre: readNull("musicGenre"),
      audio_url: readNull("musicUrl"),
      duration_sec: readNumOrNull("musicDuration"),
      is_public: Number(document.getElementById("musicPublic")?.value ?? 1),
    };
  },
});

(() => {
  const getDiaryWrap = () => document.getElementById("wikiCreateDiaryWrap");
  const getDiaryForm = () => document.getElementById("wikiCreateDiaryForm");

  function getTodayLocalDateStr() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  function showCreatedDiaryMeta(diaryNo, diaryId) {
    const box = document.getElementById("wikiCreatedDiaryMetaBox");
    const noEl = document.getElementById("createdDiaryNo");
    const idEl = document.getElementById("createdDiaryId");
    if (!box || !noEl || !idEl) return;

    noEl.textContent = diaryNo ?? "—";
    idEl.textContent = diaryId ?? "—";
    box.style.display = "block";
  }

  window.toggleNewDiaryForm = function (forceState) {
    const wrap = getDiaryWrap();
    if (!wrap) return;

    const nextOpen =
      typeof forceState === "boolean"
        ? forceState
        : !wrap.classList.contains("is-open");

    wrap.classList.toggle("is-open", nextOpen);
    wrap.style.display = nextOpen ? "flex" : "none";

    if (nextOpen) {
      const dateInput = document.getElementById("diaryDate");
      if (dateInput && !dateInput.value) {
        dateInput.value = getTodayLocalDateStr();
      }
      if (typeof centerModal === "function") {
        centerModal(wrap);
      } else if (typeof window.centerWikiModal === "function") {
        window.centerWikiModal("wikiCreateDiaryWrap");
      }
    }
  };

  document.addEventListener("submit", (e) => {
    const form = getDiaryForm();
    if (!form || e.target !== form) return;
    e.preventDefault();

    const diaryDate = (document.getElementById("diaryDate")?.value || "").trim() || getTodayLocalDateStr();
    const rawTitle = (document.getElementById("diaryTitle")?.value || "").trim();
    const title = rawTitle || `${diaryDate} の日記`;
    const mood = (document.getElementById("diaryMood")?.value || "").trim() || null;
    const body = (document.getElementById("diaryBody")?.value || "").trim();
    const isPublic = Number(document.getElementById("diaryPublic")?.value ?? 0);

    if (!body) return;

    const payload = {
      diary_date: diaryDate,
      title,
      mood,
      body,
      is_public: isPublic,
    };

    const socket =
      typeof getSocket === "function"
        ? getSocket()
        : (window.socket || window.ws || null);

    if (socket && typeof socket.emit === "function") {
      socket.emit("create_diary", payload, (res) => {
        if (res?.ok) {
          showCreatedDiaryMeta(res.id, res.diary_id);
          if (res.data) {
            window.currentWikiDiary = res.data;
          }
          if (
            document.getElementById("wikiDiaryListWrap")?.classList.contains("is-open") &&
            typeof window.requestWikiDiaryList === "function"
          ) {
            window.requestWikiDiaryList();
          }
        } else {
          console.error("[DIARY] 登録失敗:", res?.message);
        }
      });
    } else if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "create_diary", payload }));
    }
  });
})();

// ============================================================
// 🔗 リンクボタンのオンマウスURLポップアップ制御（https:// 補完なし）
// ============================================================
(function initLinkUrlPopover() {
  if (window.__acLinkUrlPopoverInitialized) return;
  window.__acLinkUrlPopoverInitialized = true;

  const LINK_SELECTOR = '#purpose-blocks-wrap a.purpose-link-block, #ac-wiki-hero-search a[href]';

  function stripNativeTitles(root = document) {
    root.querySelectorAll('#purpose-blocks-wrap a.purpose-link-block[title], #ac-wiki-hero-search a[title]').forEach((el) => {
      if (!el.dataset.origTitle) {
        el.dataset.origTitle = el.getAttribute('title') || '';
      }
      el.removeAttribute('title');
    });
  }

  stripNativeTitles();

  let popover = document.getElementById('ac-url-popover');
  if (!popover) {
    popover = document.createElement('div');
    popover.id = 'ac-url-popover';
    popover.setAttribute('role', 'tooltip');
    popover.innerHTML = `
      <div class="ac-url-pop-head">
        <span class="ac-url-pop-title"></span>
        <span class="ac-url-pop-badge">LINK URL</span>
      </div>
      <div class="ac-url-pop-url"></div>
    `;
    document.body.appendChild(popover);
  }

  const titleEl = popover.querySelector('.ac-url-pop-title');
  const badgeEl = popover.querySelector('.ac-url-pop-badge');
  const urlEl = popover.querySelector('.ac-url-pop-url');

  let activeLink = null;

  function formatDisplayUrl(rawHref) {
    const trimmed = (rawHref || '').trim();
    if (!trimmed || trimmed === '#' || /^\/+$/.test(trimmed)) {
      return { display: 'リンク先URL未設定', isEmpty: true };
    }
    return { display: trimmed, isEmpty: false };
  }

  function positionPopover(clientX, clientY) {
    const offset = 12;
    const rect = popover.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = clientX + offset;
    let top = clientY + offset;

    if (left + rect.width > vw - 10) {
      left = Math.max(10, clientX - rect.width - offset);
    }
    if (top + rect.height > vh - 10) {
      top = Math.max(10, clientY - rect.height - offset);
    }

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }

  function showPopoverForLink(linkEl, clientX, clientY) {
    if (!linkEl) return;

    if (linkEl.hasAttribute('title')) {
      if (!linkEl.dataset.origTitle) {
        linkEl.dataset.origTitle = linkEl.getAttribute('title') || '';
      }
      linkEl.removeAttribute('title');
    }

    const rawHref = linkEl.getAttribute('href') || '';
    const { display, isEmpty } = formatDisplayUrl(rawHref);

    const labelText =
      linkEl.querySelector('.purpose-link-label')?.textContent?.trim() ||
      linkEl.dataset.origTitle?.trim() ||
      linkEl.textContent?.trim() ||
      'リンク';

    titleEl.textContent = labelText;
    badgeEl.textContent = isEmpty ? 'UNSET' : 'URL';
    urlEl.textContent = display;
    popover.classList.toggle('is-empty', isEmpty);
    popover.classList.add('is-visible');

    if (typeof clientX === 'number' && typeof clientY === 'number') {
      positionPopover(clientX, clientY);
    } else {
      const r = linkEl.getBoundingClientRect();
      positionPopover(r.left + r.width / 2, r.bottom);
    }
  }

  function hidePopover() {
    activeLink = null;
    popover.classList.remove('is-visible');
  }

  document.addEventListener('pointerover', (e) => {
    const link = e.target.closest(LINK_SELECTOR);
    if (!link) return;
    activeLink = link;
    showPopoverForLink(link, e.clientX, e.clientY);
  });

  document.addEventListener('pointermove', (e) => {
    if (!activeLink) return;
    if (!e.target.closest || e.target.closest(LINK_SELECTOR) !== activeLink) return;
    positionPopover(e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    if (!activeLink) return;
    const related = e.relatedTarget;
    if (related && activeLink.contains(related)) return;
    hidePopover();
  });

  document.addEventListener('focusin', (e) => {
    const link = e.target.closest(LINK_SELECTOR);
    if (!link) return;
    activeLink = link;
    showPopoverForLink(link);
  });

  document.addEventListener('focusout', (e) => {
    if (e.target.closest && e.target.closest(LINK_SELECTOR) === activeLink) {
      hidePopover();
    }
  });

  window.addEventListener('scroll', hidePopover, { passive: true, capture: true });
  window.addEventListener('blur', hidePopover);
})();

// ============================================================
// 📰 ログイン画面タブ切り替え（ログイン / 今日の新聞 / ランキング）
// ============================================================
function switchLoginOverlayTab(tabName = 'login') {
  const validTabs = ['login', 'news', 'ranking'];
  const currentTab = validTabs.includes(tabName) ? tabName : 'login';

  const isLogin = currentTab === 'login';
  const isNews = currentTab === 'news';
  const isRanking = currentTab === 'ranking';

  const loginBtn = document.getElementById('tab-btn-login');
  const newsBtn = document.getElementById('tab-btn-news');
  const rankingBtn = document.getElementById('tab-btn-ranking');

  const loginPanel = document.getElementById('login-tab-panel-login');
  const newsPanel = document.getElementById('login-tab-panel-news');
  const rankingPanel = document.getElementById('login-tab-panel-ranking');

  const descEl = document.getElementById('form-mode-desc');
  const dateEl = document.getElementById('ac-today-newspaper-date');

  if (loginBtn) {
    loginBtn.classList.toggle('is-active', isLogin);
    loginBtn.setAttribute('aria-selected', String(isLogin));
  }
  if (newsBtn) {
    newsBtn.classList.toggle('is-active', isNews);
    newsBtn.setAttribute('aria-selected', String(isNews));
  }
  if (rankingBtn) {
    rankingBtn.classList.toggle('is-active', isRanking);
    rankingBtn.setAttribute('aria-selected', String(isRanking));
  }

  if (loginPanel) {
    loginPanel.hidden = !isLogin;
  }
  if (newsPanel) {
    newsPanel.hidden = !isNews;
  }
  if (rankingPanel) {
    rankingPanel.hidden = !isRanking;
  }

  if (descEl) {
    if (isNews) {
      descEl.textContent = "TODAY'S VILLAGE NEWSPAPER";
    } else if (isRanking) {
      descEl.textContent = 'VILLAGE RANKING';
    } else {
      descEl.textContent = 'WELCOME TO THE VILLAGE GATE';
    }
  }

  if (isNews && dateEl) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const w = weekdays[now.getDay()];
    dateEl.textContent = `${y}年${m}月${d}日（${w}）号`;
  }
}