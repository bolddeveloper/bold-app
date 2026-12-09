import {useCallback, useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, Clock3, FilePenLine, LockKeyhole, RefreshCw, Search, ShieldCheck, Users, Video} from "lucide-react";
import {http} from "../core/http_client.js";
import "./meet_history.css";

const root = "/api/v2/workspace/meet-history/";
const date = new Intl.DateTimeFormat("es", {dateStyle:"medium"});
const time = new Intl.DateTimeFormat("es", {timeStyle:"short"});
const detail = problem => problem.fields?.detail || "La operación no se pudo completar. Inténtalo de nuevo.";
const read = (path, signal) => http.request(root + path, {cache:"no-store", signal});

function Approval({row, act, busy}) {
    const [expanded, setExpanded] = useState(false);
    const [code, setCode] = useState("");
    return <li className="meet_request"><div><strong>{row.name}</strong><small>{row.unit}</small></div>
        {expanded ? <form onSubmit={event => {
            event.preventDefault();
            act("access/" + row.id + "/approve/", "POST", {code});
            setCode("");
        }}><label>Código de tu autenticador<input autoFocus type="password" inputMode="numeric" autoComplete="one-time-code"
            required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value)}/></label>
            <button className="meet_primary" disabled={busy || code.length !== 6}>Autorizar 10 min</button>
            <button type="button" onClick={() => {setExpanded(false); setCode("");}}>Cancelar</button></form>
        : <button disabled={busy} onClick={() => setExpanded(true)}><ShieldCheck/>Revisar solicitud</button>}</li>;
}

function Reference({row, refresh, check}) {
    const [editing, setEditing] = useState(false), [value, setValue] = useState(row.reference);
    const [busy, setBusy] = useState(false), [error, setError] = useState("");
    async function save(event) {
        event.preventDefault();
        setBusy(true); setError("");
        try {
            await http.request(root + row.id + "/reference/", {method:"PATCH", body:{reference:value, revision:row.revision}});
            refresh();
        } catch (problem) {
            if ([401,403].includes(problem.status)) check();
            else setError(detail(problem));
        } finally {setBusy(false);}
    }
    return editing ? <form onSubmit={save}><label>Cliente o proyecto<input autoFocus value={value} maxLength={160} onChange={e => setValue(e.target.value)}/></label>
        <button className="meet_primary" disabled={busy}>Guardar</button><button type="button" disabled={busy} onClick={() => setEditing(false)}>Cancelar</button>
        {error && <p role="alert">{error}</p>}</form> :
        <button className="meet_reference" onClick={() => setEditing(true)}><FilePenLine/>{row.reference || "Añadir referencia"}</button>;
}

function Records({check}) {
    const [page, setPage] = useState(1), [search, setSearch] = useState(""), [filter, setFilter] = useState("");
    const [data, setData] = useState(null), [error, setError] = useState(""), [revision, setRevision] = useState(0);
    const refresh = () => {setData(null); setRevision(value => value + 1);};
    useEffect(() => {
        const controller = new AbortController();
        setData(null); setError("");
        read("?" + new URLSearchParams({page, search:filter}), controller.signal)
            .then(result => {if (!controller.signal.aborted) setData(result);})
            .catch(problem => {
                if (controller.signal.aborted) return;
                if ([401,403].includes(problem.status)) check();
                else setError(detail(problem));
            });
        return () => controller.abort();
    }, [page, filter, revision, check]);
    return <div className="meet_records">
        <form className="meet_search" onSubmit={e => {e.preventDefault(); setFilter(search.trim()); setPage(1);}}>
            <label>Buscar por empleado, cliente o proyecto<span><Search/><input type="search" placeholder="Nombre o referencia" maxLength={160} value={search} onChange={e => setSearch(e.target.value)}/></span></label>
            <button>Buscar</button><button type="button" onClick={refresh} aria-label="Actualizar reuniones"><RefreshCw/></button>
        </form>
        {error ? <p role="alert">{error}</p> : !data ? <p role="status">Cargando reuniones…</p> : <>
            <p className="meet_summary">{data.count === 1 ? "1 reunión" : data.count + " reuniones"} · Hora local</p>
            {!data.count && <p className="meet_empty">{filter ? "Ninguna reunión coincide con la búsqueda." : "Aún no hay reuniones finalizadas en el registro."}</p>}
            <ul>{data.results.map(row => {
                const start = new Date(row.started), end = new Date(row.ended);
                return <li className="meet_record" key={row.id}><div className="meet_date"><Video/><span>{date.format(start)}</span></div>
                    <div className="meet_description"><strong>{row.organizer}</strong><small>{time.format(start)} – {date.format(start) !== date.format(end) && date.format(end) + ", "}{time.format(end)}</small></div>
                    <div className="meet_meta"><span><Clock3/>{Math.round((end-start)/60000)} min</span><span><Users/>{row.multiple_participants === null ? "Asistencia sin confirmar" : row.multiple_participants ? "Varios participantes" : "Un participante"}</span></div>
                    <Reference row={row} refresh={refresh} check={check}/></li>;
            })}</ul>
            {(data.next || data.previous) && <nav aria-label="Páginas del registro"><button disabled={!data.previous} onClick={() => setPage(page-1)}><ArrowLeft/>Anterior</button> Página {page} <button disabled={!data.next} onClick={() => setPage(page+1)}>Siguiente<ArrowRight/></button></nav>}
        </>}
    </div>;
}

export default function MeetHistory() {
    const [access, setAccess] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState(false);
    const version = useRef(0), actionInFlight = useRef(false);
    const apply = (result, started) => setAccess({...result, deadline: started + Math.max(0, Date.parse(result.expires_at) - Date.parse(result.server_time))});
    const check = useCallback(async () => {
        const serial = ++version.current, started = performance.now();
        setAccess(null); setError("");
        try {
            const result = await read("access/");
            if (serial === version.current) apply(result, started);
        } catch (problem) {if (serial === version.current) setError(detail(problem));}
    }, []);
    useEffect(() => {
        check();
        const visibility = () => {
            if (document.hidden) {++version.current; setAccess(null);}
            else check();
        };
        document.addEventListener("visibilitychange", visibility);
        window.addEventListener("pageshow", check);
        window.addEventListener("bold:permissions-revision", check);
        return () => {
            ++version.current;
            document.removeEventListener("visibilitychange", visibility);
            window.removeEventListener("pageshow", check);
            window.removeEventListener("bold:permissions-revision", check);
        };
    }, [check]);
    useEffect(() => {
        if (!access?.expires_at) return;
        const timer = setTimeout(check, Math.max(0, access.deadline - performance.now()));
        return () => clearTimeout(timer);
    }, [access, check]);
    async function act(path, method, body) {
        if (actionInFlight.current) return;
        actionInFlight.current = true;
        const serial = ++version.current, started = performance.now();
        setBusy(true); setError("");
        if (method === "DELETE") setAccess(null);
        try {
            const result = await http.request(root + path, {method, body, cache:"no-store"});
            if (serial === version.current) {
                if (result) apply(result, started);
                else await check();
            }
        } catch (problem) {if (serial === version.current) setError(detail(problem));}
        finally {actionInFlight.current = false; setBusy(false);}
    }
    const open = access?.state === "open" && performance.now() < access.deadline;
    const pending = access?.state === "pending";
    return <section className="meet_history" aria-label="Registro de reuniones de Meet">
        <header className="meet_heading"><div><h2>Registro de Meet</h2><p>Reuniones finalizadas de las cuentas corporativas que autorizaron el registro.</p></div>
            {open && <button disabled={busy} onClick={() => act("access/", "DELETE")}><LockKeyhole/>Bloquear</button>}</header>
        {error && <div role="alert">{error} <button disabled={busy} onClick={check}>Actualizar estado</button></div>}
        {!access && !error && <p role="status">Comprobando acceso…</p>}
        {access && (open ? <><p className="meet_status"><ShieldCheck/>Acceso autorizado hasta las {time.format(new Date(access.expires_at))}</p><Records check={check}/></> :
            <div className="meet_gate"><div className="meet_symbol">{pending ? <Clock3/> : <LockKeyhole/>}</div>
                <div><h3>{pending ? "Solicitud pendiente" : "Historial protegido"}</h3><p>{pending ?
                    "Soporte o la jefatura de IT pueden revisar tu solicitud desde este apartado. Actualiza el estado cuando la aprueben." :
                    "Solicita acceso por diez minutos. Soporte o la jefatura de IT confirmarán la autorización desde su cuenta con su autenticador."}</p>
                <div className="meet_actions">{pending ? <><button className="meet_primary" disabled={busy} onClick={check}><RefreshCw/>Comprobar autorización</button>
                    <button disabled={busy} onClick={() => act("access/", "DELETE")}>Cancelar solicitud</button></> :
                    <button className="meet_primary" disabled={busy} onClick={() => act("access/", "POST")}><ShieldCheck/>Solicitar acceso</button>}</div></div></div>)}
        {access?.can_approve && <section className="meet_approvals"><header><h3>Solicitudes de acceso</h3><button disabled={busy} onClick={check} aria-label="Actualizar solicitudes"><RefreshCw/></button></header>
            {access.pending.length ? <ul>{access.pending.map(row => <Approval key={row.id} row={row} act={act} busy={busy}/>)}</ul> : <p>No hay solicitudes pendientes.</p>}</section>}
    </section>;
}
