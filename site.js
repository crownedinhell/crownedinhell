'use strict';
{
const $=i=>document.getElementById(i),R=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=()=>innerWidth<=860;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>(x=cl((x-a)/(b-a)),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
const M={x:0,y:0,tx:0,ty:0,px:-999,py:-999};
addEventListener('pointermove',e=>{M.tx=e.clientX/innerWidth*2-1;M.ty=e.clientY/innerHeight*2-1;M.px=e.clientX;M.py=e.clientY},{passive:true});
if(matchMedia('(pointer:coarse)').matches)addEventListener('deviceorientation',e=>{if(e.gamma!=null){M.tx=cl(e.gamma/25,-1,1);M.ty=cl((e.beta-45)/30,-1,1)}});

/* ---------- a painting with depth: it smokes, and her eyes burn ---------- */
const FS=`precision highp float;
uniform sampler2D I,D;uniform vec2 res,off,sc;uniform float t,p,fogY,edge;uniform vec2 sol;uniform vec4 eyes;uniform float er;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 v){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(v);v=v*2.03+7.1;a*=.5;}return s;}
void main(){
 vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
 vec2 u=(px-off)/sc,q=u;      // the painting itself never bends: only air, smoke and eyes move
 float d=texture2D(D,clamp(q,.002,.998)).r;
 float far=1.-smoothstep(.18,.5,d);
 vec3 c=texture2D(I,clamp(q,.001,.999)).rgb;
 float red=clamp(c.r-max(c.g,c.b)*1.35,0.,1.);
 float pulse=fb(vec2(q.x*3.-t*.05,q.y*3.+t*.13));
 c+=vec3(1.,.16,.07)*red*far*(pulse*1.5-.45);
 float asp=sc.x/sc.y;vec2 fq=vec2(q.x*asp,q.y);
 float f=fb(fq*3.2+vec2(t*.07,-t*.03)+fb(fq*2.+t*.05)*1.4);
 float low=smoothstep(fogY,1.02,q.y);
 c=mix(c,vec3(.075,.03,.032)+vec3(.26,.05,.035)*pow(f,3.),clamp(low*1.15*(.35+f*1.1)+smoothstep(sol.x,sol.y,q.y),0.,1.));
 float mid=smoothstep(.2,.5,q.y)*(1.-smoothstep(.62,.8,q.y))*far;
 c+=vec3(.3,.06,.05)*mid*pow(f,2.)*.7;
 float dark=1.-smoothstep(.45,.93,p);
 c*=mix(dark,1.,0.)*(1.+p*.25);
 for(int i=0;i<2;i++){vec2 e=i==0?eyes.xy:eyes.zw;vec2 v=(q-e)*vec2(asp,1.)/er;float r2=dot(v,v);
  float k=.55+.25*sin(t*1.7)+.15*n(vec2(t*6.,2.))+p*.8;
  c+=vec3(1.,.06,.05)*(exp(-r2*1.6)*.75+exp(-r2*.16)*.16+exp(-v.y*v.y*5.-v.x*v.x*.05)*.2)*k*(1.-smoothstep(.93,1.,p));}
 vec2 b=smoothstep(vec2(0.),vec2(edge),u)*smoothstep(vec2(0.),vec2(edge),1.-u);
 c*=mix(1.,b.x,step(.0001,edge));
 c=mix(c,vec3(.047,.024,.027)*dark,smoothstep(1.,1.3,u.y));
 c=mix(c,vec3(.047,.012,.016)*dark,smoothstep(0.,-.12,u.y));
 c+=(h(px+fract(t))-.5)*.018;
 gl_FragColor=vec4(c,1.);}`;
/* opened straight from a disk the browser refuses these pictures, so local.js carries them */
const disk=location.protocol==='file:'?new Promise(k=>{const c=document.createElement('script');c.src='local.js';c.onload=c.onerror=()=>k(window.LOCAL||{});document.head.append(c)}):Promise.resolve({});
const pic=async s=>{const o=await disk;s=o[s]||s;return new Promise((k,x)=>{const i=new Image;i.onload=()=>k(i);i.onerror=x;i.src=s})};
let fine=1,slow=0,seenN=0;      /* a weak phone or laptop gets a softer picture instead of a slow one */
const pace=ms=>{if(ms>200)return;slow=mix(slow,ms,.06);if(++seenN>50&&slow>25&&fine>.72){fine*=.78;seenN=0;slow=0}};
class Depth{
  constructor(cv,pick){this.cv=cv;this.pick=pick;this.seen=false;this.p=0;this.ok=false;
    const g=this.g=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!g){cv.remove();return}
    const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw g.getShaderInfoLog(o);return o};
    const P=this.P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));g.attachShader(P,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(P);g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(P,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
    this.U={};for(const k of['I','D','res','off','sc','t','p','fogY','sol','edge','eyes','er'])this.U[k]=g.getUniformLocation(P,k);
    new IntersectionObserver(l=>{this.seen=l[0].isIntersecting;if(this.seen)this.load()},{rootMargin:'30%'}).observe(cv)}
  async load(){const o=this.pick();if(this.o===o)return;this.o=o;const[i,d]=await Promise.all([pic(o.img),pic(o.dep)]);if(this.o!==o)return;const g=this.g;
    [[i,0,'I'],[d,1,'D']].forEach(([im,n,k])=>{g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);for(const[w,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,w,v);g.uniform1i(this.U[k],n)});
    this.iw=i.width;this.ih=i.height;this.ok=true}
  draw(t){if(!this.ok||!this.seen)return;const g=this.g,cv=this.cv,o=this.o,r=Math.min(devicePixelRatio||1,1.6)*fine,W=Math.round(cv.clientWidth*r),H=Math.round(cv.clientHeight*r);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;g.viewport(0,0,W,H)}
    let s,w,h,x,y,fog=o.fog,sol=[.86,1];
    if(o.box){      /* nobody in the group is ever cut: the ten fit the width, the painted hell round them fills the rest */
      s=Math.max(Math.min(W/((o.box[1]-o.box[0])*this.iw),H*o.tall/this.ih),W/this.iw);w=this.iw*s;h=this.ih*s;
      x=cl(W/2-w*(o.box[0]+o.box[1])/2,W-w,0);y=Math.min(H*.77-h*o.feet,H*.1);
      fog=Math.min((H*.56-y)/h,.8);sol=[Math.min((H*.72-y)/h,.88),Math.min((H*.86-y)/h,1)]}
    else{s=Math.max(W*o.over/this.iw,H*o.cover/this.ih);w=this.iw*s;h=this.ih*s;x=(W-w)/2;y=(H-h)*o.y-H*o.up}
    const z=mix(1,o.zoom,Math.pow(this.p,1.7));
    const fx=x+w*o.at[0],fy=y+h*o.at[1],k=ss(0,.8,this.p),gx=mix(fx,W/2,k),gy=mix(fy,H*.42,k);w*=z;h*=z;x=gx-w*o.at[0];y=gy-h*o.at[1];
    const U=this.U;g.uniform2f(U.res,W,H);g.uniform2f(U.off,x,y);g.uniform2f(U.sc,w,h);g.uniform1f(U.t,t);g.uniform1f(U.p,this.p);g.uniform1f(U.fogY,fog);g.uniform2f(U.sol,sol[0],sol[1]);g.uniform1f(U.edge,o.edge);g.uniform4fv(U.eyes,o.eyes);g.uniform1f(U.er,o.er);g.drawArrays(g.TRIANGLES,0,3);
    if(!this.on){this.on=1;cv.style.opacity=1}}
}
const WIDE={img:innerWidth*devicePixelRatio>1700?'img/throne_wide.webp':'img/throne_wide_s.webp',dep:'img/throne_wide_d.jpg',box:[.137,.863],tall:1.25,feet:.8,at:[0.5002, 0.3574],zoom:7,edge:0,eyes:[0.4966, 0.3576, 0.5037, 0.3572],er:.0042};
const TALL={img:'img/throne_tall.webp',dep:'img/throne_tall_d.jpg',box:[.185,.805],tall:1.06,feet:.86,at:[0.4933, 0.2511],zoom:7,edge:0,eyes:[0.5007, 0.251, 0.4859, 0.2512],er:.0052};
const CROWN={img:'img/crown.webp',dep:'img/crown_d.jpg',over:.42,cover:1.17,y:.2,up:0,at:[.5,.49],zoom:1,fog:.8,edge:.16,eyes:[.5735,.4904,.4269,.4911],er:.03};
let gl=[];
if(!calm){try{gl=[new Depth($('gl1'),()=>innerWidth/innerHeight>.85?WIDE:TALL),new Depth($('gl2'),()=>CROWN)].filter(d=>d.g)}catch(e){console.warn(e);document.querySelectorAll('#gl1,#gl2').forEach(c=>c.remove())}}else document.querySelectorAll('#gl1,#gl2').forEach(c=>c.remove());

/* ---------- what falls through the air: embers, blood mist, dead leaves, snow, feathers ---------- */
const ash=$('ash'),ax=ash.getContext('2d');let air='ember',tint='255,150,70',bits=[];
const glow=(()=>{const m={};return c=>{if(m[c])return m[c];const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),d=g.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,`rgba(${c},.95)`);d.addColorStop(.12,`rgba(${c},.5)`);d.addColorStop(.4,`rgba(${c},.12)`);d.addColorStop(1,`rgba(${c},0)`);g.fillStyle=d;g.fillRect(0,0,64,64);return m[c]=k}})();
const born=(b,first)=>{const W=innerWidth,H=innerHeight,k=air;b.k=k;b.tint=tint;b.z=.35+Math.random()**2*1.5;b.x=Math.random()*W*1.2-W*.1;b.l=0;b.s=Math.random()*6.28;b.r=Math.random()*6.28;b.vx=0;
  const up=k==='ember'||k==='hero';b.y=first?Math.random()*H:up?H+20:-30;b.vy=up?-(28+Math.random()*60)*b.z:k==='snow'?(34+Math.random()*40)*b.z:k==='blood'?(60+Math.random()*80)*b.z:(24+Math.random()*26)*b.z;return b};
const count=()=>calm?0:small()?34:86;
const fly=(dt,t)=>{const W=innerWidth,H=innerHeight,r=Math.min(devicePixelRatio||1,1.5);if(ash.width!==Math.round(W*r)){ash.width=Math.round(W*r);ash.height=Math.round(H*r)}else if(ash.height!==Math.round(H*r))ash.height=Math.round(H*r);
  ax.setTransform(r,0,0,r,0,0);ax.clearRect(0,0,W,H);while(bits.length<count())bits.push(born({},true));bits.length=count();
  for(const b of bits){b.l+=dt;const dx=b.x-M.px,dy=b.y-M.py,q=dx*dx+dy*dy;if(q<16000){const f=(1-q/16000)*520*dt/Math.sqrt(q+40);b.vx+=dx*f;b.vy+=dy*f*.5}
    b.vx*=.96;b.x+=(b.vx+Math.sin(t*.7+b.s)*22*b.z)*dt;b.y+=(b.vy-scrollV*b.z*.35)*dt;b.r+=dt*(.6+b.z*.4);
    if(b.y<-60||b.y>H+60||b.x<-W*.15||b.x>W*1.15){born(b,Math.abs(scrollV)>900);continue}
    if(b.k!==air&&Math.random()<dt*1.6){born(b,true);b.l=0;continue}
    const a=cl(b.l*1.4)*cl(.35+b.z*.4),z=b.z;
    if(b.k==='ember'||b.k==='hero'){const f=.55+.45*Math.sin(t*9+b.s*7);ax.globalCompositeOperation='lighter';ax.globalAlpha=a*f;const R=z*11;ax.drawImage(glow(b.tint),b.x-R,b.y-R,R*2,R*2);ax.strokeStyle='rgb(255,205,140)';ax.lineWidth=z*1.15;ax.lineCap='round';const wv=Math.sin(t*.7+b.s)*.35;ax.beginPath();ax.moveTo(b.x,b.y);ax.lineTo(b.x-wv*z*5,b.y+z*4.5);ax.stroke();ax.globalAlpha=1}
    else{ax.globalCompositeOperation='source-over';if(b.k==='snow'){ax.fillStyle=`rgba(225,236,245,${a*.8})`;ax.beginPath();ax.arc(b.x,b.y,z*2.1,0,7);ax.fill()}
      else if(b.k==='blood'){ax.fillStyle=`rgba(200,24,34,${a*.75})`;ax.beginPath();ax.ellipse(b.x,b.y,z*1,z*5,0,0,7);ax.fill()}
      else{ax.save();ax.translate(b.x,b.y);ax.rotate(b.r);ax.scale(1,.35+.65*Math.abs(Math.sin(b.r*1.3)));ax.fillStyle=b.k==='leaf'?`rgba(126,112,40,${a*.9})`:`rgba(214,208,206,${a*.85})`;const L=(b.k==='leaf'?6:13)*z;ax.beginPath();ax.moveTo(-L,0);ax.quadraticCurveTo(-L*.1,-L*.42,L,0);ax.quadraticCurveTo(-L*.1,L*.3,-L,0);ax.fill();ax.restore()}}}
  ax.globalCompositeOperation='source-over'};

/* a mouse click leaves no frame round the button */
addEventListener('click',e=>{if(e.detail>0){const b=document.activeElement;if(b&&/^(BUTTON|A)$/.test(b.tagName))b.blur()}});

/* ---------- sound ---------- */
let music=null,want=false;const snd=$('snd');
const level=v=>{if(!music)return;clearInterval(music.f);music.f=setInterval(()=>{const d=v-music.volume;if(Math.abs(d)<.02){music.volume=v;clearInterval(music.f);if(!v)music.pause()}else music.volume=cl(music.volume+Math.sign(d)*.02)},40)};
const talk=()=>!reel.paused||!deal.paused;
const tune=()=>{if(want&&!talk()&&!document.hidden){if(!music){music=new Audio('audio/battle.mp3');music.loop=true;music.volume=0}music.play().then(()=>level(.55)).catch(()=>{})}else level(0)};
snd.onclick=()=>{want=!want;snd.classList.toggle('on',want);snd.setAttribute('aria-pressed',want);tune()};
document.addEventListener('visibilitychange',tune);

/* silent loops play only on screen */
const eyes=new IntersectionObserver(L=>L.forEach(({target:v,isIntersecting:i})=>{if(i&&!calm)v.play().catch(()=>{});else v.pause()}));
document.querySelectorAll('video.live').forEach(v=>eyes.observe(v));

/* ---------- her offer ---------- */
const deal=$('deal'),reel=$('reel'),hear=$('hear'),words=$('words'),offer=$('offer');
const CUE=[[.5,5.9,'Fight your way up to my throne, and beat me.'],[6.1,8.7,'Then you have it all back:'],[8.7,12.1,'your name, your memories,'],[12.2,14.5,'your life.'],[14.6,16.4,'I will name you...']],REST=words.textContent;
deal.ontimeupdate=()=>{const c=CUE.find(c=>deal.currentTime>=c[0]&&deal.currentTime<c[1]);const s=c?c[2]:'';if(words.textContent!==s)words.textContent=s};
hear.onclick=()=>{if(deal.paused){reel.pause();offer.classList.add('live');words.textContent='';deal.play().catch(()=>{offer.classList.remove('live');words.textContent=REST})}else{deal.pause();deal.currentTime=0;offer.classList.remove('live');words.textContent=REST}};
deal.onplay=()=>{hear.textContent='Stop';tune()};deal.onpause=()=>{hear.textContent='Hear her offer';tune()};
deal.onended=()=>{offer.classList.remove('live');words.textContent=REST};
new IntersectionObserver(l=>{if(!l[0].isIntersecting&&!deal.paused)hear.onclick()}).observe(offer);

/* ---------- trailer ---------- */
const film=$('film');
const roll=()=>{if(!deal.paused)hear.onclick();film.classList.add('play');reel.play().catch(()=>{});reel.focus({preventScroll:true})};
$('play').onclick=roll;reel.onplay=tune;reel.onpause=tune;reel.onended=()=>film.classList.remove('play');
const filmTop=()=>film.offsetTop+(film.offsetHeight-innerHeight)/2;
$('go').onclick=e=>{e.preventDefault();scrollTo({top:filmTop(),behavior:calm?'auto':'instant'});roll()};
document.querySelector('.bar a[href="#film"]').onclick=e=>{e.preventDefault();scrollTo({top:filmTop(),behavior:calm?'auto':'smooth'})};
new IntersectionObserver(l=>{if(!l[0].isIntersecting)reel.pause()}).observe($('frame'));

/* ---------- the ten ---------- */
const H=[
['Leona','#ff9a3d','255,150,60','She remembers nothing. Only how to fight.',['Lion Charge','Nothing stops her.'],['Cleave','One turn. Everyone falls.'],['Crown Breaker','One huge slash.']],
['Mara','#b984ff','170,90,255','She can bend any mind but her own.',['Tentacles','They drink everyone near her.'],['Possess','Demons fight for her.'],['Madness','She holds it, and it grows.']],
['Hannya','#46f08c','60,240,130','Gone in green smoke before the cut lands.',['Kunai','Every mark bursts.'],['Blink','You hit a straw dummy.'],['Crossed Death','She falls from the air.']],
['Etel','#5fb2ff','80,170,255','She shoots her way up to take it back.',['Roundhouse','Too close? Not for long.'],['Snipe','One arrow. The whole line.'],['Barrage','It rains arrows.']],
['Striga','#ff4f5f','255,50,60','She pays in her own blood for every step.',['Leap','She lands with both hands.'],['Stakes','Eight stakes of blood.'],['Blood Rush','Five strikes. You see none.']],
['Orma','#c9e534','190,225,40','Her own poison keeps her alive.',['Poison Dash','One touch is enough.'],['Poison Swamp','The ground itself kills.'],['Poison Explosion','All of it bursts at once.']],
['Yinya','#d6e3ff','200,220,255','Every blow she turns aside feeds her rage.',['Parry','Hit her. Please.'],['Spear Throw','Straight through everyone.'],['Dragon Leap','She comes down like a dragon.']],
['Rubia','#ffc845','255,190,60','An eagle still comes when she calls.',['Golden Eagle','It tears through them all.'],['Eagle Fall','It falls from the sky.'],['Shieldburst','Her shield explodes.']],
['Sahra','#efbf72','235,180,100','The sand still does what she tells it.',['Sand Wrap','Strike her. The storm strikes back.'],['Sand Wave','It carries them all away.'],['Crushed','Two waves. Nothing between them.']],
['Elba','#8fb0ff','255,150,60','Her powder is still dry.',['Crossfire','Both pistols. All around her.'],['Grand Shot','It throws them both back.'],['Kneeling Shot','One line. One shot.']]];
const ten=$('ten'),takes=$('takes'),see=$('see'),mv=$('mv'),faces=$('faces');let cur=-1,mi=0,tenSeen=false;
const move=i=>{mi=i;[...mv.children].forEach((l,j)=>l.firstChild.setAttribute('aria-pressed',j===i));const k=H[cur][0].toLowerCase()+i;see.parentNode.style.backgroundPosition=(cur*3+i)/29*100+'% 0';see.src=`video/skill/${k}.mp4`;loops=0;if(tenSeen&&!calm)see.play().catch(()=>{})};
let loops=0;
see.onended=()=>{if(++loops<2)see.play().catch(()=>{});else move((mi+1)%3)};
const hero=(i,quiet)=>{if(i===cur)return;const back=i<cur;cur=i;const[n,c,rgb,line,...sk]=H[i],k=n.toLowerCase();
  const T=el('div','take');T.style.zIndex=0;const v=el('video');v.muted=v.loop=v.playsInline=true;v.poster=`img/${k}.webp`;v.src=`video/${k}${small()?'_s':''}.mp4`;v.setAttribute('aria-label',n+' in her own corner of Hell');T.append(v);takes.append(T);if(tenSeen&&!calm)v.play().catch(()=>{});
  const old=[...takes.children].slice(0,-1),done=()=>old.forEach(o=>o.remove());
  ten.style.setProperty('--c',c);tint=rgb;
  if(quiet||calm)done();else{const e={duration:620,easing:'cubic-bezier(.7,0,.15,1)'},s=15;
    T.animate(back?[{clipPath:`polygon(0 0,0 0,-${s}% 100%,-${s}% 100%)`},{clipPath:`polygon(0 0,${100+s}% 0,100% 100%,-${s}% 100%)`}]:[{clipPath:`polygon(${100+s}% 0,${100+s}% 0,100% 100%,100% 100%)`},{clipPath:`polygon(0 0,${100+s}% 0,100% 100%,-${s}% 100%)`}],e).onfinish=done;
    const w=ten.clientWidth,h=ten.clientHeight,an=Math.atan(w*s/100/h)*180/Math.PI,a=`translateX(${w*(1+s/200)}px) rotate(${an}deg)`,b=`translateX(${-w*s/200}px) rotate(${an}deg)`;$('cut').animate(back?[{transform:b,opacity:1},{transform:a,opacity:1}]:[{transform:a,opacity:1},{transform:b,opacity:1}],e);
    [$('hn'),$('hl')].forEach((x,j)=>x.animate([{opacity:0,transform:`translateX(${back?-60:60}px)`},{opacity:1,transform:'none'}],{duration:520,delay:170+j*80,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}))}
  $('hn').textContent=n;$('hl').textContent=line;[...faces.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  if(faces.scrollWidth>faces.clientWidth&&!quiet)faces.scrollTo({left:faces.children[i].offsetLeft-faces.clientWidth/2+40,behavior:'smooth'});
  mv.replaceChildren(...sk.map(([a,t],j)=>{const l=el('li'),b=el('button'),ic=el('i'),d=el('div');b.type='button';ic.style.backgroundPositionX=(i*3+j)/29*100+'%';d.append(el('b','',a),el('span','',t));b.append(ic,d,el('u'));b.onclick=()=>move(j);l.append(b);return l}));
  move(0)};
H.forEach((h,i)=>{const b=el('button'),s=el('span');b.type='button';b.style.setProperty('--h',h[1]);s.style.backgroundPosition=i/9*100+'% 50%';b.append(s,h[0]);b.onclick=()=>hero(i);faces.append(b)});
hero(0,true);
new IntersectionObserver(l=>{tenSeen=l[0].isIntersecting;const v=takes.lastChild.firstChild;if(tenSeen&&!calm){v.play().catch(()=>{});see.play().catch(()=>{})}else{v.pause();see.pause()}},{threshold:.05}).observe(ten);
addEventListener('keydown',e=>{if(tenSeen&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&!/VIDEO/.test(document.activeElement.tagName)){const r=ten.getBoundingClientRect();if(Math.abs(r.top)<innerHeight*.6)hero((cur+(e.key==='ArrowRight'?1:9))%10)}});

/* ---------- the way to her throne ---------- */
const Z=[
['gaol','The Cinder Gaol','You wake in the deepest prison she has. The Jailer keeps the last gate, and every door here is his.','jailer','The Chain Warden, the Knell, the Burnt Matron and the Grindstone stand in his way too.','ember','255,130,50',['warden 17 58 9','knell 30 50 16','matron 78 46 16','grind 92 60 6']],
['sea','The Sea of Sins','Islands in red water, and a deadly sin on every one. Wrath grows with each chain he breaks.','wrath','Sloth, Envy, Gluttony, Pride, Greed and Lust came here first.','blood','210,30,40',['sloth 30 34 8','envy 16 58 10','gluttony 6 50 14','pride 74 62 10','greed 95 52 6','lust 86 46 24']],
['trees','The Hanging Trees','Four horsemen ride through a rotting forest. Death carves your true name into the bark, and when it is whole, you are his.','death','Pestilence, War, Famine and Beelzebub hunt the same woods.','leaf','190,190,80',['pestilence 12 54 9','war 27 58 12','famine 78 56 12','beelzebub 94 64 8']],
['choir','The Frozen Choir','A frozen sea at the edge of the world, with old gods under the ice. Loki makes copies of himself. Find the real one.','loki','Fenrir, Nidhogg, Hel, Jormungandr and Ymir are awake as well.','snow','220,235,245',['ymir 50 84 22','nidhogg 17 46 20','hel 28 62 10','jormungandr 97 72 0','fenrir 80 50 12']],
['palace','The Palace of the Fallen','Fallen angels guard her house. Samael keeps the last stair, blind, with a sword.','samael','Paimon, Astaroth, Belial, Moloch, Azazel and Abaddon hold the halls below. Above them there is only her.','feather','230,220,215',['moloch 50 40 52','paimon 12 52 14','astaroth 26 58 12','belial 37 48 26','azazel 79 54 14','abaddon 93 50 6']]];
const cpin=$('cpin'),climb=$('climb'),rail=$('rail'),mark=$('mark');
const RL=Z.map(([k,n,t,b,also,,,sil],i)=>{const r=el('div','realm'),far=el('div','far'),p=el('div','pack'),d=el('div','tell');r.far=far;r.pack=p;r.tell=d;r.img=`url(img/${k}.webp)`;r.set=()=>{if(r.did)return;r.did=1;far.style.backgroundImage=r.img;
    sil.forEach(s=>{const[a,x,h,y]=s.split(' '),m=el('img','sil');m.alt='';m.src=`img/sil/${a}.webp`;m.style.cssText=`--x:${x}%;--s:${h}%;--b:${y}%`;p.append(m)});const m=el('img','boss');m.src=`img/boss/${b}.webp`;m.alt='';p.append(m)};
  d.append(el('h3','',n),el('p','',t),el('p','also',also));r.append(far,p,d);r.style.order=i+1;cpin.prepend(r);
  const b2=el('button');b2.type='button';b2.setAttribute('aria-label',n);b2.onclick=()=>scrollTo({top:climb.offsetTop+r.offsetTop,behavior:calm?'auto':'smooth'});rail.append(b2);return r});
const flow=matchMedia('(max-width:860px)');
const settle=()=>{RL.forEach(r=>{for(const e of[r.far,r.pack])e.style.transform='';r.tell.style.opacity='';r.pack.querySelectorAll('.sil').forEach(s=>s.style.translate='')});
  [...rail.querySelectorAll('button')].forEach((b,i)=>{const h=RL[i].tell.firstChild;b.style.top=flow.matches?h.getBoundingClientRect().top+h.offsetHeight/2-rail.getBoundingClientRect().top+'px':i*25+'%'})};
const goDown=(y,H)=>{let n=-1;const ph=flow.matches;RL.forEach((r,i)=>{const b=r.getBoundingClientRect();if(b.top<H*2.2&&b.bottom>-H)r.set();if(b.top<H*.5&&b.bottom>H*.5)n=i;if(ph||b.top>H*1.2||b.bottom<-H*.2)return;
    const o=calm?0:b.top/b.height;r.far.style.transform=`translate(${-M.x*10}px,${-o*11}%) scale(1.04)`;r.pack.style.transform=`translate(${-M.x*26}px,${o*9}%)`;r.tell.style.opacity=1-ss(.5,.9,Math.abs(o));
    r.pack.querySelectorAll('.sil').forEach(s=>s.style.translate=`${M.x*13}px 0`)});
  if(ph){const a=rail.getBoundingClientRect();mark.style.top=cl((H*.6-a.top)/a.height)*100+'%'}else mark.style.top=cl((y-climb.offsetTop)/(RL[4].offsetTop||1))*100+'%';return n};
settle();flow.addEventListener('change',settle);addEventListener('resize',settle);document.fonts&&document.fonts.ready.then(settle);

/* ---------- gates ---------- */
const doors=[...$('doors').children];const open=d=>doors.forEach(x=>x.setAttribute('aria-expanded',x===d));
doors.forEach(d=>{d.onclick=()=>open(d);d.onpointerenter=e=>{if(e.pointerType==='mouse'&&!small())open(d)};d.onfocus=()=>{if(d.matches(':focus-visible'))open(d)}});

/* ---------- one loop ---------- */
const front=$('front'),throne=$('throne'),bar=$('bar'),frame=$('frame'),last=$('last');let lt=performance.now(),ly=scrollY,scrollV=0,dir=0;
const frameFn=now=>{const dt=Math.min(.05,(now-lt)/1000)||.016,t=now/1000,y=scrollY,H=innerHeight;if(gl.some(d=>d.on&&d.seen))pace(now-lt);lt=now;scrollV=mix(scrollV,(y-ly)/dt,.25);
  if(Math.abs(y-ly)>3){dir=y>ly;bar.classList.toggle('off',dir&&y>H*.5)}ly=y;
  M.x+=(M.tx-M.x)*Math.min(1,dt*4);M.y+=(M.ty-M.y)*Math.min(1,dt*4);
  const p=cl(y/(throne.offsetHeight-H));if(gl[0])gl[0].p=calm?0:p;
  if(p<1){front.style.transform=calm?'':`translateY(${-p*50}vh)`;front.style.opacity=1-ss(.05,.42,p);front.style.pointerEvents=p>.35?'none':''}
  const ct=climb.offsetTop,ch=climb.offsetHeight-H;let r=-1;if(y>ct-H*2.5&&y<ct+ch+H)r=goDown(y,H);
  const m=y+H*.5;if(m>ct&&m<ct+climb.offsetHeight&&r>=0){air=Z[r][5];tint=Z[r][6]}else if(m>ten.offsetTop&&m<ten.offsetTop+ten.offsetHeight){air='hero';tint=H_[cur]}else{air='ember';tint='255,130,60'}
  if(tenSeen&&see.duration){const u=mv.children[mi].querySelector('u');u.style.transform=`scaleX(${(loops+see.currentTime/see.duration)/2})`;[...mv.children].forEach((l,j)=>{if(j!==mi)l.querySelector('u').style.transform='scaleX(0)'})}
  gl.forEach(d=>d.draw(t));if(!calm)fly(dt,t);requestAnimationFrame(frameFn)};
const H_=H.map(h=>h[2]);
requestAnimationFrame(frameFn);
addEventListener('resize',()=>gl.forEach(d=>d.seen&&d.load()));
}
