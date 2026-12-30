// Original vector artwork. Run with Node.js and sharp only to regenerate bundled PNGs.
'use strict';
const fs=require('node:fs'), path=require('node:path'),sharp=require('sharp');
const root=path.resolve(__dirname,'..');
const assets=path.join(root,'AcornMath','Assets.xcassets');
const jobs=[];
const info={version:1,author:'xcode'};
function writeJSON(name,value){fs.writeFileSync(name,JSON.stringify(value,null,2)+'\n');}
writeJSON(path.join(assets,'Contents.json'),{info});
const g=(tr,s,attrs='')=>`<g transform="${tr}" ${attrs}>${s}</g>`;
const at=(x,y,scale,s,rot=0)=>g(`translate(${x} ${y}) rotate(${rot}) scale(${scale})`,s);
const p=(d,c,stroke='none',w=1,attrs='')=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}" ${attrs}/>`;
const line=(d,c,w,attrs='')=>p(d,'none',c,w,attrs);
const e=(x,y,rx,ry,c,stroke='none',w=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
const dot=(x,y,r,c)=>e(x,y,r,r,c);
const r=(x,y,w,h,r,c,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const grad=(name,a,b,c='')=>`<linearGradient id="${name}" x2="0" y2="1"><stop stop-color="${a}"/>${c?`<stop offset=".54" stop-color="${c}"/>`:''}<stop offset="1" stop-color="${b}"/></linearGradient>`;
const green='#1f7448', amber='#a94d21', dark='#492818', cream='#fff7cf';
const defs=[
  grad('fur','#ffb442','#e96520','#f98a25'),grad('tan','#fffcee','#ffe4a0'),
  grad('hat','#af6227','#743914'),grad('nut','#ffd766','#eb801d','#ffac28'),
  grad('leaf','#a4e449','#2caa52'),grad('scarf','#50ce92','#068361'),
  grad('tail','#ffb832','#e16819','#ff8a1b'),grad('ear','#ff9d47','#ed6b1c'),
  grad('sky','#9ae3ff','#fffcdd','#d6f8ff'),grad('hill','#a7e669','#75c95b'),
  grad('hill2','#90db55','#42b465'),grad('pine','#70cd71','#2c9768'),
  grad('pine2','#40b678','#138273'),grad('bud','#fff590','#ffb434'),
  grad('red','#ff7d55','#dd3d26'),grad('honey','#ffe968','#ff991d'),
  grad('blue','#84e5ff','#3095c6'),grad('cloth','#ffde69','#fb8121')
].join('');
const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs>${s}</svg>`;
function asset(name,w,h,s,pixels) {
  const src=svg(w,h,s);
  const appIcon=name==='AppIcon';
  const dir=path.join(assets, name+(appIcon?'.appiconset':'.imageset'));
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(root,'Art',name+'.svg'),src+'\n');
  writeJSON(path.join(dir,'Contents.json'),{images:[appIcon?
    {filename:name+'.png',idiom:'universal',platform:'ios',size:'1024x1024'}:
    {filename:name+'.png',idiom:'universal',scale:'1x'}],info});
  jobs.push(sharp(Buffer.from(src),{density:Math.ceil(72*pixels/w)}).resize(pixels)[appIcon?'removeAlpha':'ensureAlpha']()
    .png({compressionLevel:9}).toFile(path.join(dir,name+'.png')));
}
function star(x,y,sz,c='#ffcc35',stroke='#fffdeb'){
  return at(x,y,sz/20,p('M0-19 Q4-5 16-2 Q20 0 16 2 Q4 5 1 18 Q0 22-2 17 Q-6 4-17 2 Q-21 0-17-2 Q-5-6-2-17 Q0-21 0-19Z',c,stroke,3));
}
function leaf(scale=1) {
  return g('scale('+scale+')',p('M0 0 C-4-23 20-36 39-34 Q44-2 0 0Z','url(#leaf)','#23804a',2.5)+line('M-3 4 Q10-13 23-20','#258545',2.6));
}
function acorn(face=false){
  return line('M-3-27 Q-8-46 10-50','#6b371c',9)+at(3,-39,.83,leaf(),16)+
    p('M-30-7 Q-34 29-6 38 L0 44 6 38 Q34 28 30-7Z','url(#nut)','#723916',4)+
    p('M-29-7 Q0 10 29-6 L28 4 Q0 16-29 3Z','#ce6214')+
    p('M-35-7 C-38-42 36-45 35-7 Q34 0 22 1 Q0 4-22 1 Q-35 0-35-7Z','url(#hat)','#703613',4)+
    line('M-24-18 Q-17-26-6-25','#e3a454',5)+
    line('M-19 9 Q-20 16-15 20','#fff3a8',4)+
    (face?dot(-9,14,3.3,dark)+dot(9,14,3.3,dark)+line('M-4 20Q0 25 4 20',dark,2.5):'');
}
asset('nut',116,116,at(56,63,.94,acorn(true),12),232);
const tail=p('M181 298 C271 290 241 230 258 157 C273 87 333 52 394 74 C457 95 460 180 415 218 C434 203 437 198 441 198 Q444 243 404 280 Q414 277 425 268 Q413 324 350 340 C300 355 233 332 203 318Z','url(#tail)','#af4d1a',5)+
p('M288 219 C292 131 360 93 402 128 C428 151 418 187 394 196 C358 207 355 165 372 165 Q383 167 384 179 C398 162 385 149 369 150 C328 153 335 238 296 267 C276 282 258 286 240 287 Q277 267 288 219Z','url(#tan)')+
line('M307 112 Q339 75 387 89','#ffce62',9)+line('M400 94 L408 99','#ffdc81',7)+
p('M267 307 Q357 323 399 275 Q366 332 273 322Z','#d75718');
const body=p('M119 197 C106 260 88 321 128 336 Q177 356 236 334 Q292 316 247 207Z','url(#fur)',amber,5)+
e(170,285,51,54,'url(#tan)')+
e(240,296,37,45,'url(#fur)',amber,4)+
p('M152 322 C121 304 89 322 92 340 Q93 354 155 348 Q168 345 152 322Z','url(#ear)',amber,5)+
p('M260 325 Q241 303 208 322 Q191 332 196 346 Q201 354 248 351 Q273 350 260 325Z','url(#ear)',amber,5)+
line('M211 337 Q206 342 207 346 M222 338 Q218 343 218 346 M110 333Q106 338 108 344 M121 333Q117 338 119 344',amber,3);
const ears=p('M74 132 Q48 104 53 48 L65 56 63 35 Q114 33 133 85Z','url(#ear)',amber,5)+
p('M82 108 Q68 89 70 57 Q96 60 113 87Z','#ffbe85')+
p('M201 84 Q215 39 262 27 L260 46 275 34 Q298 83 257 132Z','url(#ear)',amber,5)+
p('M224 85 Q239 62 259 54 Q267 84 249 104Z','#ffbf82');
const eye=at(0,0,1,e(0,0,12,17,dark)+e(-3,-6,4.8,5,'white')+dot(5,6,2.4,'#ffdaa0'));
const head=ears+
p('M65 121 Q86 75 142 70 Q137 57 125 52 Q149 46 161 60 Q160 45 154 38 Q178 39 185 64 Q247 68 271 119 Q286 151 284 171 Q300 184 295 202 L284 199 Q283 218 260 226 Q226 249 164 247 Q76 245 49 206 L40 210 Q35 194 46 184 Q34 178 34 167 L44 170 Q43 145 65 121Z','url(#fur)',amber,5)+
p('M46 184 Q56 158 70 150 Q71 114 99 113 C135 112 119 161 157 163 C191 165 185 113 218 111 Q250 113 252 154 Q271 159 283 184 Q283 224 221 236 Q125 263 64 214 Q48 203 46 184Z','url(#tan)')+
line('M80 118 Q101 82 138 82','#ffd579',6)+
line('M94 129Q100 120 111 122 M194 120Q202 115 211 124','#874320',4)+
at(103,157,1,eye)+at(203,154,1,eye)+
e(78,183,17,9,'#ffa38b')+e(233,180,17,9,'#ffa38b')+
line('M70 180L68 185 M80 180L78 185 M229 177L227 182 M238 177L236 182','#ef7863',2.8)+
p('M136 184 Q153 192 171 183 Q171 209 155 210 Q137 208 136 184Z','#572414',dark,3)+
p('M143 201 Q153 190 166 201 Q155 214 143 201Z','#ff8580')+
line('M153 176 Q148 193 130 183 M153 176 Q160 193 177 181',dark,3.6)+
p('M143 170 Q143 164 154 164 Q164 164 164 170 Q153 185 143 170Z',dark)+
e(151,167,4,1.8,'#c28360');
const scarf=p('M231 238 Q280 221 301 236 L289 244 303 256 Q257 267 241 248Z','url(#scarf)',green,4)+
p('M113 227 Q176 245 244 221 L245 245 Q206 257 171 279 Q147 253 113 251Z','url(#scarf)',green,4)+
line('M140 246 Q173 251 214 239','#94edaf',4)+e(244,237,15,13,'#13a57b',green,4);
const paws=p('M123 245 Q113 232 96 232 Q72 223 68 205 Q68 193 55 198 Q45 199 49 211 Q35 197 29 208 Q24 216 34 224 Q20 217 18 226 Q15 237 30 242 Q30 256 57 263 Q93 294 117 278Z','url(#fur)',amber,4)+
e(49,232,11,9,'#ffd377')+
at(188,290,.95,acorn(),13)+
p('M249 251 Q270 268 246 290 Q221 312 206 296 Q193 282 214 271 L232 256','url(#fur)',amber,4)+
line('M214 281Q206 285 207 291 M221 287Q214 291 215 296',amber,2.7);
const mascot=tail+body+scarf+g('rotate(-4 164 169)',head)+paws;
asset('friend',466,382,e(229,344,172,18,'#25885135')+mascot,932);
asset('AppIcon',1024,1024,r(0,0,1024,1024,0,'url(#sky)')+dot(180,205,128,'#fff099')+p('M0 720Q370 500 1024 621V1024H0Z','url(#hill)')+at(-3,-30,3.24,mascot)+star(115,340,50)+star(927,222,44)+star(864,105,26),1024);
const cloud=p('M-94 0 C-97-17-78-24-60-23 C-55-51-34-59-11-50 C13-99 77-72 72-32 C103-35 118-14 107 0Z','#ffffff');
function fir(tint=0){
  const shades=[['#85d88c','#60bf7d','#5abc77'],['#66cb73','url(#pine)','#309b67'],['#53c786','url(#pine2)','#157768'],['#b2e677','#7ed267','#5cb568']][tint];
  return r(-6,-88,12,95,5,'#955431')+
    p('M0-163 Q-25-115-53-81 Q-42-70-30-75 L-68-28 Q-24-4 0-19 Q25 0 67-28 Q43-52 31-76 Q47-72 55-80 Q18-127 0-163Z',shades[2])+
    p('M0-181 Q-27-132-52-108 Q-47-98-32-102 Q-39-85-58-68 Q-34-51-17-61 Q-9-51 0-55 Q19-51 21-61 Q34-49 59-68 Q42-84 33-101 Q45-97 52-107 Q30-127 0-181Z',shades[1])+
    p('M0-188 Q-18-151-37-132 Q-18-125-11-132 Q0-119 11-132 Q23-126 38-131 Q18-153 0-188Z',shades[0])+
    line('M-7-152 L-17-140 M-25-88 L-34-80 M-33-44 L-39-38','#ffffff66',4);
}
function flower(col='#fffef3'){
  return rep(5,j=>g('rotate('+j*72+')',e(0,-8,5,8,col)))+dot(0,0,6,'#ffb100');
}
function bush(x,y,s,light=false) {
  return at(x,y,s,p('M-90 0 Q-102-43-66-51 Q-62-89-18-76 Q7-116 44-76 Q77-88 78-45 Q107-24 85 0Z',light?'#93db4b':'#39ae69')+
    p('M-81 1 Q-79-42-47-38 Q-28-79 4-56 Q33-91 48-40 Q77-41 78 1Z',light?'#63c451':'#238e64')+
    line('M-60-21 L-67-27 M-26-43 L-22-49 M29-57L28-50 M54-22L61-27','#ffffff63',5));
}
function sprig(x,y,k,co='#58b94d'){
  return at(x,y,k,p('M0 0 Q-5-13-17-19 Q-4-20 1-9 Q0-22 8-27 Q13-22 8-7 Q19-17 23-12 L11 0Z',co));
}
const hills=p('M0 240 Q208 187 433 221 L650 119 Q690 95 735 131 L781 166 L887 81 Q919 54 957 91 L1131 220 L1322 75 Q1344 57 1368 82 L1400 102 V390H0Z','#98daed')+
  p('M575 225 Q631 190 679 182 T811 191 Q874 135 935 148 T1107 194 Q1272 104 1400 148 V390H0V257Z','#79d5cf')+
  p('M0 259 Q195 211 434 254 T938 216 Q1200 143 1400 190 V390H0Z','#b8e996');
const distant=rep(26,i=>at(452+i*40,267+Math.sin(i)*13,.22+(i%5)*.042,fir(i%3===0?3:0)));
const sky=r(0,0,1400,390,0,'url(#sky)')+
  dot(1264,97,76,'#fff4a665')+dot(1264,97,57,'#fff298')+
  at(35,115,.77,cloud)+at(472,58,.63,cloud)+at(774,96,.56,cloud)+at(1194,137,.68,cloud)+at(1375,123,.63,cloud)+
  line('M36 129H80 M397 69H443 M484 69H507 M762 105H793 M1157 148H1194','#fffdf1',5);
const lawn=p('M0 282 Q257 201 571 267 T991 256 Q1209 197 1400 237 V390H0Z','url(#hill)')+
  p('M686 251 Q812 235 866 251 Q896 261 828 269 Q695 283 682 295 Q663 313 913 330 L713 390 H343 Q370 324 590 297 Q609 279 764 266 Q877 254 686 251Z','#ffe5a0')+
  p('M0 289 Q260 246 496 327 Q550 347 609 390 H0Z','#91d853')+
  p('M565 390 Q877 258 1166 307 Q1317 336 1400 284 V390Z','url(#hill2)');
const pineRows=at(1214,271,.99,fir(1))+at(1292,287,1.35,fir(2))+at(1356,305,1.2,fir(1))+at(1422,287,1.75,fir(2))+
  at(595,244,.64,fir(1))+at(546,262,.5,fir(3))+at(641,259,.44,fir(2))+at(7,296,.61,fir(3));
const bird=p('M-21-10 Q-30-34-2-34 Q18-34 22-10 L43-12 L35-3 L46-2 Q18 26-14 10 Q-28 2-21-10Z','#388be0','#2263a1',2.3)+
  p('M-20-7Q-6-14 10 2 L15 11 Q-13 22-20-7Z','#fffdeb')+
  p('M8-11 Q14-30 28-31 Q48-29 18-4Z','#75dafa','#2263a1',2)+
  dot(-11,-20,3,'#223851')+p('M-21-17 L-34-11 L-21-9Z','#ff9f28','#ab6426',2);
const birds=line('M850 101 C791 133 775 42 801 47 C830 54 768 120 708 80','#ffffff',4,'stroke-dasharray="8 11"')+at(701,84,1.02,bird,-12);
const front=bush(1393,389,1.34)+bush(1292,409,1.16,true)+bush(-20,398,.87)+bush(64,413,.64,true)+
  at(134,368,.84,flower())+at(164,380,.5,flower('#fff399'))+at(608,374,.7,flower())+at(841,350,.77,flower())+at(811,364,.5,flower())+
  at(1284,353,.88,flower())+at(1327,329,.74,flower('#fff38d'))+at(1374,365,.72,flower())+
  sprig(203,353,.58)+sprig(382,339,.46)+sprig(700,364,.53)+sprig(785,351,.48)+sprig(1241,349,.76)+sprig(1352,289,.72)+
  rep(23,i=>e(100+((i*237)%1250),371+(i*13%19),4+i%7,1.8,'#fff9d97d'));
const wood=at(747,311,.83,r(-6,-75,13,84,4,'#97623b')+p('M-50-74 H36L58-57 36-40H-50Z','#ffbf56','#975c28',4)+
  line('M-39-62 H-29 M-7-49 H21','#e9892d',3)+dot(-38,-54,3,'#935328')+
  at(11,-57,.27,acorn(),10),4);
asset('forest',1400,390,sky+hills+distant+lawn+pineRows+wood+birds+front+star(917,57,14)+star(880,126,22)+star(1167,57,17)+star(1229,183,13),2800);
function badge(name,base,light,content){
  const art=dot(90,90,83,base)+dot(90,90,74,light)+e(89,150,56,9,'#6b562c2d')+content;
  asset(name,180,180,art,360);
}
const apple=p('M0-17 C22-30 39-11 28 12 C18 36 5 28 0 26 C-32 42-50-28-12-21Z','url(#red)','#b7381b',3)+
  line('M0-14Q-2-27-7-31','#6b411c',5)+at(0,-18,.65,leaf(),8)+line('M-20-2 Q-20-11-12-12','#ffdfab',5);
badge('apple','#e3f4bc','#d2ef99',p('M39 104 Q33 31 91 31 Q146 33 142 106','none','#965126',13)+
  line('M39 104 Q33 31 91 31 Q146 33 142 106','#ffbf5f',7)+at(86,67,1.1,apple,-4)+at(126,85,.87,apple,19)+at(54,87,.94,apple,-23)+
  p('M31 94H149L133 139Q130 150 116 150H63Q48 150 46 140Z','url(#cloth)','#a45323',4)+
  line('M61 106L72 142 M90 106V142 M120 106L109 142','#d66e1b',4)+
  r(27,89,126,18,8,'#ffc452','#99461b',4)+line('M38 96H71','#fff0a4',4)+
  at(30,126,.68,leaf(),-82)+at(148,150,.84,flower())+star(140,43,13));
function shroom(cap){
  return p('M-24-11 Q-46 51-27 56 Q-6 65 23 58 Q41 56 25-11Z','url(#tan)','#995329',4)+
    e(0,-9,55,17,'#ee9e51','#995329',4)+
    p('M-60-9 Q-64-29-37-57 Q-15-80 11-74 Q47-68 58-30 Q69 2 51 0 Q4-12-39 1 Q-57 6-60-9Z',cap,'#a34422',4)+
    e(-7,-54,13,11,'#fffbd7')+e(32,-32,10,13,'#fffbd7')+e(-37,-25,11,10,'#fffbd7')+
    dot(-10,24,4,dark)+dot(10,24,4,dark)+line('M-5 30Q0 36 5 30',dark,2.5);
}
badge('mushroom','#ffe6cc','#ffdabd',sprig(30,130,1)+at(106,94,.96,shroom('url(#red)'),10)+at(50,119,.6,shroom('url(#honey)'),-14)+
  sprig(138,151,.87)+at(86,149,.72,flower())+star(39,58,12)+star(149,40,10));
const bee=e(-8,-12,10,16,'#f2ffff','#4995a1',2)+e(9,-11,9,14,'#f2ffff','#4995a1',2)+
  p('M-17 0 L-29 7 -16 10Z',dark)+e(0,5,22,15,'#ffd42d','#764321',3)+line('M-7-7L-8 17 M3-7L2 18','#794222',6)+dot(14,3,2.6,dark);
badge('honey','#fff5c4','#ffea9b',at(38,54,.96,bee,16)+
  at(117,74,.98,r(-4,-29,8,83,4,'#f6bb53','#99521d',3)+r(-14,-44,28,34,8,'#f9912b','#99521d',3)+rep(3,i=>r(-18,-42+i*10,36,7,4,'#ffd063','#a54c20',2)),29)+
  p('M47 78 Q19 110 48 142 Q55 151 88 151 Q136 153 143 129 Q153 101 130 78Z','url(#honey)','#9e491b',4)+
  p('M42 74 Q45 60 56 60 H124 Q142 60 135 81 Q119 76 118 94 Q117 110 105 105 Q96 102 97 91 Q97 73 79 82 Q50 91 42 74Z','#fff38b','#b65b18',3.5)+
  line('M61 66 H103','#fffbd3',4)+line('M51 94 Q42 109 50 120','#fffad5',5)+at(82,121,1.26,flower())+star(91,30,12));
const bear=dot(-27,-22,13,'#ab602c')+dot(27,-22,13,'#ab602c')+e(0,0,35,31,'#e59746','#914721',3)+
  e(0,10,18,14,'#fff0c9')+dot(-13,-2,3.2,dark)+dot(13,-2,3.2,dark)+e(0,5,5,4,dark)+line('M-5 12Q0 17 5 12',dark,2);
badge('boat','#d9f5ff','#bfedf9',at(49,51,.26,cloud)+at(133,61,.25,cloud)+dot(126,41,17,'#ffdc58')+
  at(88,81,1.13,bear)+p('M20 98 Q80 109 158 91 L138 131 Q132 139 115 139H60Q41 139 33 124Z','url(#cloth)','#995026',4)+
  line('M26 106 Q87 119 152 100','#fff3a2',5)+
  at(82,110,.98,r(-4,-48,8,73,3,'#ffcd74','#975025',3)+r(-10,16,20,39,7,'#f18938','#975025',3),46)+
  p('M27 129 Q43 137 55 129 Q76 148 93 132 Q114 150 125 130 Q142 135 151 125 Q136 165 89 164 Q45 161 27 129Z','url(#blue)')+
  line('M70 147Q78 153 90 147 M112 144L119 142','white',3)+star(33,74,10));
badge('shop','#ffead5','#ffddbf',r(36,61,110,85,8,'#fffbd5','#99552c',4)+r(48,83,39,43,5,'#8de5ef','#99552c',3)+
  line('M67 85V123M49 104H84','#fff8dd',4)+r(99,89,33,57,4,'#e6883d','#99552c',3)+dot(106,114,3,'#ffdf76')+
  rep(5,i=>at(30+i*24,67,1,p('M0 0V5C0 23 24 23 24 5V0Z',i%2===0?'#ff6852':'#fffcdc','#a5422d',3)))+
  p('M29 66 L45 34H135L152 66Z','url(#red)','#aa4129',4)+p('M55 64L64 36H80L78 64Z M102 64L100 36H117L126 64Z','#fffbd7')+
  at(90,33,.42,acorn(),12)+dot(140,130,26,'#b9641c')+dot(140,130,23,'#ffdd54')+e(140,130,18,18,'#ffc02f','#f39a0b',2)+
  line('M132 120L140 129L148 120M140 129V141M132 130H148M132 135H148','#9f530c',3)+sprig(35,148,.72)+star(153,38,11));
badge('tent','#e3e5ff','#acaeef',p('M19 111Q84 81 161 116Q146 165 90 165Q40 165 19 111','#64c789')+
  p('M104 25Q89 57 132 52Q126 65 106 63Q70 50 104 25Z','#fff495')+
  at(133,128,.38,fir(2))+at(151,127,.25,fir(2))+at(48,130,.48,fir(1))+
  p('M72 63L119 76L147 132L109 141Z','#f47a27','#9f492b',3)+
  p('M21 138L72 63L117 141Z','url(#honey)','#984620',4)+p('M47 137L71 87L92 139Z','#783e32','#984620',3)+
  line('M63 56L76 72 M81 51L66 72','#8b4322',5)+at(133,138,.62,flower('#fff6ad'))+
  star(42,36,14)+star(74,27,8)+star(151,68,10)+star(29,88,8));
Promise.all(jobs).then(()=>console.log('Generated '+jobs.length+' original assets.'));
