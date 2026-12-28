'use strict'
const Samples=[
  {name:'Saffron peaks',source:`thread sea = #173f63
thread oat = #ffe6af
thread fire = #e85422
thread gold = #ffbc42

weave peak = "111000" mirror
warp 48 [sea sea sea sea sea gold]
limit 6

repeat 3 {
  band 6 oat peak step 1
  band 6 fire peak step -1
}`},
  {name:'Rose check',source:`thread plum = #602745
thread rose = #df697a
thread milk = #ffebcb
weave box = "1100"
weave flip = "0011"

warp 40 [plum plum rose rose]
limit 2
repeat 8 {
  repeat 2 { pick milk box }
  repeat 2 { pick rose flip }
}`},
  {name:'Tidal twill',source:`thread blue = #13437a
thread pool = #4bb9b2
thread sand = #ffefb7
weave tide = "11000"
warp 45 [blue pool blue]
limit 5

repeat 3 {
  band 5 sand tide step 1
  band 5 pool tide step -1
}`},
  {name:'Loose float',source:`thread leaf = #005947
thread linen = #fff2cc
thread poppy = #ee4027
weave plain = "10"
weave loose = "10000001"
warp 32 [leaf]
limit 4

band 10 linen plain step 1
pick poppy loose
band 11 linen plain step 1`}
]
if(typeof module!=='undefined')module.exports=Samples
