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
  page.route('**/api/render',lambda r:(renders.append('unexpected'),r.abort()))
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
  prefix='hold-live-' if remote else 'hold-local-'
  def shot(name):
   page.screenshot(path=out/(prefix+name+'.jpg'),quality=90)
  frames=[]
  def held():
   wait("game.dataset.mode==='held' && master.paused && !master.seeking && master.readyState>=2")
   assert abs(check("master.currentTime")-35.375)<.01
   assert page.locator('.spot:visible').count()==3
   # Compare decoded pixels too, not just the element's playback clock.
   frames.append(check("""() => {
    const c=document.createElement('canvas')
    c.width=160;c.height=90;c.getContext('2d').drawImage(master,0,0,160,90)
    return c.toDataURL()
   }"""))
   assert frames[0]==frames[-1],len(frames)
  wait("master.currentTime>.3 && master.videoWidth===1920 && !master.paused")
  assert not page.is_visible('#eyes') and not page.is_visible('#pov')
  if '--full' not in sys.argv:click('[data-chapter=bridge]')
  wait('master.currentTime>28',timeout=90000)
  held()
  page.mouse.move(650,95)
  page.wait_for_timeout(680)
  shot('bridge')
  assert page.is_enabled('#snap'),check('[master.readyState,master.seeking]')
  click('#snap')
  wait("game.dataset.mode==='photo'")
  click('#return')
  held()
  for name in ['hand','lamp']:
   click('#'+name)
   wait("game.dataset.mode==='"+name+"'")
   page.wait_for_timeout(800)
   shot(name)
   held()
  click('#eyes')
  wait("game.dataset.mode==='eyes' && pov.dataset.ready==='true'")
  page.wait_for_timeout(800)
  shot('first')
  page.mouse.move(980,420)
  page.mouse.down()
  page.mouse.move(400,320,steps=15)
  page.mouse.up()
  page.mouse.wheel(0,-135)
  assert abs(check('Number(pov.dataset.yaw)'))>.1
  page.wait_for_timeout(300)
  shot('eyes')
  with page.expect_download() as download:click('#shutter')
  assert download.value.suggested_filename.endswith('.jpg')
  download.value.save_as(out/(prefix+'photo.jpg'))
  assert (out/(prefix+'photo.jpg')).stat().st_size>30000
  page.keyboard.press('Escape')
  held()
  assert page.inner_text('#score')=='60'
  page.keyboard.press('Enter')
  page.fill('#act','以灯引路')
  page.keyboard.press('Escape')
  click('#talk')
  assert page.input_value('#act')=='以灯引路'
  page.keyboard.press('Escape')
  click('#journal')
  assert '莲花灯' in page.inner_text('#history')
  page.keyboard.press('Escape')
  click('#fork')
  page.fill('#idea','白鲸')
  page.keyboard.press('Escape')
  page.set_viewport_size(dict(width=390,height=844))
  page.wait_for_timeout(450)
  shot('portrait')
  for el in ['#eyes','#lamp','#hand']:
   page.locator(el).click(trial=True,timeout=3000)
  page.set_viewport_size(dict(width=1440,height=810))
  click('#next')
  wait("master.currentTime>36.05 && !master.paused")
  wait('master.ended',timeout=45000)
  click('[data-chapter=fall]')
  held()
  assert page.is_enabled('#snap')
  page.reload(wait_until='domcontentloaded')
  page.wait_for_selector('#marks')
  held()
  assert page.inner_text('#score')=='60'
  assert not renders and not errors,(renders,errors)
  print('PASS Chrome CDP: 1080p / 849 / hand lamp eyes photo / 60 / draft journal branch / mobile / resume end rewind',flush=True)
finally:
 for proc in [chrome,server]:
  if proc:
   proc.terminate()
   proc.wait(timeout=10)
 shutil.rmtree(profile,ignore_errors=True)
