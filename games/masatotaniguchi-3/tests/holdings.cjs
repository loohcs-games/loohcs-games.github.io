// Run with node tests/holdings.cjs. Load the simulation in the same order as the game.
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const code=Array.from(read('index.html').matchAll(/src="(core\/[^"]+\.js)"/g),m=>read(m[1])).join('\n')
require('node:vm').runInNewContext(code+'\n'+fs.readFileSync(path.join(__dirname,'holdings.js'),'utf8'),{console,structuredClone,require})
