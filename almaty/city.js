// City detail layer: mesh builder, vehicles, people, doors, near-field building details.
const colCache=new Map();
function rgb(h){let c=colCache.get(h);if(!c){const q=new THREE.Color(h);c=[q.r,q.g,q.b];colCache.set(h,c)}return c}
// Small mesh builder: convex pieces are merged into one vertex-coloured geometry.
const glassTints=new Set(['#7fa3b0','#8fb3bf','#5d7c8a','#6f8f9b','#7f9aa3','#8fb0bb','#a9d3ea','#8fb4c0','#9ed0e4','#22343f']);
function gmat(){return shared.gl||(shared.gl=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.05,metalness:.15,envMapIntensity:1.4}))}
class Geo{
 constructor(){this.p=[];this.n=[];this.c=[];this.ox=this.oy=this.oz=0;this.s=0;this.k=1}
 at(x=0,y=0,z=0,ry=0){this.ox=x;this.oy=y;this.oz=z;this.s=Math.sin(ry);this.k=Math.cos(ry);return this}
 face(pts,color,cx,cy,cz){
  const a=pts[0],b=pts[1],d=pts[2];let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;
  let flip=nx*(a[0]-cx)+ny*(a[1]-cy)+nz*(a[2]-cz)<0;if(flip){nx=-nx;ny=-ny;nz=-nz}
  const {s,k,ox,oy,oz}=this,c=rgb(color),wx=nx*k+nz*s,wz=-nx*s+nz*k;
  for(let i=1;i<pts.length-1;i++){const t=flip?[pts[0],pts[i+1],pts[i]]:[pts[0],pts[i],pts[i+1]];
   for(const q of t){this.p.push(ox+q[0]*k+q[2]*s,oy+q[1],oz-q[0]*s+q[2]*k);this.n.push(wx,ny,wz);this.c.push(c[0],c[1],c[2])}}
 }
 box(w,h,d,color,x=0,y=0,z=0){if(glassTints.has(color)&&!this.raw){const q=this.gl||(this.gl=Object.assign(new Geo(),{raw:true}));q.ox=this.ox;q.oy=this.oy;q.oz=this.oz;q.s=this.s;q.k=this.k;q.box(w,h,d,'#26343c',x,y,z);return this}const a=x-w/2,b=x+w/2,e=y-h/2,f=y+h/2,g=z-d/2,i=z+d/2;
  this.face([[a,e,i],[b,e,i],[b,f,i],[a,f,i]],color,x,y,z);this.face([[a,e,g],[b,e,g],[b,f,g],[a,f,g]],color,x,y,z);
  this.face([[a,e,g],[a,e,i],[a,f,i],[a,f,g]],color,x,y,z);this.face([[b,e,g],[b,e,i],[b,f,i],[b,f,g]],color,x,y,z);
  this.face([[a,f,g],[b,f,g],[b,f,i],[a,f,i]],color,x,y,z);this.face([[a,e,g],[b,e,g],[b,e,i],[a,e,i]],color,x,y,z);return this}
 // profile: convex [z,y] outline extruded along x; hw(y) = half width
 prism(pr,hw,color){let cz=0,cy=0;for(const q of pr){cz+=q[0]/pr.length;cy+=q[1]/pr.length}const L=pr.map(q=>[-hw(q[1]),q[1],q[0]]),R=pr.map(q=>[hw(q[1]),q[1],q[0]]);
  this.face(L,color,0,cy,cz);this.face(R,color,0,cy,cz);for(let i=0;i<pr.length;i++){const j=(i+1)%pr.length;this.face([L[i],R[i],R[j],L[j]],color,0,cy,cz)}return this}
 cyl(r,r2,h,color,x=0,y=0,z=0,seg=8,axis='y'){const A=[],B=[],m=(u,v,t)=>axis==='y'?[x+u,y+t,z+v]:axis==='x'?[x+t,y+u,z+v]:[x+u,y+v,z+t];
  for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a);A.push(m(c*r,s*r,-h/2));B.push(m(c*r2,s*r2,h/2))}
  this.face(A,color,x,y,z);if(r2>.001)this.face(B,color,x,y,z);for(let i=0;i<seg;i++){const j=(i+1)%seg;this.face(r2>.001?[A[i],A[j],B[j],B[i]]:[A[i],A[j],B[j]],color,x,y,z)}return this}
 ball(r,color,x=0,y=0,z=0,ys=1,seg=8,rows=5){const P=(i,j)=>{const a=j/rows*Math.PI,b=i/seg*Math.PI*2;return[x+Math.sin(a)*Math.cos(b)*r,y+Math.cos(a)*r*ys,z+Math.sin(a)*Math.sin(b)*r]};
  for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const f=j===0?[P(0,0),P(i,1),P(i+1,1)]:j===rows-1?[P(i,j),P(i+1,j),P(0,rows)]:[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];this.face(f,color,x,y,z)}return this}
 get empty(){return !this.p.length}
 meshes(){const o=[];if(this.p.length)o.push(new THREE.Mesh(this.build(),vmat()));if(this.gl)o.push(new THREE.Mesh(this.gl.build(),gmat()));for(const m of o)m.castShadow=m.receiveShadow=true;return o}
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}
}
const shared={};
function blob(w,d){if(!shared.bm){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,8,32,32,32);r.addColorStop(0,'#000000b0');r.addColorStop(.55,'#00000070');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,64,64);shared.bm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false});shared.bg=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)}
 const m=new THREE.Mesh(shared.bg,shared.bm);m.scale.set(w,1,d);m.position.y=.165;m.renderOrder=1;m.userData.shared=true;return m}
// Free only what belongs to one object; shared meshes stay in memory.
function freeTree(o){o.traverse(m=>{if(m.isSkinnedMesh){m.skeleton.dispose();return}if(m.userData.shared||m.isScene)return;m.geometry?.dispose();for(const k of [].concat(m.material||[])){if(k===shared.v||k===shared.p||k===shared.gl||k===shared.bm||k===mat.water||k.userData.keep)continue;k.map?.dispose();k.dispose()}})}
function drop(o){if(!o)return;o.userData.dead=true;o.parent?.remove(o);freeTree(o)}
function board(text,bg,fg,w,h,font=56){const c=document.createElement('canvas');c.width=512;c.height=Math.max(32,Math.round(512*h/w));const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;let f=Math.min(font,c.height*.62);g.font='bold '+f+'px system-ui';while(g.measureText(text).width>480&&f>14){f-=2;g.font='bold '+f+'px system-ui'}g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,c.height/2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}))}

/* ---------- vehicles (front looks at +z) ---------- */
const carSpec={sedan:{n:'Седан',v:1},suv:{n:'Кроссовер',v:.98},boxy:{n:'Внедорожник',v:1.02},police:{n:'Полицейский внедорожник',v:1.18},taxi:{n:'Такси',v:1},van:{n:'Микроавтобус',v:.85},hatch:{n:'Хэтчбек',v:.95},pickup:{n:'Пикап',v:.95},sport:{n:'Спорткар',v:1.4},moto:{n:'Мотоцикл',v:1.25},fire:{n:'Пожарная машина',v:.9},bus:{n:'Автобус',v:.7},heli:{n:'Вертолёт',v:1}};
const carGeos=new Map();
function wheels(g,xs,zs,r,w,rim='#aab2b6'){for(const z of zs)for(const s of [-1,1]){g.cyl(r,r,w,'#191c1e',s*xs,r,z,14,'x');g.cyl(r*.62,r*.62,w+.03,rim,s*xs,r,z,10,'x');g.cyl(r*.2,r*.2,w+.06,'#4b5154',s*xs,r,z,6,'x')}}
function carGeo(kind,color){
 const key=kind+color;if(carGeos.has(key))return carGeos.get(key);const g=new Geo().at(0,.12,0),dark='#1b2226',glass='#22343f',red='#c22a2a',lamp='#f3f6e8';
 if(kind==='boxy'||kind==='police'||kind==='fire'&&false){
  g.prism([[-2.2,.5],[2.12,.5],[2.2,.62],[2.2,1.08],[2.1,1.16],[-2.2,1.16]],()=>.9,color);
  g.prism([[.72,1.14],[.5,1.93],[-2.12,1.95],[-2.2,1.14]],y=>.9-(y-1.14)*.11,color);
  g.box(1.5,.05,2.5,color,0,1.97,-.82);
  g.box(1.42,.52,.05,glass,0,1.52,.66);
  for(const s of [-1,1]){for(const [z,l] of [[.12,.72],[-.72,.78],[-1.62,.8]])g.box(.03,.46,l,glass,s*.865,1.54,z);
   g.box(.05,.035,4.2,'#2b3134',s*.915,.82,-.05);g.box(.16,.09,1.9,dark,s*.98,.42,-.1);
   for(const z of [1.36,-1.42]){g.box(.12,.1,1.02,dark,s*.95,.9,z);g.box(.12,.34,.1,dark,s*.95,.72,z+.5);g.box(.12,.34,.1,dark,s*.95,.72,z-.5)}
   g.box(.22,.2,.12,dark,s*1.06,1.28,.62);for(const z of [-.22,-1.14])g.box(.03,.05,.16,'#99a1a4',s*.912,1.02,z);
   g.cyl(.17,.17,.06,lamp,s*.63,.86,2.21,14,'z');g.box(.16,.09,.24,'#e59a35',s*.72,1.2,1.92);
   g.box(.36,.12,.05,red,s*.66,.74,-2.22);g.box(.012,.9,.02,dark,s*.905,1.05,-.3);g.box(.012,.9,.02,dark,s*.905,1.05,-1.16)}
  g.box(.8,.3,.05,'#20272a',0,.86,2.21);for(let i=0;i<4;i++)g.box(.74,.025,.03,'#8b9396',0,.76+i*.07,2.24);
  g.box(1.86,.2,.22,dark,0,.52,2.24);g.box(1.86,.18,.18,dark,0,.52,-2.26);g.box(1.2,.42,.04,glass,0,1.56,-2.165);
  g.cyl(.38,.38,.2,dark,.05,1.12,-2.32,16,'z');g.cyl(.3,.3,.04,'#2f373a',.05,1.12,-2.43,16,'z');
  g.box(.5,.12,.03,'#eef0ec',0,.56,2.36);g.box(.5,.12,.03,'#eef0ec',0,.56,-2.36);wheels(g,.86,[1.36,-1.42],.4,.27,kind==='police'?'#30373a':'#9ca4a8');
  if(kind==='police'){for(const s of [-1,1]){g.box(.012,.15,4.36,'#35c4bf',s*.918,1.06,0);g.box(.02,.05,.9,'#cfd6d8',s*.985,.41,-.1)}g.box(1.8,.15,.012,'#35c4bf',0,1.06,-2.208);g.box(.3,.1,.3,'#d5dadd',0,2.02,.02);g.box(1.05,.1,.24,'#c32323',0,2.09,.02);g.cyl(.17,.17,.02,'#dcc27a',.92,.86,-.72,14,'x').cyl(.17,.17,.02,'#dcc27a',-.92,.86,-.72,14,'x')}
 }else if(kind==='fire'){
  g.box(2.4,1.1,7.6,'#c62f28',0,1.15,0);g.box(2.4,1.3,2,'#c62f28',0,2.25,2.8);g.box(2.2,.75,.06,glass,0,2.4,3.82);g.box(2.42,.7,1.2,glass,0,2.45,2.95);g.box(2.36,1.35,5.2,'#d0d5d4',0,2.35,-1.1);g.box(2.42,.16,7.62,'#f3efe2',0,1.35,0);for(let i=0;i<4;i++)g.box(2.4,1,.05,'#8f989a',0,2.35,-3.4+i*1.3);
  g.box(.7,.1,6.4,'#aeb5b6',0,3.25,-.6);for(let i=0;i<12;i++)g.box(.66,.05,.06,'#6c7476',0,3.33,-3.6+i*.55);g.box(1.6,.18,.3,'#2d6fd0',0,3,3.2);g.box(2.4,.25,.3,'#e9e9e2',0,.7,3.85);for(const s of [-1,1])g.box(.4,.2,.05,lamp,s*.8,1,3.86);wheels(g,1.08,[2.6,-2.3],.52,.34);
 }else if(kind==='van'){
  g.prism([[-2.7,.4],[2.6,.4],[2.72,.85],[2.35,1.15],[1.75,2.2],[-2.7,2.3]],y=>y>1.9?.88:.97,color);g.box(1.6,.72,.05,glass,0,1.62,2.08);for(const s of [-1,1]){g.box(.03,.62,1,glass,s*.965,1.62,1.2);g.box(.03,.62,2.9,glass,s*.965,1.62,-1);g.box(.35,.2,.05,lamp,s*.7,.86,2.68);g.box(.14,.5,.05,red,s*.86,1.1,-2.72);g.box(.012,1.5,.03,dark,s*.978,1.2,.6);g.box(.2,.25,.1,dark,s*1.08,1.4,1.95)}g.box(1.5,.6,.04,glass,0,1.7,-2.7);g.box(1.9,.2,.2,dark,0,.5,2.7);g.box(.5,.12,.03,'#eef0ec',0,.6,2.82);wheels(g,.88,[1.75,-1.7],.36,.24);
 }else{
  const S={sedan:{h:0,b:[[-2.3,.3],[2.25,.3],[2.33,.52],[2.24,.74],[.95,.93],[-1.75,.98],[-2.32,.86]],c:[[1.05,.9],[.2,1.4],[-1,1.42],[-1.9,.95]],w:[1.42,-1.4],r:.33},
   hatch:{h:.05,b:[[-1.95,.32],[2,.32],[2.08,.55],[1.96,.8],[.95,.96],[-1.92,1],[-2,.8]],c:[[1.1,.93],[.35,1.46],[-1.45,1.48],[-1.95,.98]],w:[1.28,-1.28],r:.33},
   suv:{h:.12,b:[[-2.3,.42],[2.25,.42],[2.33,.68],[2.24,.96],[1.05,1.12],[-2.28,1.14],[-2.34,.9]],c:[[1.15,1.08],[.35,1.68],[-1.75,1.7],[-2.26,1.12]],w:[1.42,-1.42],r:.39},
   pickup:{h:.12,b:[[-2.6,.45],[2.3,.45],[2.4,.7],[2.3,1],[1.05,1.12],[-2.6,1.1]],c:[[1.15,1.08],[.45,1.75],[-.75,1.77],[-.95,1.1]],w:[1.5,-1.6],r:.4},
   sport:{h:-.05,b:[[-2.2,.22],[2.25,.22],[2.32,.38],[2.1,.6],[.9,.8],[-1.6,.88],[-2.24,.84]],c:[[1.05,.76],[.1,1.16],[-.8,1.17],[-1.8,.86]],w:[1.42,-1.38],r:.34}}[kind==='taxi'?'sedan':kind]||null;
  const k=S||{h:0,b:[[-2.3,.3],[2.3,.3],[2.3,.9],[-2.3,.9]],c:[[1,.9],[.2,1.4],[-1,1.4],[-1.9,.9]],w:[1.4,-1.4],r:.33};
  const y0=k.c[0][1],y1=k.c[1][1],hw=y=>.8-(y-y0)/(y1-y0)*.17;
  g.prism(k.b,y=>y<k.b[0][1]+.1?.84:.91,color);g.prism(k.c,hw,glass);
  g.prism([[k.c[1][0]+.04,y1-.03],[k.c[1][0]-.05,y1+.05],[k.c[2][0]+.08,y1+.06],[k.c[2][0]-.05,y1-.02]],()=>.645,color);
  const mid=(k.c[1][0]+k.c[2][0])/2;g.prism([[mid+.07,y0],[mid+.05,y1],[mid-.05,y1],[mid-.07,y0]],y=>hw(y)+.012,color);
  const f=k.b.reduce((a,q)=>Math.max(a,q[0]),-9),b=k.b.reduce((a,q)=>Math.min(a,q[0]),9),ly=k.b[2][1];
  for(const s of [-1,1]){g.box(.46,.13,.12,lamp,s*.62,ly+.06,f-.07);g.box(.48,.13,.08,red,s*.62,y0-.13,b+.01);g.box(.16,.13,.1,color,s*.94,y0+.07,k.c[0][0]-.28);g.box(.02,.04,.17,'#c4cacc',s*.913,y0-.13,mid-.25);g.box(.02,.04,.17,'#c4cacc',s*.913,y0-.13,mid+.72);g.box(.012,.45,.02,dark,s*.913,y0-.3,mid);g.box(.012,.45,.02,dark,s*.913,y0-.3,mid+.95);g.box(.03,.1,2.1,dark,s*.88,k.b[0][1]+.06,0);for(const z of k.w)g.cyl(k.r+.07,k.r+.07,.05,'#14181a',s*.893,k.r,z,14,'x')}
  g.box(.95,.15,.06,'#1a2023',0,ly-.02,f);g.box(1.7,.1,.1,dark,0,k.b[0][1]+.06,f-.04);g.box(1.7,.1,.1,dark,0,k.b[0][1]+.06,b+.04);g.box(.5,.11,.03,'#eef0ec',0,ly-.14,f+.02);g.box(.5,.11,.03,'#eef0ec',0,ly+.08,b-.02);
  if(kind==='pickup')g.box(1.55,.04,1.45,dark,0,1.13,-1.78);
  if(kind==='sport'){g.box(1.6,.05,.3,dark,0,1.08,-2);for(const s of [-1,1])g.box(.06,.22,.12,dark,s*.6,.97,-2)}
  if(kind==='suv')for(const s of [-1,1])g.box(.05,.05,1.9,'#aab2b4',s*.6,y1+.1,-.7);
  if(kind==='taxi'){g.box(.62,.17,.24,'#fff4b0',0,1.55,-.3);for(const s of [-1,1])for(let i=0;i<14;i++)g.box(.012,.09,.13,i%2?'#1a1a1a':'#f4f2e6',s*.915,.72,-1.2+i*.17)}
  wheels(g,.82,k.w,k.r,.22);
 }
 const geo=g.build();carGeos.set(key,geo);return geo;
}
function vehicle(color,kind='sedan'){
 if(kind==='moto')return motoModel();if(kind==='heli')return helicopterModel();if(kind==='bus')return makeBus('');
 if(kind==='police')color='#0c0e10';if(kind==='taxi')color='#e2a90f';if(!carSpec[kind])kind='sedan';if(kind==='sport')return hdSport(color);if(kind!=='fire')return hdVehicle(color,kind);
 const g=new THREE.Group(),m=new THREE.Mesh(carGeo(kind,color),pmat());m.userData.shared=true;m.castShadow=m.receiveShadow=true;g.add(m);g.userData.kind=kind;g.userData.color=color;return g}
function taxiCar(){return vehicle('#e9b62f','taxi')}
function sportModel(color='#d8501f'){return vehicle(color,'sport')}

/* ---------- people ---------- */
/* ---------- what is inside each building ---------- */
const kindInfo={cafe:{t:'Кафе',bg:'#5b3a26',fg:'#fff1d6',aw:'#8d5a35'},grocery:{t:'Магазин',bg:'#1f7a45',fg:'#fff',aw:'#2f9a5b'},clothes:{t:'Одежда',bg:'#23262b',fg:'#f3e6d0',aw:'#3a3f47'},tech:{t:'Электроника',bg:'#20507f',fg:'#fff',aw:'#2d6ca9'},salon:{t:'Салон красоты',bg:'#8b4a72',fg:'#fff',aw:'#b06a96'},pickup:{t:'Пункт выдачи',bg:'#5a3fb0',fg:'#fff',aw:'#7358cc'},goods:{t:'Магазин',bg:'#96561f',fg:'#fff',aw:'#bb7436'},pawn:{t:'Ломбард',bg:'#a88220',fg:'#221a06',aw:'#c29c38'},pharmacy:{t:'Аптека',bg:'#1c8a5a',fg:'#fff',aw:'#37ad7a'},bank:{t:'Банк',bg:'#1c5f56',fg:'#fff',aw:'#2b7f73'},clinic:{t:'Поликлиника',bg:'#e8eef0',fg:'#b03232',aw:'#9fb7bf'},gym:{t:'Спортзал',bg:'#b0341f',fg:'#fff',aw:'#d04e36'},school:{t:'Школа',bg:'#24478a',fg:'#fff',aw:'#3b62ad'},police:{t:'Полиция',bg:'#14181b',fg:'#4fd6d1',aw:'#35c4bf'},fire:{t:'Пожарная часть',bg:'#b8261f',fg:'#fff',aw:'#d5423a'},mall:{t:'Торговый центр',bg:'#2f3a68',fg:'#fff',aw:'#46559a'},fuel:{t:'АЗС',bg:'#1d5c7c',fg:'#fff',aw:'#2f7da5'},studio:{t:'Киностудия',bg:'#2c2c2c',fg:'#f3cf6b',aw:'#444'},office:{t:'Офис',bg:'#3d4a52',fg:'#fff',aw:'#5b6a73'},home:{t:'Дом'},block:{t:'Подъезд'},garage:{t:'Гараж'}};
function placeType(name,kind){const n=name.toLowerCase();
 if(/kulikov|paul$|taste me|пекарн|бисквит|чайный|coffee|кофе|кафе|dino's|аксай нан|беккер/.test(n))return'cafe';if(/mega |mega$|торговый дом|рынок/.test(n))return'mall';if(kind==='school')return'school';if(kind==='fuel')return'fuel';if(kind==='clothes'||/трикотаж|adam style|li-ning|спортмастер/.test(n))return'clothes';if(/beauty|салон|brow|nail|борода|lokon|spa|карина|mirra/.test(n))return'salon';if(/technodom|ispace|mechta|kcell|freedom mobile|bork/.test(n))return'tech';if(/ozon|wildberries|flip/.test(n))return'pickup';if(/ломбард/.test(n))return'pawn';return kind==='grocery'?'grocery':kind==='studio'?'studio':'goods'}
const doorsByCell=new Set(),dCells=new Map();let bType=new Map(),bPoi=new Map(),bDoorCache=new Map(),doorFacing=new Map(),bCells=new Map(),sCells=new Map(),policeHQ=[],baseHouse=-1,homePos=null;
function edgesOf(i){const p=W.buildings[i][1],out=[];for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.6)continue;let nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inside(mx+nx*.25,mz+nz*.25,p)){nx=-nx;nz=-nz}out.push({a,b,len,nx,nz,mx,mz})}return out}
function doorAt(e,s,type,name,i){const x=e.a[0]+(e.b[0]-e.a[0])*s/e.len,z=e.a[1]+(e.b[1]-e.a[1])*s/e.len;return{x,z,nx:e.nx,nz:e.nz,yaw:Math.atan2(e.nx,e.nz),y:height(x+e.nx*.5,z+e.nz*.5),type,name,b:i,seed:i*7+Math.round(s)}}
function typeOfBuilding(i){if(bType.has(i))return bType.get(i);const [h,p,house]=W.buildings[i],ar=area(p);return{type:house?(ar<26?'garage':'home'):ar<30?'garage':h>=8.5?'block':ar>420?'office':'home',name:''}}
// Main doors of a building, computed on demand. Apartment blocks get one per entrance.
function doorsOf(i){let r=bDoorCache.get(i);if(r)return r;const es=edgesOf(i),info=typeOfBuilding(i),face=doorFacing.get(i);let best=null,bs=1e9;
 for(const e of es){let q=nearest(e.mx+e.nx*2,e.mz+e.nz*2,true,1),s=(q?Math.min(q.d,80):80)-Math.min(e.len,22)*.6;if(e.len<1.8)s+=60;if(blocked(e.mx+e.nx*1.6,e.mz+e.nz*1.6))s+=120;if(face)s=-(e.nx*face[0]+e.nz*face[1])*100-e.len*.1;if(s<bs){bs=s;best=e}}
 r=[];if(best){const n=info.type==='block'?Math.max(1,Math.min(6,Math.round(best.len/15))):1;for(let k=0;k<n;k++)r.push(doorAt(best,best.len*(k+.5)/n,info.type,info.name||(info.type==='block'?'Подъезд '+(k+1):''),i));r.edge=best}
 for(const q of bPoi.get(i)||[])if(!r.some(o=>!o.poi&&Math.hypot(o.x-q.x,o.z-q.z)<2.5&&(o.type=q.type,o.name=q.name,o.poi=true)))r.push(q);
 bDoorCache.set(i,r);return r}
function buildingsNear(x,z,r){const out=new Set();for(let a=Math.floor((x-r)/80);a<=Math.floor((x+r)/80);a++)for(let b=Math.floor((z-r)/80);b<=Math.floor((z+r)/80);b++)for(const q of collisionGrid.get(a+','+b)||[])if(q.i>=0&&x>q.bx[0]-r&&x<q.bx[1]+r&&z>q.bx[2]-r&&z<q.bx[3]+r)out.add(q.i);return out}
function doorNear(x,z,r=3){let best=null,bd=r;for(const i of buildingsNear(x,z,r+1))for(const d of doorsOf(i)){const q=Math.hypot(d.x+d.nx*.6-x,d.z+d.nz*.6-z);if(q<bd){bd=q;best=d}}return best&&{door:best,d:bd}}
function attachPoi(name,type,x,z,opt={}){
 // Find the footprint this place belongs to, then put its own door on the closest wall.
 let bi=-1,bd=1e9;for(const i of buildingsNear(x,z,opt.r||45)){const [h,p]=W.buildings[i];let d=inside(x,z,p)?0:Math.min(...edgesOf(i).map(e=>segDist(x,z,e.a,e.b)));if(type==='school'||type==='mall')d-=Math.min(area(p),4000)*.02;if(W.buildings[i][2]&&type!=='home')d+=8;if(d<bd){bd=d;bi=i}}
 if(bi<0){const q=nearest(x,z,true,2);let px=x,pz=z;if(q&&q.d<q.s.w/2+5){const sx=(x-q.x)||1,sz=(z-q.z)||0,l=Math.hypot(sx,sz);px=q.x+sx/l*(q.s.w/2+6);pz=q.z+sz/l*(q.s.w/2+6)}
  if(blocked(px,pz))return null;const p=[[px-3.6,pz-3],[px+3.6,pz-3],[px+3.6,pz+3],[px-3.6,pz+3]];W.buildings.push([3.6,p,0,0]);bi=W.buildings.length-1;addBuilding(3.6,p,0,5000+bi);cellAdd(bCells,px,pz,bi);bType.set(bi,{type,name});return{x:px,z:pz,b:bi}}
 if(['school','mall','police','fire','clinic'].includes(type)&&!bType.has(bi)){bType.set(bi,{type,name});return{x,z,b:bi}}
 let be=null,ed=1e9;for(const e of edgesOf(bi)){if(e.len<3)continue;const d=segDist(x,z,e.a,e.b);if(d<ed&&!blocked(e.mx+e.nx*1.6,e.mz+e.nz*1.6)){ed=d;be=e}}if(!be)return null;
 const t=clamp(((x-be.a[0])*(be.b[0]-be.a[0])+(z-be.a[1])*(be.b[1]-be.a[1]))/be.len,1.5,Math.max(1.5,be.len-1.5)),list=bPoi.get(bi)||[];
 for(const o of [0,6.5,-6.5,13,-13,19.5,-19.5]){const s=t+o;if(s<1.4||s>be.len-1.4&&o)continue;const d=doorAt(be,s,type,name,bi);d.poi=true;if(list.some(q=>Math.hypot(q.x-d.x,q.z-d.z)<5.5))continue;list.push(d);bPoi.set(bi,list);return{x:d.x+d.nx*1.5,z:d.z+d.nz*1.5,b:bi,door:d}}
 return null}
function segDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function cellAdd(m,x,z,v){const k=Math.floor(x/100)+','+Math.floor(z/100);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(v)}
// Services missing in the source map. They are placed by the game, not real addresses.
const extraPlaces=[['Участковый пункт полиции','police',43.1652,76.9003],['Участковый пункт полиции','police',43.1957,76.9062],['Полиция · Нур Алатау','police',43.1832,76.9012],['Полиция · Баганашыл','police',43.1838,76.9135],['Пожарная часть','fire',43.1938,76.9038],['Пожарная часть · Нур Алатау','fire',43.1716,76.8985],['Кофейня «Казахфильм»','cafe',43.1949,76.9055],['Кофейня на Нуртазиной','cafe',43.1622,76.8995],['Кофейня «Двор»','cafe',43.1648,76.8983],['Кофейня «Аль-Фараби»','cafe',43.1992,76.8942],['Кафе «Нур Алатау»','cafe',43.1842,76.9002],['Кафе «Баганашыл»','cafe',43.1853,76.9125],['Донерная','cafe',43.1963,76.9032],['Столовая','cafe',43.1928,76.9058],['Чайхана','cafe',43.1756,76.8979],['Аптека','pharmacy',43.1951,76.9041],['Аптека','pharmacy',43.1632,76.9002],['Аптека','pharmacy',43.1845,76.9018],['Банк','bank',43.1968,76.9046],['Банк','bank',43.2012,76.8968],['Поликлиника','clinic',43.1942,76.9079],['Поликлиника','clinic',43.1795,76.8984],['Спортзал','gym',43.1955,76.9028],['Спортзал','gym',43.1712,76.8993],['Продукты «У дома»','grocery',43.1643,76.8999]];
let cityPlaces=[];
function cityInit(){ // after roads and the base are indexed
 luxInit();natureInit();landmarks();
 W.buildings.forEach((b,i)=>{const c=br(b[1]);cellAdd(bCells,c[0],c[1],i)});
 for(const s of roadLookup)cellAdd(sCells,(s.a[0]+s.d[0])/2,(s.a[1]+s.d[1])/2,s);
 const add=(name,type,x,z,real)=>{const r=attachPoi(name,type,x,z);if(!r)return;cityPlaces.push({x:r.x,z:r.z,b:r.b,door:r.door,name,kind:type,real})};
 for(const s of W.localPlaces||[]){if(/детский дом/i.test(s.name))continue;const q=xy(s.lat,s.lon);add(s.name,placeType(s.name,s.kind),q.x,q.z,true)}
 for(const a of W.areas){if(a[0]==='poi_area'&&['kindergarten','college','school'].includes(a[1])&&a[2]&&!/детский дом/i.test(a[2])&&!cityPlaces.some(c=>c.name===a[2])){const c=br(a[4]);add(a[2],'school',c[0],c[1],true)}}
 for(const [n,t,la,lo] of extraPlaces){const q=xy(la,lo);add(n,t,q.x,q.z,false)}
 for(const c of cityPlaces){if(!c.door){const d=doorsOf(c.b)[0];if(d){c.door=d;c.x=d.x+d.nx*2;c.z=d.z+d.nz*2;c.yaw=d.yaw}}}
 W.buildings.forEach((b,i)=>{if(bPoi.has(i)||bType.has(i)||area(b[1])>4000){doorsByCell.add(i);for(const d of doorsOf(i))cellAdd(dCells,d.x,d.z,d)}});
 for(const s of luxShops)cityPlaces.push({x:s.x,z:s.z,b:s.b,door:doorsOf(s.b)[0],name:s.name,kind:'lux',real:false});
 policeHQ=cityPlaces.filter(c=>c.kind==='police');yardTrees();
}
function createCityPOI(){cityPOI=cityPlaces.map(c=>({...c}));busStops=[];for(const [cat,p,name] of W.points){if(cat!=='bus_stop')continue;const [x,z]=p;busStops.push({x,z,name:name||'Остановка',kind:'bus'})}}

/* ---------- near-field details ---------- */
const cells=new Map();let parked=[],nearT=0;
function nearStep(p,time,all=false){
 if(renderer.isFallback)return;if(!all&&time-nearT<.12)return;nearT=time;const R=215,cx=Math.floor(p.x/100),cz=Math.floor(p.z/100);let todo=[];
 for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++){const d=Math.hypot((i+.5)*100-p.x,(j+.5)*100-p.z);if(d<R+40&&!cells.has(i+','+j))todo.push([d,i,j])}
 todo.sort((a,b)=>a[0]-b[0]);for(const [,i,j] of todo.slice(0,all?99:1))buildCell(i,j);
 for(const [k,c] of cells)if(Math.hypot(c.x-p.x,c.z-p.z)>R+150){drop(c.g);cells.delete(k);parked=parked.filter(q=>{if(q.cell!==k||q===controlledCar||q.used)return true;drop(q.mesh);return false})}
 parked=parked.filter(q=>{if(q.used&&q!==controlledCar&&Math.hypot(q.mesh.position.x-p.x,q.mesh.position.z-p.z)>500){drop(q.mesh);return false}return true})}
function buildCell(i,j){const k=i+','+j,g=new Geo(),L=leafSet(),grp=new THREE.Group(),cell={x:(i+.5)*100,z:(j+.5)*100,g:grp};cells.set(k,cell);
 for(const b of bCells.get(k)||[])decorate(b,g,grp);for(const d of dCells.get(k)||[])doorDetail(d,g,grp);natureCell(k,g,L,grp);streetLife(k,g,L);landmarkCell(k,g);yardCell(k,g,L);
 for(const s of sCells.get(k)||[]){const veh=isVehicle(s.t);if(!veh||s.bridge)continue;const dx=(s.d[0]-s.a[0])/s.len,dz=(s.d[1]-s.a[1])/s.len,main=s.w>=5;const sd=Math.abs(Math.floor(s.a[0]*7+s.a[1]*13));
  if(main)for(let t=9;t<s.len;t+=27)for(const side of [1,-1]){const o=s.w/2+(side>0?1.5:2.3),tt=t+(side>0?0:13);if(tt>s.len)continue;const x=s.a[0]+dx*tt-dz*o*side,z=s.a[1]+dz*tt+dx*o*side;if(blocked(x,z))continue;const q=nearest(x,z,true,0);if(q&&q.d<q.s.w/2+.6)continue;const y=height(x,z);
   if(side>0){g.at(x,y,z,Math.atan2(dz,-dx));g.cyl(.09,.06,6.4,'#5f696c',0,3.2,0,6);g.box(.09,.07,1.7,'#5f696c',0,6.35,.75);g.box(.2,.1,.6,'#e9e6cf',0,6.3,1.5);{const a=Math.atan2(dz,-dx);(cell.lamps||(cell.lamps=[])).push([x+Math.sin(a)*1.5,y+6.25,z+Math.cos(a)*1.5])}}}
  if(!s.name&&s.len>12||s.t==='residential'&&s.len>18){const t=rnd(sd+3);if(t<.34&&parked.length<46){const tt=s.len*(.3+t),o=s.w/2+.7,x=s.a[0]+dx*tt-dz*o,z=s.a[1]+dz*tt+dx*o;if(!blocked(x,z)&&!blocked(x+dx*2,z+dz*2)&&!blocked(x-dx*2,z-dz*2))park(x,z,Math.atan2(dx,dz),k,sd)}}}
 if(homePos&&Math.floor(homePos.x/100)===i&&Math.floor(homePos.z/100)===j)baseYard(g,k,L);

 for(let n=0;n<150;n++){const a=rnd(i*91+j*17+n*1.31),b=rnd(i*13+j*57+n*2.17),x=(i+a)*100,z=(j+b)*100;if(blocked(x,z))continue;const q=nearest(x,z,false,0);if(q&&q.d<q.s.w/2+.7)continue;if(homePos&&Math.abs(x-homePos.x-19)<21&&Math.abs(z-homePos.z)<30)continue;const s=.35+rnd(n+i)*.5,y=height(x,z);for(const o of [0,1.05,2.1])L.T.card(x,y+s*.42,z,s*2,s,o+a*3,0,0,1,0,.8+b*.35)}
 cell.walls=g.walls;if(g.lamps)(cell.lamps||(cell.lamps=[])).push(...g.lamps);if(!g.empty||g.gl)grp.add(...g.meshes());addLeaves(grp,L);scene.add(grp)}
const carPaint=['#e9eaea','#1d2226','#8f979b','#b9bfc2','#28425f','#7c2424','#4f5a4b','#c8b99a','#d9d9d4','#3a3f44'];
function park(x,z,ry,cell,sd,kind,color){kind=kind||['sedan','suv','hatch','sedan','boxy','van','suv','pickup'][Math.floor(rnd(sd+5)*8)];color=color||carPaint[Math.floor(rnd(sd+8)*carPaint.length)];const o={mesh:vehicle(color,kind),yaw:ry,cell,parked:true};scene.add(o.mesh);setPos(o.mesh,x,z,ry);parked.push(o);return o}
function windowsRow(){}
function signOn(grp,d,text,info,w){const m=board(text,info.bg,info.fg,w,.72);m.position.set(d.x+d.nx*.5,d.y+3.25,d.z+d.nz*.5);m.rotation.y=d.yaw;grp.add(m)}
function decorate(i,g,grp){
 const [h,p]=W.buildings[i],es=edgesOf(i),info=typeOfBuilding(i),doors=doorsOf(i),base=Math.max(...p.map(v=>height(...v))),roof=base+h,ar=area(p),blockish=h>=8.5&&!W.buildings[i][2],sd=i*3.7;
 const wk=W.buildings[i][3]===undefined||i<W.buildings.length?wallKind(h,p,W.buildings[i][2],i):'house',trim=['#ddd8cb','#c9b89d','#b8bfc0','#e6e0d2'][Math.floor(rnd(sd)*4)],pan=['#cdd6d8','#d9c7a4','#b9c9b5','#c7a995','#dfe3e2'][Math.floor(rnd(sd+2)*5)];
 for(const e of es){const ry=Math.atan2(e.nx,e.nz),sx=Math.sign((e.b[0]-e.a[0])*Math.cos(ry)-(e.b[1]-e.a[1])*Math.sin(ry))||1,ga=height(...e.a),gb=height(...e.b),gy=(ga+gb)/2,F=Math.max(1,Math.round(h/3.2));
  g.at(e.mx,0,e.mz,ry);g.box(e.len+.24,.3,.36,trim,0,roof-.02,.06);
  if(e.len<2.4||info.type==='lux')continue;
  if(blockish){g.box(e.len,.62,.1,'#8b8d89',0,Math.min(ga,gb)+.2,.03);const bays=Math.floor(e.len/3.5);
   if(bays*F<400)for(let b=0;b<bays;b++){const x=((b+.5)*3.5-e.len/2)*sx,t=rnd(sd+b*5.1+e.mx);for(let f=1;f<F;f++){const y=gy+f*(roof-gy)/(h/3.2);if(y>roof-1.8)break;
     if(b%4===1||b%4===2&&t>.4){g.box(2.9,.14,1.05,'#a9aaa5',x,y+.12,.5);g.box(2.9,.95,.07,pan,x,y+.66,1);g.box(.07,.95,1,pan,x-1.42,y+.66,.5);g.box(.07,.95,1,pan,x+1.42,y+.66,.5);if(rnd(sd+b*3+f*7)>.45){g.box(2.84,1.15,.05,'#5d7c8a',x,y+1.72,.98);for(const o of [-1.4,-.47,.47,1.4])g.box(.06,1.15,.08,'#e9ebe8',x+o,y+1.72,1);g.box(2.95,.08,1.08,'#a9aaa5',x,y+2.34,.5)}}
     else{windowTrim(g,x,y-.15,(roof-gy)/(h/3.2)/3.2,wk,sd+b+f);if(rnd(sd+b*11+f*3)>.86){g.box(.85,.55,.32,'#e4e7e6',x+1.35,y+.55,.2);g.cyl(.2,.2,.03,'#7b8486',x+1.35,y+.55,.37,8,'z')}}}}}
  else if(e.len>4&&info.type!=='garage'){const bays=Math.floor(e.len/3.5);for(let b=0;b<bays&&b<14;b++){const x=((b+.5)*3.5-e.len/2)*sx;for(let f=0;f<F;f++){const st=(roof-gy)/(h/3.2),y=gy-.15+f*st;if(y+2.5*st/3.2>roof)break;windowTrim(g,x,y,st/3.2,wk,sd+b*3+f)}}
   g.cyl(.06,.06,h,'#9aa1a2',e.len/2*sx-.25,gy+h/2,.1,6)}}
 if((blockish||ar>260)&&!W.buildings[i][2]&&info.type!=='garage')roofKit(i,g,h,p,roof,ar,sd);
 const c=br(p);if(blockish){g.at(c[0],roof,c[1],Math.atan2(es[0]?.nx||0,es[0]?.nz||1));g.box(3.2,2.3,3,'#a5a69f',0,1.15,0);g.box(.9,1.9,.08,'#5c6669',0,.98,1.52);g.cyl(.03,.03,3.4,'#6d7577',1.2,3.8,0,4);for(const y of [4.4,4.9,5.3])g.box(1.1,.03,.03,'#6d7577',1.2,y,0)}
 else if(info.type==='home'&&ar>45){g.at(c[0],roof,c[1],0);g.box(.55,1.7,.55,'#8e5b46',1.3,.9,.6);g.box(.7,.12,.7,'#6c4838',1.3,1.8,.6)}
 else if(ar>300){g.at(c[0],roof,c[1],0);g.box(2,1,1.4,'#c2c7c7',-1.6,.5,0);g.cyl(.5,.5,.3,'#6e787a',1.8,.2,.4,10)}
 if(!doorsByCell.has(i))for(const d of doors)doorDetail(d,g,grp)}
function doorDetail(d,g,grp){if(d.type==='lux')return luxFront(d,g,grp);const t=d.type,I=kindInfo[t]||kindInfo.goods;g.at(d.x,d.y,d.z,d.yaw);
 if(t==='garage'){g.box(2.9,2.4,.1,'#79837f',0,1.25,.06);for(let k=0;k<7;k++)g.box(2.8,.04,.06,'#a6adaa',0,.3+k*.32,.13);g.box(3.1,.14,.2,'#4b5557',0,2.52,.08);g.box(.3,.06,.08,'#d8dcda',0,.8,.17);return}
 if(t==='home'){g.box(1.5,.26,1.3,'#a9a49a',0,.1,.65);g.box(1.16,2.2,.1,'#efe9dc',0,1.32,.05);g.box(.96,2.02,.1,['#6b4a33','#3d5a52','#7a3d33','#48525c'][d.b%4],0,1.26,.09);g.box(.5,.5,.03,'#6f8f9b',0,1.75,.15);g.box(.05,.12,.08,'#d8c27c',.36,1.2,.17);g.box(1.9,.1,1.4,'#7f6455',0,2.6,.7);for(const s of [-.85,.85])g.box(.09,2.4,.09,'#e6dfd0',s,1.35,1.3);g.box(.14,.22,.12,'#ffeab0',.75,2.05,.1);return}
 if(t==='block'){g.box(3,.3,1.9,'#9c9d98',0,.08,.95);g.box(3.2,.18,2.1,'#7d8382',0,2.75,1);for(const s of [-1.4,1.4])g.box(.14,2.7,.14,'#8c9290',s,1.35,1.8);g.box(1.5,2.3,.1,'#c8c9c4',0,1.32,.05);g.box(1.24,2.1,.1,'#4d3f38',0,1.24,.1);g.box(.35,.8,.03,'#7f9aa3',.25,1.7,.16);g.box(.2,.3,.05,'#c8cdce',-.95,1.45,.1);g.box(.3,.12,.18,'#fff0bd',0,2.55,.2);for(const s of [-1,1]){g.box(1.5,.08,.42,'#8a6243',s*2.7,.5,1.4);g.box(1.5,.42,.06,'#8a6243',s*2.7,.82,1.18);g.box(.08,.5,.4,'#4d5355',s*2.7-.6,.25,1.4);g.box(.08,.5,.4,'#4d5355',s*2.7+.6,.25,1.4)}g.cyl(.2,.17,.6,'#55615f',1.75,.3,2.1,8);return}
 const W0=t==='school'||t==='clinic'||t==='office'?3.4:t==='mall'?9:5.2;
 g.box(W0+.2,.22,1.5,'#b3b1a8',0,.05,.75);
 if(t==='fire'){for(const s of [-1,1]){const x=s*4.1;g.box(3.7,3.5,.12,'#b8261f',x,1.8,.08);for(let k=0;k<5;k++)g.box(3.5,.05,.05,'#d8635c',x,.5+k*.65,.16);g.box(3,.5,.04,'#8fb0bb',x,2.6,.17)}}
 g.box(W0+.12,2.75,.08,'#2a3236',0,1.45,.05);const n=Math.round(W0/1.3);for(let k=0;k<n;k++){const x=(k+.5)/n*W0-W0/2;if(Math.abs(x)<.75)continue;g.box(W0/n-.12,2.2,.06,'#7fa3b0',x,1.5,.1);g.box(W0/n-.12,.3,.07,'#46525a',x,.28,.11)}
 g.box(1.5,2.45,.07,'#dfe3e2',0,1.36,.11);for(const s of [-.37,.37])g.box(.66,2.2,.06,'#8fb3bf',s,1.32,.15);for(const s of [-.1,.1])g.box(.04,.7,.07,'#30383c',s,1.3,.2);
 g.box(W0+.5,.1,1.3,I.aw,0,2.86,.65);g.box(W0+.5,.28,.06,I.aw,0,2.72,1.3);
 signOn(grp,d,d.name||I.t,I,Math.min(W0+.6,t==='mall'?9:5.6));
 if(t==='cafe'){for(const s of [-1,1]){const x=s*4.1;g.cyl(.5,.5,.05,'#d9c8a8',x,.8,1.7,12);g.cyl(.05,.05,.8,'#555d60',x,.4,1.7,6);for(const q of [-.8,.8]){g.box(.42,.06,.42,'#8a5f3f',x+q,.5,1.7);g.box(.06,.5,.42,'#8a5f3f',x+q*1.25,.75,1.7);g.box(.05,.5,.05,'#555d60',x+q,.25,1.7)}g.cyl(.03,.03,2.5,'#c9cdcd',x,1.3,1.7,6);g.cyl(1.35,.03,.45,s>0?'#b9583e':'#e8dcc0',x,2.55,1.7,8)}g.box(.6,.95,.06,'#3a2a20',2.2,.5,1.9)}
 if(t==='police'){for(const s of [-1,1])g.box(.24,.24,.24,'#35c4bf',s*1.1,2.55,.35);g.cyl(.05,.04,6,'#c9cfd1',3.6,3,2,6);g.box(1.5,.9,.03,'#2fb3c4',4.4,5.4,2)}
 if(t==='school'){g.cyl(.05,.04,6,'#c9cfd1',3.4,3,2.5,6);g.box(1.5,.9,.03,'#2fb3c4',4.2,5.4,2.5);for(const s of [-1,1])g.box(1.8,.5,.6,'#7f9a5c',s*3.2,.25,1)}
 if(t==='grocery'||t==='goods'){g.box(1.4,.5,.5,'#a4683a',W0/2+.9,.3,.5);for(let k=0;k<3;k++)g.box(.4,.16,.42,['#d6552f','#e0ad33','#6fa03e'][k],W0/2+.45+k*.45,.62,.5)}
 if(t==='pharmacy'||t==='clinic'){g.box(.6,.18,.12,'#22a867',W0/2+.7,2.9,.4);g.box(.18,.6,.12,'#22a867',W0/2+.7,2.9,.4)}}
// Yard behind Nurtazina 1: playground, benches, drying lines, garage row clutter.
function baseYard(g,cell,L){const {x:hx,z:hz}=homePos,put=(x,z,r=0)=>{g.at(hx+x,height(hx+x,hz+z)+.13,hz+z,r);return g};
 g.at();for(let x=11.5;x<29;x+=2.5)for(let z=-27;z<28;z+=2.5){const X=hx+x,Z=hz+z,q=(u,v)=>[X+u,height(X+u,Z+v)+.1,Z+v];g.face([q(0,0),q(2.5,0),q(2.5,2.5),q(0,2.5)],(x<12)?'#7f9b5c':(x+z)%5?'#8c8f8c':'#868a87',X,-999,Z)}
 for(let z=-19;z<28;z+=6.25){const X=hx+23.2,Z=hz+z;for(const s of [0])g.face([[X,height(X,Z)+.13,Z-.06],[X+5,height(X+5,Z)+.13,Z-.06],[X+5,height(X+5,Z)+.13,Z+.06],[X,height(X,Z)+.13,Z+.06]],'#e8e6da',X,-999,Z)}
 put(13.5,-19);g.box(7,.05,9,'#c9a46a');g.box(.12,2.3,.12,'#3f73a8',-2.4,1.15,2.5).box(.12,2.3,.12,'#3f73a8',.4,1.15,2.5).box(3,.12,.12,'#d9b23c',-1,2.3,2.5);for(const x of [-1.6,-.4]){g.box(.03,1.6,.03,'#777',x-.2,1.45,2.5).box(.03,1.6,.03,'#777',x+.2,1.45,2.5).box(.5,.06,.25,'#c0392b',x,.62,2.5)}
 g.box(1.1,1.5,1.1,'#d8b23a',1.8,.95,-2.6);g.box(1.3,.1,1.3,'#b8402f',1.8,2.5,-2.6);for(const a of [-.5,.5])for(const b of [-.5,.5])g.box(.08,2.5,.08,'#3f73a8',1.8+a,1.25,-2.6+b);g.face([[1.4,1.6,-2],[2.2,1.6,-2],[2.2,.2,.4],[1.4,.2,.4]],'#4a93c9',1.8,-9,-1);g.box(.05,.25,2.8,'#2f6f9f',1.38,.95,-.8).box(.05,.25,2.8,'#2f6f9f',2.22,.95,-.8);
 g.box(2.2,.25,2.2,'#8a5f3f',-1.8,.12,-2.6);g.box(1.9,.27,1.9,'#e6cf93',-1.8,.13,-2.6);
 for(const [x,z,r] of [[10.6,-8,1.57],[10.6,-2,1.57],[10.6,16,1.57],[18,-24,0]]){put(x,z,r);g.box(1.7,.07,.42,'#97683f',0,.48,0).box(1.7,.4,.06,'#97683f',0,.8,-.2).box(.08,.48,.4,'#454d50',-.65,.24,0).box(.08,.48,.4,'#454d50',.65,.24,0);g.cyl(.18,.15,.55,'#4b6a55',1.2,.28,0,8)}
 put(12.6,4.5);g.box(1.5,.08,.9,'#a37548',0,.78,0).box(.1,.78,.1,'#4d4d4d',-.5,.39,0).box(.1,.78,.1,'#4d4d4d',.5,.39,0).box(1.5,.07,.35,'#a37548',0,.46,.85).box(1.5,.07,.35,'#a37548',0,.46,-.85);
 put(17,25.5);for(let k=0;k<3;k++){g.box(1.1,1.1,1,'#2f7a4d',k*1.35,.6,0).box(1.14,.1,1.04,'#25633e',k*1.35,1.2,0)}g.box(5,1.7,.08,'#9aa39f',1.3,.9,.75);
 for(const z of [-24,-4,14,26])hdTree(g,L,hx+9.6,height(hx+9.6,hz+z),hz+z,rnd(z+50)*.7);
 for(const z of [-14,12]){put(21.5,z);g.cyl(.08,.06,5,'#5f696c',0,2.5,0,6);g.box(.5,.12,.5,'#f2ecc8',0,5,0)}
 put(25.6,-24.5);for(let k=0;k<4;k++)g.cyl(.34,.34,.22,'#1f2325',0,.11+k*.22,0,12);put(24.8,24.2);g.box(1.2,.8,.8,'#7a5b3d',0,.4,0).box(.8,.5,.6,'#9b7a52',.1,1.05,0);
 for(let z=-26;z<=27;z+=2.65){put(38.8,z,Math.PI/2);g.box(2.6,1.9,.06,'#8d9a97',0,1,0).box(.09,2.1,.09,'#5d6868',-1.3,1.05,0)}
 const sp=[];sp.forEach(([x,z,k,c],n)=>park(hx+x,hz+z,n%2?0:Math.PI,cell,n,k,c))}

/* ---------- landscape and facades ---------- */
let sky=null;
function makeBackdrop(){ // sky dome and the snowy ridge south of the city
 hdSky();
 const n=190,m=44,pos=[],col=[],idx=[],x0=-7600,x1=7600,z0=3300,z1=6900,no=(x,s)=>{let v=0,k=1;for(let o=0;o<5;o++){v+=Math.abs(Math.sin(x*k*.00073+s*1.7+o*2.1)+.5*Math.sin(x*k*.0017+o*5+s))/1.5/k;k*=1.95}return v};
 const eb=height(0,extent[1]/2-5);for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=j/m,x=lerp(x0,x1,i/n),z=lerp(z0,z1,u),edge=Math.max(0,Math.abs(x)-2000)/5600,rise=Math.pow(u,1.15),y=eb-60+rise*(1050+520*no(x,2))*(1-edge*.35)+Math.sin(u*3.14)*(210*(no(x+j*97,j*.31)-.8)+70*(no(x*4.1+j*400,j*.9)-.8));pos.push(x,y,z);const snow=clamp((y-eb-560-130*no(x*1.3,7))/210,0,1),c=new THREE.Color(u<.3?'#6d8a62':'#66796e').lerp(new THREE.Color('#7d8a92'),clamp(u*1.2-.2,0,1)).lerp(new THREE.Color('#f4f8fb'),snow).lerp(new THREE.Color('#b9cedb'),.2+.18*u);col.push(c.r,c.g,c.b)}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();const mm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,fog:false,side:THREE.DoubleSide});mm.envMapIntensity=.8;scene.add(new THREE.Mesh(g,mm))}

// real sills, hoods and frames in front of the windows drawn on the facade
function windowTrim(g,x,y,s,k,r){if(k==='glass'||k==='roof')return;const [w,h,b]=k==='wall'?[2.3,1.62,.82]:k==='brick'?[2.05,1.6,.84]:[1.65,1.5,.86],y0=y+b*s,y1=y+(b+h)*s,f=k==='brick'?'#e9e4d8':'#f2f0ea';g.box(w+.3,.07,.24,'#c9c6bd',x,y0-.03,.1);if(k!=='wall'){g.box(w+.34,.16,.13,f,x,y1+.07,.06);for(const q of [-1,1])g.box(.13,y1-y0,.1,f,x+q*(w/2+.07),(y0+y1)/2,.045);if(rnd(r)>.6)g.box(w+.46,.06,.2,'#d9d5ca',x,y1+.18,.09)}else g.box(w+.12,.06,.1,'#b5b3ac',x,y1+.03,.04)}
