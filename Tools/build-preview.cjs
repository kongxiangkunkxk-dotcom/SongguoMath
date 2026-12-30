// Produces one offline HTML document. No libraries, CDN or server are needed to play.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const names=['forest','friend','nut','apple','mushroom','honey','boat','shop','tent'];
const data=JSON.parse(read('AcornMath/Core/Bank.json'));
const higher=Object.fromEntries([3,4,5,6].map(grade=>{
  const book=JSON.parse(read('AcornMath/Core/Bank'+grade+'.json'));
  if(book.grade!==grade)throw Error('Mismatched grade '+grade);
  return [grade,book];
}));
const embedded=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const assets=Object.fromEntries(names.map(n=>[n,'data:image/png;base64,'+
  fs.readFileSync(path.join(root,'AcornMath','Assets.xcassets',n+'.imageset',n+'.png')).toString('base64')]));
const final=read('Preview/template.html')
  .replace('@@nut@@',assets.nut)
  .replace('/*STYLE*/',()=>read('Preview/style.css')+'\n'+read('Preview/sync.css'))
  .replace('/*ASSETS*/',()=>embedded(assets))
  .replace('/*BANK*/',()=>embedded(data))
  .replace('/*HIGHER*/',()=>embedded(higher))
  .replace('/*CORE*/',()=>read('Preview/practice.js'))
  .replace('/*APP*/',()=>read('Preview/app.js'));
if(final.match(/\/\*(STYLE|CORE|ASSETS|BANK|HIGHER|APP)\*\//))throw Error('Incomplete build');
const output=path.join(root,'松果数学.html');
fs.writeFileSync(output,final);console.log('Ready:',output,fs.statSync(output).size,'bytes');
