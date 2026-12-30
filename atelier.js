// atelier.js — matériaux réels, finitions et montage de chaque pièce
import * as THREE from 'three';

// ------------------------------------------------------------ matériaux (rendu physique) ; det = micro-texture calculée dans le shader
// c : couleur fixe ; teinte : couleur au choix. det : 0 lisse, 1 fonderie, 2 brossé, 3 carbone sergé 2x2, 4 carbone forgé, 5 vinyle antidérapant, 6 cuir, 7 microfibre, 8 peinture pailletée, 9 titane bleui, 10 plastique grainé
export const MATIERES = {
  laque: { nom: 'Laque vernie', info: 'Base colorée et vernis bi-composant brillant', teinte: 1, m: 0, r: .34, cc: 1, ccr: .04 },
  mat: { nom: 'Vernis mat', info: 'Peinture satinée, vernis mat', teinte: 1, m: 0, r: .62, cc: .25, ccr: .55 },
  metal: { nom: 'Métallisée', info: 'Paillettes d’aluminium sous vernis', teinte: 1, m: .72, r: .36, cc: 1, ccr: .05, det: 8 },
  candy: { nom: 'Candy', info: 'Vernis teinté transparent sur base argent', teinte: 1, m: .96, r: .24, cc: 1, ccr: .03, det: 8, vif: 1.25 },
  nacre: { nom: 'Nacrée', info: 'Pigments de mica : la teinte change avec l’angle', teinte: 1, m: .28, r: .34, cc: 1, ccr: .04, det: 8, iri: 1, film: 420 },
  masse: { nom: 'Plastique teinté masse', info: 'Polypropylène injecté, comme d’origine', teinte: 1, m: 0, r: .46, det: 10 },
  carbone: { nom: 'Carbone sergé 2×2', info: 'Tissu 3K verni', c: '#1b1c1f', m: .35, r: .34, cc: 1, ccr: .04, det: 3 },
  carbonemat: { nom: 'Carbone sergé mat', info: 'Tissu 3K, vernis mat', c: '#1b1c1f', m: .35, r: .48, cc: .2, ccr: .5, det: 3 },
  forge: { nom: 'Carbone forgé', info: 'Fibres courtes pressées à chaud', c: '#1d1e21', m: .35, r: .36, cc: 1, ccr: .05, det: 4 },
  aramide: { nom: 'Carbone-aramide', info: 'Fibres tissées avec de l’aramide coloré', teinte: 1, m: .2, r: .38, cc: 1, ccr: .05, det: 3, mix: 1 },
  alu: { nom: 'Aluminium brossé', info: 'Alliage 6061-T6', c: '#b9bcc1', m: 1, r: .36, det: 2 },
  poli: { nom: 'Aluminium poli', info: 'Alliage 7075-T6, poli miroir', c: '#d6d8db', m: 1, r: .10 },
  anodise: { nom: 'Aluminium anodisé', info: 'Oxydation colorée dans la masse', teinte: 1, m: 1, r: .30, det: 2, vif: 1.1 },
  magnesium: { nom: 'Magnésium', info: 'Alliage AZ91 coulé, conversion satinée', c: '#8d8a80', m: .85, r: .50, det: 1 },
  titane: { nom: 'Titane brut', info: 'Ti-6Al-4V, grade 5', c: '#8f8a83', m: 1, r: .33, det: 2 },
  bleui: { nom: 'Titane bleui', info: 'Couche d’oxyde due à la chaleur : paille, violet, bleu', c: '#9a948c', m: 1, r: .26, det: 9 },
  inox: { nom: 'Inox 304', info: 'Acier inoxydable brossé', c: '#b4b1aa', m: 1, r: .28, det: 2 },
  epoxy: { nom: 'Acier époxy', info: 'Acier 25CrMo4, poudre époxy cuite', teinte: 1, m: .05, r: .42, cc: .35, ccr: .2 },
  chrome: { nom: 'Chrome', info: 'Chromage électrolytique', c: '#dfe2e6', m: 1, r: .04 },
  dlc: { nom: 'DLC noir', info: 'Dépôt de carbone type diamant', c: '#1a1b1e', m: 1, r: .20 },
  tin: { nom: 'Nitrure de titane', info: 'Dépôt sous vide, doré et très dur', c: '#c99a3f', m: 1, r: .19 },
  ceramique: { nom: 'Céramique', info: 'Revêtement céramique mat haute température', teinte: 1, m: .1, r: .68, det: 1 },
  vinyle: { nom: 'Vinyle antidérapant', info: 'Housse cross gaufrée', teinte: 1, m: 0, r: .84, det: 5 },
  cuir: { nom: 'Cuir pleine fleur', info: 'Cuir tanné, grain naturel', teinte: 1, m: 0, r: .55, det: 6, sh: .15 },
  microfibre: { nom: 'Microfibre', info: 'Aspect daim, ne glisse pas', teinte: 1, m: 0, r: .96, det: 7, sh: 1 },
  gomme: { nom: 'Marquage gomme', info: 'Lettres teintées', teinte: 1, m: 0, r: .7 },
  bulle: { nom: 'Polycarbonate', info: 'Bulle teintée', teinte: 1, m: 0, r: .05 },
};
const peint = ['laque', 'mat', 'metal', 'candy', 'nacre', 'masse', 'carbone', 'carbonemat', 'forge', 'aramide'];
// pièce : matériaux du modèle concernés, choix possibles, écart de masse en kg (référence : 450) et zone regardée [x, y]
export const PIECES = {
  carrosserie: { nom: 'Carrosserie', mats: ['livery', 'plastic'], choix: peint, dm: { carbone: -1.1, carbonemat: -1.1, forge: -.9, aramide: -.9, laque: .25, metal: .3, candy: .35, nacre: .35, mat: .25 }, vue: [.55, .55] },
  cadre: { nom: 'Cadre', mats: ['frame'], choix: ['alu', 'poli', 'anodise', 'epoxy', 'ceramique', 'magnesium', 'titane', 'carbone', 'carbonemat'], dm: { epoxy: 3.2, titane: .9, magnesium: -1.6, carbone: -2.4, carbonemat: -2.4 }, vue: [.6, .42] },
  bras: { nom: 'Bras oscillant', mats: ['swing'], choix: ['alu', 'poli', 'anodise', 'ceramique', 'magnesium', 'titane', 'carbone', 'carbonemat'], dm: { magnesium: -.8, titane: .5, carbone: -1.1, carbonemat: -1.1 }, vue: [.2, .3] },
  jantes: { nom: 'Jantes', mats: ['rim'], choix: ['alu', 'poli', 'anodise', 'ceramique', 'magnesium', 'chrome', 'carbone', 'carbonemat', 'forge'], dm: { magnesium: -1.2, carbone: -1.9, carbonemat: -1.9, forge: -1.7, chrome: .3 }, inertie: { magnesium: .86, carbone: .76, carbonemat: .76, forge: .79 }, vue: [1, .3] },
  moyeux: { nom: 'Moyeux et couronne', mats: ['orange'], choix: ['anodise', 'alu', 'poli', 'titane', 'bleui', 'magnesium', 'dlc', 'tin'], dm: { titane: .35, bleui: .35, magnesium: -.3 }, vue: [0, .3] },
  rayons: { nom: 'Rayons', mats: ['spoke'], choix: ['inox', 'anodise', 'dlc', 'chrome', 'titane'], dm: { titane: -.35 }, vue: [1, .3] },
  fourche: { nom: 'Fourche', mats: ['gold'], choix: ['anodise', 'alu', 'poli', 'dlc', 'titane', 'carbone', 'carbonemat', 'tin'], dm: { carbone: -.45, carbonemat: -.45, titane: .4 }, vue: [.85, .62] },
  echappement: { nom: 'Échappement', mats: ['exhaust', 'pot'], choix: ['inox', 'titane', 'bleui', 'ceramique', 'chrome', 'epoxy'], dm: { titane: -1.2, bleui: -1.2 }, vue: [.6, .42] },
  silencieux: { nom: 'Silencieux', mats: ['silencer'], choix: ['alu', 'inox', 'titane', 'bleui', 'carbone', 'forge', 'dlc', 'ceramique'], dm: { inox: .45, titane: -.15, bleui: -.15, carbone: -.35, forge: -.3 }, vue: [.1, .6] },
  carters: { nom: 'Carters moteur', mats: ['cover', 'headcover'], choix: ['magnesium', 'alu', 'poli', 'anodise', 'ceramique', 'carbone', 'dlc'], dm: { alu: .4, poli: .4, anodise: .4, ceramique: .4, dlc: .4, carbone: -.1 }, vue: [.55, .35] },
  selle: { nom: 'Selle', mats: ['seat'], choix: ['vinyle', 'cuir', 'microfibre'], dm: { cuir: .3 }, vue: [.35, .75] },
  guidon: { nom: 'Guidon et tés', mats: ['bar', 'clamp'], choix: ['anodise', 'alu', 'poli', 'titane', 'bleui', 'magnesium', 'carbone', 'ceramique'], dm: { titane: .2, bleui: .2, magnesium: -.25, carbone: -.35 }, vue: [.75, .9] },
  chaine: { nom: 'Chaîne', mats: ['chain'], choix: ['tin', 'inox', 'dlc', 'anodise'], dm: {}, vue: [.2, .35] },
  visserie: { nom: 'Visserie et leviers', mats: ['steel', 'lever'], choix: ['inox', 'titane', 'bleui', 'anodise', 'dlc', 'tin'], dm: { titane: -.7, bleui: -.7, anodise: -.75 }, vue: [.55, .45] },
  disques: { nom: 'Disques', mats: ['disc'], choix: ['inox', 'dlc', 'tin'], dm: {}, vue: [1, .3] },
  marquage: { nom: 'Lettres des pneus', mats: ['lettrage'], choix: ['gomme'], dm: {}, vue: [1, .3] },
  bulle: { nom: 'Bulle', mats: ['bulle'], choix: ['bulle'], dm: {}, vue: [.8, .95] },
};
export const ECHELLE = { 85: .7, 125: .85, 450: 1, E: .65, 560: 1.7, 750: 1.75 };
const O = (m, c) => c ? [m, c] : [m];
// palette d'origine de chaque déco : base, base claire, accent, blanc, noir
const PAL = { 450: ['3a1680', '5c28be', 'ff5c14', 'eeeef2', '100f14'], 125: ['7e1026', 'a81a34', 'e2b054', 'eeeef2', '100f14'], 85: ['08a098', '16c4b8', 'f0306e', 'eeeef2', '100f14'], E: ['dee0e4', 'bec2ca', '185cf0', 'eeeef2', '100f14'], 560: ['54585f', '54585f', 'be703e', 'eeece6', '303237'], 750: ['b0a07a', 'b0a07a', 'f06414', 'eeece6', '222121'] };
// ---- teintes « niche » : 4 par moto. c = [principale, accent, panneaux, sombre]
export const TEINTES = {
  85: [
    { nom: 'Menthe polaire', c: ['#12b5a6', '#ff3d7a', '#f2f3f5', '#121318'], f: 'nacre', p: { jantes: O('poli'), moyeux: O('anodise', '#e0245e'), cadre: O('epoxy', '#17181c'), fourche: O('dlc') } },
    { nom: 'Absinthe candy', c: ['#7fb800', '#111216', '#f4f5ef', '#111216'], f: 'candy', p: { jantes: O('anodise', '#1b1c20'), moyeux: O('anodise', '#8fd400'), cadre: O('epoxy', '#e9ebe4'), fourche: O('tin'), echappement: O('bleui') } },
    { nom: 'Rose dragée 90', c: ['#ff5fa8', '#6a2bd9', '#fff6fb', '#1a1026'], f: 'laque', p: { jantes: O('anodise', '#6a2bd9'), moyeux: O('anodise', '#6a2bd9'), cadre: O('epoxy', '#fff6fb'), fourche: O('anodise', '#b9bcc1') } },
    { nom: 'Cuivre oxydé', c: ['#2f7f74', '#c4703a', '#e9e2d4', '#1b1a18'], f: 'mat', p: { jantes: O('anodise', '#a9572a'), moyeux: O('anodise', '#c4703a'), cadre: O('ceramique', '#2b2a28'), fourche: O('anodise', '#a9572a'), echappement: O('ceramique', '#2b2a28') } } ],
  125: [
    { nom: 'Bordeaux Grand Cru', c: ['#6d0a22', '#d9a94a', '#f3eee4', '#120c0e'], f: 'candy', p: { jantes: O('anodise', '#141418'), moyeux: O('tin'), fourche: O('titane'), echappement: O('bleui') } },
    { nom: 'Bleu lapis nacré', c: ['#12308f', '#f2c230', '#eef1f8', '#0d1020'], f: 'nacre', p: { jantes: O('anodise', '#d9a321'), moyeux: O('anodise', '#d9a321'), fourche: O('tin') } },
    { nom: 'Safran mat', c: ['#e39a12', '#1b1c20', '#f6f1e6', '#17171a'], f: 'mat', p: { jantes: O('ceramique', '#1a1b1e'), moyeux: O('dlc'), fourche: O('dlc'), cadre: O('ceramique', '#2a2b2f') } },
    { nom: 'Aubergine carbone', c: ['#3c1240', '#ff7a3c', '#efe9f0', '#140b16'], f: 'aramide', p: { jantes: O('carbone'), moyeux: O('anodise', '#ff6a28'), fourche: O('anodise', '#5b2360'), silencieux: O('carbone') } } ],
  450: [
    { nom: 'Violet améthyste', c: ['#47189c', '#ff5c14', '#f1f0f6', '#100f14'], f: 'candy', p: { jantes: O('anodise', '#141418'), moyeux: O('anodise', '#ff5c14'), fourche: O('tin'), echappement: O('bleui') } },
    { nom: 'Vert mousse et or', c: ['#1f4a36', '#d8ad4d', '#efeada', '#10150f'], f: 'metal', p: { jantes: O('anodise', '#c79a35'), moyeux: O('tin'), fourche: O('tin'), cadre: O('ceramique', '#22251f') } },
    { nom: 'Glacier irisé', c: ['#bfe3f2', '#3a5cff', '#ffffff', '#1a2130'], f: 'nacre', p: { jantes: O('anodise', '#3a5cff'), moyeux: O('anodise', '#3a5cff'), fourche: O('poli'), echappement: O('titane') } },
    { nom: 'Carbone brut', c: ['#24262b', '#e4182c', '#d6d8dc', '#0d0d10'], f: 'carbone', p: { jantes: O('carbone'), moyeux: O('anodise', '#c81426'), fourche: O('carbone'), cadre: O('titane'), bras: O('carbonemat'), echappement: O('bleui'), silencieux: O('forge') } } ],
  E: [
    { nom: 'Porcelaine cobalt', c: ['#e8eaee', '#1650e6', '#f6f7f9', '#111216'], f: 'laque', p: { cadre: O('anodise', '#1450d8'), moyeux: O('anodise', '#1450d8'), jantes: O('anodise', '#141418'), fourche: O('dlc') } },
    { nom: 'Lilas givré', c: ['#b9a2e8', '#5b2bd0', '#f6f2ff', '#1b1428'], f: 'nacre', p: { cadre: O('anodise', '#6a3be0'), moyeux: O('anodise', '#6a3be0'), jantes: O('poli'), fourche: O('poli') } },
    { nom: 'Bronze martien', c: ['#8a4a2c', '#e8c07a', '#eee2d2', '#1a1310'], f: 'metal', p: { cadre: O('ceramique', '#2a211c'), moyeux: O('tin'), jantes: O('anodise', '#8a5a30'), fourche: O('tin') } },
    { nom: 'Citron électrique', c: ['#e6f000', '#121316', '#f7f8ee', '#121316'], f: 'mat', p: { cadre: O('ceramique', '#1c1d20'), moyeux: O('anodise', '#cfe000'), jantes: O('ceramique', '#1c1d20'), fourche: O('dlc') } } ],
  560: [
    { nom: 'Graphite cuivré', c: ['#3f434a', '#c06a35', '#efece6', '#1d1e22'], f: 'mat', p: { jantes: O('anodise', '#a3552a'), fourche: O('dlc'), echappement: O('inox') } },
    { nom: 'Bleu nuit nacré', c: ['#0f1f4d', '#c9d4ec', '#f2f4fa', '#0b0f1d'], f: 'nacre', p: { jantes: O('poli'), fourche: O('tin'), silencieux: O('bleui'), echappement: O('bleui'), selle: O('cuir', '#5a3420') } },
    { nom: 'Gris ciment', c: ['#a8a7a0', '#e8431c', '#f4f3ee', '#232427'], f: 'laque', p: { jantes: O('ceramique', '#1b1c1f'), fourche: O('anodise', '#c23a18'), silencieux: O('carbone') } },
    { nom: 'Vert anglais', c: ['#0e3b2a', '#c9a24a', '#efe8d6', '#0f1512'], f: 'candy', p: { jantes: O('tin'), fourche: O('tin'), selle: O('cuir', '#7a4a26'), silencieux: O('titane') } } ],
  750: [
    { nom: 'Sable du désert', c: ['#b39c6b', '#ee6414', '#f1ece0', '#222121'], f: 'mat', p: { jantes: O('anodise', '#161619'), fourche: O('tin'), silencieux: O('ceramique', '#2a2a2c') } },
    { nom: 'Kaki satiné', c: ['#4a5236', '#e0a326', '#e9e7da', '#191b15'], f: 'mat', p: { jantes: O('anodise', '#b8892c'), fourche: O('dlc'), selle: O('cuir', '#6b4426') } },
    { nom: 'Rouge laque de Chine', c: ['#8f1218', '#f0ede6', '#f6f3ec', '#161214'], f: 'laque', p: { jantes: O('poli'), fourche: O('poli'), silencieux: O('titane') } },
    { nom: 'Blanc banquise', c: ['#e9edf0', '#1c8fc4', '#ffffff', '#1a1f24'], f: 'nacre', p: { jantes: O('anodise', '#1c8fc4'), fourche: O('anodise', '#1c8fc4'), silencieux: O('bleui') } } ],
};
// montage d'origine, complété par la teinte choisie
const BASE = { cadre: O('alu'), bras: O('alu'), jantes: O('anodise', '#141418'), moyeux: O('anodise', '#ff5c14'), rayons: O('inox'), fourche: O('tin'), echappement: O('inox'), silencieux: O('alu'), carters: O('magnesium'), selle: O('vinyle', '#1d1d21'), guidon: O('anodise', '#17181b'), chaine: O('tin'), visserie: O('inox'), disques: O('inox'), marquage: O('gomme', '#5c5c60'), bulle: O('bulle', '#3a3f48') };
const SPEC_BASE = { 85: { cadre: O('epoxy', '#17181c') }, E: { bras: O('ceramique', '#1d1e21'), carters: O('anodise', '#26272b'), moyeux: O('anodise', '#1450d8') }, 560: { cadre: O('epoxy', '#1b1c1f'), bras: O('ceramique', '#26282c'), carters: O('anodise', '#3a3c41'), moyeux: O('anodise', '#c06a35') }, 750: { cadre: O('epoxy', '#1b1c1f'), carters: O('anodise', '#3a3c41') } };
export function teinte(n, i) { const t = TEINTES[n][i], p = { ...BASE, ...SPEC_BASE[n], ...t.p }; return { t: i, c: [...t.c], numero: '78', usure: 0, couronne: 0, suspension: 0, pression: 0, p: { carrosserie: O(t.f), ...JSON.parse(JSON.stringify(p)) } }; }
/** bilan mécanique d'un montage, comparé à la machine d'origine */
export function bilan(n, s) { const ref = teinte(n, 0), k = ECHELLE[n]; let dm = 0, j = 1; const D = (id, f) => PIECES[id]?.dm[f] || 0; const stock = { cadre: n === '85' || n === '560' || n === '750' ? 'epoxy' : 'alu' };
  for (const id in s.p) { if (n === 'E' && ['echappement', 'silencieux'].includes(id)) continue; const base = id === 'carrosserie' ? 0 : D(id, stock[id] || (BASE[id] || [])[0]); dm += (D(id, s.p[id][0]) - base) * k; }
  j = PIECES.jantes.inertie[s.p.jantes[0]] || 1; return { dm: Math.round(dm * 10) / 10, inertieRoues: j, couronne: s.couronne, suspension: s.suspension, pression: s.pression }; }

// ------------------------------------------------------------ shader : micro-textures en coordonnées de la pièce (sans dépliage UV)
const GL_TETE = `
varying vec3 vL;varying vec3 vLN;uniform int uT;uniform vec3 uK;uniform float uUs;uniform float uMix;uniform vec3 uMc;uniform vec4 uCh;uniform float uLiv;
float aH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float aN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1,0)),f.x),mix(aH(i+vec2(0,1)),aH(i+vec2(1,1)),f.x),f.y);}
float aF(vec2 p){return aN(p)*.55+aN(p*2.1+7.)*.3+aN(p*4.3+3.)*.15;}
vec2 aV(vec2 p,out vec2 id){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(aH(i+g),aH(i+g+17.3)),r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
vec3 dNo=vec3(0.);float dRo=0.;float dMe=0.;float dK=1.;vec3 aA,aB;`;
const GL_COULEUR = `
#ifdef USE_MAP
  vec4 sMap=texture2D(map,vMapUv);dK=uLiv>.5?sMap.a:1.;diffuseColor.rgb*=sMap.rgb;
#endif
{ vec3 an=abs(normalize(vLN));vec2 q;
  if(an.y>an.x&&an.y>an.z){q=vL.xz;aA=vec3(1,0,0);aB=vec3(0,0,1);}else if(an.z>an.x){q=vL.xy;aA=vec3(1,0,0);aB=vec3(0,1,0);}else{q=vL.zy;aA=vec3(0,0,1);aB=vec3(0,1,0);}
  float px=max(fwidth(q.x),fwidth(q.y));
  if(uT==1){float w=1.-smoothstep(.0006,.0022,px);vec2 u=q*900.;float a=aN(u),b=aN(u+vec2(.9,0)),c=aN(u+vec2(0,.9));dNo=(aA*(a-b)+aB*(a-c))*.42*w;dRo=.06*(aF(q*60.)-.5);diffuseColor.rgb*=.94+.10*aF(q*45.);}
  else if(uT==2){float w=1.-smoothstep(.0004,.0018,px);float a=aN(vec2(q.x*70.,q.y*2600.)),b=aN(vec2(q.x*70.,q.y*2600.+1.));dNo=aB*(a-b)*.16*w;dRo=.10*(aN(vec2(q.x*22.,q.y*520.))-.5);diffuseColor.rgb*=.95+.09*aN(vec2(q.x*30.,q.y*700.));}
  else if(uT==3){vec2 u=q/.0044,i=floor(u),f=fract(u)-.5;float o=mod(i.x+i.y,4.)<2.?1.:0.;float w=1.-smoothstep(.10,.55,px/.0044);float bomb=o>.5?f.y:f.x;float fil=aN(o>.5?vec2(u.x*2.,u.y*26.):vec2(u.x*26.,u.y*2.));
    dNo=((o>.5?aB:aA)*bomb*.75+(o>.5?aA:aB)*(o>.5?.10:-.10))*w*dK;vec3 cf=mix(vec3(.010),vec3(.050),o)*(.75+.5*fil);if(uMix>.5)cf=mix(cf,uMc*(.55+.6*fil),o);vec3 moy=uMix>.5?mix(vec3(.02),uMc*.8,.5):vec3(.026);diffuseColor.rgb=mix(diffuseColor.rgb,mix(moy,cf,w),dK);dRo=(.10*fil-.05)*w*dK;}
  else if(uT==4){vec2 id;vec2 v=aV(q*vec2(62.,88.)+aF(q*34.)*1.1,id);float a=aH(id)*6.283;float w=1.-smoothstep(.002,.010,px);dNo=(aA*cos(a)+aB*sin(a))*.34*w*dK;float t=aH(id+3.1);vec2 d=vec2(cos(a),sin(a));float fib=aN(vec2(dot(q,d)*160.,dot(q,vec2(-d.y,d.x))*2300.));vec3 cf=mix(vec3(.012),vec3(.105),t*t)*(.7+.6*fib)*(smoothstep(.0,.10,v.y-v.x)*.5+.5);diffuseColor.rgb=mix(diffuseColor.rgb,cf,dK);}
  else if(uT==5){vec2 u=q/.0062;vec2 f=fract(u+vec2(0.,mod(floor(u.x),2.)*.5))-.5;float w=1.-smoothstep(.12,.5,px/.0062);float r=length(f);dNo=(aA*f.x+aB*f.y)*smoothstep(.42,.2,r)*1.5*w;diffuseColor.rgb*=1.-.22*smoothstep(.30,.48,r)*w;}
  else if(uT==6){vec2 id;vec2 v=aV(q*430.+aF(q*90.)*1.5,id);float w=1.-smoothstep(.0008,.003,px);float e=smoothstep(.0,.22,v.y-v.x);dNo=(aA*(aH(id)-.5)+aB*(aH(id+5.)-.5))*.34*w;diffuseColor.rgb*=mix(1.,.70+.30*e,w)*(.88+.22*aF(q*22.));dRo=-.10*e*w;}
  else if(uT==7){diffuseColor.rgb*=.80+.36*aF(q*70.)+.10*(aN(q*1500.)-.5);}
  else if(uT==8){float w=1.-smoothstep(.0005,.0016,px);vec2 c=floor(q*1500.);dNo=(aA*(aH(c)-.5)+aB*(aH(c+9.7)-.5))*.20*w*dK;diffuseColor.rgb*=mix(1.,.90+.22*aH(c+2.3),w*dK);}
  else if(uT==9){float d=uCh.w>0.?clamp(length((vL-uCh.xyz)*vec3(1.,1.,.8))/uCh.w,0.,1.):clamp(.25+.75*aF(q*9.),0.,1.);d+=(aF(q*24.)-.5)*.10;vec3 a=vec3(.60,.42,.17),b=vec3(.40,.16,.36),c=vec3(.09,.19,.62),e=vec3(.30,.50,.62),z=diffuseColor.rgb;vec3 h=d<.16?mix(z*.8,a,d/.16):d<.32?mix(a,b,(d-.16)/.16):d<.50?mix(b,c,(d-.32)/.18):d<.68?mix(c,e,(d-.50)/.18):mix(e,z,(d-.68)/.32);diffuseColor.rgb=h;float w=1.-smoothstep(.0004,.0018,px);dNo=aB*(aN(vec2(q.x*70.,q.y*2600.))-.5)*.12*w;}
  else if(uT==10){float w=1.-smoothstep(.0004,.0015,px);vec2 u=q*1300.;float a=aN(u);dNo=(aA*(a-aN(u+vec2(.9,0)))+aB*(a-aN(u+vec2(0,.9))))*.14*w;}
  if(uUs>.01){float bas=1.-smoothstep(.05,.75,vL.y);float s=aF(q*7.)*.6+aF(q*31.)*.4;float t=smoothstep(.72-.42*uUs-.22*bas*uUs,.95-.25*uUs,s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.088,.066),t*uUs*.85);dRo+=t*uUs*.5;dMe=t*uUs;float r=smoothstep(.985-.03*uUs,1.,aN(vec2(q.x*9.+q.y*40.,q.y*900.-q.x*260.)))*step(.55,aF(q*13.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5+.22,r*uUs*.5);dRo+=r*.2*uUs;}
}`;
export function habiller(mat, mesh) {   // convertit un matériau glTF en matériau personnalisable
  const m = new THREE.MeshPhysicalMaterial(); m.name = mat.name; m.color.copy(mat.color); m.metalness = mat.metalness; m.roughness = mat.roughness; m.map = mat.map; m.aoMap = mat.aoMap; m.aoMapIntensity = 1.12; m.emissive.copy(mat.emissive); m.emissiveIntensity = mat.emissiveIntensity; m.side = mat.side; if (mat.name === 'feu') { m.color.set('#5a0203'); m.emissive.set('#ff0a04'); m.emissiveIntensity = .55; } m.transparent = mat.transparent; m.opacity = mat.opacity; if (mat.clearcoat) { m.clearcoat = mat.clearcoat; m.clearcoatRoughness = mat.clearcoatRoughness; }
  mesh.updateMatrix(); const M = mesh.isInstancedMesh ? new THREE.Matrix4() : new THREE.Matrix4().copy(mesh.userData.L || mesh.matrix);
  const u = m.userData.u = { uL: { value: M }, uT: { value: { engine: 1, engine_d: 1, cast: 1, caliper: 1, tyre: 10, rubber: 10, plastic_b: 10, sol: 10, skid: 2, cylindre: 1, grip: 5 }[mat.name] || 0 }, uK: { value: new THREE.Vector3() }, uUs: { value: 0 }, uMix: { value: 0 }, uMc: { value: new THREE.Color() }, uCh: { value: new THREE.Vector4() }, uLiv: { value: mat.name === 'livery' ? 1 : 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uL;varying vec3 vL;varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=(uL*vec4(position,1.)).xyz;vLN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + GL_TETE).replace('#include <map_fragment>', GL_COULEUR).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+dRo,.03,1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dMe;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(uObj*dNo,0.)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('uniform int uT;', 'uniform int uT;varying mat3 uObj;').replace('uniform mat4 viewMatrix;', 'uniform mat4 viewMatrix;');
    s.vertexShader = s.vertexShader.replace('varying vec3 vLN;', 'varying vec3 vLN;varying mat3 uObj;').replace('vLN=normal;', 'vLN=normal;uObj=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));'); };
  m.customProgramCacheKey = () => 'atelier3'; return m;
}

// ------------------------------------------------------------ déco : remplacement de palette + numéro
const hex = h => [parseInt(h.slice(-6, -4), 16), parseInt(h.slice(-4, -2), 16), parseInt(h.slice(-2), 16)];
const pixels = new WeakMap(); function lire(img) { let d = pixels.get(img); if (!d) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); d = g.getImageData(0, 0, c.width, c.height); pixels.set(img, d); } return d; }
const clair = (c, k) => c.map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)));
function deco(n, img, s) {
  const src = lire(img), W = src.width, H = src.height, P = PAL[n].map(hex), c0 = hex(s.c[0]), Q = [c0, clair(c0, .16), hex(s.c[1]), hex(s.c[2]), hex(s.c[3])], K = [1, 1, 0, 0, 0], cache = new Int32Array(262144).fill(-1);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }), out = g.createImageData(W, H), a = src.data, b = new Uint32Array(out.data.buffer), masque = new Uint8Array(W * H);
  for (let i = 0, j = 0; j < W * H; i += 4, j++) { const k = (a[i] >> 2) << 12 | (a[i + 1] >> 2) << 6 | a[i + 2] >> 2; let v = cache[k];
    if (v < 0) { const r = a[i], G = a[i + 1], B = a[i + 2]; let d1 = 1e9, d2 = 1e9, p = 0, q = 0; for (let t = 0; t < 5; t++) { if (t === 1 && P[1].join() === P[0].join()) continue; const e = (r - P[t][0]) ** 2 + (G - P[t][1]) ** 2 + (B - P[t][2]) ** 2; if (e < d1) { d2 = d1; q = p; d1 = e; p = t; } else if (e < d2) { d2 = e; q = t; } }
      let f = 0; const D = [0, 1, 2].map(z => P[q][z] - P[p][z]), l = D[0] ** 2 + D[1] ** 2 + D[2] ** 2; if (l > 0 && d1 > 60) f = Math.min(.5, Math.max(0, ((r - P[p][0]) * D[0] + (G - P[p][1]) * D[1] + (B - P[p][2]) * D[2]) / l)); const x = [0, 1, 2].map(z => Math.round(Q[p][z] + (Q[q][z] - Q[p][z]) * f)), mk = Math.round((K[p] + (K[q] - K[p]) * f) * 63); v = cache[k] = x[0] >> 0 | x[1] << 8 | x[2] << 16 | mk << 24; }
    b[j] = (v & 0xffffff) | 0xff000000; masque[j] = (v >>> 24) * 4; }
  g.putImageData(out, 0, 0);
  const NUM = { 450: [.405, .765, 132, 5], 125: [.405, .765, 132, 7], 85: [.405, .765, 132, 5], E: [.345, .822, 88, -5] }[n];
  if (NUM && s.numero) for (const gauche of [1, 0]) { const [x, z, h, r] = NUM, X = (x + .45) / 1.75 * W, Y = (1 - (z - .4) / .875) * H / 2 + (gauche ? 0 : H / 2); g.save(); g.translate(X, Y); if (gauche) g.scale(-1, 1); g.rotate(-r * Math.PI / 180); g.font = `italic 900 ${h * W / 2048}px Montserrat,"Arial Black",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = s.c[3]; g.fillText(s.numero, 0, 0); g.restore(); }
  const f = g.getImageData(0, 0, W, H).data; for (let j = 0; j < W * H; j++) f[j * 4 + 3] = masque[j];
  const t = new THREE.DataTexture(new Uint8Array(f.buffer), W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
function plaque(s) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = s.c[2]; g.fillRect(0, 0, 512, 512); g.fillStyle = s.c[0]; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 0); g.lineTo(512, 70); g.lineTo(256, 120); g.lineTo(0, 70); g.fill(); g.fillStyle = s.c[1]; g.beginPath(); g.moveTo(0, 70); g.lineTo(256, 120); g.lineTo(512, 70); g.lineTo(512, 88); g.lineTo(256, 138); g.lineTo(0, 88); g.fill(); g.fillStyle = s.c[3]; g.font = 'italic 900 250px Montserrat,"Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.numero, 246, 318); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/** applique un montage au modèle. m3 : Moto3D ; quoi : 'tout' | 'pieces' */
export function appliquer(m3, n, s, quoi = 'tout') {
  if (quoi === 'tout') { m3.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.name === 'livery') { m.userData.src ||= m.map.image; m3.deco ||= {}; } if (m.name === 'numplate') { m.map?.dispose?.(); m.map = m3.plaqueT = plaque(s); m.color.set('#fff'); } });
    let src; m3.traverse(o => { if (o.isMesh && o.material.name === 'livery') src = o.material.userData.src; }); if (src) { m3.decoT?.dispose(); m3.decoT = deco(n, src, s); } m3.traverse(o => { if (o.isMesh && o.material.name === 'livery') o.material.map = m3.decoT; }); }
  const parMat = {}; for (const id in PIECES) for (const k of PIECES[id].mats) parMat[k] = id;
  m3.traverse(o => { if (!o.isMesh) return; const m = o.material, u = m.userData.u; if (!u?.uUs) return; if (m.name === 'ecran') { m.color.set('#0b1b26'); m.emissive.set('#1c5a78'); m.emissiveIntensity = .5; } u.uUs.value = ['led', 'ecran', 'feu', 'bulle', 'miroir'].includes(m.name) ? 0 : s.usure * (m.name === 'tyre' ? 1 : .9); const id = parMat[m.name]; if (!id) return; const [f, cl] = s.p[id] || [], F = MATIERES[f]; if (!F) return;
    const col = new THREE.Color(id === 'carrosserie' ? s.c[0] : F.teinte ? cl || '#888888' : F.c); if (F.vif) { const h = {}; col.getHSL(h); col.setHSL(h.h, Math.min(1, h.s * F.vif), Math.min(.62, h.l * F.vif)); }
    if (m.name === 'bulle') { m.color.copy(col); m.opacity = .34; m.transparent = true; m.depthWrite = false; m.roughness = .04; m.side = THREE.DoubleSide; return; }
    m.color.copy(m.name === 'livery' ? new THREE.Color('#fff') : col); m.metalness = F.m; m.roughness = F.r; if (m.name === 'livery') m.metalness = F.m * .8;
    const av = [m.clearcoat > 0, m.iridescence > 0, m.sheen > 0].join(); m.clearcoat = F.cc || 0; m.clearcoatRoughness = F.ccr || 0; m.iridescence = F.iri ? .75 : 0; m.iridescenceIOR = 1.7; m.iridescenceThicknessMinimum = F.film || 100; m.iridescenceThicknessMaximum = F.film || 400; m.sheen = F.sh || 0; m.sheenRoughness = .45; m.sheenColor.copy(col).lerp(new THREE.Color('#fff'), .25); if ([m.clearcoat > 0, m.iridescence > 0, m.sheen > 0].join() !== av) m.needsUpdate = true;
    u.uT.value = F.det || 0; u.uMix.value = F.mix ? 1 : 0; u.uMc.value.copy(id === 'carrosserie' ? new THREE.Color(s.c[0]) : col); const k = m3.geo.s; if (m.name === 'exhaust' || m.name === 'pot') u.uCh.value.set(.95 * k, .60 * k, 0, .85 * k); else if (m.name === 'silencer') u.uCh.value.set(.36 * k, .68 * k, .13 * k, .55 * k); else u.uCh.value.set(0, 0, 0, 0); });
}
