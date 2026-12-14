import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {hold} from '../dist/hold-story.mjs'

test('the film service has headroom for a decoder and the proxy serves authorized ranges',()=>{
 const service=readFileSync('deploy/lotus-film.service','utf8')
 assert.match(service,/^MemoryMax=704M$/m)
 assert.match(service,/^CPUQuota=160%$/m)
 const proxy=readFileSync('deploy/lotus-film.conf','utf8')
 assert.match(proxy,/proxy_set_header X-Lotus-Accel 1;/)
 assert.match(proxy,/location \^~ \/boundary\/six\/_media\/ \{\s*internal;\s*alias \/opt\/boundary-film\/lotus\/dist\/media\/;/)
 assert.match(proxy,/sendfile on;/)
})

const web=process.env.FILM_WEB_CUT || 'dist/media/cloudhold-web.mp4'
test('streaming cut retains the master clock, audio and independent join frames',{skip:!process.env.FILM_WEB_CUT&&!existsSync(web)},()=>{
 const {streams:[v,a]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',web]))
 assert.deepEqual([v.codec_name,v.pix_fmt,v.width,v.height,v.nb_frames,v.r_frame_rate],['h264','yuv420p',1920,1080,'2680','24/1'])
 assert.equal(a.codec_name,'aac')
 assert.ok(Math.abs(Number(a.duration)-hold.duration)<.042)
 assert.ok(statSync(web).size<85000000)
 const {packets}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','packet=pts_time,flags','-of','json',web]))
 for(const at of [0,hold.time,hold.fall,hold.join])assert.ok(packets.some(p=>p.flags.includes('K')&&Math.abs(p.pts_time-at)<.00001),String(at))
})
