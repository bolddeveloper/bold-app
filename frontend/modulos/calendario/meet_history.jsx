import {useEffect, useState} from "react";
import {http} from "../core/http_client.js";
import "./meet_history.css";

const root = "/api/v2/workspace/meet-history/";
const format = new Intl.DateTimeFormat("es", {dateStyle:"short", timeStyle:"short"});

function Reference({row, refresh}) {
    const [editing, setEditing] = useState(false), [value, setValue] = useState(row.reference);
    const [busy, setBusy] = useState(false), [error, setError] = useState("");
    async function save(event) {
        event.preventDefault();
        if (busy) return;
        setBusy(true); setError("");
        try {
            await http.request(root + row.id + "/reference/", {method:"PATCH", body:{reference:value, revision:row.revision}});
            refresh();
        } catch (problem) {
            if ([401,403].includes(problem.status)) refresh();
            else setError(problem.fields?.detail || "No se pudo guardar la referencia.");
        } finally {setBusy(false);}
    }
    return editing ? <form onSubmit={save}><label>Cliente o proyecto<input value={value} maxLength={160} onChange={e => setValue(e.target.value)}/></label>
        <button disabled={busy}>Guardar</button><button type="button" disabled={busy} onClick={() => setEditing(false)}>Cancelar</button>
        {error && <p role="alert">{error}</p>}</form> :
        <button onClick={() => setEditing(true)}>{row.reference || "Añadir referencia"}</button>;
}

export default function MeetHistory() {
    const [page, setPage] = useState(1), [search, setSearch] = useState(""), [filter, setFilter] = useState("");
    const [data, setData] = useState(null), [error, setError] = useState(""), [revision, setRevision] = useState(0);
    const refresh = () => {setData(null); setRevision(value => value+1);};
    useEffect(() => {
        const controller = new AbortController();
        setData(null); setError("");
        http.request(root + "?" + new URLSearchParams({page, search:filter}), {cache:"no-store", signal:controller.signal})
            .then(result => {if (!controller.signal.aborted) setData(result);})
            .catch(problem => {if (!controller.signal.aborted) setError(problem.fields?.detail || "No se pudo cargar el registro.");});
        return () => controller.abort();
    }, [page, filter, revision]);
    useEffect(() => {
        window.addEventListener("bold:permissions-revision", refresh);
        return () => window.removeEventListener("bold:permissions-revision", refresh);
    }, []);
    return <section className="meet_history" aria-label="Registro de reuniones de Meet">
        <header><h2>Registro de Meet</h2><button onClick={refresh}>Actualizar</button></header>
        <p>Reuniones finalizadas de empleados que autorizaron el registro. Las horas se muestran en tu zona local.</p>
        <form onSubmit={e => {e.preventDefault(); setFilter(search.trim()); setPage(1);}}>
            <label>Buscar por empleado, cliente o proyecto<input type="search" maxLength={160} value={search} onChange={e => setSearch(e.target.value)}/></label>
            <button>Buscar</button>
        </form>
        {error ? <p role="alert">{error}</p> : !data ? <p role="status">Cargando registro…</p> : <>
            {!data.count && <p>Aún no hay reuniones para esta consulta.</p>}
            <ul>{data.results.map(row => <li key={row.id}><strong>{row.organizer}</strong>
                <div>{format.format(new Date(row.started))} – {format.format(new Date(row.ended))}</div>
                <div>{Math.round((Date.parse(row.ended)-Date.parse(row.started))/60000)} min · {row.multiple_participants === null ? "Asistencia sin confirmar" : row.multiple_participants ? "Varios participantes" : "Un participante"}</div>
                <Reference row={row} refresh={refresh}/></li>)}</ul>
            {(data.next || data.previous) && <nav aria-label="Páginas del registro"><button disabled={!data.previous} onClick={() => setPage(page-1)}>Anterior</button> Página {page} <button disabled={!data.next} onClick={() => setPage(page+1)}>Siguiente</button></nav>}
        </>}
    </section>;
}
