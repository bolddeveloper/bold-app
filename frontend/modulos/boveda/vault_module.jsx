import {useCallback, useEffect, useRef, useState} from "react";
import VaultGate from "./vault_gate.jsx";
import {ArrowRight, Building2, Eye, EyeOff, KeyRound, LockKeyhole, Plus, ShieldCheck} from "lucide-react";
import {http} from "../core/http_client.js";
import "./vault.css";

const post = (path, body, signal) => http.request("/api/v2/vault/" + path, {method: "POST", body, signal, cache: "no-store"});
const newFields = () => ["Usuario", "Contraseña"].map(label => ({label, value: ""}));

function EntryForm({entry, catalog, busy, save, close, remove, masked}) {
    const editable = entry.id ? catalog.permissions.can_edit : catalog.permissions.can_create;
    const [draft, setDraft] = useState(entry);
    const [visible, setVisible] = useState(null);
    const [confirmRemove, setConfirmRemove] = useState(false);
    useEffect(() => {if (masked) setVisible(null);}, [masked]);
    function change(key, value) { setDraft(previous => ({...previous, [key]: value})); }
    function editField(index, key, value) {
        change("fields", draft.fields.map((field, i) => i === index ? {...field, [key]: value} : field));
    }
    return <form className="vault-panel vault-editor" onSubmit={event => {event.preventDefault(); if (editable) save(draft);}}>
        <h2>{entry.id ? "Ficha de acceso" : "Nueva credencial"}</h2>
        <fieldset disabled={busy}>
            <label>Empresa<select disabled={!editable} required value={draft.company} onChange={e => change("company", e.target.value)}>
                {catalog.companies.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select></label>
            <label>Tipo<select disabled={!editable} value={draft.kind} onChange={e => change("kind", e.target.value)}>
                {Object.entries(catalog.kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <label>Nombre del servicio<input readOnly={!editable} required maxLength={120} value={draft.label} onChange={e => change("label", e.target.value)}/></label>
            {draft.fields.map((field, i) => <div className="vault-field" key={i}>
                <label>Nombre del campo<input readOnly={!editable} required maxLength={80} value={field.label} onChange={e => editField(i, "label", e.target.value)}/></label>
                <label>Valor de {field.label || "campo"}
                    {visible === i
                        ? <textarea readOnly={!editable} required autoComplete="off" spellCheck={false} maxLength={8192} value={field.value} onChange={e => editField(i, "value", e.target.value)}/>
                        : entry.id && i < entry.fields.length
                            ? <span className="vault-mask" aria-label="Valor oculto">••••••••</span>
                            : <input type="password" required autoComplete="new-password" maxLength={8192} value={field.value} onChange={e => editField(i, "value", e.target.value)}/>}
                </label>
                <div className="vault-actions">
                    <button type="button" onClick={() => setVisible(visible === i ? null : i)}>{visible === i ? <EyeOff/> : <Eye/>}{visible === i ? "Ocultar" : editable ? "Mostrar y editar" : "Mostrar"}</button>
                    {editable && <button type="button" disabled={draft.fields.length === 1} onClick={() => {
                        change("fields", draft.fields.filter((_, index) => index !== i)); setVisible(null);
                    }}>Quitar campo</button>}
                </div>
            </div>)}
            {editable && <button type="button" disabled={draft.fields.length >= 24} onClick={() => {
                change("fields", [...draft.fields, {label: "", value: ""}]); setVisible(draft.fields.length);
            }}>Añadir campo</button>}
            <div className="vault-actions">{editable && <button className="vault-primary">Guardar</button>}<button type="button" onClick={close}>Cerrar ficha</button>
                {entry.id && catalog.permissions.can_delete && <button type="button" onClick={() => setConfirmRemove(true)}>Eliminar ficha</button>}</div>
            {confirmRemove && <div role="group" aria-label="Confirmar eliminación"><p>¿Eliminar esta credencial del gestor?</p>
                <button type="button" onClick={remove}>Sí, eliminar</button> <button type="button" onClick={() => setConfirmRemove(false)}>Conservar</button></div>}
        </fieldset>
    </form>;
}

export default function VaultModule({reader = true}) {
    const [expires, setExpires] = useState(null), [gateVersion, setGateVersion] = useState(0);
    const [catalog, setCatalog] = useState(null);
    const [entry, setEntry] = useState(null);
    const [company, setCompany] = useState("");
    const [kind, setKind] = useState("");
    const [adding, setAdding] = useState(false), [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [checking,setChecking] = useState(false);
    const deadline = useRef(0);
    const grant = useRef(null), pending = useRef(null), timer = useRef(null);
    const lock = useCallback(() => {
        const previous = grant.current;
        grant.current = null; deadline.current = 0; setChecking(false);
        pending.current?.abort();
        pending.current = null;
        clearTimeout(timer.current);
        setExpires(null); setGateVersion(v => v + 1); setCatalog(null); setEntry(null); setCompany(""); setKind(""); setAdding(false); setNotice(""); setBusy(false); setError("");
        if (previous) post("lock/", {grant: previous}).catch(() => {});
    }, []);
    useEffect(() => {
        let check;
        const resume = async () => {
            check?.abort();
            const token = grant.current;
            if (!token) return;
            setChecking(true);
            if (document.hidden) return;
            if (Date.now() >= deadline.current) {lock(); return;}
            check = new AbortController();
            const signal = check.signal;
            try {
                const next = await post("catalog/", {grant:token}, signal);
                if (!signal.aborted && grant.current === token) {
                    setCatalog(next);
                    setEntry(old => old && next.companies.some(c=>c.id === old.company) &&
                        (!old.id || next.entries.some(r=>r.id === old.id)) ? old : null);
                    setChecking(false);
                }
            } catch {
                if (!signal.aborted && grant.current === token) lock();
            }
        };
        document.addEventListener("visibilitychange", resume);
        window.addEventListener("pagehide", lock);
        window.addEventListener("bold:permissions-revision", resume);
        return () => {
            check?.abort();
            document.removeEventListener("visibilitychange", resume);
            window.removeEventListener("pagehide", lock);
            window.removeEventListener("bold:permissions-revision", resume);
            lock();
        };
    }, [lock]);
    async function run(work) {
        if (pending.current) return;
        const controller = new AbortController();
        pending.current = controller;
        const call = async (path, body = {}) => {
            const result = await post(path, {...body, grant: grant.current}, controller.signal);
            controller.signal.throwIfAborted();
            return result;
        };
        setBusy(true); setError("");
        try { await work(call); }
        catch (err) {
            if (controller.signal.aborted) return;
            if ([401,403,404].includes(err.status)) lock();
            setError(err.fields?.detail || (err.status === 409 ? "La ficha cambió. Vuelve a abrirla." : "No se pudo completar la operación. Revisa los campos y vuelve a intentarlo."));
        } finally {
            if (pending.current === controller) { pending.current = null; setBusy(false); }
        }
    }
    function unlock(requestId, trustId) {
        run(async call => {
            const started = performance.now();
            const result = await call("unlock/", trustId ? {trust_id:trustId} : {request_id:requestId});
            grant.current = result.grant;
            clearTimeout(timer.current);
            const remaining = Date.parse(result.expires_at) - Date.parse(result.server_time) - (performance.now() - started);
            if (!(remaining > 0)) {lock(); return;}
            deadline.current = Date.now() + remaining;
            setExpires(result.expires_at);
            timer.current = setTimeout(lock, Math.min(600000, remaining));
            try {
                const next = await call("catalog/");
                setCatalog(next);
                if (next.new_company) {
                    setCompany(next.new_company);
                    const name = next.companies.find(c=>c.id === next.new_company)?.name;
                    if (name) setNotice(name + " ya está registrada y seleccionada.");
                }
            }
            catch (err) {
                if (err.name === "AbortError") return;
                lock(); setError("No se pudo abrir el catálogo. Desbloquea el gestor de nuevo.");
            }
        });
    }
    function save(draft) {
        run(async call => {
            await call(draft.id ? "entries/" + draft.id + "/save/" : "entries/", draft);
            setEntry(null); setCatalog(await call("catalog/"));
        });
    }
    const rows = catalog?.entries.filter(row => (!company || row.company === company) && (!kind || row.kind === kind));
    const names = new Map(catalog?.companies.map(row => [row.id, row.name]));
    return <section className="bold-vault" aria-label="Credenciales">
        <header><div><h1><KeyRound/> Credenciales</h1>{expires && <small><ShieldCheck size={14}/> Acceso hasta las {new Date(expires).toLocaleTimeString("es", {hour:"2-digit",minute:"2-digit"})}</small>}</div>{catalog && <button onClick={lock}><LockKeyhole size={16}/> Bloquear</button>}</header>
        {error && <p role="alert">{error}</p>}
        {checking && <p role="status">Verificando autorización…</p>}
        <div className="vault-body" hidden={checking}>{!catalog ? <VaultGate key={gateVersion} reader={reader} open={unlock} opening={busy}/> :
            entry ? <EntryForm key={entry.id || "new"} entry={entry} catalog={catalog} masked={checking} busy={busy} save={save} close={() => setEntry(null)}
                remove={() => run(async call => {await call("entries/" + entry.id + "/remove/", {revision: entry.revision}); setEntry(null); setCatalog(await call("catalog/"));})}/> :
            <div className="vault-panel vault-directory">
                <div className="vault-actions">{catalog.permissions.can_create && <button className="vault-primary" disabled={busy || !catalog.companies.length} onClick={() => setEntry({
                    label: "", kind: kind || "hosting", company: company || catalog.companies[0].id, fields: newFields()
                })}><Plus/>Nueva credencial</button>}{catalog.manage_companies && <button disabled={busy} onClick={() => setAdding(!adding)}><Building2/>Añadir empresa</button>}</div>
                {adding && <form onSubmit={event => {
                    event.preventDefault(); const name = event.currentTarget.elements.name.value;
                    run(async call => {await call("companies/", {name}); setAdding(false); const next = await call("catalog/"); setCatalog(next); setCompany(next.companies.find(c=>c.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase())?.id || ""); setNotice("Empresa disponible en el catálogo.");});
                }}><label>Nombre de la empresa<input name="name" required maxLength={140}/></label><button disabled={busy}>Guardar empresa</button></form>}
                {notice && <p role="status">{notice}</p>}
                <div className="vault-filters"><label>Empresa<select value={company} onChange={e => setCompany(e.target.value)}>
                    <option value="">Empresas autorizadas</option>{catalog.companies.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
                </select></label><label>Tipo<select value={kind} onChange={e => setKind(e.target.value)}>
                    <option value="">Todos los tipos</option>{Object.entries(catalog.kinds).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
                </select></label></div>
                {!rows.length && <p>{catalog.companies.length ? "Sin credenciales para esta selección." : "Añade la empresa que compartió la primera credencial."}</p>}
                <p className="vault-count">{rows.length === 1 ? "1 credencial" : rows.length + " credenciales"}</p>
                <ul>{rows.map(row => <li key={row.id}><div><strong>{row.label}</strong><small>{names.get(row.company)} · {catalog.kinds[row.kind]}</small></div>
                    <button disabled={busy} aria-label={"Abrir " + row.label} onClick={() => run(async call => setEntry(await call("entries/" + row.id + "/open/")))}>Abrir<ArrowRight/></button></li>)}</ul>
            </div>}</div>
    </section>;
}
