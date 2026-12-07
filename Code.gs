/**
 * Repuesto BoParts — Code.gs
 * VERSION: v28.36 (2026-12-06) | velocidad: cache de lecturas + arreglo de clientes duplicados
 *
 * v28.36 — (1) CACHE: action=stock (completo), productos, metodos, equivalencias y clientes se sirven desde CacheService
 *   (comprimido, en trozos de 90 KB) y solo se recalculan si hubo un POST, una edicion a mano (onEdit) o vencio
 *   (stock/productos/clientes 5 min, metodos 10, equivalencias 15). Medido del 23/11 al 06/12 en TIEMPOS: stock tardaba
 *   5,5 s en el servidor (y subiendo), metodos 3,4 s, productos 1,7 s. La respuesta trae deCache:true cuando salio de
 *   la cache. (2) ARREGLO: guardar un cliente que YA existia lo actualizaba y ademas lo agregaba otra vez al final
 *   (el appendRow colgaba del if de cambio de cedula). Asi salieron TALLER DIESEL, Jorge Coti y Juan Carlos Batista
 *   repetidos. (3) IMPORTAR NOTA DEL PROVEEDOR: action=prov_mapa&proveedor= devuelve lo aprendido (hoja PROV_CODIGOS:
 *   codigo o descripcion del proveedor -> nuestro codigo). La compra acepta en cada linea costoNota (va a COSTO_UNIT
 *   como sugerencia del costeo), claveProv y descProv (se aprenden para la proxima nota).
 *
 * VERSION anterior: v28.35 (2026-12-02) | arreglo: Liquidar Cashea no cargaba
 *
 * v28.35 — action=cashea_pendientes usaba una variable ss que en el ruteo GET no existe ("Cannot read properties of
 *   undefined (reading 'getSheetByName')"). Ahora abre la hoja directamente. Sin otros cambios.
 *
 * VERSION anterior: v28.34 (2026-11-26) | modo de inventario: transicion y normal
 *
 * v28.34 — MODO DE INVENTARIO (CONFIG B22/B23). TRANSICION: etapa de conteos iniciales, como hasta ahora. NORMAL:
 *   no existe "sin conteo"; un producto sin conteo nacio despues del cierre y su stock arranca en 0 (suma compras,
 *   resta ventas y consumo desde siempre). Contar es siempre RECUENTO. tipo=cerrar_transicion {confirmar:'CERRAR'}
 *   (solo socios) pasa de uno a otro: los que no se contaron quedan en 0 en ese momento (CONTEOS tipo
 *   CIERRE_TRANSICION). action=stock devuelve modoInventario, cierreInventario y por producto origen (CONTEO / ALTA)
 *   y revisar (stock negativo: hay que recontar). Sin conteo, en transicion, ahora trae lo vendido y comprado
 *   desde siempre (solo informativo). La recepcion ya no toca LISTA en modo NORMAL.
 *
 * VERSION anterior: v28.33 (2026-11-26) | la recepcion arranca el stock
 *
 * v28.33 — Un producto SIN conteo que llega en una compra ya no va a la cola de conteo inicial: al guardar la
 *   recepcion se le pone conteo 0 un minuto antes y la compra suma lo recibido (CONTEOS tipo RECEPCION).
 *   Ademas, las compras usan la HORA de la recepcion (COMPRAS C) para el stock: antes contaban como 23:59 y una
 *   recepcion de la manana se sumaba otra vez a un conteo hecho esa tarde.
 *
 * VERSION anterior: v28.32 (2026-11-22) | medicion de tiempos (fase 0)
 *
 * v28.32 — MEDICION. doGet/doPost anotan cuanto tarda cada accion por dentro (SERVIDOR) y cuanto espero el telefono
 *   (CLIENTE, lo manda la app en la llamada siguiente como _ct). Van a la hoja TIEMPOS: FECHA_HORA, ORIGEN, METODO,
 *   ACCION, MS, OK, BYTES, USUARIO. Ejecutar instalarMedicion() una vez (vuelca cada 10 min). No cambia respuestas.
 *
 * VERSION anterior: v28.31 (2026-11-22) | compras con varias fotos de factura
 *
 * v28.31 — COMPRAS FOTO_FACTURA acepta varias fotos en la misma celda separadas por " | " (compras grandes). Se
 *   guardan y se devuelven solo las URLs de Cloudinary (fotosOk_). Las pantallas muestran "Foto 1, Foto 2...".
 *
 * VERSION anterior: v28.30 (2026-11-22) | liquidar Cashea
 *
 * v28.30 — LIQUIDAR CASHEA. action=cashea_pendientes (&fecha= trae la BCV de ese dia) lista las ventas Cashea aun
 *   no liquidadas con su calculo: total y financiado en $ BCV, servicio 4% del total + IVA - ISLR 2%, Express 4% del
 *   financiado, neto. tipo=cashea_liquidar {idLiq, fecha, hora, referencia, montoBs, bcv, cuenta, ventas[]} registra
 *   el TRASPASO Cashea -> cuenta y el AJUSTE por la diferencia, y guarda la liquidacion en la hoja CASHEA_LIQ.
 *   Misma referencia o mismo id = repetida (no duplica). Solo socios.
 *
 * VERSION anterior: v28.29 (2026-11-21) | costeo: costo y precio anteriores como sugerencia
 *
 * v28.29 — action=compras&estado=PENDIENTE COSTO trae en cada linea costoAnt (ultimo costo unitario pagado en
 *   una compra ya costeada), fechaAnt, provAnt, costoSis (costo final en LISTA DE PRODUCTOS) y precioSis (precio
 *   de venta vigente). La pantalla de Compras los propone al costear. No cambia nada de lo que se guarda.
 *
 * VERSION anterior: v28.28 (2026-11-17) | liquidar aliado: reintento sin error
 *
 * v28.28 — Si la liquidacion ya se hizo hoy y se vuelve a pedir (se perdio la respuesta y se reintento), devuelve
 *   esa liquidacion con repetida:true en vez de "no tiene comisiones por pagar".
 *
 * VERSION anterior: v28.27 (2026-11-17) | liquidar aliado: metodo, banco y tasa
 *
 * v28.27 — LIQUIDACION DE ALIADO. tipo=liquidar_aliado acepta metodo (Pago Movil, Efectivo...), banco (la cuenta),
 *   moneda, montoPagado (lo que de verdad sale, en la moneda de la cuenta), tasaPago y tasaTipo (TRABAJO, BCV u
 *   OTRA). d.tasa sigue siendo la de trabajo (convierte comisiones viejas en Bs). LIQUIDACIONES gana N MONEDA,
 *   O MONTO_PAGADO, P BANCO, Q TASA_TIPO; Dinero descuenta el monto exacto y cobra la comision del metodo.
 *   action=dinero devuelve bcv.
 *
 * VERSION anterior: v28.26 (2026-11-17) | pagos de Bancrecer leidos del correo
 *
 * v28.26 — PAGOS DEL BANCO. leerCorreosBanco_() lee los correos de Bancrecer (bdigital@ y bservicios@) de esta
 *   cuenta de Gmail: "Pago Movil recibido" y "Operacion Recibida de Credito Inmediato". Los de la cuenta juridica
 *   llegan reenviados desde boscsupply@gmail.com. Cada pago va a la hoja PAGOS_BANCO (sin duplicar: la llave es
 *   el id del mensaje) con CUENTA = JURIDICA (para: boscsupply, cuenta destino CONFIG B22 = 2817, o saludo a BOSC)
 *   o PERSONAL. action=pagos_banco (VENDEDOR) lee lo nuevo (max 1 vez por minuto) y devuelve los LIBRES de 3 dias.
 *   La venta manda pagoBancoIds: esos pagos pasan a ASIGNADO con su idVenta y nota. tipo=pago_banco_estado
 *   (SOCIO) los marca IGNORADO (no son ventas: Cashea, prestamos...) o los devuelve a LIBRE.
 *   instalarLectorBanco() deja un disparador cada 5 minutos. Requiere autorizar el permiso de Gmail.
 *
 * VERSION anterior: v28.25 (2026-11-15) | compras: nota de entrega o factura fiscal
 *
 * v28.25 — DOCUMENTO DE LA COMPRA. Al costear se indica si el proveedor dio NOTA de entrega o FACTURA fiscal.
 *   COMPRAS gana U DOCUMENTO, V IVA_USD, W N_CONTROL y X TOTAL_PAGAR_USD. Con factura, los costos de las lineas
 *   son la BASE (sin IVA): el costo del producto no lleva IVA (es credito fiscal), pero lo que se le debe al
 *   proveedor (CXP), lo que sale de la cuenta (Dinero) y el prestamo del socio si son base + IVA. Con nota
 *   todo sigue igual. action=ventas devuelve deducciones.ivaComprasUSD (credito fiscal del periodo).
 *
 * VERSION anterior: v28.24 (2026-11-14) | abono con fecha anterior
 *
 * v28.24 — ABONO CON FECHA ANTERIOR. Un SOCIO puede registrar un abono con la fecha en que de verdad se pago
 *   (un vendedor no; fecha futura, nadie). action=tasas_dia&fecha=AAAA-MM-DD (SOCIO) devuelve la tasa de trabajo
 *   y el BCV de ese dia (hoja TASAS; si no hay, la ultima venta hasta ese dia), para que el abono se convierta
 *   con las tasas del dia del pago y no con las de hoy. tipo=abono devuelve tambien saldoBCV.
 *
 * VERSION anterior: v28.23 (2026-11-13) | Gerencia: ventas netas de IVA y comision Cashea
 *
 * v28.23 — action=ventas descuenta de cada linea el IVA (VENTAS AG) y la comision de Cashea (AN) de su venta:
 *   "Vendido", utilidad y margen pasan a ser lo que le queda a la tienda. Una venta Cashea a +30% aparecia como
 *   si todo el recargo fuera ganancia. Devuelve deducciones {ivaUSD, casheaUSD} y la linea trae el bruto en [13].
 *
 * VERSION anterior: v28.22 (2026-11-12) | redondeo en Bs
 *
 * v28.22 — REDONDEO. Cuando el vendedor cobra un monto en Bs redondeado (3.800 en vez de 3.850), la venta manda
 *   redondeoBs (cobrado - lista, con signo) y listaBs. VENTAS AR REDONDEO_BS. Los precios de las lineas ya llegan
 *   ajustados (con mas decimales) para que el margen por producto sea el real. Un VENDEDOR no puede redondear
 *   mas de CONFIG B21 REDONDEO_TOPE_PCT (2% si esta vacio) de lo que daba la lista; un socio si, pero queda
 *   registrado igual. action=redondeos (SOCIO) suma los del periodo para Gerencia.
 *
 * VERSION anterior: v28.21 (2026-11-11) | tasa negociada con OB
 *
 * v28.21 — TASA NEGOCIADA CON OB. Un cambio con OB sigue yendo a la tasa de trabajo, salvo que un SOCIO mande
 *   tasaNegociada (> 0, hasta 30% lejos de la de trabajo) con un motivo en notas. MOV_CUENTAS gana Q TASA_TRABAJO
 *   y R DIF_USD: cuanto gano la tienda (+) o le dio de mas a OB (-) contra la tasa de trabajo, en dolares.
 *   action=dinero devuelve ob.difUSD (suma del periodo) y cada cambio trae tasaTrabajo y difUSD.
 *
 * VERSION anterior: v28.20 (2026-11-10) | precio Cashea
 *
 * v28.20 — PRECIO CASHEA. CONFIG B18 CASHEA_RECARGO (% sobre el precio de lista, 30 si esta vacio), B19
 *   CASHEA_COM_TOTAL (% que cobra Cashea sobre el total de la venta, 4) y B20 CASHEA_COM_FIN (% sobre lo
 *   financiado, 4). action=config los devuelve; tipo=cashea_config (solo socios) los cambia. La venta Cashea
 *   guarda ademas AP CASHEA_FIN_BCV (lo que Cashea debe, en $ BCV: es lo que va a liquidar) y AQ
 *   CASHEA_RECARGO_PCT (el recargo con que se vendio, por si despues cambia).
 *
 * VERSION anterior: v28.19 (2026-11-07) | cambiar el cliente de una nota
 *
 * v28.19 — tipo=cambiar_cliente (solo socios): mueve la nota al cliente correcto en VENTAS, CXC_MOV (y su $ BCV si el
 *   nuevo cliente lleva cuenta en $ BCV) y quita la comision de aliado que no corresponde. Constancia en
 *   CAMBIOS_CLIENTE. No se permite con factura ni con abonos dirigidos a la nota.
 *
 * VERSION anterior: v28.18 (2026-11-07) | cuentas por cobrar en $ Ref BCV
 *
 * v28.18 — CUENTA EN $ REF BCV por cliente (CLIENTES T CUENTA_BCV, U BCV_DESDE). Cada nota a credito queda en $ BCV
 *   del dia de la venta (Bs / BCV; CXC_MOV S USD_BCV, T BCV). Cada abono desde la activacion se convierte con el
 *   BCV del dia del pago y se descuenta en $ BCV. Por dentro la nota sigue valiendo sus dolares de trabajo: lo que
 *   entra de verdad (H, a tasa de trabajo) menos la parte de la nota que se cancelo es el DIFERENCIAL CAMBIARIO
 *   (ganancia si sube el BCV, perdida si la calle se separa). action=cxc_diferencial lo resume para Gerencia.
 *   Los abonos de antes de activar la cuenta siguen contando en dolares de trabajo.
 *
 * VERSION anterior: v28.17 (2026-11-06) | demanda: mapa de calor y dos clientes pidiendo lo mismo
 *
 * v28.17 — Lo mismo registrado por el mismo vendedor en 15 minutos ya no se descarta: se devuelve confirmar:true y
 *   la pantalla pregunta si es otra persona (otraPersona:true lo guarda). El analisis trae por grupo, modelo y
 *   sistema: semanas[0..7] (0 = ultimos 7 dias), v7, v30, porSemana y "calor" (cada solicitud pesa la mitad cada
 *   10 dias); se ordena por calor.
 *
 * VERSION anterior: v28.16 (2026-11-06) | demanda estructurada, etiquetas del catalogo y analisis
 *
 * v28.16 — Reglas de clasificacion (TAG_MODELOS, TAG_PIEZAS, etiquetar_): vehiculo, modelo, sistema y pieza de un
 *   nombre. PRODUCTO_TAGS (si existe) corrige a mano el catalogo. DEMANDA_NO_ATENDIDA suma R..Z (codigo, origen,
 *   vehiculo, modelo, sistema, pieza, variante, clave, id). DEMANDA_LISTAS guarda las opciones nuevas. Freno al doble
 *   toque (misma clave, mismo vendedor, 15 min). action=demanda_listas, action=demanda_analisis, tipo=demanda_estado.
 *
 * VERSION anterior: v28.15 (2026-11-05) | cambiar la cedula de un cliente la cambia en todo su historico
 *
 * v28.15 — guardarCliente_: si la cedula/RIF cambia, se reemplaza (celda exacta) en CXC_MOV, VENTAS, COMISIONES,
 *   APARTADOS, DEVOLUCIONES y FACTURAS. Antes la cuenta por cobrar se partia en dos con el mismo nombre.
 *
 * VERSION anterior: v28.14 (2026-11-05) | cobros: abono a una nota en particular
 *
 * v28.14 — CXC_MOV columna R APLICA_A. Un abono puede ir a una nota en particular (tipo=abono con aplicaA = ID_VENTA):
 *   se valida que la nota sea del cliente, que tenga saldo y que el abono no pase de lo que falta. En el estado de
 *   cuenta, primero cada abono dirigido va a su nota (y una devolucion con saldo a favor, a la nota devuelta) y lo
 *   demas se reparte como siempre, a las notas mas viejas primero.
 *
 * VERSION anterior: v28.13 (2026-11-04) | facturar una venta ya hecha
 *
 * v28.13 — factura_digital con desglosar:true (solo socios, desde Documentos): una venta hecha sin "Facturar" se
 *   factura despues; el total (IVA incluido) se desglosa en base e IVA y se guarda en VENTAS AF/AG/AH.
 *
 * VERSION anterior: v28.12 (2026-11-04) | Cashea como cuenta por cobrar
 *
 * v28.12 — CUENTAS columna E TIPO: BANCO o POR_COBRAR. "Bancrecer Empresarial" pasa a llamarse "Cashea" (POR_COBRAR):
 *   lo financiado por Cashea queda ahi hasta que Cashea liquide a Bancrecer (la cuenta juridica). Dinero la muestra
 *   aparte y no la suma al total disponible.
 *
 * VERSION anterior: v28.11 (2026-11-04) | clientes: direccion por partes y RIF validado
 *
 * v28.11 — CLIENTES: columnas nuevas N ESTADO, O CIUDAD, P SECTOR, Q CALLE, R LOCAL, S REFERENCIA (M es CORREO).
 *   D DIRECCION se arma de las partes (calle, local, sector, ciudad, Estado X) y es la que usan nota y factura.
 *   La cedula/RIF se valida al guardar: formato y, en RIF, el digito verificador del SENIAT; se guarda normalizada
 *   (J-50828177-2, V-12345678). rifAnterior permite corregir una cedula sin duplicar al cliente.
 *   CONFIG B16/B17: estado y ciudad predeterminados (Lara / Barquisimeto); tipo=region (socios) los cambia.
 *
 * VERSION anterior: v28.10 (2026-11-04) | factura con IVA incluido
 *
 * v28.10 — IVA INCLUIDO en el precio. La factura parte de lo que pago el cliente (Bs 2.000) y lo desglosa: base =
 *   total / 1,16 (1.724,14) e IVA = total - base (275,86). Los renglones se muestran sin IVA; los centimos de
 *   redondeo se absorben en el ultimo renglon. Antes el IVA se sumaba encima del precio.
 *
 * VERSION anterior: v28.9 (2026-11-04) | documentos al publico: solo tasa BCV
 *
 * v28.9 — La tasa de TRABAJO gobierna los precios y nunca se imprime; la tasa BCV es la publica.
 *   factura_digital: los bolivares son los de la venta (USD de lista x tasa de trabajo), igual que la nota de
 *   entrega; la referencia en USD es Bs / BCV. Antes hacia USD x BCV y la factura quedaba ~11% por debajo de lo
 *   cobrado en Bs. action=documento devuelve tasaBCV (columna AI de VENTAS) para reimprimir con la misma tasa.
 *
 * VERSION anterior: v28.8 (2026-11-03) | anular gasto y consumo interno
 *
 * v28.8 — ANULAR GASTO (tipo=anular_gasto, solo socios): el gasto sale de GASTOS y queda copiado completo en
 *   GASTOS_ANULADOS (quien, cuando, por que). Si lo habia pagado un socio, el PRESTAMO que genero en SOCIOS_MOV
 *   tambien se va (copiado). Si era un consumo interno, el consumo queda ANULADO y la mercancia vuelve al stock.
 *   Dinero se corrige solo: recalcula al leer. action=gastos (solo socios): ultimos gastos con su ID.
 *   CONSUMO INTERNO (tipo=consumo_interno, solo socios): mercancia de la tienda que se usa en la tienda (tiner
 *   para pintar, aceite para la moto del local). Hoja CONSUMO_INTERNO, una fila por producto. Sale del stock
 *   y entra como gasto AL COSTO, con PAGADO_POR = INVENTARIO: no sale dinero de ninguna cuenta. Si el consumo
 *   es ANTERIOR al ultimo conteo del producto, el conteo ya lo vio en el estante y no se descuenta otra vez.
 *
 * VERSION anterior: v28.7 (2026-11-02) | tasa BCV automatica
 *
 * v28.7 — actualizarTasaBCV(): trae la tasa oficial del BCV (USD) de DolarAPI (https://ve.dolarapi.com/v1/dolares/oficial)
 *   y, si no responde, de la pagina del BCV (https://www.bcv.org.ve/). La guarda en CONFIG (B10/B11) y en TASAS con
 *   la nota "BCV automatica". Se rechaza un valor que se mueva mas de 25% contra el anterior (dato roto). Corre
 *   sola cada 2 horas con el disparador que crea instalarTasaBCVAutomatica() (una vez, desde el editor). Gerencia
 *   tiene el boton "Traer del BCV" (tipo=bcv_auto). La tasa de TRABAJO no se toca: la fija un socio.
 *
 * VERSION anterior: v28.6 (2026-11-02) | documentos: buscar y reimprimir notas y facturas
 *
 * v28.6 — action=documentos (q, desde, hasta): lista de notas de entrega con cliente, total, pagos, productos, si
 *   tiene factura y cuantas devoluciones. Busca por numero de nota, cliente, cedula/RIF, producto o numero de
 *   factura. action=documento&nota=N: todo lo necesario para REIMPRIMIR esa nota desde el servidor (renglones con
 *   su tasa, cliente con telefono y direccion, pagos) y, si tiene, el documento de su factura.
 *
 * VERSION anterior: v28.5 (2026-11-02) | factura digital en modo preparacion
 *   (domicilio fiscal nuevo segun RIF del 13/10/2026: Av Florencio Jimenez Km 7, Local B-1, La Capilla, ZP 3001)
 *
 * v28.5 — FACTURA DIGITAL (adecuacion a la Providencia SNAT/2026/00093, vigente el 19/04/2027).
 *   El numero de control NO lo puede generar la tienda: lo asigna una imprenta digital autorizada. Hasta que
 *   haya una conectada, el sistema trabaja en MODO PRUEBA: arma el documento completo con todos los campos que
 *   exige la norma, lo guarda en FACTURAS y el PDF sale con la marca "DOCUMENTO DE PRUEBA - SIN VALOR FISCAL",
 *   numero PRUEBA-000001 y control "por asignar". No toca la numeracion fiscal de CONFIG ni marca la venta como
 *   facturada (la venta se puede anular igual).
 *   - tipo=factura_digital {idVenta, cliente:{nombre, rif, dir, correo, tel}}: el SERVIDOR arma el documento
 *     con la venta guardada (renglones de VENTAS_DETALLE, base e IVA de VENTAS, tasa BCV de la venta, pagos),
 *     no con lo que mande el telefono. Una factura por venta: pedirla otra vez devuelve la misma.
 *   - Hoja FISCAL (clave/valor): datos del emisor, actividad economica, serie, MODO (PRUEBA | IMPRENTA), si
 *     la empresa es agente de percepcion de IGTF (BOSC: contribuyente ordinario = NO) y los datos de la imprenta.
 *   - MODO IMPRENTA llama a imprentaEmitir_(), que hoy dice "no hay imprenta conectada": ahi se conecta la API
 *     de la imprenta que se contrate. Nada mas del sistema cambia ese dia.
 *   - El correo del cliente se guarda en CLIENTES (columna M, CORREO).
 *
 * VERSION anterior: v28.4 (2026-11-02) | LISTA DE PRODUCTOS limpia
 *
 * v28.4 — (0) asegurarFilas_(): antes de escribir un bloque de filas (detalle de venta, de compra, de apartado,
 *   de devolucion, conciliacion), si la hoja no tiene filas suficientes se agregan. VENTAS_DETALLE tenia 971 filas
 *   y 898 usadas: la venta se habria registrado sin detalle. Asi tambien se explica una recepcion que se cae a
 *   la mitad con la hoja llena. (1) Producto nuevo de una recepcion: la formula de Costo Final (H) se escribe para SU fila
 *   (=F*(1-G)). Antes se copiaba de la ultima fila: si esa estaba rota, el producto nuevo nacia roto. Ya no se
 *   escribe Cant (E) ni EN BS (J): son columnas del sistema anterior, vacias y ocultas. La marca
 *   "NUEVO - SIN PRECIO" sigue en K, que ahora se llama ESTADO. (2) leerTasa_ lee la tasa de CONFIG (B4). Leia
 *   LISTA DE PRODUCTOS!E1, que desde que se borro la fila de la tasa es el encabezado de una columna.
 *
 * VERSION anterior: v28.3 (2026-11-02) | comision minima por canal y "sale por" en mover dinero
 *
 * v28.3 — (1) CANALES columna H MINIMO: comision = FIJO + monto x PCT, nunca menos que MINIMO. Bancamiga cobra
 *   0,3% por Pago Movil saliente con minimo Bs 14 (0,3% de Bs 4.667 = Bs 14). (2) Mover dinero, cambio con OB,
 *   retiros y reembolsos guardan POR DONDE sale el dinero (METODO) y la comision que cobro el banco en ese momento
 *   (COMISION, en la moneda de la cuenta de origen), columnas O y P de MOV_CUENTAS. La comision sale de la cuenta
 *   de origen ademas del monto. Queda guardada: si despues cambia la tabla, lo ya registrado no cambia.
 *
 * VERSION anterior: v28.2 (2026-11-02) | saldo inicial en cero o negativo
 *
 * v28.2 — El SALDO_INICIAL acepta cero y negativo. Una cuenta puede arrancar en 0 (la gaveta vacia) y la cuenta
 *   con OB arranca en negativo cuando la tienda le debe a OB (el 02/11: -640,33). Antes exigia mayor que cero y
 *   obligaba a poner 0,01.
 *
 * VERSION anterior: v28.1 (2026-11-02) | cuentas que son de OB International (Banesco)
 *
 * v28.1 — Banesco es una cuenta de Rodolfo que forma parte de OB International. Hoja CUENTAS, columna D "DE":
 *   una cuenta con DE = OB International no tiene saldo propio para la tienda. Todo lo que entra o sale por ella
 *   se acredita o debita a OB EN DOLARES, a la tasa de cada operacion (o la de trabajo si no la tiene). El
 *   riesgo del bolivar mientras esta en esa cuenta es de OB, no de la tienda. Las pantallas siguen mostrando
 *   "Pago Movil Banesco" (el cliente necesita saber a donde paga) y la moneda sigue siendo Bs. La OB es UNA sola
 *   via en CANALES (metodo OB). Mover dinero no ofrece las cuentas que son de OB.
 *
 * VERSION anterior: v28 (2026-11-01) | bancos con moneda y canales, cuenta con OB International, flujo de caja
 *
 * v28 — DINERO. (1) Hoja CANALES: cada cuenta tiene sus metodos habilitados para ENTRAR, SALIR o AMBOS, con
 *   su comision (fija y %). La moneda la pone la cuenta (hoja CUENTAS), no quien registra. action=metodos
 *   arma los metodos de las pantallas desde CANALES (sentido=entra|sale); si CANALES no sirve, sigue con
 *   METODOS_PAGO como antes. El efectivo ya se guarda con su cuenta (Efectivo USD / Efectivo Bs).
 *   (2) Gastos y pagos a proveedor RECHAZAN un metodo que la cuenta no tiene habilitado para salir y una
 *   moneda distinta a la de la cuenta (asi entro el gasto de Bs 9.159 como dolares). La liquidacion de un
 *   aliado exige una cuenta valida si sale dinero.
 *   (3) Zelle y Binance no son cuentas de la tienda: son de Rodolfo. Se desactivan y nace la cuenta
 *   "OB International" (USD): lo que la casa de cambio de Rodolfo guarda de la tienda. CAMBIO_OB pasa Bs de
 *   un banco a OB (o al reves) SIEMPRE a la tasa de trabajo; la tasa queda guardada en cada operacion.
 *   (4) action=dinero: saldo por cuenta desde su SALDO_INICIAL, entradas, salidas y comisiones por cuenta y
 *   metodo, movimientos del periodo, cuenta con OB y lo que no se pudo asignar a una cuenta. Lee las hojas
 *   que ya existen: ventas, abonos, apartados, devoluciones, gastos, pagos a proveedor, compras de contado,
 *   liquidaciones y MOV_CUENTAS. No cambia como se guarda una venta.
 *
 * VERSION anterior: v27.3 (2026-10-31) | productos con codigo propio, conteos que perdian la fecha
 *
 * v27.3 — (1) Un producto NUEVO de una recepcion ya no se crea sin codigo, con "-" ni con el codigo de otro
 *   producto: el servidor le asigna uno unico (N-AAMMDD-01) y la pantalla lo dice. (2) Si un conteo perdio su
 *   FECHA_CONTEO en la hoja, la fecha se recupera de CONTEOS y el producto no vuelve a "sin conteo".
 *   (3) conciliar() revisa codigos repetidos, productos sin codigo y conteos sin fecha.
 *
 * VERSION anterior: v27.2 (2026-10-19) | totales convertidos en fecha, cuentas por pagar por factura
 *
 * v27.2 — (1) "Particular" salia con $7 billones: la venta mandaba el total como texto ("6.03") y la hoja
 *   lo convertia en FECHA cuando los centavos iban de 01 a 12. Ahora se guarda como numero, toda lectura
 *   pasa por usdCelda_() y repararTotalesComoFecha() recupera los que ya quedaron mal. Las estadisticas de
 *   clientes se agrupan por cedula. (2) Cuentas por pagar: el pago se reparte entre facturas (lo que sobra
 *   de una pasa a la siguiente), action=cxp trae TODAS las facturas con pagos, foto y productos, y el pago
 *   tiene candado, ID para no duplicar y se puede dirigir a una factura.
 *
 * VERSION anterior: v27.1 (2026-10-14) | un filtro en una hoja ya no da un error en ingles
 *
 * v27.1 — Recepcion fallo con "This operation is not supported on a range with a filtered out row".
 *   Causa: una hoja con un FILTRO puesto (y filas ocultas) no deja agregar filas por script. Ahora el
 *   mensaje dice en espanol que hay que quitar el filtro (Datos > Quitar filtro). Y el producto nuevo de
 *   una recepcion no se crea dos veces si el primer intento fallo despues de crearlo.
 *
 * VERSION anterior: v27 (2026-09-24) | seguridad, disponible, anular venta, cuentas para el flujo de caja
 *
 * v27 — lo que cambia, en el orden en que importa:
 *   SEGURIDAD (auditoria #5, #6, #7, #8, #10, #11)
 *   - El login falla CERRADO: solo un NO escrito a mano en CONFIG!B15 lo apaga. Vacio, error o texto raro
 *     = login activo. Antes, si CONFIG no se leia, todos entraban como socio sin clave.
 *   - Una sesion por DISPOSITIVO (hoja SESIONES): Rodolfo y Reinaldo ya no se sacan entre si. Las sesiones
 *     abiertas antes de v27 siguen valiendo hasta vencer. Cambiar el PIN cierra todas las de esa persona.
 *   - 5 PIN errados bloquean ese usuario 15 minutos.
 *   - stock y nota ya no entregan el costo a un vendedor.
 *   - La venta rechaza lista vacia, cantidades/precios invalidos, total negativo, credito mayor que el total
 *     y un total que no cuadra con sus productos (fuera de 50%-125%). El costo SIEMPRE sale de la hoja.
 *     El apartado congela el costo de la hoja; la devolucion toma precio y costo de la nota original.
 *   - Solo se guardan fotos de Cloudinary sin comillas ni signos raros.
 *   - El autor de abonos, apartados, pagos a proveedor, liquidaciones y tasa lo pone el servidor.
 *   INVENTARIO
 *   - action=stock trae APARTADO y DISPONIBLE (stock - apartado). Reservan los apartados abiertos o listos
 *     sin vencer, y los contra pedido solo cuando ya llegaron. Sin conteo, disponible = null.
 *   - Vender mas de lo disponible NO se bloquea: la venta sale con 'avisos' y queda en SOBREVENTAS.
 *   DINERO
 *   - La deuda de un cliente se agrupa por CEDULA, no por nombre ("TALLER DIESEL" y "Taller Diesel Luis"
 *     eran dos cuentas). La deuda de un aliado en Liquidacion tambien se busca por cedula.
 *   - tipo=anular_venta (solo socios): quita venta, detalle, deuda y comision juntos y deja copia en
 *     VENTAS_ANULADAS. No anula ventas con factura, con devoluciones, ni entregas de apartado.
 *   - Devolucion: baja la comision del aliado (fila negativa) y no deja "devolver" en pago movil una nota
 *     a credito que el cliente aun debe. Liquidacion no paga si las comisiones suman cero o menos.
 *   - Gasto con candado y sin duplicar (por ID_GASTO). Costeo recuperable: COSTEADA se marca al final y
 *     la deuda con el proveedor no se duplica en un reintento (auditoria #4).
 *   FLUJO DE CAJA (captura desde el 1/10; el reporte viene despues)
 *   - Hoja CUENTAS (Efectivo USD, Efectivo Bs, Banesco, Bancamiga, Bancrecer, Bancrecer Empresarial, Zelle,
 *     Binance) y action=cuentas. Hoja MOV_CUENTAS y tipo=mov_cuenta: saldo inicial, traspasos y cambios de
 *     moneda, ajustes de arqueo, retiros/aportes/reembolsos de socios.
 *   - Compra de contado: la cuenta de donde salio, o el socio que la pago (queda como prestamo).
 *   - action=equivalencias: la ultima hoja publicada ya se puede despublicar.
 *   CONCILIACION
 *   - Compara solo los renglones originales con la venta (devoluciones y cambios aparte), revisa cambios
 *     con diferencia sin cobrar, el numero de nota en las tres hojas, y las fechas con dia y mes invertidos
 *     del historico. repararFechasInvertidas() las corrige de una vez desde el editor.
 *
 * VERSION anterior: v26.2 (2026-09-23) | conciliacion de solo lectura
 *
 * v26.2 — conciliar(): se ejecuta desde el editor y deja el resultado en la hoja CONCILIACION. No modifica
 *   ninguna hoja de datos (probado contra el libro real: cero escrituras fuera de CONCILIACION). No llama
 *   a estadoCxc_ porque esa funcion ESCRIBE en CXC_MOV (completarProductos_): calcula el estado de las
 *   notas por su cuenta con la misma regla. Revisa 11 controles: ID repetido, duplicado con ID distinto
 *   (a menos de 30 min), venta partida en dos IDs, venta sin detalle, detalle sin venta, renglon repetido,
 *   detalle que no cuadra, notas repetidas y faltantes, CXC (deuda de venta inexistente, credito sin cargo,
 *   cargo distinto, cargo doble), abonos repetidos, comisiones (aliado o venta inexistente, congelada con
 *   la nota pagada), compras a credito sin CXP y facturas numeradas sin registro.
 *   Tambien: el aviso de repararComisionesCobradas() sale del candado (en v26.1 lo retenia mientras
 *   esperaba que alguien tocara Aceptar, y las ventas desde los telefonos fallaban).
 *
 * VERSION: v26.1 (2026-09-23) | una venta repetida ya no se escribe dos veces
 *
 * v26.1 — El 23/09 se duplico otra venta (unos aceites Xpeso): salio un error y Reinaldo registro
 *   otra vez. Dos causas, las dos corregidas:
 *   1. EL CANDADO NO VACIABA LA HOJA. Ninguna funcion llamaba SpreadsheetApp.flush() antes de soltar
 *      el candado. Apps Script acumula las escrituras y las manda al final; si el candado se suelta
 *      antes, el siguiente intento puede buscar el ID de la venta, no encontrarlo todavia, y escribirla
 *      otra vez. Google lo pide explicitamente para LockService. Se agrego en los 18 puntos donde se
 *      suelta un candado: ventas, abonos, apartados, costeo, notas, facturas, todo lo que toca dinero.
 *   2. LA VENTA NO DECIA QUE YA ESTABA. guardarVenta_ reconocia la repetida y no la duplicaba, pero
 *      devolvia el mismo numero de nota que una nueva. Ahora la respuesta trae 'repetida', y la
 *      pantalla dice "Esta venta YA estaba registrada como nota X. NO se duplico."
 *
 * VERSION anterior: v26 (2026-09-22) | integridad: abono, apartado y comision del aliado
 *
 * v26 — tres fallos que mueven dinero, los tres confirmados en produccion el 22/09:
 *   1. ABONO IDEMPOTENTE. guardarAbono_ escribia el idAbono en la hoja y NUNCA lo buscaba. Con mala
 *      senal la pantalla dice "reintenta", el telefono reenvia, y quedaban dos abonos por el mismo
 *      pago: el saldo del cliente bajaba el doble. Ahora se busca antes de escribir, dentro del lock
 *      que ya tenia doPost, y la respuesta trae 'repetido' para que la app lo diga.
 *   2. ENTREGA DE APARTADO SIN DUPLICAR. El idVenta llevaba un timestamp: si el script se caia entre
 *      crear la venta y marcar ENTREGADO, el reintento generaba una SEGUNDA venta con otro ID, con
 *      su nota y su descuento de inventario. Ahora el ID sale del numero de apartado, que es unico.
 *   3. COMISION DEL ALIADO QUE SE DESCONGELA. Una venta a credito con aliado nacia con la comision en
 *      'PENDIENTE COBRO' y NINGUNA linea de codigo la sacaba de ahi cuando el cliente pagaba: el
 *      negocio quedaba debiendo comisiones que el sistema jamas mostraba como pagaderas. Ahora, al
 *      quedar la nota PAGADA COMPLETA, pasa a 'PENDIENTE' y entra a la liquidacion.
 *      Para lo ya registrado: ejecutar UNA VEZ repararComisionesCobradas() desde el editor.
 *
 * VERSION anterior: v25.1 (2026-09-21) | dos correcciones urgentes
 *
 * v25.1:
 *   - LA VENTA ESTABA BLOQUEADA PARA LOS VENDEDORES. El permiso se calculaba desde data.tipo, pero la
 *     venta no manda 'tipo' (se despacha por data.vendedor). Caia en '' y deny-by-default la trataba
 *     como accion de socios. Desde que se encendio el login, Reinaldo no podia registrar una venta;
 *     no se noto porque un socio pasa igual. Ahora claveDePost_() reconoce lo mismo que el despacho.
 *     Efecto secundario: recien ahora se aplica de verdad "el vendedor es quien inicio sesion".
 *   - LA HORA SALIA COMO "Sat Dec 30 1899". La hoja convertia el texto "08:05" en valor de hora, que
 *     por dentro es una fecha de 1899. Se arregla al escribir (celda en texto) y al leer (horaTexto_),
 *     asi que las filas que ya quedaron mal tambien se ven bien.
 *
 * v25 — TAREAS. Dos hojas nuevas, TAREAS (que hay que hacer) y TAREAS_DIA (que se hizo).
 *   - Tres tipos de tarea. AUTO se cuenta sola con lo que la persona ya registro en el sistema
 *     (fotos nuevas, conteos, demanda, ventas): nadie la marca, asi que nadie la puede inflar.
 *     ENLACE exige el link de la publicacion como prueba. CHECK se marca a mano y por eso es la
 *     mas debil: se usa solo donde no queda rastro, como abrir la tienda.
 *   - TAREAS_DIA guarda UNA fila por tarea-persona-dia. Volver a marcar reescribe la fila, no apila.
 *   - Tareas propias: lo que la persona hizo sin que nadie se lo mandara. Se guarda aparte.
 *   - action=rendimiento devuelve TRES marcadores separados — cumplimiento, volumen, iniciativa —
 *     y ninguno se promedia con otro. Un numero unico esconde justo lo que hay que ver.
 *   - CORRECCION: VERSION_SCRIPT seguia en v21.4 mientras el encabezado decia v24. El sello que
 *     sirve para saber que hay desplegado estaba mintiendo. Ahora se cambia junto con el encabezado.
 *   - Correr prepararTareas() una vez desde el editor para crear las hojas.
 *
 * v24:
 *   - Hoja FOTOS_LOG: cada carga de fotos deja quien, cuando, que producto, cuantas fotos NUEVAS y cuantas
 *     reemplazo. Hasta ahora una foto se escribia en la fila del producto y no quedaba rastro de nada: no
 *     habia forma de saber quien trabajo el catalogo ni cuanto.
 *   - action=ventas devuelve tambien conteos y demanda del periodo, para poder medir por persona sin pedir
 *     otra vez lo mismo.
 *
 * v23 (2026-09-19): ficha del producto y cambio de precio con registro.
 *
 * v23 — INVENTARIO PARTIDO EN DOS, como compras:
 *   - action=producto&codigo=X: la ficha completa de un producto. Stock, costo, precio, margen y el
 *     historial de todo lo que le paso: ventas, devoluciones, compras y conteos, en una sola linea de tiempo.
 *     Solo socios: lleva el costo.
 *   - tipo=precio: cambia el precio de venta de un producto. Es la primera vez que se puede hacer sin abrir
 *     la hoja a mano. Cada cambio queda en PRECIOS_LOG con quien, cuando, de cuanto a cuanto y por que.
 *     Hasta ahora un precio cambiaba sin dejar rastro: cuando el margen de un producto se movia, no habia
 *     forma de saber si fue el costo o alguien que toco el precio.
 *
 * v22.1 (2026-09-19): las notas de METODOS_PAGO salian como metodos de pago.
 *
 * v22.1: las filas de notas de METODOS_PAGO aparecian como metodos de pago en la pantalla de venta. Un
 *        metodo real tiene METODO y MONEDA; una nota solo tiene texto en la primera columna. Ahora se
 *        exige lo primero, asi que cualquier fila suelta en esa hoja se ignora en vez de ensuciar la venta.
 *
 * v22 — LIQUIDACION DE ALIADOS. El aliado deja de ser una lista aparte y pasa a ser una fila de CLIENTES:
 *   CLIENTES gana tres columnas: J ALIADO (SI/NO), K COMISION_PCT, L NEGOCIO.
 *
 *   Por que importa: cuando un aliado se lleva mercancia a credito, esa deuda vive en CXC_MOV a nombre del
 *   cliente, y su comision vive en COMISIONES a nombre del aliado. Siendo dos registros distintos, se le
 *   podia pagar la comision completa a alguien que debia mercancia y nada avisaba. Ahora es la misma persona,
 *   con la misma cedula, y la liquidacion resta.
 *
 *   - El PORCENTAJE lo pone el servidor, no el telefono: se lee de CLIENTES al guardar la venta. Asi no se
 *     puede alterar desde el navegador y no hace falta mandarselo al telefono de un vendedor.
 *   - SIN AUTOCOMISION: si el aliado de la venta es el mismo cliente que compra, no se genera comision.
 *   - COMISIONES gana COMISION_USD (columna N): la comision se guardaba solo en Bs y la deuda esta en USD.
 *     Sin eso, restar una de otra dependia de la tasa del dia en que se liquida, no la de la venta.
 *   - action=liquidacion: por aliado, comisiones cobrables + deuda + neto a pagar.
 *   - tipo=liquidar_aliado: marca las comisiones PAGADA, abona la deuda con metodo COMPENSACION (no es
 *     dinero que entro: si entrara como cobro normal, la caja cuadraria de mas) y deja el neto pagado.
 *
 * v21.6 (2026-09-19): una recepcion reenviada ya no se duplica.
 *
 * v21.6: una recepcion reenviada ya no se duplica. Era el mismo fallo que se corrigio en ventas con v20, que
 *        quedo fuera en compras. Ahora se identifica por ID_COMPRA y, si ya existe, no se escribe nada y se
 *        devuelve lo de la primera vez. Importa mas de lo que parece: al duplicarse no solo entraba la
 *        recepcion dos veces (y el stock con ella), sino que los productos marcados como NUEVOS se creaban
 *        otra vez en LISTA DE PRODUCTOS, ensuciando el catalogo con codigos repetidos.
 *
 * v21.5: cada fila de action=productos lleva al final su NUMERO DE FILA real en la hoja. boparts_fotos.html
 *        la calculaba contando filas del CSV; como esta respuesta omite las filas sin producto, esa cuenta
 *        se habria corrido y una foto podia caer en otro producto.
 *
 * v21.4: cada respuesta del script incluye su version (campo "v"). Asi, cuando una pantalla falla, se sabe en
 *        un vistazo si el script desplegado es el que corresponde o quedo uno viejo. Es el error mas comun al
 *        instalar: guardar con Ctrl+S no despliega; hay que hacer Implementar > Nueva version.
 *
 * v21.3: CORRIGE index v10. El CSV publicado entregaba TODAS las celdas como texto; la hoja las entrega con
 *        su tipo real (numero, fecha). Un codigo numerico llegaba como numero y la pantalla reventaba con
 *        "(q[0] || '').trim is not a function". Ahora action=productos y action=catalogo devuelven cada celda
 *        ya convertida a texto, igual que hacia el CSV. Las fechas salen como dd/MM/yyyy.
 *
 * v21.2: action=quienes devuelve los nombres activos para llenar el desplegable del login. Es la UNICA
 *        accion que no exige sesion, porque hace falta antes de tener una. No entrega PIN, ni hash, ni token.
 *
 * v21.1: action=metodos devuelve los metodos de pago y los aliados desde las hojas METODOS_PAGO y ALIADOS,
 *        para que agregar un banco o cambiar una comision se haga en la hoja y no en el codigo. La primera
 *        vez, si la hoja esta vacia, se llena con exactamente los valores que hoy estan escritos dentro de
 *        boparts_ventas.html: el dia que se instala, nada cambia.
 *
 * v21 — BLOQUE D, parte 1: identidad en el servidor. NO cambia nada en la operacion hasta que se active.
 *
 *   INTERRUPTOR: CONFIG!B15. Escribe "SI" para exigir sesion, "NO" (o vacio) para trabajar como hasta hoy.
 *   Es una celda, no codigo: si algo sale mal en plena venta, escribes NO y en segundos todo vuelve a funcionar
 *   sin redesplegar nada.
 *
 *   Lo que agrega:
 *     - Hoja USUARIOS: quien puede entrar, con que PIN y con que rol (SOCIO o VENDEDOR).
 *       Los PIN se ponen desde la hoja, en la columna PIN_NUEVO; el script los convierte a hash y borra el
 *       texto en claro. El PIN nunca queda escrito en ningun lado.
 *     - tipo 'login': valida usuario + PIN y devuelve un token que vale 12 horas.
 *     - Cada accion exige un rol minimo, verificado AQUI, no en el telefono.
 *     - action=productos y action=catalogo: sirven LISTA DE PRODUCTOS y CATALOGO PROVEEDORES por el script,
 *       para poder despublicar esos CSV. A un VENDEDOR se le entrega la lista SIN las columnas de costo.
 *     - La venta rellena el costo de cada linea desde la hoja si el telefono no lo manda, para que el costo
 *       deje de viajar por internet y no se pueda alterar desde el navegador.
 *
 *   Revocar a alguien: borra su TOKEN en USUARIOS o pon NO en ACTIVO. Surte efecto en la siguiente llamada.
 *
 * v20 (2026-09-17) | va con ventas v13.3, compras v2.3, inventario v1.3, devoluciones v1.3, gerencia v2.3
 *
 * v20 — integridad. Corrige tres fallos que podian ensuciar los datos:
 *   1. El conteo de inventario contaba los movimientos del MISMO dia anteriores al conteo. Ahora el corte es por
 *      fecha y hora: solo cuentan las ventas y compras posteriores al instante del conteo.
 *   2. Una venta reenviada se guardaba dos veces. Ahora cada venta se identifica por ID_VENTA y, si ya existe,
 *      el script devuelve el resultado anterior en vez de duplicarla. Igual para costeos y devoluciones.
 *   3. La venta escribia cabecera y consumia numero de nota antes de validar. Ahora valida todo primero.
 *
 * v19.2: si algo falla dentro de un doGet, se devolvia la pagina de error de Google (HTML) y las apps mostraban
 *        "Unexpected token '<'". Ahora doGet responde siempre JSON con el motivo. buscarNota_ tolera hojas con
 *        menos columnas de las esperadas.
 *
 * v19.1: el costeo tambien fija el PRECIO de venta de cada producto (columna I de LISTA DE PRODUCTOS) y limpia la
 *        marca "NUEVO - SIN PRECIO" de la columna REF. Asi el producto sale del costeo listo para vender.
 *
 * v19: IVA, tasa BCV y factura fiscal. CONFIG guarda la tasa BCV (B10, con su fecha en B11) ademas de la tasa de
 *      trabajo, y la numeracion de factura (B12) y de control (B13, hasta B14, del rango de la imprenta).
 *      doGet action=nextFactura entrega el siguiente par numero/control. La venta guarda base, IVA, total,
 *      tasa BCV y, si se pago con Cashea, inicial, financiado, comision (4% del total + 4% del financiado) y neto.
 *      Hoja FACTURAS con el correlativo fiscal.
 *
 * v18: costeo de compras y cuentas por pagar. Al costear una recepcion se ponen los costos de cada linea, se define
 *      si fue de contado o a credito (con sus dias), se actualiza el costo del producto por PROMEDIO PONDERADO y,
 *      si quedo a credito, nace el compromiso de pago en CXP_MOV (con abonos parciales).
 *
 * v17.1: el bloque de FOTOS se activaba con cualquier mensaje que trajera 'codigo', y se tragaba los conteos de
 *        inventario (respondia ok sin guardar nada). Ahora solo atiende mensajes sin 'tipo' y con imagenes.
 *
 * v17: inventario por conteo. Cada producto arranca cuando se cuenta por primera vez: LISTA DE PRODUCTOS guarda
 *      STOCK_CONTEO (O) y FECHA_CONTEO (P), y desde esa fecha se suman las compras y se restan las ventas,
 *      devoluciones y cambios. Cada recuento queda en la hoja CONTEOS; si hay diferencia, se marca para revision.
 *
 * v16: ficha de cliente. CLIENTES suma LIMITE_USD (H) y DIAS_PLAZO (I). Guardar un cliente ya no duplica: busca
 *      por cedula o telefono (que son unicos) y actualiza. doGet action=clientes devuelve tambien esos campos y
 *      action=cliente_stats las metricas de un cliente (compras, frecuencia, margen, pago, productos).
 *
 * v15: devoluciones y cambios. doGet action=nota devuelve las lineas de una nota de entrega; doPost tipo='devolucion'
 *      registra la devolucion o el cambio: escribe lineas negativas en VENTAS_DETALLE (con su costo original) y las
 *      del producto nuevo si es cambio, de modo que margen y stock queden correctos. Hoja DEVOLUCIONES.
 *
 * v14: apartados y contra pedido. Hojas APARTADOS (cabecera), APARTADOS_DET (productos con precio y costo
 *      congelados) y APARTADOS_MOV (abonos, devoluciones, credito a favor). El abono NO es venta: la venta se
 *      registra al entregar, usando los anticipos como forma de pago.
 *
 * v13: tasa BCV centralizada en CONFIG!B4 (fecha y quien la fijo en B5/B6). doGet action=config la entrega a todas
 *      las apps; doPost tipo='tasa' la cambia (solo desde Gerencia). Historial en la hoja TASAS.
 *      Ventas a socio: llegan con canal 'SOCIO' y precio de costo; no son ventas normales para el reporte.
 *
 * v12.2: las fechas reales de la hoja no pasaban la prueba `instanceof Date` (llegan de otro contexto) y quedaban
 *        sin interpretar: ningun periodo sumaba. Ahora se reconocen por su comportamiento y se convierten con la
 *        zona horaria de Venezuela, no la del proyecto (que estaba en Los Angeles y corria las fechas un dia).
 *
 * v12.1: las fechas guardadas como texto ISO ('2026-06-29') no se reconocian y esas filas quedaban fuera de todos
 *        los periodos. iso_() ahora acepta ISO, d/m/aaaa y Date. Nuevo doGet action=diag para ver como esta
 *        guardada la fecha en cada hoja.
 *
 * v12: doGet action=ventas&desde=&hasta= devuelve VENTAS_DETALLE, VENTAS y GASTOS del periodo (app de gerencia).
 *      Solo lectura; no publica ninguna hoja nueva como CSV.
 *
 * v11.5: fotos se guardan buscando el producto por CODIGO (col A); la fila solo se usa como respaldo.
 *        Asi no se escriben fotos en el producto equivocado si alguien ordena o inserta filas.
 *
 * v11.4: si un cargo de CXC_MOV no tiene productos (cargos anteriores a v11.3), se buscan en VENTAS por ID_VENTA
 *        y se escriben en la columna Q, una sola vez. Tambien se completa el encabezado PRODUCTOS si falta.
 *
 * v11.3: CXC_MOV guarda los productos del cargo (col Q) y las fechas se devuelven ya formateadas dd/mm/aaaa.
 *
 * v11.2: cuenta corriente de socios. Hoja SOCIOS_MOV: un gasto pagado por RODOLFO o JAVIER genera un PRESTAMO
 *        (la tienda le debe al socio). REEMBOLSO, APORTE_CAPITAL y RETIRO se registran desde gerencia (doPost tipo='socio').
 *        doGet action=socios → saldo por socio.
 *
 * v11.1: doPost tipo='gasto' → hoja GASTOS (se crea sola). Compras de inventario NO van aqui: entran por COMPRAS.
 *
 * v11: Compras (recepcion sin costo): doGet action=proveedores; doPost tipo='proveedor' y tipo='compra'.
 *      Hojas COMPRAS, COMPRAS_DETALLE y PROVEEDORES se crean solas. Productos nuevos se agregan a LISTA DE PRODUCTOS
 *      sin costo ni precio (REF = 'NUEVO - SIN PRECIO') para que los socios los completen.
 *
 * v10.5: doGet action=clientes devuelve la hoja CLIENTES (respaldo cuando el CSV publicado no responde).
 *
 * v10.2: cada venta recibe su numero de nota (CONFIG!B2) al registrarse y lo devuelve en la respuesta;
 *        VENTAS col Y, VENTAS_DETALLE col P y CXC_MOV col G se escriben de una vez. nextNota queda solo por compatibilidad.
 *
 * v10: doGet action=nextCot (contador en CONFIG!B3) y doPost tipo='cotizacion' → hoja COTIZACIONES (se crea sola).
 *
 * v9.1: las fechas que llegan como texto 'd/m/aaaa' se convierten a fecha real antes de guardar y se formatean
 *       dd/MM/yyyy, para que no dependan de la configuracion regional de la hoja (10/9 se leia como 9 de octubre).
 *
 * Cambios v9:
 *   - VENTAS: columnas Z=CLIENTE, AA=CLIENTE_RIF, AB..AD=MONEDA_1..3, AE=CREDITO_USD.
 *   - Nueva hoja CXC_MOV (cuentas por cobrar): CARGO automatico al vender a credito, ABONO desde Cobros.
 *   - COMISIONES: venta a credito entra como 'PENDIENTE COBRO'.
 *   - doGet action=cxc → saldos por cliente y notas pendientes (deuda en USD, abonos a las notas mas viejas primero).
 *   - doPost tipo='abono' → registra abono y devuelve el saldo nuevo.
 *   - Manual, una vez: en VENTAS escribir en Z1..AE1: CLIENTE, CLIENTE_RIF, MONEDA_1, MONEDA_2, MONEDA_3, CREDITO_USD.
 *     En CLIENTES escribir CREDITO en G1 y poner SI en los clientes autorizados.
 *
 * Cambios v8:
 *
 * Cambios v8 (todo lo demás es idéntico a v7):
 *   - VENTAS: guarda ID_VENTA en columna X (24) y NOTA_NUM en columna Y (25).
 *   - Nueva hoja VENTAS_DETALLE: una fila por producto vendido, con costo congelado.
 *   - COMISIONES: agrega ID_VENTA en columna L (12) para poder cruzar.
 *   - nextNota acepta &idVenta=... y escribe el número en VENTAS y VENTAS_DETALLE.
 *   - Lock en la venta para que dos vendedores no escriban a la vez.
 *
 * Instalar: pegar completo sobre el Code.gs actual > Guardar >
 * Implementar > Administrar implementaciones > lápiz > Versión: Nueva versión > Implementar.
 * (La URL /exec no cambia.) Para volver a v7: mismo menú, elegir la versión anterior.
 *
 * Una sola vez, a mano: en VENTAS escribir "ID_VENTA" en X1 y "NOTA_NUM" en Y1.
 */

var SH_VENTAS   = 'VENTAS';
var SH_DETALLE  = 'VENTAS_DETALLE';
var SH_CXC      = 'CXC_MOV';
var COL_ID      = 24;   // X
var COL_NOTA    = 25;   // Y

// ============================================================
// BLOQUE D — IDENTIDAD Y ROLES (v21)
// ============================================================
var SH_USUARIOS = 'USUARIOS';
var SAL_PIN     = 'BoParts.2026.';        // sal del hash: cambiarla invalida todos los PIN a la vez
var HORAS_SESION = 12;
var SH_SESIONES = 'SESIONES';
var MAX_INTENTOS = 5, MIN_BLOQUEO = 15;

// USUARIOS: A NOMBRE, B ROL, C ACTIVO, D PIN_NUEVO, E PIN_HASH, F TOKEN, G TOKEN_VENCE, H ULTIMO_ACCESO
var U_NOMBRE = 1, U_ROL = 2, U_ACTIVO = 3, U_PIN_NUEVO = 4, U_HASH = 5, U_TOKEN = 6, U_VENCE = 7, U_ULT = 8;

// CLIENTES: A NOMBRE, B RIF, C TEL, D DIR, E NOTA, F CREADO, G CREDITO, H LIMITE, I DIAS,
//           J ALIADO (SI/NO), K COMISION_PCT, L NEGOCIO     <- las tres ultimas, v22
var CLI_COLS = 21, CLI_ALIADO = 10, CLI_PCT = 11, CLI_NEGOCIO = 12;
// v28.11 — M CORREO (v28.5) y la direccion por partes. D DIRECCION queda como la direccion COMPLETA, armada de las
// partes: es la que leen la nota, la factura y todo lo viejo. La referencia no entra en D (no es domicilio fiscal).
var CLI_CORREO = 13, CLI_ESTADO = 14, CLI_CIUDAD = 15, CLI_SECTOR = 16, CLI_CALLE = 17, CLI_LOCAL = 18, CLI_REF = 19;
// v28.18 — T CUENTA_BCV (SI = su deuda se lleva en $ Ref BCV) y U BCV_DESDE (cuando se activo)
var CLI_BCV = 20, CLI_BCV_DESDE = 21;

// Se asegura de que CLIENTES tenga las tres columnas nuevas, con su encabezado.
function prepararClientes_(ss) {
  var sh = ss.getSheetByName('CLIENTES');
  if (!sh) return null;
  var cab = ['ALIADO', 'COMISION_PCT', 'NEGOCIO', 'CORREO', 'ESTADO', 'CIUDAD', 'SECTOR', 'CALLE', 'LOCAL', 'REFERENCIA', 'CUENTA_BCV', 'BCV_DESDE'];
  for (var i = 0; i < cab.length; i++) {
    var col = CLI_ALIADO + i;
    if (!String(sh.getRange(1, col).getValue() || '').trim()) sh.getRange(1, col).setValue(cab[i]);
  }
  return sh;
}

// Un cliente marcado como aliado. Devuelve null si no lo es.
function aliadoPorClave_(ss, nombre, cedula) {
  var sh = prepararClientes_(ss);
  if (!sh || sh.getLastRow() < 2) return null;
  var ced = soloDigitos_(cedula), nom = String(nombre || '').trim().toUpperCase();
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, CLI_COLS).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][CLI_ALIADO - 1] || '').trim().toUpperCase() !== 'SI') continue;
    var c2 = soloDigitos_(vals[i][1]);
    var coincide = (ced && c2 && c2 === ced) || (!ced && nom && String(vals[i][0] || '').trim().toUpperCase() === nom);
    if (coincide) {
      return {fila:i + 2, nombre:String(vals[i][0] || ''), cedula:String(vals[i][1] || ''),
              pct:Number(vals[i][CLI_PCT - 1]) || 0, negocio:String(vals[i][CLI_NEGOCIO - 1] || '')};
    }
  }
  return null;
}

// Todos los aliados activos, para el desplegable de la venta.
function listaAliados_(ss) {
  var sh = prepararClientes_(ss);
  var out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, CLI_COLS).getValues().forEach(function(r) {
    if (String(r[CLI_ALIADO - 1] || '').trim().toUpperCase() !== 'SI') return;
    var nom = String(r[0] || '').trim();
    if (!nom) return;
    out.push({id:String(r[1] || '').trim() || nom.toUpperCase(), nombre:nom,
              negocio:String(r[CLI_NEGOCIO - 1] || '').trim(), pct:Number(r[CLI_PCT - 1]) || 0,
              cedula:String(r[1] || '').trim()});
  });
  return out;
}

// Rol minimo de cada accion. Lo que no este aqui exige SOCIO: se niega por defecto, no se permite por defecto.
var PERMISOS_GET = {
  config:'VENDEDOR', nextNota:'VENDEDOR', nextCot:'VENDEDOR', nextFactura:'VENDEDOR', nota:'VENDEDOR',
  apartados:'VENDEDOR', proveedores:'VENDEDOR', stock:'VENDEDOR', conteos:'VENDEDOR', clientes:'VENDEDOR',
  cxc:'VENDEDOR', cxc_diferencial:'SOCIO', redondeos:'SOCIO', tasas_dia:'SOCIO', cashea_pendientes:'SOCIO', pagos_banco:'VENDEDOR', productos:'VENDEDOR', catalogo:'VENDEDOR', metodos:'VENDEDOR', equivalencias:'VENDEDOR', cuentas:'VENDEDOR',
  tareas:'VENDEDOR', prov_mapa:'VENDEDOR',
  producto:'SOCIO',
  ventas:'SOCIO', socios:'SOCIO', cxp:'SOCIO', cliente_stats:'SOCIO', compras:'SOCIO', diag:'SOCIO',
  liquidacion:'SOCIO', rendimiento:'SOCIO', dinero:'SOCIO', gastos:'SOCIO', demanda_listas:'VENDEDOR', demanda_analisis:'VENDEDOR',
  documentos:'VENDEDOR', documento:'VENDEDOR'
};
var PERMISOS_POST = {
  fotos:'VENDEDOR', cliente:'VENDEDOR', demanda:'VENDEDOR', conteo:'VENDEDOR', gasto:'VENDEDOR',
  proveedor:'VENDEDOR', compra:'VENDEDOR', cotizacion:'VENDEDOR', abono:'VENDEDOR', venta:'VENDEDOR',
  factura_venta:'VENDEDOR', factura_digital:'VENDEDOR', apartado:'VENDEDOR', apartado_abono:'VENDEDOR', apartado_entregar:'VENDEDOR',
  tarea_marcar:'VENDEDOR', tarea_propia:'VENDEDOR', demanda_estado:'VENDEDOR',
  costeo:'SOCIO', cxp_abono:'SOCIO', conteo_revision:'SOCIO', devolucion:'SOCIO', apartado_cerrar:'SOCIO',
  tasa:'SOCIO', bcv_auto:'SOCIO', socio:'SOCIO', liquidar_aliado:'SOCIO', precio:'SOCIO', tarea_def:'SOCIO',
  anular_venta:'SOCIO', mov_cuenta:'SOCIO', anular_gasto:'SOCIO', consumo_interno:'SOCIO', region:'SOCIO', cambiar_cliente:'SOCIO', cashea_config:'SOCIO', cashea_liquidar:'SOCIO', cerrar_transicion:'SOCIO', pago_banco_estado:'SOCIO'
};

// v27 — FALLA CERRADO (auditoria #5). Antes, si CONFIG no se podia leer o B15 traia cualquier cosa
// distinta de SI, el login se apagaba y TODO el mundo entraba como socio sin clave. Ahora el login
// solo se apaga si alguien escribe NO a mano en CONFIG!B15. Vacio, error o texto raro = login activo.
function authActiva_(ss) {
  try {
    var v = String(ss.getSheetByName('CONFIG').getRange('B15').getValue() || '').trim().toUpperCase();
    return v !== 'NO';
  } catch (err) { return true; }
}

function hojaUsuarios_(ss) {
  var sh = ss.getSheetByName(SH_USUARIOS);
  if (!sh) {
    sh = ss.insertSheet(SH_USUARIOS);
    sh.appendRow(['NOMBRE','ROL','ACTIVO','PIN_NUEVO','PIN_HASH','TOKEN','TOKEN_VENCE','ULTIMO_ACCESO']);
    sh.appendRow(['Rodolfo Osuna','SOCIO','SI','','','','','']);
    sh.appendRow(['Javier Boves','SOCIO','SI','','','','','']);
    sh.appendRow(['Reinaldo Cuicas','VENDEDOR','SI','','','','','']);
    sh.setFrozenRows(1);
    sh.getRange('D:E').setNumberFormat('@');
  }
  return sh;
}

// v27 — UNA SESION POR DISPOSITIVO (auditoria #11). Antes cada usuario tenia UN solo token en USUARIOS:
// entrar desde el telefono sacaba la computadora, y viceversa. Ahora cada inicio de sesion es una fila
// de SESIONES. USUARIOS!F (TOKEN) queda solo para las sesiones abiertas antes de v27, que siguen valiendo
// hasta que venzan: el dia del despliegue nadie tiene que volver a entrar.
// SESIONES: A TOKEN, B NOMBRE, C CREADA, D VENCE, E DISPOSITIVO
function hojaSesiones_(ss) {
  return hojaAp_(ss, SH_SESIONES, ['TOKEN','NOMBRE','CREADA','VENCE','DISPOSITIVO']);
}

// Cierra todas las sesiones de un usuario (cambio de PIN). Devuelve cuantas cerro.
function cerrarSesionesDe_(ss, nombre) {
  var sh = ss.getSheetByName(SH_SESIONES);
  if (!sh || sh.getLastRow() < 2) return 0;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  var cache = CacheService.getScriptCache(), n = 0;
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][1] || '').trim().toUpperCase() !== String(nombre || '').trim().toUpperCase()) continue;
    cache.remove('ses_' + String(vals[i][0]));
    sh.deleteRow(i + 2); n++;
  }
  return n;
}

// Borra las sesiones vencidas. Se llama al iniciar sesion, que es poco frecuente: la hoja no crece sin fin.
function limpiarSesiones_(ss) {
  var sh = ss.getSheetByName(SH_SESIONES);
  if (!sh || sh.getLastRow() < 2) return;
  var vals = sh.getRange(2, 4, sh.getLastRow() - 1, 1).getValues(), ahora = Date.now();
  for (var i = vals.length - 1; i >= 0; i--) {
    var v = vals[i][0];
    if (!esFecha_(v) || v.getTime() < ahora) sh.deleteRow(i + 2);
  }
}

function hashPin_(pin) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SAL_PIN + String(pin));
  return bytes.map(function(b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('');
}

// Los PIN se escriben en claro en la columna PIN_NUEVO de la hoja. Aqui se convierten a hash y se borra el texto.
function sincronizarPines_(ss) {
  var sh = hojaUsuarios_(ss);
  if (sh.getLastRow() < 2) return sh;
  var n = sh.getLastRow() - 1;
  var vals = sh.getRange(2, 1, n, 8).getValues();
  for (var i = 0; i < n; i++) {
    var nuevo = String(vals[i][U_PIN_NUEVO - 1] || '').trim();
    if (!nuevo) continue;
    sh.getRange(i + 2, U_HASH).setValue(hashPin_(nuevo));
    sh.getRange(i + 2, U_PIN_NUEVO).setValue('');
    var cachePin = CacheService.getScriptCache();
    if (String(vals[i][U_TOKEN - 1] || '').trim()) cachePin.remove('ses_' + String(vals[i][U_TOKEN - 1]).trim());
    cachePin.remove('fallos_' + String(vals[i][U_NOMBRE - 1] || '').trim().toUpperCase());   // PIN nuevo = desbloqueado
    sh.getRange(i + 2, U_TOKEN).setValue('');       // cambiar el PIN cierra las sesiones abiertas
    sh.getRange(i + 2, U_VENCE).setValue('');
    cerrarSesionesDe_(ss, vals[i][U_NOMBRE - 1]);    // ...en todos los dispositivos
  }
  return sh;
}

// v27 — LIMITE DE INTENTOS (auditoria #11). 5 PIN errados seguidos bloquean ESE usuario 15 minutos.
// Se cuenta en la cache del script, no en la hoja: no deja rastro del PIN y no hace crecer ninguna hoja.
// Un PIN correcto borra el contador. Para desbloquear antes: esperar, o cambiar el PIN desde la hoja.
function login_(ss, d) {
  var sh = sincronizarPines_(ss);
  var usuario = String(d.usuario || '').trim().toUpperCase();
  var pin = String(d.pin || '').trim();
  if (!usuario || !pin) throw new Error('Falta usuario o PIN');
  var cache = CacheService.getScriptCache(), claveF = 'fallos_' + usuario;
  var fallos = Number(cache.get(claveF)) || 0;
  if (fallos >= MAX_INTENTOS) {
    throw new Error('Demasiados PIN errados. Ese usuario queda bloqueado ' + MIN_BLOQUEO + ' minutos.');
  }
  if (sh.getLastRow() < 2) throw new Error('No hay usuarios configurados');
  var n = sh.getLastRow() - 1;
  var vals = sh.getRange(2, 1, n, 8).getValues();
  for (var i = 0; i < n; i++) {
    if (String(vals[i][U_NOMBRE - 1] || '').trim().toUpperCase() !== usuario) continue;
    if (String(vals[i][U_ACTIVO - 1] || '').trim().toUpperCase() === 'NO') throw new Error('Usuario desactivado');
    var hash = String(vals[i][U_HASH - 1] || '').trim();
    if (!hash) throw new Error('Ese usuario todavia no tiene PIN. Escribelo en la columna PIN_NUEVO de la hoja USUARIOS.');
    if (hash !== hashPin_(pin)) {
      fallos++;
      cache.put(claveF, String(fallos), MIN_BLOQUEO * 60);
      var quedan = MAX_INTENTOS - fallos;
      throw new Error(quedan > 0 ? 'PIN incorrecto. Te quedan ' + quedan + ' intento(s).'
                                 : 'PIN incorrecto. Ese usuario queda bloqueado ' + MIN_BLOQUEO + ' minutos.');
    }
    cache.remove(claveF);
    var token = Utilities.getUuid().replace(/-/g, '');
    var ahora = new Date();
    var vence = new Date(ahora.getTime() + HORAS_SESION * 3600 * 1000);
    var nombre = String(vals[i][U_NOMBRE - 1]);
    limpiarSesiones_(ss);
    hojaSesiones_(ss).appendRow([token, nombre, ahora, vence, String(d.dispositivo || '').slice(0, 120)]);
    sh.getRange(i + 2, U_ULT).setValue(ahora);
    return {ok:true, tipo:'login', token:token, nombre:nombre,
            rol:String(vals[i][U_ROL - 1] || 'VENDEDOR').toUpperCase(),
            vence:Utilities.formatDate(vence, TZ_VE, 'yyyy-MM-dd HH:mm')};
  }
  throw new Error('Usuario no encontrado');
}

// Devuelve {nombre, rol} o lanza SESION (token invalido/vencido) o PERMISO (rol insuficiente).
// Solo con CONFIG!B15 = NO devuelve un usuario generico (modo de emergencia escrito a mano).
// v27: busca el token en SESIONES (y, por compatibilidad, en USUARIOS). El rol y ACTIVO se leen SIEMPRE
// de USUARIOS, asi que desactivar a alguien o cambiarle el rol surte efecto en la siguiente llamada.
// La cache solo guarda token -> nombre + vencimiento (10 min), para no leer SESIONES en cada consulta.
function auth_(ss, token, rolMin) {
  if (!authActiva_(ss)) return {nombre:'', rol:'SOCIO', libre:true};
  token = String(token || '').trim();
  if (!token) throw new Error('SESION');
  var sh = hojaUsuarios_(ss);
  if (sh.getLastRow() < 2) throw new Error('SESION');
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();

  var nombre = '', venceMs = 0;
  var cache = CacheService.getScriptCache();
  var enCache = cache.get('ses_' + token);
  if (enCache) {
    var p = enCache.split('|'); nombre = p[0]; venceMs = Number(p[1]) || 0;
  } else {
    var shS = ss.getSheetByName(SH_SESIONES);
    if (shS && shS.getLastRow() >= 2) {
      var sv = shS.getRange(2, 1, shS.getLastRow() - 1, 4).getValues();
      for (var k = 0; k < sv.length; k++) {
        if (String(sv[k][0] || '').trim() !== token) continue;
        nombre = String(sv[k][1] || ''); venceMs = esFecha_(sv[k][3]) ? sv[k][3].getTime() : 0;
        break;
      }
    }
    if (!nombre) {   // sesion abierta antes de v27
      for (var j = 0; j < vals.length; j++) {
        if (String(vals[j][U_TOKEN - 1] || '').trim() !== token) continue;
        nombre = String(vals[j][U_NOMBRE - 1] || ''); venceMs = esFecha_(vals[j][U_VENCE - 1]) ? vals[j][U_VENCE - 1].getTime() : 0;
        break;
      }
    }
    if (nombre && venceMs > Date.now()) cache.put('ses_' + token, nombre + '|' + venceMs, 600);
  }
  if (!nombre || venceMs < Date.now()) throw new Error('SESION');

  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][U_NOMBRE - 1] || '').trim().toUpperCase() !== nombre.trim().toUpperCase()) continue;
    if (String(vals[i][U_ACTIVO - 1] || '').trim().toUpperCase() === 'NO') throw new Error('SESION');
    var rol = String(vals[i][U_ROL - 1] || 'VENDEDOR').toUpperCase();
    if (rolMin === 'SOCIO' && rol !== 'SOCIO') throw new Error('PERMISO');
    return {nombre:String(vals[i][U_NOMBRE - 1]), rol:rol, libre:false};
  }
  throw new Error('SESION');   // el usuario ya no existe en USUARIOS
}

// v27 — auditoria #8. Una URL de foto valida: https, de Cloudinary, sin comillas, espacios ni < > `.
function urlFotoOk_(u) {
  return /^https:\/\/res\.cloudinary\.com\/[^\s"'<>`]+$/.test(String(u || '').trim());
}
// v28.31 — una compra grande puede tener VARIAS fotos de factura: se guardan en la misma celda separadas por " | ".
// Devuelve solo las que son de Cloudinary, en el mismo formato.
function fotosOk_(v) {
  return String(v || '').split('|').map(function(x) { return x.trim(); }).filter(urlFotoOk_).join(' | ');
}

// v27 — un rechazo es un NO del servidor ANTES de escribir nada (validacion). La pantalla puede decir
// "no se registro" sin mentir. Cualquier otro error puede haber llegado a escribir algo: ahi la pantalla
// dice "no se pudo confirmar" y el reintento es seguro porque el ID se conserva.
function rechazo_(msg) { var e = new Error(msg); e.rechazo = true; return e; }

// v27.2 — EL TOTAL QUE LA HOJA CONVIRTIO EN FECHA. La pantalla de venta mandaba el total como TEXTO
// ("6.03"), y la hoja, con configuracion de Venezuela, lee "6.03" como el 6 de marzo cuando los centavos
// van de 01 a 12. Queda guardado como fecha, y al sumarlo vale ~1.700.000.000.000 (milisegundos): de ahi
// el cliente "Particular" con $7 billones. Esta funcion lee cualquier celda de dinero: si es fecha,
// recupera el monto (dia.mes -> 6.03); si es texto, lo convierte; si es numero, lo deja.
function usdCelda_(v) {
  if (esFecha_(v)) {
    var p = Utilities.formatDate(v, TZ_VE, 'dd-MM').split('-');
    return round2_(Number(p[0]) + Number(p[1]) / 100);
  }
  if (typeof v === 'number') return v;
  var t = String(v == null ? '' : v).trim();
  if (!t) return 0;
  if (t.indexOf(',') >= 0 && t.indexOf('.') < 0) t = t.replace(',', '.');
  return Number(t) || 0;
}

function rolDe_(tabla, clave) {
  var r = tabla[clave];
  return r ? r : 'SOCIO';   // lo desconocido se trata como reservado a socios
}

/* v25.1 — QUE OPERACION ES ESTE POST.
   Aqui estuvo el error mas caro del Bloque D. No todo POST manda 'tipo': la venta se despacha por
   `data.vendedor !== undefined` y las fotos por los campos de imagen. Como esta clave se calculaba
   con una regla y el despacho con otra, la venta caia en '' -> y '' no esta en la tabla, asi que
   deny-by-default la mandaba a SOCIO. Resultado: desde que se encendio el login, NINGUN vendedor
   podia registrar una venta. No se vio antes porque los socios pasan igual.
   Regla desde ahora: esta funcion y el despacho de doPost reconocen lo mismo. Si se agrega una
   operacion que no manda 'tipo', se agrega aqui en la misma linea en que se agrega alla. */
function claveDePost_(data) {
  if (data.tipo) return String(data.tipo);
  if (data.row !== undefined || data.imagen !== undefined ||
      data.imagen2 !== undefined || data.imagen3 !== undefined) return 'fotos';
  if (data.vendedor !== undefined) return 'venta';
  return '';
}

// OJO: esta constante es lo que ven las apps en el menu. Se habia quedado en v21.4 mientras el
// encabezado ya decia v24, asi que el sello de version — que existe justamente para saber si lo
// desplegado es lo que crees — estaba mintiendo. Cada version nueva se cambia AQUI tambien.
var VERSION_SCRIPT = 'v28.36';


// v28.36 — CACHE DE LECTURAS. Las lecturas pesadas (stock, productos, metodos, equivalencias, clientes) se guardan
// comprimidas en CacheService. Cualquier POST (venta, compra, conteo, gasto...) y cualquier edicion a mano en la hoja
// (onEdit) cambian la "generacion" y todo se vuelve a calcular. Lo escrito por otras vias (API) lo cubre el vencimiento.
function cacheGen_() {
  var c = CacheService.getScriptCache(), g = c.get('cgen');
  if (!g) { g = String(Date.now()); c.put('cgen', g, 21600); }
  return g;
}
function invalidarCache_() { try { CacheService.getScriptCache().put('cgen', String(Date.now()), 21600); } catch (e) {} }
function onEdit(e) { invalidarCache_(); }
function cacheLeer_(clave) {
  var c = CacheService.getScriptCache(), k = 'cj_' + clave + '_' + cacheGen_();
  var n = Number(c.get(k) || 0); if (!(n > 0)) return null;
  var keys = []; for (var i = 0; i < n; i++) keys.push(k + '_' + i);
  var partes = c.getAll(keys), txt = '';
  for (var j = 0; j < n; j++) { if (partes[keys[j]] == null) return null; txt += partes[keys[j]]; }
  var blob = Utilities.newBlob(Utilities.base64Decode(txt), 'application/x-gzip');
  return JSON.parse(Utilities.ungzip(blob).getDataAsString('UTF-8'));
}
function cacheGuardar_(clave, obj, seg) {
  var c = CacheService.getScriptCache(), k = 'cj_' + clave + '_' + cacheGen_();
  var b64 = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'application/json')).getBytes());
  var TROZO = 90000, m = {}, n = Math.ceil(b64.length / TROZO);
  if (n > 9) return;                               // mas de ~800 KB comprimido: no vale la pena
  for (var i = 0; i < n; i++) m[k + '_' + i] = b64.substr(i * TROZO, TROZO);
  c.putAll(m, seg); c.put(k, String(n), seg);
}
function conCache_(clave, seg, fn) {
  try { var v = cacheLeer_(clave); if (v) { v.deCache = true; return v; } } catch (e) {}
  var r = fn();
  try { if (r && r.ok) cacheGuardar_(clave, r, seg); } catch (e) {}
  return r;
}

function json_(obj) {
  // La version viaja en cada respuesta: es la forma rapida de saber si lo desplegado es lo que crees
  if (obj && typeof obj === 'object' && obj.v === undefined) obj.v = VERSION_SCRIPT;
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// GET
// ============================================================
// ============================================================
// v28.32 — MEDICION DE TIEMPOS (fase 0). Cada llamada al script anota cuanto tardo POR DENTRO (SERVIDOR) y la app
// manda en la llamada siguiente cuanto espero el telefono en la anterior (CLIENTE: red + arranque de Google +
// servidor). Se juntan en memoria (CacheService) y se vuelcan a la hoja TIEMPOS cada 10 min (instalarMedicion)
// o al pasar de 250 anotaciones. Anotar cuesta pocos milisegundos y nunca rompe una respuesta. Si dos llamadas
// llegan a la vez se puede perder alguna anotacion: es una muestra, no contabilidad.
var TIEMPOS_COLS = ['FECHA_HORA','ORIGEN','METODO','ACCION','MS','OK','BYTES','USUARIO'];
function anotarTiempo_(lineas) {
  try {
    var c = CacheService.getScriptCache(), prev = c.get('TLOG') || '';
    var todo = prev + (prev ? '\n' : '') + lineas.join('\n');
    if (todo.split('\n').length >= 250 || todo.length > 90000) { c.remove('TLOG'); volcarTiempos_(todo); }
    else c.put('TLOG', todo, 21600);
  } catch (e) {}
}
function volcarTiempos_(texto) {
  if (!texto) return;
  var filas = texto.split('\n').map(function(l) { var p = l.split('\t'); while (p.length < TIEMPOS_COLS.length) p.push(''); return p.slice(0, TIEMPOS_COLS.length); })
    .filter(function(p) { return p[0]; })
    .map(function(p) { return [p[0], p[1], p[2], p[3], Number(p[4]) || 0, p[5], Number(p[6]) || 0, p[7]]; });
  if (!filas.length) return;
  var sh = hojaAp_(SpreadsheetApp.getActiveSpreadsheet(), 'TIEMPOS', TIEMPOS_COLS);
  sh.getRange(sh.getLastRow() + 1, 1, filas.length, TIEMPOS_COLS.length).setValues(filas);
}
function volcarTiemposProgramado() {
  var c = CacheService.getScriptCache(), t = c.get('TLOG');
  if (t) { c.remove('TLOG'); volcarTiempos_(t); }
}
// Ejecutar UNA vez desde el editor de Apps Script (como instalarLectorBanco).
function instalarMedicion() {
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === 'volcarTiemposProgramado') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('volcarTiemposProgramado').timeBased().everyMinutes(10).create();
  volcarTiemposProgramado();
  return 'Medicion instalada: la hoja TIEMPOS se llena cada 10 minutos.';
}
function lineaTiempo_(origen, metodo, accion, ms, ok, bytes, usuario) {
  return [Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd HH:mm:ss'), origen, metodo, String(accion || '').slice(0, 40),
          Math.round(ms), ok, bytes || 0, String(usuario || '').slice(0, 30)].join('\t').replace(/\n/g, ' ');
}
// _ct = "accion:ms:bytes;accion:ms:bytes" con lo que espero el telefono en sus llamadas anteriores
function lineasCliente_(ct, metodo, usuario) {
  return String(ct || '').split(';').slice(0, 10).map(function(x) {
    var p = x.split(':'); var ms = Number(p[1]);
    if (!p[0] || !(ms >= 0) || ms > 600000) return null;
    return lineaTiempo_('CLIENTE', p[3] || metodo, p[0], ms, p[4] || '', Number(p[2]) || 0, usuario);
  }).filter(Boolean);
}
function usuarioDeToken_(token) {
  try { var v = CacheService.getScriptCache().get('ses_' + token); return v ? v.split('|')[0] : ''; } catch (e) { return ''; }
}
function medir_(metodo, accion, ct, token, fn) {
  var t0 = Date.now(), out = fn();
  try {
    var txt = out && out.getContent ? out.getContent() : '', ok = /^\{"ok":true/.test(txt) ? 'SI' : 'NO';
    var usr = usuarioDeToken_(token);
    anotarTiempo_([lineaTiempo_('SERVIDOR', metodo, accion, Date.now() - t0, ok, txt.length, usr)].concat(lineasCliente_(ct, metodo, usr)));
  } catch (e) {}
  return out;
}
function doGet(e) {
  var p = (e && e.parameter) || {};
  return medir_('GET', p.action || '?', p._ct, p.token, function() { return doGetReal_(e); });
}
function doPost(e) {
  var tipo = '?', ct = '', tok = '';
  try { var d = JSON.parse(e.postData.contents); tipo = d.tipo || (d.codigo || d.row !== undefined ? 'fotos' : '?'); ct = d._ct; tok = d.token; } catch (x) {}
  var resp = medir_('POST', tipo, ct, tok, function() { return doPostReal_(e); });
  if (tipo !== 'login' && tipo !== 'logout' && tipo !== '?') invalidarCache_();   // v28.36: lo escrito invalida la cache
  return resp;
}

function doGetReal_(e) {
  try {
    return rutearGet_(e);
  } catch (err) {
    var m = String(err && err.message ? err.message : err);
    // La app distingue estos dos para mandar al login en vez de mostrar un error tecnico
    if (m === 'SESION')  return json_({ok:false, sesion:true,  error:'Tu sesion vencio. Vuelve a entrar.'});
    if (m === 'PERMISO') return json_({ok:false, permiso:true, error:'Esa pantalla es solo para los socios.'});
    // Sin esto, cualquier error devuelve la pagina HTML de Google y las apps no pueden leerla
    if (/filtered out row|fila filtrada/i.test(m)) {
      return json_({ok:false, filtro:true, error:'Una hoja de Sheets tiene un FILTRO puesto. Menu Datos > Quitar filtro, y vuelve a intentar.'});
    }
    return json_({ok:false, error:m});
  }
}

function rutearGet_(e) {
  var ssA = SpreadsheetApp.getActiveSpreadsheet();
  var accion = String(e.parameter.action || '');

  // Unica accion sin sesion: la pantalla de login necesita saber a quien ofrecer ANTES de tener token.
  // Devuelve solo nombre y rol. Nunca PIN, hash ni token.
  if (accion === 'quienes') {
    var shQ = hojaUsuarios_(ssA);
    var lista = [];
    if (shQ.getLastRow() >= 2) {
      shQ.getRange(2, 1, shQ.getLastRow() - 1, 3).getValues().forEach(function(r) {
        var nom = String(r[0] || '').trim();
        if (nom && String(r[2] || '').trim().toUpperCase() !== 'NO') {
          lista.push({nombre:nom, rol:String(r[1] || 'VENDEDOR').toUpperCase()});
        }
      });
    }
    return json_({ok:true, usuarios:lista, authActiva:authActiva_(ssA)});
  }

  // ---- BLOQUE D (v21): identidad antes que nada ----
  var usr = auth_(ssA, e.parameter.token, rolDe_(PERMISOS_GET, accion));

  // Lista de productos por el script, para poder despublicar el CSV.
  // A un vendedor se le entrega sin las columnas de costo: no viajan a su telefono.
  if (accion === 'productos') {
    var socioP = usr.rol === 'SOCIO';
    return json_(conCache_('productos_' + (socioP ? 'S' : 'V'), 300, function() { return listaProductos_(ssA, socioP); }));
  }
  // v27: EQUIVALENCIAS por el script, para despublicar la ultima hoja que seguia publica en internet.
  if (accion === 'equivalencias') {
    return json_(conCache_('equivalencias', 900, function() {
      var shE = ssA.getSheetByName('EQUIVALENCIAS');
      if (!shE) return {ok:false, error:'No existe la hoja EQUIVALENCIAS'};
      var fe = shE.getLastRow() >= 1 ? shE.getRange(1, 1, shE.getLastRow(), 4).getValues()
        .map(function(r) { return r.map(comoTexto_); }) : [];
      return {ok:true, filas:fe};
    }));
  }
  if (accion === 'prov_mapa') return json_(provMapa_(ssA, e.parameter.proveedor || ''));   // v28.36
  if (accion === 'cuentas') {
    return json_({ok:true, cuentas:listaCuentas_(ssA)});
  }
  // v28.8 — ultimos gastos con su ID, para poder anularlos desde la pantalla de Gastos.
  // v28.16 — demanda estructurada
  if (accion === 'demanda_listas') return json_(demandaListas_(ssA));
  if (accion === 'demanda_analisis') return json_(demandaAnalisis_(ssA, e.parameter.dias));
  if (accion === 'gastos') {
    return json_(listaGastos_(ssA, e.parameter.desde || '', e.parameter.hasta || ''));
  }
  if (accion === 'catalogo') {
    return json_(catalogoProveedores_(ssA));
  }
  if (accion === 'metodos') {
    var sentM = String(e.parameter.sentido || '');
    return json_(conCache_('metodos_' + sentM, 600, function() { return metodosYAliados_(ssA, sentM); }));
  }
  // v28.6 — buscar notas/facturas y reimprimirlas desde el servidor
  if (accion === 'documentos') {
    return json_(listaDocumentos_(ssA, e.parameter.q, e.parameter.desde, e.parameter.hasta));
  }
  if (accion === 'documento') {
    return json_(documentoNota_(ssA, e.parameter.nota));
  }
  // v28 — flujo de caja: saldos por cuenta, entradas y salidas, comisiones y cuenta con OB
  if (accion === 'dinero') {
    return json_(estadoDinero_(ssA, e.parameter.desde, e.parameter.hasta));
  }
  if (accion === 'liquidacion') {
    return json_(estadoLiquidacion_(ssA));
  }
  if (accion === 'producto') {
    return json_(fichaProducto_(ssA, e.parameter.codigo));
  }
  // v25 — tareas. Con sesion activa, la persona la pone el servidor: nadie consulta el dia de otro.
  if (accion === 'tareas') {
    var qn = (!usr.libre && usr.nombre) ? usr.nombre : String(e.parameter.quien || '');
    return json_(miDia_(ssA, qn, e.parameter.fecha));
  }
  if (accion === 'rendimiento') {
    return json_(rendimientoTareas_(ssA, e.parameter.desde, e.parameter.hasta));
  }

  if (e.parameter.action === 'nextNota') {
    var lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var cfg = ss.getSheetByName('CONFIG');
      var current = parseInt(cfg.getRange('B2').getValue()) || 0;
      var next = current + 1;
      cfg.getRange('B2').setValue(next);
      SpreadsheetApp.flush();
      // v8: enlazar el número de nota con la venta
      var idVenta = e.parameter.idVenta || '';
      if (idVenta) marcarNota_(ss, idVenta, next);
      return json_({ok:true, num:next});
    } finally {
      SpreadsheetApp.flush();   // v26.1: vaciar ANTES de soltar el candado
      lock.releaseLock();
    }
  }
  if (e.parameter.action === 'nextCot') {
    var lockC = LockService.getScriptLock();
    lockC.waitLock(5000);
    try {
      var cfgC = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('CONFIG');
      var nextC = (parseInt(cfgC.getRange('B3').getValue()) || 0) + 1;
      cfgC.getRange('B3').setValue(nextC);
      SpreadsheetApp.flush();
      return json_({ok:true, num:nextC});
    } finally {
      SpreadsheetApp.flush();   // v26.1: vaciar ANTES de soltar el candado
      lockC.releaseLock();
    }
  }
  // Diagnostico: como esta guardada la fecha en cada hoja (tipo y valor crudo)
  if (e.parameter.action === 'diag') {
    var ssD = SpreadsheetApp.getActiveSpreadsheet();
    var out = {ok:true, zona:ssD.getSpreadsheetTimeZone(), hojas:{}};
    [[SH_VENTAS, 1], [SH_DETALLE, 2], ['GASTOS', 2]].forEach(function(par) {
      var sh = ssD.getSheetByName(par[0]);
      if (!sh || sh.getLastRow() < 2) { out.hojas[par[0]] = 'vacia o no existe'; return; }
      var n = sh.getLastRow() - 1, k = Math.min(n, 3);
      var arriba = sh.getRange(2, par[1], k, 1).getValues();
      var abajo = sh.getRange(sh.getLastRow() - k + 1, par[1], k, 1).getValues();
      function ver(a) { return a.map(function(r) { return {tipo:(esFecha_(r[0]) ? 'fecha' : typeof r[0]), crudo:String(r[0]), iso:iso_(r[0])}; }); }
      out.hojas[par[0]] = {filas:n, columnaFecha:par[1], primeras:ver(arriba), ultimas:ver(abajo)};
    });
    return json_(out);
  }
  if (e.parameter.action === 'nota') {
    var rN = buscarNota_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.num);
    // v27 — auditoria #6: el costo no viaja al telefono de un vendedor, tampoco por aqui.
    if (usr.rol !== 'SOCIO' && rN && rN.lineas) rN.lineas.forEach(function(l) { delete l.costo; });
    return json_(rN);
  }
  if (e.parameter.action === 'apartados') {
    return json_({ok:true, apartados:listaApartados_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.estado || '')});
  }
  if (e.parameter.action === 'nextFactura') {
    var lockF = LockService.getScriptLock();
    lockF.waitLock(5000);
    try {
      var ssF = SpreadsheetApp.getActiveSpreadsheet();
      var cfgF = ssF.getSheetByName('CONFIG');
      var nf = (parseInt(cfgF.getRange('B12').getValue()) || 0) + 1;
      var nc = (parseInt(cfgF.getRange('B13').getValue()) || 0) + 1;
      var hasta = parseInt(cfgF.getRange('B14').getValue()) || 0;
      if (hasta && nc > hasta) return json_({ok:false, error:'Se agoto el rango de numeros de control autorizado (hasta ' + hasta + ')'});
      cfgF.getRange('A12').setValue('FACTURA_NUM'); cfgF.getRange('B12').setValue(nf);
      cfgF.getRange('A13').setValue('CONTROL_NUM'); cfgF.getRange('B13').setValue(nc);
      SpreadsheetApp.flush();
      return json_({ok:true, factura:nf, control:nc, restantes:hasta ? hasta - nc : 0});
    } finally {
      SpreadsheetApp.flush();   // v26.1: vaciar ANTES de soltar el candado
      lockF.releaseLock();
    }
  }
  if (e.parameter.action === 'config') {
    return json_(leerConfig_(SpreadsheetApp.getActiveSpreadsheet()));
  }
  if (e.parameter.action === 'ventas') {
    return json_(datosVentas_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.desde, e.parameter.hasta));
  }
  if (e.parameter.action === 'socios') {
    return json_({ok:true, saldos:saldosSocios_(SpreadsheetApp.getActiveSpreadsheet())});
  }
  if (e.parameter.action === 'proveedores') {
    var shP = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PROVEEDORES');
    var nP = shP ? shP.getLastRow() : 0;
    var valsP = nP >= 2 ? shP.getRange(2, 1, nP - 1, 5).getValues().map(function(r) { return r.map(function(v) { return String(v == null ? '' : v); }); }) : [];
    return json_({ok:true, proveedores:valsP});
  }
  if (e.parameter.action === 'compras') {
    return json_(listaCompras_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.estado || ''));
  }
  if (e.parameter.action === 'cxp') {
    return json_(estadoCxp_(SpreadsheetApp.getActiveSpreadsheet()));
  }
  if (e.parameter.action === 'stock') {
    var codS = e.parameter.codigo || '';
    var rS = codS ? calcularStock_(SpreadsheetApp.getActiveSpreadsheet(), codS)
                  : conCache_('stock', 300, function() { return calcularStock_(SpreadsheetApp.getActiveSpreadsheet(), ''); });
    // v27 — auditoria #6: stock lo usa el vendedor para contar; el costo es solo de socios.
    if (usr.rol !== 'SOCIO' && rS && rS.productos) rS.productos.forEach(function(p) { delete p.costo; });
    return json_(rS);
  }
  if (e.parameter.action === 'conteos') {
    return json_(conteosPendientes_(SpreadsheetApp.getActiveSpreadsheet()));
  }
  if (e.parameter.action === 'clientes') {
    var esSocio = (usr.rol === 'SOCIO');
    return json_(conCache_('clientes_' + (esSocio ? 'S' : 'V'), 300, function() {
      var shC = prepararClientes_(ssA);
      var n = shC ? shC.getLastRow() : 0;
      var vals = n >= 2 ? shC.getRange(2, 1, n - 1, CLI_COLS).getValues().map(function(r) {
        var f = r.map(function(v) { return String(v == null ? '' : v); });
        // El porcentaje de comision es informacion de socios: no viaja al telefono de un vendedor.
        if (!esSocio) f[CLI_PCT - 1] = '';
        return f;
      }) : [];
      return {ok:true, clientes:vals};
    }));
  }
  if (e.parameter.action === 'cliente_stats') {
    return json_(statsClientes_(SpreadsheetApp.getActiveSpreadsheet()));
  }
  if (e.parameter.action === 'cxc') {
    var ss2 = SpreadsheetApp.getActiveSpreadsheet();
    return json_({ok:true, tasa:leerTasa_(ss2), bcv:Number(leerConfig_(ss2).bcv) || 0, clientes:estadoCxc_(ss2, e.parameter.cliente || '')});
  }
  if (e.parameter.action === 'pagos_banco') {
    return json_(pagosBanco_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.todos === '1', usr && usr.rol === 'SOCIO'));
  }
  if (e.parameter.action === 'cashea_pendientes') return json_(casheaPendientes_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.fecha));   // v28.35
  if (e.parameter.action === 'tasas_dia') {
    return json_(tasasDia_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.fecha || ''));
  }
  if (e.parameter.action === 'redondeos') {
    return json_(redondeos_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.desde || '', e.parameter.hasta || ''));
  }
  if (e.parameter.action === 'cxc_diferencial') {
    return json_(diferencialCxc_(SpreadsheetApp.getActiveSpreadsheet(), e.parameter.desde || '', e.parameter.hasta || ''));
  }
  return json_({ok:false});
}

function leerTasa_(ss) {
  // v28.4: la tasa vive en CONFIG (B4). LISTA DE PRODUCTOS!E1 ya no es la tasa: es un encabezado.
  try { return Number(ss.getSheetByName('CONFIG').getRange('B4').getValue()) || 0; } catch (err) { return 0; }
}

// ============================================================
// POST
// ============================================================
function doPostReal_(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // ---- BLOQUE D (v21): iniciar sesion ----
    if (data.tipo === 'login') {
      var lockL = LockService.getScriptLock(); lockL.waitLock(10000);
      try { return json_(login_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockL.releaseLock(); }
    }

    // ---- BLOQUE D (v21): identidad y rol antes de tocar nada ----
    var claveP = claveDePost_(data);
    var quien = auth_(ss, data.token, rolDe_(PERMISOS_POST, claveP));

    // Con sesion activa, el nombre lo pone el servidor: nadie registra a nombre de otro.
    if (!quien.libre && quien.nombre) {
      if (claveP === 'venta' || claveP === 'demanda' || claveP === 'cotizacion') data.vendedor = quien.nombre;
      if (claveP === 'compra')  data.recibidoPor = quien.nombre;
      if (claveP === 'gasto')   data.registradoPor = quien.nombre;
      if (claveP === 'conteo')  data.contadoPor = quien.nombre;
      if (claveP === 'costeo')  { data.quien = quien.nombre; data.costeadoPor = quien.nombre; }
      // v27 — auditoria #10: el autor de estos registros tambien lo pone el servidor.
      if (claveP === 'abono' || claveP === 'cxp_abono' || claveP === 'socio') data.registradoPor = quien.nombre;
      if (claveP === 'apartado' || claveP === 'apartado_abono' || claveP === 'apartado_entregar') { data.vendedor = quien.nombre; data.registradoPor = quien.nombre; }
      if (claveP === 'liquidar_aliado' || claveP === 'tasa') data.quien = quien.nombre;
    }

    // ---- FOTOS (v11.5: por codigo, con la fila como respaldo) ----
    if (!data.tipo && (data.row !== undefined || data.imagen !== undefined || data.imagen2 !== undefined || data.imagen3 !== undefined)) {
      const sheet = ss.getSheetByName('LISTA DE PRODUCTOS');
      var fila = 0;
      var cod = String(data.codigo || '').trim().toUpperCase();
      if (cod && sheet.getLastRow() >= 3) {
        var cods = sheet.getRange(3, 1, sheet.getLastRow() - 2, 1).getValues();
        for (var i = 0; i < cods.length; i++) {
          if (String(cods[i][0] || '').trim().toUpperCase() === cod) { fila = i + 3; break; }
        }
      }
      if (!fila) fila = Number(data.row) || 0;
      if (!fila) return json_({ok:false, error:'No se encontro el producto ' + (cod || '(sin codigo)')});
      // Si se ubico por codigo, verificar que la fila corresponde al producto que mando la app
      if (data.producto) {
        var enHoja = String(sheet.getRange(fila, 3).getValue() || '').trim().toUpperCase();
        if (enHoja && enHoja !== String(data.producto).trim().toUpperCase() && !cod) {
          return json_({ok:false, error:'La fila ' + fila + ' es "' + enHoja + '", no coincide. Recarga la lista.'});
        }
      }
      // v27 — auditoria #8: solo se guardan URL de Cloudinary sin comillas ni signos raros. Antes se guardaba
      // cualquier texto, y la lista de precios lo pegaba dentro de src="...": una comilla bastaba para
      // meter codigo en el telefono de quien abriera la ficha.
      var malas = [data.imagen, data.imagen2, data.imagen3].filter(function(u) { return u && !urlFotoOk_(u); });
      if (malas.length) return json_({ok:false, error:'Esa foto no viene de Cloudinary. No se guardo nada.'});
      // v24: se mira que habia ANTES para saber cuantas fotos son nuevas de verdad y cuantas reemplazan.
      // Para medir el trabajo sobre el catalogo, lo que cuenta es lo nuevo, no lo que se volvio a subir.
      var antes = sheet.getRange(fila, 12, 1, 3).getValues()[0];
      var nuevas = 0, reemplazadas = 0;
      [data.imagen, data.imagen2, data.imagen3].forEach(function(url, i) {
        if (!url) return;
        if (String(antes[i] || '').trim()) reemplazadas++; else nuevas++;
      });
      if (data.imagen)  sheet.getRange(fila, 12).setValue(data.imagen);
      if (data.imagen2) sheet.getRange(fila, 13).setValue(data.imagen2);
      if (data.imagen3) sheet.getRange(fila, 14).setValue(data.imagen3);

      var ahora = new Date();
      var fl = hojaAp_(ss, 'FOTOS_LOG', ['FECHA','HORA','CODIGO','PRODUCTO','FOTOS_NUEVAS','FOTOS_REEMPLAZADAS',
                                         'TOTAL_DESPUES','QUIEN']);
      var totalDespues = sheet.getRange(fila, 12, 1, 3).getValues()[0]
        .filter(function(u) { return String(u || '').trim(); }).length;
      fl.appendRow([fechaVE_(Utilities.formatDate(ahora, TZ_VE, 'dd/MM/yyyy')),
                    Utilities.formatDate(ahora, TZ_VE, 'HH:mm'),
                    String(sheet.getRange(fila, 1).getValue() || ''),
                    String(sheet.getRange(fila, 3).getValue() || ''),
                    nuevas, reemplazadas, totalDespues,
                    (quien && quien.nombre) ? quien.nombre : (data.quien || '')]);
      formatoFecha_(fl, fl.getLastRow(), 1);

      return json_({ok:true,tipo:'fotos',fila:fila,nuevas:nuevas,reemplazadas:reemplazadas,total:totalDespues});
    }

    // ---- CLIENTE (sin cambios) ----
    if (data.tipo === 'cliente') {
      return json_(guardarCliente_(ss, data));
    }

    // ---- DEMANDA (v28.16: estructurada, con clave para agrupar y freno al doble toque) ----
    if (data.tipo === 'demanda') {
      var lockD = LockService.getScriptLock(); lockD.waitLock(20000);
      try { return json_(guardarDemanda_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockD.releaseLock(); }
    }
    if (data.tipo === 'demanda_estado') {
      var lockDE = LockService.getScriptLock(); lockDE.waitLock(20000);
      try { return json_(estadoDemanda_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockDE.releaseLock(); }
    }

    // ---- COSTEO DE COMPRA Y PAGOS A PROVEEDOR (v18) ----
    if (data.tipo === 'costeo') {
      var lockK = LockService.getScriptLock(); lockK.waitLock(20000);
      try { return json_(costearCompra_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockK.releaseLock(); }
    }
    if (data.tipo === 'cxp_abono') {
      var lockXp = LockService.getScriptLock(); lockXp.waitLock(10000);
      try { return json_(abonoCxp_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockXp.releaseLock(); }
    }

    // ---- TAREAS (v25) ----
    // Con lock: dos marcas seguidas de la misma tarea no pueden crear dos filas del mismo dia.
    if (data.tipo === 'tarea_marcar') {
      var lockT = LockService.getScriptLock(); lockT.waitLock(10000);
      try { return json_(marcarTarea_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockT.releaseLock(); }
    }
    if (data.tipo === 'tarea_propia') {
      var lockT2 = LockService.getScriptLock(); lockT2.waitLock(10000);
      try { return json_(tareaPropia_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockT2.releaseLock(); }
    }
    if (data.tipo === 'tarea_def') {
      var lockT3 = LockService.getScriptLock(); lockT3.waitLock(10000);
      try { return json_(guardarTareaDef_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockT3.releaseLock(); }
    }

    // ---- CAMBIO DE PRECIO (v23) ----
    if (data.tipo === 'precio') {
      var lockP = LockService.getScriptLock(); lockP.waitLock(10000);
      try { return json_(cambiarPrecio_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockP.releaseLock(); }
    }

    // ---- LIQUIDACION DE UN ALIADO (v22) ----
    if (data.tipo === 'liquidar_aliado') {
      var lockA = LockService.getScriptLock(); lockA.waitLock(15000);
      try { return json_(liquidarAliado_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockA.releaseLock(); }
    }

    // ---- FACTURA DIGITAL (v28.5): el documento lo arma el servidor con los datos de la venta ----
    if (data.tipo === 'factura_digital') {
      var lockFd = LockService.getScriptLock(); lockFd.waitLock(15000);
      try { return json_(facturaDigital_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockFd.releaseLock(); }
    }

    // ---- FACTURA ASOCIADA A UNA VENTA (v20) ----
    if (data.tipo === 'factura_venta') {
      var lockFv = LockService.getScriptLock(); lockFv.waitLock(10000);
      try { return json_(guardarFacturaVenta_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockFv.releaseLock(); }
    }

    // ---- CONTEO DE INVENTARIO (v17) ----
    if (data.tipo === 'conteo') {
      var lockC2 = LockService.getScriptLock(); lockC2.waitLock(10000);
      try { return json_(guardarConteo_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockC2.releaseLock(); }
    }
    if (data.tipo === 'conteo_revision') {
      resolverConteo_(ss, data);
      return json_({ok:true, tipo:'conteo_revision'});
    }

    // ---- MOVIMIENTO ENTRE CUENTAS / SALDO INICIAL / SOCIOS (v27) ----
    if (data.tipo === 'mov_cuenta') {
      var lockMc = LockService.getScriptLock(); lockMc.waitLock(10000);
      try { return json_(movCuenta_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockMc.releaseLock(); }
    }

    // ---- ANULAR UNA VENTA COMPLETA (v27) ----
    if (data.tipo === 'anular_venta') {
      var lockX = LockService.getScriptLock(); lockX.waitLock(20000);
      try { return json_(anularVenta_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockX.releaseLock(); }
    }

    // ---- DEVOLUCIONES Y CAMBIOS (v15) ----
    if (data.tipo === 'devolucion') {
      var lockD = LockService.getScriptLock(); lockD.waitLock(10000);
      try { return json_(registrarDevolucion_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockD.releaseLock(); }
    }

    // ---- APARTADOS / CONTRA PEDIDO (v14) ----
    if (data.tipo === 'apartado' || data.tipo === 'apartado_abono' || data.tipo === 'apartado_entregar' || data.tipo === 'apartado_cerrar') {
      var lockAp = LockService.getScriptLock();
      lockAp.waitLock(10000);
      try {
        if (data.tipo === 'apartado')            return json_(crearApartado_(ss, data));
        if (data.tipo === 'apartado_abono')      return json_(abonoApartado_(ss, data));
        if (data.tipo === 'apartado_entregar')   return json_(entregarApartado_(ss, data));
        return json_(cerrarApartado_(ss, data));
      } finally {
        SpreadsheetApp.flush();   // v26.1: vaciar ANTES de soltar el candado
        lockAp.releaseLock();
      }
    }

    // ---- TASA BCV AUTOMATICA (v28.7): boton "Traer del BCV" en Gerencia ----
    if (data.tipo === 'bcv_auto') {
      var lockB = LockService.getScriptLock(); lockB.waitLock(15000);
      try { return json_(actualizarTasaBCV_(ss, (quien && quien.nombre) || 'Gerencia')); }
      finally { SpreadsheetApp.flush(); lockB.releaseLock(); }
    }

    // ---- TASA BCV (v13): la fija un socio desde Gerencia y la usan todas las apps ----
    if (data.tipo === 'tasa') {
      var t = Number(data.tasa) || 0;
      if (t < 1) throw new Error('Tasa invalida');
      var cfgT = ss.getSheetByName('CONFIG');
      if (!cfgT) throw new Error('No existe la hoja CONFIG');
      // Tasa BCV: la que se usa para expresar la factura. Es distinta de la tasa de trabajo.
      if (String(data.cual || '').toUpperCase() === 'BCV') {
        cfgT.getRange('A10').setValue('TASA_BCV');
        cfgT.getRange('B10').setValue(t);
        cfgT.getRange('A11').setValue('TASA_BCV_FECHA');
        cfgT.getRange('B11').setValue(new Date());
        cfgT.getRange('B11').setNumberFormat('dd/MM/yyyy');
        var shB = hojaAp_(ss, 'TASAS', ['FECHA','HORA','TASA','FIJADA_POR','NOTAS']);
        shB.appendRow([new Date(), Utilities.formatDate(new Date(), TZ_VE, 'HH:mm'), t, data.quien || '', 'BCV']);
        shB.getRange(shB.getLastRow(), 1).setNumberFormat('dd/MM/yyyy');
        SpreadsheetApp.flush();
        return json_({ok:true, tipo:'tasa', cual:'BCV', tasa:t});
      }
      cfgT.getRange('A4').setValue('TASA_BCV');
      cfgT.getRange('B4').setValue(t);
      cfgT.getRange('A5').setValue('TASA_FECHA');
      cfgT.getRange('B5').setValue(new Date());
      cfgT.getRange('A6').setValue('TASA_POR');
      cfgT.getRange('B6').setValue(data.quien || '');
      var shT = ss.getSheetByName('TASAS');
      if (!shT) { shT = ss.insertSheet('TASAS'); shT.appendRow(['FECHA','HORA','TASA','FIJADA_POR','NOTAS']); shT.setFrozenRows(1); }
      var ahora = new Date();
      shT.appendRow([ahora, Utilities.formatDate(ahora, TZ_VE, 'HH:mm'), t, data.quien || '', data.notas || '']);
      shT.getRange(shT.getLastRow(), 1).setNumberFormat('dd/MM/yyyy');
      SpreadsheetApp.flush();
      return json_({ok:true, tipo:'tasa', tasa:t});
    }

    // ---- MOVIMIENTO DE SOCIO (v11.2): REEMBOLSO, APORTE_CAPITAL, RETIRO, PRESTAMO manual ----
    if (data.tipo === 'socio') {
      var tiposOk = {PRESTAMO:1, REEMBOLSO:1, APORTE_CAPITAL:1, RETIRO:1};
      if (!tiposOk[String(data.movimiento||'').toUpperCase()]) throw new Error('Tipo de movimiento invalido');
      var mUSD = Number(data.montoUSD) || 0; if (mUSD <= 0) throw new Error('Monto invalido');
      movSocio_(ss, {fecha:data.fecha, socio:String(data.socio||'').toUpperCase(), tipo:String(data.movimiento).toUpperCase(), montoUSD:mUSD,
                     moneda:data.moneda||'USD', montoPagado:Number(data.montoPagado)||mUSD, tasa:Number(data.tasa)||0, origen:data.origen||'',
                     descripcion:data.descripcion||'', registradoPor:data.registradoPor||''});
      return json_({ok:true,tipo:'socio',saldos:saldosSocios_(ss)});
    }

    // ---- GASTO (v11.1) ----
    if (data.tipo === 'gasto') {
      var lockG = LockService.getScriptLock(); lockG.waitLock(10000);
      try { return json_(guardarGasto_(ss, data)); }
      finally { SpreadsheetApp.flush(); lockG.releaseLock(); }
    }

    // ---- PRECIO CASHEA (v28.20) ----
    if (data.tipo === 'pago_banco_estado') {
      var lkP = LockService.getScriptLock(); lkP.waitLock(10000);
      try { return json_(cambiarEstadoPagoBanco_(ss, data, quien)); } finally { SpreadsheetApp.flush(); lkP.releaseLock(); }
    }
    if (data.tipo === 'cerrar_transicion') {
      var lkCT = LockService.getScriptLock(); lkCT.waitLock(20000);
      try { return json_(cerrarTransicion_(ss, data, quien)); } finally { SpreadsheetApp.flush(); lkCT.releaseLock(); }
    }
    if (data.tipo === 'cashea_liquidar') {
      var lkCL = LockService.getScriptLock(); lkCL.waitLock(20000);
      try { return json_(casheaLiquidar_(ss, data, quien)); } finally { SpreadsheetApp.flush(); lkCL.releaseLock(); }
    }
    if (data.tipo === 'cashea_config') {
      var rc = Number(data.recargo), ct = Number(data.comTotal), cf = Number(data.comFin);
      if (!(rc >= 0 && rc <= 100)) throw rechazo_('El recargo Cashea debe estar entre 0 y 100%');
      if (!(ct >= 0 && ct <= 30) || !(cf >= 0 && cf <= 30)) throw rechazo_('La comision de Cashea debe estar entre 0 y 30%');
      var cfgC = ss.getSheetByName('CONFIG');
      cfgC.getRange('A18:B20').setValues([['CASHEA_RECARGO', rc], ['CASHEA_COM_TOTAL', ct], ['CASHEA_COM_FIN', cf]]);
      return json_({ok:true, tipo:'cashea_config', casheaRecargo:rc, casheaComTotal:ct, casheaComFin:cf});
    }

    // ---- REGION PREDETERMINADA de los clientes (v28.11) ----
    if (data.tipo === 'region') {
      var est = String(data.estado || '').trim(), ciu = String(data.ciudad || '').trim();
      if (!est) throw rechazo_('Falta el estado');
      var cfgR = ss.getSheetByName('CONFIG');
      cfgR.getRange('A16').setValue('ESTADO_DEFECTO'); cfgR.getRange('B16').setValue(est);
      cfgR.getRange('A17').setValue('CIUDAD_DEFECTO'); cfgR.getRange('B17').setValue(ciu);
      return json_({ok:true, tipo:'region', estado:est, ciudad:ciu});
    }

    // ---- CAMBIAR EL CLIENTE DE UNA NOTA (v28.19) ----
    if (data.tipo === 'cambiar_cliente') {
      var lockCC = LockService.getScriptLock(); lockCC.waitLock(20000);
      try { return json_(cambiarClienteNota_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockCC.releaseLock(); }
    }

    // ---- ANULAR GASTO y CONSUMO INTERNO (v28.8) ----
    if (data.tipo === 'anular_gasto') {
      var lockAG = LockService.getScriptLock(); lockAG.waitLock(20000);
      try { return json_(anularGasto_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockAG.releaseLock(); }
    }
    if (data.tipo === 'consumo_interno') {
      var lockCI = LockService.getScriptLock(); lockCI.waitLock(20000);
      try { return json_(consumoInterno_(ss, data, quien)); }
      finally { SpreadsheetApp.flush(); lockCI.releaseLock(); }
    }

    // ---- PROVEEDOR NUEVO (v11) ----
    if (data.tipo === 'proveedor') {
      hojaProveedores_(ss).appendRow([data.nombre||'', data.rif||'', data.tel||'', data.contacto||'', data.notas||'', fechaVE_(data.fecha||'')]);
      return json_({ok:true,tipo:'proveedor'});
    }

    // ---- COMPRA / RECEPCION (v11): entra al stock, el costo se completa despues ----
    if (data.tipo === 'compra') {
      var lockP = LockService.getScriptLock();
      lockP.waitLock(10000);
      try {
        var resC = guardarCompra_(ss, data);
        return json_({ok:true,tipo:'compra',idCompra:data.idCompra||'',nuevos:resC.nuevos,asignados:resC.asignados||[]});
      } finally {
        SpreadsheetApp.flush();   // v26.1: vaciar ANTES de soltar el candado
        lockP.releaseLock();
      }
    }

    // ---- COTIZACION (v10): no es venta, solo registro ----
    if (data.tipo === 'cotizacion') {
      var sc2 = ss.getSheetByName('COTIZACIONES');
      if (!sc2) {
        sc2 = ss.insertSheet('COTIZACIONES');
        sc2.appendRow(['NUM','FECHA','HORA','VENDEDOR','CLIENTE','RIF','TEL','PRODUCTOS','TOTAL_USD','TOTAL_BS','TASA','ESTADO','ID_VENTA_ASOCIADA','NOTAS']);
        sc2.setFrozenRows(1);
      }
      sc2.appendRow(['COT-' + ('000' + (data.num||0)).slice(-4), fechaVE_(data.fecha), data.hora||'', data.vendedor||'',
        data.cliente||'', data.rif||'', data.tel||'', data.productos||'', Number(data.totalUSD)||0, Number(data.totalBS)||0,
        Number(data.tasa)||0, 'ENVIADA', '', data.moneda ? 'Emitida en ' + data.moneda : '']);
      formatoFecha_(sc2, sc2.getLastRow(), 2);
      return json_({ok:true,tipo:'cotizacion'});
    }

    // ---- ABONO A CUENTA POR COBRAR (v9) ----
    if (data.tipo === 'abono') {
      var lockA = LockService.getScriptLock();
      lockA.waitLock(10000);
      try {
        // v28.24 — fecha del pago: hoy para todos; un dia anterior solo lo registra un socio; futura, nadie.
        var fAb = iso_(fechaVE_(data.fecha)), hoyAb = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
        if (fAb && fAb > hoyAb) throw rechazo_('La fecha del abono no puede ser futura');
        if (fAb && fAb < hoyAb) {
          if (!quien || quien.rol !== 'SOCIO') throw rechazo_('Un abono con fecha anterior lo registra un socio');
          var tD = tasasDia_(ss, fAb);
          if (!(Number(data.tasa) > 0)) data.tasa = tD.tasa;
          if (!(Number(data.tasaBCV) > 0)) data.tasaBCV = tD.bcv;
        }
        var r = guardarAbono_(ss, data);
        // 'repetido' viaja a la app para que pueda decir "ese abono ya estaba" en vez de dejar
        // creer que registro uno nuevo. Las pantallas viejas leen saldoUSD igual y no se rompen.
        return json_({ok:true, tipo:'abono', saldoUSD:r.saldoUSD, saldoBCV:r.saldoBCV, repetido:!!r.repetido,
                      comisionesLiberadas:r.comisionesLiberadas || 0});
      } finally {
        SpreadsheetApp.flush();   // v26.1: vaciar ANTES de soltar el candado
        lockA.releaseLock();
      }
    }

    // ---- VENTA (v8) ----
    if (data.vendedor !== undefined) {
      delete data.__costoCongelado;      // v27: esas marcas solo las pone el servidor, nunca el telefono
      delete data.__apartadoNum; delete data.__avisos;
      data.__rol = (quien && quien.rol) || 'VENDEDOR';   // v28.22: el tope de redondeo depende de quien vende
      var lock = LockService.getScriptLock();
      lock.waitLock(10000);
      var numNota = 0, repetida = false;
      try {
        // v26.1 — Se mira ANTES si ya existe, para poder DECIRLO. guardarVenta_ igual lo detecta y no
        // duplica, pero devolvia el mismo numero de nota que una venta nueva: la pantalla no podia
        // distinguir "quedo registrada" de "ya estaba", y a Reinaldo le daba lo mismo reintentar.
        var previa = ventaPorId_(ss, data.idVenta);
        if (previa) { numNota = previa.numNota; repetida = true; }
        else {
          verificarPagosBanco_(ss, data.pagoBancoIds);          // v28.26: un pago ya usado en otra venta -> no se escribe nada
          numNota = guardarVenta_(ss, data);
          asignarPagosBanco_(ss, data.pagoBancoIds, data.idVenta, numNota, data.vendedor);
        }
      } finally {
        // v26.1 — EL CANDADO NO VACIA LA HOJA. Apps Script acumula las escrituras y las manda al final;
        // si se suelta el candado antes, el siguiente intento puede buscar este ID, no encontrarlo
        // todavia, y escribir la venta otra vez. Google lo pide explicitamente para LockService.
        SpreadsheetApp.flush();
        lock.releaseLock();
      }
      return json_({ok:true, tipo:'venta', idVenta:data.idVenta||'', numNota:numNota, repetida:repetida,
                    avisos:data.__avisos || []});
    }

    return json_({ok:false,error:'tipo desconocido'});

  } catch(err) {
    var mp = String(err && err.message ? err.message : err);
    if (mp === 'SESION')  return json_({ok:false, sesion:true,  error:'Tu sesion vencio. Vuelve a entrar.'});
    if (mp === 'PERMISO') return json_({ok:false, permiso:true, error:'Esa accion es solo para los socios.'});
    // v27.1: un filtro dejado puesto en una hoja hace fallar cualquier escritura con un mensaje en ingles
    // que nadie en la tienda entiende. Se traduce a lo que hay que hacer. No se escribio nada en esa hoja.
    if (/filtered out row|fila filtrada/i.test(mp)) {
      return json_({ok:false, filtro:true, error:'Una hoja de Sheets tiene un FILTRO puesto y no deja escribir. ' +
        'Abre la hoja (normalmente LISTA DE PRODUCTOS, COMPRAS o VENTAS), menu Datos > Quitar filtro, y registra otra vez.'});
    }
    return json_({ok:false, error:mp, rechazada:!!(err && err.rechazo)});
  }
}

// ============================================================
// VENTA: fila resumen + comisión + detalle por línea
// ============================================================
// Busca una venta ya registrada por su ID. Devuelve {fila, numNota} o null.
function ventaPorId_(ss, idVenta) {
  if (!idVenta) return null;
  var sh = ss.getSheetByName(SH_VENTAS);
  if (!sh || sh.getLastRow() < 2) return null;
  var n = sh.getLastRow() - 1;
  var ids = sh.getRange(2, COL_ID, n, 2).getValues();   // X = ID_VENTA, Y = NOTA_NUM
  for (var i = n - 1; i >= 0; i--) {                    // desde el final: lo recien guardado esta abajo
    if (String(ids[i][0]) === String(idVenta)) return {fila:i + 2, numNota:Number(ids[i][1]) || 0};
  }
  return null;
}

function guardarVenta_(ss, data) {
  const idVenta = data.idVenta || '';

  // Si el telefono reenvia la misma venta (se perdio la respuesta), no se duplica:
  // se devuelve el numero de nota que ya se le habia asignado.
  var yaEsta = ventaPorId_(ss, idVenta);
  if (yaEsta) return yaEsta.numNota;

  // Validaciones ANTES de escribir nada: si algo falla, no queda media venta ni se gasta una nota.
  if (!data.vendedor) throw rechazo_('Venta sin vendedor');
  if (Number(data.creditoUSD) > 0 && !(data.cliente && data.cliente.nombre)) throw rechazo_('Venta a credito sin cliente');
  var lineasV = data.lineas || [];
  // v27 — auditoria #7: el servidor revisa que la venta tenga sentido antes de escribir nada.
  if (!lineasV.length) throw rechazo_('La venta no tiene productos');
  var sumaLineas = 0;
  for (var li = 0; li < lineasV.length; li++) {
    var cL = Number(lineasV[li].cantidad), pL = Number(lineasV[li].precio);
    if (!(cL > 0) || !isFinite(cL)) throw rechazo_('Hay una linea sin cantidad');
    if (!(pL >= 0) || !isFinite(pL)) throw rechazo_('Hay una linea con precio invalido: ' + (lineasV[li].producto || lineasV[li].codigo || ''));
    sumaLineas += cL * pL;
  }
  var totV = Number(data.totalUSD);
  if (!isFinite(totV) || totV < 0) throw rechazo_('El total de la venta es invalido');
  // v28.22 — redondeo en Bs: un vendedor tiene tope; un socio no, pero queda registrado.
  var redBs = Number(data.redondeoBs) || 0, listaBsV = Number(data.listaBs) || 0;
  if (redBs) {
    var topeR = leerConfig_(ss).redondeoTope;
    if (data.__rol !== 'SOCIO' && listaBsV > 0 && Math.abs(redBs) > listaBsV * topeR / 100 + 0.01)
      throw rechazo_('El redondeo (Bs ' + redBs + ') pasa del ' + topeR + '% permitido. Si es un descuento, lo autoriza un socio.');
  }
  if (!(Number(data.creditoUSD) >= 0)) data.creditoUSD = 0;
  if (Number(data.creditoUSD) > totV + 0.05) throw rechazo_('El credito no puede ser mayor que el total de la venta');
  // Un descuento es normal; un total muy por encima o muy por debajo de sus productos no lo es.
  // Limites amplios a proposito: solo frenan lo que no puede ser una venta real.
  if (sumaLineas > 0 && (totV > sumaLineas * 1.25 + 1 || totV < sumaLineas * 0.5 - 0.01)) {
    throw rechazo_('El total ($' + round2_(totV) + ') no cuadra con los productos ($' + round2_(sumaLineas) +
                    '). Revisa precios y descuento antes de registrar.');
  }

  // Numero de nota: toda venta consume uno (sin saltos). Se llama dentro del lock de la venta.
  var cfg = ss.getSheetByName('CONFIG');
  var numNota = (parseInt(cfg.getRange('B2').getValue()) || 0) + 1;
  cfg.getRange('B2').setValue(numNota);

  // Fila resumen: columnas A–W idénticas a v7, + X = ID_VENTA
  const sheet = ss.getSheetByName(SH_VENTAS);
  const fechaV = fechaVE_(data.fecha);
  sheet.appendRow([
    fechaV, data.hora, data.vendedor, data.canal,
    data.productos, round2_(Number(data.totalUSD) || 0), Number(data.totalBS) || 0,   // v27.2: NUMERO, nunca texto
    data.pago1?.metodo||'', data.pago1?.banco||'', data.pago1?.monto||'',
    data.pago2?.metodo||'', data.pago2?.banco||'', data.pago2?.monto||'',
    data.pago3?.metodo||'', data.pago3?.banco||'', data.pago3?.monto||'',
    data.comision, data.neto,
    data.aliado||'', data.aliadoNegocio||'', data.aliadoPct||0, data.aliadoComision||0,
    data.notas,
    idVenta,
    numNota,                                                // Y  NOTA_NUM
    data.cliente ? (data.cliente.nombre||'') : '',           // Z  CLIENTE
    data.cliente ? (data.cliente.rif||'') : '',              // AA CLIENTE_RIF
    data.pago1?.moneda||'', data.pago2?.moneda||'', data.pago3?.moneda||'',   // AB..AD
    Number(data.creditoUSD) || 0,                            // AE CREDITO_USD
    Number(data.baseUSD) || 0,                               // AF BASE_IMPONIBLE_USD
    Number(data.ivaUSD) || 0,                                // AG IVA_USD
    Number(data.totalConIvaUSD) || 0,                        // AH TOTAL_CON_IVA_USD
    Number(data.tasaBCV) || 0,                               // AI TASA_BCV
    data.facturaNum || '',                                   // AJ FACTURA_NUM
    data.controlNum || '',                                   // AK CONTROL_NUM
    Number(data.casheaInicial) || 0,                         // AL CASHEA_INICIAL_USD
    Number(data.casheaFinanciado) || 0,                      // AM CASHEA_FINANCIADO_USD
    Number(data.casheaComision) || 0,                        // AN CASHEA_COMISION_USD
    Number(data.casheaNeto) || 0,                            // AO CASHEA_NETO_USD
    Number(data.casheaFinBCV) || 0,                          // AP CASHEA_FIN_BCV (v28.20: lo que Cashea liquida)
    Number(data.casheaRecargo) || 0,                         // AQ CASHEA_RECARGO_PCT
    Number(data.redondeoBs) || 0                             // AR REDONDEO_BS (v28.22: cobrado - lista)
  ]);
  if (Number(data.redondeoBs) && !String(sheet.getRange(1, 44).getValue() || '').trim()) sheet.getRange(1, 44).setValue('REDONDEO_BS');
  if (Number(data.casheaFinBCV) > 0 && !String(sheet.getRange(1, 42).getValue() || '').trim())
    sheet.getRange(1, 38, 1, 6).setValues([['CASHEA_INICIAL_USD','CASHEA_FINANCIADO_USD','CASHEA_COMISION_USD','CASHEA_NETO_USD','CASHEA_FIN_BCV','CASHEA_RECARGO_PCT']]);
  formatoFecha_(sheet, sheet.getLastRow(), 1);

  const esCredito = Number(data.creditoUSD) > 0;

  // Registro fiscal: correlativo de facturas emitidas
  if (data.facturaNum) {
    var fx = hojaAp_(ss, 'FACTURAS', ['NUM_FACTURA','NUM_CONTROL','FECHA','HORA','CLIENTE','CEDULA_RIF',
      'BASE_USD','IVA_USD','TOTAL_USD','TASA_BCV','TOTAL_BS','FORMA_PAGO','ID_VENTA','VENDEDOR','ANULADA','NOTAS']);
    fx.appendRow([data.facturaNum, data.controlNum || '', fechaV, data.hora || '',
      data.cliente ? data.cliente.nombre : '', data.cliente ? (data.cliente.rif || '') : '',
      Number(data.baseUSD) || 0, Number(data.ivaUSD) || 0, Number(data.totalConIvaUSD) || 0,
      Number(data.tasaBCV) || 0, Number(data.totalBS) || 0, data.formaPago || '', idVenta, data.vendedor || '', '', '']);
    formatoFecha_(fx, fx.getLastRow(), 3);
  }

  // Comision de aliado. v22: el porcentaje y el monto los calcula el SERVIDOR desde CLIENTES.
  // Lo que mande el telefono se ignora: no se puede alterar desde el navegador.
  if (data.aliado) {
    var ali = aliadoPorClave_(ss, data.aliado, data.aliadoCedula);
    var cedCli = data.cliente ? soloDigitos_(data.cliente.rif) : '';
    // Sin autocomision: si el aliado es el mismo que esta comprando, no gana nada por su propia compra.
    var esElMismo = !!(ali && cedCli && soloDigitos_(ali.cedula) === cedCli);
    if (ali && !esElMismo && ali.pct > 0) {
      var totalBs = Number(data.totalBS) || 0;
      var comBs = Math.round(totalBs * ali.pct / 100);
      var tasaV = Number(data.tasa) || 0;
      var comUsd = tasaV ? round2_(comBs / tasaV) : 0;
      const sc = ss.getSheetByName('COMISIONES');
      const ciclo = Math.ceil(new Date().getDate()/15) === 1 ? '1-15' : '16-fin';
      const mes = new Date().toLocaleDateString('es-VE',{month:'long',year:'numeric'});
      // N (14) = COMISION_USD: la deuda esta en USD y la comision se guardaba solo en Bs. Sin este dato,
      // restar una de otra dependia de la tasa del dia en que se liquida, no de la de la venta.
      sc.appendRow([data.fecha,'',ali.nombre,data.fecha,data.productos,totalBs,ali.pct,comBs,
                    ciclo+' '+mes, esCredito ? 'PENDIENTE COBRO' : 'PENDIENTE','',idVenta,
                    soloDigitos_(ali.cedula), comUsd]);
      if (!sc.getRange(1, 13).getValue()) { sc.getRange(1, 13).setValue('CEDULA'); sc.getRange(1, 14).setValue('COMISION_USD'); }
    }
  }

  // Cargo en cuentas por cobrar (v9)
  if (esCredito) {
    var cx = hojaCxc_(ss);
    // v28.18 — cliente con cuenta en $ BCV: la deuda queda fija en $ BCV del dia de la venta (Bs / BCV)
    var bcvCli = clienteBcv_(ss, data.cliente.rif), bcvV = Number(data.tasaBCV) || Number(leerConfig_(ss).bcv) || 0;
    var credBcv = (bcvCli && bcvV) ? round2_((Number(data.creditoUSD) || 0) * (Number(data.tasa) || 0) / bcvV) : '';
    cx.appendRow([
      fechaV, data.hora, data.cliente.nombre, data.cliente.rif||'', 'CARGO', idVenta, '',
      Number(data.creditoUSD)||0, '', '', Number(data.tasa)||0, 'Credito', '', 0, data.vendedor||'', data.notas||'', data.productos||'',
      '', credBcv, credBcv === '' ? '' : bcvV
    ]);
    cx.getRange(cx.getLastRow(), 7).setValue(numNota);
    formatoFecha_(cx, cx.getLastRow(), 1);
  }

  // Detalle por línea (v8). Si ventas.html viejo no manda lineas, no pasa nada.
  const lineas = data.lineas || [];
  if (!lineas.length) return numNota;

  // v27 — VENDER MAS DE LO DISPONIBLE: AVISO, NO BLOQUEO. Se mira ANTES de escribir el detalle (despues
  // ya estaria descontado). La venta sigue igual; queda constancia en SOBREVENTAS y la pantalla lo dice.
  // Si esta revision falla por cualquier motivo, la venta NO se detiene: el mostrador manda.
  data.__avisos = [];
  try { data.__avisos = revisarDisponible_(ss, lineas, data.__apartadoNum); } catch (errD) { data.__avisos = []; }

  var det = ss.getSheetByName(SH_DETALLE);
  if (!det) {
    det = ss.insertSheet(SH_DETALLE);
    det.appendRow(['ID_VENTA','FECHA','HORA','VENDEDOR','CANAL','CODIGO','PRODUCTO',
                   'CANTIDAD','PRECIO_USD','COSTO_USD','SUBTOTAL_USD','COSTO_TOTAL_USD',
                   'UTILIDAD_USD','TASA','SUBTOTAL_BS','NOTA_NUM']);
    det.setFrozenRows(1);
  }
  const tasa = Number(data.tasa) || 0;
  // v21: el costo se toma de la hoja en el momento de la venta. Si el telefono no lo manda (bloque D, donde
  // el costo ya no viaja a un vendedor), se busca aqui. Queda congelado en la linea, igual que antes.
  var costoHoja = costosPorCodigo_(ss, lineas.map(function(l) { return l.codigo; }));
  const rows = lineas.map(function(l) {
    var cant = Number(l.cantidad) || 0, pre = Number(l.precio) || 0;
    // v27 — auditoria #7: el costo SIEMPRE sale de la hoja. Lo que mande el telefono se ignora, salvo en
    // una entrega de apartado, donde el costo quedo congelado por el propio servidor al apartar.
    var cos = costoHoja[String(l.codigo || '').trim().toUpperCase()] || 0;
    if (data.__costoCongelado && Number(l.costo) > 0) cos = Number(l.costo);
    var sub = cant * pre, cost = cant * cos;
    return [idVenta, fechaV, data.hora, data.vendedor, data.canal, l.codigo||'', l.producto||'',
            cant, pre, cos, sub, cost, sub - cost, tasa, Math.round(sub * tasa), numNota];
  });
  var r0 = det.getLastRow() + 1;
  asegurarFilas_(det, r0 + rows.length - 1);     // v28.4: sin esto, la hoja llena rompe la venta a la mitad
  det.getRange(r0, 1, rows.length, rows[0].length).setValues(rows);
  det.getRange(r0, 2, rows.length, 1).setNumberFormat('dd/MM/yyyy');
  if (data.__avisos && data.__avisos.length) {
    try {
      var sb = hojaAp_(ss, 'SOBREVENTAS', ['FECHA','HORA','ID_VENTA','NOTA','VENDEDOR','CODIGO','PRODUCTO',
        'VENDIDO','STOCK','APARTADO','DISPONIBLE','FALTANTE']);
      data.__avisos.forEach(function(a) {
        sb.appendRow([fechaV, data.hora || '', idVenta, numNota, data.vendedor || '', a.codigo, a.producto,
                      a.vendido, a.stock, a.apartado, a.disponible, round2_(a.vendido - a.disponible)]);
        formatoFecha_(sb, sb.getLastRow(), 1);
      });
    } catch (errS) {}
  }
  return numNota;
}

// v27 — por cada producto de la venta, si se vende mas de lo disponible (stock - apartado).
// Un producto sin conteo no se revisa: no sabemos cuanto hay, y un aviso sobre un numero inventado
// ensenaria a ignorar los avisos. Suma el mismo codigo si viene en dos lineas.
function revisarDisponible_(ss, lineas, excluirApartado) {
  var pedido = {}, nombre = {};
  lineas.forEach(function(l) {
    var k = String(l.codigo || '').trim().toUpperCase();
    if (!k) return;
    pedido[k] = (pedido[k] || 0) + (Number(l.cantidad) || 0);
    nombre[k] = l.producto || k;
  });
  var cods = Object.keys(pedido);
  if (!cods.length) return [];
  var st = calcularStock_(ss, cods, excluirApartado);
  var avisos = [];
  (st.productos || []).forEach(function(p) {
    var k = String(p.codigo).trim().toUpperCase();
    if (p.disponible === null || p.disponible === undefined) return;
    if (pedido[k] > p.disponible + 0.0001) {
      avisos.push({codigo:p.codigo, producto:nombre[k] || p.producto, vendido:pedido[k],
                   stock:p.stock, apartado:p.apartado, disponible:p.disponible});
    }
  });
  return avisos;
}

// ============================================================
// NOTA: escribe el número en la venta y en sus líneas
// ============================================================
function marcarNota_(ss, idVenta, num) {
  var sh = ss.getSheetByName(SH_VENTAS);
  var last = sh.getLastRow();
  if (last >= 2) {
    var ids = sh.getRange(2, COL_ID, last - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {          // la venta recién guardada está al final
      if (String(ids[i][0]) === String(idVenta)) { sh.getRange(i + 2, COL_NOTA).setValue(num); break; }
    }
  }
  var cx = ss.getSheetByName(SH_CXC);
  if (cx && cx.getLastRow() >= 2) {
    var cl = cx.getLastRow(), cn = Math.min(cl - 1, 30);
    var cids = cx.getRange(cl - cn + 1, 6, cn, 1).getValues();
    for (var k = 0; k < cids.length; k++) {
      if (String(cids[k][0]) === String(idVenta)) cx.getRange(cl - cn + 1 + k, 7).setValue(num);
    }
  }
  var det = ss.getSheetByName(SH_DETALLE);
  if (!det || det.getLastRow() < 2) return;
  var dl = det.getLastRow();
  var n = Math.min(dl - 1, 60);                            // solo las últimas 60 líneas
  var dids = det.getRange(dl - n + 1, 1, n, 1).getValues();
  for (var j = 0; j < dids.length; j++) {
    if (String(dids[j][0]) === String(idVenta)) det.getRange(dl - n + 1 + j, 16).setValue(num);
  }
}

// ============================================================
// CUENTAS POR COBRAR (v9) — deuda en USD, abonos a las notas mas viejas primero
// ============================================================
// Columnas CXC_MOV: A FECHA, B HORA, C CLIENTE, D RIF, E TIPO (CARGO|ABONO), F ID_VENTA, G NOTA_NUM,
//   H MONTO_USD, I MONEDA_PAGO, J MONTO_PAGADO, K TASA, L METODO, M BANCO, N COMISION_BS, O REGISTRADO_POR, P NOTAS
function hojaCxc_(ss) {
  var sh = ss.getSheetByName(SH_CXC);
  if (!sh) {
    sh = ss.insertSheet(SH_CXC);
    sh.appendRow(['FECHA','HORA','CLIENTE','RIF','TIPO','ID_VENTA','NOTA_NUM','MONTO_USD','MONEDA_PAGO','MONTO_PAGADO',
                  'TASA','METODO','BANCO','COMISION_BS','REGISTRADO_POR','NOTAS','PRODUCTOS','APLICA_A']);
    sh.setFrozenRows(1);
  }
  // v28.14 — R APLICA_A: el ID_VENTA de la nota a la que va un abono dirigido
  // v28.18 — S USD_BCV (el monto en $ Ref BCV) y T BCV (la tasa usada), solo para clientes con cuenta en $ BCV
  try {
    var cabX = sh.getRange(1, 18, 1, 3).getValues()[0];
    ['APLICA_A', 'USD_BCV', 'BCV'].forEach(function(t, i) { if (!String(cabX[i] || '').trim()) sh.getRange(1, 18 + i).setValue(t); });
  } catch (eR) {}
  return sh;
}

// v26 — Un abono no se puede cobrar dos veces.
// Antes: el idAbono se ESCRIBIA en la hoja pero nunca se BUSCABA. Con mala senal, la pantalla dice
// "reintenta", el telefono reenvia, y quedaban dos abonos por el mismo pago. El saldo del cliente
// bajaba el doble. Corre dentro del lock que ya tenia doPost, asi que dos telefonos a la vez tampoco
// se cuelan. Un reenvio ya no escribe nada y devuelve el saldo que corresponde.
function abonoYaRegistrado_(cx, idAbono) {
  var id = String(idAbono || '').trim();
  if (!id || cx.getLastRow() < 2) return false;
  var vals = cx.getRange(2, 5, cx.getLastRow() - 1, 2).getValues();   // E TIPO, F ID_VENTA/ID_ABONO
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim().toUpperCase() === 'ABONO' && String(vals[i][1]).trim() === id) return true;
  }
  return false;
}

// v27 — el saldo de la cuenta del abono: la de esa cedula si viene; si no, la primera.
// ============================================================
// v28.19 — CAMBIAR EL CLIENTE DE UNA NOTA (error de registro). Solo socios.
// ============================================================
// Mueve la nota completa al cliente correcto: VENTAS (Z cliente, AA cedula), su cargo en CXC_MOV (si fue a credito)
// y la comision de aliado que haya generado (se quita: era del aliado del cliente equivocado). Queda constancia en
// CAMBIOS_CLIENTE. No se permite si la nota tiene factura (eso se corrige con nota de credito) o si ya tiene
// abonos dirigidos a ella (esos pagos son del cliente que la pago: hay que verlo a mano).
function cambiarClienteNota_(ss, d, quien) {
  var idV = String(d.idVenta || '').trim(); if (!idV) throw rechazo_('Falta la venta');
  var nuevo = d.nuevo || {}, nom = String(nuevo.nombre || '').trim();
  if (!nom) throw rechazo_('Elige el cliente correcto');
  var motivo = String(d.motivo || '').trim(); if (motivo.length < 3) throw rechazo_('Escribe el motivo');
  var vr = validarRif_(nuevo.rif || ''); if (!vr.ok) throw rechazo_('Cedula/RIF del cliente nuevo: ' + vr.error);
  var rifN = vr.valor;
  var v = ventaPorId_(ss, idV); if (!v) throw rechazo_('No se encontro la venta');
  var sh = ss.getSheetByName(SH_VENTAS);
  var row = sh.getRange(v.fila, 1, 1, Math.max(sh.getLastColumn(), 37)).getValues()[0];
  var nomA = String(row[25] || ''), rifA = String(row[26] || '');
  if (String(row[35] || '').trim()) throw rechazo_('Esa nota tiene la factura ' + row[35] + ': una factura no se cambia de cliente, se anula con nota de credito.');
  if (soloDigitos_(rifA) && soloDigitos_(rifA) === soloDigitos_(rifN) && nomA.trim().toUpperCase() === nom.toUpperCase())
    return {ok:true, tipo:'cambiar_cliente', sinCambio:true};
  var cx = ss.getSheetByName(SH_CXC), filasCargo = [], dirigidos = 0;
  if (cx && cx.getLastRow() >= 2) {
    cx.getRange(2, 1, cx.getLastRow() - 1, Math.max(18, Math.min(cx.getLastColumn(), 20))).getValues().forEach(function(r, i) {
      if (String(r[4]).toUpperCase() === 'CARGO' && String(r[5]).trim() === idV) filasCargo.push(i + 2);
      if (String(r[4]).toUpperCase() === 'ABONO' && String(r[17] || '').trim() === idV) dirigidos++;
    });
  }
  if (dirigidos) throw rechazo_('Esa nota ya tiene ' + dirigidos + ' abono(s) dirigido(s). Revisalo a mano: esos pagos los hizo alguien.');
  // 1) Venta
  sh.getRange(v.fila, 26, 1, 2).setValues([[nom, rifN]]);
  // 2) Cuenta por cobrar: el cargo pasa al cliente correcto (y su $ BCV si el nuevo lleva cuenta en $ BCV)
  var bcvN = clienteBcv_(ss, rifN);
  filasCargo.forEach(function(f) {
    cx.getRange(f, 3, 1, 2).setValues([[nom, rifN]]);
    if (bcvN) {
      var r = cx.getRange(f, 1, 1, 20).getValues()[0];
      if (!Number(r[18])) {
        var bcvV = Number(row[34]) || 0, tasaT = Number(r[10]) || 0;
        if (bcvV && tasaT) cx.getRange(f, 19, 1, 2).setValues([[round2_((Number(r[7]) || 0) * tasaT / bcvV), bcvV]]);
      }
    } else {
      cx.getRange(f, 19, 1, 2).setValues([['', '']]);
    }
  });
  // 3) Comision de aliado de esa venta: era del cliente equivocado. Si ya se pago, no se toca y se avisa.
  var comQuitada = 0, comPagada = false, kc = ss.getSheetByName('COMISIONES');
  if (kc && kc.getLastRow() >= 2) {
    var kv = kc.getRange(2, 1, kc.getLastRow() - 1, 12).getValues();
    for (var i = kv.length - 1; i >= 0; i--) {
      if (String(kv[i][11]).trim() !== idV) continue;
      if (/PAGAD|LIQUID/i.test(String(kv[i][9]))) { comPagada = true; continue; }
      hojaAp_(ss, 'CAMBIOS_CLIENTE', ['FECHA','QUIEN','ID_VENTA','NOTA','DE','DE_RIF','A','A_RIF','MOTIVO','DETALLE'])
        .appendRow([new Date(), (quien && quien.nombre) || '', idV, v.numNota, nomA, rifA, nom, rifN, 'comision quitada',
                    JSON.stringify(kv[i].map(function(x) { return esFecha_(x) ? iso_(x) : x; }))]);
      kc.deleteRow(i + 2); comQuitada++;
    }
  }
  if (comQuitada && !comPagada) sh.getRange(v.fila, 19, 1, 4).setValues([['', '', 0, 0]]);
  hojaAp_(ss, 'CAMBIOS_CLIENTE', ['FECHA','QUIEN','ID_VENTA','NOTA','DE','DE_RIF','A','A_RIF','MOTIVO','DETALLE'])
    .appendRow([new Date(), (quien && quien.nombre) || '', idV, v.numNota, nomA, rifA, nom, rifN, motivo,
                'cargos CXC movidos: ' + filasCargo.length + (comQuitada ? ' · comisiones quitadas: ' + comQuitada : '') + (comPagada ? ' · OJO: comision ya pagada, no se toco' : '')]);
  return {ok:true, tipo:'cambiar_cliente', nota:v.numNota, de:nomA, a:nom, cargos:filasCargo.length, comisionesQuitadas:comQuitada, comisionPagada:comPagada};
}

// ============================================================
// v28.18 — CUENTAS EN $ REF BCV
// ============================================================
// Clientes marcados en CLIENTES T = SI. Devuelve {digitosCedula: {desde:'yyyy-MM-dd'}}.
function clientesBcv_(ss) {
  var out = {}, sh = ss.getSheetByName('CLIENTES');
  if (!sh || sh.getLastRow() < 2 || sh.getLastColumn() < CLI_BCV) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, CLI_BCV_DESDE).getValues().forEach(function(r) {
    if (String(r[CLI_BCV - 1] || '').trim().toUpperCase() !== 'SI') return;
    var dig = soloDigitos_(r[1]); if (dig.length < 5) return;
    out[dig] = {desde:iso_(r[CLI_BCV_DESDE - 1]) || '2000-01-01'};
  });
  return out;
}
function clienteBcv_(ss, rif) { var dig = soloDigitos_(rif); return dig.length >= 5 ? (clientesBcv_(ss)[dig] || null) : null; }
// BCV con que se hizo cada venta (VENTAS X = ID, AI = TASA_BCV), para las notas viejas que no guardaron su $ BCV.
function bcvDeVentas_(ss) {
  var out = {}, sh = ss.getSheetByName(SH_VENTAS);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 24, sh.getLastRow() - 1, 12).getValues().forEach(function(r) {
    var id = String(r[0] || '').trim(); if (id) out[id] = Number(r[11]) || 0;
  });
  return out;
}
// Reparte los abonos de una cuenta en $ BCV. Cada nota tiene dos valores: lo que el cliente debe en $ BCV
// (montoBCV, fijo del dia de la venta) y lo que vale por dentro en dolares de trabajo (montoUSD). Se lleva la
// FRACCION que falta de cada nota: un abono en $ BCV la reduce en abono/montoBCV; un abono de antes de activar la
// cuenta (en dolares de trabajo) la reduce en abono/montoUSD. Primero el abono dirigido a su nota, despues las mas viejas.
function cuentaBcvEstado_(c, cb, bcvVentas) {
  c.notas.forEach(function(n) {
    var m = n.mov, tasaT = m.tasa || 0, bcvV = m.bcv || bcvVentas[n.idVenta] || 0;
    n.montoBCV = m.usdBcv ? round2_(m.usdBcv) : (tasaT && bcvV ? round2_(n.montoUSD * tasaT / bcvV) : n.montoUSD);
    n.bcvVenta = m.usdBcv ? m.bcv : bcvV;
    n.resta = 1;                                   // fraccion de la nota que falta por pagar
  });
  var aFavorBCV = 0, aFavorUSD = 0, difTotal = 0;
  c.movs.forEach(function(m) {
    if (m.tipo !== 'ABONO') return;
    var enBcv = !!m.usdBcv && (!cb.desde || m.fechaIso >= cb.desde);
    var monto = enBcv ? m.usdBcv : m.montoUSD, canceladoUSD = 0;
    var dest = null;
    if (m.aplicaA) dest = c.notas.filter(function(n) { return String(n.idVenta).trim() === m.aplicaA; })[0];
    else if (m.notaDev) dest = c.notas.filter(function(n) { return String(n.nota) === m.notaDev; })[0];
    var orden = (dest ? [dest] : []).concat(c.notas.filter(function(n) { return n !== dest; }));
    orden.forEach(function(n) {
      if (monto <= 0.0001 || n.resta <= 0.00001) return;
      var base = enBcv ? n.montoBCV : n.montoUSD; if (!(base > 0)) return;
      var cabe = n.resta * base, toma = Math.min(cabe, monto), frac = toma / base;
      n.resta -= frac; monto -= toma; canceladoUSD += frac * n.montoUSD;
      if (!m.notaAplicada) m.notaAplicada = n.nota;
    });
    if (monto > 0.0001) { if (enBcv) aFavorBCV += monto; else aFavorUSD += monto; }
    if (enBcv) {
      m.difUSD = round2_(m.montoUSD - canceladoUSD - (monto > 0.0001 ? monto * (m.bcv || 0) / (m.tasa || 1) : 0));
      difTotal += m.difUSD;
    }
  });
  var pendUSD = 0, pendBCV = 0;
  c.notas.forEach(function(n) {
    n.resta = Math.max(0, n.resta);
    n.pendienteUSD = round2_(n.montoUSD * n.resta);
    n.pendienteBCV = round2_(n.montoBCV * n.resta);
    n.abonadoUSD = round2_(n.montoUSD - n.pendienteUSD);
    n.estado = n.pendienteBCV <= 0.009 ? 'PAGADA' : (n.resta < 0.9999 ? 'PARCIAL' : 'PENDIENTE');
    if (n.estado === 'PAGADA') { n.pendienteUSD = 0; n.pendienteBCV = 0; }
    pendUSD += n.pendienteUSD; pendBCV += n.pendienteBCV;
    delete n.resta;
  });
  c.cargosUSD = round2_(c.cargosUSD); c.abonosUSD = round2_(c.abonosUSD);
  c.cuentaBcv = true; c.bcvDesde = cb.desde;
  c.saldoBCV = round2_(pendBCV - aFavorBCV);
  c.saldoUSD = round2_(pendUSD - aFavorUSD);                 // por dentro, en dolares de trabajo (limites, comisiones)
  c.diferencialUSD = round2_(difTotal);
}
// Diferencial cambiario de las cuentas en $ BCV entre dos fechas (yyyy-MM-dd), para Gerencia.
// ============================================================
// v28.26 — PAGOS DEL BANCO LEIDOS DEL CORREO (Bancrecer)
// ============================================================
var PB_COLS = ['ID','FECHA_OP','BANCO','CUENTA','TIPO','MONTO_BS','REFERENCIA','ORDENANTE','TELEFONO','BANCO_ORIGEN',
               'CUENTA_DESTINO','ESTADO','ID_VENTA','NOTA','ASIGNADO_POR','ASIGNADO_EN','LEIDO_EN'];
function shPagosBanco_(ss) { return hojaAp_(ss, 'PAGOS_BANCO', PB_COLS); }
function numVE_(t) { return Number(String(t || '').replace(/\./g, '').replace(',', '.')) || 0; }
// Lee un correo de Bancrecer. Devuelve null si no es un pago recibido.
// para: destinatario original del correo. Los de BOSC llegan reenviados por filtro y conservan To: boscsupply@...
function parsearCorreoBancrecer_(asunto, cuerpo, fechaCorreo, cuentaJur, para) {
  var a = String(asunto || ''), t = String(cuerpo || '').replace(/\r/g, '').replace(/\*\*(?=[^*]*\d)/g, '');
  var tipo = /Pago M[oó]vil recibido/i.test(a) ? 'PAGO_MOVIL' : (/Recibida de Cr[eé]dito Inmediato/i.test(a) ? 'CREDITO_INMEDIATO' : '');
  if (!tipo) return null;
  var g = function(re) { var m = t.match(re); return m ? String(m[1]).trim() : ''; };
  var monto = numVE_(g(/Monto (?:de la transacci[oó]n|Transferido)\s*:\s*Bs\.?\s*([\d.]+,\d{1,2})/i));
  if (!(monto > 0)) return null;
  if (/Resultado[^:]*:\s*(Rechaz|Fallid|Anulad)/i.test(t)) return null;
  var dest = g(/Cuenta Destino\s*:\s*\**\s*(\d{4})/i), cli = g(/Estimado Cliente Sr\(a\)\s*([^,\n]+),/i);
  var fRaw = t.match(/Fecha(?: de la operaci[oó]n)?\s*:\s*(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s*([ap])\.?\s*m/i), fIso = '';
  if (fRaw) {
    var h = Number(fRaw[4]) % 12 + (/p/i.test(fRaw[7]) ? 12 : 0);
    fIso = fRaw[3] + '-' + fRaw[2] + '-' + fRaw[1] + ' ' + ('0' + h).slice(-2) + ':' + fRaw[5];
  } else fIso = Utilities.formatDate(fechaCorreo || new Date(), TZ_VE, 'yyyy-MM-dd HH:mm');
  // Tres senales, basta una: el correo iba para la cuenta de BOSC, la cuenta destino es la juridica, o el saludo es a BOSC.
  var jur = /boscsupply/i.test(String(para || '')) || (dest && dest === cuentaJur) || /BOSC/i.test(cli);
  return {fecha:fIso, tipo:tipo, monto:monto, ref:g(/Referencia(?: No\.)?\s*:\s*(\d+)/i),
          ordenante:g(/Ordenante\s*:\s*([^\n]+)/i), tel:g(/Tel[eé]fono emisor\s*:\s*(\d+)/i),
          bancoOrigen:g(/Banco Origen\s*:\s*([^\n]+)/i), destino:dest, cuenta:jur ? 'JURIDICA' : 'PERSONAL'};
}
// Revisa el correo (como mucho una vez por minuto, salvo forzar) y anota los pagos nuevos.
function leerCorreosBanco_(ss, forzar) {
  var props = PropertiesService.getScriptProperties(), ahora = Date.now();
  if (!forzar && ahora - Number(props.getProperty('PB_ULTIMA') || 0) < 60000) return {leidos:0, saltado:true};
  props.setProperty('PB_ULTIMA', String(ahora));
  var cfg = ss.getSheetByName('CONFIG'), cuentaJur = String((cfg && cfg.getRange('B22').getValue()) || '2817').replace(/\D/g, '').slice(-4) || '2817';
  var sh = shPagosBanco_(ss), vistos = {};
  if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function(r) { vistos[String(r[0])] = 1; });
  var hilos = GmailApp.search('from:(bdigital@bancrecer.com.ve OR bservicios@bancrecer.com.ve) newer_than:4d', 0, 100), nuevos = [];
  hilos.forEach(function(h) {
    h.getMessages().forEach(function(m) {
      var id = m.getId(); if (vistos[id]) return;
      var p = parsearCorreoBancrecer_(m.getSubject(), m.getPlainBody(), m.getDate(), cuentaJur, m.getTo() + ' ' + (m.getCc() || ''));
      if (!p) return;
      vistos[id] = 1;
      nuevos.push([id, p.fecha, 'Bancrecer', p.cuenta, p.tipo, p.monto, p.ref, p.ordenante, p.tel, p.bancoOrigen, p.destino,
                   'LIBRE', '', '', '', '', Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd HH:mm')]);
    });
  });
  if (nuevos.length) {
    nuevos.sort(function(a, b) { return a[1] < b[1] ? -1 : 1; });
    sh.getRange(sh.getLastRow() + 1, 1, nuevos.length, PB_COLS.length).setNumberFormat('@').setValues(nuevos);
    sh.getRange(sh.getLastRow() - nuevos.length + 1, 6, nuevos.length, 1).setNumberFormat('#,##0.00');
  }
  return {leidos:nuevos.length};
}
// Para el disparador de cada 5 minutos.
function leerCorreosBancoProgramado() { leerCorreosBanco_(SpreadsheetApp.getActiveSpreadsheet(), true); }
// Correr UNA vez a mano desde el editor: autoriza Gmail y deja el disparador.
function instalarLectorBanco() {
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === 'leerCorreosBancoProgramado') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('leerCorreosBancoProgramado').timeBased().everyMinutes(5).create();
  return leerCorreosBanco_(SpreadsheetApp.getActiveSpreadsheet(), true);
}
// esSocio: los pagos a la cuenta PERSONAL solo se le muestran a un socio; a un vendedor solo cuantos llegaron hoy.
function pagosBanco_(ss, todos, esSocio) {
  var lect = {leidos:0};
  try { lect = leerCorreosBanco_(ss, false); } catch (e) { lect = {error:String(e.message || e)}; }
  var sh = ss.getSheetByName('PAGOS_BANCO'), out = [];
  var limite = Utilities.formatDate(new Date(Date.now() - 3 * 86400000), TZ_VE, 'yyyy-MM-dd');
  if (sh && sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, PB_COLS.length).getValues().forEach(function(r) {
      var f = String(r[1] || ''), est = String(r[11] || 'LIBRE');
      if (!todos && (est !== 'LIBRE' || f.slice(0, 10) < limite)) return;
      out.push({id:String(r[0]), fecha:f, banco:String(r[2]), cuenta:String(r[3]), tipo:String(r[4]), monto:Number(r[5]) || 0,
                ref:String(r[6]), ordenante:String(r[7]), tel:String(r[8]), bancoOrigen:String(r[9]), estado:est,
                idVenta:String(r[12]), nota:String(r[13])});
    });
  }
  out.sort(function(a, b) { return a.fecha < b.fecha ? 1 : -1; });
  var hoyP = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var personalHoy = out.filter(function(x) { return x.cuenta === 'PERSONAL' && x.estado === 'LIBRE' && x.fecha.slice(0, 10) === hoyP; }).length;
  if (!esSocio) out = out.filter(function(x) { return x.cuenta !== 'PERSONAL'; });
  return {ok:true, pagos:out, personalHoy:personalHoy, lectura:lect};
}
function verificarPagosBanco_(ss, ids) {
  if (!ids || !ids.length) return;
  var sh = ss.getSheetByName('PAGOS_BANCO'); if (!sh || sh.getLastRow() < 2) throw rechazo_('No encontre los pagos del banco elegidos');
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 14).getValues();
  ids.forEach(function(id) {
    var f = v.filter(function(r) { return String(r[0]) === String(id); })[0];
    if (!f) throw rechazo_('No encontre el pago del banco elegido. Recarga la lista.');
    if (String(f[11]) === 'ASIGNADO') throw rechazo_('El pago ref ' + f[6] + ' (Bs ' + f[5] + ') ya se uso en la nota ' + f[13] + '. Elige otro.');
    if (String(f[11]) === 'IGNORADO') throw rechazo_('El pago ref ' + f[6] + ' esta marcado como "no es venta". Avisale a un socio.');
  });
}
function asignarPagosBanco_(ss, ids, idVenta, nota, quien) {
  if (!ids || !ids.length) return 0;
  var sh = ss.getSheetByName('PAGOS_BANCO'); if (!sh || sh.getLastRow() < 2) throw new Error('No hay pagos del banco registrados');
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 16).getValues(), n = 0, hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd HH:mm');
  ids.forEach(function(id) {
    for (var i = 0; i < v.length; i++) {
      if (String(v[i][0]) !== String(id)) continue;
      if (String(v[i][11]) === 'ASIGNADO' && String(v[i][12]) !== String(idVenta))
        throw new Error('El pago ref ' + v[i][6] + ' ya estaba asignado a la nota ' + v[i][13]);
      sh.getRange(i + 2, 12, 1, 5).setValues([['ASIGNADO', idVenta, nota, quien || '', hoy]]);
      n++; return;
    }
  });
  return n;
}
function cambiarEstadoPagoBanco_(ss, d, quien) {
  var est = String(d.estado || '').toUpperCase();
  if (est !== 'IGNORADO' && est !== 'LIBRE') throw new Error('Estado invalido');
  var sh = ss.getSheetByName('PAGOS_BANCO'); if (!sh || sh.getLastRow() < 2) throw new Error('No hay pagos');
  var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) !== String(d.id)) continue;
    sh.getRange(i + 2, 12, 1, 5).setValues([[est, '', est === 'IGNORADO' ? String(d.motivo || '').slice(0, 80) : '', (quien && quien.nombre) || '',
      Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd HH:mm')]]);
    return {ok:true, tipo:'pago_banco_estado', id:d.id, estado:est};
  }
  throw new Error('No encontre ese pago');
}

// v28.30 — LIQUIDACION DE CASHEA. Cashea paga a los ~7 dias, en Bs, el financiado de cada venta en $ BCV a la BCV
// del DIA DEL PAGO, menos: servicio (CONFIG B19, 4%) sobre el TOTAL + IVA 16% de ese servicio - retencion ISLR 2%
// del servicio + Express (CONFIG B20, 4%) sobre el FINANCIADO. Formula comprobada al centavo con las liquidaciones
// del 10/11 (NE-398) y del 17/11 (NE-432, 454 y 458). En Dinero, la cuenta Cashea tiene lo financiado en Bs a la
// BCV de cada venta; al liquidar, sale de Cashea lo que llego (TRASPASO a la cuenta del banco) y la diferencia
// (comisiones menos lo que se gana por la subida del BCV) como AJUSTE. Las ventas liquidadas quedan en CASHEA_LIQ.
var CL_COLS = ['ID','FECHA','HORA','REFERENCIA','CUENTA','MONTO_BS','BCV_PAGO','MONTO_USD_BCV','ESPERADO_BS','AJUSTE_BS',
               'COMISION_USD_BCV','VENTAS','NOTAS_NUM','REGISTRADO_POR','NOTAS'];
function hojaCasheaLiq_(ss) { return hojaAp_(ss, 'CASHEA_LIQ', CL_COLS); }
function casheaLiquidadas_(ss) {
  var sh = hojaCasheaLiq_(ss), ids = {}, refs = {}, lista = [];
  if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, CL_COLS.length).getValues().forEach(function(r) {
    if (!String(r[0] || '').trim()) return;
    String(r[11] || '').split(',').forEach(function(x) { x = x.trim(); if (x) ids[x] = String(r[0]); });
    var ref = String(r[3] || '').replace(/^0+/, '').trim(); if (ref) refs[ref] = String(r[0]);
    lista.push({id:String(r[0]), fecha:iso_(r[1]) || '', referencia:String(r[3] || ''), cuenta:String(r[4] || ''), montoBs:Number(r[5]) || 0,
                bcv:Number(r[6]) || 0, montoUSD:Number(r[7]) || 0, ajusteBs:Number(r[9]) || 0, notas:String(r[12] || '')});
  });
  return {ids:ids, refs:refs, lista:lista};
}
function casheaCalculo_(r, ct, cf) {
  var casBs = 0;
  [[7, 9], [10, 12], [13, 15]].forEach(function(p) { if (String(r[p[0]] || '').trim().toUpperCase() === 'CASHEA') casBs += Number(r[p[1]]) || 0; });
  if (!(casBs > 0)) return null;
  var bcv = Number(r[34]) || 0, totBs = Number(r[6]) || 0;
  if (!(bcv > 0)) return null;
  var fin = Number(r[41]) > 0 ? Number(r[41]) : casBs / bcv, tot = totBs / bcv;
  var serv = tot * ct / 100, iva = serv * 0.16, islr = serv * 0.02, expr = fin * cf / 100;
  var com = serv + iva - islr + expr;
  return {casheaBs:round2_(casBs), bcvVenta:bcv, totalBCV:round2_(tot), finBCV:round2_(fin), servicio:round2_(serv), iva:round2_(iva),
          islr:round2_(islr), express:round2_(expr), comisionBCV:round2_(com), netoBCV:Math.round((fin - com) * 10000) / 10000};
}
function casheaPendientes_(ss, fecha) {
  var cfg = leerConfig_(ss), ct = cfg.casheaComTotal, cf = cfg.casheaComFin;
  var liq = casheaLiquidadas_(ss), out = [];
  var sh = ss.getSheetByName('VENTAS');
  if (sh && sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 42).getValues().forEach(function(r) {
    var id = String(r[23] || '').trim(); if (!id || liq.ids[id]) return;
    var c = casheaCalculo_(r, ct, cf); if (!c) return;
    c.id = id; c.nota = String(r[24] || ''); c.fecha = iso_(r[0]) || ''; c.cliente = String(r[25] || '');
    out.push(c);
  });
  out.sort(function(a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
  var bcv = 0;
  try { if (fecha) bcv = tasasDia_(ss, fecha).bcv; } catch (e) {}
  return {ok:true, pendientes:out, bcv:bcv, comTotal:ct, comFin:cf, liquidaciones:liq.lista.slice(-8).reverse()};
}
function casheaLiquidar_(ss, d, quien) {
  var idL = String(d.idLiq || '').trim(); if (!idL) throw rechazo_('Falta el identificador de la liquidacion');
  var ref = String(d.referencia || '').trim(); if (!ref) throw rechazo_('Escribe la referencia del pago de Cashea');
  var monto = round2_(Number(d.montoBs)); if (!(monto > 0)) throw rechazo_('Monto recibido invalido');
  var bcv = Number(d.bcv); if (!(bcv > 0)) throw rechazo_('Falta la BCV del dia del pago');
  var f = iso_(d.fecha); if (!f) throw rechazo_('Fecha invalida');
  if (f > iso_(new Date())) throw rechazo_('La fecha del pago no puede ser futura');
  var cuenta = String(d.cuenta || '').trim(); if (!cuenta) throw rechazo_('Indica a que cuenta llego el pago');
  var liq = casheaLiquidadas_(ss);
  // Reintento (se perdio la respuesta): mismo id o misma referencia -> ya estaba, no se duplica.
  var refN = ref.replace(/^0+/, '');
  var previa = liq.lista.filter(function(x) { return x.id === idL || (refN && x.id === liq.refs[refN]); })[0];
  if (previa) return {ok:true, tipo:'cashea_liquidar', repetida:true, id:previa.id, notas:previa.notas, montoBs:previa.montoBs};
  var ids = (d.ventas || []).map(function(x) { return String(x).trim(); }).filter(String);
  if (!ids.length) throw rechazo_('Marca las ventas que cubre este pago');
  var pend = {};
  casheaPendientes_(ss).pendientes.forEach(function(p) { pend[p.id] = p; });
  var sel = ids.map(function(id) {
    if (liq.ids[id]) throw rechazo_('La venta ' + id + ' ya fue liquidada en ' + liq.ids[id]);
    if (!pend[id]) throw rechazo_('La venta ' + id + ' no esta pendiente con Cashea');
    return pend[id];
  });
  var esperado = 0, netoUSD = 0, comUSD = 0;
  sel.forEach(function(p) { esperado += p.casheaBs; netoUSD += p.netoBCV; comUSD += p.comisionBCV; });
  esperado = round2_(esperado);
  var ajuste = round2_(esperado - monto);
  var notasNum = sel.map(function(p) { return p.nota; }).join(',');
  var lista = sel.map(function(p) { return 'NE-' + p.nota; }).join(', ');
  var indexBs = round2_(sel.reduce(function(a, p) { return a + p.finBCV * bcv; }, 0) - esperado);
  var nota1 = 'Liquidacion Cashea ' + lista + '. Ref ' + ref + '. $' + (monto / bcv).toFixed(2) + ' BCV a ' + bcv + '.' +
              (d.notas ? ' ' + String(d.notas).slice(0, 100) : '');
  var nota2 = 'Cierre ' + lista + ': se esperaban Bs ' + esperado.toFixed(2) + ', Cashea pago ' + monto.toFixed(2) + '. Comisiones $' +
              comUSD.toFixed(2) + ' BCV (Bs ' + (comUSD * bcv).toFixed(2) + ')' +
              (indexBs ? (indexBs > 0 ? ' menos' : ' mas') + ' efecto del BCV entre la venta y el pago (Bs ' + Math.abs(indexBs).toFixed(2) + ')' : '') + '.';
  var hora = d.hora || Utilities.formatDate(new Date(), TZ_VE, 'HH:mm');
  movCuenta_(ss, {tipoMov:'TRASPASO', idMov:idL + '-T', origen:'Cashea', destino:cuenta, montoOrigen:monto, montoDestino:monto,
                  fecha:d.fecha, hora:hora, notas:nota1}, quien);
  if (ajuste > 0.004) movCuenta_(ss, {tipoMov:'AJUSTE_SALE', idMov:idL + '-A', origen:'Cashea', montoOrigen:ajuste, fecha:d.fecha, hora:hora, notas:nota2}, quien);
  else if (ajuste < -0.004) movCuenta_(ss, {tipoMov:'AJUSTE_ENTRA', idMov:idL + '-A', destino:'Cashea', montoDestino:-ajuste, fecha:d.fecha, hora:hora, notas:nota2}, quien);
  var sh = hojaCasheaLiq_(ss);
  sh.appendRow([idL, fechaVE_(d.fecha), hora, ref, cuenta, monto, bcv, round2_(monto / bcv), esperado, ajuste, round2_(comUSD),
                ids.join(','), notasNum, (quien && quien.nombre) || '', String(d.notas || '').slice(0, 200)]);
  formatoFecha_(sh, sh.getLastRow(), 2);
  return {ok:true, tipo:'cashea_liquidar', repetida:false, id:idL, montoBs:monto, esperadoBs:esperado, ajusteBs:ajuste,
          calculadoBs:round2_(netoUSD * bcv), notas:notasNum};
}

// v28.24 — tasa de trabajo y BCV vigentes un dia (AAAA-MM-DD). tasa = la ultima fijada hasta el cierre de ese dia;
// tasaInicio = la que venia del dia anterior (si ese dia se cambio, son distintas). Fuente: hoja TASAS (las filas
// cuya nota empieza por BCV son del BCV); si no alcanza, la ultima venta hasta ese dia.
function tasasDia_(ss, fecha) {
  var f = iso_(fecha);
  if (!f) throw new Error('Fecha invalida');
  var out = {ok:true, fecha:f, tasa:0, tasaInicio:0, bcv:0, delDia:[]};
  var sh = ss.getSheetByName('TASAS');
  if (sh && sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function(r) {
      var d = iso_(r[0]), t = Number(r[2]) || 0; if (!d || !(t > 0) || d > f) return;
      if (/^BCV/i.test(String(r[4] || '').trim())) { out.bcv = t; return; }
      if (d < f) out.tasaInicio = t; else out.delDia.push(t);
      out.tasa = t;
    });
  }
  if (!out.tasaInicio) out.tasaInicio = out.delDia.length ? out.delDia[0] : out.tasa;
  if (!out.tasa || !out.bcv) {
    var det = ss.getSheetByName(SH_DETALLE), v = ss.getSheetByName(SH_VENTAS);
    if (!out.tasa && det && det.getLastRow() >= 2) {
      det.getRange(2, 1, det.getLastRow() - 1, 14).getValues().forEach(function(r) {
        var d = iso_(r[1]), t = Number(r[13]) || 0; if (d && d <= f && t > 0) out.tasa = t;
      });
      if (!out.tasaInicio) out.tasaInicio = out.tasa;
    }
    if (!out.bcv && v && v.getLastRow() >= 2) {
      v.getRange(2, 1, v.getLastRow() - 1, 35).getValues().forEach(function(r) {
        var d = iso_(r[0]), b = Number(r[34]) || 0; if (d && d <= f && b > 0) out.bcv = b;
      });
    }
  }
  return out;
}

// v28.22 — redondeos en Bs del periodo (VENTAS AR). Negativo = se cobro menos que la lista.
function redondeos_(ss, desde, hasta) {
  var sh = ss.getSheetByName('VENTAS'), items = [], totBs = 0, totUsd = 0;
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 44).getValues().forEach(function(r) {
      var red = Number(r[43]) || 0; if (!red) return;
      var f = iso_(r[0]); if (!f || (desde && f < desde) || (hasta && f > hasta)) return;
      var usdV = Number(r[5]) || 0, bsV = Number(r[6]) || 0, t = (usdV > 0 && bsV > 0) ? bsV / usdV : 0;
      items.push({fecha:f, nota:r[24], vendedor:String(r[2] || ''), redondeoBs:red, usd:t ? round2_(red / t) : 0});
      totBs += red; totUsd += t ? red / t : 0;
    });
  }
  return {ok:true, totalBs:round2_(totBs), totalUSD:round2_(totUsd), items:items};
}

function diferencialCxc_(ss, desde, hasta) {
  var items = [], total = 0;
  estadoCxc_(ss, '').forEach(function(c) {
    if (!c.cuentaBcv) return;
    c.movs.forEach(function(m) {
      if (m.difUSD === undefined) return;
      if ((desde && m.fechaIso < desde) || (hasta && m.fechaIso > hasta)) return;
      items.push({fecha:m.fechaIso, cliente:c.cliente, montoUSD:m.montoUSD, usdBcv:m.usdBcv, bcv:m.bcv, tasa:m.tasa, difUSD:m.difUSD});
      total += m.difUSD;
    });
  });
  return {ok:true, total:round2_(total), items:items};
}

function saldoDeCuenta_(est, rif, campo) {
  campo = campo || 'saldoUSD';
  if (!est || !est.length) return campo === 'saldoUSD' ? 0 : null;
  var dig = soloDigitos_(rif);
  if (dig.length >= 5) for (var i = 0; i < est.length; i++) if (soloDigitos_(est[i].rif) === dig) return est[i][campo] === undefined ? null : est[i][campo];
  return est[0][campo] === undefined ? null : est[0][campo];
}

function guardarAbono_(ss, d) {
  if (!d.cliente) throw new Error('Abono sin cliente');
  var montoUSD = Number(d.montoUSD) || 0;
  if (montoUSD <= 0) throw new Error('Monto invalido');
  var cx = hojaCxc_(ss);

  if (abonoYaRegistrado_(cx, d.idAbono)) {
    // Ya estaba. No se escribe nada y se devuelve el saldo real, con aviso para que la pantalla
    // pueda decirlo en vez de dejar creer que se registro un segundo abono.
    var estR = estadoCxc_(ss, d.cliente);
    return {saldoUSD:saldoDeCuenta_(estR, d.rif), saldoBCV:saldoDeCuenta_(estR, d.rif, 'saldoBCV'), repetido:true};
  }

  // v28.14 — ABONO DIRIGIDO: el cliente paga una nota en particular. Tiene que ser una nota de ese cliente con
  // saldo, y el abono no puede pasar de lo que falta de esa nota.
  var aplicaA = String(d.aplicaA || '').trim(), notaDest = '';
  if (aplicaA) {
    var nd = null;
    (estadoCxc_(ss, d.cliente) || []).forEach(function(c) {
      (c.notas || []).forEach(function(n) { if (String(n.idVenta).trim() === aplicaA) nd = n; });
    });
    if (!nd) throw rechazo_('Esa nota no esta en la cuenta de ' + d.cliente);
    if (nd.pendienteUSD <= 0.009) throw rechazo_('La nota ' + nd.nota + ' ya esta pagada');
    notaDest = nd.nota || '';
  }
  // v28.18 — CUENTA EN $ BCV: el abono se convierte a $ Ref BCV con el BCV del dia del pago. En Bs: Bs / BCV.
  // En dolares (efectivo, OB): cada dolar vale la tasa de trabajo en Bs, o sea tasa / BCV dolares BCV.
  var usdBcv = '', bcvHoy = '';
  if (clienteBcv_(ss, d.rif)) {
    bcvHoy = Number(d.tasaBCV) || Number(leerConfig_(ss).bcv) || 0;
    if (!bcvHoy) throw rechazo_('No hay tasa BCV del dia: actualizala antes de cobrar a un cliente en $ BCV');
    var bsEq = String(d.moneda || 'USD').toUpperCase() === 'BS' ? (Number(d.montoPagado) || 0) : montoUSD * (Number(d.tasa) || leerTasa_(ss));
    usdBcv = round2_(bsEq / bcvHoy);
    if (nd && nd.pendienteBCV !== undefined && usdBcv > nd.pendienteBCV + 0.05)
      throw rechazo_('El abono ($' + usdBcv + ' Ref BCV) pasa de lo que falta de la nota ' + nd.nota + ' ($' + nd.pendienteBCV + ' Ref BCV)');
  } else if (nd && montoUSD > nd.pendienteUSD + 0.05) {
    throw rechazo_('El abono ($' + montoUSD + ') pasa de lo que falta de la nota ' + nd.nota + ' ($' + nd.pendienteUSD + ')');
  }
  cx.appendRow([
    fechaVE_(d.fecha), d.hora, d.cliente, d.rif||'', 'ABONO', d.idAbono||'', notaDest,
    montoUSD, d.moneda||'USD', Number(d.montoPagado)||0, Number(d.tasa)||0,
    d.metodo||'', d.banco||'', Number(d.comision)||0, d.registradoPor||'', d.notas||'', '', aplicaA, usdBcv, bcvHoy
  ]);
  formatoFecha_(cx, cx.getLastRow(), 1);
  var est = estadoCxc_(ss, d.cliente);

  // v26 — al quedar pagada una nota, la comision de su aliado deja de estar congelada.
  // v27: con cuentas por cedula puede volver mas de una cuenta con ese nombre: se revisan las notas de todas.
  var todasNotas = [];
  est.forEach(function(c) { todasNotas = todasNotas.concat(c.notas || []); });
  var liberadas = liberarComisionesCobradas_(ss, todasNotas);

  return {saldoUSD:saldoDeCuenta_(est, d.rif), saldoBCV:saldoDeCuenta_(est, d.rif, 'saldoBCV'), repetido:false, comisionesLiberadas:liberadas};
}

// v26 — LA COMISION DEL ALIADO SE DESCONGELA CUANDO EL CLIENTE PAGA
// Una venta a credito con aliado nace con la comision en 'PENDIENTE COBRO', para no pagarle al aliado
// plata que todavia no entro. Correcto. Lo que faltaba: NINGUNA linea de codigo la sacaba de ahi.
// El unico cambio de estado que existia era a 'PAGADA', al liquidarle — un camino al que estas
// comisiones no llegaban nunca. Resultado: comisiones que el negocio debe y el sistema jamas muestra
// como pagaderas. Aqui, cuando la nota queda PAGADA, la comision pasa a 'PENDIENTE' y entra a cobro.
// Recibe las notas ya calculadas: no vuelve a leer CXC_MOV.
function liberarComisionesCobradas_(ss, notas) {
  var pagadas = {};
  (notas || []).forEach(function(n) {
    if (n.estado === 'PAGADA' && n.idVenta) pagadas[String(n.idVenta).trim()] = true;
  });
  if (!Object.keys(pagadas).length) return 0;

  var sc = ss.getSheetByName('COMISIONES');
  if (!sc || sc.getLastRow() < 2) return 0;
  var n = sc.getLastRow() - 1;
  var ancho = Math.max(sc.getLastColumn(), COM_USD);
  var vals = sc.getRange(2, 1, n, ancho).getValues();
  var libres = 0;
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][COM_ESTADO - 1] || '').trim().toUpperCase() !== 'PENDIENTE COBRO') continue;
    if (!pagadas[String(vals[i][11] || '').trim()]) continue;        // L = ID_VENTA
    sc.getRange(i + 2, COM_ESTADO).setValue('PENDIENTE');
    libres++;
  }
  return libres;
}

// Devuelve [{cliente, rif, saldoUSD, cargosUSD, abonosUSD, notas:[{idVenta, nota, fecha, montoUSD, abonadoUSD, pendienteUSD, estado}], movs:[...]}]
function estadoCxc_(ss, soloCliente) {
  var sh = ss.getSheetByName(SH_CXC);
  if (!sh || sh.getLastRow() < 2) return [];
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 20).getValues();
  completarProductos_(ss, sh, rows);
  var cuentasBcv = clientesBcv_(ss), bcvVentas = null;
  // v27 — LA CUENTA ES DE LA CEDULA, NO DEL NOMBRE. Se agrupaba por nombre escrito: cuando "Taller Diesel
  // Luis" paso a llamarse "TALLER DIESEL", su cuenta se partio en dos y cada mitad mostraba solo parte de
  // la deuda (la venta a credito comparaba el limite contra la mitad). Ahora manda la cedula/RIF; el
  // nombre solo se usa cuando no hay una cedula de verdad (vacia o de relleno como V-00000000).
  var claveCli = function(nombre, rif) {
    var dig = soloDigitos_(rif);
    return (dig.length >= 5 && !/^0+$/.test(dig)) ? 'R' + dig : 'N' + String(nombre).trim().toLowerCase();
  };
  // Si el mismo nombre aparece con UNA sola cedula real, sus filas sin cedula van a esa cuenta: una
  // deuda vieja sin RIF y una nueva con RIF del mismo cliente son la misma cuenta, no dos.
  var cedulaDeNombre = {};
  rows.forEach(function(r) {
    var k = claveCli(r[2], r[3]); if (k.charAt(0) !== 'R') return;
    var nm = String(r[2]).trim().toLowerCase();
    if (cedulaDeNombre[nm] === undefined) cedulaDeNombre[nm] = k;
    else if (cedulaDeNombre[nm] !== k) cedulaDeNombre[nm] = null;     // dos cedulas: ambiguo, no se une
  });
  var claveBase = claveCli;
  claveCli = function(nombre, rif) {
    var k = claveBase(nombre, rif);
    if (k.charAt(0) === 'N') { var u = cedulaDeNombre[String(nombre).trim().toLowerCase()]; if (u) return u; }
    return k;
  };
  var claveBuscada = {};
  if (soloCliente) {
    var buscado = String(soloCliente).trim().toLowerCase();
    rows.forEach(function(r) {
      if (String(r[2]).trim().toLowerCase() === buscado) claveBuscada[claveCli(r[2], r[3])] = true;
    });
  }
  var porCliente = {};
  rows.forEach(function(r) {
    var cli = String(r[2]).trim(); if (!cli) return;
    var clave = claveCli(cli, r[3]);
    if (soloCliente && !claveBuscada[clave]) return;
    var c = porCliente[clave] || (porCliente[clave] = {cliente:cli, rif:String(r[3]||''), cargosUSD:0, abonosUSD:0, notas:[], movs:[], nombres:{}});
    c.cliente = cli;                       // queda el nombre mas reciente
    c.nombres[cli] = true;
    var monto = Number(r[7]) || 0;
    var mov = {fecha:fmtFecha_(r[0]), hora:String(r[1]||''), tipo:String(r[4]), idVenta:String(r[5]||''), nota:r[6]||'', montoUSD:monto,
               moneda:String(r[8]||''), montoPagado:Number(r[9])||0, tasa:Number(r[10])||0, metodo:String(r[11]||''), banco:String(r[12]||''),
               productos:String(r[16]||''), aplicaA:String(r[17]||'').trim(),
               usdBcv:Number(r[18]) || 0, bcv:Number(r[19]) || 0, fechaIso:iso_(r[0])};
    // v28.14 — una devolucion con saldo a favor (DEV-n) va contra la nota devuelta.
    if (mov.tipo === 'ABONO' && !mov.aplicaA && /^DEV-/.test(mov.idVenta) && mov.nota) mov.notaDev = String(mov.nota);
    c.movs.push(mov);
    if (mov.tipo === 'CARGO') { c.cargosUSD += monto; c.notas.push({idVenta:mov.idVenta, nota:mov.nota, fecha:mov.fecha, montoUSD:monto, abonadoUSD:0, productos:mov.productos, mov:mov}); }
    else if (mov.tipo === 'ABONO') c.abonosUSD += monto;
  });
  var out = [];
  Object.keys(porCliente).forEach(function(k) {
    var c = porCliente[k];
    var cb = cuentasBcv[soloDigitos_(c.rif)];
    if (cb) {
      if (!bcvVentas) bcvVentas = bcvDeVentas_(ss);
      cuentaBcvEstado_(c, cb, bcvVentas);
      c.notas.forEach(function(n) { delete n.mov; });
      c.tambienComo = Object.keys(c.nombres).filter(function(n) { return n !== c.cliente; }); delete c.nombres;
      out.push(c);
      return;
    }
    c.notas.forEach(function(n) { delete n.mov; });
    // v28.14 — Primero los abonos DIRIGIDOS van a su nota (lo que sobre pasa al monto general). Despues el resto
    // se aplica a las notas mas viejas primero (orden de registro), como siempre.
    var resto = 0;
    c.notas.forEach(function(n) { n.abonadoUSD = 0; });
    c.movs.forEach(function(m) {
      if (m.tipo !== 'ABONO') return;
      var dest = null;
      if (m.aplicaA) dest = c.notas.filter(function(n) { return String(n.idVenta).trim() === m.aplicaA; })[0];
      else if (m.notaDev) dest = c.notas.filter(function(n) { return String(n.nota) === m.notaDev; })[0];
      if (!dest) { resto += m.montoUSD; return; }
      var cabe = Math.max(0, dest.montoUSD - dest.abonadoUSD), ap = Math.min(cabe, m.montoUSD);
      dest.abonadoUSD += ap; resto += m.montoUSD - ap;
      m.notaAplicada = dest.nota;
    });
    c.notas.forEach(function(n) {
      var ap = Math.min(Math.max(0, n.montoUSD - n.abonadoUSD), resto); resto -= ap;
      n.abonadoUSD = round2_(n.abonadoUSD + ap);
      n.pendienteUSD = round2_(n.montoUSD - n.abonadoUSD);
      n.estado = n.pendienteUSD <= 0.009 ? 'PAGADA' : (n.abonadoUSD > 0.009 ? 'PARCIAL' : 'PENDIENTE');
    });
    c.cargosUSD = round2_(c.cargosUSD); c.abonosUSD = round2_(c.abonosUSD);
    c.saldoUSD = round2_(c.cargosUSD - c.abonosUSD);
    var otros = Object.keys(c.nombres).filter(function(n) { return n !== c.cliente; });
    c.tambienComo = otros;                 // otros nombres con que aparece la misma cedula
    delete c.nombres;
    out.push(c);
  });
  out.sort(function(a, b) { return b.saldoUSD - a.saldoUSD; });
  return out;
}

function round2_(n) { return Math.round(n * 100) / 100; }
function fmtFecha_(v) {
  if (esFecha_(v)) { var i = iso_(v).split('-'); return i.length === 3 ? i[2] + '/' + i[1] + '/' + i[0] : ''; }
  var m = /^\s*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/.exec(String(v || ''));
  if (m) { var y = Number(m[3]); if (y < 100) y += 2000; return pad2_(m[1]) + '/' + pad2_(m[2]) + '/' + y; }
  return String(v || '');
}
function pad2_(n) { return (Number(n) < 10 ? '0' : '') + Number(n); }

// ============================================================
// FECHAS (v9.1) — la app manda 'd/m/aaaa' (es-VE). Se convierte a Date para no depender del locale de la hoja.
// ============================================================
function fechaVE_(v) {
  if (esFecha_(v)) return v;
  var m = /^\s*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\s*$/.exec(String(v || ''));
  if (!m) return v;                                   // no parece fecha: se guarda tal cual
  var y = Number(m[3]); if (y < 100) y += 2000;
  return new Date(y, Number(m[2]) - 1, Number(m[1]), 12, 0, 0);   // mediodia evita saltos de zona horaria
}
function formatoFecha_(sheet, fila, col) {
  try { sheet.getRange(fila, col).setNumberFormat('dd/MM/yyyy'); } catch (err) {}
}
// v25.1: para la hora. Sin esto, la hoja convierte "08:05" en un valor de hora (fecha de 1899).
function formatoTexto_(sheet, fila, col) {
  try { sheet.getRange(fila, col).setNumberFormat('@'); } catch (err) {}
}

// ============================================================
// COMPRAS (v11) — recepcion de mercancia. El costo lo completan los socios despues (estado PENDIENTE COSTO).
// ============================================================
function hojaProveedores_(ss) {
  var sh = ss.getSheetByName('PROVEEDORES');
  if (!sh) {
    sh = ss.insertSheet('PROVEEDORES');
    sh.appendRow(['NOMBRE','RIF','TELEFONO','CONTACTO','NOTAS','CREADO']);
    sh.setFrozenRows(1);
  }
  return sh;
}

// Busca una recepcion ya registrada por su ID. Devuelve la fila o 0.
function compraPorId_(ss, idCompra) {
  if (!idCompra) return 0;
  var sh = ss.getSheetByName('COMPRAS');
  if (!sh || sh.getLastRow() < 2) return 0;
  var n = sh.getLastRow() - 1;
  var ids = sh.getRange(2, 1, n, 1).getValues();
  for (var i = n - 1; i >= 0; i--) {          // desde el final: lo recien guardado esta abajo
    if (String(ids[i][0]) === String(idCompra)) return i + 2;
  }
  return 0;
}

function guardarCompra_(ss, d) {
  var lineas = d.lineas || [];
  if (!lineas.length) throw new Error('Compra sin lineas');
  if (!d.proveedor) throw new Error('Compra sin proveedor');

  // Si el telefono reenvia la misma recepcion (se perdio la respuesta), no se duplica nada:
  // ni la recepcion, ni sus lineas, ni los productos nuevos en LISTA DE PRODUCTOS.
  var yaEsta = compraPorId_(ss, d.idCompra);
  if (yaEsta) {
    return {nuevos:0, repetida:true, fila:yaEsta,
            unidades:Number(ss.getSheetByName('COMPRAS').getRange(yaEsta, 8).getValue()) || 0};
  }

  var fecha = fechaVE_(d.fecha);

  var shC = ss.getSheetByName('COMPRAS');
  if (!shC) {
    shC = ss.insertSheet('COMPRAS');
    shC.appendRow(['ID_COMPRA','FECHA','HORA','PROVEEDOR','FACTURA','RECIBIDO_POR','LINEAS','UNIDADES','ESTADO','COSTO_TOTAL_USD','FOTO_FACTURA','NOTAS','COSTEADA_POR','FECHA_COSTEO']);
    shC.setFrozenRows(1);
  }
  var shD = ss.getSheetByName('COMPRAS_DETALLE');
  if (!shD) {
    shD = ss.insertSheet('COMPRAS_DETALLE');
    shD.appendRow(['ID_COMPRA','FECHA','PROVEEDOR','CODIGO','PRODUCTO','CANTIDAD','COSTO_UNIT_USD','COSTO_TOTAL_USD','PRODUCTO_NUEVO','ESTADO']);
    shD.setFrozenRows(1);
  }

  // Productos nuevos: se crean en LISTA DE PRODUCTOS sin costo ni precio
  var nuevos = 0;
  var shL = ss.getSheetByName('LISTA DE PRODUCTOS');
  // v27.1: si un intento anterior fallo DESPUES de crear el producto, el reintento no lo crea otra vez.
  // v27.3: y un producto NUEVO nunca se crea sin codigo propio. El 26/10 entraron 17 productos de BENF con
  // el codigo "-": para el sistema eran uno solo (contar cualquiera guardaba el conteo en el primero, el stock
  // sumaba las compras de los 17 y el costeo caia siempre en la misma linea). Ahora, si el codigo viene vacio,
  // es un guion o ya lo usa OTRO producto, el servidor le pone uno unico (N-AAMMDD-01...) y lo dice.
  var codsExist = {}, nombreAsignado = {};
  function nomNorm(t) { return String(t || '').trim().toUpperCase().replace(/\s+/g, ' '); }
  if (shL.getLastRow() >= 3) shL.getRange(3, 1, shL.getLastRow() - 2, 3).getValues().forEach(function(r) {
    var k = String(r[0] || '').trim().toUpperCase(); if (k && !codsExist[k]) codsExist[k] = nomNorm(r[2]);
    if (/^N-\d{6}-\d+$/.test(k)) nombreAsignado[nomNorm(r[2])] = k;
  });
  var asignados = [], hoyCod = Utilities.formatDate(new Date(), TZ_VE, 'yyMMdd'), seqCod = 0;
  function codigoNuevo() {
    var c;
    do { seqCod++; c = 'N-' + hoyCod + '-' + ('0' + seqCod).slice(-2); } while (codsExist[c]);
    return c;
  }
  lineas.forEach(function(l) {
    if (!l.nuevo) return;
    var kNuevo = String(l.codigo || '').trim().toUpperCase();
    var invalido = !kNuevo || kNuevo.length < 2 || /^[\s\-_.\/]*$/.test(kNuevo);
    if (!invalido && codsExist[kNuevo] !== undefined) {
      if (codsExist[kNuevo] === nomNorm(l.producto)) return;       // ya existe ese mismo producto (reintento)
      invalido = true;                                             // el codigo es de OTRO producto
    }
    if (invalido && nombreAsignado[nomNorm(l.producto)]) {             // reintento: ya se le asigno codigo
      l.codigo = nombreAsignado[nomNorm(l.producto)]; return;
    }
    if (invalido) {
      var c = codigoNuevo();
      asignados.push({producto:l.producto || '', antes:String(l.codigo || ''), codigo:c});
      l.codigo = c; kNuevo = c; nombreAsignado[nomNorm(l.producto)] = c;
    }
    codsExist[kNuevo] = nomNorm(l.producto);
    var last = shL.getLastRow();
    shL.appendRow([l.codigo||'', l.marca||'', l.producto||'', l.categoria||'', '', '', '', '', '', '', 'NUEVO - SIN PRECIO', '', '', '']);
    var nr = shL.getLastRow();
    // v28.4: Costo Final con la formula de SU fila. Copiarla de la fila anterior arrastraba cualquier error.
    try { shL.getRange(nr, 8).setFormula('=F' + nr + '*(1-G' + nr + ')'); } catch (err) {}
    nuevos++;
  });

  var unidades = 0;
  var rows = lineas.map(function(l) {
    var cant = Number(l.cantidad) || 0; unidades += cant;
    // v28.36 — si la linea vino de la nota del proveedor (PDF/Excel), su costo unitario queda como sugerencia del costeo
    var cN = Number(l.costoNota) > 0 ? Math.round(Number(l.costoNota) * 10000) / 10000 : '';
    return [d.idCompra||'', fecha, d.proveedor, l.codigo||'', l.producto||'', cant, cN, cN === '' ? '' : round2_(cN * cant), l.nuevo ? 'SI' : '', 'PENDIENTE COSTO'];
  });
  var r0 = shD.getLastRow() + 1;
  asegurarFilas_(shD, r0 + rows.length - 1);     // v28.4
  shD.getRange(r0, 1, rows.length, rows[0].length).setValues(rows);
  shD.getRange(r0, 2, rows.length, 1).setNumberFormat('dd/MM/yyyy');

  shC.appendRow([d.idCompra||'', fecha, d.hora||'', d.proveedor, d.factura||'', d.recibidoPor||'', lineas.length, unidades,
                 'PENDIENTE COSTO', '', fotosOk_(d.fotoUrl), d.notas||'', '', '']);
  formatoFecha_(shC, shC.getLastRow(), 2);
  var iniciados = [];
  try { iniciados = stockPorRecepcion_(ss, d, lineas); } catch (eS) { Logger.log('stockPorRecepcion_: ' + eS); }
  try { aprenderProv_(ss, d.proveedor, lineas, d.recibidoPor); } catch (eA) { Logger.log('aprenderProv_: ' + eA); }   // v28.36
  return {nuevos:nuevos, asignados:asignados, stockIniciado:iniciados.length};
}


// v28.36 — CODIGOS DEL PROVEEDOR. Al importar la nota de un proveedor (PDF/Excel) cada linea trae su codigo o su
// descripcion tal como la escribe el proveedor. La primera vez se elige a que producto nuestro corresponde; desde ahi
// el sistema lo recuerda (hoja PROV_CODIGOS) y la proxima nota se reconoce sola.
var PC_COLS = ['PROVEEDOR', 'CLAVE', 'DESCRIPCION_PROV', 'CODIGO', 'FECHA', 'REGISTRADO_POR'];
function claveProvNorm_(t) {
  return String(t || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]+/g, ' ').trim();
}
function provMapa_(ss, proveedor) {
  var sh = hojaAp_(ss, 'PROV_CODIGOS', PC_COLS), mapa = {}, P = claveProvNorm_(proveedor);
  if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function(r) {
    if (P && claveProvNorm_(r[0]) !== P) return;
    var k = String(r[1] || '').trim(), c = String(r[3] || '').trim();
    if (k && c) mapa[k] = c;                         // la ultima asignacion gana
  });
  return {ok:true, proveedor:proveedor, mapa:mapa};
}
function aprenderProv_(ss, proveedor, lineas, quien) {
  var nuevas = (lineas || []).filter(function(l) { return l.claveProv && l.codigo; });
  if (!nuevas.length) return 0;
  var actual = provMapa_(ss, proveedor).mapa, filas = [], hoy = new Date();
  nuevas.forEach(function(l) {
    var k = String(l.claveProv).trim();
    if (actual[k] === String(l.codigo).trim()) return;
    actual[k] = String(l.codigo).trim();
    filas.push([proveedor, k, String(l.descProv || '').slice(0, 200), String(l.codigo).trim(), hoy, quien || '']);
  });
  if (!filas.length) return 0;
  var sh = hojaAp_(ss, 'PROV_CODIGOS', PC_COLS), r0 = sh.getLastRow() + 1;
  asegurarFilas_(sh, r0 + filas.length - 1);
  sh.getRange(r0, 1, filas.length, PC_COLS.length).setValues(filas);
  sh.getRange(r0, 5, filas.length, 1).setNumberFormat('dd/MM/yyyy');
  return filas.length;
}

// v28.33 — LA RECEPCION ARRANCA EL STOCK. Un producto que nunca se ha contado y llega en una compra no va a la cola
// de "conteo inicial": la recepcion ya confirmo cuanto llego. Se le pone conteo 0 un minuto ANTES de la recepcion
// y la compra suma lo recibido (stock = recibido - lo que se venda despues). Queda en CONTEOS como tipo RECEPCION.
// Solo aplica a productos SIN conteo: si ya tenia conteo, la compra simplemente suma, como siempre.
function stockPorRecepcion_(ss, d, lineas) {
  if (modoInventario_(ss).modo === 'NORMAL') return [];        // v28.34: en modo normal todo nace en 0 solo
  var shL = ss.getSheetByName('LISTA DE PRODUCTOS');
  if (!shL || shL.getLastRow() < 3) return [];
  var inst = instante_(fechaVE_(d.fecha), d.hora || '');
  if (!inst || /23:59$/.test(inst) && !d.hora) inst = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd HH:mm');
  var corte = new Date(Utilities.parseDate(inst, TZ_VE, 'yyyy-MM-dd HH:mm').getTime() - 60000);
  var vals = shL.getRange(3, 1, shL.getLastRow() - 2, COL_STK_FECHA).getValues();
  var fila = {};
  vals.forEach(function(r, i) {
    var k = String(r[0] || '').trim().toUpperCase();
    if (k && !fila[k]) fila[k] = {n:i + 3, prod:String(r[2] || ''), sin:(r[COL_STK - 1] === '' || r[COL_STK - 1] === null) || !r[COL_STK_FECHA - 1]};
  });
  var ct = hojaAp_(ss, 'CONTEOS', ['FECHA','HORA','CODIGO','PRODUCTO','CONTADO','ESPERADO','DIFERENCIA','TIPO',
    'CONTADO_POR','ESTADO','CAUSA','PENALIDAD_USD','REVISADO_POR','FECHA_REVISION','NOTAS']);
  var hecho = {}, out = [];
  lineas.forEach(function(l) {
    var k = String(l.codigo || '').trim().toUpperCase(), f = fila[k];
    if (!k || hecho[k] || !f || !f.sin || !(Number(l.cantidad) > 0)) return;
    hecho[k] = true;
    shL.getRange(f.n, COL_STK).setValue(0);
    shL.getRange(f.n, COL_STK_FECHA).setValue(corte).setNumberFormat('dd/MM/yyyy HH:mm');
    ct.appendRow([corte, Utilities.formatDate(corte, TZ_VE, 'HH:mm'), String(l.codigo).trim(), f.prod || l.producto || '', 0, '', '', 'RECEPCION',
                  d.recibidoPor || '', 'INICIAL', '', '', '', '',
                  'Stock inicia con la compra ' + (d.idCompra || '') + ' (' + (d.proveedor || '') + (d.factura ? ' fact ' + d.factura : '') + '): recibidas ' + l.cantidad]);
    formatoFecha_(ct, ct.getLastRow(), 1);
    out.push(k);
  });
  return out;
}

// ============================================================
// CUENTA CORRIENTE DE SOCIOS (v11.2)
// ============================================================
// SOCIOS_MOV: A FECHA, B SOCIO, C TIPO, D MONTO_USD, E MONEDA, F MONTO_PAGADO, G TASA, H ORIGEN (ID_GASTO / ID_COMPRA / manual),
//   I DESCRIPCION, J REGISTRADO_POR
// Signo para la tienda: PRESTAMO y APORTE_CAPITAL entran dinero (la tienda debe / el socio invirtio);
//   REEMBOLSO y RETIRO salen dinero (la tienda paga al socio).
// Saldo "por pagar al socio" = PRESTAMO - REEMBOLSO. Capital aportado = APORTE_CAPITAL - RETIRO (no es deuda).
function movSocio_(ss, m) {
  var sh = ss.getSheetByName('SOCIOS_MOV');
  if (!sh) {
    sh = ss.insertSheet('SOCIOS_MOV');
    sh.appendRow(['FECHA','SOCIO','TIPO','MONTO_USD','MONEDA','MONTO_PAGADO','TASA','ORIGEN','DESCRIPCION','REGISTRADO_POR']);
    sh.setFrozenRows(1);
  }
  sh.appendRow([fechaVE_(m.fecha), m.socio, m.tipo, m.montoUSD, m.moneda, m.montoPagado, m.tasa, m.origen, m.descripcion, m.registradoPor]);
  formatoFecha_(sh, sh.getLastRow(), 1);
}

function saldosSocios_(ss) {
  var sh = ss.getSheetByName('SOCIOS_MOV');
  var out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function(r) {
    var s = String(r[1]).trim(); if (!s) return;
    var o = out[s] || (out[s] = {prestamos:0, reembolsos:0, aportes:0, retiros:0});
    var v = Number(r[3]) || 0, t = String(r[2]);
    if (t === 'PRESTAMO') o.prestamos += v; else if (t === 'REEMBOLSO') o.reembolsos += v;
    else if (t === 'APORTE_CAPITAL') o.aportes += v; else if (t === 'RETIRO') o.retiros += v;
  });
  Object.keys(out).forEach(function(k) {
    var o = out[k];
    o.porPagarUSD = round2_(o.prestamos - o.reembolsos);
    o.capitalUSD = round2_(o.aportes - o.retiros);
  });
  return out;
}

// v11.4 — Rellena PRODUCTOS (col Q) de cargos viejos, buscandolos en VENTAS por ID_VENTA.
function completarProductos_(ss, sh, rows) {
  var faltan = [];
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][4]) === 'CARGO' && !String(rows[i][16] || '').trim() && String(rows[i][5] || '').trim()) faltan.push(i);
  }
  if (!faltan.length) return;

  // Encabezado, por si la hoja es anterior a v11.3
  if (!String(sh.getRange(1, 17).getValue() || '').trim()) sh.getRange(1, 17).setValue('PRODUCTOS');

  // Mapa ID_VENTA -> PRODUCTOS desde VENTAS (col E productos, col X id)
  var shV = ss.getSheetByName(SH_VENTAS);
  if (!shV || shV.getLastRow() < 2) return;
  var n = shV.getLastRow() - 1;
  var ids = shV.getRange(2, COL_ID, n, 1).getValues();
  var prods = shV.getRange(2, 5, n, 1).getValues();
  var mapa = {};
  for (var k = 0; k < n; k++) {
    var id = String(ids[k][0] || '').trim();
    if (id) mapa[id] = String(prods[k][0] || '');
  }

  for (var j = 0; j < faltan.length; j++) {
    var f = faltan[j];
    var p = mapa[String(rows[f][5]).trim()];
    if (p) {
      sh.getRange(f + 2, 17).setValue(p);
      rows[f][16] = p;                       // para que la respuesta de esta misma llamada ya lo traiga
    }
  }
}

// ============================================================
// DATOS PARA GERENCIA (v12) — solo lectura
// ============================================================
var TZ_VE = 'America/Caracas';
function esFecha_(v) { return v && typeof v === 'object' && typeof v.getTime === 'function' && !isNaN(v.getTime()); }

function iso_(v) {
  // Ojo: las fechas que devuelve la hoja no siempre pasan `instanceof Date`, por eso se detectan asi.
  if (esFecha_(v)) return Utilities.formatDate(v, TZ_VE, 'yyyy-MM-dd');
  var t = String(v == null ? '' : v).trim();
  if (!t) return '';
  // 2026-06-29 (asi quedo el historico importado)
  var iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (iso) return iso[1] + '-' + ('0' + Number(iso[2])).slice(-2) + '-' + ('0' + Number(iso[3])).slice(-2);
  // 29/6/2026 o 29-6-2026 (dia/mes/ano, como escribe la app)
  var m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/.exec(t);
  if (m) { var y = Number(m[3]); if (y < 100) y += 2000; return y + '-' + ('0' + Number(m[2])).slice(-2) + '-' + ('0' + Number(m[1])).slice(-2); }
  // Ultimo recurso: texto tipo "Sat Sep 12 2026 12:00:00 GMT-0400"
  var d = new Date(t);
  if (!isNaN(d.getTime())) return Utilities.formatDate(d, TZ_VE, 'yyyy-MM-dd');
  return '';
}

// Lineas de VENTAS_DETALLE, cabeceras de VENTAS y GASTOS del periodo.
// Formato compacto (arrays) para que el telefono descargue lo menos posible.
function datosVentas_(ss, desde, hasta) {
  var d1 = desde || '0000-00-00', d2 = hasta || '9999-99-99';
  var out = {ok:true, desde:d1, hasta:d2, lineas:[], ventas:[], gastos:[], conteos:[], demanda:[], fotos:[],
             deducciones:{ivaUSD:0, casheaUSD:0, brutoUSD:0}};

  // v28.23 — lo que NO es ingreso de la tienda: el IVA de una venta facturada (AG) es del SENIAT y la comision
  // de Cashea (AN) se la queda Cashea. Por venta se saca un factor neto = (total - IVA - comision) / total y con
  // el se ajustan sus lineas. Asi "Vendido", la utilidad y el margen por producto son lo que de verdad le queda.
  var factorVenta = {};
  var v = ss.getSheetByName(SH_VENTAS);
  if (v && v.getLastRow() >= 2) {
    var anchoV = Math.max(v.getLastColumn(), 40);
    v.getRange(2, 1, v.getLastRow() - 1, anchoV).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2) return;
      var tot = usdCelda_(r[5]), iva = Number(r[32]) || 0, com = Number(r[39]) || 0;
      if (tot > 0 && (iva > 0 || com > 0)) {
        factorVenta[String(r[23] || '')] = Math.max(0, (tot - iva - com) / tot);
        out.deducciones.ivaUSD += iva; out.deducciones.casheaUSD += com;
      }
      // 0 fecha, 1 vendedor, 2 canal, 3 totalUSD, 4 totalBS, 5 comisionBS, 6 netoBS, 7 aliado, 8 aliadoComisionBS,
      // 9 idVenta, 10 nota, 11 cliente, 12 creditoUSD, 13 metodos [[metodo, banco, monto, moneda] x3],
      // 14 ivaUSD, 15 comisionCasheaUSD (v28.23)
      out.ventas.push([f, String(r[2]||''), String(r[3]||''), tot, Number(r[6])||0, Number(r[16])||0, Number(r[17])||0,
                       String(r[18]||''), Number(r[21])||0, String(r[23]||''), r[24]||'', String(r[25]||''), Number(r[30])||0,
                       [[String(r[7]||''), String(r[8]||''), Number(r[9])||0, String(r[27]||'')],
                        [String(r[10]||''), String(r[11]||''), Number(r[12])||0, String(r[28]||'')],
                        [String(r[13]||''), String(r[14]||''), Number(r[15])||0, String(r[29]||'')]],
                       iva, com]);
    });
  }

  var det = ss.getSheetByName(SH_DETALLE);
  if (det && det.getLastRow() >= 2) {
    det.getRange(2, 1, det.getLastRow() - 1, 16).getValues().forEach(function(r) {
      var f = iso_(r[1]); if (!f || f < d1 || f > d2) return;
      // 0 idVenta, 1 fecha, 2 vendedor, 3 canal, 4 codigo, 5 producto, 6 cant, 7 precio, 8 costo,
      // 9 subtotal, 10 costoTotal, 11 utilidad, 12 nota, 13 subtotal bruto (v28.23: antes de IVA y comision Cashea)
      var k = factorVenta[String(r[0] || '')], sub = Number(r[10]) || 0, cTot = Number(r[11]) || 0;
      var precio = Number(r[8]) || 0, util = Number(r[12]) || 0, bruto = sub;
      if (k !== undefined) {
        out.deducciones.brutoUSD += sub;
        sub = round2_(sub * k); precio = Math.round(precio * k * 10000) / 10000; util = round2_(sub - cTot);
      }
      out.lineas.push([String(r[0]||''), f, String(r[3]||''), String(r[4]||''), String(r[5]||''), String(r[6]||''),
                       Number(r[7])||0, precio, Number(r[9])||0, sub, cTot, util, r[15]||'', bruto]);
    });
  }
  // v28.25 — credito fiscal: IVA de las compras con factura fiscal costeadas en el periodo
  out.deducciones.ivaComprasUSD = 0; out.deducciones.comprasFactura = 0; out.deducciones.comprasNota = 0; out.deducciones.comprasSinDoc = 0;
  var shCo = ss.getSheetByName('COMPRAS');
  if (shCo && shCo.getLastRow() >= 2) {
    shCo.getRange(2, 1, shCo.getLastRow() - 1, Math.min(22, shCo.getMaxColumns())).getValues().forEach(function(r) {
      var f = iso_(r[1]); if (!f || f < d1 || f > d2 || String(r[8] || '').toUpperCase() !== 'COSTEADA') return;
      var doc = String(r[20] || '').toUpperCase(), tot = Number(r[9]) || 0;
      if (doc === 'FACTURA') { out.deducciones.comprasFactura += tot; out.deducciones.ivaComprasUSD += Number(r[21]) || 0; }
      else if (doc === 'NOTA') out.deducciones.comprasNota += tot;
      else out.deducciones.comprasSinDoc += tot;
    });
  }
  ['ivaComprasUSD', 'comprasFactura', 'comprasNota', 'comprasSinDoc'].forEach(function(k) { out.deducciones[k] = round2_(out.deducciones[k]); });
  out.deducciones.ivaUSD = round2_(out.deducciones.ivaUSD);
  out.deducciones.casheaUSD = round2_(out.deducciones.casheaUSD);

  var gh = ss.getSheetByName('GASTOS');
  if (gh && gh.getLastRow() >= 2) {
    gh.getRange(2, 1, gh.getLastRow() - 1, 16).getValues().forEach(function(r) {
      var f = iso_(r[1]); if (!f || f < d1 || f > d2) return;
      // 0 fecha, 1 categoria, 2 descripcion, 3 montoUSD, 4 montoBS, 5 pagadoPor
      out.gastos.push([f, String(r[3]||''), String(r[4]||''), Number(r[8])||0, Number(r[9])||0, String(r[12]||'')]);
    });
  }

  // v24: lo que hace falta para medir a cada persona, sin pedir otra vez lo mismo.
  var ct = ss.getSheetByName('CONTEOS');
  if (ct && ct.getLastRow() >= 2) {
    ct.getRange(2, 1, ct.getLastRow() - 1, 15).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2) return;
      // 0 fecha, 1 codigo, 2 contadoPor, 3 diferencia, 4 tipo
      out.conteos.push([f, String(r[2]||''), String(r[8]||''),
                        (r[6] === '' || r[6] === null) ? null : Number(r[6]) || 0, String(r[7]||'')]);
    });
  }

  var dm = ss.getSheetByName('DEMANDA_NO_ATENDIDA');
  if (dm && dm.getLastRow() >= 2) {
    dm.getRange(2, 1, dm.getLastRow() - 1, 17).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2) return;
      // 0 fecha, 1 vendedor, 2 producto, 3 cliente
      out.demanda.push([f, String(r[2]||''), String(r[3]||''), String(r[6]||'')]);
    });
  }

  var fl = ss.getSheetByName('FOTOS_LOG');
  if (fl && fl.getLastRow() >= 2) {
    fl.getRange(2, 1, fl.getLastRow() - 1, 8).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2) return;
      // 0 fecha, 1 quien, 2 nuevas, 3 reemplazadas
      out.fotos.push([f, String(r[7]||''), Number(r[4])||0, Number(r[5])||0]);
    });
  }
  return out;
}

// ============================================================
// CONFIGURACION COMPARTIDA (v13) — la tasa vive en un solo lugar
// ============================================================
function leerConfig_(ss) {
  var cfg = ss.getSheetByName('CONFIG');
  var tasa = 0, fecha = '', quien = '', bcv = 0, bcvFecha = '', factura = 0, control = 0, controlHasta = 0;
  if (cfg) {
    tasa = Number(cfg.getRange('B4').getValue()) || 0;
    var f = cfg.getRange('B5').getValue();
    if (esFecha_(f)) fecha = Utilities.formatDate(f, TZ_VE, 'yyyy-MM-dd HH:mm');
    else fecha = String(f || '');
    quien = String(cfg.getRange('B6').getValue() || '');
    bcv = Number(cfg.getRange('B10').getValue()) || 0;
    var fb = cfg.getRange('B11').getValue();
    bcvFecha = esFecha_(fb) ? Utilities.formatDate(fb, TZ_VE, 'yyyy-MM-dd') : String(fb || '');
    factura = Number(cfg.getRange('B12').getValue()) || 0;
    control = Number(cfg.getRange('B13').getValue()) || 0;
    controlHasta = Number(cfg.getRange('B14').getValue()) || 0;
  }
  // (v28.4: ya no hay respaldo en LISTA DE PRODUCTOS!E1: esa celda es un encabezado.)
  // v28.11 — region predeterminada para la direccion de los clientes (CONFIG B16 / B17)
  var estadoDef = cfg ? String(cfg.getRange('B16').getValue() || '').trim() : '';
  var ciudadDef = cfg ? String(cfg.getRange('B17').getValue() || '').trim() : '';
  // v28.20 — precio Cashea (CONFIG B18:B20). Celda vacia = valor por defecto.
  var cas = cfg ? cfg.getRange('B18:B20').getValues() : [[''], [''], ['']];
  var casN = function(v, def) { return (v === '' || v === null || isNaN(Number(v))) ? def : Number(v); };
  return {ok:true, tasa:tasa, fecha:fecha, quien:quien, bcv:bcv, bcvFecha:bcvFecha,
          casheaRecargo:casN(cas[0][0], 30), casheaComTotal:casN(cas[1][0], 4), casheaComFin:casN(cas[2][0], 4),
          redondeoTope:casN(cfg ? cfg.getRange('B21').getValue() : '', 2),
          estadoDefecto:estadoDef || 'Lara', ciudadDefecto:estadoDef ? ciudadDef : 'Barquisimeto',
          factura:factura, control:control, controlHasta:controlHasta,
          inventarioModo:modoInventario_(ss).modo, inventarioCierre:modoInventario_(ss).cierre,   // v28.34
          controlRestantes:(controlHasta && control) ? (controlHasta - control) : 0};
}

// ============================================================
// APARTADOS Y CONTRA PEDIDO (v14)
// ============================================================
// APARTADOS:     A NUM, B FECHA, C TIPO, D CLIENTE, E RIF, F TEL, G PRODUCTOS, H TOTAL_USD, I ABONADO_USD,
//                J SALDO_USD, K ESTADO, L VENCE, M VENDEDOR, N NOTAS, O ID_VENTA, P FECHA_CIERRE, Q TASA_INICIAL
// APARTADOS_DET: A NUM, B CODIGO, C PRODUCTO, D CANTIDAD, E PRECIO_USD, F COSTO_USD, G SUBTOTAL_USD
// APARTADOS_MOV: A NUM, B FECHA, C HORA, D TIPO, E MONTO_USD, F MONEDA, G MONTO_PAGADO, H TASA, I METODO,
//                J BANCO, K COMISION_BS, L REGISTRADO_POR, M NOTAS
// Estados: ABIERTO -> LISTO (llego la mercancia) -> ENTREGADO | DEVUELTO | CREDITO_A_FAVOR | VENCIDO
// v28.4 — UNA HOJA NO SE PUEDE QUEDAR SIN FILAS. appendRow agrega filas solo, pero escribir un bloque con
// getRange().setValues() mas alla de la ultima fila de la hoja falla ("fuera de las dimensiones de la hoja").
// VENTAS_DETALLE tenia 971 filas y 898 usadas: en unos dias una venta se habria guardado sin su detalle.
// Antes de escribir un bloque, si no cabe, se agregan las filas que falten mas 1.000 de margen.
function asegurarFilas_(sh, ultimaFilaNecesaria) {
  var max = sh.getMaxRows();
  if (ultimaFilaNecesaria > max) sh.insertRowsAfter(max, ultimaFilaNecesaria - max + 1000);
}
function hojaAp_(ss, nombre, encabezados) {
  var sh = ss.getSheetByName(nombre);
  if (!sh) { sh = ss.insertSheet(nombre); sh.appendRow(encabezados); sh.setFrozenRows(1); }
  return sh;
}
function shApartados_(ss) {
  return hojaAp_(ss, 'APARTADOS', ['NUM','FECHA','TIPO','CLIENTE','RIF','TELEFONO','PRODUCTOS','TOTAL_USD','ABONADO_USD',
    'SALDO_USD','ESTADO','VENCE','VENDEDOR','NOTAS','ID_VENTA','FECHA_CIERRE','TASA_INICIAL']);
}
function shApartadosDet_(ss) {
  return hojaAp_(ss, 'APARTADOS_DET', ['NUM','CODIGO','PRODUCTO','CANTIDAD','PRECIO_USD','COSTO_USD','SUBTOTAL_USD']);
}
function shApartadosMov_(ss) {
  return hojaAp_(ss, 'APARTADOS_MOV', ['NUM','FECHA','HORA','TIPO','MONTO_USD','MONEDA','MONTO_PAGADO','TASA',
    'METODO','BANCO','COMISION_BS','REGISTRADO_POR','NOTAS']);
}

function crearApartado_(ss, d) {
  var lineas = d.lineas || [];
  if (!lineas.length) throw new Error('Apartado sin productos');
  if (!d.cliente) throw new Error('Apartado sin cliente');

  var cfg = ss.getSheetByName('CONFIG');
  var n = (parseInt(cfg.getRange('B7').getValue()) || 0) + 1;
  cfg.getRange('A7').setValue('APARTADO_NUM');
  cfg.getRange('B7').setValue(n);
  var num = 'AP-' + ('000' + n).slice(-4);

  var total = 0, texto = [];
  // v27 — auditoria #7: cantidad y precio validos; el costo congelado sale de la hoja, no del telefono.
  var costoHojaAp = costosPorCodigo_(ss, lineas.map(function(l) { return l.codigo; }));
  lineas.forEach(function(l) {
    if (!(Number(l.cantidad) > 0) || !isFinite(Number(l.cantidad))) throw new Error('Cantidad invalida en ' + (l.producto || l.codigo || ''));
    if (!(Number(l.precio) >= 0) || !isFinite(Number(l.precio))) throw new Error('Precio invalido en ' + (l.producto || l.codigo || ''));
  });
  var filas = lineas.map(function(l) {
    var cant = Number(l.cantidad) || 0, pre = Number(l.precio) || 0;
    var cos = costoHojaAp[String(l.codigo || '').trim().toUpperCase()] || 0;
    total += cant * pre;
    texto.push(l.producto + ' x' + cant);
    return [num, l.codigo || '', l.producto || '', cant, pre, cos, Math.round(cant * pre * 100) / 100];
  });
  var det = shApartadosDet_(ss);
  asegurarFilas_(det, det.getLastRow() + filas.length);     // v28.4
  det.getRange(det.getLastRow() + 1, 1, filas.length, 7).setValues(filas);

  total = Math.round(total * 100) / 100;
  var abonado = Number(d.abonoUSD) || 0;
  var sh = shApartados_(ss);
  sh.appendRow([num, fechaVE_(d.fecha), d.tipo2 || 'APARTADO', d.cliente, d.rif || '', d.tel || '', texto.join(' | '),
                total, 0, total, 'ABIERTO', fechaVE_(d.vence || ''), d.vendedor || '', d.notas || '', '', '', Number(d.tasa) || 0]);
  formatoFecha_(sh, sh.getLastRow(), 2);
  formatoFecha_(sh, sh.getLastRow(), 12);

  if (abonado > 0) {
    abonoApartado_(ss, {num:num, fecha:d.fecha, hora:d.hora, montoUSD:abonado, moneda:d.moneda, montoPagado:d.montoPagado,
                        tasa:d.tasa, metodo:d.metodo, banco:d.banco, comision:d.comision, registradoPor:d.vendedor, notas:'Abono inicial'});
  }
  return {ok:true, tipo:'apartado', num:num, total:total};
}

function abonoApartado_(ss, d) {
  var monto = Number(d.montoUSD) || 0;
  if (monto <= 0) throw new Error('Monto invalido');
  var mov = shApartadosMov_(ss);
  mov.appendRow([d.num, fechaVE_(d.fecha), d.hora || '', d.tipoMov || 'ABONO', monto, d.moneda || 'USD',
                 Number(d.montoPagado) || monto, Number(d.tasa) || 0, d.metodo || '', d.banco || '',
                 Number(d.comision) || 0, d.registradoPor || '', d.notas || '']);
  formatoFecha_(mov, mov.getLastRow(), 2);
  var est = recalcularApartado_(ss, d.num);
  return {ok:true, tipo:'apartado_abono', num:d.num, abonado:est.abonado, saldo:est.saldo};
}

// Recalcula abonado y saldo de un apartado y devuelve su fila
function recalcularApartado_(ss, num) {
  var sh = shApartados_(ss), fila = 0, total = 0;
  var n = sh.getLastRow();
  for (var i = 2; i <= n; i++) {
    if (String(sh.getRange(i, 1).getValue()).trim() === String(num).trim()) { fila = i; total = Number(sh.getRange(i, 8).getValue()) || 0; break; }
  }
  if (!fila) throw new Error('No existe el apartado ' + num);
  var abonado = 0;
  var mov = ss.getSheetByName('APARTADOS_MOV');
  if (mov && mov.getLastRow() >= 2) {
    mov.getRange(2, 1, mov.getLastRow() - 1, 5).getValues().forEach(function(r) {
      if (String(r[0]).trim() !== String(num).trim()) return;
      var t = String(r[3]);
      if (t === 'ABONO') abonado += Number(r[4]) || 0;
      else if (t === 'DEVOLUCION' || t === 'CREDITO_A_FAVOR') abonado -= Number(r[4]) || 0;
    });
  }
  abonado = Math.round(abonado * 100) / 100;
  var saldo = Math.round((total - abonado) * 100) / 100;
  sh.getRange(fila, 9).setValue(abonado);
  sh.getRange(fila, 10).setValue(saldo);
  return {fila:fila, total:total, abonado:abonado, saldo:saldo, estado:String(sh.getRange(fila, 11).getValue())};
}

// Entregar: aqui si nace la venta, con su costo y su margen. Los anticipos entran como forma de pago.
function entregarApartado_(ss, d) {
  var est = recalcularApartado_(ss, d.num);
  var sh = shApartados_(ss), fila = est.fila;
  if (est.estado === 'ENTREGADO') throw new Error('Ese apartado ya fue entregado');
  var pagoFinal = Number(d.pagoFinalUSD) || 0;
  if (est.saldo - pagoFinal > 0.05) throw new Error('Queda saldo pendiente: ' + (est.saldo - pagoFinal).toFixed(2));

  var det = ss.getSheetByName('APARTADOS_DET');
  var lineas = [];
  if (det && det.getLastRow() >= 2) {
    det.getRange(2, 1, det.getLastRow() - 1, 7).getValues().forEach(function(r) {
      if (String(r[0]).trim() !== String(d.num).trim()) return;
      lineas.push({codigo:r[1], producto:r[2], cantidad:Number(r[3]) || 0, precio:Number(r[4]) || 0, costo:Number(r[5]) || 0});
    });
  }
  if (!lineas.length) throw new Error('El apartado no tiene productos');

  var tasa = Number(d.tasa) || 0;
  var venta = {
    // v26 — El ID sale del NUMERO DE APARTADO, no de la hora.
    // Antes llevaba un timestamp: si el script se caia entre crear la venta y marcar el apartado como
    // ENTREGADO, el reintento no encontraba la marca, entraba otra vez y generaba una SEGUNDA venta
    // con otro ID — doble nota y doble descuento de inventario. Un apartado solo se entrega una vez,
    // asi que su numero es el identificador natural: ahora el reintento llega con el mismo ID,
    // guardarVenta_ lo reconoce, devuelve la nota que ya existia y se limita a completar la marca.
    idVenta:'VAP-' + String(d.num || '').trim(),
    fecha:d.fecha, hora:d.hora, vendedor:d.vendedor || String(sh.getRange(fila, 13).getValue()),
    canal:'APARTADO', productos:String(sh.getRange(fila, 7).getValue()),
    totalUSD:est.total, totalBS:Math.round(est.total * tasa), tasa:tasa,
    pago1:{metodo:'Anticipo apartado ' + d.num, banco:'', monto:Math.round(est.abonado * tasa), moneda:'BS'},
    pago2:d.pago2 || {}, pago3:{},
    comision:Number(d.comision) || 0, neto:Math.round(est.total * tasa) - (Number(d.comision) || 0),
    aliado:'', aliadoNegocio:'', aliadoPct:0, aliadoComision:0,
    notas:'Entrega de ' + d.num + (d.notas ? ' · ' + d.notas : ''),
    cliente:{nombre:String(sh.getRange(fila, 4).getValue()), rif:String(sh.getRange(fila, 5).getValue()), tel:String(sh.getRange(fila, 6).getValue())},
    creditoUSD:0, lineas:lineas,
    __costoCongelado:true,     // v27: el costo de estas lineas lo congelo el servidor al apartar
    __apartadoNum:String(d.num || '').trim()   // v27: su propia reserva no cuenta como 'apartado' al entregar
  };
  var numNota = guardarVenta_(ss, venta);

  sh.getRange(fila, 11).setValue('ENTREGADO');
  sh.getRange(fila, 15).setValue(venta.idVenta);
  sh.getRange(fila, 16).setValue(fechaVE_(d.fecha));
  formatoFecha_(sh, fila, 16);
  if (pagoFinal > 0) {
    abonoApartado_(ss, {num:d.num, fecha:d.fecha, hora:d.hora, montoUSD:pagoFinal, moneda:d.moneda, montoPagado:d.montoPagado,
                        tasa:tasa, metodo:d.metodo, banco:d.banco, comision:d.comision, registradoPor:d.vendedor, notas:'Pago al retirar'});
    sh.getRange(fila, 11).setValue('ENTREGADO');
  }
  return {ok:true, tipo:'apartado_entregar', num:d.num, idVenta:venta.idVenta, numNota:numNota};
}

// Cerrar sin entrega: devolucion del dinero o credito a favor del cliente
function cerrarApartado_(ss, d) {
  var est = recalcularApartado_(ss, d.num);
  var sh = shApartados_(ss);
  var modo = String(d.modo || 'DEVOLUCION').toUpperCase();   // DEVOLUCION | CREDITO_A_FAVOR | VENCIDO
  if (est.abonado > 0 && (modo === 'DEVOLUCION' || modo === 'CREDITO_A_FAVOR')) {
    var mov = shApartadosMov_(ss);
    mov.appendRow([d.num, fechaVE_(d.fecha), d.hora || '', modo, est.abonado, d.moneda || 'USD', Number(d.montoPagado) || est.abonado,
                   Number(d.tasa) || 0, d.metodo || '', d.banco || '', 0, d.registradoPor || '', d.notas || '']);
    formatoFecha_(mov, mov.getLastRow(), 2);
  }
  sh.getRange(est.fila, 11).setValue(modo);
  sh.getRange(est.fila, 16).setValue(fechaVE_(d.fecha));
  formatoFecha_(sh, est.fila, 16);
  recalcularApartado_(ss, d.num);
  return {ok:true, tipo:'apartado_cerrar', num:d.num, estado:modo};
}

function listaApartados_(ss, estado) {
  var sh = ss.getSheetByName('APARTADOS');
  if (!sh || sh.getLastRow() < 2) return [];
  var hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var out = [];
  sh.getRange(2, 1, sh.getLastRow() - 1, 17).getValues().forEach(function(r) {
    var e = String(r[10] || '');
    if (estado && e !== estado) return;
    var vence = iso_(r[11]);
    out.push({num:String(r[0]), fecha:iso_(r[1]), tipo:String(r[2]), cliente:String(r[3]), rif:String(r[4]), tel:String(r[5]),
              productos:String(r[6]), total:Number(r[7]) || 0, abonado:Number(r[8]) || 0, saldo:Number(r[9]) || 0,
              estado:e, vence:vence, vencido:(vence && vence < hoy && (e === 'ABIERTO' || e === 'LISTO')),
              vendedor:String(r[12]), notas:String(r[13])});
  });
  out.sort(function(a, b) { return a.fecha < b.fecha ? 1 : -1; });
  return out;
}

// ============================================================
// DEVOLUCIONES Y CAMBIOS (v15)
// ============================================================
// Busca una nota de entrega y devuelve sus lineas (de VENTAS_DETALLE, que trae costo congelado).
function buscarNota_(ss, num) {
  var n = parseInt(num) || 0;
  if (!n) return {ok:false, error:'Indica el numero de nota'};
  var det = ss.getSheetByName(SH_DETALLE);
  if (!det || det.getLastRow() < 2) return {ok:false, error:'No hay detalle de ventas'};
  var anchoDet = Math.max(det.getLastColumn(), 16);
  var rows = det.getRange(2, 1, det.getLastRow() - 1, anchoDet).getValues();
  var lineas = [], idVenta = '', fecha = '', vendedor = '', porCodigo = {};
  rows.forEach(function(r) {
    if (Number(r[15]) !== n) return;
    var cant = Number(r[7]) || 0;
    // Solo las lineas ORIGINALES de la venta: las negativas son devoluciones y las de cambio
    // se registran aparte, no se pueden volver a devolver desde esta nota.
    if (cant <= 0) return;
    if (String(r[4] || '').toUpperCase() === 'CAMBIO') return;
    if (!idVenta) { idVenta = String(r[0] || ''); fecha = iso_(r[1]); vendedor = String(r[3] || ''); }
    var cod = String(r[5] || '');
    var k = cod.trim().toUpperCase();
    if (porCodigo[k]) { porCodigo[k].cantidad += cant; return; }   // mismo producto repetido en la nota
    var l = {codigo:cod, producto:String(r[6]||''), cantidad:cant, precio:Number(r[8])||0, costo:Number(r[9])||0};
    porCodigo[k] = l; lineas.push(l);
  });
  if (!lineas.length) return {ok:false, error:'No se encontro la nota ' + n + ' (o no tiene lineas con detalle)'};

  // Cliente de la venta, para que la devolucion sepa a quien abonarle un saldo a favor
  var cliente = '', rif = '';
  var shV = ss.getSheetByName(SH_VENTAS);
  if (shV && shV.getLastRow() >= 2 && idVenta) {
    var anchoV2 = Math.max(shV.getLastColumn(), 27);
    var vv = shV.getRange(2, 1, shV.getLastRow() - 1, anchoV2).getValues();
    for (var vi = vv.length - 1; vi >= 0; vi--) {
      if (String(vv[vi][23]) === idVenta) { cliente = String(vv[vi][25] || ''); rif = String(vv[vi][26] || ''); break; }
    }
  }

  // Lo ya devuelto de esa nota, para no devolver dos veces
  var dev = ss.getSheetByName('DEVOLUCIONES_DET');
  var devueltas = {};
  if (dev && dev.getLastRow() >= 2 && dev.getLastColumn() >= 6) {
    dev.getRange(2, 1, dev.getLastRow() - 1, 6).getValues().forEach(function(r) {
      if (Number(r[1]) !== n) return;
      if (String(r[2]).toUpperCase() !== 'DEVUELTO') return;
      var kk = String(r[3]).trim().toUpperCase();
      devueltas[kk] = (devueltas[kk] || 0) + (Number(r[4]) || 0);
    });
  }
  lineas.forEach(function(l) { l.devuelto = devueltas[String(l.codigo).trim().toUpperCase()] || 0; });

  var dias = 0;
  try {
    if (fecha) dias = Math.max(0, Math.floor((new Date(Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd')) - new Date(fecha)) / 86400000));
  } catch (err) { dias = 0; }
  return {ok:true, nota:n, idVenta:idVenta, fecha:fecha, vendedor:vendedor, dias:dias,
          cliente:cliente, rif:rif, lineas:lineas};
}

// DEVOLUCIONES:     A NUM, B FECHA, C HORA, D NOTA, E ID_VENTA, F CLIENTE, G TIPO (DEVOLUCION|CAMBIO),
//                   H VALOR_DEVUELTO_USD, I VALOR_NUEVO_USD, J DIFERENCIA_USD, K RESOLUCION, L METODO, M BANCO,
//                   N AUTORIZADO_POR, O MOTIVO, P ID_VENTA_NUEVA
// DEVOLUCIONES_DET: A NUM_DEV, B NOTA, C MOVIMIENTO (DEVUELTO|ENTREGADO), D CODIGO, E CANTIDAD, F PRECIO_USD
function registrarDevolucion_(ss, d) {
  var devueltas = d.devueltas || [], nuevas = d.nuevas || [];
  if (!devueltas.length) throw new Error('No hay productos devueltos');
  if (!d.autorizadoPor) throw new Error('Falta quien autoriza');

  // El servidor manda: se comprueba contra la nota original cuanto queda por devolver de cada producto.
  var nota = buscarNota_(ss, d.nota);
  if (!nota.ok) throw new Error(nota.error || 'No se encontro la nota');
  var disp = {};
  nota.lineas.forEach(function(l) {
    var k = String(l.codigo).trim().toUpperCase();
    disp[k] = (disp[k] || 0) + (Number(l.cantidad) || 0) - (Number(l.devuelto) || 0);
  });
  devueltas.forEach(function(l) {
    var k = String(l.codigo).trim().toUpperCase();
    var c = Number(l.cantidad) || 0;
    if (!(c > 0)) throw new Error('Cantidad invalida en ' + (l.producto || k));
    if (c > (disp[k] || 0) + 0.001) {
      throw new Error('De ' + (l.producto || k) + ' solo quedan ' + (disp[k] || 0) + ' por devolver de esa nota');
    }
    disp[k] -= c;
  });

  // v27 — una venta a CREDITO que el cliente aun no paga no se "devuelve" en efectivo: nunca entro ese
  // dinero. Lo devuelto tiene que bajar su deuda (saldo a favor). Se revisa ANTES de escribir nada.
  var resol = String(d.resolucion || '').toUpperCase();
  if (resol === 'PAGO_MOVIL' && nota.cliente) {
    var pend = pendienteDeNota_(ss, nota.cliente, nota.idVenta);
    if (pend > 0.009) {
      throw new Error('Esa nota se vendio a credito y ' + nota.cliente + ' todavia debe $' + round2_(pend) +
                      ' de ella. La devolucion tiene que quedar como saldo a favor (baja su deuda), no como pago movil.');
    }
  }

  var cfg = ss.getSheetByName('CONFIG');
  var num = (parseInt(cfg.getRange('B8').getValue()) || 0) + 1;
  cfg.getRange('A8').setValue('DEVOLUCION_NUM');
  cfg.getRange('B8').setValue(num);

  var fecha = fechaVE_(d.fecha), tasa = Number(d.tasa) || 0;
  var det = ss.getSheetByName(SH_DETALLE);
  var filasDet = [], valDev = 0, valNue = 0;

  // v27 — auditoria #7: el precio y el costo de lo devuelto salen de la NOTA ORIGINAL, no del telefono.
  // Antes se tomaban de lo que mandaba la pantalla: con un precio inflado, la devolucion "devolvia" mas
  // dinero del que se cobro. El costo del producto nuevo (cambio) sale de la hoja.
  var original = {};
  nota.lineas.forEach(function(l) { original[String(l.codigo).trim().toUpperCase()] = l; });
  var costoHojaCambio = costosPorCodigo_(ss, nuevas.map(function(l) { return l.codigo; }));
  nuevas.forEach(function(l) {
    var c = Number(l.cantidad), p = Number(l.precio);
    if (!(c > 0) || !isFinite(c)) throw new Error('Cantidad invalida en ' + (l.producto || l.codigo || 'el cambio'));
    if (!(p >= 0) || !isFinite(p)) throw new Error('Precio invalido en ' + (l.producto || l.codigo || 'el cambio'));
    l.costo = costoHojaCambio[String(l.codigo || '').trim().toUpperCase()] || 0;
  });

  // Lineas negativas: revierten la venta original con su costo congelado
  devueltas.forEach(function(l) {
    var o = original[String(l.codigo).trim().toUpperCase()] || {};
    l.precio = Number(o.precio) || 0;
    l.costo = Number(o.costo) || 0;
    var c = Number(l.cantidad) || 0, p = l.precio, co = l.costo;
    valDev += c * p;
    filasDet.push([d.idVenta || '', fecha, d.hora || '', d.autorizadoPor, 'DEVOLUCION', l.codigo || '', l.producto || '',
                   -c, p, co, -(c * p), -(c * co), -(c * p - c * co), tasa, -Math.round(c * p * tasa), d.nota || '']);
  });
  // Si es cambio, el producto nuevo entra como venta normal
  nuevas.forEach(function(l) {
    var c = Number(l.cantidad) || 0, p = Number(l.precio) || 0, co = Number(l.costo) || 0;
    valNue += c * p;
    filasDet.push([d.idVenta || '', fecha, d.hora || '', d.autorizadoPor, 'CAMBIO', l.codigo || '', l.producto || '',
                   c, p, co, c * p, c * co, c * p - c * co, tasa, Math.round(c * p * tasa), d.nota || '']);
  });
  if (det && filasDet.length) {
    var r0 = det.getLastRow() + 1;
    asegurarFilas_(det, r0 + filasDet.length - 1);     // v28.4
    det.getRange(r0, 1, filasDet.length, 16).setValues(filasDet);
    det.getRange(r0, 2, filasDet.length, 1).setNumberFormat('dd/MM/yyyy');
  }

  var diferencia = Math.round((valNue - valDev) * 100) / 100;   // >0 el cliente paga, <0 se le devuelve

  var sh = hojaAp_(ss, 'DEVOLUCIONES', ['NUM','FECHA','HORA','NOTA','ID_VENTA','CLIENTE','TIPO','VALOR_DEVUELTO_USD',
    'VALOR_NUEVO_USD','DIFERENCIA_USD','RESOLUCION','METODO','BANCO','AUTORIZADO_POR','MOTIVO','NOTAS']);
  sh.appendRow([num, fecha, d.hora || '', d.nota || '', d.idVenta || '', d.cliente || '',
                nuevas.length ? 'CAMBIO' : 'DEVOLUCION', Math.round(valDev * 100) / 100, Math.round(valNue * 100) / 100,
                diferencia, d.resolucion || '', d.metodo || '', d.banco || '', d.autorizadoPor, d.motivo || '', d.notas || '']);
  formatoFecha_(sh, sh.getLastRow(), 2);

  var dd = hojaAp_(ss, 'DEVOLUCIONES_DET', ['NUM_DEV','NOTA','MOVIMIENTO','CODIGO','CANTIDAD','PRECIO_USD']);
  var fd = devueltas.map(function(l) { return [num, d.nota || '', 'DEVUELTO', l.codigo || '', Number(l.cantidad) || 0, Number(l.precio) || 0]; })
    .concat(nuevas.map(function(l) { return [num, d.nota || '', 'ENTREGADO', l.codigo || '', Number(l.cantidad) || 0, Number(l.precio) || 0]; }));
  asegurarFilas_(dd, dd.getLastRow() + fd.length);     // v28.4
  dd.getRange(dd.getLastRow() + 1, 1, fd.length, 6).setValues(fd);

  // v27 — LA COMISION DEL ALIADO SIGUE A LA DEVOLUCION. Si la venta tenia aliado y se devolvio mercancia
  // (la venta se achico), su comision baja en la misma proporcion: queda una fila NEGATIVA en COMISIONES.
  // Si la comision original ya se le pago, la negativa se descuenta en su proxima liquidacion.
  if (diferencia < 0 && d.idVenta) {
    try { ajustarComisionPorDevolucion_(ss, d.idVenta, -diferencia, tasa, num); } catch (errC) {}
  }

  // Saldo a favor del cliente: se anota en CXC_MOV como abono sin cargo (saldo negativo = la tienda le debe)
  if (String(d.resolucion || '').toUpperCase() === 'CREDITO_A_FAVOR' && diferencia < 0 && d.cliente) {
    hojaCxc_(ss).appendRow([fecha, d.hora || '', d.cliente, d.rif || '', 'ABONO', 'DEV-' + num, d.nota || '',
                            Math.abs(diferencia), 'USD', Math.abs(diferencia), tasa, 'Credito a favor', '', 0, d.autorizadoPor, 'Devolucion ' + num]);
  }
  return {ok:true, tipo:'devolucion', num:num, diferencia:diferencia, valorDevuelto:Math.round(valDev * 100) / 100, valorNuevo:Math.round(valNue * 100) / 100};
}

// ============================================================
// ANULAR UNA VENTA COMPLETA (v27)
// ============================================================
// Para lo que hasta hoy se hacia borrando filas a mano: una venta de prueba, duplicada o que no ocurrio.
// Borrar a mano dejaba mitades: el detalle sin su venta (seguia restando stock), la deuda sin su venta,
// la comision sin su venta. Aqui se hace TODO junto, con candado, y nada se pierde: cada fila sale de su
// hoja y se copia a VENTAS_ANULADAS con de que hoja vino, quien anulo, cuando y por que.
//
// Que NO se anula aqui (se rechaza con el motivo):
//   - una venta con FACTURA fiscal: eso necesita una nota de credito, no un borrado;
//   - una venta con devoluciones o cambios: primero se revisa eso;
//   - la entrega de un apartado (VAP-): se maneja desde Apartados.
// Si la comision del aliado ya se le PAGO, no se borra: queda una fila negativa que se le descuenta en
// la proxima liquidacion. Si el cliente ya habia abonado algo, ese abono queda y pasa a ser saldo a favor.
function anularVenta_(ss, d, quien) {
  var motivo = String(d.motivo || '').trim();
  if (motivo.length < 5) throw new Error('Escribe el motivo de la anulacion');
  var idVenta = String(d.idVenta || '').trim();
  var shV = ss.getSheetByName(SH_VENTAS);
  if (!shV || shV.getLastRow() < 2) throw new Error('No hay ventas');
  var anchoV = shV.getLastColumn();
  var vV = shV.getRange(2, 1, shV.getLastRow() - 1, anchoV).getValues();
  var filaV = -1;
  if (!idVenta && d.nota) {
    for (var a = 0; a < vV.length; a++) if (Number(vV[a][COL_NOTA - 1]) === Number(d.nota)) { idVenta = String(vV[a][COL_ID - 1]).trim(); break; }
  }
  if (!idVenta) throw new Error('No se encontro la venta' + (d.nota ? ' de la nota ' + d.nota : ''));
  var coincidencias = 0;
  for (var b = 0; b < vV.length; b++) if (String(vV[b][COL_ID - 1]).trim() === idVenta) { filaV = b + 2; coincidencias++; }
  if (filaV < 0) throw new Error('No se encontro la venta ' + idVenta + ' en VENTAS');
  if (coincidencias > 1) throw new Error('Esa venta aparece ' + coincidencias + ' veces en VENTAS. Corre conciliar() y revisala antes de anular.');
  if (idVenta.indexOf('VAP-') === 0) throw new Error('Es la entrega de un apartado: se maneja desde Apartados, no aqui.');
  var rowV = vV[filaV - 2];
  var nota = rowV[COL_NOTA - 1];
  if (String(rowV[35] || '').trim()) throw new Error('Esa venta tiene la factura ' + rowV[35] + '. Una factura no se borra: necesita una nota de credito.');

  // Lo que hay que mover, hoja por hoja: [hoja, columna del ID (base 0), filtro opcional]
  var shD = ss.getSheetByName(SH_DETALLE), shC = ss.getSheetByName(SH_CXC), shK = ss.getSheetByName('COMISIONES');
  function filasDe(sh, colId, filtro) {
    var out = [];
    if (!sh || sh.getLastRow() < 2) return out;
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (String(vals[i][colId]).trim() !== idVenta) continue;
      if (filtro && !filtro(vals[i])) continue;
      out.push({fila:i + 2, valores:vals[i]});
    }
    return out;
  }
  var det = filasDe(shD, 0);
  if (det.some(function(x) { var t = String(x.valores[4] || '').toUpperCase(); return t === 'DEVOLUCION' || t === 'CAMBIO'; })) {
    throw new Error('Esa venta tiene devoluciones o cambios registrados. Revisalos antes de anularla.');
  }
  var cargos = filasDe(shC, 5, function(r) { return String(r[4]).toUpperCase() === 'CARGO'; });
  var coms = filasDe(shK, 11);

  var reg = hojaAp_(ss, 'VENTAS_ANULADAS', ['FECHA_ANULACION','ANULADA_POR','MOTIVO','ID_VENTA','NOTA','HOJA','FILA_ORIGINAL','DATOS']);
  var ahora = new Date(), por = (quien && quien.nombre) || d.quien || '';
  function guardarCopia(hoja, x) {
    reg.appendRow([ahora, por, motivo, idVenta, nota, hoja, x.fila,
                   JSON.stringify(x.valores.map(function(v) { return esFecha_(v) ? Utilities.formatDate(v, TZ_VE, 'yyyy-MM-dd HH:mm') : v; }))]);
  }
  guardarCopia(SH_VENTAS, {fila:filaV, valores:rowV});
  det.forEach(function(x) { guardarCopia(SH_DETALLE, x); });
  cargos.forEach(function(x) { guardarCopia(SH_CXC, x); });

  // Comisiones: la no pagada se va; la pagada se compensa con una negativa.
  var comNegativas = 0, comBorrar = [];
  // Reintento despues de una caida: la compensacion que ya se escribio se queda y no se escribe otra.
  function esCompensacion(x) { return String(x.valores[4] || '').indexOf('ANULACION de') === 0; }
  var yaNeg = coms.some(esCompensacion);
  coms.forEach(function(x) {
    if (esCompensacion(x)) return;
    var est = String(x.valores[COM_ESTADO - 1] || '').trim().toUpperCase();
    guardarCopia('COMISIONES', x);
    if (est.indexOf('PAGADA') === 0) {
      var r = x.valores;
      if (yaNeg) return;
      shK.appendRow([ahora, '', r[COM_ALIADO - 1], r[3], 'ANULACION de ' + String(r[4] || ''), -(Number(r[5]) || 0), r[6],
                     -(Number(r[COM_BS - 1]) || 0), r[8], 'PENDIENTE', '', idVenta, r[COM_CEDULA - 1], -(Number(r[COM_USD - 1]) || 0)]);
      comNegativas++;
    } else {
      comBorrar.push(x.fila);
    }
  });
  SpreadsheetApp.flush();

  // Borrar de abajo hacia arriba en cada hoja, para que los numeros de fila no se corran.
  function borrar(sh, filas) { filas.sort(function(p, q) { return q - p; }).forEach(function(f) { sh.deleteRow(f); }); }
  borrar(shK, comBorrar);
  borrar(shC, cargos.map(function(x) { return x.fila; }));
  borrar(shD, det.map(function(x) { return x.fila; }));
  borrar(shV, [filaV]);
  formatoFecha_(reg, reg.getLastRow(), 1);

  return {ok:true, tipo:'anular_venta', idVenta:idVenta, nota:nota,
          movidas:{venta:1, detalle:det.length, deuda:cargos.length, comisiones:comBorrar.length},
          comisionesCompensadas:comNegativas,
          aviso:cargos.length ? 'Si el cliente ya habia abonado a esta nota, ese abono queda como saldo a favor.' : ''};
}

// v27 — cuanto falta por pagar de una nota a credito (0 si no fue a credito o ya esta pagada).
function pendienteDeNota_(ss, cliente, idVenta) {
  if (!idVenta) return 0;
  var est = estadoCxc_(ss, cliente) || [];
  for (var i = 0; i < est.length; i++) {
    var ns = est[i].notas || [];
    for (var j = 0; j < ns.length; j++) {
      if (String(ns[j].idVenta).trim() === String(idVenta).trim()) return Number(ns[j].pendienteUSD) || 0;
    }
  }
  return 0;
}

// v27 — fila negativa en COMISIONES por lo devuelto de una venta con aliado.
function ajustarComisionPorDevolucion_(ss, idVenta, valorDevueltoUSD, tasa, numDev) {
  var sc = ss.getSheetByName('COMISIONES');
  if (!sc || sc.getLastRow() < 2) return 0;
  var ancho = Math.max(sc.getLastColumn(), COM_USD);
  var vals = sc.getRange(2, 1, sc.getLastRow() - 1, ancho).getValues();
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    if (String(r[11] || '').trim() !== String(idVenta).trim()) continue;
    var estado = String(r[COM_ESTADO - 1] || '').trim().toUpperCase();
    if (estado.indexOf('ANULADA') === 0) return 0;
    var pct = Number(r[6]) || 0;
    if (!(pct > 0)) return 0;
    var usd = round2_(valorDevueltoUSD * pct / 100);
    var bs = Math.round(usd * (Number(tasa) || 0));
    // Si la original sigue congelada (credito sin cobrar), la negativa tambien; si no, entra a la
    // proxima liquidacion y se resta de lo que se le pague.
    var nuevoEstado = estado === 'PENDIENTE COBRO' ? 'PENDIENTE COBRO' : 'PENDIENTE';
    sc.appendRow([new Date(), '', r[COM_ALIADO - 1], r[3], 'Devolucion ' + numDev + ' de ' + String(r[4] || ''),
                  -Math.round(valorDevueltoUSD * (Number(tasa) || 0)), pct, -bs, r[8], nuevoEstado, '', idVenta,
                  r[COM_CEDULA - 1], -usd]);
    return -usd;
  }
  return 0;
}

// ============================================================
// CLIENTES (v16)
// ============================================================
// CLIENTES: A NOMBRE, B CEDULA/RIF, C TELEFONO, D DIRECCION, E NOTA, F CREADO, G CREDITO (SI/NO),
//           H LIMITE_USD, I DIAS_PLAZO
function soloDigitos_(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }

// Cedula y telefono son unicos: si ya existe, se actualiza en vez de crear otro.
function guardarCliente_(ss, d) {
  var sh = prepararClientes_(ss);
  if (!sh) throw new Error('No existe la hoja CLIENTES');
  if (!d.nombre) throw new Error('Falta el nombre');
  // v28.11 — cedula/RIF con formato valido y, si es RIF, con su digito verificador.
  if (d.rif !== undefined && d.rif !== null && String(d.rif).trim() !== '') {
    var vr = validarRif_(d.rif);
    if (!vr.ok) throw rechazo_('Cedula/RIF: ' + vr.error);
    d.rif = vr.valor;
  }
  var ced = soloDigitos_(d.rif), tel = soloDigitos_(d.tel);
  if (!ced && !tel) throw new Error('Indica cedula o telefono');
  // Si se corrigio la cedula, se busca al cliente por la anterior (asi no se crea otro).
  var cedAnt = soloDigitos_(d.rifAnterior);

  var n = sh.getLastRow() - 1;
  var fila = 0;
  if (n > 0) {
    var vals = sh.getRange(2, 1, n, 3).getValues();
    for (var i = 0; i < vals.length; i++) {
      var c2 = soloDigitos_(vals[i][1]), t2 = soloDigitos_(vals[i][2]);
      if ((ced && c2 && c2 === ced) || (cedAnt && c2 && c2 === cedAnt) || (tel && t2 && t2 === tel)) { fila = i + 2; break; }
    }
  }
  var creado = fila ? sh.getRange(fila, 6).getValue() : fechaVE_(d.fecha || '');
  // v28.15 — la cedula/RIF que tenia el cliente ANTES de este guardado (para propagar si cambia)
  var rifViejo = fila ? String(sh.getRange(fila, 2).getValue() || '').trim() : '';
  function conserva(campo, col) {   // si el campo no viene en el mensaje, se deja lo que ya habia
    if (campo !== undefined && campo !== null && campo !== '') return campo;
    return fila ? sh.getRange(fila, col).getValue() : '';
  }
  var datos = [d.nombre, conserva(d.rif, 2), conserva(d.tel, 3), conserva(d.dir, 4), conserva(d.nota, 5), creado,
               (d.credito === undefined ? (fila ? String(sh.getRange(fila, 7).getValue() || '') : '') : (d.credito ? 'SI' : 'NO')),
               (d.limite === undefined || d.limite === '') ? (fila ? sh.getRange(fila, 8).getValue() : '') : Number(d.limite) || 0,
               (d.dias === undefined || d.dias === '') ? (fila ? sh.getRange(fila, 9).getValue() : '') : Number(d.dias) || 0,
               // v22: aliado, su porcentaje y el nombre de su negocio
               (d.aliado === undefined ? (fila ? String(sh.getRange(fila, CLI_ALIADO).getValue() || '') : '') : (d.aliado ? 'SI' : 'NO')),
               (d.comisionPct === undefined || d.comisionPct === '') ? (fila ? sh.getRange(fila, CLI_PCT).getValue() : '') : Number(d.comisionPct) || 0,
               conserva(d.negocio, CLI_NEGOCIO),
               conserva(d.correo, CLI_CORREO),
               conserva(d.estado, CLI_ESTADO), conserva(d.ciudad, CLI_CIUDAD), conserva(d.sector, CLI_SECTOR),
               conserva(d.calle, CLI_CALLE), conserva(d.local, CLI_LOCAL), conserva(d.referencia, CLI_REF),
               d.cuentaBcv === undefined ? (fila ? String(sh.getRange(fila, CLI_BCV).getValue() || '') : '') : (d.cuentaBcv ? 'SI' : 'NO'),
               fila ? sh.getRange(fila, CLI_BCV_DESDE).getValue() : ''];
  // v28.18 — al activar la cuenta en $ BCV queda la fecha: los abonos desde ahi se descuentan en $ BCV.
  if (String(datos[CLI_BCV - 1]).toUpperCase() === 'SI' && !datos[CLI_BCV_DESDE - 1]) datos[CLI_BCV_DESDE - 1] = new Date();
  // La direccion completa (D) se arma de las partes cuando las hay; si no, queda la que vino o la que habia.
  var partes = {estado:datos[CLI_ESTADO - 1], ciudad:datos[CLI_CIUDAD - 1], sector:datos[CLI_SECTOR - 1],
                calle:datos[CLI_CALLE - 1], local:datos[CLI_LOCAL - 1]};
  if (String(partes.calle || partes.local || partes.sector || '').trim()) datos[3] = componerDireccion_(partes);
  var eraNuevo = !fila;
  if (fila) sh.getRange(fila, 1, 1, CLI_COLS).setValues([datos]);
  else { sh.appendRow(datos); fila = sh.getLastRow(); }   // v28.36: el alta va aqui (antes colgaba del if de la cedula)
  // v28.15 — SI CAMBIA LA CEDULA, CAMBIA EN TODO EL HISTORICO. La cuenta por cobrar, las comisiones de aliado y
  // los apartados se agrupan por cedula: al corregir V-12435 -> V-25951184 solo en CLIENTES, la deuda de David se
  // partio en dos cuentas con el mismo nombre (la venta nueva quedo con la cedula nueva y lo viejo con la vieja).
  var propagadas = 0;
  if (!eraNuevo && rifViejo && d.rif && rifViejo !== String(d.rif).trim()) propagadas = cambiarRifEnHistorico_(ss, rifViejo, String(d.rif).trim());
  formatoFecha_(sh, fila, 6);
  var final = sh.getRange(fila, 1, 1, CLI_COLS).getValues()[0];
  return {ok:true, tipo:'cliente', nuevo:eraNuevo, actualizado:!eraNuevo, fila:fila, rifPropagado:propagadas,
          cliente:{nombre:String(final[0]||''), rif:String(final[1]||''), tel:String(final[2]||''),
                   credito:String(final[6]||'').toUpperCase() === 'SI',
                   limite:Number(final[7]) || 0, dias:Number(final[8]) || 0,
                   aliado:String(final[CLI_ALIADO-1]||'').toUpperCase() === 'SI',
                   comisionPct:Number(final[CLI_PCT-1]) || 0, negocio:String(final[CLI_NEGOCIO-1]||''),
                   dir:String(final[3]||''), correo:String(final[CLI_CORREO-1]||''),
                   estado:String(final[CLI_ESTADO-1]||''), ciudad:String(final[CLI_CIUDAD-1]||''), sector:String(final[CLI_SECTOR-1]||''),
                   calle:String(final[CLI_CALLE-1]||''), local:String(final[CLI_LOCAL-1]||''), referencia:String(final[CLI_REF-1]||''),
                   cuentaBcv:String(final[CLI_BCV-1]||'').toUpperCase() === 'SI'}};
}

// v28.15 — Reemplaza la cedula vieja por la nueva (celda completa, exacta) en las hojas que agrupan por cedula.
function cambiarRifEnHistorico_(ss, viejo, nuevo) {
  var n = 0;
  [SH_CXC, SH_VENTAS, 'COMISIONES', 'APARTADOS', 'DEVOLUCIONES', 'FACTURAS'].forEach(function(nom) {
    var sh = ss.getSheetByName(nom); if (!sh) return;
    try { n += sh.createTextFinder(viejo).matchEntireCell(true).matchCase(true).replaceAllWith(nuevo) || 0; } catch (e) {}
  });
  return n;
}

// v28.11 — Cedula / RIF. Misma regla que boparts_clientes.js (validarRif). Digito verificador SENIAT:
// letra (V1 E2 J3 P4 G5 C3) x4 + 8 digitos x (3,2,7,6,5,4,3,2); 11 - (suma % 11); 10 u 11 -> 0.
// Probado con J-50828177-2 (BOSC), J-50214181-2 (Datanet) y J-41283151-8 (Serdimpre).
function validarRif_(txt) {
  var t = String(txt || '').toUpperCase().replace(/[\s.\-\/]/g, '');
  if (!t) return {ok:true, valor:''};
  var m = /^([VEJGPC])(\d+)$/.exec(t);
  if (!m) return {ok:false, error:'debe empezar con V, E, J, G, P o C seguido de numeros'};
  var L = m[1], n = m[2];
  if (/^0+$/.test(n)) return {ok:false, error:'ese numero es todo ceros'};
  var jur = L === 'J' || L === 'G' || L === 'C';
  if (L === 'P') return n.length >= 5 ? {ok:true, valor:'P-' + n} : {ok:false, error:'pasaporte muy corto'};
  if (jur && n.length !== 9) return {ok:false, error:'un RIF ' + L + ' lleva 9 digitos (8 + el verificador)'};
  if (!jur && n.length < 6) return {ok:false, error:'cedula muy corta'};
  if (!jur && n.length <= 8) return {ok:true, valor:L + '-' + n};
  if (n.length !== 9) return {ok:false, error:'demasiados digitos'};
  var letra = {V:1, E:2, J:3, P:4, G:5, C:3}[L], pesos = [3, 2, 7, 6, 5, 4, 3, 2], sum = letra * 4;
  for (var i = 0; i < 8; i++) sum += Number(n.charAt(i)) * pesos[i];
  var dv = 11 - (sum % 11); if (dv >= 10) dv = 0;
  if (Number(n.charAt(8)) !== dv) return {ok:false, error:'el digito verificador no cuadra (' + L + '-' + n.slice(0, 8) + '-' + n.charAt(8) + ')'};
  return {ok:true, valor:L + '-' + n.slice(0, 8) + '-' + dv};
}
// Misma regla que componerDireccion() de boparts_clientes.js.
function componerDireccion_(d) {
  var p = [d.calle, d.local, d.sector].map(function(x) { return String(x || '').trim(); }).filter(function(x) { return x; });
  if (String(d.ciudad || '').trim()) p.push(String(d.ciudad).trim());
  if (String(d.estado || '').trim()) p.push('Estado ' + String(d.estado).trim());
  return p.join(', ');
}

// Metricas por cliente, calculadas de VENTAS (monto y fecha) y VENTAS_DETALLE (margen y productos).
function statsClientes_(ss) {
  var out = {};
  var hoy = new Date(Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd'));

  // v27.2: un cliente es su CEDULA, no como se escribio su nombre en cada venta. "Taller Diesel Luis" y
  // "TALLER DIESEL" (V-12345678) salian como dos clientes con la mitad de las compras cada uno. Si la cedula
  // esta en CLIENTES, manda el nombre de la ficha; si no, el ultimo nombre usado.
  var nombreFicha = {};
  var shCl = ss.getSheetByName('CLIENTES');
  if (shCl && shCl.getLastRow() >= 2) shCl.getRange(2, 1, shCl.getLastRow() - 1, 2).getValues().forEach(function(r) {
    var dg = soloDigitos_(r[1]); if (dg.length >= 5 && !/^0+$/.test(dg) && String(r[0] || '').trim()) nombreFicha[dg] = String(r[0]).trim();
  });
  var v = ss.getSheetByName(SH_VENTAS);
  var notaCliente = {};
  if (v && v.getLastRow() >= 2) {
    var ancho = Math.max(v.getLastColumn(), 31);
    v.getRange(2, 1, v.getLastRow() - 1, ancho).getValues().forEach(function(r) {
      var nom = String(r[25] || '').trim();
      if (!nom) return;
      var dg = soloDigitos_(r[26]);
      var conCedula = dg.length >= 5 && !/^0+$/.test(dg);
      var cli = conCedula ? 'R' + dg : nom;
      var f = iso_(r[0]);
      var o = out[cli] || (out[cli] = {cliente:nom, compras:0, totalUSD:0, utilidadUSD:0, primera:'', ultima:'', dias:null, credito:0, productos:{}});
      o.cliente = conCedula ? (nombreFicha[dg] || nom) : nom;
      o.compras++; o.totalUSD += usdCelda_(r[5]); o.credito += Number(r[30]) || 0;
      if (f) {
        if (!o.primera || f < o.primera) o.primera = f;
        if (!o.ultima || f > o.ultima) o.ultima = f;
      }
      if (r[24]) notaCliente[String(r[24])] = cli;
    });
  }

  var det = ss.getSheetByName(SH_DETALLE);
  if (det && det.getLastRow() >= 2) {
    det.getRange(2, 1, det.getLastRow() - 1, 16).getValues().forEach(function(r) {
      var cli = notaCliente[String(r[15] || '')];
      if (!cli || !out[cli]) return;
      out[cli].utilidadUSD += Number(r[12]) || 0;
      var p = String(r[6] || '');
      if (p) out[cli].productos[p] = (out[cli].productos[p] || 0) + (Number(r[7]) || 0);
    });
  }

  var lista = Object.keys(out).map(function(k) {
    var o = out[k];
    o.totalUSD = round2_(o.totalUSD); o.utilidadUSD = round2_(o.utilidadUSD); o.credito = round2_(o.credito);
    o.margen = o.totalUSD ? round2_(o.utilidadUSD / o.totalUSD * 100) : 0;
    o.ticket = o.compras ? round2_(o.totalUSD / o.compras) : 0;
    o.diasSinComprar = o.ultima ? Math.floor((hoy - new Date(o.ultima)) / 86400000) : null;
    o.top = Object.keys(o.productos).sort(function(a, b) { return o.productos[b] - o.productos[a]; }).slice(0, 3)
      .map(function(p) { return {producto:p, unidades:o.productos[p]}; });
    delete o.productos;
    return o;
  });
  lista.sort(function(a, b) { return b.totalUSD - a.totalUSD; });
  return {ok:true, clientes:lista};
}

// ============================================================
// INVENTARIO POR CONTEO (v17)
// ============================================================
// LISTA DE PRODUCTOS: O (15) STOCK_CONTEO, P (16) FECHA_CONTEO
// CONTEOS: A FECHA, B HORA, C CODIGO, D PRODUCTO, E CONTADO, F ESPERADO, G DIFERENCIA, H TIPO (INICIAL|RECUENTO),
//          I CONTADO_POR, J ESTADO, K CAUSA, L PENALIDAD_USD, M REVISADO_POR, N FECHA_REVISION, O NOTAS
var COL_STK = 15, COL_STK_FECHA = 16;

function filaProducto_(sh, codigo) {
  if (sh.getLastRow() < 3) return 0;
  var cods = sh.getRange(3, 1, sh.getLastRow() - 2, 1).getValues();
  var c = String(codigo || '').trim().toUpperCase();
  for (var i = 0; i < cods.length; i++) {
    if (String(cods[i][0] || '').trim().toUpperCase() === c) return i + 3;
  }
  return 0;
}

// Movimientos posteriores a la fecha del conteo: ventas (negativas), devoluciones (ya vienen en negativo) y compras.
// Momento exacto de un movimiento: fecha + hora. Si no hay hora, se asume el final del dia,
// para no volver a restar algo que el conteo de la tarde ya vio en el estante.
function instante_(fecha, hora) {
  var f = iso_(fecha);
  if (!f) return '';
  var h = String(hora || '').trim();
  var m = /^(\d{1,2}):(\d{2})/.exec(h);
  if (m) {
    var hh = Number(m[1]);
    if (/p\.?\s*m/i.test(h) && hh < 12) hh += 12;
    if (/a\.?\s*m/i.test(h) && hh === 12) hh = 0;
    return f + ' ' + ('0' + hh).slice(-2) + ':' + m[2];
  }
  return f + ' 23:59';
}

// Solo cuentan los movimientos POSTERIORES al instante del conteo de cada producto.
function movimientosDesde_(ss, desdePorCodigo) {
  var mov = {};
  var det = ss.getSheetByName(SH_DETALLE);
  if (det && det.getLastRow() >= 2) {
    var anchoD = Math.max(det.getLastColumn(), 16);
    det.getRange(2, 1, det.getLastRow() - 1, anchoD).getValues().forEach(function(r) {
      var cod = String(r[5] || '').trim().toUpperCase();
      if (!cod || !desdePorCodigo[cod]) return;
      var t = instante_(r[1], r[2]);
      if (!t || t <= desdePorCodigo[cod]) return;
      mov[cod] = mov[cod] || {vendido:0, comprado:0};
      mov[cod].vendido += Number(r[7]) || 0;     // las devoluciones ya vienen con cantidad negativa
    });
  }
  // v28.8 — consumo interno: sale del estante igual que una venta. El ANULADO no cuenta.
  var ci = ss.getSheetByName('CONSUMO_INTERNO');
  if (ci && ci.getLastRow() >= 2) {
    ci.getRange(2, 1, ci.getLastRow() - 1, CI_COLS.length).getValues().forEach(function(r) {
      if (String(r[CI.ESTADO] || '').trim().toUpperCase() === 'ANULADO') return;
      var cod = String(r[CI.CODIGO] || '').trim().toUpperCase();
      if (!cod || !desdePorCodigo[cod]) return;
      var t = instante_(r[CI.FECHA], r[CI.HORA]);
      if (!t || t <= desdePorCodigo[cod]) return;
      mov[cod] = mov[cod] || {vendido:0, comprado:0};
      mov[cod].consumido = (mov[cod].consumido || 0) + (Number(r[CI.CANTIDAD]) || 0);
    });
  }
  var com = ss.getSheetByName('COMPRAS_DETALLE');
  if (com && com.getLastRow() >= 2) {
    // v28.33 — la hora de la recepcion esta en COMPRAS (C). Sin ella cada compra contaba como 23:59 de su dia: una
    // recepcion de la manana se sumaba OTRA VEZ al conteo hecho esa misma tarde (ya estaba en el estante).
    var horaCompra = {}, cab = ss.getSheetByName('COMPRAS');
    if (cab && cab.getLastRow() >= 2) cab.getRange(2, 1, cab.getLastRow() - 1, 3).getValues().forEach(function(r) {
      var id = String(r[0] || '').trim(); if (id) horaCompra[id] = r[2];
    });
    com.getRange(2, 1, com.getLastRow() - 1, 10).getValues().forEach(function(r) {
      var cod = String(r[3] || '').trim().toUpperCase();
      if (!cod || !desdePorCodigo[cod]) return;
      var hc = horaCompra[String(r[0] || '').trim()];
      var t = instante_(r[1], hc instanceof Date ? Utilities.formatDate(hc, TZ_VE, 'HH:mm') : (hc || ''));
      if (!t || t <= desdePorCodigo[cod]) return;
      mov[cod] = mov[cod] || {vendido:0, comprado:0};
      mov[cod].comprado += Number(r[5]) || 0;
    });
  }
  return mov;
}

// v27 — LO APARTADO NO ESTA DISPONIBLE. Cuanto hay reservado de cada producto para un cliente:
//   - APARTADO abierto o listo, que no haya vencido: la mercancia esta en tienda y ya tiene dueno.
//   - CONTRA PEDIDO solo cuando ya LLEGO (LISTO): antes de eso no hay nada en el estante que reservar.
//   - Vencido, entregado, devuelto o cerrado: ya no reserva nada.
// excluirNum: al ENTREGAR un apartado, su propia reserva no cuenta contra si misma.
function apartadoPorCodigo_(ss, excluirNum) {
  var cab = ss.getSheetByName('APARTADOS'), det = ss.getSheetByName('APARTADOS_DET');
  if (!cab || !det || cab.getLastRow() < 2 || det.getLastRow() < 2) return {};
  var hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var vivos = {};
  cab.getRange(2, 1, cab.getLastRow() - 1, 12).getValues().forEach(function(r) {
    var num = String(r[0] || '').trim();
    if (!num || num === String(excluirNum || '').trim()) return;
    var tipo = String(r[2] || '').trim().toUpperCase(), est = String(r[10] || '').trim().toUpperCase();
    var reserva = tipo === 'CONTRA_PEDIDO' ? est === 'LISTO' : (est === 'ABIERTO' || est === 'LISTO');
    if (!reserva) return;
    var vence = iso_(r[11]);
    if (vence && vence < hoy) return;
    vivos[num] = true;
  });
  var out = {};
  det.getRange(2, 1, det.getLastRow() - 1, 4).getValues().forEach(function(r) {
    if (!vivos[String(r[0] || '').trim()]) return;
    var cod = String(r[1] || '').trim().toUpperCase();
    if (cod) out[cod] = (out[cod] || 0) + (Number(r[3]) || 0);
  });
  return out;
}

// v27.3 — fecha y hora del ULTIMO conteo de cada codigo, segun la hoja CONTEOS.
function fechasDeConteos_(ss) {
  var out = {}, ct = ss.getSheetByName('CONTEOS');
  if (!ct || ct.getLastRow() < 2) return out;
  ct.getRange(2, 1, ct.getLastRow() - 1, 3).getValues().forEach(function(r) {
    var k = String(r[2] || '').trim().toUpperCase(); if (!k) return;
    var iso = iso_(r[0]); if (!iso) return;
    var h = esFecha_(r[1]) ? horaTexto_(r[1]) : String(r[1] || ''), m = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(String(h || '').toLowerCase()), hh = 0, mi = 0;
    if (m) { hh = Number(m[1]); mi = Number(m[2]); if (m[3] === 'p' && hh !== 12) hh += 12; if (m[3] === 'a' && hh === 12) hh = 0; }
    var d = Utilities.parseDate(iso + ' ' + pad2_(hh) + ':' + pad2_(mi), TZ_VE, 'yyyy-MM-dd HH:mm');
    if (!out[k] || d.getTime() >= out[k].getTime()) out[k] = d;
  });
  return out;
}

// codigo: un codigo, una lista de codigos, o vacio para todos.
function calcularStock_(ss, codigo, excluirApartado) {
  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  if (!sh || sh.getLastRow() < 3) return {ok:true, productos:[]};
  var n = sh.getLastRow() - 2;
  var vals = sh.getRange(3, 1, n, 16).getValues();
  var filtros = {}, hayFiltro = false;
  (Array.isArray(codigo) ? codigo : [codigo]).forEach(function(c) {
    var k = String(c || '').trim().toUpperCase();
    if (k) { filtros[k] = true; hayFiltro = true; }
  });
  var apartado = apartadoPorCodigo_(ss, excluirApartado);

  // v27.3 — CONTEO SIN FECHA. En 10 productos la celda FECHA_CONTEO (P) quedo vacia aunque el conteo (O)
  // seguia ahi: alguien borro esa celda en la hoja. Sin fecha el producto salia "sin conteo" y Reinaldo lo
  // volvia a contar. Si pasa, la fecha se toma del ultimo registro de ese producto en CONTEOS.
  var faltaFecha = vals.some(function(r) {
    return String(r[0] || '').trim() && r[COL_STK - 1] !== '' && r[COL_STK - 1] !== null && !r[COL_STK_FECHA - 1];
  });
  if (faltaFecha) {
    var fc = fechasDeConteos_(ss);
    vals.forEach(function(r) {
      var k = String(r[0] || '').trim().toUpperCase();
      if (k && r[COL_STK - 1] !== '' && r[COL_STK - 1] !== null && !r[COL_STK_FECHA - 1] && fc[k]) r[COL_STK_FECHA - 1] = fc[k];
    });
  }

  var desde = {}, modoInv = modoInventario_(ss);
  var DESDE_SIEMPRE = '0000-01-01 00:00';
  vals.forEach(function(r) {
    var cod = String(r[0] || '').trim().toUpperCase();
    var v = r[COL_STK_FECHA - 1];
    if (!cod) return;
    if (hayFiltro && !filtros[cod]) return;      // v27: con filtro, solo se recorren esos movimientos
    // v28.34 — sin conteo: se miran todos sus movimientos. En NORMAL son su stock (nacio en 0); en TRANSICION solo
    // se informan (cuanto se ha vendido y comprado) y el stock sigue sin saberse.
    var sinC = r[COL_STK - 1] === '' || r[COL_STK - 1] === null;
    if (!v || sinC) { if (sinC && !desde[cod]) desde[cod] = DESDE_SIEMPRE; return; }
    // La celda del conteo guarda fecha y hora: ese es el corte exacto
    desde[cod] = esFecha_(v) ? Utilities.formatDate(v, TZ_VE, 'yyyy-MM-dd HH:mm') : (iso_(v) ? iso_(v) + ' 00:00' : '');
    if (!desde[cod]) delete desde[cod];
  });
  var mov = movimientosDesde_(ss, desde);

  var out = [];
  vals.forEach(function(r) {
    var cod = String(r[0] || '').trim().toUpperCase();
    if (!cod) return;
    if (hayFiltro && !filtros[cod]) return;
    var contado = r[COL_STK - 1], fecha = iso_(r[COL_STK_FECHA - 1]);
    var corte = desde[cod] || '';
    var tiene = fecha && contado !== '' && contado !== null;
    var m = mov[cod] || {vendido:0, comprado:0};
    var alta = !tiene && modoInv.modo === 'NORMAL';                 // v28.34: creado despues del cierre, nace en 0
    if (alta) { contado = 0; corte = DESDE_SIEMPRE; }
    var stk = (tiene || alta) ? (Number(contado) || 0) + m.comprado - m.vendido - (m.consumido || 0) : null;
    var ap = apartado[cod] || 0;
    out.push({codigo:String(r[0] || '').trim(), producto:String(r[2] || '').trim(), categoria:String(r[3] || '').trim(),
              costo:Number(r[7]) || 0, precio:Number(r[8]) || 0,
              contado:(tiene || alta) ? Number(contado) || 0 : null, fechaConteo:tiene ? fecha : '', corteConteo:tiene ? corte : '',
              origen:tiene ? 'CONTEO' : (alta ? 'ALTA' : ''),         // v28.34
              revisar:stk !== null && stk < 0,                       // v28.34: stock negativo = hay que recontar
              vendido:m.vendido, comprado:m.comprado, consumido:m.consumido || 0,
              stock:stk,
              apartado:ap,                                         // v27
              disponible:stk === null ? null : stk - ap});         // v27: sin conteo no se sabe, no se inventa
  });
  return {ok:true, productos:out, modoInventario:modoInv.modo, cierreInventario:modoInv.cierre};
}

// v28.34 — MODO DE INVENTARIO. CONFIG B22 = TRANSICION (vacio) o NORMAL; B23 = fecha y hora del cierre.
//   TRANSICION: arranque de una tienda. Los productos del catalogo que nadie ha contado salen "sin conteo" y van a la
//     cola de conteo inicial. Lo que entra por compra arranca con lo recibido (v28.33).
//   NORMAL: ya no existe "sin conteo". Todo producto tiene stock: si no tiene conteo es porque se creo despues del
//     cierre, y nace en 0 (suma lo comprado y resta lo vendido desde siempre). Contar es siempre RECUENTO.
//   El paso de uno a otro lo hace un socio con cerrar_transicion: los que quedan sin contar pasan a 0 en esa fecha.
var CFG_MODO_INV = 'B22', CFG_CIERRE_INV = 'B23';
var MODO_INV_CACHE_ = null;
function modoInventario_(ss) {
  if (MODO_INV_CACHE_) return MODO_INV_CACHE_;
  var modo = 'TRANSICION', cierre = '';
  try {
    var cfg = ss.getSheetByName('CONFIG');
    if (cfg) {
      var v = cfg.getRange(CFG_MODO_INV + ':' + CFG_CIERRE_INV).getValues();
      if (String(v[0][0] || '').trim().toUpperCase() === 'NORMAL') modo = 'NORMAL';
      var f = v[1][0];
      cierre = esFecha_(f) ? Utilities.formatDate(f, TZ_VE, 'yyyy-MM-dd HH:mm') : String(f || '');
    }
  } catch (e) {}
  MODO_INV_CACHE_ = {modo:modo, cierre:cierre};
  return MODO_INV_CACHE_;
}
function cerrarTransicion_(ss, d, quien) {
  if (String(d.confirmar || '').trim().toUpperCase() !== 'CERRAR') throw rechazo_('Para cerrar la transicion escribe CERRAR');
  var actual = modoInventario_(ss);
  if (actual.modo === 'NORMAL') return {ok:true, tipo:'cerrar_transicion', repetida:true, cierre:actual.cierre, productos:0};
  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  if (!sh || sh.getLastRow() < 3) throw rechazo_('No hay productos');
  var n = sh.getLastRow() - 2, ahora = new Date();
  var vals = sh.getRange(3, 1, n, COL_STK_FECHA).getValues();
  var op = sh.getRange(3, COL_STK, n, 2).getValues();
  var visto = {}, filas = [], quienN = (quien && quien.nombre) || d.quien || '';
  var hora = Utilities.formatDate(ahora, TZ_VE, 'HH:mm');
  vals.forEach(function(r, i) {
    var k = String(r[0] || '').trim().toUpperCase();
    if (!k || visto[k]) return;
    visto[k] = true;
    if (r[COL_STK - 1] !== '' && r[COL_STK - 1] !== null) return;      // ya tiene conteo
    op[i][0] = 0; op[i][1] = ahora;
    filas.push([ahora, hora, String(r[0]).trim(), String(r[2] || ''), 0, '', '', 'CIERRE_TRANSICION', quienN, 'INICIAL', '', '', '', '',
                'Fin de la etapa de conteos iniciales: no se habia contado, queda en 0 desde el cierre']);
  });
  if (filas.length) {
    sh.getRange(3, COL_STK, n, 2).setValues(op);
    sh.getRange(3, COL_STK_FECHA, n, 1).setNumberFormat('dd/MM/yyyy HH:mm');
    var ct = hojaAp_(ss, 'CONTEOS', ['FECHA','HORA','CODIGO','PRODUCTO','CONTADO','ESPERADO','DIFERENCIA','TIPO',
      'CONTADO_POR','ESTADO','CAUSA','PENALIDAD_USD','REVISADO_POR','FECHA_REVISION','NOTAS']);
    var r0 = ct.getLastRow() + 1;
    asegurarFilas_(ct, r0 + filas.length - 1);
    ct.getRange(r0, 1, filas.length, filas[0].length).setValues(filas);
    ct.getRange(r0, 1, filas.length, 1).setNumberFormat('dd/MM/yyyy');
  }
  var cfg = ss.getSheetByName('CONFIG');
  cfg.getRange('A22:C23').setValues([['INVENTARIO_MODO', 'NORMAL', 'TRANSICION = conteos iniciales; NORMAL = todo producto tiene stock'],
                                     ['INVENTARIO_CIERRE', ahora, 'Cierre de la transicion por ' + quienN]]);
  cfg.getRange(CFG_CIERRE_INV).setNumberFormat('dd/MM/yyyy HH:mm');
  MODO_INV_CACHE_ = null;
  return {ok:true, tipo:'cerrar_transicion', repetida:false, productos:filas.length,
          cierre:Utilities.formatDate(ahora, TZ_VE, 'yyyy-MM-dd HH:mm')};
}

function guardarConteo_(ss, d) {
  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  var fila = filaProducto_(sh, d.codigo);
  if (!fila) throw new Error('No se encontro el producto ' + d.codigo);

  var est = calcularStock_(ss, d.codigo);
  var p = (est.productos || [])[0] || {};
  var esperado = p.stock;                      // null si nunca se habia contado
  var contado = Number(d.contado);
  if (!(contado >= 0)) throw new Error('Cantidad invalida');
  var primero = esperado === null || esperado === undefined;
  var dif = primero ? 0 : contado - esperado;

  sh.getRange(fila, COL_STK).setValue(contado);
  sh.getRange(fila, COL_STK_FECHA).setValue(new Date());
  sh.getRange(fila, COL_STK_FECHA).setNumberFormat('dd/MM/yyyy HH:mm');

  var ct = hojaAp_(ss, 'CONTEOS', ['FECHA','HORA','CODIGO','PRODUCTO','CONTADO','ESPERADO','DIFERENCIA','TIPO',
    'CONTADO_POR','ESTADO','CAUSA','PENALIDAD_USD','REVISADO_POR','FECHA_REVISION','NOTAS']);
  var estado = primero ? 'INICIAL' : (dif === 0 ? 'OK' : 'PENDIENTE');
  ct.appendRow([fechaVE_(d.fecha), d.hora || '', p.codigo || d.codigo, p.producto || '', contado,
                primero ? '' : esperado, primero ? '' : dif, primero ? 'INICIAL' : 'RECUENTO',
                d.contadoPor || '', estado, '', '', '', '', d.notas || '']);
  formatoFecha_(ct, ct.getLastRow(), 1);

  return {ok:true, tipo:'conteo', codigo:p.codigo || d.codigo, producto:p.producto || '', contado:contado,
          esperado:primero ? null : esperado, diferencia:primero ? null : dif, primero:primero,
          valorDiferencia:primero ? 0 : round2_(dif * (Number(p.costo) || 0))};
}

// Diferencias pendientes de revision, para Gerencia
function conteosPendientes_(ss) {
  var ct = ss.getSheetByName('CONTEOS');
  if (!ct || ct.getLastRow() < 2) return {ok:true, conteos:[]};
  var rows = ct.getRange(2, 1, ct.getLastRow() - 1, 15).getValues();
  var out = [];
  rows.forEach(function(r, i) {
    if (String(r[9]) !== 'PENDIENTE') return;
    out.push({fila:i + 2, fecha:fmtFecha_(r[0]), hora:String(r[1] || ''), codigo:String(r[2] || ''), producto:String(r[3] || ''),
              contado:Number(r[4]) || 0, esperado:Number(r[5]) || 0, diferencia:Number(r[6]) || 0,
              contadoPor:String(r[8] || ''), notas:String(r[14] || '')});
  });
  out.sort(function(a, b) { return Math.abs(b.diferencia) - Math.abs(a.diferencia); });
  return {ok:true, conteos:out};
}

function resolverConteo_(ss, d) {
  var ct = ss.getSheetByName('CONTEOS');
  if (!ct) throw new Error('No hay conteos');
  var fila = Number(d.fila) || 0;
  if (fila < 2) throw new Error('Fila invalida');
  ct.getRange(fila, 10).setValue('REVISADO');
  ct.getRange(fila, 11).setValue(d.causa || '');
  ct.getRange(fila, 12).setValue(Number(d.penalidad) || 0);
  ct.getRange(fila, 13).setValue(d.revisadoPor || '');
  ct.getRange(fila, 14).setValue(new Date());
  formatoFecha_(ct, fila, 14);
  if (d.notas) ct.getRange(fila, 15).setValue(String(ct.getRange(fila, 15).getValue() || '') + ' ' + d.notas);
}

// ============================================================
// COSTEO DE COMPRAS Y CUENTAS POR PAGAR (v18)
// ============================================================
// COMPRAS suma: O CONDICION, P DIAS_CREDITO, Q VENCE, R METODO, S BANCO
// CXP_MOV: A FECHA, B HORA, C PROVEEDOR, D TIPO (CARGO|ABONO), E ID_COMPRA, F FACTURA, G MONTO_USD,
//          H MONEDA, I MONTO_PAGADO, J TASA, K METODO, L BANCO, M REGISTRADO_POR, N NOTAS
function listaCompras_(ss, estado) {
  var sh = ss.getSheetByName('COMPRAS');
  if (!sh || sh.getLastRow() < 2) return {ok:true, compras:[]};
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 19).getValues();

  var det = {};
  var dt = ss.getSheetByName('COMPRAS_DETALLE');
  if (dt && dt.getLastRow() >= 2) {
    dt.getRange(2, 1, dt.getLastRow() - 1, 10).getValues().forEach(function(r) {
      var id = String(r[0] || '');
      (det[id] = det[id] || []).push({codigo:String(r[3] || ''), producto:String(r[4] || ''),
        cantidad:Number(r[5]) || 0, costo:Number(r[6]) || 0, nuevo:String(r[8] || '') === 'SI'});
    });
  }
  // v28.29 — REFERENCIA PARA COSTEAR. Por cada codigo: el ultimo costo unitario pagado en una compra YA costeada
  // (con su fecha y proveedor) y el costo y precio vigentes en LISTA DE PRODUCTOS. La app los propone como
  // sugerencia; si el proveedor no cambio el precio, costear es confirmar. Solo se arma para las pendientes.
  var ref = {};
  if (estado === 'PENDIENTE COSTO') {
    var estadoDe = {};
    rows.forEach(function(r) { estadoDe[String(r[0] || '')] = {est:String(r[8] || ''), fecha:r[1], prov:String(r[3] || '')}; });
    Object.keys(det).forEach(function(idC) {
      var ec = estadoDe[idC];
      if (!ec || ec.est !== 'COSTEADA') return;
      det[idC].forEach(function(l) {
        var k = l.codigo.trim().toUpperCase();
        if (!k || !(l.costo > 0)) return;
        var t = esFecha_(ec.fecha) ? ec.fecha.getTime() : 0;
        if (!ref[k] || t >= ref[k].t) ref[k] = {t:t, costoAnt:l.costo, fechaAnt:fmtFecha_(ec.fecha), provAnt:ec.prov};
      });
    });
    var shP = ss.getSheetByName('LISTA DE PRODUCTOS');
    if (shP && shP.getLastRow() >= 3) {
      shP.getRange(3, 1, shP.getLastRow() - 2, 9).getValues().forEach(function(r) {
        var k = String(r[0] || '').trim().toUpperCase();
        if (!k) return;
        ref[k] = ref[k] || {};
        ref[k].costoSis = Number(r[COL_COSTO_FINAL - 1]) || 0;
        ref[k].precioSis = Number(r[8]) || 0;
      });
    }
  }
  var out = [];
  rows.forEach(function(r, i) {
    var est = String(r[8] || '');
    if (estado && est !== estado) return;
    var id = String(r[0] || '');
    if (estado === 'PENDIENTE COSTO') (det[id] || []).forEach(function(l) {
      var x = ref[l.codigo.trim().toUpperCase()];
      if (!x) return;
      l.costoAnt = x.costoAnt || 0; l.fechaAnt = x.fechaAnt || ''; l.provAnt = x.provAnt || '';
      l.costoSis = x.costoSis || 0; l.precioSis = x.precioSis || 0;
    });
    out.push({fila:i + 2, id:id, fecha:fmtFecha_(r[1]), proveedor:String(r[3] || ''), factura:String(r[4] || ''),
              recibidoPor:String(r[5] || ''), lineas:Number(r[6]) || 0, unidades:Number(r[7]) || 0, estado:est,
              costoTotal:Number(r[9]) || 0, foto:String(r[10] || ''), notas:String(r[11] || ''),
              condicion:String(r[14] || ''), dias:Number(r[15]) || 0, vence:r[16] ? fmtFecha_(r[16]) : '',
              productos:det[id] || []});
  });
  out.sort(function(a, b) { return b.fila - a.fila; });
  return {ok:true, compras:out};
}

function costearCompra_(ss, d) {
  var lineas = d.lineas || [];
  if (!lineas.length) throw new Error('Costeo sin lineas');
  var sh = ss.getSheetByName('COMPRAS');
  var fila = Number(d.fila) || 0;
  if (!fila || String(sh.getRange(fila, 1).getValue()) !== String(d.id)) {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    fila = 0;
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(d.id)) { fila = i + 2; break; }
  }
  if (!fila) throw new Error('No se encontro la compra ' + d.id);
  var estadoActual = String(sh.getRange(fila, 9).getValue() || '');
  if (estadoActual === 'COSTEADA') {
    // Ya se costeo antes (o se reenvio el mismo mensaje): no se duplica la deuda ni se toca el costo
    return {ok:true, tipo:'costeo', id:d.id, repetida:true, total:Number(sh.getRange(fila, 10).getValue()) || 0,
            condicion:String(sh.getRange(fila, 15).getValue() || ''),
            vence:sh.getRange(fila, 17).getValue() ? iso_(sh.getRange(fila, 17).getValue()) : '', actualizados:[]};
  }

  // v27: lo que puede hacer fallar el final se revisa ANTES de tocar nada.
  var condPrev = String(d.condicion || 'CONTADO').toUpperCase();
  var totalPrev = 0;
  lineas.forEach(function(l) { totalPrev += (Number(l.costo) || 0) * (Number(l.cantidad) || 0); });
  if (condPrev === 'CREDITO' && !(totalPrev > 0)) throw new Error('Una compra a credito necesita un total mayor que cero');
  if (condPrev === 'CREDITO' && !d.proveedor) throw new Error('Falta el proveedor');
  // v28.25 — documento del proveedor. Una app vieja no lo manda: queda en blanco (sin indicar), no se inventa.
  var docC = String(d.documento || '').toUpperCase();
  if (docC && docC !== 'NOTA' && docC !== 'FACTURA') throw new Error('Documento invalido: debe ser NOTA o FACTURA');
  var ivaC = 0;
  if (docC === 'FACTURA') {
    ivaC = (d.ivaUSD !== undefined && d.ivaUSD !== null && d.ivaUSD !== '') ? Number(d.ivaUSD) : round2_(totalPrev * 0.16);
    if (!(ivaC >= 0) || ivaC > totalPrev * 0.5) throw new Error('El IVA de la factura no cuadra con el total. Revisalo.');
    ivaC = round2_(ivaC);
  }

  // Costos en el detalle
  var dt = ss.getSheetByName('COMPRAS_DETALLE');
  var dtRows = dt.getRange(2, 1, dt.getLastRow() - 1, 10).getValues();
  // v27: si un intento anterior ya costeo estas lineas (y se cayo antes del final), el promedio del costo
  // YA se aplico: repetirlo lo correria otra vez. Esas lineas no vuelven a promediar.
  var yaPromediado = {};
  dtRows.forEach(function(r) {
    if (String(r[0]) === String(d.id) && String(r[9]).toUpperCase() === 'COSTEADA') yaPromediado[String(r[3]).trim().toUpperCase()] = true;
  });
  var total = 0;
  lineas.forEach(function(l) {
    var c = Number(l.costo) || 0, cant = Number(l.cantidad) || 0;
    total += c * cant;
    for (var i = 0; i < dtRows.length; i++) {
      if (String(dtRows[i][0]) !== String(d.id)) continue;
      if (String(dtRows[i][3]).trim().toUpperCase() !== String(l.codigo).trim().toUpperCase()) continue;
      dt.getRange(i + 2, 7).setValue(c);
      dt.getRange(i + 2, 8).setValue(c * cant);
      dt.getRange(i + 2, 10).setValue('COSTEADA');
      break;
    }
  });
  total = round2_(total);

  // Costo del producto: promedio ponderado con el stock que habia
  var lp = ss.getSheetByName('LISTA DE PRODUCTOS');
  var est = calcularStock_(ss, '');
  var porCod = {};
  (est.productos || []).forEach(function(p) { porCod[String(p.codigo).trim().toUpperCase()] = p; });
  var actualizados = [];
  lineas.forEach(function(l) {
    var f = filaProducto_(lp, l.codigo);
    if (!f) return;
    if (yaPromediado[String(l.codigo).trim().toUpperCase()]) return;
    var p = porCod[String(l.codigo).trim().toUpperCase()] || {};
    var costoViejo = Number(p.costo) || 0;
    var stockPrevio = (p.stock === null || p.stock === undefined) ? 0 : Math.max(0, Number(p.stock) - (Number(l.cantidad) || 0));
    var cant = Number(l.cantidad) || 0, costoNuevo = Number(l.costo) || 0;
    var prom = (stockPrevio > 0 && costoViejo > 0)
      ? (stockPrevio * costoViejo + cant * costoNuevo) / (stockPrevio + cant)
      : costoNuevo;
    prom = Math.round(prom * 10000) / 10000;
    lp.getRange(f, 6).setValue(prom);   // F: Costo
    lp.getRange(f, 7).setValue('');     // G: descuento, ya viene aplicado en el costo de la factura
    var precio = Number(l.precio) || 0;
    if (precio > 0) {
      lp.getRange(f, 9).setValue(precio);            // I: Precio de venta (sin IVA)
      var ref = String(lp.getRange(f, 11).getValue() || '');
      if (ref.toUpperCase().indexOf('NUEVO') >= 0) lp.getRange(f, 11).setValue('');   // K: quita "NUEVO - SIN PRECIO"
    }
    actualizados.push({codigo:l.codigo, costoAnterior:costoViejo, costoNuevo:prom, precio:precio, stockPrevio:stockPrevio});
  });

  // Cabecera
  var condicion = String(d.condicion || 'CONTADO').toUpperCase();
  var dias = Number(d.dias) || 0;
  var vence = '';
  if (condicion === 'CREDITO' && dias > 0) {
    var base = fechaVE_(d.fecha);
    var vd = esFecha_(base) ? new Date(base.getTime()) : new Date();
    vd.setDate(vd.getDate() + dias);
    vence = vd;
  }
  // v27 — auditoria #4: COSTEADA se marca AL FINAL, despues de la deuda con el proveedor. Antes se marcaba
  // primero: si algo fallaba antes de crear la deuda, el reintento veia COSTEADA, decia "ya estaba" y la
  // compra a credito quedaba sin cuenta por pagar.
  sh.getRange(fila, 10).setValue(total);
  sh.getRange(fila, 13).setValue(d.costeadoPor || '');
  sh.getRange(fila, 14).setValue(new Date());
  formatoFecha_(sh, fila, 14);
  sh.getRange(fila, 15).setValue(condicion);
  sh.getRange(fila, 16).setValue(dias);
  if (vence) { sh.getRange(fila, 17).setValue(vence); formatoFecha_(sh, fila, 17); }
  // v27: de contado, DE QUE CUENTA salio el dinero (banco = cuenta), para el flujo de caja. Si lo pago un
  // socio de su bolsillo, queda en PAGADO_POR y la tienda se lo debe, igual que con los gastos.
  sh.getRange(fila, 18).setValue(d.metodo || '');
  sh.getRange(fila, 19).setValue(d.banco || '');
  // v28.25: documento, IVA, control y total a pagar (base + IVA)
  var totalPagar = round2_(total + ivaC);
  if (sh.getMaxColumns() < 24) sh.insertColumnsAfter(sh.getMaxColumns(), 24 - sh.getMaxColumns());
  if (!String(sh.getRange(1, 21).getValue() || '').trim()) sh.getRange(1, 21, 1, 4).setValues([['DOCUMENTO','IVA_USD','N_CONTROL','TOTAL_PAGAR_USD']]);
  sh.getRange(fila, 21, 1, 4).setValues([[docC, ivaC, String(d.nControl || '').slice(0, 40), totalPagar]]);
  var pagoSocio = String(d.pagadoPor || '').trim().toUpperCase();
  if (condicion === 'CONTADO' && (pagoSocio === 'RODOLFO' || pagoSocio === 'JAVIER')) sh.getRange(fila, 20).setValue(pagoSocio);
  if (!sh.getRange(1, 18).getValue()) {
    sh.getRange(1, 15, 1, 6).setValues([['CONDICION','DIAS','VENCE','METODO_PAGO','CUENTA_PAGO','PAGADO_POR_SOCIO']]);
  }

  // Dias de credito del proveedor, para proponerlos la proxima vez
  if (dias > 0 && d.proveedor) {
    var pv = hojaProveedores_(ss);
    var pn = pv.getLastRow() - 1;
    if (pn > 0) {
      var nombres = pv.getRange(2, 1, pn, 1).getValues();
      for (var k = 0; k < nombres.length; k++) {
        if (String(nombres[k][0]).trim().toUpperCase() === String(d.proveedor).trim().toUpperCase()) {
          pv.getRange(k + 2, 7).setValue(dias);
          break;
        }
      }
    }
  }

  // A credito: nace el compromiso de pago (v27: sin duplicar si un reintento llega hasta aqui)
  if (condicion === 'CREDITO' && !cargoCxpExiste_(ss, d.id)) {
    movCxp_(ss, {fecha:d.fecha, hora:d.hora, proveedor:d.proveedor, id:d.id, factura:d.factura,
                 montoUSD:totalPagar, registradoPor:d.costeadoPor,
                 notas:'Compra a ' + dias + ' dias' + (ivaC ? ' · factura fiscal, incluye IVA ' + ivaC : '')}, 'CARGO');
  }
  // De contado pagada por un socio: la tienda le debe (sin duplicar).
  if (condicion === 'CONTADO' && (pagoSocio === 'RODOLFO' || pagoSocio === 'JAVIER') && !movSocioExiste_(ss, d.id)) {
    movSocio_(ss, {fecha:d.fecha, socio:pagoSocio, tipo:'PRESTAMO', montoUSD:totalPagar, moneda:'USD', montoPagado:totalPagar, tasa:0,
                   origen:d.id, descripcion:'Compra ' + (d.proveedor || '') + (d.factura ? ' fact. ' + d.factura : ''),
                   registradoPor:d.costeadoPor || ''});
  }
  SpreadsheetApp.flush();
  sh.getRange(fila, 9).setValue('COSTEADA');     // ultimo paso: todo lo anterior ya quedo escrito
  return {ok:true, tipo:'costeo', id:d.id, total:total, documento:docC, ivaUSD:ivaC, totalPagar:totalPagar,
          condicion:condicion, vence:vence ? iso_(vence) : '', actualizados:actualizados};
}

function cargoCxpExiste_(ss, idCompra) {
  var sh = ss.getSheetByName('CXP_MOV');
  if (!sh || sh.getLastRow() < 2) return false;
  var v = sh.getRange(2, 4, sh.getLastRow() - 1, 2).getValues();     // D TIPO, E ID_COMPRA
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).toUpperCase() === 'CARGO' && String(v[i][1]).trim() === String(idCompra).trim()) return true;
  return false;
}
function movSocioExiste_(ss, origen) {
  var sh = ss.getSheetByName('SOCIOS_MOV');
  if (!sh || sh.getLastRow() < 2) return false;
  var v = sh.getRange(2, 8, sh.getLastRow() - 1, 1).getValues();     // H ORIGEN
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === String(origen).trim()) return true;
  return false;
}

function hojaCxp_(ss) {
  return hojaAp_(ss, 'CXP_MOV', ['FECHA','HORA','PROVEEDOR','TIPO','ID_COMPRA','FACTURA','MONTO_USD','MONEDA',
    'MONTO_PAGADO','TASA','METODO','BANCO','REGISTRADO_POR','NOTAS']);
}
function movCxp_(ss, d, tipo) {
  if (!d.proveedor) throw new Error('Falta el proveedor');
  var m = Number(d.montoUSD) || 0;
  if (m <= 0) throw new Error('Monto invalido');
  var sh = hojaCxp_(ss);
  sh.appendRow([fechaVE_(d.fecha), d.hora || '', d.proveedor, tipo, d.id || '', d.factura || '', m,
                d.moneda || 'USD', Number(d.montoPagado) || m, Number(d.tasa) || 0, d.metodo || '', d.banco || '',
                d.registradoPor || '', d.notas || '']);
  formatoFecha_(sh, sh.getLastRow(), 1);
}

// Saldos por proveedor, con TODAS sus facturas (pendientes y pagadas), sus pagos, foto y productos.
// v27.2 — EL PAGO SE REPARTE BIEN. Antes, un abono quedaba entero en la factura que se le asigno aunque
// fuera mayor que ella: esa factura salia "pagada de mas" y la siguiente seguia apareciendo completa
// aunque el saldo del proveedor ya era menor (INROVEN: saldo $66.55, factura 1489 por $77.05). Ahora lo
// que sobra de una factura pasa a la siguiente que vence primero.
function estadoCxp_(ss) {
  var sh = ss.getSheetByName('CXP_MOV');
  if (!sh || sh.getLastRow() < 2) return {ok:true, proveedores:[]};
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 14).getValues();

  var compra = {};
  var c = ss.getSheetByName('COMPRAS');
  if (c && c.getLastRow() >= 2) {
    c.getRange(2, 1, c.getLastRow() - 1, 19).getValues().forEach(function(r) {
      compra[String(r[0])] = {vence:r[16] ? iso_(r[16]) : '', foto:fotosOk_(r[10]), productos:[]};
    });
  }
  var cd = ss.getSheetByName('COMPRAS_DETALLE');
  if (cd && cd.getLastRow() >= 2) {
    cd.getRange(2, 1, cd.getLastRow() - 1, 8).getValues().forEach(function(r) {
      var k = String(r[0]); if (!compra[k]) return;
      compra[k].productos.push({codigo:String(r[3] || ''), producto:String(r[4] || ''), cantidad:Number(r[5]) || 0,
                                costo:Number(r[6]) || 0, total:Number(r[7]) || 0});
    });
  }
  var hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var porProv = {};
  function prov(p) { return porProv[p] || (porProv[p] = {proveedor:p, cargos:0, abonos:0, facturas:{}, movs:[], libre:0}); }
  // 1) facturas
  rows.forEach(function(r) {
    var p = String(r[2]).trim(); if (!p || String(r[3]).toUpperCase() !== 'CARGO') return;
    var o = prov(p), id = String(r[4] || ''), monto = Number(r[6]) || 0, ci = compra[id] || {};
    o.cargos += monto;
    o.facturas[id] = {id:id, factura:String(r[5] || ''), fecha:fmtFecha_(r[0]), montoUSD:monto, abonado:0,
                      vence:ci.vence || '', foto:ci.foto || '', productos:ci.productos || [], pagos:[], vencida:false};
  });
  // 2) pagos: a su factura hasta cubrirla; lo que sobre, a la bolsa del proveedor
  rows.forEach(function(r) {
    var p = String(r[2]).trim(); if (!p || String(r[3]).toUpperCase() !== 'ABONO') return;
    var o = prov(p), id = String(r[4] || ''), monto = Number(r[6]) || 0;
    o.abonos += monto;
    o.movs.push({fecha:fmtFecha_(r[0]), tipo:'ABONO', montoUSD:monto, metodo:String(r[10] || ''), banco:String(r[11] || ''), factura:String(r[5] || '')});
    var f = id && o.facturas[id];
    if (f) {
      var ap = Math.min(monto, Math.max(0, f.montoUSD - f.abonado));
      f.abonado += ap; o.libre += monto - ap;
      f.pagos.push({fecha:fmtFecha_(r[0]), montoUSD:round2_(monto), metodo:String(r[10] || ''), banco:String(r[11] || '')});
    } else {
      o.libre += monto;
    }
  });

  var out = Object.keys(porProv).map(function(k) {
    var o = porProv[k];
    o.facturas = Object.keys(o.facturas).map(function(f) { return o.facturas[f]; })
      .sort(function(a, b) { return String(a.vence || '9999').localeCompare(String(b.vence || '9999')); });
    var libre = o.libre;
    o.facturas.forEach(function(f) {                       // lo que sobro: a la que vence primero
      var falta = f.montoUSD - f.abonado;
      if (libre > 0.0001 && falta > 0) { var ap = Math.min(libre, falta); f.abonado += ap; libre -= ap; f.recibioSobrante = round2_(ap); }
      f.abonado = round2_(f.abonado);
      f.pendienteUSD = round2_(f.montoUSD - f.abonado);
      f.vencida = f.pendienteUSD > 0.009 && f.vence && f.vence < hoy;
      f.estado = f.pendienteUSD <= 0.009 ? 'PAGADA' : (f.abonado > 0 ? 'PARCIAL' : 'PENDIENTE');
    });
    o.aFavor = round2_(Math.max(0, libre));                 // pagado de mas al proveedor
    delete o.libre;
    o.saldoUSD = round2_(o.cargos - o.abonos);
    o.cargos = round2_(o.cargos); o.abonos = round2_(o.abonos);
    o.vencido = round2_(o.facturas.filter(function(f) { return f.vencida; }).reduce(function(a, f) { return a + f.pendienteUSD; }, 0));
    return o;
  }).filter(function(o) { return o.saldoUSD > 0.009 || o.movs.length || o.facturas.length; });
  out.sort(function(a, b) { return b.saldoUSD - a.saldoUSD; });
  return {ok:true, proveedores:out};
}

// v27.2 — PAGO A PROVEEDOR: con candado, sin duplicar y por factura.
// d.id = la factura que se quiere pagar (opcional). El monto va primero a esa factura hasta cubrirla y lo
// que sobre, a las demas pendientes del proveedor, la que vence primero antes. Se escribe UNA fila por
// factura tocada, todas con el mismo ID_PAGO (columna O): un reintento con el mismo ID no escribe nada.
function abonoCxp_(ss, d, quien) {
  var monto = round2_(Number(d.montoUSD));
  if (!(monto > 0) || !isFinite(monto)) throw rechazo_('Indica el monto del pago');
  if (!d.proveedor) throw rechazo_('Falta el proveedor');
  var idPago = String(d.idPago || '').trim();
  var sh = hojaCxp_(ss);
  if (!sh.getRange(1, 15).getValue()) sh.getRange(1, 15).setValue('ID_PAGO');
  if (idPago && sh.getLastRow() >= 2) {
    var ids = sh.getRange(2, 15, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === idPago) return {ok:true, tipo:'cxp_abono', repetido:true};
  }
  // v28 — el pago sale de una cuenta: metodo habilitado para salir y moneda de la cuenta. Si la pantalla no
  // manda la moneda (Gerencia v3.3), se toma la de la cuenta y el monto se expresa en ella a la tasa de trabajo.
  var cp = exigirCanal_(ss, d.metodo, d.banco, d.moneda || '', 'SALE');
  d.banco = cp.cuenta;
  if (!d.moneda || !(Number(d.montoPagado) > 0)) {
    var tasaP = Number(d.tasa) || leerConfig_(ss).tasa || 0;
    d.moneda = cp.moneda;
    d.montoPagado = cp.moneda === 'BS' ? Math.round(monto * tasaP) : monto;
    d.tasa = tasaP;
  }
  var est = estadoCxp_(ss).proveedores.filter(function(p) { return p.proveedor === String(d.proveedor).trim(); })[0];
  if (!est) throw rechazo_('No hay facturas de ' + d.proveedor);
  if (monto > est.saldoUSD + 0.05) throw rechazo_('El pago ($' + monto + ') supera lo que se le debe ($' + est.saldoUSD + ')');
  var pend = est.facturas.filter(function(f) { return f.pendienteUSD > 0.009; });
  var elegida = pend.filter(function(f) { return f.id === String(d.id || ''); });
  var orden = elegida.concat(pend.filter(function(f) { return f.id !== String(d.id || ''); }));
  var resto = monto, filas = [], ahora = new Date();
  orden.forEach(function(f) {
    if (resto <= 0.0001) return;
    var ap = round2_(Math.min(resto, f.pendienteUSD));
    if (ap <= 0) return;
    filas.push({f:f, monto:ap}); resto = round2_(resto - ap);
  });
  if (resto > 0.009 && filas.length) filas[filas.length - 1].monto = round2_(filas[filas.length - 1].monto + resto);   // centavos
  var autor = (quien && quien.nombre) || d.registradoPor || '';
  filas.forEach(function(x) {
    sh.appendRow([fechaVE_(d.fecha), d.hora || Utilities.formatDate(ahora, TZ_VE, 'HH:mm'), est.proveedor, 'ABONO', x.f.id, x.f.factura,
                  x.monto, d.moneda || 'USD', round2_((Number(d.montoPagado) || monto) * x.monto / monto), Number(d.tasa) || 0, d.metodo || '', d.banco || '',
                  autor, d.notas || '', idPago]);
    formatoFecha_(sh, sh.getLastRow(), 1);
  });
  return {ok:true, tipo:'cxp_abono', repetido:false,
          aplicado:filas.map(function(x) { return {factura:x.f.factura || x.f.id, montoUSD:x.monto}; })};
}

// ============================================================
// FACTURA ASOCIADA A UNA VENTA (v20)
// ============================================================
// Escribe el numero de factura y de control en la fila de la venta y deja constancia en FACTURAS.
// Si la venta ya tiene factura, no crea otra: devuelve la que ya tenia.
function guardarFacturaVenta_(ss, d) {
  var sh = ss.getSheetByName(SH_VENTAS);
  var v = ventaPorId_(ss, d.idVenta);
  if (!v) throw new Error('No se encontro la venta ' + (d.idVenta || '(sin id)'));

  var yaF = String(sh.getRange(v.fila, 36).getValue() || '');   // AJ FACTURA_NUM
  if (yaF) return {ok:true, tipo:'factura_venta', repetida:true, facturaNum:yaF,
                   controlNum:String(sh.getRange(v.fila, 37).getValue() || '')};

  sh.getRange(v.fila, 32).setValue(Number(d.baseUSD) || 0);        // AF
  sh.getRange(v.fila, 33).setValue(Number(d.ivaUSD) || 0);         // AG
  sh.getRange(v.fila, 34).setValue(Number(d.totalConIvaUSD) || 0); // AH
  sh.getRange(v.fila, 35).setValue(Number(d.tasaBCV) || 0);        // AI
  sh.getRange(v.fila, 36).setValue(d.facturaNum || '');            // AJ
  sh.getRange(v.fila, 37).setValue(d.controlNum || '');            // AK

  var fx = hojaAp_(ss, 'FACTURAS', ['NUM_FACTURA','NUM_CONTROL','FECHA','HORA','CLIENTE','CEDULA_RIF',
    'BASE_USD','IVA_USD','TOTAL_USD','TASA_BCV','TOTAL_BS','FORMA_PAGO','ID_VENTA','VENDEDOR','ANULADA','NOTAS']);
  fx.appendRow([d.facturaNum || '', d.controlNum || '', fechaVE_(d.fecha), d.hora || '',
    d.cliente ? d.cliente.nombre : '', d.cliente ? (d.cliente.rif || '') : '',
    Number(d.baseUSD) || 0, Number(d.ivaUSD) || 0, Number(d.totalConIvaUSD) || 0,
    Number(d.tasaBCV) || 0, Number(d.totalBS) || 0, d.formaPago || '', d.idVenta || '', d.vendedor || '', '', '']);
  formatoFecha_(fx, fx.getLastRow(), 3);
  return {ok:true, tipo:'factura_venta', facturaNum:d.facturaNum, controlNum:d.controlNum};
}


// ============================================================
// BLOQUE D (v21) — DATOS QUE ANTES SE LEIAN POR CSV PUBLICO
// ============================================================
// LISTA DE PRODUCTOS: A Codigo, B MARCA, C PRODUCTO, D Categoria, E Cant, F Costo, G descuento,
//                     H Costo Final, I Precio, J EN BS, K REF, L IMAGEN, M IMAGEN2, N IMAGEN3
// Los datos empiezan en la fila 3 (la 1 es de titulos/tasa y la 2 los encabezados).
var COL_COSTO = 6, COL_DESC = 7, COL_COSTO_FINAL = 8;

function listaProductos_(ss, conCosto) {
  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  if (!sh || sh.getLastRow() < 3) return {ok:true, tasa:leerTasa_(ss), filas:[]};
  var ancho = Math.max(sh.getLastColumn(), 14);
  var vals = sh.getRange(3, 1, sh.getLastRow() - 2, ancho).getValues();
  var filas = [];
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    if (!comoTexto_(r[2]).trim()) continue;                // sin nombre de producto no es una fila real
    var f = [];
    for (var c = 0; c < 14; c++) f.push(comoTexto_(r[c]));
    if (!conCosto) { f[COL_COSTO - 1] = ''; f[COL_DESC - 1] = ''; f[COL_COSTO_FINAL - 1] = ''; }
    f[14] = i + 3;     // fila real en la hoja (los datos empiezan en la 3). La usa boparts_fotos.html.
    filas.push(f);
  }
  return {ok:true, tasa:leerTasa_(ss), conCosto:!!conCosto, filas:filas};
}

// Una celda, como la entregaba el CSV: siempre texto. Sin esto, un codigo o una categoria numerica llega
// como number y cualquier .trim() de las pantallas revienta.
function comoTexto_(v) {
  if (v == null) return '';
  if (esFecha_(v)) return Utilities.formatDate(v, TZ_VE, 'dd/MM/yyyy');
  return String(v);
}

// Costo vigente de una lista de codigos, para congelarlo en la linea de venta.
function costosPorCodigo_(ss, codigos) {
  var out = {};
  var quiero = {};
  (codigos || []).forEach(function(c) { var k = String(c || '').trim().toUpperCase(); if (k) quiero[k] = 1; });
  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  if (!sh || sh.getLastRow() < 3) return out;
  var vals = sh.getRange(3, 1, sh.getLastRow() - 2, COL_COSTO_FINAL).getValues();
  for (var i = 0; i < vals.length; i++) {
    var k = String(vals[i][0] || '').trim().toUpperCase();
    if (!k || !quiero[k] || out[k]) continue;
    var cf = Number(vals[i][COL_COSTO_FINAL - 1]) || 0;
    out[k] = cf || Number(vals[i][COL_COSTO - 1]) || 0;    // si no hay Costo Final, sirve el Costo
  }
  return out;
}

// El catalogo de los 8 proveedores, que usa boparts_demanda.html.
function catalogoProveedores_(ss) {
  var nombres = ['CATALOGO PROVEEDORES', 'CATALOGO_PROVEEDORES', 'Catalogo Proveedores', 'CATALOGO'];
  var sh = null;
  for (var i = 0; i < nombres.length && !sh; i++) sh = ss.getSheetByName(nombres[i]);
  if (!sh) {
    // Ultimo recurso: la primera hoja cuyo nombre contenga "catalogo"
    ss.getSheets().forEach(function(s) { if (!sh && /catalogo/i.test(s.getName())) sh = s; });
  }
  if (!sh || sh.getLastRow() < 2) return {ok:false, error:'No se encontro la hoja del catalogo de proveedores'};
  var vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues()
    .map(function(r) { return r.map(comoTexto_); });
  return {ok:true, hoja:sh.getName(), filas:vals};
}

// ============================================================
// v26 — REPARAR LAS COMISIONES QUE QUEDARON CONGELADAS
// ============================================================
// Ejecuta esta funcion UNA VEZ desde el editor de Apps Script (boton Ejecutar).
//
// Desde que existe la liquidacion, toda venta a credito con aliado nacio con su comision en
// 'PENDIENTE COBRO' y NADA la sacaba de ahi cuando el cliente pagaba. Asi que hay comisiones
// ya ganadas, de notas ya cobradas, que el sistema nunca mostro como pagaderas. Desde v26 eso se
// arregla solo al registrar cada abono; esto repara lo que quedo atras.
//
// Va aparte, y a proposito: reparar datos historicos NO debe pasar dentro de una consulta. Si lo
// metieramos en la pantalla de liquidacion, nadie sabria cuando se modifico la hoja ni por que.
// Aqui se ejecuta cuando tu decides, deja el resultado en el registro y se puede correr otra vez
// sin hacer dano: una comision que ya paso a PENDIENTE no se vuelve a tocar.
//
// Solo libera comisiones de notas PAGADAS COMPLETAS. Con un abono parcial la comision sigue
// congelada: si le pagas al aliado y el cliente no termina de pagar, pierdes dos veces.
function repararComisionesCobradas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var msg;
  try {
    var todas = [];
    (estadoCxc_(ss, '') || []).forEach(function(c) {
      (c.notas || []).forEach(function(n) { todas.push(n); });
    });
    var pagadas = todas.filter(function(n) { return n.estado === 'PAGADA'; });
    var libres = liberarComisionesCobradas_(ss, todas);
    msg = 'Notas pagadas encontradas: ' + pagadas.length +
          '\nComisiones liberadas (PENDIENTE COBRO -> PENDIENTE): ' + libres +
          (libres ? '\n\nYa aparecen como cobrables en Gerencia > Liquidacion de aliados.'
                  : '\n\nNo habia ninguna congelada de una nota ya pagada.');
    Logger.log(msg);
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
  // v26.2 — el aviso va DESPUES de soltar el candado. En v26.1 estaba adentro: alert() espera a que
  // alguien toque Aceptar en la pestana de la hoja, y mientras tanto el candado seguia tomado. Toda
  // venta o abono desde los telefonos esperaba 10 s y fallaba. Paso el 23/09 al correrla por primera vez.
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}   // sin UI (ejecucion directa) no estorba
  return msg;
}

// ============================================================
// v26.2 — CONCILIACION DE SOLO LECTURA
// ============================================================
// Ejecuta conciliar() desde el editor. NO modifica ninguna hoja de datos: solo lee y deja el resultado
// en la hoja CONCILIACION (la borra y la rehace en cada corrida). Ese resultado es el que se le entrega
// al revisor externo: aqui no se decide nada, solo se listan las inconsistencias con su fila.
// Correla con la tienda quieta: si entra una venta a mitad de la lectura puede salir un falso "sin detalle".
// No toma el candado a proposito: leer seis hojas tarda, y bloquear las ventas mientras tanto es peor.
//
// El historico importado (IDs H-VTA-###) queda fuera: no tiene ID en VENTAS por diseno.
function conciliar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var H = [];
  function hallar(control, grav, det, filas) { H.push([grav, control, det, String(filas || '')]); }
  function hoja(n) { var sh = ss.getSheetByName(n); return sh && sh.getLastRow() >= 1 ? sh.getDataRange().getValues() : null; }
  function datos(F) {
    var out = []; if (!F) return out;
    for (var i = 1; i < F.length; i++) if (F[i].some(function(v) { return v !== '' && v !== null; })) out.push([i + 1, F[i]]);
    return out;
  }
  function s(v) { return String(v == null ? '' : v).trim(); }
  function n(v) { var x = Number(v); return isNaN(x) ? 0 : x; }
  function esApp(id) { return !!id && id.indexOf('H-') !== 0; }
  function minutos(h) {
    if (esFecha_(h)) return h.getHours() * 60 + h.getMinutes();
    var m = /^\s*(\d{1,2}):(\d{2})\s*([ap])?/.exec(s(h).toLowerCase());
    if (!m) return null;
    var hh = Number(m[1]), mm = Number(m[2]);
    if (m[3] === 'p' && hh !== 12) hh += 12;
    if (m[3] === 'a' && hh === 12) hh = 0;
    return hh * 60 + mm;
  }
  function usd(x) { return '$' + (Math.round(x * 100) / 100).toFixed(2); }

  var V = datos(hoja(SH_VENTAS)), D = datos(hoja(SH_DETALLE)), CX = datos(hoja(SH_CXC));
  var CO = datos(hoja('COMISIONES')), CL = hoja('CLIENTES'), CP = datos(hoja('COMPRAS')), PX = datos(hoja('CXP_MOV'));
  var CFG = hoja('CONFIG') || [];

  var ventas = {}, det = {};
  V.forEach(function(x) { var id = s(x[1][COL_ID - 1]); if (id) (ventas[id] = ventas[id] || []).push(x); });
  D.forEach(function(x) { var id = s(x[1][0]); if (esApp(id)) (det[id] = det[id] || []).push(x); });
  // v27: solo los renglones ORIGINALES de la venta. Las devoluciones y cambios se registran en el
  // detalle con el mismo ID, pero no son parte de lo que se cobro en la venta: se revisan aparte (12).
  function esOriginal(x) { var t = s(x[1][4]).toUpperCase(); return t !== 'DEVOLUCION' && t !== 'CAMBIO'; }
  function sumDet(L) { return L.filter(esOriginal).reduce(function(a, x) { return a + n(x[1][10]); }, 0); }
  function filasDe(L) { return L.map(function(x) { return x[0]; }).join(', '); }

  // 1. ID de venta repetido
  Object.keys(ventas).forEach(function(id) {
    var L = ventas[id];
    if (L.length > 1) hallar('Venta con ID repetido', 'ALTA', id + ' aparece ' + L.length + ' veces en VENTAS (notas ' +
      L.map(function(x) { return s(x[1][24]); }).join(', ') + ')', filasDe(L));
  });

  // 2. Posible duplicado con ID distinto: mismo dia, cliente, total y productos, a menos de 30 minutos.
  //    Dos ventas iguales el mismo dia son normales; un reintento duplicado cae en minutos.
  var firma = {};
  Object.keys(ventas).forEach(function(id) {
    var r = ventas[id][0][1];
    if (usdCelda_(r[5]) <= 0) return;
    var k = [iso_(r[0]), s(r[25]).toUpperCase(), usdCelda_(r[5]).toFixed(2), s(r[4]).toUpperCase()].join('|');
    (firma[k] = firma[k] || []).push({fila:ventas[id][0][0], id:id, min:minutos(r[1]), nota:s(r[24]), hora:s(r[1])});
  });
  Object.keys(firma).forEach(function(k) {
    var L = firma[k]; if (L.length < 2) return;
    var cerca = L.filter(function(a) {
      return a.min !== null && L.some(function(b) { return b !== a && b.min !== null && Math.abs(a.min - b.min) <= 30; });
    });
    if (cerca.length > 1) {
      var p = k.split('|');
      hallar('Posible venta duplicada (ID distinto)', 'ALTA', p[0] + ' · ' + (p[1] || 'sin cliente') + ' · $' + p[2] + ' · ' +
        cerca.length + ' veces: ' + cerca.map(function(x) { return 'nota ' + x.nota + ' ' + x.hora; }).join('; '),
        cerca.map(function(x) { return x.fila; }).join(', '));
    }
  });

  // 3. Venta partida: resumen con un ID y renglones con otro, mismo dia, mismo monto, mismo producto.
  //    Se empareja ANTES de listar "sin detalle" / "sin venta", porque son la misma venta y no dos problemas.
  var sinDet = {}, huerf = {}, emparejadas = {};
  Object.keys(ventas).forEach(function(id) { if (esApp(id) && !det[id]) sinDet[id] = ventas[id][0]; });
  Object.keys(det).forEach(function(id) { if (!ventas[id]) huerf[id] = det[id]; });
  Object.keys(sinDet).forEach(function(iv) {
    var fv = sinDet[iv][0], rv = sinDet[iv][1];
    var ids = Object.keys(huerf);
    for (var j = 0; j < ids.length; j++) {
      var idd = ids[j], Ld = huerf[idd];
      if (emparejadas[idd] || iso_(Ld[0][1][1]) !== iso_(rv[0])) continue;
      var prod = s(Ld[0][1][6]).toUpperCase().slice(0, 20);
      if (Math.abs(sumDet(Ld) - usdCelda_(rv[5])) <= 0.01 && prod && s(rv[4]).toUpperCase().indexOf(prod) >= 0) {
        hallar('Venta partida en dos IDs', 'MEDIA', 'nota ' + s(rv[24]) + ' (' + usd(usdCelda_(rv[5])) + ', ' + s(Ld[0][1][6]).slice(0, 30) +
          '): el resumen dice ' + iv + ' y sus renglones dicen ' + idd + '. Esta contada UNA vez pero desconectada: ' +
          'una devolucion por esa nota no encuentra los productos. NO borrar ninguna: en VENTAS_DETALLE fila ' + filasDe(Ld) +
          ' poner ID_VENTA=' + iv + ' y NOTA_NUM=' + s(rv[24]) + '.', 'VENTAS ' + fv + ' / DETALLE ' + filasDe(Ld));
        emparejadas[idd] = true; delete sinDet[iv]; break;
      }
    }
  });
  Object.keys(sinDet).forEach(function(id) {
    var r = sinDet[id][1];
    hallar('Venta sin detalle', 'ALTA', id + ' nota ' + s(r[24]) + ' del ' + iso_(r[0]) + ' (' + usd(usdCelda_(r[5])) +
      '): no tiene renglones. No descuenta stock ni tiene utilidad calculable.', sinDet[id][0]);
  });
  Object.keys(huerf).forEach(function(id) {
    if (emparejadas[id]) return;
    var L = huerf[id];
    hallar('Detalle sin venta', 'ALTA', id + ': ' + L.length + ' renglon(es), ' + usd(sumDet(L)) + ', pero la venta no existe en ' +
      'VENTAS. Siguen descontando stock y sumando utilidad. ' +
      L.slice(0, 3).map(function(x) { return s(x[1][6]).slice(0, 30) + ' x' + s(x[1][7]); }).join('; '), filasDe(L));
  });

  // 4. Renglon repetido dentro de una misma venta
  Object.keys(det).forEach(function(id) {
    if (!ventas[id]) return;
    var c = {};
    det[id].filter(esOriginal).forEach(function(x) { var k = s(x[1][5]).toUpperCase() + ' x' + n(x[1][7]); c[k] = (c[k] || 0) + 1; });
    var rep = Object.keys(c).filter(function(k) { return c[k] > 1; });
    if (rep.length) hallar('Renglon repetido en una venta', 'MEDIA', id + ': ' +
      rep.map(function(k) { return k + ' aparece ' + c[k] + ' veces'; }).join('; '), filasDe(det[id]));
  });

  // 5. Detalle que no cuadra con el total. Sin IVA ~100%; con IVA 16% ~86%. Fuera de 80-105% no lo explica el IVA.
  Object.keys(ventas).forEach(function(id) {
    if (!esApp(id) || !det[id]) return;
    var r = ventas[id][0][1], tv = usdCelda_(r[5]), td = sumDet(det[id]);
    if (tv <= 0) return;
    var q = td / tv;
    if (q > 1.05 || q < 0.80) hallar('Detalle no cuadra con la venta', q >= 1.5 ? 'ALTA' : 'MEDIA', id + ' nota ' + s(r[24]) +
      ': venta ' + usd(tv) + ', renglones suman ' + usd(td) + ' (' + Math.round(q * 100) + '%)', ventas[id][0][0]);
  });

  // 6. Notas repetidas y notas faltantes
  var notas = {};
  Object.keys(ventas).forEach(function(id) {
    if (!esApp(id)) return;
    ventas[id].forEach(function(x) { var k = s(x[1][24]); if (k) (notas[k] = notas[k] || {})[id] = x[0]; });
  });
  Object.keys(notas).forEach(function(k) {
    var ids = Object.keys(notas[k]);
    if (ids.length > 1) hallar('Nota repetida', 'ALTA', 'nota ' + k + ' usada por ' + ids.length + ' ventas: ' + ids.join(', '),
      ids.map(function(i) { return notas[k][i]; }).join(', '));
  });
  var nums = Object.keys(notas).map(Number).filter(function(x) { return x > 0; }).sort(function(a, b) { return a - b; });
  if (nums.length) {
    var hay = {}; nums.forEach(function(x) { hay[x] = 1; });
    var falt = [];
    for (var q2 = nums[0]; q2 <= nums[nums.length - 1]; q2++) if (!hay[q2]) falt.push(q2);
    if (falt.length) hallar('Notas faltantes en la numeracion', 'MEDIA', falt.length + ' nota(s) entre la ' + nums[0] + ' y la ' +
      nums[nums.length - 1] + ' no estan en VENTAS: ' + falt.join(', ') + '. Cada una es una venta borrada o un numero ' +
      'reservado que no llego a venta. Si se borro un duplicado, esta bien; si no, falta una venta.', 'VENTAS');
  }

  // 7. Cuentas por cobrar
  var cargos = {}, abonos = [];
  CX.forEach(function(x) {
    var t = s(x[1][4]).toUpperCase();
    if (t === 'CARGO') (cargos[s(x[1][5])] = cargos[s(x[1][5])] || []).push(x);
    else if (t === 'ABONO') abonos.push(x);
  });
  Object.keys(cargos).forEach(function(id) {
    if (id && esApp(id) && !ventas[id]) cargos[id].forEach(function(x) {
      hallar('Deuda de una venta que no existe', 'ALTA', s(x[1][2]) + ' debe ' + usd(n(x[1][7])) + ' por ' + id +
        ', pero esa venta no esta en VENTAS', x[0]);
    });
    if (cargos[id].length > 1) hallar('Deuda cargada dos veces', 'ALTA', id + ': ' + cargos[id].length + ' cargos en CXC_MOV', filasDe(cargos[id]));
  });
  Object.keys(ventas).forEach(function(id) {
    var r = ventas[id][0][1], cred = n(r[30]);
    if (!esApp(id) || cred <= 0.009) return;
    if (!cargos[id]) hallar('Venta a credito sin deuda registrada', 'ALTA', id + ' nota ' + s(r[24]) + ': ' + usd(cred) +
      ' a credito a ' + s(r[25]) + ', sin cargo en CXC_MOV', ventas[id][0][0]);
    else {
      var tc = cargos[id].reduce(function(a, x) { return a + n(x[1][7]); }, 0);
      if (Math.abs(tc - cred) > 0.05) hallar('Deuda distinta al credito de la venta', 'MEDIA', id + ' nota ' + s(r[24]) +
        ': credito ' + usd(cred) + ', cargo ' + usd(tc), ventas[id][0][0]);
    }
  });

  // 8. Abonos repetidos: por ID, y por cliente + fecha + minuto + monto
  var ida = {}, fa = {};
  abonos.forEach(function(x) {
    var r = x[1];
    if (s(r[5])) (ida[s(r[5])] = ida[s(r[5])] || []).push(x[0]);
    var k = [s(r[2]).toUpperCase(), iso_(r[0]), s(r[1]).slice(0, 5), n(r[7]).toFixed(2)].join('|');
    (fa[k] = fa[k] || []).push(x[0]);
  });
  Object.keys(ida).forEach(function(k) { if (ida[k].length > 1) hallar('Abono con ID repetido', 'ALTA', k + ' registrado ' + ida[k].length + ' veces', ida[k].join(', ')); });
  Object.keys(fa).forEach(function(k) {
    if (fa[k].length > 1) { var p = k.split('|'); hallar('Posible abono duplicado', 'ALTA', p[0] + ' el ' + p[1] + ' a las ' + p[2] + ': $' + p[3] + ', ' + fa[k].length + ' veces', fa[k].join(', ')); }
  });

  // 9. Comisiones: aliado inexistente, venta inexistente, congelada con la nota pagada
  var cab = (CL && CL[0] || []).map(function(x) { return s(x).toUpperCase(); });
  var iA = cab.indexOf('ALIADO'), iR = cab.indexOf('RIF'), aNom = {}, aCed = {};
  if (CL && iA >= 0) for (var c1 = 1; c1 < CL.length; c1++) {
    if (['SI', 'SÍ'].indexOf(s(CL[c1][iA]).toUpperCase()) < 0) continue;
    aNom[s(CL[c1][0]).toUpperCase()] = 1;
    var cd = s(CL[c1][iR]).replace(/\D/g, ''); if (cd) aCed[cd] = 1;
  }
  // Estado de cada nota calculado AQUI, con la misma regla de estadoCxc_ (abonos a las notas mas viejas primero).
  // No se llama a estadoCxc_ a proposito: esa funcion llama a completarProductos_, que ESCRIBE en CXC_MOV.
  // Una conciliacion que modifica los datos que esta revisando deja de servir como control.
  var estNota = {}, porCli = {};
  CX.forEach(function(x) {
    var r = x[1], t = s(r[4]).toUpperCase(), k = s(r[2]).toUpperCase();
    var p = porCli[k] || (porCli[k] = {c:[], a:0});
    if (t === 'CARGO') p.c.push([s(r[5]), n(r[7])]); else if (t === 'ABONO') p.a += n(r[7]);
  });
  Object.keys(porCli).forEach(function(k) {
    var resto = porCli[k].a;
    porCli[k].c.forEach(function(c) {
      var ap = Math.min(c[1], resto); resto -= ap;
      estNota[c[0]] = (c[1] - ap <= 0.009) ? 'PAGADA' : (ap > 0 ? 'PARCIAL' : 'PENDIENTE');
    });
  });
  CO.forEach(function(x) {
    var r = x[1], nom = s(r[2]), ced = s(r[12]).replace(/\D/g, ''), est = s(r[9]).toUpperCase(), id = s(r[11]);
    if (est.indexOf('PAGADA') === 0 || est.indexOf('ANULADA') === 0) return;
    if (!(ced && aCed[ced]) && !aNom[nom.toUpperCase()]) hallar('Comision de un aliado que no existe', 'MEDIA', '"' + nom + '" (' + est +
      ', Bs ' + Math.round(n(r[7])) + '): no coincide con ningun aliado de CLIENTES ni por nombre ni por cedula. No sale en Liquidacion.', x[0]);
    if (id && esApp(id) && !ventas[id]) hallar('Comision de una venta que no existe', 'MEDIA', est + ' de ' + nom + ': la venta ' + id + ' no esta en VENTAS', x[0]);
    if (est === 'PENDIENTE COBRO' && estNota[id] === 'PAGADA') hallar('Comision congelada con la nota ya pagada', 'MEDIA',
      nom + ': la nota ' + id + ' esta pagada y la comision sigue en PENDIENTE COBRO', x[0]);
  });

  // 10. Compras a credito sin cuenta por pagar
  var cxp = {};
  PX.forEach(function(x) { if (s(x[1][3]).toUpperCase() === 'CARGO') cxp[s(x[1][4])] = 1; });
  CP.forEach(function(x) {
    var r = x[1];
    if (s(r[8]).toUpperCase() === 'COSTEADA' && s(r[14]).toUpperCase() === 'CREDITO' && !cxp[s(r[0])])
      hallar('Compra a credito sin deuda con el proveedor', 'ALTA', s(r[0]) + ' de ' + s(r[3]) + ' (' + usd(n(r[9])) +
        '): costeada a credito, sin cargo en CXP_MOV', x[0]);
  });

  // 11. Facturas: numeros reservados contra registrados
  var fnum = 0;
  CFG.forEach(function(r) { if (s(r[0]).toUpperCase() === 'FACTURA_NUM') fnum = Math.round(n(r[1])); });
  var registradas = 0;
  Object.keys(ventas).forEach(function(id) { if (s(ventas[id][0][1][35])) registradas++; });
  if (fnum > registradas) hallar('Facturas numeradas sin registro', 'ALTA', 'CONFIG reservo ' + fnum + ' numero(s) de factura y hay ' +
    registradas + ' registrada(s)' + (ss.getSheetByName('FACTURAS') ? '' : ' (la hoja FACTURAS no existe)') +
    '. Cada diferencia es un PDF fiscal que pudo entregarse sin quedar en las hojas.', 'CONFIG');

  // 12. Cambios con diferencia a favor de la tienda que no se cobraron (v27)
  var DV = datos(hoja('DEVOLUCIONES'));
  DV.forEach(function(x) {
    var r = x[1], dif = n(r[9]), res = s(r[10]).toUpperCase();
    if (dif > 0.009 && res !== 'COBRO') hallar('Cambio con diferencia sin cobrar', 'MEDIA', 'devolucion ' + s(r[0]) + ' (nota ' + s(r[3]) +
      '): el cliente se llevo ' + usd(dif) + ' mas de lo que devolvio y la resolucion es "' + (res || 'vacia') + '". Si fue un descuento, esta bien.', x[0]);
  });

  // 13. El mismo numero de nota en las tres hojas (v27). La nota es lo que el cliente tiene en la mano:
  //     si VENTAS dice una y el detalle o la deuda dicen otra, buscar por nota da resultados distintos.
  Object.keys(ventas).forEach(function(id) {
    if (!esApp(id)) return;
    var r = ventas[id][0][1], nv = s(r[24]); if (!nv) return;
    var malD = (det[id] || []).filter(function(x) { return s(x[1][15]) && s(x[1][15]) !== nv; });
    var malC = (cargos[id] || []).filter(function(x) { return s(x[1][6]) && s(x[1][6]) !== nv; });
    if (malD.length || malC.length) hallar('Nota distinta entre hojas', 'MEDIA', id + ': VENTAS dice nota ' + nv +
      (malD.length ? '; el detalle dice ' + malD.map(function(x) { return s(x[1][15]); }).filter(function(v, i, a) { return a.indexOf(v) === i; }).join('/') + ' (filas ' + filasDe(malD) + ')' : '') +
      (malC.length ? '; la deuda dice ' + malC.map(function(x) { return s(x[1][6]); }).join('/') + ' (filas CXC ' + filasDe(malC) + ')' : ''), ventas[id][0][0]);
  });

  // 16. Productos (v27.3): codigo repetido, sin codigo, y conteo que perdio su fecha.
  var LP = hoja('LISTA DE PRODUCTOS') || [], porCod = {}, sinCod = [], sinFecha = [];
  for (var li = 2; li < LP.length; li++) {
    var rp = LP[li], cp = s(rp[0]).toUpperCase(), np = s(rp[2]);
    if (!np) continue;
    if (!cp || /^[\s\-_.\/]*$/.test(cp)) { sinCod.push(li + 1); continue; }
    (porCod[cp] = porCod[cp] || []).push(li + 1);
    if (rp[COL_STK - 1] !== '' && rp[COL_STK - 1] !== null && !rp[COL_STK_FECHA - 1]) sinFecha.push(li + 1);
  }
  Object.keys(porCod).forEach(function(k) {
    if (porCod[k].length > 1) hallar('Codigo repetido en LISTA DE PRODUCTOS', 'ALTA', k + ' esta en ' + porCod[k].length +
      ' filas. Solo la primera recibe conteos y costos; la otra sale siempre "sin conteo" y comparte ventas y compras.', porCod[k].join(', '));
  });
  if (sinCod.length) hallar('Producto sin codigo', 'ALTA', sinCod.length + ' producto(s) sin codigo o con "-": no se pueden contar ni costear ' +
    'por separado. Ponles un codigo propio.', sinCod.join(', '));
  if (sinFecha.length) hallar('Conteo sin fecha en LISTA DE PRODUCTOS', 'ALTA', sinFecha.length + ' producto(s) tienen el conteo pero se borro ' +
    'la FECHA_CONTEO (columna P). La app la recupera de CONTEOS, pero alguien esta editando esa columna a mano.', sinFecha.join(', '));

  // 15. Total guardado como fecha (v27.2): "6.03" leido como 6 de marzo. Suma billones en Gerencia.
  var totFecha = [];
  V.forEach(function(x) { if (esFecha_(x[1][5])) totFecha.push(x[0]); });
  if (totFecha.length) hallar('Total de venta guardado como fecha', 'ALTA', totFecha.length + ' venta(s) tienen el TOTAL_USD convertido en ' +
    'fecha por la hoja (ej. $6.03 quedo como 6 de marzo). Se corrigen con repararTotalesComoFecha() desde el editor.', totFecha.join(', '));

  // 14. Fechas (v27): dia y mes invertidos en el historico importado, y fechas en el futuro.
  var FV = hoja(SH_VENTAS) || [];
  var inv = fechasInvertidas_(FV);
  if (inv.length) {
    var tramos = [], t0 = null;
    inv.forEach(function(x) {
      if (t0 && x.fila === t0.hasta + 1) { t0.hasta = x.fila; t0.n++; }
      else { t0 = {desde:x.fila, hasta:x.fila, n:1, ej:x}; tramos.push(t0); }
    });
    hallar('Fechas con dia y mes invertidos', 'ALTA', inv.length + ' ventas del historico importado tienen el dia y el mes al reves ' +
      '(ej. fila ' + inv[0].fila + ': dice ' + inv[0].actual + ', es ' + inv[0].correcta + '). Gerencia las suma en el ' +
      'mes equivocado. Tramos: ' + tramos.map(function(t) { return t.desde === t.hasta ? String(t.desde) : t.desde + '-' + t.hasta; }).join(', ') +
      '. Se corrigen de una vez con repararFechasInvertidas() desde el editor.', 'VENTAS');
  }
  var hoyIso = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd'), futuras = [];
  for (var fi = 1; fi < FV.length; fi++) { var fz = iso_(FV[fi][0]); if (fz && fz > hoyIso) futuras.push(fi + 1); }
  var futurasSolas = futuras.filter(function(f) { return !inv.some(function(x) { return x.fila === f; }); });
  if (futurasSolas.length) hallar('Venta con fecha en el futuro', 'ALTA', futurasSolas.length + ' venta(s) con fecha posterior a hoy que no se ' +
    'explican por dia/mes invertido. Revisarlas a mano.', futurasSolas.join(', '));

  // ---------- informe ----------
  var orden = {ALTA:0, MEDIA:1};
  H.sort(function(a, b) { return (orden[a[0]] - orden[b[0]]) || a[1].localeCompare(b[1]); });
  var sh = ss.getSheetByName('CONCILIACION') || ss.insertSheet('CONCILIACION');
  sh.clear();
  var ahora = Utilities.formatDate(new Date(), TZ_VE, 'dd/MM/yyyy HH:mm');
  var alta = H.filter(function(h) { return h[0] === 'ALTA'; }).length;
  sh.getRange(1, 1, 3, 1).setValues([['CONCILIACION · ' + ahora + ' · solo lectura, no se modifico ninguna hoja'],
    [H.length + ' hallazgos: ' + alta + ' ALTA, ' + (H.length - alta) + ' MEDIA · ' + Object.keys(ventas).length +
     ' ventas con ID revisadas · ' + D.length + ' renglones · ' + CX.length + ' movimientos CXC · ' + CO.length + ' comisiones'],
    ['El historico importado (H-VTA-###) queda fuera por diseno.']]);
  sh.getRange(5, 1, 1, 4).setValues([['GRAVEDAD', 'CONTROL', 'DETALLE', 'FILAS']]).setFontWeight('bold');
  if (H.length) { asegurarFilas_(sh, 5 + H.length); sh.getRange(6, 1, H.length, 4).setValues(H); }
  sh.getRange(1, 1).setFontWeight('bold');
  sh.setColumnWidth(1, 80); sh.setColumnWidth(2, 260); sh.setColumnWidth(3, 720); sh.setColumnWidth(4, 160);
  sh.getRange(6, 3, Math.max(H.length, 1), 1).setWrap(true);
  SpreadsheetApp.flush();

  var msg = 'Conciliacion lista: ' + H.length + ' hallazgos (' + alta + ' ALTA). Estan en la hoja CONCILIACION.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

// v27 — FECHAS CON DIA Y MES INVERTIDOS. Al importar el historico, la hoja leyo "09/07/2026" (9 de julio)
// como 7 de septiembre: cuando el dia es 12 o menos, cabe como mes. Las filas quedaron guardadas como fecha
// real, solo que la equivocada, y Gerencia sumaba ventas de julio y agosto en septiembre, noviembre o
// diciembre. Como se reconocen sin adivinar:
//   - solo se miran filas del historico (sin ID de la app: la app siempre escribio bien la fecha);
//   - solo fechas guardadas como FECHA con dia <= 12 y distinto del mes (las demas no pueden estar invertidas);
//   - las filas estan en orden de llegada, asi que cada una se compara con las vecinas que NO pueden estar
//     invertidas (texto dd/mm/aaaa, dia > 12, o venta de la app). Es invertida si la fecha al reves cae entre
//     sus vecinas y la fecha como esta no. Si ninguna de las dos cae, no se toca: se revisa a mano.
function fechasInvertidas_(F) {
  // Todo con la fecha en texto ISO de Venezuela (iso_): asi la zona horaria del proyecto no corre un dia.
  function dias(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }
  function ddmm(iso) { var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  var filas = [];
  for (var i = 1; i < F.length; i++) {
    var v = F[i][0], id = String(F[i][COL_ID - 1] || '').trim();
    var iso = iso_(v);
    if (!iso) continue;
    var p = iso.split('-'), dia = +p[2], mes = +p[1];
    var candidata = esFecha_(v) && !id && dia <= 12 && dia !== mes;
    filas.push({fila:i + 1, iso:iso, candidata:candidata, alReves:p[0] + '-' + p[2] + '-' + p[1]});
  }
  var out = [];
  for (var k = 0; k < filas.length; k++) {
    var x = filas[k];
    if (!x.candidata) continue;
    var lo = null, hi = null;
    for (var a = k - 1; a >= 0; a--) if (!filas[a].candidata) { lo = dias(filas[a].iso); break; }
    for (var b = k + 1; b < filas.length; b++) if (!filas[b].candidata) { hi = dias(filas[b].iso); break; }
    var cabe = function(iso) { var d = dias(iso); return (lo === null || d >= lo - 1) && (hi === null || d <= hi + 1); };
    if (cabe(x.alReves) && !cabe(x.iso)) out.push({fila:x.fila, actual:ddmm(x.iso), correcta:ddmm(x.alReves)});
  }
  return out;
}

// Se ejecuta UNA VEZ desde el editor. Corrige las fechas que fechasInvertidas_ reconoce y deja cada cambio
// en la hoja FECHAS_CORREGIDAS (fila, fecha que tenia, fecha que quedo). Correrla otra vez no hace nada.
function repararFechasInvertidas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  var inv = [];
  try {
    var sh = ss.getSheetByName(SH_VENTAS);
    inv = fechasInvertidas_(sh.getDataRange().getValues());
    if (inv.length) {
      var reg = hojaAp_(ss, 'FECHAS_CORREGIDAS', ['CORREGIDO','HOJA','FILA','TENIA','QUEDO']);
      var ahora = new Date();
      inv.forEach(function(x) {
        sh.getRange(x.fila, 1).setValue(fechaVE_(x.correcta));      // mediodia de Venezuela, como la app
        formatoFecha_(sh, x.fila, 1);
        reg.appendRow([ahora, SH_VENTAS, x.fila, x.actual, x.correcta]);
      });
    }
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  var msg = inv.length ? inv.length + ' fechas corregidas en VENTAS. El detalle de cada una esta en la hoja FECHAS_CORREGIDAS.'
                       : 'No hay fechas invertidas: nada que corregir.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

// v27.2 — Se ejecuta UNA VEZ desde el editor. Recupera los TOTAL_USD que la hoja convirtio en fecha
// (dia.mes -> monto) y convierte a numero los que quedaron como texto ("25.00"), para que ninguno vuelva
// a confundirse. Deja constancia en TOTALES_CORREGIDOS. Correrla otra vez no hace nada.
function repararTotalesComoFecha() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  var fechas = 0, textos = 0;
  try {
    var sh = ss.getSheetByName(SH_VENTAS);
    var n = sh.getLastRow() - 1;
    if (n < 1) return 'VENTAS vacia';
    var rango = sh.getRange(2, 6, n, 1);
    var vals = rango.getValues();
    var reg = null, ahora = new Date();
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i][0];
      if (esFecha_(v)) {
        var monto = usdCelda_(v);
        reg = reg || hojaAp_(ss, 'TOTALES_CORREGIDOS', ['CORREGIDO','FILA','TENIA (fecha)','QUEDO (USD)']);
        reg.appendRow([ahora, i + 2, Utilities.formatDate(v, TZ_VE, 'dd/MM/yyyy'), monto]);
        vals[i][0] = monto; fechas++;
      } else if (typeof v === 'string' && v.trim() && !isNaN(Number(v.trim().replace(',', '.')))) {
        vals[i][0] = Number(v.trim().replace(',', '.')); textos++;
      }
    }
    if (fechas || textos) { rango.setNumberFormat('0.00'); rango.setValues(vals); }
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  var msg = fechas + ' total(es) que estaban como fecha, recuperados; ' + textos + ' convertidos de texto a numero. ' +
            (fechas ? 'El detalle esta en la hoja TOTALES_CORREGIDOS.' : '');
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

// ============================================================
// BLOQUE D (v21) — AYUDA PARA CONFIGURAR, desde el editor
// ============================================================
// Ejecuta esta funcion UNA VEZ desde el editor de Apps Script (boton Ejecutar).
// Crea la hoja USUARIOS con los tres usuarios y deja CONFIG!B15 en NO.
// Los PIN se ponen despues, a mano, en la columna PIN_NUEVO de la hoja USUARIOS.
function prepararBloqueD() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  hojaUsuarios_(ss);
  var cfg = ss.getSheetByName('CONFIG');
  if (cfg && !String(cfg.getRange('B15').getValue() || '').trim()) {
    cfg.getRange('A15').setValue('AUTH_ACTIVA');
    cfg.getRange('B15').setValue('NO');
  }
  SpreadsheetApp.flush();
  return 'Listo. Escribe los PIN en USUARIOS!D (PIN_NUEVO). CONFIG!B15 = NO (sistema abierto, como hasta hoy).';
}


// ============================================================
// BLOQUE D (v21.1) — METODOS DE PAGO Y ALIADOS, desde la hoja
// ============================================================
// Estaban escritos dentro de boparts_ventas.html. Ahi, agregar un banco o corregir la comision de un punto
// obligaba a editar el archivo y subirlo; y una comision equivocada no da error, solo calcula mal el NETO
// de cada venta sin que nadie lo note. Ahora se administran desde las hojas.
//
// METODOS_PAGO: A LABEL, B METODO, C BANCO, D MONEDA (USD/BS), E FIJO_BS, F PCT, G CREDITO (SI/NO), H ACTIVO (SI/NO)
// ALIADOS:      A ID, B NOMBRE, C NEGOCIO, D PCT, E ACTIVO (SI/NO)
//
// El orden de las filas es el orden en que salen en la pantalla de venta.

var METODOS_DEFECTO = [
  ['Efectivo USD',                  'Efectivo',       '',                            'USD', 0,    0,   'NO', 'SI'],
  ['Efectivo Bs',                   'Efectivo',       '',                            'BS',  0,    0,   'NO', 'SI'],
  ['Pago Movil Banesco',            'Pago Movil',     'Banesco',                     'BS',  0,    0,   'NO', 'SI'],
  ['Pago Movil Bancrecer',          'Pago Movil',     'Bancrecer',                   'BS',  0,    0,   'NO', 'SI'],
  ['Punto Bancamiga',               'Punto de Venta', 'Bancamiga',                   'BS',  1000, 1.5, 'NO', 'SI'],
  ['Punto Bancrecer',               'Punto de Venta', 'Bancrecer',                   'BS',  0,    0,   'NO', 'SI'],
  ['Cashea',                        'Cashea',         'Cashea',                      'BS',  0,    0,   'NO', 'SI'],
  ['CREDITO (cuenta por cobrar)',   'Credito',        '',                            'USD', 0,    0,   'SI', 'SI']
];
var ALIADOS_DEFECTO = [
  ['AL-001', 'Luis',  'Taller Diesel', 5, 'SI'],
  ['AL-002', 'David', 'Taller Motos',  5, 'SI']
];

function siNo_(v, pordefecto) {
  var s = String(v == null ? '' : v).trim().toUpperCase();
  if (!s) return !!pordefecto;
  return s === 'SI' || s === 'SÍ' || s === 'TRUE' || s === '1' || s === 'X';
}

// Devuelve la hoja si sus encabezados son los que esperamos. Si esta vacia o no existe, la crea con los
// valores de hoy. Si existe pero con OTRAS columnas (las hojas viejas que ya no lee nadie), NO se interpreta:
// devuelve null y arriba se usan los valores de siempre. Leer columnas equivocadas seria peor que no leer:
// una comision mal leida no da error, solo calcula mal el NETO de cada venta.
function hojaSemilla_(ss, nombre, encabezados, semilla) {
  var sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  if (sh.getLastRow() < 1) { sh.appendRow(encabezados); sh.setFrozenRows(1); }
  var cab = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), encabezados.length)).getValues()[0];
  var norm = function(v) { return String(v == null ? '' : v).trim().toUpperCase().replace(/[\s.]+/g, '_'); };
  for (var i = 0; i < encabezados.length; i++) {
    if (norm(cab[i]) !== norm(encabezados[i])) return null;
  }
  if (sh.getLastRow() < 2 && semilla && semilla.length) {
    sh.getRange(2, 1, semilla.length, semilla[0].length).setValues(semilla);
  }
  return sh;
}

function metodosYAliados_(ss, sentido) {
  var avisos = [];
  // v28: si la hoja CANALES sirve, los metodos salen de ahi (por cuenta y sentido). Los aliados igual.
  var desdeCanales = metodosDesdeCanales_(ss, sentido);
  var shM = hojaSemilla_(ss, 'METODOS_PAGO',
    ['LABEL','METODO','BANCO','MONEDA','FIJO_BS','PCT','CREDITO','ACTIVO'], METODOS_DEFECTO);
  if (!shM) avisos.push('La hoja METODOS_PAGO tiene otras columnas; se estan usando los metodos de siempre. ' +
                        'Encabezados que espera la app: LABEL, METODO, BANCO, MONEDA, FIJO_BS, PCT, CREDITO, ACTIVO.');
  var metodos = [];
  if (shM && shM.getLastRow() >= 2) {
    shM.getRange(2, 1, shM.getLastRow() - 1, 8).getValues().forEach(function(r) {
      var label = String(r[0] || '').trim();
      var metodo = String(r[1] || '').trim();
      var moneda = String(r[3] || '').trim().toUpperCase();
      if (!label) return;
      // Un metodo de pago real tiene METODO y MONEDA. Una nota, un titulo o cualquier texto suelto que
      // alguien deje en la hoja tiene solo la primera columna: se ignora en vez de salir en la venta.
      if (!metodo) return;
      if (moneda !== 'USD' && moneda !== 'BS') return;
      if (label.length > 60) return;                        // una etiqueta no es un parrafo
      if (!siNo_(r[7], true)) return;                       // ACTIVO vacio = activo
      metodos.push({label:label, metodo:metodo, banco:String(r[2] || '').trim(), moneda:moneda,
                    fijo:Number(r[4]) || 0, pct:Number(r[5]) || 0, credito:siNo_(r[6], false)});
    });
  }

  // v22: los aliados salen de CLIENTES (columna ALIADO = SI). La hoja ALIADOS solo se usa si todavia
  // no hay ningun cliente marcado, para que nada se rompa el dia que se instala esta version.
  var aliados = listaAliados_(ss);
  var shA = null;
  if (!aliados.length) {
    shA = hojaSemilla_(ss, 'ALIADOS', ['ID','NOMBRE','NEGOCIO','PCT','ACTIVO'], ALIADOS_DEFECTO);
    if (shA && shA.getLastRow() >= 2) {
      shA.getRange(2, 1, shA.getLastRow() - 1, 5).getValues().forEach(function(r) {
        var nom = String(r[1] || '').trim();
        if (!nom || nom.length > 60 || !(Number(r[3]) > 0)) return;   // sin porcentaje no es un aliado
        if (!siNo_(r[4], true)) return;
        aliados.push({id:String(r[0] || '').trim() || nom.toUpperCase(), nombre:nom,
                      negocio:String(r[2] || '').trim(), pct:Number(r[3]) || 0});
      });
    }
    avisos.push('Todavia no hay ningun cliente marcado como aliado; se esta usando la hoja ALIADOS. ' +
                'Marca ALIADO = SI en CLIENTES y pon su porcentaje en COMISION_PCT.');
  }

  // Si alguien deja las hojas sin una sola fila utilizable, se responde con lo de siempre en vez de
  // dejar la pantalla de venta sin metodos de pago.
  if (desdeCanales && desdeCanales.length) {
    // La fila de credito (cuenta por cobrar) no es una cuenta: se conserva de METODOS_PAGO o la de siempre.
    var cred = metodos.filter(function(m) { return m.credito; })[0] ||
               {label:'CREDITO (cuenta por cobrar)', metodo:'Credito', banco:'', moneda:'USD', fijo:0, pct:0, credito:true};
    metodos = desdeCanales.slice();
    if (String(sentido || 'entra').toLowerCase() !== 'sale') metodos.push(cred);
  }
  var deHoja = metodos.length > 0;
  if (!metodos.length) {
    metodos = METODOS_DEFECTO.map(function(r) {
      return {label:r[0], metodo:r[1], banco:r[2], moneda:r[3], fijo:r[4], pct:r[5], credito:r[6] === 'SI'};
    });
  }
  if (!aliados.length) {
    aliados = ALIADOS_DEFECTO.map(function(r) { return {id:r[0], nombre:r[1], negocio:r[2], pct:r[3]}; });
  }
  return {ok:true, metodos:metodos, aliados:aliados, deHoja:deHoja, avisos:avisos, canales:!!(desdeCanales && desdeCanales.length),
          sentido:String(sentido || 'entra').toLowerCase()};
}


// ============================================================
// LIQUIDACION DE ALIADOS (v22)
// ============================================================
// COMISIONES: A FECHA, B -, C ALIADO, D FECHA, E PRODUCTOS, F TOTAL_BS, G PCT, H COMISION_BS, I CICLO,
//             J ESTADO, K FECHA_PAGO, L ID_VENTA, M CEDULA, N COMISION_USD
var COM_ALIADO = 3, COM_BS = 8, COM_ESTADO = 10, COM_FPAGO = 11, COM_CEDULA = 13, COM_USD = 14;

// Comisiones de un aliado que TODAVIA no se le han pagado.
// 'PENDIENTE COBRO' no entra: esa venta fue a credito y el cliente aun no paga. Pagar una comision por
// plata que no entro es adelantarle dinero al aliado sin decidirlo.
function comisionesDe_(ss, nombre, cedula, tasaHoy) {
  var sh = ss.getSheetByName('COMISIONES');
  var out = {cobrables:[], porCobrar:0, totalUSD:0, aproximadas:0};
  if (!sh || sh.getLastRow() < 2) return out;
  var ced = soloDigitos_(cedula), nom = String(nombre || '').trim().toUpperCase();
  var ancho = Math.max(sh.getLastColumn(), COM_USD);
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, ancho).getValues();
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    var c2 = soloDigitos_(r[COM_CEDULA - 1]);
    var mismo = (ced && c2 && c2 === ced) || String(r[COM_ALIADO - 1] || '').trim().toUpperCase() === nom;
    if (!mismo) continue;
    var estado = String(r[COM_ESTADO - 1] || '').trim().toUpperCase();
    if (estado.indexOf('PAGADA') === 0 || estado.indexOf('ANULADA') === 0) continue;

    var usd = Number(r[COM_USD - 1]) || 0;
    var aprox = false;
    if (!usd) {                       // comision vieja, guardada solo en Bs: se convierte con la tasa de hoy
      usd = tasaHoy ? round2_((Number(r[COM_BS - 1]) || 0) / tasaHoy) : 0;
      aprox = true;
    }
    if (estado === 'PENDIENTE COBRO') { out.porCobrar += usd; continue; }
    out.cobrables.push({fila:i + 2, fecha:iso_(r[0]), producto:String(r[4] || ''), bs:Number(r[COM_BS - 1]) || 0,
                        usd:usd, aprox:aprox, idVenta:String(r[11] || '')});
    out.totalUSD += usd;
    if (aprox) out.aproximadas++;
  }
  out.totalUSD = round2_(out.totalUSD);
  out.porCobrar = round2_(out.porCobrar);
  return out;
}

// v27 — lo que debe un aliado como cliente: por su cedula primero (la cuenta ya se agrupa por cedula) y,
// si no tiene cedula, por su nombre o cualquiera de los nombres con que aparece esa cuenta.
function deudaDeAliado_(deudas, nombre, cedula) {
  var c = cuentaDeAliado_(deudas, nombre, cedula);
  // Un saldo a favor NO es deuda: si se tomara negativo, la liquidacion le pagaria de mas.
  return c ? Math.max(0, round2_(Number(c.saldoUSD) || 0)) : 0;
}
function cuentaDeAliado_(deudas, nombre, cedula) {
  var ced = soloDigitos_(cedula), nom = String(nombre || '').trim().toUpperCase();
  for (var i = 0; i < (deudas || []).length; i++) {
    if (ced && ced.length >= 5 && soloDigitos_(deudas[i].rif) === ced) return deudas[i];
  }
  for (var j = 0; j < (deudas || []).length; j++) {
    var c2 = deudas[j];
    var nombres = [c2.cliente].concat(c2.tambienComo || []).map(function(x) { return String(x).trim().toUpperCase(); });
    if (nombres.indexOf(nom) >= 0) return c2;
  }
  return null;
}

// Lo que cada aliado tiene ganado y lo que debe, para la pantalla de liquidacion.
function estadoLiquidacion_(ss) {
  var tasa = leerTasa_(ss);
  var deudas = estadoCxc_(ss, '');

  var out = [];
  listaAliados_(ss).forEach(function(a) {
    var com = comisionesDe_(ss, a.nombre, a.cedula, tasa);
    var deuda = deudaDeAliado_(deudas, a.nombre, a.cedula);
    out.push({nombre:a.nombre, cedula:a.cedula, negocio:a.negocio, pct:a.pct,
              comisiones:com.totalUSD, ventas:com.cobrables.length, porCobrar:com.porCobrar,
              aproximadas:com.aproximadas, deuda:deuda, neto:round2_(com.totalUSD - deuda)});
  });
  out.sort(function(x, y) { return y.neto - x.neto; });
  return {ok:true, tasa:tasa, aliados:out};
}

// Cierra la cuenta de un aliado: marca sus comisiones como pagadas, abona su deuda con lo ganado y
// deja constancia de lo que salio en efectivo.
function liquidarAliado_(ss, d) {
  var tasa = Number(d.tasa) || leerTasa_(ss);
  var ali = aliadoPorClave_(ss, d.aliado, d.cedula);
  if (!ali) throw new Error('No se encontro el aliado ' + (d.aliado || ''));
  if (!d.quien) throw new Error('Falta quien liquida');

  var com = comisionesDe_(ss, ali.nombre, ali.cedula, tasa);
  if (!com.cobrables.length) {
    // v28.28 — si se acaba de liquidar (la respuesta se perdio y se reintento), se dice eso: no es un error.
    var lqR = ss.getSheetByName('LIQUIDACIONES');
    if (lqR && lqR.getLastRow() >= 2) {
      var ult = lqR.getRange(2, 1, lqR.getLastRow() - 1, 17).getValues().filter(function(r) {
        return String(r[3] || '').trim().toUpperCase() === ali.nombre.trim().toUpperCase();
      }).pop();
      if (ult) {
        var hHoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd'), fU = iso_(ult[1]);
        if (fU === hHoy) return {ok:true, tipo:'liquidar_aliado', repetida:true, id:String(ult[0]), aliado:ali.nombre,
          comisiones:Number(ult[5]) || 0, ventas:Number(ult[6]) || 0, aplicado:Number(ult[7]) || 0, pagado:Number(ult[8]) || 0,
          moneda:String(ult[13] || ''), montoPagado:Number(ult[14]) || 0, banco:String(ult[15] || ult[9] || ''), hora:String(ult[2] || '')};
      }
    }
    throw new Error('Ese aliado no tiene comisiones por pagar');
  }
  // v27: con devoluciones, las comisiones pueden sumar cero o menos. Entonces no hay nada que pagar.
  if (!(com.totalUSD > 0)) throw new Error('Las comisiones de ' + ali.nombre + ' suman $' + com.totalUSD +
                                            ' (hay devoluciones que las descuentan). No hay nada que pagar.');

  var todas = estadoCxc_(ss, '');
  var cuentaDeuda = cuentaDeAliado_(todas, ali.nombre, ali.cedula);
  var deuda = deudaDeAliado_(todas, ali.nombre, ali.cedula);

  var ganado = com.totalUSD;
  var compensa = round2_(Math.min(ganado, deuda));    // lo que se le descuenta de la deuda
  var neto = round2_(ganado - compensa);              // lo que sale en efectivo o pago movil
  // v28 — si sale dinero, tiene que salir de una cuenta de la hoja CUENTAS (para el flujo de caja).
  var monPago = '', montoPag = 0, tasaPago = 0, tasaTipo = '', bancoPago = '';
  if (neto > 0.009) {
    var ctaL = cuentaPorNombre_(ss, d.banco || d.cuenta || d.metodo);
    if (!ctaL) throw rechazo_('Indica de que cuenta sale el pago (' + listaCuentas_(ss).map(function(c) { return c.cuenta; }).join(', ') + ')');
    bancoPago = ctaL.cuenta; monPago = ctaL.moneda;
    if (!d.banco) d.metodo = ctaL.cuenta;              // pantalla vieja: solo mandaba la cuenta
    // v28.27: lo que de verdad sale. En Bs se convierte con la tasa que elija el socio (trabajo, BCV u otra).
    tasaPago = Number(d.tasaPago) || (monPago === 'BS' ? tasa : 0);
    tasaTipo = String(d.tasaTipo || (monPago === 'BS' ? 'TRABAJO' : '')).toUpperCase();
    montoPag = Number(d.montoPagado) > 0 ? round2_(Number(d.montoPagado)) : (monPago === 'BS' ? round2_(neto * tasaPago) : neto);
    if (monPago === 'BS' && !(tasaPago > 0)) throw rechazo_('Falta la tasa para pagar en bolivares');
    if (monPago === 'USD' && Math.abs(montoPag - neto) > 0.05) throw rechazo_('En dolares se le pagan ' + neto + ', no ' + montoPag);
  }
  var hoy = new Date();
  var fechaHoy = Utilities.formatDate(hoy, TZ_VE, 'dd/MM/yyyy');
  var idLiq = 'LQ' + Utilities.formatDate(hoy, TZ_VE, 'yyyyMMdd-HHmmss');

  // 1. Las comisiones quedan pagadas, con su fecha y el numero de liquidacion
  var sc = ss.getSheetByName('COMISIONES');
  com.cobrables.forEach(function(c) {
    sc.getRange(c.fila, COM_ESTADO).setValue('PAGADA');
    sc.getRange(c.fila, COM_FPAGO).setValue(fechaHoy);
    sc.getRange(c.fila, 15).setValue(idLiq);          // O = LIQUIDACION
  });
  if (!sc.getRange(1, 15).getValue()) sc.getRange(1, 15).setValue('LIQUIDACION');

  // 2. Si tenia deuda, se abona con lo ganado. Metodo COMPENSACION a proposito: NO es dinero que entro.
  //    Si entrara como un cobro normal, al conciliar la caja sobraria ese monto.
  if (compensa > 0) {
    var cx = hojaCxc_(ss);
    // Mismas columnas que un abono normal: MONTO_USD en la 8. Metodo COMPENSACION y MONTO_PAGADO en 0,
    // porque no entro dinero: si entrara como cobro normal, al conciliar la caja sobraria ese monto.
    // v27: el abono va a la MISMA cuenta donde esta la deuda (su nombre y su cedula). Si se escribiera con la
    // cedula del aliado y la deuda estuviera bajo otra, la deuda no bajaria y quedaria un saldo a favor falso.
    cx.appendRow([fechaVE_(fechaHoy), Utilities.formatDate(hoy, TZ_VE, 'HH:mm'),
                  cuentaDeuda ? cuentaDeuda.cliente : ali.nombre, cuentaDeuda ? cuentaDeuda.rif : ali.cedula,
                  'ABONO', idLiq, '', compensa, 'USD', 0, tasa, 'COMPENSACION', '', 0, d.quien,
                  'Comisiones aplicadas a su deuda (liquidacion ' + idLiq + ')', '']);
    formatoFecha_(cx, cx.getLastRow(), 1);
  }

  // 3. Constancia de la liquidacion
  var lq = hojaAp_(ss, 'LIQUIDACIONES', ['ID','FECHA','HORA','ALIADO','CEDULA','COMISIONES_USD','VENTAS',
    'APLICADO_A_DEUDA_USD','PAGADO_USD','METODO','TASA','LIQUIDADO_POR','NOTAS','MONEDA','MONTO_PAGADO','BANCO','TASA_TIPO']);
  if (!String(lq.getRange(1, 14).getValue() || '').trim()) lq.getRange(1, 14, 1, 4).setValues([['MONEDA','MONTO_PAGADO','BANCO','TASA_TIPO']]);
  lq.appendRow([idLiq, fechaVE_(fechaHoy), Utilities.formatDate(hoy, TZ_VE, 'HH:mm'), ali.nombre, ali.cedula,
                ganado, com.cobrables.length, compensa, neto, neto > 0 ? (d.metodo || '') : '', tasaPago || tasa,
                d.quien, d.notas || '', monPago, montoPag || '', bancoPago, tasaTipo]);
  formatoFecha_(lq, lq.getLastRow(), 2);

  return {ok:true, tipo:'liquidar_aliado', id:idLiq, aliado:ali.nombre, comisiones:ganado,
          ventas:com.cobrables.length, aplicado:compensa, pagado:neto, moneda:monPago, montoPagado:montoPag, banco:bancoPago,
          deudaAntes:round2_(deuda), deudaDespues:round2_(deuda - compensa)};
}


// v27 — GASTO: con candado y sin duplicar. Antes no tenia ni lo uno ni lo otro: con mala senal la
// pantalla decia "reintenta", el telefono reenviaba y el gasto quedaba dos veces (y el prestamo del
// socio tambien). Ahora se busca el ID_GASTO antes de escribir; la pantalla lo conserva al reintentar.
function guardarGasto_(ss, data) {
  var shG = ss.getSheetByName('GASTOS');
  if (!shG) {
    shG = ss.insertSheet('GASTOS');
    shG.appendRow(['ID_GASTO','FECHA','HORA','CATEGORIA','DESCRIPCION','MONTO','MONEDA','TASA','MONTO_USD','MONTO_BS','METODO','BANCO','PAGADO_POR','REGISTRADO_POR','COMPROBANTE','NOTAS']);
    shG.setFrozenRows(1);
  }
  var monto = Number(data.monto), tasaG = Number(data.tasa) || 0;
  if (!(monto > 0) || !isFinite(monto)) throw new Error('Monto invalido');
  var idG = String(data.idGasto || '').trim();
  if (idG && shG.getLastRow() >= 2) {
    var ids = shG.getRange(2, 1, shG.getLastRow() - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0]).trim() === idG) return {ok:true, tipo:'gasto', repetido:true};
    }
  }
  // v28 — si el dinero sale de una cuenta de la tienda, el metodo tiene que estar habilitado para SALIR de esa
  // cuenta y la moneda es la de la cuenta. Si lo pago un socio de su bolsillo, no sale de ninguna cuenta.
  var ppV = String(data.pagadoPor || '').toUpperCase();
  if (ppV !== 'RODOLFO' && ppV !== 'JAVIER') {
    var cg = exigirCanal_(ss, data.metodo, data.banco, data.moneda, 'SALE');
    data.banco = cg.cuenta;
    data.moneda = cg.moneda;
  }
  var usd = data.moneda === 'BS' ? (tasaG ? monto / tasaG : 0) : monto;
  var bs  = data.moneda === 'BS' ? monto : monto * tasaG;
  shG.appendRow([idG, fechaVE_(data.fecha), data.hora||'', data.categoria||'', data.descripcion||'',
    monto, data.moneda||'USD', tasaG, Math.round(usd*100)/100, Math.round(bs), data.metodo||'', data.banco||'',
    data.pagadoPor||'', data.registradoPor||'', urlFotoOk_(data.comprobante) ? data.comprobante : '', data.notas||'']);
  formatoFecha_(shG, shG.getLastRow(), 2);
  // Si lo pago un socio de su bolsillo, la tienda se lo debe: PRESTAMO en la cuenta corriente del socio
  var pp = String(data.pagadoPor||'').toUpperCase();
  if (pp === 'RODOLFO' || pp === 'JAVIER') {
    movSocio_(ss, {fecha:data.fecha, socio:pp, tipo:'PRESTAMO', montoUSD:Math.round(usd*100)/100, moneda:data.moneda||'USD',
                   montoPagado:monto, tasa:tasaG, origen:idG, descripcion:(data.categoria||'') + ' - ' + (data.descripcion||''), registradoPor:data.registradoPor||''});
  }
  return {ok:true, tipo:'gasto', repetido:false};
}

// ============================================================
// v28.16 — CLASIFICACION DE PRODUCTOS: vehiculo, modelo, sistema y pieza
// ============================================================
// Una sola fuente de reglas. Code.gs las usa para etiquetar el catalogo y la demanda, y se las manda a la
// pantalla de Demanda (action=demanda_listas) para que clasifique lo que viene del catalogo de proveedores
// con la MISMA regla. Una regla es [valor, padre, expresion]. Gana la primera que calce, asi que lo mas
// especifico va arriba. Lo que el socio corrija a mano en PRODUCTO_TAGS manda sobre esto.
var TAG_VEHICULOS = ['MOTO', 'CARRO', 'CAMION', 'UNIVERSAL'];
var TAG_MODELOS = [
  // [modelo, vehiculo, expresion]
  ['CG-200',        'MOTO', 'CG[- ]?200|\\bETX\\b|\\bERK\\b'],
  ['CG-150',        'MOTO', 'CG[- ]?B?1[25]0|\\bCGB?\\b|COCHINITO'],
  ['BERA SOCIALISTA','MOTO','SOCIALISTA'],
  ['CBR',           'MOTO', '\\bCBR\\b'],
  ['NEW HORSE',     'MOTO', 'NEW HORSE'],
  ['HORSE',         'MOTO', 'HORSE|\\bEH1\\b|EMPIRE'],
  ['JORSE',         'MOTO', 'JORSE'],
  ['A150',          'MOTO', '\\bA ?150\\b'],
  ['BERA SBR',      'MOTO', '\\bSBR\\b'],
  ['BERA LEON',     'MOTO', 'LEON'],
  ['BERA BR/BRZ',   'MOTO', '\\bBRZ?\\b|\\bBR1|BERA[- ]?150|BERA ?200'],
  ['BERA (otras)',  'MOTO', '\\bBERA\\b'],
  ['EK EXPRESS',    'MOTO', 'EK ?EXPRES|EK[- ]?150|\\bEK\\b'],
  ['GY6 / SCOOTER', 'MOTO', 'GY6|CY6|SCOOTER|\\bBWS\\b|ARSEN|\\bJOG\\b'],
  ['LN',            'MOTO', '\\bLN\\b'],
  ['MD',            'MOTO', '\\bMDE?\\b|MD-|HAOJIN|\\bHJ'],
  ['OWEN / GEN',    'MOTO', 'OWEN|OVEN|\\bGEN\\b|GEN-?125'],
  ['JAGUAR',        'MOTO', 'JAGUAR'],
  ['KEEWAY',        'MOTO', 'KEEWAY'],
  ['SKYGO',         'MOTO', 'SKYGO|SKY GO'],
  ['KLR',           'MOTO', '\\bKLR\\b'],
  ['TX-200',        'MOTO', '\\bTE?X-? ?200'],
  ['AX-100',        'MOTO', '\\bS?AX ?100'],
  ['YAMAHA DT',     'MOTO', '\\bDT ?1[12]5|\\bDT\\b'],
  ['SUZUKI GN',     'MOTO', '\\bS?GN ?125|EOW'],
  ['SHINERAY',      'MOTO', 'SHINERAY|\\bSHJ'],
  ['ISUZU',         'CAMION', 'ISUZU|\\bNPR\\b|\\bNKR\\b|\\bFVR\\b|4HG1'],
  ['FORD CARGO',    'CAMION', 'FORD CARGO|CARGO 1721|\\b1721\\b|\\b4432\\b|\\b2632\\b'],
  ['FORD 7000 / CAT','CAMION','FORD 7000|KODIAK|\\bCAT\\b'],
  ['MACK',          'CAMION', '\\bMACK\\b'],
  ['CHEVROLET (carro)', 'CARRO', 'AVEO|CORSA|OPTRA|CRUZE|CAVALIER|SPARK|CHEVETTE|LUV|DIMAX|MONTANA'],
  ['TOYOTA',        'CARRO', 'COROLLA|STARLET|CAMRY|BABYCAMRY|MERU|PRADO|HILUX|TERIOS|YARIS|BURBUJA|FORTUNER|4RUNNER'],
  ['FORD (carro)',  'CARRO', 'FIESTA|FOCUS|KA\\b|EXPLORER|F-?150|ECOSPORT|FORD'],
  ['HYUNDAI / KIA', 'CARRO', 'ACCENT|GETZ|ELANTRA|TUCSON|SANTA FE|\\bRIO\\b|PICANTO|SPORTAGE|CERATO'],
  ['CHERY',         'CARRO', 'CHERY|ORINOCO|ARAUCA|TIGGO|QQ'],
  ['MITSUBISHI',    'CARRO', 'LANCER|SIGNO|MONTERO|L200|MF'],
  ['RENAULT',       'CARRO', 'LOGAN|SANDERO|CLIO|TWINGO|SYMBOL|MEGANE'],
  ['FIAT',          'CARRO', 'PALIO|SIENA|UNO\\b|FIORINO|PUNTO'],
  ['VOLKSWAGEN',    'CARRO', 'GOL\\b|JETTA|FOX\\b|BORA|PASSAT|ESCARABAJO'],
  ['GRAND VITARA',  'CARRO', 'VITARA|SWIFT|SUZUKI']
];
var TAG_SISTEMAS = ['MOTOR', 'TRANSMISION', 'FRENOS', 'ELECTRICO', 'SUSPENSION Y DIRECCION', 'ESCAPE', 'CARROCERIA',
                    'NEUMATICOS Y RINES', 'COMBUSTIBLE', 'GUAYAS Y CONTROLES', 'FILTROS', 'LUBRICANTES', 'CONSUMIBLES', 'HERRAMIENTAS',
                    'ACCESORIOS'];
var TAG_PIEZAS = [
  // [pieza, sistema, expresion]  — lo especifico primero
  ['Manguera de freno',       'FRENOS',      'MANGUERA (DE )?FRENO'],
  ['Manguera de gasolina',    'COMBUSTIBLE', 'MANGUERA (DE )?GASOLINA'],
  ['Flotante de gasolina',    'COMBUSTIBLE', 'FLOTANTE'],
  ['Filtro de combustible / gasoil', 'FILTROS', 'FILTRO (DIESEL|GASOIL)'],
  ['Selector y pata de cambio','TRANSMISION','SELECTOR|PATA DE CAMBIO|EJE DE CAMBIO|KIT TERCERA|CAJA (COMPLETA )?(DE )?VELOCIDAD|CAJA VELOCIDAD'],
  ['Pedal de arranque',       'MOTOR',       'PEDAL DE PRENDER|CREMALLERA'],
  ['Calipers y varillas',     'FRENOS',      'CALIPE|VARILLA (DE )?FRENO|MEDIA LUNA FRENO|SENSOR DE FRENO'],
  ['Tablero / velocimetro',   'ELECTRICO',   'TACOMETRO|TACÓMETRO|KILOMETRAJE|CUENTA KILOMETRO|VELOCIMETRO'],
  ['Fusibles',                'ELECTRICO',   'FUSIBLE'],
  ['Cascos',                  'ACCESORIOS',  'CASCO'],
  ['Accesorios',              'ACCESORIOS',  'CHAPALETA|DESCANSADOR|EMBLEMA|SLIDER|PORTA CELULAR|CALCOMANIA'],
  ['Correas',                 'MOTOR',       'CORREA'],
  ['Conchas de bancada',      'MOTOR',       'CONCHA (DE )?BANCADA|CONCHA BIELA'],
  ['Taquetes',                'MOTOR',       'TAQUETE'],
  ['Muñones y rotulas',       'SUSPENSION Y DIRECCION', 'MU[NÑ]ON|ROTULA|TERMINAL'],
  ['Ejes y bujes',            'SUSPENSION Y DIRECCION', '\\bEJE\\b|\\bBUJE|\\bTE (ABAJO|ARRIBA)|TEE DIRECCION|KIT RESORTE'],
  ['Parches',                 'NEUMATICOS Y RINES', 'PARCHE'],
  ['Arranque (cochinito)',    'ELECTRICO',   'COCHINITO'],
  ['Bombillos y luces',       'ELECTRICO',   'COCUYO'],
  ['Cables y conectores',     'ELECTRICO',   'INSTALACION|PORTA FUSIBLE'],
  ['Balancin',                'MOTOR',       'MARTILLO'],
  ['Piston',                  'MOTOR',       'KIT DE PISTO'],
  ['Multiple / manifold',     'MOTOR',       'MANIFOR|MULTIPLE'],
  ['Clutch / croche',         'TRANSMISION', 'CUCHARITA'],
  ['Manubrio',                'SUSPENSION Y DIRECCION', 'CONTRAPESO'],
  ['Empacaduras',             'MOTOR',       'EMPACADURA|EMPAQUE|JUNTA'],
  ['Posapie',                 'CARROCERIA',  'POSA ?PIE|PEDALIN'],
  ['Aro / anillo de escape',  'ESCAPE',      '(ARO|ANILLO|EMPACADURA) (DE )?(TUBO )?(DE )?ESCAPE|ANILLO TUBO'],
  ['Base de tubo de escape',  'ESCAPE',      'BASE (DE )?TUBO'],
  ['Tubo de escape',          'ESCAPE',      'TUBO (DE )?ESCAPE|SILENCIADOR|MOFLE|BAJANTE|RESONADOR|CONCHA TUBO'],
  ['Filtro de gasolina',      'COMBUSTIBLE', 'FILTRO (DE )?GASOLINA'],
  ['Bomba de gasolina',       'COMBUSTIBLE', 'BOMBA (DE )?GASOLINA'],
  ['Llave de gasolina',       'COMBUSTIBLE', 'LLAVE (DE )?GASOLINA|GRIFO'],
  ['Filtro de aceite',        'FILTROS',     'FILTRO (DE )?ACEITE|\\bPL-?\\d|FILTRO STARLET|FILTRO DE AVEO|CA-O'],
  ['Filtro de aire',          'FILTROS',     'FILTRO (DE )?AIRE|ELEMENTO TURBINA'],
  ['Filtro de combustible / gasoil', 'FILTROS', 'FILTRO (COMB|DE GASOIL|DE GAS OIL)|TRAMPA (DE )?AGUA|RACOR|FILTRO DE GASOIL'],
  ['Kit de arrastre',         'TRANSMISION', 'KIT (DE )?ARRASTRE'],
  ['Corona',                  'TRANSMISION', 'CORONA(?! DE)|PORTA ?CORONA'],
  ['Pinon',                   'TRANSMISION', 'PI[NÑ]ON'],
  ['Herramientas',            'HERRAMIENTAS','PICA ?CADENA|CORTA ?CADENA|REMACHADORA'],
  ['Tensor / prensa de cadena','TRANSMISION','PRENSA ?CADENA|TENSOR (DE )?CADENA(?!ILLA)|TEMPLADOR'],
  ['Cadena',                  'TRANSMISION', 'CADENA(?! ?DE ?TIEMPO)'],
  ['Clutch / croche',         'TRANSMISION', 'CROCHE|CLOCHE|CLUTCH|EMBRAGUE|CAMPANA|CROCHERA'],
  ['Caja / engranajes',       'TRANSMISION', '\\b(1RA|2DA|3RA|4TA|5TA)\\b|CAJA (DE )?CAMBIO|ENGRANAJE|TORRINTON|PEDAL (DE )?CAMBIO|PALANCA (DE )?CAMBIO'],
  ['Pastillas de freno',      'FRENOS',      'PASTILLA'],
  ['Bandas de freno',         'FRENOS',      'BANDA'],
  ['Disco de freno',          'FRENOS',      'DISCO (DE )?FRENO'],
  ['Bomba / mordaza de freno','FRENOS',      'BOMBA (DE )?FRENO|MORDAZA|CALIPER'],
  ['Pata / pedal de freno',   'FRENOS',      '(PATA|PEDAL|RESORTE).*FRENO'],
  ['Liga de freno',           'LUBRICANTES', 'LIGA (DE )?FRENO|HIBRY|DOT ?[34]'],
  ['Piston',                  'MOTOR',       'PISTON'],
  ['Anillos de piston',       'MOTOR',       'ANILLO'],
  ['Cilindro / kit cilindro', 'MOTOR',       'CILINDRO'],
  ['Valvulas',                'MOTOR',       'VALVULA'],
  ['Arbol de levas',          'MOTOR',       'ARBOL (DE )?LEVA'],
  ['Balancin',                'MOTOR',       'BALANCIN|MARTILLERA'],
  ['Cadenilla / tensor',      'MOTOR',       'CADENILLA|TENSOR|CADENA (DE )?TIEMPO|GUIA CADENILLA'],
  ['Carburador',              'MOTOR',       'CARBURADOR'],
  ['Biela / cigueñal',        'MOTOR',       'BIELA|CIGUE'],
  ['Estoperas / retenes',     'MOTOR',       'ESTOPERA|RETEN|ORING|O-RING'],
  ['Rolineras',               'MOTOR',       'ROLINERA|RODAMIENTO|BALINERA'],
  ['Bujia',                   'ELECTRICO',   'BUJIA'],
  ['CDI',                     'ELECTRICO',   '\\bCDI\\b'],
  ['Regulador / rectificador','ELECTRICO',   'REGULADOR|RECTIFICADOR'],
  ['Bobina / estator',        'ELECTRICO',   'BOBINA|EMBOBINADO|ESTATOR|MAGNETO'],
  ['Motor de arranque',       'ELECTRICO',   'ARRANQUE|AUTOMATICO|BENDIX'],
  ['Bateria',                 'ELECTRICO',   'BATERIA'],
  ['Bombillos y luces',       'ELECTRICO',   'BOMBILLO|\\bLED\\b|FARO|LUZ|EXPLORADORA|STOP'],
  ['Direccionales / flasher', 'ELECTRICO',   'DIRECCIONAL|INTERMITENTE|FLASHER|CRUCE'],
  ['Relay',                   'ELECTRICO',   'RELAY|RELE|RELEVADOR'],
  ['Suichera / interruptores','ELECTRICO',   'SUICHERA|SWITCH|INTERRUPTOR|MANDO|COMANDO'],
  ['Corneta',                 'ELECTRICO',   'CORNETA|PITO'],
  ['Cables y conectores',     'ELECTRICO',   'CABLE|CONECTOR|SOCATE|ARNES'],
  ['Amortiguadores',          'SUSPENSION Y DIRECCION', 'AMORTIGUADOR'],
  ['Barras / horquilla',      'SUSPENSION Y DIRECCION', 'BARRA|HORQUILLA|TIJERA|BASCULANTE'],
  ['Tazas de direccion',      'SUSPENSION Y DIRECCION', 'TAZA'],
  ['Manubrio',                'SUSPENSION Y DIRECCION', 'MANUBRIO'],
  ['Guaya',                   'GUAYAS Y CONTROLES', 'GUAYA'],
  ['Manillas y puños',        'GUAYAS Y CONTROLES', 'MANILLA|MANETA|PU[NÑ]O|ACELERADOR'],
  ['Caucho',                  'NEUMATICOS Y RINES', 'CAUCHO|NEUMATICO|LLANTA'],
  ['Tripa',                   'NEUMATICOS Y RINES', 'TRIPA|CAMARA'],
  ['Rin / rayos',             'NEUMATICOS Y RINES', '\\bRIN\\b|RAYOS'],
  ['Tanque',                  'CARROCERIA',  'TANQUE'],
  ['Asiento',                 'CARROCERIA',  'ASIENTO'],
  ['Guardafango',             'CARROCERIA',  'GUARDA ?FANGO|COLITA'],
  ['Posapie',                 'CARROCERIA',  'POSA ?PIE|PEDALIN|GOMA POSAPIE'],
  ['Pata de cabra / burro',   'CARROCERIA',  'BURRO|PATA (DE )?CABRA|PATA LATERAL|SOPORTE LATERAL'],
  ['Retrovisores',            'CARROCERIA',  'RETROVISOR|ESPEJO'],
  ['Plasticos y tapas',       'CARROCERIA',  'PLASTICO|TAPA|CARENAJE|PORTA ?PLACA|PARRILLA'],
  ['Aceite de motor',         'LUBRICANTES', 'ACEITE|\\d{1,2}W-?\\d{2}|SAE|LUBRICHSAMPIOMS|DIESEL 50|VALVULINA|\\bATF\\b'],
  ['Solventes',               'LUBRICANTES', 'SOLVENTE|TINNER|THINNER|KEROSEN'],
  ['Grasa',                   'LUBRICANTES', 'GRASA'],
  ['Refrigerante',            'LUBRICANTES', 'REFRIGERANTE|COOLANT'],
  ['Selladores y pegas',      'CONSUMIBLES', 'SILICON|PEGA|EPOXI|CEMENTO|FIJADOR|TEFLON|SELLADOR'],
  ['Sprays y limpiadores',    'CONSUMIBLES', 'SPRAY|LIMPIA|ANTI ?ESPICHE|SIN SPICHE|DESENGRASANTE|LUBRICANTE MULTI'],
  ['Tornilleria',             'CONSUMIBLES', 'TORNILLO|TUERCA|ARANDELA|ESPARRAGO|PERNO'],
  ['Abrazaderas y tirrajes',  'CONSUMIBLES', 'ABRAZADERA|TIRRAJE|TIRRO|CINTA|SILBATRIN|MALLA|LIGAS? (DE )?AMARRE|LIGAS CORTAS|TEIPE|MORROPACK'],
  ['Herramientas',            'HERRAMIENTAS','LLAVE|EXTRACTOR|PRENSA|PINZA|DESTORNILLADOR|JUEGO DE|HERRAMIENTA'],
  ['Limpiaparabrisas',        'CARROCERIA',  'LIMPIA ?PARABRISAS|CEPILLO']
];

// Etiqueta un nombre. categoria = la de la lista (MOTO, CARRO, CAMION, LUBRICANTES..., CONSUMIBLES).
// Devuelve {vehiculo, modelo, sistema, pieza, seguro}: seguro=false cuando no se encontro pieza (va a "revisar").
function etiquetar_(nombre, categoria) {
  var n = String(nombre || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ñ/g, 'N');
  var cat = String(categoria || '').toUpperCase();
  var out = {vehiculo:'', modelo:'', sistema:'', pieza:'', seguro:false};
  for (var i = 0; i < TAG_PIEZAS.length; i++) {
    if (new RegExp(TAG_PIEZAS[i][2]).test(n)) { out.pieza = TAG_PIEZAS[i][0]; out.sistema = TAG_PIEZAS[i][1]; out.seguro = true; break; }
  }
  var vehCat = cat === 'MOTO' || cat === 'CARRO' || cat === 'CAMION' ? cat : '';
  // Primero un modelo del mismo vehiculo que la categoria de la lista; si no hay, cualquiera (un filtro de NPR
  // puede estar cargado como CARRO).
  [true, false].forEach(function(mismo) {
    if (out.modelo) return;
    for (var j = 0; j < TAG_MODELOS.length; j++) {
      var m = TAG_MODELOS[j];
      if (mismo && vehCat && m[1] !== vehCat) continue;
      if (new RegExp(m[2]).test(n)) { out.modelo = m[0]; break; }
    }
  });
  var vehMod = out.modelo ? TAG_MODELOS.filter(function(m) { return m[0] === out.modelo; })[0][1] : '';
  out.vehiculo = vehMod || vehCat || 'UNIVERSAL';
  // Sin modelo reconocible = pieza generica (bujia D8TC, estopera por medida, cadena 428): cabe en varios.
  if (!out.modelo) { out.modelo = 'UNIVERSAL'; out.generico = true; }
  return out;
}

// ============================================================
// v28.16 — DEMANDA ESTRUCTURADA, ETIQUETAS DEL CATALOGO Y ANALISIS
// ============================================================
// DEMANDA_NO_ATENDIDA suma columnas (R..Z). Las 17 primeras no cambian: Mi dia y Rendimiento las leen.
var DEM_COLS_NUEVAS = ['CODIGO','ORIGEN','VEHICULO','MODELO','SISTEMA','PIEZA','VARIANTE','CLAVE','ID_DEMANDA'];
var DEM = {FECHA:0, HORA:1, VENDEDOR:2, PRODUCTO:3, CATEGORIA:4, CANTIDAD:5, CLI:6, TEL:7, NOTIFICAR:8, NOTAS:11,
           PROV1:12, PRECIO1:13, PROV2:14, PRECIO2:15, ESTADO:16, CODIGO:17, ORIGEN:18, VEHICULO:19, MODELO:20,
           SISTEMA:21, PIEZA:22, VARIANTE:23, CLAVE:24, ID:25};
var DEM_ESTADOS = ['PENDIENTE', 'EN PEDIDO', 'LLEGO', 'AVISADO', 'DESCARTADO', 'DUPLICADO'];
function hojaDemanda_(ss) {
  var sh = ss.getSheetByName('DEMANDA_NO_ATENDIDA');
  if (!sh) { sh = ss.insertSheet('DEMANDA_NO_ATENDIDA');
    sh.appendRow(['FECHA','HORA','VENDEDOR','PRODUCTO_SOLICITADO','CATEGORIA','CANTIDAD','CLIENTE_NOMBRE','CLIENTE_TEL','NOTIFICAR',
                  'FOTO1','FOTO2','NOTAS','PROVEEDOR_SUGERIDO','PRECIO1','PROVEEDOR2','PRECIO2','ESTADO']); }
  try {
    var cab = sh.getRange(1, 14, 1, 13).getValues()[0];
    var falta = ['PRECIO1','PROVEEDOR2','PRECIO2','ESTADO'].concat(DEM_COLS_NUEVAS);
    for (var i = 0; i < falta.length; i++) if (!String(cab[i] || '').trim()) sh.getRange(1, 14 + i).setValue(falta[i]);
  } catch (e) {}
  return sh;
}
// La clave agrupa las solicitudes de lo mismo: por codigo si es de la lista; si no, pieza + variante + modelo.
function claveDemanda_(d) {
  if (String(d.codigo || '').trim()) return 'COD:' + String(d.codigo).trim().toUpperCase();
  var p = [d.pieza, d.variante, d.modelo].map(function(x) { return String(x || '').trim().toUpperCase().replace(/\s+/g, ' '); });
  if (!p[0]) return 'TXT:' + String(d.producto || '').trim().toUpperCase().replace(/\s+/g, ' ');
  return p.join('|');
}

// Etiquetas del catalogo. PRODUCTO_TAGS es la hoja para revisarlas: se crea sola con las reglas la primera vez y
// cada producto nuevo se agrega solo. Lo que este en la hoja manda. Para corregir: cambia vehiculo, modelo,
// sistema o pieza y pon MANUAL en FUENTE (asi reetiquetarCatalogo no lo pisa si un dia mejoran las reglas).
function tagsCatalogo_(ss) {
  var out = {}, orden = [];
  var lp = ss.getSheetByName('LISTA DE PRODUCTOS');
  if (lp && lp.getLastRow() >= 3) {
    lp.getRange(3, 1, lp.getLastRow() - 2, 4).getValues().forEach(function(r) {
      var cod = String(r[0] || '').trim(); if (!cod || !String(r[2] || '').trim()) return;
      var t = etiquetar_(r[2], r[3]), k = cod.toUpperCase();
      if (out[k]) return;
      out[k] = {codigo:cod, vehiculo:t.vehiculo, modelo:t.modelo, sistema:t.sistema, pieza:t.pieza, producto:String(r[2]).trim(),
                fuente:!t.pieza ? 'REVISAR' : (t.generico ? 'AUTO (generico)' : 'AUTO'), enHoja:false};
      orden.push(k);
    });
  }
  var pt = ss.getSheetByName('PRODUCTO_TAGS');
  if (!pt) { pt = ss.insertSheet('PRODUCTO_TAGS'); pt.appendRow(['CODIGO','PRODUCTO','VEHICULO','MODELO','SISTEMA','PIEZA','FUENTE']); pt.setFrozenRows(1); }
  if (pt.getLastRow() >= 2) {
    pt.getRange(2, 1, pt.getLastRow() - 1, 7).getValues().forEach(function(r) {
      var k = String(r[0] || '').trim().toUpperCase(); if (!k || !out[k]) return;
      out[k].vehiculo = String(r[2] || '').trim() || out[k].vehiculo; out[k].modelo = String(r[3] || '').trim() || out[k].modelo;
      out[k].sistema = String(r[4] || '').trim() || out[k].sistema; out[k].pieza = String(r[5] || '').trim() || out[k].pieza;
      out[k].fuente = String(r[6] || '').trim(); out[k].enHoja = true;
    });
  }
  var faltan = orden.filter(function(k) { return !out[k].enHoja; });
  if (faltan.length) {
    try {
      var ini = pt.getLastRow() + 1;
      asegurarFilas_(pt, ini + faltan.length - 1);
      pt.getRange(ini, 1, faltan.length, 7).setValues(faltan.map(function(k) { var t = out[k];
        return [t.codigo, t.producto, t.vehiculo, t.modelo, t.sistema, t.pieza, t.fuente]; }));
    } catch (eT) {}
  }
  return out;
}
// Ejecutar a mano si se mejoran las reglas: rehace las filas AUTO/REVISAR y respeta las que digan otra cosa (MANUAL).
function reetiquetarCatalogo() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), pt = ss.getSheetByName('PRODUCTO_TAGS');
  if (!pt || pt.getLastRow() < 2) { tagsCatalogo_(ss); return 'Hoja creada'; }
  var lp = ss.getSheetByName('LISTA DE PRODUCTOS'), cat = {};
  lp.getRange(3, 1, lp.getLastRow() - 2, 4).getValues().forEach(function(r) { cat[String(r[0] || '').trim().toUpperCase()] = r; });
  var vals = pt.getRange(2, 1, pt.getLastRow() - 1, 7).getValues(), n = 0;
  vals.forEach(function(r) {
    if (!/^(AUTO|REVISAR|)/i.test(String(r[6] || '')) || /MANUAL/i.test(String(r[6] || ''))) return;
    var c = cat[String(r[0] || '').trim().toUpperCase()]; if (!c) return;
    var t = etiquetar_(c[2], c[3]);
    r[1] = String(c[2]).trim(); r[2] = t.vehiculo; r[3] = t.modelo; r[4] = t.sistema; r[5] = t.pieza;
    r[6] = !t.pieza ? 'REVISAR' : (t.generico ? 'AUTO (generico)' : 'AUTO'); n++;
  });
  pt.getRange(2, 1, vals.length, 7).setValues(vals);
  return 'Reetiquetados: ' + n;
}

// Listas para la pantalla: las de las reglas + las que se agregaron en DEMANDA_LISTAS + variantes ya usadas.
function demandaListas_(ss) {
  var modelos = TAG_MODELOS.map(function(m) { return {v:m[0], padre:m[1]}; }).concat([{v:'UNIVERSAL', padre:''}]);
  var piezas = [], vistas = {};
  TAG_PIEZAS.forEach(function(p) { var k = p[0] + '|' + p[1]; if (!vistas[k]) { vistas[k] = 1; piezas.push({v:p[0], padre:p[1]}); } });
  var vehiculos = TAG_VEHICULOS.slice(), sistemas = TAG_SISTEMAS.slice();
  var sh = ss.getSheetByName('DEMANDA_LISTAS');
  if (sh && sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function(r) {
      var t = String(r[0] || '').trim().toUpperCase(), v = String(r[1] || '').trim(), pa = String(r[2] || '').trim();
      if (!v) return;
      if (t === 'VEHICULO' && vehiculos.indexOf(v) < 0) vehiculos.push(v);
      if (t === 'SISTEMA' && sistemas.indexOf(v) < 0) sistemas.push(v);
      if (t === 'MODELO' && !modelos.some(function(m) { return m.v.toUpperCase() === v.toUpperCase(); })) modelos.push({v:v, padre:pa, nuevo:true});
      if (t === 'PIEZA' && !piezas.some(function(p) { return p.v.toUpperCase() === v.toUpperCase() && p.padre === pa; })) piezas.push({v:v, padre:pa, nuevo:true});
    });
  }
  var variantes = {};
  var dm = ss.getSheetByName('DEMANDA_NO_ATENDIDA');
  if (dm && dm.getLastRow() >= 2 && dm.getLastColumn() >= DEM.VARIANTE + 1) {
    dm.getRange(2, DEM.VARIANTE + 1, dm.getLastRow() - 1, 1).getValues().forEach(function(r) {
      var v = String(r[0] || '').trim(); if (v) variantes[v.toUpperCase()] = v;
    });
  }
  var tags = tagsCatalogo_(ss), tagsMin = {};
  Object.keys(tags).forEach(function(c) { var t = tags[c]; tagsMin[c] = [t.vehiculo, t.modelo, t.sistema, t.pieza]; });
  return {ok:true, vehiculos:vehiculos, modelos:modelos, sistemas:sistemas, piezas:piezas,
          variantes:Object.keys(variantes).map(function(k) { return variantes[k]; }).sort(),
          reglas:{modelos:TAG_MODELOS, piezas:TAG_PIEZAS}, tags:tagsMin, estados:DEM_ESTADOS};
}

function guardarDemanda_(ss, d, quien) {
  if (d.foto1 && !urlFotoOk_(d.foto1)) d.foto1 = '';
  if (d.foto2 && !urlFotoOk_(d.foto2)) d.foto2 = '';
  var sh = hojaDemanda_(ss);
  var vendedor = (quien && quien.nombre) || d.vendedor || '';
  var clave = claveDemanda_(d);
  var id = String(d.idDemanda || '').trim();
  var ahora = new Date(), hoy = Utilities.formatDate(ahora, TZ_VE, 'yyyy-MM-dd');
  var veces = 0, ultima = '', repetido = false, hace = null;
  if (sh.getLastRow() >= 2) {
    var ancho = Math.max(sh.getLastColumn(), DEM.ID + 1);
    sh.getRange(2, 1, sh.getLastRow() - 1, ancho).getValues().forEach(function(r) {
      if (id && String(r[DEM.ID]).trim() === id) repetido = true;     // reintento del mismo envio: no se duplica
      var k = String(r[DEM.CLAVE] || '').trim(); if (!k || k !== clave) return;
      if (String(r[DEM.ESTADO] || '').toUpperCase() === 'DUPLICADO') return;
      veces++; var f = iso_(r[DEM.FECHA]); if (f > ultima) ultima = f;
      // v28.17 — Posible doble toque: lo mismo, el mismo vendedor, en los ultimos 15 minutos. NO se descarta: se
      // pregunta si es otra persona (dos clientes pueden pedir lo mismo el mismo dia y las dos cuentan).
      if (f === hoy && String(r[DEM.VENDEDOR]).trim() === vendedor) {
        var t = instante_(r[DEM.FECHA], r[DEM.HORA]), lim = Utilities.formatDate(new Date(ahora.getTime() - 15 * 60000), TZ_VE, 'yyyy-MM-dd HH:mm');
        if (t && t >= lim) hace = t.slice(11);
      }
    });
  }
  if (repetido) return {ok:true, tipo:'demanda', repetido:true, clave:clave, veces:veces};
  if (hace && !d.otraPersona) return {ok:true, tipo:'demanda', confirmar:true, hace:hace, clave:clave, veces:veces};
  // Opciones nuevas de las listas (cualquiera puede agregar; queda quien y cuando)
  if (d.nuevas && d.nuevas.length) {
    var sl = hojaAp_(ss, 'DEMANDA_LISTAS', ['TIPO','VALOR','PADRE','AGREGADO_POR','FECHA']);
    var existentes = {};
    if (sl.getLastRow() >= 2) sl.getRange(2, 1, sl.getLastRow() - 1, 3).getValues().forEach(function(r) {
      existentes[String(r[0]).toUpperCase() + '|' + String(r[1]).toUpperCase() + '|' + String(r[2]).toUpperCase()] = 1; });
    d.nuevas.forEach(function(n) {
      var t = String(n.tipo || '').toUpperCase(), v = String(n.valor || '').trim(), pa = String(n.padre || '').trim();
      if (['VEHICULO','MODELO','SISTEMA','PIEZA'].indexOf(t) < 0 || !v || v.length > 60) return;
      var k = t + '|' + v.toUpperCase() + '|' + pa.toUpperCase();
      if (existentes[k]) return; existentes[k] = 1;
      sl.appendRow([t, v, pa, vendedor, ahora]);
    });
  }
  var fila = [d.fecha, d.hora, vendedor, d.producto, d.categoria || d.vehiculo || '', d.cantidad,
    d.cliNombre || '', d.cliTel || '', d.notificar || 'NO', d.foto1 || '', d.foto2 || '', d.notas || '',
    d.proveedor1 || '', d.precio1 || '', d.proveedor2 || '', d.precio2 || '', 'PENDIENTE',
    String(d.codigo || '').trim(), d.origen || 'MANUAL', d.vehiculo || '', d.modelo || '', d.sistema || '', d.pieza || '',
    d.variante || '', clave, id];
  var n = sh.getLastRow() + 1;
  asegurarFilas_(sh, n);
  sh.getRange(n, 1, 1, fila.length).setValues([fila]);
  return {ok:true, tipo:'demanda', repetido:false, clave:clave, veces:veces + 1, anterior:ultima};
}

// Cambia el estado de TODAS las solicitudes abiertas de una clave (EN PEDIDO, LLEGO, AVISADO, DESCARTADO, PENDIENTE).
function estadoDemanda_(ss, d, quien) {
  var est = String(d.estado || '').toUpperCase();
  if (DEM_ESTADOS.indexOf(est) < 0 || est === 'DUPLICADO') throw rechazo_('Estado invalido');
  var clave = String(d.clave || '').trim(); if (!clave) throw rechazo_('Falta la clave');
  var sh = hojaDemanda_(ss), n = 0;
  if (sh.getLastRow() < 2) return {ok:true, cambiadas:0};
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), DEM.ID + 1)).getValues();
  vals.forEach(function(r, i) {
    if (String(r[DEM.CLAVE] || '').trim() !== clave) return;
    var ant = String(r[DEM.ESTADO] || 'PENDIENTE').toUpperCase();
    if (ant === 'DUPLICADO' || ant === est) return;
    if ((ant === 'AVISADO' || ant === 'DESCARTADO') && est !== 'PENDIENTE') return;     // cerradas se quedan cerradas
    sh.getRange(i + 2, DEM.ESTADO + 1).setValue(est);
    var nota = String(r[DEM.NOTAS] || '');
    sh.getRange(i + 2, DEM.NOTAS + 1).setValue((nota ? nota + ' | ' : '') + est + ' ' + Utilities.formatDate(new Date(), TZ_VE, 'dd/MM') + ' ' + ((quien && quien.nombre) || ''));
    n++;
  });
  return {ok:true, tipo:'demanda_estado', clave:clave, estado:est, cambiadas:n};
}

// Analisis: solicitudes agrupadas por clave, por modelo y por sistema, cruzadas con las ventas del mismo periodo.
function demandaAnalisis_(ss, dias) {
  dias = Math.max(7, Math.min(400, Number(dias) || 90));
  var desde = Utilities.formatDate(new Date(new Date().getTime() - dias * 86400000), TZ_VE, 'yyyy-MM-dd');
  var tags = tagsCatalogo_(ss);
  var grupos = {}, porModelo = {}, porSistema = {}, total = 0, esperando = 0;
  // v28.17 — MAPA DE CALOR: 8 semanas hacia atras (la 0 es la semana en curso, ultimos 7 dias). El "calor" pesa
  // cada solicitud por lo reciente que es (se reduce a la mitad cada 10 dias): 5 en una semana calientan mucho
  // mas que 1 al mes.
  var SEM = 8, hoyMs = new Date(Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd') + 'T12:00:00').getTime();
  function edadDias(f) { return Math.max(0, Math.round((hoyMs - new Date(f + 'T12:00:00').getTime()) / 86400000)); }
  function semana(f) { var e = Math.floor(edadDias(f) / 7); return e < SEM ? e : -1; }
  function peso(f) { return Math.pow(0.5, edadDias(f) / 10); }
  function acum(mapa, k, campo, n) { if (!k) k = '(sin dato)'; mapa[k] = mapa[k] || {nombre:k, pedidos:0, ventas:0, unidades:0, productos:0, semanas:[0,0,0,0,0,0,0,0], calor:0}; mapa[k][campo] += n; return mapa[k]; }
  var sh = ss.getSheetByName('DEMANDA_NO_ATENDIDA');
  if (sh && sh.getLastRow() >= 2) {
    var ancho = Math.max(sh.getLastColumn(), DEM.ID + 1);
    sh.getRange(2, 1, sh.getLastRow() - 1, ancho).getValues().forEach(function(r) {
      var f = iso_(r[DEM.FECHA]); if (!f || f < desde) return;
      var est = String(r[DEM.ESTADO] || 'PENDIENTE').toUpperCase() || 'PENDIENTE';
      if (est === 'DUPLICADO') return;
      var clave = String(r[DEM.CLAVE] || '').trim() || ('TXT:' + String(r[DEM.PRODUCTO] || '').trim().toUpperCase());
      var g = grupos[clave];
      if (!g) g = grupos[clave] = {clave:clave, nombre:String(r[DEM.PRODUCTO] || ''), codigo:String(r[DEM.CODIGO] || ''),
        origen:String(r[DEM.ORIGEN] || ''), vehiculo:String(r[DEM.VEHICULO] || ''), modelo:String(r[DEM.MODELO] || ''),
        sistema:String(r[DEM.SISTEMA] || ''), pieza:String(r[DEM.PIEZA] || ''), variante:String(r[DEM.VARIANTE] || ''),
        veces:0, cantidad:0, primera:f, ultima:f, clientes:[], proveedores:{}, estados:{}, fotos:[],
        semanas:[0,0,0,0,0,0,0,0], v7:0, v30:0, calor:0};
      g.veces++; g.cantidad += Number(r[DEM.CANTIDAD]) || 1; total++;
      var sm = semana(f), ed = edadDias(f), pe = peso(f);
      if (sm >= 0) g.semanas[sm]++;
      if (ed < 7) g.v7++; if (ed < 30) g.v30++;
      g.calor += pe;
      if (f < g.primera) g.primera = f; if (f > g.ultima) { g.ultima = f; g.nombre = String(r[DEM.PRODUCTO] || g.nombre); }
      g.estados[est] = (g.estados[est] || 0) + 1;
      if (r[DEM.PROV1]) g.proveedores[String(r[DEM.PROV1])] = Number(r[DEM.PRECIO1]) || 0;
      if (r[DEM.PROV2]) g.proveedores[String(r[DEM.PROV2])] = Number(r[DEM.PRECIO2]) || 0;
      if (r[9] && g.fotos.length < 2) g.fotos.push(String(r[9]));
      var abierta = est === 'PENDIENTE' || est === 'EN PEDIDO' || est === 'LLEGO';
      if (String(r[DEM.NOTIFICAR]).toUpperCase() === 'SI' && String(r[DEM.TEL] || '').trim() && abierta) {
        g.clientes.push({nombre:String(r[DEM.CLI] || ''), tel:String(r[DEM.TEL] || ''), fecha:f}); esperando++;
      }
      [acum(porModelo, g.modelo, 'pedidos', 1), acum(porSistema, g.sistema, 'pedidos', 1)].forEach(function(x) {
        if (sm >= 0) x.semanas[sm]++; x.calor += pe; });
    });
  }
  // Ventas del mismo periodo, por modelo y sistema del producto vendido
  var vd = ss.getSheetByName(SH_DETALLE || 'VENTAS_DETALLE');
  if (vd && vd.getLastRow() >= 2) {
    vd.getRange(2, 1, vd.getLastRow() - 1, 8).getValues().forEach(function(r) {
      var f = iso_(r[1]); if (!f || f < desde) return;
      var t = tags[String(r[5] || '').trim().toUpperCase()] || etiquetar_(r[6], '');
      acum(porModelo, t.modelo, 'ventas', 1); acum(porModelo, t.modelo, 'unidades', Number(r[7]) || 0);
      acum(porSistema, t.sistema, 'ventas', 1); acum(porSistema, t.sistema, 'unidades', Number(r[7]) || 0);
    });
  }
  Object.keys(tags).forEach(function(c) { acum(porModelo, tags[c].modelo, 'productos', 1); acum(porSistema, tags[c].sistema, 'productos', 1); });
  // Stock de lo que se pidio y si esta en la lista (agotado)
  var codigos = Object.keys(grupos).map(function(k) { return grupos[k].codigo; }).filter(Boolean);
  var stock = {};
  if (codigos.length) (calcularStock_(ss, codigos).productos || []).forEach(function(p) { stock[String(p.codigo).toUpperCase()] = p.stock; });
  var lista = Object.keys(grupos).map(function(k) {
    var g = grupos[k];
    var est = ['LLEGO', 'EN PEDIDO', 'PENDIENTE', 'AVISADO', 'DESCARTADO'].filter(function(e) { return g.estados[e]; })[0] || 'PENDIENTE';
    g.estado = est;
    g.proveedores = Object.keys(g.proveedores).map(function(p) { return {proveedor:p, precio:g.proveedores[p]}; });
    if (g.codigo) g.stock = stock[g.codigo.toUpperCase()] === undefined ? null : stock[g.codigo.toUpperCase()];
    g.calor = Math.round(g.calor * 100) / 100;
    // Ritmo: solicitudes por semana en el tramo en que se viene pidiendo (minimo una semana)
    g.porSemana = Math.round(g.veces / Math.max(1, (edadDias(g.primera) - edadDias(g.ultima) + 1) / 7) * 10) / 10;
    return g;
  }).sort(function(a, b) { return (b.calor - a.calor) || (b.veces - a.veces) || (b.clientes.length - a.clientes.length); });
  function arr(m) { return Object.keys(m).map(function(k) { m[k].calor = Math.round(m[k].calor * 100) / 100; return m[k]; })
    .filter(function(x) { return x.pedidos || x.ventas; })
    .sort(function(a, b) { return (b.calor - a.calor) || (b.pedidos - a.pedidos) || (b.ventas - a.ventas); }); }
  var etiquetas = [];
  for (var w = 0; w < SEM; w++) {
    var fin = new Date(hoyMs - w * 7 * 86400000), ini = new Date(hoyMs - (w * 7 + 6) * 86400000);
    etiquetas.push(Utilities.formatDate(ini, TZ_VE, 'dd/MM') + '-' + Utilities.formatDate(fin, TZ_VE, 'dd/MM'));
  }
  return {ok:true, dias:dias, desde:desde, total:total, distintos:lista.length, esperando:esperando, semanas:etiquetas,
          enLista:lista.filter(function(g) { return g.codigo; }).length, grupos:lista, porModelo:arr(porModelo), porSistema:arr(porSistema)};
}

// ============================================================
// v28.8 — ANULAR GASTO Y CONSUMO INTERNO
// ============================================================
var CI_COLS = ['ID_CONSUMO','FECHA','HORA','CODIGO','PRODUCTO','CANTIDAD','COSTO_UNIT_USD','COSTO_TOTAL_USD','MOTIVO',
               'CATEGORIA','ID_GASTO','REGISTRADO_POR','ESTADO','DESCONTADO_DEL_STOCK'];
var CI = {ID:0, FECHA:1, HORA:2, CODIGO:3, PRODUCTO:4, CANTIDAD:5, UNIT:6, TOTAL:7, MOTIVO:8, CATEGORIA:9, ID_GASTO:10,
          QUIEN:11, ESTADO:12, DESCONTADO:13};
function hojaConsumo_(ss) {
  var sh = hojaAp_(ss, 'CONSUMO_INTERNO', CI_COLS);
  return sh;
}

// Ultimos gastos (por defecto 31 dias), del mas nuevo al mas viejo, con su ID.
function listaGastos_(ss, desde, hasta) {
  var hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var d2 = hasta || hoy;
  var d1 = desde || Utilities.formatDate(new Date(new Date().getTime() - 31 * 86400000), TZ_VE, 'yyyy-MM-dd');
  var sh = ss.getSheetByName('GASTOS'), out = [];
  if (sh && sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 16).getValues().forEach(function(r, i) {
      var f = iso_(r[1]); if (!f || f < d1 || f > d2) return;
      out.push({id:String(r[0] || '').trim(), fila:i + 2, fecha:f, hora:esFecha_(r[2]) ? horaTexto_(r[2]) : String(r[2] || ''),
                categoria:String(r[3] || ''), descripcion:String(r[4] || ''), monto:Number(r[5]) || 0,
                moneda:String(r[6] || ''), tasa:Number(r[7]) || 0, usd:Number(r[8]) || 0, bs:Number(r[9]) || 0,
                metodo:String(r[10] || ''), banco:String(r[11] || ''), pagadoPor:String(r[12] || ''),
                registradoPor:String(r[13] || ''), comprobante:String(r[14] || ''), notas:String(r[15] || '')});
    });
  }
  out.sort(function(a, b) { return a.fecha === b.fecha ? b.fila - a.fila : (a.fecha < b.fecha ? 1 : -1); });
  return {ok:true, desde:d1, hasta:d2, gastos:out};
}

function anularGasto_(ss, d, quien) {
  var motivo = String(d.motivo || '').trim();
  if (motivo.length < 5) throw rechazo_('Escribe el motivo de la anulacion (minimo 5 letras)');
  var idG = String(d.idGasto || '').trim();
  if (!idG) throw rechazo_('Falta el ID del gasto');
  var por = (quien && quien.nombre) || d.quien || '';
  var reg = hojaAp_(ss, 'GASTOS_ANULADOS', ['FECHA_ANULACION','ANULADO_POR','MOTIVO','ID_GASTO','HOJA','FILA_ORIGINAL','DATOS']);
  var shG = ss.getSheetByName('GASTOS');
  var filas = [];
  if (shG && shG.getLastRow() >= 2) {
    var ids = shG.getRange(2, 1, shG.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === idG) filas.push(i + 2);
  }
  if (!filas.length) {
    // Reintento: si ya se anulo, no es error.
    if (reg.getLastRow() >= 2) {
      var hechos = reg.getRange(2, 4, reg.getLastRow() - 1, 2).getValues();
      for (var h = 0; h < hechos.length; h++) {
        if (String(hechos[h][0]).trim() === idG && String(hechos[h][1]) === 'GASTOS') return {ok:true, tipo:'anular_gasto', idGasto:idG, repetido:true};
      }
    }
    throw rechazo_('No se encontro el gasto ' + idG + '. Recarga la lista.');
  }
  if (filas.length > 1) throw rechazo_('Ese ID aparece ' + filas.length + ' veces en GASTOS. Revisalo en la hoja antes de anular.');
  var fila = filas[0];
  var row = shG.getRange(fila, 1, 1, Math.max(shG.getLastColumn(), 16)).getValues()[0];
  var ahora = new Date();
  function copia(hoja, f, valores) {
    reg.appendRow([ahora, por, motivo, idG, hoja, f,
                   JSON.stringify(valores.map(function(v) { return esFecha_(v) ? Utilities.formatDate(v, TZ_VE, 'yyyy-MM-dd HH:mm') : v; }))]);
    formatoFecha_(reg, reg.getLastRow(), 1);
  }

  // 1) Prestamo de socio que genero el gasto (ORIGEN = ID del gasto)
  var socioBorrar = [], shS = ss.getSheetByName('SOCIOS_MOV');
  if (shS && shS.getLastRow() >= 2) {
    var vs = shS.getRange(2, 1, shS.getLastRow() - 1, 10).getValues();
    vs.forEach(function(r, k) {
      if (String(r[7]).trim() === idG && String(r[2]).trim().toUpperCase() === 'PRESTAMO') {
        copia('SOCIOS_MOV', k + 2, r); socioBorrar.push(k + 2);
      }
    });
  }
  // 2) Consumo interno: queda ANULADO (no se borra) y la mercancia vuelve al stock
  var consumos = 0, shC = ss.getSheetByName('CONSUMO_INTERNO');
  if (shC && shC.getLastRow() >= 2) {
    var vc = shC.getRange(2, 1, shC.getLastRow() - 1, CI_COLS.length).getValues();
    vc.forEach(function(r, k) {
      if (String(r[CI.ID_GASTO]).trim() === idG && String(r[CI.ESTADO]).trim().toUpperCase() !== 'ANULADO') {
        shC.getRange(k + 2, CI.ESTADO + 1).setValue('ANULADO');
        consumos++;
      }
    });
  }
  // 3) El gasto
  copia('GASTOS', fila, row);
  SpreadsheetApp.flush();
  socioBorrar.sort(function(a, b) { return b - a; }).forEach(function(f) { shS.deleteRow(f); });
  shG.deleteRow(fila);

  return {ok:true, tipo:'anular_gasto', idGasto:idG, repetido:false,
          gasto:{fecha:iso_(row[1]), categoria:String(row[3] || ''), descripcion:String(row[4] || ''), monto:Number(row[5]) || 0, moneda:String(row[6] || '')},
          prestamoSocio:socioBorrar.length, consumos:consumos,
          saldosSocios:socioBorrar.length ? saldosSocios_(ss) : null};
}

// d: {idConsumo, fecha 'd/m/yyyy', hora, lineas:[{codigo, cantidad}], motivo, categoria}
function consumoInterno_(ss, d, quien) {
  var idC = String(d.idConsumo || '').trim();
  if (!/^CI[\w-]{6,}$/.test(idC)) throw rechazo_('Falta el ID del consumo. Recarga la pantalla.');
  var motivo = String(d.motivo || '').trim();
  if (motivo.length < 3) throw rechazo_('Escribe para que se uso (ej: pintura de la fachada)');
  var lineas = (d.lineas || []).filter(function(l) { return l && String(l.codigo || '').trim() && Number(l.cantidad) > 0; });
  if (!lineas.length) throw rechazo_('Agrega al menos un producto con cantidad');
  var iso = iso_(d.fecha);
  if (!iso) throw rechazo_('Fecha invalida');
  var hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  if (iso > hoy) throw rechazo_('La fecha no puede ser futura');
  var por = (quien && quien.nombre) || d.registradoPor || '';
  var categoria = String(d.categoria || 'MANTENIMIENTO Y EQUIPOS').trim();
  var sh = hojaConsumo_(ss);

  // Reintento: si el ID ya esta, no se duplica
  if (sh.getLastRow() >= 2) {
    var ya = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (var y = 0; y < ya.length; y++) if (String(ya[y][0]).trim() === idC) return {ok:true, tipo:'consumo_interno', idConsumo:idC, repetido:true};
  }

  // Producto, costo y stock de cada linea
  var codigos = lineas.map(function(l) { return String(l.codigo).trim().toUpperCase(); });
  var costos = costosPorCodigo_(ss, codigos);
  var stock = {};
  (calcularStock_(ss, codigos).productos || []).forEach(function(p) { stock[p.codigo.toUpperCase()] = p; });
  var hora = String(d.hora || '').trim();
  var instante = instante_(fechaVE_(d.fecha), hora);
  var filas = [], totalUSD = 0, avisos = [], nombres = [];
  lineas.forEach(function(l) {
    var cod = String(l.codigo).trim().toUpperCase(), cant = Number(l.cantidad);
    var p = stock[cod];
    if (!p) throw rechazo_('No existe el producto ' + cod);
    var cu = Number(costos[cod]) || 0;
    if (!(cu > 0)) throw rechazo_(p.producto + ' no tiene costo cargado. Corrigelo en la lista antes de registrar el consumo.');
    // Antes del ultimo conteo = el conteo ya lo vio fuera del estante: no se descuenta otra vez.
    var descuenta = !(p.corteConteo && instante && instante <= p.corteConteo);
    if (descuenta && p.stock !== null && p.stock < cant) {
      avisos.push(p.producto + ': el sistema tenia ' + p.stock + ' y salen ' + cant + '. Cuenta ese producto.');
    }
    if (!descuenta) avisos.push(p.producto + ': el consumo es anterior al conteo del ' + p.corteConteo + ', el stock no cambia (el conteo ya lo desconto).');
    var tot = round2_(cu * cant);
    totalUSD += tot;
    nombres.push(cant + ' ' + p.producto);
    filas.push([idC, fechaVE_(d.fecha), hora, p.codigo, p.producto, cant, round2_(cu), tot, motivo, categoria, '', por, 'ACTIVO',
                descuenta ? 'SI' : 'NO (anterior al conteo)']);
  });
  totalUSD = round2_(totalUSD);
  var idG = 'G' + idC;
  filas.forEach(function(f) { f[CI.ID_GASTO] = idG; });

  var ini = sh.getLastRow() + 1;
  asegurarFilas_(sh, ini + filas.length - 1);
  sh.getRange(ini, 1, filas.length, CI_COLS.length).setValues(filas);
  sh.getRange(ini, 2, filas.length, 1).setNumberFormat('dd/MM/yyyy');

  // Gasto al costo, sin cuenta: PAGADO_POR = INVENTARIO
  var tasa = leerTasa_(ss) || 0;
  var shG = ss.getSheetByName('GASTOS');
  if (!shG) { shG = ss.insertSheet('GASTOS');
    shG.appendRow(['ID_GASTO','FECHA','HORA','CATEGORIA','DESCRIPCION','MONTO','MONEDA','TASA','MONTO_USD','MONTO_BS','METODO','BANCO','PAGADO_POR','REGISTRADO_POR','COMPROBANTE','NOTAS']); }
  var nG = shG.getLastRow() + 1;
  asegurarFilas_(shG, nG);
  shG.getRange(nG, 1, 1, 16).setValues([[idG, fechaVE_(d.fecha), hora, categoria, 'Consumo interno: ' + nombres.join(', ') + ' — ' + motivo,
    totalUSD, 'USD', tasa, totalUSD, Math.round(totalUSD * tasa), 'Consumo interno', '', 'INVENTARIO', por, '', 'CONSUMO ' + idC]]);
  formatoFecha_(shG, nG, 2);

  return {ok:true, tipo:'consumo_interno', idConsumo:idC, idGasto:idG, repetido:false, totalUSD:totalUSD,
          lineas:filas.map(function(f) { return {codigo:f[3], producto:f[4], cantidad:f[5], costoUnit:f[6], total:f[7], descuenta:f[13] === 'SI'}; }),
          avisos:avisos};
}

// ============================================================
// CUENTAS Y MOVIMIENTOS ENTRE CUENTAS (v27) — la base del flujo de caja
// ============================================================
// El flujo de caja necesita saber DONDE esta el dinero, no solo cuanto entro y salio. Hasta v26 las
// ventas, abonos y gastos traian metodo y banco, pero nada registraba:
//   - con cuanto arranco cada cuenta (SALDO_INICIAL, se carga el 30/09 contando la caja),
//   - el dinero que se mueve de una cuenta a otra sin ser venta ni gasto: depositar efectivo en el
//     banco, cambiar bolivares a dolares, pasar de Banesco a Bancamiga (TRASPASO),
//   - lo que sale para un socio o entra de un socio (RETIRO_SOCIO, APORTE_SOCIO, REEMBOLSO_SOCIO),
//   - la diferencia que aparece al contar la caja (AJUSTE).
// CUENTAS es una hoja: agregar una cuenta nueva no requiere tocar codigo.
var CUENTAS_DEFECTO = [
  ['Efectivo USD', 'USD', 'SI'], ['Efectivo Bs', 'BS', 'SI'], ['Banesco', 'BS', 'SI'], ['Bancamiga', 'BS', 'SI'],
  ['Bancrecer', 'BS', 'SI'], ['Cashea', 'BS', 'SI', '', 'POR_COBRAR'], ['Zelle', 'USD', 'NO'], ['Binance', 'USD', 'NO'],
  ['OB International', 'USD', 'SI']
];
// v28 — Zelle y Binance son cuentas PERSONALES de Rodolfo que el pone a disposicion de la tienda a traves de su
// casa de cambio. Para la tienda no son dos cuentas: es UNA, lo que OB International le guarda.
var CUENTA_OB = 'OB International';
function asegurarCuentaOB_(ss, sh) {
  if (!sh || sh.getLastRow() < 1) return;
  var n = sh.getLastRow() - 1;
  var filas = n > 0 ? sh.getRange(2, 1, n, 3).getValues() : [];
  for (var i = 0; i < filas.length; i++) if (String(filas[i][0]).trim().toUpperCase() === CUENTA_OB.toUpperCase()) return;
  // Primera vez: se crea OB y se apagan Zelle y Binance (no se borran: quedan para leer el historico).
  // Con candado y mirando otra vez adentro: dos pantallas abriendo a la vez no pueden crear OB dos veces.
  var lk = LockService.getScriptLock();
  if (!lk.tryLock(5000)) return;
  try {
    var n2 = sh.getLastRow() - 1;
    var f2 = n2 > 0 ? sh.getRange(2, 1, n2, 3).getValues() : [];
    for (var k = 0; k < f2.length; k++) if (String(f2[k][0]).trim().toUpperCase() === CUENTA_OB.toUpperCase()) return;
    for (var j = 0; j < f2.length; j++) {
      var nom = String(f2[j][0]).trim().toUpperCase();
      if (nom === 'ZELLE' || nom === 'BINANCE') sh.getRange(j + 2, 3).setValue('NO');
    }
    sh.appendRow([CUENTA_OB, 'USD', 'SI']);
    SpreadsheetApp.flush();
  } finally { lk.releaseLock(); }
}
function listaCuentas_(ss, conInactivas) {
  var sh = hojaSemilla_(ss, 'CUENTAS', ['CUENTA', 'MONEDA', 'ACTIVA'], CUENTAS_DEFECTO);
  try { asegurarCuentaOB_(ss, sh); } catch (eOb) {}
  try { if (sh && !String(sh.getRange(1, 4).getValue() || '').trim()) sh.getRange(1, 4).setValue('DE'); } catch (eDe) {}
  var out = [];
  try { if (sh && !String(sh.getRange(1, 5).getValue() || '').trim()) sh.getRange(1, 5).setValue('TIPO'); } catch (eTi) {}
  var filas = (sh && sh.getLastRow() >= 2) ? sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues() : CUENTAS_DEFECTO;
  filas.forEach(function(r) {
    var n = String(r[0] || '').trim(), m = String(r[1] || '').trim().toUpperCase();
    if (!n || (m !== 'USD' && m !== 'BS')) return;
    var activa = siNo_(r[2], true);
    if (!activa && !conInactivas) return;
    // v28.1 — DE: la cuenta es de otra (hoy, Banesco es de OB International). Sin saldo propio para la tienda.
    var de = String(r[3] == null ? '' : r[3]).trim();
    if (de.toUpperCase() === n.toUpperCase()) de = '';
    // v28.12 — TIPO: BANCO (por defecto) o POR_COBRAR (Cashea: plata que todavia no llego a ningun banco).
    var porCobrar = String(r[4] == null ? '' : r[4]).trim().toUpperCase().replace(/\s+/g, '_') === 'POR_COBRAR';
    out.push({cuenta:n, moneda:m, activa:activa, ob:n.toUpperCase() === CUENTA_OB.toUpperCase(), de:de, porCobrar:porCobrar});
  });
  return out;
}
function hojaMovCuentas_(ss) {
  var sh = hojaAp_(ss, 'MOV_CUENTAS', ['ID','FECHA','HORA','TIPO','CUENTA_ORIGEN','MONTO_ORIGEN','MONEDA_ORIGEN',
    'CUENTA_DESTINO','MONTO_DESTINO','MONEDA_DESTINO','TASA','SOCIO','REGISTRADO_POR','NOTAS','METODO_SALIDA','COMISION_ORIGEN',
    'TASA_TRABAJO','DIF_USD']);
  // v28.3: la hoja ya existia con 14 columnas; v28.21: con 16
  try { if (!String(sh.getRange(1, 15).getValue() || '').trim()) sh.getRange(1, 15, 1, 2).setValues([['METODO_SALIDA','COMISION_ORIGEN']]); } catch (e) {}
  try { if (!String(sh.getRange(1, 17).getValue() || '').trim()) sh.getRange(1, 17, 1, 2).setValues([['TASA_TRABAJO','DIF_USD']]); } catch (e) {}
  return sh;
}
var TIPOS_MOV_CUENTA = {SALDO_INICIAL:'D', TRASPASO:'OD', AJUSTE_ENTRA:'D', AJUSTE_SALE:'O',
                        RETIRO_SOCIO:'O', REEMBOLSO_SOCIO:'O', APORTE_SOCIO:'D', CAMBIO_OB:'OD'};
function movCuenta_(ss, d, quien) {
  var tipo = String(d.tipoMov || '').trim().toUpperCase();
  var forma = TIPOS_MOV_CUENTA[tipo];
  if (!forma) throw new Error('Tipo de movimiento invalido');
  var id = String(d.idMov || '').trim();
  if (!id) throw new Error('Falta el identificador del movimiento');
  var sh = hojaMovCuentas_(ss);
  if (sh.getLastRow() >= 2) {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === id) return {ok:true, tipo:'mov_cuenta', id:id, repetido:true};
  }
  var cuentas = {};
  listaCuentas_(ss).forEach(function(c) { cuentas[c.cuenta.toUpperCase()] = c; });
  function cuenta(nombre, que) {
    var c = cuentas[String(nombre || '').trim().toUpperCase()];
    if (!c) throw new Error('Cuenta ' + que + ' invalida: ' + (nombre || '(vacia)') + '. Las cuentas estan en la hoja CUENTAS.');
    return c;
  }
  function monto(v, que) {
    var n = Number(v);
    if (!(n > 0) || !isFinite(n)) throw new Error('Monto ' + que + ' invalido');
    return round2_(n);
  }
  var o = null, mo = '', dd = null, md = '';
  if (forma.indexOf('O') >= 0) o = cuenta(d.origen, 'de origen');
  if (forma.indexOf('D') >= 0) dd = cuenta(d.destino, 'de destino');
  if (o && dd && o.cuenta === dd.cuenta) throw new Error('El origen y el destino son la misma cuenta');
  // v28.1 — una cuenta que es DE otra (Banesco es de OB) no se mueve a mano: su dinero ya es de OB.
  [o, dd].forEach(function(c) {
    if (c && c.de) throw new Error(c.cuenta + ' es parte de ' + c.de + ': lo que hay ahi ya cuenta como ' + c.de +
                                   '. Usa ' + c.de + ' en este movimiento.');
  });
  // v28 — Toda operacion con OB International entre monedas distintas va A LA TASA DE TRABAJO. OB no cobra
  // comision: su ganancia es la tasa, y la tasa es la del sistema. El monto del lado de OB lo calcula el
  // servidor; nadie lo escribe, asi no puede quedar distinto.
  var esOB = !!((o && o.ob) || (dd && dd.ob));
  if (tipo === 'CAMBIO_OB' && !esOB) throw new Error('Un cambio con OB tiene que salir de OB o entrar a OB');
  var tasaTrab = '', difUSD = '';
  if (esOB && o && dd && o.moneda !== dd.moneda) {
    var tasaT = leerConfig_(ss).tasa;
    if (!(tasaT > 0)) throw new Error('No hay tasa de trabajo cargada en Gerencia: no se puede cambiar con OB');
    // v28.21 — tasa negociada: solo un socio, con motivo, y no mas lejos de 30% de la tasa de trabajo.
    var tasaU = tasaT, tn = Number(d.tasaNegociada);
    if (d.tasaNegociada !== undefined && d.tasaNegociada !== '' && d.tasaNegociada !== null && tn !== tasaT) {
      if (!(tn > 0) || !isFinite(tn)) throw new Error('Tasa negociada invalida');
      if (!quien || quien.rol !== 'SOCIO') throw new Error('Solo un socio puede usar una tasa distinta a la de trabajo');
      if (Math.abs(tn - tasaT) / tasaT > 0.30) throw new Error('La tasa ' + tn + ' esta a mas de 30% de la de trabajo (' + tasaT + '). Revisa el numero.');
      if (String(d.notas || '').trim().length < 3) throw new Error('Con otra tasa hay que escribir el motivo en notas');
      tasaU = tn;
    }
    if (dd.ob) { mo = monto(d.montoOrigen, 'que sale'); md = round2_(o.moneda === 'BS' ? mo / tasaU : mo * tasaU); }
    else       { md = monto(d.montoDestino, 'que entra'); mo = round2_(dd.moneda === 'BS' ? md / tasaU : md * tasaU); }
    if (!(mo > 0) || !(md > 0)) throw new Error('Monto invalido');
    d.tasa = tasaU;
    tasaTrab = tasaT;
    // Ganancia de la tienda en dolares contra la tasa de trabajo (+ gana la tienda, - gana OB).
    var bsOp = o.moneda === 'BS' ? mo : md;
    difUSD = tasaU === tasaT ? 0 : round2_(dd.ob ? (md - bsOp / tasaT) : (bsOp / tasaT - mo));
  } else {
    if (o) mo = monto(d.montoOrigen, 'que sale');
    if (dd && tipo === 'SALDO_INICIAL') {
      // v28.2 — un saldo inicial puede ser 0 (cuenta vacia) o negativo (la tienda le debe a OB).
      var si = Number(d.montoDestino);
      if (d.montoDestino === '' || d.montoDestino === null || d.montoDestino === undefined || !isFinite(si)) throw new Error('Saldo inicial invalido');
      md = round2_(si);
    } else if (dd) md = monto(d.montoDestino, 'que entra');
  }
  // v28.3 — POR DONDE sale el dinero de la cuenta de origen, y lo que cobra el banco por eso (se guarda ya).
  var metSal = '', comO = 0;
  if (o && tipo !== 'AJUSTE_SALE') {
    var vistos = {};   // si alguien repite una fila en CANALES, vale la primera
    var salidas = listaCanales_(ss).filter(function(c) {
      if (c.cuenta !== o.cuenta || !canalSirve_(c, 'SALE') || vistos[c.metodo.toUpperCase()]) return false;
      return (vistos[c.metodo.toUpperCase()] = true);
    });
    var pedido = String(d.metodo || '').trim().toUpperCase();
    var canalS = pedido ? salidas.filter(function(c) { return c.metodo.toUpperCase() === pedido; })[0] : (salidas.length === 1 ? salidas[0] : null);
    if (pedido && !canalS) throw new Error(o.cuenta + ' no tiene habilitado "' + d.metodo + '" para sacar dinero (hoja CANALES).');
    if (!canalS && salidas.length > 1) throw new Error('Indica por donde sale el dinero de ' + o.cuenta + ': ' + salidas.map(function(c) { return c.metodo; }).join(', '));
    if (canalS) { metSal = canalS.metodo; comO = comisionCanal_(canalS, mo); }
  }
  var socio = '';
  if (tipo.indexOf('SOCIO') >= 0) {
    socio = String(d.socio || '').trim().toUpperCase();
    if (socio !== 'RODOLFO' && socio !== 'JAVIER') throw new Error('Indica el socio');
  }
  var tasa = Number(d.tasa) || 0;
  // En un cambio de moneda la tasa sale de los dos montos: es la tasa a la que de verdad se cambio.
  if (o && dd && o.moneda !== dd.moneda && !esOB) tasa = o.moneda === 'BS' ? round2_(mo / md) : round2_(md / mo);
  // Todo lo que puede fallar se revisa ANTES de escribir: si no, un reintento veria el ID ya escrito,
  // diria "ya estaba" y el movimiento del socio nunca llegaria a su cuenta corriente.
  var usdSocio = 0;
  if (socio) {
    var cS = o || dd, mS = o ? mo : md;
    usdSocio = cS.moneda === 'USD' ? mS : (tasa ? round2_(mS / tasa) : 0);
    if (!usdSocio) throw new Error('Para un movimiento en bolivares con un socio hace falta la tasa');
  }
  var ahora = new Date();
  sh.appendRow([id, fechaVE_(d.fecha), d.hora || Utilities.formatDate(ahora, TZ_VE, 'HH:mm'), tipo,
                o ? o.cuenta : '', o ? mo : '', o ? o.moneda : '', dd ? dd.cuenta : '', dd ? md : '', dd ? dd.moneda : '',
                tasa, socio, (quien && quien.nombre) || d.registradoPor || '', String(d.notas || '').slice(0, 300), metSal, comO,
                tasaTrab, difUSD]);
  formatoFecha_(sh, sh.getLastRow(), 2);

  // Los movimientos con socio tambien van a su cuenta corriente, que es donde se ve cuanto se le debe.
  if (socio) {
    var c = o || dd, m = o ? mo : md, usd = usdSocio;
    var tipoSocio = {RETIRO_SOCIO:'RETIRO', REEMBOLSO_SOCIO:'REEMBOLSO', APORTE_SOCIO:'APORTE_CAPITAL'}[tipo];
    movSocio_(ss, {fecha:d.fecha, socio:socio, tipo:tipoSocio, montoUSD:usd, moneda:c.moneda, montoPagado:m, tasa:tasa,
                   origen:id, descripcion:(o ? 'Sale de ' + o.cuenta : 'Entra a ' + dd.cuenta) + (d.notas ? ' - ' + d.notas : ''),
                   registradoPor:(quien && quien.nombre) || ''});
  }
  return {ok:true, tipo:'mov_cuenta', id:id, repetido:false, montoOrigen:mo, montoDestino:md, tasa:tasa, metodo:metSal, comision:comO,
          tasaTrabajo:tasaTrab, difUSD:difUSD};
}

// ============================================================
// FICHA DEL PRODUCTO (v23)
// ============================================================
// Todo lo que le paso a un producto, en una sola linea de tiempo: de aqui sale la explicacion de por que
// el stock dice lo que dice. Si el numero no cuadra con el estante, el historial muestra donde se rompio.
function fichaProducto_(ss, codigo) {
  var cod = String(codigo || '').trim().toUpperCase();
  if (!cod) throw new Error('Falta el codigo del producto');

  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  var fila = filaProducto_(sh, cod);
  if (!fila) throw new Error('No se encontro el producto ' + codigo);
  var r = sh.getRange(fila, 1, 1, 16).getValues()[0];

  var est = calcularStock_(ss, cod);
  var p = (est.productos || [])[0] || {};

  var movs = [];

  // Ventas y devoluciones (las devoluciones vienen con cantidad negativa)
  var det = ss.getSheetByName(SH_DETALLE);
  if (det && det.getLastRow() >= 2) {
    var anchoD = Math.max(det.getLastColumn(), 16);
    det.getRange(2, 1, det.getLastRow() - 1, anchoD).getValues().forEach(function(d) {
      if (String(d[5] || '').trim().toUpperCase() !== cod) return;
      var cant = Number(d[7]) || 0;
      movs.push({fecha:iso_(d[1]), hora:String(d[2] || ''), tipo:cant < 0 ? 'DEVOLUCION' : 'VENTA',
                 cantidad:cant, precio:Number(d[8]) || 0, quien:String(d[3] || ''),
                 ref:d[15] ? ('nota ' + d[15]) : String(d[0] || '')});
    });
  }

  // Compras recibidas
  var com = ss.getSheetByName('COMPRAS_DETALLE');
  if (com && com.getLastRow() >= 2) {
    com.getRange(2, 1, com.getLastRow() - 1, 10).getValues().forEach(function(d) {
      if (String(d[3] || '').trim().toUpperCase() !== cod) return;
      movs.push({fecha:iso_(d[1]), hora:'', tipo:'COMPRA', cantidad:Number(d[5]) || 0,
                 precio:Number(d[6]) || 0, quien:String(d[2] || ''), ref:String(d[0] || '')});
    });
  }

  // Conteos fisicos
  var ct = ss.getSheetByName('CONTEOS');
  if (ct && ct.getLastRow() >= 2) {
    ct.getRange(2, 1, ct.getLastRow() - 1, 15).getValues().forEach(function(d) {
      if (String(d[2] || '').trim().toUpperCase() !== cod) return;
      movs.push({fecha:iso_(d[0]), hora:String(d[1] || ''), tipo:'CONTEO', cantidad:Number(d[4]) || 0,
                 precio:0, quien:String(d[8] || ''),
                 ref:({INICIAL:'conteo inicial', RECEPCION:'arranca con la compra', CIERRE_TRANSICION:'cierre de transicion: queda en 0'}[d[7]] || 'recuento') +
                     (d[6] !== '' && d[6] !== null ? ' · diferencia ' + d[6] : '')});
    });
  }

  // Cambios de precio
  var pl = ss.getSheetByName('PRECIOS_LOG');
  if (pl && pl.getLastRow() >= 2) {
    pl.getRange(2, 1, pl.getLastRow() - 1, 8).getValues().forEach(function(d) {
      if (String(d[2] || '').trim().toUpperCase() !== cod) return;
      movs.push({fecha:iso_(d[0]), hora:String(d[1] || ''), tipo:'PRECIO', cantidad:0,
                 precio:Number(d[5]) || 0, quien:String(d[6] || ''),
                 ref:'de ' + (Number(d[4]) || 0) + ' a ' + (Number(d[5]) || 0) + (d[7] ? ' · ' + d[7] : '')});
    });
  }

  // Mas reciente primero
  movs.sort(function(a, b) {
    var k = String(b.fecha) + ' ' + String(b.hora), j = String(a.fecha) + ' ' + String(a.hora);
    return k.localeCompare(j);
  });

  var costo = Number(r[7]) || 0, precio = Number(r[8]) || 0;
  return {ok:true, producto:{
    codigo:String(r[0] || ''), marca:String(r[1] || ''), nombre:String(r[2] || ''), categoria:String(r[3] || ''),
    costo:costo, precio:precio, margen:(costo > 0 && precio > 0) ? Math.round((precio / costo - 1) * 100) : null,
    ref:String(r[10] || ''), fila:fila,
    contado:(p.contado === undefined ? null : p.contado), fechaConteo:p.fechaConteo || '',
    vendido:p.vendido || 0, comprado:p.comprado || 0, stock:(p.stock === undefined ? null : p.stock),
    origen:p.origen || '', revisar:!!p.revisar
  }, movimientos:movs.slice(0, 100), total:movs.length};
}

// ============================================================
// CAMBIO DE PRECIO (v23)
// ============================================================
function cambiarPrecio_(ss, d, quien) {
  var cod = String(d.codigo || '').trim().toUpperCase();
  var nuevo = Number(d.precio);
  if (!cod) throw new Error('Falta el codigo');
  if (!(nuevo > 0)) throw new Error('El precio tiene que ser mayor que cero');

  var sh = ss.getSheetByName('LISTA DE PRODUCTOS');
  var fila = filaProducto_(sh, cod);
  if (!fila) throw new Error('No se encontro el producto ' + d.codigo);

  var anterior = Number(sh.getRange(fila, 9).getValue()) || 0;
  var costo = Number(sh.getRange(fila, 8).getValue()) || 0;
  if (Math.abs(anterior - nuevo) < 0.0001) {
    return {ok:true, tipo:'precio', sinCambio:true, codigo:cod, precio:anterior};
  }
  // Vender por debajo del costo puede ser una decision (liquidar algo parado), pero nunca un descuido:
  // tiene que venir marcado a proposito desde la pantalla.
  if (costo > 0 && nuevo < costo && !d.bajoCostoOk) {
    throw new Error('Ese precio (' + nuevo + ') esta por debajo del costo (' + costo + '). ' +
                    'Si es a proposito, confirmalo en la pantalla.');
  }

  sh.getRange(fila, 9).setValue(nuevo);
  // El producto deja de estar marcado como nuevo sin precio
  var ref = String(sh.getRange(fila, 11).getValue() || '');
  if (/NUEVO\s*-\s*SIN\s*PRECIO/i.test(ref)) sh.getRange(fila, 11).setValue('');

  var hoy = new Date();
  var lg = hojaAp_(ss, 'PRECIOS_LOG', ['FECHA','HORA','CODIGO','PRODUCTO','PRECIO_ANTERIOR','PRECIO_NUEVO',
    'CAMBIADO_POR', 'MOTIVO', 'COSTO_AL_MOMENTO','MARGEN_ANTERIOR_PCT','MARGEN_NUEVO_PCT']);
  var mAnt = (costo > 0 && anterior > 0) ? Math.round((anterior / costo - 1) * 100) : '';
  var mNue = costo > 0 ? Math.round((nuevo / costo - 1) * 100) : '';
  lg.appendRow([fechaVE_(Utilities.formatDate(hoy, TZ_VE, 'dd/MM/yyyy')),
                Utilities.formatDate(hoy, TZ_VE, 'HH:mm'), cod,
                String(sh.getRange(fila, 3).getValue() || ''), anterior, nuevo,
                (quien && quien.nombre) ? quien.nombre : (d.quien || ''), d.motivo || '', costo, mAnt, mNue]);
  formatoFecha_(lg, lg.getLastRow(), 1);

  return {ok:true, tipo:'precio', codigo:cod, anterior:anterior, precio:nuevo, costo:costo,
          margen:costo > 0 ? mNue : null};
}

// ============================================================
// TAREAS Y RENDIMIENTO (v25)
// ============================================================
// Dos hojas y una regla: lo que se puede contar solo, no se marca a mano.
//
// TAREAS      = el catalogo. Que hay que hacer, quien, cada cuanto, cual es la meta.
// TAREAS_DIA  = el cumplimiento. Una fila por tarea-persona-dia. Se reescribe la misma fila, no se apila.
//
// Tres tipos de tarea:
//   AUTO   -> el avance sale de lo que la persona YA registro en el sistema (fotos nuevas, conteos,
//             ventas, demanda). Nadie la marca: se cumple sola. Es la unica que no se puede inflar.
//   ENLACE -> pide una prueba: el link de la publicacion. Sin link no hay cumplimiento.
//   CHECK  -> se marca a mano. Es la mas debil y por eso vale menos: usarla solo donde no hay rastro.
//
// Y una linea aparte para la iniciativa: tareas PROPIAS, las que nadie mando.
// No hay una nota unica. Un solo numero esconde justo lo que hay que ver: alguien puede cumplir
// todas las tareas y no vender nada, o vender mucho y no tocar el catalogo. Van separados a proposito.

var SH_TAREAS     = 'TAREAS';
var SH_TAREAS_DIA = 'TAREAS_DIA';

// TAREAS: A ID, B TITULO, C DETALLE, D TIPO, E MEDIDA, F META, G ASIGNADA_A, H FRECUENCIA,
//         I ACTIVA, J DESDE, K HASTA, L CREADA_POR, M CREADA
function shTareas_(ss) {
  return hojaAp_(ss, SH_TAREAS, ['ID','TITULO','DETALLE','TIPO','MEDIDA','META','ASIGNADA_A','FRECUENCIA',
                                 'ACTIVA','DESDE','HASTA','CREADA_POR','CREADA']);
}
// TAREAS_DIA: A FECHA, B HORA, C ID_TAREA, D TITULO, E QUIEN, F TIPO, G META, H HECHO,
//             I ESTADO, J EVIDENCIA, K NOTA, L ORIGEN
function shTareasDia_(ss) {
  return hojaAp_(ss, SH_TAREAS_DIA, ['FECHA','HORA','ID_TAREA','TITULO','QUIEN','TIPO','META','HECHO',
                                     'ESTADO','EVIDENCIA','NOTA','ORIGEN']);
}

// La primera vez deja el juego basico andando, para no empezar con una hoja en blanco.
function sembrarTareas_(ss) {
  var sh = shTareas_(ss);
  if (sh.getLastRow() >= 2) return sh;
  var hoy = new Date();
  [['T001','Abri la tienda','Marcar al abrir. Queda la hora.','CHECK','',1,'TODOS','DIARIA','SI'],
   ['T002','Cargar 10 fotos de productos','Productos sin foto, desde Cargar Fotos.','AUTO','FOTOS',10,'TODOS','DIARIA','SI'],
   ['T003','Subir 5 publicaciones','Instagram o TikTok. Pegar el link de cada una.','ENLACE','',5,'TODOS','DIARIA','SI'],
   ['T004','Contar 20 productos','Desde Inventario, pestana Contar.','AUTO','CONTEOS',20,'TODOS','L-V','SI'],
   ['T005','Registrar la demanda no atendida','Todo lo que pidieron y no habia.','AUTO','DEMANDA',3,'TODOS','DIARIA','SI']
  ].forEach(function(t) {
    sh.appendRow([t[0],t[1],t[2],t[3],t[4],t[5],t[6],t[7],t[8],
                  fechaVE_(Utilities.formatDate(hoy, TZ_VE, 'dd/MM/yyyy')),'','sistema',
                  fechaVE_(Utilities.formatDate(hoy, TZ_VE, 'dd/MM/yyyy'))]);
  });
  return sh;
}

function tareasActivas_(ss) {
  var sh = sembrarTareas_(ss);
  var out = [];
  if (sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 13).getValues().forEach(function(r, i) {
    var id = String(r[0] || '').trim();
    if (!id) return;
    out.push({fila:i + 2, id:id, titulo:String(r[1] || ''), detalle:String(r[2] || ''),
              tipo:String(r[3] || 'CHECK').trim().toUpperCase(),
              medida:String(r[4] || '').trim().toUpperCase(), meta:Number(r[5]) || 0,
              para:String(r[6] || 'TODOS').trim(), frecuencia:String(r[7] || 'DIARIA').trim().toUpperCase(),
              activa:String(r[8] || 'SI').trim().toUpperCase() !== 'NO',
              desde:iso_(r[9]), hasta:iso_(r[10])});
  });
  return out;
}

// Una tarea le toca a alguien hoy?
function tocaHoy_(t, quien, fechaIso) {
  if (!t.activa) return false;
  if (t.desde && fechaIso < t.desde) return false;
  if (t.hasta && fechaIso > t.hasta) return false;
  var para = String(t.para || 'TODOS').trim().toUpperCase();
  if (para && para !== 'TODOS' && para !== String(quien || '').trim().toUpperCase()) return false;
  if (t.frecuencia === 'L-V') {
    var p = fechaIso.split('-');
    var dia = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12).getDay();
    if (dia === 0 || dia === 6) return false;
  }
  return true;
}

// Lo que la persona YA hizo hoy, contado del propio sistema. Esto es lo que hace que una tarea AUTO
// no dependa de que alguien diga que la hizo.
function avanceAuto_(ss, medida, quien, fechaIso) {
  var q = String(quien || '').trim().toUpperCase();
  if (!q) return 0;
  var n = 0;
  if (medida === 'FOTOS') {
    var fl = ss.getSheetByName('FOTOS_LOG');
    if (fl && fl.getLastRow() >= 2) {
      fl.getRange(2, 1, fl.getLastRow() - 1, 8).getValues().forEach(function(r) {
        if (iso_(r[0]) !== fechaIso) return;
        if (String(r[7] || '').trim().toUpperCase() !== q) return;
        n += Number(r[4]) || 0;      // solo las fotos NUEVAS; volver a subir la misma no es trabajo nuevo
      });
    }
  } else if (medida === 'CONTEOS') {
    var ct = ss.getSheetByName('CONTEOS');
    if (ct && ct.getLastRow() >= 2) {
      ct.getRange(2, 1, ct.getLastRow() - 1, 15).getValues().forEach(function(r) {
        if (iso_(r[0]) !== fechaIso) return;
        if (String(r[8] || '').trim().toUpperCase() !== q) return;
        n++;
      });
    }
  } else if (medida === 'DEMANDA') {
    var dm = ss.getSheetByName('DEMANDA_NO_ATENDIDA');
    if (dm && dm.getLastRow() >= 2) {
      dm.getRange(2, 1, dm.getLastRow() - 1, 17).getValues().forEach(function(r) {
        if (iso_(r[0]) !== fechaIso) return;
        if (String(r[2] || '').trim().toUpperCase() !== q) return;
        n++;
      });
    }
  } else if (medida === 'VENTAS') {
    var v = ss.getSheetByName(SH_VENTAS);
    if (v && v.getLastRow() >= 2) {
      v.getRange(2, 1, v.getLastRow() - 1, Math.max(v.getLastColumn(), 3)).getValues().forEach(function(r) {
        if (iso_(r[0]) !== fechaIso) return;
        if (String(r[2] || '').trim().toUpperCase() !== q) return;
        n++;
      });
    }
  }
  return n;
}

// Lo ya escrito en TAREAS_DIA para una persona y un dia.
function marcasDelDia_(ss, quien, fechaIso) {
  var sh = shTareasDia_(ss), out = [];
  if (sh.getLastRow() < 2) return out;
  var q = String(quien || '').trim().toUpperCase();
  sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues().forEach(function(r, i) {
    if (iso_(r[0]) !== fechaIso) return;
    if (q && String(r[4] || '').trim().toUpperCase() !== q) return;
    out.push({fila:i + 2, fecha:iso_(r[0]), hora:horaTexto_(r[1]), id:String(r[2] || ''),
              titulo:String(r[3] || ''), quien:String(r[4] || ''), tipo:String(r[5] || ''),
              meta:Number(r[6]) || 0, hecho:Number(r[7]) || 0, estado:String(r[8] || ''),
              evidencia:String(r[9] || ''), nota:String(r[10] || ''),
              origen:String(r[11] || 'ASIGNADA')});
  });
  return out;
}

/* v25.1 — La hora, como texto.
   Se escribe "08:05" y la hoja lo convierte sola en un valor de HORA, que por dentro es una fecha
   del 30/12/1899. Al leerla de vuelta salia "Sat Dec 30 1899 12:03:20 GMT-0427" en la pantalla.
   Se arregla por los dos lados: al escribir se fuerza la celda a texto, y al leer, si vino como
   fecha, se vuelve a HH:mm — asi las filas que ya quedaron mal tambien se ven bien. */
function horaTexto_(v) {
  if (v == null || v === '') return '';
  if (esFecha_(v)) return Utilities.formatDate(v, TZ_VE, 'HH:mm');
  var t = String(v).trim();
  var m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (m) return ('0' + m[1]).slice(-2) + ':' + m[2];
  var d = new Date(t);                                   // "Sat Dec 30 1899 12:03:20 GMT-0427"
  if (!isNaN(d.getTime())) return Utilities.formatDate(d, TZ_VE, 'HH:mm');
  return t;
}

function estadoDe_(hecho, meta) {
  if (!meta) return hecho > 0 ? 'HECHA' : 'PENDIENTE';
  if (hecho >= meta) return 'HECHA';
  return hecho > 0 ? 'PARCIAL' : 'PENDIENTE';
}

// El dia de trabajo de una persona: sus tareas, cuanto lleva de cada una y lo que hizo por su cuenta.
function miDia_(ss, quien, fechaIso) {
  var f = fechaIso || Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var marcas = marcasDelDia_(ss, quien, f);
  var porId = {};
  marcas.forEach(function(m) { if (m.id) porId[m.id] = m; });

  var lista = [];
  tareasActivas_(ss).forEach(function(t) {
    if (!tocaHoy_(t, quien, f)) return;
    var m = porId[t.id] || null;
    var hecho = (t.tipo === 'AUTO') ? avanceAuto_(ss, t.medida, quien, f) : (m ? m.hecho : 0);
    lista.push({id:t.id, titulo:t.titulo, detalle:t.detalle, tipo:t.tipo, medida:t.medida,
                meta:t.meta, hecho:hecho, estado:estadoDe_(hecho, t.meta),
                evidencia:m ? m.evidencia : '', hora:m ? m.hora : '', nota:m ? m.nota : ''});
  });

  var propias = marcas.filter(function(m) { return String(m.origen).toUpperCase() === 'PROPIA'; })
                      .map(function(m) { return {titulo:m.titulo, hora:m.hora, evidencia:m.evidencia, nota:m.nota}; });

  var exigibles = lista.length;
  var hechas = lista.filter(function(t) { return t.estado === 'HECHA'; }).length;
  return {ok:true, tipo:'tareas', fecha:f, quien:quien || '', tareas:lista, propias:propias,
          hechas:hechas, exigibles:exigibles};
}

// Marca una tarea. Se reescribe la fila del dia si ya existe: una tarea-persona-dia es UNA fila.
// Una tarea AUTO no se puede marcar a mano; ahi esta su valor.
function marcarTarea_(ss, d, quien) {
  var nombre = (quien && quien.nombre) ? quien.nombre : String(d.quien || '').trim();
  if (!nombre) throw new Error('No se sabe quien marca la tarea');
  var id = String(d.idTarea || '').trim();
  if (!id) throw new Error('Falta la tarea');
  var f = String(d.fecha || '').trim() || Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  f = iso_(f) || f;

  var def = null;
  tareasActivas_(ss).forEach(function(t) { if (t.id === id) def = t; });
  if (!def) throw new Error('Esa tarea no existe: ' + id);
  if (def.tipo === 'AUTO') {
    throw new Error('"' + def.titulo + '" se cuenta sola con lo que registres en el sistema. No se marca a mano.');
  }

  var evid = String(d.evidencia || '').trim();
  var hecho;
  if (def.tipo === 'ENLACE') {
    // Sin enlace no hay cumplimiento: es toda la diferencia entre "lo hice" y "aqui esta".
    var links = evid.split(/[\s,;]+/).filter(function(u) { return /^https?:\/\//i.test(u); });
    if (!links.length) throw new Error('"' + def.titulo + '" necesita el enlace de la publicacion.');
    evid = links.join(' ');
    hecho = links.length;
  } else {
    hecho = Number(d.hecho) || 1;
  }

  var sh = shTareasDia_(ss);
  var ahora = new Date();
  var hora = Utilities.formatDate(ahora, TZ_VE, 'HH:mm');
  var yaHay = null;
  marcasDelDia_(ss, nombre, f).forEach(function(m) { if (m.id === id) yaHay = m; });
  var estado = estadoDe_(hecho, def.meta);

  if (yaHay) {
    // Se conserva la hora original: para "Abri la tienda" la primera marca es el dato.
    sh.getRange(yaHay.fila, 7, 1, 5).setValues([[def.meta, hecho, estado, evid, String(d.nota || '')]]);
  } else {
    sh.appendRow([fechaVE_(Utilities.formatDate(ahora, TZ_VE, 'dd/MM/yyyy')), hora, id, def.titulo, nombre,
                  def.tipo, def.meta, hecho, estado, evid, String(d.nota || ''), 'ASIGNADA']);
    formatoFecha_(sh, sh.getLastRow(), 1);
    formatoTexto_(sh, sh.getLastRow(), 2);
  }
  return {ok:true, tipo:'tarea_marcar', id:id, hecho:hecho, estado:estado, hora:yaHay ? yaHay.hora : hora};
}

// Una tarea que nadie mando. Es la unica medida de iniciativa que tenemos, asi que se registra aparte
// y no se mezcla con el cumplimiento: cumplir es hacer lo que se pidio, esto es otra cosa.
function tareaPropia_(ss, d, quien) {
  var nombre = (quien && quien.nombre) ? quien.nombre : String(d.quien || '').trim();
  if (!nombre) throw new Error('No se sabe quien registra la tarea');
  var titulo = String(d.titulo || '').trim();
  if (titulo.length < 4) throw new Error('Describe que hiciste, en pocas palabras.');
  if (titulo.length > 120) titulo = titulo.slice(0, 120);

  var ahora = new Date();
  var f = Utilities.formatDate(ahora, TZ_VE, 'dd/MM/yyyy');
  var sh = shTareasDia_(ss);
  sh.appendRow([fechaVE_(f), Utilities.formatDate(ahora, TZ_VE, 'HH:mm'), '', titulo, nombre,
                'PROPIA', 0, 1, 'HECHA', String(d.evidencia || '').trim(), String(d.nota || '').trim(), 'PROPIA']);
  formatoFecha_(sh, sh.getLastRow(), 1);
  formatoTexto_(sh, sh.getLastRow(), 2);
  return {ok:true, tipo:'tarea_propia', titulo:titulo};
}

// Crear, editar o apagar una tarea del catalogo. Solo socios.
function guardarTareaDef_(ss, d, quien) {
  var sh = sembrarTareas_(ss);
  var titulo = String(d.titulo || '').trim();
  var tipo = String(d.tipoTarea || 'CHECK').trim().toUpperCase();
  if (['AUTO','ENLACE','CHECK'].indexOf(tipo) < 0) throw new Error('Tipo de tarea desconocido: ' + tipo);
  var medida = String(d.medida || '').trim().toUpperCase();
  if (tipo === 'AUTO' && ['FOTOS','CONTEOS','DEMANDA','VENTAS'].indexOf(medida) < 0) {
    throw new Error('Una tarea que se cuenta sola tiene que decir que cuenta: fotos, conteos, demanda o ventas.');
  }
  if (tipo !== 'AUTO') medida = '';

  var id = String(d.idTarea || '').trim();
  var fila = 0;
  tareasActivas_(ss).forEach(function(t) { if (t.id === id) fila = t.fila; });

  // Apagar una tarea no la borra: el historico de TAREAS_DIA tiene que seguir teniendo sentido.
  if (d.apagar && fila) {
    sh.getRange(fila, 9).setValue('NO');
    return {ok:true, tipo:'tarea_def', id:id, activa:false};
  }
  if (!titulo) throw new Error('La tarea necesita un titulo');

  var hoy = new Date();
  var fila13 = [id, titulo, String(d.detalle || '').trim(), tipo, medida, Number(d.meta) || 1,
                String(d.para || 'TODOS').trim() || 'TODOS',
                String(d.frecuencia || 'DIARIA').trim().toUpperCase(),
                'SI',
                d.desde ? fechaVE_(d.desde) : fechaVE_(Utilities.formatDate(hoy, TZ_VE, 'dd/MM/yyyy')),
                d.hasta ? fechaVE_(d.hasta) : '',
                (quien && quien.nombre) ? quien.nombre : '',
                fechaVE_(Utilities.formatDate(hoy, TZ_VE, 'dd/MM/yyyy'))];

  if (fila) {
    // Al editar no se toca quien la creo ni cuando
    sh.getRange(fila, 1, 1, 11).setValues([fila13.slice(0, 11)]);
  } else {
    var n = 0;
    tareasActivas_(ss).forEach(function(t) {
      var m = /^T(\d+)$/.exec(t.id); if (m) n = Math.max(n, Number(m[1]));
    });
    fila13[0] = 'T' + ('00' + (n + 1)).slice(-3);
    sh.appendRow(fila13);
    formatoFecha_(sh, sh.getLastRow(), 10);
    formatoFecha_(sh, sh.getLastRow(), 13);
    id = fila13[0];
  }
  return {ok:true, tipo:'tarea_def', id:id, activa:true};
}

// Los tres marcadores, por persona, en un rango de fechas. Separados a proposito.
//   cumplimiento -> de lo que se le pidio, cuanto hizo. En %.
//   volumen      -> el trabajo crudo, sin convertir a nota: fotos, conteos, ventas, demanda.
//   iniciativa   -> tareas propias, y metas superadas.
//
// Se lee cada hoja UNA vez y se arma un indice por persona+dia. La version obvia — preguntar por cada
// persona y cada dia — releia la hoja entera cientos de veces y el script se caia por tiempo.
function rendimientoTareas_(ss, desde, hasta) {
  var hoyIso = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var d1 = iso_(desde) || hoyIso, d2 = iso_(hasta) || hoyIso;
  if (d2 > hoyIso) d2 = hoyIso;                 // el futuro no se exige: bajaria el % sin razon
  var dias = diasEntre_(d1, d2, 120);
  if (!dias.length) return {ok:true, tipo:'rendimiento', desde:d1, hasta:d2, personas:[], catalogo:tareasActivas_(ss)};
  var d2r = dias[dias.length - 1];

  var gente = {};
  function de(n) {
    var k = String(n || '').trim();
    if (!k) return null;
    if (!gente[k]) gente[k] = {nombre:k, exigidas:0, hechas:0, parciales:0, propias:0, superadas:0,
                               fotos:0, conteos:0, ventas:0, demanda:0, publicaciones:0, dias:{}};
    return gente[k];
  }
  function clave(n, f) { return String(n || '').trim().toUpperCase() + '|' + f; }

  // --- una pasada por cada hoja ---
  var auto = {FOTOS:{}, CONTEOS:{}, DEMANDA:{}, VENTAS:{}};
  function suma(mapa, n, f, cuanto) {
    var k = clave(n, f); mapa[k] = (mapa[k] || 0) + cuanto;
  }

  var fl = ss.getSheetByName('FOTOS_LOG');
  if (fl && fl.getLastRow() >= 2) {
    fl.getRange(2, 1, fl.getLastRow() - 1, 8).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2r) return;
      var p = de(r[7]); if (!p) return;
      var n = Number(r[4]) || 0;
      p.fotos += n; p.dias[f] = true; suma(auto.FOTOS, r[7], f, n);
    });
  }
  var ct = ss.getSheetByName('CONTEOS');
  if (ct && ct.getLastRow() >= 2) {
    ct.getRange(2, 1, ct.getLastRow() - 1, 15).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2r) return;
      var p = de(r[8]); if (!p) return;
      p.conteos++; p.dias[f] = true; suma(auto.CONTEOS, r[8], f, 1);
    });
  }
  var dm = ss.getSheetByName('DEMANDA_NO_ATENDIDA');
  if (dm && dm.getLastRow() >= 2) {
    dm.getRange(2, 1, dm.getLastRow() - 1, 17).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2r) return;
      var p = de(r[2]); if (!p) return;
      p.demanda++; p.dias[f] = true; suma(auto.DEMANDA, r[2], f, 1);
    });
  }
  var v = ss.getSheetByName(SH_VENTAS);
  if (v && v.getLastRow() >= 2) {
    v.getRange(2, 1, v.getLastRow() - 1, Math.max(v.getLastColumn(), 3)).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2r) return;
      var p = de(r[2]); if (!p) return;
      p.ventas++; p.dias[f] = true; suma(auto.VENTAS, r[2], f, 1);
    });
  }

  // Lo marcado a mano, indexado por persona+dia+tarea
  var marcado = {};
  var shD = shTareasDia_(ss);
  if (shD.getLastRow() >= 2) {
    shD.getRange(2, 1, shD.getLastRow() - 1, 12).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f || f < d1 || f > d2r) return;
      var p = de(r[4]); if (!p) return;
      p.dias[f] = true;
      if (String(r[11] || '').toUpperCase() === 'PROPIA') { p.propias++; return; }
      if (String(r[5] || '').toUpperCase() === 'ENLACE') p.publicaciones += Number(r[7]) || 0;
      var id = String(r[2] || '').trim();
      if (id) marcado[clave(r[4], f) + '|' + id] = Number(r[7]) || 0;
    });
  }

  // --- el cumplimiento, dia por dia y persona por persona ---
  // Se recorre el rango COMPLETO, no solo los dias con actividad: un dia en que no se hizo nada es
  // justamente el dia que hay que contar. Contar solo los dias trabajados daria 100% a quien no vino.
  var defs = tareasActivas_(ss);
  Object.keys(gente).forEach(function(nom) {
    var p = gente[nom];
    dias.forEach(function(f) {
      defs.forEach(function(t) {
        if (!tocaHoy_(t, nom, f)) return;
        p.exigidas++;
        var hecho = (t.tipo === 'AUTO') ? (auto[t.medida] ? (auto[t.medida][clave(nom, f)] || 0) : 0)
                                        : (marcado[clave(nom, f) + '|' + t.id] || 0);
        var est = estadoDe_(hecho, t.meta);
        if (est === 'HECHA') p.hechas++;
        else if (est === 'PARCIAL') p.parciales++;
        if (t.meta && hecho > t.meta) p.superadas++;
      });
    });
  });

  var lista = Object.keys(gente).map(function(k) {
    var p = gente[k];
    p.diasActivos = Object.keys(p.dias).length;
    delete p.dias;
    p.cumplimiento = p.exigidas ? Math.round(p.hechas * 100 / p.exigidas) : null;
    return p;
  }).sort(function(a, b) { return (b.cumplimiento || 0) - (a.cumplimiento || 0); });

  return {ok:true, tipo:'rendimiento', desde:d1, hasta:d2r, dias:dias.length,
          personas:lista, catalogo:defs};
}

// Los dias del rango, en aaaa-mm-dd. Con tope, para que un rango absurdo no tumbe el script.
function diasEntre_(d1, d2, tope) {
  var out = [];
  var a = d1.split('-'), b = d2.split('-');
  if (a.length !== 3 || b.length !== 3) return out;
  var cur = new Date(Number(a[0]), Number(a[1]) - 1, Number(a[2]), 12);
  var fin = new Date(Number(b[0]), Number(b[1]) - 1, Number(b[2]), 12);
  while (cur <= fin && out.length < (tope || 120)) {
    out.push(Utilities.formatDate(cur, TZ_VE, 'yyyy-MM-dd'));
    cur = new Date(cur.getTime() + 24 * 3600 * 1000);
    cur.setHours(12, 0, 0, 0);
  }
  return out;
}

// Deja las dos hojas creadas y con las tareas de arranque. Se corre una sola vez desde el editor.
function prepararTareas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  sembrarTareas_(ss);
  shTareasDia_(ss);
  return 'Listo: hojas TAREAS y TAREAS_DIA creadas.';
}

// ============================================================
// CANALES Y FLUJO DE CAJA (v28)
// ============================================================
// CANALES: A CUENTA, B METODO, C SENTIDO (ENTRA | SALE | AMBOS), D ETIQUETA, E FIJO, F PCT, G ACTIVO, H MINIMO
//   (v28.3) comision = FIJO + monto x PCT / 100, nunca menos que MINIMO. Todo en la moneda de la cuenta.
//   - CUENTA tiene que existir y estar activa en CUENTAS: de ahi sale la MONEDA. Nadie la escribe al registrar.
//   - FIJO es la comision fija por operacion y PCT la porcentual (1,5 = 1,5%), en la moneda de la cuenta.
//   - ETIQUETA es lo que se ve en las pantallas. El orden de las filas es el orden en pantalla.
// Agregar un banco, un metodo o cambiar una comision es editar la hoja: no hace falta tocar codigo.
var CANALES_CAB = ['CUENTA', 'METODO', 'SENTIDO', 'ETIQUETA', 'FIJO', 'PCT', 'ACTIVO'];
var CANALES_DEFECTO = [
  // Pago Movil: recibir no cuesta; enviar cuesta 0,3% con minimo Bs 14, en cualquier banco.
  ['Efectivo USD',          'Efectivo',       'AMBOS', 'Efectivo USD',          0, 0,   'SI', 0],
  ['Efectivo Bs',           'Efectivo',       'AMBOS', 'Efectivo Bs',           0, 0,   'SI', 0],
  ['Banesco',               'Pago Movil',     'ENTRA', 'Pago Movil Banesco',    0, 0,   'SI', 0],
  ['Banesco',               'Pago Movil',     'SALE',  'Pago Movil Banesco',    0, 0.3, 'SI', 14],
  ['Banesco',               'Transferencia',  'SALE',  'Transferencia Banesco', 0, 0,   'SI', 0],
  ['Bancrecer',             'Pago Movil',     'ENTRA', 'Pago Movil Bancrecer',  0, 0,   'SI', 0],
  ['Bancrecer',             'Pago Movil',     'SALE',  'Pago Movil Bancrecer',  0, 0.3, 'SI', 14],
  ['Bancamiga',             'Pago Movil',     'SALE',  'Pago Movil Bancamiga',  0, 0.3, 'SI', 14],
  // Punto Bancamiga (debito): 0,75% al liquidar + 1,5% de lo liquidado, cobrado aparte = 2,23875% de lo pasado.
  ['Bancamiga',             'Punto de Venta', 'ENTRA', 'Punto Bancamiga',       0, 2.23875, 'SI', 0],
  ['Bancrecer',             'Punto de Venta', 'ENTRA', 'Punto Bancrecer',       0, 0,   'NO', 0],   // hoy no tiene punto
  ['Cashea',                'Cashea',         'ENTRA', 'Cashea',                0, 0,   'SI', 0],
  // Cargos del banco que no son por una operacion (mantenimiento, SMS, estado de cuenta): se registran como gasto.
  ['Bancamiga',             'Cargo del banco', 'SALE', 'Cargo del banco Bancamiga',      0, 0, 'SI', 0],
  ['Bancrecer',             'Cargo del banco', 'SALE', 'Cargo del banco Bancrecer',      0, 0, 'SI', 0],
  // OB es UNA sola via: por donde mueve OB el dinero (Zelle, Binance, efectivo) lo maneja OB por dentro.
  ['OB International',      'OB',             'AMBOS', 'OB International',      0, 0,   'SI', 0]
];

// La primera vez, las comisiones se copian de METODOS_PAGO (lo que hoy cobra cada metodo), por etiqueta.
function semillaCanales_(ss) {
  var sem = CANALES_DEFECTO.map(function(r) { return r.slice(); });
  try {
    var shM = ss.getSheetByName('METODOS_PAGO');
    if (shM && shM.getLastRow() >= 2) {
      var porEtq = {};
      shM.getRange(2, 1, shM.getLastRow() - 1, 6).getValues().forEach(function(r) {
        var k = String(r[0] || '').trim().toUpperCase(); if (k) porEtq[k] = r;
      });
      sem.forEach(function(r) {
        var m = porEtq[String(r[3]).toUpperCase()];
        if (m) { r[4] = Number(m[4]) || 0; r[5] = Number(m[5]) || 0; }
      });
    }
  } catch (e) {}
  return sem;
}

// Canales utilizables: cuenta activa, metodo escrito y sentido valido. Cada uno trae la moneda de su cuenta.
function listaCanales_(ss) {
  var sh = ss.getSheetByName('CANALES');
  if (!sh) {
    var lkC = LockService.getScriptLock();
    if (lkC.tryLock(8000)) {
      try {
        sh = ss.getSheetByName('CANALES');
        if (!sh) {
          sh = hojaSemilla_(ss, 'CANALES', CANALES_CAB, semillaCanales_(ss));
          if (sh) {
            sh.getRange(1, 9).setValue('Cada fila habilita un metodo en una cuenta. SENTIDO: ENTRA, SALE o AMBOS. ' +
              'FIJO y PCT son la comision en la moneda de la cuenta (PCT 1,5 = 1,5%). La moneda la define la hoja CUENTAS.');
          }
          SpreadsheetApp.flush();
        } else {
          sh = hojaSemilla_(ss, 'CANALES', CANALES_CAB, null);
        }
      } finally { lkC.releaseLock(); }
    }
    if (!sh) return [];
  } else {
    sh = hojaSemilla_(ss, 'CANALES', CANALES_CAB, null);
  }
  if (!sh || sh.getLastRow() < 2) return [];
  var cuentas = {};
  listaCuentas_(ss).forEach(function(c) { cuentas[c.cuenta.toUpperCase()] = c; });
  var out = [];
  try { if (!String(sh.getRange(1, 8).getValue() || '').trim()) sh.getRange(1, 8).setValue('MINIMO'); } catch (eH) {}
  sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function(r) {
    var c = cuentas[String(r[0] || '').trim().toUpperCase()];
    var metodo = String(r[1] || '').trim();
    var sentido = String(r[2] || '').trim().toUpperCase();
    if (!c || !metodo || metodo.length > 40) return;
    if (sentido !== 'ENTRA' && sentido !== 'SALE' && sentido !== 'AMBOS') return;
    if (!siNo_(r[6], true)) return;
    var etq = String(r[3] || '').trim() || (metodo + ' ' + c.cuenta);
    out.push({cuenta:c.cuenta, moneda:c.moneda, ob:c.ob, metodo:metodo, sentido:sentido, etiqueta:etq.slice(0, 60),
              fijo:Number(r[4]) || 0, pct:Number(r[5]) || 0, minimo:Number(r[7]) || 0});
  });
  return out;
}
// v28.3 — comision de un canal sobre un monto (en la moneda de su cuenta)
function comisionCanal_(c, monto) {
  if (!c) return 0;
  var v = (Number(c.fijo) || 0) + (Number(monto) || 0) * (Number(c.pct) || 0) / 100;
  if (c.minimo && v < c.minimo) v = c.minimo;
  return v > 0 ? round2_(v) : 0;
}
function canalSirve_(c, sentido) {
  var s = String(sentido || 'ENTRA').toUpperCase();
  return c.sentido === 'AMBOS' || c.sentido === s;
}

// Mismo formato que METODOS_PAGO, para que las pantallas no cambien su forma de leerlo.
// banco = la CUENTA (tambien en efectivo): asi cada pago queda amarrado a su cuenta.
function metodosDesdeCanales_(ss, sentido) {
  var s = String(sentido || 'entra').toLowerCase() === 'sale' ? 'SALE' : 'ENTRA';
  var lista;
  try { lista = listaCanales_(ss); } catch (e) { return null; }
  return lista.filter(function(c) { return canalSirve_(c, s); }).map(function(c) {
    return {label:c.etiqueta, metodo:c.metodo, banco:c.cuenta, moneda:c.moneda, fijo:c.fijo, pct:c.pct, minimo:c.minimo || 0,
            credito:false, cuenta:c.cuenta, ob:c.ob};
  });
}

function cuentaPorNombre_(ss, nombre, conInactivas) {
  var n = String(nombre || '').trim().toUpperCase();
  if (!n) return null;
  return listaCuentas_(ss, conInactivas).filter(function(c) { return c.cuenta.toUpperCase() === n; })[0] || null;
}

// A que cuenta pertenece un pago guardado. Sirve para lo nuevo y para el historico:
//   - BANCO con el nombre de una cuenta -> esa cuenta (Zelle o Binance, aunque esten apagadas, son OB);
//   - Efectivo sin banco -> Efectivo USD o Efectivo Bs segun la moneda;
//   - metodo Zelle o Binance -> OB International.
// cuentasMap: {NOMBRE: cuenta} con TODAS las cuentas, activas o no.
function resolverCuenta_(cuentasMap, metodo, banco, moneda) {
  var b = String(banco || '').trim().toUpperCase(), m = String(metodo || '').trim().toUpperCase();
  var ob = cuentasMap[CUENTA_OB.toUpperCase()];
  if (b === 'ZELLE' || b === 'BINANCE' || m === 'ZELLE' || m === 'BINANCE') return ob || null;
  if (b && cuentasMap[b]) return cuentasMap[b];
  if (m === 'EFECTIVO' || m.indexOf('EFECTIVO') === 0) {
    var mon = String(moneda || '').toUpperCase();
    if (mon === 'USD') return cuentasMap['EFECTIVO USD'] || null;
    if (mon === 'BS')  return cuentasMap['EFECTIVO BS'] || null;
    return null;   // efectivo sin moneda: no se sabe a cual caja fue
  }
  if (m && cuentasMap[m]) return cuentasMap[m];   // liquidaciones viejas guardaban la cuenta en METODO
  return null;
}

// Para lo que registran los socios (gastos, pagos a proveedor): o el canal existe y la moneda es la de la
// cuenta, o no se escribe nada y la pantalla dice por que.
function exigirCanal_(ss, metodo, banco, moneda, sentido) {
  var todas = {};
  listaCuentas_(ss, true).forEach(function(c) { todas[c.cuenta.toUpperCase()] = c; });
  var cta = resolverCuenta_(todas, metodo, banco, moneda);
  if (!cta) throw rechazo_('No se sabe de que cuenta sale el dinero (' + (metodo || 'sin metodo') + (banco ? ' ' + banco : '') +
                           '). Elige un metodo de la lista.');
  if (!cta.activa) throw rechazo_('La cuenta ' + cta.cuenta + ' esta desactivada en la hoja CUENTAS.');
  var canales = listaCanales_(ss);
  if (canales.length) {
    var m = String(metodo || '').trim().toUpperCase();
    var ok = canales.filter(function(c) { return c.cuenta === cta.cuenta && c.metodo.toUpperCase() === m && canalSirve_(c, sentido); })[0];
    if (!ok) {
      var hab = canales.filter(function(c) { return c.cuenta === cta.cuenta && canalSirve_(c, sentido); }).map(function(c) { return c.metodo; });
      throw rechazo_(cta.cuenta + ' no tiene habilitado "' + (metodo || '?') + '" para ' + (String(sentido).toUpperCase() === 'SALE' ? 'sacar' : 'recibir') +
                     ' dinero.' + (hab.length ? ' Habilitado: ' + hab.join(', ') + '.' : ' No tiene ningun metodo habilitado (hoja CANALES).') +
                     ' Si la pantalla es vieja, toca Actualizar.');
    }
  }
  var mon = String(moneda || '').trim().toUpperCase();
  if (mon && mon !== cta.moneda) {
    throw rechazo_(cta.cuenta + ' es una cuenta en ' + (cta.moneda === 'BS' ? 'bolivares' : 'dolares') + ' y el monto vino en ' +
                   (mon === 'BS' ? 'bolivares' : 'dolares') + '. Revisa la moneda: no se registro nada.');
  }
  return cta;
}

// ------------------------------------------------------------
// action=dinero — EL FLUJO DE CAJA
// ------------------------------------------------------------
// Saldo de una cuenta = su ultimo SALDO_INICIAL + todo lo que entro y salio desde esa fecha (incluida)
//                       - las comisiones estimadas de cada operacion.
// Sin SALDO_INICIAL la cuenta muestra entradas y salidas, pero NO saldo: un saldo inventado es peor que ninguno.
// Lo que no se puede asignar a una cuenta (efectivo viejo sin moneda, metodo desconocido) va en sinCuenta,
// con su monto, en vez de esconderse dentro de un total.
function estadoDinero_(ss, desde, hasta) {
  var d1 = desde || '0000-00-00', d2 = hasta || '9999-99-99';
  var cfg = leerConfig_(ss), tasaHoy = Number(cfg.tasa) || 0;
  var cuentas = listaCuentas_(ss, true);
  var porNombre = {};
  cuentas.forEach(function(c) { porNombre[c.cuenta.toUpperCase()] = c; });
  var canales = [];
  try { canales = listaCanales_(ss); } catch (e) {}

  var movs = [], sinCuenta = [], avisos = [];
  function n_(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function comisionDe(cta, metodo, sentido, monto) {
    var m = String(metodo || '').trim().toUpperCase();
    var c = canales.filter(function(k) { return k.cuenta === cta.cuenta && k.metodo.toUpperCase() === m && canalSirve_(k, sentido); })[0];
    return comisionCanal_(c, monto);
  }
  // Convierte un monto a la moneda de la cuenta. tasa = la de la operacion si existe; si no, la de hoy.
  function aMoneda(monto, deMon, cta, tasa) {
    var t = n_(tasa) || tasaHoy;
    if (!deMon || deMon === cta.moneda) return {monto:monto, estimado:false};
    if (!t) return {monto:0, estimado:true};
    return {monto:round2_(cta.moneda === 'BS' ? monto * t : monto / t), estimado:true};
  }
  // signo: +1 entra a la cuenta, -1 sale. monto siempre positivo y en la moneda de la cuenta.
  function agregar(o) {
    if (!o.cuenta) { sinCuenta.push(o); return; }
    if (!(o.monto > 0)) return;
    // v28.1 — cuenta que es DE otra (Banesco de OB): la comision se calcula con el canal real y todo pasa a la
    // cuenta madre en SU moneda, a la tasa de la operacion. El metodo conserva de donde vino.
    var madre = o.cuenta.de ? porNombre[String(o.cuenta.de).toUpperCase()] : null;
    if (madre && madre !== o.cuenta) {
      var com0 = o.sinComision ? 0 : comisionDe(o.cuenta, o.metodo, o.signo > 0 ? 'ENTRA' : 'SALE', o.monto);
      var tM = n_(o.tasa) || tasaHoy;
      var conv = aMoneda(o.monto, o.cuenta.moneda, madre, tM);
      var convC = com0 ? aMoneda(com0, o.cuenta.moneda, madre, tM).monto : 0;
      o.metodo = (o.metodo ? o.metodo + ' ' : '') + o.cuenta.cuenta;
      o.cuenta = madre; o.monto = conv.monto; o.estimado = o.estimado || !n_(o.tasa);
      if (!(o.monto > 0)) { o.motivo = 'Sin tasa para pasar a ' + madre.cuenta; o.cuenta = null; sinCuenta.push(o); return; }
      o.sinComision = true; o.comisionFija = convC;
    }
    var t = n_(o.tasa) || tasaHoy;
    o.usd = o.cuenta.moneda === 'USD' ? o.monto : (t ? round2_(o.monto / t) : 0);
    o.comision = o.comisionFija || (o.sinComision ? 0 : comisionDe(o.cuenta, o.metodo, o.signo > 0 ? 'ENTRA' : 'SALE', o.monto));
    o.comisionUSD = o.comision ? (o.cuenta.moneda === 'USD' ? o.comision : (t ? round2_(o.comision / t) : 0)) : 0;
    movs.push(o);
  }
  function filas(nombre, ancho) {
    var sh = ss.getSheetByName(nombre);
    if (!sh || sh.getLastRow() < 2) return [];
    // v28.25: si la hoja tiene menos columnas que las pedidas, se lee lo que hay y se rellena (antes daba error)
    var hay = Math.min(Math.max(ancho, 1), sh.getMaxColumns());
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, hay).getValues();
    if (hay < ancho) v.forEach(function(r) { while (r.length < ancho) r.push(''); });
    return v;
  }

  // 1) VENTAS: hasta 3 pagos por venta. No cuentan el credito ni el anticipo de un apartado (ese dinero ya
  //    entro por APARTADOS_MOV), ni la entrega de un apartado (VAP-): su pago final tambien esta en APARTADOS_MOV.
  var shV = ss.getSheetByName(SH_VENTAS);
  if (shV && shV.getLastRow() >= 2) {
    var anchoV = Math.max(shV.getLastColumn(), 30);
    shV.getRange(2, 1, shV.getLastRow() - 1, anchoV).getValues().forEach(function(r) {
      var f = iso_(r[0]); if (!f) return;
      var idV = String(r[23] || '');
      if (idV.indexOf('VAP-') === 0) return;
      var totUsd = usdCelda_(r[5]), totBs = n_(r[6]);
      var tasaV = (totUsd > 0 && totBs > 0) ? totBs / totUsd : 0;
      for (var k = 0; k < 3; k++) {
        var met = String(r[7 + k * 3] || '').trim(), ban = String(r[8 + k * 3] || '').trim(), monto = n_(r[9 + k * 3]);
        var mon = String(r[27 + k] || '').trim().toUpperCase();
        if (!met || !(monto > 0)) continue;
        var mu = met.toUpperCase();
        if (mu === 'CREDITO' || mu === 'POR COBRAR' || mu.indexOf('ANTICIPO') === 0) continue;
        var estimado = false;
        if (!mon) {
          // Sin moneda guardada: un banco es en su moneda; efectivo viejo se decide por el tamano del monto.
          if (mu === 'EFECTIVO' && !ban) { mon = monto <= 300 ? 'USD' : 'BS'; estimado = true; }
        }
        var cta = resolverCuenta_(porNombre, met, ban, mon);
        if (cta && !mon) mon = cta.moneda;
        var base = {fecha:f, origen:'VENTA', ref:'Nota ' + (r[24] || '?'), desc:String(r[25] || 'Particular'), metodo:met,
                    signo:1, tasa:tasaV, estimado:estimado};
        if (!cta) { base.monto = monto; base.moneda = mon || '?'; base.motivo = 'Metodo sin cuenta: ' + met + (ban ? ' ' + ban : ''); agregar(base); continue; }
        var cv = aMoneda(monto, mon, cta, tasaV);
        base.cuenta = cta; base.monto = cv.monto; base.estimado = estimado || cv.estimado;
        agregar(base);
      }
    });
  }

  // 2) ABONOS de clientes (CXC_MOV). La compensacion con comisiones y el credito a favor no son dinero.
  filas('CXC_MOV', 16).forEach(function(r) {
    if (String(r[4]).toUpperCase() !== 'ABONO') return;
    var f = iso_(r[0]); if (!f) return;
    var met = String(r[11] || '').trim(), mu = met.toUpperCase();
    if (mu === 'COMPENSACION' || mu === 'CREDITO A FAVOR' || !met) return;
    var mon = String(r[8] || '').trim().toUpperCase(), monto = n_(r[9]) || n_(r[7]);
    if (!mon) mon = 'USD';
    var cta = resolverCuenta_(porNombre, met, r[12], mon);
    var base = {fecha:f, origen:'ABONO', ref:String(r[5] || ''), desc:String(r[2] || ''), metodo:met, signo:1, tasa:r[10]};
    if (!cta) { base.monto = monto; base.moneda = mon; base.motivo = 'Metodo sin cuenta: ' + met; agregar(base); return; }
    var cv = aMoneda(monto, mon, cta, r[10]);
    base.cuenta = cta; base.monto = cv.monto; base.estimado = cv.estimado;
    agregar(base);
  });

  // 3) APARTADOS: abonos entran; la devolucion del anticipo sale. El credito a favor no mueve dinero.
  filas('APARTADOS_MOV', 13).forEach(function(r) {
    var t = String(r[3] || '').toUpperCase(); if (t !== 'ABONO' && t !== 'DEVOLUCION') return;
    var f = iso_(r[1]); if (!f) return;
    var met = String(r[8] || '').trim(), mon = String(r[5] || 'USD').trim().toUpperCase(), monto = n_(r[6]) || n_(r[4]);
    var cta = resolverCuenta_(porNombre, met, r[9], mon);
    var base = {fecha:f, origen:'APARTADO', ref:String(r[0] || ''), desc:t === 'ABONO' ? 'Abono de apartado' : 'Devolucion de apartado',
                metodo:met, signo:t === 'ABONO' ? 1 : -1, tasa:r[7]};
    if (!cta) { base.monto = monto; base.moneda = mon; base.motivo = 'Metodo sin cuenta: ' + (met || '(vacio)'); agregar(base); return; }
    var cv = aMoneda(monto, mon, cta, r[7]);
    base.cuenta = cta; base.monto = cv.monto; base.estimado = cv.estimado;
    agregar(base);
  });

  // 4) DEVOLUCIONES y cambios: diferencia < 0 se le devolvio al cliente; > 0 el cliente pago la diferencia.
  filas('DEVOLUCIONES', 16).forEach(function(r) {
    var dif = n_(r[9]); if (!dif) return;
    var res = String(r[10] || '').toUpperCase();
    if (res === 'CREDITO_A_FAVOR') return;
    var f = iso_(r[1]); if (!f) return;
    var met = String(r[11] || '').trim();
    var cta = resolverCuenta_(porNombre, met, r[12], '');
    var base = {fecha:f, origen:'DEVOLUCION', ref:'Dev ' + r[0] + ' / nota ' + r[3], desc:String(r[5] || ''), metodo:met,
                signo:dif > 0 ? 1 : -1, estimado:true};
    if (!cta) { base.monto = Math.abs(dif); base.moneda = 'USD'; base.motivo = 'Metodo sin cuenta: ' + (met || '(vacio)'); agregar(base); return; }
    var cv = aMoneda(Math.abs(dif), 'USD', cta, 0);
    base.cuenta = cta; base.monto = cv.monto;
    agregar(base);
  });

  // 5) GASTOS pagados con dinero de la tienda (si lo pago un socio, no salio de ninguna cuenta: es su prestamo).
  filas('GASTOS', 16).forEach(function(r) {
    var pp = String(r[12] || '').toUpperCase();
    if (pp === 'RODOLFO' || pp === 'JAVIER') return;
    if (pp === 'INVENTARIO') return;     // v28.8: consumo interno, salio mercancia, no dinero
    var f = iso_(r[1]); if (!f) return;
    var met = String(r[10] || '').trim(), mon = String(r[6] || '').trim().toUpperCase();
    var cta = resolverCuenta_(porNombre, met, r[11], mon);
    var base = {fecha:f, origen:'GASTO', ref:String(r[0] || ''), desc:String(r[3] || '') + ' - ' + String(r[4] || ''), metodo:met,
                signo:-1, tasa:r[7]};
    if (!cta) { base.monto = n_(r[5]); base.moneda = mon || '?'; base.motivo = 'Metodo sin cuenta: ' + (met || '(vacio)'); agregar(base); return; }
    // MONTO_USD (I) y MONTO_BS (J) ya vienen corregidos: se usa el de la moneda de la cuenta.
    base.cuenta = cta; base.monto = cta.moneda === 'BS' ? n_(r[9]) : n_(r[8]);
    base.estimado = !!(mon && mon !== cta.moneda);
    agregar(base);
  });

  // 6) PAGOS A PROVEEDOR (CXP_MOV ABONO)
  filas('CXP_MOV', 15).forEach(function(r) {
    if (String(r[3]).toUpperCase() !== 'ABONO') return;
    var f = iso_(r[0]); if (!f) return;
    var met = String(r[10] || '').trim(), mon = String(r[7] || 'USD').trim().toUpperCase();
    var cta = resolverCuenta_(porNombre, met, r[11], mon);
    var base = {fecha:f, origen:'PROVEEDOR', ref:String(r[5] || r[4] || ''), desc:String(r[2] || ''), metodo:met, signo:-1, tasa:r[9]};
    if (!cta) { base.monto = n_(r[6]); base.moneda = 'USD'; base.motivo = 'Cuenta desconocida: ' + (r[11] || met || '(vacia)'); agregar(base); return; }
    var cv = (mon === cta.moneda && n_(r[8]) > 0) ? {monto:n_(r[8]), estimado:false} : aMoneda(n_(r[6]), 'USD', cta, r[9]);
    base.cuenta = cta; base.monto = cv.monto; base.estimado = cv.estimado;
    agregar(base);
  });

  // 7) COMPRAS DE CONTADO costeadas, pagadas por la tienda (no por un socio)
  filas('COMPRAS', 22).forEach(function(r) {
    if (String(r[8] || '').toUpperCase() !== 'COSTEADA') return;
    if (String(r[14] || 'CONTADO').toUpperCase() !== 'CONTADO') return;
    if (String(r[19] || '').trim()) return;
    var total = n_(r[9]) + n_(r[21]); if (!(total > 0)) return;   // v28.25: con factura fiscal sale base + IVA
    var f = iso_(r[1]); if (!f) return;
    var met = String(r[17] || '').trim();
    var cta = resolverCuenta_(porNombre, met, r[18], '');
    var base = {fecha:f, origen:'COMPRA', ref:String(r[0] || ''), desc:'Compra de contado ' + String(r[3] || r[2] || ''), metodo:met || '?', signo:-1};
    if (!cta) { base.monto = total; base.moneda = 'USD'; base.motivo = 'Compra de contado sin cuenta' + (r[18] ? ': ' + r[18] : ''); agregar(base); return; }
    var cv = aMoneda(total, 'USD', cta, 0);
    base.cuenta = cta; base.monto = cv.monto; base.estimado = cv.estimado; base.sinComision = true;
    agregar(base);
  });

  // 8) LIQUIDACIONES de aliados: lo que se les pago en dinero
  filas('LIQUIDACIONES', 17).forEach(function(r) {
    var pag = n_(r[8]); if (!(pag > 0)) return;
    var f = iso_(r[1]); if (!f) return;
    var nueva = !!String(r[15] || '').trim();            // v28.27: trae BANCO, moneda y monto exacto
    var cta = nueva ? resolverCuenta_(porNombre, r[9], r[15], r[13]) : resolverCuenta_(porNombre, r[9], r[9], '');
    var base = {fecha:f, origen:'ALIADO', ref:String(r[0] || ''), desc:'Liquidacion ' + String(r[3] || ''), metodo:String(r[9] || ''), signo:-1, tasa:r[10]};
    if (!cta) { base.monto = pag; base.moneda = 'USD'; base.motivo = 'Liquidacion sin cuenta: ' + (r[15] || r[9] || '(vacia)'); agregar(base); return; }
    var mon = String(r[13] || '').toUpperCase();
    var cv = (nueva && mon === cta.moneda && n_(r[14]) > 0) ? {monto:n_(r[14]), estimado:false} : aMoneda(pag, 'USD', cta, r[10]);
    base.cuenta = cta; base.monto = cv.monto; base.estimado = cv.estimado; base.sinComision = !nueva;
    agregar(base);
  });

  // 9) MOV_CUENTAS: saldo inicial, traspasos, cambios con OB, ajustes y socios
  var iniciales = {};   // CUENTA -> {fecha, monto}
  var opsOB = [];
  filas('MOV_CUENTAS', 18).forEach(function(r) {
    var f = iso_(r[1]); if (!f) return;
    var tipo = String(r[3] || '').toUpperCase();
    var o = porNombre[String(r[4] || '').trim().toUpperCase()], dd = porNombre[String(r[7] || '').trim().toUpperCase()];
    var mo = n_(r[5]), md = n_(r[8]), tasa = n_(r[10]);
    if (tipo === 'SALDO_INICIAL') {
      if (dd) {
        var k = dd.cuenta.toUpperCase(), prev = iniciales[k];
        if (!prev || f >= prev.fecha) iniciales[k] = {fecha:f, monto:md};
      }
      return;
    }
    var etq = {TRASPASO:'Traspaso', CAMBIO_OB:'Cambio con OB', AJUSTE_ENTRA:'Ajuste: sobra', AJUSTE_SALE:'Ajuste: falta',
               RETIRO_SOCIO:'Retiro de socio', REEMBOLSO_SOCIO:'Reembolso a socio', APORTE_SOCIO:'Aporte de socio'}[tipo] || tipo;
    var desc = etq + (r[11] ? ' ' + r[11] : '') + (r[13] ? ' - ' + r[13] : '');
    if (o)  agregar({fecha:f, origen:'MOVIMIENTO', ref:String(r[0] || ''), desc:desc + (dd ? ' (a ' + dd.cuenta + ')' : ''),
                     metodo:etq + (r[14] ? ' · ' + r[14] : ''), signo:-1, cuenta:o, monto:mo, tasa:tasa, sinComision:true,
                     comisionFija:n_(r[15]), tipoMov:tipo});
    if (dd) agregar({fecha:f, origen:'MOVIMIENTO', ref:String(r[0] || ''), desc:desc + (o ? ' (de ' + o.cuenta + ')' : ''), metodo:etq,
                     signo:1, cuenta:dd, monto:md, tasa:tasa, sinComision:true, tipoMov:tipo});
    if ((o && o.ob) || (dd && dd.ob)) {
      opsOB.push({fecha:f, id:String(r[0] || ''), tipo:etq, sale:o ? o.cuenta : '', montoSale:mo, monedaSale:o ? o.moneda : '',
                  entra:dd ? dd.cuenta : '', montoEntra:md, monedaEntra:dd ? dd.moneda : '', tasa:tasa,
                  quien:String(r[12] || ''), notas:String(r[13] || ''), tasaTrabajo:n_(r[16]), difUSD:n_(r[17])});
    }
  });

  // ---- Saldos ----
  var resumen = {};
  cuentas.forEach(function(c) {
    var ini = iniciales[c.cuenta.toUpperCase()];
    resumen[c.cuenta] = {cuenta:c.cuenta, moneda:c.moneda, activa:c.activa, ob:c.ob, porCobrar:!!c.porCobrar, partes:cuentas.filter(function(k) { return k.de && k.activa && k.de.toUpperCase() === c.cuenta.toUpperCase(); }).map(function(k) { return k.cuenta; }),
                         saldoInicial:ini ? ini.monto : null, fechaInicial:ini ? ini.fecha : '',
                         saldo:ini ? ini.monto : null, entra:0, sale:0, comision:0, n:0, sinMovSaldo:0};
  });
  movs.forEach(function(m) {
    var r = resumen[m.cuenta.cuenta]; if (!r) return;
    if (r.saldo !== null && m.fecha >= r.fechaInicial) r.saldo = round2_(r.saldo + m.signo * m.monto - m.comision);
    if (m.fecha >= d1 && m.fecha <= d2) {
      if (m.signo > 0) r.entra = round2_(r.entra + m.monto); else r.sale = round2_(r.sale + m.monto);
      r.comision = round2_(r.comision + m.comision); r.n++;
    }
  });
  var listaRes = cuentas.map(function(c) {
    var r = resumen[c.cuenta];
    r.saldoUSD = r.saldo === null ? null : (c.moneda === 'USD' ? r.saldo : (tasaHoy ? round2_(r.saldo / tasaHoy) : null));
    return r;
  }).filter(function(r) { var c = porNombre[r.cuenta.toUpperCase()]; return !(c && c.de) && (r.activa || r.n || r.saldo !== null); });

  // ---- Flujo del periodo ----
  var enPer = movs.filter(function(m) { return m.fecha >= d1 && m.fecha <= d2; });
  var flujo = {entraUSD:0, saleUSD:0, comisionUSD:0, porOrigen:{}, porCanal:{}, internoUSD:0};
  enPer.forEach(function(m) {
    // Lo que solo se mueve entre cuentas de la tienda (traspasos y cambios) no es ni ingreso ni egreso.
    var interno = m.tipoMov === 'TRASPASO' || m.tipoMov === 'CAMBIO_OB';
    if (interno) { if (m.signo > 0) flujo.internoUSD = round2_(flujo.internoUSD + m.usd); }
    else if (m.signo > 0) flujo.entraUSD = round2_(flujo.entraUSD + m.usd); else flujo.saleUSD = round2_(flujo.saleUSD + m.usd);
    flujo.comisionUSD = round2_(flujo.comisionUSD + m.comisionUSD);
    if (!interno) {
      var o = flujo.porOrigen[m.origen] || (flujo.porOrigen[m.origen] = {entraUSD:0, saleUSD:0, n:0});
      if (m.signo > 0) o.entraUSD = round2_(o.entraUSD + m.usd); else o.saleUSD = round2_(o.saleUSD + m.usd);
      o.n++;
    }
    var kc = m.cuenta.cuenta + '|' + m.metodo;
    var c = flujo.porCanal[kc] || (flujo.porCanal[kc] = {cuenta:m.cuenta.cuenta, moneda:m.cuenta.moneda, metodo:m.metodo, entra:0, sale:0, comision:0, n:0});
    if (m.signo > 0) c.entra = round2_(c.entra + m.monto); else c.sale = round2_(c.sale + m.monto);
    c.comision = round2_(c.comision + m.comision); c.n++;
  });
  flujo.netoUSD = round2_(flujo.entraUSD - flujo.saleUSD - flujo.comisionUSD);
  flujo.porCanal = Object.keys(flujo.porCanal).map(function(k) { return flujo.porCanal[k]; })
    .sort(function(a, b) { return a.cuenta.localeCompare(b.cuenta) || (b.entra + b.sale) - (a.entra + a.sale); });

  var lista = enPer.slice().sort(function(a, b) { return b.fecha.localeCompare(a.fecha); }).slice(0, 400).map(function(m) {
    return {fecha:m.fecha, cuenta:m.cuenta.cuenta, moneda:m.cuenta.moneda, origen:m.origen, ref:m.ref, desc:m.desc, metodo:m.metodo,
            signo:m.signo, monto:m.monto, usd:m.usd, comision:m.comision, estimado:!!m.estimado};
  });
  var sinC = sinCuenta.filter(function(m) { return m.fecha >= d1 && m.fecha <= d2; }).map(function(m) {
    return {fecha:m.fecha, origen:m.origen, ref:m.ref, desc:m.desc, metodo:m.metodo, signo:m.signo, monto:m.monto, moneda:m.moneda, motivo:m.motivo};
  });

  // ---- OB International: todo lo que paso por OB en el periodo ----
  var ctaOB = resumen[CUENTA_OB];
  var obMovs = lista.filter(function(m) { return m.cuenta === CUENTA_OB; });
  var ob = {cuenta:CUENTA_OB, saldo:ctaOB ? ctaOB.saldo : null, fechaInicial:ctaOB ? ctaOB.fechaInicial : '',
            cambios:opsOB.filter(function(x) { return x.fecha >= d1 && x.fecha <= d2; }).sort(function(a, b) { return b.fecha.localeCompare(a.fecha); }),
            movimientos:obMovs};
  ob.difUSD = round2_(ob.cambios.reduce(function(s, x) { return s + (Number(x.difUSD) || 0); }, 0));   // v28.21
  ob.nNegociadas = ob.cambios.filter(function(x) { return x.tasaTrabajo && x.tasa && x.tasa !== x.tasaTrabajo; }).length;

  var sinIni = listaRes.filter(function(r) { return r.activa && r.saldoInicial === null; }).map(function(r) { return r.cuenta; });
  if (sinIni.length) avisos.push('Sin saldo inicial: ' + sinIni.join(', ') + '. Esas cuentas muestran entradas y salidas, no saldo.');
  if (!canales.length) avisos.push('La hoja CANALES no se pudo leer: las comisiones no se estan calculando.');
  if (!tasaHoy) avisos.push('No hay tasa de trabajo: los montos en Bs no se pudieron pasar a dolares.');

  return {ok:true, desde:d1, hasta:d2, tasa:tasaHoy, bcv:Number(cfg.bcv) || 0, tasaFecha:cfg.fecha, cuentas:listaRes, flujo:flujo, movimientos:lista,
          sinCuenta:sinC, ob:ob, socios:saldosSocios_(ss), avisos:avisos,
          canales:canales.map(function(c) { return {cuenta:c.cuenta, metodo:c.metodo, sentido:c.sentido, etiqueta:c.etiqueta, fijo:c.fijo, pct:c.pct, moneda:c.moneda}; })};
}


// ============================================================
// FACTURA DIGITAL (v28.5) — modo preparacion para la Providencia SNAT/2026/00093
// ============================================================
// FISCAL: hoja clave/valor. Lo que no este, toma el valor por defecto. Se edita a mano; no hace falta codigo.
var FISCAL_DEFECTO = [
  ['RAZON_SOCIAL', 'BOSC SUPPLY, C.A.'],
  ['RIF', 'J-50828177-2'],
  // Domicilio del RIF actualizado el 13/10/2026 (comprobante 202603V0000072239671)
  ['DOMICILIO_FISCAL', 'AV FLORENCIO JIMENEZ KILOMETRO 7 LOCAL NRO B-1 SECTOR LA CAPILLA BARQUISIMETO LARA'],
  ['ZONA_POSTAL', '3001'],
  ['TELEFONO', '0424-5575850 / 0414-9536708'],
  ['CORREO', 'boscsupply@gmail.com'],
  ['ACTIVIDAD_ECONOMICA', '', 'Codigo de actividad economica del RIF. Confirmar con el contador.'],
  ['NOMBRE_COMERCIAL', 'Repuesto BoParts'],
  ['SUCURSAL', '', 'Direccion de la tienda si es distinta del domicilio fiscal'],
  ['SERIE', 'A'],
  ['MODO', 'PRUEBA', 'PRUEBA o IMPRENTA. No pasar a IMPRENTA hasta conectar la imprenta digital.'],
  ['CONTRIBUYENTE', 'ORDINARIO'],
  ['AGENTE_IGTF', 'NO', 'SI solo si el SENIAT designa a BOSC agente de percepcion del IGTF (contribuyente especial)'],
  ['ALICUOTA_GENERAL', 16],
  ['PRUEBA_NUM', 0, 'Lo lleva el sistema'],
  ['IMPRENTA_RAZON_SOCIAL', ''],
  ['IMPRENTA_RIF', ''],
  ['IMPRENTA_PROVIDENCIA', ''],
  ['IMPRENTA_URL', '']
];
function hojaFiscal_(ss) {
  var sh = ss.getSheetByName('FISCAL');
  if (!sh) {
    sh = ss.insertSheet('FISCAL');
    sh.getRange(1, 1, 1, 3).setValues([['CLAVE', 'VALOR', 'NOTA']]);
    sh.getRange(2, 1, FISCAL_DEFECTO.length, 3).setValues(FISCAL_DEFECTO.map(function(r) { return [r[0], r[1], r[2] || '']; }));
    sh.getRange(1, 4).setValue('MODO: PRUEBA hasta que haya una imprenta digital autorizada conectada. El token de la ' +
      'imprenta NO va aqui: va en Propiedades del script (IMPRENTA_TOKEN).');
    sh.setFrozenRows(1);
  }
  return sh;
}
function leerFiscal_(ss) {
  var sh = hojaFiscal_(ss), out = {};
  FISCAL_DEFECTO.forEach(function(r) { out[r[0]] = r[1]; });
  if (sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function(r) {
      var k = String(r[0] || '').trim().toUpperCase();
      if (k) out[k] = (r[1] === null || r[1] === undefined) ? '' : r[1];
    });
  }
  return out;
}
function fijarFiscal_(ss, clave, valor) {
  var sh = hojaFiscal_(ss);
  var n = sh.getLastRow() - 1;
  var ks = n > 0 ? sh.getRange(2, 1, n, 1).getValues() : [];
  for (var i = 0; i < ks.length; i++) {
    if (String(ks[i][0]).trim().toUpperCase() === clave) { sh.getRange(i + 2, 2).setValue(valor); return; }
  }
  sh.appendRow([clave, valor]);
}

// FACTURAS: A..P como siempre (v20) + Q MODO, R SERIE, S CORREO, T DIRECCION, U DOC_JSON
var FACT_CAB_EXTRA = ['MODO', 'SERIE', 'CORREO', 'DIRECCION', 'DOC_JSON'];
function hojaFacturas_(ss) {
  var fx = hojaAp_(ss, 'FACTURAS', ['NUM_FACTURA','NUM_CONTROL','FECHA','HORA','CLIENTE','CEDULA_RIF',
    'BASE_USD','IVA_USD','TOTAL_USD','TASA_BCV','TOTAL_BS','FORMA_PAGO','ID_VENTA','VENDEDOR','ANULADA','NOTAS']);
  if (!String(fx.getRange(1, 17).getValue() || '').trim()) fx.getRange(1, 17, 1, FACT_CAB_EXTRA.length).setValues([FACT_CAB_EXTRA]);
  return fx;
}
function facturaGuardada_(fx, idVenta) {
  if (fx.getLastRow() < 2) return null;
  var v = fx.getRange(2, 1, fx.getLastRow() - 1, 21).getValues();
  for (var i = v.length - 1; i >= 0; i--) {
    if (String(v[i][12]).trim() === String(idVenta).trim() && String(v[i][14] || '').toUpperCase() !== 'SI' && v[i][20]) {
      try { return JSON.parse(String(v[i][20])); } catch (e) { return null; }
    }
  }
  return null;
}

// Un RIF/cedula con forma valida: letra V, E, J, G o P y numeros. Se normaliza a J-12345678-9 / V-12345678.
function normalizarRif_(t) {
  var s = String(t || '').toUpperCase().replace(/[\s.]/g, '');
  var m = /^([VEJGP])-?(\d{5,9})-?(\d)?$/.exec(s);
  if (!m) return '';
  return m[1] + '-' + m[2] + (m[3] !== undefined ? '-' + m[3] : '');
}

function facturaDigital_(ss, d, quien) {
  var idVenta = String(d.idVenta || '').trim();
  if (!idVenta) throw rechazo_('Falta la venta');
  var fx = hojaFacturas_(ss);
  var previa = facturaGuardada_(fx, idVenta);
  if (previa) { previa.repetida = true; return {ok:true, tipo:'factura_digital', doc:previa, repetida:true}; }

  var F = leerFiscal_(ss);
  var modo = String(F.MODO || 'PRUEBA').trim().toUpperCase();

  // ---- La venta, tal como quedo guardada ----
  var shV = ss.getSheetByName(SH_VENTAS);
  var v = ventaPorId_(ss, idVenta);
  if (!v) throw rechazo_('No se encontro la venta ' + idVenta);
  var rv = shV.getRange(v.fila, 1, 1, Math.max(shV.getLastColumn(), 41)).getValues()[0];
  var baseUSD = usdCelda_(rv[31]), ivaUSD = usdCelda_(rv[32]), tasaBCV = Number(rv[34]) || Number(leerConfig_(ss).bcv) || 0;
  // v28.13 — FACTURAR DESPUES. Como el precio ya incluye el IVA, una venta hecha sin "Facturar" se puede facturar
  // luego: el total se desglosa (base = total / 1,16, IVA = diferencia) y se guarda en la venta. Solo socios.
  if (!(ivaUSD > 0) && d.desglosar) {
    if (quien && quien.rol && quien.rol !== 'SOCIO') throw rechazo_('Facturar una venta ya hecha es solo para socios');
    var totV = usdCelda_(rv[5]);
    if (!(totV > 0)) throw rechazo_('La venta no tiene total en USD');
    var alicD = Number(leerFiscal_(ss).ALICUOTA_GENERAL) || 16;
    baseUSD = round2_(totV / (1 + alicD / 100)); ivaUSD = round2_(totV - baseUSD);
    shV.getRange(v.fila, 32, 1, 3).setValues([[baseUSD, ivaUSD, totV]]);       // AF BASE, AG IVA, AH TOTAL con IVA
    rv[31] = baseUSD; rv[32] = ivaUSD; rv[33] = totV;
  }
  if (!(ivaUSD > 0)) throw rechazo_('Esa venta se registro SIN factura (sin IVA). Un socio la puede facturar desde Documentos.');
  if (!(tasaBCV > 0)) throw rechazo_('No hay tasa BCV para expresar la factura en bolivares. La carga un socio en Gerencia.');

  // ---- Cliente: lo que manda la pantalla, validado ----
  var c = d.cliente || {};
  var rif = normalizarRif_(c.rif);
  var nombre = String(c.nombre || '').trim();
  var dir = String(c.dir || '').trim();
  var correo = String(c.correo || '').trim();
  if (!nombre) throw rechazo_('Falta el nombre o razon social del cliente');
  if (!rif) throw rechazo_('La cedula o RIF "' + (c.rif || '') + '" no tiene forma valida (ej. V-12345678 o J-12345678-9)');
  if (/^[JG]/.test(rif) && !dir) throw rechazo_('Un cliente con RIF ' + rif.charAt(0) + ' necesita su domicilio fiscal en la factura');
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw rechazo_('El correo "' + correo + '" no es valido');

  // ---- Renglones: los de la venta original (sin devoluciones ni cambios) ----
  var det = ss.getSheetByName(SH_DETALLE);
  var renglones = [], brutoUSD = 0;
  if (det && det.getLastRow() >= 2) {
    det.getRange(2, 1, det.getLastRow() - 1, 16).getValues().forEach(function(r) {
      if (String(r[0]).trim() !== idVenta) return;
      var canal = String(r[4] || '').toUpperCase();
      if (canal === 'DEVOLUCION' || canal === 'CAMBIO') return;
      var cant = Number(r[7]) || 0, pre = Number(r[8]) || 0;
      if (!(cant > 0)) return;
      brutoUSD += cant * pre;
      renglones.push({codigo:String(r[5] || ''), descripcion:String(r[6] || ''), cantidad:cant, precioUSD:pre, tasa:Number(r[13]) || 0});
    });
  }
  if (!renglones.length) throw rechazo_('La venta no tiene renglones en VENTAS_DETALLE: no se puede facturar');

  var alic = Number(F.ALICUOTA_GENERAL) || 16;
  // v28.9 — EL PRECIO LO GOBIERNA LA TASA DE TRABAJO: los bolivares de la factura son los mismos de la nota
  // (USD de lista x tasa de trabajo de la venta). La tasa BCV solo da la referencia en USD (Bs / BCV) y es la
  // unica que se imprime. Antes la factura hacia USD x BCV y declaraba ~11% menos de lo que se cobraba en Bs.
  var tasaVenta = Number(renglones[0].tasa) || ((usdCelda_(rv[5]) > 0 && Number(rv[6]) > 0) ? Number(rv[6]) / usdCelda_(rv[5]) : 0) || tasaBCV;
  // v28.10 — IVA INCLUIDO: el precio de lista (x tasa de trabajo) es lo que paga el cliente, con IVA adentro.
  // Total Bs 2.000 -> base 2.000 / 1,16 = 1.724,14 e IVA = 275,86. Cada renglon se muestra SIN IVA.
  var fIva = 1 + alic / 100;
  var conIvaBs = 0;
  var items = renglones.map(function(x) {
    var lineaConIva = round2_(x.precioUSD * (x.tasa || tasaVenta) * x.cantidad);
    conIvaBs += lineaConIva;
    var pu = round2_(x.precioUSD * (x.tasa || tasaVenta) / fIva);
    return {codigo:x.codigo, descripcion:x.descripcion, cantidad:x.cantidad, precioUnitBs:pu, impuesto:'G', alicuota:alic,
            descuentoBs:0, montoBs:round2_(pu * x.cantidad), precioUnitUSD:round2_(pu / tasaBCV)};
  });
  conIvaBs = round2_(conIvaBs);
  // Lo que pago el cliente (con IVA). Si la venta tuvo un descuento, queda por debajo de la suma de renglones.
  var totalVentaUSD = usdCelda_(rv[33]) || round2_(baseUSD + ivaUSD);
  var totalBs = round2_(totalVentaUSD * tasaVenta);
  if (!(totalBs > 0) || totalBs > conIvaBs + 0.05) totalBs = conIvaBs;
  if (Math.abs(totalBs - conIvaBs) <= 0.05) totalBs = conIvaBs;
  var baseBs = round2_(totalBs / fIva);
  var ivaBs = round2_(totalBs - baseBs);
  var brutoBs = round2_(items.reduce(function(a, x) { return a + x.montoBs; }, 0));
  // Centimos de redondeo entre renglones y base: se absorben en el ultimo renglon, no se inventa un descuento.
  if (Math.abs(brutoBs - baseBs) <= 0.05 && totalBs === conIvaBs) {
    items[items.length - 1].montoBs = round2_(items[items.length - 1].montoBs + baseBs - brutoBs);
    brutoBs = baseBs;
  }
  var descBs = round2_(Math.max(0, brutoBs - baseBs));     // solo si la venta tuvo descuento de verdad

  // ---- Pagos ----
  var pagos = [], pagadoDivisasBs = 0;
  for (var k = 0; k < 3; k++) {
    var met = String(rv[7 + k * 3] || '').trim(), monto = Number(rv[9 + k * 3]) || 0, mon = String(rv[27 + k] || '').toUpperCase();
    if (!met || !(monto > 0)) continue;
    var enBs = mon === 'USD' ? round2_(monto * tasaBCV) : monto;
    if (mon === 'USD' && !/CREDITO/i.test(met)) pagadoDivisasBs += enBs;
    pagos.push({forma:met + (rv[8 + k * 3] ? ' ' + rv[8 + k * 3] : ''), moneda:mon || 'BS', monto:monto, montoBs:enBs});
  }
  var condicion = Number(rv[30]) > 0 ? 'CREDITO' : 'CONTADO';
  // IGTF: solo lo cobra un agente de percepcion (contribuyente especial designado). BOSC es ordinario: NO.
  var agenteIgtf = String(F.AGENTE_IGTF || 'NO').toUpperCase() === 'SI';
  var igtfBase = agenteIgtf ? round2_(Math.min(pagadoDivisasBs, totalBs)) : 0;
  var igtf = agenteIgtf ? round2_(igtfBase * 0.03) : 0;

  var ahora = new Date();
  var doc = {
    version:1, modo:modo, tipo:'FACTURA',
    emisor:{razonSocial:String(F.RAZON_SOCIAL), rif:String(F.RIF), domicilioFiscal:String(F.DOMICILIO_FISCAL),
            zonaPostal:String(F.ZONA_POSTAL || ''), telefono:String(F.TELEFONO || ''), correo:String(F.CORREO || ''),
            actividadEconomica:String(F.ACTIVIDAD_ECONOMICA || ''), nombreComercial:String(F.NOMBRE_COMERCIAL || ''),
            sucursal:String(F.SUCURSAL || ''), contribuyente:String(F.CONTRIBUYENTE || 'ORDINARIO')},
    receptor:{rif:rif, razonSocial:nombre.toUpperCase(), domicilioFiscal:dir.toUpperCase(), correo:correo, telefono:String(c.tel || '')},
    serie:String(F.SERIE || 'A'), numero:'', control:'', fechaEmision:Utilities.formatDate(ahora, TZ_VE, 'dd/MM/yyyy'),
    horaEmision:Utilities.formatDate(ahora, TZ_VE, 'hh:mm:ss a'), fechaAsignacion:'', horaAsignacion:'', condicion:condicion,
    moneda:'BS', tasaBCV:tasaBCV, items:items, pagos:pagos,
    totales:{descuentoBs:descBs, exentoBs:0, baseImponibleBs:baseBs, subtotalBs:baseBs, alicuota:alic, ivaBs:ivaBs, totalBs:totalBs,
             igtfAplica:agenteIgtf, igtfBaseBs:igtfBase, igtfBs:igtf, totalConIgtfBs:round2_(totalBs + igtf),
             baseUSD:round2_(baseBs / tasaBCV), ivaUSD:round2_(ivaBs / tasaBCV), totalUSD:round2_(totalBs / tasaBCV)},
    venta:{idVenta:idVenta, notaNum:Number(rv[24]) || 0, vendedor:String(rv[2] || '')},
    imprenta:{razonSocial:String(F.IMPRENTA_RAZON_SOCIAL || ''), rif:String(F.IMPRENTA_RIF || ''), providencia:String(F.IMPRENTA_PROVIDENCIA || '')},
    leyendas:['Montos expresados en bolivares. Equivalente en USD al tipo de cambio oficial del BCV (Bs ' + tasaBCV +
              ' por USD) del dia de la operacion.']
  };
  if (agenteIgtf) doc.leyendas.push('Este pago esta sujeto al cobro adicional del 3% del Impuesto a las Grandes Transacciones Financieras ' +
    '(IGTF) en caso de ser cancelado en divisas. No aplica en pago en Bs.');

  if (modo === 'IMPRENTA') {
    var r = imprentaEmitir_(doc, F);           // hoy lanza "no hay imprenta conectada": no se escribe nada
    doc.numero = r.numero; doc.control = r.control; doc.fechaAsignacion = r.fechaAsignacion; doc.horaAsignacion = r.horaAsignacion;
    if (r.pdfUrl) doc.pdfUrl = r.pdfUrl;
  } else {
    var n = (Number(F.PRUEBA_NUM) || 0) + 1;
    fijarFiscal_(ss, 'PRUEBA_NUM', n);
    doc.modo = 'PRUEBA';
    doc.numero = 'PRUEBA-' + ('00000' + n).slice(-6);
    doc.control = 'POR ASIGNAR';
    doc.leyendas.unshift('DOCUMENTO DE PRUEBA - SIN VALOR FISCAL. El numero de control lo asigna una imprenta digital autorizada por el SENIAT.');
  }

  // ---- Constancia ----
  fx.appendRow([doc.numero, doc.control, fechaVE_(doc.fechaEmision), doc.horaEmision, doc.receptor.razonSocial, rif,
                round2_(baseUSD), round2_(ivaUSD), round2_(baseUSD + ivaUSD), tasaBCV, totalBs,
                pagos.map(function(p) { return p.forma; }).join(' + '), idVenta, (quien && quien.nombre) || String(rv[2] || ''),
                '', doc.modo === 'PRUEBA' ? 'Prueba: sin valor fiscal' : '',
                doc.modo, doc.serie, correo, dir, JSON.stringify(doc)]);
  formatoFecha_(fx, fx.getLastRow(), 3);
  // En modo IMPRENTA la venta queda marcada como facturada (no se anula: necesita nota de credito).
  if (doc.modo === 'IMPRENTA') { shV.getRange(v.fila, 36).setValue(doc.numero); shV.getRange(v.fila, 37).setValue(doc.control); }
  try { guardarCorreoCliente_(ss, rif, correo); } catch (eC) {}
  return {ok:true, tipo:'factura_digital', doc:doc, repetida:false};
}

// El correo del cliente va a CLIENTES (columna M), buscando por cedula/RIF (solo los numeros).
function guardarCorreoCliente_(ss, rif, correo) {
  if (!correo) return;
  var sh = ss.getSheetByName('CLIENTES');
  if (!sh || sh.getLastRow() < 2) return;
  if (!String(sh.getRange(1, 13).getValue() || '').trim()) sh.getRange(1, 13).setValue('CORREO');
  var dig = soloDigitos_(rif);
  var ced = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ced.length; i++) {
    if (dig && soloDigitos_(ced[i][0]) === dig) { sh.getRange(i + 2, 13).setValue(correo); return; }
  }
}

// AQUI SE CONECTA LA IMPRENTA DIGITAL. Recibe el documento armado y debe devolver
// {numero, control, fechaAsignacion, horaAsignacion, pdfUrl?}. La URL va en FISCAL (IMPRENTA_URL) y el token en
// Propiedades del script (IMPRENTA_TOKEN), nunca en la hoja. Cada imprenta tiene su propio formato: se escribe
// cuando se contrate una.
function imprentaEmitir_(doc, F) {
  throw rechazo_('No hay imprenta digital conectada. Mientras tanto, deja MODO = PRUEBA en la hoja FISCAL.');
}


// ============================================================
// DOCUMENTOS (v28.6) — buscar y reimprimir notas de entrega y facturas
// ============================================================
function facturasPorVenta_(ss) {
  var out = {};
  var fx = ss.getSheetByName('FACTURAS');
  if (!fx || fx.getLastRow() < 2) return out;
  var ancho = Math.max(fx.getLastColumn(), 21);
  fx.getRange(2, 1, fx.getLastRow() - 1, ancho).getValues().forEach(function(r) {
    var id = String(r[12] || '').trim();
    if (!id || String(r[14] || '').toUpperCase() === 'SI') return;
    out[id] = {numero:String(r[0] || ''), control:String(r[1] || ''), modo:String(r[16] || (r[1] ? 'MANUAL' : '')), json:String(r[20] || '')};
  });
  return out;
}
function devolucionesPorNota_(ss) {
  var out = {};
  var dv = ss.getSheetByName('DEVOLUCIONES');
  if (!dv || dv.getLastRow() < 2) return out;
  dv.getRange(2, 1, dv.getLastRow() - 1, 7).getValues().forEach(function(r) {
    var n = Number(r[3]) || 0; if (!n) return;
    (out[n] = out[n] || []).push({num:r[0], fecha:iso_(r[1]), tipo:String(r[6] || '')});
  });
  return out;
}
function pagosDeVenta_(r) {
  var out = [];
  for (var k = 0; k < 3; k++) {
    var met = String(r[7 + k * 3] || '').trim(), ban = String(r[8 + k * 3] || '').trim(), monto = Number(r[9 + k * 3]) || 0;
    var mon = String(r[27 + k] || '').toUpperCase();
    if (!met) continue;
    out.push({metodo:met, banco:ban, monto:monto, moneda:mon});
  }
  return out;
}

function listaDocumentos_(ss, q, desde, hasta) {
  var sh = ss.getSheetByName(SH_VENTAS);
  if (!sh || sh.getLastRow() < 2) return {ok:true, documentos:[]};
  var hoy = Utilities.formatDate(new Date(), TZ_VE, 'yyyy-MM-dd');
  var texto = String(q || '').trim();
  // Con algo que buscar, se busca en TODO el historico; sin busqueda, el periodo (por defecto 30 dias).
  var d1 = desde || '', d2 = hasta || hoy;
  if (!texto && !d1) { var a = new Date(); a.setDate(a.getDate() - 30); d1 = Utilities.formatDate(a, TZ_VE, 'yyyy-MM-dd'); }
  var qn = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  var qDig = soloDigitos_(texto);
  var esNumero = /^\d+$/.test(texto);
  var fac = facturasPorVenta_(ss), devs = devolucionesPorNota_(ss);
  var ancho = Math.max(sh.getLastColumn(), 31);
  var out = [];
  sh.getRange(2, 1, sh.getLastRow() - 1, ancho).getValues().forEach(function(r) {
    var nota = Number(r[24]) || 0;
    if (!nota) return;
    var f = iso_(r[0]);
    // Sin busqueda: el periodo. Con busqueda: todo el historico, salvo que el usuario haya puesto fechas.
    var usarFechas = !texto || desde || hasta;
    if (usarFechas && d1 && (!f || f < d1)) return;
    if (usarFechas && f && f > d2) return;
    var idV = String(r[23] || ''), cli = String(r[25] || ''), rif = String(r[26] || ''), prods = String(r[4] || '');
    var fa = fac[idV] || null;
    if (texto) {
      var hay = false;
      if (esNumero && nota === Number(texto)) hay = true;
      var base = (cli + ' ' + prods + ' ' + (fa ? fa.numero + ' ' + fa.control : '') + ' ' + idV).toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (!hay && qn.length >= 2 && base.indexOf(qn) >= 0) hay = true;
      if (!hay && qDig.length >= 5 && soloDigitos_(rif).indexOf(qDig) >= 0) hay = true;
      if (!hay) return;
    }
    out.push({nota:nota, idVenta:idV, fecha:f, hora:String(r[1] || ''), vendedor:String(r[2] || ''), canal:String(r[3] || ''),
              cliente:cli, rif:rif, totalUSD:usdCelda_(r[5]), totalBS:Number(r[6]) || 0, credito:Number(r[30]) > 0,
              productos:prods.slice(0, 220), pagos:pagosDeVenta_(r),
              factura:fa ? {numero:fa.numero, modo:fa.modo} : null, devoluciones:(devs[nota] || []).length});
  });
  out.sort(function(x, y) { return y.nota - x.nota; });
  var total = out.length;
  return {ok:true, desde:d1, hasta:d2, q:texto, total:total, documentos:out.slice(0, 150)};
}

function documentoNota_(ss, num) {
  var n = parseInt(num) || 0;
  if (!n) throw rechazo_('Indica el numero de nota');
  var sh = ss.getSheetByName(SH_VENTAS);
  var ancho = Math.max(sh.getLastColumn(), 31);
  var rv = null;
  if (sh.getLastRow() >= 2) {
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, ancho).getValues();
    for (var i = vals.length - 1; i >= 0; i--) if (Number(vals[i][24]) === n) { rv = vals[i]; break; }
  }
  if (!rv) throw rechazo_('No se encontro la nota ' + n);
  var idV = String(rv[23] || '');
  var det = ss.getSheetByName(SH_DETALLE), lineas = [];
  if (det && det.getLastRow() >= 2) {
    det.getRange(2, 1, det.getLastRow() - 1, 16).getValues().forEach(function(r) {
      if (String(r[0]) !== idV) return;
      var canal = String(r[4] || '').toUpperCase();
      if (canal === 'DEVOLUCION' || canal === 'CAMBIO') return;
      var cant = Number(r[7]) || 0; if (!(cant > 0)) return;
      lineas.push({codigo:String(r[5] || ''), producto:String(r[6] || ''), cantidad:cant, precio:Number(r[8]) || 0,
                   tasa:Number(r[13]) || 0, subBs:Number(r[14]) || 0});
    });
  }
  // Ventas viejas sin detalle: se reimprime con el texto de PRODUCTOS
  if (!lineas.length && rv[4]) lineas.push({codigo:'', producto:String(rv[4]), cantidad:1, precio:usdCelda_(rv[5]), tasa:0, subBs:Number(rv[6]) || 0});
  var cli = {nombre:String(rv[25] || ''), rif:String(rv[26] || ''), tel:'', dir:'', correo:''};
  var shC = ss.getSheetByName('CLIENTES');
  var dig = soloDigitos_(cli.rif);
  if (shC && shC.getLastRow() >= 2 && dig.length >= 5) {
    var cv = shC.getRange(2, 1, shC.getLastRow() - 1, Math.max(shC.getLastColumn(), CLI_COLS)).getValues();
    for (var k = 0; k < cv.length; k++) {
      if (soloDigitos_(cv[k][1]) === dig) {
        cli.tel = String(cv[k][2] || ''); cli.dir = String(cv[k][3] || ''); cli.correo = String(cv[k][12] || '');
        // v28.13: direccion por partes, para facturar desde Documentos
        cli.estado = String(cv[k][13] || ''); cli.ciudad = String(cv[k][14] || ''); cli.sector = String(cv[k][15] || '');
        cli.calle = String(cv[k][16] || ''); cli.local = String(cv[k][17] || ''); cli.referencia = String(cv[k][18] || '');
        break;
      }
    }
  }
  var fa = facturasPorVenta_(ss)[idV] || null, factDoc = null;
  if (fa && fa.json) { try { factDoc = JSON.parse(fa.json); } catch (e) {} }
  return {ok:true, nota:n, idVenta:idV, fecha:iso_(rv[0]), hora:String(rv[1] || ''), vendedor:String(rv[2] || ''),
          canal:String(rv[3] || ''), credito:Number(rv[30]) > 0, creditoUSD:Number(rv[30]) || 0, cliente:cli, lineas:lineas,
          totalUSD:usdCelda_(rv[5]), totalBS:Number(rv[6]) || 0, tasaBCV:Number(rv[34]) || 0, pagos:pagosDeVenta_(rv),
          factura:fa ? {numero:fa.numero, control:fa.control, modo:fa.modo, doc:factDoc} : null,
          devoluciones:(devolucionesPorNota_(ss)[n] || [])};
}


// ============================================================
// TASA BCV AUTOMATICA (v28.7)
// ============================================================
// Fuente 1: DolarAPI, publica y sin clave. Devuelve {promedio, fechaActualizacion}.
// Fuente 2: la pagina del BCV (su certificado SSL suele dar problemas: por eso no se valida). Se lee el bloque
//           id="dolar". Si el BCV cambia su pagina, esta fuente deja de servir y queda la primera.
// Lo que llegue se revisa antes de guardarlo: numero valido y no mas de 25% de diferencia con la tasa anterior.
function bcvDesdeDolarApi_() {
  var r = UrlFetchApp.fetch('https://ve.dolarapi.com/v1/dolares/oficial', {muteHttpExceptions:true, headers:{'Accept':'application/json'}});
  if (r.getResponseCode() !== 200) throw new Error('DolarAPI respondio ' + r.getResponseCode());
  var d = JSON.parse(r.getContentText());
  var v = Number(d.promedio) || Number(d.venta) || 0;
  if (!(v > 0)) throw new Error('DolarAPI sin tasa');
  return {tasa:v, fecha:String(d.fechaActualizacion || ''), fuente:'DolarAPI'};
}
function bcvDesdePaginaBcv_() {
  var r = UrlFetchApp.fetch('https://www.bcv.org.ve/', {muteHttpExceptions:true, validateHttpsCertificates:false});
  if (r.getResponseCode() !== 200) throw new Error('BCV respondio ' + r.getResponseCode());
  var html = r.getContentText();
  var i = html.indexOf('id="dolar"');
  if (i < 0) throw new Error('La pagina del BCV cambio: no se encontro el dolar');
  var m = /<strong>\s*([\d.]+,\d+)\s*<\/strong>/.exec(html.slice(i, i + 1500));
  if (!m) throw new Error('No se pudo leer la tasa en la pagina del BCV');
  var v = Number(m[1].replace(/\./g, '').replace(',', '.'));
  var f = /content="(\d{4}-\d{2}-\d{2})/.exec(html.slice(html.indexOf('Fecha Valor'), html.indexOf('Fecha Valor') + 600) || '');
  return {tasa:v, fecha:f ? f[1] : '', fuente:'bcv.org.ve'};
}
function actualizarTasaBCV_(ss, quien) {
  var errores = [], dato = null;
  try { dato = bcvDesdeDolarApi_(); } catch (e1) { errores.push(String(e1.message || e1)); }
  if (!dato) { try { dato = bcvDesdePaginaBcv_(); } catch (e2) { errores.push(String(e2.message || e2)); } }
  if (!dato) return {ok:false, error:'No se pudo traer la tasa BCV: ' + errores.join(' / ') + '. Puedes escribirla a mano.'};
  var cfg = ss.getSheetByName('CONFIG');
  var antes = Number(cfg.getRange('B10').getValue()) || 0;
  var t = Math.round(dato.tasa * 10000) / 10000;
  if (antes > 0 && Math.abs(t - antes) / antes > 0.25) {
    return {ok:false, error:'La tasa que llego (' + t + ' de ' + dato.fuente + ') se mueve mas de 25% contra la anterior (' + antes +
            '). No se guardo: revisala y, si es correcta, escribela a mano.'};
  }
  if (t === antes) return {ok:true, tipo:'bcv_auto', tasa:t, fuente:dato.fuente, fecha:dato.fecha, sinCambio:true};
  cfg.getRange('A10').setValue('TASA_BCV'); cfg.getRange('B10').setValue(t);
  cfg.getRange('A11').setValue('TASA_BCV_FECHA'); cfg.getRange('B11').setValue(new Date()); cfg.getRange('B11').setNumberFormat('dd/MM/yyyy');
  var shB = hojaAp_(ss, 'TASAS', ['FECHA','HORA','TASA','FIJADA_POR','NOTAS']);
  var ahora = new Date();
  shB.appendRow([ahora, Utilities.formatDate(ahora, TZ_VE, 'HH:mm'), t, quien || 'Automatico',
                 'BCV automatica (' + dato.fuente + (dato.fecha ? ', ' + String(dato.fecha).slice(0, 10) : '') + ')']);
  shB.getRange(shB.getLastRow(), 1).setNumberFormat('dd/MM/yyyy');
  return {ok:true, tipo:'bcv_auto', tasa:t, anterior:antes, fuente:dato.fuente, fecha:dato.fecha};
}
// La corre el disparador. Tambien se puede correr a mano desde el editor para probar.
function actualizarTasaBCV() {
  var lk = LockService.getScriptLock(); if (!lk.tryLock(20000)) return;
  try { var r = actualizarTasaBCV_(SpreadsheetApp.getActiveSpreadsheet(), 'Automatico'); Logger.log(JSON.stringify(r)); }
  finally { SpreadsheetApp.flush(); lk.releaseLock(); }
}
// Correr UNA vez desde el editor: deja la tasa BCV actualizandose sola cada 2 horas. No duplica el disparador.
function instalarTasaBCVAutomatica() {
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === 'actualizarTasaBCV') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('actualizarTasaBCV').timeBased().everyHours(2).create();
  actualizarTasaBCV();
  return 'Listo: la tasa BCV se actualiza sola cada 2 horas.';
}
