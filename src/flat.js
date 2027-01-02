// The one-file studio still offers ink on paper when the oil engine cannot start.
function offerPaper(lesson) {
    var by = function (id) { return document.getElementById(id); };
    var canvas = by('paper2d'), draw = canvas.getContext('2d');
    if (!draw) return;
    var strokes = [], future = [], active, key = {x:600,y:400};
    function dot(line, i) {
        var a = line.points[Math.max(0,i-1)], b = line.points[i];
        draw.fillStyle = draw.strokeStyle = line.color;
        draw.lineCap = draw.lineJoin = 'round';
        draw.lineWidth = line.width;
        draw.beginPath();
        if (!i) { draw.arc(b.x,b.y,line.width/2,0,Math.PI*2); draw.fill(); }
        else { draw.moveTo(a.x,a.y); draw.lineTo(b.x,b.y); draw.stroke(); }
    }
    function buttons() {
        by('undo2d').disabled = !strokes.length;
        by('redo2d').disabled = !future.length;
        by('png2d').disabled = !strokes.length;
    }
    function render() {
        draw.fillStyle = '#faf6eb';
        draw.fillRect(0,0,canvas.width,canvas.height);
        strokes.forEach(function (s) { s.points.forEach(function (_,i) { dot(s,i); }); });
        buttons();
    }
    function mark(p) {
        active.points.push(p);
        dot(active,active.points.length-1);
    }
    function begin(id,p) {
        if (active) return;
        active = {id:id,color:by('ink2d').value,width:+by('width2d').value,points:[]};
        mark(p);
    }
    function end() {
        if (!active) return;
        strokes.push(active); future=[]; active=null; buttons();
    }
    function pointer(e) {
        var r=canvas.getBoundingClientRect();
        return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};
    }
    canvas.onpointerdown=function (e) {
        if (active || !e.isPrimary || e.button!==0) return;
        e.preventDefault(); by('cursor2d').hidden=true; canvas.setPointerCapture(e.pointerId); begin(e.pointerId,pointer(e));
    };
    canvas.onpointermove=function (e) { if (active && e.pointerId===active.id) mark(pointer(e)); };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=function (e) { if (active && e.pointerId===active.id) end(); };
    function indicator() {
        var c=by('cursor2d'); c.hidden=false;
        c.style.left=key.x / 12 + '%'; c.style.top=key.y / 8 + '%';
    }
    canvas.onfocus=indicator;
    canvas.onblur=function () { end(); by('cursor2d').hidden=true; };
    window.addEventListener('blur',end);
    canvas.onkeydown=function (e) {
        if (active && active.id!=='key') return;
        var d={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[e.key];
        if (e.key==='Escape') { end(); return; }
        if (e.key===' ') { e.preventDefault(); if (!e.repeat) { if (active) end(); else begin('key',{...key}); } }
        else if (d) {
            e.preventDefault(); var step=e.shiftKey ? 4 : 20;
            key.x=Math.max(0,Math.min(1200,key.x+step*d[0])); key.y=Math.max(0,Math.min(800,key.y+step*d[1]));
            if (active) mark({...key});
        } else return;
        indicator();
    };
    by('undo2d').onclick=function () { if (strokes.length && !active) { future.push(strokes.pop()); render(); } };
    by('redo2d').onclick=function () { if (future.length && !active) { strokes.push(future.pop()); render(); } };
    by('png2d').onclick=function () {
        end();
        var link=document.createElement('a');
        link.download='Taller.png'; link.href=canvas.toDataURL('image/png'); link.click();
    };
    var open=by('open2d');
    // The five existing subjects, simplified for a flat pen with no wet mixing.
    if (lesson) {
        var lang=TallerI18n.lang, locale=lang==='en'?1:lang==='pt'?2:0;
        var studies={
            contraluz:[
                ['#e2a33d',88,'Trazá el último amarillo del día.','Lay down the last yellow of the day.','Trace o último amarelo do dia.'],
                ['#b84930',72,'Hacé una banda roja arriba.','Place a red band above it.','Faça uma faixa vermelha acima.'],
                ['#21233d',26,'Cruzá la luz con una silueta.','Cut across the light with a silhouette.','Cruze a luz com uma silhueta.']],
            verdes:[
                ['#547b78',80,'Una línea verde y fría, lejos.','A line of cool green in the distance.','Uma linha verde e fria, ao longe.'],
                ['#839346',64,'Un verde con más amarillo abajo.','A yellower green underneath.','Um verde mais amarelo embaixo.'],
                ['#5e592b',18,'Un verde de tierra cerca de vos.','An earthy green close to you.','Um verde de terra perto de você.']],
            mar:[
                ['#cd7650',90,'Pintá el cielo hasta el horizonte.','Paint the sky down to the horizon.','Pinte o céu até o horizonte.'],
                ['#505074',75,'Hacé el agua más oscura abajo.','Use a darker colour for the water below.','Escureça a água embaixo.'],
                ['#ffd784',16,'Rompé el reflejo en rayas cada vez más largas.','Break the reflection into increasingly long lines.','Divida o reflexo em traços cada vez mais longos.']],
            pera:[
                ['#b6863a',48,'Dibujá la pera. Más ancha abajo.','Draw a pear, wider at the bottom.','Desenhe a pera, mais larga embaixo.'],
                ['#773b26',32,'Dale sombra del lado derecho.','Shade its right side.','Pinte a sombra do lado direito.'],
                ['#ebc358',10,'Dejá un hilo de luz a la izquierda.','Leave a thread of light on the left.','Deixe um fio de luz à esquerda.']],
            varillas:[
                ['#ab743c',75,'Una franja de tierra abajo.','A strip of earth at the bottom.','Uma faixa de terra embaixo.'],
                ['#402f2b',17,'Subí tres varillas de un trazo cada una.','Draw three rods upward, one stroke each.','Suba três varetas, uma por traço.'],
                ['#f2ce89',4,'Marcá en cada una el borde que da al sol.','Mark the sunlit edge of each rod.','Marque em cada vareta a borda voltada para o sol.']]
        };
        var steps=studies[lesson.id],current=0,heading=by('flat-step'),prev=by('flat-prev'),next=by('flat-next');
        if (steps) {
            var name=TallerI18n.t(lesson.title);
            by('flat-lesson').hidden=false;heading.tabIndex=-1;
            by('flat-title').textContent=name+' · '+by('flat-title').textContent;
            open.textContent+=' · '+name;
            prev.textContent=['Anterior','Previous','Anterior'][locale];
            next.textContent=['Siguiente','Next','Próximo'][locale];
            function select(n) {
                end();current=n;
                var step=steps[n];
                by('ink2d').value=step[0];by('width2d').value=step[1];
                heading.textContent=(n+1)+' / '+steps.length+' · '+step[2+locale];
                prev.disabled=n===0;next.disabled=n===steps.length-1;
                if(!by('flat').hidden)heading.focus();
            }
            prev.onclick=function(){select(current-1)};
            next.onclick=function(){select(current+1)};
            select(0);
        }
    }

    open.hidden=false;
    open.onclick=function () { by('sinsoporte').hidden=true; by('flat').hidden=false; render(); if (lesson) by("flat-step").focus(); else canvas.focus(); };
    open.focus();
}
