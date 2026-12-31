/* Edit this file to make the studio yours. Every field is optional.
   Editá este archivo para que el taller sea tuyo. Todo es opcional. */
window.TALLER_CONFIG = window.TALLER_CONFIG || {
    lang: 'auto',            // 'auto' | 'en' | 'es' | 'pt'
    name: 'Taller',          // top left / arriba a la izquierda
    place: '',               // small text next to the name / texto chico al lado
    home: '',                // link of the name / a dónde lleva el nombre
    filePrefix: 'taller',    // saved file name / nombre del archivo guardado
    signature: null,         // { left: 'My school', right: 'example.org' } adds a band under the saved painting
    intro: true,             // false opens straight on the blank canvas / false abre directo en la tela blanca
    work: null,              // a sculpture standing on the first canvas, see README / una escultura parada sobre la primera tela
    simple: '',              // link offered when the device has no WebGL / enlace que se ofrece si el aparato no tiene WebGL; se le agrega el idioma
    host: null,              // for a page that embeds the studio and keeps the painting itself, see README / para una página que lo lleva adentro
    room: '',                // a photo of your wall, lamp at the top centre, for the last shot / una foto de tu pared, con la lámpara arriba al medio
    models: []               // [{ src: 'photo.jpg', alt: 'What it shows' }] reference images, same domain
    // lessons: [...]        // your own lessons instead of the five; same shape as src/lessons.js / tus propias clases
};
