import assert from "node:assert/strict";
import {createRequire} from "node:module";
import os from "node:os";
import path from "node:path";
import {createServer} from "vite";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.BOLD_PLAYWRIGHT || path.join(process.env.LOCALAPPDATA, "BOLDApp/validation/runtime/node_modules/playwright"));
const server = await createServer({
    configFile: false, cacheDir: path.join(os.tmpdir(), "bold-offboarding-ui"),
    resolve: {dedupe: ["react", "react-dom", "lucide-react", "sweetalert2", "qrcode"]},
    esbuild: {jsx: "automatic"}, optimizeDeps: {entries: ["tests/fixtures/offboarding.jsx"]},
    server: {host: "127.0.0.1", port: 0, fs: {allow: [path.resolve("..")]}}
});
let browser;
try {
    await server.listen();
    browser = await chromium.launch({channel: process.env.BOLD_BROWSER_CHANNEL || undefined});
    const page = await browser.newPage();
    const errors = [], payloads = [];
    page.on("pageerror", error => errors.push(error.message));
    const preview = {employee_id: "source", active_sessions: 0, modules: [{resources: [{required: true}]}]};
    let response = {status: 400, json: {detail: "El proyecto requiere un destino de la misma unidad."}};
    let verified = 0;
    const transfers = [];
    await page.route("**/api/v2/**", async route => {
        const url = new URL(route.request().url());
        if (url.pathname.endsWith("/offboarding-preview/")) return route.fulfill({json: preview});
        if (url.pathname.endsWith("/release-position/")) {
            transfers.push(route.request().postDataJSON());
            return route.fulfill({json: {}});
        }
        if (url.pathname.endsWith("/offboard/")) {
            payloads.push(route.request().postDataJSON());
            return route.fulfill(response);
        }
        if (url.pathname.endsWith("/step-up/")) {
            verified++;
            response = {status: 201, json: {status: "completed"}};
            return route.fulfill({json: {}});
        }
        assert.ok(url.pathname.endsWith("/sessions/"));
        await route.fulfill({json: {count: 0, results: []}});
    });
    await page.route("**/offboarding-fixture", route => route.fulfill({
        contentType: "text/html", body: '<div id="root"></div><script type="module" src="/tests/fixtures/offboarding.jsx"></script>'
    }));
    await page.goto("http://127.0.0.1:" + server.httpServer.address().port + "/offboarding-fixture");
    await page.getByRole("button", {name: "Preparar baja"}).click();
    await page.getByRole("button", {name: "Transferir por defecto a"}).click();
    await page.getByRole("option", {name: /Relevo de prueba/}).click();
    const form = page.locator(".admin_offboarding");
    await form.locator("textarea").fill("Motivo de prueba");
    const submit = form.getByRole("button", {name: "Ejecutar baja y transferencia"});
    await submit.click();
    await page.getByRole("button", {name: "Cancelar", exact: true}).click();
    assert.equal(payloads.length, 0);
    await submit.click();
    await page.getByRole("button", {name: "Confirmar baja", exact: true}).click();
    const zone = page.locator(".admin_danger_zone");
    await zone.getByText(response.json.detail, {exact: true}).waitFor();
    assert.equal(await form.locator("textarea").inputValue(), "Motivo de prueba");
    response = {status: 403, json: {detail: "Esta operación requiere una verificación MFA reciente."}};
    await submit.click();
    await page.getByRole("button", {name: "Confirmar baja", exact: true}).click();
    await page.locator(".swal2-input").fill("123456");
    await page.getByRole("button", {name: "Continuar", exact: true}).click();
    await zone.getByText("Baja completada y responsabilidades transferidas.", {exact: true}).waitFor();
    assert.equal(verified, 1);
    assert.deepEqual(payloads, Array(3).fill({reason: "Motivo de prueba", default_target_assignment: "assignment", allow_unassigned: false}));
    assert.equal(await form.count(), 0);
    await page.locator(".admin_position_row").filter({hasText: "Junior"}).getByRole("button", {name: "Trasladar trabajo y retirar"}).click();
    await page.locator(".swal2-select").selectOption("mid");
    await page.getByRole("button", {name: "Continuar", exact: true}).click();
    await page.getByText(/pasarán de Junior · IT a Mid · IT/).waitFor();
    await page.getByRole("button", {name: "Continuar", exact: true}).click();
    await page.locator(".swal2-input").fill("Ascenso de prueba");
    await page.getByRole("button", {name: "Continuar", exact: true}).click();
    await page.locator(".swal2-input").fill("123456");
    await page.getByRole("button", {name: "Continuar", exact: true}).click();
    await page.getByText("Cambio de cargo completado").waitFor();
    assert.deepEqual(transfers, [{assignment: "junior", reason: "Ascenso de prueba", target_assignment: "mid"}]);
    assert.equal(verified, 2);
    assert.deepEqual(errors, []);
    console.log("Baja y cambio de cargo verificados con confirmación, origen, destino y MFA.");
} finally {
    await browser?.close();
    await server.close();
}
