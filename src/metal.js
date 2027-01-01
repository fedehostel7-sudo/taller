/* Taller · direct engraving. A separate 2D surface, independent of the oil
   simulator. Paths store plate coordinates, never pixels from the screen. */
var TallerMetal = (function () {
    'use strict';
    const clamp = (x, lo=0, hi=1) => Math.max(lo,Math.min(x,hi));
    const words = {
        es:['Hierro','Óleo y pastel','Arrastrá para grabar. Mové la luz para ver el surco.',
            'Muestra · El primer trazo la reemplaza','Luz','Ancho','Deshacer','Rehacer','Borrar','Guardar PNG',
            'Flechas para mover. Espacio para apoyar y levantar. Esc para cancelar el trazo.',
            '¿Borrar los surcos de esta placa?','Seguir','Borrar placa','No se pudo guardar el PNG. Probá de nuevo.',
            'Solo en pantalla. Usá Archivo para seguir editando.','surcos','Placa de hierro','Punta apoyada','Punta levantada','Volver al taller'],
        en:['Iron','Oil & pastel','Drag to engrave. Move the light across the groove.',
            'Sample · Your first mark replaces it','Light','Width','Undo','Redo','Clear','Save PNG',
            'Arrow keys move. Space lowers and lifts the tool. Esc cancels the mark.',
            'Clear all grooves from this plate?','Keep working','Clear plate','Could not save the PNG. Try again.',
            'Only on screen. Use File to keep editing.','grooves','Iron plate','Tool down','Tool up','Back to Taller'],
        pt:['Ferro','Óleo e pastel','Arraste para gravar. Mova a luz para ver o sulco.',
            'Exemplo · O primeiro traço o substitui','Luz','Largura','Desfazer','Refazer','Limpar','Salvar PNG',
            'Setas para mover. Espaço para apoiar e levantar. Esc cancela o traço.',
            'Apagar todos os sulcos da placa?','Continuar','Apagar placa','Não foi possível salvar o PNG. Tente de novo.',
            'Só na tela. Use Arquivo para continuar editando.','sulcos','Placa de ferro','Ponta apoiada','Ponta levantada','Voltar ao Taller']
    };
    function grain(w,h) {
        // Value noise from a fixed lattice, so the same pits fall in the same
        // places on a phone and in a large print. Last two octaves are grain.
        let seed = 7919;
        const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
        const out=new Float32Array(w*h);
        for (const [k,strength] of [[4,.48],[9,.31],[20,.29],[45,.22],[90,.16],[203,.13],[475,.11],[1100,.085]]) {
            const cols=2+Math.ceil(k*1.5), rows=k+2, field=new Float32Array(cols*rows);
            for (let i=0;i<field.length;i++) field[i]=random()-.5;
            const fade=t=>t*t*(3-2*t);
            for (let y=0;y<h;y++) {
                const v=y*k/h, j=v|0, f=fade(v-j), offset=j*cols;
                for (let x=0;x<w;x++) {
                    const u=x*k/h, i=u|0, a=offset+i, b=a+cols, c=fade(u-i);
                    const p=field[a]+(field[a+1]-field[a])*c, q=field[b]+(field[b+1]-field[b])*c;
                    out[y*w+x]+=strength*(p+(q-p)*f);
                }
            }
        }
        const raw=new Uint8ClampedArray(w*h*4);
        for(let i=0;i<w*h;i++) {
            const n=out[i], rust=clamp(.6+1.85*n), ox=clamp(.025+4.8*(n-.168));
            const g=(random()-.5)*19+(n-(out[i-w]||0))*148+(random()<.004?-50:0);
            raw[i*4]=49+rust*109+ox*60+g; raw[i*4+1]=41+rust*29+ox*46+g*.88;
            raw[i*4+2]=36+rust*3+ox*10+g*.78;raw[i*4+3]=255;
        }
        return raw;
    }
    function smooth(path) {
        // A fast finger leaves few points. Round the corners the same way on screen and in the print.
        if (path.length<3) return path;
        const out=[path[0]], at=i=>path[clamp(i,0,path.length-1)];
        for (let i=0;i<path.length-1;i++) {
            const a=at(i-1),b=path[i],c=path[i+1],d=at(i+2);
            const n=Math.min(8,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.006))||1;
            for (let j=1;j<=n;j++) {
                const t=j/n,u=t*t,v=u*t;
                const bend=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*u+(3*b[k]-a[k]-3*c[k]+d[k])*v);
                out.push(j===n?c:[bend(0),bend(1),b[2]+(c[2]-b[2])*t]);
            }
        }
        return out;
    }
    function plate(canvas,w) {
        const h=w*2/3;
        canvas.width=w;canvas.height=h;
        const ctx=canvas.getContext('2d',{alpha:false}), base=grain(w,h);
        const depth=new Float32Array(w*h), face=new Int8Array(w*h*2);
        const image=ctx.createImageData(w,h);
        function cut(line) {
            // Project each local pixel onto the closest point of a tapered
            // capsule. Cut depth is the union of the grooves, not paint order.
            const pts=smooth(line.path), length=[0];
            for (let i=1;i<pts.length;i++) length.push(length[i-1]+Math.hypot(1.5*(pts[i][0]-pts[i-1][0]),pts[i][1]-pts[i-1][1]));
            const size=h*line.width/200, total=length[length.length-1]||1;
            function radius(i) {
                const t=length[i]/total, p=pts[i][2];
                return size*(.5+p)*(pts.length<3?1:.25+.75*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.55));
            }
            for(let i=0;i<Math.max(1,pts.length-1);i++) {
                const j=Math.min(i+1,pts.length-1), a=pts[i], b=pts[j];
                const ax=a[0]*w,ay=a[1]*h,bx=b[0]*w,by=b[1]*h,dx=bx-ax,dy=by-ay;
                const aa=radius(i),bb=radius(j), pad=Math.max(aa,bb)*1.19+1, div=dx*dx+dy*dy||1;
                const x0=Math.max(0,Math.floor(Math.min(ax,bx)-pad)), x1=Math.min(w,Math.ceil(Math.max(ax,bx)+pad));
                const y0=Math.max(0,Math.floor(Math.min(ay,by)-pad)), y1=Math.min(h,Math.ceil(Math.max(ay,by)+pad));
                for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
                    const t=clamp(((x-ax)*dx+(y-ay)*dy)/div);
                    const vx=x-ax-t*dx,vy=y-ay-t*dy,u=Math.sqrt(vx*vx+vy*vy);
                    const d=1.18-u/(aa+t*(bb-aa)), k=y*w+x;
                    if (d<=depth[k]) continue;
                    depth[k]=d;face[2*k]=Math.round(126*vx/(u||1));face[2*k+1]=Math.round(126*vy/(u||1));
                }
            }
        }
        function light(degrees) {
            const a=degrees*Math.PI/180, lx=Math.sin(a),ly=-Math.cos(a), data=image.data;
            for (let y=0;y<h;y++) {
                const v=(y/h-.5);
                for(let x=0;x<w;x++) {
                    const k=y*w+x, i=k*4, u=x/w-.5, d=depth[k];
                    const r=u*lx+v*ly, ambient=.98+.41*r-.49*(u*u+v*v);
                    let R=base[i]*ambient,G=base[i+1]*ambient,B=base[i+2]*ambient;
                    if(d>0) {
                        const out=(face[k*2]*lx+face[k*2+1]*ly)/126, slope=-out;   // a groove catches the light on its far wall
                        if(d<.17) {
                            const edge=d<.09?1-7*d:.33+1.4*clamp(out);
                            R*=edge;G*=edge;B*=edge;
                        } else {
                            const horizon=clamp(.51+.62*slope+.27*r+.42*(d-.68));
                            const sheen=clamp(1-9*Math.abs(horizon-.66));
                            const nick=(base[i+2]-37)*.47;
                            const steel=32+164*horizon+88*sheen+nick+18*r;
                            const rim=d<.22?(slope>0?59:-21):d>1.14?-26:0;
                            R=steel+rim+7-13*horizon;G=steel+rim;B=steel+rim+20*horizon-8;
                        }
                    }
                    data[i]=R;data[i+1]=G;data[i+2]=B;data[i+3]=255;
                }
            }
            ctx.putImageData(image,0,0);
        }
        return {cut,light,reset(lines){depth.fill(0);for (const line of lines) cut(line);}};
    }
    function gesture(width,curve) {
        const path=[];
        for(let i=0;i<=180;i++) path.push([...curve(i/180),.5]);
        return {width,path};
    }
    const sample=[
        gesture(7.2,t=>[.16+.69*t,.72-.54*Math.sin(t*2.68)+.11*Math.sin(t*5.2)]),
        gesture(4.8,t=>[.74-.5*t+.13*Math.sin(2*Math.PI*t),.14+.65*t+.22*Math.sin(t*Math.PI)]),
        gesture(1.5,t=>[.14+.74*t,.78-.54*Math.sin(t*2.65)+.11*Math.sin(t*5.2)])
    ];
    function open(direct) {
        const t=words[TallerI18n.lang]||words.en;
        const dialog=document.createElement('dialog');
        const extra={
            es:['Queda en esta pestaña. Descargá antes de cerrarla.','¿Salir sin conservar esta placa?','Salir','Guardar como imagen de 2400 × 1600'],
            en:['Kept in this tab. Save before closing it.','Leave without keeping this plate?','Leave','Save a 2400 × 1600 image'],
            pt:['Nesta aba. Salve antes de fechá-la.','Sair sem manter esta placa?','Sair','Salvar uma imagem de 2400 × 1600']
        }[TallerI18n.lang]||[];
        const archive={
            es:['Archivo','Placa editable','Guardar placa editable','Abrir una placa','Cerrar','La placa no se pudo leer. Tu obra sigue igual.','¿Reemplazar la placa actual?','Reemplazar','Conservá el archivo .taller.json para seguir grabando en otro equipo.'],
            en:['File','Editable plate','Save editable plate','Open a plate','Close','Unreadable plate. Your work is unchanged.','Replace your current plate?','Replace','Keep the .taller.json file to continue engraving on another device.'],
            pt:['Arquivo','Placa editável','Salvar placa editável','Abrir uma placa','Fechar','Não foi possível ler a placa. Sua obra continua igual.','Substituir a placa atual?','Substituir','Guarde o arquivo .taller.json para continuar gravando em outro aparelho.']
        }[TallerI18n.lang];
        const shared=new URLSearchParams(location.search).get('shared')==='1';
        const key='taller:hierro:1:'+location.pathname;
        dialog.id='metal';dialog.setAttribute('aria-labelledby','ironTitle');
        dialog.innerHTML=`
          <header><h1 id="ironTitle" tabindex="-1">Taller <i>/</i> <em>${t[0]}</em></h1>
            <button id="ironFile" aria-haspopup="dialog">${archive[0]}</button><button id="ironExit">${direct?t[1]:t[20]}</button></header>
          <p class="ironGuide">${t[2]}</p>
          <section class="ironArea"><div id="ironMount">
            <canvas id="ironPlate" role="application" aria-label="${t[17]}" aria-describedby="ironKeys" tabindex="0"></canvas>
            <canvas id="ironCursor" aria-hidden="true"></canvas>
          </div></section>
          <div class="ironNote"><output id="ironState"></output><span id="ironKeys">${t[10]}</span></div>
          <div class="ironTools">
            <label>${t[4]} <input id="ironLight" type="range" min="-85" max="85" value="-32"><output id="ironAngle"></output></label>
            <label>${t[5]} <input id="ironWidth" type="range" min="1" max="12" value="5"></label>
          </div>
          <footer>
            <button id="ironUndo">${t[6]}</button><button id="ironRedo">${t[7]}</button>
            <button id="ironClear">${t[8]}</button><button id="ironSave" title="${extra[3]}">${t[9]}</button>
          </footer>
          <dialog id="ironFiles" aria-labelledby="ironFileTitle">
            <h2 id="ironFileTitle">${archive[1]}</h2><p>${archive[8]}</p>
            <button id="ironBackup">${archive[2]}</button>
            <button id="ironOpen">${archive[3]}</button>
            <input id="ironInput" type="file" hidden accept=".json,application/json">
            <p id="ironError" role="status"></p><button id="ironClose">${archive[4]}</button>
          </dialog>
          <dialog id="ironAsk" aria-labelledby="ironQuestion"><p id="ironQuestion"></p>
            <button id="ironStay" autofocus>${t[12]}</button><button id="ironYes"></button></dialog>`;
        document.body.append(dialog);
        const at=id=>dialog.querySelector('#iron'+id);
        const canvas=at('Plate'), cursor=at('Cursor'), mount=at('Mount');
        const undo=at('Undo'),redo=at('Redo'),clear=at('Clear'),save=at('Save');
        const angle=at('Light'), width=at('Width'), note=at('State'), ask=at('Ask');
        const stack=[],future=[];
        let stale=false, example=true, drawing=null, who=null, current=[.5,.5,.5], last=null, kept=false, busy=false;
        try {
            const copy=!shared && JSON.parse(sessionStorage.getItem(key));
            if (copy && Array.isArray(copy.lines) && copy.lines.every(l=>l && l.width>=1 && l.width<=12 &&
                l.path?.length && Array.isArray(l.path) && l.path.every(p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))) {
                for (const l of copy.lines) stack.push(l);
                angle.value=copy.angle;width.value=copy.width;kept=true;example=false;
            }
        } catch (_) { /* Storage is optional. */ }
        dialog.addEventListener('keydown',e=>e.stopPropagation());
        dialog.addEventListener('keyup',e=>e.stopPropagation());
        dialog.showModal();
        dialog.querySelector('#ironTitle').focus({preventScroll:true});
        dialog.addEventListener('pointerdown',()=>dialog.classList.add('hand'),true);
        dialog.addEventListener('keydown',()=>dialog.classList.remove('hand'),true);
        const w=innerWidth<610?810:1230;
        const surface=plate(canvas,w);
        cursor.width=w;cursor.height=w*2/3;
        const ctx=cursor.getContext('2d');
        function resize(){
            const area=mount.parentElement;
            const a=Math.min(area.clientWidth,area.clientHeight*1.5);
            mount.style.width=Math.floor(a)+'px';mount.style.height=Math.floor(a/1.5)+'px';
        }
        resize();
        const watch=new ResizeObserver(resize);
        watch.observe(mount.parentElement);
        function keep(){
            if(shared) return;
            try {
                if (stack.length) sessionStorage.setItem(key,JSON.stringify({lines:stack,angle:angle.value,width:width.value}));
                else sessionStorage.removeItem(key);
                kept=true;stale=false;
            }catch(_){
                // Storage.setItem is atomic. Dropping the old value here would
                // erase the only completed copy when the new one cannot fit.
                kept=false;stale=true;
            }
        }
        function buttons(){
            undo.disabled=!!drawing || !stack.length;redo.disabled=!!drawing || !future.length;
            save.disabled=busy||!!drawing||!stack.length;clear.disabled=!!drawing || !stack.length;
            const failed={es:'No se actualizó la copia. Descargá el PNG.',en:'Copy not updated. Save the PNG.',pt:'Cópia não atualizada. Salve o PNG.'};
            note.textContent=stale&&!drawing?failed[TallerI18n.lang]:drawing?t[18]:example?t[3]:(stack.length?'× '+stack.length+' · ':'')+(kept?extra[0]:t[15]);
        }
        function relight(){
            at('Angle').textContent=angle.value+'°';
            angle.style.setProperty('--p',(Number(angle.value)+85)/1.7+'%');width.style.setProperty('--p',(width.value-1)/.11+'%');
            surface.light(Number(angle.value));
        }
        function show(){surface.reset(example?sample:stack);relight();buttons();}
        function refresh(){example=false;keep();show();}
        let pending=false;
        angle.oninput=()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;relight();});}};
        width.oninput=()=>width.style.setProperty('--p',(width.value-1)/.11+'%');
        width.onchange=angle.onchange=()=>{if(!example){keep();buttons();}};
        function point(e){
            const r=canvas.getBoundingClientRect();
            return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height),e.pointerType==='pen'&&e.pressure?e.pressure:.5];
        }
        function marker(showTip){
            ctx.clearRect(0,0,cursor.width,cursor.height);
            if(!showTip) return;
            const x=current[0]*w,y=current[1]*cursor.height;
            ctx.beginPath();ctx.arc(x,y,Number(width.value)*cursor.height/200,0,Math.PI*2);
            ctx.strokeStyle='#110e0a';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='ivory';ctx.lineWidth=2;ctx.stroke();
        }
        function drag(p){
            const x=p[0]*w,y=p[1]*cursor.height;
            const gap=last?Math.hypot(x-last[0],y-last[1]):99;
            if(gap<1.8)return;
            ctx.lineWidth=cursor.height*drawing.width/100*(.5+p[2]);
            ctx.lineCap='round';ctx.strokeStyle='#d4d6d4';ctx.beginPath();ctx.moveTo(...(last||[x-.1,y]));ctx.lineTo(x,y);ctx.stroke();
            last=[x,y];current=p;drawing.path.push(p);
        }
        function begin(id,p){
            if(drawing||busy) return;
            marker(false);
            drawing={path:[],width:Number(width.value)};last=null;who=id;
            if(example){surface.reset([]);relight();}
            buttons();drag(p);
        }
        function end(cancel){
            if(!drawing)return;
            const line=drawing,id=who;
            drawing=who=null;
            if(typeof id==='number' && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
            marker(id==='key');
            if(cancel){show();return;}
            example=false;stack.push(line);future.length=0;
            surface.cut(line);relight();keep();buttons();
        }
        canvas.onpointerdown=e=>{
            if (drawing || busy || e.button!==0) return;
            e.preventDefault();canvas.focus({preventScroll:true});
            canvas.setPointerCapture(e.pointerId);begin(e.pointerId,point(e));
        };
        canvas.onpointermove=e=>{
            if(e.pointerId===who) drag(point(e));
            else if(!drawing && e.pointerType!=='touch'){current=point(e);marker(true);}
        };
        canvas.onpointerleave=()=>{if(!drawing)marker(false);};
        canvas.onpointerup=e=>{if(e.pointerId===who){drag(point(e));end(false);}};
        canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===who)end(false);};
        canvas.onfocus=()=>marker(true);
        canvas.onblur=()=>{if(who==='key')end(false);marker(false);};
        canvas.onkeydown=e=>{
            if (e.key==='Escape' && drawing) {e.preventDefault();end(true);return;}
            if(who!==null&&who!=='key')return;
            if(e.key===' '||e.key==='Enter'){
                e.preventDefault();if(!e.repeat){if(drawing)end(false);else begin('key',current);}return;
            }
            const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
            if(!dir)return;
            e.preventDefault();
            const step=e.shiftKey ? .006 : .036;
            current=[clamp(current[0]+dir[0]*step/1.5),clamp(current[1]+dir[1]*step),.5];
            if(drawing)drag(current);else marker(true);
        };
        undo.onclick=()=>{future.push(stack.pop());refresh();};
        redo.onclick=()=>{stack.push(future.pop());refresh();};
        function confirmAction(question,label,action){
            at('Question').textContent=question;at('Yes').textContent=label;
            at('Yes').onclick=()=>{ask.close();action();};at('Stay').onclick=()=>ask.close();
            ask.showModal();at('Stay').focus();
        }
        clear.onclick=()=>confirmAction(t[11],t[13],()=>{stack.length=future.length=0;refresh();canvas.focus();});
        function leave(){
            if(drawing){end(true);return;}
            const close=()=>{
                watch.disconnect();dialog.close();dialog.remove();
                if(direct){const u=new URL(location.href);u.searchParams.delete('metal');location.replace(u.href);}
            };
            if(stack.length&&!kept)confirmAction(extra[1],extra[2],close);else close();
        }
        at('Exit').onclick=leave;
        const files=at('Files'),input=at('Input'),warning=at('Error');
        at('File').onclick=()=>{
            if(drawing||busy)return;
            warning.textContent='';at('Backup').disabled=!stack.length;
            files.showModal();
        };
        at('Close').onclick=()=>files.close();
        at('Backup').onclick=()=>{
            const copy={format:'taller-iron',version:1,angle:+angle.value,width:+width.value,lines:stack};
            const a=document.createElement('a');
            if(!validFile(copy)||JSON.stringify(copy).length>10000000){
                warning.textContent={es:'Placa demasiado grande para editar. Guardá el PNG.',en:'Plate too large to edit. Save the PNG.',pt:'Placa muito grande para editar. Salve o PNG.'}[TallerI18n.lang];
                return;
            }
            a.download='Taller-'+t[0]+'.taller.json';
            a.href=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}));
            files.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
        };
        at('Open').onclick=()=>{input.value='';input.click();};
        function validFile(item) {
            if(item?.version!==1||item.format!=='taller-iron'||!Array.isArray(item.lines)||!item.lines.length||
                !Number.isInteger(item.angle)||Math.abs(item.angle)>85||!Number.isInteger(item.width)||item.width<1||item.width>12)return false;
            let n=0, travel=0;
            for(const l of item.lines){
                if(!Number.isInteger(l?.width)||l.width<1||l.width>12||!Array.isArray(l.path)||!l.path.length)return false;
                let prev;
                for(const pt of l.path){
                    if(++n>160000||!Array.isArray(pt)||pt.length!==3||pt.some(v=>!Number.isFinite(v)||v<0||v>1))return false;
                    if(prev)travel+=Math.hypot(pt[0]-prev[0],pt[1]-prev[1]);
                    if(travel>850)return false;
                    prev=pt;
                }
            }
            return true;
        }
        input.onchange=async()=>{
            const file=input.files?.[0];if(!file)return;
            try{
                if(file.size>10000000)throw Error('size');
                const data=JSON.parse(await file.text());
                if(!validFile(data))throw Error('format');
                if(!files.open)return;
                const load=()=>{
                    stack.length=future.length=0;
                    for(const line of data.lines)stack.push({width:line.width,path:line.path});
                    angle.value=data.angle;width.value=data.width;refresh();canvas.focus();
                };
                files.close();
                if(stack.length||future.length)confirmAction(archive[6],archive[7],load);
                else load();
            }catch(_){warning.textContent=archive[5];}
        };
        dialog.oncancel=e=>{if(e.target===dialog){e.preventDefault();leave();}};
        save.onclick=async()=>{
            busy=true;buttons();
            try {
                const image=document.createElement('canvas'),print=plate(image,2400);
                print.reset(stack);print.light(Number(angle.value));
                const blob=await new Promise(ok=>image.toBlob(ok,'image/png'));
                if (!blob?.size) throw Error('PNG');
                const a=document.createElement('a');a.href=URL.createObjectURL(blob);
                a.download='Taller-'+t[0]+'-'+angle.value+'deg.png';dialog.append(a);a.click();a.remove();
                setTimeout(()=>URL.revokeObjectURL(a.href),60000);
                busy=false;buttons();
            }catch(_){busy=false;buttons();note.textContent=t[14];}
        };
        show();
    }
    return {open};
}());
