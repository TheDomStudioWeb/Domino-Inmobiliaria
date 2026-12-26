# Manual interno · DOMino Inmobiliaria (para Claudio)

## Qué es
Micro app de The DOM Studio Web para inmobiliarias: el agente capta propiedades desde el celular y hace seguimiento de propietarios y leads. Hoy es una demostración que funciona sin servidor.

## Cómo se usa
1. **Ingresar:** con el correo y la contraseña que entregó la Dirección. Para conocer la app sin cuenta, tocar «Recorrer la demostración».
2. **Panel:** tres contadores (en gestión, leads, captaciones nuevas); debajo, las propiedades en gestión con «Notificar al propietario» (abre WhatsApp con el reporte armado) y la lista de leads con «Contactar».
3. **Captar una propiedad:** botón de cámara del centro de la barra inferior, sacar la foto, escribir la dirección, elegir el tipo (Solo tasación, Venta exclusiva, Alquiler) y «Subir al sistema». Queda con estado «Nueva» y suma a «Captaciones nuevas».
4. **Restablecer:** al pie del panel, «Restablecer datos de ejemplo».

## Tener en cuenta
- Los datos quedan solo en el teléfono donde se cargan; no se comparten entre agentes ni dispositivos.
- Se instala desde el menú del navegador («Instalar» / «Agregar a pantalla de inicio») y abre sin conexión.
- Propiedades, leads y fotos son de ejemplo.
- Los avisos de WhatsApp de la demo llegan al estudio, no a un propietario real.

## Sitio web de demostración
En `/sitio/`: tasación online (arma un mensaje de WhatsApp), pasos, propiedades de ejemplo y datos de contacto a personalizar.

## Direcciones
- Aplicación: https://domino-inmobiliaria.web.app (se instala desde el menú del navegador).
- Demostración: https://thedomstudioweb.github.io/Domino-Inmobiliaria/

## Para una inmobiliaria real
Se entrega con su marca, su WhatsApp, datos propios por centro, ingreso real de agentes y prueba de 1 semana. Consultas: The DOM Studio Web · WhatsApp 261-3431216 · thedomstudioweb@gmail.com

## Equipo y prueba
- La Dirección da de alta a su equipo desde «Gestionar el equipo» (al pie del panel): nombre, correo y contraseña temporal. Hay tres niveles: Dirección (ve todo, reasigna propiedades y gestiona el equipo), Corredor (ve y gestiona lo que capta o se le asigna, y puede cerrar operaciones) y Gestor (capta y hace seguimiento de lo suyo; no puede dar por cerrada una operación). Cada persona ve su propio panel («Mis propiedades»); la Dirección puede filtrar por persona.
- Cada inmobiliaria tiene 1 semana de prueba desde el primer ingreso de su Dirección; el panel muestra «Prueba hasta…».
- «Registrar consulta» (panel) carga un lead con su WhatsApp; «Contactar» abre el chat. En cada propiedad se puede anotar el propietario y su WhatsApp, y «Notificar al propietario» le abre el chat con el reporte armado.
- Los datos de una inmobiliaria nunca se ven desde otra.
- La Dirección puede asignar cada consulta a una persona del equipo (al registrarla o después, con «Asignar a…»). Cada persona ve solo las consultas que registró o que le asignaron.
- Para salir de la cuenta, se toca el círculo con las iniciales (arriba a la derecha del panel).
- La Dirección carga el nombre comercial y el WhatsApp de la inmobiliaria en «Datos de la inmobiliaria» (al pie del panel). Esos datos firman los mensajes de WhatsApp que el equipo envía a propietarios y consultas.

## Propietarios, inquilinos y contratos
- **Personas** (botón arriba a la derecha del panel): fichas de propietarios e inquilinos con nombre, WhatsApp, correo, DNI, domicilio y notas. Se busca por nombre, teléfono o DNI y se filtra por tipo. Cada ficha tiene «WhatsApp», «Llamar» y «Editar». La Dirección también puede eliminar fichas.
- Al captar una propiedad con propietario, la ficha del propietario se crea sola (si ya existe, se reutiliza).
- **Contrato e inquilino:** en cada propiedad, el desplegable «Contrato e inquilino» permite elegir el inquilino y el propietario (de las fichas) y cargar la fecha de inicio y de vencimiento del contrato.
- La tarjeta de la propiedad muestra el estado del contrato: verde si falta más de 60 días, amarillo si vence dentro de 60 días, rojo si vence hoy o ya venció.
- **Contratos por vencer:** el panel lista los contratos que vencen en 90 días o menos (o ya vencidos) y avisa arriba si alguno vence en 30 días o menos. Cada uno tiene «Avisar al inquilino» y «Avisar al propietario», que abren WhatsApp con el mensaje armado.
- Cada persona ve solo las fichas que cargó o que se le asignaron; la Dirección ve todas.
- Todavía no guarda documentos (DNI, escrituras, contratos escaneados): por ahora la ficha guarda solo datos, fechas y notas.

## Alquileres y ajustes por IPC
- En cada propiedad en alquiler, dentro de «Contrato», se carga: alquiler actual, ajuste cada 3/4/6/12 meses e índice acordado (IPC, porcentaje fijo u otro).
- El próximo ajuste = último ajuste (o inicio del contrato) + período. Cuando faltan 30 días o menos aparece la sección «Ajustes de alquiler» en el panel.
- «Traer IPC» consulta la API pública de series de tiempo (datos.gob.ar, INDEC) y muestra los últimos meses con casillas. Marca tantos meses como el plazo del contrato (3, 4, 6 o 12) y acumula multiplicando (no sumando).
- El último mes marcado es el último publicado a la fecha del ajuste (el INDEC publica cada mes hacia mediados del siguiente). Si el ajuste está atrasado, se marcan los meses que correspondían en esa fecha. El agente puede cambiar las casillas.
- La serie oficial suele llegar uno o dos meses tarde: los meses que faltan aparecen en la lista con un casillero para escribir el dato del INDEC. Hasta completarlos, la app no calcula el nuevo alquiler.
- Si la serie tiene más de 6 meses de atraso, la app no la usa y pide cargar el porcentaje a mano.
- Si la consulta falla (sin internet o bloqueo), se escribe el porcentaje a mano: la app calcula el nuevo alquiler y el agente puede corregirlo.
- «Confirmar ajuste» guarda el nuevo valor y el historial (fecha, desde, hasta, %), y ofrece el mensaje de WhatsApp al inquilino.
- La app no decide qué ajuste corresponde legalmente: el agente elige los meses según el contrato.
- Serie usada: constante IPC_SERIE en alquiler.js (IPC nacional, nivel general). Hasta el 26/12/2026 se usaba la de GBA, que terminaba en julio de 2020. Para cambiarla, editar esa línea.

## Seguimientos y «Para hoy»
- Cada consulta y cada propiedad tiene un panel «Seguimiento»: fecha para volver a contactar y una nota de qué hacer. Atajos: mañana, en 3 días, en una semana.
- La sección «Para hoy» (arriba, debajo de los resumen) junta los seguimientos que vencen en 7 días o menos, de consultas y propiedades, con los más atrasados primero. Se ven en rojo si son de hoy o atrasados.
- «Ya lo hice» limpia el seguimiento y anota la fecha del último contacto. «Cerrar consulta» (solo en consultas) la saca de la lista.
- Cada persona ve sus propios seguimientos; la Dirección ve los de todo el equipo. No usa reglas nuevas.
- Son avisos dentro de la app: no llegan notificaciones al teléfono con la app cerrada. Para eso haría falta un plan de Firebase de pago (Blaze) y se puede sumar más adelante.

## Fotos adicionales por propiedad
- Cada propiedad tiene una portada (la foto de la captación) y puede sumar hasta 8 fotos más en el panel «Fotos». Para quitar una, se toca la ✕ y se vuelve a tocar «Quitar».
- Las fotos adicionales se guardan reducidas, una por documento, sin usar Storage. Solo las ve quien ve la propiedad. Cuando se active el plan Blaze con Storage, se pueden pasar ahí sin cambiar nada para el usuario.
- Requiere publicar las reglas de Firestore actualizadas (subcolección «fotos»).

## Herramientas (pestaña «Herramientas»)
- **Hoja unificada A4 (DNI):** frente y dorso de un documento en una sola hoja A4, para imprimir o guardar como imagen.
- **Unificador de archivos en PDF:** junta fotos, PDF y Word (.docx) en un solo PDF, en el orden elegido, con giro de páginas. No admite Excel, PowerPoint, ZIP ni audio. Todo se arma en el teléfono: no se sube nada a ningún servidor.
- **Copia de seguridad (solo Dirección):** descarga una planilla de Excel con todo lo cargado, una hoja por tema (propiedades, personas, consultas, ajustes, cobros, liquidaciones, reclamos y demás). No incluye fotos.

## Contratos: solo para alquileres y siempre con inquilino
- El contrato, el inquilino, el alquiler, los cobros y los ajustes solo aparecen en propiedades cuya operación es «Alquiler». En «Venta exclusiva» y «Solo tasación» el panel se llama «Propietario» y solo permite elegir la ficha del propietario.
- No se puede guardar un contrato (fechas o monto) sin elegir un inquilino. Si todavía no está cargado, se lo da de alta en «Personas».
- Los avisos de contratos por vencer y de ajustes de alquiler solo consideran propiedades en alquiler.


## Ingreso "líquido" (09/11/2026)
La pantalla de ingreso muestra un solo botón dorado **Ingresar**. Al tocarlo, el botón se estira, se afina en el medio como un líquido y se divide en dos: se convierten en los campos **Correo** y **Contraseña**.
- Se escribe el correo, se toca Enter (o se pasa al otro campo) y se escribe la contraseña. Para entrar: Enter o la **flecha** dorada dentro del campo. "Ver" muestra la contraseña.
- Al enviar, los campos se vuelven a unir en el botón con "Ingresando…". Si los datos son correctos aparece **✓ Bienvenido** con un brillo verde y se abre la app.
- Si la contraseña es incorrecta, el botón se sacude en rojo, muestra el motivo y se vuelve a abrir **sin borrar** lo escrito.
- "¿Olvidaste tu contraseña?" usa el correo escrito; si el botón está cerrado, lo abre para escribirlo.
- Funciona con el autocompletado de contraseñas del teléfono. Componente: `dom-login.js` (The DOM Studio Web).

**Para responder por voz:** "¿Cómo entro?" → Tocá Ingresar, escribí tu correo y tu contraseña, y tocá la flecha.

## Plano 3D de cada propiedad (26/11/2026)
- Cada tarjeta de propiedad tiene el botón **«Plano 3D»** (para la Dirección) o **«Ver plano 3D»** (para Corredor y Gestor). Abre el editor DOMino Planos 3D con el plano de esa propiedad.
- **Solo la Dirección** dibuja, guarda y publica. Corredor y Gestor lo ven en modo vista, y solo en las propiedades que ya ven en el panel.
- El editor es el mismo de DOMino Planos 3D: paredes rectas y curvas, puertas y ventanas, ambientes con m² y piso, muebles, maqueta 3D con recorrido en primera persona, exportación a PDF o imagen y cálculo de obra gruesa (ladrillo tradicional, sin precios).
- **Guardar plano:** queda en Firestore, en `negocios/{id}/planos/{id de la propiedad}`. Si hay cambios sin guardar, la página avisa antes de salir.
- **Publicar para clientes:** crea un link público con un código al azar (`plano.html?t=…`) que se abre **sin ingresar**. El cliente ve el plano con la dirección y la operación, lo recorre en 3D, descarga el PDF (sin la hoja de obra gruesa) y tiene un botón para consultar por el WhatsApp de la inmobiliaria (el que está cargado en Configuración). Cada vez que la Dirección guarda, el link se actualiza. **«Dejar de publicar»** lo da de baja.
- La copia pública vive en `planos_publicos/{código}`: se puede leer solo sabiendo el código (no se pueden listar) y solo la Dirección de esa inmobiliaria la crea, la cambia o la borra.
- En la demostración, el plano se guarda en el propio teléfono y no se publican links.
- La lectura de planos desde una foto con IA queda, por ahora, solo en la versión de claude.ai de DOMino Planos 3D.
- Importante: las reglas nuevas (`planos` y `planos_publicos`) están en `firestore.rules`, pero hay que publicarlas a mano en la consola de Firebase (Firestore → Reglas), igual que las anteriores. Sin eso, guardar y publicar da error de permisos.

- Detalles del editor (26/11/2026): alto de ventanas con dintel a 2,15 m, vano libre sin puerta, medidas de muebles editables y herramienta «Recortar tramo» para borrar parte de una pared.

- Barandas (vidrio, barrotes, cables, madera, muro bajo) y balcones techados o descubiertos (26/11/2026): ver el manual de DOMino Planos 3D.

- Techos (26/11/2026): plano, una, dos y cuatro aguas, bóveda y cúpula; cubierta de chapa, teja, losa, madera o ladrillo visto; botón para ocultarlo en la maqueta. Ver el manual de DOMino Planos 3D.

- Desniveles (26/11/2026): nivel de piso por ambiente y escalones automáticos en puertas y vanos. Ver el manual de DOMino Planos 3D.

- Varias plantas, sótano y escaleras (recta, en L, en U, caracol) con recorrido entre pisos (26/11/2026). Ver el manual de DOMino Planos 3D.

**Para responder por voz:** "¿Cómo le hago el plano a una propiedad?" → En el panel, en la tarjeta de la propiedad, tocá «Plano 3D», dibujalo y tocá «Guardar plano». Para mandárselo a un cliente, tocá «Publicar para clientes» y enviá el link por WhatsApp.

### Pantalla nueva del plano 3D (26/11/2026)
- El plano ocupa toda la pantalla. Abajo hay un dock con 5 categorías (Editar, Construir, Aberturas, Interior, Techo) y arriba las plantas y el selector 2D · 3D · Recorrer.
- **Guardar plano, publicar y volver al panel** están ahora en el menú ☰ (arriba a la derecha), junto con exportar, superficies y obra gruesa.
- En el link público para clientes se ve el plano arriba y debajo los datos de la inmobiliaria con el botón «Consultar por WhatsApp».

### Maqueta realista, recorrido automático y video (26/11/2026)
- La maqueta 3D del plano ahora tiene sol con sombras, cielo, pasto, vereda y árboles; materiales con textura (porcelanato, madera, cerámico, revoque); marcos, vidrios y picaportes; muebles con detalle.
- **Recorrido automático:** botón «Recorrido» en la barra de la maqueta. Entra por la puerta, pasa por cada ambiente (en cada uno gira 360°), sube la escalera y sale al balcón. También funciona en el link público para clientes.
- **Video del recorrido:** menú ☰ → «Video del recorrido» → vertical u horizontal. Se descarga en MP4 para mandar por WhatsApp o subir a redes.

### Techos con la forma de la casa (27/11/2026)
- «Techar toda la casa» sigue el contorno real de las paredes (casas en L, con alas a 45° o irregulares) y, si hay planta arriba, techa solo lo que queda descubierto abajo.
- Con el techo seleccionado se mueven las esquinas, se agregan o borran puntos y se le da voladizo a cada borde (0 a 8 m), por ejemplo para una galería o cochera.

## Seguridad: correo confirmado (14/12/2026)
- **Qué cambió:** para entrar, cada persona tiene que haber confirmado que el correo es suyo. Así nadie puede crearse una cuenta con el correo de otro (por ejemplo, un cliente al que todavía no se le mandó el acceso) y entrar en su lugar.
- **Cómo se confirma:** la primera vez que alguien ingresa sin haber confirmado, la app le manda un mail y le muestra: «Falta confirmar que … es su correo». Abre el mail, toca el enlace y vuelve a ingresar con la misma clave. Es una sola vez.
- **Quién ya está confirmado:** quien creó su clave con el mail de «Enviar acceso» u «Olvidé mi contraseña». Los que entraban con una clave temporal que les pasó Daniel tienen que confirmar una vez.
- **Preguntas frecuentes:**
  - *«No me llegó el mail»*: que revise spam o promociones y que vuelva a ingresar (se manda otro). Si sigue sin llegar, que use «Olvidé mi contraseña»: ese mail también confirma el correo.
  - *«Me dice que falta confirmar pero ya toqué el enlace»*: que cierre la app y vuelva a ingresar con su clave.
  - *«Dice que el correo ya tenía cuenta»* (al dar de alta a alguien): la persona conserva su clave. Si no la recuerda, o no fue ella quien creó esa cuenta, que use «Olvidé mi contraseña»: al cambiar la clave se cierra cualquier otra sesión.

## Plano medido con Cinta Interior (15/12/2026)
- En el editor de planos (menú «Proyecto y datos»), la sección **Plano medido** tiene «Abrir plano medido con Cinta».
- En Cinta Interior, pestaña Plano, se toca «⬇ Para Planos 3D» (en el plano de un ambiente o en el plano completo) y se abre acá ese archivo.
- Carga paredes de 15 cm por su eje, puertas, ventanas con su antepecho, el nombre de cada ambiente y el alto de techo. Reemplaza el plano actual de la propiedad (se puede deshacer). Después se ajusta con Editar y se guarda como siempre.
- Si se elige el archivo propio de Cinta (no el «Para Planos 3D»), avisa que hay que bajarlo desde Cinta con ese botón.

## Uso en la computadora (26/12/2026)
- Desde 1000 px de ancho la app usa una vista propia de PC. En el celular se ve y funciona igual que siempre.
- **Menú a la izquierda, siempre visible:** «Captar propiedad», Panel, Personas y Herramientas. La Dirección ve además Equipo y Datos de la inmobiliaria. Abajo figura quién ingresó y el botón **Salir** (en el celular se sale tocando las iniciales).
- **Panel:** a la izquierda, las propiedades en filas (foto, datos y acciones); a la derecha, lo que hay que atender: Para hoy, Contratos por vencer, Ajustes de alquiler y consultas. En ventanas angostas, todo queda en una sola columna.
- **Contrato, Fotos, Seguimiento y Ajustar alquiler** son botones debajo de cada propiedad: al hacer clic se abren a lo ancho.
- **Captar desde la PC:** se elige una foto guardada en la computadora o se la arrastra al recuadro.
- **Personas:** buscador y filtros en una línea, una fila por persona y formularios en columnas.

**Para responder por voz:** "¿Cómo salgo en la computadora?" → Abajo a la izquierda, hacé clic en «Salir».

**Dirección de arte usada:** concepto «el plano del arquitecto»; estructura «tablero de control» (barra lateral, filas en vez de tarjetas); gesto: corte en ángulo que divide foto y acceso en la pantalla de ingreso de la PC.

## Ingreso con foto también en el celular (26/12/2026)
- La foto de la casa que se veía en la computadora ahora también aparece en el celular, arriba, con el mismo corte en diagonal. Se entra igual que antes.

## Ficha de la propiedad (26/12/2026)
En cada propiedad del panel, el botón **«Abrir ficha»** abre una pantalla con todo lo de esa propiedad, dividida en partes. El «atrás» del teléfono siempre vuelve al panel.
- **Datos:** dirección, operación, precio, m², dormitorios, baños, cocheras y descripción. Se pueden corregir cuando haga falta. También están el contrato, las fotos (y el cambio de portada) y las consultas unidas a la propiedad. La Dirección puede eliminarla, y se borra todo lo suyo: no se puede deshacer.
- **Cobros, Liquidación, Garantías y servicios, y Reclamos:** solo en propiedades en alquiler.
- **Tasación:** en todas.

### Panel: buscador y grupos
- El buscador encuentra por dirección, propietario o inquilino, en todas las propiedades.
- Las propiedades se separan en **En gestión, Alquiladas, Cerradas y Todas**. El número «En gestión» de arriba ya no cuenta las alquiladas ni las cerradas.
- **«Alquilada»** es un estado nuevo. Se pone solo al guardar un contrato vigente con inquilino y alquiler (salvo si el estado es «Contrato en revisión» o «Cerrada»).
- Al registrar una consulta se puede elegir la propiedad que le interesa. En las consultas viejas está «Unir a una propiedad…».

### Cobros y recibos
- **Registrar un cobro:** en el panel, «Alquileres por cobrar» → «Registrar cobro». Se elige el mes, el importe, la fecha y el medio de pago. El importe ya viene con lo que se debe.
- **Pago a cuenta:** se escribe un importe menor y la app lleva el saldo.
- **Recibo:** al guardar aparecen «WhatsApp» (mensaje ya escrito) y «PDF» (en el celular se comparte; en la computadora se descarga). Es un comprobante interno, no una factura.
- **Bonificación:** es un descuento sobre el mes. Baja la deuda, pero no cuenta como plata cobrada.
- **Error al cargar:** «Anular». El cobro queda tachado en la lista. Si ya se liquidó, primero hay que reabrir esa liquidación.
- **Desde cuándo se cuenta:** para los contratos que ya estaban cargados, la cuenta empieza en el mes actual. Para sumar meses anteriores: Cobros → «Día de pago e inicio de la cuenta».
- Se considera atrasado después del día 10; el día se cambia en ese mismo lugar.

### Liquidación al propietario
- Junta los cobros y gastos que todavía no se rindieron, descuenta la comisión y muestra cuánto transferir. **La comisión se calcula solo sobre el alquiler cobrado**, no sobre expensas ni intereses.
- La primera vez hay que cargar el porcentaje de comisión de esa propiedad (0 si no se cobra).
- «Cerrar liquidación» la guarda y permite enviarla por WhatsApp o PDF. Si hubo un error, «Reabrir» deshace la última.
- La app no transfiere plata: solo hace la cuenta.

### Garantías, servicios y reclamos
- **Garantías:** garante, garantía propietaria, seguro de caución o depósito, con su vencimiento.
- **Servicios e impuestos:** quién paga cada uno y si está «Al día» o «Con deuda», con la fecha del último control. Se marca a mano.
- **Reclamos:** pasan de Abierto a En curso y a Resuelto. Los que no están resueltos se ven en el panel. Al resolver uno se puede escribir el costo, que queda para descontar en la próxima liquidación.

### Tasación
- El corredor escribe hasta 4 propiedades comparables con sus m² y precio. La app muestra un valor de referencia (promedio del precio por m² × los m² de la propiedad), pero **el valor final lo define y lo firma el corredor**.
- Se guarda y se puede enviar en PDF, con lugar para la firma. La Dirección carga el nombre y la matrícula una sola vez en «Datos de la inmobiliaria».

### Renovar o terminar un contrato
- **Renovar:** en «Contrato e inquilino» se cambian las fechas y el alquiler, y se guarda. El contrato anterior queda en «Contratos anteriores».
- **Se fue el inquilino:** «Terminar contrato». Pasa al historial (con la deuda, si quedó) y la propiedad vuelve a «En promoción».

### Quién puede hacer qué
Quien ve una propiedad puede cargar sus cobros, gastos, liquidaciones y reclamos, y ve la comisión. Corredor y Gestor ven solo las suyas; la Dirección, todas. La copia de seguridad en Excel incluye todo lo nuevo.

**Para responder por voz:** "¿Cómo registro que me pagaron?" → En el panel, en «Alquileres por cobrar», tocá «Registrar cobro», revisá el importe y guardá. Después tocá «WhatsApp» para mandar el recibo.
