// ============================================================
// feedback.js — форма запиту, відправка, підвантаження запитів
// ============================================================

async function fetchUserRequests() {
    chrome.storage.local.get(["savedManagerText", "cachedRequests"], async res => {
        const manager = res.savedManagerText;
        if (!manager) {
            if (Dom.requestCount)       Dom.requestCount.innerText = "0";
            if (Dom.requestChangesLog)  Dom.requestChangesLog.innerHTML = "";
            return;
        }
        if (res.cachedRequests) renderRequestsLog(res.cachedRequests);

        try {
            const response = await fetch(`${WEB_APP_URL}?manager=${encodeURIComponent(manager)}`);
            const requests = await response.json();
            const filtered = filterOldDoneRequests(requests);
            chrome.storage.local.set({ cachedRequests: filtered });
            renderRequestsLog(filtered);
        } catch (e) {
            console.error("Помилка завантаження запитів", e);
        }
    });
}

function initFeedbackForm() {
    if (Dom.toggleFeedbackBtn) {
        Dom.toggleFeedbackBtn.addEventListener("click", () => {
            if (Dom.feedbackFormBlock.style.display === "none" || !Dom.feedbackFormBlock.style.display) {
                Dom.feedbackFormBlock.style.display = "flex";
                syncFeedbackBrandField();
            } else {
                Dom.feedbackFormBlock.style.display = "none";
            }
        });
    }

    if (Dom.feedbackBrandInput && Dom.feedbackBrandSuggestions) {
        Dom.feedbackBrandInput.addEventListener("input", () => {
            const val = Dom.feedbackBrandInput.value.trim();
            if (!val) { Dom.feedbackBrandSuggestions.style.display = "none"; return; }
            const sug = getFilteredSuggestions(val);
            if (sug.length > 0) {
                Dom.feedbackBrandSuggestions.innerHTML = "";
                sug.forEach(item => {
                    const div    = document.createElement("div");
                    div.className = "suggestion-item";
                    div.innerHTML = `<span style="font-weight:600;">${item.displayName}</span><span class="search-reason-badge">${item.reason}</span>`;
                    div.addEventListener("click", () => {
                        Dom.feedbackBrandInput.value = item.brand.fullName;
                        Dom.feedbackBrandSuggestions.style.display = "none";
                    });
                    Dom.feedbackBrandSuggestions.appendChild(div);
                });
                Dom.feedbackBrandSuggestions.style.display = "block";
            } else {
                Dom.feedbackBrandSuggestions.style.display = "none";
            }
        });

        Dom.feedbackBrandInput.addEventListener("keydown", e => {
            if (e.key !== "Enter") return;
            const val = Dom.feedbackBrandInput.value.trim();
            if (!val) return;
            const matches = getFilteredSuggestions(val);
            if (matches.length > 0) {
                Dom.feedbackBrandInput.value = matches[0].brand.fullName;
                Dom.feedbackBrandSuggestions.style.display = "none";
            }
        });
    }

    if (Dom.feedbackManager) {
        Dom.feedbackManager.addEventListener("input", () => {
            chrome.storage.local.set({ savedManagerText: Dom.feedbackManager.value });
            fetchUserRequests();
        });
    }

    if (Dom.submitFeedbackBtn) {
        Dom.submitFeedbackBtn.addEventListener("click", async () => {
            const brand    = Dom.feedbackBrandInput.value.trim() || "Загальне питання / Інше";
            const category = Dom.feedbackCategory.value;
            const msg      = Dom.feedbackMessage.value.trim();
            const manager  = Dom.feedbackManager.value.trim();

            if (!msg)     return alert("Будь ласка, введіть опис проблеми.");
            if (!manager) return alert("Будь ласка, вкажіть Контент-менеджера.");

            Dom.submitFeedbackBtn.disabled  = true;
            Dom.submitFeedbackBtn.innerText = "Надсилання...";

            const now     = new Date();
            const dateStr = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`;
            const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

            try {
                const response = await fetch(WEB_APP_URL, {
                    method:  "POST",
                    mode:    "cors",
                    headers: { "Content-Type": "text/plain" },
                    body:    JSON.stringify({ date: dateStr, time: timeStr, brandName: brand, category, message: msg, manager }),
                });
                const r = await response.json();
                if (r.status === "success") {
                    alert("Запит успішно надіслано!");
                    Dom.feedbackMessage.value         = "";
                    Dom.feedbackBrandInput.value      = "";
                    Dom.feedbackBrandInput.disabled   = false;
                    Dom.feedbackCategory.selectedIndex = 0;
                    Dom.feedbackFormBlock.style.display = "none";
                    fetchUserRequests();
                } else {
                    alert("Помилка: " + r.error);
                }
            } catch {
                alert("Помилка мережі при відправці.");
            } finally {
                Dom.submitFeedbackBtn.disabled  = false;
                Dom.submitFeedbackBtn.innerText = "Надіслати";
            }
        });
    }
}
