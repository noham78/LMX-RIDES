// ville.js : la ville des Mureaux (décor, ciel, circulation) et le sol sur lequel roule la moto

import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const $=s=>document.querySelector(s);
// mode : 'conduite' ou 'garage' ; pos : la moto ; psi : son cap ; refY : hauteur de la moto, pour choisir entre dessus et dessous d'un pont
export const J={mode:'garage',pos:new THREE.Vector3,psi:0,u:0,refY:null,ombre:null};

const TOTAL=29932908;let recu=0;

const progres=()=>{const p=Math.min(1,recu/TOTAL);$('#barreV i').style.width=p*100+'%';$('#etat').textContent=p<1?`Chargement de la ville… ${Math.round(p*100)} %`:'Construction des rues…'};

async function lire(u){const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const rd=r.body.getReader(),c=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;c.push(value);n+=value.length;recu+=value.length;progres()}const o=new Uint8Array(n);let k=0;for(const x of c){o.set(x,k);k+=x.length}return o.buffer}

const ren=new THREE.WebGLRenderer({canvas:$('#vue'),antialias:true,powerPreference:'high-performance'});
let dpr=Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.7:2);ren.setPixelRatio(dpr);ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.15,9000);
let comp=null,beau=true;const taille=()=>{ren.setSize(innerWidth,innerHeight,false);comp?.setPixelRatio(dpr);comp?.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',taille);taille();

/* ---------- ciel et lumiere ---------- */
const H={jour:{haut:'#3f7fcf',mil:'#8fbbe4',bas:'#dbe6ea',sol:'#fff3dc',si:3.3,az:215,el:46,hc:'#bcd6f5',hs:'#8d8a72',hi:1.5,fog:'#c3d6e4',ff:.00020,em:0,exp:.92,halo:.5},
soir:{haut:'#34467f',mil:'#a07a9c',bas:'#ffb27a',sol:'#ffbd85',si:5.4,az:250,el:17,hc:'#b9b8dc',hs:'#94816f',hi:1.9,fog:'#dba78f',ff:.00024,em:.7,exp:1.0,halo:1.5},
nuit:{haut:'#070918',mil:'#1a1740',bas:'#5b3468',sol:'#8ea6ea',si:.55,az:150,el:48,hc:'#6a6ab4',hs:'#4a3c58',hi:2.4,fog:'#2b1f42',ff:.00036,em:1.9,exp:1.3,halo:.25}};
const cU={haut:{value:new THREE.Color},mil:{value:new THREE.Color},bas:{value:new THREE.Color},sol:{value:new THREE.Color},dir:{value:new THREE.Vector3},halo:{value:1},et:{value:0},fog:{value:new THREE.Color}};
const ciel=new THREE.Mesh(new THREE.SphereGeometry(7000,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:cU,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform vec3 haut,mil,bas,sol,dir,fog;uniform float halo,et;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(q);q=q*2.03+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(bas,mil,smoothstep(0.,.2,y));c=mix(c,haut,smoothstep(.14,.65,y));float s=max(dot(d,dir),0.);
vec2 u=d.xz/(y+.12);float k=smoothstep(.48,.78,fb(u*.9+4.))*smoothstep(.02,.16,y);vec3 nc=mix(mil*1.05,bas*1.1+sol*.12,smoothstep(.0,1.,s*.6+.35));c=mix(c,nc,k*.62);
c+=sol*halo*(pow(s,8.)*.16+pow(s,90.)*.4)+sol*smoothstep(.9994,.9998,s)*3.*(1.-k*.7);
if(et>0.){vec2 g=floor(d.xz/(y+.3)*160.);c+=et*step(.9975,h(g))*h(g+7.)*smoothstep(.05,.4,y)*(1.-k);}
c=mix(fog,c,smoothstep(-.01,.07,d.y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));ciel.frustumCulled=false;ciel.renderOrder=-1;sc.add(ciel);
const hemi=new THREE.HemisphereLight,sol=new THREE.DirectionalLight;sol.castShadow=true;sol.shadow.mapSize.set(4096,4096);sol.shadow.bias=-.00012;sol.shadow.normalBias=.05;{const q=sol.shadow.camera;q.left=q.bottom=-72;q.right=q.top=72;q.near=1;q.far=620;}sc.add(hemi,sol,sol.target);sc.fog=new THREE.FogExp2(0,.0002);
const pm=new THREE.PMREMGenerator(ren),cs=new THREE.Scene;let env,heure='soir';const lum=[],phares=[],lueurs=[];const surMoment=[];
/* phare de la moto */
const phare=new THREE.SpotLight(0xfff0d8,0,70,.52,.75,1.6);sc.add(phare,phare.target);
function moment(k){heure=k;const h=H[k];for(const c of['haut','mil','bas','sol','fog'])cU[c].value.set(h[c]);cU.halo.value=h.halo;cU.et.value=k=='nuit'?.8:0;
 const a=h.az*Math.PI/180,e=h.el*Math.PI/180;cU.dir.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));sol.color.set(h.sol);sol.intensity=h.si;hemi.color.set(h.hc);hemi.groundColor.set(h.hs);hemi.intensity=h.hi;sc.fog.color.set(h.fog);sc.fog.density=h.ff;ren.toneMappingExposure=h.exp;
 for(const m of lum)m.emissiveIntensity=h.em;for(const m of phares)m.emissiveIntensity=h.em*2.2;for(const m of lueurs)m.visible=h.em>0;for(const m of lueurs)m.material.opacity=k=='nuit'?.3:.05;
 const tm=ren.toneMapping;ren.toneMapping=THREE.NoToneMapping;cs.add(ciel);env?.dispose();env=pm.fromScene(cs,0,1,8000);sc.add(ciel);ren.toneMapping=tm;sc.environment=env.texture;sc.environmentIntensity=k=='nuit'?.5:.35;
 phare.intensity=k=='nuit'?110:k=='soir'?30:0;for(const f of surMoment)f(k,env.texture);sale=true}
let sale=true;

/* ---------- rendu cinema : occlusion ambiante, halo, etalonnage ---------- */
class Ombrage extends Pass{constructor(){super();this.m=new THREE.ShaderMaterial({uniforms:{t:{value:null},d:{value:null},pi:{value:new THREE.Matrix4},pj:{value:new THREE.Matrix4},r:{value:new THREE.Vector2},sat:{value:1},rayon:{value:1.6}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D t;uniform highp sampler2D d;uniform mat4 pi,pj;uniform vec2 r;uniform float sat,rayon;
vec3 P(vec2 q){vec4 v=pi*vec4(vec3(q,texture2D(d,q).r)*2.-1.,1.);return v.xyz/v.w;}
void main(){vec4 c=texture2D(t,u);for(int i=0;i<3;i++)if(isnan(c[i])||isinf(c[i]))c[i]=0.;c.rgb=min(max(c.rgb,0.),vec3(40.));vec3 p=P(u);float z=-p.z,ao=0.;if(z<420.){vec2 e=1./r;vec3 a=P(u+vec2(e.x,0.))-p,b=p-P(u-vec2(e.x,0.)),f=P(u+vec2(0.,e.y))-p,g=p-P(u-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(f.z)<abs(g.z)?f:g));
float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,R=max(rayon,z*.012),k=min(.12,R*pj[1][1]*.5/z);for(int i=0;i<12;i++){float s=(float(i)+.5)/12.,w=an+float(i)*2.39996;vec2 o=vec2(cos(w)*r.y/r.x,sin(w))*k*sqrt(s);vec3 v=P(u+o)-p;float l=length(v)+1e-4;ao+=max(0.,dot(n,v)/l-.09)*smoothstep(R*1.8,R*.3,l);}ao=clamp(ao/12.*2.6,0.,.78)*smoothstep(420.,220.,z);}
vec3 q=c.rgb*mix(vec3(1.),vec3(.16,.14,.20),ao);float L=dot(q,vec3(.2126,.7152,.0722));q=mix(vec3(L),q,sat);vec2 y=u-.5;q*=1.-dot(y,y)*.42;gl_FragColor=vec4(q,1.);}`,depthTest:false,depthWrite:false});this.q=new FullScreenQuad(this.m)}
 render(g,w,rd){const x=this.m.uniforms;x.t.value=rd.texture;x.d.value=rd.depthTexture;x.pi.value.copy(cam.projectionMatrixInverse);x.pj.value.copy(cam.projectionMatrix);x.r.value.set(rd.width,rd.height);g.setRenderTarget(this.renderToScreen?null:w);this.q.render(g)}}
const omb=new Ombrage,blo=new UnrealBloomPass(new THREE.Vector2(256,256),.2,.6,1);
{const c=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});comp=new EffectComposer(ren,c);comp.addPass(new RenderPass(sc,cam));comp.addPass(omb);comp.addPass(blo);comp.addPass(new OutputPass);taille()}

/* ---------- chargement ---------- */
const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),parse=b=>new Promise((o,k)=>gl.parse(b,'',o,k));
let D,Z,col,CW,CHh;const marche=[];
const vague=(()=>{const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),i=x.createImageData(n,n),h=(a,b)=>{let s=0;for(const [u,v,p,q] of[[1,2,0,1],[3,-1,1,.6],[-2,4,2,.5],[5,3,4,.3],[7,-6,5,.2]])s+=q*Math.sin((a*u+b*v)/n*6.2832+p);return s};for(let b=0;b<n;b++)for(let a=0;a<n;a++){const dx=(h(a+1,b)-h(a-1,b))*3,dy=(h(a,b+1)-h(a,b-1))*3;i.data.set([128+dx*60,128+dy*60,240,255],(b*n+a)*4)}x.putImageData(i,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const T=(x,z)=>{const a=Math.min(D.NX-1e-4,Math.max(0,(x+D.W/2)/D.cell)),b=Math.min(D.NY-1e-4,Math.max(0,(z+D.H/2)/D.cell)),i=a|0,j=b|0,u=a-i,v=b-j,w=D.NX+1,g=D.gz,p=j*w+i,A=g[p],B=g[p+1],C=g[p+w],E=g[p+w+1];return(u>=v?A+u*(B-A)+v*(E-B):A+v*(C-A)+u*(E-C))/100};
const bloque=(x,z)=>{const i=((x+D.W/2)/D.W*CW)|0,j=((z+D.H/2)/D.H*CHh)|0;return i<2||j<2||i>CW-3||j>CHh-3||col[(j*CW+i)*4]>127};

/* ---------- sol roulable : triangles des chaussées et des trottoirs rangés dans une grille, sinon le terrain ---------- */
let gT,gD,gI,gNx,gNz;const GC=5;
function indexer(){const v=new THREE.Vector3,L=[];let n=0;for(const o of marche){const g=o.geometry,p=g.attributes.position,I=g.index;n+=(I?I.count:p.count)/3;L.push([o,p,I])}
 gT=new Float32Array(n*9);let k=0;for(const [o,p,I] of L){const c=I?I.count:p.count,P=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z}
  for(let i=0;i<c;i+=3){for(let j=0;j<3;j++){const q=(I?I.getX(i+j):i+j)*3;gT[k*9+j*3]=P[q];gT[k*9+j*3+1]=P[q+1];gT[k*9+j*3+2]=P[q+2]}const a=k*9,ux=gT[a+3]-gT[a],uz=gT[a+5]-gT[a+2],wx=gT[a+6]-gT[a],wz=gT[a+8]-gT[a+2];if(Math.abs(ux*wz-uz*wx)>1e-4)k++}}
 gNx=Math.ceil(D.W/GC)+1;gNz=Math.ceil(D.H/GC)+1;const cel=(t,f)=>{const a=t*9,b=q=>Math.max(0,q),x0=b(Math.floor((Math.min(gT[a],gT[a+3],gT[a+6])+D.W/2)/GC)),x1=Math.min(gNx-1,Math.floor((Math.max(gT[a],gT[a+3],gT[a+6])+D.W/2)/GC)),z0=b(Math.floor((Math.min(gT[a+2],gT[a+5],gT[a+8])+D.H/2)/GC)),z1=Math.min(gNz-1,Math.floor((Math.max(gT[a+2],gT[a+5],gT[a+8])+D.H/2)/GC));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)f(z*gNx+x)};
 gD=new Uint32Array(gNx*gNz+1);for(let t=0;t<k;t++)cel(t,c=>gD[c+1]++);for(let i=0;i<gNx*gNz;i++)gD[i+1]+=gD[i];gI=new Uint32Array(gD[gNx*gNz]);const w=gD.slice();for(let t=0;t<k;t++)cel(t,c=>gI[w[c]++]=t)}
/** hauteur de la chaussée ou du trottoir sous (x,z), au plus à la hauteur max ; -Infinity s'il n'y en a pas */
function chaussee(x,z,max){const i=Math.floor((x+D.W/2)/GC),j=Math.floor((z+D.H/2)/GC);if(i<0||j<0||i>=gNx||j>=gNz)return-Infinity;const c=j*gNx+i;let h=-Infinity;for(let q=gD[c];q<gD[c+1];q++){const a=gI[q]*9,ax=gT[a],az=gT[a+2],ux=gT[a+3]-ax,uz=gT[a+5]-az,wx=gT[a+6]-ax,wz=gT[a+8]-az,px=x-ax,pz=z-az,d=ux*wz-uz*wx,s=(px*wz-pz*wx)/d,t=(ux*pz-uz*px)/d;if(s<-1e-4||t<-1e-4||s+t>1.0001)continue;const y=gT[a+1]+s*(gT[a+4]-gT[a+1])+t*(gT[a+7]-gT[a+1]);if(y>h&&y<=max)h=y}return h}
/** hauteur du sol : dessus ou dessous d'un pont selon la hauteur de la moto (J.refY) */
export function hauteur(x,z){const t=T(x,z),h=chaussee(x,z,J.refY==null?Infinity:J.refY+.1);return h>t?h:t}
/** adhérence : bitume 1, trottoir compris ; herbe et terre glissent */
export function adherence(x,z){const h=chaussee(x,z,J.refY==null?Infinity:J.refY+.1);if(h>T(x,z)-.5)return 1;const i=((x+D.W/2)/D.W*CW)|0,j=((z+D.H/2)/D.H*CHh)|0,k=(j*CW+i)*4;return col[k+2]>=30?.62:col[k+1]>127?.74:.96}
/** normale (vers l'extérieur) du mur le plus proche, d'après la carte des bâtiments */
export function normaleMur(x,z){let nx=0,nz=0;const p=D.W/CW;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if((a||b)&&bloque(x+a*p,z+b*p)){const d=1/(a*a+b*b);nx-=a*d;nz-=b*d}const l=Math.hypot(nx,nz);return l>.05?[nx/l,nz/l]:null}

/* ---------- obstacles : arbres, lampadaires, voitures garées ---------- */
const OB={},cle8=(x,z)=>Math.floor(x/8)*10007+Math.floor(z/8);let BV=[];
function obstacles(){BV=[0,1,2].map(i=>{const b=new THREE.Box3;for(const m of S['voiture'+i]){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox)}return b});const met=(x,z,o)=>(OB[cle8(x,z)]??=[]).push(o);
 for(const r of D.trees)met(r[0],-r[1],{x:r[0],z:-r[1],y:r[2],r:.2*r[4],h:4,q:'Choc contre un arbre'});for(const r of D.lamps)met(r[0],-r[1],{x:r[0],z:-r[1],y:r[2],r:.12,h:5,q:'Choc contre un lampadaire'});for(const r of D.cars)met(r[0],-r[1],{x:r[0],z:-r[1],y:r[2],a:r[3],b:BV[r[4]],q:'Choc contre une voiture garée'})}
/** contact entre le point (x,y,z) de rayon R et un obstacle : { n:[nx,nz], d:profondeur, q:raison, v:[vx,vz] } */
export function contact(x,y,z,R){let M=null;const voit=(o,vx,vz)=>{const c=Math.cos(o.a),s=Math.sin(o.a),dx=x-o.x,dz=z-o.z,l=dx*c-dz*s,t=dx*s+dz*c,b=o.b,ex=Math.min(l-b.min.x,b.max.x-l)+R,ez=Math.min(t-b.min.z,b.max.z-t)+R;if(ex<=0||ez<=0||y>o.y+b.max.y||y<o.y-1.5)return;let lx=0,lz=0,d;if(ex<ez){lx=l>(b.min.x+b.max.x)/2?1:-1;d=ex}else{lz=t>(b.min.z+b.max.z)/2?1:-1;d=ez}if(!M||d>M.d)M={n:[lx*c+lz*s,-lx*s+lz*c],d,q:o.q,v:[vx,vz]}};
 for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of OB[cle8(x+a*8,z+b*8)]||[]){if(o.b){voit(o,0,0);continue}const dx=x-o.x,dz=z-o.z,l=Math.hypot(dx,dz),d=o.r+R-l;if(d>0&&y<o.y+o.h&&y>o.y-1.5&&(!M||d>M.d))M={n:l>.001?[dx/l,dz/l]:[1,0],d,q:o.q,v:[0,0]}}
 for(const c of trafic)if(c.y3!==undefined&&Math.abs(c.x-x)<7&&Math.abs(-c.y-z)<7)voit({x:c.x,z:-c.y,y:c.y3,a:c.a,b:BV[c.t],q:'Choc avec une voiture'},Math.cos(c.a)*c.w,-Math.sin(c.a)*c.w);return M}


/* ---------- objets instancies ---------- */
const S={},O=new THREE.Object3D,CO=['#d9d9d6','#2a2c30','#8d9297','#f2f2ef','#7a1c22','#27426e','#55595c','#3e4a3c','#c9b48e'].map(c=>new THREE.Color(c));
function lot(nom,max,ombre=true){const L=S[nom].map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,max);i.frustumCulled=false;i.castShadow=ombre;i.receiveShadow=true;i.count=0;if(m.material.name=='carrosserie')i.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(max*3),3);sc.add(i);return i});L.n=0;L.max=max;return L}
const pose=(L,m,c)=>{if(L.n>=L.max)return;for(const i of L){i.setMatrixAt(L.n,m);if(c&&i.instanceColor)i.setColorAt(L.n,c)}L.n++},fin=L=>{for(const i of L){i.count=L.n;i.instanceMatrix.needsUpdate=true;if(i.instanceColor)i.instanceColor.needsUpdate=true}L.n=0};
let arb,arl,lam,voi,mob,halo;const mats={};const dirv=new THREE.Vector3;
function prepare(k,l,rot,ech){mats[k]=l.map(r=>{O.position.set(r[0],r[2],-r[1]);O.rotation.set(0,r[3],0);O.scale.setScalar(ech?r[4]:1);O.updateMatrix();return O.matrix.clone()})}
function trier(){cam.getWorldDirection(dirv);const c=cam.position,vol=c.y-T(c.x,c.z)>60,pr=vol?260:170,ch=Math.cos(cam.fov*Math.max(1,cam.aspect)*.0087+.35);
 const vu=(r,max)=>{const x=r[0]-c.x,z=-r[1]-c.z,y=r[2]-c.y,d=Math.hypot(x,y,z);if(d>max)return 0;if(d>90&&(x*dirv.x+y*dirv.y+z*dirv.z)<d*ch)return 0;return d};
 const gar=J.mode=='garage',loin=r=>!gar||(r[0]-J.pos.x)**2+(r[1]+J.pos.z)**2>49;D.trees.forEach((r,i)=>{const d=loin(r)&&vu(r,beau?1100:700);if(d)pose((d<pr?arb:arl)[r[5]],mats.a[i])});D.lamps.forEach((r,i)=>{if(vu(r,650))pose(lam[r[4]],mats.l[i])});D.cars.forEach((r,i)=>{if(loin(r)&&vu(r,420))pose(voi[r[4]],mats.v[i],CO[r[5]])});for(const L of[...arb,...arl,...lam,...voi])fin(L)}

/* ---------- brins d'herbe autour du joueur ---------- */
let herbe=null;const hp=new THREE.Vector3(1e9,0,0);
function planter(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<46;i++){const a=10+Math.random()*108,h=40+Math.random()*80,k=.7+Math.random()*.5;x.strokeStyle=`rgb(${150*k},${172*k},${92*k})`;x.lineWidth=2+Math.random()*3;x.beginPath();x.moveTo(a,128);x.quadraticCurveTo(a+(Math.random()-.5)*10,128-h*.6,a+(Math.random()-.5)*46,128-h);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const g=new THREE.BufferGeometry,P=[],U=[],N=[],I=[];for(let k=0;k<3;k++){const a=k*1.05,cx=Math.cos(a)*.36,cz=Math.sin(a)*.36,o=k*4;P.push(-cx,0,-cz,cx,0,cz,cx,.42,cz,-cx,.42,-cz);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(o,o+1,o+2,o,o+2,o+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
 const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.35,side:THREE.DoubleSide,roughness:1,envMapIntensity:.3});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};herbe=new THREE.InstancedMesh(g,m,9000);herbe.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(27000).fill(1),3);herbe.frustumCulled=false;herbe.receiveShadow=true;herbe.count=0;sc.add(herbe)}
const hz=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)};
function gazon(){const pos=J.pos;if(hp.distanceToSquared(pos)<9)return;hp.copy(pos);let n=0;const R=30,q=.62,i0=Math.floor((pos.x-R)/q),j0=Math.floor((pos.z-R)/q),N=Math.ceil(2*R/q);for(let a=0;a<N&&n<9000;a++)for(let b=0;b<N&&n<9000;b++){const i=i0+a,j=j0+b,x=(i+hz(i,j,1))*q,z=(j+hz(i,j,2))*q,d=Math.hypot(x-pos.x,z-pos.z);if(d>R||hz(i,j,3)<d/R*.6)continue;const u=((x+D.W/2)/D.W*CW)|0,v=((z+D.H/2)/D.H*CHh)|0;if(u<0||v<0||u>=CW||v>=CHh)continue;const kk=(v*CW+u)*4,cu=col[kk+2];if(cu<30&&col[kk+1]<128||cu>=30&&cu<128&&hz(i,j,6)>.4)continue;O.position.set(x,T(x,z)-.03,z);O.rotation.set(0,hz(i,j,4)*6.28,0);{const q=.55+hz(i,j,5)*.75;if(cu>128)O.scale.set(q,q*3.4,q);else if(cu>30)O.scale.set(q*.5,q*.38,q*.5);else O.scale.setScalar(q)}O.updateMatrix();herbe.instanceColor.setXYZ(n,cu>30&&cu<128?1.5:1,cu>30&&cu<128?1.12:1,cu>30&&cu<128?.8:1);herbe.setMatrixAt(n++,O.matrix)}herbe.count=n;herbe.instanceMatrix.needsUpdate=true;herbe.instanceColor.needsUpdate=true}

/* ---------- feux tricolores ---------- */
let lent_=null,cle='';const etat=(ph,t)=>{const u=(t+(ph?13:0))%26;return u<10?2:u<12.4?1:0};
function feux(t){if(!lent_){const g=new THREE.CircleGeometry(.115,16);lent_=[[6,.25,.12],[6,2.2,.1],[.2,5,1.6]].map(c=>{const m=new THREE.MeshBasicMaterial({color:new THREE.Color(...c),polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),i=new THREE.InstancedMesh(g,m,D.feux.length);i.frustumCulled=false;sc.add(i);return i})}
 const k=etat(0,t)+'-'+etat(1,t);if(k==cle)return;cle=k;const n=[0,0,0];for(const [x,y,z,a,ph] of D.feux){const e=etat(ph,t);O.position.set(x,z-.32*e,-y);O.rotation.set(0,Math.atan2(Math.cos(a),-Math.sin(a)),0);O.scale.setScalar(1);O.updateMatrix();lent_[e].setMatrixAt(n[e]++,O.matrix)}lent_.forEach((L,i)=>{L.count=n[i];L.instanceMatrix.needsUpdate=true})}

/* ---------- circulation ---------- */
const trafic=[],noeuds={};let pdsT=[];
function circulation(){D.graph.forEach((e,i)=>{(noeuds[e.a]??=[]).push(i);(noeuds[e.b]??=[]).push(i);e.l=[0];for(let k=1;k<e.p.length;k++)e.l.push(e.l[k-1]+Math.hypot(e.p[k][0]-e.p[k-1][0],e.p[k][1]-e.p[k-1][1]));e.L=e.l.at(-1)});
 const g=D.graph.map((e,i)=>i).filter(i=>D.graph[i].L>40&&D.graph[i].w>2.8&&(D.graph[i].m==2||noeuds[D.graph[i].a].length+noeuds[D.graph[i].b].length>3));const pds=g.flatMap(i=>Array(D.graph[i].m==2?46:D.graph[i].m?7:1).fill(i));pdsT=pds;for(let k=0;k<300;k++){const i=pds[Math.random()*pds.length|0],e=D.graph[i];trafic.push({i,s:Math.random()*e.L,d:e.o||(Math.random()<.5?1:-1),vl:Math.random()<.5?1:-1,v:e.m==2?31:e.m?12:8,t:Math.random()<.7?0:Math.random()<.7?1:2,c:CO[Math.random()*9|0],a:null})}}
function pt(e,s){let k=1;while(k<e.l.length-1&&e.l[k]<s)k++;const f=(s-e.l[k-1])/(e.l[k]-e.l[k-1]||1),a=e.p[k-1],b=e.p[k];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,Math.atan2(b[1]-a[1],b[0]-a[0]),(b[2]-a[2])/Math.max(1,e.l[k]-e.l[k-1])]}
function rouler(dt,t){const file={};for(const c of trafic)(file[c.i*2+(c.d>0?1:0)]??=[]).push(c);for(const c of trafic){let e=D.graph[c.i],vm=c.v;if(e.f)for(const [s,d,ph] of e.f)if(d==c.d){const g=(s-c.s)*c.d-3;if(g>-1&&g<c.v*2.4&&etat(ph,t)!=2)vm=Math.min(vm,Math.max(0,g)*.75)}for(const o of file[c.i*2+(c.d>0?1:0)])if(o!=c&&(e.m!=2||o.vo==c.vo)){const g=(o.s-c.s)*c.d-6.5;if(g>-6.5&&g<c.v*1.5&&(o.s!=c.s))vm=Math.min(vm,Math.max(0,g)*.9)}{const dx=J.pos.x-c.x,dy=-J.pos.z-c.y;if(dx*dx+dy*dy<2500&&c.a!=null){const ca=Math.cos(c.a),sa=Math.sin(c.a),f=dx*ca+dy*sa,l=-dx*sa+dy*ca;if(f>0&&f<6+c.v*2.2&&Math.abs(l)<1.7)vm=Math.min(vm,Math.max(0,f-4.6)*.8+Math.max(0,J.u*Math.cos(J.psi+c.a)))}}c.w=(c.w??c.v)+Math.max(-dt*9,Math.min(dt*3.2,vm-(c.w??c.v)));if(vm==0&&c.w<.3)c.w=0;c.s+=c.d*c.w*dt;if(c.s<0||c.s>e.L){const n=c.s<0?e.a:e.b,ch=noeuds[n].filter(i=>i!=c.i&&D.graph[i].w>2.3&&(!D.graph[i].o||(D.graph[i].o>0?D.graph[i].a==n:D.graph[i].b==n)));if(!ch.length){if(e.o||e.m==2){c.i=pdsT[Math.random()*pdsT.length|0];e=D.graph[c.i];c.d=e.o||c.d;c.s=c.d>0?0:e.L;c.a=null;c.v=e.m==2?31:e.m?12:8}else{c.d*=-1;c.s=Math.min(e.L,Math.max(0,c.s))}}else{const mj=ch.filter(i=>D.graph[i].m),q=e.m&&mj.length&&Math.random()<.8?mj:ch;c.i=q[Math.random()*q.length|0];e=D.graph[c.i];c.d=e.a==n?1:-1;c.s=c.d>0?0:e.L;c.v=e.m==2?31:e.m?12:8}}
  const p=pt(e,c.s),a=p[3]+(c.d<0?Math.PI:0),o=e.m==2?(c.vo??=[3.4,6.8,10.4][Math.random()*3|0]):e.o||e.r?(e.w>3.2?c.vl*1.5:0):e.w*.42,x=p[0]+Math.sin(a)*o,y=p[1]-Math.cos(a)*o;if(c.a==null){c.a=a;c.x=x;c.y=y}let da=a-c.a;da=Math.atan2(Math.sin(da),Math.cos(da));const f=Math.min(1,dt*5);c.a+=da*f;c.x+=(x-c.x)*Math.min(1,dt*7);c.y+=(y-c.y)*Math.min(1,dt*7);if(Math.hypot(x-c.x,y-c.y)>25){c.x=x;c.y=y;c.a=a}
  O.position.set(c.x,p[2]+.03,-c.y);O.rotation.set(0,c.a,Math.atan(p[4])*c.d,'YXZ');O.scale.setScalar(1);O.updateMatrix();c.y3=p[2]+.03;if(J.mode!='garage'||Math.hypot(c.x-J.pos.x,c.y+J.pos.z)>16)pose(mob[c.t],O.matrix,c.c)}for(const L of mob)fin(L)}

/* ---------- lieux et rues ---------- */
/** point de la rue la plus proche, dans la bonne file : { x, z, y, psi, d } ; cap : sens préféré (rad) */
export function surRue(x,z,cap,min=2.4,maxi=false){let m=null,b=1e18;for(const e of D.graph){if(e.w<=min||(e.m==2&&!maxi)||e.L<12)continue;for(let k=1;k<e.p.length;k++){const A=e.p[k-1],B=e.p[k],ux=B[0]-A[0],uy=B[1]-A[1],l2=ux*ux+uy*uy;if(l2<.01)continue;const t=Math.max(0,Math.min(1,((x-A[0])*ux+(-z-A[1])*uy)/l2)),px=A[0]+ux*t,py=A[1]+uy*t,d=(px-x)**2+(py+z)**2;if(d<b){b=d;m={e,k,t,px,py,a:Math.atan2(uy,ux),h:A[2]+(B[2]-A[2])*t}}}}
 if(!m)return null;let s=m.e.o||1,a=m.a;if(!m.e.o&&cap!=null&&Math.cos(-a-cap)<0)s=-1;if(s<0)a+=Math.PI;const o=m.e.m==2?6.8:m.e.o||m.e.r?0:m.e.w*.42,X=m.px+Math.sin(a)*o,Y=m.py-Math.cos(a)*o;return{x:X,z:-Y,y:m.h,psi:-a,d:Math.sqrt(b)}}
export function nomRue(x,z){let b=95,n='Les Mureaux';for(const e of D.names)for(let k=1;k<e.length;k++){const d=Math.hypot(e[k][0]-x,e[k][1]+z);if(d<b){b=d;n=e[0]}}return n}

/* ---------- image ---------- */
let tri=0,lent=0,img=0;const lp=new THREE.Vector3,lq=new THREE.Quaternion;
export function dessiner(dt,brut,t){ciel.position.copy(cam.position);sc.fog.density=H[heure].ff;
 const av=J.mode=='garage'?0:42,px=144/4096*4,fx=J.pos.x+Math.cos(J.psi)*av,fz=J.pos.z+Math.sin(J.psi)*av;sol.target.position.set(Math.round(fx/px)*px,J.pos.y,Math.round(fz/px)*px);sol.position.copy(sol.target.position).addScaledVector(cU.dir.value,360);
 tri-=dt;if(sale||(tri<0&&(lp.distanceToSquared(cam.position)>4||lq.angleTo(cam.quaternion)>.06))){trier();tri=.2;sale=false;lp.copy(cam.position);lq.copy(cam.quaternion)}
 rouler(dt,t/1000);feux(t/1000);gazon();vague.offset.set(t*.000012,t*.000019);
 {const c=Math.cos(J.psi),s=Math.sin(J.psi);phare.position.set(J.pos.x+c*.95,J.pos.y+.85,J.pos.z+s*.95);phare.target.position.set(J.pos.x+c*14,J.pos.y-.4+Math.max(0,J.leve||0)*12,J.pos.z+s*14)}
 if(beau){blo.strength=heure=='nuit'?.55:heure=='soir'?.24:.08;omb.m.uniforms.sat.value=heure=='nuit'?.9:.94;comp.render(dt)}else ren.render(sc,cam);
 // qualité adaptative : netteté, puis ombres, puis effets
 if(!document.hidden&&brut<400){img++;lent+=brut;if(img>=90){const m=lent/90;if(m>30&&dpr>1.05){dpr=Math.max(1,dpr-.3);ren.setPixelRatio(dpr);taille()}else if(m>34&&sol.shadow.mapSize.x>2048){sol.shadow.mapSize.set(2048,2048);sol.shadow.map?.dispose();sol.shadow.map=null}else if(m>38)beau=false;img=0;lent=0}}}
export const changerLieu=()=>{sale=true;hp.x=1e9};


export async function chargerVille(){
 const [a,b,j,cb]=await Promise.all(['ville.glb','props.glb','ville.json','collision.png'].map(lire));recu=TOTAL;progres();await new Promise(q=>setTimeout(q,30));D=JSON.parse(new TextDecoder().decode(j));
 const bm=await createImageBitmap(new Blob([cb],{type:'image/png'})),c=document.createElement('canvas');CW=c.width=bm.width;CHh=c.height=bm.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);col=x.getImageData(0,0,CW,CHh).data;
 const PBR='pav centre shop slab beton tour ecole indus bureau brique lames creme panneau slabr cube haie pierre tuile asphalte trottoir sillon'.split(' '),tl=new THREE.TextureLoader;const tu=(f,c,r)=>{const t=tl.load(f);t.wrapS=t.wrapT=r?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.flipY=false;t.anisotropy=8;if(c)t.colorSpace=THREE.SRGBColorSpace;return t},sU={ma:{value:tu('sol_masque.jpg')},th:{value:tu('sol_herbe.jpg',1,1)},tt:{value:tu('sol_terre.jpg',1,1)},td:{value:tu('sol_dalle.jpg',1,1)},tg:{value:tu('sol_goudron.jpg',1,1)},dim:{value:new THREE.Vector2(D.W,D.H)}};const [V,P]=await Promise.all([parse(a),parse(b)]);const vus=new Set;V.scene.updateMatrixWorld(true);
 V.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material,n=m.name;o.castShadow=!/^(sol0|sol1|eau|asphalte|trottoir|ballast|sillon|synthe|verre|filet|campagne)$/.test(n);o.receiveShadow=true;o.matrixAutoUpdate=false;
  if(n=='asphalte'||n=='trottoir'){marche.push(o);o.userData.b=new THREE.Box3().setFromObject(o)}
  if(n=='eau'){const p=o.geometry.attributes.position,u=new Float32Array(p.count*2),v=new THREE.Vector3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);u[i*2]=v.x/71+v.z/190;u[i*2+1]=v.z/71-v.x/230}o.geometry.setAttribute('uv',new THREE.BufferAttribute(u,2));const nr=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)nr[i*3+1]=1;o.geometry.setAttribute('normal',new THREE.BufferAttribute(nr,3));m.color.set('#3b5a5e')}
  if(vus.has(m))return;vus.add(m);if(m.map)m.map.anisotropy=n[2]=='l'&&n[0]=='s'||n=='asphalte'||n=='trottoir'?8:4;m.side=/^(sol0|sol1|eau|asphalte|trottoir|tuile|plat|sillon|synthe|signe)$/.test(n)?THREE.FrontSide:THREE.DoubleSide;m.shadowSide=THREE.DoubleSide;if(m.emissiveMap)lum.push(m);
  if(PBR.includes(n)){const L=k=>{const t=tl.load(`${n}_${k}.jpg`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.anisotropy=4;return t};m.normalMap=L('nor');m.normalScale.setScalar(n=='asphalte'?.5:.9);m.roughnessMap=L('rug');m.roughness=1;m.metalness=0;m.envMapIntensity=1.5}
  if(n=='eau'){m.normalMap=vague;m.normalScale.set(.13,.13);m.flatShading=false;m.roughness=.14;m.envMapIntensity=2.6}
  
  if(n=='sillon'||n=='synthe'){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1;m.roughness=1;m.envMapIntensity=.5;m.map.anisotropy=8}
  if(/^(culture|barreau|signe)$/.test(n)){m.transparent=false;m.alphaTest=n=='signe'?.5:.4;m.depthWrite=true;if(n=='culture'){m.side=THREE.DoubleSide;m.envMapIntensity=.4;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;')}}}
  if(n=='filet'){m.transparent=true;m.depthWrite=false;m.opacity=.75;m.side=THREE.DoubleSide}if(n=='verre'){m.transparent=true;m.opacity=.28;m.depthWrite=false;m.roughness=.05;m.envMapIntensity=2;m.side=THREE.DoubleSide}
  if(n=='asphalte'||n=='trottoir'){m.polygonOffset=true;m.polygonOffsetFactor=n=='asphalte'?-1:-1.5;m.polygonOffsetUnits=-1}if(n=='plain'){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}
  if(n=='campagne'){m.map.anisotropy=8;m.color.setScalar(1.25);m.envMapIntensity=.4;m.roughness=1;m.side=THREE.DoubleSide}
  if(n=='sol0'||n=='sol1'){m.roughness=1;m.envMapIntensity=.45;m.onBeforeCompile=s=>{Object.assign(s.uniforms,sU);s.vertexShader='varying vec2 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=(modelMatrix*vec4(position,1.)).xz;');
   s.fragmentShader='varying vec2 wp;uniform sampler2D ma,th,tt,td,tg;uniform vec2 dim;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 mk=texture2D(ma,wp/dim+.5).rgb;vec3 aa=max(fwidth(mk)*.75,vec3(.012));vec3 w=smoothstep(vec3(.5)-aa,vec3(.5)+aa,mk);
 vec3 gA=texture2D(th,wp/3.).rgb,gB=texture2D(th,wp.yx/7.3+.37).rgb;float gv=texture2D(tg,wp/41.).r;vec3 gz=mix(gA,gB,.45)*4.63;
 vec3 cs=diffuseColor.rgb*mix(vec3(1.),gz,.85)*(.62+1.76*gv);
 vec3 ct=vec3(.44,.335,.205)*texture2D(tt,wp/3.).rgb*4.63*(.75+1.15*gv);
 vec3 cd=vec3(.40,.375,.335)*texture2D(td,wp/3.2).rgb*4.63;
 vec3 cg=vec3(.082,.082,.088)*texture2D(tg,wp/2.5).rgb*4.63*(.7+1.4*gv);
 float bo=(1.-w.b)*smoothstep(.40,.5,mk.b);cs*=1.-bo*.28;
 cs=mix(cs,ct,w.b);cs=mix(cs,cd,w.g);float bg=(1.-w.r)*smoothstep(.455,.5,mk.r);cs=mix(cs,vec3(.42,.41,.39),bg*.85);cs=mix(cs,cg,w.r);diffuseColor.rgb=cs;`)}}});
 sc.add(V.scene);
 P.scene.updateMatrixWorld(true);P.scene.traverse(o=>{if(!o.isMesh)return;let q=o;while(q&&!q.name.includes('__'))q=q.parent;const k=q.name.split('__')[0],m=o.material;const g=o.geometry.clone();for(const n in g.attributes){const s=g.attributes[n];if(s.isInterleavedBufferAttribute||!(s.array instanceof Float32Array)){const f=new Float32Array(s.count*s.itemSize);for(let i=0;i<s.count;i++)for(let c=0;c<s.itemSize;c++)f[i*s.itemSize+c]=s.getComponent(i,c);g.setAttribute(n,new THREE.BufferAttribute(f,s.itemSize))}}g.applyMatrix4(o.matrixWorld);
  if(m.name=='feuille'||m.name=='aiguille'){m.transparent=false;m.alphaTest=.42;m.depthWrite=true;m.side=THREE.DoubleSide;m.alphaToCoverage=false;m.forceSinglePass=true;m.roughness=1;m.envMapIntensity=.3;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};const p=g.attributes.position,q=g.attributes.normal;g.computeBoundingBox();const h=g.boundingBox.min.y*.6+g.boundingBox.max.y*.4,v=new THREE.Vector3;for(let i=0;i<p.count;i++){v.set(p.getX(i),(p.getY(i)-h)*.9+1.2,p.getZ(i)).normalize();v.y+=.35;v.normalize();q.setXYZ(i,v.x,v.y,v.z)}}
  if(m.name=='lampe'||m.name=='phare'||m.name=='feu')if(!phares.includes(m))phares.push(m);if(m.name=='vitre'||m.name=='carrosserie')m.envMapIntensity=2.2;(S[k]??=[]).push({geometry:g,material:m})});
 arb=[0,1,2].map(i=>lot('arbre'+i,5000));arl=[0,1,2].map(i=>lot(`arbre${i}lo`,16000,false));lam=[0,1].map(i=>lot('lampe'+i,2500));voi=[0,1,2].map(i=>lot('voiture'+i,i==0?2600:1800));mob=[0,1,2].map(i=>lot('voiture'+i,300));
 prepare('a',D.trees,0,1);prepare('l',D.lamps);prepare('v',D.cars);circulation();planter();
 {const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,200,120,1)');g.addColorStop(.4,'rgba(255,170,90,.38)');g.addColorStop(1,'rgba(255,150,70,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const G=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),L=new THREE.InstancedMesh(G,new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,fog:true}),D.lamps.length);D.lamps.forEach((r,i)=>{const o=r[4]?.8:2.2;O.position.set(r[0]+Math.cos(r[3])*o,r[2]+.18,-(r[1]+Math.sin(r[3])*o));O.rotation.set(0,0,0);O.scale.setScalar(r[4]?16:25);O.updateMatrix();L.setMatrixAt(i,O.matrix)});L.frustumCulled=false;L.renderOrder=3;sc.add(L);lueurs.push(L)}
 indexer();obstacles();moment('soir');trier();return D}
export {T,H,ren as R,sc as scene,cam,taille,moment,surMoment,bloque,D,trafic,ciel,cU};export const heureDe=()=>heure;
