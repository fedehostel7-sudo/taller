// The one-file studio still offers ink on paper when the oil engine cannot start.
function offerPaper() {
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
    open.hidden=false;
    open.onclick=function () { by('sinsoporte').hidden=true; by('flat').hidden=false; render(); canvas.focus(); };
    open.focus();
}
