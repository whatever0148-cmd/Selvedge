'use strict'
const assert=require('node:assert/strict')
const L=require('./compiler')
const samples=require('./samples')
let cells=0
const drafts=samples.map(s=>L.compile(s.source))
for(const [i,d] of drafts.entries()){
  const source=samples[i].source
  const draft=JSON.parse(JSON.stringify(L.draft(d,source)))
  assert.deepEqual(L.compile(draft.source).grid,d.grid)
  assert.deepEqual(draft.frontWarpUp,d.grid.map(row=>row.join('')))
  for(let y=0;y<d.height;y++)for(let x=0;x<d.width;x++){
    const front=L.crossing(d,x,y),back=L.crossing(d,d.width-1-x,y,true)
    assert.equal(front.col,back.col)
    assert.notEqual(front.warp,back.warp)
    assert.equal(front.thread,front.warp?d.warp[x]:d.rows[y].thread)
    assert.equal(back.thread,back.warp?d.warp[x]:d.rows[y].thread)
    const t=d.origin(x,y)
    assert.equal(source[t.start],String(d.grid[y][x]))
    assert.equal(source.split('\n')[t.line-1][t.col-1],source[t.start])
    assert.match(source.slice(t.command.start),/^(pick|band)/)
    cells++
  }
}
assert.deepEqual(drafts.map(d=>d.floats.length),[0,0,0,4])
console.log('PASS',cells,'crossings, both faces, source origins and 4 JSON round trips')
const loose=drafts[3],t=loose.origin(5,10)
assert.deepEqual([t.line,t.col,t.command.line,t.command.col],[5,21,10,1])
const fixed=L.compile(samples[3].source.slice(0,t.start)+'1'+samples[3].source.slice(t.start+1))
assert.equal(fixed.longest,4)
assert.equal(fixed.floats.length,0)
console.log('PASS digit 5:21 changes 4 warnings to 0, longest float 6 to 4')

const base='thread ink = #224466\nthread copy = ink\nweave w = "100"\nweave m = w mirror\nwarp 6 [ink copy]\n'
const shift=L.compile(base+'repeat 2 { repeat 2 { band 2 ink m step -1 } }')
assert.deepEqual(shift.grid.map(row=>row.join('')),Array(4).fill(['100001','010010']).flat())
assert.deepEqual(shift.warp.map(t=>t.name),['ink','copy','ink','copy','ink','copy'])
assert.equal(L.compile(base+'// ignore {\npick copy w').grid[0].join(''),'100100')
const errors=[
  ['thread tea = #22',/hex/,1,14],['weave a = "102"',/binary/,1,11],
  ['thread a = missing',/Unknown thread/,1,12],
  [base+'pick w ink',/Expected thread/,6,6],
  [base+'pick ink ink',/Expected weave/,6,10],
  [base+'repeat 2 { pick ink w',/Expected }/,6,22],
  [base+'repeat 2 {}',/empty repeat/],
  [base+'repeat 0 { pick ink w }',/integer/],
  [base+'band 2 ink w step 65',/integer/],
  [base+'warp 6 [ink]',/one warp/],
  [base+'thread ink = #112233',/already/],
  [base+'repeat 96 {band 96 ink w step 1}',/exceeds 96/],
  [base+'repeat 96 {'.repeat(7)+'pick ink w'+'}'.repeat(7),/nesting/],
  ['x'.repeat(12001),/12,000/],
  [base+'pick ink w\n@',/Unexpected character/,7,1],
  ['globalThis.process.exit()',/Unexpected character/],
  ['warp 97 [ink]',/integer/],['warp 2 []',/at least/],
  [base+'}',/Unmatched/],['thread a = #112233\npick a a',/warp before/]
]
for(const [source,pattern,line,col] of errors){
  assert.throws(()=>L.compile(source),e=>{
    assert.ok(e instanceof L.Diagnostic)
    assert.match(e.message,pattern)
    if(line)assert.deepEqual([e.line,e.col],[line,col])
    return true
  })
}
const max=L.compile('thread t = #fff012 weave w = "01" warp 96 [t] band 96 t w step -1')
assert.equal(max.width*max.height,9216)
assert.equal(max.longest,1)
console.log('PASS aliases, nested loops, mirrors, signed shifts, size bounds and',errors.length,'diagnostics')

// Independent reference: on each face find contiguous visible yarns with
// regular expressions. Compare direction, side, position and length.
let runs=0
for(let mask=0;mask<65536;mask++){
  const grid=Array.from({length:4},(_,y)=>Array.from({length:4},(_,x)=>mask>>(4*y+x)&1))
  const all=[]
  for(const warp of [false,true])for(let lane=0;lane<4;lane++){
    const s=(warp?grid.map(r=>r[lane]):grid[lane]).join('')
    for(const back of [false,true]){
      const regex=warp!==back?/1+/g:/0+/g
      for(const match of s.matchAll(regex))all.push({warp,back,lane,from:match.index,length:match[0].length})
    }
  }
  const longest=Math.max(...all.map(f=>f.length))
  const key=f=>[+f.warp,+f.back,f.lane,f.from,f.length].join('')
  for(const limit of [1,2,3]){
    const checked=L.check(grid,limit)
    assert.equal(checked.longest,longest)
    assert.deepEqual(checked.floats.map(key).sort(),all.filter(f=>f.length>limit).map(key).sort())
    for(const f of checked.floats){
      assert.equal(f.x,f.warp?f.lane:f.from+limit)
      assert.equal(f.y,f.warp?f.from+limit:f.lane)
    }
    runs++
  }
}
console.log('PASS all 65536 binary 4 by 4 drafts at three limits,',runs,'independent comparisons')
