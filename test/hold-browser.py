"""Real Google Chrome via CDP. Use --public to forbid login on a public release."""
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
 cmd=['host.mjs','--test']
 if base=='http://127.0.0.1:19588/':cmd.append('--embedded')
 if base=='http://127.0.0.1:19587/':
  # Exercise the installed player alongside an active game without attaching to it.
  cmd=['--input-type=module','-e',"""import {createPlayer} from './host.mjs';
   import {readFileSync} from 'node:fs';
   createPlayer({root:process.cwd(),key:readFileSync('access.key','utf8').trim()}).listen(19587,'127.0.0.1')"""]
 server=subprocess.Popen([str(home/'runtime.exe'),*cmd],cwd=home)
# A separate local case for browsers which already permit audible autoplay.
allow_autoplay=not remote and '--music' in sys.argv and '--allow-autoplay' in sys.argv
policy=['--autoplay-policy=no-user-gesture-required'] if allow_autoplay else []
chrome=subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+str(profile),'--remote-debugging-port=0','--no-proxy-server',*policy,'about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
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
    frame=renders[0]['frame'],joinTime=2489/24,to='rescue',**{'from':'fall'})
  def render(r):
   renders.append(r.request.post_data_json)
   r.fulfill(status=202,json=receipt())
  page.route('**/api/render',render)
  legacy=dict(film='hold',status='ready',title='云海失重 · 云中回声',frame=dict(src='media/cloudhold.mp4',time=35.375),joinTime=35.375,asset='media/touch1.mp4')
  history=[legacy]
  if '--relay' in sys.argv:
   def current(i,label,url):
    return dict(film='hold',kind='video',run=str(i)*32,id=str(i)*32,at=i,duration=4,status='ready',title=label,
     frame=dict(src='media/cloudhold.mp4',time=103),joinTime=2489/24,asset=url)
   urls=sys.stdin.readline().strip().split(',') if '--assets' in sys.argv else ['media/touch1.mp4','media/touch2.mp4']
   if '--pair' in sys.argv:
    trunk='trunk-matched' if '--matched' in sys.argv else 'trunk'
    urls=['media/carpet.mp4','media/'+trunk+'.mp4']
    if remote:
     # Match the production byte-range contract. A synthetic 200 response
     # to a Range request makes Chromium treat the MP4 as non-seekable.
     def pair_file(route):
      data=(out/'release-115'/Path(route.request.url).name).read_bytes()
      header=route.request.headers.get('range')
      headers={'Accept-Ranges':'bytes'}
      if header:
       lo,hi=header.removeprefix('bytes=').split('-')
       start,end=int(lo),min(int(hi)+1,len(data)) if hi else len(data)
       headers['Content-Range']=f'bytes {start}-{end-1}/{len(data)}'
       data=data[start:end]
      route.fulfill(status=206 if header else 200,headers=headers,body=data,content_type='video/mp4')
     for path in urls:page.route('**/'+path,pair_file)
    else:
     # Use the player's real HTTP streaming path and private temp data.
     urls=['art/'+str(i)*32+'.mp4' for i in [1,2]]
     for url,name in zip(urls,['carpet',trunk]):
      shutil.copyfile(out/'release-115'/(name+'.mp4'),profile/'jobs'/Path(url).name)
   history=[current(2,'象鼻',urls[1]),current(1,'飞毯',urls[0])]
   history[0]['before']=history[1]['id']
  if '--rail' in sys.argv or '--seams' in sys.argv:
   history.append(dict(film='hold',kind='video',run='a'*32,status='ready',title='云海失重 · 白鲸赴援',
    frame=dict(src='media/cloudhold.mp4',time=39.75),joinTime=40.25,asset='media/touch2.mp4'))
  if '--seams' in sys.argv:
   if '--assets' in sys.argv:
    for job,asset in zip(history,sys.stdin.readline().strip().split(','),strict=True):
     job['asset']=asset
   history.append(dict(history[1],asset=None,status='failed',title='失败'))
  live_shelf='--public' in sys.argv and '--nodes' in sys.argv
  if '--balance' not in sys.argv and not live_shelf:
   page.route('**/api/branches',lambda r:r.fulfill(json={'branches':history+([receipt()] if renders else []),'balance':{'story':20,'video':6}}))
  if not remote or any(f in sys.argv for f in ['--pause','--recovery','--rail','--seams','--relay','--music','--nodes']):page.route('**/api/story',lambda r:r.fulfill(json={'line':'你是青年从莲花灯里听见的引路人。','effect':'light'}))
  page.set_viewport_size(dict(width=1440,height=810))
  if '--download' in sys.argv:
   import hashlib
   mac='--mac' in sys.argv
   target=base+('download/mac' if mac else 'download')
   if '--public' in sys.argv:
    assert not page.context.cookies(base)
    with page.expect_download() as result:
     page.evaluate('url=>location.assign(url)',target)
   else:
    page.goto(target,wait_until='domcontentloaded')
    assert page.is_visible('#code')
    page.fill('#code',Path(os.getenv('FILM_ACCESS_FILE','D:/CodexWork/Boundary-Film/runtime/access.txt')).read_text().strip())
    with page.expect_download() as result:page.click('#unlock')
   download=result.value
   assert download.suggested_filename==('CloudSanctuary-Mac.zip' if mac else 'CloudSanctuary-Setup.exe')
   def digest(file):
    with open(file,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
   assert digest(download.path())==digest(out/download.suggested_filename)
   print('PASS Chrome:', 'public' if '--public' in sys.argv else 'gated','download, SHA-256 matches local installer')
   download.delete()
   sys.exit(0)
  if '--installed' in sys.argv:
   assert server.poll() is None, 'test host exited; close the other player or use 127.0.0.1:19587'
  if '--frame' in sys.argv:
   page.add_init_script("""document.addEventListener('readystatechange',()=>document.documentElement?.setAttribute('data-desktop',''))
   window.chrome.webview=new EventTarget()
   chrome.webview.postMessage=data=>{
    (window.frameCalls??=[]).push(data)
    chrome.webview.dispatchEvent(new MessageEvent('message',{data}))
   }""")
  if '--public' in sys.argv:assert not page.context.cookies(base)
  page.goto(base,wait_until='domcontentloaded')
  if '--public' in sys.argv:
   assert not page.locator('#code').count(),'trial code still required'
   assert not any(c['name']=='boundary_session' for c in page.context.cookies(base))
  elif remote and page.locator('#code').count():
   page.fill('#code',Path(os.getenv('FILM_ACCESS_FILE','D:/CodexWork/Boundary-Film/runtime/access.txt')).read_text().strip())
   page.click('#unlock')
   page.wait_for_selector('#code',state='detached')
  # Unlocking navigates again. The login box may disappear before game CSS
  # and the JS module have finished loading on a slow connection.
  page.wait_for_selector('#startGame:enabled',state='visible')
  page.wait_for_selector('#rail',state='hidden')
  assert page.locator('#master').count()==1,page.title()
  def wait(condition,timeout=65000 if remote else 22000):
   end=time.monotonic()+timeout/1000
   while time.monotonic()<end:
    if page.evaluate(condition):return
    page.wait_for_timeout(75)
   raise AssertionError((condition,page.evaluate('[game.dataset.mode,master.currentTime,master.readyState]')))
  click=page.click
  check=page.evaluate
  prefix='rescue-installed-' if '--installed' in sys.argv else 'rescue-live-' if remote else 'rescue-local-'
  def shot(name):
   page.screenshot(path=out/(prefix+name+'.jpg'),quality=90)
  assert page.is_visible('#startGame') and not page.is_visible('#rail'), 'expected the title screen before playback'
  if '--frame' in sys.argv:
   click('#full')
   assert check("window.frameCalls?.join()==='fullscreen' && !document.fullscreenElement")
   page.keyboard.press('Escape')
   assert check("frameCalls.join()==='fullscreen,windowed' && master.paused")
   print('PASS Chrome installed-window message contract, no browser fullscreen')
   sys.exit(0)
  if '--start-default' in sys.argv:
   assert '--installed' in sys.argv
   def reopen():
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('#startGame:enabled')
    return page.inner_text('#startGame').strip()
   def opening():
    wait("game.dataset.mode==='film' && !master.paused && master.currentTime>.2",6000)
    assert check('master.currentTime<2')
   assert page.inner_text('#startGame').strip()=='开始游戏'
   click('#startGame')
   opening()
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking")
   assert reopen()=='继续游戏'
   reel=check("localStorage.getItem('cloudhold.v2.reel')")
   old=check("JSON.parse(localStorage.getItem('cloudhold.v2.progress'))")
   assert old['stage']=='held'
   old.pop('packageVersion',None)
   for index in range(3):
    if index:old['packageVersion']='0.9.9'
    check("p=>localStorage.setItem('cloudhold.v2.progress',JSON.stringify(p))",old)
    assert reopen()=='开始游戏','old chapter is still the default after an upgrade'
    assert reopen()=='开始游戏' and page.inner_text('#fromStart').strip()=='继续游戏'
    if index==2:
     click('#fromStart')
     wait("game.dataset.mode==='held' && !master.seeking",6000)
     assert reopen()=='继续游戏'
     break
    if index:page.keyboard.press('Enter')
    else:click('#startGame')
    opening()
    click('[data-chapter=fall]')
    wait("game.dataset.mode==='held' && !master.seeking")
    assert reopen()=='继续游戏' and page.inner_text('#fromStart').strip()=='从头开始'
    click('#startGame')
    wait("game.dataset.mode==='held' && !master.seeking",6000)
    assert reopen()=='继续游戏'
   assert reel and reel==check("localStorage.getItem('cloudhold.v2.reel')")
   assert not errors and not renders,errors
   print('PASS Chrome: first play, legacy and versioned chapter 5 upgrade, click and Enter from opening, same-release resume and optional old save, reel preserved')
   sys.exit(0)
  if '--music' in sys.argv:
   assert page.locator('audio#titleMusic[loop]').count()==1, 'missing looping title music'
   playing='!titleMusic.paused && !titleMusic.muted && titleMusic.currentTime>.15 && titleMusic.volume===.45'
   wait('!titleMusic.paused || sound.title==="开启声音"')
   blocked=check('titleMusic.paused')
   if allow_autoplay:assert not blocked, 'expected autoplay without a click in the opt-in profile'
   if blocked:page.mouse.click(75,240)
   wait(playing)
   assert check('Math.abs(titleMusic.duration-160)<.15 && master.paused && !master.muted')
   check('titleMusic.currentTime=titleMusic.duration-.35')
   wait('!titleMusic.seeking && titleMusic.currentTime<2 && '+playing)
   click('#sound')
   assert check('titleMusic.paused && master.muted')
   page.reload(wait_until='domcontentloaded')
   page.wait_for_selector('#startGame:enabled')
   page.mouse.click(75,240)
   assert check('master.muted && titleMusic.paused && sound.title==="开启声音"')
   click('#sound')
   wait(playing)
   check("""window.fade=[]
   titleMusic.addEventListener('volumechange',()=>fade.push([performance.now(),titleMusic.volume]))""")
   click('#startGame')
   wait('!master.paused && master.currentTime>.7 && titleMusic.paused')
   assert check('!master.muted && titleMusic.currentTime===0 && titleMusic.volume===0')
   assert check('fade.some(([,v])=>v>0 && v<.45) && fade.at(-1)[0]-fade[0][0]>250'),check('fade')
   wait('master.currentTime>1.1')
   page.reload(wait_until='domcontentloaded')
   page.wait_for_selector('#startGame:enabled')
   assert page.inner_text('#startGame').strip()=='继续游戏' and check('!master.muted')
   wait('!titleMusic.paused || sound.title==="开启声音"')
   resumed_auto=check('!titleMusic.paused')
   if not resumed_auto:click('#sound')
   wait(playing)
   click('#startGame')
   wait('!master.paused && master.currentTime>1 && titleMusic.paused && titleMusic.volume===0')
   page.keyboard.press('Space')
   assert check('master.paused && titleMusic.paused') and not errors and not renders,errors
   click('#sound')
   page.reload(wait_until='domcontentloaded')
   page.wait_for_selector('#startGame:enabled')
   assert check('master.muted && titleMusic.paused')
   click('#fromStart')
   wait('!master.paused && master.currentTime>.3')
   assert check('master.muted && titleMusic.paused && master.currentTime<2') and not errors and not renders,errors
   print('PASS Chrome: 160s track, loop, 45%, mute memory, fade, resume, muted restart. First play:', 'click' if blocked else 'automatic', 'autoplay after reload:',resumed_auto)
   sys.exit(0)
  if '--title' in sys.argv:
   wait('document.querySelector("#gameName img")?.naturalWidth===2172')
   assert check("document.querySelector('link[rel=icon]').href.endsWith('/media/city-icon.png')")
   def verify_logo():
    assert page.inner_text('#gameNameZh')=='云海圣城'
    # Measure on one compositor frame while the title enters.
    rect,zh,button=check("""['gameName','gameNameZh','startGame'].map(id=>
     document.getElementById(id).getBoundingClientRect().toJSON())""")
    assert zh['height']>0 and zh['y']>=rect['y']+rect['height']-1
    assert zh['y']+zh['height']<button['y']
    assert abs(zh['x']+zh['width']/2-page.viewport_size['width']/2)<1
    assert rect['x']>=0 and rect['y']>=0 and rect['width']>200
    assert rect['x']+rect['width']<=page.viewport_size['width']
    assert rect['y']+rect['height']<button['y']
   verify_logo()
   assert check('sound.getBoundingClientRect().top<60 && sound.getBoundingClientRect().right>innerWidth-110')
   wait('vista.videoWidth===1920 && !vista.paused && vista.currentTime>.2')
   assert check('vista.muted && vista.loop && vista.playsInline && Math.abs(vista.duration-15)<.01')
   check('vista.currentTime=14.7')
   wait('!vista.seeking && vista.currentTime<1.5 && !vista.paused')
   assert page.inner_text('#startGame').strip()=='开始游戏'
   assert page.locator('#controls button:visible').count()==2
   page.wait_for_timeout(1400)
   assert check("master.currentTime===0 && master.paused && !document.querySelector(`#lids`)")
   page.screenshot(path=out/(prefix+'title.png'))
   for w,h in [(390,844),(844,390)]:
    page.set_viewport_size(dict(width=w,height=h))
    page.wait_for_timeout(350)
    verify_logo()
    shot('title-'+str(w))
    assert check("startGame.getBoundingClientRect().bottom<innerHeight && startGame.getBoundingClientRect().top>0")
   page.set_viewport_size(dict(width=1440,height=810))
   page.mouse.click(75,240)
   click('#sound')
   assert check('master.muted && titleMusic.paused')
   click('#sound')
   assert check('!master.muted && master.paused')
   click('#full')
   wait('!!document.fullscreenElement')
   click('#full')
   wait('!document.fullscreenElement')
   page.focus('#startGame')
   page.keyboard.press('Enter')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>.5")
   assert check('!master.muted && !document.querySelector(`#lids`)')
   assert check('vista.paused && !vista.hasAttribute("src") && vista.readyState===0 && vista.networkState===0'), check('[vista.paused,vista.readyState,vista.networkState]')
   click('[data-chapter=storm]')
   wait("master.currentTime>82.5 && !master.seeking")
   page.keyboard.press('Space')
   saved=check('master.currentTime')
   page.reload(wait_until='domcontentloaded')
   page.wait_for_selector('#startGame:enabled')
   assert page.inner_text('#startGame').strip()=='继续游戏'
   assert check('master.paused') and '南迪踏云' in page.inner_text('#titleScreen')
   page.wait_for_timeout(1150)
   shot('title-resume')
   click('#startGame')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>82")
   assert abs(check('master.currentTime')-saved)<.65
   page.reload(wait_until='domcontentloaded')
   click('#fromStart')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>.3")
   assert check('master.currentTime<2 && !document.querySelector(`#lids`)') and not errors and not renders,errors
   print('PASS Chrome title, portrait + landscape, sound, fullscreen, keyboard, continue at',round(saved,2),'and new game')
   sys.exit(0)
  click('#startGame')
  wait('master.currentTime>.3 && !master.paused')
  assert page.locator('#patience,#scene,#choices,#extras,#next').count()==0
  assert page.locator('#controls button:visible').count()==2
  assert page.is_visible('#rail'), 'restore the chapter and branch rail'
  assert page.locator('#rail [data-chapter]').all_text_contents()==['神殿盗灯','飞象追风','南迪踏云','断桥凝时','云海失重','金翼归城']
  def gesture(name):
   box=page.locator('#'+name).bounding_box()
   x,y=box['x']+box['width']/2,box['y']+box['height']/2
   page.mouse.move(x,y)
   page.mouse.down()
   if name=='lamp':page.wait_for_timeout(810)
   if name=='eyes':page.mouse.move(x-48,y+12,steps=8)
   page.mouse.up()
  if '--score' in sys.argv:
   assert '1215-mix1' in check('master.currentSrc')
   check("""async()=>{
    const ctx=new AudioContext(), analyser=ctx.createAnalyser()
    ctx.createMediaElementSource(master).connect(analyser).connect(ctx.destination)
    const data=new Float32Array(analyser.fftSize)
    window.level=()=>{analyser.getFloatTimeDomainData(data);return Math.max(...data.map(Math.abs))}
    await ctx.resume()
   }""")
   def quiet():
    wait('master.paused && !master.seeking && level()===0')
    position=check('master.currentTime')
    page.wait_for_timeout(240)
    assert check('master.paused && level()===0') and check('master.currentTime')==position
   wait("!master.muted && !master.paused && level()>.002")
   page.mouse.click(720,405)
   quiet()
   page.keyboard.press('Space')
   wait('!master.paused && level()>.002')
   page.keyboard.press('Space')
   quiet()
   click('#resume')
   check('master.currentTime=100.2')
   wait("game.dataset.mode==='held'")
   quiet()
   assert check('master.currentTime')==100.75
   gesture('hand')
   wait("game.dataset.mode==='touch' && !take.paused")
   quiet()
   check('take.currentTime=take.duration-.15')
   wait("game.dataset.mode==='held'")
   quiet()
   click('#resume')
   wait('!master.paused && master.currentTime>100.8 && level()>.002')
   wait("game.dataset.mode==='rescue'")
   quiet()
   page.mouse.click(71,372)
   wait("game.dataset.mode==='final' && master.currentTime>104.5 && level()>.002")
   assert not renders and not errors,errors
   print('PASS Chrome: main PCM, click/space pause, held, touch, fall, form silence and final audio')
   sys.exit(0)
  if '--nodes' in sys.argv:
   check("master.currentTime=100.15")
   wait("game.dataset.mode==='held' && master.paused && !master.seeking")
   assert check('master.currentTime===100.75 && !document.getElementById("lids")')
   wait('document.querySelectorAll(".spot video").length===3 && [...document.querySelectorAll(".spot video")].every(v=>v.readyState>=2)')
   shot('nodes')
   for w,h in [(390,844),(812,375),(1440,810)]:
    page.set_viewport_size(dict(width=w,height=h))
    page.wait_for_timeout(300)
    hits=check("""[...marks.querySelectorAll('button')].map(b=>{
     const r=b.getBoundingClientRect()
     const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return target.closest('button')?.id||target.id
    })""")
    assert hits==['lamp','hand','eyes'],(w,h,hits)
    if w==390:shot('nodes-portrait')
   for name in ('lamp','eyes'):
    click('#'+name)
    assert check("game.dataset.mode==='held'")
   click('#lamp',delay=100)
   assert check("game.dataset.mode==='held'")
   box=page.locator('#hand').bounding_box()
   page.mouse.move(box['x']+20,box['y']+20)
   page.mouse.down()
   page.mouse.move(box['x']+50,box['y']+20,steps=5)
   page.mouse.up()
   assert check("game.dataset.mode==='held'")
   for name,i,duration in [('lamp',2,12),('hand',1,10),('eyes',3,10)]:
    gesture(name)
    wait("game.dataset.mode==='touch' && take.currentTime>.4 && !take.paused")
    assert check("take.currentSrc.includes('touch%d.mp4') && Math.abs(take.duration-%d)<.12"%(i,duration))
    if name=='eyes':assert check("take.currentSrc.endsWith('touch3.mp4?v=0e2b187a') && take.videoWidth===1920 && take.videoHeight===1080")
    if name=='eyes':assert check("spoken.hidden && !spoken.textContent")
    else:
     cues={'hand':[(71,''),(72,'你在挠痒痒吗？'),(89,''),(140,'嘿！'),(159,'别躲呀！'),(196,'原来你也怕痒啊！')],
           'lamp':[(18,'看！'),(24,''),(74,'这就是我拼了性命要抢夺的这个油灯。'),(134,''),(162,'它……'),(185,'永远都不会熄灭。')]}
     check("take.pause()")
     for frame,line in cues[name]:
      check("take.currentTime="+str((frame+.25)/24))
      wait("!take.seeking && spoken.textContent==="+json.dumps(line))
      assert page.is_visible('#spoken')==bool(line)
     assert check("getComputedStyle(spoken).font===getComputedStyle(document.getElementById('line')).font")
    shot('nodes-'+name)
    check("take.currentTime=take.duration-.25;take.play()")
    wait("spoken.hidden && !spoken.textContent")
    wait("game.dataset.mode==='held' && !master.seeking")
    assert check('master.currentTime===100.75 && master.paused')
   click('#resume')
   wait("game.dataset.mode==='rescue' && !master.seeking")
   assert check('master.currentTime===103 && master.paused')
   shot('nodes-form')
   page.mouse.click(71,372)
   wait("game.dataset.mode==='final' && master.currentTime>104.6")
   shot('nodes-flight')
   # onended enters the end screen before the last reel request finishes.
   with page.expect_response('**/api/branches') as shelf:
    wait("game.dataset.mode==='end' && master.ended")
   assert shelf.value.status==200 and isinstance(shelf.value.json()['branches'],list)
   if live_shelf:
    assert shelf.value.json()=={'branches':[]}
    print('PASS Chrome: fresh profile, no login, live empty reel')
   assert not errors and not renders,errors
   print('PASS Chrome: new nodes, wrong gestures rejected, all takes, same frame, rescue, original ending')
   sys.exit(0)
  if '--skip-hold' in sys.argv:
   assert not page.is_visible('#skipHold')
   check('master.currentTime=100.15')
   wait("game.dataset.mode==='held' && !master.seeking && master.readyState>=2")
   assert check("master.paused && master.currentTime===100.75")
   assert page.is_visible('#skipHold'), 'Skipping must be possible before playing any memory'
   assert page.inner_text('#skipHold').strip()=='跳过凝时'
   assert page.locator('#skipHold svg').count()==1 and page.locator('.spot:visible').count()==3
   page.wait_for_timeout(350)
   shot('skip-hold')
   page.set_viewport_size(dict(width=390,height=844))
   page.wait_for_timeout(300)
   assert check("pauseMenu.getBoundingClientRect().right<=innerWidth && pauseMenu.getBoundingClientRect().bottom<controls.getBoundingClientRect().top")
   shot('skip-hold-mobile')
   click('#talk')
   page.keyboard.type('A B')
   assert page.input_value('#act')=='A B' and check('master.paused')
   page.keyboard.press('Escape')
   click('#skipHold')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>100.78")
   assert check("master.currentTime<102.1 && marks.hidden && take.paused && pauseMenu.hidden")
   saved=check("JSON.parse(localStorage.getItem('cloudhold.v2.progress'))")
   assert saved['stage']=='intro' and saved['touched'] and 100.75<=saved['time']<102.1
   page.reload(wait_until='domcontentloaded')
   click('#startGame')
   # A seek reports the saved time before its first frame has been decoded.
   wait("game.dataset.mode==='film' && !master.paused && !master.seeking && master.readyState>=2 && master.currentTime>"+str(saved['time']+.15))
   page.set_viewport_size(dict(width=1440,height=810))
   page.keyboard.press('Space')
   assert page.is_visible('#resume') and not page.is_visible('#skipHold')
   if not page.is_visible('#nodes'):click('#fold')
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking")
   assert page.is_visible('#skipHold')
   page.keyboard.press('Space')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>100.78")
   assert check('master.currentTime<102.1 && take.paused')
   wait("game.dataset.mode==='rescue' && !master.seeking")
   assert check("master.paused && master.currentTime===103") and page.is_visible('#idea')
   assert not renders and not errors,errors
   print('PASS Chrome: optional hold, click / Space, typing, resume, revisit, rescue at 103s, no render')
   sys.exit(0)
  if '--slider' in sys.argv:
   click('[data-chapter=fall]')
   click('#hand')
   wait("game.dataset.mode==='touch' && take.currentTime>.3")
   check("take.currentTime=take.duration-.25")
   wait("game.dataset.mode==='held'")
   click('#resume')
   wait("game.dataset.mode==='rescue' && !master.seeking")
   page.wait_for_timeout(450)
   assert page.is_visible('#skipHint') and '表单外' in page.inner_text('#skipHint')
   assert page.input_value('#seconds')=='4'
   bar=page.locator('#seconds').bounding_box()
   page.mouse.move(bar['x']+10,bar['y']+bar['height']/2)
   page.mouse.down()
   page.mouse.move(1420,bar['y']+bar['height']/2,steps=12)
   page.mouse.up()
   assert page.input_value('#seconds')=='30' and page.is_visible('#panel')
   page.locator('#seconds').press('ArrowLeft')
   assert '29 秒' in page.inner_text('#secondsLabel')
   page.fill('#idea','白鲸')
   shot('duration')
   page.reload(wait_until='domcontentloaded')
   click('#startGame')
   page.wait_for_selector('#idea')
   assert page.input_value('#seconds')=='29'
   click('#generate')
   assert '29 秒' in page.inner_text('#status') and page.is_disabled('#seconds')
   page.mouse.click(60,370)
   wait("game.dataset.mode==='final' && !master.paused")
   assert not renders and not page.is_visible('#panel')
   click('#fork')
   page.fill('#idea','金鹰')
   page.locator('#seconds').press('End')
   click('#generate')
   click('#confirm')
   wait("game.dataset.mode==='waiting'")
   assert '后台' in page.inner_text('#skipHint') and renders[0]['duration']==30
   page.wait_for_timeout(440)
   page.mouse.click(1400,340)
   ready=True
   wait("game.dataset.mode==='end' && master.ended")
   assert len(renders)==1 and not errors,errors
   print('PASS Chrome: slider drag, keyboard, draft, outside skip before and after simulated confirmation')
   sys.exit(0)
  if '--balance' in sys.argv:
   assert check('document.documentElement.hasAttribute("data-desktop")')
   click('#fork')
   wait('cost.textContent.includes("本机剩余")',12000)
   if '--fresh-device' in sys.argv:
    assert check('remaining.textContent.includes("20") && cost.textContent.includes("6")')
   print('Connected:',page.inner_text('#cost'),flush=True)
   page.route('**/api/branches',lambda r:r.fulfill(json={'branches':[],'balance':{'story':0,'video':0}}))
   page.reload(wait_until='domcontentloaded')
   click('#startGame')
   wait('!finish.hidden && generate.disabled')
   assert '用完' in page.inner_text('#status')
   click('#finish')
   wait("game.dataset.mode==='end' && master.ended")
   assert not renders and not errors,errors
   print('PASS: installed real quota read, simulated exhaustion, free ending')
   sys.exit(0)
  if '--relay' in sys.argv:
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking && !chain.hidden")
   check("""()=>{
    window.cuts=[];window.joins=[]
    game.addEventListener('playing',e=>{
     if(e.target.id==='take')cuts.push([e.target.currentTime,standby.currentTime,document.querySelector('#clips [aria-current]')?.title])
    },true)
    master.addEventListener('play',()=>joins.push(master.currentTime))
   }""")
   click('#clips button:has-text("象鼻")' if '--pair' in sys.argv else '#chain')
   wait('cuts.length>=2',28000)
   cuts=check('cuts')
   assert [c[2] for c in cuts[:2]]==['象鼻','飞毯'],cuts
   assert 0<=cuts[1][0]<.12,cuts
   if '--pair' in sys.argv: assert 4.0<=cuts[1][1]<4.1,cuts
   wait("game.dataset.mode==='end' && master.ended",40000)
   starts=check('joins')
   assert len(starts)==1 and abs(starts[0]-2489/24)<.08,starts
   assert not renders and not errors,errors
   print('PASS Chrome / relay:',cuts,'main:',starts)
   sys.exit(0)
  if '--seams' in sys.argv:
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking")
   check("""()=>{
    window.clearTrace=()=>window.trace={modes:[],starts:[],cuts:[],finished:[]}
    clearTrace()
    new MutationObserver(()=>trace.modes.push(game.dataset.mode)).observe(game,{attributes:true,attributeFilter:['data-mode']})
    // 'playing' fires again after buffering. Count real starts and verify
    // that each clip also reaches its own end, in the requested order.
    master.addEventListener('play',()=>trace.starts.push(master.currentTime))
    game.addEventListener('play',e=>{if(e.target.id==='take')trace.cuts.push(e.target.src.split('/').pop())},true)
    game.addEventListener('ended',e=>{if(e.target.id==='take')trace.finished.push(e.target.currentSrc.split('/').pop())},true)
    if(document.getElementById('lids'))throw Error('unexpected simulated blink')
   }""")
   for selector,expected in [('#chain',history[:2]),('#clips button:has-text("云中回声")',history[:1]),('#clips button:has-text("白鲸赴援")',history[1:2])]:
    check("clearTrace()")
    click(selector)
    assert check("game.dataset.mode==='branch'"),check("game.dataset.mode")
    wait("game.dataset.mode==='end' && master.ended",60000)
    data=check('trace')
    assert data['modes']==['branch','final','end'],data['modes']
    assert len(data['starts'])==1 and abs(data['starts'][0]-2489/24)<.08,data['starts']
    names=[j['asset'].split('/')[-1] for j in expected]
    for key in ('cuts','finished'):
     assert data[key]==names,(key,[names.index(c) if c in names else '?' for c in data[key]])
    print('PASS Chrome / clips:',len(expected),'master:',round(data['starts'][0],3),'original film',flush=True)
   assert not renders and not errors,errors
   sys.exit(0)
  if '--rail' in sys.argv:
   assert page.is_visible('#nodes') and page.inner_text('#progress')=='1 / 6'
   click('#fold')
   assert not page.is_visible('#nodes') and check('!master.paused')
   page.reload(wait_until='domcontentloaded')
   click('#startGame')
   wait("master.currentTime>.2 && !master.paused")
   assert page.get_attribute('#fold','aria-expanded')=='false'
   click('#fold')
   click('[data-chapter=storm]')
   wait("master.currentTime>=82 && master.currentTime<90 && !master.paused")
   assert page.get_attribute('[data-chapter=storm]','aria-current')=='step'
   assert page.is_disabled('[data-chapter=rescue]')
   click('[data-chapter=fall]')
   wait("game.dataset.mode==='held' && !master.seeking")
   assert check('master.currentTime===100.75 && master.paused')
   assert page.inner_text('#progress')=='5 / 6'
   page.wait_for_selector('#branches button:has-text("云中回声")')
   page.wait_for_timeout(480)
   shot('rail')
   click('#fork')
   assert page.is_visible('#idea') and not renders
   page.fill('#idea','白鲸')
   page.reload(wait_until='domcontentloaded')
   click('#startGame')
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
   assert page.inner_text('#progress')=='6 / 6' and check("!document.getElementById('lids')")
   click('[data-chapter=bridge]')
   wait("game.dataset.mode==='film' && !master.paused && master.currentTime>=91 && master.currentTime<97")
   assert not page.is_visible('#ending') and not renders and not errors,errors
   print('PASS Chrome: chapter rail, fold/reload, seek, draft, branch, native cut, end, revisit; no new submission')
   sys.exit(0)
  def choose(value):
   click('#model')
   click('#modelList [value="'+value+'"]')
   assert not page.is_visible('#modelList') and check("document.querySelector('#model').value")==value
  if '--recovery' in sys.argv:
   run='d'*32
   renders.append(dict(run=run,frame=dict(src='media/cloudhold.mp4',time=103)))
   def recover(stage='pending',token=run):
    # Stop the outgoing movie before seeding an unrelated legacy save.
    if check("game.dataset.mode==='film'"):click('[data-chapter=fall]')
    check("(p)=>localStorage.setItem('cloudhold.v2.progress',JSON.stringify(p))",dict(stage=stage,run=token,prompt='白鲸'))
    page.reload(wait_until='domcontentloaded')
    assert page.inner_text('#startGame').strip()=='继续游戏'
    click('#startGame')
    wait("game.dataset.mode==='rescue'||game.dataset.mode==='waiting'")
   def finish():
    click('#finish')
    wait("game.dataset.mode==='end' && master.ended")
    assert check("!document.getElementById('lids')") and page.is_visible('#restart')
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
  assert check('master.muted && !master.paused')
  click('#sound')
  assert check('!master.muted && !master.paused')
  if '--full' not in sys.argv:check('master.currentTime=100.05')
  wait("game.dataset.mode==='held' && !master.seeking",145000)
  assert check("master.paused && master.currentTime===100.75")
  assert page.locator('.spot:visible').count()==3
  assert page.is_visible('#snap') and not page.is_visible('#resume')
  if '--pause' in sys.argv:
   click('#hand')
   wait("game.dataset.mode==='touch' && take.currentTime>.55")
   page.mouse.click(720,405)
   assert check("take.paused && master.paused && master.currentTime===100.75")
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
   assert check("game.dataset.mode==='held' && master.currentTime===100.75")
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
   click('#startGame')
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
   assert check('!master.muted && titleMusic.paused')
  if page.is_visible('#closeTalk'):click('#closeTalk')
  for name,i in [('hand',1),('lamp',2),('eyes',3)]:
   gesture(name)
   wait("game.dataset.mode==='touch' && !take.paused && take.currentTime>.45")
   assert check("take.currentSrc.includes('touch%d.mp4') && !take.muted"%i)
   assert check("Math.abs(take.duration-%d)<.1"%[10,12,10][i-1])
   wait("take.currentTime>2")
   shot(name)
   wait("game.dataset.mode==='held'")
   assert check("master.paused && master.currentTime===100.75")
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
  assert check("master.paused && master.currentTime===103")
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
  click('#startGame')
  page.wait_for_selector('#idea')
  assert page.input_value('#idea')=='白鲸'
  click('#generate')
  assert not renders
  click('#confirm')
  wait("game.dataset.mode==='waiting'")
  assert len(renders)==1 and renders[0]['frame']['time']==103 and renders[0]['confirm']
  page.reload(wait_until='domcontentloaded')
  click('#startGame')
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
  wait("game.dataset.mode==='final'")
  wait("master.currentTime>104.05")
  shot('native-cut')
  wait("game.dataset.mode==='end'")
  assert len(renders)==1 and not errors,(len(renders),errors)
  assert check("!document.getElementById('lids') && master.ended")
  shot('end')
  check("localStorage.setItem('cloudhold.v2.progress',JSON.stringify({stage:'rescue',run:'e'.repeat(32)}))")
  page.reload(wait_until='domcontentloaded')
  click('#startGame')
  click('#saved button')
  wait("game.dataset.mode==='branch' && !take.paused")
  wait("game.dataset.mode==='final' && !master.paused && master.currentTime>104.6")
  wait("master.currentTime>107.3")
  page.keyboard.press('Space')
  assert check("master.paused && master.videoWidth===1920 && master.videoHeight===1080")
  shot('smile')
  page.keyboard.press('Space')
  wait("game.dataset.mode==='end'")
  assert len(renders)==1 and not errors
  print('PASS Chrome / three real interactions / narrator / gate / simulated generation & reload / original cut / ending',flush=True)
finally:
 for proc in [chrome,server]:
  if proc:
   proc.terminate()
   proc.wait(timeout=10)
 shutil.rmtree(profile,ignore_errors=True)
