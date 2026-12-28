'use strict'
// A yarn has a rounded cross section, twisted strands and a soft edge.
// Pixel locations are measured in crossings, independent of screen scale.
function fabric(canvas,d,back=false,detail=1100,mini=false){
  const w=d.width,h=d.height
  const step=Math.min(160,detail/Math.max(w,h))
  const pad=mini?0:Math.min(36,step*1.15)
  const width=Math.round(w*step),height=Math.round(h*step)
  canvas.width=Math.ceil(width+2*pad)
  canvas.height=Math.ceil(height+2*pad)
  const ctx=canvas.getContext('2d')
  let seed=4703
  function random(){seed=Math.imul(seed,16807)>>>0;return seed/4294967296}
  const rgb=t=>[1,3,5].map(i=>parseInt(t.color.slice(i,i+2),16))
  const warps=Array.from({length:w},(_,x)=>rgb(d.warp[back?w-1-x:x]))
  const wefts=d.rows.map(r=>rgb(r.thread))
  const up=d.grid.map((row,y)=>row.map((_,x)=>Loom.crossing(d,x,y,back).warp))
  const image=ctx.createImageData(width,height),data=image.data
  const tau=2*Math.PI
  let p=0
  for(let py=0;py<height;py++){
    const y=(py+.5)*h/height,j=Math.floor(y),v=y-j-.5
    for(let px=0;px<width;px++){
      const x=(px+.5)*w/width,i=Math.floor(x),u=x-i-.5
      const vertical=up[j][i]
      const lane=vertical?i:j
      const along=vertical?y:x
      const cross=vertical?u:v
      const side=vertical?v:u
      const across=cross+.017*Math.sin(lane*8.4+along*3.9)+.012*(random()-.5)
      const next=side<0?-1:1
      const near=vertical?up[j+next]?.[i]:up[j][i+next]
      const dips=near===undefined||near!==vertical
      const edge=dips?Math.max(0,Math.abs(side)*2-.14):0
      const r=across*(2.01+.13*edge)
      const t=Math.abs(r)
      const covered=t<=1
      const c=covered?(vertical?warps[i]:wefts[j]):(vertical?wefts[j]:warps[i])
      const phase=tau*(along*1.66+r*1.1+lane*.79)
      const twist=.068*Math.sin(phase)+.035*Math.sin(phase*2.05)
      const fibre=.055*Math.sin(phase*5.7+lane*2)+.035*Math.cos(phase*9.6)
      const round=Math.sqrt(Math.max(0,1-r*r))
      const light=covered?(.48+.64*round-.15*r+twist+fibre)*(1-.48*edge*edge):.31
      const grain=(random()-.5)*25
      const shine=covered?Math.max(0,1-Math.abs(r+.32)*2)*18+Math.max(0,twist)*82:0
      for(let channel=0;channel<3;channel++)
        data[p++]=c[channel]*light+grain+shine
      data[p++]=255
    }
  }
  const left=Math.round(pad)
  ctx.putImageData(image,left,left)
  ctx.lineCap='round'
  function fringe(x,y,dx,dy,color){
    const length=pad*(.32+.56*random())
    const threads=Math.ceil(Math.min(step,32))
    for(let f=0;f<threads;f++){
      const z=(f/threads-.5)*step*.91,l=length*(.55+random()*.62),bend=step*(random()-.5)*.19
      const a=x+z*dy,b=y+z*dx
      ctx.strokeStyle='rgba('+color.join(',')+','+(.45+.55*random())+')'
      ctx.lineWidth=Math.max(.8,step/threads*1.42)
      ctx.beginPath()
      ctx.moveTo(a-dx*2,b-dy*2)
      ctx.quadraticCurveTo(a+dx*l*.7,b+dy*l*.7,a+dx*l+bend*dy,b+dy*l+bend*dx)
      ctx.stroke()
    }
  }
  if(!mini){
    warps.forEach((c,i)=>{
      const x=left+(i+.5)*width/w
      fringe(x,left,0,-1,c)
      fringe(x,left+height,0,1,c)
    })
    wefts.forEach((c,i)=>{
      const y=left+(i+.5)*height/h
      fringe(left,y,-1,0,c)
      fringe(left+width,y,1,0,c)
    })
    for(let i=0;i<width*height/85;i++){
      const x=left+random()*width,y=left+random()*height
      ctx.strokeStyle=i%3?'#ffffde45':'#190f162e'
      ctx.lineWidth=.35+random()*.58
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.quadraticCurveTo(x+random()*6-3,y+2,x+random()*8-4,y+random()*8-4)
      ctx.stroke()
    }
  }
  return {left,width,height}
}
