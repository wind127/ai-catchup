import { ACCESS, TAGS, ROLES } from './engine.js';

// Everything, including the flight illustration, comes from the local document.
export async function poster(p, picks) {
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1440;
  const ctx=canvas.getContext('2d');
  const ink='#0f1f38', blue='#1849a9', muted='#4a5e78', sky='#eaf0f7', paper='#f6f7f9', rule='#dfe6ef';
  const displayFont='"Source Han Serif SC","Noto Serif SC","Songti SC",Georgia,"PingFang SC","Microsoft YaHei UI",serif';
  const bodyFont='"PingFang SC","Microsoft YaHei UI","Noto Sans CJK SC",sans-serif';
  function rect(x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function text(str,x,y,size,weight=500,color=ink,width=940,family=bodyFont){
    ctx.font=weight+' '+size+'px '+family;
    ctx.fillStyle=color;
    ctx.fillText(str,x,y,width);
  }
  function paragraph(str,y){
    ctx.font='400 31px '+bodyFont;
    const width=s=>ctx.measureText(s).width;
    if(width(str)<=940){text(str,72,y,31,400,muted);return;}
    const chars=Array.from(str);
    let split=0,best=Infinity;
    for(let i=1;i<chars.length;i++){
      if(/[，。！？、；：）”]/.test(chars[i])) continue;
      const a=width(chars.slice(0,i).join('')), b=width(chars.slice(i).join(''));
      const penalty=Math.abs(a-b)+(Math.max(0,a-940,b-940)*4)+(/[，。！？]/.test(chars[i-1])?0:250);
      if(penalty<best){split=i;best=penalty;}
    }
    text(chars.slice(0,split).join(''),72,y,31,400,muted);
    text(chars.slice(split).join(''),72,y+48,31,400,muted);
  }
  rect(0,0,1080,1440,'#ffffff');
  rect(0,0,1080,382,sky);
  rect(0,0,1080,10,blue);
  rect(0,381,1080,2,rule);
  const svg=document.querySelector('.flight').cloneNode(true);
  svg.setAttribute('width','700');
  svg.setAttribute('height','355');
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  ctx.drawImage(image,554,94,564,286);
  text('AI CatchUp',72,88,36,700,blue);
  text(ROLES[p.role][0]+'简报',70,188,60,700,ink,530,displayFont);
  text('先看这 '+picks.length+' 件事',70,270,62,700,blue,505,displayFont);
  text(p.start.replaceAll('-','.')+' — '+p.end.replaceAll('-','.'),72,336,27,500,muted);
  const step=876/picks.length;
  picks.forEach((e,i)=>{
    const top=446+i*step+(step-290)*.40;
    if(i>0)rect(72,top-58,936,2,rule);
    text('0'+(i+1)+'   '+TAGS[e.tags[0]]+'   /   '+e.product,72,top,29,600,blue,650);
    ctx.textAlign='right';
    text(ACCESS[e.access],1008,top,26,500,muted,246);
    ctx.textAlign='left';
    text(e.title,72,top+72,44,700,ink,936,displayFont);
    paragraph(e.after,top+134);
  });
  rect(0,1264,1080,176,paper);
  rect(0,1264,1080,2,rule);
  text('查看原文和使用条件，跟着做一次十分钟练习',72,1332,31,600,ink);
  text('wind127.github.io/ai-catchup/',72,1391,32,700,blue);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
}
