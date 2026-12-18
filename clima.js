'use strict';
(() => {
  // Três descargas únicas, sincronizadas com o relógio do portal.
  const mundo = document.querySelector('.mundo');
  if (!mundo || mundo.querySelector('.tempestade')) return;
  const plano = document.createElement('div');
  plano.className = 'tempestade';
  plano.setAttribute('aria-hidden', 'true');
  Object.assign(plano.style, {
    position:'absolute', pointerEvents:'none', mixBlendMode:'screen',
    transform:'translate3d(var(--camx), var(--camy), 0)', display:'none'
  });
  const camada = () => {
    const tela = document.createElement('canvas');
    Object.assign(tela.style, {position:'absolute', inset:0, width:'100%', height:'100%'});
    plano.append(tela);
    return tela.getContext('2d');
  };
  const luz = camada(), raio = camada(), vento = camada();
  if (!luz || !raio || !vento) return;
  mundo.insertBefore(plano, mundo.querySelector('.filtro'));
  const retrato = matchMedia('(max-aspect-ratio:9/10), (max-width:650px) and (orientation:portrait)');
  const suave = n => {const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x)};
  let largura, altura, movel, cena, semente, exibido = false;
  const sorte = () => (semente = Math.imul(1664525, semente) + 1013904223 >>> 0) / 4294967296;
  const faiscas = [];

  // Traços fixos entre nuvens. A cada subdivisão o canal desvia em escala menor.
  function quebrar(a,b,out) {
    const dx=b[0]-a[0], dy=b[1]-a[1];
    if (dx*dx+dy*dy<5) {out.push(b);return}
    const s=.39+sorte()*.22, v=(sorte()-.5)*.50;
    const meio=[a[0]+dx*s-dy*v, a[1]+dy*s+dx*v];
    quebrar(a,meio,out); quebrar(meio,b,out);
  }

  function descarga(pontos,forca,ordem) {
    const canal = [pontos[0]];
    for(let i=1;i<pontos.length;i++) quebrar(pontos[i-1],pontos[i],canal);
    const [x,y]=canal[0], [fimX,fimY]=canal[canal.length-1];
    const cor=raio.createLinearGradient(x,y,fimX,fimY);
    cor.addColorStop(0,ordem?'#fffcd8a6':'#fff4af00');
    cor.addColorStop(.18,'#fffde9');
    cor.addColorStop(.64,ordem?'#fff5b38a':'#ffffff');
    cor.addColorStop(1,'#ffd48a00');
    const traço = new Path2D();
    traço.moveTo(x,y);
    canal.forEach(([u,v])=>traço.lineTo(u,v));
    const peso = forca * Math.max(.94,Math.min(largura,altura)/710);
    raio.globalAlpha = ordem===0?1:ordem===1?.75:.47;
    raio.strokeStyle=cor;
    raio.lineWidth=peso;
    raio.stroke(traço);
    if(ordem>=2)return;
    let lado=sorte()<.5?-1:1;
    for (let n=.095+sorte()*.09;n<.90;n+=.07+sorte()*.14) {
      const i=Math.floor(n*canal.length), [u,v]=canal[i];
      const r=canal[Math.min(i+6,canal.length-1)], p=canal[Math.max(0,i-5)];
      const ang=Math.atan2(r[1]-p[1],r[0]-p[0])+lado*(.42+sorte()*.98);
      const dist=Math.hypot(fimX-x,fimY-y)*(.11+sorte()*.28);
      descarga([[u,v],[u+Math.cos(ang)*dist,v+Math.sin(ang)*dist]],forca*(.39+sorte()*.25),ordem+1);
      if(sorte()<.72)lado=-lado;
    }
  }

  function fulgor(ctx,x,y,r,cor) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,cor); g.addColorStop(1,'rgba(210,74,7,0)');
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }

  // A campana está em (573, 344) no original. A camada acompanha o zoom da arte.
  const anjo=mundo.querySelector('.trombeta');
  const eco=anjo && document.createElement('canvas').getContext('2d');
  if(eco)anjo.append(eco.canvas);
  function afinar() {
    if(!eco)return;
    const w=anjo.clientWidth, h=anjo.clientHeight;
    const k=Math.max(w/720,h/1279), largo=matchMedia('(min-aspect-ratio:9/10) and (min-width:651px)').matches;
    const x=573*k+(w-720*k)*(largo?.70:movel?.50:.65);
    const y=344*k+(h-1279*k)*(largo?.324:movel?.32:.34);
    const res=Math.min(4,devicePixelRatio*k*1.16);
    eco.canvas.width=Math.ceil(208*res);eco.canvas.height=Math.ceil(272*res);
    eco.setTransform(res,0,0,res,36*res,150*res);
    Object.assign(eco.canvas.style,{position:'absolute',left:(x-36*k)+'px',top:(y-150*k)+'px',
      width:208*k+'px',height:272*k+'px',pointerEvents:'none'});
  }
  function ondas(dt) {
    if(!eco)return;
    eco.clearRect(-36,-150,208,272);
    if(dt<0 || dt>2100)return;
    eco.save();eco.rotate(-.29);
    eco.globalAlpha=suave(dt/100)*Math.exp(-dt/640);
    fulgor(eco,3,0,34,'#fff8cbcd');
    for(let i=0;i<4;i++){
      const f=(dt-245*i)/1320;
      if(f<=0||f>=1)continue;
      const d=3+122*(1-(1-f)**1.4), r=31+58*f;
      eco.globalAlpha=suave(f/.13)*(1-suave((f-.26)/.74))*(.88-i*.1);
      eco.beginPath();eco.ellipse(d-r*.42,0,r*.42,r,0,-1.33,1.33);
      for(const [cor,ep] of [['#ac510c00',5],['#fff9d200',1.6]]){
        const g=eco.createLinearGradient(0,-r,0,r);
        g.addColorStop(0,cor);g.addColorStop(.42,ep===5?'#b16e2560':'#fffce6');
        g.addColorStop(.68,ep===5?'#af6e222e':'#ffed9dba');g.addColorStop(1,cor);
        eco.strokeStyle=g;eco.lineWidth=ep;eco.stroke();
      }
    }
    eco.restore();
  }
  let segundo=false;
  function preparar(fase,novo) {
    segundo=novo;
    cena=fase; movel=retrato.matches;
    semente=fase===0?7011:2703;
    largura=mundo.clientWidth; altura=mundo.clientHeight;
    const x=movel?0:.395, y=movel?.54:.87;
    const w=largura*(1-x), h=altura*y, escala=Math.min(2,devicePixelRatio,Math.sqrt(1380000/(w*h)));
    Object.assign(plano.style, {left:x*100+'%', width:(1-x)*100+'%', top:'0',height:y*100+'%'});
    for (const ctx of [luz,raio,vento]) {
      const k=ctx===luz?.44:ctx===vento?(fase===0?.01:Math.min(escala,.88)):escala;
      ctx.canvas.width=Math.max(1,Math.round(w*k));
      ctx.canvas.height=Math.max(1,Math.round(h*k));
      ctx.setTransform(k,0,0,k,-x*largura*k,0);
      ctx.lineCap=ctx.lineJoin='round';
    }
    const ponto=([u,v])=>[u*largura,v*altura];
    const trilha=(p,forca=1.78)=>descarga(p.map(ponto),forca,forca<1?1:0);
    const lume=(p,r,cor)=>fulgor(luz,...ponto(p),r*Math.min(w,h),cor);
    if (!fase) {
      if(movel){
        trilha([[.63,.125],[.455,.17],[.392,.215],[.31,.219],[.226,.257],[.253,.271],[.175,.31],[.107,.373]]);
        lume([.305,.215],.33,'#ffb845a0'); lume([.46,.159],.31,'#ffdf9399');
        lume([.135,.32],.19,'#ffab4047');
      }else{
        trilha([[.71,.155],[.636,.196],[.585,.26],[.612,.304],[.567,.372],[.579,.401],[.551,.422],[.527,.536]]);
        lume([.589,.279],.27,'#ffb746a3'); lume([.667,.17],.24,'#ffce708d');
        lume([.556,.451],.17,'#ffb45350');
      }
    } else if(segundo) {
      // O segundo clarão se divide acima das asas, unindo duas massas de nuvens.
      semente=9409;
      if(movel){
        trilha([[.682,.116],[.551,.107],[.53,.118],[.431,.112],[.386,.132],[.324,.129],[.236,.151],[.162,.139],[.046,.148]],1.68);
        trilha([[.431,.112],[.374,.106],[.36,.098],[.238,.105],[.172,.089],[.054,.103]],1.12);
        lume([.4,.117],.21,'#ffca7580');lume([.223,.142],.14,'#ffb34760');
      }else{
        trilha([[.762,.141],[.673,.158],[.648,.147],[.602,.182],[.562,.176],[.535,.204],[.493,.195],[.448,.219]],1.89);
        trilha([[.602,.182],[.552,.147],[.529,.158],[.51,.122],[.449,.14],[.414,.102]],1.21);
        lume([.587,.176],.159,'#ffbf60a8');lume([.681,.152],.123,'#ffdf9767');
        lume([.491,.193],.107,'#ffb4546b');
      }
    } else {
      if(movel) {
        trilha([[.93,.115],[.892,.184],[.939,.221],[.839,.265],[.883,.285],[.797,.327],[.813,.354],[.738,.409]],1.67);
        trilha([[.673,.114],[.514,.127],[.408,.12],[.19,.155]],.96);
        lume([.865,.199],.35,'#ffcb6f99'); lume([.36,.122],.28,'#ffbc6386');
        lume([.771,.393],.3,'#ff901374');
      } else {
        trilha([[.961,.144],[.908,.281],[.936,.339],[.87,.432],[.901,.486],[.873,.567],[.886,.607],[.84,.725]],1.72);
        trilha([[.743,.13],[.666,.194],[.62,.169],[.496,.228]],.95);
        lume([.927,.302],.38,'#ffd17d7e'); lume([.605,.174],.25,'#ffb04782');
        lume([.868,.692],.31,'#ff911376');
      }
    }
    if(fase===2){
      afinar();
      semente=2703;
      faiscas.length=0;
      for(let i=0;i<(movel?39:72);i++) faiscas.push([sorte(),sorte(),sorte(),sorte(),sorte()]);
    }
    // O halo usa uma cópia pequena do canal. O núcleo permanece nítido na tela.
    const halo=document.createElement('canvas'), hctx=halo.getContext('2d');
    if (hctx) {
      const escalaHalo=Math.min(.68,escala*.68);
      halo.width=Math.ceil(w*escalaHalo); halo.height=Math.ceil(h*escalaHalo);
      hctx.drawImage(raio.canvas,0,0,halo.width,halo.height);
      raio.save();raio.resetTransform();raio.globalAlpha=.53;
      raio.globalCompositeOperation='destination-over';
      hctx.globalCompositeOperation='source-in';
      hctx.fillStyle='#ffd37a';hctx.fillRect(0,0,halo.width,halo.height);
      hctx.globalCompositeOperation='source-over';
      for(const d of [1,2.3,6.7]) {
        if ('filter' in hctx) {
          hctx.filter='blur('+d+'px)';hctx.drawImage(halo,0,0);
        }
        raio.drawImage(halo,0,0,raio.canvas.width,raio.canvas.height);
      }
      raio.restore();
    }
    for(const ctx of [luz,raio]){
      ctx.globalCompositeOperation='destination-in';ctx.globalAlpha=1;
      const mascara=ctx.createLinearGradient(0,0,0,h);
      mascara.addColorStop(0,'transparent');mascara.addColorStop(segundo?.15:.13,'transparent');
      mascara.addColorStop(segundo?.21:.25,'#000');
      mascara.addColorStop(segundo?.26:.83,'#000');mascara.addColorStop(segundo?.315:1,'transparent');
      ctx.fillStyle=mascara;ctx.fillRect(x*largura,0,w,h);
    }
  }
  function brasas(t,tempo,px,py) {
    vento.clearRect(0,0,largura,altura);
    const a=suave(tempo/760)*(1-suave((tempo-6030)/1110));
    vento.globalCompositeOperation='lighter';
    for(const [u,v,z,r,s] of faiscas){
      const passo=(v+t*(.083+.085*z))%1;
      const oscilacao=Math.sin(t*1.12+s*60);
      const x=largura*((movel?.43:.66)+u*(movel?.52:.31)+.09*passo**2)+px*20*z+oscilacao*9;
      const y=altura*((movel?.48:.835)-passo*(movel?.294:.485))+py*20*z;
      const brilho=a*Math.sin(Math.PI*passo)*(.48+.52*r)*(.77+.23*Math.cos(t*2.57+u*153));
      const raio=.39+1.23*z*z;
      vento.globalAlpha=brilho;
      fulgor(vento,x,y,raio*5,'#ff780c81');
      vento.strokeStyle=r>.32?'#ffbf56':'#fff6c5';vento.lineWidth=raio;
      vento.beginPath();vento.moveTo(x,y);vento.lineTo(x+raio*oscilacao*.81,y-raio*(1.2+r));vento.stroke();
    }
  }
  let mudou=true;
  addEventListener('resize',()=>{mudou=true},{passive:true});
  window.vigiliaClima=(t,fase,tempo,px=0,py=0,parado=false)=>{
    const novo=fase===2 && tempo>=3200;
    const dt=tempo-(fase===0?3500:novo?4950:650);
    if (parado || fase===1 || (fase===0 && (dt < -680 || dt>1820))) {
      if(exibido){
        plano.style.display='none';exibido=false;
        if(eco)eco.canvas.style.display='none';
      }
      return;
    }
    if (mudou || fase!==cena || novo!==segundo) {preparar(fase,novo);mudou=false}
    if(!exibido){plano.style.display='block';exibido=true}
    const ataque=suave((dt+480)/480), cauda=Math.max(0,dt);
    raio.canvas.style.opacity=(suave((dt+156)/156)*Math.exp(-cauda/254)*(1-suave((cauda-925)/215))).toFixed(3);
    luz.canvas.style.opacity=(ataque*Math.exp(-cauda/645)*(1-suave((cauda-1100)/690))).toFixed(3);
    if(fase===2){
      if(eco)eco.canvas.style.display='block';
      ondas(dt);
      brasas(t,tempo,px,py);
    }else if(eco)eco.canvas.style.display='none';
  };
})();
