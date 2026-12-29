import test from "node:test";
import assert from "node:assert/strict";
import {filterHierarchy, hierarchy, searchKey} from "./hierarchy.js";

test("La jefatura depende de la plaza, aunque cambie de unidad o esté vacante", () => {
    const {nodes, roots} = hierarchy([
        {id: 1, unit: "A", occupant_name: "José", reports_to_position: 0},
        {id: 0, unit: "B", occupied: false, reports_to_position: "2"},
        {id: 2, unit: "B", reports_to_position: null},
        {id: 3, unit: "A", reports_to_position: null},
    ]);
    assert.deepEqual(roots.map(node => node.id), ["2", "3"]);
    assert.equal(nodes.get("2").children[0].children[0].id, "1");
    const {hits, visible} = filterHierarchy(nodes, row => searchKey(row.occupant_name) === "jose");
    assert.deepEqual([...hits], ["1"]);
    assert.deepEqual([...visible], ["1", "0", "2"]);
});

test("Las referencias incompletas o circulares se muestran una sola vez y sin jefaturas inventadas", () => {
    const {nodes, roots} = hierarchy([1,0,2,8,1].map((parent_unit, id) => ({id, parent_unit})), "parent_unit");
    assert.equal(roots.length, 4);
    assert.ok(roots.every(root => root.issue && !root.parent));
    assert.equal(nodes.get("4").parent.id, "1");
    assert.equal(filterHierarchy(nodes, () => true).visible.size, 5);
});
