import React from "react";
import {createRoot} from "react-dom/client";
import VaultModule from "../../../boveda/vault_module.jsx";
import {AuthenticatorSetup} from "../../authenticator_setup.jsx";
import {http} from "../../http_client.js";
http.setSession(true);
http.setAssignment("fixture");
const setup = {secret:"JBSWY3DPEHPK3PXP", provisioning_uri:"otpauth://totp/Bold%3Aprueba?secret=JBSWY3DPEHPK3PXP&issuer=Bold"};
createRoot(document.getElementById("root")).render(location.search === "?qr" ? <AuthenticatorSetup setup={setup}/> : <VaultModule mfa/>);
