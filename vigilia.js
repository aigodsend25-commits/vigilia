'use strict';
(() => {
 const $ = q=>document.querySelector(q);
 const portal=$('#portal'), intro=$('.entrada'), oferta=$('.oferta');
 const animar=$('#pausar'), som=$('#som'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const duracao=[8100,0,6600], cenas=[intro,oferta,$('.sinais')];
 let pausado=reduced.matches, tempo=0, fase=0, ultimo=performance.now(), acumulado=0;
 let x=0,y=0, px=0,py=0, pausaLeitura=false,auto=true,progresso=0;
 let ctx,bus,anuncio;
 function trocar(proxima,manual=true) {
   if(manual)auto=proxima!==1;
   if(proxima===fase){acumulado=0;return;}
   const antes=cenas[fase], depois=cenas[proxima], moverFoco=antes.contains(document.activeElement);
   portal.dataset.fase=fase=proxima;
   pausaLeitura=false;
   antes.inert=true;depois.inert=false;
   if(moverFoco)(proxima===1?$('#voltar'):proxima===2?$('#ir'):$('#seguir')).focus({preventScroll:true});
   $('.avancar span').textContent=proxima===2?'O guia':'Próxima cena';
   document.querySelectorAll('[data-ir]').forEach(btn=>{
     if(btn.dataset.ir===String(fase))btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
   });
   acumulado=0;progresso=fase?1:0;portal.style.setProperty('--progresso',progresso);portal.style.setProperty('--progresso2',fase===1?1:0);
   if(ctx&&ctx.state==='running'&&som.getAttribute('aria-pressed')==='true')bus.gain.setTargetAtTime(fase===1?.56:fase===2?1:.91,ctx.currentTime,1.3);
 }
 function botaoPausa(){
   const t=pausado?'Retomar animação':'Pausar animação';
   animar.title=t;animar.setAttribute('aria-label',t);
   animar.querySelector('use').setAttribute('href',pausado?'#play':'#pause');
 }
 function tick(agora){
   requestAnimationFrame(tick);
   if(document.hidden){ultimo=agora;return}
   if(agora-ultimo<28)return;
   const dt=Math.min(500,agora-ultimo);ultimo=agora;
   if(!pausado){
     tempo+=dt;
     px+=(x-px)*.075;py+=(y-py)*.075;
     if(fase!==1 && auto && !pausaLeitura){
       acumulado+=dt;progresso=Math.min(1,acumulado/duracao[fase]);
       portal.style.setProperty(fase===2?'--progresso2':'--progresso',progresso.toFixed(4));
       if(progresso===1)trocar(fase===0?2:1,false);
     }
   }
   const t=tempo*.001;
   const delta=(fase===1?1:-1)*dt/1050;
   const anterior=mezcla;
   mezcla=reduced.matches||pausado?(fase===1?1:0):Math.max(0,Math.min(1,mezcla+delta));
   const z=mezcla*mezcla*(3-2*mezcla);
   if(pausado&&anterior===mezcla&&!refrescar)return;
   refrescar=false;
   portal.style.setProperty('--zoom',(1.013+.024*(1-Math.cos(t*.19))+z*.114).toFixed(5));
   portal.style.setProperty('--pulso',(.48+Math.sin(t*.87)*.22+Math.sin(t*.49)*.24).toFixed(4));
   if(window.vigiliaCena)window.vigiliaCena(t,z,px,py);
 }
 let mezcla=0, refrescar=true;
 addEventListener('redibujar',()=>{refrescar=true});
 addEventListener('resize',()=>{refrescar=true});
 addEventListener('pointermove',e=>{x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5},{passive:true});
 intro.addEventListener('focusin',()=>pausaLeitura=true);
 intro.addEventListener('focusout',()=>pausaLeitura=false);
 $('#seguir').onclick=$('#ir').onclick=()=>trocar(1);
 $('#pular').onclick=()=>trocar(fase===0?2:1);
 $('.sinais').addEventListener('focusin',()=>pausaLeitura=true);
 $('.sinais').addEventListener('focusout',()=>pausaLeitura=false);
 $('#marca').onclick=$('#voltar').onclick=()=>trocar(0);
 document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>trocar(Number(b.dataset.ir)));
 animar.onclick=()=>{pausado=!pausado;botaoPausa()};
 reduced.addEventListener('change',()=>{pausado=reduced.matches;botaoPausa();refrescar=true});
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowRight')trocar(fase===0?2:1);
   if(e.key==='ArrowLeft')trocar(fase===1?2:0);if(e.key==='Escape')trocar(0);
 });
 let inicio;
 portal.addEventListener('touchstart',e=>{inicio=e.touches[0]},{passive:true});
 portal.addEventListener('touchend',e=>{
    if(!inicio)return;
    const fim=e.changedTouches[0], dx=fim.clientX-inicio.clientX,dy=fim.clientY-inicio.clientY;inicio=null;
    if(Math.abs(dx)>54&&Math.abs(dx)>1.8*Math.abs(dy))trocar(dx<0?(fase===0?2:1):(fase===1?2:0));
 },{passive:true});
 botaoPausa();requestAnimationFrame(tick);
 function avisar(s){
   const n=$('.notificacao');n.textContent=s;n.hidden=false;clearTimeout(anuncio);anuncio=setTimeout(()=>n.hidden=true,3600);
 }
 // Trilha ambiente criada no navegador. O áudio só começa com um toque.
 async function audio(){
   if(!ctx){
     ctx=new AudioContext();
     const compressor=ctx.createDynamicsCompressor();compressor.connect(ctx.destination);
     const filtro=ctx.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=1080;filtro.connect(compressor);
     bus=ctx.createGain();bus.gain.value=0;bus.connect(filtro);
     const eco=ctx.createDelay(2),ret=ctx.createGain();eco.delayTime.value=.829;ret.gain.value=.32;eco.connect(ret);ret.connect(eco);ret.connect(filtro);bus.connect(eco);
     [73.416,110,146.832,220,261.626,293.665,329.628,440].forEach((hz,j)=>{
       const lfo=ctx.createOscillator(),a=ctx.createGain(),nivel=ctx.createGain();
       const amp=[.044,.044,.028,.017,.009,.013,.009,.006][j];
       lfo.frequency.value=.021+.0089*j;a.gain.value=amp*.85;lfo.connect(a);a.connect(nivel.gain);lfo.start();
       nivel.gain.value=amp;nivel.connect(bus);
       for(const cents of [-2.5,2.5]){
         const o=ctx.createOscillator();o.frequency.value=hz;o.detune.value=cents;
         o.type=j<3?'triangle':'sine';o.connect(nivel);o.start();
       }
     });
   }
   const ativo=som.getAttribute('aria-pressed')!=='true';
   if(ativo)await ctx.resume();
   bus.gain.setTargetAtTime(ativo?(fase?.56:.91):0,ctx.currentTime,ativo?.75:.09);
   som.setAttribute('aria-pressed',String(ativo));const label=ativo?'Desativar som':'Ativar som';
   som.setAttribute('aria-label',label);$('.nome-som').textContent=label;
   if(!ativo)setTimeout(()=>{if(som.getAttribute('aria-pressed')==='false')ctx.suspend()},560);
 }
 som.onclick=()=>audio().catch(()=>avisar('O som não está disponível neste navegador.'));
 $('#partilhar').onclick=async()=>{
   const texto='Você vai morrer? E Jesus conhece você? Conheça o Guia do Futuro, da Vigília.';
   const dados={title:document.title,text:texto};
   if(/^https?:$/.test(location.protocol)&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      const u=new URL(location.href);u.search='';u.hash='';dados.url=u.href;
   }
   try{
     if(navigator.share)await navigator.share(dados);
     else{await navigator.clipboard.writeText(dados.url||texto);avisar(dados.url?'Link copiado.':'Convite copiado.')}
   }catch(e){if(e.name!=='AbortError')avisar('Não foi possível compartilhar agora.')}
 };
})();
