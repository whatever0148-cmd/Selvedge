'use strict'
const el=id=>document.getElementById(id)
const source=el('source'),canvas=el('cloth')
let current=0,d=null,back=false,box,cursor=null,warning=0,timer
function position(){
  const before=source.value.slice(0,source.selectionStart)
  el('position').textContent='Ln '+before.split('\n').length+'  Col '+(before.length-before.lastIndexOf('\n'))
}
function sync(){
  el('numbers').scrollTop=source.scrollTop
  el('colour').scrollTop=source.scrollTop
  el('colour').scrollLeft=source.scrollLeft
}
function paintSource(){
  const code=source.value
  el('numbers').textContent=code.split('\n').map((_,i)=>i+1).join('\n')+'\n '
  const parts=code.split(/(\/\/[^\n]*|#[\da-fA-F]{6}|"[^"\n]*"|\b(?:thread|weave|warp|limit|pick|band|repeat|step|mirror)\b|-?\d+)/g)
  const frag=document.createDocumentFragment()
  parts.forEach((part,i)=>{
    if(!(i%2))frag.append(part)
    else{
      const token=document.createElement('span')
      token.textContent=part
      token.className=part.startsWith('//')?'comment':/^[#"]/.test(part)?'val':/^-?\d/.test(part)?'num':'kw'
      frag.append(token)
    }
  })
  frag.append('\n ')
  el('colour').replaceChildren(frag)
  sync()
  position()
}
function jump(t){
  source.focus()
  source.setSelectionRange(t.start,t.start+t.length)
  const lh=parseFloat(getComputedStyle(source).lineHeight)
  source.scrollTop=Math.max(0,(t.line-2)*lh-source.clientHeight/3)
  source.scrollLeft=Math.max(0,t.col*lh*.36-source.clientWidth/2)
  source.scrollIntoView({block:'nearest'})
  sync()
  position()
}
function button(label,action){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=action
  el('links').append(b)
}
function mark(x,y,w=1,h=1){
  const m=el('mark')
  m.hidden=false
  m.style.left=100*(box.left+x*box.width/d.width)/canvas.width+'%'
  m.style.top=100*(box.left+y*box.height/d.height)/canvas.height+'%'
  m.style.width=100*w*box.width/d.width/canvas.width+'%'
  m.style.height=100*h*box.height/d.height/canvas.height+'%'
}
function inspect(x,y){
  if(!d)return
  cursor={x,y}
  const c=Loom.crossing(d,x,y,back),t=d.origin(c.col,y)
  mark(x,y)
  el('detail').textContent='End '+(c.col+1)+', pick '+(y+1)+' · '+c.thread.name+' '+(c.warp?'warp':'weft')+' on top · Line '+t.line+', column '+t.col
  el('inspect').textContent='Go to source'
}
function draw(){
  el('front').setAttribute('aria-pressed',!back)
  el('back').setAttribute('aria-pressed',back)
  el('mark').hidden=true
  el('inspect').textContent='Inspect a crossing'
  cursor=null
  if(!d)return
  box=fabric(canvas,d,back)
  el('detail').textContent=back?'Back view flips the cloth left to right. Select a crossing to trace it.':'Select a crossing to see which thread sits on top.'
}
function report(title,message,warn=false){
  const b=document.createElement('strong')
  b.textContent=title
  el('report').className=warn?'warn':''
  el('report').replaceChildren(b,message)
  el('links').replaceChildren()
}
function warn(){
  const f=d.floats[warning],t=d.origin(f.x,f.y)
  back=f.back
  draw()
  const w=f.warp?1:f.length,h=f.warp?f.length:1
  const x=f.warp?f.lane:f.from,y=f.warp?f.from:f.lane
  mark(back?d.width-x-w:x,y,w,h)
  const where=(f.back?'Back':'Front')+' · '+(f.warp?'Warp end ':'Weft pick ')+(f.lane+1)
  report('Long float '+(warning+1)+' of '+d.floats.length,where+' spans '+f.length+' crossings. Limit '+d.limit+'.',true)
  el('detail').textContent=where+' · First excess crossing at end '+(f.x+1)+', pick '+(f.y+1)+'.'
  button('Digit '+t.line+':'+t.col,()=>jump(t))
  button('Row command '+t.command.line+':'+t.command.col,()=>jump(t.command))
  button('Locate float',()=>{warn();canvas.scrollIntoView({block:'nearest'})})
  if(d.floats.length>1)button('Next float',()=>{warning=(warning+1)%d.floats.length;warn();el('links').lastChild.focus()})
}
function compile(){
  clearTimeout(timer)
  let issue
  try{d=Loom.compile(source.value)}
  catch(e){if(!(e instanceof Loom.Diagnostic))throw e;issue=e;d=null}
  for(const id of ['front','back','inspect','export'])el(id).disabled=!d
  el('swatch').hidden=!d
  el('empty').hidden=!!d
  el('stats').replaceChildren()
  el('detail').textContent=''
  warning=0
  if(!d){
    report('Compile error',issue.message,true)
    button('Line '+issue.line+', column '+issue.col,()=>jump(issue))
    return
  }
  el('stats').textContent=d.width+' ends × '+d.height+' picks'
  for(const color of [...new Set([...d.warp,...d.rows.map(r=>r.thread)].map(t=>t.color))].slice(0,5)){
    const i=document.createElement('i')
    i.style.background=color
    i.title=color
    el('stats').append(i)
  }
  if(d.floats.length)warn()
  else{
    draw()
    report('Both faces within limit',(d.width*d.height).toLocaleString('en-US')+' crossings checked. Longest float '+d.longest+' of '+d.limit+' allowed.')
  }
}
function load(i){
  current=i
  back=false
  const sample=Samples[i]
  source.value=sample.source
  source.setSelectionRange(0,0)
  source.scrollTop=source.scrollLeft=0
  el('filename').textContent=sample.name.toLowerCase().replaceAll(' ','-')+'.sel'
  Array.from(el('gallery').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  paintSource()
  compile()
}
Samples.forEach((sample,i)=>{
  const b=document.createElement('button'),mini=document.createElement('canvas')
  mini.setAttribute('aria-hidden','true')
  fabric(mini,Loom.compile(sample.source),false,200,true)
  b.append(mini,sample.name)
  b.onclick=()=>load(i)
  el('gallery').append(b)
})
source.oninput=()=>{
  clearTimeout(timer)
  d=null
  for(const id of ['export','front','back','inspect'])el(id).disabled=true
  el('links').replaceChildren()
  paintSource()
  timer=setTimeout(compile,125)
}
source.onscroll=sync
for(const event of ['keyup','click','select'])source.addEventListener(event,position)
el('restore').onclick=()=>load(current)
el('guide').onclick=()=>el('help').showModal()
el('front').onclick=()=>{back=false;draw()}
el('back').onclick=()=>{back=true;draw()}
el('inspect').onclick=()=>{
  if(!d)return
  if(cursor)jump(d.origin(back?d.width-1-cursor.x:cursor.x,cursor.y))
  else{canvas.focus();inspect(Math.floor(d.width/2),Math.floor(d.height/2))}
}
function bound(n,max){return Math.min(max-1,Math.max(0,n))}
canvas.onclick=e=>{
  if(!d)return
  const r=canvas.getBoundingClientRect()
  const x=((e.clientX-r.left)/r.width*canvas.width-box.left)/box.width
  const y=((e.clientY-r.top)/r.height*canvas.height-box.left)/box.height
  inspect(bound(Math.floor(x*d.width),d.width),bound(Math.floor(y*d.height),d.height))
}
canvas.onkeydown=e=>{
  if(!d)return
  if(e.key==='Escape'){draw();return}
  if(e.key==='Enter'){e.preventDefault();el('inspect').click();return}
  const delta={ArrowDown:[0,1],ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(delta){
    e.preventDefault()
    inspect(bound((cursor?.x||0)+delta[0],d.width),bound((cursor?.y||0)+delta[1],d.height))
  }
}
el('export').onclick=()=>{
  if(!d)return
  const a=document.createElement('a')
  a.download=el('filename').textContent+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(Loom.draft(d,source.value),null,2)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
load(0)
