<img src="banner.svg" width="100%" alt="Stickers con sonido. Crea stickers con audio desde WhatsApp Web.">

<div align="center">
  <img src="extension/icons/icono.svg" width="150" alt="Ícono de Stickers con sonido">
  <h1>Stickers con sonido</h1>
  <p>Creá stickers con audio desde WhatsApp Web. Compatible con navegadores basados en Gecko (Firefox, Zen, LibreWolf y Waterfox) y Chromium (Chrome, Edge, Brave, Opera y Vivaldi), en versiones que cumplan los requisitos de la extensión.</p>
  <p>
    <a href="https://github.com/ikrachill/stickers-con-sonido-firefox/releases/download/v0.8.2-firefox/StickeriKrAudio.xpi"><img src="https://img.shields.io/badge/Descargar%20para%20Firefox-BB86FC?style=for-the-badge&amp;logo=firefox&amp;logoColor=20112F" alt="Descargar para Firefox"></a>
    <a href="https://github.com/ikrachill/stickers-con-sonido-firefox/releases/download/v0.8.2-firefox/StickeriKrAudioChrome.zip"><img src="https://img.shields.io/badge/Descargar%20para%20Chrome-blue?style=for-the-badge&amp;logo=googlechrome&amp;logoColor=white" alt="Descargar para Chrome"></a>
  </p>
  <p>Gratis y sin fines de lucro. Extensión independiente de WhatsApp y Meta.</p>
</div>

## Instalación

### Firefox y Zen

- **Instalación permanente.** Descargá el `.xpi` firmado desde **Releases**, arrastralo a una ventana de Firefox o Zen y confirmá la instalación. Si no aparece el aviso, abrí `about:addons`, hacé clic en el engranaje y elegí **Instalar complemento desde archivo**.
- **Instalación temporal.** Compilá la versión de Firefox con los comandos de abajo. Abrí `about:debugging`, elegí **Este Firefox**, hacé clic en **Cargar complemento temporal** y seleccioná `dist/firefox/manifest.json`. Vas a tener que cargarla de nuevo cuando reinicies el navegador.

### Chrome y Edge

1. Descargá el ZIP de Chrome desde **Releases** y descomprimilo. Usá Chrome o Edge con Chromium 148 o posterior.
2. Abrí `chrome://extensions` en Chrome o `edge://extensions` en Edge y activá **Modo de desarrollador**.
3. Hacé clic en **Cargar extensión sin empaquetar** y seleccioná la carpeta descomprimida que contiene `manifest.json`.

En ambos casos, abrí WhatsApp Web o recargá la pestaña si ya la tenías abierta.

## Capturas de pantalla

<div align="center">
  <h3>Video</h3>
  <p><img src="docs/capturas/tab-video.png" width="380" alt="Tab Video"></p>
  <p>Crea stickers a partir de un video con su propio sonido.</p>

  <h3>Imagen + audio</h3>
  <p><img src="docs/capturas/tab-imagen.png" width="380" alt="Tab Imagen + audio"></p>
  <p>Combina una imagen fija con un audio personalizado.</p>

  <h3>Video o GIF + audio</h3>
  <p><img src="docs/capturas/tab-gif.png" width="380" alt="Tab Video o GIF + audio"></p>
  <p>Usa una animación (video o GIF) y asígnale otro audio.</p>
</div>

## Cómo usarla

Abrí un chat en WhatsApp Web y hacé clic en el ícono de la extensión. Elegí **Video**, **Imagen + audio** o **Video o GIF + audio**, cargá tus archivos y marcá el tramo que querés usar. Si el panel te pide calcular las opciones, elegí la calidad que prefieras. Después creá el sticker, revisá la vista previa y mandalo desde el panel.

## Para desarrolladores: Compilá desde el código fuente

Si querés modificar la extensión o generar tu propia versión, podés clonar el repositorio y compilarlo. Necesitás tener Node.js y npm instalados.

Abrí una terminal en la raíz del repositorio y ejecutá

```sh
npm ci
npm run build:firefox
npm run build:chrome
```

Los dos builds parten de `extension/` y generan `dist/firefox/` y `dist/chrome/`. Si querés generar las dos versiones juntas, usá `npm run build`.

## Licencia

[PolyForm Noncommercial 1.0.0](LICENSE.md).

## Apoyá el proyecto

Si querés apoyar el proyecto, compartilo con otros usuarios de Firefox o Zen. ¡Eso ya es una gran ayuda!

<sub>Este proyecto es una reingeniería y adaptación del código original de Shirtep (WA-audio-stickers). Se reescribió casi toda la lógica para que funcione en Firefox, Zen y navegadores Chromium, con una interfaz renovada y soporte para audio en iOS.</sub>
