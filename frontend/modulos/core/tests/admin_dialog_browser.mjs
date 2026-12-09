import assert from "node:assert/strict";
import path from "node:path";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.BOLD_PLAYWRIGHT || path.join(process.env.LOCALAPPDATA, "BOLDApp/validation/runtime/node_modules/playwright"));
const browser = await chromium.launch({channel: process.env.BOLD_BROWSER_CHANNEL || undefined});
try {
    const page = await browser.newPage();
    await page.setContent('<button id="opener">Abrir confirmación</button>');
    await page.addScriptTag({path: require.resolve("sweetalert2/dist/sweetalert2.all.js")});
    for (const file of ["../administrativo/admin.css", "motion_v3.css"]) {
        await page.addStyleTag({path: path.resolve(file)});
    }
    await page.evaluate(() => {
        document.querySelector("#opener").onclick = async () => {
            const result = await Swal.fire({title: "¿Confirmar baja del empleado?", icon: "warning",
                customClass: {popup: "admin_swal"}, showCancelButton: true});
            document.body.dataset.result = result.isConfirmed ? "confirmed" : "dismissed";
        };
    });
    for (const reducedMotion of ["no-preference", "reduce"]) {
        await page.emulateMedia({reducedMotion});
        for (const action of ["confirm", "cancel", "escape"]) {
            await page.locator("#opener").click();
            const popup = page.locator(".admin_swal");
            await popup.waitFor();
            // Reproduce closing after the entrance has already finished.
            await popup.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
            if (action === "escape") await page.keyboard.press("Escape");
            else await popup.locator(".swal2-" + action).click();
            await page.locator(".swal2-container").waitFor({state: "detached", timeout: 2500});
            await page.waitForFunction(() => document.activeElement.id === "opener");
            assert.equal(await page.locator("body").getAttribute("data-result"), action === "confirm" ? "confirmed" : "dismissed");
        }
    }
    console.log("Administración: confirmar, cancelar, Escape y retorno del foco con y sin movimiento.");
} finally {
    await browser.close();
}
