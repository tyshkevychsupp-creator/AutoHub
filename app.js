// ============================================================
// app.js — точка входу: підключення подій і ініціалізація
// ============================================================

// ---------- Логотип / повернення на головну ----------

if (Dom.logoHomeBtn) {
    Dom.logoHomeBtn.addEventListener("click", () => {
        Dom.brandSearch.value                  = "";
        Dom.clearSearch.style.display          = "none";
        Dom.infoCard.style.display             = "none";
        Dom.searchSuggestions.style.display    = "none";
        Dom.CampResultsContainer.style.display = "none";
        State.currentlySelectedBrand           = "";
        State.currentReportData                = [];
        State.exportDataArray                  = null;
        if (Dom.feedbackFormBlock) {
            Dom.feedbackFormBlock.style.display = "none";
            syncFeedbackBrandField();
        }
        if (Dom.historyContainer) Dom.historyContainer.style.display = "block";
        if (Dom.dbChangesLog) {
            Dom.dbChangesLog.style.display = "none";
        }
        if (Dom.changeLogFilters) {
            Dom.changeLogFilters.style.display = "none";
        }
        if (Dom.syncCollapseText) {
            Dom.syncCollapseText.classList.remove("expanded");
        }
        State.isSyncBlockCollapsed = true;
        State.changeLogFilter = "all";
        updateChangeFilterButtons();
        saveExtensionState();
    });
}

// ---------- Згортання блоків ----------

if (Dom.syncToggleHeader && Dom.dbChangesLog) {
    Dom.syncToggleHeader.addEventListener("click", () => {
        const expanded = Dom.dbChangesLog.style.display !== "flex" && Dom.dbChangesLog.style.display !== "block";
        Dom.dbChangesLog.style.display = expanded ? "flex" : "none";
        Dom.syncCollapseText.classList.toggle("expanded", expanded);
        State.isSyncBlockCollapsed = !expanded;
        syncChangeLogFiltersVisibility();
    });
}

if (Dom.requestToggleHeader && Dom.requestChangesLog) {
    Dom.requestToggleHeader.addEventListener("click", () => {
        if (Dom.requestChangesLog.style.display === "none" || !Dom.requestChangesLog.style.display) {
            Dom.requestChangesLog.style.display = "flex";
            Dom.requestCollapseText.innerText   = "[Згорнути]";
            State.isRequestBlockCollapsed       = false;
        } else {
            Dom.requestChangesLog.style.display = "none";
            Dom.requestCollapseText.innerText   = "[Розгорнути]";
            State.isRequestBlockCollapsed       = true;
        }
    });
}

// ---------- Скачати лог ----------

if (Dom.downloadLogBtn) {
    Dom.downloadLogBtn.addEventListener("click", e => {
        e.stopPropagation();
        downloadChangesHistory();
    });
}

if (Dom.syncRefreshBtn) {
    Dom.syncRefreshBtn.addEventListener("click", async e => {
        e.stopPropagation();
        await refreshDatabaseRemote();
    });
}

// ---------- Пошук ----------

Dom.brandSearch.addEventListener("input", () => {
    const val = Dom.brandSearch.value.trim();
    Dom.clearSearch.style.display = val ? "flex" : "none";

    if (!val) {
        Dom.infoCard.style.display            = "none";
        Dom.searchSuggestions.style.display   = "none";
        State.currentlySelectedBrand          = "";
        if (Dom.historyContainer) Dom.historyContainer.style.display = "block";
        Dom.CampResultsContainer.style.display = "none";
        syncFeedbackBrandField();
        saveExtensionState();
        return;
    }

    const sug = getFilteredSuggestions(val);
    if (sug.length > 0) {
        Dom.searchSuggestions.innerHTML = "";
        sug.forEach(item => {
            const div    = document.createElement("div");
            div.className = "suggestion-item";
            div.innerHTML = `<span style="font-weight:600;">${item.displayName}</span><span class="search-reason-badge">${item.reason}</span>`;
            div.addEventListener("click", () => {
                Dom.brandSearch.value               = item.brand.fullName;
                Dom.searchSuggestions.style.display = "none";
                showBrandInfo(item.brand);
            });
            Dom.searchSuggestions.appendChild(div);
        });
        Dom.searchSuggestions.style.display = "block";
    } else {
        Dom.searchSuggestions.style.display = "none";
        Dom.infoCard.style.display = "none";
    }
});

Dom.brandSearch.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const val = Dom.brandSearch.value.trim();
    if (!val) return;
    const matches = getFilteredSuggestions(val);
    if (matches.length > 0) {
        Dom.searchSuggestions.style.display = "none";
        Dom.brandSearch.value = matches[0].brand.fullName;
        showBrandInfo(matches[0].brand);
    }
});

Dom.clearSearch.addEventListener("click", () => {
    Dom.brandSearch.value                  = "";
    Dom.clearSearch.style.display          = "none";
    Dom.infoCard.style.display             = "none";
    Dom.searchSuggestions.style.display    = "none";
    Dom.CampResultsContainer.style.display = "none";
    State.currentlySelectedBrand           = "";
    State.currentReportData                = [];
    State.exportDataArray                  = null;
    if (Dom.feedbackFormBlock) Dom.feedbackFormBlock.style.display = "none";
    if (Dom.historyContainer)  Dom.historyContainer.style.display  = "block";
    syncFeedbackBrandField();
    saveExtensionState();
});


document.addEventListener("click", e => {
    if (!e.target.closest(".search-container")) Dom.searchSuggestions.style.display = "none";
    if (Dom.feedbackBrandSuggestions && !e.target.closest("#feedbackBrandInput"))
        Dom.feedbackBrandSuggestions.style.display = "none";
});

// ---------- Кнопка експорту ----------

if (Dom.exportBtn) {
    Dom.exportBtn.addEventListener("click", () => {
        if (State.isExcelArrayExport && State.exportDataArray) {
            downloadCurrentExcel();
        } else {
            if (!State.currentReportData || State.currentReportData.length === 0)
                return alert("Немає даних.");
            downloadReportFromJson(State.currentReportData);
        }
    });
}

// ---------- Ініціалізація підмодулів ----------

initFileUpload();
initColumnSelector();
initFeedbackForm();
if (typeof window !== "undefined" && typeof window.initChangeLogFilters === "function") {
    window.initChangeLogFilters();
}

// ---------- DOMContentLoaded ----------

document.addEventListener("DOMContentLoaded", async () => {
    // Ensure change-log filter defaults to 'all' on each popup open
    State.changeLogFilter = "all";
    updateChangeFilterButtons();
    await loadDatabase();
    if (Dom.dbChangesLog)    Dom.dbChangesLog.style.display = "none";
    if (Dom.syncCollapseText) Dom.syncCollapseText.classList.remove("expanded");

    chrome.storage.local.get(["savedManagerText", "extensionState"], result => {
        if (result?.savedManagerText && Dom.feedbackManager) {
            Dom.feedbackManager.value = result.savedManagerText;
            fetchUserRequests();
        }

        if (result?.extensionState) {
            const state = result.extensionState;
            Dom.brandSearch.value = state.searchValue || "";
            if (Dom.brandSearch.value) Dom.clearSearch.style.display = "flex";
            State.currentlySelectedBrand = state.currentlySelectedBrand || "";
            State.exportDataArray        = state.exportDataArray        || null;
            State.isExcelArrayExport     = state.isExcelArrayExport     || false;
            State.currentReportData      = state.currentReportData      || [];
            if (state.resultsTitleText && Dom.resultsTitle)
                Dom.resultsTitle.innerText = state.resultsTitleText;
            if (state.infoCardVisible && Dom.brandSearch.value.trim()) {
                const matches = getFilteredSuggestions(Dom.brandSearch.value.trim());
                if (matches.length > 0) showBrandInfo(matches[0].brand);
            }
        }
        syncFeedbackBrandField();
    });
});
