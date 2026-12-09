import {useCallback, useEffect, useRef, useState} from "react";
import {KeyRound, LockKeyhole} from "lucide-react";
import {http} from "../core/http_client.js";
import "./vault.css";

const post = (path, body, signal) => http.request("/api/v2/vault/" + path, {method: "POST", body, signal, cache: "no-store"});
const newFields = () => ["Usuario", "Contraseña"].map(label => ({label, value: ""}));

function UnlockForm({submit, busy, mfa}) {
    const [method, setMethod] = useState("password");
    return <form className="vault-panel" onSubmit={event => {
        event.preventDefault();
        const input = event.currentTarget.elements.proof;
        const proof = input.value;
        input.value = "";
        submit(method, proof);
    }}>
        <h2><LockKeyhole size={20}/> Gestor bloqueado</h2>
        <p>Confirma tu identidad para acceder durante cinco minutos.</p>
        {mfa && <label>Verificar con<select value={method} onChange={e => setMethod(e.target.value)}>
            <option value="password">Contraseña de BOLD</option><option value="totp">Aplicación de autenticación</option>
        </select></label>}
        <label>{method === "password" ? "Contraseña de BOLD" : "Código de seis dígitos"}
            <input key={method} type="password" name="proof" required autoComplete={method === "password" ? "current-password" : "one-time-code"}
                inputMode={method === "totp" ? "numeric" : undefined} maxLength={method === "totp" ? 6 : 1024}/>
        </label>
        <button className="vault-primary" disabled={busy}>Desbloquear</button>
    </form>;
}

function EntryForm({entry, catalog, busy, save, close, remove}) {
    const [draft, setDraft] = useState(entry);
    const [visible, setVisible] = useState(null);
    const [confirmRemove, setConfirmRemove] = useState(false);
    function change(key, value) { setDraft(previous => ({...previous, [key]: value})); }
    function editField(index, key, value) {
        change("fields", draft.fields.map((field, i) => i === index ? {...field, [key]: value} : field));
    }
    return <form className="vault-panel vault-editor" onSubmit={event => {event.preventDefault(); save(draft);}}>
        <h2>{entry.id ? "Ficha de acceso" : "Nueva credencial"}</h2>
        <fieldset disabled={busy}>
            <label>Empresa<select required value={draft.company} onChange={e => change("company", e.target.value)}>
                {catalog.companies.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select></label>
            <label>Tipo<select value={draft.kind} onChange={e => change("kind", e.target.value)}>
                {Object.entries(catalog.kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <label>Nombre del servicio<input required maxLength={120} value={draft.label} onChange={e => change("label", e.target.value)}/></label>
            {draft.fields.map((field, i) => <div className="vault-field" key={i}>
                <label>Nombre del campo<input required maxLength={80} value={field.label} onChange={e => editField(i, "label", e.target.value)}/></label>
                <label>Valor de {field.label || "campo"}
                    {visible === i
                        ? <textarea required autoComplete="off" spellCheck={false} maxLength={8192} value={field.value} onChange={e => editField(i, "value", e.target.value)}/>
                        : entry.id && i < entry.fields.length
                            ? <span className="vault-mask" aria-label="Valor oculto">••••••••</span>
                            : <input type="password" required autoComplete="new-password" maxLength={8192} value={field.value} onChange={e => editField(i, "value", e.target.value)}/>}
                </label>
                <div className="vault-actions">
                    <button type="button" onClick={() => setVisible(visible === i ? null : i)}>{visible === i ? "Ocultar" : "Mostrar y editar"}</button>
                    <button type="button" disabled={draft.fields.length === 1} onClick={() => {
                        change("fields", draft.fields.filter((_, index) => index !== i)); setVisible(null);
                    }}>Quitar campo</button>
                </div>
            </div>)}
            <button type="button" disabled={draft.fields.length >= 24} onClick={() => {
                change("fields", [...draft.fields, {label: "", value: ""}]); setVisible(draft.fields.length);
            }}>Añadir campo</button>
            <div className="vault-actions"><button className="vault-primary">Guardar</button><button type="button" onClick={close}>Cerrar ficha</button>
                {entry.id && <button type="button" onClick={() => setConfirmRemove(true)}>Eliminar ficha</button>}</div>
            {confirmRemove && <div role="group" aria-label="Confirmar eliminación"><p>¿Eliminar esta credencial del gestor?</p>
                <button type="button" onClick={remove}>Sí, eliminar</button> <button type="button" onClick={() => setConfirmRemove(false)}>Conservar</button></div>}
        </fieldset>
    </form>;
}

export default function VaultModule({mfa = false}) {
    const [catalog, setCatalog] = useState(null);
    const [entry, setEntry] = useState(null);
    const [company, setCompany] = useState("");
    const [kind, setKind] = useState("");
    const [adding, setAdding] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const grant = useRef(null), pending = useRef(null), timer = useRef(null);
    const lock = useCallback(() => {
        const previous = grant.current;
        grant.current = null;
        pending.current?.abort();
        pending.current = null;
        clearTimeout(timer.current);
        setCatalog(null); setEntry(null); setCompany(""); setKind(""); setAdding(false); setBusy(false); setError("");
        if (previous) post("lock/", {grant: previous}).catch(() => {});
    }, []);
    useEffect(() => {
        const hide = () => { if (document.hidden) lock(); };
        document.addEventListener("visibilitychange", hide);
        window.addEventListener("pagehide", lock);
        window.addEventListener("bold:permissions-revision", lock);
        return () => {
            document.removeEventListener("visibilitychange", hide);
            window.removeEventListener("pagehide", lock);
            window.removeEventListener("bold:permissions-revision", lock);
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
            if ([401,403].includes(err.status)) lock();
            setError(err.fields?.detail || (err.status === 409 ? "La ficha cambió. Vuelve a abrirla." : "No se pudo completar la operación. Revisa los campos y vuelve a intentarlo."));
        } finally {
            if (pending.current === controller) { pending.current = null; setBusy(false); }
        }
    }
    function unlock(method, proof) {
        run(async call => {
            const result = await call("unlock/", {method, proof});
            grant.current = result.grant;
            clearTimeout(timer.current);
            timer.current = setTimeout(lock, Math.max(0, Math.min(300000, Date.parse(result.expires_at) - Date.now())));
            try { setCatalog(await call("catalog/")); }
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
        <header><h1><KeyRound/> Credenciales</h1>{catalog && <button onClick={lock}><LockKeyhole size={16}/> Bloquear</button>}</header>
        {error && <p role="alert">{error}</p>}
        {!catalog ? <UnlockForm submit={unlock} busy={busy} mfa={mfa}/> :
            entry ? <EntryForm key={entry.id || "new"} entry={entry} catalog={catalog} busy={busy} save={save} close={() => setEntry(null)}
                remove={() => run(async call => {await call("entries/" + entry.id + "/remove/", {revision: entry.revision}); setEntry(null); setCatalog(await call("catalog/"));})}/> :
            <div className="vault-panel vault-directory">
                <div className="vault-actions"><button className="vault-primary" disabled={busy || !catalog.companies.length} onClick={() => setEntry({
                    label: "", kind: kind || "hosting", company: company || catalog.companies[0].id, fields: newFields()
                })}>Nueva credencial</button><button disabled={busy} onClick={() => setAdding(!adding)}>Añadir empresa</button></div>
                {adding && <form onSubmit={event => {
                    event.preventDefault(); const name = event.currentTarget.elements.name.value;
                    run(async call => {const row = await call("companies/", {name}); setCatalog(await call("catalog/")); setCompany(row.id); setAdding(false);});
                }}><label>Nombre de la empresa<input name="name" required maxLength={140}/></label><button disabled={busy}>Guardar empresa</button></form>}
                <div className="vault-filters"><label>Empresa<select value={company} onChange={e => setCompany(e.target.value)}>
                    <option value="">Todas las empresas</option>{catalog.companies.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
                </select></label><label>Tipo<select value={kind} onChange={e => setKind(e.target.value)}>
                    <option value="">Todos los tipos</option>{Object.entries(catalog.kinds).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
                </select></label></div>
                {!rows.length && <p>{catalog.companies.length ? "Sin credenciales para esta selección." : "Añade la empresa que compartió la primera credencial."}</p>}
                <ul>{rows.map(row => <li key={row.id}><div><strong>{row.label}</strong><small>{names.get(row.company)} · {catalog.kinds[row.kind]}</small></div>
                    <button disabled={busy} aria-label={"Abrir " + row.label} onClick={() => run(async call => setEntry(await call("entries/" + row.id + "/open/")))}>Abrir</button></li>)}</ul>
            </div>}
    </section>;
}
