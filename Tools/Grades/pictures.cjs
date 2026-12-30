// Geometry, graph, and number models. Numbers only in the artwork so rendering
// does not depend on an installed Chinese font. Descriptions are part of each item.
'use strict';
const {clock}=require('../diagrams.cjs');
const ink='#204635',green='#097553',mint='#D7F4E6',gold='#FFBF4D',peach='#ffedc7',red='#A0441D',blue='#2E7BA8',sky='#B2E5FA',grid='#A7C6BC';
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const line=(a,b,c,d,col=ink,w=2,dash='')=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash||'none'}"/>`;
const p=(pts,fill=mint,col=ink)=>`<polygon points="${pts.map(v=>v.join(',')).join(' ')}" fill="${fill}" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"/>`;
const circle=(x,y,r,c=gold,d=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${d}" stroke-width="1.5"/>`;
const text=(x,y,s,size=15,col=ink)=>`<text x="${x}" y="${y+size*.345}" font-family="Arial,sans-serif" font-size="${size}" font-weight="bold" fill="${col}" text-anchor="middle">${s}</text>`;
const box=(x,y,w,h,c=mint,b=ink)=>p([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c,b);
const fig=(alt,w,h,body)=>({alt,w,h,body});
function angle(n,a=0){
 const start=a*Math.PI/180,end=(n+a)*Math.PI/180;
 const ray=t=>line(119,100,119+83*Math.cos(t),100-83*Math.sin(t),green,3);
 const arc=`<path d="M${119+24*Math.cos(start)} ${100-24*Math.sin(start)} A24 24 0 0 0 ${119+24*Math.cos(end)} ${100-24*Math.sin(end)}" stroke="${red}" fill="none" stroke-width="2.5"/>`;
 return fig(`一个角，开口为 ${n} 度。`,237,129,ray(start)+ray(end)+arc+circle(119,100,3,ink));
}
function rect(a,b,s='cm',square=false){
 const scale=Math.min(176/a,106/b),w=a*scale,h=b*scale,x=(208-w)/2,y=(118-h)/2;
 return fig(`${square?'正方形':'长方形'}，水平边长 ${a} ${s}，竖直边长 ${b} ${s}。`,258,147,box(x,y,w,h,mint,green)+text(104,y+h+15,a+' '+s)+text(x+w+28,59,b+' '+s,14));
}
function polygon(form,a,b,h){
 const top=form===1?a:form===2?0:b,base=a;
 const sc=Math.min(162/(base+(form===1?2:0)),98/h);
 const x=21,y=124,L=base*sc,H=h*sc,A=form===1?2*sc:Math.max(0,(base-top)*sc*.42);
 const vs=[[x,y],[x+L,y],[x+A+top*sc,y-H],[x+A,y-H]];
 const label=['梯形','平行四边形','三角形'][form];
 const shape=p(vs,form===2?peach:mint)+line(x+A,y-H,x+A,y,red,2,'4 3')+line(x+A,y-7,x+A+7,y-7,red,1.5)+line(x+A+7,y-7,x+A+7,y,red,1.5);
 return fig((form===0?'只有一组平行边的四边形':form===1?'两组对边分别平行的四边形':label)+'，底边 '+a+(form===0?'，上底 '+b:'')+'，垂直高度 '+h+'。',221,149,
  shape+text(x+L/2,y+14,a)+(form===0?text(x+A+top*sc/2,y-H-13,b):'')+text(x+A+13,y-H/2,h,16,red));
}
function solid(a,b,h){
 const s=Math.min(130/a,78/h,71/b),x=18,y=123,w=a*s,d=b*s*.65,H=h*s;
 const body=box(x,y-H,w,H)+p([[x,y-H],[x+d,y-H-d*.65],[x+d+w,y-H-d*.65],[x+w,y-H]],peach)
  +p([[x+w,y-H],[x+d+w,y-H-d*.65],[x+w+d,y-d*.65],[x+w,y]],sky)
  +text(x+w/2,y+14,a)+text(x+w+d/2+9,y-d*.29+10,b)+text(x+w+d+14,y-H/2-d*.65,h);
 return fig(`长方体，长 ${a}、宽 ${b}、高 ${h}。`,237,150,body);
}
// One row of cubes, viewed slightly from the top and right. No hidden cubes.
function cubes(heights){
 const s=31,dx=14,dy=10,y=153,x=19;let body='';
 heights.forEach((h,i)=>{
  const a=x+i*s;
  for(let j=1;j<=h;j++){
   const z=y-s*j;
   body+=box(a,z,s,s,mint)+p([[a+s,z],[a+s+dx,z-dy],[a+s+dx,z+s-dy],[a+s,z+s]],sky);
   if(j===h)body+=p([[a,z],[a+s,z],[a+s+dx,z-dy],[a+dx,z-dy]],peach);
  }
 });
 return fig('仅一排小正方体，从左向右各列高度依次是 '+heights.join('、')+' 块。',x*2+s*heights.length+dx,161,body);
}
function fraction(n,d){
 const w=220/d;
 return fig(`长条被平均分成 ${d} 份，从左起有 ${n} 份涂色。`,240,72,
  many(d,i=>box(10+w*i,8,w,55,i<n?gold:'#fff',ink)));
}
function chart(sets,lines=false){
 const n=sets[0].length,peak=Math.max(...sets.flat()),dy=106/peak,dx=222/n;
 let body=line(11,132,246,132)+line(11,132,11,10);
 sets.forEach((vs,k)=>{
  const color=k?green:blue;const x=i=>17+dx*(i+.5)+(k-(sets.length-1)/2)*19;
  vs.forEach((v,i)=>{
    const top=132-v*dy;
    if(lines){
      if(i>0)body+=line(x(i-1),132-vs[i-1]*dy,x(i),top,color,3);
      body+=circle(x(i),top,4.5,gold,color);
    }else body+=box(x(i)-8,top,16,v*dy,k?mint:sky,color);
    body+=text(x(i),top-12,v,13,color);
  });
 });
 body+=many(n,i=>text(17+dx*(i+.5),146,'ABCDE'[i],14));
 return fig((lines?'折线图':'条形图')+'，依次是 '+Array.from({length:n},(_,i)=>'ABCDE'[i]).join('、')+'。'+sets.map((v,i)=>(i?'绿色':'蓝色')+'数据为 '+v.join('、')+'。').join(''),258,159,body);
}
function plane(x,y,bx,by){
 const X=i=>28+21*i,Y=j=>147-21*j;
 let body=many(10,i=>line(X(i),Y(0),X(i),Y(6),grid,1)+text(X(i),162,i,13))+many(7,j=>line(X(0),Y(j),X(9),Y(j),grid,1)+(j?text(12,Y(j),j,13):''));
 body+=circle(X(x),Y(y),4.6,gold)+text(X(x)+9,Y(y)-8,'A',14,red);
 if(bx!=null)body+=circle(X(bx),Y(by),4.6,sky)+text(X(bx)+9,Y(by)-8,'B',14,blue);
 return fig(`方格左下角为起点，横向从 0 到 9，竖向从 0 到 6。A 在第 ${x} 列第 ${y} 行。`+(bx==null?'':`B 在第 ${bx} 列第 ${by} 行。`),244,176,body);
}
function pie(v){
 const theta=2*Math.PI*v/100-Math.PI/2;
 const section=`<path d="M80 78 L80 15 A63 63 0 ${v>50?1:0} 1 ${80+63*Math.cos(theta)} ${78+63*Math.sin(theta)} Z" stroke="${ink}" stroke-width="1.5" fill="${gold}"/>`;
 return fig(`扇形统计图，橙色部分为 ${v}%，其余为浅绿色。`,249,157,
  circle(80,78,63,mint)+section+box(161,29,18,18,gold)+text(209,38,v+'%',17)+box(161,84,18,18,mint)+text(209,93,'?',18));
}
function round(r,diam=false){
 return fig(`圆的${diam?'直径':'半径'}为 ${r}。`,168,150,circle(84,76,65,mint)+line(diam?19:84,76,149,76,red,2.5)+circle(84,76,2.9,ink)+text(116,60,r,18,red));
}
function barrel(r,h,cone=false){
 const top=23,bot=135;
 const ell=y=>`<ellipse cx="82" cy="${y}" rx="56" ry="17" fill="${sky}" stroke="${ink}" stroke-width="1.6"/>`;
 const body=cone?p([[26,bot],[82,top],[138,bot]],mint):box(26,top,112,bot-top,mint)+ell(top);
 return fig(`${cone?'圆锥':'圆柱'}底面半径 ${r}，高 ${h}。`,202,160,body+ell(bot)+line(82,top,82,bot,red,2,'5 4')+line(82,bot,138,bot,red,2.5)+text(110,124,r,14,red)+text(95,83,h,16,red));
}
function numberLine(a){
 const v=i=>18+20*i;
 return fig(`数轴从负五到五，每格为一，标出的点距零 ${Math.abs(a)} 格，在零的${a<0?'左':'右'}方。`,240,73,
  line(v(0),38,v(10)+8,38)+many(11,i=>line(v(i),31,v(i),41)+(i%5===0?text(v(i),57,i-5,14):''))+circle(v(5+a),38,6,gold)+text(v(5+a),14,'?',17,red));
}
function coins(items){
 const names=['圆','三角','方'];
 return fig('从左到右依次为 '+items.map(i=>names[i]).join('、')+'，后面按同一规律重复。',264,56,
  items.map((n,i)=>{const x=16+i*30;return [circle(x,28,11),p([[x,16],[x+11,39],[x-11,39]],sky),box(x-10,18,20,20,mint)][n]}).join('')+text(16+items.length*30,28,'...',22));
}
module.exports={angle,rect,polygon,solid,cubes,fraction,chart,plane,pie,round,barrel,numberLine,coins,clock};
