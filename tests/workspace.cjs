'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve(__dirname,'../dist'),doc=fs.readFileSync(path.join(dir,'index.html'),'utf8')
const lessons=require('../dist/lessons.js')
const ids=[...doc.matchAll(/\sid=["']?([\w-]+)/g)].map(a=>a[1])
assert.equal(ids.length,new Set(ids).size,'Duplicate element ID')
const local=[...doc.matchAll(/(?:src|href)="([^"?/#]+)[?"]/g)].map(a=>a[1])
local.forEach(a=>assert(fs.existsSync(path.join(dir,a)),a))
const keys=lessons.map(c=>c.key)
assert.equal(keys.length,new Set(keys).size)
for(const [,key] of doc.matchAll(/data-guide=(\w+)/g))assert(keys.includes(key),key)
for(const c of lessons){
 assert(c.label&&c.title&&c.intro&&c.action&&c.tip)
 assert(c.steps.length&&c.steps.every(([s,t])=>s&&t))
}
const nav=doc.split('<nav id=tabs')[1].split('</nav>')[0]
assert.deepEqual([...nav.matchAll(/data-view=(\w+)/g)].map(a=>a[1]),['inspect','profiles','model','cut','book'])
assert(local.indexOf('lessons.js')<local.indexOf('playbook.js')&&local.indexOf('playbook.js')<local.indexOf('journal.js'))
console.log('Workspace controls, local assets and '+keys.length+' playbook topics checked.')
