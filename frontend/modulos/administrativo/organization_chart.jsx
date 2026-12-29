import {useEffect, useMemo, useRef, useState} from "react";
import {ArrowUpRight, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, LockKeyhole, Network, Pencil, Search, UserRound, X} from "lucide-react";
import {AvatarImage} from "../core/shared/avatar_image.jsx";
import {BoldSelect} from "../core/shared/bold_select.jsx";
import {filterHierarchy, hierarchy, searchKey} from "./hierarchy.js";

const name = row => row.occupant_name || (row.occupied ? "Plaza ocupada" : "Vacante");
const description = row => [name(row), row.role_title, row.unit_name].join(" · ");

export default function OrganizationChart({data, employees, initialPosition, onEmployee, onEdit, onUnit}) {
    const {nodes, roots} = useMemo(() => hierarchy(data.positions), [data.positions]);
    const people = useMemo(() => {
        const lookup = new Map();
        for (const person of employees) for (const job of person.assignments) {
            if (job.is_active && !job.released_at) lookup.set(String(job.position), person);
        }
        return lookup;
    }, [employees]);
    const [query, setQuery] = useState("");
    const [unit, setUnit] = useState("");
    const [status, setStatus] = useState("");
    const [collapsed, setCollapsed] = useState(new Set());
    const [selection, setSelection] = useState(String(initialPosition ?? ""));
    const [jump, setJump] = useState(initialPosition != null);
    const area = useRef(null);
    const detail = useRef(null);
    const vacancies = data.positions.filter(item => !item.occupied).length;
    const term = searchKey(query);
    const filtered = Boolean(term || unit || status);
    const {hits, visible} = filterHierarchy(nodes, row =>
        (!unit || String(row.unit) === unit) && (!status || Boolean(row.occupied) === (status === "occupied"))
        && searchKey(description(row)).includes(term));
    let active = nodes.get(hits.has(selection) ? selection : hits.values().next().value);
    if (!filtered) {
        for (let node = active?.parent; node; node = node.parent) {
            if (collapsed.has(node.id)) active = node;
        }
    }
    const path = new Set();
    for (let node = active?.parent; node; node = node.parent) path.add(node.id);
    const row = active?.row;
    const occupant = item => item.occupied && people.get(String(item.id));
    const person = row && occupant(row);
    const expandable = [...nodes.values()].filter(node => node.children.length);
    const folded = expandable.length > 0 && expandable.every(node => collapsed.has(node.id));

    useEffect(() => {
        if (!jump) return;
        const target = area.current?.querySelector('[aria-pressed="true"]');
        target?.focus({preventScroll: true});
        target?.scrollIntoView({block: "nearest"});
        setJump(false);
    }, [jump]);

    function clear() {
        setQuery(""); setUnit(""); setStatus("");
    }
    function locate(node) {
        clear();
        const next = new Set(collapsed);
        for (let parent = node.parent; parent; parent = parent.parent) next.delete(parent.id);
        setCollapsed(next);
        setSelection(node.id);
        setJump(true);
    }
    function toggle(node) {
        const next = new Set(collapsed);
        if (next.has(node.id)) next.delete(node.id);
        else {
            next.add(node.id);
            if (path.has(node.id)) setSelection(node.id);
        }
        setCollapsed(next);
    }
    function select(node) {
        setSelection(node.id);
        if (detail.current && detail.current.getBoundingClientRect().top >= area.current.getBoundingClientRect().bottom) {
            requestAnimationFrame(() => {
                detail.current?.focus({preventScroll:true});
                detail.current?.scrollIntoView({block:"nearest"});
            });
        } else if (detail.current) detail.current.scrollTop = 0;
    }
    function handleKey(event, node, open) {
        const cards = [...area.current.querySelectorAll(".org_card")];
        const index = cards.indexOf(event.currentTarget);
        const key = event.key;
        if (key === "ArrowRight" && node.children.length && !open) toggle(node);
        else if (key === "ArrowLeft" && open && !filtered) toggle(node);
        else if (key === "ArrowLeft" && node.parent) cards.find(card => card.dataset.node === node.parent.id)?.focus();
        else if (key === "ArrowDown" || (key === "ArrowRight" && open)) cards[index + 1]?.focus();
        else if (key === "ArrowUp") cards[index - 1]?.focus();
        else if (key === "Home") cards[0]?.focus();
        else if (key === "End") cards.at(-1)?.focus();
        else return;
        event.preventDefault();
    }
    function avatar(item) {
        return <span className="org_avatar" aria-hidden="true">{item.occupied
            ? <AvatarImage url={occupant(item)?.account?.avatar_url} initials={name(item).split(/\s+/).slice(0,2).map(word => word[0]).join("")} />
            : <UserRound size={18}/>}</span>;
    }
    function branch(node, depth = 0) {
        if (!visible.has(node.id)) return null;
        const item = node.row;
        const children = node.children.filter(child => visible.has(child.id));
        const open = children.length > 0 && (filtered || !collapsed.has(node.id));
        return <li key={node.id} className={path.has(node.id) ? "org_path" : ""}>
            <div className="org_line">
                {children.length > 0 && !filtered
                    ? <button type="button" className="org_fold" aria-expanded={open}
                        aria-label={(open ? "Contraer " : "Expandir ") + description(item)} onClick={() => toggle(node)}>
                        {open ? <ChevronDown size={17}/> : <ChevronRight size={17}/>}
                    </button> : <span className="org_joint" />}
                <button type="button" className="org_card" data-node={node.id} aria-pressed={node === active}
                    onKeyDown={event => handleKey(event, node, open)} onClick={() => select(node)}>
                    {avatar(item)}
                    <span className="org_identity"><strong>{name(item)}</strong>
                        <span>{item.role_title} · {item.unit_name}</span>
                        {node.issue && <em>{node.issue}</em>}
                    </span>
                    {item.is_protected && <LockKeyhole aria-label="Protegida" size={15}/>}
                    {!!node.children.length && <span className="org_total" aria-label={node.children.length + " plazas a cargo"} title="Plazas a cargo"><Network size={14}/>{node.children.length}</span>}
                </button>
            </div>
            {open && <ul style={{"--indent": depth < 5 ? "var(--step)" : "4px"}}>{children.map(child => branch(child, depth + 1))}</ul>}
        </li>;
    }

    return <section className="org_chart" aria-label="Organigrama por plaza">
        <div className="org_tools">
            <label><Search size={17}/><input type="search" aria-label="Buscar en el organigrama" placeholder="Persona, cargo o unidad"
                value={query} onChange={event => setQuery(event.target.value)}/></label>
            <BoldSelect label="Unidad del organigrama" searchable value={unit} onValueChange={setUnit}
                options={[{value:"", label:"Unidades"}, ...data.units.map(item => ({value:String(item.id), label:item.name}))]}/>
            <BoldSelect label="Ocupación" value={status} onValueChange={setStatus}
                options={[{value:"",label:"Todas las plazas"},{value:"occupied",label:"Ocupadas"},{value:"vacant",label:"Vacantes"}]}/>
        </div>
        <div className="org_board">
            <div className="org_tree">
                <header><strong role="status">{filtered ? hits.size + (hits.size === 1 ? " coincidencia" : " coincidencias") + " · con jefaturas" :
                    nodes.size + (nodes.size === 1 ? " plaza · " : " plazas · ") + vacancies + (vacancies === 1 ? " vacante" : " vacantes")}</strong>
                    {filtered ? <button type="button" onClick={clear}><X size={16}/>Limpiar filtros</button> :
                        !!expandable.length && <button type="button" onClick={() => {
                            if (!folded && active) {
                                let root = active;
                                while (root.parent) root = root.parent;
                                setSelection(root.id);
                            }
                            setCollapsed(new Set(folded ? [] : expandable.map(item => item.id)));
                        }}>{folded ? <ChevronsUpDown size={16}/> : <ChevronsDownUp size={16}/>}{folded ? "Expandir todo" : "Contraer todo"}</button>}
                </header>
                <div className="org_scroll" ref={area}>
                    {hits.size ? <ul aria-label="Relaciones de reporte">{roots.map(node => branch(node))}</ul>
                        : <p className="admin_empty">{nodes.size ? "No hay plazas que coincidan con los filtros." : "Crea la primera plaza para empezar el organigrama."}</p>}
                </div>
            </div>
            {row && <aside ref={detail} tabIndex={-1} className="org_detail" aria-label="Detalle de la plaza">
                <button type="button" className="org_back" onClick={() => setJump(true)}>Volver al árbol</button>
                <header>{avatar(row)}<div><h3>{name(row)}</h3><span>{row.role_title}</span></div></header>
                <div className="org_meta"><span>{row.is_open ? "Abierta" : "Cerrada"}</span>
                    {row.is_protected && <span>Protegida</span>}</div>
                <h4>Unidad</h4>
                <button type="button" onClick={() => onUnit(row.unit)}>{row.unit_name}<ArrowUpRight size={16}/></button>
                <h4>Reporta a</h4>
                {active.parent ? <button type="button" onClick={() => locate(active.parent)}>{description(active.parent.row)}<ChevronRight size={16}/></button>
                    : <span>{active.issue || "Sin jefatura asignada"}</span>}
                <div className="org_commands">
                    {!row.is_protected && <button type="button" className="admin_primary" onClick={() => onEdit(row)}><Pencil size={15}/>Cambiar jefatura</button>}
                    {person && onEmployee && <button type="button" onClick={() => onEmployee(person.id)}><UserRound size={16}/>Ver ficha del empleado</button>}
                    {filtered && <button type="button" onClick={() => locate(active)}><Network size={16}/>Ubicar en el árbol</button>}
                </div>
                <h4>Plazas a cargo · {active.children.length}</h4>
                {active.children.map(child => <button type="button" key={child.id} onClick={() => locate(child)}>
                    {name(child.row)} · {child.row.role_title}<ChevronRight size={16}/></button>)}
            </aside>}
        </div>
    </section>;
}
