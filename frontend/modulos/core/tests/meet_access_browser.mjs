import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import {createRequire} from "node:module";
import {createServer} from "vite";
import react from "@vitejs/plugin-react";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.BOLD_PLAYWRIGHT || path.join(process.env.LOCALAPPDATA,"BOLDApp/validation/runtime/node_modules/playwright"));
const server = await createServer({configFile:false, envDir:false, plugins:[react()],
    resolve:{dedupe:["react","react-dom","lucide-react"]}, cacheDir:path.join(os.tmpdir(),"bold-meet-access-test"),
    optimizeDeps:{entries:["tests/fixtures/meet-access.html"]}, server:{host:"127.0.0.1",port:0,fs:{allow:[path.resolve("..")]}}});
let browser;
try {
    await server.listen();
    const origin = "http://127.0.0.1:" + server.httpServer.address().port;
    browser = await chromium.launch({channel:process.env.BOLD_BROWSER_CHANNEL || undefined});
    for (const [width,dark] of [[390,true],[1280,false]]) {
        const page = await browser.newPage({viewport:{width,height:850},reducedMotion:"reduce"});
        const problems = [];
        page.on("pageerror", e => problems.push(e.message));
        let state = "locked", reads = 0, deadline = 0;
        await page.route("**/api/v2/workspace/meet-history/**", async route => {
            const {pathname} = new URL(route.request().url());
            if (pathname.endsWith("meet-history/")) {
                assert.equal(state,"open"); ++reads;
                return route.fulfill({json:{count:1,results:[{id:1,organizer:"Organizador ficticio",started:"2026-12-09T12:00:00Z",ended:"2026-12-09T12:15:00Z",multiple_participants:true,reference:"",revision:1}]}});
            }
            if (state === "open" && Date.now() >= deadline) state = "locked";
            if (pathname.endsWith("/approve/")) {
                assert.equal(route.request().postDataJSON().code,"123456");
                state = "open"; deadline = Date.now() + 2500;
            } else if (route.request().method() === "POST") {
                state = "pending"; deadline = Date.now() + 600000;
            }
            return route.fulfill({json:{state,server_time:new Date().toISOString(),expires_at:state === "locked" ? null : new Date(deadline).toISOString(),
                can_approve:true,pending:state === "pending" ? [{id:"abc",name:"Solicitante ficticio",unit:"Equipo de IT"}] : []}});
        });
        await page.goto(origin + "/tests/fixtures/meet-access.html");
        await page.evaluate(isDark => document.documentElement.classList.toggle("theme_dark", isDark), dark);
        await page.getByRole("button",{name:"Solicitar acceso"}).click();
        await page.getByRole("button",{name:"Revisar solicitud"}).click();
        assert.equal(reads,0);
        await page.getByLabel("Código de tu autenticador").fill("123456");
        await page.getByRole("button",{name:"Autorizar 10 min"}).click();
        await page.getByText("Organizador ficticio").waitFor();
        await page.getByRole("button",{name:"Añadir referencia"}).click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
        await page.getByRole("heading",{name:"Historial protegido"}).waitFor();
        assert.equal(await page.getByText("Organizador ficticio").count(),0);
        assert.equal(await page.locator('input[type="password"]').count(),0);
        assert.deepEqual(problems,[]);
        await page.close();
    }
    console.log("Registro de Meet: bloqueo, aprobación, caducidad y dimensiones verificados en escritorio y móvil.");
} finally {
    await browser?.close();
    await server.close();
}
