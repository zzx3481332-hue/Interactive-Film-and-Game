"""Real Google Chrome via CDP. Never creates paid video. Supply a private URL and FILM_ACCESS_FILE for remote."""
from pathlib import Path
import subprocess, sys, os, tempfile, shutil, time, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'artifacts'
out.mkdir(exist_ok=True)
profile=Path(tempfile.mkdtemp(prefix='cloudhold-'))
remote=len(sys.argv)>1 and sys.argv[1].startswith('https://')
base=sys.argv[1] if remote else 'http://127.0.0.1:19578/?film=hold'
server=None
if not remote:
 server=subprocess.Popen(['node','server.mjs'],cwd=root,env={**os.environ,'FILM_PORT':'19578','FILM_DATA':str(profile/'jobs'),'ACCESS':'','STORY_KEY':'','VIDEO_KEY':''})
chrome=subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+str(profile),'--remote-debugging-port=0','--no-proxy-server','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(150):
  port=profile/'DevToolsActivePort'
  if port.exists():break
  time.sleep(.1)
 class Diagnostics:
  def __enter__(self):return self
  def __exit__(self,*exc):
   if exc[0] and 'page' in globals():
    print(errors, page.title(),page.evaluate("document.querySelector('#master')?.currentTime"))
    page.screenshot(path=out/'hold-failed.jpg')
 with sync_playwright() as p, Diagnostics():
  browser=p.chromium.connect_over_cdp('http://127.0.0.1:'+port.read_text().splitlines()[0])
  page=browser.contexts[0].new_page()
  page.set_default_timeout(65000 if remote else 24000)
  errors=[];renders=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  # Exercise the actual media player; only replace the billable generation service.
  ready=False
  def receipt():
   return dict(id='8'*32,run=renders[0]['run'],status='ready' if ready else 'pending',
    asset='media/touch1.mp4' if ready else None,film='hold',kind='video',title='云海失重 · 白鲸赴援',
    frame=renders[0]['frame'],joinTime=40.25,to='rescue',**{'from':'fall'})
  def render(r):
   renders.append(r.request.post_data_json)
   r.fulfill(status=202,json=receipt())
  page.route('**/api/render',render)
  legacy=dict(film='hold',status='ready',title='云海失重 · 云中回声',frame=dict(src='media/cloudhold.mp4',time=35.375),joinTime=35.375,asset='media/touch1.mp4')
  page.route('**/api/branches',lambda r:r.fulfill(json={'branches':[legacy]+([receipt()] if renders else [])}))
  if not remote:page.route('**/api/story',lambda r:r.fulfill(json={'line':'你是青年从莲花灯里听见的引路人。','effect':'light'}))
  page.set_viewport_size(dict(width=1440,height=810))
  page.goto(base,wait_until='domcontentloaded')
  if remote and page.locator('#code').count():
   page.fill('#code',Path(os.getenv('FILM_ACCESS_FILE','D:/CodexWork/Boundary-Film/runtime/access.txt')).read_text().strip())
   page.click('#unlock')
   page.wait_for_selector('#code',state='detached')
  assert page.locator('#master').count()==1,page.title()
  def wait(condition,timeout=65000 if remote else 22000):
   end=time.monotonic()+timeout/1000
   while time.monotonic()<end:
    if page.evaluate(condition):return
    page.wait_for_timeout(75)
   raise AssertionError((condition,page.evaluate('[game.dataset.mode,master.currentTime,master.readyState]')))
  click=page.click
  check=page.evaluate
  prefix='rescue-live-' if remote else 'rescue-local-'
  def shot(name):
   page.screenshot(path=out/(prefix+name+'.jpg'),quality=90)
  wait('master.currentTime>.3 && !master.paused')
  assert page.locator('#rail,#patience,#scene,#choices,#extras,#next,#snap').count()==0
  assert page.locator('button:visible').count()==2
  click('#sound')
  assert not check('master.muted')
  if '--full' not in sys.argv:check('master.currentTime=34.6')
  wait("game.dataset.mode==='held' && !master.seeking",90000)
  assert check("master.paused && master.currentTime===35.375")
  assert page.locator('.spot:visible').count()==3
  shot('held')
  bounds=page.locator('#stage').bounding_box()
  for x,y in [(600,200),(1090,527)]:
   page.mouse.move(x,y)
   page.mouse.down()
   page.mouse.move(x+18,y+6,steps=4)
   page.mouse.up()
   assert page.locator('#stage').bounding_box()==bounds
   assert check("game.dataset.mode==='held' && master.currentTime===35.375")
  click('#talk')
  assert page.input_value('#model')=='gpt-5.4-mini'
  assert '20' in page.inner_text('#remaining')
  for option in ['gpt-6-luna','gpt-6.1-terra','gpt-6.2-sol']:
   page.select_option('#model',option)
   assert page.input_value('#model')==option
  page.select_option('#model','gpt-5.4-mini')
  page.fill('#act','我是谁')
  with page.expect_request('**/api/story') as question:
   page.keyboard.press('Enter')
  assert question.value.post_data_json['state']['model']=='gpt-5.4-mini'
  wait("document.querySelector('#line').textContent.length>5 && !document.querySelector('#line').hidden",60000)
  assert '旁白' in page.inner_text('#caption')
  print('narration',check('line.dataset.source'),page.inner_text('#line'),flush=True)
  assert check("line.dataset.source==='story'")
  assert '19' in page.inner_text('#remaining')
  page.wait_for_timeout(460)
  shot('narration')
  if not remote:
   page.select_option('#model','gpt-6-luna')
   page.reload(wait_until='domcontentloaded')
   click('#talk')
   assert page.input_value('#model')=='gpt-6-luna' and '19' in page.inner_text('#remaining')
   for i in range(19):
    page.fill('#act','试问'+str(i))
    page.keyboard.press('Enter')
    wait("!document.querySelector('#line').hidden")
   assert page.is_disabled('#send') and page.is_disabled('#act')
   assert page.inner_text('#remaining')=='余 0 次'
   page.select_option('#model','gpt-6.1-terra')
   assert page.is_disabled('#send')
   # A reload starts muted; sound is enabled only after user input.
   assert check('master.muted')
   click('#sound')
  if page.is_visible('#closeTalk'):click('#closeTalk')
  for name,i in [('hand',1),('lamp',2),('eyes',3)]:
   click('#'+name)
   wait("game.dataset.mode==='touch' && !take.paused && take.currentTime>.45")
   assert check("take.currentSrc.endsWith('touch%d.mp4') && !take.muted"%i)
   assert check("Math.abs(take.duration-%d)<.1"%[10,12,15][i-1])
   wait("take.currentTime>2")
   shot(name)
   wait("game.dataset.mode==='held'")
   assert check("master.paused && master.currentTime===35.375")
  click('#legacy button')
  wait("game.dataset.mode==='touch' && take.currentTime>1")
  wait("game.dataset.mode==='film' && master.currentTime>35.55 && !master.paused")
  wait("game.dataset.mode==='rescue' && !master.seeking")
  assert check("master.paused && master.currentTime===39.75")
  page.keyboard.press('Escape')
  assert page.is_visible('#studio') and not renders
  assert 'Seedance 2.5' in page.inner_text('#studio')
  page.wait_for_timeout(450)
  shot('studio')
  page.set_viewport_size(dict(width=390,height=844))
  page.fill('#idea','白鲸')
  assert check('panel.scrollWidth===panel.clientWidth')
  shot('portrait')
  assert check("generate.getBoundingClientRect().bottom<innerHeight")
  page.set_viewport_size(dict(width=1440,height=810))
  page.reload(wait_until='domcontentloaded')
  page.wait_for_selector('#idea')
  assert page.input_value('#idea')=='白鲸'
  click('#generate')
  assert not renders
  click('#confirm')
  wait("game.dataset.mode==='waiting'")
  assert len(renders)==1 and renders[0]['frame']['time']==39.75 and renders[0]['confirm']
  page.reload(wait_until='domcontentloaded')
  wait("game.dataset.mode==='waiting'")
  assert len(renders)==1
  shot('waiting')
  ready=True
  wait("game.dataset.mode==='branch' && !take.paused")
  wait("game.dataset.mode==='blink'")
  wait("master.currentTime>40.56")
  shot('blink')
  wait("game.dataset.mode==='end'")
  assert len(renders)==1 and not errors,(len(renders),errors)
  assert check("game.dataset.blacked==='true' && master.ended")
  shot('end')
  check("localStorage.setItem('cloudhold.v2.progress',JSON.stringify({stage:'rescue',run:'e'.repeat(32)}))")
  page.reload(wait_until='domcontentloaded')
  click('#saved button')
  wait("game.dataset.mode==='branch' && !take.paused")
  wait("game.dataset.mode==='final' && !master.paused && master.currentTime>41.8")
  wait("master.currentTime>43.94")
  page.keyboard.press('Space')
  assert check("master.paused && master.videoWidth===1920 && master.videoHeight===1080")
  shot('smile')
  page.keyboard.press('Space')
  wait("game.dataset.mode==='end'")
  assert len(renders)==1 and not errors
  print('PASS Chrome / three real interactions / narrator / gate / simulated generation & reload / blink / ending',flush=True)
finally:
 for proc in [chrome,server]:
  if proc:
   proc.terminate()
   proc.wait(timeout=10)
 shutil.rmtree(profile,ignore_errors=True)
