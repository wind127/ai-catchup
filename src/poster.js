import { ACCESS, TAGS, ROLES } from './engine.js';

// Everything, including the flight illustration, comes from the local document.
export async function poster(p, picks) {
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1440;
  const ctx=canvas.getContext('2d');
  const ink='#102849', blue='#1654d9', muted='#405976', sky='#e6f3ff';
  function rect(x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function text(str,x,y,size,weight=500,color=ink,width=940){
    ctx.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    ctx.fillStyle=color;
    ctx.fillText(str,x,y,width);
  }
  function paragraph(str,y){
    ctx.font='400 32px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    const width=s=>ctx.measureText(s).width;
    if(width(str)<=940){text(str,72,y,32,400,muted);return;}
    const chars=Array.from(str);
    let split=0,best=Infinity;
    for(let i=1;i<chars.length;i++){
      if(/[，。！？、；：）”]/.test(chars[i])) continue;
      const a=width(chars.slice(0,i).join('')), b=width(chars.slice(i).join(''));
      const penalty=Math.abs(a-b)+(Math.max(0,a-940,b-940)*4)+(/[，。！？]/.test(chars[i-1])?0:250);
      if(penalty<best){split=i;best=penalty;}
    }
    text(chars.slice(0,split).join(''),72,y,32,400,muted);
    text(chars.slice(split).join(''),72,y+49,32,400,muted);
  }
  rect(0,0,1080,1440,'white');
  rect(0,0,1080,376,sky);
  const svg=document.querySelector('.flight').cloneNode(true);
  svg.setAttribute('width','700');
  svg.setAttribute('height','355');
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  ctx.drawImage(image,554,90,564,286);
  text('AI CatchUp',70,84,40,800,blue);
  text(ROLES[p.role][0]+'简报',66,183,64,800,ink,530);
  text('先看这 '+picks.length+' 件事',66,267,67,800,blue,505);
  text(p.start.replaceAll('-','.')+' — '+p.end.replaceAll('-','.'),71,332,28,500,muted);
  const step=880/picks.length;
  picks.forEach((e,i)=>{
    const top=440+i*step+(step-293)*.40;
    if(i>0)rect(70,top-60,940,2,'#dce5f0');
    text('0'+(i+1)+'   '+TAGS[e.tags[0]]+'   /   '+e.product,72,top,31,600,blue,650);
    ctx.textAlign='right';
    text(ACCESS[e.access],1005,top,28,500,muted,246);
    ctx.textAlign='left';
    text(e.title,70,top+74,46,700,ink,940);
    paragraph(e.after,top+136);
  });
  rect(0,1264,1080,176,sky);
  text('查看原文和使用条件，跟着做一次十分钟练习',70,1332,32,600,ink);
  text('wind127.github.io/ai-catchup/',70,1391,34,700,blue);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
}
