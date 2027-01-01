// Run before the embedded paint engine is parsed. The full page still works offline.
(function () {
    var node = document.getElementById('opening'), line = node.querySelector('span'), retry = node.querySelector('button');
    var text = {
        es: ['Preparando la tela…', 'Abriendo la clase…', 'Volver a intentar'],
        en: ['Preparing the canvas…', 'Opening the lesson…', 'Try again'],
        pt: ['Preparando a tela…', 'Abrindo a aula…', 'Tentar novamente']
    };
    var params = new URLSearchParams(location.search), kept;
    try { kept = localStorage.getItem('taller-lang'); } catch (e) { /* storage is optional */ }
    var lang = [params.get('lang'), kept, window.TALLER_CONFIG.lang, navigator.language.slice(0, 2)]
        .find(function (key) { return Object.hasOwn(text, key); }) || 'en';
    document.documentElement.lang = lang;
    node.querySelector('strong').textContent = window.TALLER_CONFIG.name || 'Taller';
    line.textContent = text[lang][params.has('lesson') || params.has('clase') ? 1 : 0];
    retry.textContent = text[lang][2];
    retry.onclick = function () { location.reload(); };
    node.hidden = false;
    var timer = setTimeout(function () { retry.hidden = false; }, 15000);
    window.tallerLoaded = function () {
        clearTimeout(timer);
        node.remove();
        var app = document.getElementById('workspace');
        app.inert = false;
        app.style.visibility = '';
    };
}());
