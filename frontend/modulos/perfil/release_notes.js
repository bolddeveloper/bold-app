import {assistantReleaseNotes} from './release_notes_assistant.js';
export {assistantReleaseNotes};

// Informes y Etapas: entrega del 11 de noviembre de 2026.
export const reportsReleaseNotes = [{
    id:'2026-11-11-informes-personales-equipo',date:'2026-11-11',category:'Nueva función',icon:'update',
    title:'Informes sobre tu trabajo y el de tu equipo',
    summary:'Construye gráficos con tareas, etapas, proyectos y reuniones de calendarios BOLD; consulta las fuentes y guarda tus informes.',
    sections:[{title:'Crear y comprobar un informe',items:[
        'En Informes elige una métrica, las fechas y los filtros. Puedes usar indicadores, barras, líneas temporales, distribuciones y tablas, y abrir los registros que explican el resultado.',
        'Guarda tus informes entre dispositivos o comparte su configuración con otras personas. Compartir un informe no concede acceso a sus tareas, proyectos ni calendarios.',
        'Las métricas individuales de equipo requieren supervisión en el organigrama o un permiso específico. Los cálculos muestran su fórmula, los casos conocidos y las limitaciones del historial.',
    ]},{title:'Fechas, reuniones y actualizaciones',items:[
        'Se distinguen las fechas de creación, finalización real, objetivo y actividad. El tiempo en un estado no equivale a horas de trabajo efectivo ni genera una clasificación automática de productividad.',
        'Las reuniones proceden de calendarios BOLD accesibles y pueden vincularse con tareas o proyectos. La duración programada no acredita asistencia; esta función no importa el calendario personal de Google.',
        'Los cambios actualizan el informe abierto sin aplicar los filtros que estés preparando. También puedes descargar sus fuentes en CSV.',
    ]}],
},{
    id:'2026-11-11-etapas-ejecucion-tareas',date:'2026-11-11',category:'Nueva función',icon:'update',
    title:'Etapas para coordinar tareas entre personas y departamentos',
    summary:'Organiza pasos secuenciales o paralelos dentro de una tarea, con responsables, dependencias, criterios y un historial de cambios.',
    sections:[{title:'Coordinar el proceso',items:[
        'Abre el detalle de una tarea y entra en Etapas. La coordinación puede definir responsables, departamento, criterios de finalización, fechas objetivo y estimaciones.',
        'Las dependencias habilitan cada paso cuando corresponde. Sus responsables pueden comenzar, bloquear con un motivo, reanudar y completar su etapa, sin recibir por ello permiso para editar o eliminar toda la tarea.',
        'Puedes guardar, compartir y reutilizar plantillas. Sus modificaciones no cambian los procesos que ya se crearon a partir de ellas.',
    ]},{title:'Mantener un seguimiento fiable',items:[
        'Las etapas obligatorias y sus revisiones deben resolverse antes de finalizar la tarea. Las excepciones exigen un permiso específico y un motivo.',
        'Reabrir un paso vuelve a retener los pasos dependientes pendientes y exige revisar el trabajo posterior ya terminado, conservando su historial.',
        'Se registran entregas, reaperturas, responsables y cambios de fechas. Los cambios simultáneos exigen revisar la versión actual antes de sustituir el trabajo de otra persona.',
    ]}],
}];

// Entrega comprobada en producción el 7 de noviembre.
export const supportIntegrationReleaseNotes = [{
    id:"2026-11-07-soporte-bold-contexto-lectura",date:"2026-11-07",category:"Mejoras",icon:"update",
    title:"soportebold y la conexión de asistentes ya están disponibles",
    summary:"Consulta el contexto compartido desde Slack y conecta asistentes con tu cuenta y permisos de BOLD.",
    sections:[{title:"Qué puedes consultar",items:[
        "Menciona a @soportebold en un canal y pregunta por mensajes recientes o por su hilo. También puede consultar nombres y departamentos del directorio de Mi equipo.",
        "Puede informar sobre responsables, estados y fechas de tareas que las personas publicaron en Mi equipo para el departamento del canal. En servidores personales utiliza tu departamento activo.",
    ]},{title:"Conectar un asistente mediante MCP",items:[
        "La conexión utiliza una asignación de tu cuenta y los permisos que tenga en BOLD. Puedes autorizar solo lectura; permitir cambios requiere una confirmación expresa y no amplía tus permisos.",
        "Cada conexión vence como máximo en una hora y termina antes al vencer o cerrar la sesión de BOLD que la autorizó. Después debes volver a autorizar.",
    ]},{title:"Límites y disponibilidad",items:[
        "Solo lectura: no modifica tareas ni ajustes. No consulta otros canales, mensajes directos, tareas sin compartir ni contenido de adjuntos. No conecta servicios externos.",
        "El contexto tiene límites de tamaño; una muestra no equivale al total del equipo. Los permisos y las publicaciones se revisan de nuevo antes de responder.",
        "El asistente está activo en producción. Sus respuestas consumen el uso o los créditos de la cuenta de Codex configurada para el servicio. Se aplican límites diarios y los fallos no se reintentan automáticamente.",
    ]}],
}];

// Borradores históricos fuera de los listados publicados.
export const pendingSupportReleaseNotes = [{
    id:"2026-11-06-soporte-bold-mentions",date:"2026-11-06",category:"Mejoras",icon:"update",
    title:"Pide ayuda a Soporte BOLD desde un hilo de Slack",
    summary:"Preparación local de soportebold, un asistente seleccionable al mencionar en un canal de texto.",
    sections:[{title:"Cómo funciona",items:[
        "Escribe @soporte y selecciona soportebold en las sugerencias. También se admite @soporte bold. La respuesta aparece en el hilo y se identifica como Asistente IA.",
        "El asistente orienta sobre el uso de BOLD. Recibe la pregunta y un contexto limitado del canal y del hilo, junto con información publicada en Mi equipo; no modifica tareas ni consulta otros canales.",
        "Solo responde a nuevas menciones explícitas. Respeta el acceso actual al canal y deja de responder si el hilo se cierra o se retira el acceso.",
    ]},{title:"Disponibilidad y consumo",items:[
        "Requiere activar el servicio de soporte y mantener conectada su cuenta de Codex. Las respuestas consumen el uso o los créditos disponibles de esa cuenta.",
        "Se aplican límites diarios y se registra el consumo de tokens. Una respuesta fallida no se reintenta automáticamente.",
        "Nota preparada localmente, fuera de Novedades publicadas. Todavía sin despliegue en producción.",
    ]}],
}];

// Mejoras generales del 30 de octubre. Se conservan las fechas y los IDs históricos.
// Nota preparada para una entrega posterior, fuera de los listados publicados.
export const pendingMcpReleaseNotes = [{
    id: "2026-11-06-bold-mcp-connection", date: "2026-11-06", category: "Mejoras", icon: "update",
    title: "Conecta asistentes con tus apartados de BOLD",
    summary: "Preparación local de una conexión MCP para consultar y realizar acciones con los permisos de tu cuenta.",
    sections: [{title: "Autorización de la conexión", items: [
        "La pantalla de BOLD permite elegir una asignación y autorizar solo consultas o también cambios. Las operaciones siguen comprobando los permisos de cada apartado.",
        "La conexión vence como máximo en una hora y al terminar la sesión que la autorizó. Puedes cerrar esa sesión para retirar el acceso.",
    ]}, {title: "Estado de la entrega", items: [
        "Esta nota está preparada y permanece fuera de Novedades. La conexión necesita activación y despliegue antes de utilizarla en producción.",
    ]}],
}];

export const multitaskingReleaseNotes = [
    {id:"2026-10-30-owner-notice-origin",date:"2026-10-30",category:"Mejoras",icon:"bell",
        title:"Un distintivo discreto para los avisos del propietario",
        summary:"Los nuevos avisos correspondientes a una interacción del propietario incluyen la etiqueta Propietario.",
        sections:[{title:"Qué cambió",items:["La campana y la bandeja muestran el distintivo junto al aviso, sin animaciones adicionales ni reordenar el historial.","La identificación procede del servidor. Un nombre, cargo o permiso de soporte no concede esta distinción.","Se conservan los destinatarios, permisos y preferencias habituales: no se generan avisos masivos ni se omiten silenciamientos."]},
            {title:"Qué probar",items:["Recibe una asignación o comentario del propietario y compáralo con un aviso de otro empleado. Comprueba la etiqueta tanto en la campana como en Bandeja."]},
            {title:"Alcance",items:["Los avisos antiguos no se reclasifican retrospectivamente."]}]},
    {id:"2026-10-30-task-original-creation-time",date:"2026-10-30",category:"Mejoras",icon:"update",
        title:"La fecha original de cada tarea, siempre en su detalle",
        summary:"El detalle de la tarea muestra cuándo se creó, con fecha, hora y zona horaria.",
        sections:[{title:"Qué se agregó",items:["El dato Creada el aparece de forma permanente entre las propiedades de la tarea, aunque no tenga descripción.","Se utiliza la fecha original guardada por el servidor y la zona horaria del dispositivo; editar una tarea no cambia su creación.","Si falta una fecha válida, se informa de ello sin sustituirla por la fecha de modificación ni la hora actual."]},
            {title:"Qué probar",items:["Abre el detalle de una tarea, anota su fecha de creación, modifica su título y vuelve a abrirla: la creación debe mantenerse."]}]},
    {id:"2026-10-30-task-editor-long-text-work",date:"2026-10-30",category:"Correcciones",icon:"update",
        title:"Menos procesamiento repetido al redactar textos largos",
        summary:"Se reduce el trabajo del editor sobre párrafos y enlaces que no estás modificando.",
        sections:[{title:"Qué mejoró",items:["La descripción se edita dentro de su formulario sin recalcular toda la vista principal de tareas por cada letra.","El procesamiento completo se agrupa durante las pausas de escritura y se confirma al guardar o salir del campo, incluyendo las últimas letras.","Al escribir en un párrafo, el reconocimiento de enlaces evita reconstruir los enlaces de todo el documento. Pegar varios párrafos sigue reconociendo todos sus enlaces y conserva los alias."]},
            {title:"Qué probar",items:["Edita una descripción extensa con varios enlaces, prueba formato y pegado, y comprueba que el cursor conserva su posición."]},
            {title:"Comprobación",items:["Las pruebas incluyen descripciones de 350 bloques y el motor WebKit. La revisión en la PWA del Mac que reportó lentitud sigue pendiente."]}]},
    {id:"2026-10-30-background-device-notifications",date:"2026-10-30",category:"Mejoras",icon:"bell",
        title:"Avisos mientras trabajas en otras ventanas",
        summary:"Los avisos del sistema pueden sonar mientras BOLD permanece abierto en segundo plano.",
        sections:[{title:"Qué mejoró",items:["Desde Perfil → Notificaciones concede permiso, activa Mostrar notificaciones del sistema y guarda las preferencias.","Los avisos externos muestran información general para proteger tu privacidad y distinguen las interacciones del propietario.","Dentro de BOLD se conserva el sonido elegido. En segundo plano se solicita el sonido del sistema, sujeto al volumen, silencio y modo de concentración del dispositivo."]},
            {title:"Qué probar",items:["Guarda las preferencias, cambia a otra aplicación y recibe un comentario o una asignación autorizada. Comprueba el aviso y el sonido del sistema."]},
            {title:"Alcance",items:["Mantén BOLD abierto, aunque esté minimizado. La entrega con la aplicación completamente cerrada aún no está habilitada en esta versión. Los avisos se detienen al cerrar sesión o cuando esta vence."]}]},
    {id:"2026-10-30-task-drafts-and-navigation",date:"2026-10-30",category:"Mejoras",icon:"update",
        title:"Retoma la creación de una tarea sin empezar de nuevo",
        summary:"La nueva tarea conserva un borrador cifrado por cuenta y las vistas de tareas respetan mejor tus preferencias.",
        sections:[{title:"Qué cambió",items:["El borrador de nueva tarea conserva descripción, imágenes insertadas, notas de voz, subtareas, colaboradores y adjuntos en este dispositivo durante hasta siete días. Puedes descartarlo desde el propio formulario.","Al cambiar de módulo, recargar o volver a iniciar sesión con la misma cuenta puedes retomar el borrador. No se envía automáticamente; si hubo un intento de envío, se pide comprobar primero si la tarea ya existe.","Las vistas de proyecto se separan por asignación. Volver a Tareas o abrir su menú ya no fuerza un reinicio de la vista; las secciones y filtros sincronizan sus preferencias entre pestañas.","Los borradores cifrados de Chat y Slack conservan su copia al cerrar sesión, retirando las claves de memoria. Recuperarlos exige iniciar sesión de nuevo y mantener permiso sobre la conversación o página."]},
            {title:"Qué probar",items:["Comienza una tarea con texto y adjuntos, cambia de módulo y regresa a crearla. Repite tras cerrar sesión. Comprueba también el descarte, las secciones contraídas y tu vista de proyecto."]},
            {title:"Alcance",items:["La copia del borrador se conserva en este dispositivo; no se sincroniza entre equipos. Chat y Slack están disponibles para todos los departamentos desde el 6 de noviembre."]}]},
];

// Borradores de piloto: NO forman parte del listado visible. Revisar fecha y
// aceptación antes de incorporarlos a releaseNotes al autorizar su publicación.
export const pendingPilotReleaseNotes = [{
    id:'2026-11-02-compact-profile-shortcuts',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Menús de cuenta y accesos más claros',
    summary:'El perfil rápido y la selección de accesos de Inicio tienen una presentación más compacta y fácil de recorrer.',
    sections:[{title:'Menos espacio, opciones más claras',items:[
        'Pulsa tu foto de perfil para abrir el menú compacto de cuenta. Disponibilidad y Cambiar departamento se abren con un clic; conserva las opciones de perfil, novedades y cierre de sesión.',
        'En Inicio, abre las opciones de Accesos rápidos y elige Personalizar contenido. Busca módulos y proyectos desde un solo campo y filtra por Todos, Accesos o Proyectos.',
        'Las marcas y el contador muestran qué accesos elegiste. Aplicar guarda la selección; Cancelar conserva la anterior. Solo aparecen módulos y proyectos que ya puedes consultar.',
        'Diseños preparados localmente para ambos temas y teléfonos; esta nota no anuncia despliegue ni cambios de permisos.',
    ]}],
}, {
    id:'2026-11-02-home-widgets',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Un Inicio más claro y conectado',
    summary:'Tarjetas compactas, gráficas de tareas y las próximas reuniones del día en un tablero con tamaños automáticos.',
    sections:[{title:'Tu día en un vistazo',items:[
        'Inicio reúne resumen de tareas, prioridades, carga semanal, progreso de proyectos y accesos rápidos. Los indicadores y vencimientos repetidos se integran en una sola tarjeta de cada tipo.',
        'Agenda de hoy muestra hasta tres reuniones en curso o pendientes de tus calendarios internos y de Google, si está conectado. Las reuniones terminadas dejan paso a las siguientes y los enlaces de Meet permiten entrar directamente.',
        'La gráfica semanal usa las fechas límite y el estado actual de tus tareas. Selecciona un día para consultar sus cifras; no representa horas trabajadas ni historial de finalización.',
        'Arrastra las tarjetas desde su asa para cambiar el orden con animación, o usa las flechas del teclado. El tamaño se ajusta automáticamente. Notas privadas y Actividad reciente siguen disponibles en Agregar widget.',
        'Se conservan las notas y se adapta la organización anterior sin duplicar tarjetas. Cambios preparados localmente; esta nota no anuncia despliegue.',
    ]}],
}, {
    id:'2026-11-02-slack-category-actions',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Edita y elimina categorías de Slack',
    summary:'Cambia el nombre o elimina una categoría desde sus tres puntos o con clic derecho. Los canales se conservan.',
    sections:[{title:'Organiza sin perder conversaciones',items:[
        'Las personas con permiso para administrar categorías pueden editar su nombre desde las opciones de la categoría.',
        'Eliminar pide confirmación. Sus canales, incluidos los privados y archivados, quedan sin categoría y conservan sus mensajes y permisos.',
        'Si otra persona cambió la categoría, actualiza antes de volver a intentarlo. Cambios preparados localmente; todavía sin desplegar.',
    ]}],
}, {
    id:'2026-11-02-image-shortcuts',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Arrastra o pega imágenes para compartirlas',
    summary:'Añade imágenes con Ctrl+V o arrastrándolas a la conversación de Slack, un hilo o Chat. Revisa la vista previa antes de enviar.',
    sections:[{title:'Menos pasos para adjuntar',items:[
        'Puedes soltar archivos sobre el área de la conversación, además de usar el botón de adjuntar. Un indicador muestra dónde se añadirán; los hilos conservan su propio borrador.',
        'Los editores de descripciones y comentarios que permiten imágenes también aceptan arrastrarlas sobre su barra de herramientas. Se mantienen las validaciones y restricciones de cada apartado.',
        'Pegar o soltar prepara el contenido sin enviar el mensaje. Las cargas siguen utilizando Drive y requieren que el almacenamiento esté conectado. Cambio preparado localmente, todavía sin desplegar.',
    ]}],
}, {
    id:'2026-11-02-slack-task-details',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Consulta tareas sin salir de Slack',
    summary:'Las tareas compartidas abren su panel de detalles sobre el canal, conservando la conversación y el borrador.',
    sections:[{title:'La tarea y su conversación, juntas',items:[
        'Pulsa una tarea compartida en Slack o una tarea vinculada a un mensaje para consultar sus detalles, comentarios, progreso y subtareas sin cambiar al módulo Tareas.',
        'El panel utiliza las mismas funciones y permisos de Tareas. Compartir una referencia no concede acceso; una tarea que ya no puedes consultar se muestra como no disponible.',
        'Al cerrar el panel regresas al mismo canal y conservas tu borrador. Cambio preparado localmente; esta nota no anuncia despliegue.',
    ]}],
}, {
    id:'2026-11-02-personal-server-order',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Ordena tus servidores de Slack',
    summary:'Mantén pulsado un servidor y arrástralo para colocarlo donde prefieras. El orden se guarda para tu cuenta.',
    sections:[{title:'Tu organización personal',items:[
        'Ordena los servidores de la barra lateral sin cambiar sus canales ni la organización de las demás personas. Tu orden se conserva al recargar y volver a entrar.',
        'También puedes usar Subir servidor y Bajar servidor en sus opciones, o Alt + flecha arriba o abajo. En teléfono, mantén pulsado para mover; una pulsación larga sin mover abre las opciones.',
        'El orden solo cambia tu presentación. No añade acceso a servidores ni modifica sus permisos. Cambio preparado localmente; esta nota no anuncia despliegue.',
    ]}],
}, {
    id:'2026-11-02-messaging-drive-only',date:'2026-11-02',category:'Piloto IT',icon:'update',
    title:'Archivos de Chat y Slack guardados en Drive',
    summary:'Preparación local para guardar iconos, imágenes, audios y documentos en Drive, sin copias temporales de archivos en el servidor.',
    sections:[{title:'Guardado y recuperación',items:[
        'Los nuevos iconos de servidores y los archivos de Chat y Slack utilizan el almacenamiento privado de Drive. También las imágenes recibidas desde el teléfono.',
        'Si falla la conexión, conserva el archivo en tu dispositivo y vuelve a pulsar Enviar. El mensaje se publica después de confirmar el archivo en Drive; los reintentos conservan su identificador.',
        'Se necesita una conexión de Almacenamiento de imágenes vigente. Los originales antiguos se conservan hasta trasladarlos y verificar su copia; esta nota no anuncia que ya se hayan migrado.',
        'Cambio preparado y probado localmente con Drive simulado. No anuncia despliegue ni apertura del piloto fuera de IT.',
    ]}],
}, {
    id:'2026-10-29-functional-web-review-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Chat y Slack: mejoras funcionales para revisión web',
    summary:'Borradores, búsqueda, seguimiento, tareas, conocimiento, archivos y automatizaciones reunidos en el entorno local de pruebas.',
    sections:[{title:'Qué se puede revisar en la web de pruebas',items:[
        'Recupera borradores cifrados de mensajes, archivos y páginas sin envío automático. Deshacer y rehacer en páginas conserva las operaciones de los demás participantes.',
        'Busca en el historial completo de mensajes, páginas y archivos, con filtros y apertura en contexto. Los resultados y referencias respetan el acceso vigente.',
        'Menciona personas, sigue hilos, guarda referencias, marca conversaciones como no leídas y reacciona a mensajes. Los avisos mantienen las preferencias personales sin conceder acceso a conversaciones privadas.',
        'Convierte un mensaje en tarea del módulo existente o prepara una página de acuerdos desde una selección revisada. Compartir un resultado no abre su conversación privada de origen.',
        'Organiza subpáginas, enlaces internos, comentarios por bloque, formato de texto, código y plantillas de procesos. Cada persona mantiene el control de sus propios comentarios.',
        'Consulta imágenes, audios, documentos y enlaces en la biblioteca. Las preparaciones de archivos tienen recuperación, reintentos y descarte explícito; la conexión independiente de Drive se comprobó con contenido de prueba.',
        'Revisa reglas propias para avisos por estado, recordatorios y páginas periódicas. Se crean pausadas, requieren activación explícita y conservan un registro de resultados.',
    ]},{title:'Alcance de esta revisión',items:[
        'Esta nota permanece preparada, no publicada. No anuncia commit, despliegue ni apertura del piloto fuera de IT. La revisión visual completa se realizará en otra ronda.',
        'La aceptación funcional es local y web. Las pruebas específicas de dispositivos y la topología distribuida del servidor quedan para una revisión posterior; no se presentan como verificadas.',
    ]}],
}, {
    id:'2026-10-29-reviewed-automation-controls-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Reglas revisables desde Slack, con resultados e historial',
    summary:'Controles locales para avisos por estado de tarea, recordatorios y páginas periódicas, sin activar nada al recuperar un formulario.',
    sections:[{title:'Aceptación local, todavía sin desplegar',items:[
        'En un canal, Automatizaciones permite crear tus reglas en pausa, revisar su origen y activar o detenerlas expresamente. Cada cuenta y asignación conserva su propia lista; leer el canal no abre la configuración de los demás.',
        'Puedes buscar un proyecto y sus estados autorizados, revisar la versión de una plantilla del canal o programar un recordatorio. Las repeticiones se expresan en días de 24 horas UTC; no son meses naturales ni se reproducen todos los intervalos atrasados.',
        'Una revisión pendiente se protege cifrada en este dispositivo. Recuperarla no envía nada; los reintentos conservan sus parámetros y su identificador. Un cambio de versión no sustituye silenciosamente tu revisión por la de otra pestaña.',
        'El registro muestra ejecuciones y cambios de la regla. Al volver a Mensajes se consulta el estado reciente, sin mantener un sondeo del historial mientras trabajas en otra pestaña del canal.',
        'Los tres recorridos se comprobaron localmente con PostgreSQL, dos cuentas de prueba y un trabajador con reloj real. Queda pendiente validar la topología distribuida del servidor. La función sigue deshabilitada por defecto y el piloto no se abre fuera de IT.',
    ]}],
}, {
    id:'2026-10-29-scoped-automation-foundation-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Base de automatizaciones con activación explícita',
    summary:'En preparación: avisos por estado de tareas, recordatorios y páginas periódicas, con permisos actuales y registro de resultados.',
    sections:[{title:'Primer componente backend, sin controles de interfaz todavía',items:[
        'Las reglas se crean pausadas y solo su cuenta y asignación originales pueden gestionarlas. Activar requiere revisar y confirmar lo que se publicará; tener acceso al canal no permite administrar las reglas de otra persona.',
        'El recorrido de tareas publica una referencia con los permisos de cada lector, sin copiar datos privados. Los recordatorios usan el texto aprobado y las páginas periódicas parten de una versión revisada de una plantilla del mismo canal.',
        'Un reintento conserva su resultado y un fallo al registrarlo revierte también el mensaje o la página. Los cambios de acceso o credenciales detienen la ejecución; no se modifican tareas ni se encadenan acciones entre reglas.',
        'Los intervalos usan días de 24 horas UTC. Si el trabajador se retrasa, se realiza una ejecución y se omiten los intervalos vencidos para no saturar el canal. Las pausas vencidas requieren revisar una fecha futura.',
        'Esta base pasó pruebas locales por API. Todavía faltan los controles en Slack y la aceptación completa del trabajador. Está deshabilitada por defecto, no se ha desplegado y no anuncia apertura del piloto fuera de IT.',
    ]}],
}, {
    id:'2026-10-29-real-drive-upload-acceptance-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Archivos recuperables comprobados con Drive real',
    summary:'La preparación privada, los reintentos y las descargas de Chat y Slack se comprobaron con la conexión independiente de pruebas.',
    sections:[{title:'Validación local, todavía no publicada',items:[
        'Se comprobaron imágenes, tres formatos de audio y documentos PDF, TXT, CSV, DOCX, XLSX y PPTX con contenido sintético. La otra cuenta solo descarga el adjunto después de publicarse el mensaje y mientras conserva acceso a la conversación.',
        'Los reintentos de preparación y publicación conservan su identificador y no duplican el archivo ni el mensaje. También se ensayaron interrupciones controladas y la recuperación del intento anterior.',
        'Descartar una preparación no publicada la concilia en la Papelera recuperable de Drive. La comprobación posterior confirmó que los archivos ya publicados seguían conservados y privados.',
        'En el navegador se comprobaron el visor interno, la reproducción de audio a distintas velocidades, la descarga de un documento y el envío desde la caja de escritura. Un borrador de texto sobrevivió a una recarga y requirió recuperación explícita, sin envío automático.',
        'Estas pruebas utilizan cuentas locales y una conexión Google de pruebas. No acreditan micrófono o cámara físicos ni los trabajadores distribuidos del servidor. El piloto sigue limitado a IT; esta nota no anuncia despliegue ni apertura general.',
    ]}],
}, {
    id:'2026-10-29-managed-upload-capacity-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Límites preventivos para archivos y transferencias',
    summary:'Las preparaciones, el historial de archivos y las imágenes recibidas por QR respetan presupuestos configurables, sin eliminar contenido para hacer espacio.',
    sections:[{title:'Protección de capacidad en validación local, no publicada',items:[
        'Chat y Slack comprueban límites de archivos e intentos por cuenta y para el módulo completo antes de aceptar una nueva preparación. Los archivos ya publicados también cuentan, incluidos los anteriores al nuevo recorrido de subidas.',
        'Las imágenes recibidas por QR y la cola temporal comparten presupuesto. Mientras existen ambas copias, ambas ocupan espacio; un reintento del mismo archivo no reserva otra copia.',
        'Al alcanzar un límite se rechazan nuevas reservas. Puedes comprobar, publicar o cancelar los intentos existentes; no se borran mensajes ni se purgan sus identificadores para liberar espacio.',
        'Los archivos con un identificador reservado en Drive siguen contando aunque se concilien en Papelera. BOLD no supone que moverlos allí libere la cuota del proveedor.',
        'Son presupuestos internos, no una medición del espacio libre de Google ni una garantía sobre el consumo total del servidor. Validación local con Drive simulado; el piloto continúa limitado a IT y no se ha desplegado esta entrega.',
    ]}],
}, {
    id:'2026-10-29-pwa-private-reload-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Actualizar BOLD sin tapar tus controles',
    summary:'Aviso de actualización fuera del área de escritura y una recarga que distingue los borradores protegidos de los cambios todavía pendientes.',
    sections:[{title:'Mejoras en revisión local, no publicadas',items:[
        'El aviso de nueva versión ocupa espacio antes de la aplicación, sin flotar encima de Iniciar sesión o Enviar. Más tarde lo retira sin cerrar la vista ni instalar o recargar por su cuenta.',
        'Actualizar BOLD comprueba primero la protección de los borradores compatibles y pide confirmación. Recuperarlos tras recargar sigue requiriendo tus permisos actuales y una decisión explícita; no envía tus mensajes automáticamente.',
        'Chat, canales, reenvíos y páginas con recuperación local evitan una segunda advertencia de salida cuando la copia actual ya está protegida. Cambios nuevos, archivos sustituidos, grabaciones, errores de disco y claves suspendidas conservan sus precauciones.',
        'Si la recarga se cancela o la activación tarda demasiado, los controles permiten reintentar expresamente. No se crean bucles de recarga ni nuevas comprobaciones periódicas.',
        'Validación local del piloto IT. No anuncia despliegue, revisión completa de otros editores ni una prueba de estas mejoras con Google Drive real.',
    ]}],
}, {
    id:'2026-10-29-forward-review-recovery-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Reenvíos pendientes recuperables y revisables',
    summary:'Conserva un lote de textos e imágenes sin confirmar, con su destino e intentos originales, separado del borrador del chat.',
    sections:[{title:'Reenvíos en revisión local, no publicados',items:[
        'Cerrar el reenvío conserva su revisión cifrada en este dispositivo. Tras recargar, abre la conversación de origen y pulsa Revisar reenvío conservado. Recuperar o abrir la revisión no envía mensajes automáticamente.',
        'El lote mantiene su orden, los mensajes confirmados y los identificadores de los pendientes. Tras comenzar, su destinatario queda fijo; el reintento comprueba los permisos y recupera los mensajes ya publicados, sin repetirlos ni reemplazar una edición posterior.',
        'Antes de preparar o publicar un archivo, BOLD protege los bytes y el intento. Si no puede conservar la revisión, detiene el envío y ofrece reintentar su protección.',
        'Detener espera del reenvío solo pausa la espera. Descartar pendientes pide confirmación y comprueba los intentos: detiene los que no se publicaron y conserva los mensajes que ya llegaron. Si la comprobación falla, la revisión mantiene lo que falta por resolver.',
        'La recuperación requiere acceso actual a la conversación y la cuenta y asignación originales. No comparte el acceso al chat de origen, no copia su historial completo y no envía archivos en segundo plano.',
        'Continúa en validación local del piloto IT, con almacenamiento simulado. No anuncia despliegue ni verificación de estas mejoras con Google Drive real.',
    ]}],
}, {
    id:'2026-10-29-upload-discard-retirement-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Descarta preparaciones pendientes sin borrar mensajes',
    summary:'Resuelve los adjuntos sin confirmar antes de editarlos o quitarlos, conservando el archivo y su texto.',
    sections:[{title:'Adjuntos en revisión local, no publicados',items:[
        'Después de detener la espera de un adjunto o de un envío sin confirmar, usa Descartar preparación. BOLD pide confirmación y comprueba el resultado antes de desbloquear el archivo y su texto.',
        'Si descartas, puedes revisar o retirar el archivo, o iniciar otro envío expresamente. Una petición tardía del intento cancelado no lo reactiva. Detener espera, por sí solo, sigue sin cancelar la preparación del servidor.',
        'Si el mensaje ya se publicó, BOLD recupera su versión actual y lo conserva; descartar nunca elimina un mensaje ni restaura un texto anterior sobre una edición posterior.',
        'Si no se puede confirmar el descarte, el adjunto y su identificador permanecen protegidos para volver a comprobarlos. No se quitan silenciosamente las imágenes con un envío todavía incierto.',
        'Tras un rechazo definitivo de validación, revisar una imagen utiliza un intento nuevo para no confundir sus nuevos bytes con una preparación anterior. Un error de red o un conflicto no desbloquea ni cambia el intento por su cuenta.',
        'Se retiró la publicación antigua que subía el archivo directamente junto al mensaje. Los clientes desactualizados reciben una indicación de actualizar BOLD y conservar su borrador e intento original.',
        'Pruebas locales del piloto IT con Drive simulado. No anuncia una publicación en producción ni una verificación con Google real. Las automatizaciones siguen en una fase posterior.',
    ]}],
}, {
    id:'2026-10-29-upload-composer-recovery-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Adjuntos recuperables desde el compositor',
    summary:'Chat y Slack preparan el archivo en una cola privada y muestran sus pasos antes de publicar el mensaje.',
    sections:[{title:'Integración en revisión local, no publicada',items:[
        'Al enviar una imagen, nota de voz o documento, el compositor comprueba el intento anterior, protege el archivo y muestra si está esperando, subiendo o publicando. No presenta porcentajes inventados.',
        'Detener espera conserva el archivo y el intento sin enviar después el mensaje por su cuenta. No equivale a cancelar ni retirar del servidor la preparación. Para continuar, pulsa Enviar o Reintentar.',
        'Un envío sin confirmar conserva su texto e identificador originales. Se bloquea su edición hasta resolverlo para no aparentar que un reintento enviará un texto distinto.',
        'Después de recargar, Recuperar borrador restaura los adjuntos y los intentos pendientes sin enviarlos. Al retomar se consulta la preparación existente o el mensaje ya confirmado; no se vuelve a adjuntar el archivo innecesariamente.',
        'Los estados usan la conexión en tiempo real existente y unas comprobaciones limitadas durante el envío activo, sin sondeo permanente adicional. El destinatario solo ve el archivo al publicarse el mensaje.',
        'Se corrigió una condición del arranque que podía interpretar la primera comprobación de permisos como una revocación y retirar el borrador cifrado. Los cambios reales de permisos conservan su invalidación y cada recuperación vuelve a autorizarse.',
        'Validación local con dos cuentas ficticias y Drive simulado. Sigue pendiente retirar el contrato de subida síncrona de clientes antiguos, completar la acción de descarte definitivo de la preparación y validar Google real antes de liberar esta fase. El piloto continúa limitado a IT.',
    ]}],
}, {
    id:'2026-10-29-upload-outbox-foundation-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Base privada para subidas recuperables',
    summary:'Primer tramo del nuevo recorrido de archivos: preparación privada, reintentos y publicación separada. Todavía no sustituye al compositor actual.',
    sections:[{title:'Infraestructura en pruebas locales, no publicada',items:[
        'El nuevo recorrido de pruebas conserva temporalmente el archivo cifrado sin crear un mensaje. El destinatario no recibe avisos ni confirmaciones de lectura de ese archivo pendiente.',
        'La subida puede quedar pendiente, en curso, lista o con error. Tiene reintentos limitados, cancelación, caducidad y cupos temporales por persona y para la cola completa.',
        'Una subida lista se incorpora al mensaje solo después de volver a comprobar el destino y los permisos. Los reintentos conservan el intento original y no crean otro mensaje confirmado.',
        'Los archivos cancelados o caducados que pueda identificar inequívocamente BOLD se concilian mediante la papelera de Drive, nunca mediante eliminación permanente. Los casos ambiguos se reservan para revisión.',
        'Este primer tramo es de backend y utiliza Drive simulado. La conexión del compositor y su revisión de estados en la PWA siguen pendientes; el formulario actual todavía conserva su recorrido anterior. No se ha publicado ni validado esta cola con Drive de producción.',
    ]}],
}, {
    id:'2026-10-29-document-media-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Documentos originales en Chat, canales e hilos',
    summary:'Adjunta PDF, texto, datos CSV y documentos Office modernos; recupéralos desde tus mensajes y desde la biblioteca.',
    sections:[{title:'Documentos en revisión local',items:[
        'El nuevo botón Adjuntar documento permite preparar un archivo antes de enviarlo. También puedes arrastrarlo o pegarlo cuando el navegador lo permita. No se envía automáticamente al seleccionarlo.',
        'Formatos: PDF, TXT y CSV UTF-8, DOCX, XLSX y PPTX sin macros. Se admite un documento por mensaje, hasta 10 MB; TXT/CSV, hasta 2 MB. Las colas de imágenes y las notas de voz conservan su comportamiento.',
        'Los documentos conservan sus bytes originales y se descargan mediante BOLD, con tus permisos actuales. No se incrustan ni se ejecutan como vista previa, imagen o audio.',
        'Se comprueban el formato y límites de complejidad de los paquetes Office; no se admiten macros, objetos incrustados ni vínculos de datos externos. Son comprobaciones de estructura, no un antivirus: abre solo archivos de confianza.',
        'El borrador mantiene el documento pendiente y los identificadores de los intentos sin confirmar. Reintentar un envío no crea otra copia del mensaje ya aceptado.',
        'En Archivos y enlaces y Buscar en el historial puedes filtrar Documentos y buscar por nombre, tipo o texto del mensaje. No se indexa el contenido interno del PDF, Word, Excel o PowerPoint.',
        'La entrega continúa en validación local del piloto IT, con almacenamiento simulado. No incluye todavía las subidas asíncronas recuperables ni anuncia su publicación en producción.',
    ]}],
}, {
    id:'2026-10-29-resource-library-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Encuentra archivos y enlaces sin recorrer todos los mensajes',
    summary:'Biblioteca por chat, canal o hilo con filtros por tipo, persona y fecha, consulta del mensaje original y descarga protegida.',
    sections:[{title:'Recursos en revisión local',items:[
        'En Chat, abre la información de tu compañero y pulsa Archivos y enlaces. En Slack, encontrarás la misma opción junto a Mensajes y Páginas; dentro de un hilo consulta sus propios recursos.',
        'Consulta imágenes, notas de voz y enlaces de todo el historial conservado, incluso mensajes que aún no estén cargados en pantalla. Cada resultado corresponde a un mensaje; un mismo mensaje puede incluir varios enlaces.',
        'Filtra por tipo, persona, fechas o palabras del mensaje y nombre del archivo. Puedes ver el mensaje en su contexto, abrir las imágenes, reproducir audios y descargar sus archivos sin exponer direcciones privadas de Drive.',
        'Abrir la biblioteca no marca mensajes como entregados o leídos. Cada consulta y descarga vuelve a comprobar tus permisos; no concede acceso a chats o canales privados.',
        'Los archivos se cargan al abrirlos o descargarlos. Los avisos de cambios invitan a actualizar la consulta, sin añadir sondeos periódicos ni peticiones por cada mensaje recibido.',
        'Este componente sigue en pruebas locales del piloto IT. Incluye los formatos ya admitidos: imágenes y notas de voz. Los nuevos formatos de documentos y las subidas recuperables a Drive se desarrollan por separado y aún no están incluidos.',
    ]}],
}, {
    id:'2026-10-29-page-format-process-pilot',date:'2026-10-29',category:'Piloto IT',icon:'update',
    title:'Páginas con formato y bases reutilizables de proceso',
    summary:'Da formato al texto seleccionado, añade enlaces con nombre y código literal, o comienza desde una base de procedimiento, entrega o traspaso.',
    sections:[{title:'Formato y procesos en revisión local',items:[
        'En un bloque de texto editable, despliega Formato del bloque: selecciona texto y aplica negrita, cursiva, tachado o código en línea. La vista formateada y Vista previa muestran el resultado, sin introducir marcas Markdown en el texto.',
        'Enlace externo permite añadir una dirección http o https y un nombre opcional. Se puede usar sobre una selección o insertar un nombre en el cursor. El destino se abre de forma externa y no concede acceso a recursos privados de BOLD.',
        'Los formatos se coeditan junto con el texto y conservan los controles de deshacer/rehacer propios, versiones, recuperación y copias desde plantillas. Si el texto seleccionado cambia mientras preparas un alias, debes seleccionarlo de nuevo para no reemplazar cambios ajenos.',
        'El nuevo bloque Código permite elegir un lenguaje y guardar ejemplos literalmente. No ejecuta instrucciones, inserta HTML, abre enlaces ni envía menciones desde ese código.',
        'En Plantillas de BOLD encontrarás Guía de proceso, Entrega y revisión y Traspaso de trabajo. Revisa su contenido y crea una página independiente con los permisos del canal. Son bases para adaptar y aprobar con el equipo, no políticas de empresa dadas por aprobadas.',
        'Las bases de proceso no crean tareas ni duplican los estados de los proyectos. Puedes enlazar las tareas, páginas y recursos existentes. Las tres plantillas anteriores y las plantillas compartidas se mantienen.',
        'La entrega sigue en validación local del piloto IT. No incluye la biblioteca completa de archivos, nuevas subidas a Drive ni automatizaciones, y no se ha publicado todavía.',
    ]}],
}, {
    id:'2026-10-29-page-comments-pilot', date:'2026-10-29', category:'Piloto IT', icon:'update',
    title:'Conversaciones por bloque sin modificar tus páginas',
    summary:'Comenta un bloque, responde a tus compañeros y resuelve los acuerdos pendientes conservando la autoría de cada comentario.',
    sections:[{title:'Comentarios de páginas en revisión local',items:[
        'En Páginas de Slack, abre los comentarios desde un bloque o desde Comentarios de la página. Filtra los hilos abiertos, resueltos o de un bloque concreto.',
        'Cada persona puede editar o eliminar únicamente sus comentarios. Ni la responsabilidad de la página ni los privilegios de administración permiten cambiar los comentarios de otros. Eliminar el propio texto conserva las respuestas de los demás.',
        'Quien inició un hilo o tiene edición de la página puede resolverlo y reabrirlo, si su asignación conserva ese permiso. Las invitaciones de solo lectura y los archivos de páginas o canales no habilitan escritura.',
        'Los hilos se conservan si su bloque se retira. Resolver, comentar o responder no cambia el contenido, las versiones ni el historial de coedición de la página.',
        'El borrador del comentario se conserva cifrado en este dispositivo. Recuperarlo no lo envía; los reintentos mantienen el mismo intento para evitar duplicados. Si una edición cambió en otra sesión, debes revisar la versión guardada antes de reenviar tu texto.',
        'Los enlaces escritos en comentarios son accesibles de forma segura y la conversación se actualiza con la conexión en tiempo real existente, sin sondeo periódico adicional. Esta entrega no incluye adjuntos ni avisos por menciones en comentarios de páginas.',
        'Continúa la validación local del piloto IT. No se ha publicado este componente ni completado el formato ampliado, las plantillas oficiales o las fases posteriores.',
    ]}],
}, {
    id:'2026-10-29-page-links-pilot', date:'2026-10-29', category:'Piloto IT', icon:'update',
    title:'Conecta páginas y conserva sus referencias',
    summary:'Enlaza páginas autorizadas, usa un nombre opcional y consulta qué otras páginas las referencian, sin ampliar permisos.',
    sections:[{title:'Enlaces internos en revisión local',items:[
        'En una página editable de Slack, usa Enlace a página para buscar y seleccionar otra página del mismo canal o de uno al que tengas acceso. Puedes abrir el destino dentro de la aplicación.',
        'El título y el canal de destino se consultan con los permisos actuales de cada lector. Si no puede leer el destino, verá Página no disponible; enlazar no invita ni comparte sus contenidos.',
        'Puedes escribir un nombre opcional para el enlace y editarlo después. Este nombre es texto compartido de la página de origen; dejarlo vacío evita copiar el título del destino al documento.',
        'Páginas que enlazan aquí permite desplegar las referencias de vuelta y abrir su página y bloque de origen. Solo aparecen referencias que tu asignación pueda leer; no se muestran totales de páginas ocultas.',
        'Los enlaces se conservan al recuperar versiones, coeditar y crear páginas desde plantillas. Las referencias de vuelta reflejan los enlaces actuales, no todas las versiones históricas.',
        'La búsqueda y las referencias se cargan bajo demanda. Continúa la validación local del piloto IT, sin publicar todavía comentarios por bloque, formato ampliado ni las demás fases pendientes.',
    ]}],
}, {
    id:'2026-10-29-page-hierarchy-pilot', date:'2026-10-29', category:'Piloto IT', icon:'update',
    title:'Organiza las páginas del canal en subpáginas',
    summary:'Crea subpáginas, recorre su ubicación y mueve una rama sin alterar el contenido colaborativo ni sus permisos.',
    sections:[{title:'Organización de páginas en revisión local',items:[
        'En una página activa, pulsa Crear subpágina. La lista permite desplegar las ramas y cargar más resultados cuando sea necesario; la ruta superior permite volver a las páginas anteriores.',
        'Mover página permite elegir otra página superior del mismo canal o devolverla a la raíz. Se conserva la rama completa y se necesita el permiso de gestión de páginas.',
        'Mover una página no reinicia la coedición ni cambia sus bloques, versiones de contenido o permisos. Si otra persona cambia su ubicación antes, debes revisar el destino de nuevo.',
        'No se permiten ciclos, traslados entre canales ni más de veinte niveles. Solo se puede elegir una página superior activa.',
        'Archivar una página no archiva sus subpáginas: las que siguen activas permanecen visibles. Incluir archivadas muestra también la jerarquía completa.',
        'Estas funciones se validan localmente para el piloto IT; no anuncian todavía los enlaces internos, comentarios por bloque ni las demás mejoras de conocimiento estructurado.',
    ]}],
}, {
    id:'2026-10-28-message-agreements-pilot', date:'2026-10-28', category:'Piloto IT', icon:'update',
    title:'De la conversación a una página de acuerdos',
    summary:'Selecciona mensajes de Chat, canales o hilos, revisa su texto y prepara una página colaborativa con referencias al origen.',
    sections:[{title:'Acuerdos en revisión local',items:[
        'Abre Preparar página de acuerdos en la conversación. Selecciona hasta veinte mensajes; puedes cargar mensajes anteriores, cambiar el orden y revisar individualmente el texto que deseas compartir.',
        'Elige un canal donde puedas crear páginas, añade un título y una introducción opcional y confirma expresamente la audiencia. No se copian imágenes, audios, archivos, reacciones ni permisos del chat original.',
        'La página conserva una copia editable del texto aprobado. No sigue automáticamente las ediciones del chat. Usa los bloques, versiones, recuperación y coedición del sistema de páginas existente.',
        'Mensajes de origen permite volver al contexto exacto, solo si conservas acceso. Leer la página no concede acceso a un chat privado ni a un canal sin invitación.',
        'La revisión se conserva cifrada en este dispositivo. Recuperarla no crea una página automáticamente; reintentar un envío sin confirmar conserva su identificador para evitar duplicados.',
        'La función sigue en validación local y dentro del piloto IT. No se publica un mensaje en el canal al crear la página; puedes compartirla después mediante sus controles habituales.',
    ]}],
}, {
    id:"2026-10-28-message-tasks-pilot", date:"2026-10-28", category:"Piloto IT", icon:"update",
    title:"De un mensaje a una tarea, conservando su contexto",
    summary:"Revisa un mensaje de Chat o Slack, crea una tarea normal y vuelve a su origen sin ampliar permisos.",
    sections:[{title:"Conversión de mensajes a tareas en revisión local",items:[
        "En un mensaje de Chat, canal, hilo o contexto del historial, abre Tareas del mensaje. Puedes consultar las tareas vinculadas que tu asignación pueda leer y preparar una nueva.",
        "Elige un proyecto autorizado, sección, responsable, fecha límite, prioridad y estado inicial. La creación utiliza las validaciones y pipelines del módulo de Tareas; no crea un gestor paralelo.",
        "Revisa el título y la descripción y confirma expresamente qué texto deseas compartir. No se copian imágenes, audios, reacciones ni el resto de la conversación. Crear la tarea no concede acceso al mensaje original.",
        "La sección respeta la última utilizada si todavía está disponible, o la primera visible. No vuelve a crear una sección Sin sección que se haya ocultado.",
        "La revisión y el identificador de un intento sin confirmar se conservan cifrados en este dispositivo. Recuperar no crea tareas automáticamente; reintentar comprueba la misma operación sin duplicarla.",
        "Desde el detalle de una tarea puedes abrir su mensaje de origen si mantienes acceso. El propietario y los administradores no reciben lectura automática de chats privados ni canales sin invitación.",
        "Continúa la revisión local del piloto IT. La selección de mensajes para páginas de acuerdos y las demás fases siguen pendientes; esta nota no es una publicación general.",
    ]}],
}, {
    id: "2026-10-28-slack-saved-items-pilot", date: "2026-10-28", category: "Piloto IT", icon: "update",
    title: "Guarda referencias y sigue conversaciones concretas",
    summary: "Guarda referencias, sigue hilos concretos y usa menciones verificadas en Slack y Chat.",
    sections: [{title: "Guardados personales en pruebas", items: [
        "Usa Guardar para mí en un mensaje o página. Abre Mis guardados desde Chat o Slack, o activa Solo mis guardados al buscar en el historial.",
        "La colección pertenece a tu empleado y se conserva entre dispositivos. Tus compañeros no ven qué has guardado y guardar no envía avisos ni marca mensajes como leídos.",
        "Las referencias respetan los permisos de tu asignación actual. Guardar una conversación privada, un canal o una página no concede ni conserva acceso si tus permisos cambian.",
        "Puedes quitar referencias de tu lista. Un guardado muestra el contenido actual, no crea una copia del mensaje, la página ni sus archivos; la colección admite hasta 500 elementos.",
        "El piloto continúa limitado a IT. Estas notas están preparadas localmente y no anuncian todavía las demás funciones de seguimiento personal.",
    ]}, {title: "Seguimiento personal de hilos", items: [
        "Abre Responder en hilo y pulsa Seguir hilo para recibir avisos de sus respuestas nuevas, según tus preferencias de notificación. No necesitas seguir todo el canal.",
        "Hilos que sigo reúne los mensajes iniciales de tus conversaciones seguidas. Puedes filtrarlos, consultar su contexto y abrir el hilo en Slack, también cuando el mensaje inicial ya no está cargado en el canal.",
        "El seguimiento es personal y se conserva entre dispositivos. Escribir o leer una respuesta no sigue el hilo automáticamente ni marca por sí solo su historial como leído.",
        "Seguir un canal y seguir uno de sus hilos son decisiones independientes. No se duplica el aviso por seguir ambos; al dejar de seguir uno, se mantienen los avisos que hayas elegido en el otro.",
        "Los avisos abren la conversación correspondiente, incluso si estabas viendo Páginas. Los cambios pendientes de una página conservan su confirmación antes de salir.",
        "Puedes seguir hasta 500 hilos. Solo se muestran los que tu asignación puede leer actualmente; seguir no concede acceso ni sustituye una invitación. Continúa la revisión local del piloto IT.",
    ]}, {title: "Menciones en mensajes y respuestas de Slack", items: [
        "Escribe @ en un mensaje, hilo o edición de Slack para ver personas con acceso al canal. Filtra por nombre, usa las flechas y pulsa Enter para insertar sin enviar; Escape cierra la lista y conserva el borrador.",
        "Usa Mencionar a una persona en el compositor, busca por nombre o correo y selecciona a alguien con acceso al canal. También puedes escribir @ seguido de su correo completo. En el mensaje enviado, la referencia verificada se resalta con su nombre.",
        "Una mención puede avisarte aunque no sigas ese canal o hilo. En Perfil → Notificaciones puedes desactivar Menciones de Slack, también en canales no seguidos. Eso no desactiva los avisos normales de conversaciones que sí sigues.",
        "Mencionar no invita, no concede permisos y no añade seguidores. Solo reciben avisos quienes mantienen acceso; los correos escritos dentro de enlaces o fragmentos de código no activan menciones.",
        "Al crear un mensaje no se duplica el aviso por mencionar a alguien que también sigue la conversación. Una mención nueva añadida al editar puede avisar; quitarla y volverla a poner no repite ese aviso. La edición conserva su límite de diez minutos.",
        "Las referencias verificadas conservan su empleado aunque cambie su correo. Cada mensaje admite hasta veinte personas distintas; para dirigir otra conversación a más personas, crea un mensaje nuevo.",
        "El selector conserva tu borrador, no envía por su cuenta y vuelve a comprobar los permisos al publicar. Estas menciones están preparadas localmente para mensajes y respuestas de Slack; el piloto permanece limitado a IT.",
    ]}, {title: "Referencias a los participantes de Chat", items: [
        "Mencionar a una persona también está disponible al escribir o editar un mensaje de Chat y en las descripciones de las imágenes. Busca y selecciona solo a uno de los dos participantes de esa conversación.",
        "La referencia verificada muestra su nombre en el mensaje, el historial y las actualizaciones en tiempo real. Si cambia su correo, conserva la misma persona; enlaces, código y correos ordinarios no activan menciones.",
        "Se mantiene el aviso normal del mensaje privado, sin añadir una segunda notificación. La preferencia Menciones de Slack no silencia Chat; sus avisos se controlan por separado desde Mensajes privados de Chat.",
        "Mencionar o reenviar texto no incorpora a terceros ni comparte la conversación de origen. En un reenvío, las referencias solo se verifican si pertenecen a los participantes del chat de destino.",
        "El selector conserva el borrador y la posición de escritura, sin enviar automáticamente. Se cierra al cambiar de cuenta o conversación; la edición mantiene su límite original de diez minutos. Continúa la revisión local del piloto IT.",
    ]}, {title: "Menciones en páginas de Slack", items: [
        "En un bloque de texto, título, lista o casilla, usa Mencionar en bloque para buscar a una persona autorizada. Puedes escribir también @ seguido de su correo completo. El editor conserva el correo y Vista previa muestra el nombre verificado.",
        "El guardado automático confirma la referencia y puede generar un aviso de mención, aunque no sigas el canal. Se usa la misma preferencia Menciones de Slack de Perfil → Notificaciones, sin crear otro motor de avisos.",
        "Se necesita permiso para leer tanto el canal como sus páginas. Mencionar no invita, no comparte páginas ni concede acceso; los avisos no incluyen el contenido privado del documento.",
        "La primera referencia en un bloque puede avisar. Editar, reintentar o quitar y reponer esa referencia no repite el aviso del mismo bloque. Un bloque nuevo puede generar otro aviso; varias menciones a una persona en un mismo guardado se agrupan en un único aviso.",
        "Las menciones verificadas aparecen también en el historial y el contexto de búsqueda. El selector conserva la selección relativa mientras otros compañeros editan; si el bloque se elimina o deja de ser editable, no inserta texto en otro lugar.",
        "Copiar una plantilla, restaurar una versión o volver a activar avisos no genera notificaciones retroactivas. Cada página admite hasta cincuenta personas distintas y conserva un número limitado de referencias históricas.",
        "Los avisos permiten abrir la página y localizar el bloque de origen si todavía existe. Continúa la validación local del piloto IT; no es una publicación general.",
    ]}, {title:"Marcas personales de no leído", items:[
        "En un mensaje de Chat, canal o hilo, usa Marcar como no leído para mí para conservar un punto de retorno. La marca es privada de tu empleado y se mantiene entre dispositivos hasta que la quites expresamente.",
        "Se conserva una marca por chat, canal e hilo; elegir otro mensaje del mismo ámbito cambia su punto de retorno. Los hilos mantienen marcas independientes de la del canal.",
        "Una marca no retira el leído que ya vio el remitente, no baja los cursores reales ni vuelve a enviar notificaciones antiguas. Leer o abrir otra pestaña no elimina tu recordatorio.",
        "Marcados como no leídos reúne tus mensajes señalados, incluso antiguos, mediante la búsqueda existente. Ver mensaje marcado abre su contexto sin confirmar lecturas; Quitar marca de no leído retira el recordatorio.",
        "Los indicadores personales conviven con los contadores reales de mensajes pendientes, sin sumarlos como si fueran mensajes nuevos. Solo se muestran referencias que tu asignación puede leer; no sustituyen invitaciones ni conservan acceso revocado.",
        "Puedes mantener hasta 500 marcas activas. Los cambios se sincronizan por la conexión existente, sin sondeo adicional. Continúa la validación local y el piloto exclusivo de IT; no es una publicación general.",
    ]}, {title:"Reacciones a mensajes", items:[
        "Usa Elegir reacción en un mensaje de Chat, canal o hilo. Hay dieciséis emojis disponibles; cada persona puede mantener hasta ocho distintos por mensaje, también en imágenes y notas de voz.",
        "Los contadores agrupan a quienes eligieron el mismo emoji. Tus reacciones aparecen seleccionadas; vuelve a pulsarlas para retirar únicamente las tuyas. No se pueden quitar las de otra persona.",
        "Se sincronizan con la conexión existente y se conservan al recargar. No envían avisos a la campana, no añaden mensajes sin leer ni cambian las confirmaciones de entrega o lectura.",
        "En Slack, el permiso para añadir y retirar mis reacciones se configura por separado de escribir mensajes. Los canales archivados y las invitaciones de solo lectura no permiten modificar reacciones; los canales privados mantienen su acceso por invitación.",
        "Las reacciones no editan el mensaje ni amplían su plazo original de diez minutos. Un reenvío o mensaje nuevo tiene sus propias reacciones, sin copiar las de la conversación de origen. Continúa la revisión local del piloto IT, sin publicación general.",
    ]}],
}, {
    id: "2026-10-27-slack-history-search-pilot", date: "2026-10-27", category: "Piloto IT", icon: "update",
    title: "Encuentra conversaciones y acuerdos del historial",
    summary: "Búsqueda de mensajes antiguos, páginas y adjuntos, con filtros y acceso al contexto del resultado.",
    sections: [{title: "Búsqueda del historial en pruebas", items: [
        "Abre Buscar en el historial desde Chat o Slack. Busca palabras completas sin distinguir tildes, también en contenido que no estaba cargado en pantalla.",
        "Filtra por ámbito, tipo, persona, canal o fechas. Puedes incluir canales y páginas archivados; en las páginas el filtro de autor se refiere a su creador.",
        "Los resultados solo incluyen contenido autorizado para tu cuenta y asignación activas. Ser propietario o administrador no concede acceso a conversaciones privadas ni a canales sin invitación.",
        "Abre un mensaje con los mensajes cercanos de su conversación o hilo, sin marcar automáticamente el historial como leído. Las páginas permiten localizar el bloque coincidente y abrirlo en Slack.",
        "Se buscan texto y metadatos de adjuntos, no el contenido de imágenes o grabaciones. Los nombres de archivos antiguos que no se almacenaban no pueden reconstruirse.",
        "Esta función está preparada para revisión del piloto IT. La publicación general y la revisión visual completa continúan pendientes.",
    ]}],
}, {
    id: "2026-10-27-slack-page-recovery-pilot", date: "2026-10-27", category: "Piloto IT", icon: "update",
    title: "Borradores protegidos y más control sobre tus cambios",
    summary: "Recupera tus borradores de conversación y deshaz tus propias ediciones en las páginas del equipo.",
    sections: [{title: "Protección y recuperación en pruebas", items: [
        "Usa Deshacer y Rehacer en las páginas colaborativas, también con sus atajos de teclado. Se revierten tus operaciones, no las de tus compañeros.",
        "Los borradores de Chat, canales, hilos y páginas pueden conservarse cifrados en este dispositivo. Al volver a abrirlos, elige recuperarlos o descartarlos después de comprobar de nuevo tus permisos.",
        "La recuperación de conversaciones conserva el texto, las imágenes preparadas, las notas de voz y las referencias a tareas. Nunca envía por su cuenta; revisa el contenido antes de pulsar Enviar.",
        "Un envío sin confirmar conserva su destino e identificador original al reintentar. Una edición recuperada no amplía el plazo permitido ni sustituye una versión más reciente del mensaje.",
        "La recuperación combina el borrador con los cambios actuales. Si se restauró otra versión de la página, debes decidir antes de incorporar el contenido anterior.",
        "Los avisos distinguen una copia local protegida de un guardado confirmado en el servidor. Antes de actualizar BOLD se comprueba la protección disponible y se advierte si falla.",
        "Una interrupción temporal no descarta la copia protegida. Al reconectar se comprueban tus permisos antes de ofrecer recuperarla; una revocación real sigue impidiendo su acceso.",
        "La copia local tiene límites de capacidad y caducidad; no sustituye el guardado ni es acceso sin conexión. Continúan las pruebas de IT antes de publicar estas notas.",
    ]}],
}, {
    id: "2026-10-22-slack-templates-coediting-pilot", date: "2026-10-22", category: "Piloto IT", icon: "update",
    title: "Plantillas y páginas para trabajar en equipo",
    summary: "Empieza con una plantilla y reúne al equipo en la misma página, sin sustituir sus cambios.",
    sections: [{title: "Del punto de partida al trabajo compartido", items: [
        "Crea notas de reunión, briefs o seguimientos semanales con las plantillas de BOLD. Guarda páginas como plantillas del canal, actualízalas y archívalas sin modificar las páginas ya creadas.",
        "Varias personas pueden editar el título y los bloques de una página al mismo tiempo. Sus cambios se combinan y la página muestra quién está presente y dónde está trabajando.",
        "El estado de sincronización diferencia los cambios pendientes de los guardados. Si se interrumpe la conexión, el borrador permanece abierto para recuperarlo al reconectar.",
        "El historial conserva instantáneas recuperables. Restaurar una versión inicia una nueva sesión de colaboración; un borrador anterior solo vuelve a incorporarse si lo eliges expresamente.",
        "Las plantillas, las páginas y las referencias a tareas respetan sus permisos. El piloto sigue limitado a IT; estas notas se publicarán al autorizar la apertura a los demás departamentos.",
    ]}],
}, {
    id: "2026-10-22-slack-pages-pilot", date: "2026-10-22", category: "Piloto IT", icon: "update",
    title: "Páginas y notas dentro de tus canales",
    summary: "Reúne acuerdos, listas y referencias a tareas junto a la conversación del equipo.",
    sections: [{title: "Un lugar para el contexto", items: [
        "Abre Páginas dentro de un canal. Crea una nota con título e icono y añade texto, títulos, listas, casillas o referencias a tareas.",
        "El guardado automático informa si los cambios están guardados, pendientes o sin confirmar. Ante un conflicto, conserva tu borrador para que decidas qué versión guardar.",
        "Consulta el historial y recupera una versión sin borrar las anteriores. Archiva páginas que ya no utilices y restáuralas cuando lo necesites.",
        "Comparte una página en el mismo canal o copia su enlace. Compartir no concede acceso al canal ni a las tareas referenciadas.",
        "Los permisos de lectura, creación, edición y archivo son configurables. El piloto continúa limitado a IT; las plantillas y la coedición aún no forman parte de esta entrega.",
    ]}],
}, {
    id: "2026-10-22-phone-images-pilot", date: "2026-10-22", category: "Piloto IT", icon: "update",
    title: "Prepara imágenes desde tu teléfono",
    summary: "Vincula tu móvil con un QR temporal y lleva sus imágenes al borrador de Chat o Slack.",
    sections: [{title: "Del teléfono al borrador", items: [
        "Desde Chat, un canal o un hilo, abre Añadir desde el teléfono y genera un QR. Comprueba el código en ambos dispositivos antes de aprobar.",
        "Toma fotografías o selecciona imágenes PNG, JPEG o WebP. Recíbelas en el ordenador para revisarlas y editarlas antes de pulsar Enviar.",
        "El vínculo caduca, solo admite un teléfono y no permite leer conversaciones ni enviar mensajes por su cuenta.",
        "Al pasar del reenvío individual a la selección múltiple, el foco se mantiene en la barra de selección.",
        "Esta función continúa en pruebas para IT. El teléfono necesita acceder a la misma dirección de BOLD; los enlaces locales no funcionan desde otro dispositivo.",
    ]}],
}, {
    id: "2026-10-21-slack-discovery-invitations-polish", date: "2026-10-21", category: "Piloto IT", icon: "update",
    title: "Canales más fáciles de encontrar y compartir",
    summary: "Búsqueda mientras escribes, colores de canal y selectores de personas con más contexto.",
    sections: [{title: "Búsqueda y organización", items: [
        "Busca canales por fragmentos del nombre, sin depender de las tildes y con tolerancia a pequeños errores. Solo aparecen los departamentos con coincidencias.",
        "Identifica los canales por su color y cámbialo desde Configurar canal. El color automático utiliza el del departamento.",
        "Busca e invita personas viendo su avatar, nombre y departamentos. Los accesos individuales se gestionan en una lista desplegable con búsqueda.",
        "Invita a las personas activas actuales de un departamento en un solo paso, sin duplicarlas ni sustituir accesos ya configurados. Los cambios se aplican al guardar.",
        "Desde Chat puedes ir directamente a Slack. Las pruebas y el acceso continúan limitados a IT.",
    ]}],
}, {
    id: "2026-10-21-slack-channel-access-pilot", date: "2026-10-21", category: "Piloto IT", icon: "update",
    title: "Canales con privacidad e invitaciones",
    summary: "Espacios independientes y controles para decidir quién puede leer o participar en cada canal.",
    sections: [{title: "Organiza tus conversaciones", items: [
        "Crea canales sin departamento o vincúlalos a uno. Elige acceso para todos, para el departamento con excepciones, o solo por invitación.",
        "Añade personas con permiso para leer y participar, solo leer, o sin acceso. En un canal privado, ser propietario o administrador no concede lectura automática.",
        "Los responsables autorizados pueden administrar invitaciones sin recibir acceso implícito a los mensajes ni a los archivos del canal.",
        "Los cambios de acceso actualizan el historial abierto y los indicadores de no leídos. Las pruebas siguen limitadas al departamento de IT.",
    ]}],
}];

// Notas de versión. Añadir las nuevas entradas al principio de la lista.
// Funciones publicadas inicialmente para IT y disponibles para toda la organización
// desde el 6 de noviembre. Conservar fechas e identificadores ya publicados.
export const messagingReleaseNotes = [
    {
        id: "2026-10-30-it-private-drafts", date: "2026-10-30", category: "Mejoras", icon: "update",
        title: "1. Borradores recuperables y edición más segura",
        summary: "Recupera el trabajo pendiente de Chat, Slack y páginas sin enviarlo automáticamente.",
        sections: [{title: "Qué cambió", items: [
            "Los borradores de texto y archivos pendientes se guardan cifrados en este dispositivo, separados por cuenta y conversación, con límites y caducidad.",
            "Después de recargar, puedes recuperar el borrador y revisarlo antes de enviarlo. Las páginas conservan los cambios propios sin sustituir los de otras personas.",
            "Deshacer y rehacer en páginas actúa sobre tus operaciones. La actualización de la PWA intenta proteger el trabajo pendiente y avisa si no puede hacerlo.",
        ]}, {title: "Qué probar", items: [
            "Escribe en Chat o Slack, añade un archivo sin enviarlo y recarga. Recupera la preparación y comprueba que no se publicó ningún mensaje automáticamente.",
            "Edita una página junto a un colega y deshaz tu cambio: el suyo debe conservarse. Al cerrar sesión o perder acceso no deben recuperarse borradores privados.",
        ]}, {title: "Disponibilidad", items: ["Disponible para todos los departamentos desde el 6 de noviembre, sujeto a los permisos actuales. No sustituye una copia de seguridad ni permite recuperar contenido cuyo acceso se haya revocado."]}],
    },
    {
        id: "2026-10-30-it-history-search", date: "2026-10-30", category: "Mejoras", icon: "update",
        title: "2. Busca en el historial, no solo en lo que está cargado",
        summary: "Encuentra mensajes, páginas y archivos anteriores y ábrelos en su contexto.",
        sections: [{title: "Qué se agregó", items: [
            "La búsqueda recorre el historial conservado y permite filtrar por persona, conversación o canal, fechas y tipo de contenido.",
            "Los resultados incluyen mensajes, páginas y nombres o metadatos de archivos; no buscan dentro del contenido de documentos adjuntos.",
            "Las coincidencias, sus fragmentos y los resultados se filtran por tus permisos actuales antes de mostrarse.",
        ]}, {title: "Qué probar", items: ["Busca una palabra de un mensaje antiguo, combina los filtros y abre el resultado. Repite con una página y con el nombre de un archivo.", "Comprueba con otro colega que un chat ajeno o un canal privado sin invitación no aparece en sus resultados."]}, {title: "Permisos", items: ["La búsqueda no concede acceso a conversaciones, páginas o tareas que no puedas consultar."]}],
    },
    {
        id: "2026-10-30-it-personal-attention", date: "2026-10-30", category: "Mejoras", icon: "bell",
        title: "3. Menciones, seguimiento y organización personal",
        summary: "Sigue hilos, guarda contenido, reacciona y decide cómo atender las menciones.",
        sections: [{title: "Qué se agregó y mejoró", items: [
            "Puedes mencionar personas en Slack y en páginas; en Chat las menciones se limitan a sus participantes. La mención nunca invita a alguien a contenido privado.",
            "Las menciones pueden avisarte en canales accesibles que no sigues. Puedes desactivar ese comportamiento desde tus preferencias de notificaciones.",
            "Ahora puedes seguir hilos, guardar mensajes, adjuntos y páginas, marcar conversaciones como no leídas y añadir o retirar tus propias reacciones.",
            "Los guardados y marcas personales se conservan entre dispositivos. Marcar como no leído no retira una confirmación de lectura ya enviada.",
        ]}, {title: "Qué probar", items: ["Menciona a un colega en un canal que no siga, revisa la preferencia personal y prueba el seguimiento de un hilo.", "Guarda un mensaje, vuelve a abrirlo desde tus guardados y añade una reacción desde dos cuentas."]}, {title: "Permisos", items: ["Los avisos respetan el acceso y las preferencias; una reacción no modifica el mensaje ni amplía su plazo de edición."]}],
    },
    {
        id: "2026-10-30-it-messages-to-work", date: "2026-10-30", category: "Mejoras", icon: "update",
        title: "4. Convierte conversaciones en tareas y acuerdos",
        summary: "Lleva una petición a Tareas o reúne mensajes en una página de acuerdos con referencias al origen.",
        sections: [{title: "Qué se agregó", items: [
            "Desde un mensaje puedes preparar una tarea, elegir un proyecto, sección, responsable y fecha con los permisos habituales del módulo Tareas.",
            "Puedes seleccionar varios mensajes y preparar una página de acuerdos. La revisión muestra lo que vas a compartir antes de confirmar.",
            "Los vínculos al origen respetan los permisos. Los reintentos de una misma operación evitan crear copias duplicadas.",
        ]}, {title: "Qué probar", items: ["Convierte un mensaje en tarea y comprueba sus datos y referencias desde ambos módulos.", "Selecciona mensajes para una página de acuerdos, revisa el destino y confirma. No compartas un chat privado en un canal más amplio sin revisar su contenido."]}, {title: "Permisos", items: ["Crear una tarea o página no comparte automáticamente el historial completo ni concede acceso al origen privado."]}],
    },
    {
        id: "2026-10-30-it-structured-pages", date: "2026-10-30", category: "Mejoras", icon: "update",
        title: "5. Páginas organizadas y conocimiento compartido",
        summary: "Organiza subpáginas, conecta información y resuelve comentarios sin perder el contexto.",
        sections: [{title: "Qué se agregó y mejoró", items: [
            "Las páginas de Slack permiten subpáginas, rutas de navegación y movimientos dentro del mismo canal.",
            "Puedes insertar enlaces internos con nombres personalizados y consultar las referencias de otras páginas a las que tengas acceso.",
            "Los bloques admiten comentarios y respuestas que pueden resolverse. Solo el autor puede editar o eliminar sus propios comentarios.",
            "Se amplían el formato básico, los alias de enlaces, los bloques de código y las plantillas de procesos, manteniendo la coedición y el historial existentes.",
        ]}, {title: "Qué probar", items: ["Crea una subpágina, muévela y enlázala desde otra. Comprueba la navegación y sus referencias.", "Utiliza una plantilla, edita con otro colega y abre un comentario sobre un bloque para responderlo y resolverlo."]}, {title: "Permisos", items: ["Las páginas heredan el acceso al canal; copiar un enlace no invita a terceros ni habilita un portal para clientes."]}],
    },
    {
        id: "2026-10-30-it-resource-library", date: "2026-10-30", category: "Mejoras", icon: "update",
        title: "6. Biblioteca de recursos y subidas recuperables",
        summary: "Consulta archivos y enlaces del historial y controla las preparaciones pendientes de envío.",
        sections: [{title: "Qué se agregó y mejoró", items: [
            "La biblioteca reúne imágenes, audios, documentos y enlaces del historial conservado, con filtros por fecha, remitente y tipo y apertura del mensaje de origen.",
            "Se admiten PDF, TXT, CSV y documentos DOCX, XLSX y PPTX validados. Los documentos se descargan como originales, sin vista previa; el límite general es de 10 MB y TXT/CSV de 2 MB.",
            "Las preparaciones de archivos se suben en segundo plano al Drive configurado, sin crear permisos públicos. La interfaz distingue pendiente, listo, fallo y reintento.",
            "Puedes recuperar una preparación tras recargar, revisar lotes de reenvío y descartar archivos pendientes. Pausar la espera no equivale a descartar la preparación.",
        ]}, {title: "Qué probar", items: ["Envía un documento y comprueba que el destinatario puede descargarlo desde su mensaje y biblioteca, pero un tercero no.", "Prepara un archivo, recarga y recupéralo; después prueba el descarte explícito. Reenvía una selección y comprueba que un reintento no duplica mensajes."]}, {title: "Límites", items: ["Las cuotas internas pueden detener nuevas preparaciones sin borrar lo publicado. Los permisos y el espacio disponible en Google siguen siendo independientes; esta validación de formatos no equivale a un antivirus."]}],
    },
    {
        id: "2026-10-30-it-scoped-automations", date: "2026-10-30", category: "Mejoras", icon: "update",
        title: "7. Automatizaciones controladas para tus canales",
        summary: "Configura recordatorios, avisos de cambio de estado y páginas periódicas con activación explícita.",
        sections: [{title: "Qué se agregó", items: [
            "Desde las automatizaciones del canal puedes preparar un recordatorio, un aviso al cambiar una tarea a un estado seleccionado o una página periódica desde una plantilla del canal.",
            "Las reglas nuevas empiezan pausadas. Revisa el destino y confirma su activación; puedes consultar el registro de ejecuciones y pausarlas después.",
            "Cada persona administra únicamente sus reglas. Las ejecuciones vuelven a comprobar los permisos y evitan duplicar un mismo efecto al reintentar.",
            "El aviso de estado no modifica la tarea. Estas reglas no ejecutan código arbitrario ni envían mensajes a servicios externos.",
        ]}, {title: "Qué probar", items: ["Crea un recordatorio próximo, comprueba que empieza pausado, actívalo y verifica el mensaje y su registro cuando llegue la hora.", "Configura un aviso de estado y una página periódica. Comprueba que otro colega no puede editar tus reglas y pausa las de prueba al terminar."]}, {title: "Límites", items: ["Sujeto a permisos, cuotas y la habilitación de automatizaciones de la organización. La ejecución es en segundo plano y puede demorarse; no debe usarse como alarma de emergencia o de precisión al segundo."]}],
    },
];

export function getReleaseNotes(assignment) {
    return [
        ...(assignment?.vault_enabled || assignment?.vault_approval_only ? [vaultTrustNote, vaultCompaniesNote, vaultAccessNote] : []),
        ...(assignment?.vault_enabled === true ? [vaultNote] : []),
        ...(assignment?.assistant_enabled===true?assistantReleaseNotes:[]),
        ...(assignment?.reports_enabled===true?[reportsReleaseNotes[0]]:[]),
        ...releaseNotes,
    ].sort((a,b)=>b.date.localeCompare(a.date));
}

const vaultTrustNote = {
    id:"2026-12-11-credenciales-confianza", date:"2026-12-11", category:"Seguridad", icon:"update",
    title:"Accesos de confianza y solicitudes por empresa",
    summary:"Soporte y la jefatura de IT pueden designar tres personas de confianza cada uno y ajustar los permisos de cada solicitud.",
    sections:[{title:"Solicitudes",items:["Selecciona empresas o deja que las elija el aprobador. Solo lectura es la opción inicial. Puedes pedir edición o creación y el aprobador puede conceder únicamente lectura. Una empresa nueva incluida al aprobar aparece seleccionada al abrir el gestor."]},
        {title:"Confianza",items:["Cada aprobador administra sus designaciones con MFA. Puede elegir empresas concretas o todas las actuales y futuras. Solo soporte y la jefatura de IT pueden eliminar fichas dentro de un acceso autorizado."]},
        {title:"Al volver a la pestaña",items:["El gestor comprueba que el acceso siga vigente y vuelve a ocultar los valores revelados. La ventana de diez minutos sigue contando."]}],
};

const vaultCompaniesNote = {
    id:"2026-12-09-credenciales-empresas", date:"2026-12-09", category:"Seguridad", icon:"update",
    title:"Elige qué empresas autorizar en Credenciales", summary:"Soporte y la jefatura de IT pueden seleccionar varias empresas en cada solicitud.",
    sections:[{title:"Al revisar una solicitud",items:["Busca las empresas y marca las que necesita el solicitante antes de confirmar con tu autenticador. Puedes incluir una empresa nueva al aprobar."]},
        {title:"Dentro del gestor",items:["El catálogo, los filtros y las operaciones con fichas se limitan a las empresas autorizadas durante los diez minutos de acceso."]}],
};

const vaultAccessNote = {
    id:"2026-12-09-credenciales-aprobacion", date:"2026-12-09", category:"Seguridad", icon:"update",
    title:"Autorización MFA para abrir Credenciales", summary:"Cada apertura del gestor requiere una solicitud de IT y la aprobación de soporte o de la jefatura de IT.",
    sections:[{title:"Solicitar y autorizar",items:["Abre la llave de la barra superior y solicita acceso. El autorizador revisa tu nombre y departamento e introduce su propio código desde Credenciales. Después, comprueba la autorización y abre el gestor."]},
        {title:"Trabajar con las fichas",items:["Filtra por empresa o servicio y revela únicamente el campo que necesitas. La autorización dura hasta diez minutos desde su aprobación. Al ocultar la pestaña se cierra el gestor."]}],
};

const vaultNote = {
    id: "2026-12-09-credenciales-it", date: "2026-12-09", category: "Nueva función", icon: "update",
    title: "Credenciales de clientes para IT",
    summary: "Guarda y consulta los accesos de cada empresa desde el botón de llave en la barra superior.",
    sections: [
        {title: "Organiza los accesos", items: ["Selecciona la empresa y el tipo de servicio. Puedes añadir campos propios para cada plataforma y actualizar la ficha cuando cambie una contraseña."]},
        {title: "Acceso temporal", items: ["Puedes bloquear el gestor en cualquier momento. Al ocultar la pestaña o vencer la autorización se cierra la ficha."]},
    ],
};

export const releaseNotes = [
    {
        id: '2026-12-29-organigrama', date: '2026-12-29', category: 'Mejoras', icon: 'update',
        title: 'Un organigrama para consultar y actualizar las jefaturas',
        summary: 'Administración → Organización muestra las plazas y sus relaciones de reporte, incluidas las vacantes.',
        sections: [
            {title: 'Recorre la estructura de la empresa', items: [
                'Busca por persona, cargo o unidad. Al filtrar, el árbol conserva las jefaturas para que puedas seguir cada rama.',
                'Selecciona una plaza para consultar a quién reporta, ver las plazas a su cargo y abrir la ficha del empleado. Desde la ficha también puedes localizar cada plaza en el árbol.',
            ]},
            {title: 'Gestiona la organización', items: [
                'Usa Unidades y plazas para organizar los equipos y Cargos y catálogos para revisar los puestos y niveles.',
                'Cambiar jefatura conserva los permisos, la verificación de seguridad, el motivo y la confirmación. Las plazas protegidas siguen bloqueadas.',
            ]},
        ],
    },
    {
        id: "2026-12-29-relevo-plaza", date: "2026-12-29", category: "Mejoras", icon: "update",
        title: "Entrega una plaza y su trabajo a otro empleado",
        summary: "En Administración → Empleados, abre la ficha del titular y elige Transferir a otro empleado junto al cargo.",
        sections: [
            {title: "Antes de confirmar", items: ["Selecciona al nuevo titular y revisa los totales de tareas, proyectos, colaboraciones, membresías y etapas pendientes. Si el titular saliente queda sin plaza, verás un aviso. El relevo requiere un motivo y MFA."]},
            {title: "Qué se conserva", items: ["La plaza mantiene su jefatura y sus responsabilidades. Ambos empleados conservan sus cuentas y sus demás cargos. La autoría histórica y los tableros personales permanecen con cada persona."]},
        ],
    },
    {
        id: "2026-12-29-jefatura-plazas", date: "2026-12-29", category: "Mejoras", icon: "update",
        title: "Cambia la jefatura de una plaza existente",
        summary: "Desde Administración → Organización → Estructura, abre el menú de la plaza y elige Cambiar jefatura.",
        sections: [
            {title: "Elegir a quién reporta", items: ["Busca por persona, cargo o departamento, o elige Sin jefatura. El cambio conserva la plaza, su ocupante y sus tareas. Puede cambiar el alcance de los equipos visibles en Informes."]},
            {title: "Confirmación y registro", items: ["La edición requiere permisos de Administración, MFA reciente y un motivo. BOLD descarta la propia plaza y sus subordinadas para evitar ciclos y registra el cambio en auditoría."]},
        ],
    },
    {
        id:"2026-12-18-slack-copiar-fecha", date:"2026-12-18", category:"Mejoras", icon:"update",
        title:"Copia mensajes y consulta la fecha en Slack",
        summary:"Los mensajes de canales e hilos muestran la fecha junto a la hora.",
        sections:[{title:"Copiar texto",items:[
            "En las opciones de un mensaje con texto, selecciona Copiar mensaje. En computadora también puedes usar el icono de copia al pasar el cursor.",
            "Para copiar solo una parte, selecciona el fragmento y usa el menú de tu dispositivo o el atajo de teclado."
        ]}],
    },
    {
        id:"2026-12-09-cambio-cargo-tareas", date:"2026-12-09", category:"Mejoras", icon:"update",
        title:"Cambio de cargo con traslado de trabajo", summary:"Administración puede trasladar el trabajo entre dos plazas activas del mismo empleado y liberar la anterior.",
        sections:[{title:"Cómo usarlo",items:["En Administración → Empleados → Cargos, pulsa Trasladar trabajo y retirar en la plaza anterior. Elige la nueva plaza, revisa los dos cargos y confirma con motivo y MFA.",
            "El traslado incluye tareas, colaboraciones, proyectos y etapas pendientes. Revisa los permisos y delegaciones de la plaza anterior antes de retirarla."]}],
    },
    {
        id:"2026-12-09-registro-meet-acceso-temporal", date:"2026-12-09", category:"Seguridad", icon:"profile",
        title:"Acceso temporal al registro de Meet", summary:"IT y Dirección pueden solicitar diez minutos de consulta desde el calendario.",
        sections:[{title:"Cómo abrir el historial",items:["En Registro de Meet, pulsa Solicitar acceso. Soporte o la jefatura de IT revisan tu nombre y departamento, y confirman con su autenticador desde su propia sesión."]},
            {title:"Durante la consulta",items:["Comprueba la autorización para ver el historial, buscar reuniones y editar referencias. Puedes bloquearlo al terminar y el acceso caduca automáticamente."]}],
    },
    {
        id:"2026-12-09-registro-meet", date:"2026-12-09", category:"Nueva función", icon:"update",
        title:"Registro de reuniones de Google Meet", summary:"Desde Perfil → Conectores puedes autorizar el registro de las reuniones que organizas con tu cuenta corporativa.",
        sections:[{title:"Qué se guarda", items:["Al finalizar una reunión, BOLD puede guardar el horario y si hubo más de un participante. Puedes detener la recopilación desde el conector."]},
            {title:"Quién puede consultarlo",items:["El acceso a Calendario → Registro de Meet está reservado a IT y Dirección. Desde allí pueden consultar el historial, buscar por empleado y añadir una referencia de cliente o proyecto."]}],
    },
    {
        id: "2026-12-09-tres-autenticadores", date: "2026-12-09", category: "Seguridad", icon: "profile",
        title: "Hasta tres autenticadores por cuenta", summary: "Añade un teléfono o un dispositivo de respaldo desde la configuración MFA de tu perfil.",
        sections: [{title: "Gestionar dispositivos", items: ["Ponle un nombre a cada dispositivo, escanea su QR y confirma el código de seis dígitos. Cualquiera de los tres puede verificar tu identidad.", "Puedes retirar un dispositivo individual. Al añadir otro, tus códigos de recuperación existentes siguen vigentes."]}],
    },
    {
        id:"2026-11-13-slack-entry-recovery",date:"2026-11-13",category:"Correcciones",icon:"update",
        title:"Slack recupera la vista y reúne los ajustes de canal",
        summary:"Slack te lleva a un servidor con canales disponibles. Quien creó un canal puede ajustar su acceso desde la configuración.",
        sections:[{title:"Abrir canales y recuperar la vista",items:[
            "Busca servidores de otros departamentos en la barra de Slack. Ahí aparecen los canales públicos y los canales a los que te invitaron, según el acceso de tu asignación.",
            "Pulsa Reintentar si falla la lista de servidores o canales. Si falla la vista de Slack, puedes volver a Inicio desde el menú o usar Recargar BOLD.",
            "Si sigues usando una versión anterior durante una actualización, BOLD puede abrir los archivos de esa versión que conserva en el dispositivo.",
        ]},{title:"Configurar quién ve un canal",items:[
            "Si creaste un canal de texto, abre Configurar canal y despliega Visibilidad e invitaciones. Elige entre todos los empleados con Chat habilitado, el departamento del canal o solo personas invitadas.",
            "Puedes dar a cada persona acceso para leer y participar, solo lectura o sin acceso. Guarda la visibilidad junto con el nombre, la descripción y el color.",
            "Solo quien creó el canal puede cambiar su configuración. Los canales de un servidor privado usan las invitaciones de ese servidor.",
        ]}],
    },
    ...reportsReleaseNotes.slice(1),
    {
        id:"2026-11-07-mcp-persistent-renewal",date:"2026-11-07",category:"Mejoras",icon:"update",
        title:"Conexiones de asistentes con renovación automática",
        summary:"Los clientes MCP compatibles pueden conservar su conexión y renovar el acceso sin pedir autorización cada hora.",
        sections:[{title:"Conectar y reutilizar",items:[
            "Autoriza una conexión nueva desde tu cliente MCP. Si admite renovación y guarda la conexión de forma segura, puede reutilizarla en otros chats del mismo usuario y equipo.",
            "El acceso se renueva automáticamente durante hasta 30 días desde la autorización inicial. El corte diario de la sesión del navegador no interrumpe esa conexión; al terminar el plazo debes autorizar de nuevo.",
        ]},{title:"Tus permisos se mantienen",items:[
            "La conexión conserva la asignación y los alcances autorizados. Elegir solo lectura impide cambios; renovar no amplía tus permisos ni renueva verificaciones MFA.",
            "Cerrar explícitamente la sesión que autorizó la conexión, revocarla, cambiar tus credenciales o perder acceso a la cuenta o asignación detiene la conexión y su renovación.",
            "Las conexiones anteriores y los clientes sin renovación conservan el límite de una hora. Las confirmaciones de acciones que configure tu cliente son independientes de esta renovación.",
        ]}],
    },
    {
        id:"2026-11-07-slack-invitation-access-recovery",date:"2026-11-07",category:"Correcciones",icon:"update",
        title:"Canales e invitaciones de Slack más estables",
        summary:"Slack actualiza tus invitaciones al recuperar la conexión y conserva los canales disponibles si falla un apartado.",
        sections:[{title:"Entrar y recuperar conversaciones",items:[
            "Al recuperar la conexión se vuelve a consultar la lista de servidores y departamentos, para mostrar las invitaciones vigentes sin tener que cerrar sesión.",
            "Un error de categorías, de otro apartado o de una acción ya no vacía toda la vista. Slack comprueba si mantienes acceso al canal antes de retirar su conversación.",
            "Las respuestas atrasadas de un canal anterior no bloquean el canal o servidor que estás abriendo.",
        ]},{title:"Acceso y participación",items:[
            "Slack está disponible para los empleados activos de todos los departamentos. Para participar en un canal privado necesitas una invitación vigente con Leer y participar.",
            "Los controles Solo lectura y Sin acceso siguen disponibles al administrar invitaciones. Si se retira tu acceso, se ocultan los mensajes y borradores de la conversación; los demás canales autorizados permanecen disponibles.",
        ]}],
    },
    {
        id:"2026-11-07-slack-support-placement-channel-removal",date:"2026-11-07",category:"Correcciones",icon:"update",
        title:"Respuestas de soporte en el canal y eliminación de canales",
        summary:"soportebold responde donde lo mencionas y los canales de texto incorporan una opción para eliminarlos.",
        sections:[{title:"Soporte en la conversación correcta",items:[
            "Si mencionas a @soportebold en el chat normal de un canal, su respuesta aparece allí, sin crear un hilo.",
            "Si lo mencionas dentro de un hilo existente, responde en ese mismo hilo. Se mantienen sus límites de lectura y las comprobaciones de acceso.",
        ]},{title:"Administrar canales de texto",items:[
            "Abre Configurar canal y pulsa Eliminar canal. La confirmación explica que dejará de estar disponible para todos sus miembros; el historial, las páginas y los archivos se conservan.",
            "Necesitas permiso para administrar ese canal. En servidores privados solo puede hacerlo el creador del servidor. Eliminar un canal de texto no elimina su servidor ni los demás canales; los servidores de departamento siguen protegidos.",
            "Puedes volver a usar el nombre de un canal eliminado. Archivar sigue disponible cuando prefieras conservar el canal visible entre los archivados y poder restaurarlo.",
        ]}],
    },
    ...supportIntegrationReleaseNotes,
    {
        id: "2026-11-06-chat-slack-organization-launch", date: "2026-11-06", category: "Actualización", icon: "update",
        title: "Chat y Slack para toda la organización",
        summary: "Los módulos dejan de ser un piloto de IT y están disponibles para los empleados de todos los departamentos.",
        sections: [
            {title: "Conversaciones entre empleados", items: [
                "Abre Chat desde la barra lateral o pulsa la tarjeta de un colega en Equipo. El avatar conserva el acceso a su perfil.",
                "Comparte mensajes, imágenes, notas de voz y documentos; reenvía una selección a otros chats y consulta archivos y enlaces compartidos.",
                "Las confirmaciones distinguen enviado, entregado y leído. Solo el autor puede editar un mensaje durante sus primeros diez minutos.",
            ]},
            {title: "Canales y páginas de trabajo", items: [
                "En Slack encontrarás los departamentos y sus canales accesibles. Puedes organizar conversaciones en hilos y trabajar con páginas, plantillas y coedición según tus permisos.",
                "Sigue los canales o hilos que te interesan, guarda referencias y configura tus avisos de menciones. Las siete notas de funciones de Chat y Slack ya forman parte del historial general de Novedades.",
                "Las imágenes, notas de voz y documentos utilizan el Drive configurado en BOLD, con sus límites y controles de acceso.",
            ]},
            {title: "Privacidad y acceso", items: [
                "Los chats directos siguen siendo privados para sus dos participantes. Los canales y servidores privados requieren invitación: abrir los módulos a toda la empresa no comparte sus conversaciones.",
                "Se conservan los permisos configurables de Slack y las restricciones de lectura y participación de cada canal. Se requiere una cuenta y un cargo activos.",
            ]},
            {title: "Qué probar", items: [
                "Inicia un chat con un colega de otro departamento, envía un mensaje y comprueba sus confirmaciones. Abre después un canal accesible en Slack y consulta sus páginas.",
                "Si usas la PWA instalada, acepta Actualizar BOLD cuando aparezca el aviso; no es necesario instalarla de nuevo.",
            ]},
        ],
    },
    {
        id: "2026-11-04-slack-mentions-notices-avatars",
        date: "2026-11-05", category: "Mejoras", icon: "bell",
        title: "Menciones más fáciles y avisos más compactos",
        summary: "Encuentra a colegas de otros departamentos, lee avisos sin perder de vista tu trabajo y distingue mejor los avatares en Slack.",
        sections: [
            {title: "Avisos y tareas", items: [
                "Los avisos dentro de BOLD, como la confirmación al eliminar un comentario, ocupan menos espacio en computadora y teléfono.",
                "Escribe @ en descripciones y comentarios de tareas para buscar personas de otros departamentos. Las menciones en descripciones sirven como referencia. En comentarios, los avisos respetan el acceso a la tarea y las preferencias de cada persona.",
            ]},
            {title: "Menciones y servidores de Slack", items: [
                "Busca a colegas con @ en canales e hilos. Si alguien no tiene acceso a la conversación, aparece como Solo referencia y no recibe un aviso ni acceso.",
                "Quien creó un servidor privado y conserva permiso para administrarlo puede eliminarlo desde su configuración. Los servidores de departamento están protegidos.",
                "Las fotos de perfil ocupan el círculo del avatar en mensajes e hilos, con iniciales cuando falta una foto.",
            ]},
        ],
    },
    {
        id: "2026-11-04-team-personal-navigation",
        date: "2026-11-04", category: "Correcciones", icon: "update",
        title: "Vuelve de Equipo a Mis tareas conservando tu vista",
        summary: "Se corrige el regreso a Mis tareas y se conserva la vista personal al consultar Equipo.",
        sections: [
            {title: "Qué se corrigió", items: [
                "Pulsar Mis tareas después de entrar en Equipo vuelve a tus tareas, sin quedarse en el directorio del equipo.",
                "Equipo ya no reemplaza tu preferencia de Lista, Tablero, Estados o Cronograma. Volver a tus tareas recupera esa vista.",
                "La corrección también admite preferencias guardadas por versiones anteriores: no necesitas borrar los datos del navegador.",
            ]},
            {title: "Qué probar", items: [
                "Elige una vista en Mis tareas, entra en Equipo y vuelve. Repite después de recargar mientras estás en Equipo.",
                "Comprueba que puedes abrir y cerrar las notas de parche desde Novedades y desde Perfil.",
            ]},
            {title: "Disponibilidad", items: ["Desde el 6 de noviembre, Chat y Slack están disponibles para todos los departamentos y sujetos a sus permisos habituales."]},
        ],
    },
    {
        id: "2026-11-03-compact-profile-settings",
        date: "2026-11-03",
        category: "Diseño",
        icon: "profile",
        title: "Ajustes de Perfil más fáciles de recorrer",
        summary: "Un menú lateral más ligero, Novedades por páginas y una guía para cambiar atajos.",
        sections: [
            {title: "Encuentra tus ajustes", items: [
                "Abre Perfil y elige un apartado en la navegación lateral. La opción activa queda marcada y el ajuste ocupa el espacio disponible.",
                "Conectores muestra el estado de Google junto a los controles de conexión. Disponibilidad y Chat resaltan las opciones seleccionadas.",
                "En Notificaciones, abre solo el grupo que quieras ajustar. Elige el tono en el selector de Sonido y volumen, pruébalo con Escuchar y guarda tus preferencias.",
                "Los avisos se actualizan con BOLD abierto en segundo plano. En Notificaciones de Windows puedes enviar un aviso de prueba si el navegador tiene permiso.",
                "Editar imagen, las confirmaciones, la configuración de verificación en dos pasos y los selectores de fecha y color usan el diseño compacto de BOLD."
            ]},
            {title: "Atajos y Novedades", items: [
                "En Atajos, elige Cambiar, pulsa la combinación y usa Guardar atajos para aplicarla. Si una combinación está reservada o repetida, verás el motivo en la misma fila.",
                "Novedades muestra hasta seis notas por página. Usa Anterior y Siguiente para recorrer el historial."
            ]}
        ]
    },
    {
        "id": "2026-11-03-bold-interface-refresh",
        "date": "2026-11-03",
        "category": "Diseño",
        "icon": "update",
        "title": "Una nueva presentación para BOLD",
        "summary": "Cambios de diseño y uso en Inicio, Tareas, Calendario, Chat, Slack y los demás módulos.",
        "sections": [
            {
                "title": "Tus hilos, más fáciles de organizar",
                "items": [
                    "Marca un hilo como leído, añádelo a favoritos o copia su enlace. En Hilos puedes filtrar activos, cerrados, favoritos y eliminados del canal actual.",
                    "Elige avisos para todos los mensajes, solo menciones o ninguno. También puedes silenciar temporalmente el hilo o abandonarlo; estos ajustes son personales y conservan el acceso al canal.",
                    "Puedes cerrar y reabrir hilos según tus permisos. Administrar el canal permite bloquearlos, enviarlos a Eliminados y restaurarlos. Editar su nombre no modifica el mensaje original.",
                    "Eliminar pide confirmación y conserva el historial en modo de lectura. Cerrar o bloquear impide nuevas respuestas; tus borradores se conservan para continuar cuando el hilo vuelva a abrirse."
                ]
            },
            {
                "title": "Categorías para ordenar los canales de Slack",
                "items": [
                    "Crear categoría aparece debajo de Canales de texto cuando tienes permiso para organizar el servidor. También está disponible al hacer clic derecho en un espacio vacío de la lista.",
                    "Arrastra un canal al título o al interior de una categoría para agruparlo. Arrástralo a Canales de texto para dejarlo sin categoría. El menú del canal ofrece la misma función sin arrastrar.",
                    "Arrastra una categoría sobre otra para cambiar su posición. Sus canales se desplazan con ella. También puedes usar Subir categoría y Bajar categoría desde sus opciones.",
                    "El título permite plegar o desplegar sus canales. El botón + de una categoría crea el canal dentro de ella.",
                    "Cada departamento, servidor privado y grupo de canales independientes mantiene sus propias categorías. Agrupar no cambia la visibilidad, las invitaciones, los mensajes ni los archivos de un canal.",
                    "Los servidores privados conservan su acceso por invitación y la organización corresponde a su creador. Las restricciones de Permisos siguen aplicándose; una categoría no concede acceso a canales privados.",
                    "Los canales anteriores siguen disponibles sin categoría. Cada servidor admite hasta 100 categorías; los cambios de orden se guardan y se comprueban para evitar sustituir una versión más reciente."
                ]
            },
            {
                "title": "Hilos y mensajes fijados, organizados por canal",
                "items": [
                    "Abre Hilos en la cabecera del canal para buscar sus conversaciones o crear una con nombre. También puedes iniciar un hilo desde las opciones de un mensaje; el nombre es opcional y el mensaje original se conserva.",
                    "En pantallas amplias el hilo se abre a la derecha y el canal permanece visible. Escribir en el canal vuelve a su caja de mensaje conservando el borrador del hilo. En teléfonos se muestra una conversación a la vez con un botón para volver.",
                    "Las respuestas anteriores también aparecen en Hilos. Seguir un hilo continúa siendo una preferencia personal y no añade invitaciones ni cambia los permisos del canal.",
                    "El icono de fijados muestra los mensajes del canal con autor y fecha. Abre una tarjeta para consultar el mensaje original, también cuando pertenece a un hilo.",
                    "Fijar y desfijar requiere participación y permiso para administrar el canal. Hay un máximo de 50 fijados por canal; los canales archivados conservan sus listas como solo lectura.",
                    "Las opciones del mensaje reúnen reacciones rápidas, hilos, copia de texto y las acciones existentes. Guardar sigue siendo personal; fijar comparte el acceso rápido con quienes ya pueden leer ese canal."
                ]
            },
            {
                "title": "Slack organizado por servidores y canales de texto",
                "items": [
                    "La barra de iconos representa departamentos y servidores privados. Cada uno muestra únicamente sus propios canales de texto en la columna contigua; en escritorio la lista permanece visible.",
                    "Pasa el cursor por un icono para ver su nombre. La lupa amplía la barra para buscar por nombre de departamento o de servidor privado; también puedes recorrerla con el teclado. Los departamentos muestran únicamente su nombre, sin etiquetas adicionales.",
                    "Crear canal desde la lista lo añade al servidor seleccionado. Los canales anteriores sin departamento se conservan en Independientes, con sus permisos originales.",
                    "El clic derecho sobre un servidor permite cambiar su imagen cuando tienes autorización. Los jefes definidos en el organigrama pueden hacerlo en su propia área; Dirección puede hacerlo en los servidores a los que tiene acceso. El nombre se conserva y los privados siguen requiriendo invitación.",
                    "Slack aprovecha el área del módulo con cabecera, mensajes y escritura más compactos. Las acciones de cada mensaje se reúnen en una flecha; los hilos y las reacciones añadidas siguen disponibles.",
                    "Páginas, ventanas de archivos, invitaciones y menús mantienen el estilo de BOLD en ambos temas. En teléfonos, el botón de volver abre los canales y las opciones del canal incluyen Archivos y enlaces.",
                    "La programación de recordatorios usa el calendario de BOLD y un campo separado para la hora local. Seleccionar una fecha no guarda ni activa una regla.",
                    "Usa el botón + de la barra para crear un servidor privado. Su creador administra los canales y las invitaciones; las personas invitadas pueden tener lectura o participación.",
                    "Todos los canales privados del servidor heredan la misma lista de personas. Retirar una invitación quita el acceso a sus canales sin borrar mensajes ni archivos.",
                    "Las invitaciones requieren una cuenta activa y Chat habilitado para la asignación actual. No sustituyen las restricciones configuradas en Permisos.",
                    "Cada servidor admite hasta 200 personas, incluido el creador. Una persona puede crear hasta 50 servidores privados."
                ]
            },
            {
                "title": "Historial y recursos de Chat más fáciles de consultar",
                "items": [
                    "Buscar empleado admite nombre o correo. Los perfiles sin Chat habilitado aparecen con ese estado y no permiten iniciar una conversación; encontrarlos no cambia sus permisos.",
                    "Las acciones de cada mensaje de Chat se reúnen en una flecha: reaccionar, guardar, marcar como no leído, reenviar, consultar tareas y editar cuando esté permitido. Las burbujas ocupan menos espacio y las reacciones añadidas siguen visibles.",
                    "Emojis tiene un acceso propio junto al micrófono. El panel incluye categorías, búsqueda y recientes de la sesión; se cierra con Escape o al pulsar fuera y conserva el fondo del chat sin oscurecerlo.",
                    "En Chat, escribe @ para elegir a una persona con acceso a la conversación. La lista se filtra mientras escribes; usa las flechas y Enter o pulsa el nombre para insertar la mención sin enviar el mensaje.",
                    "Cambia entre Historial, Guardados y Sin leer desde la misma ventana. Los filtros de autor, fechas, tipo y ámbito quedan disponibles en Filtros.",
                    "Limpiar filtros conserva la colección seleccionada y cancela las consultas pendientes. Escribir no inicia búsquedas automáticas.",
                    "Los resultados separan la apertura del mensaje de las acciones personales de guardar o marcar como no leído.",
                    "Archivos y enlaces reúne la búsqueda principal y sus filtros en una ventana más compacta. Reenvíos, tareas vinculadas, acuerdos y reacciones adoptan controles más pequeños en Chat.",
                    "Al abrir Archivos y enlaces desde un contacto, consulta lo compartido en ese chat agrupado por meses. Cargar anteriores añade recursos antiguos al historial; Limpiar filtros restaura la consulta del chat.",
                    "Al preparar una página de acuerdos, busca el canal de destino por nombre con Enter o Buscar canales. La búsqueda muestra carga, resultados y errores; solo ofrece canales donde puedes crear páginas.",
                    "Los filtros de fechas del historial y de archivos usan el calendario de BOLD, con selección de rangos, semanas y limpieza. Las tareas creadas desde un mensaje también usan el selector de fechas de BOLD.",
                    "Consultar Sin leer no confirma lecturas ni retira marcas personales. Guardar una referencia no concede acceso al contenido.",
                    "Los archivos siguen cargándose al abrirlos o descargarlos. Los permisos y las confirmaciones para crear tareas, acuerdos o reenviar mensajes se mantienen."
                ]
            },
            {
                "title": "Chat con más espacio y controles más claros",
                "items": [
                    "Chat aprovecha el espacio del módulo en escritorio y teléfono, con colores adaptados al modo claro y oscuro.",
                    "Historial, guardados y mensajes sin leer se reúnen junto al buscador. El clip de la barra de escritura agrupa emojis, menciones, documentos, imágenes y transferencia desde el teléfono.",
                    "El selector incluye 76 emojis organizados por categorías y búsqueda en español. Elegir uno lo añade al borrador sin enviar el mensaje.",
                    "La preferencia de Enter se puede cambiar en una ventana dentro de Chat. Las menciones y la transferencia desde el teléfono presentan controles más compactos y conservan sus restricciones de acceso.",
                    "El indicador animado de escritura aparece junto al nombre cuando llega la señal de la otra persona. Las notas de voz distinguen grabación y reproducción, con tiempo transcurrido, duración y velocidad.",
                    "Detener una grabación permite escucharla antes de enviarla. Los adjuntos siguen pendientes hasta pulsar Enviar y las imágenes conservan su visor.",
                    "Las animaciones respetan la preferencia de movimiento reducido. Esta actualización visual no amplía el acceso a Chat ni modifica sus permisos."
                ]
            },
            {
                "title": "Docs y Sugerencias con una presentación más clara",
                "items": [
                    "Documentos, hojas de cálculo y presentaciones muestran su propósito y su acción de creación. Subir archivo se reúne en una sola acción junto a la cuenta conectada.",
                    "El diálogo de creación conserva la elección de carpeta en Drive y añade un cierre visible. Las pestañas y el aviso de desarrollo utilizan la presentación de BOLD.",
                    "Los archivos continúan usando su conexión y sus permisos de Google. El módulo conserva su aviso de desarrollo y la opción de abrir el archivo en Google.",
                    "Nuevo reporte, Mis reportes y Bandeja IT utilizan una barra compacta. Los reportes y su detalle muestran la información con menos separación y mayor contraste en ambos temas.",
                    "Filtros abre una ventana anclada que se mantiene dentro de la pantalla y se cierra con Escape. El seguimiento IT y las acciones del autor conservan sus permisos actuales.",
                    "Marcas deja de aparecer como apartado de la aplicación. Este cambio de navegación no elimina los registros guardados."
                ]
            },
            {
                "title": "Un calendario más claro y compacto",
                "items": [
                    "Calendario reúne la navegación, la búsqueda, las vistas y Crear en una barra compacta. La vista activa utiliza el rojo de BOLD.",
                    "El botón del mini calendario permite mostrarlo u ocultarlo; en teléfono empieza oculto. Las cuadrículas amplias se desplazan dentro del calendario sin ensanchar la página.",
                    "Los formularios y detalles utilizan superficies y controles coherentes con los modos claro y oscuro. Crear permite elegir evento o tarea y cerrar el menú con Escape.",
                    "La pestaña BOLD mantiene su conexión con Google; los calendarios internos permanecen dentro de la aplicación. Se conservan los permisos vigentes y la protección del Calendario producción.",
                    "Compartir agenda mantiene su función de publicar horarios en Equipo. Administrar acceso a un calendario interno continúa siendo una acción independiente."
                ]
            },
            {
                "title": "Una bandeja para leer y responder",
                "items": [
                    "Bandeja de entrada muestra nombre y foto o iniciales del remitente, el mensaje y su contexto. Sin leer y Menciones ayudan a priorizar; un comentario sin mención ya no aparece como si te hubieran mencionado.",
                    "Busca por persona, tarea o contenido y filtra por estado, tipo o proyecto. Puedes seleccionar los avisos visibles y marcarlos como leídos, guardarlos o archivarlos en grupo.",
                    "Guardadas y Archivadas conservan su organización en este navegador y con tu cuenta activa. Restaurar devuelve un aviso a la actividad; archivar no elimina la tarea.",
                    "Los avisos vinculados a una tarea permiten consultar su conversación y responder con texto y menciones desde la bandeja. Los borradores se conservan al cambiar entre avisos mientras mantienes abierta la bandeja.",
                    "En la campana, Responder abre esa conversación en la bandeja; Abrir bandeja permite ver toda la actividad disponible. Los demás avisos mantienen el acceso a su módulo de origen.",
                    "Los permisos actuales siguen aplicándose al historial y al envío. Un aviso sin una referencia válida no abre otra tarea por coincidencia de nombres."
                ]
            },
            {
                "title": "Un mismo selector de colores en BOLD",
                "items": [
                    "Los selectores de carpetas, proyectos, calendarios, pipelines y editores comparten presentación en claro y oscuro, adaptada a pantallas pequeñas.",
                    "Ajusta tono, saturación y brillo, escribe un código HEX o elige un color rápido. La vista previa y los valores indican el color elegido; Listo cierra el panel.",
                    "Los colores personalizados de canales, las opciones de listas en Sheets y los trazos del editor de imágenes usan este mismo selector. El cuentagotas aparece si tu navegador lo admite.",
                    "Cada módulo conserva su forma de guardar: los formularios mantienen el color en el borrador hasta guardar y los cambios directos conservan su aplicación inmediata o al cerrar el selector."
                ]
            },
            {
                "title": "Proyectos y Mis tareas comparten presentación",
                "items": [
                    "Proyectos incorpora un buscador propio y tarjetas compactas con fechas, estado, prioridad y progreso. El menú de cada tarjeta reúne Editar, Compartir, Organizar en Workspace y Eliminar.",
                    "Dentro del proyecto, lista, tablero y estados usan los estilos de Mis tareas: filas compactas, tarjetas, controles y desplegables consistentes.",
                    "Crear y editar proyectos, consultar su información y compartir usan superficies compactas en claro y oscuro, con campos y controles adaptados a pantallas pequeñas.",
                    "Los cambios son de presentación y navegación. Se conservan los datos, permisos y confirmaciones de las operaciones del proyecto."
                ]
            },
            {
                "title": "Subtareas con detalles desde su creación",
                "items": [
                    "En Subtareas, cada fila incluye Detalles a la derecha del nombre. Ábrelo para elegir responsable, inicio y fecha límite, prioridad y descripción de esa subtarea.",
                    "Puedes cerrar y volver a abrir los detalles sin perder lo escrito. Los datos se conservan en el borrador y las subtareas se guardan al crear la tarea principal.",
                    "Los campos mantienen la presentación de BOLD en claro y oscuro y se apilan en pantallas pequeñas."
                ]
            },
            {
                "title": "Workspace: organizar y compartir con más claridad",
                "items": [
                    "Workspace separa Carpetas y Todas las tareas. Las carpetas tienen buscador y secciones plegables para subcarpetas, proyectos y tareas, con sus cantidades visibles.",
                    "Agregar contenido separa Proyectos, Tareas y Drive para elegir sin perder la selección. Drive se consulta cuando abres su pestaña.",
                    "Puedes mover carpetas propias con sus subcarpetas y asociaciones, usando un destino buscable. Se bloquean destinos dentro de la propia carpeta y nombres duplicados en el destino.",
                    "En Todas las tareas, selecciona varias y usa Agregar a carpeta. Desde el detalle de una tarea o las opciones de un proyecto, Organizar en Workspace permite buscar carpetas y asociar el elemento a varias.",
                    "Las tareas pueden seleccionarse individualmente. Editar datos y Más acciones agrupan los cambios masivos para mantener libre el espacio de trabajo.",
                    "Compartir muestra personas de BOLD disponibles, con búsqueda por nombre o correo y una explicación del acceso. Las personas añadidas pueden organizar el contexto compartido; los permisos de proyectos, tareas y Drive se mantienen.",
                    "Los filtros y formularios usan el estilo BOLD en claro y oscuro, con controles adaptados a pantallas pequeñas."
                ]
            },
            {
                "title": "Equipo aprovecha mejor tu pantalla",
                "items": [
                    "En Tareas → Equipo, el directorio y el espacio de trabajo ocupan el ancho disponible, con menos marcos y separaciones. El buscador permanece visible al recorrer los departamentos.",
                    "Las tarjetas adoptan la presentación de BOLD y las columnas tienen desplazamiento independiente. En teléfono, el directorio aparece arriba y el tablero conserva su desplazamiento lateral.",
                    "Las pestañas Tareas y Reuniones son más compactas. El contenido continúa siendo de solo lectura y cada persona conserva el control de lo que comparte.",
                    "En Reuniones puedes consultar un día o un rango con el mismo selector de fechas de Tareas, incluidos los accesos de una y dos semanas. El máximo por consulta es de 31 días y cada reunión indica su fecha."
                ]
            },
            {
                "title": "Tareas más claras, de principio a fin",
                "items": [
                    "Los datos principales se agrupan en filas compactas. La descripción siempre está visible; repetición y subtareas se abren cuando las necesitas. Las acciones para guardar permanecen al pie del panel.",
                    "Al crear una tarea puedes elegir inicio y fecha límite con el mismo selector de rangos de la edición. Sus accesos rápidos, limpieza de fechas y navegación con teclado se conservan.",
                    "Los colaboradores aparecen en fichas pequeñas, sin desplegar un bloque grande. Agregar abre un buscador por nombre o correo; puedes seleccionar varias personas y quitar una desde su ficha. El responsable sigue siendo una relación independiente.",
                    "El detalle separa la información, las subtareas y los comentarios en pestañas. Cambiar de pestaña conserva el comentario que estás escribiendo, sin enviarlo.",
                    "Las subtareas muestran cuántas están completas y una barra de progreso. Pulsa Detalles para abrir una subtarea; su cabecera permite volver a la tarea principal cuando tienes acceso a ella.",
                    "Crear y abrir añade una subtarea y abre sus propios detalles. Los formularios y selectores se adaptan al teléfono y a los temas claro y oscuro.",
                    "En Estados, el nombre del pipeline, Mostrar y Configurar se agrupan a la izquierda. Crear y configurar un pipeline comparten un formulario más compacto, con etapas identificadas por color, avance y cantidad de tareas.",
                    "En teléfono, las etapas se organizan en bloques y las acciones permanecen al pie. Se conservan el orden, los colores y el traslado obligatorio de tareas al quitar una etapa con contenido."
                ]
            },
            {
                "title": "Navegación más fluida en cada pantalla",
                "items": [
                    "Las vistas principales aprovechan el ancho disponible con márgenes más estrechos. En Tareas, la barra queda más cerca de la cabecera y el tablero dispone de más altura.",
                    "El modo claro diferencia el fondo, las secciones y las tarjetas con tonos neutros, bordes más visibles y sombras suaves. Los textos secundarios tienen mayor contraste; el modo oscuro conserva su paleta.",
                    "La campana muestra tarjetas compactas con el nombre y avatar del autor cuando están disponibles. Las menciones se distinguen con @ y puedes filtrar Todas, Sin leer o Menciones.",
                    "Abre el aviso para ir a su contexto, cambia su lectura o quítalo individualmente. Limpiar todo pide confirmar y retira solo tus avisos visibles; conserva las tareas y comentarios de origen.",
                    "El buscador superior y los accesos ocupan menos altura para dejar más espacio al contenido. Los iconos de ayuda, novedades, tema, notificaciones y equipo se muestran sin recuadros, con respuestas suaves al pasar el cursor o pulsarlos.",
                    "La búsqueda destaca el foco y conserva sus sugerencias y navegación con teclado. Los avisos de no leído siguen visibles; los controles mantienen áreas de toque amplias en teléfono y se adaptan a los temas claro y oscuro.",
                    "El botón de Novedades abre un panel con los tres parches más recientes. Pulsa una tarjeta para leer la nota completa o Ver todo, a la derecha, para consultar el historial.",
                    "Al iniciar sesión, los bloques isométricos en rojo BOLD completan su ensamblaje antes de mostrar tu espacio. Recargar una sesión abierta no repite la presentación. El dibujo conserva su nitidez, se adapta al tema y omite la espera si prefieres movimiento reducido.",
                    "Al entrar en un módulo o cambiar entre Lista, Columnas, Cronograma y Estados, el contenido aparece por etapas. En Inicio, los widgets siguen la misma secuencia; actualizar sus datos no repite la presentación.",
                    "En Cronograma, las barras se despliegan de izquierda a derecha y la línea del día actual crece de arriba abajo. La entrada se repite al cambiar de período o vista y respeta la preferencia de movimiento reducido, sin esperas añadidas para usar los controles.",
                    "Los módulos y las ventanas incorporan entradas suaves con pequeños desplazamientos. Los paneles laterales mantienen su dirección de apertura y los selectores conservan su posición.",
                    "Al completar o reabrir una tarea, su cambio de posición y el ajuste de las tareas vecinas se animan suavemente. El check responde de inmediato y el guardado continúa en segundo plano.",
                    "Las secciones de la lista se expanden y contraen suavemente, también en teléfono. Puedes invertir el movimiento sin esperar; su contenido queda fuera del teclado al contraerlas.",
                    "Al arrastrar una tarea en lista o tablero, la sección de destino se amplía ligeramente. Al soltarla, las tareas visibles se acomodan con un desplazamiento suave; cancelar el arrastre retira el resaltado.",
                    "Los destinos de arrastre muestran líneas rojas en movimiento mientras colocas el elemento. El mismo aviso aparece al ordenar secciones y widgets, mover archivos en Drive y reorganizar bloques o filas de Sheets; con movimiento reducido, las líneas permanecen estáticas.",
                    "Las transiciones funcionan en los temas claro y oscuro, se adaptan a teléfonos y respetan la preferencia de movimiento reducido del dispositivo.",
                    "Personalizar incluye Subtareas, activado de forma predeterminada. La lista muestra el mismo icono y contador de completadas y total del tablero; pulsa el contador para abrir la tarea y revisar sus subtareas. Puedes ocultarlo desde Campos visibles, también en la lista de teléfono.",
                    "La barra de Tareas, Cronograma y Estados conserva controles compactos en teléfonos y tablets, sin los grandes espacios vacíos de la distribución anterior.",
                    "La lista utiliza filas compactas en teléfono, con las acciones al costado y el progreso bajo el título, y dos columnas de tarjetas en tablet. El título de cada sección y sus botones permanecen juntos, sin dejar huecos entre tareas.",
                    "Estados utiliza las mismas tarjetas del tablero: fecha y prioridad arriba, responsable y proyecto bajo el título, y progreso con avatar al pie. El progreso corresponde a la etapa del pipeline abierto; se conservan el arrastre y los atajos para cambiar de etapa.",
                    "La cabecera compacta alinea el logotipo y sus botones, sin repetir los accesos de ayuda, novedades y personas junto al buscador."
                ]
            },
            {
                "title": "Una nueva presentación para BOLD",
                "items": [
                    "El acceso incorpora aros y puntos animados que mantienen su nitidez al ampliar y en pantallas de alta resolución, sin descargar un vídeo de fondo. Incluye versiones clara y oscura, adaptación a teléfono y movimiento reducido.",
                    "Pliega o amplía la barra lateral desde su control inferior, con los iconos siempre alineados y transiciones suaves. Conserva tu preferencia y respeta el movimiento reducido. En teléfonos, la navegación conserva su menú y los widgets de Inicio se ordenan en una columna.",
                    "Mis tareas reúne una lista compacta y tarjetas por secciones, con su recuento y un botón + para crear tareas directamente en cada sección. En teléfonos, los controles se adaptan a una barra de iconos.",
                    "Las tarjetas muestran el progreso real de su etapa y los responsables. Las subtareas conservan su recuento independiente; no se muestran contadores vacíos. Los checks, desplegables y campos configurables comparten la nueva estética; la vista activa se destaca en rojo y las transiciones respetan el movimiento reducido.",
                    "La lista alinea responsables, etiquetas, fechas y los comentarios y adjuntos disponibles en columnas compactas. El menú de tres puntos reúne las acciones de tareas y secciones.",
                    "Cronograma organiza las tareas por responsable sobre una cuadrícula de fechas, con avatares, barras redondeadas de distintos colores según su duración real y filas separadas cuando coinciden. Navega por semana o dos semanas, o elige Mes para ver una cuadrícula mensual con barras de varios días, filtro de estado y acceso a las tareas que no caben en un día. Vuelve a Hoy desde sus controles. Las tareas sin fecha permanecen accesibles. Se retiró el bloque de comentarios del cronograma; cada tarea conserva sus detalles y comentarios.",
                    "Los selectores de fechas incorporan inicio y fin, rangos resaltados, duración entre fechas y accesos para fin de semana, tres días, una o dos semanas en proyectos, eventos y edición de tareas. Las fechas únicas conservan su selección de un día. Puedes limpiar cuando el campo lo permite; los horarios se mantienen y las animaciones respetan el movimiento reducido.",
                    "Las cuentas nuevas pueden elegir tema y conectar Google al entrar por primera vez. Las cuentas existentes conservan su acceso habitual.",
                    "Chat presenta una barra de escritura compacta y un indicador temporal cuando la otra persona escribe. Se mantienen los permisos de acceso de cada módulo."
                ]
            },
            {
                "title": "Creación rápida de tareas",
                "items": [
                    "Pulsa el campo Nombre de tarea dentro de una sección para escribir sin cerrar el formulario."
                ]
            }
        ]
    },
    ...multitaskingReleaseNotes,
    {
        id: "2026-10-19-notification-push-recovery", date: "2026-10-19", category: "Mejoras", icon: "bell",
        title: "Notificaciones en directo con menos consultas de fondo",
        summary: "Los avisos siguen llegando en tiempo real, con una recuperación más espaciada cuando la conexión necesita comprobarse.",
        sections: [{title: "Sincronización y recuperación", items: [
            "Las notificaciones nuevas siguen actualizándose mediante la conexión en vivo de BOLD, sin consultar la lista cada dos segundos.",
            "Si se pierde la conexión, la aplicación comprueba las novedades con un respaldo limitado. Al volver a la ventana recupera los avisos pendientes.",
            "Las pestañas ocultas evitan consultas periódicas. Los avisos de escritorio habilitados conservan su funcionamiento cuando llega un evento nuevo.",
            "Ante errores temporales o límites del servidor, los reintentos se espacian para no multiplicar las solicitudes.",
        ]}],
    },
    {
        id: "2026-10-19-instant-task-completion", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Completar tareas al instante",
        summary: "La marca de completado cambia inmediatamente y se guarda en segundo plano.",
        sections: [{title: "Tareas", items: [
            "Completar y reabrir muestran el cambio sin esperar la consulta del pipeline. La sincronización actualiza únicamente la tarea afectada.",
            "Si el guardado falla, se recupera el estado anterior y se muestra el error. Durante el envío se evitan cambios duplicados de la misma marca.",
            "Cambiar colaboradores desde la lista también muestra el cambio y guarda en segundo plano, igual que los demás cambios rápidos de la tarea.",
            "Los proyectos con varios pipelines conservan su regla de finalización; la respuesta del servidor confirma el estado definitivo.",
        ]}],
    },
    {
        id: "2026-10-19-cross-department-responsibles", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Responsables de otros departamentos",
        summary: "Puedes asignar tareas a personas de otros departamentos y buscarlas por nombre o correo.",
        sections: [{title: "Responsables", items: [
            "Los selectores de responsables incluyen personas de todos los departamentos, con búsqueda por nombre y correo interno.",
            "Cambiar el responsable conserva el equipo de la tarea. La persona asignada puede consultar y completar esa tarea sin obtener acceso a otros proyectos privados.",
            "Las actualizaciones avisan también al equipo del responsable. Se conservan los permisos de asignación y las denegaciones explícitas.",
        ]}],
    },
    {
        id: "2026-10-19-task-loading-completion", date: "2026-10-19", category: "Correcciones", icon: "update",
        title: "Carga de tareas y confirmación al completar",
        summary: "Las tareas compartidas cargan con menos consultas y la marca de completado refleja la respuesta del servidor.",
        sections: [{title: "Tareas", items: [
            "La carga consulta la participación en las tareas por lote, conservando las reglas de acceso y las denegaciones.",
            "Completar o reabrir desde un pipeline actualiza la marca al confirmarse el guardado, sin esperar la recarga completa del tablero.",
            "Después de cambiar una etapa se actualiza la tarea afectada. Los proyectos con varios pipelines conservan sus reglas de finalización.",
            "La sincronización incremental está activa por defecto. El historial y los adjuntos se consultan al abrirlos; volver repetidamente a la ventana no provoca una recarga completa cada vez.",
        ]}],
    },
    {
        id: "2026-10-19-permissions-dark-contrast", date: "2026-10-19", category: "Correcciones", icon: "update",
        title: "Contraste en Permisos y políticas",
        summary: "El modo oscuro mantiene legibles las acciones y descripciones de las políticas.",
        sections: [{title: "Modo oscuro", items: [
            "Limpiar y Configurar selección tienen fondos y textos contrastados. La acción principal conserva su énfasis rojo.",
            "Las descripciones, contadores, códigos y botones de preselección utilizan colores legibles. Las casillas distinguen selección y disponibilidad sobre fondos oscuros.",
        ]}],
    },
    {
        id: "2026-10-19-task-filters-project-guests-production-hours", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Filtros guardados, proyectos entre equipos y horarios de producción",
        summary: "Mis tareas conserva sus filtros y los proyectos permiten añadir personas de otros departamentos.",
        sections: [{title: "Tareas y colaboración", items: [
            "Los filtros se conservan al recargar, separados por cargo y tablero. Limpiar filtros también actualiza esa preferencia.",
            "Las personas añadidas a un proyecto pueden consultarlo y leer sus tareas aunque pertenezcan a otro departamento. Esto no concede administración ni acceso a otros proyectos.",
            "Las personas con acceso a una tarea compartida pueden comentar si su cargo lo permite. Las denegaciones explícitas y los requisitos de seguridad siguen aplicándose.",
            "Comentarios admite alcance global entre departamentos. Solo puedes comentar en tareas que ya puedes consultar; este permiso no abre tareas privadas.",
        ]}, {title: "Agenda de producción", items: [
            "La configuración del calendario es más compacta. El buscador de acceso muestra nombres y correos internos de BOLD, permite buscar sin tildes y evita duplicar personas por sus cargos.",
            "La vista mensual muestra únicamente los días del mes actual. Las casillas de otros meses quedan vacías, también en el calendario pequeño.",
            "Compartir agenda permite publicar títulos y horarios de un calendario interno en tu perfil de Equipo. Empieza apagado y solo lo pueden activar sus administradores. Añadir personas y administrar permisos tiene un botón independiente.",
            "Los horarios del Excel se aplican a las tarjetas de producción. Los rangos sin AM/PM se interpretan como jornada diurna y una hora de inicio sin fin recibe una duración provisional de una hora.",
            "Las actividades separadas conservan sus intervalos. Los eventos ya programados mantienen sus horas y los casos contradictorios quedan señalados para revisión.",
        ]}],
    },
    {
        id: "2026-10-19-private-production-calendars", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Calendarios privados y agenda de producción",
        summary: "Calendario permite alternar entre la agenda conectada a Google, identificada como BOLD, y agendas propias desde una barra de pestañas.",
        sections: [{title: "Calendarios de BOLD", items: [
            "Crea calendarios privados y comparte acceso de lectura, edición o administración con personas de BOLD. Compartir agenda permanece a la derecha mientras desplazas las pestañas.",
            "Calendario producción conserva las agendas importadas de José y Axel. Su acceso se limita a las personas añadidas y no se puede eliminar.",
            "Los calendarios propios utilizan las vistas de día, semana, mes y agenda. Al abrirlos muestran el período actual.",
            "El formulario compacto permite crear eventos o tareas con hora de inicio y fin. Más opciones muestra los campos adicionales sin desbordar la ventana.",
            "Las personas de un evento se eligen desde un desplegable con buscador por nombre o correo y selección múltiple. Solo aparecen quienes ya tienen acceso al calendario.",
            "Las tarjetas permiten elegir colores con el mezclador habitual. El detalle de las tareas distingue Pendiente y Completada, con botones para completar o volver a pendiente.",
            "Las tareas internas se pueden completar y reabrir. En la agenda conectada a Google, las tareas con horario se reflejan como bloques de Google Calendar; las tareas nativas de Google Tasks conservan únicamente su fecha.",
            "Los eventos de BOLD no se sincronizan con Google Calendar. Puedes añadir un enlace de Meet o crear una sala tras autorizar Google Meet y habilitar su API.",
            "Los horarios y las anotaciones del Excel permanecen en la descripción original. Las fechas inconsistentes quedan señaladas para revisión.",
        ]}],
    },
    {
        id: "2026-10-19-collapsed-sections-suggestion-filters", date: "2026-10-19", category: "Correcciones", icon: "update",
        title: "Secciones que recuerdan su estado y filtros sin recortes",
        summary: "Las secciones cerradas permanecen cerradas al recargar y los filtros de Sugerencias aprovechan mejor el espacio.",
        sections: [{title: "Navegación y filtros", items: [
            "Mis tareas y cada proyecto conservan por separado sus secciones abiertas o cerradas en este navegador y cargo activo.",
            "Los menús de estado mantienen un ancho legible y se ajustan al espacio disponible de la ventana.",
            "Los campos del panel de filtros de Sugerencias permanecen dentro de sus columnas y se adaptan a pantallas pequeñas.",
        ]}],
    },
    {
        id: "2026-10-19-sheets-drive-postgres-fix", date: "2026-10-19", category: "Correcciones", icon: "update",
        title: "Corrección al abrir Sheets y sincronizar con Drive",
        summary: "Se corrige el error del servidor al consultar o actualizar la conexión de un archivo con Drive.",
        sections: [{title: "Archivos de Sheets", items: [
            "La comprobación de Drive y el guardado en segundo plano utilizan consultas compatibles con PostgreSQL.",
            "La corrección conserva el contenido de los archivos y sus destinos de Drive.",
        ]}],
    },
    {
        id: "2026-10-19-people-search-drive-mentions", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Encuentra personas y carpetas con más facilidad",
        summary: "Equipo incorpora búsqueda de personas y los comentarios permiten elegir a quién mencionar.",
        sections: [{title: "Búsqueda y navegación", items: [
            "Busca personas por nombre en Equipo; los departamentos con coincidencias se despliegan al buscar.",
            "Escribe @ o usa Mencionar persona en comentarios para buscar por nombre o correo. Las menciones solo notifican a quienes tienen acceso a la tarea.",
            "El menú de Tareas recuerda si lo dejaste abierto o cerrado en este navegador, por cargo activo.",
            "Al elegir dónde guardar un archivo, el buscador consulta carpetas de Drive y descarta resultados de búsquedas anteriores.",
        ]}],
    },
    {
        id: "2026-10-19-pipeline-postgres-fix", date: "2026-10-19", category: "Correcciones", icon: "update",
        title: "Corrección al mover tareas entre etapas",
        summary: "Se corrige el error del servidor al cambiar etapas o configurar el pipeline personal.",
        sections: [{title: "Estados", items: [
            "Mover tareas y guardar cambios del pipeline personal ya no falla por una consulta incompatible con la base de datos del servidor.",
            "La corrección conserva las tareas, sus proyectos y sus permisos.",
        ]}],
    },
    {
        id: "2026-10-19-sheets-it-pilot", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Prueba de Sheets con Equipo de IT",
        summary: "Sheets incorpora un acceso limitado por equipo para su prueba inicial.",
        sections: [{title: "Acceso durante el piloto", items: [
            "Cuando el piloto está activo, Sheets solo está disponible desde un cargo del equipo autorizado y con los permisos correspondientes.",
            "Compartir un archivo no permite acceder a Sheets desde otro equipo durante el piloto.",
            "Equipo, Estados y los demás módulos conservan sus permisos habituales.",
        ]}],
    },
    {
        id: "2026-10-19-sheets-template-management", date: "2026-10-19", category: "Mejoras", icon: "update",
        title: "Administra tus plantillas de Sheets",
        summary: "Crea, edita y elimina plantillas directamente desde Plantillas.",
        sections: [{title: "Plantillas reutilizables", items: [
            "Nueva plantilla permite empezar en blanco o partir de una plantilla existente y guardar el diseño en BOLD.",
            "Usar plantilla crea un archivo independiente. Editar una plantilla no modifica los archivos creados anteriormente.",
            "Puedes personalizar o eliminar tu Agenda de triunfos de Plantillas sin cambiar la de otras personas. Las plantillas eliminadas se pueden recuperar en Papelera.",
            "Crear, editar y eliminar respetan los permisos de Sheets y el acceso a cada archivo.",
        ]}],
    },
    {
        id: "2026-10-19-sheets-team-pipelines", date: "2026-10-19", category: "Mejoras y correcciones", icon: "update",
        title: "Sheets, etapas de trabajo y tareas compartidas con Equipo",
        summary: "Organiza tus tareas por etapas, elige qué compartir con la empresa y conserva más información al trabajar con Excel.",
        sections: [
            {title: "Sheets y archivos de Excel", items: [
                "El módulo aparece como Sheets y su acceso depende de los permisos asignados en Administración.",
                "Se corrigió la lectura de notas y enlaces al importar Excel, la conservación de imágenes y filas agrupadas, y las tablas dinámicas en hojas con apóstrofos en el nombre.",
            ]},
            {title: "Estados y pipelines", items: [
                "La pestaña Estados permite consultar el pipeline personal o los pipelines de un proyecto, y mover tareas entre sus etapas.",
                "La organización personal es independiente de los proyectos. Una tarea vinculada a varios proyectos se completa cuando todos sus flujos de proyecto llegan a Completada.",
                "Los porcentajes de las etapas son informativos. Crear o configurar pipelines de proyecto requiere los permisos correspondientes.",
            ]},
            {title: "Compartir trabajo con Equipo", items: [
                "Equipo se encuentra debajo de Mis tareas en la barra lateral y muestra el trabajo compartido de cada persona, agrupado por etapas.",
                "Los ojos del pipeline personal permiten compartir tareas individuales o las tareas mostradas de una etapa. Compartir una tarea no concede permisos para editarla ni acceso general a su proyecto.",
                "Las tareas están ocultas inicialmente. Las reuniones se consultan solo si la persona comparte su agenda; una agenda oculta no indica que esté libre.",
            ]},
        ],
    },
    {
        id: "2026-10-14-sections-comments-patch", date: "2026-10-14", category: "Parche y mejoras", icon: "update",
        title: "Tus secciones, comentarios más ágiles y tableros sin desbordamientos",
        summary: "Organiza las tareas sin una sección obligatoria, comparte enlaces e imágenes con menos pasos y consulta tarjetas que respetan el tamaño del tablero.",
        sections: [
            {title: "Secciones bajo tu control", items: [
                "Sin sección sigue siendo el grupo inicial. Al renombrarlo conserva sus tareas y ya no aparece otro grupo Sin sección automáticamente.",
                "Puedes quitar Sin sección si existe otra sección; sus tareas se trasladan sin eliminarse. La última sección disponible permanece protegida.",
                "Nueva tarea recuerda la última sección utilizada al crear correctamente una tarea, por cargo activo y proyecto o tablero personal, en ese navegador. Si ya no existe, elige la primera sección visible; un borrador conserva su selección válida.",
            ]},
            {title: "Enlaces e imágenes en comentarios", items: [
                "Solo el autor puede editar o eliminar sus comentarios, aunque otra persona sea responsable, colaboradora o propietaria. Tener acceso para leer y comentar no permite cambiar mensajes ajenos; la regla también se aplica en el cronograma.",
                "El editor compartido reconoce direcciones HTTP, HTTPS y www. al escribirlas o pegarlas, sin necesitar el botón Enlace.",
                "El botón Enlace permite añadir un alias opcional para mostrar un nombre corto en lugar de una dirección larga.",
                "Pega una captura desde el portapapeles o arrastra un archivo PNG, JPEG, GIF o WebP al editor. Utiliza la misma previsualización y carga del botón de imágenes; no descarga imágenes remotas del HTML pegado.",
                "Los enlaces conservan los controles de seguridad del editor y los permisos existentes de la aplicación.",
            ]},
            {title: "Tarjetas que encajan en su sección", items: [
                "Se corrigió el desbordamiento de las tarjetas en el modo Tablero de Mis tareas.",
                "Los textos y enlaces largos se ajustan al ancho disponible, sin empujar las fechas ni ampliar la columna, en modos claro y oscuro.",
            ]},
        ],
    },
    {
        id: "2026-10-13-calendar-header-patch", date: "2026-10-13", category: "Parche y mejoras", icon: "update",
        title: "Un calendario situado en hoy y una barra superior más consistente",
        summary: "El calendario abre en la fecha actual, la línea de hora acompaña al día de hoy y la campana recupera su contorno circular.",
        sections: [
            {title: "La fecha correcta al entrar", items: [
                "Al ingresar al calendario se utiliza la fecha actual, manteniendo el tipo de vista elegido. Ya no se recupera una semana antigua como fecha de entrada.",
                "En la semana actual se muestran hoy y los días restantes, sin ocupar columnas con días ya pasados. Las semanas históricas y futuras continúan disponibles para consulta.",
                "Se restauró la referencia visual de la hora actual, limitada a la columna de hoy en lugar de atravesar toda la semana. No se muestra en semanas donde hoy no está presente.",
            ]},
            {title: "Notificaciones en la barra superior", items: [
                "La campana utiliza el mismo contorno circular que los demás botones, adaptado a los modos claro y oscuro.",
                "Se mantienen el indicador de notificaciones pendientes y las preferencias de cada usuario.",
            ]},
        ],
    },
    {
        id: "2026-10-12-brands-workspaces-update", date: "2026-10-12", category: "Actualización general", icon: "update",
        title: "Marcas, workspaces entre dispositivos y colaboración en tareas",
        summary: "Un lugar para el contexto de cada marca, carpetas personales guardadas en servidor y colaboración explícita en tareas sin conceder permiso para eliminarlas.",
        sections: [
            {title: "El contexto de tus marcas", items: [
                "Marcas permite guardar logo, descripción, contacto del cliente, preferencias de comunicación, pauta y presupuesto, información audiovisual, diseñador, trafficker, notas de relevo y características adicionales.",
                "Asocia proyectos y tareas existentes y abre los que tienes autorizados. Archivar una marca conserva sus proyectos y tareas originales.",
                "El creador o propietario puede compartir una marca con empleados activos de otros departamentos. Los colaboradores pueden editar cuando su cargo lo permite.",
                "Los permisos de Marcas deben habilitarse para los cargos correspondientes. Compartir su contexto no concede automáticamente acceso a los proyectos o tareas asociados.",
            ]},
            {title: "Workspaces persistentes y compartidos", items: [
                "La biblioteca personal de carpetas se guarda en servidor por cuenta y unidad, para recuperarla entre dispositivos.",
                "Importar carpetas de este dispositivo solicita confirmación antes de incorporar carpetas que estaban guardadas solo localmente, conservando su respaldo local.",
                "Las carpetas compartidas pueden incluir empleados de otros departamentos. Los colaboradores pueden modificar nombre, descripción y asociaciones; el creador administra los participantes y la eliminación.",
                "Si otra persona modifica una carpeta mientras la editas, BOLD conserva el formulario y avisa del conflicto, en lugar de sobrescribir sus cambios silenciosamente. No es coedición de texto carácter por carácter.",
                "Los permisos originales de tareas, proyectos y Drive siguen aplicándose a los elementos asociados.",
            ]},
            {title: "Trabajar en equipo en una tarea", items: [
                "Los responsables y colaboradores agregados explícitamente a una tarea pueden editarla, marcarla como finalizada, reabrirla y mover sus vínculos existentes entre secciones, respetando denegaciones explícitas y las verificaciones de seguridad.",
                "Ser colaborador de una tarea no concede permiso para eliminarla. La eliminación queda reservada al creador o responsable con autorización, además del acceso protegido del propietario.",
                "Se corrigieron acciones de completado y subtareas. La colaboración de una tarea no depende de tener un cargo llamado Colaborador.",
            ]},
            {title: "Pequeños detalles del uso diario", items: [
                "La animación de entrada saluda con el primer nombre de la persona autenticada; sin identidad conserva el mensaje general.",
                "La campana deja unos diez segundos de reposo entre movimientos y respeta la preferencia de movimiento reducido.",
                "Se corrigieron problemas de guardado en organización, marcas y tareas recurrentes, y se agrupan ráfagas de avisos de presencia sin retrasar las revocaciones de acceso.",
            ]},
        ],
    },
    {
        id: "2026-10-09-pwa-updates-patch", date: "2026-10-09", category: "Parche y mejoras", icon: "update",
        title: "Actualiza la aplicación instalada sin reinstalarla",
        summary: "BOLD detecta nuevas versiones y te permite aplicarlas cuando hayas guardado tu trabajo, tanto en la web como en la PWA.",
        sections: [
            {title: "Una actualización visible y controlada", items: [
                "Cada compilación identifica su versión de recursos. La aplicación comprueba novedades al iniciar y al recuperar foco o conexión, con comprobaciones periódicas moderadas mientras está visible y conectada.",
                "Cuando hay una versión nueva, aparece el aviso Actualizar. Confirma después de guardar tu trabajo: una ventana abierta no se recarga automáticamente sin consentimiento.",
                "Si otra ventana aplica la actualización, las demás reciben un aviso en lugar de perder sus formularios abiertos.",
                "No necesitas desinstalar ni volver a instalar la PWA. Una instalación que todavía ejecuta una versión anterior a este mecanismo puede necesitar cerrarse y abrirse o recargarse una vez para recibirlo.",
                "Sin conexión se utiliza la versión disponible del contenido estático. Este almacenamiento no incluye respuestas de las API ni conexiones WebSocket.",
            ]},
        ],
    },
    {
        id: "2026-10-08-community-patch", date: "2026-10-08", category: "Parche y mejoras", icon: "update",
        title: "Mejoras solicitadas por usuarios: tareas, imágenes y equipo conectado",
        summary: "Cambios del 8 de octubre: sugerencias, miembros conectados, imágenes en Drive, carpetas compartidas de Workspace y correcciones para trabajar con menos interrupciones.",
        sections: [
            {title: "Sugerencias y reportes de usuarios", items: [
                "Envía problemas, ideas y mejoras visuales con título, descripción, módulo, prioridad y datos del navegador o dispositivo.",
                "Consulta tus reportes y su estado. El equipo autorizado puede revisar, priorizar y registrar el seguimiento interno.",
                "Las imágenes se agregan directamente en la descripción. Se retiró el apartado separado de Capturas; las capturas anteriores siguen disponibles dentro de la descripción.",
                "Se corrigió el visor de imágenes para que aparezca delante del detalle del reporte.",
            ]},
            {title: "Miembros conectados y personas del proyecto", items: [
                "El botón de miembros de la barra superior abre un panel lateral animado con las personas conectadas, agrupadas por departamento y con su cantidad.",
                "Consulta la foto de perfil, el nombre y el estado de cada persona. Busca por persona o estado desde el panel.",
                "El panel de miembros reemplaza el widget de equipo conectado. Se ajustaron su ancho, distribución y animaciones de apertura y cierre.",
                "Al pulsar los avatares de un proyecto se abre una ventana pequeña animada con sus miembros. Busca por nombre o correo y agrega personas desde los resultados.",
                "La lista de personas del proyecto permite quitar miembros y desplazarse cuando hay varias personas. Se ajustó el tamaño del botón de eliminar.",
            ]},
            {title: "Carpetas y accesos de Workspace", items: [
                "Agrega carpetas de Drive desde la misma ventana donde seleccionas proyectos y tareas. El selector permite buscar, navegar y crear carpetas.",
                "Los accesos a carpetas de Drive se abren dentro del módulo Drive de BOLD. Quitar un acceso del Workspace conserva la carpeta original.",
                "Comparte las carpetas que creaste con personas de tu departamento. Busca por nombre o correo para agregarlas y usa el botón de eliminar para quitar su acceso.",
                "Las personas seleccionadas ven la carpeta compartida y sus subcarpetas en modo consulta. El creador controla su organización y los cambios se actualizan en segundo plano.",
                "Compartir una carpeta de Workspace mantiene los permisos existentes de proyectos, tareas y Google Drive.",
                "Se ajustaron los botones de eliminar para que sean compactos. Las descripciones de carpetas y la creación de proyectos ya no ofrecen adjuntar imágenes.",
            ]},
            {title: "Tareas, subtareas y comentarios", items: [
                "Las tareas y los comentarios con imágenes aparecen inmediatamente para quien los envía mientras el guardado y la sincronización continúan en segundo plano.",
                "Los comentarios nuevos permanecen abajo durante la sincronización y después de guardarse. El aviso de sincronización se muestra arriba a la derecha, sin repetirlo dentro de cada comentario.",
                "En comentarios, Enter envía y Shift + Enter agrega un nuevo renglón.",
                "Cada subtarea tiene un botón de eliminar. Al pulsar el resto de su fila se abren sus detalles, conservando las acciones del nombre y la casilla de completado.",
                "El cronograma muestra únicamente los comentarios enviados desde cronograma; ya no mezcla los comentarios de las tareas.",
                "Los paneles de crear, consultar y editar tareas y proyectos usan un ancho inicial de 600 px, con tamaño ajustable dentro de sus límites.",
            ]},
            {title: "Imágenes, carrusel y zoom", items: [
                "Las imágenes de las descripciones se muestran como miniaturas pequeñas, alineadas a la izquierda y con bordes redondeados.",
                "Pulsa una miniatura para ampliar la imagen y recorrer el carrusel. El visor conserva las proporciones de imágenes horizontales y verticales.",
                "Amplía hasta el 400 % con los botones o la rueda del mouse. Arrastra la imagen ampliada y restablece el zoom al 100 % cuando lo necesites.",
                "Los comentarios disponen de carrusel para consultar sus imágenes. El carrusel del cronograma respeta la separación de sus comentarios.",
                "Se corrigieron fotos de perfil que aparecían demasiado grandes en tareas y proyectos, y problemas de superposición del visor con otras ventanas.",
            ]},
            {title: "Almacenamiento de imágenes en Drive", items: [
                "Administración → Conectores permite seleccionar la carpeta de Drive donde BOLD guarda las imágenes mediante la cuenta administradora conectada.",
                "Las imágenes se organizan en subcarpetas por módulo, proyecto, tarea y usuario, separando descripción, comentarios y cronograma.",
                "El selector de destino permite crear carpetas desde Administración y Docs.",
                "La conexión personal de cada usuario al módulo Drive se mantiene independiente del almacenamiento de imágenes de BOLD.",
                "Se ajustó el guardado de tareas con imágenes para evitar esperas que bloqueaban otras acciones. Los errores de guardado conservan un borrador recuperable.",
            ]},
            {title: "Archivos y vistas previas de Drive", items: [
                "Descarga carpetas como archivos ZIP desde Drive en BOLD.",
                "Las tarjetas de archivos muestran vistas previas cuando Drive las proporciona, con un icono de respaldo cuando no están disponibles.",
                "Las miniaturas se conservan en el navegador por cuenta y versión del archivo para reutilizarlas y cargar las nuevas o modificadas.",
                "Se retiraron límites adicionales de BOLD para las cargas y descargas; siguen aplicándose los límites de Google y del entorno donde se utiliza la aplicación.",
            ]},
            {title: "Avisos y acceso a Novedades", items: [
                "Novedades tiene un botón junto a Ayuda y una animación cuando hay una publicación nueva por consultar.",
                "Si entras con notificaciones pendientes, BOLD reproduce el sonido una vez en Inicio, después de la animación de entrada y según tus preferencias de sonido.",
                "Los avisos de guardado, sincronización y confirmación utilizan los tres puntos animados de BOLD en rojo, adaptados a su tamaño y con un ciclo más rápido.",
                "Los avisos flotantes se muestran sobre los paneles y carruseles para mantenerlos visibles durante el trabajo.",
                "Los avisos de tareas cuyo guardado no pudo confirmarse incluyen Cerrar y No volver a mostrar. Esta última opción silencia el aviso de esa tarea en el navegador sin borrar su borrador.",
                "Se restauró el acceso a Ayuda y se ajustaron los botones superiores. La campana conserva su animación y añade el contorno del modo oscuro.",
                "La campana repite su animación mientras hay notificaciones sin leer y muestra el mismo punto rojo que Novedades, también en móvil.",
            ]},
            {title: "Correcciones del editor y presentación", items: [
                "Se ajustó el cambio de estilo de texto para conservar el renglón y la selección al editar descripciones.",
                "Se mejoraron la alineación de avatares, las miniaturas y los paneles para mantener una presentación consistente entre módulos.",
                "Las nuevas animaciones respetan la preferencia de movimiento reducido del dispositivo.",
            ]},
        ],
    },
    {
        id: "2026-10-05-major-update", date: "2026-10-05", category: "Actualización general", icon: "update",
        title: "Gran actualización de BOLD: Drive, Docs, Calendario y Perfil",
        summary: "Una demo más completa: archivos, editores, conexión Google, personalización y mejoras en el trabajo diario.",
        sections: [
            {title: "Drive dentro de BOLD", items: [
                "Navega por Página principal, Mi unidad, Unidades compartidas, Compartido conmigo, Reciente, Destacados, Papelera y Almacenamiento.",
                "Usa las vistas de lista y cuadrícula, búsqueda, filtros, ordenamiento, selección múltiple, menús de archivo y panel de detalles.",
                "Crea carpetas, sube archivos o carpetas y arrastra archivos para iniciar una carga. Elige su destino para mantener organizada tu unidad.",
                "Renombra, destaca, copia, mueve y comparte archivos según los permisos de tu cuenta. Consulta imágenes y PDF desde la vista previa.",
                "Las vistas visitadas conservan sus datos mientras se actualizan en segundo plano. Se corrigieron descargas, menús fuera de pantalla y la transición al regresar a una carpeta.",
            ]},
            {title: "Docs, hojas de cálculo y presentaciones", items: [
                "Crea documentos, hojas de cálculo y presentaciones desde Docs. Antes de crearlos, selecciona el nombre y la carpeta de Drive donde se guardarán.",
                "Abre archivos compatibles desde Drive en los editores de BOLD, con herramientas de lectura y edición para cada formato.",
                "La edición de archivos Office conserva el archivo original cuando el formato es compatible. Los formatos antiguos pueden requerir una conversión inicial, que se reutiliza en aperturas posteriores.",
                "Mantén la opción Abrir en Google para usar el editor completo de Google y sus herramientas adicionales.",
                "La portada de Docs se simplificó para mostrar los tres tipos de archivo; la biblioteca completa se consulta en Drive.",
            ]},
            {title: "Calendario y búsqueda de invitados", items: [
                "Calendario utiliza la cuenta Google individual del usuario y conserva las vistas visitadas mientras actualiza sus datos en segundo plano.",
                "Las sugerencias de invitados combinan contactos de Google People y direcciones disponibles en Gmail. También puedes escribir un correo completo para invitar a alguien nuevo.",
                "Se mejoró el manejo de búsquedas lentas y respuestas antiguas para evitar sugerencias incorrectas al cambiar lo que escribes.",
                "Se corrigió la edición de recurrencia para permitir volver a No se repite después de configurar un evento recurrente.",
            ]},
            {title: "Conexión Google unificada", items: [
                "Conecta Drive, Docs, Sheets, Slides, Calendario, Tasks, Contactos y Gmail desde una sola conexión, autorizando sus permisos en Google.",
                "Administración → Conectores concentra la configuración de Google Cloud. Cada empleado conecta su propia cuenta desde sus preferencias.",
                "Drive y Docs muestran el correo conectado. Los accesos laterales de Drive llevan a Tareas y Calendario de BOLD.",
            ]},
            {title: "Perfil, personalización y atajos", items: [
                "El perfil reúne Cuenta, Conectores, Notificaciones, Atajos y Novedades.",
                "Edita tu nombre sobre la tarjeta, sube y recorta tu foto y selecciona el color del banner. El selector de colores también se utiliza en Proyectos y Workspaces.",
                "Cambia de departamento desde la ficha rápida sin cerrar sesión. El selector aparece en un panel lateral y Novedades tiene acceso directo desde esa ficha.",
                "Personaliza los atajos de navegación, búsqueda, notificaciones y tema. Puedes desactivarlos, restaurarlos y guardarlos para tu cuenta.",
            ]},
            {title: "Notificaciones y tareas", items: [
                "Elige entre cinco sonidos de notificación, ajusta el volumen o sube un sonido personalizado. Puedes solicitar avisos de Windows mientras BOLD esté abierto.",
                "La campana se anima al recibir un aviso y al abrir las notificaciones. El panel permite limpiar los avisos del departamento activo.",
                "Las tareas completadas se muestran al final de su sección. El movimiento entre secciones responde inmediatamente y confirma el cambio con el servidor.",
                "El bloc de notas privado permite guardar tus notas y consultarlas desde otro dispositivo con tu cuenta.",
            ]},
            {title: "Diseño y navegación", items: [
                "Se añadieron respuestas visuales a botones, widgets, perfil y ajustes, respetando los modos claro y oscuro y el movimiento reducido.",
                "Las confirmaciones de la aplicación utilizan ventanas con el diseño de BOLD. Las notas de parche mantienen visible la página que hay detrás.",
                "Los botones Atrás y Adelante del navegador, incluidos los laterales del mouse, permiten regresar entre módulos y vistas.",
                "Se corrigieron accesos a Proyectos y Workspaces y problemas con sus selectores de color.",
            ]},
        ],
    },
    {
        id: "2026-10-05-shortcuts", date: "2026-10-05", category: "Nueva función", icon: "keyboard",
        title: "Tus atajos, a tu manera",
        summary: "Navega entre módulos y personaliza tus combinaciones desde Perfil → Atajos.",
        sections: [
            {title: "Atajos de teclado", items: ["Accede a Inicio, Tareas, Proyectos, Workspaces, Calendario, Drive y Docs mediante el teclado.", "Abre la búsqueda y las notificaciones, o cambia el tema con una combinación.", "Consulta la lista completa en Perfil → Atajos. También encontrarás las teclas de edición y navegación que ya funcionan en BOLD."]},
            {title: "Preferencias personales", items: ["Cambia una combinación presionando las teclas que quieres usar. Puedes desactivar atajos o restaurar los valores predeterminados.", "Guarda los cambios para aplicarlos a tu cuenta. Las preferencias se conservan entre dispositivos.", "BOLD detecta combinaciones duplicadas y reservadas. Los atajos de navegación respetan tus permisos y no se ejecutan mientras escribes o hay un diálogo abierto."]},
        ],
    },
    {
        id: "2026-10-05-notifications", date: "2026-10-05", category: "Mejoras", icon: "bell",
        title: "Notificaciones con más personalidad",
        summary: "Sonidos personalizados, avisos de Windows y una campana que responde a cada novedad.",
        sections: [
            {title: "Sonidos y avisos", items: ["Elige entre cinco sonidos o sube tu propio audio desde Perfil → Notificaciones. Puedes ajustar el volumen y escuchar una muestra.", "Solicita el permiso del navegador para recibir avisos de Windows mientras BOLD está abierto.", "Limpia las notificaciones de tu departamento activo desde el panel o las preferencias, sin borrar tareas ni eventos."]},
            {title: "Respuesta visual", items: ["La campana se mueve al llegar una notificación nueva y al abrir el panel, con la animación rápida de 520 ms.", "BOLD comprueba los avisos cada dos segundos mientras la aplicación está visible.", "Las animaciones respetan la preferencia de movimiento reducido del dispositivo."]},
        ],
    },
    {
        id: "2026-10-05-profile", date: "2026-10-05", category: "Experiencia BOLD", icon: "profile",
        title: "Un perfil más fácil de personalizar",
        summary: "Edita tu tarjeta, ajusta tu foto y encuentra tus preferencias en un solo lugar.",
        sections: [
            {title: "Tu tarjeta de perfil", items: ["Edita el nombre directamente en tu tarjeta y selecciona una foto de perfil.", "Ajusta el tamaño y el recorte de tu imagen antes de aplicarla. Cambia el color del banner con el selector compartido de BOLD.", "Los accesos al perfil y el botón de ajustes responden al pasar el mouse, con estilos para los temas claro y oscuro."]},
            {title: "Preferencias y novedades", items: ["Cuenta, Conectores, Notificaciones y Atajos están disponibles desde Perfil.", "Las confirmaciones dentro de la aplicación usan ventanas con el diseño de BOLD.", "El nuevo apartado Novedades reúne las notas de la demo. Abre una tarjeta para consultar sus cambios completos."]},
        ],
    },
    ...messagingReleaseNotes,
].sort((a, b) => b.date.localeCompare(a.date));
