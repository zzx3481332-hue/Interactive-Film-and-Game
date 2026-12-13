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
   page.click('#unlock')
  page.wait_for_selector('#act',state='attached')
  check=page.evaluate
  click=page.click
  def wait(condition):
   end=time.monotonic()+(85 if remote else 30)
   while time.monotonic()<end:
    if check(condition):return
    page.wait_for_timeout(120)
   raise AssertionError((condition,errors,check('[game.dataset.mode,movie.currentTime,movie.readyState]')) )
  wait("game.dataset.edition==='six'")
  def screen(name):
   page.wait_for_timeout(660)
   page.screenshot(path=str(out/(('live-' if remote else 'local-')+name+'.jpg')),quality=87)
  def stop(i):
   wait('game.dataset.mode==="actions" && movie.paused && game.dataset.shot==="'+i+'"')
   print(i,check('[movie.currentTime,game.dataset.depth,document.querySelector("#line").innerText]'),flush=True)
   assert page.locator('#decisions button:visible').count()==2 and page.locator('#points button:visible').count()>=2
   assert check('movie.videoWidth===1920 && movie.videoHeight===1080 && movie.duration===48')
  stop('theft')
  click('[data-key=lamp]')
  assert page.is_visible('#relic') and '获得' in page.inner_text('#itemTitle')
  click('#keep')
  screen('theft')
  if '--live-text' in sys.argv or not remote:
   click('#compose')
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
   if i==3:
    page.mouse.move(740,360);page.mouse.down();page.mouse.move(570,280,steps=8);page.mouse.up()
    assert check("stage.dataset.pan!=='0,0'")
    click('#pose');click('#hat');click('[data-lens=pov]')
    assert page.get_attribute('#hat','aria-pressed')=='true'
    click('#poseBack')
    screen('bridge')
    click('#studio');page.fill('#scene','让白羽托住青年');page.click('#make .close')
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
    if i==4:assert '风帆' in page.inner_text('#decisions')
    click('#decisions button:first-child')
   if i in (1,3):
    page.wait_for_selector('#gift[open]')
    click('#acceptGift')
   if page.is_visible('#relic'):click('#keep')
   wait('game.dataset.mode==="trial"')
   click('#returnTrial')
   assert abs(check('movie.currentTime')-t)<.04
   click('#continue')
  wait("game.dataset.mode==='ending'")
  screen('ending')
  assert '万家灯火' in page.inner_text('#line')
  click('[data-step=bridge]');stop('bridge')
  click('#decisions button:last-child');click('#returnTrial')
  assert check("JSON.parse(localStorage['lotus.v1.path']).length===4")
  page.set_viewport_size(dict(width=390,height=844))
  if page.is_visible('#nodes'):click('#railToggle')
  screen('mobile')
  assert check("Array.from(document.querySelectorAll('#decisions button')).every(b=>b.getBoundingClientRect().right<=innerWidth)")
  page.reload(wait_until='domcontentloaded')
  stop('bridge')
  click('#studio');assert page.input_value('#scene')=='让白羽托住青年'
  assert not errors and not renders,(errors,renders)
  print('PASS',base,flush=True)
finally:
 for proc in [chrome,server]:
  if proc:
   proc.terminate();proc.wait(timeout=10)
 shutil.rmtree(profile,ignore_errors=True)
