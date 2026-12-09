import {useCallback, useEffect, useRef, useState} from "react";
import {Clock3, LockKeyhole, RefreshCw, ShieldCheck} from "lucide-react";
import {http} from "../core/http_client.js";

const access = "/api/v2/vault/access/";

function Approval({row, companies, busy, submit}) {
    const [selected, setSelected] = useState([]), [search, setSearch] = useState("");
    const [adding, setAdding] = useState(false), [newName, setNewName] = useState("");
    const visible = companies.filter(company => company.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
    const count = selected.length + (adding && newName.trim() ? 1 : 0);
    const [expanded, setExpanded] = useState(false);
    return <li className="vault-request"><div><strong>{row.name}</strong><small>{row.unit}</small></div>
        {expanded ? <form onSubmit={event => {
            event.preventDefault();
            const input = event.currentTarget.elements.code;
            const code = input.value;
            input.value = "";
            if (count) submit("POST", row.id + "/approve/", {code, companies:selected, new_company:adding ? newName.trim() : ""});
        }}><fieldset className="vault-company-picker" disabled={busy}>
            <legend>Empresas autorizadas</legend>
            {companies.length > 0 && <label>Buscar empresa<input autoFocus type="search" placeholder="Nombre de la empresa" value={search} onChange={e => setSearch(e.target.value)}/></label>}
            <div className="vault-company-options">{visible.map(company => <label key={company.id}>
                <input type="checkbox" checked={selected.includes(company.id)} onChange={e => {
                    const checked = e.target.checked;
                    setSelected(ids => checked ? [...ids, company.id] : ids.filter(id => id !== company.id));
                }}/>{company.name}</label>)}</div>
            {!visible.length && <small>{companies.length ? "Sin coincidencias." : "Añade la primera empresa para autorizarla."}</small>}
            <small aria-live="polite">{count === 1 ? "1 empresa seleccionada" : count + " empresas seleccionadas"}</small>
            {adding ? <><label>Nombre de la nueva empresa<input required maxLength={140} value={newName} onChange={e => setNewName(e.target.value)}/></label>
                <button type="button" onClick={() => {setAdding(false); setNewName("");}}>Quitar nueva empresa</button></> :
                <button type="button" onClick={() => setAdding(true)}>Incluir una empresa nueva</button>}
            </fieldset><label>Código de tu autenticador<input required type="password" name="code" inputMode="numeric"
                 autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/></label>
            <button className="vault-primary" disabled={busy || !count}>Autorizar 10 min</button>
            <button type="button" disabled={busy} onClick={() => {setExpanded(false); setSelected([]); setSearch(""); setAdding(false); setNewName("");}}>Cancelar</button>
        </form> : <button disabled={busy} onClick={() => setExpanded(true)}><ShieldCheck/>Revisar solicitud</button>}</li>;
}

export default function VaultGate({reader, open, opening}) {
    const [status, setStatus] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
    const current = useRef(null);
    const load = useCallback(async (method = "GET", path = "", body) => {
        if (current.current) return;
        const controller = new AbortController();
        current.current = controller;
        setBusy(true); setError("");
        try {
            const options = {signal:controller.signal, cache:"no-store"};
            let result = await http.request(access + path, {...options, method, body});
            if (method === "DELETE") result = await http.request(access, options);
            if (!controller.signal.aborted) setStatus(result);
        } catch (problem) {
            if (!controller.signal.aborted) {
                if ([401,403,404].includes(problem.status)) setStatus(null);
                setError(problem.fields?.detail || "No se pudo consultar la autorización.");
            }
        } finally {if (current.current === controller) {current.current = null; setBusy(false);}}
    }, []);
    useEffect(() => {
        load();
        const hide = () => {current.current?.abort(); current.current = null; setStatus(null); setError(""); setBusy(false);};
        const visibility = () => document.hidden ? hide() : load();
        const refresh = () => {hide(); load();};
        document.addEventListener("visibilitychange", visibility);
        window.addEventListener("pagehide", hide);
        window.addEventListener("pageshow", refresh);
        window.addEventListener("bold:permissions-revision", refresh);
        return () => {
            current.current?.abort();
            document.removeEventListener("visibilitychange", visibility);
            window.removeEventListener("pagehide", hide);
            window.removeEventListener("pageshow", refresh);
            window.removeEventListener("bold:permissions-revision", refresh);
        };
    }, [load]);
    const pending = status?.state === "pending", approved = status?.state === "approved";
    return <>{reader && <section className="vault-panel vault-gate"><div className="vault-symbol">{pending ? <Clock3/> : <LockKeyhole/>}</div>
        <div><h2>{pending ? "Solicitud pendiente" : approved ? "Acceso autorizado" : "Gestor bloqueado"}</h2>
        <p>{pending ? "Soporte o la jefatura de IT pueden revisar tu solicitud desde Credenciales. Comprueba el estado cuando la autoricen." :
            approved ? "Puedes abrir las credenciales durante el tiempo restante de tu autorización." :
            "Solicita diez minutos de acceso. Soporte o la jefatura de IT revisarán tu solicitud y confirmarán con su autenticador."}</p>
        <div className="vault-actions">{approved ? <button className="vault-primary" disabled={opening || busy} onClick={() => open(status.request_id)}><LockKeyhole/>Abrir gestor</button> :
            pending ? <button className="vault-primary" disabled={busy} onClick={() => load()}><RefreshCw/>Comprobar autorización</button> :
            <button className="vault-primary" disabled={busy || !status?.reader} onClick={() => load("POST")}><ShieldCheck/>Solicitar acceso</button>}
            {(approved || pending) && <button disabled={busy || opening} onClick={() => load("DELETE")}>Cancelar solicitud</button>}</div></div></section>}
        {status?.can_approve && <section className="vault-panel"><div className="vault-actions"><h2>Solicitudes de credenciales</h2>
            <button aria-label="Actualizar solicitudes" disabled={busy} onClick={() => load()}><RefreshCw/></button></div>
            {status.pending.length ? <ul>{status.pending.map(row => <Approval key={row.id} row={row} companies={status.company_options || []} busy={busy} submit={load}/>)}</ul> : <p>No hay solicitudes pendientes.</p>}</section>}
        {!status && !error && <p role="status">Comprobando acceso…</p>}
        {error && <p role="alert">{error} <button disabled={busy} onClick={() => load()}>Actualizar estado</button></p>}</>;
}
