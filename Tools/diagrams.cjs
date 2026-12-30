// All illustrations are drawn here from quantities in the exercise.
// The app uses lossless, bundled PNGs. No web fonts or remote images.
'use strict';
const sharp=require('sharp');
const ink='#234936',teal='#116448',amber='#f5aa32',peach='#f9ae83',blue='#60b7dd',light='#ecf6e6';
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const line=(x,y,u,v,c=ink,w=2)=>`<path d="M${x} ${y} L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const box=(x,y,w,h,c='#fff',r=5,d=ink,b=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${d}" stroke-width="${b}"/>`;
const dot=(x,y,r,c=ink,d='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${d}" stroke-width="${w}"/>`;
const txt=(x,y,z,s=18,c=ink)=>`<text x="${x}" y="${y+s*.35}" text-anchor="middle" font-size="${s}" font-weight="bold" font-family="Arial, sans-serif" fill="${c}">${z}</text>`;
const poly=(p,c)=>`<polygon points="${p}" fill="${c}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
const pic=(alt,w,h,body)=>({alt,w,h,body});
const shapes=['圆','三角形','正方形','长方形','平行四边形'];
function shape(k,x,y,c=amber) {
  const body=[dot(0,0,14,c,ink,2),poly('-16,13 0,-15 16,13',c),box(-13,-13,26,26,c,0),box(-18,-10,36,20,c,0),poly('-20,11 -9,-11 20,-11 9,11',c)][k];
  return `<g transform="translate(${x},${y})">${body}</g>`;
}
function groups(rows,count){
  const w=rows*53+4;
  return pic(`有 ${rows} 个框，每个框内有 ${count} 颗豆子。`,w,92,many(rows,i=>{
    const x=4+i*53;
    return box(x,3,45,86,'#f5fbe8',11,teal)+many(count,j=>dot(x+14+(j%2)*17,14+Math.floor(j/2)*16,6,amber,ink,1.5));
  }));
}
function tokens(list,indices=false) {
  const cols=Math.min(5,list.length),rows=Math.ceil(list.length/cols),bh=indices?64:43;
  return pic(list.map(([k,c],i)=>(indices?`${i+1} 号`:'')+(c?'蓝色':'橙色')+shapes[k]).join('、'),cols*50,rows*bh+4,list.map(([k,c],i)=>{
    const x=(i%cols)*50+25,y=23+bh*Math.floor(i/cols);
    return shape(k,x,y,c?blue:amber)+(indices?txt(x,y+29,i+1,17):'');
  }).join(''));
}
function grid(list){
  return pic('九宫格，'+[0,1,2].map(i=>`第 ${i+1} 行 ${list.slice(i*3,i*3+3).join('、')}`).join('。'),142,142,list.map((d,i)=>{
    const x=i%3*46+3,y=Math.floor(i/3)*46+3;
    return box(x,y,42,42,d==='?'?'#ffe4a9':light,7,teal)+txt(x+21,y+21,d,24);
  }).join(''));
}
function shapeGrid(list){
  const alt='九宫格，'+[0,1,2].map(i=>`第 ${i+1} 行 ${list.slice(i*3,i*3+3).map(n=>shapes[n]||'问号').join('、')}`).join('。');
  return pic(alt,156,156,list.map((k,i)=>{
    const x=i%3*52+26,y=Math.floor(i/3)*52+26;
    return box(x-24,y-24,48,48,'#f4f7eb',7,teal,1.5)+(k===-1?txt(x,y,'?',26):shape(k,x,y,amber));
  }).join(''));
}
function clock(h,m){
  const pos=(n,r)=>[88+Math.sin(n*Math.PI/30)*r,88-Math.cos(n*Math.PI/30)*r];
  let body=dot(88,88,84,'#fffcef',teal,5)+many(60,j=>line(...pos(j,79),...pos(j,j%5?77:73),ink,j%5?1:2.4));
  body+=many(12,i=>txt(...pos(i*5,62),i||12,16))+line(88,88,...pos((h%12)*5+m/12,38),ink,7)+line(88,88,...pos(m,54),'#b44723',4)+dot(88,88,5,teal);
  const short=m?`短针在 ${h} 与 ${h%12+1} 之间`:`短针指向 ${h}`;
  return pic(short+'，'+(m%5?`长针从 12 顺时针走过 ${m} 小格。`:`长针指向 ${m/5||12}。`),176,176,body);
}
function ruler(a,b){
  return pic(`一把厘米尺，铅笔的左端对着 ${a}，右端对着 ${b}。`,282,94,
    box(3,38,276,52,'#ffedbd',6)+many(11,i=>txt(16+i*25,74,i,16)+line(16+i*25,39,16+i*25,55))+
    many(10,i=>many(9,j=>line(16+i*25+2.5*(j+1),39,16+i*25+2.5*(j+1),j===4?50:45,teal,.95)))+
    `<path d="M${16+a*25} 27 V9 H${b*25} L${16+b*25} 18 L${b*25} 27Z" fill="${blue}" stroke="${ink}" stroke-width="2"/>`+
    [a,b].map(i=>line(16+25*i,26,16+25*i,39,'#b44723',2)).join(''));
}
function abacus(num){
  const digits=String(num).split('').map(Number);
  const w=digits.length*47+14;
  const desc=digits.map(v=>`${v>=5?1:0} 颗上珠、${v%5} 颗下珠`).join('；');
  return pic('从左到右，靠梁的珠子依次是 '+desc+'。最右是个位。',w,170,
    box(4,4,w-8,162,'#fff7e6',5,'#715331',7)+digits.map((v,i)=>{
      const x=i*47+30;
      const bead=(y,on)=>box(x-17,y-6,34,12,on?amber:'#f0dfc0',6,on?ink:'#8f7b5e',1.5);
      return line(x,9,x,161,'#795c31',3)+bead(v>=5?46:30,v>=5)+bead(15,false)+many(5,j=>bead(j<v%5?71+15*j:153-15*(4-j),j<v%5));
    }).join('')+box(6,54,w-12,9,'#754d31',1,'#513923',2));
}
function division(a,b,unknown){
  const q=Math.floor(a/b),p=q*b,r=a-p;
  const v=[q,p,r].map((n,i)=>unknown===i?'?':n);
  return pic(`除法竖式，${a} 除以 ${b}，商 ${v[0]}，乘积 ${v[1]}，余数 ${v[2]}。`,122,144,
    txt(87,16,v[0],24)+txt(21,51,b,24)+txt(79,51,a,24)+txt(p>=10?79:87,85,v[1],24)+txt(87,124,v[2],24)+
    `<path d="M110 32 H39 Q42 49 33 65 M50 103 H110" stroke="${ink}" stroke-width="3" fill="none"/>`);
}
function tangram(){
  const pieces=['0,0 100,0 50,50','0,0 50,50 0,100','100,100 50,100 100,50','0,100 25,75 75,75 50,100','25,75 50,50 75,75','50,50 75,25 100,50 75,75','75,25 100,0 100,50'];
  return pic('七巧板拼成方形，有大三角形两块、中三角形一块、小三角形两块，另有正方形和平行四边形各一块。',146,146,
    '<g transform="translate(3 3) scale(1.4)">'+pieces.map((p,i)=>poly(p,[amber,blue,'#9bcf7a',peach,'#fff0bf','#ccbbf8','#59cbad'][i])).join('')+'</g>');
}
function chart(counts){
  return pic(counts.map((v,k)=>shapes[k]+v+'个').join('，'),252,134,counts.map((n,i)=>shape(i,21,23+i*44,blue)+many(n,j=>box(48+j*25,12+i*44,21,21,amber,4))).join(''));
}
function fold(k){
  const w=k<2?100:150,x=10,h=100;
  const paths=['M10 10 L110 110','M60 10 V110','M85 10 V110','M10 60 H160'];
  return pic((k<2?'正方形':'长方形')+'纸，'+['虚线连起两个对角','虚线竖直通过中点','虚线竖直通过中点','虚线水平通过中点'][k]+'。',w+20,h+20,
    box(x,10,w,h,light,0)+`<path d="${paths[k]}" fill="none" stroke="#9c3a16" stroke-width="3" stroke-dasharray="6 4"/>`);
}
async function encode({alt,w,h,body}){
  const svg=`<svg width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const png=await sharp(Buffer.from(svg)).png({palette:true,colours:64,effort:8}).toBuffer();
  return {alt,width:w,height:h,png:png.toString('base64')};
}
module.exports={shapeGrid,groups,tokens,grid,clock,ruler,abacus,division,tangram,fold,chart,shapes,encode};
