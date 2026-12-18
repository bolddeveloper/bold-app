# Avisos del chat de ventas de BOLD

El worker de Oracle consulta los metadatos de los hilos de una cuenta de chat web. No instala Slack externo. El modo básico solo usa GET con el permiso `conversations.read`. Ningún modo descarga mensajes, escribe en HubSpot ni usa IA. Un saludo automático sin mensaje recibido no genera aviso. Se excluyen spam, archivados, hilos anteriores al inicio y otros canales.

## Preparación

1. Confirma el portal, la cuenta del canal web y la bandeja en HubSpot. La API identifica la cuenta del canal mediante `originalChannelAccountId`. Si varios chatflows comparten esa cuenta, usa una cuenta exclusiva antes de habilitar los avisos para un único chatflow.
2. En Equipo de IT, comprueba que el canal ventas esté en la categoría hubspot agente, limitado al departamento y sin invitados con acceso. Usa su UUID y el de la unidad. El creador debe conservar acceso a mensajes y automatizaciones. Cada usuario que necesite notificaciones debe seguir el canal y permitir los avisos. La integración no invita a nadie.
3. En Oracle, con una clave de servicio de solo lectura del portal, ejecuta desde este directorio `sudo python3 prepare_inbound.py --portal ID_PORTAL --account ID_CUENTA_CHAT --unit UUID_IT --channel UUID_CANAL`. Pega la clave en el indicador protegido. Se verifica el canal y el filtro de la bandeja sin consultar el historial. No incluyas la clave en argumentos, commits ni mensajes.
4. El archivo privado `/etc/bold-app/inbound.env` queda con permisos 0600 y la fecha de arranque vacía. Solo lo lee el worker al recrearse. Sin fecha o sin clave no se programa ninguna consulta.

## Operación

Después de aprobar por separado la publicación y el uso de créditos, comprueba que solo Inbound atienda ese canal. Escribe la fecha UTC de inicio en formato ISO 8601 con zona horaria en `HUBSPOT_INBOUND_START`. Recrea solo el worker con Docker Compose. Para pausar, vacía la fecha y recrea el worker. Ante una rotación retira la clave anterior desde HubSpot y sustituye el archivo privado sin imprimir sus valores.

Cada 30 segundos se consulta una página de hasta 500 hilos, con un máximo de cuatro páginas por ciclo. Con una página se esperan 2,880 consultas diarias más las verificaciones de cuenta. Se comparte la cuota de API del portal. Un error de autenticación o de cuota frena los intentos durante cinco minutos. Las entregas se ordenan por fecha de creación dentro de cada lote. El identificador del hilo impide que sus respuestas o reintentos creen avisos duplicados. El aviso solo contiene hora, referencia y enlace a HubSpot. La ficha completa sigue sujeta a los permisos de la bandeja.

Verifica con un visitante de prueba después de publicar. Debe aparecer un aviso para el primer mensaje, ninguno para el segundo en el mismo hilo y ninguno en otro canal. Las pruebas automáticas utilizan datos sintéticos y una base de datos aislada.

## Resumen progresivo opcional en el mismo aviso

La opción queda deshabilitada por defecto. No cambia la fecha de arranque, la publicación del agente ni las suscripciones. Para usarla, comprueba el acceso de IT a los datos del canal y valida en el portal los nombres internos y las opciones de las propiedades. La clave del worker también debe tener `crm.objects.contacts.read`. El preparador solo comprueba Conversaciones. La opción se controla con `HUBSPOT_INBOUND_CONTACTS=1` en el archivo privado del worker. Al quitarla y recrear el worker se detienen las consultas al CRM. Esto no borra los datos ya publicados en el canal.

El aviso inicial mantiene su enlace al hilo. Cuando HubSpot asocia un contacto, el worker consulta hasta 100 contactos por solicitud de lectura a `POST /crm/v3/objects/contacts/batch/read`. Solo solicita nombre de pila, empresa, servicios y canal preferido con su historial. El correo, teléfono y texto del chat quedan en HubSpot. Las ediciones conservan el identificador, orden y estado de lectura. No crean menciones ni notificaciones.

Se consultan hilos con mensajes recibidos en los últimos dos minutos, cada 30 segundos. Se omiten campos anteriores al inicio del hilo y contactos compartidos por varios hilos activos del lote. Los datos corresponden a cambios del CRM dentro de esa ventana y no prueban que el visitante haya escrito cada valor. Una asociación o actualización tardía puede requerir otra respuesta del visitante. Las consultas usan la cuota compartida. Ante un fallo de lectura se pausan los detalles cinco minutos y se conservan los avisos básicos.
