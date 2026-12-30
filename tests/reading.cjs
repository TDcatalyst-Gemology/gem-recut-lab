'use strict'
const assert=require('node:assert/strict')
const R=require('../dist/reading')
const clear={V:210,focus:.76,glare:.01,fill:.78},sample={tag:1,share:.15,u:.2,v:.08,total:3,repeat:2}
const a={mat:'Aquamarine'}
assert.equal(R.color([72,95,162]).hue,'blue')
assert.equal(R.color([131,110,126]).hue,'purple')
assert.equal(R.color([97,138,111]).hue,'green')
assert.equal(R.color([205,205,205]).hue,'neutral')
assert.equal(R.color(null),null)
assert.equal(R.assess(a,clear,[sample]).cut,'Pale center')
assert.match(R.assess(a,clear,[sample]).next,/2 of 3/)
assert.match(R.assess(a,{...clear,V:44},[sample]).cut,/uncertain/)
assert.equal(R.assess(a,{...clear,glare:.06},[sample]).cut,'Inconclusive')
assert.equal(R.assess({...a,ring:true},clear,[sample]).cut,'Setting limits the view')
assert.equal(R.assess({mat:'Lab opal'},clear,[sample]).cut,'Play-of-color study')
assert.equal(R.assess({mat:'Opal'},clear,[sample]).cut,'Play-of-color study')
assert.equal(R.assess(a,clear,[{...sample,tag:3}]).cut,'No broad patch flagged')
console.log('First look colors, observation limits, opal, mounting and repeat logic passed.')
