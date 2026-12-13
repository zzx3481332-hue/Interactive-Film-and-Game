// Positions in thousandths of the rendered frame, not browser pixels.
// Keep the actor's face clear. Static scenery uses the authored fallback.
const subjects=['hero','lamp','wing','bull','bird']
export function locate(marks,frame=[]){
 const out=[]
 for(const m of marks){
  const [key,label]=m, point=frame[subjects.indexOf(key)]
  if(!point){out.push(m);continue}
  const [x,y]=point
  if(x<0||y<0||x>1000||y>1000)continue
  out.push([key,label,x/1000,(y+(key==='hero'?100:0))/1000])
 }
 return out
}
