# Air Purifier Card

Tarjeta personalizada de Home Assistant para **controlar y supervisar un purificador Rowenta Intense Pure Air Connect XL** a través del **enchufe inteligente Shelly Plug S** que lo alimenta, un **SwitchBot Bot** que pulsa su botón físico y los helpers de **Node-RED** que gestionan la programación. Reúne en una sola tarjeta lo que antes eran dos tarjetas de entidades separadas (purificador + automatización).

- Elemento personalizado: `air-purifier-card`
- Un único bundle: `dist/air-purifier-card.js` (incluye el editor visual, los estilos y las traducciones; los iconos son MDI estándar de Home Assistant)
- Sin dependencias externas en tiempo de ejecución (no requiere Lit, apexcharts-card ni tarjetas auxiliares)
- Idiomas: español, inglés y catalán (detección automática desde Home Assistant)
- Diseño alineado con el resto de tarjetas de figorr (Ecowater, Appliance, BSV Touch Evo, Pool Lab): mismo sistema de tokens, tarjetas redondeadas y acentos de color

| Claro | Oscuro |
| --- | --- |
| ![Vista clara](docs/preview-light.png) | ![Vista oscura](docs/preview-dark.png) |

| Secciones plegadas (claro) | Secciones plegadas (oscuro) |
| --- | --- |
| ![Secciones plegadas, tema claro](docs/preview-collapsed.png) | ![Secciones plegadas, tema oscuro](docs/preview-collapsed-dark.png) |

| Ventilador en Turbo | Enchufe apagado |
| --- | --- |
| ![Ventilador en Turbo](docs/preview-turbo.png) | ![Enchufe apagado](docs/preview-plug-off.png) |

| Programación desactivada | Horario nocturno |
| --- | --- |
| ![Programación desactivada](docs/preview-schedule-off.png) | ![Horario que cruza medianoche](docs/preview-overnight.png) |

| Error al llamar a un servicio | Tarjeta ancha (620 px) |
| --- | --- |
| ![Banner de error](docs/preview-error.png) | ![Vista ancha](docs/preview-wide.png) |

| Tarjeta estrecha (300 px) | Editor visual |
| --- | --- |
| ![Vista estrecha](docs/preview-narrow.png) | ![Editor](docs/preview-editor.png) |

## Características

- **Cabecera** con logotipo degradado (con pulso cuando el purificador está en marcha), título, subtítulo y una píldora de estado a la derecha, centrada verticalmente con el título. La píldora muestra **Programado** (azul, con icono de calendario) mientras la programación automática está activada —en ámbar si faltan las horas o son iguales— y, cuando la programación está desactivada, el estado del purificador: Encendido / Apagado (o Sin datos / No disponible si la entidad falta o falla). La píldora es solo informativa (no abre el diálogo de entidad), como en el resto de tarjetas; al pasar el ratón por «Programado» se muestra el mismo resumen corto que en la sección Programación (`Auto · 00:30 → 01:30`, o `Auto · Sin horas` si las horas no son válidas).
- **Indicador circular (hero)** como indicador de estado y velocidad:
  - **Apagado**: anillo gris vacío con «Apagado» en el centro y sin animación.
  - **En marcha**: el anillo se colorea y pulsa según la velocidad del ventilador — **rojo** para Turbo (anillo completo), **azul** para Normal (dos tercios) y **violeta** para Silencio (un tercio); si la velocidad no se conoce, anillo cian completo. El pulso es más rápido cuanto mayor es la velocidad, el icono del ventilador gira en el mismo sentido y el centro muestra la velocidad (`Turbo`, `Normal`, `Silencio`) sobre la etiqueta «Velocidad».
- **Sección Controles**: agrupa los controles manuales del purificador y del enchufe, al estilo de las tarjetas Appliance y Ecowater.
  - **Botón purificador**: botón grande que **pulsa el botón físico** del purificador a través del SwitchBot Bot (`switch.turn_on` sobre `switch.purificador`). Es una acción momentánea: muestra «Pulsando…» mientras se envía la orden, «Pulsado» durante ~1,3 s y vuelve a «Pulsar». No se usa como interruptor on/off.
  - **Enchufe**: interruptor del Shelly Plug S (`switch.turn_on` / `switch.turn_off`) con confirmación optimista y texto «Encendiendo…» / «Apagando…».
  - Aviso ámbar cuando el enchufe está apagado recordando que el purificador no recibe corriente y que el botón SwitchBot no podrá encenderlo.
  - Tarjetas con el **consumo actual** (W) y la **energía total acumulada** (kWh); la potencia se muestra con 1 decimal por debajo de 100 W y sin decimales a partir de 100 W, y la energía con 2 decimales.
  - Deslizador **Consumo apagado** para el umbral (`input_number.set_value`) con el valor actual, la unidad y los límites `min`/`max`/`step` leídos de Home Assistant. Mientras arrastras no se llama a ningún servicio; al soltar se envía un único `set_value`.
- **Sección Programación**:
  - Interruptor de la **programación automática** (`input_boolean.turn_on` / `turn_off`) con una descripción viva («Activa: pulsa el botón a las 00:30 y a las 01:30», «Desactivada: solo control manual»…).
  - **Línea de tiempo de 24 h** con la franja programada en degradado, marcador de la hora actual, marcas cada 6 horas, próxima acción («Se enciende en 14 h 49 min» / «Se apaga en…») y leyenda con la duración de la franja.
  - **Selectores de hora** nativos (`<input type="time">`) para la hora de encendido y la de apagado; cada cambio envía `input_datetime.set_datetime` con `HH:MM:00`.
  - Soporte de **horarios que cruzan medianoche** (por ejemplo `22:00 → 06:00`): la franja se dibuja en dos tramos y el próximo evento se calcula correctamente. Si las dos horas son iguales o faltan, se avisa en ámbar cuando la programación está activa.
  - Aviso informativo cuando la programación automática está desactivada, recordando que Node-RED no encenderá ni apagará el purificador a las horas indicadas.
- **Secciones plegables** (Controles y Programación):
  - Pulsa cualquier punto de la cabecera de una sección para plegarla o desplegarla (botón con `aria-expanded`); la preferencia inicial se elige en el editor o con `controls_collapsed` y `schedule_collapsed`.
  - **El estado plegado/desplegado se recuerda por usuario y por vista**: cada tarjeta guarda su propio estado según su entidad de estado y la ruta de la vista actual, así que la misma tarjeta en dos vistas mantiene estados independientes (por ejemplo, una vista compacta con todo plegado y otra con todo desplegado). Se guarda en el perfil de Home Assistant (datos de frontend del usuario) con una caché local en el navegador, y se mantiene al refrescar, al cambiar de vista y entre el navegador y la app móvil. Si quieres que varias tarjetas o vistas compartan el mismo estado, dales la misma `storage_key`.
  - Al plegar, la cabecera muestra un **resumen en vivo**: estado del enchufe y consumo actual en Controles (por ejemplo `Encendido · 8,4 W`), y modo (Auto/Manual) con la franja horaria en Programación.
  - Con las dos secciones plegadas la tarjeta queda en una vista compacta con cabecera e indicador circular.
- **Entidades pulsables**: el indicador circular y las tarjetas de consumo/energía (cuando su entidad existe) abren el diálogo estándar de entidad de Home Assistant (`hass-more-info`) con su historial. La píldora de estado de la cabecera es solo informativa.
- **Tolerancia a errores**: si una llamada a servicio falla, el estado pendiente se revierte y se muestra un banner rojo descartable con el error. Si una entidad no existe o está `unknown`/`unavailable`, su control se deshabilita y se muestra `—`. Si falta `sensor.purificador_estado`, el estado se estima a partir de la potencia y el umbral (con una pista al pasar el ratón).
- **Diseño responsive** con *container queries*: se adapta al ancho real de la tarjeta (no al de la ventana), desde ~280–300 px hasta tarjetas anchas (el indicador circular crece a partir de 560 px y en tarjetas estrechas el título, el subtítulo y la píldora se compactan sin cortarse).
- **Tema claro y oscuro** usando las variables de Home Assistant (`--primary-text-color`, `--ha-card-background`, etc.).
- **Editor visual** con grupos plegables, selector de entidades filtrado por dominio, título/subtítulo, opciones de visibilidad y plegado inicial de secciones, y contador de entidades detectadas.
- **Accesibilidad**: roles ARIA en interruptores, sliders y línea de tiempo, foco visible y soporte de `prefers-reduced-motion` (desactiva el giro del ventilador y las animaciones).

## Instalación

### HACS (repositorio personalizado)

1. En Home Assistant, abre **HACS → ⋮ → Repositorios personalizados**.
2. Añade `https://github.com/figorr/air-purifier-card` como **Lovelace** (Panel / Dashboard).
3. Busca **Air Purifier Card**, instálala y recarga la interfaz.
4. Añade la tarjeta a tu dashboard (HACS registra el recurso automáticamente).

### Manual

1. Copia `dist/air-purifier-card.js` (generado con `npm run build` o descargado de la última release) a `/config/www/air-purifier-card/`.
2. En **Ajustes → Paneles → Recursos**, añade:
   - URL: `/local/air-purifier-card/air-purifier-card.js?v=1`
   - Tipo: **JavaScript moderno (módulo)**
3. Recarga la interfaz (Ctrl/Cmd + Mayús + R).
4. Añade la tarjeta con `type: custom:air-purifier-card`.

## Uso

Configuración mínima (usa todas las entidades por defecto):

```yaml
type: custom:air-purifier-card
```

Ejemplo completo:

```yaml
type: custom:air-purifier-card
title: Purificador
subtitle: Rowenta Intense Pure Air Connect XL
show_subtitle: true
show_controls: true
show_schedule: true
controls_collapsed: false
schedule_collapsed: false
# storage_key: ""   # vacío = automático por tarjeta y vista; mismo valor = compartir estado
# language: auto    # auto | es | en | ca
entities:
  estado: sensor.purificador_estado
  ventilador: sensor.purificador_ventilador
  boton: switch.purificador
  enchufe: switch.rowenta
  consumo_apagado: input_number.purificador_consumo_apagado
  potencia: sensor.rowenta_power
  energia: sensor.rowenta_energy
  auto: input_boolean.purificador
  hora_on: input_datetime.purificador_on
  hora_off: input_datetime.purificador_off
```

### Opciones de configuración

| Clave | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `language` | `string` | `auto` | Idioma de la tarjeta: `auto` (sigue a Home Assistant), `es`, `en` o `ca`. |
| `title` | `string` | `Purificador` | Título de la cabecera. |
| `subtitle` | `string` | `Rowenta Intense Pure Air Connect XL` | Subtítulo de la cabecera. |
| `show_subtitle` | `boolean` | `true` | Muestra u oculta el subtítulo. |
| `show_controls` | `boolean` | `true` | Muestra u oculta la sección Controles (botón SwitchBot, enchufe, consumo, energía y umbral). |
| `controls_collapsed` | `boolean` | `false` | Si es `true`, la sección Controles empieza plegada (la cabecera muestra el estado del enchufe y el consumo). |
| `show_schedule` | `boolean` | `true` | Muestra u oculta la sección Programación (interruptor Auto, línea de tiempo y horas). |
| `schedule_collapsed` | `boolean` | `false` | Si es `true`, la sección Programación empieza plegada (la cabecera muestra Auto/Manual y la franja horaria). |
| `storage_key` | `string` | vacío (automático) | Clave del estado recordado de secciones plegadas/desplegadas. Si se deja vacía, cada tarjeta recuerda su plegado según su entidad de estado (`estado`) y la ruta de la vista actual, de modo que la misma tarjeta en dos vistas es independiente. Escribe la misma clave en varias tarjetas o vistas si quieres que compartan el estado. |
| `entities` | `object` | `{}` | Sobrescribe cualquier entidad por su clave (ver tabla siguiente). |

## Entidades

Los identificadores por defecto son los de una instalación real con un **Rowenta PU6080F0 Intense Pure Air Connect XL** alimentado por un **Shelly Plug S** (`switch.rowenta`, `sensor.rowenta_power`, `sensor.rowenta_energy`), un **SwitchBot Bot** en modo pulsación (`switch.purificador`), dos sensores de plantilla (`sensor.purificador_estado` y `sensor.purificador_ventilador`) y los helpers de Node-RED. Si en tu instalación tienen otro ID, sobrescríbelos con `entities:` o desde el editor visual. El editor muestra cuántas de las 10 entidades se detectan con la configuración actual.

| Clave | Entidad por defecto | Tipo | Uso en la tarjeta |
| --- | --- | --- | --- |
| `estado` | `sensor.purificador_estado` | `sensor` | Estado del purificador (`on` / `off`): píldora de la cabecera (cuando la programación está desactivada) e indicador circular. Si falta o no está disponible, se estima desde `potencia` y `consumo_apagado`. |
| `ventilador` | `sensor.purificador_ventilador` | `sensor` | Velocidad del ventilador (`turbo`, `normal`, `silencio`, `off`): color, relleno y pulso del anillo, texto central y giro del icono. |
| `boton` | `switch.purificador` | `switch` (o `button`) | Botón físico del purificador mediante SwitchBot Bot. La tarjeta llama a `switch.turn_on` (o `button.press` si usas un `button`); es una acción momentánea, no un estado on/off. |
| `enchufe` | `switch.rowenta` | `switch` | Interruptor del enchufe Shelly Plug S (`switch.turn_on` / `turn_off`), aviso de enchufe apagado y resumen de la sección Controles cuando está plegada. |
| `consumo_apagado` | `input_number.purificador_consumo_apagado` | `input_number` | Umbral de consumo apagado (W) mediante `input_number.set_value`; también se usa para estimar el estado si falta `estado`. |
| `potencia` | `sensor.rowenta_power` | `sensor` | Consumo instantáneo (W): tarjeta Consumo, resumen de Controles plegada y estimación del estado. |
| `energia` | `sensor.rowenta_energy` | `sensor` | Energía total acumulada (kWh): tarjeta Total. |
| `auto` | `input_boolean.purificador` | `input_boolean` | Activa o desactiva la programación automática (`input_boolean.turn_on` / `turn_off`). Mientras está activa, la píldora de la cabecera muestra «Programado». |
| `hora_on` | `input_datetime.purificador_on` | `input_datetime` (solo hora) | Hora de encendido de la programación (`input_datetime.set_datetime`). |
| `hora_off` | `input_datetime.purificador_off` | `input_datetime` (solo hora) | Hora de apagado de la programación (`input_datetime.set_datetime`). |

### Entidades en Home Assistant

La tarjeta no necesita ninguna integración personalizada: todo son entidades estándar. En la instalación de referencia los sensores de estado y ventilador son sensores de plantilla que se derivan de la potencia y del umbral:

```yaml
template:
  - sensor:
      - unique_id: purificador_estado
        name: "Purificador estado"
        icon: mdi:toggle-switch-outline
        state: >
          {% if states("sensor.rowenta_power") | float > states("input_number.purificador_consumo_apagado") | float %}
            on
          {% else %}
            off
          {% endif %}
      - unique_id: purificador_ventilador
        name: "Purificador ventilador"
        icon: mdi:fan
        state: >
          {% if states("sensor.rowenta_power") | float > 10 %}
            turbo
          {% elif states("sensor.rowenta_power") | float > 6 %}
            normal
          {% elif states("sensor.rowenta_power") | float > states("input_number.purificador_consumo_apagado") | float %}
            silencio
          {% else %}
            off
          {% endif %}
```

Helpers utilizados:

- `input_number.purificador_consumo_apagado`: umbral en W (en la instalación de referencia `0–3 W`, paso `0,1`). La tarjeta lee `min`, `max`, `step` y `unit_of_measurement` del propio helper; si faltan, usa `0–3 W` con paso `0,1`.
- `input_boolean.purificador`: activa o desactiva la programación automática.
- `input_datetime.purificador_on` y `input_datetime.purificador_off`: horas de encendido y apagado (solo hora).

`switch.purificador` es el SwitchBot Bot configurado en modo pulsación (`turnOn` en el `rest_command` de SwitchBot). La tarjeta lo trata como un botón momentáneo: al pulsarlo envía `switch.turn_on`, muestra «Pulsado» durante ~1,3 s y no interpreta su estado `on`/`off` como si el purificador estuviera encendido o apagado.

## Editor visual

El editor va incluido en el mismo `dist/air-purifier-card.js`; no hay un fichero de editor aparte ni que registrar un segundo recurso.

- Se abre con el **lápiz de editar tarjeta** o al añadir la tarjeta desde **Añadir tarjeta → Air Purifier Card** (el selector de tarjetas abre directamente la configuración visual).
- Si la edición se abre en modo YAML (por ejemplo, al crear una tarjeta manual con `type: custom:air-purifier-card`), activa el **editor visual** con el conmutador de la cabecera del diálogo o desde el menú **⋮ → Editar en el editor visual**.
- **General**: idioma, título, subtítulo, visibilidad del subtítulo y clave de estado recordado (opcional; vacía = automática por tarjeta y vista).
- **Apariencia y secciones**: mostrar u ocultar las secciones Controles y Programación, y una casilla por sección para que empiece plegada al abrir la tarjeta.
- **Entidades del purificador**, **Entidades del enchufe** y **Entidades de la programación**: un selector por cada una de las 10 entidades, filtrado por dominio (`sensor`, `switch`, `input_number`, `input_boolean` o `input_datetime`) y con la entidad por defecto como texto de ayuda.
- **Contador de entidades detectadas** con la configuración actual (por ejemplo, «Se detectan 10 de 10 entidades con la configuración actual»).

Cada campo vacío usa la entidad por defecto. Al elegir otra entidad se guarda en `entities:`; al vaciar el campo se elimina el cambio y vuelve la de por defecto.

## Comportamiento

- **Estado del purificador**: se lee `estado` (`on`/`off`, también `Encendido`/`Apagado`, `true`/`false`, `1`/`0`…). Cualquier otro valor se muestra tal cual con tono azul. Si la entidad no existe, está `unknown` o `unavailable`, el estado se estima: con el enchufe apagado siempre es Apagado; si no, está encendido cuando `potencia > consumo_apagado`. El indicador y la píldora muestran entonces una pista al pasar el ratón («Estimado a partir del consumo eléctrico»).
- **Píldora de estado de la cabecera**: es solo informativa, no se puede pulsar ni abre el diálogo de entidad. Si la programación automática (`auto`) está disponible y activada, la píldora muestra «Programado» con icono de calendario en azul (en ámbar si las horas no son válidas) y su tooltip es el resumen corto `Auto · 00:30 → 01:30` (o `Auto · Sin horas`). Si la programación está desactivada o no hay entidad de automatización, la píldora muestra el estado del purificador (Encendido / Apagado / Sin datos / No disponible). Los cambios pendientes del interruptor Auto se reflejan de inmediato en la píldora.
- **Velocidad del ventilador**: se traduce `turbo` → Turbo, `normal` → Normal, `silencio` → Silencio y `off` → Apagado; el resto de valores se muestran tal cual. Con el purificador encendido, el anillo toma el color y el relleno de la velocidad (rojo completo para turbo, azul a dos tercios para normal, violeta a un tercio para silencio; cian completo si la velocidad no se reconoce), pulsa con un periodo más corto cuanto mayor es la velocidad y el icono del ventilador gira en consonancia. Si la velocidad no se conoce o no hay entidad de ventilador, el centro muestra «Encendido» sobre «Estado». Apagado, el anillo queda gris y vacío con «Apagado».
- **Botón SwitchBot**: es una acción momentánea. Mientras la llamada está en curso el botón se deshabilita y muestra «Pulsando…»; al terminar muestra «Pulsado» durante 1,3 s. Si la llamada falla se muestra el banner de error.
- **Confirmación optimista**: cada cambio (enchufe, programación automática, umbral y horas) se muestra de inmediato y se reconcilia cuando llega el nuevo estado. Si en 8 segundos no llega confirmación, la tarjeta vuelve al estado real.
- **Errores**: si el servicio devuelve error, se revierte el cambio pendiente y aparece un banner rojo durante 9 segundos (descartable con la ✕).
- **Umbral «Consumo apagado»**: los límites y el paso se leen de los atributos del `input_number`; el deslizador se dibuja con el porcentaje calculado y el valor con los decimales del paso (`2,9 W`). Mientras arrastras no se vuelve a pintar la tarjeta; al soltar se envía `input_number.set_value` y el control queda deshabilitado hasta que Home Assistant confirma.
- **Horas de encendido y apagado**: se muestran con `<input type="time">` en formato 24 h. Al cambiar una hora se envía `input_datetime.set_datetime` con `time: "HH:MM:00"`. Si la entidad no está disponible se muestra `—` deshabilitado. Si la entidad es de tipo fecha y hora, se usa su parte de hora.
- **Línea de tiempo y próxima acción**:
  - Franja del mismo día (`on < off`): un tramo entre ambas horas. Franja nocturna (`on > off`): dos tramos (`on → 24:00` y `00:00 → off`), por ejemplo `22:00 → 06:00`.
  - El marcador «Ahora» se coloca según la hora local y se refresca cada 30 segundos.
  - La próxima acción es el siguiente evento (encendido o apagado) contando desde ahora, también cuando cruza medianoche; se muestra como «Se enciende en 2 h 5 min» / «Se apaga en 45 min».
  - Con la programación automática desactivada la franja se dibuja en gris, el chip indica «Programación desactivada» y se muestra un aviso informativo. Con horas iguales o ausentes y la programación activa se muestra un aviso ámbar.
- **Secciones plegables y estado recordado por vista**: las secciones Controles y Programación se pliegan o despliegan pulsando cualquier punto de su cabecera (botón con `aria-expanded`). Cada cambio se guarda al instante en el perfil de Home Assistant del usuario (`frontend/set_user_data`) y en una caché de `localStorage` para aplicarlo sin parpadeo al recargar; al abrir la tarjeta se lee primero la caché local y después el perfil de Home Assistant (así el estado sigue al usuario entre el navegador y la app móvil).
  - **Clave automática (por defecto)**: `air-purifier-card-sections:<entidad estado>:<ruta de la vista>`, por ejemplo `air-purifier-card-sections:sensor.purificador_estado:/lovelace/purificador`. La misma tarjeta en dos vistas recuerda estados independientes y, al navegar entre vistas dentro de Home Assistant (evento `location-changed`), la tarjeta cambia a la clave de la nueva vista.
  - **Clave explícita (`storage_key`)**: `air-purifier-card-sections:<storage_key>`; todas las tarjetas o vistas que usen la misma clave comparten el estado.
  - Orden de prioridad: último estado guardado por el usuario → `controls_collapsed` / `schedule_collapsed` de la configuración → desplegadas. Si editas una de esas opciones en el editor o en el YAML, se descarta solo el estado recordado de esa sección y solo en la vista actual, para que el nuevo valor por defecto se aplique de inmediato. Si no hay perfil disponible (por ejemplo, sin conexión), se usa la caché local; si tampoco hay, se aplican los valores de configuración.
  - Las dos secciones muestran su resumen en la cabecera solo cuando están plegadas.
  - Compatibilidad: si una configuración antigua usa `show_purifier` / `show_plug` o `purifier_collapsed` / `plug_collapsed`, se siguen respetando cuando no hay `show_controls` / `controls_collapsed`; el estado plegado guardado de las antiguas secciones Purificador y Enchufe se migra a Controles.
- **Más información**: el indicador circular y las tarjetas de consumo y energía emiten el evento `hass-more-info`, por lo que abren el diálogo estándar de entidad de Home Assistant. La píldora de estado de la cabecera no es pulsable. Si una entidad no existe en `hass.states`, el botón correspondiente se muestra deshabilitado.
- **Idioma**: `auto` sigue el idioma de Home Assistant (`hass.language` o `hass.locale.language`); si no es `es`, `en` o `ca`, se usa inglés. Los números y horas se formatean con la configuración regional de Home Assistant (`hass.locale.language`) o, si se fuerza un idioma, con la de ese idioma.

## Desarrollo

Requisitos: Node.js 22.

```bash
npm install
npm run build        # genera dist/air-purifier-card.js
npm run lint         # ESLint sobre src/ y tests/
npm test             # tests unitarios de la lógica (node:test)
npm run watch        # build en modo vigilancia
node scripts/dev-server.mjs   # banco de pruebas en http://127.0.0.1:8765/dev/
```

El *harness* de `dev/` simula Home Assistant (`hass.states`, `callService`, `callWS` con los datos de usuario de frontend en `sessionStorage`, `ha-icon` y `ha-form`) y carga el bundle de `dist/`, así que ejecuta `npm run build` antes de abrirlo. Los sensores de plantilla del purificador se simulan como en la instalación real: al cambiar el enchufe o el umbral se recalculan `estado` y `ventilador`. Parámetros de URL:

| Parámetro | Valores | Descripción |
| --- | --- | --- |
| `scenario` | `normal`, `turbo`, `silencio`, `off`, `plug_off`, `auto_off`, `overnight`, `bad_times`, `missing_estado`, `no_fan`, `unavailable`, `empty` | Estado simulado del purificador, el enchufe y la programación |
| `theme` | `light`, `dark` | Tema del harness |
| `lang` | `es`, `en`, `ca` | Idioma de Home Assistant |
| `w` | p. ej. `300`, `388`, `420`, `620` | Ancho de la tarjeta en píxeles |
| `collapsed` | `controls,schedule` (lista separada por comas) | Secciones que empiezan plegadas |
| `hide` | `controls,schedule` (lista separada por comas) | Secciones ocultas (`show_*: false`) |
| `view` | `card`, `editor` | Muestra la tarjeta o el editor visual |
| `fail` | `1` | Fuerza errores en las llamadas a servicio para probar el banner de error |
| `view_path` | p. ej. `/lovelace/purificador` | Simula la ruta de la vista actual (clave de estado recordado por vista) |
| `storage_key` | p. ej. `salon` | Prueba una clave de estado recordado explícita |

Ejemplos: `http://127.0.0.1:8765/dev/?scenario=plug_off&theme=dark&w=420` o `http://127.0.0.1:8765/dev/?view=editor&lang=en`.

Utilidades:

- `node scripts/fetch-dev-icons.mjs` regenera `dev/icons.json` (rutas SVG de MDI usadas por el mock de `ha-icon`).
- `node scripts/dev-server.mjs [puerto]` sirve el proyecto en `127.0.0.1` (puerto 8765 por defecto).

### Estructura

```
src/
  air-purifier-card.js          # tarjeta (render, eventos, acciones, registro)
  air-purifier-card-editor.js   # editor visual con ha-form
  entities.js                   # entidades por defecto y grupos del editor
  logic.js                      # funciones puras (estados, ventilador, umbral, horario, timeline)
  format.js                     # formato de números y configuración regional
  translations.js               # resolución de idioma y traducción (puro)
  i18n.js                       # carga los JSON y expone resolveLanguage / t
  translations/{es,en,ca}.json
  constants.js                  # versión, tiempos y claves de secciones
  styles.js                     # CSS de la tarjeta
dev/                            # harness de pruebas con Home Assistant simulado
tests/                          # tests unitarios (node:test)
scripts/                        # servidor de desarrollo, iconos, versión
docs/                           # capturas para README / HACS
```

### Integración con Home Assistant

La tarjeta consume entidades estándar de Home Assistant:

- `sensor.purificador_estado` y `sensor.purificador_ventilador` (sensores de plantilla derivados de la potencia y el umbral).
- `switch.purificador` (SwitchBot Bot en modo pulsación), `switch.rowenta` (Shelly Plug S), `sensor.rowenta_power` y `sensor.rowenta_energy`.
- `input_number.purificador_consumo_apagado`, `input_boolean.purificador`, `input_datetime.purificador_on` y `input_datetime.purificador_off`.

La programación (encender y apagar a las horas indicadas) la ejecutan los flujos de Node-RED que ya tengas; la tarjeta solo muestra el estado de esos helpers y permite cambiarlos. El control manual (botón SwitchBot y enchufe) funciona aunque no haya Node-RED.

## Licencia

Apache-2.0. Consulta [LICENSE](LICENSE).
