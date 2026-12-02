# Stickers con sonido (Adaptación para Firefox/Zen)

¿Tenés un video, una imagen o un GIF que quedaría mejor como sticker con sonido? Con esta extensión podés armarlo en el navegador, revisar cómo queda y mandarlo desde WhatsApp Web. Este fork parte de la extensión de Shirtep para Chrome, Edge y Brave y la adapta para Firefox y Zen.

El proyecto es gratis y sin fines de lucro. La conversión se hace en tu navegador. El sticker se envía a WhatsApp cuando lo mandás desde el chat.

> **Aviso de proyecto no oficial.** Esta extensión es independiente de WhatsApp y Meta. Usa funciones internas de WhatsApp Web que pueden cambiar con una actualización. Si WhatsApp cambia cómo crea o envía los stickers con sonido, la extensión puede dejar de funcionar aunque siga instalada.

## Instalación en Firefox

Los pasos de abajo también sirven para Zen. Si querés que la extensión quede instalada después de cerrar el navegador, usá el paquete firmado. Si querés probar el código del repositorio, cargalo como complemento temporal.

### Método 1 · Instalación permanente con el paquete firmado

1. En la sección **Releases** de este repositorio, abrí la publicación de la versión que querés instalar y buscá el archivo `.xpi` firmado entre los archivos adjuntos. [![Descargar .xpi](https://img.shields.io/badge/Descargar-.xpi%20firmado-green?style=for-the-badge&logo=firefox)](https://github.com/ikrachill/stickers-con-sonido-firefox/releases/download/v0.8.1-firefox/stickers-con-sonido-firefox.xpi)
2. Descargá el `.xpi` y dejalo tal cual. Arrastralo desde tu carpeta de descargas a una ventana de Firefox o Zen.
3. Cuando el navegador te pida confirmación, revisá los permisos y elegí **Añadir**.
4. Abrí WhatsApp Web. Si ya lo tenías abierto, recargá la pestaña. Buscá **Stickers con sonido** en el menú de extensiones.

Si al arrastrarlo no aparece el aviso, escribí `about:addons` en la barra de direcciones. Hacé clic en el **engranaje**, elegí **Instalar complemento desde archivo** y seleccioná el `.xpi` que descargaste. Después confirmá la instalación.

Si todavía no hay un `.xpi` firmado en **Releases**, podés probar la extensión con el método temporal. El ZIP del código fuente que muestra GitHub sirve para obtener los archivos del proyecto.

### Método 2 · Carga temporal desde el código fuente

1. Descargá el repositorio desde **Code → Download ZIP** y descomprimilo. Si ya tenés una copia local, abrila directamente.
2. Ubicá la carpeta `extension-firefox`. Fijate que adentro estén `manifest.json`, `background.js` y las carpetas `src` e `icons`.
3. Abrí Firefox o Zen y escribí `about:debugging` en la barra de direcciones.
4. Elegí **Este Firefox** en la barra lateral o la opción equivalente en Zen.
5. Hacé clic en **Cargar complemento temporal**. En el selector de archivos, entrá en `extension-firefox` y abrí [`manifest.json`](extension-firefox/manifest.json).
6. Fijate que aparezca **Stickers con sonido** en la lista de extensiones temporales. Abrí WhatsApp Web o recargá la pestaña si ya la tenías abierta.

La carga dura hasta que cierres o reinicies el navegador. Para volver a usarla, repetí la carga desde `about:debugging`. Si editás algún archivo durante la sesión, usá **Recargar** en la ficha de la extensión y actualizá la pestaña de WhatsApp Web.

[Guía de Mozilla para cargar complementos temporales](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/)

## Cómo usarla

1. Abrí WhatsApp Web y entrá al chat donde querés mandar el sticker.
2. Hacé clic en el ícono de **Stickers con sonido** y elegí la pestaña según el archivo que tengas.

   - **Video.** Elegí un video con sonido y marcá el tramo que querés convertir. Podés recortar el encuadre si querés quedarte con una parte de la imagen.
   - **Imagen + audio.** Cargá una imagen y elegí el audio que querés usar. Marcá el fragmento sobre la forma de onda. Ese recorte define cuánto dura el sticker.
   - **Video o GIF + audio.** Elegí una animación y un audio aparte. Si la animación termina primero, podés repetirla o dejar fijo su último cuadro.

3. Si estás convirtiendo un video, tocá **Calcular opciones** y elegí una combinación de tamaño y fotogramas por segundo que entre en el límite. Si el resultado pesa demasiado, probá con un tramo más corto o bajá la resolución.
4. Creá el sticker, mirá la vista previa y mandalo al chat. Si querés tenerlo a mano para otra vez, guardalo como favorito desde WhatsApp en el celular.

Para reproducirlo, la otra persona necesita una versión de WhatsApp que admita stickers con sonido.

## Versión original (Chrome/Edge/Brave)

El código original está en [`extension-chrome/`](extension-chrome/). Si usás Chrome, Edge o Brave, abrí la página de extensiones del navegador, activá **Modo de desarrollador** y elegí **Cargar extensión sin empaquetar**. Seleccioná la carpeta `extension-chrome`, que contiene el manifiesto de esa versión.

## Diferencias con la versión original

Las dos versiones usan Manifest V3. Estos son los cambios en el manifiesto de la adaptación.

- **Script de fondo.** Chrome declara `background.js` como `background.service_worker`. En Firefox y Zen se carga ese mismo archivo con `background.scripts`, que es la forma en que Firefox admite este script de fondo.
- **Configuración de Gecko.** El bloque `browser_specific_settings.gecko` define un ID fijo para la extensión y declara Firefox 142 como versión mínima. También incluye `data_collection_permissions.required` con el valor `["none"]`, la declaración de que la extensión no requiere recopilar datos.
- **Permisos y sitios.** Se mantuvieron el permiso `storage` y el acceso declarado a `https://web.whatsapp.com/*`. La adaptación agrega la declaración de datos de Gecko y cambia, por separado, el patrón de ejecución de `src/bridge.js` de `https://web.whatsapp.com/*` a `https://whatsapp.com/*`. El resto de los scripts de contenido sigue apuntando a `web.whatsapp.com`.
- **Página de opciones.** La adaptación usa `options_ui` para abrir `registro.html` en una pestaña cuando entrás al registro desde las opciones de la extensión.

## Si algo falla

- **Firefox rechaza el paquete.** Fijate que hayas descargado el `.xpi` firmado de **Releases**. Si tenés el código fuente, cargá el manifiesto desde `about:debugging`.
- **El complemento desapareció al cerrar el navegador.** Si lo cargaste desde `about:debugging`, volvé a cargar el manifiesto. La instalación con el paquete firmado se conserva entre sesiones.
- **Tocás el ícono y no se abre el panel.** Fijate que estés en WhatsApp Web y recargá la pestaña. Si sigue pasando, indicá qué navegador y versión usás, cómo instalaste la extensión y qué hiciste antes del fallo.
- **El navegador carga la extensión pero falla al convertir.** La conversión de audio depende de la compatibilidad de tu navegador con WebCodecs y la codificación Opus. Si aparece un error de conversión, incluí el texto del error al reportarlo.

## Créditos

Shirtep creó la extensión original y el flujo para armar y enviar stickers con sonido desde WhatsApp Web. Este repositorio parte de ese trabajo y lo adapta para Firefox y Zen. [Repositorio original de Shirtep](https://github.com/Shirtep/WA-audio-stickers)

## Licencia

El fork mantiene la licencia original **PolyForm Noncommercial 1.0.0**. Podés usar, modificar y compartir el proyecto para fines no comerciales según sus términos. [Texto completo de la licencia](LICENSE.md)
