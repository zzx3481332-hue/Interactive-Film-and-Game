"""Real Google Chrome via CDP. Never creates paid video. Supply a private URL and FILM_ACCESS_FILE for remote."""
from pathlib import Path
import subprocess, sys, os, tempfile, shutil, time
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'artifacts'
out.mkdir(exist_ok=True)
profile=Path(tempfile.mkdtemp(prefix='lotus-'))
remote=len(sys.argv)>1 and sys.argv[1].startswith('https://')
base=sys.argv[1] if remote else 'http://127.0.0.1:19579/?film=six'
server=None
if not remote:
 server=subprocess.Popen(['node','server.mjs'],cwd=root,env={**os.environ,'FILM_PORT':'19579','FILM_DATA':str(profile/'jobs'),'ACCESS':'','STORY_KEY':'','VIDEO_KEY':''})
chrome=subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+str(profile),'--remote-debugging-port=0','--no-proxy-server','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(150):
  port=profile/'DevToolsActivePort'
  if port.exists():break
  time.sleep(.1)
 with sync_playwright() as p:
  browser=p.chromium.connect_over_cdp('http://127.0.0.1:'+port.read_text().splitlines()[0])
  page=browser.contexts[0].new_page()
  page.set_default_timeout(65000 if remote else 24000)
  errors=[];renders=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/api/render',lambda r:(renders.append('unexpected'),r.abort()))
  if not remote:
   page.route('**/api/branches',lambda r:r.fulfill(json={'branches':[dict(id='test-branch',film='lotus',kind='video',status='ready',title='断桥凝时 · 白羽引风',label='让白羽托住青年',cue='沿云海下坠。',asset='media/lotus.mp4',frame=dict(time=27),**{'from':'bridge'})]}))
  page.set_viewport_size(dict(width=1440,height=810))
  page.goto(base,wait_until='domcontentloaded')
  if remote and page.locator('#code').count():
   page.fill('#code',Path(os.environ['FILM_ACCESS_FILE']).read_text().strip())
   assert page.locator('#code').evaluate("e=>getComputedStyle(e).outlineStyle==='none' && getComputedStyle(e).borderWidth==='0px'")
   page.click('#unlock')
  page.wait_for_selector('#act',state='attached')
  check=page.evaluate
  click=page.click
  def wait(condition):
   end=time.monotonic()+(85 if remote else 30)
   while time.monotonic()<end:
    if check(condition):return
    page.wait_for_timeout(120)
   raise AssertionError((condition,errors,check('[game.dataset.mode,movie.currentTime,movie.readyState,stage.dataset.yaw]')) )
  wait("game.dataset.edition==='six'")
  def screen(name):
   page.wait_for_timeout(660)
   page.screenshot(path=str(out/(('live-' if remote else 'local-')+name+'.jpg')),quality=87)
  def focus_check(selector):
   f=page.locator(selector)
   f.focus()
   assert f.evaluate("""e=>{
     const s=getComputedStyle(e), p=getComputedStyle(e.closest('form')||e)
     return s.outlineStyle==='none' && s.boxShadow==='none' && s.borderWidth==='0px' &&
       (e.id!=='act'||p.borderWidth==='0px')
   }"""),selector
  def stop(i):
   wait('game.dataset.mode==="actions" && movie.paused && game.dataset.shot==="'+i+'"')
   print(i,check('[movie.currentTime,game.dataset.depth,document.querySelector("#line").innerText]'),flush=True)
   assert not page.is_visible('#decisions') and not page.is_visible('#hint')
   assert page.locator('#points button').count()>=2
   assert check('actions.getBoundingClientRect().height<=42')
   assert check('movie.videoWidth===1920 && movie.videoHeight===1080 && movie.duration===48')
  stop('theft')
  def metrics():
   return check("[devicePixelRatio, ...['actions','rail','line'].map(id=>{let e=document.getElementById(id);return [e.offsetWidth,e.offsetHeight,getComputedStyle(e).fontSize]})]")
  original=metrics()
  page.mouse.move(720,410)
  page.keyboard.down('Control')
  for delta in [-150,240]:
   page.mouse.wheel(0,delta);page.wait_for_timeout(250)
   assert metrics()==original
  page.keyboard.up('Control')
  assert check("getComputedStyle(document.querySelector('.point.item')).color===getComputedStyle(document.querySelector('#line .item')).color")
  click('#look')
  wait("game.dataset.mode==='temple'")
  assert not page.locator('#exitTemple').count() and page.get_attribute('#look','aria-pressed')=='true'
  assert page.locator('#look').bounding_box()['y']>730
  wait("stage.dataset.idol==='ready'")
  screen('hall')
  if '--record' in sys.argv:
   check("""()=>{
     const stream=document.querySelector('#temple').captureStream(30)
     const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:6500000})
     const chunks=[]
     recorder.ondataavailable=e=>chunks.push(e.data)
     recorder.onstop=()=>{
       const a=document.createElement('a')
       a.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}))
       a.download='Hall.webm';a.click()
     }
     window.finishCapture=()=>recorder.stop()
     recorder.start()
   }""")
   page.wait_for_timeout(700)
  page.mouse.click(244,555)
  wait("document.querySelector('#line').textContent.includes('东廊')")
  screen('lit')
  assert check("document.querySelector('#temple').dataset.particles>1000")
  page.mouse.move(720,400)
  fixed=check("stage.dataset.camera")
  page.mouse.wheel(0,-600)
  for key in ['w','a','s','d','ArrowRight']:
   page.keyboard.down(key);page.wait_for_timeout(160);page.keyboard.up(key)
   assert fixed and check("stage.dataset.camera=== '"+fixed+"' && stage.dataset.yaw==='0'")
  assert check("stage.dataset.statue==='shiva'")
  screen('idol')
  page.mouse.click(720,400)
  wait("stage.dataset.blessing==='on' && document.querySelector('#line').textContent.includes('湿婆')")
  screen('blessing')
  if '--record' in sys.argv:
   page.wait_for_timeout(1200)
   page.mouse.move(1050,390);page.mouse.down()
   page.mouse.move(830,445,steps=60);page.mouse.move(1050,390,steps=55);page.mouse.up()
   page.wait_for_timeout(1200)
   with page.expect_download() as clip:check('finishCapture()')
   clip.value.save_as(out/'Hall.webm')
   page.keyboard.press('Escape');click('#look')
  page.mouse.move(1150,370);page.mouse.down();page.mouse.move(255,300,steps=12);page.mouse.up()
  wait("Math.abs(Number(stage.dataset.yaw))>90")
  screen('temple')
  page.keyboard.press('Escape')
  stop('theft')
  assert abs(check('movie.currentTime')-.625)<.04
  page.mouse.move(1080,530);page.mouse.down();page.mouse.move(350,500,steps=12);page.mouse.up()
  wait("game.dataset.mode==='temple' && Math.abs(Number(stage.dataset.yaw))>65")
  click('#look')
  stop('theft')
  if '--room' in sys.argv:
   assert not errors,errors
   print('PASS temple')
   sys.exit(0)
  click('[data-key=lamp]')
  assert page.is_visible('#relic') and '获得' in page.inner_text('#itemTitle')
  click('#keep')
  screen('theft')
  if '--live-text' in sys.argv or not remote:
   click('#compose')
   focus_check('#act')
   page.fill('#act','把火护在掌心，听灯里传来的声音')
   with page.expect_response('**/api/story') as call:click('#send')
   assert call.value.status==(200 if remote else 503),('story',call.value.status)
   wait('game.dataset.mode==="trial"')
   if remote:assert page.inner_text('#change')=='灯中回声'
   print('story',call.value.status,page.inner_text('#line'),flush=True)
   click('#returnTrial')
  click('#more')
  click('#sound')
  assert check('!movie.muted')
  click('#more')
  for i,key in enumerate(['theft','chase','storm','bridge','fall','rescue']):
   if i:stop(key)
   t=check('movie.currentTime')
   if i==4:
    assert t==36 and page.is_visible('#rescue') and not page.input_value('#rescueText')
    focus_check('#rescueText')
    screen('rescue')
    page.fill('#rescueText','阿岚')
    click('#rescue .close');click('#fork')
    assert page.input_value('#rescueText')=='阿岚'
    click('#rescue .close')
   if i==3:
    page.mouse.move(740,360);page.mouse.down();page.mouse.move(570,280,steps=8);page.mouse.up()
    assert check("stage.dataset.pan!=='0,0'")
    click('#pose');click('#hat');click('[data-lens=pov]')
    assert page.get_attribute('#hat','aria-pressed')=='true'
    click('#poseBack')
    screen('bridge')
    click('#studio');focus_check('#scene');page.fill('#scene','让白羽托住青年');page.click('#make .close')
    click('#studio');assert page.input_value('#scene')=='让白羽托住青年'
    page.click('#make .close')
    if not remote:
     page.mouse.move(750,320);page.mouse.down();page.mouse.move(620,300,steps=4);page.mouse.up()
     click('.branch');click('#watch')
     wait('document.querySelector("#trialFilm")?.currentTime > .1')
     click('#returnTrial')
     assert check("stage.dataset.pan!=='0,0'")
    for j in range(3):
     page.locator('.mote').first.press('Enter')
   else:
    click('#moves')
    if i==4:assert '风帆' in page.inner_text('#decisions')
    click('#decisions button:first-child')
   if i in (1,3):
    page.wait_for_selector('#gift[open]')
    click('#acceptGift')
   if page.is_visible('#relic'):click('#keep')
   wait('game.dataset.mode==="trial"')
   wait('document.querySelector("#trialFilm")?.currentTime > '+str(t+.12))
   assert check('stage.getAnimations().length===0 && movie.paused')
   click('#returnTrial')
   assert abs(check('movie.currentTime')-t)<.04
   click('#continue')
  wait("game.dataset.mode==='ending'")
  screen('ending')
  assert '万家灯火' in page.inner_text('#line')
  click('[data-step=bridge]');stop('bridge')
  click('#moves')
  click('#decisions button:last-child');click('#returnTrial')
  assert check("JSON.parse(localStorage['lotus.v1.path']).length===4")
  page.set_viewport_size(dict(width=390,height=844))
  if page.is_visible('#nodes'):click('#railToggle')
  screen('mobile')
  click('#moves')
  assert check("Array.from(document.querySelectorAll('#decisions button')).every(b=>b.getBoundingClientRect().right<=innerWidth)")
  page.reload(wait_until='domcontentloaded')
  stop('bridge')
  click('#studio');assert page.input_value('#scene')=='让白羽托住青年'
  assert not errors and not renders,(errors,renders)
  if not remote:
   page.click('#make .close')
   page.route('**/api/info',lambda r:r.fulfill(json=dict(video=True,story=False)))
   rows=[]
   page.route('**/api/branches',lambda r:r.fulfill(json={'branches':rows}))
   def create(r):
    renders.append(r.request.post_data_json)
    rows.append(dict(id='rescue-test',film='lotus',kind='video',status='pending',title='云海失重 · 阿岚',label='阿岚',cue='接入金翼归城',frame=dict(time=36),joinTime=40,to='rescue',**{'from':'fall'}))
    r.fulfill(status=202,json=rows[0])
   page.route('**/api/render',create)
   page.reload(wait_until='domcontentloaded')
   stop('bridge');click('#continue')
   page.wait_for_selector('#rescue[open]')
   screen('rescue-mobile')
   click('#rescueSubmit')
   wait("game.dataset.mode==='film' && movie.currentTime>36 && !movie.paused")
   assert page.is_visible('#branchStatus') and '支线生成中' in page.inner_text('#branchStatus')
   screen('pending')
   assert len(renders)==1 and renders[0]['rescue'] and renders[0]['frame']['time']==36 and renders[0]['prompt']=='阿岚'
   rows[0].update(status='ready',asset='media/whitewing.mp4')
   stop('rescue')
   if not page.is_visible('#nodes'):click('#railToggle')
   wait("!branchStatus.offsetWidth && document.querySelector('.branch')")
   click('[data-step=fall] + div .branch')
   assert '接入终幕' in page.inner_text('#watch')
   click('#watch')
   wait("game.dataset.mode==='film' && movie.currentTime>=40 && movie.currentTime<43")
   stop('rescue')
   click('[data-step=fall]');stop('fall')
   assert not page.is_visible('#rescue')
   click('#fork');click('#skipRescue')
   wait("game.dataset.mode==='film' && !movie.paused")
   assert len(renders)==1 and not errors,errors
  print('PASS',base,flush=True)
finally:
 for proc in [chrome,server]:
  if proc:
   proc.terminate();proc.wait(timeout=10)
 shutil.rmtree(profile,ignore_errors=True)
