// ============================================================
// search.js — фільтрація підказок і пошук бренду за ключем
// ============================================================

function getFilteredSuggestions(query) {
    if (!query) return [];
    const q       = query.trim().toUpperCase();
    const results = [];

    State.uniqueBrandsList.forEach(b => {
        if (b.prefix && b.prefix.toUpperCase().includes(q)) {
            results.push({ brand: b, displayName: `${b.fullName} (${b.prefix})`, reason: "Префікс" });
            return;
        }
        if (b.fullName && b.fullName.toUpperCase().includes(q)) {
            results.push({ brand: b, displayName: b.fullName, reason: "Назва" });
            return;
        }
        if (b.synonyms) {
            const mSyn = b.synonyms.split(",").map(s => s.trim()).find(syn => syn.toUpperCase().includes(q));
            if (mSyn) results.push({ brand: b, displayName: `${b.fullName} [${mSyn}]`, reason: "Синонім" });
        }
    });

    return results.slice(0, 5);
}

function findBrandWithReason(searchKey) {
    const upper = searchKey.toUpperCase().trim();
    if (!upper) return null;

    for (const b of State.uniqueBrandsList) {
        if (b.fullName && b.fullName.toUpperCase().trim() === upper)
            return { brand: b, reason: "Назва бренду" };
    }
    for (const b of State.uniqueBrandsList) {
        if (b.prefix && b.prefix.toUpperCase().trim() === upper)
            return { brand: b, reason: "Префікс" };
    }
    for (const b of State.uniqueBrandsList) {
        if (b.key && b.key.toUpperCase().trim() === upper)
            return { brand: b, reason: "Ключ / код" };
    }
    for (const b of State.uniqueBrandsList) {
        if (b.synonyms) {
            const synonyms = b.synonyms.split(",").map(s => s.trim().toUpperCase());
            if (synonyms.includes(upper)) return { brand: b, reason: "Синонім" };
        }
    }
    return null;
}
