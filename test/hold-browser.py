"""Real Google Chrome via CDP. Never creates paid video. Supply a private URL and FILM_ACCESS_FILE for remote."""
from pathlib import Path
import subprocess, sys, os, tempfile, shutil, time, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'artifacts'
out.mkdir(exist_ok=True)
profile=Path(tempfile.mkdtemp(prefix='cloudhold-'))
remote=len(sys.argv)>1 and sys.argv[1].startswith(('https://','http://127.0.0.1:'))
base=sys.argv[1] if remote else 'http://127.0.0.1:19578/?film=hold'
server=None
if not remote:
 server=subprocess.Popen(['node','server.mjs'],cwd=root,env={**os.environ,'FILM_PORT':'19578','FILM_DATA':str(profile/'jobs'),'ACCESS':'','STORY_KEY':'','VIDEO_KEY':''})
elif '--installed' in sys.argv:
 home=Path(sys.argv[sys.argv.index('--installed')+1]).resolve()
 server=subprocess.Popen([str(home/'runtime.exe'),'host.mjs','--test'],cwd=home)
chrome=subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+str(profile),'--remote-debugging-port=0','--no-proxy-server','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(150):
  port=profile/'DevToolsActivePort'
  if port.exists():break
  time.sleep(.1)
 class Diagnostics:
  def __enter__(self):return self
  def __exit__(self,*exc):
   if exc[0] and exc[0]!=SystemExit and 'page' in globals():
    print(errors, page.title(),page.evaluate("document.querySelector('#master')?.currentTime"))
    page.screenshot(path=out/'hold-failed.jpg')
 with sync_playwright() as p, Diagnostics():
  browser=p.chromium.connect_over_cdp('http://127.0.0.1:'+port.read_text().splitlines()[0])
  page=browser.contexts[0].new_page()
  page.set_default_timeout(65000 if remote else 24000)
  errors=[];renders=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  # Exercise the actual media player; only replace the billable generation service.
  ready=failed=False
  def receipt():
   return dict(id='8'*32,run=renders[0]['run'],status='ready' if ready else 'failed' if failed else 'pending',
    asset='media/touch1.mp4' if ready else None,film='hold',kind='video',title='云海失重 · 白鲸赴援',
    frame=renders[0]['frame'],joinTime=40.25,to='rescue',**{'from':'fall'})
  def render(r):
   renders.append(r.request.post_data_json)
   r.fulfill(status=202,json=receipt())
  page.route('**/api/render',render)
  legacy=dict(film='hold',status='ready',title='云海失重 · 云中回声',frame=dict(src='media/cloudhold.mp4',time=35.375),joinTime=35.375,asset='media/touch1.mp4')
  history=[legacy]
  if '--rail' in sys.argv or '--seams' in sys.argv:
   history.append(dict(film='hold',kind='video',run='a'*32,status='ready',title='云海失重 · 白鲸赴援',
    frame=dict(src='media/cloudhold.mp4',time=39.75),joinTime=40.25,asset='media/touch2.mp4'))
  if '--seams' in sys.argv:
   if '--assets' in sys.argv:
    for job,asset in zip(history,sys.stdin.readline().strip().split(','),strict=True):
     job['asset']=asset
   history.append(dict(history[1],asset=None,status='failed',title='失败'))
  if '--balance' not in sys.argv:page.route('**/api/branches',lambda r:r.fulfill(json={'branches':history+([receipt()] if renders else [])}))
  if not remote or any(f in sys.argv for f in ['--pause','--recovery','--rail','--seams']):page.route('**/api/story',lambda r:r.fulfill(json={'line':'你是青年从莲花灯里听见的引路人。','effect':'light'}))
  page.set_viewport_size(dict(width=1440,height=810))
  if '--download' in sys.argv:
   import hashlib
   page.goto(base+'download',wait_until='domcontentloaded')
   assert page.is_visible('#code')
   page.fill('#code',Path(os.getenv('FILM_ACCESS_FILE','D:/CodexWork/Boundary-Film/runtime/access.txt')).read_text().strip())
   with page.expect_download() as result:page.click('#unlock')
   download=result.value
   assert download.suggested_filename=='CloudSanctuary-Setup.exe'
   def digest(file):
    with open(file,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
   assert digest(download.path())==digest(out/download.suggested_filename)
   print('PASS Chrome: gated download, SHA-256 matches local installer')
   download.delete()
   sys.exit(0)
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
  assert page.locator('#patience,#scene,#choices,#extras,#next').count()==0
  assert page.locator('#controls button:visible').count()==2
  assert page.is_visible('#rail'), 'restore the chapter and branch rail'
  assert page.locator('#rail [data-chapter]').all_text_contents()==['神殿盗灯','飞象追风','南迪踏云','断桥凝时','云海失重','金翼归城']
  if '--balance' in sys.argv:
   assert check('document.documentElement.hasAttribute("data-desktop")')
   click('#fork')
   wait('cost.textContent.includes("共享余")',12000)
   print('Connected:',page.inner_text('#cost'),flush=True)
   page.route('**/api/branches',lambda r:r.fulfill(json={'branches':[],'balance':{'story':0,'video':0}}))
   page.reload(wait_until='domcontentloaded')
   wait('!finish.hidden && generate.disabled')
   assert '用完' in page.inner_text('#status')
   click('#finish')
   wait("game.dataset.mode==='end' && master.ended")
   assert not renders and not errors,errors
   print('PASS: installed real quota read, simulated exhaustion, free ending')
   sys.exit(0)
  if '--seams' in sys.argv:
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking")
   check("""()=>{
    window.trace={modes:[],starts:[],cuts:[],closed:0}
    new MutationObserver(()=>trace.modes.push(game.dataset.mode)).observe(game,{attributes:true,attributeFilter:['data-mode']})
    master.addEventListener('playing',()=>trace.starts.push(master.currentTime))
    game.addEventListener('playing',e=>{if(e.target!==master)trace.cuts.push(e.target.currentSrc.split('/').pop())},true)
    function observe(){
     if(!lids.hidden && getComputedStyle(lids).backgroundColor==='rgb(0, 0, 0)')trace.closed++
     requestAnimationFrame(observe)
    }
    observe()
   }""")
   for selector,expected in [('#clips button:has-text("云中回声")',history[:1]),('#chain',history[:2]),('#clips button:has-text("白鲸赴援")',history[1:2])]:
    check("window.trace={modes:[],starts:[],cuts:[],closed:0}")
    click(selector)
    assert check("game.dataset.mode==='branch'"),check("game.dataset.mode")
    wait("game.dataset.mode==='end' && master.ended",60000)
    data=check('trace')
    assert data['modes']==['branch','blink','final','end'],data['modes']
    assert data['closed'] and len(data['starts'])==1 and data['starts'][0]>=40.25,data['starts']
    assert data['cuts']==[j['asset'].split('/')[-1] for j in expected]
    print('PASS Chrome / clips:',len(expected),'master:',round(data['starts'][0],3),'black frames:',data['closed'],flush=True)
   assert not renders and not errors,errors
   sys.exit(0)
  if '--rail' in sys.argv:
   assert page.is_visible('#nodes') and page.inner_text('#progress')=='1 / 6'
   click('#fold')
   assert not page.is_visible('#nodes') and check('!master.paused')
   page.reload(wait_until='domcontentloaded')
   wait("master.currentTime>.2 && !master.paused")
   assert page.get_attribute('#fold','aria-expanded')=='false'
   click('#fold')
   click('[data-chapter=storm]')
   wait("master.currentTime>=19 && master.currentTime<27 && !master.paused")
   assert page.get_attribute('[data-chapter=storm]','aria-current')=='step'
   assert page.is_disabled('[data-chapter=rescue]')
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking")
   assert check('master.currentTime===35.375 && master.paused')
   assert page.inner_text('#progress')=='5 / 6'
   page.wait_for_selector('#branches button:has-text("云中回声")')
   page.wait_for_timeout(480)
   shot('rail')
   click('#fork')
   assert page.is_visible('#idea') and not renders
   page.fill('#idea','白鲸')
   page.reload(wait_until='domcontentloaded')
   page.wait_for_selector('#idea')
   assert page.is_visible('#backToHold') and page.input_value('#idea')=='白鲸'
   click('#backToHold')
   assert check("game.dataset.mode==='held' && master.paused")
   page.set_viewport_size(dict(width=390,height=844))
   page.wait_for_timeout(390)
   shot('rail-mobile')
   assert check('rail.getBoundingClientRect().right<=innerWidth && rail.getBoundingClientRect().bottom<lamp.getBoundingClientRect().top')
   page.set_viewport_size(dict(width=1440,height=810))
   click('#branches button:has-text("白鲸赴援")')
   wait("game.dataset.mode==='branch' && !take.paused && take.currentTime>.35")
   assert check("master.paused && !document.querySelector('#pauseMenu').offsetWidth")
   wait("game.dataset.mode==='end' && master.ended")
   assert page.inner_text('#progress')=='6 / 6' and check("game.dataset.blacked==='true'")
   click('[data-chapter=bridge]')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>=27.5 && master.currentTime<31")
   assert not page.is_visible('#ending') and not renders and not errors,errors
   print('PASS Chrome: chapter rail, fold/reload, seek, draft, branch, blink, end, revisit; no new submission')
   sys.exit(0)
  def choose(value):
   click('#model')
   click('#modelList [value="'+value+'"]')
   assert not page.is_visible('#modelList') and check("document.querySelector('#model').value")==value
  if '--recovery' in sys.argv:
   run='d'*32
   renders.append(dict(run=run,frame=dict(src='media/cloudhold.mp4',time=39.75)))
   def recover(stage='pending',token=run):
    check("(p)=>localStorage.setItem('cloudhold.v2.progress',JSON.stringify(p))",dict(stage=stage,run=token,prompt='白鲸'))
    page.reload(wait_until='domcontentloaded')
    wait("game.dataset.mode==='rescue'||game.dataset.mode==='waiting'")
   def finish():
    click('#finish')
    wait("game.dataset.mode==='end' && master.ended")
    assert check("game.dataset.blacked==='true'") and page.is_visible('#restart')
    assert len(renders)==1 and not errors,errors
   failed=True
   recover()
   wait("game.dataset.mode==='rescue'")
   assert page.is_visible('#finish'), 'failed receipt must allow the original ending'
   wait("document.querySelector('#branches [data-status=failed]')?.disabled")
   page.wait_for_timeout(490)
   shot('failed')
   finish()
   # Old clients replaced the failed receipt id with a fresh draft.
   recover('rescue','f'*32)
   page.wait_for_selector('#finish',timeout=4000)
   failed=False
   recover()
   wait("game.dataset.mode==='waiting'")
   wait("document.querySelector('#branches [data-status=pending]')?.disabled")
   finish()
   ready=True
   click('#refresh')
   click('#replays button')
   wait("game.dataset.mode==='branch' && take.currentTime>.4")
   wait("game.dataset.mode==='end' && master.ended")
   assert len(renders)==1 and not errors,errors
   click('#restart')
   wait("game.dataset.mode==='film' && master.currentTime<5 && !master.paused")
   print('PASS Chrome: failed receipt, old draft, pending, ending, replay, restart, no new submissions')
   sys.exit(0)
  def frame_size(width,height):
   with page.expect_download() as download:click('#snap')
   import struct
   with download.value.path().open('rb') as png:
    assert struct.unpack('>II',png.read(24)[16:24])==(width,height)
  page.mouse.click(720,405)
  assert check('master.paused'),'screen click must pause the movie'
  frozen=check('master.currentTime')
  assert page.is_visible('#resume') and page.is_visible('#talk')
  frame_size(1920,1080)
  assert check('master.currentTime')==frozen
  click('#talk')
  page.keyboard.type('a b')
  assert page.input_value('#act')=='a b' and check('master.paused')
  if '--pause' in sys.argv:
   assert page.get_attribute('#model','aria-haspopup')=='listbox','use the film selector, not a native select'
   click('#model')
   assert page.locator('#modelList [role=option]').count()==4
   page.wait_for_timeout(360)
   shot('picker')
   page.keyboard.press('ArrowDown')
   page.keyboard.press('Enter')
   assert check("document.querySelector('#model').value==='gpt-6-luna'")
   page.set_viewport_size(dict(width=390,height=844))
   click('#model')
   page.wait_for_timeout(340)
   box=page.locator('#modelList').bounding_box()
   assert box['x']>=0 and box['x']+box['width']<=390 and box['y']>=0
   shot('picker-mobile')
   page.keyboard.press('Escape')
   assert page.is_visible('#prompt') and not page.is_visible('#modelList')
   page.set_viewport_size(dict(width=1440,height=810))
   choose('gpt-6.2-sol')
   click('#act')
   assert page.input_value('#act')=='a b'
   with page.expect_request('**/api/story') as req:page.keyboard.press('Enter')
   assert req.value.post_data_json['state']['model']=='gpt-6.2-sol'
   assert abs(req.value.post_data_json['state']['time']-frozen)<.02
   wait("!document.querySelector('#line').hidden")
  else:page.fill('#act','')
  page.keyboard.press('Escape')
  assert check('master.paused') and page.is_visible('#resume')
  page.mouse.click(720,405)
  wait('!master.paused && master.currentTime>'+str(frozen+.1))
  page.mouse.down()
  page.mouse.move(800,390,steps=4)
  page.mouse.up()
  assert not check('master.paused')
  page.keyboard.press('Space')
  assert check('master.paused') and page.is_visible('#resume')
  page.wait_for_timeout(330)
  shot('pause')
  click('#resume')
  wait('!master.paused')
  click('#sound')
  assert check('!master.muted && !master.paused')
  if '--full' not in sys.argv:check('master.currentTime=34.6')
  wait("game.dataset.mode==='held' && !master.seeking",90000)
  assert check("master.paused && master.currentTime===35.375")
  assert page.locator('.spot:visible').count()==3
  assert page.is_visible('#snap') and not page.is_visible('#resume')
  if '--pause' in sys.argv:
   click('#hand')
   wait("game.dataset.mode==='touch' && take.currentTime>.55")
   page.mouse.click(720,405)
   assert check("take.paused && master.paused && master.currentTime===35.375")
   frame_size(1280,720)
   page.mouse.click(720,405)
   wait('!take.paused')
   assert not errors and not renders
   print('PASS Chrome: click, space, drag, menu, screenshot 1080p/720p, dialogue timestamp, hotspot')
   sys.exit(0)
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
  assert check("document.querySelector('#model').value")=='gpt-5.4-mini'
  assert '20' in page.inner_text('#remaining')
  for option in ['gpt-6-luna','gpt-6.1-terra','gpt-6.2-sol']:
   choose(option)
   assert check("document.querySelector('#model').value")==option
  choose('gpt-5.4-mini')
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
   choose('gpt-6-luna')
   page.reload(wait_until='domcontentloaded')
   click('#talk')
   assert check("document.querySelector('#model').value")=='gpt-6-luna' and '19' in page.inner_text('#remaining')
   for i in range(19):
    page.fill('#act','试问'+str(i))
    page.keyboard.press('Enter')
    wait("!document.querySelector('#line').hidden")
   assert page.is_disabled('#send') and page.is_disabled('#act')
   assert page.inner_text('#remaining')=='余 0 次'
   choose('gpt-6.1-terra')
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
  click('#branches button:has-text("云中回声")')
  wait("game.dataset.mode==='branch' && take.currentTime>1")
  wait("game.dataset.mode==='end' && master.ended")
  click('[data-chapter=fall]')
  click('#hand')
  wait("game.dataset.mode==='touch' && take.currentTime>.4")
  check("take.currentTime=take.duration-.3")
  wait("game.dataset.mode==='held'")
  click('#resume')
  wait("game.dataset.mode==='rescue' && !master.seeking")
  assert check("master.paused && master.currentTime===39.75")
  page.keyboard.press('Escape')
  assert page.is_visible('#studio') and not renders and not page.is_visible('#finish')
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
  wait("document.querySelector('#branches [data-status=ready][title=白鲸赴援]')!=null",4000)
  wait('take.currentTime>.6')
  page.mouse.click(720,405)
  assert check('take.paused && master.paused') and page.is_visible('#resume')
  click('#resume')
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
