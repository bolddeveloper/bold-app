import {useEffect, useRef, useState} from "react";
import QRCode from "qrcode";

export function AuthenticatorSetup({setup}) {
    const canvas = useRef(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let active = true;
        setFailed(false);
        QRCode.toCanvas(canvas.current, setup.provisioning_uri, {width:224, margin:4}).catch(() => {
            if (active) setFailed(true);
        });
        return () => { active = false; };
    }, [setup.provisioning_uri]);
    return <>
        <p>Escanea el código QR con la aplicación autenticadora del dispositivo que vas a añadir.</p>
        <canvas ref={canvas} hidden={failed} role="img" aria-label="Código QR para vincular este autenticador" style={{maxWidth:"100%",height:"auto"}}/>
        {failed && <p role="status">Usa la clave manual para vincular el dispositivo.</p>}
        <details><summary>Introducir la clave manualmente</summary><code className="core_mfa_secret">{setup.secret}</code></details>
    </>;
}
