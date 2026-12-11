import {useCallback, useEffect, useRef, useState} from "react";
import {Clock3, LockKeyhole, RefreshCw, ShieldCheck} from "lucide-react";
import {http} from "../core/http_client.js";

import {CodeField, CompaniesPicker, Permissions, TrustManager} from "./vault_controls.jsx";

const access = "/api/v2/vault/access/";

function Approval({row, companies, busy, submit}) {
    const [selected, setSelected] = useState(row.companies || []);
    const [permissions, setPermissions] = useState({can_edit:!!row.can_edit,can_create:!!row.can_create});
    const [adding, setAdding] = useState(false), [newName, setNewName] = useState("");
    const requested = companies.filter(company => row.companies?.includes(company.id)).map(c => c.name).join(", ");
    const count = selected.length + (adding && newName.trim() ? 1 : 0);
    const [expanded, setExpanded] = useState(false);
    return <li className="vault-request"><div><strong>{row.name}</strong><small>{row.unit} · {requested || "Empresas a criterio del aprobador"}</small><small>Solicita {row.can_edit || row.can_create ? "lectura" : "solo lectura"}{row.can_edit && ", edición"}{row.can_create && ", creación"}</small></div>
        {expanded ? <form onSubmit={event => {
            event.preventDefault();
            const input = event.currentTarget.elements.code;
            const code = input.value;
            input.value = "";
            if (count) submit("POST", row.id + "/approve/", {code, ...permissions, companies:selected, new_company:adding ? newName.trim() : ""});
        }}><fieldset className="vault-company-picker" disabled={busy}>
            <legend>Autorizar acceso</legend>
            <CompaniesPicker companies={companies} selected={selected} change={setSelected}/>
            <Permissions value={permissions} change={setPermissions}/>
            {adding ? <><label>Nombre de la nueva empresa<input required maxLength={140} value={newName} onChange={e => setNewName(e.target.value)}/></label>
                {!permissions.can_create && <small>Activa «Crear» para que el solicitante pueda añadir la primera ficha.</small>}
                <button type="button" onClick={() => {setAdding(false); setNewName("");}}>Quitar nueva empresa</button></> :
                <button type="button" onClick={() => setAdding(true)}>Incluir una empresa nueva</button>}
            </fieldset><CodeField/>
            <button className="vault-primary" disabled={busy || !count}>Autorizar 10 min</button>
            <button type="button" disabled={busy} onClick={() => {setExpanded(false); setSelected(row.companies || []); setPermissions({can_edit:!!row.can_edit,can_create:!!row.can_create}); setAdding(false); setNewName("");}}>Cancelar</button>
        </form> : <button disabled={busy} onClick={() => setExpanded(true)}><ShieldCheck/>Revisar solicitud</button>}
        <button disabled={busy} onClick={()=>submit("POST",row.id+"/reject/",{})}>Rechazar</button></li>;
}

export default function VaultGate({reader, open, opening}) {
    const [status, setStatus] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
    const [selected,setSelected] = useState([]), [permissions,setPermissions] = useState({can_create:false, can_edit:false});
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
            if (!controller.signal.aborted) {setStatus(result); return true;}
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
        const visibility = () => {if (!document.hidden) load();};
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
    return <>{(reader || status?.reader) && <section className="vault-panel vault-gate"><div className="vault-symbol">{pending ? <Clock3/> : <LockKeyhole/>}</div>
        <div><h2>{pending ? "Solicitud pendiente" : approved ? "Acceso autorizado" : "Gestor bloqueado"}</h2>
        <p>{pending ? "Soporte o la jefatura de IT pueden revisar tu solicitud desde Credenciales. Comprueba el estado cuando la autoricen." :
            approved ? "Puedes abrir las credenciales durante el tiempo restante de tu autorización." :
            "Solicita diez minutos de acceso. Soporte o la jefatura de IT revisarán tu solicitud y confirmarán con su autenticador."}</p>
        {status?.state === "rejected" && <p role="status">Se rechazó tu solicitud. Puedes enviar otra.</p>}
        {!pending && !approved && status?.reader && <>
            {(status.trusted || []).map(t => <div key={t.id}>
                <button disabled={busy || opening} onClick={()=>open(null,t.id)}>Abrir por confianza · {t.approver}</button>
                <small>{t.all_companies ? "Todas las empresas actuales y futuras" : status.company_options.filter(c => t.companies.includes(c.id)).map(c => c.name).join(", ")} · Lectura{t.can_edit && ", edición"}{t.can_create && ", creación"}</small>
            </div>)}
            <details><summary>Empresas y permisos que solicito{!permissions.can_create && !permissions.can_edit && " · Solo lectura"}</summary><p>Deja las empresas en blanco para que el aprobador elija.</p>
            <CompaniesPicker companies={status.company_options || []} selected={selected} change={setSelected}/>
            <Permissions value={permissions} change={setPermissions}/></details></>}
        <div className="vault-actions">{approved ? <button className="vault-primary" disabled={opening || busy} onClick={() => open(status.request_id)}><LockKeyhole/>Abrir gestor</button> :
            pending ? <button className="vault-primary" disabled={busy} onClick={() => load()}><RefreshCw/>Comprobar autorización</button> :
            <button className="vault-primary" disabled={busy || !status?.reader} onClick={() => load("POST","",{companies:selected,...permissions})}><ShieldCheck/>Solicitar acceso</button>}
            {(approved || pending) && <button disabled={busy || opening} onClick={() => load("DELETE")}>Cancelar solicitud</button>}</div></div></section>}
        {status?.can_approve && <section className="vault-panel"><div className="vault-actions"><h2>Solicitudes de credenciales</h2>
            <button aria-label="Actualizar solicitudes" disabled={busy} onClick={() => load()}><RefreshCw/></button></div>
            {status.pending.length ? <ul>{status.pending.map(row => <Approval key={row.id} row={row} companies={status.company_options || []} busy={busy} submit={load}/>)}</ul> : <p>No hay solicitudes pendientes.</p>}</section>}
        {status?.can_approve && <TrustManager status={status} busy={busy} submit={load}/>}
        {!status && !error && <p role="status">Comprobando acceso…</p>}
        {error && <p role="alert">{error} <button disabled={busy} onClick={() => load()}>Actualizar estado</button></p>}</>;
}
