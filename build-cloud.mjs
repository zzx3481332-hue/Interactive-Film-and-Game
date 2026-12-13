// Compile a motion storyboard from original key art. No provider calls.
import {execFileSync} from 'node:child_process'
const shots=[
 ['theft',84,'1.04+0.18*on/84','0.38','0.42','fade=in:d=0.34'],
 ['chase',66,'1.32-0.31*sqrt(on/66)','0.5','0.46','fade=out:st=2.63:d=0.12:color=white'],
 ['storm',54,'1.16-0.15*on/54','0.68','0.42','fade=in:d=0.14:color=white,fade=out:st=2.1:d=0.15:color=white'],
 ['pause',72,'1+0.36*pow(max(0,1-on/58),3)','0.53','0.38','fade=in:d=0.15:color=white'],
 ['fall',60,'1.58-0.57*sqrt(on/60)','0.52','0.5','fade=out:st=1.82:d=0.53:color=white'],
  ['rescue',132,'1.53-0.51*sqrt(on/132)','0.50','0.38','fade=in:d=0.65:color=white']
]
const filters=shots.map(([,frames,zoom,x,y,fade],i)=>
 '['+i+":v]scale=3840:2160,zoompan=z='"+zoom+"':x='(iw-iw/zoom)*"+x+"':y='(ih-ih/zoom)*"+y+"':d="+frames+":s=1920x1080:fps=24,setsar=1,format=yuv420p,"+fade+'[s'+i+']')
filters.push('[s0][s1][s2][s3][s4][s5]concat=n=6:v=1:a=0[out]')
execFileSync('ffmpeg',['-v','error','-y',...shots.flatMap(([key])=>['-i','art/cloud/'+key+'.png']),
 '-filter_complex',filters.join(';'),'-map','[out]','-c:v','libx264','-threads','4','-preset','fast','-crf','17','-movflags','+faststart','dist/media/sanctuary.mp4'],{stdio:'inherit'})
execFileSync('ffmpeg',['-v','error','-y','-i','art/cloud/wing.png','-vf',
 "scale=3840:2160,zoompan=z='1.4-0.39*sqrt(on/96)':x='(iw-iw/zoom)*0.48':y='(ih-ih/zoom)*0.41':d=96:s=1920x1080:fps=24,setsar=1,format=yuv420p",
 '-c:v','libx264','-threads','4','-preset','fast','-crf','17','-movflags','+faststart','dist/media/whitewing.mp4'],{stdio:'inherit'})
