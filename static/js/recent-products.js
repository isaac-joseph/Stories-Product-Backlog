// Recently visited product tracking

export function getRecentProducts(uid) {

    if (!uid) return [];

    try {

        const stored = JSON.parse(
            localStorage.getItem(`storiesRecentProducts_${uid}`) || "[]"
        );

        return Array.isArray(stored) ? stored : [];

    } catch {
        return [];
    }

}

export function recordProductVisit(uid, projectId) {

    if (!uid || !projectId) return;

    let recent = getRecentProducts(uid);

    // Remove previous entry for this product
    recent = recent.filter(product => product.id !== projectId);

    // Add the latest visit at the top
    recent.unshift({
        id: projectId,
        visitedAt: Date.now()
    });

    // Keep the latest five products
    recent = recent.slice(0, 5);

    localStorage.setItem(
        `storiesRecentProducts_${uid}`,
        JSON.stringify(recent)
    );

}
