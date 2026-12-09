import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {moduleCache, moduleScope} from "./module_cache.js";
import { http, is_using_real_backend } from "./http_client.js";
import { coreApi } from "./core_api.js";
import { normalizeAssignment, selectEntranceAssignment } from "./core_models.js";
import { getCoreState, subscribeCore, updateCore, clearCore } from "./core_store.js";
import { LoginScreen } from "./login_screen.jsx";
import { MfaManagementDialog } from "./mfa_management.jsx";
import { createPermissionCache } from "./permission_cache.js";
import { createPermissionMonitor } from "./permission_monitor.js";
import { createNotificationRealtime } from "./session_realtime.js";
import {createMessagingSession} from "./messaging_session.js";
import {createMessagingUnread} from "./messaging_unread.js";
import {createSlackUnread} from "./slack_unread.js";
import { createSessionNotifications } from "./session_notifications.js";
import {createNotificationSync} from "./notification_sync.js";
import {defaultNotificationSettings, containsNewUnreadNotification, createEntryNotificationSound, playNotificationSound, showDesktopNotification, stopNotificationSound} from "./notification_sound.js";
import {backgroundPush, backgroundPushScope} from "./background_push.js";
import {protectPrivateWork} from "./shared/private_work.js";
import {confirmBold} from "./shared/bold_dialog.js";
const CoreContext = createContext(null);
export function useCore() {
    const core = useContext(CoreContext);
    if (!core) throw new Error("useCore requiere CoreProvider.");
    return core;
}
function readSession() { try { return JSON.parse(sessionStorage.getItem("bold_v2_context")) || {}; } catch { return {}; } }
function persistSession() { sessionStorage.setItem("bold_v2_context", JSON.stringify({ assignmentId: http.getSession().assignmentId })); }
export function CoreProvider({ children, mockIdentity, loginTitle = "Bold" }) {
    const state = useSyncExternalStore(subscribeCore, getCoreState);
    const generation = useRef(0);
    const permissionCache = useRef(null);
    const enteredFromLogin = useRef(false);
    const finishSessionEntrance = useCallback(() => { enteredFromLogin.current = false; }, []);
    const notificationController = useRef(null);
    const messagingController = useRef(null);
    const [messagingConnection, setMessagingConnection] = useState("disconnected");
    const [unreadChats, setUnreadChats] = useState({assignmentId: null, total: 0, byEmployee: {}, byConversation: {}});
    const [unreadChannels,setUnreadChannels]=useState({assignmentId:null,total:0,byChannel:{},ready:false});
    const markDelivered = useCallback((conversation, ids) => messagingController.current?.delivered(conversation, ids), []);
    const markRead = useCallback((conversation, ids) => messagingController.current?.read(conversation, ids), []);
    const [notificationSnapshot, setNotificationSnapshot] = useState({ assignmentId: null, rows: [], error: "" });
    const [notificationPreferences, setNotificationPreferences] = useState({assignmentId: null, settings: defaultNotificationSettings});
    const notificationRows = useCallback(() => notificationController.current?.getRows() || [], []);
    const setNotificationRead = useCallback((id, read) => notificationController.current?.setRead(id, read) || Promise.resolve(), []);
    const dismissNotification = useCallback(id => notificationController.current?.dismiss(id) || Promise.resolve(), []);
    const reportRealtime=useRef(null),reportSubscribers=useRef(new Set());
    const subscribeReports=useCallback(()=>{const key=Symbol('report-view');reportSubscribers.current.add(key);reportRealtime.current?.watchReports(true);return()=>{reportSubscribers.current.delete(key);reportRealtime.current?.watchReports(reportSubscribers.current.size>0);};},[]);
    const clearNotifications = useCallback(() => {
        notificationController.current?.dispose(); notificationController.current = null;
        setNotificationSnapshot({ assignmentId: null, rows: [], error: "" });
    }, []);
    const [mfaChallenge, setMfaChallenge] = useState("");
    const [pendingEmail, setPendingEmail] = useState("");
    const [recoveryMessage, setRecoveryMessage] = useState("");
    const [passwordChangeRequired, setPasswordChangeRequired] = useState(false);
    const [mfaEnrollmentRequired, setMfaEnrollmentRequired] = useState(false);
    const [totpSetup, setTotpSetup] = useState(null);
    const [recoveryCodes, setRecoveryCodes] = useState([]);
    const [mfaEnabled, setMfaEnabled] = useState(false);
    const [mfaDialogOpen, setMfaDialogOpen] = useState(false);
    const [devices, setDevices] = useState([]);
    const [mfaManageSetup, setMfaManageSetup] = useState(null);
    const [mfaManageCodes, setMfaManageCodes] = useState([]);
    const [mfaManageBusy, setMfaManageBusy] = useState(false);
    const [mfaManageError, setMfaManageError] = useState("");
    const [mfaAssuranceRevision, setMfaAssuranceRevision] = useState(0);
    const real = is_using_real_backend();
    const chatAllowed = real && state.sessionStatus === "ready" && state.activeAssignment?.chat_enabled === true && !state.securityUncertain;
    useEffect(()=>{
        const assignmentId=state.activeAssignment?.id;
        setUnreadChannels({assignmentId,total:0,byChannel:{},ready:false});
        if(!chatAllowed) return;
        const unread=createSlackUnread({fetchSummary:options=>http.request("/api/v2/messaging/channels/unread/",options),
            visible:()=>!document.hidden && navigator.onLine!==false,onChange:snapshot=>setUnreadChannels({assignmentId,...snapshot,ready:true})});
        const receive=event=>unread.receive(event.detail),recover=()=>unread.recover(),invalidate=()=>unread.invalidate();
        window.addEventListener("bold:slack-event",receive);window.addEventListener("bold:slack-state",invalidate);
        window.addEventListener("bold:messaging-reconnect",invalidate);window.addEventListener("online",invalidate);window.addEventListener("focus",recover);
        document.addEventListener("visibilitychange",recover);recover();
        return ()=>{unread.dispose();window.removeEventListener("bold:slack-event",receive);window.removeEventListener("bold:slack-state",invalidate);
            window.removeEventListener("bold:messaging-reconnect",invalidate);window.removeEventListener("online",invalidate);window.removeEventListener("focus",recover);document.removeEventListener("visibilitychange",recover);};
    },[chatAllowed,state.activeAssignment?.id,state.authorizationRevision]);
    useEffect(() => {
        const assignmentId = state.activeAssignment?.id;
        setUnreadChats({assignmentId, total: 0, byEmployee: {}, byConversation: {}});
        if (!chatAllowed) return;
        const unread = createMessagingUnread({fetchSummary: options => http.request("/api/v2/messaging/unread/", options),
            onChange: snapshot => setUnreadChats({assignmentId, ...snapshot})});
        const receive = event => unread.receive(event.detail);
        const recover = () => {if (!document.hidden && navigator.onLine !== false) unread.recover();};
        window.addEventListener("bold:messaging-event", receive);
        for (const event of ["bold:messaging-reconnect", "focus", "online"]) window.addEventListener(event, recover);
        document.addEventListener("visibilitychange", recover);
        recover();
        return () => {
            unread.dispose(); window.removeEventListener("bold:messaging-event", receive);
            for (const event of ["bold:messaging-reconnect", "focus", "online"]) window.removeEventListener(event, recover);
            document.removeEventListener("visibilitychange", recover);
        };
    }, [chatAllowed, state.activeAssignment?.id, state.authorizationRevision]);
    if (!permissionCache.current) {
        permissionCache.current = createPermissionCache({
            onRevisionChange: revision => window.dispatchEvent(new CustomEvent("bold:permissions-revision", { detail: { revision } })),
            authorize: ({ assignmentId, permissionCode, unitId, resourceId }) => coreApi.authorize({
                assignment: assignmentId,
                permission_code: permissionCode,
                target_unit: unitId,
                ...(resourceId ? { resource_id: resourceId } : {}),
            }),
        });
    }
    const clearLocalSession = useCallback(() => {
        window.dispatchEvent(new Event("bold:private-cache-suspend"));
        generation.current++;
        clearNotifications();
        messagingController.current?.dispose(); messagingController.current = null; setMessagingConnection("disconnected");
        enteredFromLogin.current = false;
        setMfaChallenge("");
        setPasswordChangeRequired(false);
        setMfaEnrollmentRequired(false);
        setTotpSetup(null);
        setRecoveryCodes([]);
        setMfaEnabled(false);
        setMfaDialogOpen(false);
        setMfaManageSetup(null);
        setMfaManageCodes([]);
        setMfaManageBusy(false);
        setMfaManageError("");
        setMfaAssuranceRevision(0);
        http.setSession(false);
        permissionCache.current.clear();
        sessionStorage.removeItem("bold_v2_context");
        clearCore();
        updateCore({ sessionStatus: "anonymous" });
    }, [clearNotifications]);
    const logout = useCallback(async () => {
        if (!await protectPrivateWork() && !await confirmBold("No se pudo confirmar el guardado de todos los borradores. ¿Cerrar sesión de todas formas?")) return;
        await coreApi.logout().catch(() => {});
        clearLocalSession();
    }, [clearLocalSession]);
    const setActiveAssignment = useCallback(id => {
        generation.current++;
        clearNotifications();
        const assignment = getCoreState().assignments.find(item => item.id === id) || null;
        http.setAssignment(assignment?.id || null);
        permissionCache.current.clear();
        updateCore({ activeAssignment: assignment, error: "", securityUncertain: false, sessionStatus: assignment ? "ready" : "selecting" });
        persistSession();
    }, [clearNotifications]);
    async function restore(savedId) {
        const version = generation.current;
        const account = await coreApi.getCurrentAccount();
        const [employee, own, rawDirectory, units] = await Promise.all([
            coreApi.getEmployee(account.employee), coreApi.listOwnAssignments(account), coreApi.listAssignmentDirectory(), coreApi.listUnits()
        ]);
        if (version !== generation.current) return;
        const directory = rawDirectory.map(normalizeAssignment);
        const assignments = directory.filter(item => own.some(row => row.id === item.id));
        updateCore({ account, employee, directory, assignments, units });
        const entranceAssignment = selectEntranceAssignment(assignments, savedId, enteredFromLogin.current);
        if (assignments.length > 1 && !entranceAssignment) {
            updateCore({ activeAssignment: null, sessionStatus: "selecting", error: "" });
        } else setActiveAssignment(entranceAssignment);
        if (!assignments.length) updateCore({ error: "Tu cuenta no tiene asignaciones activas. Contacta al administrador." });
    }
    const can = useCallback(async (permissionCode, unitId = getCoreState().activeUnit?.id, resourceId) => {
        if (!real) return true;
        const assignment = getCoreState().activeAssignment?.id;
        if (!assignment) return false;
        return permissionCache.current.can({ assignmentId: assignment, permissionCode, unitId, resourceId });
    }, [real]);
    const refreshDirectory = useCallback(async () => {
        const version = generation.current;
        const directory = (await coreApi.listAssignmentDirectory()).map(normalizeAssignment);
        if (version === generation.current) {
            const current = getCoreState();
            const byId = new Map(directory.map(assignment => [assignment.id, assignment]));
            updateCore({
                directory,
                assignments: current.assignments.map(assignment => byId.get(assignment.id) || assignment),
                activeAssignment: byId.get(current.activeAssignment?.id) || current.activeAssignment,
            });
        }
        return directory;
    }, []);
    useEffect(() => {
        if (!real) { updateCore({ ...mockIdentity, sessionStatus: "ready" }); return () => clearCore(); }
        let mounted = true;
        clearCore(); updateCore({ sessionStatus: "loading" });
        window.addEventListener("bold:unauthorized", clearLocalSession);
        const saved = readSession();
        coreApi.restoreSession().then(result => {
            setMfaEnabled(Boolean(result.mfa_enabled));
            if (result.authenticated && result.password_change_required) {
                setPasswordChangeRequired(true);
                updateCore({ sessionStatus: "anonymous" });
                return;
            }
            if (result.authenticated && result.mfa_enrollment_required) {
                setMfaEnrollmentRequired(true);
                updateCore({ sessionStatus: "anonymous" });
                return;
            }
            if (result.authenticated) return restore(saved.assignmentId);
            updateCore({ sessionStatus: "anonymous" });
        }).catch(error => {
                if (mounted && error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" });
        });
        return () => { mounted = false; generation.current++; http.setSession(false); clearCore(); permissionCache.current.clear(); window.removeEventListener("bold:unauthorized", clearLocalSession); };
    }, []);
    useEffect(() => {
        if (!real || state.sessionStatus !== "ready" || !state.activeAssignment?.id) return undefined;
        const assignmentId = state.activeAssignment.id;
        const monitor = createPermissionMonitor({ assignmentId, cache: permissionCache.current,
            fetchRevision: () => coreApi.getPermissionRevision(),
            onInvalidate: detail => {
                updateCore({ securityUncertain: Boolean(detail.uncertain), authorizationRevision: getCoreState().authorizationRevision + 1, ...(detail.uncertain ? {presence: null} : {}) });
                window.dispatchEvent(new CustomEvent("bold:permissions-revision", { detail }));
                if (detail.contextChanged) {
                    // Rebuild Core identity/unit projections before remounting modules.
                    generation.current++;
                    const version = generation.current;
                    permissionCache.current.setUncertain(true);
                    updateCore({ sessionStatus: "loading" });
                    restore(assignmentId).catch(error => {
                        if (version === generation.current) { clearLocalSession(); updateCore({ error: error.message }); }
                    });
                }
            },
            onUnauthorized: clearLocalSession,
        });
        const change = event => monitor.localChange(event.detail?.revision);
        const control = event => { if (import.meta.env?.VITE_PERMISSION_CONTROL_ENABLED !== "false") monitor.control(event.detail?.envelope); };
        const disconnected = event => { if (event.detail?.assignmentId === assignmentId) monitor.disconnected(); };
        const recover = () => monitor.recover();
        const visibility = () => { if (document.visibilityState !== "hidden") recover(); };
        window.addEventListener("bold:permissions-changed", change);
        window.addEventListener("bold:control-message", control);
        window.addEventListener("bold:control-disconnected", disconnected);
        window.addEventListener("focus", recover);
        window.addEventListener("online", recover);
        window.addEventListener("offline", recover);
        document.addEventListener("visibilitychange", visibility);
        return () => {
            monitor.dispose();
            window.removeEventListener("bold:permissions-changed", change);
            window.removeEventListener("bold:control-message", control);
            window.removeEventListener("bold:control-disconnected", disconnected);
            window.removeEventListener("focus", recover);
            window.removeEventListener("online", recover);
            window.removeEventListener("offline", recover);
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [real, state.sessionStatus, state.activeAssignment?.id]);
    useEffect(() => {
        if (!real || state.sessionStatus !== "ready" || !state.activeAssignment?.id) return undefined;
        const assignmentId = state.activeAssignment.id;
        let mounted = true;
        const cacheScope = moduleScope(state);
        const savedNotifications = moduleCache.read(cacheScope, "notifications");
        const pushScope = backgroundPushScope(state);
        backgroundPush.sync(pushScope);
        const cachedRows = !state.securityUncertain && Array.isArray(savedNotifications) ? savedNotifications : [];
        setNotificationSnapshot({assignmentId, rows: cachedRows, error: ""});
        const report = error => {
            if (mounted && error?.name !== "AbortError") setNotificationSnapshot(current => ({ assignmentId, rows: current.assignmentId === assignmentId ? current.rows : [], error: error?.message || String(error) }));
        };
        let soundSettings = defaultNotificationSettings, settingsLoaded = false, previousRows = cachedRows.length ? cachedRows : null;
        let homeReady = false;
        const entrySound = createEntryNotificationSound({visible: () => homeReady && !document.hidden});
        const homeEntrance = event => {
            homeReady = event.detail?.ready === true && event.detail?.assignmentId === assignmentId;
            if (settingsLoaded) entrySound.update(previousRows, soundSettings);
        };
        window.addEventListener("bold:home-ready", homeEntrance);
        const soundController = new AbortController();
        http.request("/api/v2/auth/notification-settings/", {signal: soundController.signal}).then(value => {if (mounted && !settingsLoaded) {soundSettings = value; settingsLoaded = true; setNotificationPreferences({assignmentId, settings: value}); entrySound.update(previousRows, soundSettings);}}).catch(() => {});
        const changeSound = event => {soundSettings = event.detail; settingsLoaded = true; setNotificationPreferences({assignmentId, settings: soundSettings}); entrySound.update(previousRows, soundSettings);};
        window.addEventListener("bold:notification-sound-changed", changeSound);
        const online = () => navigator.onLine !== false;
        const store = createSessionNotifications({initialRows: cachedRows, onChange: rows => {
            if (mounted) {
                if (settingsLoaded && containsNewUnreadNotification(previousRows, rows)) {
                    const pushed = backgroundPush.active(pushScope);
                    if (!document.hidden || !soundSettings.desktop_enabled || globalThis.Notification?.permission !== "granted") playNotificationSound(soundSettings).catch(() => {});
                    const known = new Set(previousRows.map(row => String(row.id)));
                    if (!pushed) for (const row of rows.filter(row => !row.is_read && !known.has(String(row.id))).slice(0,3)) showDesktopNotification(row, soundSettings).catch(() => {});
                }
                previousRows = rows;
                if (settingsLoaded) entrySound.update(rows, soundSettings);
                setNotificationSnapshot({ assignmentId, rows, error: "" });
                if (!getCoreState().securityUncertain) moduleCache.write(cacheScope, "notifications", rows);
            }
        } });
        notificationController.current = store;
        if (getCoreState().securityUncertain) store.invalidate({ uncertain: true }).catch(report);
        const realtime = createNotificationRealtime();
        reportRealtime.current=realtime;realtime.watchReports(reportSubscribers.current.size>0);
        const chat = createMessagingSession({employeeId: state.account.employee,
            acknowledge: (conversation, ids, status, options) => http.request(`/api/v2/messaging/conversations/${conversation}/receipts/`, {...options, method: "POST", body: {message_ids: ids, state: status}}),
            emit: envelope => {if (mounted) window.dispatchEvent(new CustomEvent("bold:messaging-event", {detail: envelope}));},
            onError: error => {if (mounted && [401, 403].includes(error.status)) window.dispatchEvent(new Event("bold:unauthorized"));},
        });
        messagingController.current = chat;
        // The scheduler gates reads; a second visibility check could stall an in-flight batch.
        const sync = createNotificationSync({onError: report, canRunBackground: online, refresh: reason =>
            store.refresh({reason, force: true, immediate: reason === "notification-bootstrap"})});
        const reconcile = reason => sync.request(reason, {force: online(), event: reason === "notification-event"});
        // Retry exhausted receipt batches only on real connectivity events,
        // never from the notification coordinator's existing periodic timer.
        const recoverChat = () => chat.recover();
        const invalidate = event => {previousRows = null; store.invalidate(event.detail || {}).catch(report); previousRows = null;};
        window.addEventListener("bold:permissions-revision", invalidate);
        window.addEventListener("online", recoverChat);
        realtime.connect({ assignmentId, getTicket: coreApi.websocketTicket,
            onNotification: () => reconcile("notification-event"),
            onConnected: () => reconcile("notification-connected"),
            onReconnect: () => {reconcile("notification-reconnect"); chat.recover(); window.dispatchEvent(new Event("bold:messaging-reconnect"));},
            onMessaging: envelope => {
                if(envelope.event_type==='messaging.upload.changed'){
                    if(mounted && !getCoreState().securityUncertain)window.dispatchEvent(new CustomEvent('bold:upload-event',{detail:envelope}));
                }else if(envelope.event_type==='messaging.reminder.changed'){
                    if(mounted && !getCoreState().securityUncertain)window.dispatchEvent(new CustomEvent('bold:messaging-event',{detail:envelope}));
                }else chat.receive(envelope);
            },
            onSlack: envelope => {if (mounted && !getCoreState().securityUncertain) window.dispatchEvent(new CustomEvent("bold:slack-event", {detail:envelope}));},
            onReports: envelope => {if(mounted&&!getCoreState().securityUncertain)window.dispatchEvent(new CustomEvent('bold:reports-changed',{detail:envelope.payload}));},
            onAssistant: envelope => {if(mounted&&!getCoreState().securityUncertain)window.dispatchEvent(new CustomEvent('bold:assistant-changed',{detail:envelope}));},
            onControl: envelope => {
                if (!mounted) return;
                updateCore({presence: Array.isArray(envelope.payload?.presence?.rows) ? envelope.payload.presence : null});
                window.dispatchEvent(new CustomEvent("bold:control-message", { detail: { envelope } }));
            },
            onState: status => {
                sync.connection(status);
                if (mounted) setMessagingConnection(status);
                if (mounted && status !== "open") { updateCore({presence: null}); window.dispatchEvent(new CustomEvent("bold:control-disconnected", { detail: { assignmentId } })); }
            },
            onTerminal: error => {
                if (mounted && [401, 403].includes(error?.status)) window.dispatchEvent(new Event("bold:unauthorized"));
            },
            onError: report,
        }).catch(report);
        reconcile("notification-bootstrap");
        return () => {
            mounted = false; sync.dispose(); realtime.disconnect(); store.dispose(); chat.dispose();
            backgroundPush.suspend();
            if (messagingController.current === chat) messagingController.current = null;
            if (reportRealtime.current === realtime) reportRealtime.current = null;
            soundController.abort(); entrySound.dispose(); stopNotificationSound();
            window.removeEventListener("bold:home-ready", homeEntrance);
            window.removeEventListener("bold:notification-sound-changed", changeSound);
            if (notificationController.current === store) notificationController.current = null;
            window.removeEventListener("bold:permissions-revision", invalidate);
            window.removeEventListener("online", recoverChat);
        };
    }, [real, state.sessionStatus, state.activeAssignment?.id]);
    async function login(event) {
        event.preventDefault(); updateCore({ sessionStatus: "loading", error: "" });
        const form = new FormData(event.currentTarget);
        try {
            const result = await coreApi.login(form.get("email"), form.get("password"));
            if (result.mfa_required) { setPendingEmail(form.get("email")); setMfaChallenge(result.challenge); updateCore({ sessionStatus: "anonymous" }); return; }
            if (result.password_change_required) { setPasswordChangeRequired(true); updateCore({ sessionStatus: "anonymous" }); return; }
            if (result.mfa_enrollment_required) { setMfaEnrollmentRequired(true); updateCore({ sessionStatus: "anonymous" }); return; }
            enteredFromLogin.current = true; await restore();
        }
        catch (error) { enteredFromLogin.current = false; if (error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" }); }
    }
    async function verifyMfa(event) {
        event.preventDefault(); updateCore({ sessionStatus: "loading", error: "" });
        try {
            const result = await coreApi.verifyMfa(mfaChallenge, new FormData(event.currentTarget).get("code"), pendingEmail);
            setMfaChallenge("");
            setMfaEnabled(true);
            if (result.password_change_required) { setPasswordChangeRequired(true); updateCore({ sessionStatus: "anonymous" }); return; }
            enteredFromLogin.current = true; await restore();
        }
        catch (error) { if (error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" }); }
    }
    async function requestRecovery(event) {
        event.preventDefault(); setRecoveryMessage("");
        try { const result = await coreApi.requestPasswordReset(new FormData(event.currentTarget).get("email")); setRecoveryMessage(result.detail); }
        catch (error) { setRecoveryMessage(error.message); }
    }
    async function confirmRecovery(event, token) {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement), password = form.get("password");
        if (password !== form.get("password_confirm")) { updateCore({ error: "Las contraseñas no coinciden." }); return false; }
        try { const result = await coreApi.confirmPasswordReset(token, password); formElement.reset(); history.replaceState({}, "", location.pathname); setRecoveryMessage(result.detail); updateCore({ error: "" }); return true; }
        catch (error) { updateCore({ error: error.message }); return false; }
    }
    async function confirmInvitation(event, token) {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement), password = form.get("password");
        if (password !== form.get("password_confirm")) { updateCore({ error: "Las contraseñas no coinciden." }); return false; }
        try { const result = await coreApi.confirmInvitation(token, password); formElement.reset(); history.replaceState({}, "", location.pathname); setRecoveryMessage(result.detail); updateCore({ error: "" }); return true; }
        catch (error) { updateCore({ error: error.message }); return false; }
    }
    async function changeRequiredPassword(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget), password = form.get("password");
        if (password !== form.get("password_confirm")) { updateCore({ error: "Las contraseñas no coinciden." }); return; }
        updateCore({ sessionStatus: "loading", error: "" });
        try {
            const result = await coreApi.changePassword(form.get("current_password"), password);
            clearLocalSession();
            setRecoveryMessage(result.detail);
        } catch (error) {
            if (error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" });
        }
    }
    async function startMfaEnrollment(event) {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        updateCore({ sessionStatus: "loading", error: "" });
        try { setTotpSetup(await coreApi.setupTotp("Aplicación autenticadora", form.get("current_password"))); formElement.reset(); updateCore({ sessionStatus: "anonymous" }); }
        catch (error) { if (error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" }); }
    }
    async function confirmMfaEnrollment(event) {
        event.preventDefault(); updateCore({ sessionStatus: "loading", error: "" });
        try {
            const form = new FormData(event.currentTarget);
            const result = await coreApi.confirmTotp(totpSetup.method_id, form.get("code"), form.get("current_password"));
            setMfaEnabled(true);
            setRecoveryCodes(result.recovery_codes);
            updateCore({ sessionStatus: "anonymous" });
        } catch (error) { if (error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" }); }
    }
    async function finishMfaEnrollment() {
        setMfaEnrollmentRequired(false); setTotpSetup(null); setRecoveryCodes([]);
        enteredFromLogin.current = true;
        updateCore({ sessionStatus: "loading", error: "" });
        try { await restore(); } catch (error) { if (error.name !== "AbortError") updateCore({ error: error.message, sessionStatus: "anonymous" }); }
    }
    const openMfaManagement = useCallback(() => { setMfaDialogOpen(true); setMfaManageError(""); }, []);
    useEffect(() => {
        if (!mfaDialogOpen) return;
        let live = true;
        setDevices([]);
        coreApi.mfaDevices().then(result => { if (live) setDevices(result.devices); })
            .catch(error => { if (live) setMfaManageError(error.message); });
        return () => { live = false; };
    }, [mfaDialogOpen]);
    async function removeDevice(event) {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        setMfaManageBusy(true); setMfaManageError("");
        try {
            await coreApi.stepUpMfa(form.get("code"));
            const result = await coreApi.removeMfaDevice(form.get("method_id"), form.get("current_password"));
            setDevices(result.devices); formElement.reset();
        } catch (error) { setMfaManageError(error.message); }
        finally { setMfaManageBusy(false); }
    }
    function closeMfaManagement() {
        if (mfaManageBusy) return;
        setMfaDialogOpen(false); setMfaManageSetup(null); setMfaManageCodes([]); setMfaManageError("");
    }
    async function startManagedMfa(event) {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        setMfaManageBusy(true); setMfaManageError("");
        try {
            if (mfaEnabled) await coreApi.stepUpMfa(form.get("code"));
            setMfaManageSetup(await coreApi.setupTotp(form.get("label"), form.get("current_password")));
            formElement.reset();
        }
        catch (error) { setMfaManageError(error.message); }
        finally { setMfaManageBusy(false); }
    }
    async function confirmManagedMfa(event) {
        event.preventDefault(); setMfaManageBusy(true); setMfaManageError("");
        try {
            const form = new FormData(event.currentTarget);
            const result = await coreApi.confirmTotp(mfaManageSetup.method_id, form.get("code"), form.get("current_password"));
            setMfaEnabled(true); setMfaManageSetup(null); setMfaManageCodes(result.recovery_codes); setDevices(result.devices || []);
            setMfaAssuranceRevision(current => current + 1);
        } catch (error) { setMfaManageError(error.message); }
        finally { setMfaManageBusy(false); }
    }
    async function disableManagedMfa(event) {
        event.preventDefault(); setMfaManageBusy(true); setMfaManageError("");
        const form = new FormData(event.currentTarget);
        try {
            const result = await coreApi.disableMfa(form.get("current_password"), form.get("code"));
            clearLocalSession(); setRecoveryMessage(result.detail);
        } catch (error) { setMfaManageError(error.message); setMfaManageBusy(false); }
    }
    const { account, assignments, error } = state;
    const active = state.activeAssignment?.id || "", busy = state.sessionStatus === "loading";
    if (real && (!account || !active)) return <LoginScreen
        title={loginTitle} error={error} busy={busy} account={account} assignments={assignments}
        active={active} mfaChallenge={mfaChallenge} recoveryMessage={recoveryMessage}
        passwordChangeRequired={passwordChangeRequired} mfaEnrollmentRequired={mfaEnrollmentRequired} totpSetup={totpSetup} recoveryCodes={recoveryCodes}
        onLogin={login} onMfa={verifyMfa} onRecovery={requestRecovery} onRecoveryConfirm={confirmRecovery} onInvitationConfirm={confirmInvitation} onPasswordChange={changeRequiredPassword}
        onStartMfaEnrollment={startMfaEnrollment} onConfirmMfaEnrollment={confirmMfaEnrollment} onFinishMfaEnrollment={finishMfaEnrollment}
        onAssignmentChange={setActiveAssignment} onLogout={logout}
    />;
    if (state.sessionStatus !== "ready") return null;
    const notifications = { rows: notificationSnapshot.assignmentId === active && !state.securityUncertain ? notificationSnapshot.rows : [], error: notificationSnapshot.assignmentId === active ? notificationSnapshot.error : "", settings: notificationPreferences.assignmentId === active ? notificationPreferences.settings : defaultNotificationSettings, getRows: notificationRows, setRead: setNotificationRead, dismiss: dismissNotification, clear: () => notificationController.current?.clear() || Promise.resolve() };
    function updateProfile(profile) {
        const current = getCoreState(), employeeId = current.account?.employee;
        const initials = profile.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("");
        const change = row => row.personId === employeeId || row.employee === employeeId ? {...row, name: profile.name, employee_name: profile.name, initials, avatar_url: profile.avatar_url} : row;
        const assignments = current.assignments.map(change);
        updateCore({account: {...current.account, avatar_url: profile.avatar_url, biography: profile.biography, banner_color: profile.banner_color}, employee: {...current.employee, full_name: profile.name}, assignments, activeAssignment: assignments.find(row => row.id === current.activeAssignment?.id) || current.activeAssignment, directory: current.directory.map(change), presence: current.presence ? {...current.presence, rows: current.presence.rows.map(row => row.employee_id === employeeId ? {...row, name: profile.name, avatar_url: profile.avatar_url} : row)} : null});
    }
    const unread = chatAllowed && unreadChats.assignmentId === state.activeAssignment?.id ? unreadChats : {total: 0, byEmployee: {}, byConversation: {}};
    const slackUnread=chatAllowed && unreadChannels.assignmentId===state.activeAssignment?.id ? unreadChannels : {total:0,byChannel:{},ready:false};
    const value = { ...state, ...http.getSession(), updateProfile, notifications, reports:{watch:subscribeReports}, slack:{unread:slackUnread}, messaging: {connection: messagingConnection, markDelivered, markRead, unread}, sessionEntrance: enteredFromLogin.current, finishSessionEntrance, setActiveAssignment, refreshDirectory, logout, websocketTicket: coreApi.websocketTicket, mfa: { enabled: mfaEnabled, open: openMfaManagement, assuranceRevision: mfaAssuranceRevision }, permissions: { can } };
    return <CoreContext.Provider value={value}><>{children}<MfaManagementDialog
        open={mfaDialogOpen} devices={devices} onRemove={removeDevice} enabled={mfaEnabled} busy={mfaManageBusy} error={mfaManageError} setup={mfaManageSetup} recoveryCodes={mfaManageCodes}
        onClose={closeMfaManagement} onStart={startManagedMfa} onConfirm={confirmManagedMfa} onDisable={disableManagedMfa} onTest={logout}
    /></></CoreContext.Provider>;
}
