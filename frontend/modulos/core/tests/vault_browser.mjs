// Exercise the UI with synthetic API responses. Django tests cover the same endpoints with real cookies and CSRF.
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import {createRequire} from "node:module";
import {createServer} from "vite";
import react from "@vitejs/plugin-react";
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.BOLD_PLAYWRIGHT || path.join(process.env.LOCALAPPDATA, "BOLDApp/validation/runtime/node_modules/playwright"));
const server = await createServer({configFile:false, root:process.cwd(), plugins:[react({include:/\.jsx$/})],
    envDir:false, resolve:{dedupe:["react","react-dom","lucide-react"]}, cacheDir:path.join(os.tmpdir(),"bold-vault-browser"),
    optimizeDeps:{entries:["tests/fixtures/vault-preview.html"]}, server:{host:"127.0.0.1",port:0,fs:{allow:[path.resolve("..")]}}});
let browser;
try {
    await server.listen();
    const origin = "http://127.0.0.1:" + server.httpServer.address().port;
    browser = await chromium.launch({channel:process.env.BOLD_BROWSER_CHANNEL || undefined});
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const companies = [{id:"alpha",name:"Empresa Alfa"},{id:"beta",name:"Empresa Beta"},{id:"gamma",name:"Empresa Gamma"}];
    const catalog = {companies:[],kinds:{hosting:"Hosting",shopify:"Shopify"},entries:[]};
    let fields, ticketState = "locked", approvals = 0, catalogReads = 0;
    const value = " credencial ficticia /api/v2/media/images/00000000-0000-4000-8000-000000000000/ ";
    await page.route("**/*", async route => {
        const {origin:site,pathname} = new URL(route.request().url());
        if (site !== origin) return route.abort();
        if (!pathname.startsWith("/api/v2/vault/")) return route.continue();
        const body = route.request().postData() ? route.request().postDataJSON() : {};
        let result;
        switch (pathname.slice("/api/v2/vault/".length)) {
            case "access/":
                if (route.request().method() === "POST") ticketState="pending";
                result={state:ticketState, request_id:"fixture-ticket", reader:true, can_approve:true, company_options:companies,
                    pending:ticketState === "pending" ? [{id:"fixture-ticket",name:"Empleado ficticio",unit:"IT"}] : []}; break;
            case "access/fixture-ticket/approve/":
                assert.deepEqual(body.companies,["alpha","gamma"]);
                catalog.companies=companies.filter(company => body.companies.includes(company.id));
                assert.equal(body.code,"123456"); ticketState="approved"; approvals++;
                result={state:"approved",request_id:"fixture-ticket",reader:true,can_approve:true,pending:[]}; break;
            case "unlock/":
                assert.equal(body.request_id, "fixture-ticket"); assert.equal(ticketState,"approved");
                result = {grant:"fixture",server_time:new Date().toISOString(),expires_at:new Date(Date.now()+600000).toISOString()}; break;
            case "catalog/": assert.equal(approvals,1); catalogReads++; result=catalog; break;
            case "companies/":
                return route.fulfill({status:204});
            case "entries/":
                fields=body.fields;
                result={id:"entry",label:body.label,company:body.company,kind:body.kind,revision:1};
                catalog.entries.push(result); break;
            case "entries/entry/open/": result={...catalog.entries[0],fields}; break;
            case "lock/": ticketState="locked"; result={}; break;
            default: throw new Error("Ruta inesperada");
        }
        await route.fulfill({json:result,headers:{"Cache-Control":"private, no-store"}});
    });
    await page.goto(origin + "/tests/fixtures/vault-preview.html", {waitUntil:"commit", timeout:60000});
    assert.equal(await page.getByLabel("Contraseña de BOLD", {exact:true}).count(),0);
    await page.getByRole("button", {name:"Solicitar acceso"}).click();
    await page.getByRole("button", {name:"Revisar solicitud"}).click();
    assert.equal(await page.getByRole("button",{name:"Autorizar 10 min"}).isDisabled(), true);
    await page.getByRole("checkbox",{name:"Empresa Alfa"}).check();
    await page.getByLabel("Buscar empresa").fill("Gamma");
    await page.getByRole("checkbox",{name:"Empresa Gamma"}).focus();
    await page.keyboard.press("Space");
    await page.getByText("2 empresas seleccionadas").waitFor();
    await page.getByLabel("Código de tu autenticador").fill("123456");
    await page.getByRole("button", {name:"Autorizar 10 min"}).click();
    assert.equal(catalogReads,0);
    await page.getByRole("button", {name:"Abrir gestor"}).click();
    const scopeFilter = page.getByRole("combobox",{name:"Empresa",exact:true});
    assert.deepEqual(await scopeFilter.locator("option").allTextContents(),["Empresas autorizadas","Empresa Alfa","Empresa Gamma"]);
    assert.equal(await scopeFilter.evaluate(el=>parseFloat(getComputedStyle(el).borderRadius) >= 10),true);
    await page.getByRole("button", {name:"Añadir empresa"}).click();
    await page.getByLabel("Nombre de la empresa").fill("Empresa ficticia");
    await page.getByRole("button",{name:"Guardar empresa"}).click();
    await page.getByRole("button",{name:"Nueva credencial"}).click();
    await page.getByLabel("Nombre del servicio").fill("Tienda de prueba");
    await page.getByRole("combobox",{name:/^Tipo/}).selectOption("shopify");
    await page.getByLabel("Valor de Usuario").fill("operador");
    await page.getByLabel("Valor de Contraseña").fill(value);
    await page.getByRole("button",{name:"Añadir campo"}).click();
    await page.getByLabel("Nombre del campo").last().fill("Código");
    await page.getByLabel("Valor de Código").fill("sintético");
    await page.getByRole("button",{name:"Guardar",exact:true}).click();
    await page.getByRole("button",{name:"Abrir Tienda de prueba"}).click();
    await page.getByRole("heading",{name:"Ficha de acceso"}).waitFor();
    assert.equal(await page.locator("textarea").count(),0);
    await page.evaluate(()=>document.documentElement.classList.add("theme_dark"));
    await page.getByRole("button",{name:"Mostrar y editar"}).nth(1).click();
    assert.equal(await page.getByLabel("Valor de Contraseña").inputValue(),value);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    await page.setViewportSize({width:1280,height:800});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    await page.evaluate(()=>window.dispatchEvent(new Event("pagehide")));
    await page.getByRole("heading",{name:"Gestor bloqueado"}).waitFor();
    assert.equal(await page.locator("textarea").count(),0);
    await page.reload();
    await page.getByRole("button",{name:"Solicitar acceso"}).waitFor();
    assert.equal(await page.evaluate(()=>localStorage.length + sessionStorage.length),0);
    await page.goto(origin + "/tests/fixtures/vault-preview.html?qr");
    const canvas = page.getByRole("img",{name:"Código QR para vincular este autenticador"});
    await canvas.waitFor();
    await page.waitForFunction(() => document.querySelector("canvas")?.width === 224);
    const pixels = await canvas.evaluate(node => [...node.getContext("2d").getImageData(0,0,224,224).data].filter((_,i) => i%4===0));
    assert.ok(pixels.includes(0) && pixels.includes(255));
    await page.getByText("Introducir la clave manualmente").click();
    await page.getByText("JBSWY3DPEHPK3PXP").waitFor();
    assert.deepEqual(errors,[]);
    console.log("Gestor IT: alta, campos variables, lectura exacta, ocultación, bloqueo y recarga verificados en Chromium.");
} finally {
    await browser?.close();
    await server.close();
}
