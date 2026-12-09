import {confirmBold} from "../core/shared/bold_dialog.js";
import { useShell } from "../core/app_shell.jsx";
import { useEffect, useRef, useState } from "react";
import {http} from "../core/http_client.js";
import { workspaceApi } from "./workspace_api.js";
import "./workspace.css";
import {ConnectionState} from "../core/shared/connection_state.jsx";

export default function GoogleConnection({ onConnected, service = "all" }) {
    const meetOnly = service === "meet";
    const history = service === "meet_history";
    const authorized = connection => history ? connection?.meet_history_enabled : (meetOnly ? ["meet"] : ["drive", "calendar", "tasks", "contacts", "gmail"]).every(service => connection?.services?.[service]?.status === "available");
    const shell = useShell();
    const [connection, setConnection] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState(false);
    const popup = useRef(null), watcher = useRef(null);
    const accountHint = history ? "la misma cuenta corporativa que usas en BOLD" : `una cuenta Google @${connection?.company_domain || "bold.gt"}`;
    async function load(report = false) {
        try { const result = await workspaceApi.connection(); setConnection(result); shell?.sync_workspace_account(result); setError(""); if (report) onConnected?.(result); }
        catch (problem) { setError(problem.message); }
    }
    useEffect(() => { load(); return () => clearInterval(watcher.current); }, []);
    useEffect(() => {const changed = () => load(true); globalThis.addEventListener("bold:google-connection-changed", changed); return () => globalThis.removeEventListener("bold:google-connection-changed", changed);}, []);
    useEffect(() => {
        const receive = event => {
            if (event.source !== popup.current || event.origin !== connection?.callback_origin || event.data?.type !== "bold:workspace") return;
            clearInterval(watcher.current); setBusy(false);
            if (event.data.status === "connected") load(true); else setError(event.data.status === "wrong_account" ? `Elige ${accountHint}.` : "No se completó la conexión. Elige tu cuenta y acepta los permisos de Google.");
        };
        window.addEventListener("message", receive);
        return () => window.removeEventListener("message", receive);
    }, [connection?.callback_origin, accountHint]);
    async function connect() {
        setError(""); setBusy(true);
        popup.current = window.open("", "bold-workspace", "width=560,height=740");
        try {
            const result = await workspaceApi.start(service);
            if (!popup.current) { window.location.assign(result.authorization_url); return; }
            popup.current.location.href = result.authorization_url;
            clearInterval(watcher.current);
            watcher.current = setInterval(() => { if (popup.current?.closed) { clearInterval(watcher.current); setBusy(false); load(true); } }, 700);
        } catch (problem) { popup.current?.close(); setBusy(false); setError(problem.message); }
    }
    if (history) return <section className="workspace_connection">
        <h2>Registro de reuniones de Meet</h2>
        <p>Al autorizar con tu correo de BOLD, IT y Dirección podrán solicitar acceso temporal con aprobación MFA para consultar las reuniones que organices desde ese momento, incluidas las inmediatas. Se guardan el horario y si hubo más de un participante.</p>
        {error && <p role="alert">{error}</p>}
        {connection && !connection.configured && <p>Administración debe configurar el conector de Google para activar el registro.</p>}
        {connection?.meet_history_enabled ? <><p>Registro autorizado para {connection.email}.</p><button disabled={busy} onClick={async () => {
            if (!await confirmBold("¿Detener los registros futuros? Los existentes se conservarán.")) return;
            setBusy(true);
            try { await http.request("/api/v2/workspace/meet-history/consent/", {method:"DELETE"}); await load(); }
            catch (problem) { setError(problem.message); } finally { setBusy(false); }
        }}>Detener registro</button></> : <button disabled={busy || !connection?.configured} onClick={connect}>{busy ? "Conectando…" : "Autorizar registro con Google"}</button>}
    </section>;
    return <section className="workspace_connection"><ConnectionState busy={busy} connected={Boolean(connection?.connected && authorized(connection))} error={error}/><h2>{meetOnly ? "Autorizar Google Meet" : "Conectar servicios de Google"}</h2><p>{connection?.connected ? `Conectado como ${connection.email}` : `Conecta ${accountHint}.`}</p><p>{meetOnly ? "Autoriza la creación de salas de Google Meet. Los eventos de este calendario se guardan únicamente en BOLD." : "Autoriza Drive, Docs, Sheets, Slides, Calendario, Google Tasks, Contactos y Gmail en una sola conexión. Cada empleado conecta su propia cuenta y conserva sus permisos de Google."}</p>{connection?.connected && <p>{authorized(connection) ? "Todos los servicios están autorizados." : "Faltan permisos. Conecta los servicios y selecciona todos los permisos en Google."}</p>}{error && <p role="alert">{error}</p>}{connection ? <div className="workspace_actions"><button disabled={busy || !connection.configured} onClick={connect}>{busy ? "Conectando…" : (meetOnly ? "Autorizar Google Meet" : "Conectar servicios de Google")}</button>{connection.connected && !meetOnly && <button onClick={async () => { if (!await confirmBold("¿Desconectar tu cuenta de Google de BOLD?")) return; try { await workspaceApi.disconnect(); await load(true); } catch (problem) { setError(problem.message); } }}>Desconectar mi cuenta</button>}<button onClick={() => load(true)}>Verificar conexión</button></div> : <button onClick={load}>Comprobar conexión</button>}{connection && !connection.configured && <p>El administrador debe subir el JSON OAuth una vez en Administración → Conectores. Los empleados solo tendrán que conectar su cuenta.</p>}</section>;
}
