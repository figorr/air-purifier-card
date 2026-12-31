# Air Purifier Card

Tarjeta de Home Assistant para **controlar y supervisar un purificador Rowenta Intense Pure Air Connect XL** a través de su **enchufe inteligente Shelly Plug S**, un **SwitchBot Bot** que pulsa el botón físico del purificador y los helpers de **Node-RED** que gestionan la programación. Reúne en una sola tarjeta las dos tarjetas de entidades que antes hacían falta (purificador + automatización).

<img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-light.png" width="360" alt="Air Purifier Card en tema claro"> <img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-dark.png" width="360" alt="Air Purifier Card en tema oscuro">

<img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-collapsed.png" width="360" alt="Tarjeta compacta con las secciones plegadas"> <img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-collapsed-dark.png" width="360" alt="Secciones plegadas en tema oscuro">

<img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-turbo.png" width="360" alt="Ventilador en Turbo"> <img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-plug-off.png" width="360" alt="Enchufe apagado">

<img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-schedule-off.png" width="360" alt="Programación automática desactivada"> <img src="https://raw.githubusercontent.com/figorr/air-purifier-card/main/docs/preview-overnight.png" width="360" alt="Horario que cruza medianoche">

## Incluye

- Cabecera con título, subtítulo y píldora de estado a la derecha, centrada con el título: muestra «Programado» (azul, con icono de calendario; ámbar si faltan las horas) mientras la programación automática está activada, o el estado del purificador (Encendido, Apagado, Sin datos o No disponible) cuando está desactivada.
- Indicador circular como indicador de estado y velocidad: apagado en gris; en marcha, anillo y halo pulsante del color de la velocidad (rojo Turbo, azul Normal, violeta Silencio) con el relleno proporcional a la velocidad, icono de ventilador girando y la velocidad en el centro.
- Sección Purificador: botón grande que pulsa el botón físico a través del SwitchBot Bot, con confirmación «Pulsando…» → «Pulsado».
- Sección Enchufe: interruptor del Shelly Plug S, aviso si el enchufe está apagado, consumo actual (W), energía total (kWh) y deslizador del umbral «Consumo apagado».
- Sección Programación: interruptor de programación automática, línea de tiempo de 24 h con franja, marcador «Ahora» y próxima acción, y selectores de hora de encendido y apagado.
- Horarios que cruzan medianoche (por ejemplo `22:00 → 06:00`) dibujados en dos tramos y aviso si las horas no son válidas.
- Secciones Purificador, Enchufe y Programación plegables pulsando su cabecera, con un resumen en vivo cuando están plegadas (estado y velocidad, estado del enchufe y potencia, modo y franja horaria).
- El estado plegado/desplegado se recuerda por usuario y por vista: la misma tarjeta en dos vistas mantiene estados independientes, se mantiene al refrescar y sigue al usuario entre el navegador y la app móvil.
- Opciones para ocultar secciones y para que cada sección empiece plegada y obtener una vista compacta.
- Entidades pulsables que abren el diálogo de Home Assistant con su historial.
- Confirmación optimista, reversión y banner descartable si una llamada a servicio falla.
- Editor visual, entidades configurables y traducciones en español, inglés y catalán.
- Tema claro/oscuro y diseño adaptable al ancho de la tarjeta.

## Instalación

1. Añade este repositorio como repositorio personalizado en HACS (categoría **Lovelace** / **Dashboard**).
2. Instala **Air Purifier Card** y recarga Home Assistant.
3. Añade una tarjeta:

```yaml
type: custom:air-purifier-card
```

Las entidades por defecto son las de una instalación real con un Rowenta PU6080F0 Intense Pure Air Connect XL, un Shelly Plug S (`switch.rowenta`, `sensor.rowenta_power`, `sensor.rowenta_energy`), un SwitchBot Bot (`switch.purificador`), los sensores de plantilla `sensor.purificador_estado` y `sensor.purificador_ventilador` y los helpers de Node-RED (`input_number.purificador_consumo_apagado`, `input_boolean.purificador`, `input_datetime.purificador_on` y `input_datetime.purificador_off`). Si tus IDs no coinciden, cámbialos desde el editor visual o con el mapa `entities:` de la configuración.

Consulta el [README completo](https://github.com/figorr/air-purifier-card#readme) para ver todas las entidades, opciones y el banco de pruebas de desarrollo.
