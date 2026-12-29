export const searchKey = text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase("es");

// A branch is a position, even if vacant or held by someone with multiple assignments.
export function hierarchy(rows, parentField = "reports_to_position") {
    const nodes = new Map(rows.map(row => [String(row.id), {id: String(row.id), row, children: []}]));
    const roots = [];
    for (const node of nodes.values()) {
        const parent = node.row[parentField];
        if (parent == null || parent === "") continue;
        node.parent = nodes.get(String(parent));
        if (!node.parent) node.issue = "Referencia ausente";
    }
    // Keep inconsistent records visible without inventing reporting links or recursing forever.
    const done = new Set();
    for (const start of nodes.values()) {
        const path = new Set();
        let node = start;
        while (node && !done.has(node)) {
            if (path.has(node)) {
                const cycle = node;
                do {
                    node.issue = "Relación circular";
                    const next = node.parent;
                    node.parent = undefined;
                    node = next;
                } while (node !== cycle);
                break;
            }
            path.add(node);
            node = node.parent;
        }
        path.forEach(item => done.add(item));
    }
    const sorted = [...nodes.values()].sort((a, b) =>
        (a.row.display_order ?? 0) - (b.row.display_order ?? 0) ||
        (a.row.name ?? a.row.unit_name ?? "").localeCompare(b.row.name ?? b.row.unit_name ?? "", "es"));
    for (const node of sorted) (node.parent?.children ?? roots).push(node);
    return {nodes, roots};
}

export function filterHierarchy(nodes, matches) {
    const hits = new Set(), visible = new Set();
    for (const node of nodes.values()) {
        if (!matches(node.row)) continue;
        hits.add(node.id);
        for (let current = node; current && !visible.has(current.id); current = current.parent) visible.add(current.id);
    }
    return {hits, visible};
}
