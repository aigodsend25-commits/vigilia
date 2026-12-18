'use strict';
(() => {
 const $ = q => document.querySelector(q);
 const portal=$('#portal'),animar=$('#pausar'),som=$('#som');
 const reduzido=matchMedia('(prefers-reduced-motion: reduce)');
 const cenas=[$('.entrada'),$('.oferta'),$('.sinais')], duracao=[8500,0,7200];
 const estilo=(nome,valor)=>portal.style.setProperty('--'+nome,valor);
 const limitar=(valor,min,max)=>Math.max(min,Math.min(max,valor));
 const suave=x=>x*x*(3-2*x);
 let pausa=reduzido.matches,t=0,fase=0,ultima=0,tempo=0,oferta=0,anjo=0,relogio;
 let x=0,y=0,px=0,py=0,ultimoToque=-10,energia=0,clima=0;
 let somAtivo=false,somCtx=null,ganho,eco,pan,timerSom;

 // A divisão dos anéis é geométrica. A animação é acionada pelo mesmo relógio das cenas.
 const orbe=$('.orbe');
 const parte=(nome,props,alvo=orbe)=>{
   const elem=document.createElementNS('http://www.w3.org/2000/svg',nome);
   for(const [k,v] of Object.entries(props))elem.setAttribute(k,v);
   alvo.append(elem);return elem;
 };
 const reverso=parte('g',{class:'avesso'});
 const fixo=parte('g',{class:'fixo'});
 for(const [r,op,sw] of [[246,.63,.8],[252,.72,.52],[273,.41,.54],[287,.62,.48]])
   parte('circle',{r,opacity:op,'stroke-width':sw});
 for(const [n,r,grupo] of [[84,260,reverso],[168,284,orbe]]){
   const pontos=[];
   for(let k=0;k<n;k++){
     const a=2*Math.PI*k/n,dr=k%7===0?10:k%3===0?5:2.5;
     const p=v=>(v*Math.sin(a)).toFixed(2)+' '+(v*Math.cos(a)).toFixed(2);
     pontos.push('M'+p(r)+' L'+p(r-dr));
   }
   parte('path',{d:pontos.join(' '),opacity:.68,'stroke-width':.82},grupo);
 }
 for(let i=0;i<12;i++){
   const g=parte('g',{transform:'rotate('+(i*30)+') translate(0,-267)'},reverso);
   parte('path',{d:'M0 -6 L2 0 L0 6 L-2 0 Z',fill:'#fff1bd','fill-opacity':.72},g);
 }
 for(const deg of [0,90,180,270]){
   const g=parte('g',{transform:'rotate('+deg+') translate(0,-285)'},fixo);
   parte('path',{d:'M0 -21 Q1 -1 16 0 Q1 1 0 21 Q-1 1 -16 0 Q-1 -1 0 -21Z',fill:'#ffde9f',opacity:.95},g);
 }
 function atualizarBotoes(){
   const s=pausa?'Retomar animação':'Pausar animação';
   animar.title=s;animar.setAttribute('aria-label',s);
   animar.querySelector('use').setAttribute('href',pausa?'#play':'#pause');
   portal.classList.toggle('pausa',pausa);
 }
 function trocar(n,manual=true){
   if(manual&&fase===n){tempo=0;desenhar();return}
   const antes=cenas[fase],foco=antes.contains(document.activeElement);
   fase=n;tempo=0;portal.dataset.fase=n;
   antes.inert=true;cenas[fase].inert=false;
   if(foco)(fase===1?$('.oferta .comprar'):fase===2?$('#ir'):$('#seguir')).focus({preventScroll:true});
   $('.avancar span').textContent=fase===2?'O guia':'Próxima cena';
   document.querySelectorAll('[data-ir]').forEach(el=>{
     if(el.dataset.ir===String(fase))el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
   });
   if(somAtivo)acorde(n);
   if(manual)desenhar();
 }
 function tick(agora){
   if(document.hidden){ultima=0;return}
   const passo=ultima?Math.min(300,agora-ultima):0;
   if(ultima&&passo<29&&!pausa){relogio=requestAnimationFrame(tick);return}
   ultima=agora;
   const dt=pausa?0:passo/1000;
   if(!pausa){
     t+=dt;
     const f=1-Math.exp(-6.4*dt);
     px+=(x-px)*f;py+=(y-py)*f;
     energia*=Math.exp(-dt*2);
     if(fase!==1&&!cenas[fase].contains(document.activeElement)){
       tempo+=passo;
       if(tempo>=duracao[fase])trocar(fase===0?2:1,false);
     }
   }
   const ff=reduzido.matches||pausa;
   if(ff){oferta=+(fase===1);anjo=+(fase===2)}
   else{
     oferta=limitar(oferta+(fase===1?1:-1.4)*dt*.87,0,1);
     anjo=limitar(anjo+(fase===2?1:-1)*dt,0,1);
   }
   const z=suave(oferta),a=suave(anjo);
   const prog=fase===1?1:limitar(tempo/duracao[fase],0,1);
   estilo('progresso',fase===0?prog.toFixed(4):1);
   estilo('progresso2',fase===0?0:prog.toFixed(4));
   estilo('zoom',(1.057+.026*(1-Math.cos(t*.31))+.075*z).toFixed(4));
   estilo('camx',(-px*18).toFixed(2)+'px');estilo('camy',(-py*14).toFixed(2)+'px');
   estilo('tx',(px*34).toFixed(2)+'px');estilo('ty',(py*29).toFixed(2)+'px');
   estilo('pulso',(.48+.27*Math.sin(t*.9)+.16*Math.sin(t*.42)+.27*energia).toFixed(3));
   estilo('rotacao',(t*2.3+px*9).toFixed(2)+'deg');
   estilo('balanco',(px*2).toFixed(2)+'deg');
   estilo('angulo',((a?18:6)+2.9*Math.cos(t*.57)+px*13.5).toFixed(2)+'deg');
   estilo('nevoa',(4*Math.sin(t*.21)+px*2.3).toFixed(3)+'%');
   if(somAtivo&&pan)pan.pan.setTargetAtTime(px*.72,somCtx.currentTime,.18);
   if(window.vigiliaCena)window.vigiliaCena(t,z,px,py,a,energia,t-ultimoToque);
   if(!pausa)relogio=requestAnimationFrame(tick);
 }
 function desenhar(){cancelAnimationFrame(relogio);ultima=0;relogio=requestAnimationFrame(tick)}
 function mover(e){
   if(pausa||reduzido.matches||!innerWidth||!innerHeight)return;
   const nx=limitar(e.clientX/innerWidth-.5,-.5,.5),ny=limitar(e.clientY/innerHeight-.5,-.5,.5);
   energia=limitar(energia+Math.hypot(nx-x,ny-y)*1.7,0,1);
   x=nx;y=ny;
 }
 addEventListener('pointermove',mover,{passive:true});
 addEventListener('pointerdown',e=>{mover(e);if(!pausa){ultimoToque=t;energia=1}},{passive:true});
 document.addEventListener('pointerleave',()=>{x=0;y=0});
 addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){x=0;y=0}});
 addEventListener('redibujar',desenhar);addEventListener('resize',desenhar);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
     cancelAnimationFrame(relogio);
     if(somCtx)somCtx.suspend().catch(()=>{});
   }else{
     if(somCtx&&somAtivo)somCtx.resume().catch(()=>{});
     desenhar();
   }
 });
 $('#seguir').onclick=$('#ir').onclick=()=>trocar(1);
 $('#pular').onclick=()=>trocar(fase===0?2:1);
 $('#marca').onclick=$('#voltar').onclick=()=>trocar(0);
 document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>trocar(Number(b.dataset.ir)));
 animar.onclick=()=>{pausa=!pausa;atualizarBotoes();desenhar()};
 reduzido.addEventListener('change',()=>{
   pausa=reduzido.matches;
   if(pausa){x=y=px=py=energia=0}
   atualizarBotoes();desenhar();
 });
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowRight')trocar(fase===0?2:1);
   if(e.key==='ArrowLeft')trocar(fase===1?2:0);
   if(e.key==='Escape')trocar(0);
 });
 let inicio;
 portal.addEventListener('touchstart',e=>{inicio=e.touches.length===1?e.touches[0]:null},{passive:true});
 portal.addEventListener('touchend',e=>{
   if(!inicio)return;
   const fim=e.changedTouches[0],dx=fim.clientX-inicio.clientX,dy=fim.clientY-inicio.clientY;inicio=null;
   if(Math.abs(dx)>54&&Math.abs(dx)>1.8*Math.abs(dy))trocar(dx<0?(fase===0?2:1):(fase===1?2:0));
 },{passive:true});
 atualizarBotoes();desenhar();

 let anuncio;
 function avisar(s){
   const n=$('.notificacao');n.textContent=s;n.hidden=false;
   clearTimeout(anuncio);anuncio=setTimeout(()=>n.hidden=true,3000);
 }
 // Trilha original de cordas graves com modulação lenta e tema de quatro notas.
 // Só criamos o contexto quando o leitor toca no controle.
 function criarSom(){
   const ctx=somCtx=new AudioContext();
   ganho=ctx.createGain();ganho.gain.value=0;
   const limite=ctx.createDynamicsCompressor();limite.threshold.value=-14;limite.ratio.value=5;
   ganho.connect(limite);limite.connect(ctx.destination);
   pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
   const principal=ctx.createBiquadFilter();principal.type='lowpass';principal.frequency.value=1420;
   if(pan){principal.connect(pan);pan.connect(ganho)}else principal.connect(ganho);
   eco=ctx.createGain();eco.gain.value=.75;eco.connect(principal);
   const atraso=ctx.createDelay(1), retorno=ctx.createGain();
   atraso.delayTime.value=.67;retorno.gain.value=.26;eco.connect(atraso);atraso.connect(retorno);retorno.connect(atraso);retorno.connect(principal);
   for(const [i,hz] of [73.416,110,146.832,220,293.665,329.628].entries()){
     const modulador=ctx.createOscillator(),oscilacao=ctx.createGain(),base=ctx.createGain();
     const nivel=[.033,.036,.025,.014,.008,.004][i];
     modulador.frequency.value=.034+.0071*i;oscilacao.gain.value=nivel*.8;
     modulador.connect(oscilacao);oscilacao.connect(base.gain);modulador.start();
     base.gain.value=nivel;base.connect(principal);
     for(const cents of [-2.7,2.7]){
       const voz=ctx.createOscillator();voz.frequency.value=hz;voz.detune.value=cents;
       voz.type=i<3?'triangle':'sine';voz.connect(base);voz.start();
     }
   }
 }
 function acorde(cena){
   if(!somCtx||somCtx.state!=='running')return;
   const agora=somCtx.currentTime;
   if(agora-clima<1.1&&clima>0)return;
   clima=agora;
   const notas=[[293.665,440,329.628,220],[146.832,220,293.665,369.99],[110,146.832,174.61,220]][cena];
   notas.forEach((hz,i)=>{
     const fonte=somCtx.createOscillator(),env=somCtx.createGain(),inicio=agora+.075+i*(cena===2?.14:.73);
     fonte.type=cena===2?'triangle':'sine';
     fonte.frequency.setValueAtTime(hz*.993,inicio);fonte.frequency.exponentialRampToValueAtTime(hz,inicio+.29);
     env.gain.setValueAtTime(.00001,inicio);env.gain.exponentialRampToValueAtTime(cena===2?.043:.038,inicio+.28);
     env.gain.exponentialRampToValueAtTime(.00001,inicio+5.2);
     fonte.connect(env);env.connect(eco);fonte.start(inicio);fonte.stop(inicio+5.3);
     fonte.onended=()=>{fonte.disconnect();env.disconnect()};
   });
 }
 async function alternarSom(){
   if(!somCtx)criarSom();
   clearTimeout(timerSom);
   const ativo=!somAtivo;
   if(ativo)await somCtx.resume();
   somAtivo=ativo;
   ganho.gain.setTargetAtTime(ativo?.83:0,somCtx.currentTime,ativo?.46:.08);
   if(ativo)acorde(fase);
   else timerSom=setTimeout(()=>{if(!somAtivo)somCtx.suspend().catch(()=>{})},480);
   som.setAttribute('aria-pressed',String(ativo));const label=ativo?'Desativar som':'Ativar som';
   som.setAttribute('aria-label',label);$('.nome-som').textContent=label;
   portal.dataset.audio=ativo?'on':'off';
 }
 som.onclick=()=>alternarSom().catch(()=>avisar('O áudio não está disponível neste navegador.'));
 $('#partilhar').onclick=async()=>{
   const dados={title:document.title,text:'O que Jesus disse sobre o fim dos tempos? Conheça o Guia do Futuro, da Vigília.'};
   if(/^https?:$/.test(location.protocol)&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
     const u=new URL(location.href);u.search='';u.hash='';dados.url=u.href;
   }
   try{
     if(navigator.share)await navigator.share(dados);
     else{await navigator.clipboard.writeText(dados.url||dados.text);avisar(dados.url?'Link copiado.':'Convite copiado.')}
   }catch(e){if(e.name!=='AbortError')avisar('Não foi possível compartilhar agora.')}
 };
})();
