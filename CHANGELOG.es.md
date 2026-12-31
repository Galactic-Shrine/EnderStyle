# Changelog — EnderStyle

Este documento resume la evolución de EnderStyle desde su creación. Los primeros commits se reconstruyeron a partir de las copias de seguridad de desarrollo y se enviaron juntos. Los cambios se agrupan por área, sin fechas de modificación individuales. Las entradas de desarrollo no constituyen versiones publicadas.

## [1.0.0]

### Añadido
- Documentación y ejemplos en siete idiomas; selector de versiones estables y preliminares.
- Configurador independiente: CSS, SCSS, JS/MJS y recursos a medida, temas propios, dos vistas sincronizadas y ajustes Sass por componente.
- Primary y Secondary independientes, paleta generada por Sass, tonos globales o por zona: sólido, suave, contorno, texto y vidrio.
- Banderas por continente, dos formatos, cinco tamaños, formas reutilizables y ejemplos de imagen/clase; cinco tamaños de iconos.
- Módulos y variantes: ScrollSpy, rangos numéricos, calendarios, etiquetas, Kanban, vistas previas, utilidades, tarjetas y formularios ampliados.
- Barras de desplazamiento personalizables, formas globales, botón invisible y modo visual combinado.

### Modificado
- Variables Sass organizadas por función; núcleo autónomo, iconos y fuente opcionales.
- Clases de bandera con prefijo es-; migración solo de la versión actual, con ejemplos antes/después.
- Código JavaScript formateado de forma coherente; distribución JS clásica y ESM.

### Corregido
- Accesibilidad, foco, teclado, RTL, dispositivos móviles y ciclo de vida de componentes dinámicos.
- Alineación de botones y enlaces; notificaciones, tarjetas, listas y acordeones con color y esquinas sin superposición.

## [1.0.0-alpha.3]

### Añadido
- Navegación nativa vinculada al desplazamiento mediante ScrollSpy, con tres demostraciones, seguimiento independiente de las zonas y enlaces nativos.
- 13 nuevos motivos de archivos y transferencia en versiones de contorno y relleno: 26 SVG originales.
- Campo HTML nativo para códigos temporales, con seis variantes visuales y estados de validación; sin transmisión ni verificación de autenticación integradas.
- Asistentes de composición y nuevas utilidades adaptables (alineación, posicionamiento lógico, desbordamiento, anchuras y radios), con escalas SCSS configurables.
- 17 motivos originales adicionales de tiempo, calendario y meteorología (34 SVG).
- Indicadores de medición nativos con umbrales semánticos, siete variantes de medidores y dimensiones, independientes de las barras de progreso.
- Cronologías HTML nativas: seis variantes verticales, horizontales, alternas y semánticas, con marcadores configurables.
- 28 motivos originales adicionales de comunicación (correos electrónicos, conversaciones, llamadas y difusión), 56 SVG.
- Valoraciones HTML nativas con botones de opción, variantes de estrella y corazón, formatos compacto y de solo lectura.
- Árboles nativos: seis variantes, conectores, iconos, enlaces y casillas de verificación independientes.
- Campos numéricos de cantidad con incremento y decremento nativos, restricciones y ocho variantes; módulo JavaScript autónomo y alternativa HTML.
- 31 motivos originales adicionales de comercio, pago y entrega, 62 SVG.
- Campos de duración nativos y vista previa calculada en una unidad elegida, con siete variantes y módulo autónomo.
- Selectores HTML nativos de fecha, hora, mes y semana, ocho demostraciones y documentación de las dimensiones Sass.
- 38 motivos originales adicionales de desarrollo y sistemas, 76 SVG.
- Paneles redimensionables mediante teclado, ratón y controles táctiles, con seis variantes y módulo autónomo.
- Disposiciones HTML de aplicaciones con cuadrícula adaptable, seis variantes con navegación y paneles secundarios.
- 32 motivos originales de herramientas y mantenimiento, 64 SVG, categoría propia.
- Filtrado local de listas, tablas y tarjetas que no distingue tildes, cinco variantes y módulo autónomo.
- Tarjetas estadísticas nativas, siete variantes y dimensiones Sass configurables.
- 37 motivos originales adicionales de navegación, acciones y edición, 74 SVG.
- Selección agrupada de casillas nativas con estado indeterminado, filtro, ordenación y seis variantes.
- Estados vacíos accesibles, siete variantes de disposición y dimensiones Sass configurables.
- 40 motivos originales de empresa y organización, 80 SVG, categoría propia.
- Tablas nativas con encabezados, pies y columnas fijos, seis variantes adicionales y dirección de lectura lógica.
- Copia explícita de texto y código, cinco variantes y módulo autónomo con selección manual de respaldo.
- 44 motivos originales adicionales de viajes, lugares, transportes y actividades al aire libre, 88 SVG.
- Resumen accesible de validación nativa de formularios, cinco variantes y módulo autónomo.
- Edición en línea de campos HTML nativos, cinco variantes y módulo autónomo con confirmación y cancelación.
- 46 motivos originales adicionales de educación, ciencias, matemáticas y astronomía, 92 SVG.

- Menús contextuales progresivos, cinco variantes y módulo autónomo con acciones HTML nativas y navegación por teclado.
- Asistentes para representar teclas y atajos, seis variantes HTML kbd, sin interceptación global.

- 46 motivos originales de salud, accesibilidad y vida cotidiana, 92 SVG adicionales.

- Paletas de comandos locales, cinco variantes y módulo JavaScript autónomo con búsqueda, foco de teclado y alternativa nativa.
- Listas ordenadas reordenables, cinco variantes y módulo autónomo con botones accesibles, elementos fijos y conservación de los campos.

- 54 motivos originales adicionales de deporte, actividades, ocio y creación, 108 SVG.

- Selectores HTML nativos de color con entrada HEX sincronizada, paletas de muestras y seis variantes.
- Listas de transferencia con selección múltiple nativa, cinco variantes y módulo autónomo.

- 58 motivos originales adicionales de plantas, jardín y animales, 116 SVG.

- Campos de texto con contador de longitud compatible con maxlength y altura adaptable, siete variantes y módulo autónomo.
- Listas descriptivas HTML nativas, seis variantes y dimensiones Sass configurables.

- 69 motivos originales adicionales de frutas, verduras, alimentación, bebidas y cocina, 138 SVG.

- Zonas de desplazamiento nativo horizontales y verticales, seis variantes y módulo autónomo.
- Comparación progresiva de dos ilustraciones con control deslizante HTML nativo, cinco variantes y módulo autónomo.

- 75 motivos originales adicionales de seguridad, privacidad, infraestructura y servicios, 150 SVG.

- Galerías de imágenes ampliables con diálogo HTML nativo, navegación por teclado y seis variantes.
- Asistentes nativos de navegación por anclas, retorno al principio de la página, desplazamientos y enlaces de salto, seis variantes.

- 67 motivos originales adicionales de arquitectura, señalización y logística, 134 SVG.

- Grupos de campos HTML repetibles con template nativo, límites, etiquetas únicas y seis variantes.
- Campos de búsqueda nativos con control de borrado accesible, siete variantes.

- 85 motivos originales adicionales de medio ambiente, energía, industria y periféricos informáticos, 170 SVG.

- Campos HTML condicionales nativos con fieldsets ocultos y desactivados según la selección, seis variantes.
- Selectores de archivos nativos con lista de nombres y tamaños, eliminación opcional, seis variantes.

- 98 motivos originales adicionales de hogar y domótica, papelería, datos y formatos, 196 SVG. Alcanzado el objetivo de 2.100 SVG originales.

- 93 nuevas opciones públicas de Sass: dimensiones de botones, formularios, tarjetas, barras de navegación, menús desplegables, insignias, alertas, notificaciones, progreso y carga. Se conservan los valores predeterminados existentes.
- Referencia Sass detallada y con función de búsqueda en los cuatro idiomas, 611 ajustes públicos en total; utilidades de posicionamiento lógico, alineación, orden y superposición.
- Carruseles: nueve demostraciones, ocho fijas y un configurador único. Tres tipos de indicadores (números, miniaturas y puntos), ocho anclajes interiores y exteriores en los cuatro lados, modificación dinámica del tipo y la posición sin recrear los botones ni perder la selección.
- Controles de carrusel: flechas agrupadas o situadas de forma independiente, visibilidad separada de flechas e indicadores y opacidad de los fondos; leyendas internas o externas, título y descripción, fondo y colores ajustables, texto con sombra o contorno. Dos demostraciones con auténticas imágenes de banner en formato 21:9.
- Documentación actual accesible en FR/EN/ES/PT, 94 páginas de referencia por idioma; 44 módulos JavaScript autónomos y 25 variantes de barra de navegación.

### Corregido
- Restauración del foco de las paletas de comandos sin desviar el foco intencionado de otro control.
- Refinamiento de ocho motivos SVG tras comparar las siluetas del catálogo completo.
- Cierre de los menús contextuales únicamente después de que su ancla se haya desplazado realmente al hacer scroll.
- Identificador del formulario de preferencias distinto de su ancla en la documentación.
- Revisión visual integral del catálogo de 2.100 SVG originales: 1.050 motivos de contorno y relleno, 36 categorías. Refinamiento de 27 motivos y regeneración del sprite; comprobaciones de recorte, siluetas y legibilidad a múltiples tamaños y en distintos temas.
- Ciclo de vida de diálogos, menús, información emergente, notificaciones, alertas, pestañas, acordeones, spoilers y carruseles: restauración del estado definido por el autor, foco intencionado, controles desactivados y restablecimiento seguro durante las interacciones.
- Robustez de los formularios HTML nativos: intervalos de fechas, grupos condicionales y repetibles, selecciones dinámicas, búsqueda, contraseñas, cantidades, duraciones, campos de archivo, validación y eventos interrumpidos en caso de destrucción.
- Tablas, grupos de selección, listas reordenables y de transferencia: pertenencia de los controles anidados, ordenación, límites, mutaciones dinámicas y restauración del foco.
- Zonas de desplazamiento, comparadores y galerías de imágenes, paneles redimensionables: límites nativos, restablecimiento y control lógico RTL, teclado y foco.
- Temas, contraste forzado, navegación adaptable, paleta de comandos, copias de texto, filtrado y edición en línea: accesibilidad reforzada y comportamiento preservado durante las actualizaciones.
- Carruseles: posición y leyenda verificadas en móviles y en RTL, controles agrupados cuando compartir un anclaje podría provocar una superposición; transparencia del fondo sin atenuar los glifos.
- Eliminado el índice duplicado de categorías de iconos bajo la búsqueda y el botón redundante del catálogo de marcas; los menús laterales y la búsqueda siguen disponibles.

## [1.0.0-alpha.2]

### Añadido
- Notificaciones Toast accesibles, acordeones exclusivos o múltiples y formularios por pasos.
- Autocompletado HTML nativo, selección múltiple filtrable, carga de archivos e intervalos de fechas.
- Ocho nuevos módulos ES independientes, estilos adaptables a los temas y documentación ampliada.
- Chips estáticos, seleccionables y eliminables; etiquetas flotantes y campos de contraseña con visibilidad configurable.
- Organización de la documentación en nueve categorías, escala tipográfica adaptable, 21 variantes de paginación, 10 navegaciones, 9 modelos de pestañas y 6 ejemplos de progreso, 9 modelos de insignias y tarjetas, separación de las alertas y los paneles deslizantes con variantes propias.
- Documentación y búsqueda disponibles en francés, inglés, español y portugués; las versiones anteriores conservan sus propios idiomas.

- Cuadrícula CSS Grid con seis niveles adaptables, columnas automáticas, cuadrículas anidadas, espaciado por eje, contenedores fluidos y adaptables; ajustes Sass ampliados y dieciséis ejemplos.
- Veinticinco variantes de barra de navegación, seis de ellas con controles transparentes y búsqueda centrada, con indicación opcional del atajo Alt S.
- Guía de Composer, integración con Webpack y página de migración, en cuatro idiomas.
- Alertas independientes de los Toast, con veintitrés demostraciones individuales; diez variantes de notificación Toast, cuatro de ellas con fondo de color invertido.
- Anclajes diagonales de los menús desplegables; variantes independientes de navegación lateral y paneles deslizantes.

### Modificado y corregido
- Tema claro suavizado, tarjetas más compactas, progreso animado sin interrupciones en el patrón y paginación armonizada.
- Barra de navegación del sitio transparente, indicación de página activa mediante el color del texto y selector de idioma con banderas redondeadas.
- Documentación clasificada por uso, ejemplos con código que se puede copiar e historial de versiones conservado.
- Publicación controlada por GitHub Actions: npm mediante publicador de confianza, sincronización con Packagist a partir de las etiquetas.

## [1.0.0-alpha.1]

### Corregido
- Archivos de GitHub y Composer más ligeros: exclusión del código fuente del sitio, los ejemplos y las herramientas de desarrollo.
- Reconstrucción de la documentación versionada a partir del código fuente exacto de Git, independiente de los archivos de distribución.
- Acceso a npm y CDN verificado y gestionado por versión.

## [1.0.0-alpha.0] — Primera versión preliminar

### Añadido
- Barra de navegación completa y adaptable: elección de posiciones y formas, logotipos, menús desplegables en cuatro direcciones, búsqueda, navegación lateral y paneles deslizantes.
- Temas claro, oscuro, sistema y Ender, con elección memorizada y variables personalizables.
- Catálogo de iconos SVG originales (344 archivos, 172 pictogramas con variantes de contorno y relleno), categorización, búsqueda y catálogo de marcas separado.
- Documentación armonizada de anchura completa, índices plegables, búsqueda global y local, resaltado de sintaxis en varios lenguajes, ejemplos con código que se puede copiar y galerías autónomas.
- Página de inicio de presentación y canales de distribución previstos, sin enlaces ficticios a versiones oficiales.
- Listas, avatares (redondos, cuadrados, redondeados, hexagonales y octogonales), botones, esqueletos de carga, información emergente, popovers, spoilers, tablas ordenables, medios y carruseles configurables.
- Módulos ES nativos de JavaScript e import maps, como complemento del paquete clásico.
- Tipografía configurable en SCSS y CSS: fuentes del sistema por defecto, Shrine Sans opcional bajo licencia independiente, utilizada en la documentación oficial.

### Modificado y corregido
- Generador estático propio y preparación del sitio GitHub Pages, con filtrado de pruebas internas y comprobación de enlaces.
- Documentación versionada y selector de versiones; archivo de distribución específico, independiente del código fuente del sitio.
- Sitio bilingüe francés/inglés, índice de documentación por categoría, selector de idioma, ruta de navegación e índice de búsqueda derivado de las páginas realmente generadas.
- 39 páginas por idioma, documentación ampliada sobre cuadrículas, utilidades y menús desplegables, vista previa local HTTP con tipos MIME de módulos nativos.
- Sincronización de la colección de banderas SVG flag-icons 7.10.0, conservando su licencia MIT y su procedencia.
- Documentación interna conservada localmente; documentación pública separada en el sitio.
- Actualización de seguridad de Terser a 5.51.3 (herramienta de minificación de desarrollo).
- Reorganización del código fuente SCSS, armonización de los componentes y optimización de los ejemplos, la navegación y el foco.
- Corrección de los SVG de la lupa, la llave y la mano; comprobación visual de las variantes.
- Carrusel automático opcional, respeto de las preferencias de movimiento reducido, pausa y reanudación, correcciones de compatibilidad con navegadores.

### Base y primeros componentes
- Base HTML5, SCSS y JavaScript nativo, cuadrícula configurable (12 columnas por defecto), temas y componentes básicos.
- Formularios, botones, navegación, tablas, diálogos, pestañas, progreso, paginación, mensajes interactivos y utilidades.
- CSS y JavaScript compilados y minificados; demostración de Odyssey y archivos de pruebas locales.
- Configuración de las banderas y primeras validaciones automatizadas de los componentes y del navegador.

### Historial inicial

- Copia de seguridad y consolidación de las modificaciones locales existentes antes de la organización en múltiples repositorios. Esta etapa marca la reanudación acreditada del trabajo en el código fuente.

- Incorporación de los archivos CSS de distribución y los recursos SVG de banderas.

- Actualización del README y creación de la documentación en francés.

- Creación del repositorio EnderStyle y primer commit.
