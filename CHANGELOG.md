# CHANGELOG — Repuesto BoParts

## Apps Script v28.36 + Compras v3.5 — build 2026-12-06.1

- VELOCIDAD: stock, productos, metodos, equivalencias y clientes salen de la cache del script (5-15 min) y se
  recalculan solo tras un POST, una edicion a mano o al vencer. Respuesta con deCache:true.
- CLIENTES: guardar un cliente existente ya no lo duplica al final de la hoja (causa de TALLER DIESEL repetido).
- COMPRAS: boton "Importar nota del proveedor (PDF o Excel)". Lee la nota en el telefono, cruza cada linea con la
  lista (aprendido > codigo exacto > nombre parecido, ponderado por palabras raras), las dudosas quedan sin marcar.
  Lo elegido se guarda en la hoja PROV_CODIGOS (se crea sola). El costo de la nota llega al costeo como sugerencia.
  Probado con la nota BENF 60141: 49 de 49 lineas al producto correcto (3 marcadas como dudosas para confirmar).

## Apps Script v28.33 — la recepcion arranca el stock

- Producto sin conteo que llega en una compra: conteo 0 un minuto antes de la recepcion + lo recibido (CONTEOS tipo
  RECEPCION). Ya no cae en la cola de conteo inicial.
- Las compras usan la hora de la recepcion para el stock (antes 23:59): una recepcion de la manana ya no se suma
  otra vez a un conteo hecho esa tarde. Solo cambia Code.gs.

## inventario v3.0 — build 2026-11-26.1 — inventario y fotos en una sola pantalla

- Cada producto con miniatura, puntos de fotos (n/3) y tres botones: Contar, Foto, Detalle. Filtro nuevo "Sin foto".
- Detalle segun perfil: socio = ficha completa (stock explicado, costo, precio editable, historial); vendedor =
  codigo, marca, categoria, precio, stock y fotos. Quien cuenta sale de la sesion.
- boparts_fotos.html redirige a Inventario (filtro Sin foto). Menus sin "Cargar fotos". Sin cambios en Apps Script.

## dinero v1.11 — build 2026-11-24.1 — pago a proveedor con tasa, fecha, referencia y capture

- Al pagar una factura de proveedor desde una cuenta en Bs: tasa del pago (BCV, trabajo, otra o Bs exactos), Bs que
  salieron, fecha del pago, referencia y capture. Muestra el ahorro de pagar a BCV. Ref, tasa y capture en NOTAS.
- CANALES: Transferencia Bancrecer habilitada para SALIR (fila 19). Sin cambios en Apps Script.

## devoluciones v2.1 — build 2026-11-23.1 — mensaje de WhatsApp al registrar un cambio

- Al registrar un cambio o devolucion aparece el mensaje corto (devuelve, se lleva, diferencia en $ y Bs, metodo,
  motivo) con botones Copiar mensaje y Enviar por WhatsApp. Sin cambios en Apps Script.

## Apps Script v28.32 + sesion.js — build 2026-11-22.3 — medicion de tiempos (fase 0)

- Cada llamada anota en la hoja TIEMPOS cuanto tardo el servidor (SERVIDOR) y cuanto espero el telefono (CLIENTE:
  red + arranque de Google + servidor), con accion, tamano de la respuesta y usuario. Ejecutar instalarMedicion()
  una vez en el editor de Apps Script.

## Apps Script v28.31 + compras v3.4 + dinero v1.10 + gerencia v4.3 — build 2026-11-22.2 — recepcion mas comoda

- Recepcion: el producto que se agrega queda de primero (si ya estaba, suma 1 y sube); cada linea con su #. A la
  hoja y al costeo van en el orden de carga (el de la factura).
- Varias fotos por factura (se guardan en la misma celda separadas por " | "); miniaturas con boton para quitar.
  Costeo, Dinero y Gerencia muestran Foto 1, Foto 2...

## Apps Script v28.30 + dinero v1.9 — build 2026-11-22.1 — liquidar Cashea

- Dinero: boton "Liquidar Cashea" en la cuenta Cashea. Fecha, monto, referencia y cuenta del recibo; trae la BCV del
  dia y las ventas pendientes con financiado, comisiones (4% total + IVA - ISLR 2% + 4% financiado) y neto; marca
  solas las que cuadran. Registra TRASPASO Cashea -> banco + AJUSTE, y la liquidacion en la hoja CASHEA_LIQ.
- Hoja CASHEA_LIQ creada con las dos liquidaciones hechas a mano (NE-398; NE-432/454/458).

## Apps Script v28.29 + compras v3.3 — build 2026-11-21.1 — costeo con sugerencias y sin perder lo escrito

- Al costear, cada linea propone el ultimo costo pagado (proveedor y fecha) y el precio de venta vigente. Si el
  costo cambia, el precio se recalcula con el margen propio del producto. Se marca +/-% contra el anterior.
- Borrador por compra en el telefono. Si la sesion vence al cerrar el costeo, abre el login y al entrar lo envia solo.
- Cambiar un costo ya no redibuja la pantalla; Enter pasa a la siguiente casilla; casilla de total del documento
  que avisa si cuadra.

## Apps Script v28.28 + dinero v1.8 — build 2026-11-17.5 — reintento de liquidacion

- Si la liquidacion de un aliado ya se hizo hoy y se vuelve a pedir, responde "ya estaba hecha" (repetida) con
  sus datos, en vez de "no tiene comisiones por pagar". Con error de conexion, Dinero recarga la lista.

## Apps Script v28.27 + dinero v1.7 + gerencia v4.2 — build 2026-11-17.4 — liquidar aliado con metodo, banco y tasa

- Dinero: "Liquidar y pagarle" abre una ventana: como le pagas (metodo + banco de CANALES de salida, recuerda el
  ultimo por aliado), tasa (trabajo, BCV u otra) y monto exacto en Bs (editable). Muestra comision del banco y a
  cuanto equivale a tasa de trabajo.
- LIQUIDACIONES gana MONEDA, MONTO_PAGADO, BANCO, TASA_TIPO; Dinero descuenta el monto exacto y la comision del metodo.
- Gerencia: el boton de liquidar lleva a Dinero.

## Apps Script v28.26 + ventas v15.14 — build 2026-11-17.3 — pagos de Bancrecer leidos del correo

- leerCorreosBanco_ (cuenta JURIDICA tambien si el correo iba para boscsupply@gmail.com): lee "Pago Movil recibido" y "Operacion Recibida de Credito Inmediato" de Bancrecer en el Gmail
  del script (los de BOSC llegan reenviados desde boscsupply@gmail.com) y los anota en PAGOS_BANCO sin duplicar.
  Cuenta JURIDICA si la cuenta destino es CONFIG B22 (2817 por defecto) o va dirigido a BOSC; si no, PERSONAL.
- instalarLectorBanco(): correr una vez a mano en el editor (autoriza Gmail y deja un disparador cada 5 min).
- action=pagos_banco (VENDEDOR): pagos LIBRES de 3 dias. Los de la cuenta personal solo los ve un socio.
- Ventas: bajo un pago con Bancrecer salen los pagos confirmados; al tocar uno llena el monto y la venta lo amarra
  (pagoBancoIds). El servidor rechaza un pago ya usado en otra nota. tipo=pago_banco_estado (SOCIO): IGNORADO/LIBRE.
- Ventas v15.13 (build 17.2): boton Copiar para el reporte y el mensaje de la nota.

## ventas v15.13 — build 2026-11-17.2 — copiar mensajes

- Boton "Copiar" junto a "Enviar reporte a WhatsApp" (venta terminada) y junto a "Solo mensaje por WhatsApp" (nota).

## ventas v15.12 — build 2026-11-17.1 — boton de nota arreglado y reporte corto a WhatsApp

- ARREGLO: "Generar Nota de Entrega" (y "Cotizar") no abrian desde v15.6: abrirDoc limpiaba el campo cliDir,
  que ya no existe desde que la direccion es por partes, y se caia antes de abrir la ventana.
- Al terminar la venta: boton "Enviar reporte a WhatsApp" con cliente, productos y $, total ($ y Bs) y pagos.
- Sin cambios en Apps Script (sigue v28.25).

## Apps Script v28.25 + compras v3.2 + gerencia v4.1 — build 2026-11-15.1 — nota de entrega o factura fiscal

- Costeo: "Documento que dio el proveedor" (Nota de entrega / Factura fiscal), obligatorio y recordado por proveedor.
- Con factura fiscal: costos SIN IVA, IVA 16% calculado (editable), N° de control y total a pagar.
  El costo del producto queda sin IVA; la cuenta por pagar, la salida de dinero y el prestamo de socio, con IVA.
- COMPRAS U DOCUMENTO, V IVA_USD, W N_CONTROL, X TOTAL_PAGAR_USD. Las compras anteriores quedan "sin indicar".
- Gerencia: IVA cobrado en facturas contra credito fiscal de compras, y compras con factura / con nota.

## ventas v15.11 — build 2026-11-14.3 — la lista de productos no deja la venta parada

- La ultima lista de productos queda guardada en el telefono: se puede vender con ella si el servidor tarda o falla.
- Debajo del buscador se ve el estado: cargando / no cargo (con el motivo) + Reintentar. Reintenta sola 3 veces.
- Si el servidor no contesta en 25 s se corta y se reintenta. El buscador dice "Nada con ..." cuando no hay coincidencias.
- Sin cambios en Apps Script (sigue v28.24).

## ventas v15.10 — build 2026-11-14.2 — direccion del cliente al momento de vender

- El formulario rapido de cliente nuevo (arriba, al vender) pide la direccion por partes, con estado y ciudad por defecto.
- Cliente existente sin direccion: boton "+ Agregar direccion" en la misma pantalla; con direccion, enlace "cambiar".
- Venta con factura o Cashea: no se registra sin la direccion del cliente (al menos la calle).
- Sin cambios en Apps Script (sigue v28.24).

## Apps Script v28.24 + cobros v3.7 + ventas v15.9 — build 2026-11-14.1 — abono con fecha anterior

- Cobros (solo socios): "Fecha del pago". Con una fecha anterior trae la tasa de trabajo y el BCV de ese dia
  (action=tasas_dia, editables) y calcula el abono con ellas. Avisa si ese dia la tasa cambio. El servidor
  rechaza fecha futura y fecha anterior de un vendedor.
- Ventas: la comision del metodo respeta el minimo de CANALES (Pago Movil Bancrecer 1,5%, minimo Bs 14).
- Hoja: CANALES Pago Movil Bancrecer ENTRA 1,5% min 14; nuevo canal Transferencia Bancrecer ENTRA 0%.
  Gastos bancarios Bancrecer 03/11 y 04/11. SOCIOS_MOV creada: prestamo de Rodolfo Bs 5.738,04 (03/11).

## Apps Script v28.23 + gerencia v4.0 + index v11.7 — build 2026-11-13.1 — Cashea en reportes y lista de precios

- Gerencia: Vendido, utilidad y margen por producto/categoria/vendedor salen NETOS de IVA (VENTAS AG) y de la
  comision de Cashea (AN). Aviso con lo cobrado y lo descontado. "Cobrado en el periodo" usa lo cobrado bruto.
- action=ventas: deducciones {ivaUSD, casheaUSD, brutoUSD}; cada linea trae su bruto en [13]; ventas [14] IVA, [15] comision.
- Lista de precios: tercer modo "Cashea" en el badge de tasa. Monto para la app en $ BCV en grande, Bs con Cashea,
  lista + recargo. En los otros modos la ficha muestra una fila "Con Cashea". WhatsApp con mensaje Cashea.
  En modos BCV y Cashea el monto en $ se ve mas grande.

## Apps Script v28.22 + ventas v15.8 + gerencia v3.9 — build 2026-11-12.1 — redondeo en Bs

- Total en Bs calculado sin redondear antes los dolares a 2 decimales ($3,4545 ya da 3.800, no 3.795).
- Ventas: campo "Cobrado en Bs (solo si se redondeo)". La lista no cambia; se ve "Segun lista" y "Redondeo".
  Las lineas viajan ajustadas (6 decimales) para que margen, nota y factura cuadren con lo cobrado.
- Tope para vendedores: CONFIG B21 REDONDEO_TOPE_PCT (2% si esta vacio). Socios sin tope, igual queda registrado.
  El servidor tambien lo valida.
- VENTAS AR REDONDEO_BS (cobrado - lista). action=redondeos (SOCIO). Gerencia: KPI "Redondeos".
- No aplica en ventas con Cashea ni ventas a socio.

## Apps Script v28.21 + dinero v1.6 — build 2026-11-11.1 — tasa negociada con OB

- Cambio con OB: casilla "Usar otra tasa (negociada con OB)". Solo socios, motivo obligatorio en Notas, maximo 30%
  lejos de la tasa de trabajo. Sin la casilla, todo sigue a la tasa de trabajo.
- MOV_CUENTAS Q TASA_TRABAJO y R DIF_USD: dolares que gana la tienda (+) o le da de mas a OB (-) contra la de trabajo.
- Dinero > OB: la tabla muestra tasa usada, la de trabajo y la diferencia; KPI "Fuera de la tasa de trabajo" del periodo.
- Registrado a mano 11/11: Bancamiga Bs 75.000 (Pago Movil, comision Bs 225) -> OB $75 a tasa 1000 (+$6,82 tienda).

## Apps Script v28.20 + ventas v15.7 + gerencia v3.8 + pdf v1.3 — build 2026-11-10.1 — precio Cashea

- Ventas: interruptor "Venta con Cashea". Cada linea = lista + recargo (CONFIG B18, 30%). Enciende la factura
  (IVA incluido, desglosado) y muestra en grande el monto para la app: total Bs / BCV, en $ BCV, con boton Copiar.
- El vendedor escribe la inicial que pide la app ($ BCV): ve cuanto cobrar en Bs y cuanto financia Cashea.
  "Poner en forma de pago" arma inicial (Pago Movil Bancrecer, cambiable) + Cashea.
- Usar el metodo Cashea sin el interruptor pide confirmacion (se venderia sin recargo).
- Comision Cashea desde CONFIG: B19 % sobre el total (4) y B20 % sobre lo financiado (4).
- VENTAS AP CASHEA_FIN_BCV (lo que Cashea debe liquidar) y AQ CASHEA_RECARGO_PCT.
- Gerencia > Configuracion > Cashea: cambia recargo y comisiones; muestra cuanto queda por cada $100 de lista.
- PDF factura: el desglose Cashea sale en Bs y REF $ BCV (antes salia en dolares de trabajo).

## Apps Script v28.19 + documentos v1.3 — build 2026-11-07.2 — cambiar el cliente de una nota

- POST tipo=cambiar_cliente (solo SOCIO) {idVenta, nuevo:{nombre, rif}, motivo}.
- Mueve VENTAS Z/AA, los CARGO de CXC_MOV de esa venta (y recalcula o borra su $ BCV segun el cliente nuevo).
- Borra la comision de aliado PENDIENTE de esa venta y limpia VENTAS S..V. Si ya estaba pagada, no la toca y avisa.
- Se niega si la nota tiene factura (se anula con nota de credito) o abonos dirigidos a ella.
- Todo queda en la hoja CAMBIOS_CLIENTE (quien, de, a, motivo, comision borrada completa).
- Documentos: boton "Cambiar cliente (error de registro)" en cada nota sin factura, solo socios.

## Apps Script v28.18 + cobros v3.6 + gerencia v3.7 — build 2026-11-07.1 — cuentas por cobrar en $ Ref BCV

- CLIENTES T CUENTA_BCV / U BCV_DESDE. Gerencia > Clientes: "Cuenta en $ Ref BCV".
- Cada nota a credito de esos clientes vale en $ BCV del dia de la venta (CXC_MOV S USD_BCV, T BCV; las viejas se
  calculan con VENTAS AI). Abonos desde la activacion: Bs / BCV del dia (en dolares: dolares x tasa / BCV).
- Por dentro: la nota sigue en dolares de trabajo; se cancela en proporcion. Diferencial cambiario = lo que entro
  (H) - la parte de la nota cancelada. action=cxc_diferencial; Gerencia lo suma al resultado.
- Cobros: saldo, notas, "Pagar esta", vista previa y WhatsApp en $ Ref BCV con Bs al BCV de hoy.

## Apps Script v28.17 + demanda v10.1 — build 2026-11-06.2 — mapa de calor y dos clientes pidiendo lo mismo

- Lo mismo, mismo vendedor, en 15 minutos: ya no se descarta. El servidor responde confirmar:true y la pantalla
  pregunta "¿Es otra persona?"; si si, se guarda (otraPersona:true) y cuenta. Solo el reintento del mismo envio
  (mismo ID) no se duplica.
- Analisis: semanas[0..7], v7, v30, porSemana y calor (peso que se reduce a la mitad cada 10 dias) por producto,
  modelo y sistema; orden por calor. Pantalla: mapa de calor de 8 semanas y ritmo ("3 en 7 dias").

## Apps Script v28.16 + demanda v10.0 — build 2026-11-06.1 — demanda estructurada y analisis

- Reglas de clasificacion en Code.gs (TAG_MODELOS, TAG_PIEZAS, etiquetar_): vehiculo, modelo, sistema, pieza.
- PRODUCTO_TAGS: se crea sola la primera vez con las etiquetas de los ~1.000 productos (FUENTE AUTO, AUTO (generico),
  REVISAR). Para corregir: cambiar la fila y poner MANUAL en FUENTE. reetiquetarCatalogo() rehace las AUTO.
- DEMANDA_NO_ATENDIDA: columnas R..Z (CODIGO, ORIGEN, VEHICULO, MODELO, SISTEMA, PIEZA, VARIANTE, CLAVE, ID_DEMANDA).
  DEMANDA_LISTAS guarda las opciones agregadas con "+ Otro..." (quien y cuando). Freno al doble toque (15 min).
- action=demanda_listas, action=demanda_analisis (por clave, por modelo y por sistema, cruzado con ventas),
  tipo=demanda_estado (PENDIENTE, EN PEDIDO, LLEGO, AVISADO, DESCARTADO).
- boparts_demanda.html v10.0: buscador unico (tu lista + proveedores), clasificacion con listas, nombre armado,
  "ya lo pidieron N veces", pestana Analisis con estados y aviso por WhatsApp.
- Hoja (hecho directo): los 42 registros viejos clasificados; 6 dobles toques marcados DUPLICADO.

## Apps Script v28.15 + cobros v3.5 — build 2026-11-05.2 — cedula corregida = una sola cuenta

- guardarCliente_: si la cedula/RIF cambia, se reemplaza (celda exacta) en CXC_MOV, VENTAS, COMISIONES, APARTADOS,
  DEVOLUCIONES y FACTURAS (cambiarRifEnHistorico_). Antes la deuda quedaba partida en dos cuentas con el mismo nombre.
- Cobros: las cuentas se eligen por nombre + cedula; aviso cuando dos cuentas comparten nombre.
- Hoja (hecho directo): V-12435 -> V-25951184 (78 celdas) y J052141812 -> J-50214181-2 (25 celdas).

## Apps Script v28.14 + cobros v3.4 — build 2026-11-05.1 — abono a una nota en particular

- CXC_MOV columna R APLICA_A. tipo=abono acepta aplicaA (ID_VENTA): nota del cliente, con saldo, sin pasar de lo que
  falta. En el estado de cuenta los abonos dirigidos van primero a su nota (las devoluciones con saldo a favor, a la
  nota devuelta); el resto se reparte a las mas viejas, como antes.
- Cobros: solo se ven las notas que se deben ("Ver pagadas" las muestra). "Pagar esta" en cada nota llena el monto con
  lo que debe; sin elegir nota es abono general. Los ultimos abonos dicen a que nota fueron.

## Apps Script v28.13 + documentos v1.2 — build 2026-11-04.5 — facturar una nota ya hecha

- Documentos: boton "Facturar" (solo socios) en notas sin factura. Pide RIF, nombre, domicilio por partes, correo y
  telefono; emite la factura digital con desglosar:true (base = total / 1,16, IVA = diferencia; se guarda en AF/AG/AH).
- action=documento devuelve la direccion por partes del cliente.
- Hoja (hecho directo): nota 194 sin enlace a la factura de prueba F-000003 (AJ/AK) y FACTURAS fila 2 borrada, para
  poder anularla. CONFIG B12/B13 (contadores de factura y control) en 0.

## Apps Script v28.12 + dinero v1.5 — build 2026-11-04.4 — Cashea como cuenta por cobrar

- CUENTAS columna E TIPO (BANCO / POR_COBRAR). "Bancrecer Empresarial" ahora es "Cashea" (POR_COBRAR); "Bancrecer" es
  la cuenta juridica. Dinero muestra Cashea aparte, marcada "por cobrar", y no la suma al total disponible.
- Hoja (hecho directo): CUENTAS fila 7, CANALES filas 11-12 (punto inactivo pasa a Bancrecer; canal Cashea) y fila 18
  borrada, MOV_CUENTAS fila 6 (saldo inicial Cashea 0), VENTAS nota 398 (inicial a Pago Movil Bancrecer, financiado a
  Cashea) y nota 194 (financiado a Cashea).
- Listas de respaldo de las pantallas sin "Bancrecer Empresarial".

## Apps Script v28.11 + ventas v15.6 + gerencia v3.6 + boparts_clientes.js v1.0 — build 2026-11-04.3 — clientes

- ARCHIVO NUEVO boparts_clientes.js: estados de Venezuela con sus ciudades, region predeterminada, validacion de
  cedula/RIF con digito verificador SENIAT, formulario de direccion por partes.
- CLIENTES: columnas nuevas N ESTADO, O CIUDAD, P SECTOR, Q CALLE, R LOCAL, S REFERENCIA. D DIRECCION se arma de
  las partes ("Calle, Local, Sector, Ciudad, Estado X"); la referencia no entra (no es domicilio fiscal).
- La cedula/RIF se valida en pantalla y en el servidor y se guarda normalizada. RIF J/G/C exige direccion (calle).
- CONFIG B16/B17: region predeterminada (Lara / Barquisimeto), editable en Gerencia > Clientes.
- Ventas: "Nuevo cliente" y la factura digital piden la direccion por partes; lo confirmado en la factura se guarda
  en la ficha. Gerencia: la ficha del cliente edita cedula/RIF, telefono y direccion.

## Apps Script v28.10 + ventas v15.5 — build 2026-11-04.2 — IVA incluido en el precio

- El precio de la lista (x tasa de trabajo) es lo que paga el cliente, se facture o no. Facturar ya no suma 16%:
  desglosa el total. Bs 2.000 = base 1.724,14 + IVA 275,86.
- ventas: total = carrito; baseUSD = total / 1,16; ivaUSD = total - base (VENTAS AF/AG/AH).
- factura_digital: parte del total pagado, base = total / 1,16, IVA = diferencia; renglones sin IVA; centimos de
  redondeo al ultimo renglon (no se inventa descuento).

## Apps Script v28.9 + ventas v15.4 + boparts_pdf.js v1.2 — build 2026-11-04.1 — al publico solo la tasa BCV

- Regla: la tasa de TRABAJO gobierna los precios (USD de lista x trabajo = Bs) y NUNCA se imprime. La tasa BCV es la
  publica: todo documento muestra Bs, la tasa BCV y la referencia en USD = Bs / BCV.
- Nota de entrega y cotizacion en Bs: caja "Tasa BCV", columna REF. $ BCV, "Equivalente: $X · tasa BCV". Los pagos en
  divisas y el saldo a credito se muestran en Bs. La cotizacion en USD no muestra tasa.
- WhatsApp: total con Ref. a tasa BCV; pagos en Bs.
- Reimpresion (Documentos): usa la tasa BCV guardada en la venta (VENTAS col AI).
- Factura digital (modo prueba): los Bs son los de la venta (antes USD x BCV, ~11% menos de lo cobrado). Referencia en
  USD = Bs / BCV. Los pagos en divisas se expresan en Bs a tasa BCV (regla legal): ver con el contador.
- Sin descuento por pago en divisas en ningun documento.

## Apps Script v28.8 + gastos v2.3 + inventario v2.5 — build 2026-11-03.1 — anular gasto y consumo interno

- Code.gs v28.8 (HAY QUE PUBLICAR NUEVA VERSION):
  - tipo=anular_gasto (solo socios): el gasto sale de GASTOS y queda copiado en GASTOS_ANULADOS con quien, cuando y motivo.
    Si lo pago un socio, el PRESTAMO que genero en SOCIOS_MOV tambien se va (copiado). Si era consumo interno, el consumo queda
    ANULADO y la mercancia vuelve al stock. Reintentar no duplica.
  - action=gastos (solo socios): gastos de los ultimos 31 dias con su ID.
  - tipo=consumo_interno (solo socios): hoja CONSUMO_INTERNO (se crea sola), una fila por producto. Gasto al costo con
    PAGADO_POR = INVENTARIO y METODO = Consumo interno: Dinero lo ignora (no sale dinero). Si el consumo es anterior al ultimo
    conteo del producto no se descuenta del stock (el conteo ya lo vio). Producto sin costo = rechazo.
  - calcularStock_: stock = conteo + compras - ventas - consumo interno (campo nuevo `consumido`).
- boparts_gastos.html v2.3: pestanas Registrar / Consumo interno / Anular (solo socios). Bs con 2 decimales.
- boparts_inventario.html v2.5: el stock explica "uso interno -N".

## build 2026-11-02.9 — Dinero v1.4
- Montos en Bs con 2 decimales (antes redondeaba a entero: 52.499,87 se veia 52.500).
- Movimientos con comision muestran el neto que llega (entradas) o el total que sale (salidas).
- Solo cambia boparts_dinero.html; el resto solo sube el build. Code.gs NO cambia (sigue v28.7).

## Apps Script v28.7 + gerencia v3.5 — build 2026-11-02.8 — tasa BCV automatica

- actualizarTasaBCV(): DolarAPI (https://ve.dolarapi.com/v1/dolares/oficial) y, si falla, la pagina del BCV.
  Guarda en CONFIG B10/B11 y en TASAS ("BCV automatica"). Rechaza un salto de mas de 25%.
- instalarTasaBCVAutomatica(): se corre UNA vez desde el editor; deja un disparador cada 2 horas.
- Gerencia: boton "Traer del BCV". La tasa de trabajo no cambia: la sigue fijando un socio, y se mantiene la
  ultima fijada hasta que alguien la cambie (nunca queda en blanco).

## boparts_pdf.js v1.1 + ventas v15.3 + documentos v1.1 — build 2026-11-02.7 — nota de entrega profesional

Un solo modelo (pdfDocumento) para la nota al vender, la cotizacion y la reimpresion: emisor completo, numero,
fecha y hora, vendedor, condicion; recuadros de cliente y de operacion (tasa del dia, moneda); renglones con #,
codigo, cantidad, precio unitario y total en Bs y referencia en USD; forma de pago y saldo a credito; total
destacado y equivalente en USD; condiciones (revision al recibir, cambios y devoluciones 5 dias); firmas de
entregado y recibido conforme; pie con "sin valor fiscal" y pagina N de M en cada pagina. La cotizacion conserva
su moneda (Bs o USD) y su validez de 24 horas. Apps Script: documento devuelve creditoUSD (reimpresion del saldo).

## Apps Script v28.6 + documentos v1.0 + boparts_pdf.js — build 2026-11-02.6 — buscar y reimprimir

- boparts_documentos.html (nueva, grupo Clientes del menu, tambien para el vendedor): busca notas por numero,
  cliente, cedula/RIF, producto o factura; reimprime NOTA y FACTURA desde el servidor; boton Devolucion / cambio
  (socios) que abre Devoluciones con la nota ya cargada.
- boparts_pdf.js (nuevo): datos del emisor y dibujo de factura digital y nota de entrega, compartidos por Ventas y
  Documentos. Domicilio fiscal nuevo (RIF 13/10/2026): Av. Florencio Jimenez Km 7, Local B-1, La Capilla, ZP 3001.
- devoluciones v2.0: ?nota=N la carga sola; enlace a Documentos.
- Apps Script: action=documentos y action=documento.

## Apps Script v28.5 + ventas v15.1 — build 2026-11-02.5 — factura digital en modo preparacion

Adecuacion a la Providencia SNAT/2026/00093 (Gaceta 43.484, 21/10/2026, vigente el 19/04/2027).
- La factura anterior NO era valida: el numero de control lo generaba el sistema (CONFIG B13) y citaba la
  Providencia 2011/0071. Las 3 emitidas fueron pruebas y no se entregaron.
- tipo=factura_digital: el SERVIDOR arma el documento con la venta guardada (renglones, base, IVA, descuento,
  tasa BCV de la venta, pagos) y lo guarda en FACTURAS (columnas Q-U: MODO, SERIE, CORREO, DIRECCION, DOC_JSON).
  Una factura por venta. Valida RIF/cedula, exige domicilio fiscal con RIF J o G, guarda el correo en CLIENTES (M).
- Hoja FISCAL (se crea sola): datos del emisor, actividad economica (pendiente), serie, MODO, IGTF.
  MODO PRUEBA: numero PRUEBA-000001, control "POR ASIGNAR", marca "DOCUMENTO DE PRUEBA - SIN VALOR FISCAL", no
  toca CONFIG ni marca la venta como facturada. MODO IMPRENTA: llama a imprentaEmitir_(), que hoy rechaza; ahi se
  conecta la API de la imprenta que se contrate.
- PDF nuevo con todos los campos de la factura digital (formato de referencia: factura Datanet B038428, imprenta
  SERDIMPRE): serie, numero, fecha y hora de emision, control y fecha/hora de asignacion, actividad economica,
  cliente con domicilio fiscal y correo, renglones con codigo/impuesto/alicuota/descuento, descuento, exento,
  base imponible, IVA, total, metodo de pago, equivalente USD y tipo de cambio BCV, IGTF si aplica, imprenta.
- BOSC es contribuyente ORDINARIO: no es agente de percepcion de IGTF (AGENTE_IGTF = NO).
Pendiente para estar en regla: contratar la imprenta digital (API), notas de credito fiscales, libro de ventas.

## Apps Script v28.4 — LISTA DE PRODUCTOS limpia (02/11)

Hecho directo en la hoja (respaldo completo antes de tocar: hoja RESPALDO_LISTA_2026-11-02):
- Costo Final (H) roto en 190 productos (filas 797-989): la formula tomaba el costo de OTRO producto (ej. ROLINERA
  6006 BENF costo $0,94 marcaba $16,37; el thinner $2,56 marcaba $1,14; 2 filas daban #REF!). Reescrita a
  =F*(1-G) de su propia fila. No se tocaron 4 filas con costo escrito a mano a proposito (796, 856, 937, 938).
- Producto invisible: ATF RON III PAILA (TEAMLUB, $65 / $95) estaba en la fila 2, sin codigo; el sistema lee
  desde la 3. Movido a la fila 1006 con codigo N-261102-01. La fila 2 queda vacia.
- 3 productos al fondo de la hoja (filas 2987-2989: REP986, W51040, PL30) subidos a 1007-1009 con su conteo y
  fotos. Se borraron las formulas sueltas de las filas vacias 1010-2989: un producto nuevo ya no cae en la 2990.
- Columnas del sistema anterior: E "Cant" (stock viejo, nadie lo lee) y J "EN BS" (precio x tasa 1.000 escrita a
  mano) vaciadas y OCULTAS. K "REF" (EN BS / BCV 804,81 escrita a mano): formulas quitadas, se llama ESTADO y solo
  guarda "NUEVO - SIN PRECIO". R3:S4 (TASA y bcv a mano) borradas. Ninguna columna se borro: el sistema ubica
  cada dato por su posicion.
- VENTAS_DETALLE tenia 971 filas y 898 usadas; COMPRAS_DETALLE 999. Se agregaron 3.000 y 2.000 filas.
Codigo: asegurarFilas_() antes de cada escritura en bloque (detalle de venta, compra, apartado, devolucion,
conciliacion): si no caben, agrega filas. El producto nuevo escribe su propia formula de H y no escribe E ni J; leerTasa_ lee CONFIG.
Pendiente: las ventas ya registradas de esos 190 productos conservan el costo equivocado con que se congelaron.

## boparts_sesion.js — build 2026-11-02.4 — menu agrupado (no requiere Apps Script nuevo)

El menu de 13 tarjetas no cabia en el telefono: Lista de precios y Registrar venta quedaban arriba, fuera de la
pantalla, y el panel no se podia desplazar. Ahora el menu lo arma boparts_sesion.js, uno solo para todas:
- Arriba, fijos: Lista de precios, Registrar venta, Mi dia.
- Grupos que se abren con un toque: Clientes (Cobros, Apartados, Devoluciones), Mercancia (Compras, Inventario,
  Fotos, Demanda), Dinero y gerencia (Gastos, Dinero, Gerencia). El grupo de la pantalla actual viene abierto.
- Al vendedor no se le muestran Devoluciones, Dinero ni Gerencia (el servidor igual se los niega).
- El panel se desplaza si no cabe. Para cambiar un modulo de grupo se edita MENU_GRUPOS en boparts_sesion.js.
- Tablas por defecto de CANALES en Code.gs al dia con la hoja (Pago Movil 0,3% min. Bs 14 al enviar, punto
  Bancamiga 2,23875%, "Cargo del banco", punto Bancrecer Emp. apagado). Solo sirven si la hoja se vuelve a crear:
  NO hace falta desplegar Apps Script.

## Apps Script v28.3 + dinero v1.3 — build 2026-11-02.3 — comision minima y "sale por" al mover dinero

- CANALES columna H MINIMO: comision = FIJO + monto x PCT, nunca menos que MINIMO.
- Fila nueva en CANALES: Bancamiga / Pago Movil / SALE / 0,3% / minimo Bs 14 (el banco cobra 0,3%, y por debajo
  de Bs 4.667 cobra Bs 14 fijos: 0,3% de 4.667 = 14, o sea un minimo).
- Mover dinero (cambio con OB, traspaso, retiro, reembolso) pide POR DONDE sale el dinero de la cuenta de origen y
  muestra la comision. MOV_CUENTAS guarda METODO_SALIDA (O) y COMISION_ORIGEN (P). La comision se descuenta de la
  cuenta de origen ademas del monto y queda fija aunque despues cambie la tabla.

## Apps Script v28.2 + dinero v1.2 — build 2026-11-02.2 — saldo inicial en cero o negativo

- SALDO_INICIAL acepta 0 y negativo (servidor y pantalla). Antes exigia mayor que cero.
- Correccion manual en MOV_CUENTAS (02/11): Efectivo USD de 0,01 a 0. OB International: -640,33, saldo al
  CIERRE del 31/10 (la tienda le debe a OB). Se fecho 01/11: el saldo inicial cuenta todo lo de su fecha en
  adelante, y con fecha 31/10 se habrian sumado otra vez los movimientos de ese dia. El pago de Datanet del 02/11
  por Banesco ($22,24) se descuenta despues: OB queda en -662,57.

## Apps Script v28.1 + dinero v1.1 — build 2026-11-02.1 — Banesco es parte de OB International

Banesco es una cuenta de Rodolfo que forma parte de OB International. Decision (opcion A): todo lo que entra o sale
por Banesco se acredita o debita a OB EN DOLARES, a la tasa de cada operacion. El riesgo del bolivar mientras esta
en Banesco es de OB, no de la tienda.
- Hoja CUENTAS, columna D "DE": Banesco (y Zelle/Binance, inactivas) = OB International. Para agregar otra cuenta
  de OB basta con escribir OB International en su columna DE. Sin codigo.
- Las pantallas siguen ofreciendo "Pago Movil Banesco" en Bs (el cliente necesita saber a donde paga) y la
  validacion de moneda sigue igual.
- Dinero: Banesco no sale como cuenta; la tarjeta de OB dice "incluye Banesco". Mover dinero rechaza una cuenta
  que es DE otra ("usa OB International").
- CANALES: OB es una sola via (metodo OB). Zelle (OB), Binance (OB) y Dolares de OB en efectivo: ACTIVO = NO.
- Correccion manual en la hoja (02/11): gasto G20261102-093134-ZTW3 "Datanet Mes Noviembre" entro como USD
  22.239,36; quedo BS, MONTO_USD 22,24, MONTO_BS 22.239.

Ojo: con esta regla, la tasa de trabajo decide cuantos dolares le quedan a la tienda de cada venta por Banesco.
Hay que actualizarla cuando se mueva el mercado.

## Apps Script v28 + dinero v1.0 — build 2026-11-01.1 — bancos con moneda, cuenta con OB y flujo de caja

**Lo que estaba roto.** La hoja MOV_CUENTAS nunca existio: no habia saldo inicial ni traspasos, asi que ninguna
cuenta tenia saldo. El efectivo se guardaba sin cuenta (BANCO vacio) y en ventas viejas sin moneda. Zelle y
Binance figuraban como cuentas de la tienda, pero son cuentas personales de Rodolfo que usa su casa de cambio
(OB International). Gastos dejaba poner cualquier moneda con cualquier metodo (asi entro Bs 9.159 como dolares).

- **Hoja CANALES** (nueva, se crea sola): CUENTA, METODO, SENTIDO (ENTRA/SALE/AMBOS), ETIQUETA, FIJO, PCT, ACTIVO.
  La moneda la pone la cuenta (hoja CUENTAS). Sembrada con lo que hay hoy; las comisiones se copian de METODOS_PAGO.
  `action=metodos&sentido=entra|sale` arma los metodos de cada pantalla desde ahi. Si CANALES falla, sigue
  METODOS_PAGO como antes. METODOS_PAGO NO se borra.
- **CUENTAS**: Zelle y Binance pasan a ACTIVA = NO (no se borran) y nace **OB International** (USD). Se hace solo
  la primera vez que una pantalla pide las cuentas.
- **CAMBIO_OB** en MOV_CUENTAS: Bs de un banco a OB (o al reves) SIEMPRE a la tasa de trabajo. El monto del lado de
  OB lo calcula el servidor. La tasa queda guardada en cada operacion.
- **Validacion**: gastos y pagos a proveedor rechazan un metodo que la cuenta no tiene habilitado para salir y una
  moneda distinta a la de la cuenta ("No se registro: ..."). Si el gasto lo pago un socio, no se valida cuenta.
  La liquidacion de un aliado exige una cuenta de CUENTAS si sale dinero. Las VENTAS no se rechazan por esto: el
  mostrador manda; la pantalla de ventas fija la moneda.
- **`action=dinero`** (solo socios): saldo por cuenta desde su ultimo SALDO_INICIAL, entradas, salidas y comisiones
  por cuenta y metodo, movimientos, cuenta con OB, cuenta de socios y lo que no se pudo asignar a una cuenta. Lee
  VENTAS, CXC_MOV, APARTADOS_MOV, DEVOLUCIONES, GASTOS, CXP_MOV, COMPRAS (contado), LIQUIDACIONES y MOV_CUENTAS.
  No cuenta credito, anticipos ni entregas de apartado (VAP-) para no contar dos veces. Efectivo viejo sin moneda:
  hasta 300 = USD, mas = Bs, marcado "estimado". Las comisiones se calculan con la tabla CANALES (estimadas).
- **boparts_dinero.html v1.0** (nueva): flujo del periodo, saldo por cuenta con Arqueo y Saldo inicial, cuenta con
  OB y sus cambios con tasa, por cuenta y metodo, movimientos, sin cuenta, cuentas por pagar (con proximos
  vencimientos), liquidacion de aliados, cuenta de socios y Mover dinero.
- **gerencia v3.4**: cuentas por pagar y liquidacion de aliados se mudan a Dinero.
- **gastos v2.2**: metodos de salida desde CANALES, moneda fija; "Mover dinero" se va a Dinero.
- **ventas v15.0, cobros v3.3, apartados v1.9**: moneda fija al elegir el metodo; Zelle y Binance (OB) disponibles.
- **devoluciones v1.9**: al devolver dinero se elige por donde sale (antes "pago movil" sin banco).
- **boparts_sesion.js**: `cargarCanales()`, `opcionesDeMetodos()`, `amarrarMoneda()`. Todas las pantallas: tarjeta
  Dinero en el menu y build 2026-11-01.1.

Pendiente conocido: compras v3.1 sigue eligiendo la cuenta de contado de la lista vieja (no valida canal); la
comision FIJO se interpreta en la moneda de la cuenta, pero ventas la suma como Bs (hoy todos los canales en USD
tienen 0).

## Apps Script v27.3 + compras v3.1 — build 2026-10-31.1 — codigo propio y conteos que perdian la fecha

Causa de los "conteos que desaparecen": NO era la compra. En 10 productos alguien borro a mano la celda FECHA_CONTEO
(columna P) de LISTA DE PRODUCTOS; sin fecha el producto salia "sin conteo". Ademas, 17 productos de BENF entraron el
26/10 con codigo "-": para el sistema eran uno solo.
- guardarCompra_: un producto nuevo sin codigo, con "-" o con el codigo de OTRO producto recibe uno unico
  (N-AAMMDD-01...). Un reintento no lo vuelve a crear. La pantalla de compras avisa que codigos se asignaron.
- calcularStock_: si el conteo (O) esta pero la fecha (P) no, la fecha sale del ultimo registro en CONTEOS.
- conciliar: nuevo control 16 (codigo repetido, producto sin codigo, conteo sin fecha).
- Reparacion3.gs (una sola vez): devuelve las fechas, pone codigo a los productos "-"/vacios y a sus lineas de
  compras/ventas/conteos, da codigo nuevo al segundo "339" y borra las filas repetidas sin conteo.

## inventario v2.4 + fotos v9.7 — build 2026-10-30.1 — paginas y categorias

Inventario mostraba los primeros 80 productos y Fotos los primeros 60; el resto solo aparecia con el buscador.
Ahora las dos listas tienen paginas de 40 (Anterior/Siguiente arriba y abajo) y un filtro por categoria que
dice cuantos productos hay en cada una, dentro de la pestana elegida. Cambiar de pestana, categoria o busqueda
vuelve a la pagina 1. Solo cambian las pantallas (no hay que tocar Apps Script); todas llevan el build nuevo.

## Code.gs v27.2 + gerencia v3.3 — build 2026-10-19.1 — totales como fecha, cuentas por pagar por factura

**"Particular" con $7.147.026.000.868.** La venta mandaba el total como texto ("6.03") y la hoja, en
configuracion de Venezuela, lo guardaba como FECHA (6 de marzo) cuando los centavos iban de 01 a 12. Sumado,
una fecha vale ~1.7 billones. Habia 4 ventas asi (filas con 6.03, 5.10, 13.10 y 5.10). Tambien inflaban los
totales de esas ventas en Gerencia. Ahora el total se guarda como numero, toda lectura pasa por
`usdCelda_()` (si es fecha, recupera el monto), `conciliar()` lo detecta y `repararTotalesComoFecha()` lo
corrige de una vez. Las estadisticas de clientes se agrupan por cedula: TALLER DIESEL es un solo cliente.

**Cuentas por pagar.** Un pago mayor que su factura quedaba entero en ella: la siguiente seguia saliendo
completa aunque el saldo ya era menor (INROVEN: saldo $66.55, factura 1489 por $77.05). Ahora lo que sobra
pasa a la siguiente que vence. Cada factura se abre con un toque (monto, pagado, pagos, productos, foto) y
se paga completa o se abona parcial desde ahi, eligiendo la cuenta de donde sale. "Ver pagadas" y "Ver
proveedores al dia" muestran el historial. El pago tiene candado e ID: un reintento no lo duplica.

Instalar: Code.gs (Nueva version) + los 14 archivos del zip a GitHub. Una vez en el editor:
`repararTotalesComoFecha()`.

## Code.gs v27.1 — 14/10/2026 — filtro puesto en una hoja

Una recepcion fallo con *"This operation is not supported on a range with a filtered out row"*. Una hoja
con un filtro activo (filas ocultas) no deja que el script agregue filas. Ahora el error dice en espanol
que hay que quitar el filtro (Datos > Quitar filtro). Y el producto NUEVO de una recepcion no se crea dos
veces si el primer intento fallo despues de crearlo. Solo cambia Code.gs; las pantallas no.

## Code.gs v27 + 11 pantallas — build 2026-09-24.1 — seguridad, disponible, anular venta, cuentas

**Instalar, en este orden:**
1. Apps Script: pegar el Code.gs completo > Guardar > Implementar > Administrar implementaciones >
   lapiz > Version: **Nueva version** > Implementar. La URL /exec no cambia.
2. GitHub: subir los 16 archivos (12 HTML, boparts_sesion.js, version.json, Code.gs, CHANGELOG.md).
3. Despues de probar que la lista de precios muestra "↔ Equivalencia" al buscar un codigo de otra
   marca: despublicar EQUIVALENCIAS (Archivo > Compartir > Publicar en la web > Detener publicacion).
4. Una vez, desde el editor: `repararFechasInvertidas()` (174 fechas del historico con dia y mes al
   reves; queda constancia en la hoja FECHAS_CORREGIDAS). Luego `conciliar()`.

**Seguridad (auditoria #5, #6, #7, #8, #10, #11).**
- El login falla CERRADO: solo un NO escrito a mano en CONFIG!B15 lo apaga. Antes, si CONFIG no se
  leia, todo el mundo entraba como socio sin clave.
- Una sesion por dispositivo (hoja SESIONES): entrar en el telefono ya no saca la computadora. Las
  sesiones abiertas antes siguen valiendo hasta vencer: nadie tiene que volver a entrar el dia del cambio.
- 5 PIN errados bloquean ese usuario 15 minutos. Un PIN nuevo en la hoja lo desbloquea y cierra sus
  sesiones en todos los dispositivos.
- El costo ya no llega al telefono del vendedor por `stock` ni por `nota`.
- La venta se revisa en el servidor ANTES de escribir: sin productos, cantidad o precio invalido,
  total negativo, credito mayor que el total o total fuera de 50%-125% de sus productos = rechazada, y la
  pantalla dice "NO se registro" con el motivo (ya no "no se pudo confirmar"). El costo SIEMPRE sale de
  la hoja; el apartado congela el de la hoja; la devolucion toma precio y costo de la nota original.
- Solo se guardan fotos de Cloudinary; las pantallas pintan fotos pasando por `urlSegura()`.
- El autor de abonos, apartados, pagos a proveedor, liquidaciones y tasa lo pone el servidor.

**Inventario.** `stock` trae APARTADO y DISPONIBLE (stock - apartado). Reservan apartados abiertos o
listos sin vencer, y contra pedido solo cuando ya llego. En Ventas cada linea avisa si se vende mas de
lo disponible; la venta NO se bloquea y queda en SOBREVENTAS. Sin conteo no hay aviso: no se sabe
cuanto hay. Inventario muestra apartado y disponible.

**Dinero.**
- La deuda de un cliente se agrupa por CEDULA: "TALLER DIESEL" y "Taller Diesel Luis" eran dos cuentas
  y la venta a credito comparaba el limite contra la mitad. Las filas sin cedula de un nombre con una
  sola cedula se unen a esa cuenta.
- Ventas: "no se sabe cuanto debe" ya no cuenta como "debe cero": sin saldo confirmado no hay credito.
- Anular venta completa (Devoluciones, solo socios): venta, detalle, deuda y comision juntos, con copia
  en VENTAS_ANULADAS. No anula ventas con factura, con devoluciones ni entregas de apartado. Comision ya
  pagada: queda una negativa que se descuenta en la proxima liquidacion.
- Devolucion: baja la comision del aliado y no deja devolver en pago movil una nota a credito que el
  cliente todavia debe. Liquidacion: la deuda del aliado se busca por cedula, un saldo a favor no se
  toma como deuda negativa, y no se liquida si las comisiones suman cero o menos.
- Gasto con candado y sin duplicar al reintentar. Costeo recuperable: COSTEADA al final, la deuda con el
  proveedor no se duplica y el costo no se promedia dos veces (auditoria #4).

**Flujo de caja: captura desde el 1/10.** Hoja CUENTAS (se edita en la hoja). En Gastos, pestana
"Mover dinero" (solo socios): saldo inicial, traspaso y cambio de moneda (la tasa sale de los montos),
ajuste al contar, retiro/aporte/reembolso de socio (va tambien a SOCIOS_MOV). Hoja MOV_CUENTAS.
Compras de contado: de que cuenta salio, o que socio la pago (queda como prestamo). Liquidacion pide
la cuenta. El reporte de flujo va en la primera semana de octubre, con datos reales.

**Conciliacion.** Compara solo renglones originales (devoluciones y cambios aparte: la nota 81 deja de
salir), cambios con diferencia sin cobrar, numero de nota en las tres hojas, fechas invertidas y fechas
en el futuro.

**Probado:** 53 casos de servidor (sesion, validacion, disponible, anulacion, devolucion, costeo,
movimientos, fotos), los 12 logins en Chromium, 21 casos en las pantallas cambiadas con el servidor simulado, y
`conciliar()` contra la copia de los datos: cero escrituras fuera de CONCILIACION. Revision independiente
de otro agente: 3 fallos ALTA y 3 MEDIA encontrados y corregidos antes de entregar.

## Code.gs v26.1 + ventas v14.8 — build 2026-09-23.1 — segunda venta duplicada, y por que

**Se duplico otra venta el 23/09** (unos aceites Xpeso). A Reinaldo le salio un error y registro otra vez.
Esta vez sin refrescar: el ID en memoria era el mismo, asi que el servidor TENIA que haberla reconocido.

**Causa 1 — la pantalla le ordenaba duplicar.** El error decia *"No se guardo la venta. Reintenta"* y
el codigo lo afirmaba en un comentario: `// La venta NO se guardo`. Pero cuando se pierde la
RESPUESTA (la pagina de error `ppConfig` que se vio en Gerencia el 22), el servidor pudo haber
terminado su trabajo. La pantalla no puede saberlo, y le aseguraba a Reinaldo que no quedo.

Ahora dice: *"No se pudo CONFIRMAR si la venta quedo registrada. Toca Registrar otra vez: si ya habia
quedado, el sistema lo detecta y NO la duplica."* — que es verdad desde v14.7 (el ID se conserva) y
v26.1 (el servidor lo reconoce y lo dice).

**Causa 2 — el candado no vaciaba la hoja.** Ninguna funcion llamaba `SpreadsheetApp.flush()` antes
de soltar el candado: cero llamadas en `guardarVenta_`. Apps Script acumula las escrituras; el
candado no las vacia solo, y Google lo pide explicitamente. Si el segundo intento entra en esa
ventana, busca el ID, no lo encuentra todavia, y escribe la venta otra vez. Se agrego en **los 18
puntos** donde se suelta un candado — no solo ventas: abonos, apartados, costeo, notas, facturas.

**La respuesta de venta ahora trae `repetida`.** `guardarVenta_` ya no duplicaba, pero devolvia el
mismo numero de nota que una venta nueva: la pantalla no podia distinguir "quedo" de "ya estaba".
Ahora dice *"Esta venta YA estaba registrada como nota X. NO se duplico."*

**Probado en Chromium, el caso exacto del 23/09:** el servidor guarda, la respuesta llega rota con la
pagina `ppConfig`, Reinaldo reintenta. Resultado: dos envios con el mismo ID, **una sola venta en la
hoja**, el primer mensaje ya no dice "no se guardo", el segundo dice "YA estaba registrada como nota".

**Orden de despliegue:** `Code.gs` PRIMERO. El mensaje nuevo de ventas promete que reintentar es
seguro, y eso solo es cierto con el servidor v26.1.

---

## Code.gs v26 + cobros v3.2 — build 2026-09-22.4 — tres fallos que mueven dinero

Los tres confirmados en produccion el 22/09, no en teoria.

### 1. El abono no se puede cobrar dos veces
`guardarAbono_` **escribia** el `idAbono` en la hoja y **nunca lo buscaba**. Con mala senal la pantalla
dice "reintenta", el telefono reenvia, y quedaban dos abonos por un pago que entro una sola vez: el
saldo del cliente bajaba el doble.

Y el cliente empeoraba lo suyo: armaba el `idAbono` con la hora **en cada envio**, asi que al
reintentar salia un ID distinto y ningun servidor del mundo habria podido reconocerlo.

Arreglado en los dos lados. El servidor busca antes de escribir, dentro del lock que ya tenia
`doPost`. El telefono fija el ID por **cliente + monto** y lo guarda hasta que el abono se confirma;
si cambia el cliente o el monto es otro cobro y le toca ID nuevo. Caduca a los 15 minutos.
La respuesta trae `repetido`, y la pantalla lo dice: *"Ese abono YA estaba registrado. No se duplico."*

### 2. Entregar un apartado ya no puede duplicar la venta
`entregarApartado_` armaba el `idVenta` con un timestamp. Si el script se caia entre crear la venta y
marcar el apartado ENTREGADO, el reintento no encontraba la marca, entraba otra vez y generaba una
**segunda venta** con otro ID — con su nota y su descuento de inventario. Ahora el ID sale del numero
de apartado (`VAP-AP-0012`), que es unico por definicion: un apartado se entrega una sola vez.

### 3. La comision del aliado se descongela cuando el cliente paga
Una venta a credito con aliado nacia con la comision en `PENDIENTE COBRO` — correcto, para no pagarle
al aliado plata que no entro. Lo que faltaba: **ninguna linea de codigo la sacaba de ahi.** El unico
cambio de estado que existia era a `PAGADA`, al liquidarle, un camino al que estas comisiones nunca
llegaban. El negocio quedaba debiendo comisiones que el sistema jamas mostraba como pagaderas.

Ahora, al quedar la nota **pagada completa**, la comision pasa a `PENDIENTE` y entra a la liquidacion.
Con abono parcial sigue congelada a proposito: si le pagas al aliado y el cliente no termina, pierdes
dos veces.

**Para lo ya registrado:** ejecutar **UNA VEZ** `repararComisionesCobradas()` desde el editor de Apps
Script. Va aparte a proposito — reparar datos historicos dentro de una consulta es justo lo que la
auditoria critica en su hallazgo #12. Se puede correr otra vez sin hacer dano.

**Probado** con hojas simuladas, seis casos: el abono repetido se detecta; uno nuevo pasa; un ID vacio
no bloquea; un CARGO con el mismo texto no se confunde con un ABONO; solo se libera la comision de la
nota pagada completa (la parcial y la ya liquidada no se tocan); y correrlo dos veces libera cero.

---

## build 2026-09-22.3 — ventas v14.7: el ID de la venta sobrevive a un refresco

**Se duplico una venta real hoy 22/09.** Se pego la app de Reinaldo, le dio refrescar, y quedaron dos
ventas. Rodolfo borro el duplicado a mano.

**Causa, verificada en el codigo:** el `idVenta` que evita duplicados vivia en una variable de
JavaScript en memoria. El comentario decia "se mantiene entre reintentos" y era cierto solo dentro de
la misma pagina: un refresco la borraba, la siguiente vez se generaba un ID nuevo y el servidor no
podia reconocer el reenvio. La proteccion cubria "se cayo la senal y reintento solo" y NO cubria "se
pego y refresque", que es el caso que ocurre en la tienda.

**Arreglo:** el ID vive en `localStorage` y aguanta el refresco. **Caduca a los 15 minutos**, porque un
reintento de la misma venta ocurre en segundos: pasado ese rato lo que viene es una venta distinta y
endosarle el ID viejo haria que el servidor devolviera la nota anterior y la venta nueva no quedara
guardada. Perder una venta en silencio es peor que duplicar una que se ve y se borra.

**Aviso al abrir** cuando quedo una venta sin confirmar, con boton **"Es otra venta"** para soltar el
ID a proposito. Es la valvula de escape del parrafo anterior: la decision la toma quien esta en el
mostrador, no el sistema en silencio.

**Probado en Chromium**, los cuatro casos: sin ID previo no aparece el aviso; el ID sobrevive al
refresco; "Es otra venta" lo suelta; un ID de hace 16 minutos caduca y uno de hace 5 no.

**Esto NO cierra el hallazgo #1 de la auditoria.** El servidor sigue dando por terminada una venta si
encuentra su cabecera, sin comprobar que el detalle se haya escrito. Esto cierra el camino por el que
entro hoy.

**Nota de despliegue:** al cambiar el build hay que subir **todos** los archivos, no solo el que
cambio. El `?v=` de cada pantalla y el `BUILD` del modulo tienen que coincidir con `version.json`, o
el aviso de "version nueva" quedaria encendido para siempre.

---

## build 2026-09-22.2 — el modulo de sesion sale de los 12 HTML

**Nuevo archivo: `boparts_sesion.js`.** Sesion, login (markup y CSS incluidos) y el aviso de version
vivian copiados **byte a byte** dentro de cada uno de los 12 HTML — se verifico con SHA-256: los doce
bloques eran identicos. Cualquier correccion habia que hacerla doce veces, y bastaba olvidar una para
que esa pantalla se comportara distinto. Asi nacio el `leerJSON` duplicado que esta manana dejo a
Compras sin lista de productos.

Ahora cada pantalla carga `<script src="boparts_sesion.js?v=2026-09-22.2"></script>` antes de su propio
script. El `?v=` importa: sin el, una copia vieja del modulo en cache se puede emparejar con un HTML
nuevo. **Hay que subir `boparts_sesion.js` junto con los HTML; sin el, ninguna pantalla entra.**

Salen de cada HTML: 1.435 caracteres de CSS del login, 580 de markup y 7.787 del modulo de sesion.
**3.123 lineas menos en total.**

**CORRECCION encontrada al probar — `boparts_gastos.html` nunca pedia sesion al abrir.** Definia
`revisarSesion` y no la llamaba nunca: era la unica de las 12. El login igual aparecia, pero solo
despues de que fallara la primera peticion al script, sin fijar el nombre de quien entro en los
desplegables y sin recargar la tasa al entrar. Ahora llama a `revisarSesion` como las demas.

**Se probaron las 12 pantallas en un navegador real** (Chromium) contra un Apps Script simulado que
**exige token**: las doce muestran el login al abrir, entran con el PIN, guardan la sesion y ninguna
lanza un error de pagina.

**Pendiente, observado en la prueba y NO corregido:** en Gerencia, su propio candado de PIN (`.pinov`,
z-index 9998) tapa el cuadro de login (z-index 900). Viene de antes de estos cambios. Efecto: quien
abra Gerencia como primera pantalla del dia no tiene donde iniciar sesion. Se decide aparte.

**`version.json` ahora lleva contador:** `2026-09-22.2`. Un build con solo la fecha no distingue dos
publicaciones del mismo dia, que era justo el caso de hoy.

---

## build 2026-09-22 — cuatro reportes de Rodolfo (22/09)

**index.html v11.4 — encuadre de la lista de precios.**
Un nombre encadenado con barras (AVEO/CORSA/CRUZE/OPTRA/GRAND VITARA) es UNA sola palabra para el
navegador. `.card-name` tenia `flex:1` sin `min-width:0`, asi que no se podia encoger por debajo de esa
palabra y empujaba el bloque del precio fuera de la tarjeta. Ahora: `min-width:0`,
`overflow-wrap:break-word`, `.card-price` con `flex:0 0 auto` y `white-space:nowrap`, y un `<wbr>`
detras de cada barra (funcion `cortable`) para que la linea corte EN la barra y no parta marcas por la
mitad (antes quedaba EL / ANTRA). Mismo arreglo en el nombre de la hoja de detalle.

**boparts_inventario.html v2.1 — el historial decia "VENTA +2 und".**
En VENTAS_DETALLE una venta se guarda como +2 (dos unidades vendidas) y una devolucion como -2 (la
venta revertida). El historial mostraba ese numero crudo, pero el historial se lee como lo ve el
estante: una venta SACA unidades. Ahora VENTA y DEVOLUCION se muestran con el signo invertido
(venta -2 und en rojo, devolucion +2 und). No cambia ningun calculo: `calcularStock_` ya restaba bien.

**boparts_compras.html v2.8 — no cargaba la lista de productos.**
Habia DOS `function leerJSON` en el archivo. Las declaraciones de funcion se elevan y gana la ultima,
asi que la version del modulo de sesion (la que detecta `d.sesion` y manda al login) estaba muerta y
corria la de abajo, que no sabe nada de sesiones. Con la sesion vencida el script respondia
`{ok:false, sesion:true}`, `cargarProductos` lo tomaba como error generico y la pantalla se quedaba
para siempre con PRODUCTS vacio: al buscar solo aparecia "+ Producto nuevo". Se elimino el duplicado.
El mismo duplicado estaba en apartados (v1.7), demanda (v8.8), devoluciones (v1.6) y gerencia (v2.9).
Ademas el toast de error ahora dice la causa real y se puede tocar para reintentar.

**Las 12 pantallas — la cache deja de ser problema del usuario.**
Cada pantalla lleva `var BUILD` y consulta `version.json` al abrir y cada vez que vuelve al frente. Si
no coinciden, sale una barra naranja con el boton Actualizar, que borra las caches y recarga con
`?v=<timestamp>`. Todo enlace entre pantallas sale con `?v=BUILD`, asi que moverse por el menu ya no
trae copias viejas. Al desplegar hay que cambiar `build` en version.json.

**Las 12 pantallas — el login ya no es un callejon sin salida.**
"Sin conexion con el script" se quedaba fijo para siempre. Ahora reintenta solo 3 veces cada 2,5 s y
despues deja el desplegable tocable para reintentar a mano.

---

Regla: cada vez que se sube un archivo a GitHub o se implementa una versión nueva del Apps Script,
se agrega una línea aquí. Si un cambio requiere subir varios archivos juntos, se listan juntos.
Los nombres de archivo nunca cambian (el nav y los favoritos dependen de ellos); la versión va
en el comentario del encabezado de cada HTML y en la cabecera de `Code.gs`.

## Compatibilidad actual

| Archivo                 | Versión | Requiere Apps Script |
|-------------------------|---------|----------------------|
| index.html              | v11.3   | **v25**              |
| boparts_tareas.html     | v1      | **v25**              |
| boparts_ventas.html     | v14.4   | **v25.1**            |
| boparts_cobros.html     | v2.7    | **v25**              |
| boparts_compras.html    | v2.7    | **v25**              |
| boparts_gastos.html     | v1.8    | **v25**              |
| boparts_fotos.html      | v9.3    | **v25**              |
| boparts_demanda.html    | v8.7    | **v25**              |
| boparts_gerencia.html   | v2.8    | **v25**              |
| boparts_apartados.html  | v1.6    | **v25**              |
| boparts_devoluciones.html| v1.5   | **v25**              |
| boparts_inventario.html | v2.1    | **v25**              |
| boparts_reportes.html   | —       | **SE ELIMINA** (lo reemplazo gerencia) |
| Code.gs (Apps Script)   | v25.1   | —                    |

Deployment ID (no cambia): `AKfycbwSOG2btzrvEt-VklzXY8_LlYlkT2nGACRNK2gt61t3gDRs8ZDsmUFRhN99teDTKIlsSg`

Para volver atrás:
- HTML: GitHub → History del archivo → commit anterior → descargar → subir de nuevo.
- Apps Script: Implementar → Administrar implementaciones → lápiz → elegir la versión anterior → Implementar.

---

## v25.1 / ventas v14.4 — 2026-09-21 · Reinaldo no podía vender

**URGENTE. Desde que se encendió el login, ningún vendedor podía registrar una venta.**

El permiso de cada POST se calculaba mirando el campo `tipo`. La venta es la única operación que
**no manda `tipo`**: el servidor la reconoce por `data.vendedor`. Así que el control de permisos no
la encontraba en la tabla, y la regla de "lo desconocido es solo para socios" — que es correcta — la
mandaba a SOCIO. Un socio pasaba igual, por eso las pruebas de Rodolfo trabajando solo salieron bien
y el error solo apareció el lunes, cuando Reinaldo entró con su PIN de vendedor.

Dos reglas para reconocer la misma cosa, escritas en dos lugares distintos. Cuando se separaron,
nadie se enteró hasta que hubo un cliente esperando en el mostrador.

- `claveDePost_()` ahora reconoce exactamente lo mismo que el despacho de `doPost`. Una sola función.
- `boparts_ventas.html` además manda `tipo:'venta'`. **El servidor se corrigió también**, así que un
  teléfono con la pantalla vieja en caché funciona igual: no hay que correr a actualizar los teléfonos.
- **Efecto secundario que conviene saber:** recién ahora se aplica de verdad "el vendedor es quien
  inició sesión". Antes esa línea nunca corría para las ventas, porque dependía de la misma clave.

Auditados los 11 archivos: la venta era el único POST sin `tipo`.

### Y la hora de "Abrí la tienda" decía *Sat Dec 30 1899*

Se escribía `"08:05"` y la hoja lo convertía sola en un **valor de hora**, que por dentro es una fecha
del 30/12/1899. Al leerla de vuelta salía la fecha completa en pantalla.

Arreglado por los dos lados: al escribir se fuerza la celda a texto, y al leer, si vino como fecha,
se vuelve a `HH:mm`. **Las filas que ya quedaron mal también se ven bien**, sin tocar la hoja.

## index v11.3 — 2026-09-21 · Un refresco fallido no puede dejarte sin precios

Reinaldo (o tú) tiene la lista en pantalla, Google se pone lento, toca **Reintentar**, y se queda con
la pantalla en blanco en pleno mostrador. Eso era culpa del diseño, no de Google: `Reintentar`
**descartaba la lista guardada antes de pedir la nueva**. Si la nueva no llegaba, no quedaba nada.

- La lista guardada ya no se tira nunca. Si el servidor no responde, se muestra igual, con una banda
  naranja arriba: *"Estos precios son los guardados en el teléfono"*. Se puede seguir atendiendo.
- El cartel de error solo aparece cuando de verdad no hay nada que mostrar.
- **25 segundos en vez de 12, y un reintento automático.** Un Apps Script frío con 400+ productos pasa
  de 12s más seguido de lo que parece.
- **El sello de versión también mentía, de otra forma.** El número salía igual de la lista guardada en
  el teléfono, que puede ser de hace días: la pantalla podía decir "script v21.4" teniendo un v25
  desplegado. Ahora, cuando el número viene de la lista guardada, dice **`v21.4 (guardado)`**.
  Sin esa marca, es lo que contestó el servidor en ese momento.

## v25 + tareas — 2026-09-19 · Medir el trabajo, no la sensación

**Archivo nuevo: `boparts_tareas.html` ("Mi día").** Y dos hojas nuevas: `TAREAS` y `TAREAS_DIA`.

### La idea de fondo
Una tarea que se marca a mano mide una sola cosa: si la persona dice que la hizo. Por eso las tareas
tienen **tres tipos distintos, a propósito**, y no valen lo mismo:

| Tipo | Cómo se comprueba | Se puede inflar |
|------|-------------------|-----------------|
| **Se cuenta sola** | Sale de lo que ya se registró en el sistema: fotos nuevas en FOTOS_LOG, conteos, demanda, ventas. **No tiene botón.** | No |
| **Con enlace** | Pide el link de la publicación. Sin link, no hay cumplimiento. | Difícil |
| **Se marca a mano** | Un botón. Solo para lo que no deja rastro, como abrir la tienda. | Sí |

En "Cargar 10 fotos" no hay nada que marcar: Reinaldo sube fotos desde Cargar Fotos y la barra sube sola.
Si dejara marcarse a mano, el número dejaría de medir algo.

### Los tres marcadores, separados
En Gerencia, sección **Tareas · quién cumple**:

1. **Cumplimiento** — de lo que se le pidió, cuánto hizo. En %. Cuenta **todos los días del período**,
   incluidos los que no se hizo nada; si solo contara los días trabajados, quien no vino daría 100%.
2. **Volumen** — el trabajo crudo, sin convertir a nota: fotos, conteos, ventas, demanda, publicaciones.
3. **Iniciativa** — tareas propias (lo que nadie mandó) y metas superadas.

**No hay un número único, y no lo va a haber.** Un promedio entre "cumplió sus tareas" y "vendió mucho"
no significa nada: son cosas distintas y hay que poder verlas separadas para decidir. Alguien puede
cumplir todo y no vender; otro puede vender mucho y no tocar el catálogo. Eso es justo lo que hay que ver.

### Lo que puede hacer cada quien
- **El empleado** (Mi día): ve sus tareas de hoy, marca las que se marcan, pega enlaces, ve su avance,
  y anota **tareas propias** — lo que hizo por su cuenta. Esas no suman al cumplimiento: se miden aparte.
- **Los socios** (Gerencia): ven los tres marcadores por persona, **asignan tareas nuevas** (a todos o a
  una persona, diarias / lunes a viernes / una vez, con meta) y **quitan** las que ya no aplican.
  Quitar apaga, no borra: el histórico de lo que se cumplió tiene que seguir teniendo sentido.

### Lo que NO hace todavía
- No está atado a dinero. Ninguna cifra de aquí toca comisiones ni pagos. Eso se decide después,
  cuando haya dos o tres meses de historia y se vea si los números son justos.
- La foto de apertura sigue por WhatsApp, como quedamos. Aquí solo queda la hora.
- Volver a marcar "Abrí la tienda" **no cambia la hora original**: la primera marca es el dato.

### Corrección aparte
`VERSION_SCRIPT` seguía en **v21.4** mientras el encabezado del `Code.gs` decía v24. El sello que sirve
justamente para saber qué hay desplegado estaba mintiendo, así que el menú mostraba "script v21.4" para
un script v24. Corregido, y de aquí en adelante se cambia junto con el encabezado.

### Cambios menores en todas las pantallas
Las 11 pantallas ganan la tarjeta **"Mi día"** en el menú. Solo eso: nada más cambió en ellas.

---

## ventas v14.1 / apartados v1.5 — 2026-09-18 · El bloqueo de persona, para todas las pantallas
En v14 el selector solo se fijaba en `ventas.html`. En apartados seguía diciendo "Seleccionar...".

Ahora lo hace el módulo compartido, así que vale igual en las ocho pantallas que preguntan quién hace la
operación (vendedor, quién recibe, quién cuenta, quién registra).

Regla: **solo se toca un desplegable que ya ofrece ese nombre.** Por eso el de "Autoriza" de devoluciones,
que solo lista a los socios, no se fuerza con un vendedor que no tiene permiso para autorizar.

Con el login apagado nada de esto ocurre: los desplegables siguen libres, como siempre.

## ventas v14 / apartados v1.4 — 2026-09-18 · Bloque D, parte 2 (2 de 3): se va el CSV de CLIENTES
**boparts_ventas.html v14 · boparts_apartados.html v1.4** — requieren Apps Script v21.4

Las dos pantallas que leían el CSV publicado de **CLIENTES** — cédulas y teléfonos de todos los clientes en
una URL pública — ya no lo hacen. Piden `action=clientes` y `action=productos` al script.

- **El token se agrega en un solo lugar.** Se envuelve `fetch` y se le pone a toda llamada al script, GET o
  POST. En una pantalla con veinte llamadas no hay forma de olvidarlo en una.
- **Con sesión activa, el vendedor es quien inició sesión.** En `ventas.html` el selector se fija y se bloquea.
  Hasta ahora cualquiera podía registrar una venta a nombre de Reinaldo cambiando un desplegable, y eso
  contamina las comisiones y el reporte por vendedor. El servidor también lo impone.
- El costo se sigue leyendo para la línea de venta cuando quien vende es socio; cuando es vendedor, no viaja
  al teléfono y lo pone el servidor al guardar (v21).
- Ambas muestran `app · script` en el menú.
- `ventas.html` guarda la lista en el teléfono (`boparts_prod_v14`), así que se puede seguir vendiendo
  mientras el script tarda.

Con esto, las hojas que faltan por migrar son **LISTA DE PRODUCTOS** (compras, fotos, devoluciones) y
**CATALOGO_PROVEEDORES** (demanda).

## index v11.1 — 2026-09-19 · El selector de tasa pasa al encabezado
En v11 el selector quedó al final de la lista: para cambiar de modo había que recorrer 400 productos.
Ahora vive donde antes salía el número de la tasa.

- El badge del encabezado dice **Tasa**, y **Tasa · BCV** (resaltado) cuando se está dando precios a BCV.
  Así el modo activo se ve siempre, sin bajar.
- Al tocarlo se abre una ventana con las dos opciones, cada una con un ejemplo hecho con las tasas
  reales del día: *"Dólares — tasa de trabajo 1.000: $10,00 son Bs 10.000"* /
  *"BCV — esos mismos Bs 10.000 a tasa BCV 846,51: $11,81"*. No hay que adivinar cuál es cuál.
- Al elegir, la ventana se cierra sola y la lista se repinta.
- Si todavía no hay tasa BCV cargada, la opción aparece apagada y dice quién la carga.
- **Se eliminó el editor de tasa local** (`applyTasa`), que ya estaba muerto desde que la tasa se
  sincroniza desde Gerencia. Era una vía de escape para que un teléfono diera precios con una tasa
  distinta a la del sistema.
- Sigue intacto lo importante: `motoauto_tasa` (la tasa que lee Registrar Venta) no se toca.

## index v11 — 2026-09-19 · Dar precios en Dólares o en BCV
Interruptor en la lista de precios: **Dólares** (como siempre) o **BCV**.

**Los bolívares no cambian nunca.** Lo único que cambia es en qué dólar se expresa ese mismo precio:

| Modo | Dólares | Bolívares |
|---|---|---|
| Dólares | $8,00 | Bs 8.000 |
| BCV | $9,45 | Bs 8.000 |

La cuenta es `Bs ÷ tasa BCV`. El número es más alto porque quien paga con un dólar valorado a BCV necesita
más dólares para cubrir los mismos bolívares.

**Es solo presentación.** No toca `motoauto_tasa`, que es la tasa de trabajo que lee Registrar Venta. Si la
tocara, el modo de dar precios se colaría en el registro de ventas, las comisiones y el margen.

Para que nadie cotice en el modo equivocado:
- El interruptor va arriba, grande, y dice debajo qué tasa está usando
- Cada precio en la lista lleva la marca **BCV** al lado
- El detalle dice "Dólares a BCV" en vez de "Dólares"
- El mensaje de WhatsApp dice *"Equivalente en divisa a BCV"*, y no promete el precio preferencial por pagar
  en dólares, que en ese modo sería falso

El modo se recuerda entre aperturas. Si no hay tasa BCV cargada en Gerencia, el botón no deja pasar y lo avisa.
La tasa BCV llega por `action=config`, que ya se pedía.

## fotos v9.2 — 2026-09-19 · El botón Subir parecía no hacer nada
Sí hacía: seleccionaba el producto y abría su panel. Pero el panel está **debajo** de la cola, y con 446
productos sin foto quedaba a cientos de filas de distancia, fuera de pantalla. Desde el teléfono se veía
como un botón muerto.

Ahora, al elegir un producto, la cola se esconde y la pantalla sube. Al cerrar el producto, la cola vuelve
y se repinta ya sin él.

**Por qué no lo detectaron las pruebas:** llamaban a la función directamente en vez de hacer clic en el botón,
así que comprobaban el estado y nunca si eso se veía. La prueba ahora hace clic de verdad.

## v24 / fotos v9.1 / gerencia v2.7 — 2026-09-19 · Quién trabajó el catálogo, y rendimiento por persona

### Cargar Fotos: la cola de trabajo
Pestañas **Sin foto · Solo 1 · Con foto · Todos**, con el contador arriba:
*"312 de 798 productos con foto · 486 sin ninguna · 94 con una sola"*.

"Sin foto" es la cola: se abre, se sube, y el producto **desaparece de la lista al instante**. "Solo 1" es una
cola distinta y vale la pena: un producto con una sola imagen se ve pobre en la lista de precios y en
Mercado Libre.

### FOTOS_LOG
Hasta ahora una foto se escribía en la fila del producto y **no quedaba rastro de nada**: ni quién, ni cuándo.
Ahora cada carga deja fecha, hora, producto, quién, y — lo que importa para medir — cuántas fotos son
**nuevas** y cuántas **reemplazan** una que ya estaba. Para medir trabajo sobre el catálogo cuenta lo nuevo,
no lo que se volvió a subir.

### Rendimiento por persona (Gerencia)
Nada de esto son datos nuevos. `VENTAS_DETALLE` guarda el vendedor en cada línea desde el v8 y nadie lo
miraba. Por persona y por período:

- Vendido, utilidad y **margen** · ventas (no líneas), ticket promedio y productos por venta
- Fotos nuevas, conteos hechos (y cuántos con diferencia), demanda registrada

**Tres bloques separados a propósito, sin puntaje único.** Un número solo se manipula solo: la persona
encuentra la métrica más barata y llena el puntaje con esa.

El margen va marcado cuando baja de 20%: es lo que separa vender de despachar. Dos personas con el mismo
total vendido pueden dejar utilidades muy distintas.

`action=ventas` devuelve ahora también conteos, demanda y fotos del período, para no pedir lo mismo dos veces.

## v23 / inventario v2 — 2026-09-19 · Ficha del producto y cambio de precio con registro
**Code.gs v23 · boparts_inventario.html v2**

Inventario queda partido en dos pestañas, como compras:

- **Contar** — la de siempre, para el vendedor. Cuenta a ciegas, sin ver cuánto debería haber.
- **Producto** — solo socios (sesión de socio, o el PIN si el login está apagado).

### Lo que trae la ficha

- **Stock explicado**, no solo el número: *contado 8 el 17/09 · recibidas +5 · vendidas −1*. Si el número no
  cuadra con el estante, ahí se ve dónde se rompió.
- **Costo bloqueado.** Solo se cambia costeando una compra, como hasta ahora.
- **Precio de venta editable.** Es la primera vez que se puede cambiar un precio sin abrir la hoja a mano.
  Hasta hoy las únicas formas eran editar `LISTA DE PRODUCTOS` o costear una compra de ese producto.
- **Margen en vivo mientras escribes.** Si el precio queda bajo el costo, lo dice antes de guardar y calcula
  cuánto se pierde por venta; pide confirmación aparte. Si el margen baja de 15%, avisa que revise si cubre la
  comisión del punto.
- **Historial completo**: ventas, devoluciones, compras, conteos y cambios de precio, en una línea de tiempo.

### Cada cambio de precio queda registrado

Hoja **`PRECIOS_LOG`**: fecha, hora, código, producto, precio anterior, precio nuevo, quién lo cambió, motivo,
costo al momento y los dos márgenes.

Esto es la mitad del valor de la pantalla. Hasta ahora un precio cambiaba sin dejar rastro: cuando el margen de
un producto se moviera raro dentro de tres meses, no había forma de saber si fue el costo o alguien que tocó el
precio. Ahora el historial del producto lo muestra.

Al ponerle precio a un producto marcado como `NUEVO - SIN PRECIO`, la marca se quita sola.

## v22.1 — 2026-09-19 · Las notas de la hoja salían como métodos de pago
El archivo que se pasó para llenar `METODOS_PAGO` traía las explicaciones de cada columna **en la misma hoja**,
debajo de los datos. Al pegarlo completo, esas filas quedaron con texto en la columna LABEL, y el lector las
tomaba por métodos: en la pantalla de venta aparecían *"Estos son EXACTAMENTE los métodos…"* y
*"PCT comisión porcentual…"* como si fueran formas de pago.

Un método de pago real tiene **METODO y MONEDA**. Una nota solo tiene texto en la primera columna. Ahora se
exigen los dos, así que cualquier fila suelta en esa hoja se ignora en vez de ensuciar la venta. También se
descartan las etiquetas de más de 60 caracteres y las monedas que no sean USD o BS.

Mismo criterio en el respaldo de `ALIADOS`: sin porcentaje no es un aliado.

Conviene borrar igual esas filas de la hoja, aunque ya no molesten.

## gerencia v2.6 / ventas v14.2 — 2026-09-19 · Liquidación de aliados (parte 2: pantallas)

**En la ficha del cliente** (Gerencia → Clientes) hay ahora tres campos más: Aliado Sí/No, Comisión % y
Su negocio. Un aliado marcado lleva su chip dorado con el porcentaje.

No deja marcar como aliado a quien no tiene cédula. **La cédula es lo que une su comisión con lo que debe**;
sin ella la liquidación no puede cruzar las dos cuentas y pagaría de más.

**Sección "Liquidación de aliados"**, arriba de Clientes. Por cada uno:

- Comisiones cobrables, con cuántas ventas
- Pendiente de cobro aparte, cuando la venta fue a crédito y el cliente todavía no paga
- La mercancía que se llevó, en rojo y restando
- El neto: verde si hay que pagarle, rojo si te debe

El botón dice lo que va a pasar: *"Liquidar y pagarle $17.00"* o *"Aplicar $10.00 a su deuda"*. Pide confirmación
con el desglose antes de tocar nada. Si alguna comisión es anterior a la v22 y se convirtió con la tasa de hoy,
lo avisa: ese monto es aproximado.

**ventas v14.2** deja de tener los métodos de pago y los aliados escritos por dentro: los pide con
`action=metodos`. Los métodos salen de `METODOS_PAGO` y los aliados de `CLIENTES` con ALIADO = SI. Agregar un
banco o un aliado deja de ser un cambio de código. Si el script no responde, se queda con lo que ya tenía y la
venta se puede hacer igual: nunca se deja al vendedor sin métodos de pago.

La venta manda ahora la cédula del aliado, que es con lo que el servidor busca su ficha y su porcentaje.

## v22 — 2026-09-19 · El aliado es un cliente más (parte 1: servidor)
**Code.gs v22.** Todavía sin pantallas: se instala y no cambia nada visible.

`CLIENTES` gana tres columnas — **J ALIADO (SI/NO) · K COMISION_PCT · L NEGOCIO** — y se crean solas al
desplegar. Con eso, el aliado deja de ser una lista aparte: es una fila de clientes, con su cédula.

**El problema que esto resuelve.** Cuando un aliado se llevaba mercancía a crédito, esa deuda quedaba en
`CXC_MOV` a nombre del cliente y su comisión en `COMISIONES` a nombre del aliado. Dos registros que nadie
cruzaba: se le podía pagar la comisión completa a alguien que debía mercancía y nada avisaba.

- **El porcentaje lo pone el servidor**, leído de `CLIENTES` al guardar la venta. Lo que mande el teléfono se
  ignora, así que no se puede alterar desde el navegador — y no hace falta mandárselo al teléfono de un
  vendedor. `action=clientes` se lo entrega en blanco a quien no es socio.
- **Sin autocomisión**: si el aliado de la venta es el mismo cliente que compra, no se genera comisión.
- **`COMISIONES` gana `COMISION_USD`** (columna N). La comisión se guardaba solo en Bs y la deuda está en USD;
  sin ese dato, restar una de otra dependía de la tasa del día en que se liquida, no de la de la venta. Las
  comisiones viejas se convierten con la tasa actual y la pantalla las marcará como aproximadas.
- **`action=liquidacion`** — por aliado: comisiones cobrables, lo que está pendiente de cobro, su deuda y el
  neto a pagar.
- **`tipo=liquidar_aliado`** — marca las comisiones PAGADA, abona la deuda con método **COMPENSACION** y deja
  constancia en la hoja `LIQUIDACIONES`.

**Por qué COMPENSACION y no un abono normal:** ese dinero no entró. Si entrara como cobro, el día que concilies
la caja te sobraría ese monto sin explicación.

**Una comisión de una venta a crédito no se liquida** mientras el cliente final no pague — queda como
`PENDIENTE COBRO` y se muestra aparte. Pagarla sería adelantarle dinero al aliado sin haberlo decidido.

Si el aliado debe más de lo que ganó, no se le paga nada y el saldo en contra se arrastra al siguiente ciclo.

Mientras no haya ningún cliente marcado como aliado, se sigue usando la hoja `ALIADOS` para que nada se rompa
al instalar. Esa hoja queda obsoleta en cuanto marques a Luis y a David en `CLIENTES`.

## gerencia v2.5 — 2026-09-19 · Relación de gastos, línea por línea
Gerencia mostraba el total de gastos del período y la barra por categoría, pero no **qué** se gastó. Y esa es
la vista que sirve para revisar.

El detalle ya venía en la respuesta del script desde v12 — fecha, categoría, descripción, monto USD, monto Bs
y quién pagó — y la pantalla solo lo sumaba. No hizo falta tocar el backend.

Ahora, debajo de la barra por categoría: cada gasto con su descripción, fecha, categoría y quién lo pagó,
ordenados del más reciente al más viejo, con el total arriba.

## v21.6 / compras v2.6 — 2026-09-19 · Una recepción reenviada ya no se duplica
Mismo fallo que se corrigió en ventas con v20, que quedó fuera en compras: el `idCompra` se generaba nuevo en
cada pulsación del botón, así que un reintento tras un fallo de red entraba como recepción distinta.

Duplicaba más de lo que parece:
- la recepción y sus líneas — y con ellas el stock, que suma las compras;
- **los productos marcados como NUEVOS se volvían a crear en LISTA DE PRODUCTOS**, ensuciando el catálogo con
  códigos repetidos. Eso es lo que costaba más limpiar después.

- **compras v2.6**: el ID se conserva mientras no se empiece una recepción nueva. El botón "Nueva recepción"
  es lo único que lo renueva.
- **Code.gs v21.6**: si ya existe una recepción con ese ID, no escribe nada y devuelve lo de la primera vez.
  La app lo dice en pantalla en vez de callarse.

Con 9 casos de prueba, incluido el de un envío que falla por red y se reintenta.

## Bloque D, parte 2 completa — 2026-09-18 · Ninguna pantalla depende ya de una hoja publicada
**Code.gs v21.5** + las once pantallas.

Con esta tanda, **ningún HTML lee un CSV publicado**, salvo EQUIVALENCIAS en la lista de precios, que no
tiene nada sensible y sirve de respaldo si el script no responde.

| Pantalla | Qué cambió |
|---|---|
| index v10.3 | el token también viaja en `action=config`; antes la tasa no cargaba con el login encendido |
| compras v2.5 | productos por `action=productos` |
| devoluciones v1.4 | productos por `action=productos` |
| demanda v8.6 | catálogo de proveedores por `action=catalogo` |
| fotos v9 | productos por `action=productos`, y **la fila la dice el script** |
| gastos v1.7 · cobros v2.6 · inventario v1.4 | no leían CSV; se les agregó el login |
| gerencia v2.4 | con el login encendido, un socio que ya entró **no tiene que meter dos claves** |

**Lo de fotos merece una nota.** Calculaba la fila de cada producto contando filas del CSV. La respuesta del
script omite las filas sin producto, así que esa cuenta se habría corrido y una foto podía caer en otro
producto. Ahora `action=productos` devuelve el número de fila real y la app no adivina nada.
**Requiere el script v21.5**: con el v21.4, fotos guardaría en la fila equivocada.

**Gerencia y las dos puertas.** Tenía su propio PIN en el navegador. Con el login encendido, un socio que ya
inició sesión entra directo; a un vendedor que se meta por la URL, el servidor le niega cada dato igual, que
es donde debe negarse. Con el login apagado, ese PIN sigue siendo la única puerta y se pide como siempre.

Pendiente para cerrar el bloque D:
1. Borrar `boparts_reportes.html` del repo — es el único que todavía lee el CSV de VENTAS.
2. Despublicar LISTA DE PRODUCTOS, CLIENTES, CATALOGO_PROVEEDORES, VENTAS, CONFIG, METODOS_PAGO, ALIADOS
   y DEMANDA_NO_ATENDIDA. Queda publicada solo EQUIVALENCIAS.
3. Poner `CONFIG!B15 = SI` y probar con los tres usuarios.

## v21.4 / index v10.2 — 2026-09-18 · Saber qué versión está corriendo
Dos veces esta noche un error se vio igual que un fallo de código cuando en realidad era un archivo sin subir
o sin desplegar. Ahora se ve de un vistazo:

- **Code.gs v21.4**: cada respuesta del script trae el campo `v` con su versión.
- **index.html v10.2**: el menú (botón ☰) muestra `app v10.2 · script v21.4`, y el cuadro de error también.
  Si el menú dice `script v21.2`, lo que falta es **Implementar → Nueva versión**, no una corrección.

Recordatorio de instalación: en Apps Script, **Ctrl+S no despliega**. Guardar cambia el editor; la app web
sigue sirviendo la versión anterior hasta que se hace Implementar → Administrar implementaciones → lápiz →
Versión: **Nueva versión** → Implementar.

## v21.3 / index v10.1 — 2026-09-18 · Corrección: celdas con tipo
`(q[0] || "").trim is not a function` al abrir la lista de precios con index v10.

El CSV publicado entregaba **todas** las celdas como texto. La hoja las entrega con su tipo real: un código
como `1021` llegaba como número, y `.trim()` no existe en un número. Reventaba antes de pintar un solo producto.

- **Code.gs v21.3**: `action=productos` y `action=catalogo` convierten cada celda a texto antes de responder,
  igual que hacía el CSV. Las fechas salen como `dd/MM/yyyy`.
- **index.html v10.1**: además convierte a texto de su lado, por si un teléfono se queda con una versión
  anterior del script.

Esto aplica a las cinco pantallas que faltan por migrar: ninguna va a ver el problema.

## v21.2 / index v10 — 2026-09-18 · Bloque D, parte 2 (1 de 3): la lista de precios deja el CSV
**Code.gs v21.2 · index.html v10**

- `action=quienes` devuelve los nombres activos para el desplegable del login. Es la **única** acción que no
  exige sesión, porque hace falta antes de tener una. No entrega PIN, ni hash, ni token.
- **index.html v10** ya no lee el CSV publicado de LISTA DE PRODUCTOS: pide `action=productos` al script.
  Con esto esa hoja puede dejar de estar publicada en cuanto las otras cinco pantallas también migren.
- Incluye el **módulo de sesión** que va idéntico en todas las pantallas: pantalla de login, token guardado
  12 h en el teléfono, y cuando el token vence manda al login en vez de mostrar un error técnico.
- Mientras `CONFIG!B15 = NO`, **el login no aparece nunca** y la pantalla funciona como siempre.
- Si el script no responde, la pantalla **no se queda trancada en el login**: sigue con la caché.
- EQUIVALENCIAS se sigue leyendo por CSV a propósito: no tiene nada sensible y sirve de respaldo.
- La caché local cambió de nombre (`boparts_prod_v10`), así que el primer arranque de cada teléfono baja la
  lista de nuevo.

## v21.1 — 2026-09-18 · Métodos de pago y aliados, desde la hoja
**Code.gs v21.1.** Sin cambios en ningún HTML todavía (lo consume `boparts_ventas.html` en la parte 2).

Los métodos de pago y los aliados estaban escritos **dentro** de `boparts_ventas.html`: agregar un banco o
corregir la comisión de un punto obligaba a editar el archivo y subirlo. Peor: una comisión equivocada no da
error, solo calcula mal el NETO de cada venta sin que nadie lo note.

- `action=metodos` los devuelve desde las hojas **METODOS_PAGO** (LABEL, METODO, BANCO, MONEDA, FIJO_BS, PCT,
  CREDITO, ACTIVO) y **ALIADOS** (ID, NOMBRE, NEGOCIO, PCT, ACTIVO).
- Si la hoja está vacía, se llena con **exactamente** los valores que hoy están en `ventas.html` v13.3.
  El día que se instala, nada cambia.
- Si la hoja existe con **otras columnas** (las heredadas, que ya nadie leía), no se interpreta: se usan los
  valores de siempre y la respuesta trae un aviso. Leer columnas equivocadas sería peor que no leer.
- `ACTIVO = NO` saca un método o un aliado de la pantalla sin borrar su historia.
- El orden de las filas es el orden en que salen en la pantalla de venta.

## v21 — 2026-09-18 · Bloque D, parte 1: identidad en el servidor
**Code.gs v21.** Sin cambios en ningún HTML. La operación sigue exactamente igual hasta que se active.

**Interruptor: `CONFIG!B15`.** `NO` (o vacío) = sistema abierto, como hasta hoy. `SI` = exige sesión.
Es una celda de la hoja, no código: si algo falla en plena venta, se escribe `NO` y todo vuelve a
funcionar en segundos sin volver a desplegar.

Qué trae:
- **Hoja `USUARIOS`** — NOMBRE, ROL (SOCIO/VENDEDOR), ACTIVO, PIN_NUEVO, PIN_HASH, TOKEN, TOKEN_VENCE,
  ULTIMO_ACCESO. Los PIN se escriben en claro en `PIN_NUEVO` y el script los convierte a hash y borra
  el texto. El PIN nunca queda guardado en ninguna parte, ni en el código ni en la hoja.
- **`tipo:'login'`** — valida usuario y PIN y devuelve un token que vale 12 horas.
- **Rol mínimo por acción, verificado en el servidor.** Lo que no está en la tabla de permisos exige
  SOCIO: se niega por defecto. Hasta ahora el PIN lo validaba el navegador y se saltaba con la consola.
- **Con sesión activa, el nombre lo pone el servidor.** El selector de vendedor deja de decidir a nombre
  de quién se registra una venta, un gasto o una recepción.
- **`action=productos` y `action=catalogo`** — sirven LISTA DE PRODUCTOS y el catálogo de proveedores por
  el script, para poder despublicar esos CSV. A un VENDEDOR se le entrega la lista **sin** las columnas
  Costo, descuento y Costo Final; las columnas no se corren de sitio, llegan vacías.
- **El costo de la venta se toma de la hoja**, no del teléfono. Si la línea no trae costo, el script lo
  busca en LISTA DE PRODUCTOS en el momento de guardar y lo congela ahí, igual que antes.
- **Revocar a alguien:** borrar su TOKEN en USUARIOS, o poner NO en ACTIVO. Surte efecto de inmediato.
  Cambiarle el PIN también cierra sus sesiones abiertas.

Instalación (no rompe nada, se puede hacer en horario de tienda):
1. Pegar `Code.gs` v21 completo encima del v20 → Implementar → Administrar implementaciones → lápiz →
   Nueva versión → Implementar.
2. En el editor, ejecutar una vez la función `prepararBloqueD`. Crea la hoja USUARIOS con los tres
   usuarios y escribe `NO` en `CONFIG!B15`.
3. Escribir los PIN en la columna `PIN_NUEVO` de USUARIOS. Desaparecen solos en el primer inicio de sesión.

Pendiente de bloque D: las 12 pantallas con login (parte 2) y despublicar las hojas (parte 3).

## v2.4 / v1.6 — 2026-09-18 · Foto de factura sobrescrita
**boparts_compras.html v2.4 · boparts_gastos.html v1.6**
Las fotos de factura subían a Cloudinary siempre con el nombre `factura.jpg` (y `gasto.jpg`), sin `public_id`.
El preset resolvía el nombre desde el archivo, así que **cada subida sobrescribía la anterior** y todas las
compras quedaban apuntando a la misma imagen: la última subida. Ahora cada foto lleva nombre único
(`factura_<timestamp>_<aleatorio>`), sin depender de cómo esté configurado el preset.
Las fotos anteriores no se recuperan: ya no existen en Cloudinary.

## index v9 — 2026-09-11 · Velocidad
**index.html v9**
- Abre al instante con la ultima lista guardada en el dispositivo (localStorage, persiste entre sesiones) y pide la
  nueva por detras; si cambio, se refresca sola. Sin red, sigue mostrando la ultima lista.
- Productos y equivalencias se piden en paralelo (antes uno detras de otro).
- El logo era una imagen incrustada de 130 KB dentro del HTML: ahora usa icon-192.png. HTML de 175 KB a 32 KB.
- Quitada sintaxis `?.` (Chrome 80+): en navegadores viejos (la PC del local) el archivo entero fallaba y no cargaba nada.

## v11.2 — 2026-09-11 · Menu completo, cuenta de socios
**Code.gs v11.2**, **boparts_gastos.html v1.1**, **index.html v8.1**, **boparts_fotos.html v7.1**, **boparts_demanda.html v8.2**
- Menu de 7 modulos en todas las pantallas (index, fotos y demanda solo mostraban 4).
- Gastos: "CUENTA BOPART" en vez de "CUENTA BOSC".
- Cuenta corriente de socios (hoja SOCIOS_MOV): un gasto pagado por RODOLFO o JAVIER genera automaticamente un
  PRESTAMO del socio a la tienda. REEMBOLSO, APORTE_CAPITAL y RETIRO se registran con doPost tipo='socio' (pantalla
  en gerencia). doGet action=socios devuelve por socio: prestamos, reembolsos, por pagar, aportes, retiros, capital.
- Pendiente: compras pagadas por un socio (camino B no registra pago); se resuelve en el costeo desde gerencia.

## v11.1 — 2026-09-10 · Gastos
**Code.gs v11.1** + **boparts_gastos.html v1** (+ enlace Gastos en el nav de ventas, cobros y compras)
- Registro de gasto: fecha, categoria (ALQUILER, SUELDOS Y COMISIONES, SERVICIOS, LOGISTICA, IMPUESTOS Y BANCARIOS,
  MANTENIMIENTO Y EQUIPOS, PAPELERIA Y LIMPIEZA, PUBLICIDAD, OTROS), descripcion, monto en Bs o USD (se guarda en ambas
  a la tasa del telefono), metodo/banco, pagado por (CAJA TIENDA / RODOLFO / JAVIER / CUENTA BOSC), registrado por,
  foto del comprobante (Cloudinary boparts/gastos), notas. Hoja GASTOS se crea sola.
- Inventario NO es categoria de gasto: entra por Compras. Evita contar el costo dos veces en el estado de resultados.
- "Pagado por" existe para saber cuanto pusieron los socios de su bolsillo y cuanto salio de caja.

## compras v1.1 — 2026-09-10
- Marca de producto nuevo: lista desplegable con las marcas ya existentes en LISTA DE PRODUCTOS (permite escribir una nueva).
- "Pegar lista": para recepciones grandes, se pega codigo + cantidad por linea (o dos columnas desde Excel);
  reconoce por codigo, suma cantidades, y deja en el cuadro las lineas que no reconocio.

## Coma decimal — 2026-09-10
**index.html v8, boparts_ventas.html v10.8, boparts_demanda.html v8.1, boparts_reportes.html v8**
- Con la region de la hoja en Venezuela, el CSV exporta '0,6' y '7,5'; las apps leian 0 y 7. Ahora todas leen
  coma o punto decimal (parseNum). La region de la hoja puede quedar en Venezuela.
- Pendiente: index.html aun no oculta productos sin precio ni tiene enlaces a Cobros/Compras (ronda de fotos).

## v11 — 2026-09-10 · Compras / Recepcion de mercancia
**Code.gs v11** + **boparts_compras.html v1** (+ ventas v10.7 y cobros v1.1: solo el enlace a Compras en el nav)
- Nueva pantalla Compras (camino B: sin costos). Quien recibe registra proveedor (buscar o crear), nro de factura,
  foto de la factura (Cloudinary, carpeta boparts/facturas, comprimida), productos y cantidades recibidas, notas.
- Hojas nuevas: PROVEEDORES, COMPRAS (cabecera, estado PENDIENTE COSTO), COMPRAS_DETALLE (una fila por producto).
- "+ Producto nuevo": se crea en LISTA DE PRODUCTOS con codigo, marca, nombre y categoria; sin costo ni precio,
  REF = "NUEVO - SIN PRECIO". Rechaza codigos que ya existen.
- El costeo (poner costo por linea, actualizar Costo en la lista, cerrar la compra) queda para la app de gerencia.
- Pendiente: index.html muestra los productos nuevos con precio vacio; hay que ocultarlos o marcarlos hasta que tengan precio.

## v10.6 — 2026-09-10
**boparts_ventas.html v10.6**
- Nota de entrega: si la tarjeta del cliente esta en pantalla, se usa ese cliente aunque la variable interna se haya
  perdido (caso reportado con cliente de credito prellenado). Causa raiz no reproducida; el respaldo cubre el sintoma.

## v10.5 — 2026-09-10
**boparts_ventas.html v10.5** + **Code.gs v10.5**
- Corregido: el encabezado mostraba "undefined" como version.
- Clientes: si el CSV publicado falla o tarda, la app pide la lista a Apps Script (`?action=clientes`); si ambos fallan,
  el selector de credito muestra el error real y un enlace "Reintentar" en vez de quedarse en "Cargando...".

## v10.4 — 2026-09-10
**boparts_ventas.html v10.4** (script v10.2 sirve)
- Corregido: "Agregar forma de pago" borraba lo escrito en las formas anteriores.
- Al elegir un metodo, el monto se rellena con lo que falta por cubrir, en la moneda del metodo (editable).
- Comision del punto oculta al vender (la asume la tienda); se sigue calculando y guardando en COMISION/NETO.
- Avisos: se ocultan solos de verdad y se cierran al tocarlos; el aviso de pagos incompletos desglosa cada forma de pago.
- Clientes: la ultima lista se guarda en el telefono y se usa mientras llega la de la hoja; si la hoja no responde,
  reintenta; el selector de credito espera la carga en vez de decir "no hay autorizados".

## v10.3 — 2026-09-10
**boparts_ventas.html v10.3** (el script v10.2 sirve)
- El mensaje de WhatsApp de la nota lista la forma de pago recibida (metodo, banco, monto en su moneda; credito marcado como pendiente).
- La version de la app se ve en el encabezado, debajo del titulo, para saber que version corre cada telefono.

## v10.2 — 2026-09-10
**Code.gs v10.2** + **boparts_ventas.html v10.2** (van juntos)
- Toda venta recibe su numero de nota al registrarse (CONFIG!B2), sin saltos, y el script lo devuelve en la respuesta.
  Generar el PDF ya no espera al script. VENTAS (Y), VENTAS_DETALLE (P) y CXC_MOV (G) reciben el numero de una vez.
- El numero de cotizacion se pide al abrir la pantalla de cotizar, en paralelo a elegir cliente.
- La nota de entrega ya no muestra la tasa BCV (queda la referencia en USD bajo el total).

## v10.1 — 2026-09-10
**boparts_ventas.html v10.1**
- La cotizacion se emite en Bs o en USD (selector, recuerda la ultima eleccion) y no muestra la tasa BCV.
  La nota de entrega sigue igual (tasa y referencia USD).

## v10 — 2026-09-10 · Nota y cotizacion en PDF
**boparts_ventas.html v10** + **Code.gs v10** (orden: script → HTML)
- La nota de entrega ya no se abre como pagina HTML: se genera un PDF en el telefono (jsPDF, desde cdnjs) y se abre
  la hoja de compartir de Android → Gmail, WhatsApp, Drive, con el PDF adjunto. En escritorio se descarga.
- Nueva pantalla de nota: "Generar Nota (PDF)" → "Compartir PDF" / "Ver-Descargar" / "Solo mensaje por WhatsApp".
- La nota muestra condicion CREDITO cuando la venta fue a credito, la tasa BCV y el total de referencia en USD.
- Boton **Cotizar** junto a Registrar Venta: mismo carrito, genera COT-xxxx (contador en CONFIG!B3) con validez 24 h,
  se comparte igual, y queda registrada en la hoja COTIZACIONES (estado ENVIADA). No registra venta ni toca el carrito.
  Opcion "Cotizar sin datos del cliente" para clientes ocasionales.
- Manual, una vez: en CONFIG poner `0` en B3 (contador de cotizaciones). Si B3 esta vacia, arranca en 1 igual.
- Requiere internet para cargar la libreria PDF la primera vez; despues queda en cache del navegador.

## v9.1 — 2026-09-10
**Code.gs v9.1** + **boparts_ventas.html v9.1**
- Fechas: la app manda `10/9/2026` (dia/mes) y la hoja, en configuracion regional EE.UU., lo leia como 9 de octubre.
  El script ahora convierte el texto a fecha real y aplica formato `dd/MM/yyyy` en VENTAS, VENTAS_DETALLE y CXC_MOV.
- ventas.html: si el script responde algo que no es JSON valido, el aviso muestra la respuesta; los avisos de error
  duran 7 s y ya no se cortan en pantalla.

## v9 — 2026-09-10 · Cuentas por cobrar
**boparts_ventas.html v9** + **Code.gs v9** + **boparts_cobros.html v1** (van juntos; orden: script → HTML)
- Metodo de pago `CREDITO (cuenta por cobrar)`: solo se puede usar con clientes que tengan `SI` en la columna
  `CREDITO` (G) de CLIENTES. Rodolfo/Javier marcan esa columna a mano. La deuda queda en **USD**.
- La venta ahora guarda cliente (Z, AA), moneda de cada pago (AB–AD) y monto a credito (AE).
- Validacion nueva: los pagos deben cubrir el total de la venta (tolerancia 1%); ninguna forma de pago sin metodo o sin monto.
- Corregido: al buscar cliente para la nota, se seleccionaba el cliente equivocado (indice sobre la lista filtrada).
- Si la venta fue a credito, la nota de entrega ya trae el cliente elegido.
- **Code.gs**: hoja `CXC_MOV` (CARGO automatico al vender a credito; ABONO desde Cobros); `doGet?action=cxc`
  devuelve saldos y notas por cliente con abonos aplicados a las notas mas viejas primero; `tipo:'abono'` en doPost;
  ventas a credito entran en COMISIONES como `PENDIENTE COBRO`.
- **boparts_cobros.html**: lista de clientes con saldo, detalle por notas (PENDIENTE / PARCIAL / PAGADA), registro
  de abono en USD o Bs con metodo, banco y comision, estado de cuenta por WhatsApp. Enlace agregado al nav de ventas.
- Manual, una vez: VENTAS Z1..AE1 = `CLIENTE, CLIENTE_RIF, MONEDA_1, MONEDA_2, MONEDA_3, CREDITO_USD`;
  CLIENTES G1 = `CREDITO`, y `SI` en los clientes autorizados.
- Cargado historico jun-sep 2026 en VENTAS_DETALLE (442 lineas, IDs H-VTA-xxx).

## v8.1 — 2026-09-09
**boparts_ventas.html**
- El costo de la hoja llega como texto con formato moneda (`$ 6.04`); se limpia antes de convertir (`parseNum`).
- Verificado: `VENTAS_DETALLE` recibe costo y utilidad por línea.

## v8 — 2026-09-09
**boparts_ventas.html** + **Code.gs** (van juntos)
- Cada línea del carrito lleva `costo` (columna H de LISTA DE PRODUCTOS, `Costo Final`). No se muestra al vendedor.
- Cada venta genera un `idVenta` único (`VAAAAMMDD-HHMMSS-XXXX`).
- El POST lee la respuesta del script (`text/plain` en vez de `no-cors`). Botón en "Guardando...";
  éxito solo con `{ok:true}`; si falla, el carrito queda intacto y avisa. Mismo patrón al guardar cliente.
- Si el dispositivo no tiene tasa en `localStorage`, la toma de la celda E1 de la hoja. Sin tasa válida no deja registrar.
- Corregido `</div>/div>` en la línea 315.
- **Code.gs**: VENTAS guarda `ID_VENTA` en col X y `NOTA_NUM` en col Y; nueva hoja `VENTAS_DETALLE`
  (una fila por producto con costo congelado, utilidad, tasa, subtotal Bs); COMISIONES guarda `ID_VENTA` en col L;
  `nextNota` acepta `&idVenta=` y escribe el número en VENTAS y VENTAS_DETALLE; lock de 10 s en la venta.
- Manual, una vez: encabezados `ID_VENTA` en X1 y `NOTA_NUM` en Y1 de VENTAS; corregidos S1–W1
  (ALIADO, ALIADO_NEGOCIO, ALIADO_PCT, ALIADO_COMISION, NOTAS).
- Contador global de notas (`CONFIG!B2`) arranca en 1.

## v7 — hasta 2026-09-09 (línea base)
Estado con el que arrancó el control de versiones. Commits en GitHub: `4269b17` y anteriores.
- index.html: lista de precios (767 productos), búsqueda fuzzy, filtros, carrusel de fotos, WhatsApp, editor de tasa.
- boparts_ventas.html: carrito, métodos de pago con comisión, aliados, nota de entrega con numeración global, clientes.
- boparts_fotos.html: hasta 3 fotos por producto a Cloudinary, escribe links por número de fila.
- boparts_demanda.html: demanda no atendida, cruce con catálogo de proveedores.
- boparts_reportes.html: totales por día/semana/mes, por categoría, canal, vendedor, top productos.
- Code.gs: doGet `nextNota`; doPost fotos / cliente / demanda / venta (+ COMISIONES si hay aliado).

## Pendientes conocidos (no son versiones, son deudas)
- boparts_fotos.html: las fotos subidas antes de v8 conservan su nombre aleatorio y su peso original.
- index.html usa tasa `1000` por defecto si no hay valor guardado ni en la hoja.
- Todas las hojas están publicadas como CSV público (incluyendo VENTAS y CLIENTES). CXC_MOV no esta publicada; solo se lee via Apps Script.
- boparts_reportes.html cuenta las ventas a credito como ingreso del dia; falta separar vendido de cobrado.
