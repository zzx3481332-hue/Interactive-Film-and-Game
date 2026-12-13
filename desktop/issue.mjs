import fs from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'

// Keep the build credential out of source, CLI arguments, logs and the registry.
// A rebuild never grants new credit to the same release.
const file='artifacts/access.key'
if(!fs.existsSync(file))fs.writeFileSync(file,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
const key=fs.readFileSync(file,'utf8')
if(!/^[0-9a-f]{64}$/.test(key))throw Error('Invalid release key')
console.log('Pass digest: '+createHash('sha256').update(key).digest('hex'))
