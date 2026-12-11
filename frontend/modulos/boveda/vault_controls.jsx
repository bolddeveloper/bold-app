import {useState} from "react";

export function Permissions({value, change}) {
    return <fieldset className="vault-switches"><legend>Permisos de fichas</legend>
        <button type="button" aria-pressed={!value.can_edit && !value.can_create}
            onClick={() => change({...value, can_edit:false, can_create:false})}>Solo lectura</button>
        {[["can_edit","Editar"],["can_create","Crear"]].map(([key,label]) =>
            <label key={key}><input type="checkbox" role="switch" checked={Boolean(value[key])}
                onChange={e => change({...value, [key]:e.target.checked})}/>{label}</label>)}
    </fieldset>;
}

export function CompaniesPicker({companies, selected, change}) {
    const [search, setSearch] = useState("");
    const visible = companies.filter(c => c.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
    return <fieldset className="vault-company-picker"><legend>Empresas</legend>
        {!!companies.length && <label>Buscar empresa<input type="search" value={search} onChange={e => setSearch(e.target.value)}/></label>}
        <div className="vault-company-options">{visible.map(c => <label key={c.id}>
            <input type="checkbox" checked={selected.includes(c.id)} onChange={e =>
                change(e.target.checked ? [...selected,c.id] : selected.filter(id => id !== c.id))}/>{c.name}</label>)}</div>
        <small>{selected.length === 1 ? "1 empresa seleccionada" : selected.length + " empresas seleccionadas"}</small>
    </fieldset>;
}

export function CodeField() {
    return <label>Código de tu autenticador<input type="password" name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/></label>;
}

export function TrustManager({status, busy, submit}) {
    const managed = status.managed || [];
    const [editing,setEditing] = useState(null);
    const [revoking,setRevoking] = useState(false);
    function edit(row, revoke = false) {
        setRevoking(revoke);
        setEditing({...row});
    }
    return <section className="vault-panel"><h2>Mis empleados de confianza</h2>
        <p>{managed.length} de 3 designaciones</p>
        <ul>{managed.map(row => <li key={row.id}><div><strong>{row.name}</strong><small>
            {row.all_companies ? "Todas las empresas actuales y futuras" : row.companies.length + " empresas"} · Lectura{row.can_edit && " · Edición"}{row.can_create && " · Creación"}</small></div>
            <button disabled={busy} onClick={() => edit(row)}>Modificar</button><button disabled={busy} onClick={() => edit(row,true)}>Revocar</button></li>)}</ul>
        {!editing && managed.length < 3 && <button onClick={() => edit({employee:"", companies:[], all_companies:false})}>Designar empleado</button>}
        {editing && <form key={String(editing.id || "new") + revoking} className="vault-trust-form" onSubmit={async e => {
            e.preventDefault();
            const input=e.currentTarget.elements.code, code=input.value; input.value="";
            if (await submit("POST","trust/",{employee:editing.employee, companies:editing.companies,
                all_companies:editing.all_companies, can_create:!!editing.can_create, can_edit:!!editing.can_edit, revoke:revoking,code})) setEditing(null);
        }}><fieldset disabled={busy}>
            {editing.id ? <strong>{editing.name}</strong> : <label>Empleado de IT<select required value={editing.employee} onChange={e => setEditing({...editing,employee:e.target.value})}>
                <option value="">Seleccionar empleado</option>{(status.candidates || []).filter(c=>!managed.some(m=>m.employee===c.id)).map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}</select></label>}
            {!revoking && <><label className="vault-toggle"><input type="checkbox" checked={editing.all_companies} onChange={e=>setEditing({...editing,all_companies:e.target.checked})}/>Todas las empresas actuales y futuras</label>
                {!editing.all_companies && <CompaniesPicker companies={status.company_options} selected={editing.companies} change={companies=>setEditing({...editing,companies})}/>}
                <Permissions value={editing} change={setEditing}/></>}
            <CodeField/><div className="vault-actions"><button className="vault-primary" disabled={!revoking && !editing.all_companies && !editing.companies.length}>{revoking ? "Confirmar revocación" : "Guardar designación"}</button>
            <button type="button" onClick={()=>setEditing(null)}>Cancelar</button></div></fieldset></form>}
    </section>;
}
