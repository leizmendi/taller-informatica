# Vídeos «Cómo se hace»

Son clips cortos que salen en las misiones de la app, en un botón **▶ Vídeo**. Cada uno enseña un solo gesto.

## Cómo tienen que ser

- **De 15 a 40 segundos**, de un solo gesto.
- **Sin voz ni música.** Así valen para todos los idiomas y se pueden ver sin auriculares. Se reproducen sin sonido y en bucle.
- **Pantalla limpia:** Windows en castellano, como en el aula, sin pestañas ni notificaciones de más. Ventana grande y letra legible.
- **Despacio**, con una pausa de un segundo antes de cada clic para que se vea dónde va el puntero.
- Formato **MP4 (H.264)**, 1280×720 como mucho y **menos de 3 MB**. Se publican en GitHub Pages con el resto de la web.

## Cómo grabarlos en Windows

1. Abre **Recortes** (⊞ → «recortes»), pulsa el botón de **vídeo** 🎥, marca la zona de la ventana y graba.
2. Guárdalo aquí, en `docs/app/videos/`, con el nombre exacto de la lista de abajo.
3. Si pesa más de 3 MB, recórtalo o comprímelo. Con [ffmpeg](https://ffmpeg.org/):

   ```
   ffmpeg -i original.mp4 -an -vf "scale='min(1280,iw)':-2,fps=15" -c:v libx264 -crf 28 -preset slow -movflags +faststart guardar-html.mp4
   ```

   `-an` quita el sonido y `fps=15` basta para una grabación de pantalla.

Mientras un vídeo no está grabado, el monitor ve en su sitio un aviso con el nombre del archivo y los alumnos no ven nada.

## Lista

| Archivo | Dónde sale | Qué se ve |
| --- | --- | --- |
| `guardar-html.mp4` | Misión 4, paso 2 | Bloc de notas → Archivo → Guardar como → carpeta Web → Tipo: Todos los archivos (\*.\*) → nombre *hola.html* → Guardar |
| `extensiones.mp4` | Misión 4, paso 3, y el error de *.txt* | Explorador → Ver → Mostrar → Extensiones de nombre de archivo; aparece *.html* al final de los nombres |
| `quitar-txt.mp4` | Misión 4, error de *.txt* | Clic derecho en *hola.html.txt* → Cambiar nombre → borrar *.txt* → Intro → Sí |
| `abrir-con.mp4` | Misión 4, pregunta del Bloc de notas | Clic derecho en *hola.html* → Abrir con → Bloc de notas. Mejor con el pad |

Para poner un vídeo en otra misión: `videoAyuda('nombre')` en el HTML de la misión, más la clave `video.nombre` en `idiomas/*.js` (ver `video.js`).
