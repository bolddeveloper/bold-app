# Gestor de credenciales de IT

El botón de llave de la barra superior abre Credenciales y reúne empresas, servicios y campos configurables. La empresa es un registro propio del gestor y puede tener varios accesos del mismo tipo. El directorio de Marcas tiene permisos independientes. Todos los empleados con una asignación activa en el departamento configurado pueden abrir, actualizar y eliminar las fichas del gestor.

## Configuración y recuperación

1. En el entorno privado del backend, establece `VAULT_IT_UNIT_ID` con el UUID exacto de la unidad de IT. La aplicación utiliza la asignación seleccionada y comprueba su vigencia en cada petición.
2. Genera una clave independiente con `cryptography.fernet.Fernet.generate_key()` en una herramienta o sesión privada. En Oracle guarda `BOLD_VAULT_KEYS` en el archivo privado indicado por `BOLD_VAULT_ENV_FILE`, separado del `.env.oracle` y de los respaldos de PostgreSQL. Inyéctala exclusivamente al backend y conserva una copia en el almacén de secretos de infraestructura, con acceso restringido. Evita imprimirla en registros o compartirla en BOLD. Sin esta clave y la unidad configurada, el módulo queda deshabilitado.
3. Aplica las migraciones normales con `python manage.py migrate`. Verifica con una ficha ficticia que un empleado de IT puede abrirla y un empleado de otro departamento carece de acceso.
4. Para recuperar el servicio hacen falta tanto el respaldo de PostgreSQL como las claves correspondientes. Valida una restauración aislada antes de incorporar contraseñas reales. En una rotación, antepón la nueva clave a la lista separada por comas. Las fichas se cifran con la primera al guardarlas y se pueden leer con las anteriores. Conserva las claves necesarias para las fichas pendientes de rotación y para respaldos vigentes.

## Datos y acceso

Los nombres de empresas, tipos, nombres de servicio, fechas y revisiones son metadatos. Introduce usuarios, contraseñas, URL privadas, códigos y notas en los campos de la ficha, cuyos nombres y valores se cifran juntos. El cifrado autenticado vincula esos campos con la ficha, su empresa y su revisión. Un administrador con control simultáneo del servidor y de las claves sí podría descifrar la información.

La contraseña de BOLD o un código TOTP vigente abre un permiso temporal para una sesión y asignación. El permiso permanece en memoria en la pestaña y vence a los cinco minutos. El servidor registra quién abrió o cambió la ficha y su identificador. La pantalla vuelve a bloquearse al salir del módulo, ocultar la pestaña o cambiar los permisos. Las fichas carecen de copia sin conexión. Un valor ya consultado por una persona puede haber sido copiado fuera de la aplicación.

Al retirar un acceso de un cliente, cambia la contraseña en el proveedor y actualiza la ficha. Eliminarla del gestor solo elimina el registro activo de BOLD.
