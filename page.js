{
const $=i=>document.getElementById(i),esc=s=>s.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const media=(p,empty)=>`<div class="pic">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}">`:p.clip?'':empty}${p.clip?`<button class="play" type="button" data-clip="${esc(p.clip)}" aria-label="Play the ${esc(p.name)} clip"></button>`:''}</div>`;
const row=(k,v)=>v?`<dt>${k}</dt><dd>${esc(v)}</dd>`:'';
$('list').innerHTML=projects.map(p=>`<article class="sign">${media(p,'Screenshot')}
<div><h3>${esc(p.name)}</h3><p class="stats">${esc(p.released)}<br>${esc(p.stats)}</p><p>${esc(p.about)}</p>
<dl>${row('My Role',p.role)}${p.credits.length?`<dt>Credits</dt><dd class="people">${p.credits.map(([n,w])=>`<span><b>${esc(n)}</b> ${esc(w)}</span>`).join('')}</dd>`:''}</dl>
${p.link?`<a class="go" href="${esc(p.link)}">View on Roblox</a>`:''}</div><img class="cone mark" src="art/conetop.webp" alt=""><img class="cone mark two" src="art/conetop.webp" alt=""></article>`).join('');
$('parts').innerHTML=components.map(p=>`<article class="plate">${media(p,'Clip coming soon')}<h3>${esc(p.name)}</h3><p>${esc(p.about)}</p></article>`).join('');
// a build stays hidden until it has a picture
$('shots').innerHTML=builds.map((b,i)=>!b.image?'':`<figure class="print"><button type="button" data-shot="${i}" aria-label="Open ${esc(b.name)} larger"><img src="${esc(b.image)}" alt="${esc(b.name)}" loading="lazy"${b.focus?` style="object-position:${esc(b.focus)} 50%"`:''}></button><figcaption><b>${esc(b.name||'Build name')}</b>${b.note?`<span>${esc(b.note)}</span>`:''}</figcaption></figure>`).join('');
// a section with nothing in it is hidden along with its menu button
for(const [id,box] of [['showcase','parts'],['builds','shots']])if(!$(box).children.length){$(id).hidden=true;document.querySelector(`nav a[href="#${id}"]`).hidden=true}
{ // full-size viewer: click a print, then arrows, buttons or Escape
const box=$('viewer'),full=builds.filter(b=>b.image);let at=0;
const show=i=>{at=(i+full.length)%full.length;const b=full[at],im=box.querySelector('img');im.src=b.image;im.alt=b.name;box.querySelector('p').textContent=[b.name,b.note].filter(Boolean).join(', ')};
$('shots').addEventListener('click',e=>{const b=e.target.closest('[data-shot]');if(b){show(full.indexOf(builds[+b.dataset.shot]));box.showModal()}});
box.addEventListener('click',e=>{const d=e.target.dataset?.go;if(d)show(at+ +d);else if(e.target.tagName!=='IMG')box.close()});
box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)});
for(const b of box.querySelectorAll('[data-go]'))b.hidden=full.length<2}
// a clip only loads once its play button is pressed. A YouTube link plays in YouTube's player, anything else as a video file
const tube=u=>u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)?.[1];
addEventListener('click',e=>{const b=e.target.closest('.play');if(!b)return;const pic=b.parentElement,id=tube(b.dataset.clip);
if(id){const old=[...pic.childNodes],f=document.createElement('iframe');f.title=b.getAttribute('aria-label').replace('Play the ','');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
// some hosts (the Claude preview page) don't allow YouTube inside a page: put the picture back and link to the video
document.addEventListener('securitypolicyviolation',v=>{if(!/^(frame|child|default)-src/.test(v.effectiveDirective)||!f.isConnected)return;const a=document.createElement('a');a.className='tube';a.href='https://youtu.be/'+id;a.target='_blank';a.rel='noopener';a.textContent='Watch on YouTube';pic.replaceChildren(...old.filter(n=>n!==b),a)});
f.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;pic.replaceChildren(f)}
else{const v=document.createElement('video');v.src=b.dataset.clip;v.controls=v.autoplay=v.playsInline=true;pic.replaceChildren(v)}});

const still=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)},noise=x=>{const i=Math.floor(x),f=x-i;return mix(hash(i),hash(i+1),f*f*(3-2*f))};

// ---- Shared pointer
const ptr={x:innerWidth*.3,y:innerHeight*.5,speed:0};let moved=0;
const seen=e=>{ptr.x=e.clientX;ptr.y=e.clientY};
addEventListener('pointermove',e=>{const d=Math.hypot(e.clientX-ptr.x,e.clientY-ptr.y);if(moved)ptr.speed=Math.min(1.4,ptr.speed+d/900);seen(e);moved=1},{passive:true});
addEventListener('pointerdown',seen,{passive:true});

// ---- The painted head: real 3D shapes, hand-painted textures, light broken into
// brushy planes, then a paint filter over the finished frame.
const T=self.THREE;let gl=null;
try{gl=new T.WebGLRenderer({alpha:true,antialias:false,premultipliedAlpha:true});gl.outputColorSpace=T.LinearSRGBColorSpace;gl.autoClear=false}catch(e){gl=null}
const VERT=`varying vec3 N,P,L;varying vec2 U;void main(){U=uv;L=position;vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const LIGHT=`precision highp float;varying vec3 N,P,L;varying vec2 U;uniform sampler2D map,brush;uniform vec3 tint,fire;uniform float kind,flick,flare,shade,open;uniform vec2 gaze;
float planes(float d,float b){d+=(b-.5)*.34;return .06+.24*smoothstep(.08,.13,d)+.26*smoothstep(.34,.39,d)+.24*smoothstep(.58,.63,d)+.20*smoothstep(.82,.87,d);}
void main(){vec3 n=normalize(N);float b=texture2D(brush,U*vec2(1.6,1.2)+L.xy*.13).r,b2=texture2D(brush,U*4.1+.3).r;vec3 c=tint;
 if(kind<.5||kind>5.5)c*=texture2D(map,U).rgb;
 if(kind>.5&&kind<1.5){vec3 e=normalize(L);vec2 q=e.xy*(acos(clamp(e.z,-1.,1.))/max(length(e.xy),1e-4))/3.1416;float cx=cos(gaze.x),sx=sin(gaze.x),cy=cos(gaze.y),sy=sin(gaze.y);vec3 r=vec3(e.x*cx-e.z*sx,e.y,e.z*cx+e.x*sx);r=vec3(r.x,r.y*cy-r.z*sy,r.z*cy+r.y*sy);
  vec2 g=r.xy*(acos(clamp(r.z,-1.,1.))/max(length(r.xy),1e-4))/3.1416;c=length(q)<.235?vec3(.955,.925,.895):texture2D(map,clamp(q+.5,.01,.99)).rgb;float k=1.+open*.28;if(length(g)*k<.217)c=texture2D(map,g*k+.5).rgb;c*=1.16;}
 vec3 low=normalize(vec3(-.12,-.52,.84)),key=normalize(vec3(-.45,.42,.80));
 float a=planes(dot(n,low)*.85+.10,b),k=planes(dot(n,key)*.80+.16,b2);
 vec3 lit=vec3(.25,.18,.33)+vec3(.60,.55,.48)*k+vec3(.52,.32,.13)*a*(.72+.28*flick);
 float d=distance(P,fire);float up=smoothstep(2.3,.35,d+(b-.5)*.5);
 if(shade>.5){lit*=mix(vec3(.50,.36,.40),vec3(1.),smoothstep(-1.10,-.70,L.y+(b-.5)*.22));float s=smoothstep(.10,.66,L.y+(b-.5)*.34+n.z*.10);lit*=mix(vec3(1.),vec3(.50,.36,.44),s*(1.-open*.8));lit+=vec3(1.1,.5,.14)*open*smoothstep(-.1,.9,L.y)*.5;}
 else if(kind<.5)lit+=vec3(.80,.46,.16)*up*(.75+.35*flick+flare*.4);
 float rim=pow(1.-clamp(n.z,0.,1.),2.2);lit+=vec3(.42,.50,1.05)*smoothstep(.30,.42,rim*(.55+.6*dot(n,normalize(vec3(-.9,.35,-.1))))+(b-.5)*.16)*.62;
 if(kind<.5&&shade<.5)lit+=vec3(.8,.5,.2)*smoothstep(.45,.55,rim*(.4+.7*dot(n,normalize(vec3(.8,.3,.1))))+(b2-.5)*.2)*.35;
 c*=lit;c=mix(c,c*c*1.25,.18);gl_FragColor=vec4(c,1.);}`;
const FLAT=`precision highp float;varying vec2 U;varying vec3 N,P,L;uniform sampler2D map;uniform float flick,shown;void main(){vec4 t=texture2D(map,U);if(t.a*shown<.35)discard;gl_FragColor=vec4(t.rgb*(1.05+.25*flick),1.);}`;
const FLAME=`precision highp float;varying vec2 U;varying vec3 N,P,L;uniform sampler2D brush;uniform float t,flare,lag;uniform vec3 hatp,hatn;
float nz(vec2 p){return texture2D(brush,p).r-.5;}
float tongue(vec2 p,float cx,float h,float w,float lean){float y=p.y/h;if(y>1.)return -1.;float wd=w*(1.-y)*(.74+2.7*max(y,0.));return (wd-abs(p.x-cx-lean*y*y))/w;}
void main(){vec2 p=vec2((U.x-.5)*5.6,U.y*4.4-.12);if(dot(P-hatp,hatn)<.13*p.x*p.x+(texture2D(brush,U*3.).r-.5)*.05)discard;float s=1.+flare*.42;p.y/=s;
 float g=smoothstep(-.1,.9,p.y);vec2 q=p;q.x+=nz(vec2(p.x*.22,p.y*.20-t*.42))*.52*g+nz(vec2(p.x*.5+.3,p.y*.5-t*.85))*.17*g+lag*p.y*p.y*.12;q.y+=nz(vec2(p.x*.4+.7,p.y*.12-t*.5))*.26*g;
 float f=max(tongue(q,0.,1.62,.80,.10*sin(t*3.)),max(tongue(q,-.60,1.10,.40,-.42),tongue(q,.62,1.00,.38,.44)));
 if(p.y<.0)f=min(f,(.88-abs(p.x))/.88+p.y*3.);
 float b=nz(vec2(p.x*.38,p.y*.125-t*.30))*.20+nz(vec2(p.x*.94,p.y*.39-t*.6))*.10;f+=b*.4;if(f<.015)discard;
 float k=f-p.y*.20+b*.8;vec3 c=vec3(.52,.07,.12);c=mix(c,vec3(.84,.17,.09),step(.07,f));c=mix(c,vec3(.95,.37,.09),step(.20,k));c=mix(c,vec3(1.,.62,.17),step(.40,k));c=mix(c,vec3(1.,.86,.46),step(.62,k));c=mix(c,vec3(1.,.96,.80),step(.86,k));
 gl_FragColor=vec4(c*(1.+b*.5),1.);}`;
// Kuwahara filter: averages the calmest of four neighbourhoods, which reads as flat dabs of paint
const PAINT=`precision highp float;varying vec2 U;uniform sampler2D tex;uniform vec2 px;uniform float rad;
void main(){vec4 sum=vec4(0.);float tw=0.;for(int q=0;q<4;q++){float a0=float(q)*1.5708+.5;vec2 dx=vec2(cos(a0),sin(a0)),dy=vec2(-dx.y,dx.x);vec4 m=vec4(0.);vec3 s=vec3(0.);
 for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec4 c=texture2D(tex,U+(dx*float(i)+dy*float(j))*px*rad);m+=c;s+=c.rgb*c.rgb;}
 m/=16.;s=abs(s/16.-m.rgb*m.rgb);float w=1./(1e-5+pow(s.r+s.g+s.b,3.)*4e4);sum+=m*w;tw+=w;}
 vec4 o=sum/tw;float a=smoothstep(.35,.65,o.a);gl_FragColor=vec4(o.a>.01?o.rgb/o.a*a:vec3(0.),a);}`;
let tex={},ready=false,failed=false;
if(gl){const ld=new T.TextureLoader();let left=0;for(const[k,f]of Object.entries({mallow:'mallow.webp',cone:'cone.webp',slab:'slab.webp',eye:'eye.webp',m0:'m0.webp',brush:'brush.png'})){left++;tex[k]=new T.Texture();const use=u=>ld.load(u,x=>{tex[k].image=x.image;tex[k].needsUpdate=true;if(!--left)ready=true},undefined,()=>{failed=true});
 fetch('art/'+f).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>use(URL.createObjectURL(b))).catch(()=>use('art/'+f));tex[k].colorSpace=T.NoColorSpace;if('mallow brush slab'.includes(k))tex[k].wrapS=tex[k].wrapT=T.RepeatWrapping}}
const quadCam=gl&&new T.OrthographicCamera(-1,1,1,-1,0,1);

function makeHead(cv,W,H,ox,oy){
 const c=cv.getContext('2d'),s={yaw:-.2,pit:-.05,gx:0,gy:0,look:[0,0],next:2,flare:0};let sparks=[],blink=2,vis=true;
 new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(cv);
 const spark=()=>sparks.push({x:(Math.random()-.5)*130,y:-130-Math.random()*70,vx:(Math.random()-.5)*60,vy:-80-Math.random()*120,l:1,r:2+Math.random()*4});
 const api={draw(){}};
 // no WebGL, or the textures never arrived: show a still painting of the head instead
 let stillOn=false;const showStill=()=>{if(stillOn)return;stillOn=true;const im=new Image();im.onload=()=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.drawImage(im,0,0,cv.width,cv.height)};im.src='art/still.webp'};
 if(!gl){showStill();return api}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera();cam.position.z=10;cam.matrixAutoUpdate=true;
 {const n=1,k=n/10/100;cam.projectionMatrix.makePerspective(-ox*k,(W-ox)*k,oy*k,-(H-oy)*k,n,30,T.WebGLCoordinateSystem);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
 const sh={brush:{value:tex.brush},fire:{value:new T.Vector3()},flick:{value:1},flare:{value:0},open:{value:0},gaze:{value:new T.Vector2()},t:{value:0},lag:{value:0},hatp:{value:new T.Vector3()},hatn:{value:new T.Vector3(0,1,0)}};
 const mat=(kind,map,tint=[1,1,1],shade=0)=>new T.ShaderMaterial({vertexShader:VERT,fragmentShader:LIGHT,uniforms:{...sh,map:{value:map||tex.brush},tint:{value:new T.Vector3(...tint)},kind:{value:kind},shade:{value:shade}}});
 const add=(g,m,p)=>{const o=new T.Mesh(g,m);(p||head).add(o);return o};
 const root=new T.Group(),head=new T.Group(),hat=new T.Group();scene.add(root);root.add(head);head.add(hat);hat.position.y=.74;
 const V=(a,b)=>new T.Vector2(a,b);
 // marshmallow
 const prof=[V(0,-1.13)];for(let i=0;i<=8;i++){const a=-Math.PI/2+i/8*Math.PI/2;prof.push(V(.70+Math.cos(a)*.25,-.87+Math.sin(a)*.25))}for(let i=1;i<9;i++){const y=mix(-.87,.56,i/9);prof.push(V(.95+.022*Math.sin(i*2.1),y))}for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;prof.push(V(.75+Math.cos(a)*.2,.56+Math.sin(a)*.2))}prof.push(V(0,.77));
 const body=new T.LatheGeometry(prof,56);{const p=body.attributes.position,u=body.attributes.uv;for(let i=0;i<p.count;i++){u.setXY(i,Math.atan2(p.getX(i),p.getZ(i))/TAU+.5,(p.getY(i)+1.13)/1.9)}for(let i=0;i<prof.length;i++)u.setX(56*prof.length+i,u.getX(56*prof.length+i));body.computeVertexNormals()}
 // keep the texture seam at the back
 {const p=body.attributes.position,u=body.attributes.uv,n=prof.length;for(let k=0;k<=56;k++)for(let i=0;i<n;i++)u.setX(k*n+i,k/56+.5)}
 add(body,mat(0,tex.mallow,[1,1,1],1));
 // mouth on a curved patch
 const mg=new T.CylinderGeometry(.972,.972,.86,24,1,true,-.46,.92),mouth=add(mg,new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FLAT,uniforms:{map:{value:tex.m0},flick:sh.flick,shown:{value:1}}}));mouth.position.y=-.55;
 // eyes, lids and half-rim glasses
 const eg=new T.SphereGeometry(.47,40,30),lg=new T.SphereGeometry(.488,32,16,0,TAU,0,Math.PI*.5),em=mat(1,tex.eye),lm=mat(3,null,[.76,.65,.56]),gm=mat(4,null,[.34,.19,.22]),gh=mat(4,null,[1.1,.72,.45]);
 const eyes=[-1,1].map(k=>{const g=new T.Group();g.position.set(k*.49,.14,.84);head.add(g);const ball=add(eg,em,g),lid=add(lg,lm,g);
  const rim=add(new T.TorusGeometry(.525,.040,10,40,Math.PI*1.04),gm,g);rim.rotation.z=Math.PI*.98;rim.position.z=.10;const hi=add(new T.TorusGeometry(.548,.014,6,30,Math.PI*.7),gh,g);hi.rotation.z=Math.PI*1.12;hi.position.z=.135;
  const arm=add(new T.BoxGeometry(.05,.075,1.0),gm,g);arm.position.set(k*.50,-.02,-.42);
  const gl1=add(new T.CircleGeometry(.062,14),new T.MeshBasicMaterial({color:0xffe6b0}),g);gl1.position.set(-.13,.17,.455);gl1.scale.y=1.25;return{g,ball,lid,gl1,k}});
 const br=add(new T.TorusGeometry(.115,.036,8,16,Math.PI),gm);br.position.set(0,.08,.97);
 // hat: worn rubber base plus cone
 const R=1.32,q=.26,shp=new T.Shape();shp.moveTo(-R+q,-R);shp.lineTo(R-q,-R);shp.quadraticCurveTo(R,-R,R,-R+q);shp.lineTo(R,R-q);shp.quadraticCurveTo(R,R,R-q,R);shp.lineTo(-R+q,R);shp.quadraticCurveTo(-R,R,-R,R-q);shp.lineTo(-R,-R+q);shp.quadraticCurveTo(-R,-R,-R+q,-R);
 const sg=new T.ExtrudeGeometry(shp,{depth:.13,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:2,curveSegments:6});sg.rotateX(-Math.PI/2);{const p=sg.attributes.position,u=sg.attributes.uv,N=sg.attributes.normal;for(let i=0;i<p.count;i++)Math.abs(N.getY(i))>.9?u.setXY(i,p.getX(i)/2.8+.5,p.getZ(i)/2.8+.5):u.setXY(i,.5+(p.getX(i)+p.getZ(i))*.12,.45+p.getY(i)*.3)}
 add(sg,mat(0,tex.slab),hat).position.y=.045;
 const cp=[V(.80,.18),V(.795,.24)];for(let i=1;i<=10;i++)cp.push(V(mix(.78,.16,i/10),mix(.28,2.50,i/10)));for(let i=1;i<=6;i++){const a=i/6*Math.PI/2;cp.push(V(Math.cos(a)*.155,2.52+Math.sin(a)*.12))}
 const cg=new T.LatheGeometry(cp,40);{const p=cg.attributes.position,u=cg.attributes.uv;for(let i=0;i<p.count;i++)u.setY(i,clamp((p.getY(i)-.18)/2.46,.01,.99))}
 add(cg,mat(0,tex.cone),hat);
 // flame
 const flame=add(new T.PlaneGeometry(5.6,4.4),new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FLAME,uniforms:sh}),root);flame.geometry.translate(0,2.08,0);
 const rt=new T.WebGLRenderTarget(4,4,{samples:4}),post=new T.ShaderMaterial({vertexShader:'varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:PAINT,uniforms:{tex:{value:rt.texture},px:{value:new T.Vector2()},rad:{value:1}},depthTest:false,blending:T.NoBlending}),qs=new T.Scene();qs.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
 const tmp=new T.Vector3();
 api.draw=(t,dt)=>{if(failed||stillOn){showStill();return}if(!vis||!ready)return;
  const b=cv.getBoundingClientRect(),d=clamp(devicePixelRatio||1,1.4,1.75)*b.width/W,w=Math.round(W*d),h=Math.round(H*d);if(!w)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;rt.setSize(w,h);post.uniforms.px.value.set(1/w,1/h);post.uniforms.rad.value=Math.max(.6,d)}
  if(gl.domElement.width<w||gl.domElement.height<h)gl.setSize(Math.max(w,gl.domElement.width),Math.max(h,gl.domElement.height),false);
  // the head stays put; every few seconds the eyes pick somewhere new to look
  if(!still&&(s.next-=dt)<0){const away=s.look[0]===0&&s.look[1]===0;s.look=away||Math.random()<.35?[(Math.random()<.5?-1:1)*(.45+Math.random()*.55),Math.random()*1.3-.75]:[0,0];s.next=s.look[0]?.8+Math.random()*1.5:2.2+Math.random()*3.2;if(Math.random()<.35)blink=0}
  const e2=1-Math.exp(-dt*16);s.gx+=(s.look[0]-s.gx)*e2;s.gy+=(s.look[1]-s.gy)*e2;
  
  s.flare=Math.max(s.flare*Math.exp(-dt*2.4),ptr.speed);blink-=dt;if(blink<-.13)blink=2+Math.random()*3.5;
  if(!still&&Math.random()<dt*(4+s.flare*34))spark();
  root.position.y=-1.1;head.position.y=flame.userData.y=1.1;head.rotation.set(s.pit,s.yaw,-s.yaw*.06,'YXZ');
  tmp.set(0,.90,0).applyEuler(head.rotation);flame.position.set(tmp.x,tmp.y+1.1,tmp.z+.84);
  sh.hatp.value.set(tmp.x,tmp.y+1.1-1.1,tmp.z);sh.hatn.value.set(0,1,0).applyEuler(head.rotation);const tk=still?.6:Math.floor(t*14)/14;sh.t.value=tk;sh.flick.value=still?.8:.55+.45*noise(t*7);sh.flare.value=s.flare;sh.lag.value=still?0:Math.sin(t*.8)*.12;sh.fire.value.set(tmp.x,tmp.y+.75,tmp.z+.35);
  sh.gaze.value.set(s.gx*.52,-s.gy*.40);
  const lid=blink<0?1:0;for(const{g,lid:l,gl1}of eyes){l.visible=lid>.02;l.rotation.x=mix(-.95,1.25,lid);gl1.visible=lid<.7;gl1.position.x=-.12+s.gx*.10;gl1.position.y=.16-s.gy*.09;gl1.position.z=Math.sqrt(.225-gl1.position.x**2-gl1.position.y**2)+.012;gl1.lookAt(tmp.copy(gl1.position).multiplyScalar(4).applyMatrix4(g.matrixWorld))}
  gl.setRenderTarget(rt);gl.setViewport(0,0,w,h);gl.setClearColor(0,0);gl.clear();gl.render(scene,cam);
  gl.setRenderTarget(null);const pr=gl.getPixelRatio();gl.setViewport(0,0,w/pr,h/pr);gl.clear();gl.render(qs,quadCam);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.drawImage(gl.domElement,0,gl.domElement.height-h,w,h,0,0,w,h);
  c.setTransform(d,0,0,d,ox*d,oy*d);sparks=sparks.filter(z=>{z.l-=dt*.8;z.x+=(z.vx+Math.sin(t*4+z.r*9)*30)*dt;z.y+=z.vy*dt;z.vy+=40*dt;if(z.l<=0)return false;c.save();c.translate(z.x,z.y);c.rotate(Math.atan2(z.vy,z.vx+Math.sin(t*4+z.r*9)*30));c.fillStyle=z.l>.55?'#ffdf94':z.l>.3?'#ff9a3c':'#c93a1c';c.beginPath();const r=z.r*z.l+.5;c.moveTo(-r*2.2,0);c.lineTo(0,-r*.7);c.lineTo(r*1.4,0);c.lineTo(0,r*.6);c.fill();c.restore();return true});
 };return api}

// ---- Line the painted forest up with the fire
function place(){const im=$('scene'),b=$('hero').getBoundingClientRect(),h=$('head').getBoundingClientRect(),u=h.width/640,ax=h.left-b.left+320*u,ay=h.top-b.top+588*u,W=b.width,H=b.height;
 const w=Math.max(1734*u,ax/.637,(W-ax)/.363,ay/.8602*2,(H-ay)/.1398*2)+2;im.style.width=w+'px';im.style.height=w/2+'px';im.style.transform=`translate(${ax-w*.637}px,${ay-w*.4301}px)`;
 $('glow').style.left=ax+'px';$('glow').style.top=h.top-b.top+300*u+'px'}

// ---- Falling leaves and drifts
const lc=$('leaves'),lx=lc.getContext('2d'),fall=[0,1,2,3].map(i=>{const m=new Image();m.src=`art/leaf${i}.webp`;return m});let lw=0,lh=0;
const drops=Array.from({length:innerWidth<700?12:22},(_,i)=>({x:Math.random(),y:Math.random(),s:.2+Math.random()*.26,k:i%4,a:Math.random()*TAU,p:Math.random()*TAU,vx:0,vy:0}));
const stamp=(c,k)=>{const m=fall[k];if(m.complete&&m.naturalWidth)c.drawImage(m,-55,-55)};
function piles(){document.querySelectorAll('.pile').forEach((v,k)=>{const q=Math.min(devicePixelRatio||1,2),W=v.clientWidth,H=v.clientHeight;v.width=W*q;v.height=H*q;const c=v.getContext('2d');c.scale(q,q);let n=k*999+5;const r=()=>hash(n++*1.37),N=Math.round(W/2.6);
 for(let i=0;i<N;i++){const x=r()*W,h=(H-26)*(.18+.82*noise(x/170+k*9)),y=H+8-(1-i/N*.75)*r()*h*1.05;c.save();c.translate(x,y);c.rotate(r()*TAU);const z=.26+r()*.3;c.scale(z,z*(.5+r()*.5));stamp(c,[0,3,0,1,3,2][Math.floor(r()*6)]);c.restore()}
 c.globalCompositeOperation='source-atop';const g=c.createLinearGradient(0,0,0,H);g.addColorStop(.2,'#2a0c2400');g.addColorStop(1,'#2a0c2478');c.fillStyle=g;c.fillRect(0,0,W,H)})}
function size(){const q=Math.min(devicePixelRatio||1,2);lw=lc.clientWidth;lh=lc.clientHeight;lc.width=lw*q;lc.height=lh*q;lx.setTransform(q,0,0,q,0,0);drops.forEach(d=>{if(!d.set){d.x*=lw;d.y*=lh;d.set=1}else if(d.x>lw+40)d.x=Math.random()*lw});place();piles()}
function leavesStep(t,dt){lx.clearRect(0,0,lw,lh);for(const d of drops){if(!still){const dx=d.x-ptr.x,dy=d.y-ptr.y,m=Math.hypot(dx,dy);if(m<130&&ptr.speed>.05){d.vx+=dx/(m+1)*ptr.speed*900*dt;d.vy+=dy/(m+1)*ptr.speed*700*dt}
  d.vx*=Math.exp(-dt*1.6);d.vy*=Math.exp(-dt*1.6);d.x+=(Math.sin(t*.9+d.p)*34+12+d.vx)*dt;d.y+=(26+d.s*150+d.vy)*dt;d.a+=(Math.sin(t*1.3+d.p)*1.1+d.vx*.01)*dt;if(d.y>lh+30){d.y=-30;d.x=Math.random()*lw}if(d.x>lw+40)d.x=-30;if(d.x<-40)d.x=lw+30}
  lx.save();lx.translate(d.x,d.y);lx.rotate(d.a);lx.scale(d.s,d.s*(.45+.55*Math.abs(Math.cos(t*1.1*(still?0:1)+d.p))));stamp(lx,d.k);lx.restore()}}

// ---- Put it together
const head=makeHead($('head'),640,720,320,492);

// ---- Pressing a button or sign tips its cone over a little and back
if(!still)addEventListener('pointerdown',e=>{const k=e.target.closest('a,button,.sign')?.querySelectorAll(':scope>.cone')||[];for(const c of k){c.classList.remove('tilt');void c.offsetWidth;c.classList.add('tilt')}});
let prev=0;
function tick(ms){const t=ms/1000,dt=Math.min(.05,t-prev||.016);prev=t;ptr.speed*=Math.exp(-dt*4);leavesStep(t,dt);
 head.draw(t,dt);
 if(!still)$('glow').style.transform=`scale(${(.96+.06*noise(t*5)+ptr.speed*.14).toFixed(3)})`;requestAnimationFrame(tick)}
size();let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,120)});fall.forEach(m=>m.addEventListener('load',piles));document.fonts?.ready.then(place);requestAnimationFrame(tick);
}
