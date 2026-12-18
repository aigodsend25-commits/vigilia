'use strict';
(() => {
 const $ = q => document.querySelector(q);
 const portal=$('#portal'),animar=$('#pausar'),som=$('#som');
 const ler=$('#ler'),previa=$('#previa'),capa=$('[data-capa]');
 // Se o pacote 3D falhar, o JPEG da capa permanece disponível.
 function conferirCapa(){
   if(!capa.hasAttribute('src')||capa.complete&&!capa.naturalWidth)capa.src=capa.dataset.capa;
 }
 document.addEventListener('DOMContentLoaded',conferirCapa,{once:true});
 const reduzido=matchMedia('(prefers-reduced-motion: reduce)');
 const cenas=[$('.entrada'),$('.oferta'),$('.sinais')], duracao=[8500,0,7200];
 const estilos=Object.create(null);
 function estilo(nome,valor){
   if(estilos[nome]===valor)return;
   estilos[nome]=valor;
   portal.style.setProperty('--'+nome,valor);
 }
 const limitar=(valor,min,max)=>Math.max(min,Math.min(max,valor));
 const suave=x=>x*x*(3-2*x);
 let pausa=reduzido.matches,t=0,fase=0,ultima=0,tempo=0,oferta=0,anjo=0,relogio;
 let x=0,y=0,px=0,py=0,ultimoToque=-10,energia=0;
 let revelar=0,pausaDoSom=false,autoPendente=true;
 let somAtivo=false,somCtx=null,ganho,pan,timerSom;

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
   if(fase!==n||manual)revelar=0;
   if(manual&&fase===n){tempo=0;if(somAtivo)acorde(n);desenhar();return}
   const antes=cenas[fase],foco=antes.contains(document.activeElement)||document.activeElement===ler||
     (n===1&&document.activeElement===$('#pular'))||
     (n!==1&&document.activeElement===$('#voltar'));
   fase=n;tempo=0;portal.dataset.fase=n;
   antes.inert=true;cenas[fase].inert=false;
   ler.hidden=n!==1||!previa.showModal;
   if(foco)(fase===1?$('#produto'):fase===2?$('#ir'):$('#seguir')).focus({preventScroll:true});
   $('#anunciar').textContent=['Cena 1 de 3. Você vai morrer?','Cena 3 de 3. Guia do Futuro.','Cena 2 de 3. Por que soam as trombetas?'][n];
   $('.avancar span').textContent=fase===2?'O guia':'Próxima cena';
   document.querySelectorAll('[data-ir]').forEach(el=>{
     if(el.dataset.ir===String(fase))el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
   });
   if(somAtivo)acorde(n);
   if(manual)desenhar();
 }
 function tick(agora){
   if(document.hidden||previa.open){ultima=0;return}
   const passo=ultima?Math.min(300,agora-ultima):0;
   if(ultima&&passo<29&&!pausa){relogio=requestAnimationFrame(tick);return}
   ultima=agora;
   const dt=pausa?0:passo/1000;
   if(!pausa){
     t+=dt;
     if(fase===1)revelar+=dt;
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
   const toma=ff?0:suave(limitar(tempo/8500,0,1));
   const avanco=ff?0:.047*Math.exp(-Math.pow((tempo-3560)/910,2));
   estilo('zoom',(1.041+.114*toma+avanco+.103*z).toFixed(4));
   estilo('camx',(-px*18).toFixed(2)+'px');estilo('camy',(-py*14).toFixed(2)+'px');
   estilo('tx',(px*34).toFixed(2)+'px');estilo('ty',(py*29).toFixed(2)+'px');
   estilo('pulso',(.48+.27*Math.sin(t*.9)+.16*Math.sin(t*.42)+.27*energia).toFixed(3));
   estilo('rotacao',(t*2.3+px*9).toFixed(2)+'deg');
   estilo('balanco',(px*2).toFixed(2)+'deg');
   estilo('angulo',((a?18:6)+2.9*Math.cos(t*.57)+px*13.5).toFixed(2)+'deg');
   estilo('nevoa',(4*Math.sin(t*.21)+px*2.3).toFixed(3)+'%');
   if(somAtivo&&analisador&&somCtx.state==='running'){
     if(pan.pan)pan.pan.setTargetAtTime(px*.28,somCtx.currentTime,.27);
     analisador.getByteFrequencyData(frequencias);
     const grave=(frequencias[1]+frequencias[2]+frequencias[3]+frequencias[4])/900;
     forte+=((ff?0:grave)-forte)*.18;
   }else{forte*=.88}
   estilo('som',forte.toFixed(3));
   if(window.vigiliaClima)window.vigiliaClima(t,fase,tempo,px,py,ff);

   if(window.vigiliaCena)window.vigiliaCena(t,z,px,py,a,Math.min(1,energia+forte*.4),t-ultimoToque,ff?10:revelar,ff?0:forte);
   if(!pausa)relogio=requestAnimationFrame(tick);
 }
 function desenhar(){cancelAnimationFrame(relogio);ultima=0;relogio=requestAnimationFrame(tick)}
 function mover(e){
   if(previa.open||pausa||reduzido.matches||!innerWidth||!innerHeight)return;
   const nx=limitar(e.clientX/innerWidth-.5,-.5,.5),ny=limitar(e.clientY/innerHeight-.5,-.5,.5);
   energia=limitar(energia+Math.hypot(nx-x,ny-y)*1.7,0,1);
   x=nx;y=ny;
 }
 addEventListener('pointermove',mover,{passive:true});
 addEventListener('pointerdown',e=>{mover(e);if(!pausa&&!previa.open){ultimoToque=t;energia=1}},{passive:true});
 document.addEventListener('pointerleave',()=>{x=0;y=0});
 addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){x=0;y=0}});
 addEventListener('redibujar',desenhar);addEventListener('resize',desenhar);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden||previa.open){
     cancelAnimationFrame(relogio);
     if(somCtx)somCtx.suspend().catch(()=>{});
   }else{
     if(somCtx&&somAtivo&&!pausaDoSom)somCtx.resume().catch(()=>{});
     if(autoPendente)automatico();
     desenhar();
   }
 });
 $('#atalho').onclick=()=>{trocar(1);$('#produto').focus({preventScroll:true})};
 // A pausa da leitura é temporária e não muda a escolha de som ou movimento.
 ler.onclick=()=>{
   previa.showModal();
   previa.scrollTop=0;
   inicio=null;
   cancelAnimationFrame(relogio);
   if(somAtivo)somCtx.suspend().catch(()=>{});
 };
 $('#fechar').onclick=()=>previa.close();
 previa.addEventListener('click',e=>{if(e.target===previa)previa.close()});
 previa.addEventListener('close',()=>{
   if(previa.open)return;
   ler.focus({preventScroll:true});
   if(document.hidden)return;
   if(somAtivo&&!pausaDoSom)somCtx.resume().catch(()=>pararSom());
   desenhar();
 });
 $('#seguir').onclick=$('#ir').onclick=()=>trocar(1);
 $('#pular').onclick=()=>trocar(fase===0?2:1);
 $('#marca').onclick=$('#voltar').onclick=()=>trocar(0);
 document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>trocar(Number(b.dataset.ir)));
 animar.onclick=()=>{
   pausa=!pausa;
   pausaDoSom=pausa&&somAtivo;
   if(somCtx&&somAtivo){
     if(pausaDoSom)somCtx.suspend().catch(()=>{});
     else somCtx.resume().catch(()=>pararSom());
   }
   atualizarBotoes();desenhar();
 };
 reduzido.addEventListener('change',()=>{
   pausa=reduzido.matches;
   if(pausa){x=y=px=py=energia=0}
   atualizarBotoes();desenhar();
 });
 document.addEventListener('keydown',e=>{
   if(previa.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowRight')trocar(fase===0?2:1);
   if(e.key==='ArrowLeft')trocar(fase===1?2:0);
   if(e.key==='Escape')trocar(0);
 });
 let inicio;
 portal.addEventListener('touchstart',e=>{inicio=e.touches.length===1?e.touches[0]:null},{passive:true});
 portal.addEventListener('touchend',e=>{
   if(!inicio||previa.open)return;
   const fim=e.changedTouches[0],dx=fim.clientX-inicio.clientX,dy=fim.clientY-inicio.clientY;inicio=null;
   if(Math.abs(dx)>54&&Math.abs(dx)>1.8*Math.abs(dy))trocar(dx<0?(fase===0?2:1):(fase===1?2:0));
 },{passive:true});
 atualizarBotoes();desenhar();

 let anuncio;
 function avisar(s){
   const n=$('.notificacao');n.textContent=s;n.hidden=false;
   clearTimeout(anuncio);anuncio=setTimeout(()=>n.hidden=true,3000);
 }
 // Composição original com orquestra de câmara amostrada. A trilha é carregada quando o áudio pode tocar.
 let ativos=[],decodificar,analisador,frequencias,forte=0,sequencia=0,temaFinal;
 function criarSom(){
   const ctx=somCtx=new (window.AudioContext||window.webkitAudioContext)();
   ganho=ctx.createGain();ganho.gain.value=0;
   pan=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
   analisador=ctx.createAnalyser();analisador.fftSize=512;analisador.smoothingTimeConstant=.87;
   frequencias=new Uint8Array(analisador.frequencyBinCount);
   pan.connect(ganho);ganho.connect(analisador);analisador.connect(ctx.destination);
 }
 function carregarSom(){
   if(decodificar)return decodificar;
   decodificar=new Promise((ok,erro)=>{
     if(window.trilhaVigilia){ok(window.trilhaVigilia);return}
     const script=document.createElement('script');
     script.src='orquestra.js?v=20261218a';script.async=true;
     script.onload=()=>ok(window.trilhaVigilia);
     script.onerror=()=>erro(new Error('Falha ao carregar a partitura.'));
     document.head.append(script)
   }).then(a=>Promise.all(a.map(dados=>{
     const bytes=Uint8Array.from(atob(dados),letra=>letra.charCodeAt(0));
     return somCtx.decodeAudioData(bytes.buffer);
   }))).catch(e=>{decodificar=null;throw e});
   return decodificar
 }
 function terminar(tempo=.46){
   if(!somCtx)return;
   const ag=somCtx.currentTime;
   for(const parte of ativos){
     parte.vol.gain.cancelScheduledValues(ag);
     parte.vol.gain.setTargetAtTime(0,ag,tempo*.23);
     parte.fonte.stop(ag+tempo+.04);
   }
   ativos=[];
 }
 function acorde(indice,defasagem=0){
   if(!somAtivo||!temaFinal)return;
   terminar(.69);
   const cue=temaFinal[indice],ctx=somCtx,ag=ctx.currentTime;
   const fonte=ctx.createBufferSource(),vol=ctx.createGain(),parte={fonte,vol};
   fonte.buffer=cue;fonte.connect(vol);vol.connect(pan);
   const entrada=defasagem>.09?.34:.068;
   vol.gain.value=0;vol.gain.setValueAtTime(0,ag);vol.gain.linearRampToValueAtTime(1,ag+entrada);
   fonte.onended=()=>{
     const k=ativos.indexOf(parte);if(k>=0)ativos.splice(k,1);
     fonte.disconnect();vol.disconnect();
     if(k>=0&&somAtivo&&fase===1)acorde(1,1.23);
   };
   ativos.push(parte);fonte.start(ag,Math.min(cue.duration-.41,defasagem));
 }
 function mostrarSom(ativo){
   som.setAttribute('aria-pressed',String(ativo));
   const label=ativo?'Desativar som':'Ativar som';
   som.setAttribute('aria-label',label);som.title=label;$('.nome-som').textContent=label;
   portal.dataset.audio=ativo?'on':'off';
 }
 function pararSom(){
   somAtivo=false;pausaDoSom=false;sequencia++;mostrarSom(false);terminar(.24);
   som.removeAttribute('aria-busy');
   if(!somCtx)return;
   ganho.gain.setTargetAtTime(0,somCtx.currentTime,.049);
   timerSom=setTimeout(()=>{if(!somAtivo)somCtx.suspend().catch(()=>{})},365);
 }
 async function alternarSom(auto=false){
   clearTimeout(timerSom);
   if(somAtivo){pararSom();return}
   if(!somCtx)criarSom();
   const id=++sequencia;
   somAtivo=true;mostrarSom(true);som.setAttribute('aria-busy','true');
   const iniciado=somCtx.state==='running'?Promise.resolve():somCtx.resume();
   let banco;
   try{[,banco]=await Promise.all([iniciado,carregarSom()])}
   catch(erro){if(id===sequencia)throw erro;return}
   if(id!==sequencia||!somAtivo)return;
   temaFinal=banco;
   som.removeAttribute('aria-busy');
   ganho.gain.cancelScheduledValues(somCtx.currentTime);
   ganho.gain.setTargetAtTime(.91,somCtx.currentTime,auto?.23:.12);
   acorde(fase,pausa?0:(fase===1&&revelar<1.7?revelar:tempo*.001));
   if(document.hidden||previa.open||pausaDoSom)somCtx.suspend().catch(()=>{});
 }
 function guardarSilencio(m){
   try{if(m)sessionStorage.setItem('vigilia.silencio','1');else sessionStorage.removeItem('vigilia.silencio')}catch{}
 }
 function automatico(){
   if(!autoPendente||document.hidden||previa.open)return;
   autoPendente=false;
   try{if(sessionStorage.getItem('vigilia.silencio'))return}catch{}
   const chave=sequencia;
   const bloqueado=()=>{if(chave===sequencia&&!somAtivo)portal.classList.add('convidar')};
   if(reduzido.matches||pausa||navigator.connection?.saveData){bloqueado();return}
   // O estado real do AudioContext decide se há permissão. Nenhum toque fora do botão ativa o som.
   try{
     criarSom();
     const pronto=()=>{
       if(somCtx.state!=='running'||document.hidden||previa.open||chave!==sequencia||pausa||somAtivo||expirou)return;
       portal.classList.remove('convidar');
       alternarSom(true).catch(()=>{pararSom();portal.classList.add('convidar')});
     };
     let expirou=false;
     if(somCtx.state==='running')pronto();
     else {
       somCtx.resume().then(pronto,bloqueado);
       setTimeout(()=>{expirou=true;bloqueado()},420);
     }
   }catch{bloqueado()}
 }
 som.onclick=()=>{
   portal.classList.remove('convidar');
   autoPendente=false;
   guardarSilencio(somAtivo);
   alternarSom().catch(()=>{pararSom();avisar('Não foi possível carregar a trilha. Toque para tentar novamente.')});
 };
 automatico();
 $('#partilhar').onclick=async()=>{
   const dados={title:$('meta[property="og:title"]').content,text:'Dos sete selos à Nova Jerusalém. Abra com som e conheça o Guia do Futuro.'};
   if(/^https?:$/.test(location.protocol)&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
     const u=new URL(location.href);u.search='';u.hash='';dados.url=u.href;
   }
   try{
     if(!dados.url)dados.url='https://aigodsend25-commits.github.io/vigilia/';
     if(navigator.share)await navigator.share(dados);
     else{await navigator.clipboard.writeText(dados.url||'https://aigodsend25-commits.github.io/vigilia/');avisar(dados.url?'Link copiado.':'Convite copiado.')}
   }catch(e){if(e.name!=='AbortError')avisar('Não foi possível compartilhar agora.')}
 };
})();
