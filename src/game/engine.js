/* =========================================================
   GLITCH IN KOCHI — a DevFest Kochi 2026 platformer
   All art is procedural pixel art. Mounted by GameScreen.tsx on /game.
   The code is the game as it was written for a single page, wrapped in startGame(): it finds its elements by id,
   drives them itself and is never re-rendered by React. test/game.mjs runs this file in Node.
   ========================================================= */
/**
 * Starts the game in the page. Call once, after the markup in GameScreen.tsx is in the document.
 * @param {{scoreRun: typeof import("./score.mjs").scoreRun, fonts?: {mono?: string}, standalone?: boolean}} options
 *   scoreRun from score.mjs; fonts: CSS font-family list for canvas text (next/font renames the family);
 *   standalone: the public /glitch page (glitch.devfestkochi.in), where Google sign-in is required and only Monsoon is offered
 */
export function startGame({scoreRun,fonts={},standalone=false}){
const MONO=fonts.mono||'monospace';
const STANDALONE=!!standalone;
const SITE='https://devfestkochi.in';
let VW=480,VH=270,UU=2;const TS=16;
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
ctx.imageSmoothingEnabled=false;
const $=id=>document.getElementById(id);
const GC=['#4285F4','#EA4335','#FBBC04','#34A853'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const approach=(v,t,d)=>v<t?Math.min(v+d,t):Math.max(v-d,t);
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
/* Gameplay plays out the same on every browser, so a recorded Monsoon run can be replayed and checked by organisers.
   The simulation uses only + - * /, Math.floor/round/abs/min/max/sqrt and the two functions below: engines round
   Math.sin, cos, hypot and atan2 their own way. Its randomness comes from grand(), seeded by the server per run.
   Particles, screen shake and other looks stay on Math.random. */
const TAU=6.283185307179586,HPI=1.5707963267948966,PI1=3.141592653589793;
function dsin(x){x-=Math.round(x/TAU)*TAU;if(x>HPI)x=PI1-x;else if(x<-HPI)x=-PI1-x;const q=x*x;
  return x*(1+q*(-1/6+q*(1/120+q*(-1/5040+q*(1/362880+q*(-1/39916800+q*(1/6227020800+q*(-1/1307674368000))))))));}
const dcos=x=>dsin(x+HPI);
let GS=1;
/* The gameplay PRNG restarts from the run's seed and step count whenever a run starts or continues. */
function reseed(seed,n){GS=((seed>>>0)^Math.imul(n>>>0,0x9E3779B1)^0x85EBCA6B)>>>0;}
function grand(){GS=(GS+0x6D2B79F5)>>>0;let t=GS;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}
function R(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h);}
const ov=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},del(k){try{localStorage.removeItem(k);}catch(e){}}};

/* ---------------- LEVEL BUILDER ---------------- */
function B(w,h){
  const g=[];for(let y=0;y<h;y++)g.push(new Array(w).fill(' '));
  const ok=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
  const b={w,h,g,
    fill(x1,y1,x2,y2,c='#'){for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)if(ok(x,y))g[y][x]=c;return b;},
    ground(x1,x2,top,c='#'){return b.fill(x1,top,x2,h-1,c);},
    row(x1,x2,y,c){return b.fill(x1,y,x2,y,c);},
    put(x,y,c){if(ok(x,y))g[y][x]=c;return b;},
    water(x1,x2,top=h-2){return b.fill(x1,top,x2,h-1,'~');},
  };
  return b;
}
/* legend:  # solid  = one-way  ^ spikes  ~ water  g nano-banana bridge
   o banana chip  * gemma gem  C chaya kada (checkpoint)  P start  E launch key  K kili sign
   b bug-crab (theyyam paint)  a auto-rickshaw  w hallucination wisp  c crow
   N cheena-vala net (vertical)  H houseboat  T metro  M plank  V lift
   S A2A relay switch  B boss  p coconut palm */

const LEVELS=[
{ name:'Fort Kochi Shore', ml:'ഫോർട്ട് കൊച്ചി', theme:'fort',
  blurb:'Dawn at the cheena vala, the old Chinese fishing nets. GLITCH dropped the first Launch Key out past the nets and left a trail of bugs along the beach.',
  hints:['Namaskaram, Ammu! <code>← →</code> to run, <code>SPACE</code> to jump. Hold jump to go higher.',
         'Red crabs are bugs. Stomp them from above. Debugging, Kochi style.',
         'Cheena vala! The nets dip and rise. Ride one up to the high ground.',
         'A chaya kada! Touch the tea stall to save your spot. Chaya first, bugs later.'],
  key:{name:'Antigravity',badge:'DOUBLE JUMP',desc:"Google's agentic development platform. In Kochi we take it literally: press jump again in mid-air."},
  build(){const b=B(112,17);
    b.ground(0,14,14).put(2,13,'P').put(5,13,'K');for(let x=7;x<=11;x++)b.put(x,11,'o');
    b.put(1,13,'p').put(12,13,'p');
    b.water(15,17);
    b.ground(18,30,14).put(20,13,'K').put(24,13,'b').fill(27,12,30,13).put(28,11,'K');
    b.water(31,36).put(32,13,'N').put(33,5,'*');
    b.fill(37,10,45,16);for(let x=38;x<=44;x++)b.put(x,9,'o');
    b.ground(46,60,14).put(47,13,'K').put(49,13,'C');
    b.row(51,54,11,'=').row(56,59,8,'=');for(let x=51;x<=54;x++)b.put(x,10,'o');b.put(58,5,'*');
    b.put(53,13,'b').put(57,13,'b');
    b.ground(61,75,14).row(62,64,13,'^');for(let x=66;x<=72;x++)b.put(x,12,'o');b.put(74,13,'p');
    b.water(76,86).put(77,13,'N').put(82,13,'N');
    b.ground(87,111,14).put(88,13,'C');for(let x=89;x<=93;x++)b.put(x,12,'o');
    b.row(90,92,10,'=').put(91,7,'*').put(95,13,'b');
    b.fill(97,12,99,13).fill(100,10,111,13).put(106,9,'E').put(110,9,'p');
    return b;}},
{ name:'Vembanad Backwaters', ml:'വേമ്പനാട് കായൽ', theme:'back',
  blurb:'The key drifted out over the backwaters. Kettuvallams glide past, coconut palms lean over the water, and the first hallucinations hover above the lake.',
  hints:['Antigravity is live! Press jump again in mid-air to <code>DOUBLE JUMP</code>.',
         'Kettuvallam timing is everything. Houseboats don\'t wait for anyone.',
         'Those purple wisps are hallucinations. Very confident, completely wrong. Stomp them.'],
  key:{name:'Jules',badge:'DASH',desc:'The asynchronous coding agent that keeps working while you keep moving. Press SHIFT or X to dash, once per jump.'},
  build(){const b=B(130,17);
    b.ground(0,10,14).put(2,13,'P').put(4,13,'K').put(9,13,'K').put(7,13,'p').put(1,13,'p');
    b.water(11,38).put(12,13,'H');
    b.ground(24,26,14).put(25,13,'p');for(let x=24;x<=26;x++)b.put(x,11,'o');
    b.put(28,13,'H');
    b.ground(39,49,14).put(41,13,'C').put(43,13,'K').put(46,10,'w').put(40,13,'p');for(let x=44;x<=48;x++)b.put(x,12,'o');
    b.fill(50,9,60,16);for(let x=51;x<=59;x++)b.put(x,8,'o');b.put(58,3,'*');
    b.water(61,66);
    b.ground(67,82,11).put(72,8,'w').put(79,7,'w').put(75,10,'b').put(80,10,'C').put(68,10,'p');
    b.water(83,112).put(85,13,'H');
    b.fill(97,10,98,16).put(95,7,'w').put(98,4,'*');
    b.put(100,13,'H');
    b.ground(113,129,14).put(116,13,'b').put(115,13,'p').row(119,121,10,'=').put(120,7,'*');for(let x=117;x<=122;x++)b.put(x,12,'o');
    b.fill(123,12,129,13).put(126,11,'E');
    return b;}},
{ name:'Munnar Tea Hills', ml:'മൂന്നാർ', theme:'munnar', vertical:true,
  blurb:'Somehow GLITCH made it up to the tea estates. A misty vertical climb through the terraces. It is raining, obviously.',
  hints:['Jules is running in the background. Press <code>SHIFT</code> / <code>X</code> to dash. Dash plus double jump crosses big gaps.',
         'Climb the tea terraces. Fall and you\'ll be back here sipping regret.'],
  key:{name:'Gemini CLI',badge:'WALL JUMP',desc:'An open-source AI agent right in your terminal. Run `gemini` and it will help you climb walls too: slide down a wall, then jump off it.'},
  build(){const b=B(40,48);
    b.fill(0,0,0,47).fill(39,0,39,47).ground(1,38,46);
    b.put(3,45,'P').put(5,45,'K').put(12,45,'K');for(let x=20;x<=34;x+=2)b.put(x,45,'o');
    b.row(8,14,43,'=').row(17,23,40,'=');
    b.row(26,33,37,'#').put(29,36,'b');
    b.row(31,37,34,'=').put(36,31,'*');
    b.row(16,23,31,'#').put(17,30,'C');for(let x=25;x<=29;x++)b.put(x,30,'o');
    b.row(6,11,28,'#');
    b.row(1,5,25,'=').put(2,20,'*');
    b.row(8,12,22,'#').put(14,20,'w');
    b.row(15,20,19,'#').row(17,18,18,'^');
    b.row(24,30,16,'=').put(27,13,'c');
    b.row(32,38,13,'#').put(37,10,'*');
    b.row(21,27,10,'#').put(22,9,'C');for(let x=28;x<=31;x++)b.put(x,9,'o');
    b.row(12,17,7,'=');
    b.row(3,9,4,'#').put(5,3,'*');
    // tea-estate rope bridge out to Mattancherry; the key waits on it
    b.row(10,38,4,'=').put(31,3,'E').fill(0,40,0,45,' ').fill(39,0,39,3,' ');
    return b;}},
{ name:'Mattancherry Spice Lanes', ml:'മട്ടാഞ്ചേരി', theme:'matt',
  blurb:'Spice warehouses, antique shops and very territorial crows. The key is somewhere past the rooftops of Jew Town.',
  hints:['Gemini CLI unlocked <code>--walls</code>. Hold toward a wall to slide, then jump to <code>WALL JUMP</code>. Bounce up the gap.',
         'Spice crows guard the lanes. Watch out for broken pottery. It hurts.'],
  key:{name:'Nano Banana',badge:'GHOST BRIDGES',desc:"Gemini's image model, and Kerala's favourite fruit. Imagine a bridge and Nano Banana renders it into existence."},
  build(){const b=B(140,17);
    b.ground(0,26,14).put(2,13,'P').put(4,13,'K');for(let x=8;x<=14;x++)b.put(x,11,'o');b.put(12,13,'b');
    b.fill(21,1,22,10).fill(27,3,40,16);b.put(24,8,'o').put(25,5,'o');
    b.put(30,2,'C');for(let x=32;x<=39;x++)b.put(x,2,'o');b.put(36,1,'c');
    b.ground(41,60,14).put(43,13,'K').row(46,48,13,'^').row(54,55,13,'^').fill(50,12,51,13).put(52,9,'c').put(47,10,'*');
    b.fill(61,16,75,16).row(61,75,15,'^').row(63,65,11,'=').row(68,70,9,'=').row(73,75,11,'=');b.put(69,7,'o').put(64,9,'o').put(74,9,'o');
    b.ground(76,88,14).put(78,13,'C').put(84,13,'b');
    b.fill(83,2,84,10).fill(89,2,104,16).put(83,1,'*');for(let x=90;x<=103;x++)if(x!==97)b.put(x,1,'o');b.put(97,1,'w');
    b.ground(105,139,14).row(112,114,13,'^').put(118,13,'b').put(125,9,'c').row(118,122,10,'=').put(120,8,'*');
    b.fill(130,12,139,13).put(135,11,'E');
    return b;}},
{ name:'Metro to Infopark', ml:'കൊച്ചി മെട്രോ', theme:'metro',
  blurb:'Last stretch to Infopark. Bridges that aren\'t there yet, autos that don\'t brake, and a metro you absolutely cannot miss.',
  hints:['Nano Banana is on. The dotted outlines are bridges. They render solid as you walk on.',
         'Autos don\'t brake for anyone. Jump over them or stomp the canopy.',
         'Catch the metro! Time your double jump onto the roof. Next stop: Infopark.'],
  key:{name:'ADK + A2A',badge:'RELAY SWITCHES',desc:'Agent Development Kit and the Agent2Agent protocol: agents that can talk to each other. With luck, that includes talking through GLITCH.'},
  build(){const b=B(150,17);
    b.ground(0,18,14).put(2,13,'P').put(5,13,'K');
    b.row(19,30,12,'g').put(25,9,'*');for(let x=20;x<=29;x+=3)b.put(x,10,'o');
    b.ground(31,50,14).put(33,13,'C').put(36,13,'K').put(42,13,'a').put(48,13,'K');for(let x=38;x<=46;x++)b.put(x,11,'o');
    b.fill(49,12,50,13).put(52,9,'T').row(55,58,4,'g').put(56,3,'*');
    b.ground(71,97,14).put(78,13,'a').put(88,13,'a').put(82,9,'w').row(84,85,13,'^').put(92,13,'C');
    b.row(94,96,10,'g');
    b.fill(98,6,110,16);for(let x=99;x<=109;x++)b.put(x,5,'o');b.put(104,3,'c');
    b.put(111,7,'T').put(118,3,'w').row(124,126,13,'g').put(125,12,'*');
    b.ground(130,149,14).put(136,13,'a').fill(141,12,149,13).put(145,11,'E');
    return b;}},
{ name:'Main Stage, Infopark', ml:'ഇൻഫോപാർക്ക്', theme:'stage', boss:true,
  blurb:'8:59 AM. Jain University, Infopark campus. GLITCH has hijacked the keynote screen. Ship the fix live, in front of everyone.',
  hints:['GLITCH! Step on all three <code>A2A</code> relays to beam the patched model through it. Dodge the hallucinations!'],
  key:{name:'Gemini 4 Neon',badge:'KEYNOTE READY',desc:'The model behind the keynote demo, recovered and patched. Fast, grounded, and done hallucinating.'},
  build(){const b=B(30,17);
    b.ground(0,29,15).fill(0,0,0,14).fill(29,0,29,14).fill(0,9,0,14,' ');
    b.put(4,14,'P').put(2,14,'K');
    b.row(4,9,11,'=').row(20,25,11,'=').row(12,17,7,'=');
    b.put(6,10,'S').put(23,10,'S').put(14,6,'S').put(14,2,'B');
    return b;}},
];
const TOTALS=(()=>{let o=0,g=0;for(const L of LEVELS){const b=L.build();for(const r of b.g)for(const c of r){if(c==='o')o++;if(c==='*')g++;}}return{o,g};})();

/* ---------------- THEMES ---------------- */
const TH={
 fort:{sky:['#2d2350','#7c3d6c','#e9785c','#ffc77a'],water:'rgba(43,108,163,.88)',waterTop:'#8fd0f5',base:'#a3502f',dark:'#6e2f1d',light:'#c76b44',top:'#e9c98b',topL:'#f8e6b8',topD:'#b98f55',plank:'#7a4b24',plankL:'#b98048',spike:'#dcd6cc'},
 back:{sky:['#4ea8cf','#8fd0e0','#e3f3d9'],water:'rgba(37,118,104,.88)',waterTop:'#9cf0d6',base:'#6b4a2b',dark:'#4a3220',light:'#87603a',top:'#4caf50',topL:'#8ad672',topD:'#2e7d32',plank:'#7a4b24',plankL:'#b98048',spike:'#dcd6cc'},
 munnar:{sky:['#7f9b90','#adc4b6','#dde8dd'],water:'rgba(60,111,122,.88)',waterTop:'#bde',base:'#4e3626',dark:'#33231a',light:'#6a4a34',top:'#2e7d32',topL:'#66c25e',topD:'#1b5e20',plank:'#9c8a34',plankL:'#d9c95f',spike:'#d0d0d0'},
 matt:{sky:['#2a1b47','#6e3769','#cf6478','#f3a85c'],water:'rgba(43,108,163,.88)',waterTop:'#8fd0f5',base:'#8d7b68',dark:'#5f5145',light:'#ae9c86',top:'#b5532f',topL:'#de7c4e',topD:'#7f3a22',plank:'#c0392b',plankL:'#f4efe6',spike:'#c9773f'},
 metro:{sky:['#050920','#141440','#38214f'],water:'rgba(43,108,163,.88)',waterTop:'#8fd0f5',base:'#4f566b',dark:'#343a4c',light:'#6e768e',top:'#f9c33c',topL:'#fff0a0',topD:'#24242a',plank:'#8e97ab',plankL:'#c9d0de',spike:'#e0e0e8'},
 stage:{sky:['#06030c','#120a20','#211236'],water:'rgba(43,108,163,.88)',waterTop:'#8fd0f5',base:'#1f172d',dark:'#130e1c',light:'#2d2341',top:'#4285F4',topL:'#fff',topD:'#000',plank:'#3a3352',plankL:'#7a70a0',spike:'#e0e0e8'},
};

/* ---------------- SPRITES ---------------- */
function mkSprite(rows,pal){const h=rows.length,w=rows[0].length,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');for(let j=0;j<h;j++)for(let i=0;i<w;i++){const ch=rows[j][i];if(ch!=='.'&&pal[ch]){x.fillStyle=pal[ch];x.fillRect(i,j,1,1);}}return c;}
function outline(src,col){const c=document.createElement('canvas');c.width=src.width+2;c.height=src.height+2;const x=c.getContext('2d');
  const t=document.createElement('canvas');t.width=src.width;t.height=src.height;const tx=t.getContext('2d');tx.drawImage(src,0,0);tx.globalCompositeOperation='source-in';tx.fillStyle=col;tx.fillRect(0,0,t.width,t.height);
  for(const[dx,dy]of[[0,1],[2,1],[1,0],[1,2]])x.drawImage(t,dx,dy);x.drawImage(src,1,1);return c;}
function flip(src){const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(src,0,0);return c;}
/* Ammu: GDG Cochin volunteer. Generated pose-by-pose: high ponytail, gold jhumka,
   DevFest tee + lanyard, jeans, white sneakers. 18x26 canvas, feet on row 25, facing right. */
const APAL={h:'#1b1420',hl:'#45334d',s:'#c98a5a',sd:'#9c623b',e:'#140d1f',t:'#4285F4',td:'#2c5fc4',tl:'#8ab4ff',j:'#34497a',jd:'#22305a',sh:'#f4ecd8',shd:'#b9ae9c',ly:'#FBBC04',bw:'#ffffff',r:'#EA4335',g:'#34A853'};
function mkAmmu(o){const c=document.createElement('canvas');c.width=18;c.height=26;const x=c.getContext('2d');
  const P=(px,py,w,h,col)=>{x.fillStyle=APAL[col]||col;x.fillRect(Math.round(px),Math.round(py),w,h);};
  const seg=(a,b,col,t=2)=>{const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),1);for(let i=0;i<=n;i++)P(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,t,t,col);};
  const l=o.l||0,b=o.b||0;
  const leg=(L,col)=>{seg([L[0]+l*.5,17+b],[L[1],L[2]],col);seg([L[1],L[2]],[L[3],L[4]-1],col);P(L[3],L[4],4,1,'sh');P(L[3],L[4]+1,4,1,'shd');P(L[3]+3,L[4],1,1,'r');};
  const arm=(A,front)=>{const sh=[A[0]+l,11+b],el=[A[1]+l,A[2]+b],hd=[A[3]+l,A[4]+b];seg(sh,el,front?'t':'td');seg(el,hd,front?'s':'sd',front?2:1);P(hd[0],hd[1],2,2,front?'s':'sd');};
  const T=o.tail;
  leg(o.legs[0],'jd');arm(o.arms[0],false);
  // high ponytail: red hair tie at the crown, shorter, fuller tail that still swings with o.tail
  {const H=[3+l,2+b],sc=.65,PM=[H[0]+(T[0]-3)*sc,H[1]+(T[1]-3)*sc],PE=[H[0]+(T[2]-3)*sc,H[1]+(T[3]-3)*sc];
   seg([H[0]-1,H[1]],PM,'h',3);seg(PM,PE,'h',2);P(PE[0]-1,PE[1]+1,2,1,'h');P(PE[0]+1,PE[1]+1,1,1,'hl');
   P(H[0],H[1],2,2,'r');P(H[0]+1,H[1],1,1,'#ff8a80');}
  // torso: DevFest tee, lanyard, badge
  P(6+l,10+b,6,6,'t');P(6+l,10+b,1,6,'td');P(11+l,11+b,1,4,'tl');P(8+l,10+b,3,1,'sd');
  P(7+l,11+b,1,2,'ly');P(9+l,11+b,1,2,'ly');P(7+l,13+b,3,2,'bw');P(7+l,13+b,1,1,'t');P(8+l,13+b,1,1,'r');P(9+l,13+b,1,1,'g');
  P(6+l*.5,16+b,6,1,'jd');P(6+l*.5,17+b,6,1,'j');
  // head
  P(6+l,1+b,5,1,'h');P(5+l,2+b,7,2,'h');P(6+l,1+b,3,1,'hl');P(4+l,3+b,2,6,'h');
  P(6+l,4+b,6,5,'s');P(7+l,9+b,4,1,'s');P(6+l,4+b,6,1,'h');P(6+l,5+b,1,1,'h');
  P(7+l,6+b,1,2,'sd');P(7+l,8+b,1,1,'ly');P(12+l,6+b,1,1,'s');P(9+l,5+b,2,1,'e');P(9+l,8+b,1,1,'#de7f6e');
  if(o.blink)P(10+l,7+b,1,1,'e');else{P(10+l,6+b,1,2,'e');}
  P(11+l,8+b,1,1,'sd');P(8+l,10+b,2,1,'sd');
  leg(o.legs[1],'j');arm(o.arms[1],true);
  return c;}
const AM={};{const mk=o=>{const s=outline(mkAmmu(o),'#120a18');return[s,flip(s)];};
  const idle={legs:[[7,7,21,6,24],[9,10,21,10,24]],arms:[[7,6,13,6,15],[10,11,13,11,15]],tail:[2,7,2,12]};
  AM.idle=[mk(idle),mk({...idle,b:1,arms:[[7,6,13,6,14],[10,11,13,11,14]]})];AM.blink=mk({...idle,blink:1});
  AM.run=[];for(let k=0;k<6;k++){const ph=k/6*Math.PI*2,lg=(hip,a)=>{const fx=Math.round(hip+4*Math.sin(a)),lift=Math.max(0,Math.cos(a))*3;return[hip,Math.round((hip+fx)/2+1+lift*.5),Math.round(21-lift*.7),fx,Math.round(24-lift)];};
    const sw=-Math.sin(ph);
    AM.run.push(mk({l:1,b:[1,0,0,1,0,0][k],legs:[lg(7,ph+Math.PI),lg(9,ph)],arms:[[7,Math.round(7-2*sw),13,Math.round(7-4*sw),14],[10,Math.round(10+2*sw),13,Math.round(10+4*sw+1),sw>0?13:14]],tail:[1,5,0,8+(k%2)]}));}
  AM.jump=mk({legs:[[7,6,21,5,23],[9,12,19,11,21]],arms:[[7,5,9,4,7],[10,12,9,13,7]],tail:[2,8,2,12]});
  AM.fall=mk({legs:[[7,5,20,4,23],[9,12,20,12,23]],arms:[[7,4,10,3,8],[10,13,10,14,8]],tail:[2,2,0,1]});
  AM.wall=mk({b:1,legs:[[7,7,21,7,24],[9,12,19,13,21]],arms:[[7,6,13,6,15],[10,13,9,15,7]],tail:[2,7,1,11]});
  AM.dash=mk({l:2,b:1,legs:[[7,4,19,1,20],[9,12,19,13,22]],arms:[[7,4,12,1,11],[10,7,13,4,13]],tail:[1,4,0,5]});
  AM.crouch=mk({b:3,legs:[[7,5,21,6,24],[9,12,21,11,24]],arms:[[7,6,13,6,15],[10,11,13,12,15]],tail:[2,8,3,12]});}
const KPAL={G:'#3fd06a',g:'#1f8a3a',k:'#101010',r:'#e63b2e',y:'#f0b030',R:'#d23a6a'};
const KILI=[["...GGG...","..GGGkG..",".GGGGGGrr","GGGGGGGr.","GgggGGG..",".gGGGR...","..y.y...."],["...GGG...","..GGGkG..",".GGGGGGrr","GgGGGGGr.","GGgggGG..",".gggGR...","..y.y...."]].map(r=>{const s=outline(mkSprite(r,KPAL),'#0c1a10');return[s,flip(s)];});

/* The "bug" enemy: a theyyam crab, red and gold paint with a theyyam headdress behind. Drawn over its 14x9 hitbox,
   facing left; the headdress and claws stick out beyond the hitbox on purpose. CRAB[walk][beads][facingRight], each
   32x28 with the hitbox's top-left at (9,14). */
const CRAB=(()=>{
  const legs=(Q,f,c)=>{Q(1,6,1,1,c);Q(0,7,1,1,c);Q(-1,8+f,1,1,c);Q(3,7,1,1,c);Q(2,8,1,1,c);Q(2,9-f,1,1,c);Q(4,8,1,1,c);Q(4,9,1,1,c);};
  const claw=(Q,f,C,L,D,tip)=>{Q(1,4,1,1,C);Q(0,3,1,2,C);Q(-1,2,1,1,C);
    if(f){Q(-3,-4,3,1,C);Q(-2,-3,2,1,C);Q(-3,-4,1,1,tip||L);Q(-3,0,4,2,C);Q(-3,1,4,1,D);Q(-1,-2,2,2,C);}
    else{Q(-3,-2,4,4,C);Q(-3,-2,2,1,L);Q(-3,0,2,1,D);Q(-3,-2,1,1,tip||L);Q(0,1,1,1,D);}};
  const theyyam=(P,M,f,beat)=>{const Rr='#d6262e',Y='#f6b500',W='#fff6e0',K='#1a0f12',Dk='#9c1a20';
    const disc=(r,col)=>{for(let y=-Math.ceil(r);y<=0;y++){const hw=Math.round(Math.sqrt(Math.max(0,r*r-y*y)));P(7-hw,3+Math.round(y*.85),hw*2,1,col);}};
    disc(10,Rr);disc(8.5,Y);disc(7,W);disc(5.5,Dk);
    for(let a=0;a<=10;a++){const an=Math.PI+a/10*Math.PI;P(Math.round(7+Math.cos(an)*9.3),3+Math.round(Math.sin(an)*9.3*.85),1,1,(a+beat)%2?W:K);}
    for(const Q of[P,M]){legs(Q,Q===P?f:1-f,Dk);claw(Q,f,Rr,'#ff6a5a',Dk,Y);}
    P(3,2,8,1,Rr);P(2,3,10,1,Rr);P(1,4,12,2,Rr);P(2,6,10,1,Rr);P(3,7,8,1,Dk);
    P(3,3,3,1,K);P(8,3,3,1,K);P(4,3,1,1,W);P(9,3,1,1,W);
    P(6,2,2,3,Y);P(6,3,2,1,W);P(4,5,6,1,Y);P(5,6,4,1,K);P(2,4,1,2,W);P(11,4,1,2,W);};
  const frame=(f,beat)=>{const c=document.createElement('canvas');c.width=30;c.height=26;const x=c.getContext('2d'),ox=8,oy=13;
    const P=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(ox+a,oy+b,w,h);},M=(a,b,w,h,col)=>P(14-a-w,b,w,h,col);
    theyyam(P,M,f,beat);const s=outline(c,'#120a18');return[s,flip(s)];};
  return[0,1].map(f=>[0,1].map(beat=>frame(f,beat)));})();
/* ---------------- AUDIO ---------------- */
const AU={ctx:null,on:store.get('gik_snd',true),master:null,noise:null,music:null};
function audioInit(){
  if(AU.ctx){if(AU.ctx.state==='suspended')AU.ctx.resume();return;}
  try{AU.ctx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  const a=AU.ctx;AU.master=a.createGain();AU.master.gain.value=AU.on?.55:0;AU.master.connect(a.destination);
  AU.music=a.createGain();AU.music.gain.value=.55;AU.music.connect(AU.master);
  const n=a.createBuffer(1,a.sampleRate*.5,a.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.noise=n;
  startMusic();
}
function osc(f,t,dur,type='square',vol=.12,slide=0,dest){const a=AU.ctx;if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dest||AU.master);o.start(t);o.stop(t+dur+.02);}
function nz(t,dur,vol,freq,type='bandpass',dest){const a=AU.ctx;if(!a)return;const s=a.createBufferSource();s.buffer=AU.noise;const f=a.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=a.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(dest||AU.master);s.start(t);s.stop(t+dur+.02);}
function sfx(k){const a=AU.ctx;if(!a||!AU.on)return;const t=a.currentTime;
  switch(k){
    case'jump':osc(380,t,.12,'square',.07,320);break;
    case'dj':osc(560,t,.14,'square',.07,500);osc(840,t+.04,.1,'triangle',.05,300);break;
    case'dash':nz(t,.18,.18,1800);osc(220,t,.12,'sawtooth',.04,-120);break;
    case'chip':osc(988,t,.06,'square',.05);osc(1319,t+.05,.09,'square',.05);break;
    case'gem':[784,988,1175,1568].forEach((f,i)=>osc(f,t+i*.06,.14,'triangle',.08));break;
    case'stomp':osc(240,t,.12,'square',.1,-160);nz(t,.08,.15,600);break;
    case'die':osc(420,t,.45,'sawtooth',.09,-360);nz(t,.25,.12,400);break;
    case'cp':[523,659,784,1047].forEach((f,i)=>osc(f,t+i*.07,.16,'triangle',.08));break;
    case'key':[523,659,784,1047,784,1047,1319].forEach((f,i)=>osc(f,t+i*.09,.22,'square',.06));break;
    case'zap':nz(t,.35,.25,3000,'highpass');osc(90,t,.4,'sawtooth',.12,400);break;
    case'boss':osc(110,t,.8,'sawtooth',.12,-60);nz(t,.6,.2,300);break;
    case'shoot':osc(660,t,.15,'triangle',.05,-400);break;
    case'land':nz(t,.05,.06,500);break;
  }}
function chenda(t,low,v=1){if(low){osc(150,t,.16,'sine',.22*v,-95,AU.music);nz(t,.06,.1*v,900,'bandpass',AU.music);}else nz(t,.035,.06*v,3200,'highpass',AU.music);}
const MEL=[[0,-1,2,-1,4,-1,2,4,5,-1,4,-1,2,-1,-1,-1],[4,-1,5,4,2,-1,0,-1,2,-1,4,-1,0,-1,-1,-1],[0,-1,2,-1,4,-1,6,5,4,-1,2,-1,4,-1,-1,-1],[5,-1,4,-1,2,-1,4,2,0,-1,-1,-1,0,-1,-1,-1]];
const SCALE=[0,2,4,7,9,12,14];const ROOTS=[62,64,57,60,62,55];
function startMusic(){let next=AU.ctx.currentTime+.1,i=0;const bpm=112,step=60/bpm/4;
  setInterval(()=>{const a=AU.ctx;if(!a)return;
    if(next<a.currentTime-.1)next=a.currentTime+.05; // after a stall, carry on; don't play the missed beats at once
    while(next<a.currentTime+.15){sched(i,next);next+=step;i++;}},30);
  // Drums and tune together: on the title, the story and the game itself. Pause and finish screens are quiet.
  function sched(i,t){if(!AU.on||!['play','title','intro','story'].includes(state))return;const s=i%16,bar=Math.floor(i/16)%4;const boss=W&&W.arena&&W.arena.locked&&!W.boss.dead&&state==='play';
    if([0,3,6,8,11,14].includes(s))chenda(t,true,boss?1.2:.9);else if(s%2)chenda(t,false,.8);
    if(boss&&s%4===2)chenda(t,true,.6);
    const root=ROOTS[W?W.zi:0];const n=MEL[bar][s];if(n>=0)osc(440*Math.pow(2,(root+SCALE[n]+12-69)/12),t,.18,'triangle',.05,0,AU.music);
    if(s%4===0)osc(440*Math.pow(2,(root-12+(bar===3?-2:0)-69)/12),t,.2,'square',.025,0,AU.music);
  }}
function setSound(on){AU.on=on;store.set('gik_snd',on);if(AU.master)AU.master.gain.value=on?.55:0;$('sndBtn').textContent=on?'Sound: on':'Sound: off';}
// Left in the background (another app, a locked phone), the game goes silent.
document.addEventListener('visibilitychange',()=>{if(AU.ctx)document.hidden?AU.ctx.suspend():AU.ctx.resume();});

/* ---------------- BACKGROUNDS ---------------- */
function layer(w,h,fn,wrap=true){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');for(const d of wrap?[0,-w,w]:[0]){x.save();x.translate(d,0);fn(x,rng(w*7+h));x.restore();}return c;}
function palmSil(c,x,base,h,col,lean=1){c.fillStyle=col;let px=x,py=base;for(let i=0;i<h;i+=3){px+=lean*(i/h)*1.1;c.fillRect(px|0,(base-i)|0,3,3);py=base-i;}
  c.strokeStyle=col;c.lineWidth=2;for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.55;c.beginPath();c.moveTo(px+1,py);const ex=px+Math.cos(a)*18,ey=py+Math.sin(a)*8+Math.abs(k-3)*3;c.quadraticCurveTo(px+Math.cos(a)*10,py-6,ex,ey+6);c.stroke();}}
function cheenaVala(c,x,base,s,col){c.strokeStyle=col;c.fillStyle=col;c.lineWidth=Math.max(1,2*s);
  c.fillRect(x-16*s,base-3*s,34*s,3*s);const tx=x+60*s,ty=base-62*s;
  c.beginPath();c.moveTo(x,base-2*s);c.lineTo(tx,ty);c.moveTo(x+8*s,base-2*s);c.lineTo(tx,ty);c.stroke();
  c.lineWidth=1;c.beginPath();c.moveTo(tx,ty);c.lineTo(x-26*s,base-22*s);c.stroke();
  for(let i=0;i<4;i++){c.fillRect(x-26*s+i*5*s,base-22*s+i*3*s,3*s,3*s);}
  const l=tx-26*s,r=tx+26*s,ny=ty+36*s;c.lineWidth=Math.max(1,1.5*s);c.beginPath();c.moveTo(tx,ty);c.lineTo(l,ny);c.moveTo(tx,ty);c.lineTo(r,ny);c.stroke();
  c.globalAlpha=.55;c.lineWidth=1;c.beginPath();c.moveTo(l,ny);c.quadraticCurveTo(tx,ny+14*s,r,ny);for(let i=1;i<6;i++){const xx=l+(r-l)*i/6;c.moveTo(xx,ny+ (i===3?7:5)*s);c.lineTo(tx,ty+8*s);}c.stroke();c.globalAlpha=1;}
const BG={};
function getBG(th){if(BG[th])return BG[th];let L=[];
 if(th==='fort'){
  L.push({f:.06,c:layer(960,270,(c,r)=>{const g=c.createRadialGradient(330,138,4,330,138,110);g.addColorStop(0,'rgba(255,224,150,.95)');g.addColorStop(.25,'rgba(255,180,120,.35)');g.addColorStop(1,'rgba(255,150,100,0)');c.fillStyle=g;c.fillRect(190,20,280,240);c.fillStyle='#ffe6a8';c.beginPath();c.arc(330,140,22,0,7);c.fill();
    R(c,0,168,960,102,'#3d5b8f');R(c,0,168,960,2,'#6f86b8');for(let i=0;i<140;i++)R(c,r()*960,172+r()*96,6+r()*26,1,`rgba(255,${190+r()*40|0},150,${.15+r()*.3})`);for(let i=0;i<30;i++)R(c,310+(r()-.5)*40,172+i*3,20+r()*30,1,'rgba(255,220,150,.45)');})});
  L.push({f:.22,c:layer(960,270,(c,r)=>{cheenaVala(c,80,176,1,'#3a2443');cheenaVala(c,420,176,.75,'#43304e');cheenaVala(c,740,176,1.15,'#3a2443');R(c,560,170,24,4,'#3a2443');R(c,556,168,4,3,'#3a2443');})});
  L.push({f:.5,c:layer(960,270,(c,r)=>{for(let i=0;i<6;i++)palmSil(c,40+i*170+r()*60,272,90+r()*50,'#2a1832',r()>.5?1:-1);})});
 }else if(th==='back'){
  L.push({f:.06,c:layer(960,270,(c,r)=>{R(c,0,156,960,16,'#3f7158');for(let i=0;i<60;i++)palmSil(c,i*16+r()*10,164,18+r()*22,'#356549',r()>.5?1:-1);R(c,0,170,960,100,'#5aa79c');for(let i=0;i<120;i++)R(c,r()*960,174+r()*90,8+r()*30,1,'rgba(230,255,240,.25)');})});
  L.push({f:.22,c:layer(960,270,(c,r)=>{for(const hx of[120,520,820]){R(c,hx,196,74,8,'#3b2a1e');R(c,hx-6,190,8,8,'#3b2a1e');R(c,hx+72,190,8,8,'#3b2a1e');c.fillStyle='#5b4229';c.beginPath();c.ellipse(hx+37,192,32,10,0,Math.PI,0);c.fill();}for(let i=0;i<5;i++)palmSil(c,r()*960,200,60+r()*30,'#24493a',r()>.5?1:-1);})});
 }else if(th==='munnar'){
  const hill=(c,col,stripe,base,amp,seed)=>{const r=rng(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,270);let pts=[];for(let x=0;x<=960;x+=40){const y=base-amp*(.5+.5*Math.sin(x/960*Math.PI*4+seed))-r()*14;pts.push([x,y]);}pts[pts.length-1][1]=pts[0][1];c.lineTo(0,pts[0][1]);for(const[x,y]of pts)c.lineTo(x,y);c.lineTo(960,270);c.closePath();c.fill();
   c.save();c.clip();c.strokeStyle=stripe;c.lineWidth=2;for(let y=base-amp-20;y<270;y+=6){c.beginPath();for(let x=0;x<=960;x+=8)c.lineTo(x,y+Math.sin(x/960*Math.PI*28+y/30)*4);c.stroke();}c.restore();};
  L.push({f:.05,c:layer(960,270,(c)=>{hill(c,'#90b29d','rgba(255,255,255,0)',150,40,1);})});
  L.push({f:.16,c:layer(960,270,(c)=>{hill(c,'#5c9468','#6aa673',190,46,2.4);})});
  L.push({f:.34,c:layer(960,270,(c,r)=>{hill(c,'#3c7646','#4b8a55',236,40,4.1);for(let i=0;i<14;i++){const x=r()*960;R(c,x,150+r()*60,2,120,'#2b3d30');c.fillStyle='#2f5b37';c.fillRect(x-6,150+r()*40,14,10);}})});
 }else if(th==='matt'){
  L.push({f:.06,c:layer(960,270,(c,r)=>{c.fillStyle='rgba(243,201,139,.18)';c.beginPath();c.arc(820,46,16,0,7);c.fill();c.fillStyle='#f3c98b';c.beginPath();c.arc(820,46,9,0,7);c.fill();
    for(let x=0;x<960;){let w=40+r()*50|0;if(960-(x+w)<40)w=960-x;const h=50+r()*50|0;R(c,x,200-h,w,h+70,'#4a2a4f');c.fillStyle='#4a2a4f';c.beginPath();c.moveTo(x-4,200-h);c.lineTo(x+w/2,200-h-18);c.lineTo(x+w+4,200-h);c.fill();x+=w;}
    R(c,600,70,22,140,'#3f2244');c.fillStyle='#3f2244';c.beginPath();c.moveTo(596,70);c.lineTo(611,40);c.lineTo(626,70);c.fill();R(c,606,80,10,10,'#f3c98b');R(c,610,82,1,5,'#3f2244');R(c,610,86,4,1,'#3f2244');})});
  L.push({f:.24,c:layer(960,270,(c,r)=>{const cols=['#2f6f9f','#e0b347','#d9d2c2','#5c9c7c','#b8573a','#7a5ea8'];for(let x=0;x<960;){let w=60+r()*50|0;if(960-(x+w+6)<60)w=960-x-6;const h=80+r()*60|0,col=cols[r()*cols.length|0];R(c,x,270-h,w,h,col);R(c,x,270-h,w,3,'rgba(255,255,255,.25)');c.fillStyle='#8a3a22';c.beginPath();c.moveTo(x-6,270-h);c.lineTo(x+w/2,270-h-22);c.lineTo(x+w+6,270-h);c.fill();
     for(let wy=270-h+14;wy<250;wy+=26)for(let wx=x+8;wx<x+w-14;wx+=18){R(c,wx,wy,10,14,'#2a1a2a');R(c,wx-2,wy,2,14,'#1f4f6f');R(c,wx+10,wy,2,14,'#1f4f6f');if(r()<.4)R(c,wx+2,wy+2,6,10,'#ffcf6a');}x+=w+6;}
    c.strokeStyle='rgba(40,20,30,.7)';c.lineWidth=1;const N=5,SW=960/N,ys=[];for(let i=0;i<N;i++)ys.push(110+r()*30|0);ys.push(ys[0]);for(let i=0;i<N;i++){const x0=i*SW,y0=ys[i],y1=ys[i+1],sag=26;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x0+SW/2,(y0+y1)/2+sag,x0+SW,y1);c.stroke();for(let k=1;k<10;k++){const t=k/10,u=1-t;const px=x0+SW*t,py=u*u*y0+2*u*t*((y0+y1)/2+sag)+t*t*y1;R(c,px|0,(py|0)+1,2,2,GC[k%4]);}}})});
 }else if(th==='metro'){
  L.push({f:.03,c:layer(960,270,(c,r)=>{for(let i=0;i<120;i++)R(c,r()*960,r()*160,1,1,`rgba(255,255,255,${.3+r()*.7})`);c.fillStyle='#eae2c8';c.beginPath();c.arc(150,52,12,0,7);c.fill();c.fillStyle='#141440';c.beginPath();c.arc(155,49,11,0,7);c.fill();})});
  L.push({f:.1,c:layer(960,270,(c,r)=>{for(let x=0;x<960;){const w=26+r()*40|0,h=60+r()*110|0;R(c,x,270-h,w,h,'#1b2048');for(let wy=270-h+6;wy<262;wy+=7)for(let wx=x+3;wx<x+w-3;wx+=6)if(r()<.35)R(c,wx,wy,3,3,r()<.8?'#ffd56a':'#7fd3ff');x+=w+3+r()*6;}
    R(c,420,40,70,230,'#232a5c');for(let wy=50;wy<262;wy+=8)for(let wx=426;wx<486;wx+=8)if(r()<.6)R(c,wx,wy,4,4,'#9fe3ff');c.font='16px '+MONO;c.fillStyle='#7fd3ff';c.fillText('INFOPARK',423,34);R(c,452,14,2,14,'#9aa');R(c,451,12,4,3,'#EA4335');})});
  L.push({f:.3,c:layer(960,270,(c,r)=>{R(c,0,180,960,10,'#2b2f4f');R(c,0,180,960,2,'#4b5180');for(let x=20;x<960;x+=120){R(c,x,190,12,80,'#262a46');R(c,x-6,188,24,6,'#2f3456');}for(let x=0;x<960;x+=24)R(c,x,183,2,2,'#7fd3ff');})});
 }else if(th==='stage'){L=[];}
 BG[th]={L};return BG[th];}
const skyCache={};
function sky(th){if(skyCache[th])return skyCache[th];const g=ctx.createLinearGradient(0,0,0,VH);const s=TH[th].sky;s.forEach((c,i)=>g.addColorStop(i/(s.length-1),c));return skyCache[th]=g;}
function drawBGTheme(th,cx,cy,maxY){ctx.fillStyle=sky(th);ctx.fillRect(0,0,VW,VH);
  for(const l of getBG(th).L){const lw=l.c.width;let ox=-((cx*l.f)%lw);const oy=VH-270+Math.round((maxY-cy)*l.f*.9);for(let x=ox;x<VW;x+=lw)ctx.drawImage(l.c,Math.round(x),oy);}
  if(th==='stage')drawStageBG();
  if(th==='munnar'){ctx.fillStyle='rgba(235,245,240,.18)';ctx.fillRect(0,0,VW,VH);}}
function drawBG(cx,cy,dt){const z=W.zones[zoneAt(cx+VW/2)],th=z.L.theme,bg=W.bg;
  if(th!==bg.th){bg.prev=bg.th;bg.th=th;bg.f=1;}bg.f=Math.max(0,bg.f-dt*1.3);
  const maxY=z.ry1*TS-VH;
  if(bg.f>0&&bg.prev){drawBGTheme(bg.prev,cx,cy,maxY);ctx.globalAlpha=1-bg.f;drawBGTheme(th,cx,cy,maxY);ctx.globalAlpha=1;}
  else drawBGTheme(th,cx,cy,maxY);}
function drawDoor(){const A=W.arena;for(let ty=A.ty0;ty<=A.ty1;ty++){const X=A.x,Y=ty*TS;R(ctx,X,Y,16,16,'#2d2341');R(ctx,X+2,Y,12,16,'#130e1c');for(let k=0;k<4;k++)R(ctx,X+3,Y+k*4+1,10,2,k%2?'#FBBC04':'#1f172d');}}
function drawStageBG(){ctx.save();ctx.translate(Math.round((VW-480)/2),VH-270);drawStageBG0();ctx.restore();}
function drawStageBG0(){const t=W.t;
  for(let i=0;i<4;i++){const a=Math.sin(t*.7+i*1.7)*.5;ctx.save();ctx.translate(60+i*120,0);ctx.rotate(a);const g=ctx.createLinearGradient(0,0,0,260);g.addColorStop(0,GC[i]+'55');g.addColorStop(1,GC[i]+'00');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,0);ctx.lineTo(50,260);ctx.lineTo(-50,260);ctx.fill();ctx.restore();}
  const sx=140,sy=14,sw=200,sh=70;R(ctx,sx-4,sy-4,sw+8,sh+8,'#2a2240');R(ctx,sx,sy,sw,sh,'#0b0f1e');
  const hp=W.boss?W.boss.hp:0,dead=W.boss&&W.boss.dead;
  ctx.save();ctx.beginPath();ctx.rect(sx,sy,sw,sh);ctx.clip();
  if(!dead){for(let i=0;i<14;i++){const y=sy+Math.random()*sh,h=1+Math.random()*4;R(ctx,sx+(Math.random()-.5)*20,y,sw,h,['#ff2bd6','#00f0ff','#3b1a5a','#ffffff22'][i%4]);}
    ctx.font='16px '+MONO;ctx.fillStyle='#ff4b8a';ctx.textAlign='center';ctx.fillText('KEYNOTE.EXE HAS STOPPED',sx+sw/2+(Math.random()-.5)*3,sy+34);ctx.fillStyle='#ffffffaa';ctx.fillText('RELAYS '+(3-hp)+'/3',sx+sw/2,sy+48);}
  else{for(let i=0;i<4;i++)R(ctx,sx+16+i*43,sy+44,36,4,GC[i]);ctx.textAlign='center';ctx.font='32px '+MONO;ctx.fillStyle='#fff';ctx.fillText('DEVFEST KOCHI',sx+sw/2,sy+24);ctx.font='16px '+MONO;ctx.fillText('2026 · INFOPARK',sx+sw/2,sy+38);ctx.fillStyle='#FBBC04';ctx.fillText('BUILD · SECURE · SCALE',sx+sw/2,sy+62);}
  ctx.restore();ctx.textAlign='left';
  for(const sx2 of[40,420]){R(ctx,sx2,100,22,40,'#17121f');ctx.fillStyle='#2b2238';ctx.beginPath();ctx.arc(sx2+11,112,6,0,7);ctx.arc(sx2+11,128,8,0,7);ctx.fill();}
  ctx.fillStyle='#0a0710';for(let i=0;i<40;i++){const x=i*12+(i%3)*4,h=8+(i*7%5);ctx.beginPath();ctx.arc(x,262-h+Math.sin(t*6+i)*(W.boss&&W.boss.dead?3:0),6,0,7);ctx.fill();}
}

/* ---------------- TILE PRE-RENDER ---------------- */
const isSolidCh=c=>c==='#';
function drawSolid(c,th,x,y,tx,ty,top,lE,rE){const p=TH[th],r=rng(tx*73856093^ty*19349663);R(c,x,y,16,16,p.base);
  if(th==='fort'){R(c,x,y+7,16,1,p.dark);R(c,x+(ty%2?4:12),y,1,7,p.dark);R(c,x+(ty%2?12:4),y+8,1,8,p.dark);for(let i=0;i<5;i++){const a=r()*14|0,b=r()*14|0;R(c,x+a,y+b,2,1,p.dark);R(c,x+a,y+b+1,2,1,p.light);}}
  else if(th==='back'||th==='munnar'){for(let i=0;i<4;i++)R(c,x+(r()*14|0),y+(r()*14|0),2,1,p.light);for(let i=0;i<3;i++)R(c,x+(r()*15|0),y+(r()*15|0),1,1,p.dark);}
  else if(th==='matt'){R(c,x,y+7,16,1,p.dark);R(c,x,y+15,16,1,p.dark);R(c,x+(ty%2?3:11),y,1,7,p.dark);R(c,x+(ty%2?11:3),y+8,1,7,p.dark);R(c,x,y,16,1,p.light);R(c,x,y+8,16,1,p.light);}
  else if(th==='metro'){R(c,x,y,1,16,p.light);R(c,x+15,y,1,16,p.dark);R(c,x+3,y+3,1,1,p.dark);R(c,x+12,y+12,1,1,p.dark);if(ty%2)R(c,x,y+15,16,1,p.dark);}
  else if(th==='stage'){R(c,x,y,16,1,p.light);R(c,x,y,1,16,p.light);}
  if(lE)R(c,x,y,1,16,p.dark);if(rE)R(c,x+15,y,1,16,p.dark);
  if(top){
    if(th==='fort'){R(c,x,y,16,4,p.top);R(c,x,y,16,1,p.topL);R(c,x,y+4,16,1,p.topD);for(let i=0;i<3;i++)R(c,x+(r()*15|0),y+1+(r()*3|0),1,1,p.topD);}
    else if(th==='back'){R(c,x,y,16,5,p.top);R(c,x,y,16,1,p.topL);R(c,x,y+5,16,1,p.topD);for(let i=0;i<4;i++){const bx=x+(r()*15|0);R(c,bx,y-2,1,2,p.top);R(c,bx,y-2,1,1,p.topL);}}
    else if(th==='munnar'){R(c,x,y-1,16,6,p.top);for(let i=0;i<3;i++){R(c,x+i*6,y-3,5,2,p.top);R(c,x+i*6+1,y-3,2,1,p.topL);}R(c,x,y+5,16,1,p.topD);for(let i=0;i<4;i++)R(c,x+(r()*15|0),y+(r()*4|0),1,1,p.topL);}
    else if(th==='matt'){R(c,x,y-1,16,5,p.top);R(c,x,y-1,16,1,p.topL);for(let i=0;i<4;i++)R(c,x+i*4,y+3,3,1,p.topD);}
    else if(th==='metro'){R(c,x,y,16,3,p.topD);for(let i=0;i<4;i++)R(c,x+i*4+((tx*16)%4?0:0),y,2,3,p.top);R(c,x,y+3,16,1,p.light);}
    else if(th==='stage'){const col=GC[tx%4];R(c,x,y,16,2,col);c.fillStyle=col+'55';c.fillRect(x,y+2,16,2);}
  }}
function drawOneway(c,th,x,y,tx){const p=TH[th];
  if(th==='matt'){for(let i=0;i<4;i++)R(c,x+i*4,y,4,5,i%2?p.plankL:p.plank);for(let i=0;i<4;i++)R(c,x+i*4+1,y+5,2,1,i%2?p.plankL:p.plank);}
  else if(th==='munnar'){R(c,x,y,16,4,p.plank);R(c,x,y,16,1,p.plankL);R(c,x+(tx%2?5:11),y,1,4,'#6b5d1f');}
  else if(th==='metro'){R(c,x,y,16,4,p.plank);R(c,x,y,16,1,p.plankL);for(let i=1;i<16;i+=3)R(c,x+i,y+2,1,1,'#555d70');}
  else if(th==='stage'){R(c,x,y,16,2,p.plankL);R(c,x,y+5,16,1,p.plankL);for(let i=0;i<16;i+=4){R(c,x+i,y+2,1,3,p.plank);R(c,x+i+1,y+3,2,1,p.plank);}}
  else{R(c,x,y,16,5,p.plank);R(c,x,y,16,1,p.plankL);R(c,x+(tx%2?3:10),y+1,1,3,'#4a2c14');R(c,x+(tx%2?4:12),y+5,2,3,p.plank);}}
function drawSpike(c,th,x,y){const p=TH[th];for(let i=0;i<4;i++){const bx=x+i*4;R(c,bx+1,y+9,2,1,p.spike);R(c,bx+1,y+10,2,2,p.spike);R(c,bx,y+12,4,4,p.spike);R(c,bx,y+12,1,4,'rgba(0,0,0,.35)');R(c,bx+1,y+9,1,1,'#fff');}}
function drawPalm(c,x,base){const r=rng(x*31+base);const h=44+r()*22|0,lean=r()>.5?1:-1;let px=x,py=base;
  for(let i=0;i<h;i+=3){px=x+lean*Math.pow(i/h,2)*10;py=base-i;R(c,px-1,py-3,4,3,(i/3)%2?'#8a6a45':'#755836');}
  const fr=['#2e8b3d','#3fae4c','#256f31'];for(let k=0;k<8;k++){const a=(k/8)*Math.PI*2;const len=16+r()*6;for(let s=0;s<len;s+=1.5){const xx=px+Math.cos(a)*s,yy=py-2+Math.sin(a)*s*.45+s*s*.018;R(c,xx,yy,2,2,fr[k%3]);}}
  R(c,px-2,py,3,3,'#6b4a20');R(c,px+1,py+1,3,3,'#5a3d18');}
function prerenderZone(w,z){const c=document.createElement('canvas');c.width=z.w*TS;c.height=(z.ry1-z.ry0)*TS;const x=c.getContext('2d');const th=z.L.theme,ox=z.ox*TS,oy=z.ry0*TS,g=w.grid;
  for(const d of w.decos)if(d.z===z.i)drawPalm(x,d.x-ox,d.y-oy);
  for(let ty=z.ry0;ty<z.ry1;ty++)for(let tx=z.ox;tx<z.ox+z.w;tx++){const ch=g[ty][tx],X=tx*TS-ox,Y=ty*TS-oy;
    if(ch==='#'){const up=ty>0?g[ty-1][tx]:' ';drawSolid(x,th,X,Y,tx,ty,!isSolidCh(up)&&up!=='g',tx>0&&!isSolidCh(g[ty][tx-1]),tx<w.w-1&&!isSolidCh(g[ty][tx+1]));}
    else if(ch==='=')drawOneway(x,th,X,Y,tx);else if(ch==='^')drawSpike(x,th,X,Y);}
  return c;}

/* ---------------- WORLD ---------------- */
let W=null,P=null,state='title',mode='chaya';
// /game/?replay is the organisers' replay player (see REPLAY below). RP is the replay being played, if any.
const RPMODE=new URLSearchParams(location.search).has('replay');let RP=null;
let G={time:0,deaths:0,chips:0,gems:0,stomps:0,keys:0};
const abilFor=i=>({dj:i>=1,dash:i>=2,wall:i>=3,nano:i>=4,relay:i>=5});
function mkEnemy(k,X,Y){const D={bug:[14,9],auto:[24,15],wisp:[12,12],crow:[14,10]}[k];return{k,x:X,y:Y+16-D[1],x0:X,y0:Y+16-D[1],w:D[0],h:D[1],vx:0,vy:0,dir:-1,face:-1,dead:false,deadT:0,ph:grand()*6,onG:false};}
function mkPlat(c,X,Y,i){const S={N:[48,6,0,-64,3.6],H:[64,14,96,0,5.5],T:[96,18,160,0,6.5],M:[48,6,48,0,3.2],V:[32,6,0,-64,3.2]}[c];const by=c==='H'?Y+12:Y;return{k:c,x:X,y:by,bx:X,by,w:S[0],h:S[1],ax:S[2],ay:S[3],per:S[4],ph:i*1.9,dx:0,dy:0};}
/* One continuous world: the six stops are stitched left to right.
   Fort Kochi + Vembanad sit low, Munnar is a climb, Mattancherry / Metro / Infopark run along the top. */
const ZOY=[41,41,10,0,0,0],ZRY=[[41,58],[41,58],[0,58],[0,17],[0,17],[0,17]],ZLOCK=[0,0,1,0,0,1];
function loadWorld(){const bs=LEVELS.map(L=>L.build());let ox=0;
  const zones=bs.map((b,i)=>{const z={i,L:LEVELS[i],ox,oy:ZOY[i],w:b.w,h:b.h,ry0:ZRY[i][0],ry1:ZRY[i][1],lock:!!ZLOCK[i],start:null};ox+=b.w;return z;});
  const ww=ox,wh=58,grid=[];for(let y=0;y<wh;y++)grid.push(new Array(ww).fill(' '));
  const w={zones,L:LEVELS[0],zi:0,zmax:0,w:ww,h:wh,grid,t:0,ab:abilFor(0),items:[],keys:[],ens:[],plats:[],cps:[],signs:[],decos:[],sw:[],orbs:[],parts:[],texts:[],exit:null,boss:null,arena:null,start:null,resp:null,cam:{x:0,y:0},shake:0,bolt:null,exitHidden:false,cpActive:null,won:false,winT:0,kili:{x:0,y:0},say:null,hit:0,kbT:0,zbQ:null,bg:{th:'fort',prev:null,f:0},colTh:[]};
  let pi=0;
  bs.forEach((b,i)=>{const z=zones[i],L=z.L,sr=[];
    for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const c=b.g[y][x],gx=x+z.ox,gy=y+z.oy,X=gx*TS,Y=gy*TS;let ent=true;
      switch(c){
        case'P':z.start={x:X+3,y:Y+2};break;
        case'o':w.items.push({k:'chip',x:X+8,y:Y+8,got:false,z:i});break;
        case'*':w.items.push({k:'gem',x:X+8,y:Y+8,got:false,z:i});break;
        case'C':w.cps.push({x:X,y:Y,on:false,z:i});break;
        case'E':w.keys.push({z:i,x:X+8,y:Y+8,got:false});break;
        case'K':sr.push({x:X,y:Y});break;
        case'b':w.ens.push({...mkEnemy('bug',X+1,Y),z:i});break;
        case'a':w.ens.push({...mkEnemy('auto',X-4,Y),z:i});break;
        case'w':w.ens.push({...mkEnemy('wisp',X+2,Y-2),z:i});break;
        case'c':w.ens.push({...mkEnemy('crow',X+1,Y-3),z:i});break;
        case'N':case'H':case'T':case'M':case'V':w.plats.push(mkPlat(c,X,Y,pi++));break;
        case'S':w.sw.push({x:X,y:Y,on:false});break;
        case'B':w.boss={x:X,y:Y,w:40,h:32,hp:3,t:0,fireT:2.6,rainT:7,flash:0,dead:false,deadT:0,ax:z.ox*TS,ay:z.oy*TS};
          w.arena={z:i,x:z.ox*TS,tx:z.ox,ty0:z.oy+9,ty1:z.oy+14,locked:false};w.exitHidden=true;w.exit={x:(z.ox+15)*TS+8,y:(z.oy+14)*TS+8};break;
        case'p':w.decos.push({x:X+8,y:Y+16,z:i});break;
        default:ent=false;}
      grid[gy][gx]=ent?' ':c;}
    sr.sort((a,b)=>L.vertical?(b.y-a.y||a.x-b.x):(a.x-b.x||b.y-a.y));
    sr.forEach((s,k)=>w.signs.push({x:s.x,y:s.y,text:L.hints[Math.min(k,L.hints.length-1)]}));
    for(let x=0;x<b.w;x++)w.colTh[z.ox+x]=L.theme;});
  const m=zones[2];for(let y=0;y<m.oy;y++)grid[y][m.ox]='#';
  w.start=zones[0].start;w.resp=w.start;
  w.tiles=zones.map(z=>({x:z.ox*TS,y:z.ry0*TS,c:prerenderZone(w,z)}));
  w.kili={x:w.start.x-10,y:w.start.y-20};
  return w;}
function zoneAt(px){const tx=Math.floor(px/TS);for(const z of W.zones)if(tx<z.ox+z.w)return z.i;return W.zones.length-1;}
function placePlayer(s){const h=20;P={x:s.x,y:s.y+14-h,w:10,h,vx:0,vy:0,face:1,onG:false,coy:0,buf:0,jumps:0,canDash:true,dashT:0,dashCd:0,dashQ:0,wallLock:0,wallSide:0,dead:false,deadT:0,on:null,drop:0,cut:false,inv:.6,anim:0,sq:1};}

/* ---------------- COLLISION ---------------- */
function cell(tx,ty){if(tx<0||tx>=W.w)return'#';if(ty<0||ty>=W.h)return' ';return W.grid[ty][tx];}
const solidAt=(tx,ty)=>{const c=cell(tx,ty);return c==='#'||(c==='g'&&W.ab.nano);};
function hitSolid(x,y,w,h){const x0=Math.floor(x/TS),x1=Math.floor((x+w-.01)/TS),y0=Math.floor(y/TS),y1=Math.floor((y+h-.01)/TS);for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(solidAt(tx,ty))return true;return false;}
function moveX(o,dx){if(!dx)return false;o.x+=dx;if(hitSolid(o.x,o.y,o.w,o.h)){if(dx>0)o.x=Math.floor((o.x+o.w)/TS)*TS-o.w;else o.x=(Math.floor(o.x/TS)+1)*TS;return true;}return false;}
function moveY(o,dy,noOneway){if(!dy)return 0;const prevB=o.y+o.h;o.y+=dy;
  if(hitSolid(o.x,o.y,o.w,o.h)){if(dy>0){o.y=Math.floor((o.y+o.h)/TS)*TS-o.h;return 1;}o.y=(Math.floor(o.y/TS)+1)*TS;return -1;}
  if(dy>0&&!noOneway){const ty=Math.floor((o.y+o.h-.01)/TS);if(ty*TS>=prevB-.01){const x0=Math.floor(o.x/TS),x1=Math.floor((o.x+o.w-.01)/TS);for(let tx=x0;tx<=x1;tx++)if(cell(tx,ty)==='='){o.y=ty*TS-o.h;return 1;}}}
  return 0;}
function touchingWall(p,s){const x=s<0?p.x-1:p.x+p.w+1,tx=Math.floor(x/TS);for(let y=p.y+2;y<p.y+p.h-1;y+=5)if(solidAt(tx,Math.floor(y/TS)))return true;return solidAt(tx,Math.floor((p.y+p.h-2)/TS));}
function onOneway(p){const ty=Math.floor((p.y+p.h+1)/TS),x0=Math.floor(p.x/TS),x1=Math.floor((p.x+p.w-.01)/TS);let ow=false;for(let tx=x0;tx<=x1;tx++){if(solidAt(tx,ty))return false;if(cell(tx,ty)==='=')ow=true;}return ow||!!P.on;}
function hazard(p){const a={x:p.x+1,y:p.y+1,w:p.w-2,h:p.h-2};const x0=Math.floor(a.x/TS),x1=Math.floor((a.x+a.w)/TS),y0=Math.floor(a.y/TS),y1=Math.floor((a.y+a.h)/TS);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const c=cell(tx,ty);if(c==='^'&&ov(a,{x:tx*TS+2,y:ty*TS+9,w:12,h:7}))return true;if(c==='~'&&ov(a,{x:tx*TS,y:ty*TS+6,w:16,h:10}))return true;}return false;}

/* ---------------- EFFECTS ---------------- */
function burst(x,y,n,cols,sp=90,g=300,life=.6,size=2){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=sp*(.3+Math.random()*.9);W.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-sp*.3,g,life:life*(.6+Math.random()*.6),max:life,col:cols[i%cols.length],s:size});}}
function ftext(x,y,t,col='#fff'){W.texts.push({x,y,t,col,life:1.1});}
const STOMP=['POLI!','ADIPOLI!','KIDU!','PWOLI!','DEBUGGED!','KIDILAN!'];

/* ---------------- INPUT ---------------- */
const keys={};
/* Input reaches the simulation only at the start of a step: held keys are copied into K, and presses, releases and
   retries queued in IN since the last step are applied then. That is what gets recorded, so a replay sees the same. */
const K={l:false,r:false,j:false,d:false},IN={jp:0,xp:0,cut:0,kill:0};
const isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&!matchMedia('(pointer:fine)').matches);
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'j',KeyW:'j',Space:'j',KeyZ:'j',KeyJ:'j',ArrowDown:'d',KeyS:'d',ShiftLeft:'x',ShiftRight:'x',KeyX:'x',KeyK:'x'};
function press(a){if(a==='j'){if(state==='play'&&P)IN.jp=1;}else if(a==='x'){if(state==='play'&&P)IN.xp=1;}keys[a]=true;}
function release(a){keys[a]=false;if(a==='j'&&P)IN.cut=1;}
const retry=()=>{IN.kill=1;};
addEventListener('keydown',e=>{if(RPMODE)return;if(e.target.closest?.('form')){if(e.code==='Escape'){e.preventDefault();e.target.blur();}return;}audioInit();
  // outside play, a focused button or link keeps its normal Enter / Space
  if(state!=='play'&&(e.code==='Space'||e.code==='Enter')&&e.target.closest?.('button,a'))return;
  if(!$('signpop').hidden){if(e.code==='Escape'||e.code==='Enter'||e.code==='Space'){e.preventDefault();closeSignPopup();}return;}
  if(e.code==='Escape'&&!e.repeat&&escapeMenu()){e.preventDefault();return;}
  if(e.code==='Escape'||e.code==='KeyP'){if(state==='play')pauseGame();else if(state==='pause')resume();e.preventDefault();return;}
  if(state!=='play'){if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)advance();}return;}
  if(e.code==='KeyR'&&!e.repeat){retry();return;}
  const a=KM[e.code];if(a){e.preventDefault();if(!e.repeat)press(a);}});
addEventListener('keyup',e=>{if(e.target.closest?.('form'))return;const a=KM[e.code];if(a)release(a);});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='play')pauseGame();});
/* fullscreen + landscape lock on the first tap (Android/Chrome); iOS gets the home-screen tip */
function canFull(){const el=document.documentElement;return !!(el.requestFullscreen||el.webkitRequestFullscreen);}
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
function goFull(){if(RPMODE||!isTouch||isFull()||!canFull())return;const el=document.documentElement;try{const p=(el.requestFullscreen||el.webkitRequestFullscreen).call(el,{navigationUI:'hide'});const lock=()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(e){}};if(p&&p.then)p.then(lock,()=>{});else lock();}catch(e){}}
document.addEventListener('pointerdown',e=>{if(state!=='end'&&!e.target.closest('a,input,[data-exit],#board,#signin,#signpop'))goFull();},true);
$('fsBtn').onclick=()=>goFull();if(!canFull())$('fsBtn').style.display='none';
if(isTouch)document.body.classList.add('touch');
function haptic(ms){if(isTouch&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}}
/* Left-side controls on touch, the player's choice (title screen and pause menu): a floating stick on the left half,
   or an arrow pad, bottom-left. Both only set the same l / r / d keys, so recordings and scores don't change. */
const stEl=$('stick'),ST={id:null,ox:0,oy:0},padB={l:stEl.querySelector('.l'),r:stEl.querySelector('.r'),d:stEl.querySelector('.d')};
let CTRL=store.get('gik_ctrl','stick')==='arrows'?'arrows':'stick';
const isPad=()=>CTRL==='arrows';
function setK(k,on){padB[k].classList.toggle('on',on&&isPad());if(on&&!keys[k]){if(state==='play')press(k);else keys[k]=true;}else if(!on&&keys[k])release(k);}
function placeStick(bx,by,kx,ky){if(isPad())return;if(bx==null){const H=stEl.getBoundingClientRect().height||$('wrap').clientHeight*.78;bx=64*UU;by=H-60*UU;kx=bx;ky=by;}
  $('stBase').style.left=bx+'px';$('stBase').style.top=by+'px';$('stKnob').style.left=kx+'px';$('stKnob').style.top=ky+'px';$('stHint').style.left=bx+'px';$('stHint').style.top=(by+46*UU)+'px';}
function stMove(e){if(isPad())return padMove(e);const r=stEl.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,R=28*UU;let dx=x-ST.ox,dy=y-ST.oy;const d=Math.hypot(dx,dy);
  if(d>R){ST.ox=x-dx/d*R;ST.oy=y-dy/d*R;dx=x-ST.ox;dy=y-ST.oy;}
  const th=6*UU;setK('r',dx>th);setK('l',dx<-th);setK('d',dy>R*.55&&dy>Math.abs(dx)*.8);placeStick(ST.ox,ST.oy,ST.ox+dx,ST.oy+dy);}
// One pointer across the whole pad: the thumb slides between ◀ and ▶ without lifting. ▼ sits above, between them.
function padMove(e){const x=e.clientX,y=e.clientY,dr=padB.d.getBoundingClientRect(),lr=padB.l.getBoundingClientRect(),rr=padB.r.getBoundingClientRect(),pad=6*UU;
  const k=x>=dr.left-pad&&x<=dr.right+pad&&y<=dr.bottom+pad*.5?'d':x<(lr.right+rr.left)/2?'l':'r';
  for(const q of['l','r','d'])setK(q,q===k);}
function stEnd(e){if(e&&e.pointerId!==ST.id)return;ST.id=null;stEl.classList.remove('on');for(const k of['l','r','d'])setK(k,false);placeStick();}
stEl.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();if(ST.id!==null)return;ST.id=e.pointerId;try{stEl.setPointerCapture(e.pointerId);}catch(_){}
  const r=stEl.getBoundingClientRect();ST.ox=e.clientX-r.left;ST.oy=e.clientY-r.top;stEl.classList.add('used');if(!isPad())stEl.classList.add('on');stMove(e);if(isPad()&&state==='play')haptic(6);});
const CTRL_TEXT={stick:'DRAG LEFT SIDE TO RUN · TAP JUMP (HOLD = HIGHER) · DRAG DOWN + JUMP TO DROP',arrows:'HOLD ◀ ▶ TO RUN · TAP JUMP (HOLD = HIGHER) · ▼ + JUMP TO DROP'};
// Switching lets go of anything held, so nobody is left running, and swaps the control on the spot.
function setCtrl(c,keep=true){CTRL=c==='arrows'?'arrows':'stick';if(keep)store.set('gik_ctrl',CTRL);
  if(ST.id!==null){try{stEl.releasePointerCapture(ST.id);}catch(_){}}ST.id=null;for(const k of['l','r','d'])setK(k,false);
  stEl.classList.remove('on','used');stEl.classList.toggle('pad',isPad());$('stHint').textContent=isPad()?'SLIDE ◀ ▶ TO RUN':'◀ DRAG ▶';
  $('ctlTouch').textContent=CTRL_TEXT[CTRL];
  for(const b of document.querySelectorAll('[data-ctrl]'))b.classList.toggle('cur',b.dataset.ctrl===CTRL);
  $('ctrlBtn').textContent=isPad()?'Controls: arrows':'Controls: joystick';
  $('stHint').style.left=$('stHint').style.top='';placeStick();}
/* The full-screen controls picker: both side by side, tap one. Touch players see it before their first run, and it
   opens from the title screen's Controls link and the pause menu. */
let ctrlThen=null,ctrlBack=null;
function openCtrl(then,back){ctrlThen=then;ctrlBack=back||then;for(const b of document.querySelectorAll('[data-ctrl]'))b.classList.toggle('cur',b.dataset.ctrl===CTRL);show('ctrlP');}
function closeCtrl(f){ctrlThen=ctrlBack=null;f?.();}
for(const b of document.querySelectorAll('[data-ctrl]'))b.onclick=()=>{audioInit();setCtrl(b.dataset.ctrl);closeCtrl(ctrlThen);};
const ctrlChosen=()=>store.get('gik_ctrl',null)!==null;
$('ctrlLink').onclick=()=>openCtrl(()=>show('title'));
stEl.addEventListener('pointermove',e=>{if(e.pointerId===ST.id)stMove(e);});
stEl.addEventListener('pointerup',stEnd);stEl.addEventListener('pointercancel',stEnd);
for(const b of document.querySelectorAll('#touch button')){const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();try{b.setPointerCapture(e.pointerId);}catch(_){}b.classList.add('on');if(state==='play'){press(k);if(k==='j')haptic(8);}else if(k==='j')advance();});
  const up=e=>{b.classList.remove('on');release(k);};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);}

$('story').addEventListener('pointerdown',()=>{audioInit();advance();});
$('cardP').addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;audioInit();advance();});

/* ---------------- UPDATE ---------------- */
const RUN=118,ACC=1300,AIRACC=950,FRIC=1500,AIRFRIC=520,GR=1000,JV=320,DJV=290,MAXF=400,DASHV=300;
function updPlats(dt){for(const p of W.plats){const u=.5-.5*dcos((W.t/p.per)*TAU+p.ph);const nx=p.bx+p.ax*u,ny=p.by+p.ay*u;p.dx=nx-p.x;p.dy=ny-p.y;p.x=nx;p.y=ny;}}
function updPlayer(dt){const p=P,ab=W.ab;
  if(W.won){p.vx*=.85;return;}
  if(p.dead){p.deadT-=dt;if(p.deadT<=0)respawn();return;}
  p.inv=Math.max(0,p.inv-dt);
  if(p.on){const pl=p.on;moveX(p,pl.dx);moveY(p,pl.dy,true);}
  const ridden=p.on;p.on=null;
  const dir=(K.r?1:0)-(K.l?1:0);
  p.buf=Math.max(0,p.buf-dt);p.coy=Math.max(0,p.coy-dt);p.dashQ=Math.max(0,p.dashQ-dt);p.dashCd=Math.max(0,p.dashCd-dt);p.wallLock=Math.max(0,p.wallLock-dt);p.drop=Math.max(0,p.drop-dt);
  const wl=touchingWall(p,-1),wr=touchingWall(p,1);
  p.wallSide=(!p.onG&&ab.wall)?(wl&&dir<0?-1:wr&&dir>0?1:0):0;
  if(ab.dash&&p.dashQ>0&&p.canDash&&p.dashCd<=0&&p.dashT<=0){p.dashQ=0;p.dashT=.15;p.canDash=false;p.sq=.82;p.dashCd=.3;if(dir)p.face=dir;sfx('dash');burst(p.x+5,p.y+7,8,['#fff','#9cc0ff'],60,0,.3);}
  if(p.dashT>0){p.dashT-=dt;p.vx=p.face*DASHV;p.vy=0;if(Math.random()<.7)W.parts.push({x:p.x+5,y:p.y+3+Math.random()*10,vx:0,vy:0,g:0,life:.25,max:.25,col:GC[Math.random()*4|0],s:2});}
  else{
    if(p.wallLock<=0){if(dir){p.vx=approach(p.vx,dir*RUN,(p.onG?ACC:AIRACC)*dt);p.face=dir;}else p.vx=approach(p.vx,0,(p.onG?FRIC:AIRFRIC)*dt);}
    p.vy+=GR*dt*(!p.onG&&K.j&&Math.abs(p.vy)<50?.6:1)*(K.d&&p.vy>0?1.35:1);
    if(p.wallSide&&p.vy>55){p.vy=55;if(Math.random()<.25)W.parts.push({x:p.wallSide>0?p.x+p.w:p.x,y:p.y+p.h,vx:-p.wallSide*20,vy:-10,g:100,life:.3,max:.3,col:'#e8dccb',s:1});}
    if(p.cut){if(p.vy<0)p.vy*=.45;p.cut=false;}
    if(p.buf>0){
      if(K.d&&p.onG&&onOneway(p)){p.drop=.22;p.buf=0;p.y+=3;p.onG=false;}
      else if(p.onG||p.coy>0){p.vy=-JV;p.buf=0;p.coy=0;p.onG=false;p.sq=1.25;sfx('jump');burst(p.x+5,p.y+p.h,5,['#e8dccb'],40,100,.3,1);}
      else if(ab.wall&&(wl||wr)){const s=wl?-1:1;p.vx=-s*175;p.vy=-JV*.96;p.face=-s;p.wallLock=.15;p.buf=0;p.sq=1.15;p.canDash=true;p.jumps=Math.max(p.jumps,1);sfx('jump');burst(s<0?p.x:p.x+p.w,p.y+8,6,['#fff'],50,50,.3,1);}
      else if(ab.dj&&p.jumps>0){p.jumps--;p.vy=-DJV;p.buf=0;p.sq=1.18;sfx('dj');burst(p.x+5,p.y+p.h,10,GC,70,0,.35,2);}
    }
    const mf=K.d?470:MAXF;if(p.vy>mf)p.vy=mf;}
  const wasG=p.onG;p.onG=false;
  if(moveX(p,p.vx*dt)){p.vx=0;}
  // corner correction: slip around ceiling corners instead of bonking
  if(p.vy<0&&p.dashT<=0){const ny=p.y+p.vy*dt;if(hitSolid(p.x,ny,p.w,p.h))for(const o of[1,-1,2,-2,3,-3,4,-4])if(!hitSolid(p.x+o,ny,p.w,p.h)&&!hitSolid(p.x+o,p.y,p.w,p.h)){p.x+=o;break;}}
  const prevB=p.y+p.h,fallV=p.vy;
  const ry=moveY(p,p.vy*dt,p.drop>0);
  const land=()=>{if(!wasG&&fallV>120)p.sq=Math.max(.68,1-fallV/1000);if(!wasG&&fallV>220){burst(p.x+5,p.y+p.h,6,['#e8dccb'],50,120,.3,1);sfx('land');}p.vy=0;p.onG=true;p.jumps=1;if(p.dashT<=0)p.canDash=true;};
  if(ry===1)land();else if(ry===-1)p.vy=Math.max(p.vy,0);
  if(!p.onG&&p.vy>=0&&!(p.drop>0)){for(const pl of W.plats){if(p.x+p.w>pl.x+1&&p.x<pl.x+pl.w-1){const prevTop=pl.y-pl.dy;if(prevB<=prevTop+2.5&&p.y+p.h>=pl.y){p.y=pl.y-p.h;p.on=pl;land();break;}}}}
  if(p.onG)p.coy=.09;
  p.anim+=Math.abs(p.vx)*dt;p.sq+=(1-p.sq)*Math.min(1,dt*12);
  if(p.onG&&Math.abs(p.vx)>100&&Math.random()<dt*7)W.parts.push({x:p.x+5-p.face*4,y:p.y+p.h-1,vx:-p.face*20,vy:-12,g:40,life:.3,max:.3,col:'#e8dccb',s:1});
  if(p.onG&&dir&&p.vx*dir<-50&&Math.random()<dt*40)W.parts.push({x:p.x+5+p.face*3,y:p.y+p.h-1,vx:p.face*30,vy:-20,g:80,life:.25,max:.25,col:'#e8dccb',s:1});
  if(hazard(p))kill();
  if(p.y>W.zones[zoneAt(p.x+5)].ry1*TS+30)kill();
}
function updEnemies(dt){for(const e of W.ens){
  if(e.dead){e.deadT-=dt;continue;}
  if(e.k==='bug'||e.k==='auto'){const sp=e.k==='bug'?28:74;e.vy=Math.min(e.vy+GR*dt,400);if(moveX(e,e.dir*sp*dt))e.dir*=-1;const r=moveY(e,e.vy*dt,false);e.onG=r===1;if(e.onG)e.vy=0;
    if(e.onG){const fx=e.dir>0?e.x+e.w+1:e.x-1,c=cell(Math.floor(fx/TS),Math.floor((e.y+e.h+2)/TS));if(!(c==='#'||c==='='||c==='g'))e.dir*=-1;}e.face=e.dir;if(e.y>W.h*TS){e.dead=true;e.deadT=0;}}
  else if(e.k==='wisp'){e.y=e.y0+dsin(W.t*2+e.ph)*14;e.x=e.x0+dsin(W.t*.9+e.ph)*6;}
  else if(e.k==='crow'){const nx=e.x0+dsin(W.t*1.1+e.ph)*48;e.face=nx>e.x?1:-1;e.x=nx;e.y=e.y0+dsin(W.t*4+e.ph)*3;}
  if(!P.dead&&!W.won&&ov(P,e)){
    if((P.vy>30||P.dashT>0&&P.y+P.h-e.y<6)&&(P.y+P.h)-e.y<10){e.dead=true;e.stomped=true;e.deadT=.4;P.vy=-270;P.jumps=1;P.canDash=true;G.stomps++;sfx('stomp');burst(e.x+e.w/2,e.y+e.h/2,10,e.k==='wisp'?['#c9a2ff','#9b59ff']:e.k==='auto'?['#f4c430','#222']:e.k==='crow'?['#222','#555']:['#ff7b5c','#e5533d'],80,250,.5);ftext(e.x+e.w/2,e.y-4,STOMP[Math.random()*STOMP.length|0],GC[Math.random()*4|0]);}
    else if(P.inv<=0)kill();}}}
function updBoss(dt){const b=W.boss;if(!W.arena.locked){b.x=b.ax+220;b.y=b.ay+34+dsin(W.t*2)*4;return;}
  if(b.dead){b.deadT+=dt;if(b.deadT<2.2&&Math.random()<.5)burst(b.x+Math.random()*b.w,b.y+Math.random()*b.h,4,GC.concat(['#fff']),120,200,.6);if(b.deadT>1.6&&W.exitHidden){W.exitHidden=false;burst(W.exit.x,W.exit.y,30,GC,140,200,.8);sfx('key');ftext(W.exit.x,W.exit.y-20,'LAUNCH KEY!','#FBBC04');}return;}
  b.t+=dt;b.flash=Math.max(0,b.flash-dt);const cx=b.ax+240+150*dsin(b.t*.55),cy=b.ay+50+14*dsin(b.t*1.3);b.x=cx-b.w/2;b.y=cy-b.h/2;
  const lvl=3-b.hp;b.fireT-=dt;
  if(b.fireT<=0&&!P.dead){b.fireT=[1.9,1.4,1.05][lvl];const ax=P.x+5-cx,ay=P.y+P.h/2-cy,d=Math.sqrt(ax*ax+ay*ay)||1,sp=105+lvl*22;W.orbs.push({x:cx,y:cy+8,vx:ax/d*sp,vy:ay/d*sp,t:0});if(lvl>=2){const c=dcos(.35),s=dsin(.35);W.orbs.push({x:cx,y:cy+8,vx:(ax*c-ay*s)/d*sp,vy:(ay*c+ax*s)/d*sp,t:0});}sfx('shoot');}
  b.rainT-=dt;if(b.rainT<=0){b.rainT=6.5-lvl;for(let i=0;i<5+lvl;i++)W.orbs.push({x:b.ax+24+grand()*432,y:b.ay-8-grand()*40,vx:0,vy:75+grand()*30,t:0});}
  if(!P.dead&&ov(P,{x:b.x+4,y:b.y+4,w:b.w-8,h:b.h-8}))kill();
  for(const s of W.sw){if(!s.on&&!P.dead&&ov(P,{x:s.x+2,y:s.y,w:12,h:16})){s.on=true;b.hp--;b.flash=.5;W.shake=8;sfx('zap');W.bolt={x1:s.x+8,y1:s.y,x2:b.x+b.w/2,y2:b.y+b.h/2,t:.45};ftext(s.x+8,s.y-10,'RELAY '+(3-b.hp)+'/3','#5fe08a');burst(b.x+b.w/2,b.y+b.h/2,20,['#fff','#7fd3ff'],140,0,.5);
    if(b.hp<=0){b.dead=true;b.deadT=0;W.orbs.length=0;sfx('boss');W.shake=14;ftext(b.ax+240,b.ay+120,'GLITCH PATCHED','#FBBC04');}}}}
function updOrbs(dt){for(let i=W.orbs.length-1;i>=0;i--){const o=W.orbs[i];o.t+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
  if(o.x<-20||o.x>W.w*TS+20||o.y>W.h*TS+20||(o.t>.15&&solidAt(Math.floor(o.x/TS),Math.floor(o.y/TS)))){if(o.y>0)burst(o.x,o.y,4,['#c46bff'],40,0,.25,1);W.orbs.splice(i,1);continue;}
  if(!P.dead&&ov(P,{x:o.x-3,y:o.y-3,w:6,h:6}))kill();}}
function updWorld(dt){const pc=P.y+P.h/2;
  for(const it of W.items){if(it.got)continue;if(Math.abs(P.x+5-it.x)<10&&Math.abs(pc-it.y)<14&&!P.dead){it.got=true;if(it.k==='chip'){G.chips++;sfx('chip');burst(it.x,it.y,4,['#f2c94c','#fff'],40,0,.3,1);}else{G.gems++;sfx('gem');burst(it.x,it.y,14,['#4f8cff','#9cc0ff','#fff'],80,0,.5);ftext(it.x,it.y-10,'GEMMA GEM','#9cc0ff');}}}
  for(const k of W.keys)if(!k.got&&!P.dead&&P.x+5>k.x-6&&Math.abs(pc-k.y)<64&&zoneAt(P.x+5)===k.z)collectKey(k);
  if(mode==='chaya')for(const c of W.cps){if(W.cpActive!==c&&c.z>=W.zmax&&!P.dead&&ov(P,{x:c.x-2,y:c.y-8,w:20,h:24})){W.cpActive=c;c.on=true;W.resp={x:c.x+3,y:c.y+2};sfx('cp');ftext(c.x+8,c.y-16,'CHAYA BREAK! SAVED','#5fe08a');burst(c.x+8,c.y,10,['#fff','#d9a066'],50,-40,.8,1);save();}}
  let near=null,nd=1e9;for(const s of W.signs){const d=Math.hypot(P.x+5-(s.x+8),pc-(s.y+8));if(d<48&&d<nd){nd=d;near=s;}}
  if(W.say){W.say.t-=1/120;if(W.say.t<=0)W.say=null;}
  const sy=W.say;setBubble(sy&&(sy.pri>=2||!near)?sy.text:near?near.text:null);
  const A=W.arena;if(A&&!A.locked&&!P.dead&&P.x>A.x+2.5*TS){A.locked=true;for(let ty=A.ty0;ty<=A.ty1;ty++)W.grid[ty][A.tx]='#';W.shake=8;sfx('zap');burst(A.x+8,(A.ty0+3)*TS,16,['#ff2bd6','#00e5ff','#fff'],120,0,.5);say(LEVELS[A.z].hints[0],6,1);}
  if(W.exit&&!W.exitHidden&&!W.won&&!P.dead&&Math.abs(P.x+5-W.exit.x)<12&&Math.abs(pc-W.exit.y)<16){W.won=true;W.winT=0;G.keys=6;sfx('key');burst(W.exit.x,W.exit.y,40,GC.concat(['#fff']),160,150,1);ftext(W.exit.x,W.exit.y-24,'LAUNCH KEY 6/6','#FBBC04');keyBanner(5,'');}
  if(W.won){W.winT+=1/120;if(W.winT>2.8&&state==='play')showEnd();}
  if(W.kbT>0){W.kbT-=1/120;if(W.kbT<=0&&W.zbQ!=null){zoneBanner(W.zbQ);W.zbQ=null;}}
  for(let i=W.parts.length-1;i>=0;i--){const p=W.parts[i];p.life-=1/120;if(p.life<=0){W.parts.splice(i,1);continue;}p.vy+=p.g/120;p.x+=p.vx/120;p.y+=p.vy/120;}
  for(let i=W.texts.length-1;i>=0;i--){const t=W.texts[i];t.life-=1/120;t.y-=18/120;if(t.life<=0)W.texts.splice(i,1);}
  if(W.bolt){W.bolt.t-=1/120;if(W.bolt.t<=0)W.bolt=null;}
  W.shake=Math.max(0,W.shake-30/120);}
function say(text,t,pri){W.say={text,t,pri};}
function keyBanner(zi,suffix){const L=LEVELS[zi];$('kbTag').textContent='LAUNCH KEY '+(zi+1)+' / 6 RECOVERED';$('kbName').textContent=L.key.name;$('kbBadge').textContent='★ '+L.key.badge+suffix;pop('kban');W.kbT=3.8;}
function collectKey(k){k.got=true;const L=LEVELS[k.z];G.keys=Math.max(G.keys,k.z+1);W.ab=abilFor(G.keys);dashHUD(true);
  sfx('key');haptic([20,40,20]);W.hit=.22;W.shake=6;burst(k.x,k.y,40,GC.concat(['#fff']),160,150,1);ftext(k.x,k.y-24,'LAUNCH KEY '+(k.z+1)+'/6','#FBBC04');
  keyBanner(k.z,' UNLOCKED');say(L.key.desc,7.5,2);save();}
function zoneCheck(){const zi=zoneAt(P.x+P.w/2);if(zi===W.zi)return;W.zi=zi;W.L=LEVELS[zi];
  if(zi>W.zmax){W.zmax=zi;W.resp=W.zones[zi].start;if(W.kbT>0)W.zbQ=zi;else zoneBanner(zi);if(!W.say||W.say.pri<2)say(LEVELS[zi].blurb,6,0);save();}}
function updKili(dt){const k=W.kili,tx=P.x+5-P.face*16,ty=P.y+P.h-36+Math.sin(W.t*3)*3;const f=Math.min(1,dt*4);k.x+=(tx-k.x)*f;k.y+=(ty-k.y)*f;k.face=tx>k.x+1?1:tx<k.x-1?-1:(k.face||1);}
function camUpdate(dt,snap){const p=P,z=W.zones[zoneAt(p.x+p.w/2)];let tx=p.x+p.w/2-VW/2+p.face*28,ty=p.y+p.h/2-VH*.56;
  let x0=0,x1=W.w*TS-VW;if(z.lock){const zw=z.w*TS;x0=z.ox*TS;x1=x0+zw-VW;if(x1<x0)x0=x1=x0+(zw-VW)/2;}
  tx=clamp(tx,x0,x1);ty=clamp(ty,z.ry0*TS,z.ry1*TS-VH);
  if(snap){W.cam.x=tx;W.cam.y=ty;}else{const k=1-Math.exp(-dt*5);W.cam.x+=(tx-W.cam.x)*k;W.cam.y+=(ty-W.cam.y)*Math.min(1,k*1.5);}}
/* One input byte per step: bits 0-3 held left/right/jump/down, 4-7 jump pressed, dash pressed, jump released, retry. */
function liveInput(){const m=(keys.l?1:0)|(keys.r?2:0)|(keys.j?4:0)|(keys.d?8:0)|(IN.jp?16:0)|(IN.xp?32:0)|(IN.cut?64:0)|(IN.kill?128:0);IN.jp=IN.xp=IN.cut=IN.kill=0;return m;}
/* A Monsoon recording is a list of segments: the first starts a new run, each later one continues from the save
   taken when the step count reached its `at`. Within a segment, a token is written whenever the held keys change or
   something is pressed: the steps since the last token in base 36, then the high and low half of the input byte as A-P. */
const HEX='ABCDEFGHIJKLMNOP';
function recIn(m){const sg=G.rec.segs[G.rec.segs.length-1],held=m&15;if(held===sg.lm&&!(m>>4))return;sg.ev+=(G.n-sg.lt).toString(36)+HEX[m>>4]+HEX[held];sg.lt=G.n;sg.lm=held;}
const recOut=()=>G.rec?{v:1,g:GAME,segs:G.rec.segs.map(s=>({at:s.at,ev:s.ev})),end:G.n}:null;
const GAME='gik-1';
let inStep=false,saveQ=false;
function step(dt){const m=RP?RP.input(G.n):liveInput();if(G.rec&&!RP)recIn(m);
  K.l=!!(m&1);K.r=!!(m&2);K.j=!!(m&4);K.d=!!(m&8);if(P){if(m&16)P.buf=.13;if(m&32)P.dashQ=.1;if(m&64)P.cut=true;}
  G.n=(G.n||0)+1;inStep=true;
  try{if(m&128)kill(true);step0(dt);}finally{inStep=false;}
  if(saveQ){saveQ=false;save();}}
function step0(dt){if(W.hit>0){W.hit-=dt;return;}W.t+=dt;if(!W.won)G.time+=dt;
  updPlats(dt);updPlayer(dt);zoneCheck();updEnemies(dt);if(W.boss)updBoss(dt);updOrbs(dt);updWorld(dt);updKili(dt);camUpdate(dt);}
function kill(manual){if(!P||P.dead||W.won)return;haptic(40);P.dead=true;P.deadT=.8;G.deaths++;if(mode==='monsoon')save();W.shake=7;sfx('die');burst(P.x+5,P.y+P.h/2,26,GC.concat(['#f4ecd8']),130,350,.8);ftext(P.x+5,P.y-6,manual?'RETRY':'AYYO!','#ff6b4a');}
/* Monsoon: what was picked up or stomped in the current stop (and beyond) doesn't survive a death or a quit. */
function atRisk(){const z=W.zmax,it=W.items.filter(i=>i.got&&i.z>=z);return{chips:it.filter(i=>i.k==='chip').length,gems:it.filter(i=>i.k==='gem').length,stomps:W.ens.filter(e=>e.stomped&&e.z>=z).length};}
function resetStop(){const lost=atRisk();G.chips-=lost.chips;G.gems-=lost.gems;G.stomps-=lost.stomps;
  for(const i of W.items)if(i.z>=W.zmax)i.got=false;
  const keysLost=W.keys.filter(k=>k.got&&k.z>=W.zmax);
  if(keysLost.length){for(const k of keysLost)k.got=false;G.keys=Math.min(G.keys,W.zmax);W.ab=abilFor(G.keys);dashHUD(false);W.say=null;W.kbT=0;W.zbQ=null;}
  for(const e of W.ens)if(e.z>=W.zmax)Object.assign(e,mkEnemy(e.k,e.x0,e.y0-16+e.h),{stomped:false});}
function respawn(){if(mode==='monsoon')resetStop();placePlayer(W.resp||W.zones[W.zmax].start);W.orbs.length=0;
  if(mode==='monsoon'&&W.arena&&W.arena.locked&&W.boss&&!W.boss.dead){W.boss.hp=3;for(const s of W.sw)s.on=false;}
  camUpdate(0,true);if(mode==='monsoon')save();}

/* ---------------- DRAW ENTITIES ---------------- */
function rf(e,lx,ly,w,h,col){const X=e.face>0?e.x+e.w-lx-w:e.x+lx;R(ctx,X,e.y+ly,w,h,col);} // sprites drawn facing left by default
function drawEnemy(e){const f=Math.floor(W.t*8+e.ph)%2;
  if(e.dead){if(e.deadT>0){ctx.globalAlpha=e.deadT/.4;R(ctx,e.x,e.y+e.h-3,e.w,3,e.k==='auto'?'#f4c430':e.k==='wisp'?'#9b59ff':e.k==='crow'?'#222':'#d6262e');ctx.globalAlpha=1;}return;}
  // &1, not %2: the title screen's clock can start a few ms below zero, and a frame number of -1 would stop the game.
  if(e.k==='bug'){ctx.drawImage(CRAB[f&1][Math.floor(W.t*2)&1][e.face>0?1:0],Math.round(e.x)-9,Math.round(e.y)-14);}
  else if(e.k==='auto'){rf(e,3,0,18,5,'#1c1c1c');rf(e,2,4,20,1,'#111');rf(e,0,5,22,7,'#f4c430');rf(e,0,5,4,5,'#9ad0e6');rf(e,0,10,22,2,'#1f8a3a');rf(e,16,5,2,7,'#1c1c1c');rf(e,2,11,5,4,'#111');rf(e,15,11,5,4,'#111');rf(e,3,12,3,2,'#777');rf(e,16,12,3,2,'#777');rf(e,-1,7,1,2,'#fff7b0');
    if(f)rf(e,23,10,2,2,'rgba(200,200,200,.5)');}
  else if(e.k==='wisp'){ctx.globalAlpha=.25;R(ctx,e.x-3,e.y-3,e.w+6,e.h+6,'#9b59ff');ctx.globalAlpha=.9;R(ctx,e.x+2,e.y,8,1,'#c9a2ff');R(ctx,e.x+1,e.y+1,10,1,'#9b59ff');R(ctx,e.x,e.y+2,12,6,'#9b59ff');R(ctx,e.x+1,e.y+8,10,2,'#8445e8');R(ctx,e.x+2+f,e.y+10,2,2,'#8445e8');R(ctx,e.x+7-f,e.y+10,2,2,'#8445e8');
    R(ctx,e.x+3,e.y+3,2,3,'#fff');R(ctx,e.x+7,e.y+3,2,3,'#fff');R(ctx,e.x+4,e.y+4+f,1,1,'#2a0a50');R(ctx,e.x+8,e.y+4+f,1,1,'#2a0a50');ctx.globalAlpha=1;ctx.font='16px '+MONO;ctx.fillStyle='#e8d4ff';ctx.fillText('?',e.x+3,e.y-2);}
  else if(e.k==='crow'){rf(e,3,4,8,4,'#1a1a22');rf(e,0,2,4,4,'#1a1a22');rf(e,-2,3,2,1,'#6b6b6b');rf(e,1,3,1,1,'#fff');rf(e,11,5,3,2,'#1a1a22');if(f)rf(e,4,0,6,4,'#2a2a36');else rf(e,4,7,6,3,'#2a2a36');}}
function drawPlat(p){const x=Math.round(p.x),y=Math.round(p.y);
  if(p.k==='N'){ctx.strokeStyle='rgba(60,40,30,.8)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+2,y);ctx.lineTo(x+24,y-150);ctx.moveTo(x+46,y);ctx.lineTo(x+24,y-150);ctx.stroke();
    R(ctx,x,y,48,4,'#6b4423');R(ctx,x,y,48,1,'#a5743f');ctx.strokeStyle='rgba(230,220,200,.55)';ctx.beginPath();for(let i=0;i<=8;i++){ctx.moveTo(x+i*6,y+4);ctx.lineTo(x+24,y+18);}ctx.moveTo(x,y+4);ctx.quadraticCurveTo(x+24,y+26,x+48,y+4);ctx.stroke();for(let i=0;i<3;i++)R(ctx,x+10+i*12,y+10+(i===1?3:0),3,2,'#c9d6e0');}
  else if(p.k==='H'){R(ctx,x+3,y,58,3,'#d9b46a');R(ctx,x+1,y+3,62,5,'#b88a43');for(let i=4;i<62;i+=5)R(ctx,x+i,y+3,1,5,'#8f6730');R(ctx,x+8,y+4,6,3,'#3a2a1a');R(ctx,x+50,y+4,6,3,'#3a2a1a');R(ctx,x,y+8,64,6,'#6b4423');R(ctx,x,y+8,64,1,'#9a6a3a');R(ctx,x-4,y+5,4,7,'#6b4423');R(ctx,x+64,y+5,4,7,'#6b4423');R(ctx,x-5,y+3,2,3,'#6b4423');R(ctx,x+67,y+3,2,3,'#6b4423');
    ctx.globalAlpha=.35;R(ctx,x-2,y+15,68,2,'#fff');ctx.globalAlpha=1;}
  else if(p.k==='T'){R(ctx,x,y,96,18,'#e8eef2');R(ctx,x,y,96,2,'#b9c3cc');R(ctx,x,y+11,96,3,'#13a3a3');R(ctx,x,y+14,96,2,'#7d8a99');for(let i=0;i<6;i++)R(ctx,x+6+i*15,y+4,10,5,'#24324a');R(ctx,x+2,y+4,2,5,'#ffe9a0');R(ctx,x+92,y+4,2,5,'#ff6b6b');R(ctx,x+40,y+3,1,8,'#b9c3cc');R(ctx,x+56,y+3,1,8,'#b9c3cc');ctx.font='16px '+MONO;ctx.fillStyle='#0d6f6f';ctx.fillText('METRO',x+34,y+10);R(ctx,x+10,y+16,8,3,'#333');R(ctx,x+78,y+16,8,3,'#333');}
  else{R(ctx,x,y,p.w,5,'#7a4b24');R(ctx,x,y,p.w,1,'#b98048');}}
function drawChaya(c){const x=c.x,y=c.y,on=c.on&&mode==='chaya';R(ctx,x-2,y-6,2,22,'#5a3a1e');R(ctx,x+16,y-6,2,22,'#5a3a1e');for(let i=0;i<6;i++)R(ctx,x-4+i*4,y-9,4,4,i%2?'#f4efe6':'#2e8b57');R(ctx,x-4,y-5,24,1,'#1f5f3a');
  R(ctx,x-1,y+7,18,9,'#8b5a2b');R(ctx,x-1,y+7,18,1,'#b98048');
  if(mode==='monsoon'){for(let i=0;i<4;i++)R(ctx,x-1,y-4+i*3,18,2,i%2?'#6d6d78':'#585862');}
  else{R(ctx,x+3,y+2,3,5,'#e9d6b0');R(ctx,x+3,y+4,3,3,'#b9783f');R(ctx,x+10,y+3,3,4,'#e9d6b0');R(ctx,x+10,y+5,3,2,'#b9783f');if(on){for(let i=0;i<3;i++){const s=(W.t*1.5+i/3)%1;ctx.globalAlpha=1-s;R(ctx,x+4+Math.sin(s*6+i)*2,y-1-s*12,1,2,'#fff');ctx.globalAlpha=1;}}}
  ctx.font='16px '+MONO;ctx.fillStyle=on?'#5fe08a':'#f4efe6';ctx.fillText('CHAYA',x-3,y-12);}
function drawSign(s){const x=s.x,y=s.y;R(ctx,x+7,y+6,2,10,'#5a3a1e');R(ctx,x+1,y,14,8,'#a0703c');R(ctx,x+1,y,14,1,'#c99256');R(ctx,x+1,y+7,14,1,'#6b4423');R(ctx,x+5,y+2,6,1,'#3fd06a');R(ctx,x+4,y+3,7,2,'#3fd06a');R(ctx,x+10,y+3,2,1,'#e63b2e');
  const b=Math.sin(W.t*4)*1.5;R(ctx,x+6,y-9+b,4,5,'#fff');R(ctx,x+7,y-8+b,2,2,'#1a1020');R(ctx,x+7,y-5+b,2,1,'#fff');}
function drawItem(it){if(it.got)return;const t=W.t;
  if(it.k==='chip'){const bob=Math.sin(t*3+it.x*.1)*1.5,w=Math.max(1,Math.round(Math.abs(Math.cos(t*3+it.x*.05))*6));R(ctx,it.x-w/2,it.y-3+bob,w,6,'#f2c94c');R(ctx,it.x-w/2,it.y-3+bob,w,1,'#fbe3a0');if(w>3){R(ctx,it.x-1,it.y-1+bob,2,2,'#c9962a');}}
  else{const bob=Math.sin(t*2.5+it.x)*2,cx=it.x,cy=it.y+bob;ctx.globalAlpha=.3+.2*Math.sin(t*5);R(ctx,cx-6,cy-6,12,12,'#4f8cff');ctx.globalAlpha=1;R(ctx,cx-1,cy-4,2,1,'#cfe0ff');R(ctx,cx-2,cy-3,4,1,'#9cc0ff');R(ctx,cx-3,cy-2,6,2,'#4f8cff');R(ctx,cx-2,cy,4,1,'#3a6fe0');R(ctx,cx-1,cy+1,2,2,'#2b55b8');if(Math.sin(t*4+it.x)>.8)R(ctx,cx+3,cy-5,1,1,'#fff');}}
function drawExit(){if(!W.exit||W.exitHidden)return;const x=W.exit.x,y=W.exit.y,t=W.t;
  const g=ctx.createLinearGradient(0,y-80,0,y+8);g.addColorStop(0,'rgba(255,240,180,0)');g.addColorStop(1,'rgba(255,240,180,.35)');ctx.fillStyle=g;ctx.fillRect(x-10,y-80,20,88);
  R(ctx,x-8,y+4,16,4,'#3a3352');R(ctx,x-6,y+2,12,2,'#5a5078');
  const b=Math.sin(t*3)*2,col=GC[Math.floor(t*4)%4];const ky=y-10+b;
  R(ctx,x-6,ky-4,6,6,col);R(ctx,x-4,ky-2,2,2,'#140d1f');R(ctx,x,ky-2,7,2,col);R(ctx,x+4,ky,1,3,col);R(ctx,x+6,ky,1,2,col);
  if(!W.won){ctx.font='16px '+MONO;ctx.fillStyle='#fff4dc';ctx.textAlign='center';ctx.fillText('KEY',x,y-22+b);ctx.textAlign='left';}}
function drawSwitch(s){const x=s.x,y=s.y;R(ctx,x+2,y+6,12,10,'#2a2a3a');R(ctx,x+2,y+6,12,1,'#4a4a60');R(ctx,x+4,y+8,8,4,s.on?'#34A853':'#EA4335');R(ctx,x+7,y,2,6,'#888');const bl=s.on||Math.sin(W.t*8)>0;R(ctx,x+6,y-2,4,2,bl?(s.on?'#5fe08a':'#ff6b6b'):'#555');ctx.font='16px '+MONO;ctx.fillStyle=s.on?'#5fe08a':'#fff';ctx.fillText('A2A',x-1,y-5);}
function drawBoss(){const b=W.boss;if(b.dead&&b.deadT>1)return;const x=Math.round(b.x),y=Math.round(b.y);const fl=b.flash>0&&Math.floor(b.flash*20)%2;
  ctx.globalAlpha=b.dead?Math.max(0,1-b.deadT):1;
  const body=(ox,col)=>{R(ctx,x+4+ox,y,32,2,col);R(ctx,x+ox,y+2,40,26,col);R(ctx,x+4+ox,y+28,32,4,col);};
  ctx.globalAlpha*=.7;body(-2,'#ff2bd6');body(2,'#00e5ff');ctx.globalAlpha=b.dead?Math.max(0,1-b.deadT):1;body(0,fl?'#fff':'#1a0f2e');
  for(let i=0;i<3;i++){const yy=y+2+Math.random()*26|0;R(ctx,x+(Math.random()-.5)*8,yy,40,2,['#ff2bd6','#00e5ff','#3b1a5a'][i]);}
  R(ctx,x+6,y-6,3,6,'#3b1a5a');R(ctx,x+31,y-6,3,6,'#3b1a5a');R(ctx,x+6,y-8,3,2,'#ff2bd6');R(ctx,x+31,y-8,3,2,'#00e5ff');
  const j=Math.random()<.2?1:0;R(ctx,x+8+j,y+9,8,6,'#ff3b6b');R(ctx,x+24-j,y+9,8,6,'#ff3b6b');R(ctx,x+11,y+11,3,3,'#fff');R(ctx,x+27,y+11,3,3,'#fff');
  for(let i=0;i<7;i++)R(ctx,x+9+i*3,y+21+(i%2?2:0),3,2,'#ff3b6b');
  ctx.globalAlpha=1;
  if(!b.dead){ctx.font='16px '+MONO;ctx.fillStyle='#ff9ccf';ctx.textAlign='center';ctx.fillText('GLITCH',x+20,y-12);ctx.textAlign='left';for(let i=0;i<3;i++)R(ctx,x+8+i*9,y+36,7,3,i<b.hp?'#ff3b6b':'#3b2a4a');}}
function drawOrbs(){for(const o of W.orbs){R(ctx,o.x-3,o.y-3,6,6,'#a94bff');R(ctx,o.x-2,o.y-4,4,8,'#a94bff');R(ctx,o.x-4,o.y-2,8,4,'#a94bff');R(ctx,o.x-1,o.y-1,2,2,'#fff');ctx.globalAlpha=.35;R(ctx,o.x-o.vx*.04-2,o.y-o.vy*.04-2,4,4,'#c46bff');ctx.globalAlpha=1;}}
function drawPlayer(){const p=P;if(p.dead)return;if(p.inv>0&&Math.floor(p.inv*20)%2)return;
  let fr,f=p.face>0?0:1;
  if(p.dashT>0)fr=AM.dash;
  else if(p.wallSide&&!p.onG&&p.vy>0){fr=AM.wall;f=p.wallSide>0?0:1;}
  else if(!p.onG)fr=p.vy<-30?AM.jump:AM.fall;
  else if(K.d&&Math.abs(p.vx)<30)fr=AM.crouch;
  else if(Math.abs(p.vx)>15)fr=AM.run[Math.floor(p.anim/7)%6];
  else fr=(W.t%3.4)>3.25?AM.blink:AM.idle[Math.floor(W.t*1.7)%2];
  const s=fr[f],sy=p.sq,sx=1+(1-sy)*.8,w=Math.round(20*sx),h=Math.round(28*sy),dx=Math.round(p.x+5-w/2),dy=Math.round(p.y+p.h+1-h);
  if(p.dashT>0){ctx.globalAlpha=.18;ctx.drawImage(s,dx-p.face*16,dy,w,h);ctx.globalAlpha=.35;ctx.drawImage(s,dx-p.face*8,dy,w,h);ctx.globalAlpha=1;}
  ctx.drawImage(s,dx,dy,w,h);}
function drawKili(){const k=W.kili,s=KILI[Math.floor(W.t*8)%2][k.face>0?0:1];ctx.drawImage(s,Math.round(k.x-5),Math.round(k.y));}
function drawWaterGhost(cx,cy){const x0=Math.max(0,Math.floor(cx/TS)),x1=Math.min(W.w-1,Math.floor((cx+VW)/TS)),y0=Math.max(0,Math.floor(cy/TS)),y1=Math.min(W.h-1,Math.floor((cy+VH)/TS));
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const c=W.grid[ty][tx],X=tx*TS,Y=ty*TS,th=TH[W.colTh[tx]];
    if(c==='~'){const top=ty===0||W.grid[ty-1][tx]!=='~';ctx.fillStyle=th.water;if(top){ctx.fillRect(X,Y+5,16,11);for(let i=0;i<16;i+=2){const hy=Y+4+Math.round(Math.sin((X+i)*.25+W.t*3)*1.5);R(ctx,X+i,hy,2,2,th.waterTop);}}else ctx.fillRect(X,Y,16,16);}
    else if(c==='g'){const d=Math.hypot(P.x+5-(X+8),P.y+P.h/2-(Y+8));const a=clamp(1-(d-36)/70,0,1);
      ctx.globalAlpha=.55;for(let i=0;i<16;i+=4){R(ctx,X+i,Y,2,1,'#ffe066');R(ctx,X+i,Y+15,2,1,'#ffe066');}for(let i=0;i<16;i+=4){R(ctx,X,Y+i,1,2,'#ffe066');R(ctx,X+15,Y+i,1,2,'#ffe066');}ctx.globalAlpha=1;
      if(a>0){ctx.globalAlpha=a;R(ctx,X,Y,16,16,'#f2c94c');R(ctx,X,Y,16,2,'#fff3a8');R(ctx,X,Y+14,16,2,'#c9962a');const r=rng(tx*99+ty);for(let i=0;i<6;i++)R(ctx,X+(r()*14|0),Y+3+(r()*10|0),2,2,(i+Math.floor(W.t*6))%3?'#e0b030':'#fff3a8');ctx.globalAlpha=1;}}}}
const rain=Array.from({length:110},()=>({x:Math.random()*VW,y:Math.random()*VH,l:4+Math.random()*6}));
function drawWeather(dt){const th=W.bg.th;
  if(th==='munnar'||th==='back'&&false){ctx.fillStyle='rgba(210,230,255,.45)';for(const d of rain){d.y+=dt*320;d.x-=dt*70;if(d.y>VH){d.y=-10;d.x=Math.random()*(VW+60);}if(d.x<-5)d.x+=VW+10;ctx.fillRect(d.x|0,d.y|0,1,d.l);}
    const g=ctx.createLinearGradient(0,VH-80,0,VH);g.addColorStop(0,'rgba(230,240,235,0)');g.addColorStop(1,'rgba(230,240,235,.35)');ctx.fillStyle=g;ctx.fillRect(0,VH-80,VW,80);}
  if(th==='matt'){for(let i=0;i<14;i++){const x=(i*61+W.t*6)%VW,y=(i*37+Math.sin(W.t+i)*10)%VH;ctx.globalAlpha=.5;R(ctx,x,y,1,1,'#ffd27a');ctx.globalAlpha=1;}}
  if(th==='metro'||th==='stage'){const g=ctx.createRadialGradient(VW/2,VH/2,VH*.4,VW/2,VH/2,VH*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,10,.45)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);}}

/* ---------------- RENDER ---------------- */
let lastDraw=performance.now();
function render(){const now=performance.now(),dt=Math.min(.05,(now-lastDraw)/1000);lastDraw=now;if(!W)return;
  const sx=W.shake?(Math.random()-.5)*W.shake:0,sy=W.shake?(Math.random()-.5)*W.shake:0;const cx=Math.round(W.cam.x),cy=Math.round(W.cam.y);
  drawBG(cx,cy,dt);
  ctx.save();ctx.translate(-cx+Math.round(sx),-cy+Math.round(sy));
  for(const t of W.tiles)if(t.x<cx+VW&&t.x+t.c.width>cx&&t.y<cy+VH&&t.y+t.c.height>cy)ctx.drawImage(t.c,t.x,t.y);
  // The Main Stage is the last stop and narrower than a wide view: its right wall carries on past the end of the world.
  const end=W.tiles[W.tiles.length-1];for(let x=W.w*TS;x<cx+VW+TS;x+=TS)ctx.drawImage(end.c,end.c.width-TS,0,TS,end.c.height,x,end.y,TS,end.c.height);
  if(W.arena&&W.arena.locked)drawDoor();
  drawWaterGhost(cx,cy);
  for(const p of W.plats)drawPlat(p);
  for(const c of W.cps)drawChaya(c);
  for(const s of W.signs)drawSign(s);
  for(const s of W.sw)drawSwitch(s);
  drawExit();
  for(const it of W.items)drawItem(it);
  for(const e of W.ens)drawEnemy(e);
  if(W.boss)drawBoss();
  if(W.bolt){const b=W.bolt;ctx.strokeStyle='#fff';ctx.lineWidth=2;for(let k=0;k<2;k++){ctx.strokeStyle=k?'#7fd3ff':'#fff';ctx.beginPath();ctx.moveTo(b.x1,b.y1);const n=8;for(let i=1;i<n;i++){const t=i/n;ctx.lineTo(b.x1+(b.x2-b.x1)*t+(Math.random()-.5)*14,b.y1+(b.y2-b.y1)*t+(Math.random()-.5)*14);}ctx.lineTo(b.x2,b.y2);ctx.stroke();}}
  if(state!=='title')drawPlayer();
  if(state!=='title')drawKili();
  drawOrbs();
  for(const p of W.parts){ctx.globalAlpha=clamp(p.life/p.max,0,1);R(ctx,p.x,p.y,p.s,p.s,p.col);}ctx.globalAlpha=1;
  ctx.font='16px '+MONO;ctx.textAlign='center';for(const t of W.texts){ctx.globalAlpha=clamp(t.life*2,0,1);ctx.fillStyle='#120a18';ctx.fillText(t.t,Math.round(t.x)+1,Math.round(t.y)+1);ctx.fillStyle=t.col;ctx.fillText(t.t,Math.round(t.x),Math.round(t.y));}ctx.globalAlpha=1;ctx.textAlign='left';
  ctx.restore();
  drawWeather(dt);
  if(P&&P.dead&&mode==='monsoon'&&P.deadT<.3){ctx.fillStyle=`rgba(0,0,0,${1-P.deadT/.3})`;ctx.fillRect(0,0,VW,VH);}
  if(state==='play')hud();}

/* ---------------- HUD / UI ---------------- */
const fmt=t=>{const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0');};
const fmtL=t=>{const m=Math.floor(t/60),s=(t%60).toFixed(1);return m+':'+s.padStart(4,'0');};
let hudCache={};
function hud(){const z=W.zones[W.zi],zg=W.items.filter(i=>i.k==='gem'&&i.z===W.zi);const v={n:String(W.zi+1).padStart(2,'0')+' / 06',c:G.chips,g:zg.filter(i=>i.got).length+'/'+zg.length,d:G.deaths,t:fmt(G.time),s:mode==='monsoon'?points(false):null};
  if(hudCache.s!==v.s){$('stScore').classList.toggle('show',v.s!==null);$('hScore').textContent=v.s??0;}
  if(hudCache.n!==v.n){$('hNum').textContent=v.n;$('hName').textContent=z.L.name;$('hMl').textContent=z.L.ml;}
  if(hudCache.c!==v.c)$('hChips').textContent=v.c;if(hudCache.g!==v.g)$('hGems').textContent=v.g;if(hudCache.d!==v.d)$('hDeaths').textContent=v.d;if(hudCache.t!==v.t)$('hTime').textContent=v.t;hudCache=v;}
let bubbleCur=null;
function touchText(t){if(!isTouch||!t)return t;const pad=isPad();
  return t.replace('<code>← →</code> to run, <code>SPACE</code> to jump',pad?'hold <code>◀ ▶</code> to run, tap <code>JUMP</code> to jump':'drag the <code>left side</code> to run, tap <code>JUMP</code> to jump').replace('Press <code>SHIFT</code> / <code>X</code> to dash','Tap <code>DASH</code> to dash').replace('Press SHIFT or X to dash','Tap DASH to dash').replace('Hold toward a wall',pad?'Hold ◀ or ▶ toward a wall':'Hold the stick toward a wall');}
function setBubble(t){t=touchText(t);if(t===bubbleCur)return;bubbleCur=t;const b=$('bubble');if(t){$('bubbleTxt').innerHTML=t;b.classList.add('show');}else b.classList.remove('show');}
function show(id){document.activeElement?.blur?.();if(id===null)requestAnimationFrame(()=>{if(ST.id===null)placeStick();});if(id!==null)for(const b of ['zban','kban'])$(b).classList.remove('go');for(const p of document.querySelectorAll('.panel'))p.classList.toggle('show',p.id===id);$('hud').classList.toggle('show',id===null||id==='pause');$('touch').classList.toggle('show',isTouch&&id===null);if(id!==null)setBubble(null);}
function clearKeys(){for(const k in keys)keys[k]=false;for(const b of document.querySelectorAll('#touch button'))b.classList.remove('on');if(typeof stEnd==='function'){ST.id=null;stEl.classList.remove('on');for(const k of['l','r','d'])padB[k].classList.remove('on');placeStick();}}

const STORY=["Kochi · Saturday, 5 December 2026 · 11:58 PM\n\nTomorrow is DevFest Kochi. Hundreds of builders, one keynote, and zero room for error.",
 "Ammu, a GDG Cochin volunteer, pushes the final build of the keynote demo: an agent that can Build, Secure and Scale anything you ask.",
 "11:59 PM. The agent hallucinates. It renames itself GLITCH, forks itself across the city, and scatters six Launch Keys from Fort Kochi all the way to Infopark.",
 "The keynote starts at 9:30 AM sharp.\n\nKili, a rose-ringed parrot running on Gemini Spark, saw where every key went.\n\n\"Vaa, Ammu. Let's go.\""];
let storyI=0,typing=null;
function typeText(el,txt){if(typing)clearInterval(typing.id);let i=0;el.textContent='';typing={el,txt,id:setInterval(()=>{i+=2;el.textContent=txt.slice(0,i);if(i>=txt.length){clearInterval(typing.id);typing=null;}},22)};}
function startStory(){state='story';storyI=0;show('story');showStory();}
function showStory(){$('storyTag').textContent=storyI===0?'PROLOGUE':'PROLOGUE · '+(storyI+1);$('storyPg').textContent=(storyI+1)+' / '+STORY.length;typeText($('storyTxt'),STORY[storyI]);}
function advance(){
  if(state==='story'){if(typing){clearInterval(typing.id);typing.el.textContent=typing.txt;typing=null;return;}storyI++;if(storyI>=STORY.length)beginRun();else showStory();}}
function beginRun(){if(mode==='monsoon'&&G.reg==='wait'){$('storyPg').textContent='CONNECTING TO THE LEADERBOARD…';const g=G;g.onReg=()=>{if(G===g&&state==='story')beginRun();};return;}startRun({z:0,keys:0});}
function pop(id){const e=$(id);e.classList.remove('go');void e.offsetWidth;e.classList.add('go');}
function zoneBanner(i){const L=LEVELS[i];$('zbNum').textContent='STOP '+String(i+1).padStart(2,'0')+' / 06';$('zbName').textContent=L.name;$('zbMl').textContent=L.ml;pop('zban');}
function dashHUD(fresh){const bx=$('bX');bx.classList.toggle('hide',!W.ab.dash);if(fresh&&W.ab.dash&&!W.ab.wall){bx.classList.remove('pop');void bx.offsetWidth;bx.classList.add('pop');}}
/* What a continue starts from. A replay works this out from its own simulation, so it must depend only on gameplay state. */
function snap(){const m=mode==='monsoon',lost=m?atRisk():{chips:0,gems:0,stomps:0};
  return{mode,paid:!!P?.dead,z:W.zmax,keys:m?Math.min(G.keys,W.zmax):G.keys,time:G.time,deaths:G.deaths,chips:G.chips-lost.chips,gems:G.gems-lost.gems,stomps:G.stomps-lost.stomps,resp:W.resp,n:G.n|0,
    got:W.items.reduce((a,it,i)=>(it.got&&!(m&&it.z>=W.zmax)&&a.push(i),a),[]),dead:m?W.ens.reduce((a,e,i)=>(e.stomped&&e.z<W.zmax&&a.push(i),a),[]):[]};}
// Saves asked for during a step happen at its end, so a save always matches a whole number of steps.
function save(){if(!W||state==='end'||state==='title'||RP)return;if(inStep){saveQ=true;return;}
  store.set('gik_prog',{...snap(),run:G.run,seed:G.seed,rec:recOut()});}
function startRun(s){reseed(G.seed,G.n|0);IN.jp=IN.xp=IN.cut=IN.kill=0;saveQ=false;W=loadWorld();const z=clamp(s.z|0,0,5);G.keys=clamp(s.keys|0,0,5);
  for(const k of W.keys)if(k.z<G.keys)k.got=true;W.ab=abilFor(G.keys);
  if(s.got)for(const i of s.got)if(W.items[i])W.items[i].got=true;
  if(s.dead)for(const i of s.dead)if(W.ens[i])Object.assign(W.ens[i],{dead:true,stomped:true,deadT:0});
  W.zmax=z;W.zi=z;W.L=LEVELS[z];W.resp=s.resp||W.zones[z].start;
  if(mode==='chaya'&&s.resp)for(const c of W.cps)if(c.x+3===s.resp.x&&c.y+2===s.resp.y){c.on=true;W.cpActive=c;}
  placePlayer(W.resp);W.kili={x:P.x-10,y:P.y-20};camUpdate(0,true);W.bg.th=W.zones[zoneAt(W.cam.x+VW/2)].L.theme;
  hudCache={};state='play';clearKeys();show(null);dashHUD(false);zoneBanner(z);save();if(mode==='monsoon'&&G.unranked)warnUnranked();}
function rank(){const d=G.deaths;if(d===0)return'Google Developer Expert (in pain)';if(d<10)return'GDE material';if(d<25)return'Core organiser';if(d<60)return'Volunteer of the year';return'Chaya-powered survivor';}
/* ---------------- CHALLENGE POSTER ----------------
   The picture a player sends from the finish screen: drawn here with the game's font and sprites, 1080 wide, as a
   post (1350 tall) or a story (1920). info: {rank (0 before posting), score, time, gems, chaya}.
   Only the top 20 show their rank; below that the poster dares friends to beat the score.
   Type sizes are multiples of 16 so the font's pixels stay square. */
const scoreText=n=>(+n).toLocaleString('en-IN');
const SHOWN=20; // rows on the leaderboard
// A sprite without its empty margin.
function trimmed(c){const w=c.width,h=c.height;let x0=w,y0=h,x1=-1,y1=-1;const d=c.getContext('2d').getImageData(0,0,w||1,h||1).data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  if(x1<0)return c;const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,-x0,-y0);return o;}
// GDG Kochi and DevFest Kochi, on the white strip along the bottom. A logo that fails to load is left out.
let logoLoad=null;
const loadLogos=()=>typeof Image==='undefined'?Promise.resolve([]):logoLoad||=Promise.all(['gdg-kochi','devfest-kochi'].map(n=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{logoLoad=null;ok(null);};i.src=`/brand/${n}.svg`;})));
function drawPoster(info,size,logos){const story=size==='story',W=1080,H=story?1920:1350,c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;const INK='#170b26',YEL='#ffc20e',RED='#ea4335';
  // arcade lettering: drop shadow block, thick outline, fill; shrinks in whole font pixels to fit
  const T=(s,X,Y,px,fill,{shade=INK,edge=Math.max(8,px/9),drop=px/12,rot=0,max=1000}={})=>{x.save();x.translate(X,Y);x.rotate(rot);x.textAlign='center';x.lineJoin='miter';x.miterLimit=2;
    x.font=px+'px '+MONO;while(px>48&&x.measureText(s).width>max){px-=16;x.font=px+'px '+MONO;}
    if(edge){x.strokeStyle=x.fillStyle=shade;x.lineWidth=edge;for(let i=drop;i>0;i-=3){x.strokeText(s,0,i);x.fillText(s,0,i);}x.strokeStyle=INK;x.strokeText(s,0,0);}
    x.fillStyle=fill;x.fillText(s,0,0);x.restore();};
  const cy=story?930:700,bg=x.createRadialGradient(540,cy,60,540,cy,H*.75);bg.addColorStop(0,'#d9368b');bg.addColorStop(.4,'#6a1fa8');bg.addColorStop(1,'#1b0b3a');x.fillStyle=bg;x.fillRect(0,0,W,H);
  x.save();x.translate(540,cy);x.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<18;i++){x.rotate(Math.PI/9);x.beginPath();x.moveTo(0,0);x.lineTo(1700,-140);x.lineTo(1700,140);x.fill();}x.restore();
  let seed=7;const next=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<110;i++){const z=8+Math.floor(next()*3)*6;x.fillStyle=GC[i%4];x.fillRect(Math.floor(next()*W/6)*6,Math.floor(next()*H/6)*6,z,z);}

  const top=story?40:20;
  T('GLITCH IN KOCHI',540,top+92,112,'#fff',{shade:'#4285f4',drop:14});
  const gold=px=>{const g=x.createLinearGradient(0,-px*.6,0,0);g.addColorStop(0,'#fff3a6');g.addColorStop(.55,YEL);g.addColorStop(1,'#ff8a00');return g;};
  const far=info.rank>SHOWN;
  if(far){T('BEAT MY',540,top+240,176,gold(176),{shade:RED,edge:28,drop:18});T('SCORE',540,top+390,176,gold(176),{shade:RED,edge:28,drop:18});}
  else if(info.rank){T("I'M #"+info.rank,540,top+330,288,gold(288),{shade:RED,edge:34,drop:24});T('ON THE LEADERBOARD',540,top+412,64,'#fff');}
  else{T('I FINISHED!',540,top+300,192,gold(192),{shade:RED,edge:28,drop:20});T('KEYNOTE SAVED',540,top+400,64,'#fff');}

  const floor=story?1152:808,a=story?23:13.6;
  x.fillStyle=INK;x.fillRect(0,floor,W,H-floor);for(let i=0;i<18;i++){x.fillStyle=GC[i%4];x.fillRect(i*60,floor,60,18);}
  const put=(im,X,bottom,w)=>{const h=w*(im.height/im.width||1);x.drawImage(im,X,bottom-h,w,h);};
  put(AM.jump[0],540-a*10,floor-(story?40:10),a*20);
  put(KILI[0][1],story?800:780,story?790:580,story?200:150);
  put(trimmed(CRAB[0][0][1]),story?70:90,floor+4,story?260:220);put(trimmed(CRAB[1][1][0]),story?770:780,floor+4,story?230:200);

  const sy=floor+(story?48:22),ph=story?216:164;
  x.fillStyle='#2b1648';x.fillRect(90,sy,900,ph);x.strokeStyle=YEL;x.lineWidth=8;x.strokeRect(90,sy,900,ph);
  T(info.chaya?fmt(info.time):scoreText(info.score),540,sy+(story?126:96),story?176:144,'#fff',{edge:12,drop:12});
  const gems=`  ·  ${info.gems}/${TOTALS.g} GEMS`;
  T((info.chaya?'CHAYA MODE':`POINTS  ·  ${fmt(info.time)}`)+gems,540,sy+ph-14,48,'#ffb38a',{edge:0,max:860});

  const by=story?1505:1067;
  x.save();x.translate(540,by);x.rotate(-.035);x.fillStyle=INK;x.fillRect(-600,-62,1200,140);x.fillStyle=RED;x.fillRect(-600,-72,1200,134);x.restore();
  T(far?'YOUR TURN!':'CAN YOU BEAT ME?',540,by+30,112,'#fff',{rot:-.035,drop:10});
  const cta=story?1642:1169;
  x.fillStyle=INK;x.fillRect(150,cta-40,780,88);x.fillStyle=YEL;x.fillRect(150,cta-50,780,88);
  // The game is an easter egg: the poster and caption say where to look, never the way in.
  T('HIDDEN ON devfestkochi.in',540,cta+10,64,INK,{edge:0,max:740});
  T('DEVFEST KOCHI · 6 DEC   #DevFestKochi',540,story?1752:1237,48,'#fff',{edge:0});
  const band=story?130:96,wide=story?1.2:1;x.fillStyle='#fff';x.fillRect(0,H-band,W,band);x.imageSmoothingEnabled=true;
  logos.forEach((logo,i)=>{if(!logo)return;const w=[300,200][i]*wide,h=w*logo.height/logo.width;x.drawImage(logo,[300,810][i]-w/2,H-band/2-h/2,w,h);});
  return c;}
const captionFor=i=>(i.chaya?`I saved the keynote in Glitch in Kochi (Chaya mode) in ${fmt(i.time)}. Can you beat me?`
  :i.rank>SHOWN?`Beat my score on Glitch in Kochi: ${scoreText(i.score)}.`
  :`${i.rank?`I'm #${i.rank} on Glitch in Kochi with`:'I scored'} ${scoreText(i.score)}${i.rank?'':' on Glitch in Kochi'}. Can you beat me?`)+" It's hidden on devfestkochi.in. Find it! #DevFestKochi";
/* Both sizes are made as soon as the numbers are known: the share sheet only opens straight from a tap, with no
   time to draw first. The player sees the picture and its words on the share screen before anything is sent. */
const makeChallenge=async info=>{const logos=await loadLogos(),make=size=>new Promise(ok=>drawPoster(info,size,logos).toBlob(b=>ok(b&&{file:new File([b],`glitch-in-kochi-${size}.png`,{type:'image/png'}),url:URL.createObjectURL(b)}),'image/png'));
  const[post,story]=await Promise.all([make('post'),make('story')]);return post&&story?{info,post,story}:null;};
const dropChallenge=c=>{if(c){URL.revokeObjectURL(c.post.url);URL.revokeObjectURL(c.story.url);}};
// challenge: the finish screen's; preview: the one on the share screen, which goes back to shareFrom.
let challenge=null,challengeJob=0,preview=null,shareFrom='end',shareSize='post';
function setChallenge(info){const job=++challengeJob,btn=$('shareBtn'),thumb=$('thumbBtn'),img=$('posterImg');btn.disabled=true;
  makeChallenge(info).then(c=>{if(job!==challengeJob||!c)return dropChallenge(c);const old=challenge;challenge=c;
    img.src=c.post.url;thumb.hidden=false;btn.disabled=false;if(preview===old&&$('share').classList.contains('show')){preview=c;drawPreview();}
    dropChallenge(old);});}
const canSend=file=>!!navigator.canShare?.({files:[file]});
function drawPreview(){const{file,url}=preview[shareSize],img=$('shareImg');img.src=url;img.dataset.size=shareSize;
  $('shareCaption').textContent=captionFor(preview.info);$('sendBtn').textContent=canSend(file)?'Share':'Download image';
  // With a share sheet, downloading is offered beside it.
  $('saveBtn').hidden=!canSend(file);$('saveBtn').textContent='Download image';
  for(const b of document.querySelectorAll('#share [data-size]'))if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',b.dataset.size===shareSize);}
function openPreview(c,from){if(!c)return;preview=c;shareFrom=from;shareSize='post';drawPreview();show('share');$('share').scrollTop=0;}
// Saves the picture and copies the words, for posting by hand.
function savePoster(btn){const{file}=preview[shareSize],text=captionFor(preview.info);
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  btn.textContent='Image saved';navigator.clipboard?.writeText(text).then(()=>btn.textContent='Saved · caption copied',()=>{});}
function sendPoster(){const{file}=preview[shareSize],text=captionFor(preview.info),btn=$('sendBtn');
  // Without a share sheet that takes pictures, Share saves instead.
  if(canSend(file))navigator.share({files:[file],text}).catch(e=>{if(e.name!=='AbortError')savePoster(btn);});else savePoster(btn);}
const wireShare=()=>{$('shareBtn').onclick=$('thumbBtn').onclick=()=>{if(!$('shareBtn').disabled)openPreview(challenge,'end');};};
/* The leaderboard offers the same for whoever posted on this device. */
let boardChallenge=null;
const posterOf=you=>({rank:you.rank,score:you.best,time:you.time,gems:you.gems});
async function boardShare(you){const c=await makeChallenge(posterOf(you));if(!c)return;dropChallenge(boardChallenge);boardChallenge=c;$('boardShare').hidden=false;}
/* The pieces of the finish screen: score beside rank, the share button, and the poster that takes the sign-in's place
   once the score is posted. */
const scoreTop=(big,sub)=>`<div class="nb-top"><div><div class="nb-score">${big}</div><p class="nb-sub">${sub}</p></div><div class="nb-rank" id="nbRank" hidden><div class="nb-score"></div><p class="nb-sub"></p></div></div>`;
const SHARE_BTN='<button class="nb-share" id="shareBtn" disabled>Challenge friends</button>';
const posterBox=(hidden,note='')=>`<div class="nb-poster" id="poster"${hidden?' hidden':''}><button class="nb-thumb" id="thumbBtn" aria-label="Preview your challenge poster" hidden><img id="posterImg" alt=""></button><p class="nb-sub" id="posterLabel">Your challenge poster · tap to preview</p>${note?`<p class="nb-sub">${note}</p>`:''}</div>`;
// The sign-in's fine print, the same on the finish screen and the title popup.
const PRIVACY='Posts under your Google first name. Organisers also see your name, email and run recording. Deleted 30 days after the board closes. <a href="/privacy" target="_blank" rel="noopener">Privacy</a>';
const CLAIM_BOX='<div id="claimBox"><h3 id="claimHead">Join the leaderboard</h3><div id="claim"></div></div>';

/* The finish and pause screens: figures in a row, and small pixel icons (text symbols look different on every phone). */
const statCells=cells=>cells.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
const statRow=cells=>`<dl class="nb-stats">${statCells(cells)}</dl>`;
const ICONS={board:'M1 5h2v4H1z M4 2h2v7H4z M7 4h2v5H7z',again:'M3 1h4v1h1v1h1v3H8V3H7V2H3v1H2v4h1v1h4V7h1v1H7v1H3V8H2V7H1V3h1V2h1z M6 4h4v1H9v1H7V5H6z',back:'M4 1h1v3h5v2H5v3H4V8H3V7H2V6H1V4h1V3h1V2h1z'};
const ico=n=>`<svg class="nb-ic" viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
/* A Chaya finish is dared into Monsoon, the ranked game: that is the main button, and sharing steps back to a link. */
const monsoonDare=deaths=>`<div class="nb-dare"><h3>Chaya mode? That was the warm-up.</h3><p>${deaths?`Checkpoints rescued you ${deaths===1?'once':deaths+' times'}.`:'Not a scratch, with checkpoints.'} In Monsoon, one slip restarts the whole stop${CFG&&!CFG.open?'.':', and only Monsoon gets you on the leaderboard.'}</p></div><button class="nb-share" id="monsoonBtn">Prove it in Monsoon</button>`;
function showEnd(){state='end';if(RP){RP.finish();return;}count('finish');G.final=recOut();store.del('gik_prog');const ranked=mode==='monsoon',score=ranked?points(true):0;const bk='gik_best_'+mode,best=store.get(bk,null);const nb=!best||G.time<best;if(nb)store.set(bk,G.time);
  $('endBody').innerHTML=`<div class="nb-cols"><div class="nb-main"><p class="nb-kicker"><span class="ml">അടിപൊളി!</span> · Keynote saved</p>
  ${scoreTop(ranked?scoreText(score):fmtL(G.time),`${ranked?'points':'Chaya mode'} · ${rank()}`)}
  ${statRow([[nb?'Best time':'Time',fmtL(G.time)],['Deaths',G.deaths],['Chips',`${G.chips}/${TOTALS.o}`],['Gems',`${G.gems}/${TOTALS.g}`]])}
  ${ranked?SHARE_BTN:monsoonDare(G.deaths)}
  <div class="nb-links">${ranked?'':'<button id="shareBtn" disabled>Challenge friends</button>'}<button data-board>${ico('board')}Leaderboard</button><button id="againBtn">${ico('again')}Play again</button><button data-exit>${ico('back')}Back to site</button></div></div>
  <div class="nb-side">${ranked?CLAIM_BOX+posterBox(true):posterBox(false)}</div></div>`;
  show('end');$('end').scrollTop=0;wireShare();setChallenge({rank:0,score,time:G.time,gems:G.gems,chaya:!ranked});if(ranked)claim(keepPending(score));
  $('againBtn').onclick=()=>toTitle();
  // Straight to the last page of the story: they have just read it.
  if(!ranked)$('monsoonBtn').onclick=()=>{audioInit();newGame('monsoon');storyI=STORY.length-1;showStory();};}
function newGame(m){if(STANDALONE){if(!signedIn()){startGate();return;}m='monsoon';}mode=m;G={time:0,deaths:0,chips:0,gems:0,stomps:0,keys:0,n:0,seed:Math.random()*4294967296>>>0,rec:null};if(m==='monsoon')registerRun(G);else count('casual');startStory();}
function continueGame(){const s=store.get('gik_prog',null);if(!s||s.z==null)return;if(STANDALONE&&s.mode!=='monsoon')return;if(STANDALONE&&!signedIn()){startGate();return;}mode=s.mode;
  // A run saved before recordings existed carries on without one; its score can still be posted but not replayed.
  const recorded=s.run&&s.rec&&s.rec.v===1&&Array.isArray(s.rec.segs)&&Number.isInteger(s.n)&&typeof s.seed==='number';
  G={run:s.run,time:s.time,deaths:s.deaths,chips:s.chips,gems:s.gems,stomps:s.stomps||0,keys:0,n:recorded?s.n:0,seed:recorded?s.seed:Math.random()*4294967296>>>0,
    rec:recorded?{segs:[...s.rec.segs.map(x=>({at:x.at,ev:x.ev})),{at:s.n,ev:'',lt:s.n,lm:0}]}:null};
  if(mode==='monsoon'){if(!s.paid)G.deaths++;G.unranked=!s.run;}startRun(s);if(G.unranked)warnUnranked();}
function pauseGame(){if(state!=='play')return;if(mode==='monsoon')save();document.querySelector('#pause [data-act=retry]').style.display=mode==='monsoon'?'none':'';state='pause';clearKeys();$('pauseTag').textContent=W.L.name+' · '+(mode==='chaya'?'Chaya':G.unranked?'Monsoon, unranked':'Monsoon');$('pauseStats').innerHTML=statCells([['Time',fmtL(G.time)],['Deaths',G.deaths],['Chips',G.chips],['Keys',G.keys+'/6']]);show('pause');$('pause').scrollTop=0;}
function resume(){state='play';show(null);}
function toTitle(){state='title';W=loadWorld();placePlayer(W.start);W.cam.x=0;W.cam.y=W.zones[0].ry1*TS-VH;refreshTitle();show('title');}
function refreshTitle(){if(STANDALONE)standaloneSignin();else titleSignin();$('unposted').hidden=!store.get('gik_pending',null);const s=store.get('gik_prog',null),c=$('cont');const canContinue=s&&s.z!=null&&!s.done&&(!STANDALONE||s.mode==='monsoon');if(canContinue){c.style.display='';c.textContent=`▸ Continue: ${LEVELS[s.z].name} (${s.mode==='chaya'?'Chaya':'Monsoon · costs a death'})`;}else c.style.display='none';}
$('cont').onclick=()=>{audioInit();continueGame();};
for(const b of document.querySelectorAll('.mbtn'))b.onclick=()=>{audioInit();const m=STANDALONE?'monsoon':b.dataset.mode;if(STANDALONE&&!signedIn()){startGate();return;}if(isTouch&&!ctrlChosen())openCtrl(()=>newGame(m),()=>show('title'));else newGame(m);};
$('pauseBtn').onclick=()=>pauseGame();
for(const b of document.querySelectorAll('#pause [data-act]'))b.onclick=()=>{const a=b.dataset.act;
  if(a==='resume')resume();else if(a==='retry'){resume();retry();}else if(a==='restart'){resume();if(mode==='chaya'){W.cpActive=null;W.resp=W.zones[W.zmax].start;}retry();}else if(a==='sound')setSound(!AU.on);else if(a==='ctrl')openCtrl(()=>show('pause'));else if(a==='full'){const el=document.documentElement;if(!document.fullscreenElement)(el.requestFullscreen||el.webkitRequestFullscreen||function(){}).call(el);else document.exitFullscreen();}else if(a==='quit'){countQuit();toTitle();}};
setSound(AU.on);setCtrl(CTRL,false);

/* ---------------- SCORE + LEADERBOARD ---------------- */
function points(finished){return scoreRun({chips:G.chips,gems:G.gems,stomps:G.stomps,deaths:G.deaths,time:G.time,finished});}
async function api(path,body){const fail=(m,status)=>Object.assign(new Error(m||'The leaderboard is unreachable.'),{status});
  let r;try{r=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined);}catch(e){throw fail('',0);}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw fail(j.error,r.status);return j;}

// Counts for the organisers (the game opened, a casual run, a run finished). Replays never count; failures are ignored.
function count(event,extra){if(RPMODE)return;fetch('/api/stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,...extra}),keepalive:true}).catch(()=>{});}
// A run left before the finish: counted once, with the furthest stop and the score so far. Only for the organisers'
// totals; nothing is ranked and the saved run can still be continued.
function countQuit(){if(RP||!W||!G||G.quit||(state!=='play'&&state!=='pause'))return;G.quit=true;
  count('quit',{mode,zone:W.zmax|0,score:mode==='monsoon'?Math.max(0,points(false)):0});}

// Set by the server: the Google client id and when the board closes. null while the leaderboard is offline.
let CFG=null;
const prizeLine=()=>!CFG?'':CFG.open?'Surprise gifts at DevFest':'Game closed · winners announced on stage';
async function loadConfig(){try{CFG=await api('/api/config');}catch(e){CFG=null;}const p=$('prize');p.textContent=prizeLine();p.classList.toggle('closed',!!CFG&&!CFG.open);return CFG;}

// A ranked run is registered with the server as it starts; without that it can't be posted.
// Retried only before play begins: the server rejects a run registered after its clock started.
// The server also hands out the seed for the run's randomness, so the story waits for it (10 seconds at most).
function registerRun(g){let tries=4;g.reg='wait';
  const done=ok=>{if(g.reg!=='wait')return;g.reg=ok?'ok':'fail';if(ok)g.rec={segs:[{at:0,ev:'',lt:0,lm:0}]};else{g.unranked=true;count('unranked');}const f=g.onReg;g.onReg=null;f?.();};
  const go=()=>api('/api/runs',{}).then(j=>{if(g.reg!=='wait')return;g.run=j.run;g.seed=j.seed>>>0;done(true);},
    e=>{if(g.reg!=='wait')return;if(--tries>0&&e.status!==403)setTimeout(go,1000);else{g.why=e.status===403?e.message:'';done(false);}});
  go();setTimeout(()=>done(false),10000);}
function warnUnranked(){say(G.why?G.why+' This run is just for fun.':"The leaderboard is unreachable, so this run won't be ranked. To rank, start a new run later.",9,2);}

/* Google sign-in. The token stays in memory and is checked by the server. */
let gis=null,onCredential=null,cred=null;
function loadGis(){return gis||=new Promise((ok,no)=>{const el=document.createElement('script');el.src='https://accounts.google.com/gsi/client';
  el.onload=()=>{google.accounts.id.initialize({client_id:CFG.clientId,callback:r=>{count('signin');onCredential?.(r.credential);}});ok();};
  el.onerror=()=>{gis=null;el.remove();no(new Error("Google sign-in couldn't load. Check your connection."));};document.head.appendChild(el);});}
async function signInButton(box,done){await loadGis();onCredential=t=>{cred=t;done();};box.hidden=false;box.textContent='';
  google.accounts.id.renderButton(box,{theme:'outline',size:'large',text:'continue_with',shape:'rectangular',width:250});}
const claimsOf=t=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
const signedIn=()=>!!cred&&claimsOf(cred).exp*1000>Date.now()+5000;
/* The public game page (/glitch and glitch.devfestkochi.in): Google sign-in is required before the title screen, so
   every run can be posted to the leaderboard. Only Monsoon is offered; the score is the point. */
function gateMessage(text){const el=$('gateMsg');if(el)el.textContent=text;}
function startGate(){if(RPMODE)return;state='gate';show('gate');
  const box=$('gateBtn');box.textContent='';box.hidden=true;gateMessage('Checking the leaderboard…');
  loadConfig().then(cfg=>{
    if(state!=='gate')return;
    if(!cfg){gateMessage('The leaderboard is offline right now. Google sign-in is required to play, so please try again shortly.');return;}
    if(!cfg.open){gateMessage('The leaderboard has closed. Results are final.');return;}
    gateMessage('Sign in with Google to play Monsoon mode. Your score posts under your Google first name.');
    box.hidden=false;
    loadGis().then(()=>{
      if(state!=='gate')return;
      onCredential=t=>{cred=t;enterStandalone();};
      box.textContent='';
      google.accounts.id.renderButton(box,{theme:'outline',size:'large',text:'continue_with',shape:'rectangular',width:280});
    },e=>gateMessage(e.message));
  });}
function enterStandalone(){if(!signedIn()){startGate();return;}state='title';refreshTitle();show('title');}
/* On the public page the line under the title is a status line, with a way to switch accounts. */
function standaloneSignin(){const box=$('signin');if(!signedIn()){box.hidden=true;return;}box.hidden=false;box.title='Signed in with Google';
  const c=claimsOf(cred);box.innerHTML='<span></span><button type="button">Switch account</button>';
  box.firstChild.textContent=`Signed in as ${boardName(c.given_name)||boardName(c.name)||'you'} · Monsoon scores post themselves`;
  box.lastChild.onclick=()=>{cred=null;try{google.accounts.id.disableAutoSelect();}catch(e){}startGate();};}
/* An optional, small sign-in on the title screen, so ranked scores post by themselves at the finish. Kept in this
   tab's memory only, like the finish screen's: a reload or a new visit starts signed out. */
function titleSignin(){const box=$('signin');if(RPMODE||!CFG?.open||!CFG.clientId){box.hidden=true;return;}box.hidden=false;
  if(signedIn()){const c=claimsOf(cred);box.innerHTML='<span></span><button type="button">Sign out</button>';
    box.firstChild.textContent=`Signed in as ${boardName(c.given_name)||boardName(c.name)||'you'} · scores post themselves`;
    box.lastChild.onclick=()=>{cred=null;try{google.accounts.id.disableAutoSelect();}catch(e){}titleSignin();};return;}
  box.innerHTML='<div></div>';
  loadGis().then(()=>{if(state!=='title'||signedIn()||!box.firstChild)return;onCredential=t=>{cred=t;titleSignin();};
    google.accounts.id.renderButton(box.firstChild,{theme:'filled_black',size:'small',text:'signin',shape:'pill'});},()=>{box.hidden=true;});}
/* On a visit's first title screen, a popup offers the same sign-in once. Closing it, or Esc, just continues; the
   small line under the title stays for later. */
let popped=false;
function signPopup(){if(popped||STANDALONE||RPMODE||state!=='title'||!CFG?.open||!CFG.clientId||signedIn())return;popped=true;
  const pop=$('signpop'),box=$('signpopBtn');$('signpopFine').innerHTML=PRIVACY;
  loadGis().then(()=>{if(state!=='title'||signedIn())return;pop.hidden=false;box.textContent='';
    onCredential=t=>{cred=t;closeSignPopup();};
    google.accounts.id.renderButton(box,{theme:'outline',size:'large',text:'continue_with',shape:'rectangular',width:250});
    $('signpopNo').focus();},()=>{});}
function closeSignPopup(){const pop=$('signpop');if(pop.hidden)return false;pop.hidden=true;titleSignin();return true;}
for(const id of ['signpopNo','signpopX'])$(id).onclick=closeSignPopup;

/* A finished run is kept on this device until it's posted, so bad Wi-Fi or a closed tab doesn't lose it. */
function keepPending(score){const p={run:G.run,time:G.time,deaths:G.deaths,chips:G.chips,gems:G.gems,stomps:G.stomps,score,rec:G.final||null};
  const old=store.get('gik_pending',null);if(p.run&&(!old||p.score>=old.score))store.set('gik_pending',p);return p;}
const dropPending=p=>{if(store.get('gik_pending',null)?.run===p.run)store.del('gik_pending');};

// The board and this device's place as last seen, kept on the device: shown at once whenever the board opens, even on a
// new visit, while a newer copy is fetched.
let boardCache=store.get('gik_board',null),mineCache=store.get('gik_mine',null);
function keep(board,mine){if(board!==undefined){boardCache=board;store.set('gik_board',board);}if(mine!==undefined){mineCache=mine;store.set('gik_mine',mine);}}
// The server's rule for board names (api/leaderboard): letters, marks, digits and a little punctuation, 24 at most.
const boardName=s=>Array.from(String(s||'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\u200C\u200D ._'-]/gu,'').replace(/\s+/g,' ').trim()).slice(0,24).join('').trim();
/* A finished run is posted by signing in with Google, nothing more: it goes on the board under the account's first
   name. The name form only appears if the server can't accept that name. Once signed in on this page, later runs post
   by themselves; the sign-in only lives in this tab's memory, so a reload or a new visit asks again. */
async function claim(p){const box=$('claim'),heading=t=>{$('claimHead').textContent=t;};
  if(!p.run){heading('Leaderboard');box.innerHTML='<div class="fine"></div>';box.firstChild.textContent="This run isn't registered with the leaderboard, so it can't be ranked.";return;}
  box.innerHTML=`<div id="gbtn" hidden></div><form id="rankForm" hidden><input name="name" maxlength="24" minlength="2" required placeholder="Name on the board" aria-label="Name shown publicly on the leaderboard" autocomplete="nickname"><button>Post score</button></form><div id="rankMsg" role="status">Checking the leaderboard…</div><div class="fine" id="privacy">${PRIVACY}</div>`;
  const f=$('rankForm'),gbtn=$('gbtn'),msg=$('rankMsg'),input=f.elements.name,btn=f.querySelector('button');
  const screen=box.closest('.nb-cols'),claimBox=$('claimBox'),poster=$('poster'),rankBox=$('nbRank'),label=$('posterLabel');
  input.onblur=()=>setTimeout(resize,100);
  let posting=false;
  const ask=()=>signInButton(gbtn,signedUp).catch(e=>msg.textContent=e.message);
  const post=async name=>{if(posting)return;posting=true;btn.disabled=true;gbtn.hidden=true;msg.textContent='Posting…';
    try{const r=await api('/api/leaderboard',{credential:cred,run:p.run,name,time:p.time,deaths:p.deaths,chips:p.chips,gems:p.gems,stomps:p.stomps,rec:p.rec||null});
      dropPending(p);store.set('gik_key',r.key);// The shared cache may not have this score yet: keep the answer for as long as it can lag behind.
      keep({top:r.top,players:r.players,until:Date.now()+90000},{you:r.you,until:Date.now()+30000});input.blur();
      if(!screen.isConnected)return;
      // The rank is the account's best run's, which may not be this one: say so, and put that run on the poster.
      const older=r.you.best>r.score;
      rankBox.hidden=false;rankBox.firstChild.textContent='#'+r.you.rank;rankBox.lastChild.textContent=older?`with your best, ${scoreText(r.you.best)}`:'on the leaderboard';
      claimBox.remove();poster.hidden=false;label.textContent=`Posted as ${r.you.name}! Tap your poster to preview`;
      setChallenge(posterOf(r.you));}
    catch(err){btn.disabled=false;msg.textContent=err.message;
      if(err.status===422){f.hidden=false;input.value=name;}
      else if(err.status===401){cred=null;ask();}
      else if(err.status===400||err.status===403||err.status===409){dropPending(p);f.remove();$('privacy').remove();heading('Leaderboard');}
      else{msg.textContent+=' Your score is kept: sign in again to retry.';ask();}}
    finally{posting=false;}};
  function signedUp(){const c=claimsOf(cred),name=boardName(c.given_name)||boardName(c.name);
    if(name.length<2){gbtn.hidden=true;f.hidden=false;msg.textContent='Choose a name for the board.';}else post(name);}
  f.onsubmit=e=>{e.preventDefault();post(input.value);};
  const noSignIn=()=>{heading('Leaderboard');$('privacy').remove();};
  if(!await loadConfig()){noSignIn();msg.textContent='The leaderboard is offline. Your score is kept on this device: post it later from the title screen.';return;}
  if(!CFG.open){noSignIn();msg.textContent='The leaderboard has closed.';dropPending(p);return;}
  msg.textContent='';
  // Already signed in on this page: post straight away instead of waiting for another tap.
  if(signedIn())signedUp();else ask();}

// A finished run that never got posted, reopened from the title screen.
function showUnposted(){const p=store.get('gik_pending',null);if(!p)return;state='end';
  $('endBody').innerHTML=`<div class="nb-cols"><div class="nb-main"><p class="nb-kicker">Finished · not posted yet</p>${scoreTop(scoreText(p.score),'points')}
  ${statRow([['Time',fmtL(+p.time)],['Deaths',+p.deaths],['Chips',+p.chips],['Gems',+p.gems]])}
  ${SHARE_BTN}
  <div class="nb-links"><button id="againBtn">${ico('back')}Title screen</button><button data-board>${ico('board')}Leaderboard</button></div></div>
  <div class="nb-side">${CLAIM_BOX+posterBox(true)}</div></div>`;
  show('end');$('end').scrollTop=0;$('againBtn').onclick=()=>toTitle();wireShare();setChallenge({rank:0,score:+p.score,time:+p.time,gems:+p.gems});claim(p);}

/* The top 20, and below them the device's own place if it has posted: asked for with the code it got then. */
async function getBoard(){if(boardCache&&boardCache.until>Date.now())return boardCache;
  const{top,players}=await api('/api/leaderboard');keep({top,players,until:Date.now()+30000});return boardCache;}
async function getMine(key){if(mineCache&&mineCache.until>Date.now())return mineCache.you;
  try{const{you}=await api('/api/standing',{key});keep(undefined,{you,until:Date.now()+30000});return you;}
  catch(e){if(e.status!==404)return mineCache?.you||null;store.del('gik_key');keep(undefined,null);return null;}}
function drawBoard({top,players},keepScroll){const list=$('boardList'),box=$('boardScroll'),at=keepScroll?box.scrollTop:0;list.textContent='';
  $('boardMsg').textContent=top.length?prizeLine():'No scores yet. Finish a Monsoon run to be first.';
  $('boardTag').textContent='MONSOON MODE'+(players?` · ${players} PLAYER${players===1?'':'S'}`:'');
  if(top.length)for(const[i,r]of[null,...top].entries()){const tr=list.insertRow();if(r&&i<4)tr.className='p'+i;
    for(const v of r?[['1ST','2ND','3RD'][i-1]||i,r.name,r.score,fmtL(r.time),r.deaths]:['#','NAME','POINTS','TIME','DEATHS']){const c=document.createElement(r?'td':'th');c.textContent=v;tr.appendChild(c);}}
  box.scrollTop=at;fadeBoard();}
function drawMine(you,top){const same=r=>r&&r.name===you.name&&r.score===you.best,at=same(top[you.rank-1])?you.rank-1:top.findIndex(same);if(at>=0)$('boardList').rows[at+1]?.classList.add('me');
  $('meRank').textContent='#'+you.rank;$('meName').textContent='You · '+you.name;$('mePoints').textContent=scoreText(you.best);
  $('meGap').textContent=you.toPass&&(!CFG||CFG.open)?`${scoreText(you.toPass)} point${you.toPass===1?'':'s'} to pass #${you.rank-1}`:'';
  $('boardMe').hidden=false;fadeBoard();}
let boardAsk=0;
async function showBoard(){const ask=++boardAsk,seen=boardCache,key=store.get('gik_key',null),msg=$('boardMsg');
  $('boardMe').hidden=$('boardShare').hidden=true;show('board');
  if(seen){drawBoard(seen);if(key&&mineCache)drawMine(mineCache.you,seen.top);}
  else{$('boardList').textContent='';$('boardTag').textContent='MONSOON MODE';msg.textContent='Loading…';fadeBoard();}
  const mine=key?getMine(key):null;
  try{const[board]=await Promise.all([getBoard(),loadConfig()]);if(ask!==boardAsk)return;
    drawBoard(board,!!seen);const you=await mine;if(ask!==boardAsk)return;
    if(you){drawMine(you,board.top);boardShare(you);}else $('boardMe').hidden=true;}
  // With an older board on screen, a failed refresh leaves it there.
  catch(err){if(ask===boardAsk&&!seen)msg.textContent=err.message;}}
// The list fades at the bottom while there is more to scroll to.
function fadeBoard(){const b=$('boardScroll');b.classList.toggle('more',b.scrollHeight-b.scrollTop-b.clientHeight>2);}
$('boardScroll').onscroll=fadeBoard;

$('boardBack').onclick=()=>show(state==='end'?'end':'title');
$('shareBack').onclick=()=>show(shareFrom);$('boardShare').onclick=()=>openPreview(boardChallenge,'board');$('sendBtn').onclick=sendPoster;$('saveBtn').onclick=()=>savePoster($('saveBtn'));
for(const b of document.querySelectorAll('#share button[data-size]'))b.onclick=()=>{shareSize=b.dataset.size;drawPreview();};
// The 404 page embeds the game; its close button is ours.
const embedded=window.parent!==window;if(embedded)document.body.classList.add('embed');
document.addEventListener('click',e=>{const b=e.target.closest('[data-exit],[data-board],[data-unposted]');if(!b)return;
  if(b.hasAttribute('data-board'))showBoard();else if(b.hasAttribute('data-unposted'))showUnposted();else if(embedded)exitGame();});
function exitGame(){countQuit();if(mode==='monsoon')save();if(embedded)parent.postMessage({type:'gik:close'},location.origin);else if(STANDALONE)location.href=SITE;}
// Escape backs out of menus.
function escapeMenu(){if($('ctrlP').classList.contains('show'))closeCtrl(ctrlBack);else if($('board').classList.contains('show'))$('boardBack').click();else if($('share').classList.contains('show'))$('shareBack').click();else if(state==='story')toTitle();
  else if(embedded&&(state==='title'||state==='end'))exitGame();else return false;return true;}
// The board is fetched ahead too (it is cached at the edge), so even a first look rarely waits.
if(!RPMODE){
  if(STANDALONE){document.body.classList.add('standalone');startGate();}
  else loadConfig().then(()=>{if(state==='title'){titleSignin();signPopup();}});
  getBoard().catch(()=>{});count('visit');}
addEventListener('pagehide',()=>{countQuit();if(mode==='monsoon')save();});

/* ---------------- LOOP ---------------- */
function resize(){if(document.activeElement?.tagName==='INPUT')return;const iw=innerWidth,ih=innerHeight;
  // A window wider than 16:9 shows more to the sides (up to 560) instead of black bars. VW is only for looking:
  // nothing in the simulation reads it or the camera, so recordings replay the same at any width.
  if(isTouch&&iw>ih){VH=236;VW=clamp(Math.round(VH*iw/ih),400,560);}else{VH=270;VW=clamp(Math.round(VH*iw/ih),480,560);}
  if(cv.width!==VW||cv.height!==VH){cv.width=VW;cv.height=VH;ctx.imageSmoothingEnabled=false;for(const k in skyCache)delete skyCache[k];}
  const sc=Math.min(iw/VW,ih/VH);const w=Math.floor(VW*sc),h=Math.floor(VH*sc);const wr=$('wrap');wr.style.width=w+'px';wr.style.height=h+'px';
  UU=h/270;document.documentElement.style.setProperty('--u',UU.toFixed(3)+'px');document.documentElement.style.setProperty('--uu',UU.toFixed(3)+'px');
  if(typeof placeStick==='function'&&ST.id===null)placeStick();}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));document.addEventListener('fullscreenchange',()=>setTimeout(resize,100));resize();
const STEP=1/120;let acc=0,last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(RP){if(RP.watch&&!RP.done&&!RP.paused){acc+=dt*RP.speed;while(acc>=STEP&&!RP.done){RP.tick();acc-=STEP;}}else acc=0;}
  else if(state==='play'){acc+=dt;while(acc>=STEP&&state==='play'){step(STEP);acc-=STEP;}}
  else if(W&&(state==='title'||state==='story')){W.t+=dt;updPlats(dt);updEnemies(dt);
    if(state==='title'){const z=W.zones[0],mw=z.w*TS-VW;W.cam.x=(.5-.5*Math.cos(W.t*.06))*mw;W.cam.y=z.ry1*TS-VH;}}
  render();requestAnimationFrame(frame);}
W=loadWorld();placePlayer({x:-999,y:-999});W.cam.y=W.zones[0].ry1*TS-VH;if(!STANDALONE)refreshTitle();
/* ---------------- REPLAY (organisers) ----------------
   /organisers loads /game/?replay in a frame and calls GIK.check (as fast as possible, nothing drawn) or GIK.watch.
   A replay feeds the recorded input into the same step() as live play, from the seed the server issued for the run.
   Continues are rebuilt from the replay's own state, exactly as save() would have stored it, so an edited save or
   edited totals don't match. Replaying never touches this device's saves or the network. */
const TOKEN=/([0-9a-z]{1,7})([A-P])([A-P])/y;
function openReplay(rec,seed,watch){const bad=()=>{throw new Error('The recording is damaged.');};
  if(!rec||rec.v!==1||!Array.isArray(rec.segs)||!rec.segs.length||!Number.isInteger(rec.end)||rec.end<0)throw new Error('Not a recording.');
  if(rec.g!==undefined&&rec.g!==GAME)throw new Error(`Recorded on another version of the game (${rec.g}).`);
  if(!Number.isInteger(seed))throw new Error('No seed was stored for this run.');
  const segs=rec.segs.map((sg,i)=>{const next=i+1<rec.segs.length?rec.segs[i+1].at:rec.end;
    if(!sg||!Number.isInteger(sg.at)||typeof sg.ev!=='string'||(i===0?sg.at!==0:sg.at<rec.segs[i-1].at)||next<sg.at)bad();
    const toks=[];let t=sg.at;TOKEN.lastIndex=0;
    while(TOKEN.lastIndex<sg.ev.length){const m=TOKEN.exec(sg.ev);if(!m)bad();t+=parseInt(m[1],36);if(t>=next||(toks.length&&t===toks[toks.length-1].t))bad();toks.push({t,m:(m[2].charCodeAt(0)-65)<<4|(m[3].charCodeAt(0)-65)});}
    return{at:sg.at,toks};});
  let si=-1,sg=null,ti=0,held=0;
  const r={watch:!!watch,speed:1,paused:false,done:false,finished:false,error:null,end:rec.end,
    input(n){const k=sg.toks[ti];let e=0;if(k&&k.t===n){ti++;held=k.m&15;e=k.m&240;}return held|e;},
    enter(i){si=i;sg=segs[i];ti=0;held=0;mode='monsoon';
      if(i===0){G={time:0,deaths:0,chips:0,gems:0,stomps:0,keys:0,n:0,seed,run:'replay',rec:null};startRun({z:0,keys:0});return;}
      // the same as continueGame() reading what save() stored
      const s=JSON.parse(JSON.stringify(snap()));
      G={run:'replay',time:s.time,deaths:s.deaths,chips:s.chips,gems:s.gems,stomps:s.stomps||0,keys:0,n:s.n,seed,rec:null};if(!s.paid)G.deaths++;startRun(s);},
    tick(){if(r.done)return;
      try{while(si+1<segs.length&&segs[si+1].at===G.n)r.enter(si+1);
        if(G.n>=rec.end){r.done=true;return;}
        step(STEP);}
      catch(e){r.error='The replay stopped: '+e.message;r.done=true;}},
    finish(){r.done=true;r.finished=true;},
    get step(){return G.n;},
    result(){return{error:r.error,finished:r.finished,steps:G.n,end:rec.end,time:G.time,deaths:G.deaths,chips:G.chips,gems:G.gems,stomps:G.stomps};}};
  RP=r;acc=0;r.enter(0);return r;}
/** Replays a recording without drawing it, a slice at a time so the page stays responsive. */
function checkReplay(rec,seed){return new Promise(done=>{let r;try{r=openReplay(rec,seed,false);}catch(e){done({error:e.message});return;}
  const go=()=>{const t=performance.now();while(!r.done&&performance.now()-t<30)for(let i=0;i<500&&!r.done;i++)r.tick();
    if(r.done){state='end';done(r.result());}else setTimeout(go,0);};go();});}
if(RPMODE){document.body.classList.add('replay');show('none');}
window.GIK={get state(){return state},get P(){return P},get W(){return W},get G(){return G},keys,press,release,step,render,startRun,camUpdate,placePlayer,zoneAt,loadWorld,set mode(m){mode=m},
  newGame,continueGame,advance,toTitle,pauseGame,resume,retry,save,snap,dsin,grand,reseed,
  check:checkReplay,watch:(rec,seed,speed)=>{const r=openReplay(rec,seed,true);r.speed=speed||1;return r;}};
// deep link for organisers/testing: ?lv=3&mode=monsoon starts at that stop with earlier keys
(()=>{const q=new URLSearchParams(location.search),lv=parseInt(q.get('lv'));if(!RPMODE&&!STANDALONE&&lv>=1&&lv<=6){mode=q.get('mode')==='monsoon'?'monsoon':'chaya';G={time:0,deaths:0,chips:0,gems:0,stomps:0,keys:0};G.unranked=true;G.why='This is a test link.';startRun({z:lv-1,keys:lv-1});}})();
// Only the font itself: next/font adds a fallback face (a local Arial) that fails to load where there's no Arial.
(document.fonts&&document.fonts.load?document.fonts.load('8px '+MONO.split(',')[0]).catch(()=>{}):Promise.resolve()).finally(()=>{for(const k in BG)delete BG[k];requestAnimationFrame(frame);});
// The page embedding us (the 404 page's dialog, /organisers) waits for this before using GIK.
if(window.parent!==window)parent.postMessage({type:'gik:ready'},location.origin);
}
