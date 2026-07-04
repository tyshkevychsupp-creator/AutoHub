// ============================================================
// excel.js — генерація та завантаження XLSX-файлів
// ============================================================

function downloadBlob(blob, filename) {
    const reader = new FileReader();
    reader.onloadend = () => chrome.downloads.download({ url: reader.result, filename });
    reader.readAsDataURL(blob);
}

function makeXlsxBlob(sheetData, sheetName, colWidths) {
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    const workbook  = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    if (colWidths) worksheet["!cols"] = colWidths;
    const buf = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function downloadCurrentExcel() {
    if (!State.exportDataArray || State.exportDataArray.length === 0) return;
    try {
        const colWidths = State.exportDataArray[0].map(() => ({ wch: 22 }));
        const blob      = makeXlsxBlob(State.exportDataArray, "Звіт", colWidths);
        const ts        = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
        downloadBlob(blob, `AutoBrands_Report_${ts}.xlsx`);
    } catch {
        alert("Помилка генерації Excel.");
    }
}

function downloadReportFromJson(reportData) {
    try {
        const rows = reportData.map(b => ({
            "Ключ":                   b.key            || "-",
            "Бренд":                  b.fullName        || "-",
            "Юр. особа (Enterprise)": b.enterpriseName  || "-",
            "Префікс (1С)":           b.prefix          || "-",
            "Країна":                 b.country          || "-",
            "Тип запчастини":         b.typeofsparepart  || "-",
            "Статус бренду":          b.status           || "-",
            "Серія":                  b.series           || "-",
            "Додаткова інформація":   b.additionalInfo   || "-",
            "Опис (ua)":              b.descriptionUa    || "-",
        }));
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook  = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Звіт");
        const buf  = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
        const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const ts   = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
        downloadBlob(blob, `AutoBrands_Report_${ts}.xlsx`);
    } catch {
        alert("Помилка генерації Excel.");
    }
}

function downloadChangesHistory() {
    chrome.storage.local.get(["savedChangesHistory"], result => {
        const historyList = result.savedChangesHistory || [];
        if (historyList.length === 0) return alert("Кеш оновлень порожній.");

        const excelRows = [["Дата та час", "Тип події", "Бренд", "Деталі змін"]];
        historyList.forEach(item => {
            const typeText = item.type === "added" ? "Додано" : (item.type === "modified" ? "Змінено" : "Видалено");
            let detailsText = "";
            if (item.type === "modified" && item.details) {
                detailsText = item.details.map(d => `${d.field}: "${d.old}" -> "${d.new}"`).join(" | ");
            } else {
                detailsText = item.type === "added" ? "Внесено до бази" : "Видалено з таблиці";
            }
            excelRows.push([formatDateTime(item.timestamp), typeText, item.name || "-", detailsText]);
        });

        try {
            const colWidths = [{ wch: 15 }, { wch: 12 }, { wch: 20 }, { wch: 60 }];
            const blob      = makeXlsxBlob(excelRows, "Історія", colWidths);
            downloadBlob(blob, `AutoBrands_History_${Date.now()}.xlsx`);
        } catch {
            alert("Помилка генерації Excel.");
        }
    });
}
