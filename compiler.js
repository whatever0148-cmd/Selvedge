'use strict'
const Loom=(()=>{
  class Diagnostic extends Error{
    constructor(message,token){
      super(message)
      this.name='Diagnostic'
      Object.assign(this,{line:token.line,col:token.col,start:token.start,length:token.length||1})
    }
  }
  function fail(t,msg){throw new Diagnostic(msg,t)}
  function lex(source){
    if(source.length>12000)fail({line:1,col:1,start:0},'Source exceeds 12,000 characters.')
    const tokens=[]
    let line=1,col=1,start=0
    const pattern=/\/\/[^\n]*|\n|[ \t\r]+|[a-zA-Z_][a-zA-Z_0-9]*|#[a-zA-Z0-9]*|"[^"\n]*"?|-?\d+|[={}\[\]]|[\s\S]/y
    while(start<source.length){
      pattern.lastIndex=start
      const raw=pattern.exec(source)[0]
      const token={raw,line,col,start,length:raw.length}
      if(raw==='\n'){line++;col=1}
      else{
        if(!/^\s|^\/\//.test(raw)){
          if(raw.startsWith('#')&&!/^#[\da-fA-F]{6}$/.test(raw))fail(token,'A thread colour needs six hex digits, like #dd4422.')
          if(raw.startsWith('"')&&!/^"[01]{1,64}"$/.test(raw))fail(token,'Use a quoted weave of 1 to 64 binary digits.')
          if(!/^(?:[a-zA-Z_]\w*|#[\da-fA-F]{6}|"[01]+"|-?\d+|[={}\[\]])$/.test(raw))fail(token,'Unexpected character '+raw+'.')
          tokens.push(token)
        }
        col+=raw.length
      }
      start+=raw.length
    }
    tokens.push({raw:'',line,col,start,length:0})
    return tokens
  }
  function parse(tokens){
    let i=0
    const peek=()=>tokens[i]
    function take(word){
      const t=peek()
      if(!t.raw||word&&word!==t.raw)fail(t,'Expected '+(word||'a value')+'.')
      i++
      return t
    }
    function id(){
      const t=take()
      if(!/^[a-zA-Z_]\w*$/.test(t.raw))fail(t,'Expected a name.')
      return t
    }
    function integer(min=1,max=96){
      const t=take(),n=Number(t.raw)
      if(!/^-?\d+$/.test(t.raw)||n<min||n>max)fail(t,'Expected an integer from '+min+' to '+max+'.')
      return n
    }
    function block(depth){
      const nodes=[]
      while(peek().raw&&peek().raw!=='}'){
        const at=take(),op=at.raw
        const node={op,at}
        if(op==='repeat'){
          if(depth>=6)fail(at,'Repeat nesting exceeds six levels.')
          node.count=integer()
          take('{')
          node.body=block(depth+1)
          if(!node.body.length)fail(at,'An empty repeat makes no cloth.')
          take('}')
        }else if(op==='pick'||op==='band'){
          node.count=op==='pick'?1:integer()
          node.thread=id()
          node.weave=id()
          node.step=0
          if(op==='band'){take('step');node.step=integer(-64,64)}
        }else if(depth)fail(at,'Only pick, band and repeat are allowed inside a loop.')
        else if(op==='thread'||op==='weave'){
          node.name=id()
          take('=')
          node.value=take()
          if(op==='weave'&&peek().raw==='mirror'){take();node.mirror=true}
        }else if(op==='limit')node.limit=integer()
        else if(op==='warp'){
          node.width=integer()
          node.threads=[]
          take('[')
          while(peek().raw&&peek().raw!==']')node.threads.push(id())
          take(']')
          if(!node.threads.length)fail(at,'Warp needs at least one thread.')
        }else fail(at,'Unknown instruction '+op+'.')
        nodes.push(node)
      }
      return nodes
    }
    const nodes=block(0)
    if(peek().raw)fail(peek(),'Unmatched closing brace.')
    return nodes
  }
  // One physical run belongs to exactly one face for a given yarn direction.
  function check(grid,limit){
    const h=grid.length,w=grid[0].length
    let longest=0
    const floats=[]
    for(const warp of [false,true]){
      const size=warp?h:w
      for(let lane=0;lane<(warp?w:h);lane++){
        const bit=k=>warp?grid[k][lane]:grid[lane][k]
        let from=0
        for(let k=1;k<=size;k++){
          if(k<size&&bit(k)===bit(from))continue
          const length=k-from
          longest=Math.max(length,longest)
          if(length>limit){
            floats.push({warp,lane,from,length,back:!!bit(from)!==warp,
              x:warp?lane:from+limit,y:warp?from+limit:lane})
          }
          from=k
        }
      }
    }
    return {floats,longest}
  }
  function digit(w,x,shift){
    const n=w.bits.length
    const pos=w.mirror&&x%(2*n)>=n?n-1-x%n:x%n
    return w.bits[(pos+shift)%n]
  }
  function compile(source){
    const tokens=lex(source),ast=parse(tokens)
    const table=new Map(),rows=[],grid=[]
    let warp=null,limit=5,limitSet=false
    function lookup(t,type){
      const value=table.get(t.raw)
      if(!value)fail(t,'Unknown '+type+' '+t.raw+'. Declare it first.')
      if(value.type!==type)fail(t,'Expected '+type+', found '+value.type+' '+t.raw+'.')
      return value
    }
    function execute(nodes){
      for(const node of nodes){
        const {op,at}=node
        if(op==='thread'||op==='weave'){
          const {name,value}=node
          if(table.has(name.raw))fail(name,'Name '+name.raw+' is already declared.')
          const literal=op==='thread'?'#':'"'
          let item
          if(value.raw.startsWith(literal)){
            item={type:op,name:name.raw,at:value}
            if(op==='thread')item.color=value.raw
            else item.bits=Array.from(value.raw.slice(1,-1),(v,i)=>({bit:Number(v),i}))
          }else item={...lookup(value,op),name:name.raw}
          if(node.mirror)item.mirror=true
          table.set(name.raw,item)
        }else if(op==='limit'){
          if(limitSet)fail(at,'Use one float limit per draft.')
          limitSet=true
          limit=node.limit
        }else if(op==='warp'){
          if(warp)fail(at,'Use one warp per draft.')
          const threads=node.threads.map(t=>lookup(t,'thread'))
          warp=Array.from({length:node.width},(_,x)=>threads[x%threads.length])
        }else if(op==='repeat'){
          for(let n=0;n<node.count;n++)execute(node.body)
        }else{
          if(!warp)fail(at,'Declare the warp before adding rows.')
          const thread=lookup(node.thread,'thread'),weave=lookup(node.weave,'weave')
          const size=weave.bits.length
          for(let r=0;r<node.count;r++){
            if(rows.length>=96)fail(at,'Expanded draft exceeds 96 rows.')
            const shift=(r*node.step%size+size)%size
            rows.push({at,thread,weave,shift})
            grid.push(warp.map((_,x)=>digit(weave,x,shift).bit))
          }
        }
      }
    }
    execute(ast)
    if(!rows.length)fail(tokens[tokens.length-1],'Add a warp and at least one pick or band.')
    function origin(x,y){
      const row=rows[y],w=row.weave
      const k=digit(w,x,row.shift).i+1
      return {line:w.at.line,col:w.at.col+k,start:w.at.start+k,length:1,command:row.at}
    }
    return {warp,rows,grid,width:warp.length,height:rows.length,limit,origin,...check(grid,limit)}
  }
  function crossing(d,x,y,back=false){
    const col=back?d.width-1-x:x
    const warp=!!d.grid[y][col]!==back
    return {col,warp,thread:warp?d.warp[col]:d.rows[y].thread}
  }
  function draft(d,source){
    return {format:'Selvedge 1',source,width:d.width,height:d.height,
      warp:d.warp.map(t=>t.color),weft:d.rows.map(r=>r.thread.color),
      frontWarpUp:d.grid.map(row=>row.join('')),limit:d.limit,longest:d.longest,
      floats:d.floats.map(f=>({...f,source:d.origin(f.x,f.y)}))}
  }
  return {lex,parse,compile,check,crossing,draft,Diagnostic}
})()
if(typeof module!=='undefined')module.exports=Loom
