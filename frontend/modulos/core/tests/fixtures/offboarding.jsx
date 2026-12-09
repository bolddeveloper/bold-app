import React from "react";
import {createRoot} from "react-dom/client";
import {Employees} from "../../../administrativo/admin_module.jsx";
import {http} from "../../http_client.js";
import "../../motion_v3.css";
http.setSession(true);
const rows = [{id: "source", full_name: "Empleado de prueba", is_active: true, assignments: [
    {id: "junior", role_title: "Junior", unit_name: "IT", is_active: true},
    {id: "mid", role_title: "Mid", unit_name: "IT", is_active: true}]},
    {id: "replacement", full_name: "Relevo de prueba", is_active: true,
     assignments: [{id: "assignment", role_title: "Diseño", unit_name: "IT", is_active: true}]}];
createRoot(document.querySelector("#root")).render(<Employees rows={rows} organization={{positions: []}}
    reload={async () => {}} refreshDirectory={async () => {}} setNotice={() => {}} />);
