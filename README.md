# Stickers con sonido para Firefox, Zen y Chrome

 Con esta extensión podés armar stickers con audio desde el navegador, revisar cómo queda y mandarlo desde WhatsApp Web. Este fork parte de la extensión de Shirtep y usa un único código fuente para Firefox, Zen, Chrome y Edge.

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

### Método 2 · Compilación y carga temporal

1. Descargá el repositorio desde **Code → Download ZIP** y descomprimilo. Si ya tenés una copia local, abrila directamente.
2. Con Node.js y npm instalados, abrí una terminal en la raíz del repositorio y ejecutá:

   ```sh
   npm ci
   npm run build:firefox
   ```

3. Abrí Firefox o Zen, escribí `about:debugging` en la barra de direcciones y elegí **Este Firefox** o la opción equivalente en Zen.
4. Hacé clic en **Cargar complemento temporal** y seleccioná `dist/firefox/manifest.json`. Esa carpeta contiene los codificadores de audio empaquetados.
5. Abrí WhatsApp Web o recargá la pestaña si ya la tenías abierta.

La carga dura hasta que cierres o reinicies el navegador. Si editás el código, volvé a ejecutar `npm run build:firefox`, usá **Recargar** en la ficha de la extensión y actualizá la pestaña de WhatsApp Web.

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

## Compilación para Chrome y Edge

Desde la raíz del repositorio ejecutá:

```sh
npm ci
npm run build:chrome
```

En Chrome o Edge con motor Chromium 148 o posterior, abrí `chrome://extensions` o `edge://extensions`. Activá **Modo de desarrollador**, elegí **Cargar extensión sin empaquetar** y seleccioná `dist/chrome/`. Después recargá WhatsApp Web.

## Código fuente y manifiestos

- `extension/` contiene los scripts, la interfaz y los recursos comunes de ambos navegadores.
- `manifest.chrome.json` conserva como base el manifiesto de Shirtep, con service worker y scripts en el contexto de la página. El build agrega el puente del panel y la configuración de la codificación local.
- `manifest.firefox.json` conserva la configuración de Gecko y el script de fondo. El panel corre en el contexto aislado.
- `npm run build:chrome` genera `dist/chrome/` y `npm run build:firefox` genera `dist/firefox/`. Las dos carpetas incluyen sus codificadores de audio. Para generar ambas de una vez, ejecutá `npm run build`.

## Créditos

Shirtep creó la extensión original y el flujo para armar y enviar stickers con sonido desde WhatsApp Web. Este repositorio parte de ese trabajo y la adaptación lo hago yo para Firefox, Zen y derivados. [Repositorio original de Shirtep](https://github.com/Shirtep/WA-audio-stickers)

## Licencia

El fork mantiene la licencia original **PolyForm Noncommercial 1.0.0**. Podés usar, modificar y compartir el proyecto para fines no comerciales según sus términos. [Texto completo de la licencia](LICENSE.md)
