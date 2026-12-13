"""Exercise only the actual Google Chrome binary via CDP; never submit paid art automatically."""
import sys, os, subprocess, time, tempfile, json, urllib.request, pathlib, shutil
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
base=sys.argv[1] if len(sys.argv)>1 and not sys.argv[1].startswith("--") else 'http://127.0.0.1:19571/'
shots=root/'.impeccable/review'
shots.mkdir(exist_ok=True,parents=True)
profile=tempfile.mkdtemp(prefix='boundary-cdp-')
proc=subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--user-data-dir='+profile,'--remote-debugging-port=0','--headless=new','--no-first-run','--no-default-browser-check','--no-proxy-server','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(100):
  f=pathlib.Path(profile)/'DevToolsActivePort'
  if f.exists():break
  time.sleep(.1)
 with sync_playwright() as p:
  b=p.chromium.connect_over_cdp('http://127.0.0.1:'+f.read_text().splitlines()[0])
  c=b.contexts[0];page=c.new_page()
  page.set_default_timeout(35000)
  errors=[]
  renders=[]
  def stop_render(route):
   renders.append('unexpected request')
   route.abort()
  page.route('**/api/render',stop_render)
  def until(expression,seconds=32):
   stop=time.monotonic()+(max(65,seconds) if base.startswith('https:') else seconds)
   while time.monotonic()<stop:
    if page.evaluate(expression):return
    page.wait_for_timeout(150)
   raise AssertionError((expression, errors, page.locator('body').inner_text()[:400]))
  page.on('console',lambda m:print(m.text[:150]) if 'GL_' in m.text else None)
  page.on('pageerror',lambda err:errors.append(str(err)))
  page.set_viewport_size(dict(width=1440,height=900))
  page.goto(base+('?film=boundary' if '--cloud' not in sys.argv else ''),wait_until='domcontentloaded')
  if base.startswith('https:'):
   code=(root/'runtime'/'access.txt').read_text().strip()
   page.locator('#code').fill(code)
   page.locator('#unlock').click()
  page.wait_for_selector('#act',state='attached')
  until('document.querySelector("#movie").readyState>=2')
  if '--cloud' in sys.argv:
   if '--live-text' not in sys.argv:page.route('**/api/story',lambda r:r.fulfill(json={'line':'飞象用白翼托住青年。','effect':'wing','visual':'白翼接住他'}))
   until('game.dataset.mode==="actions" && movie.paused && Math.abs(movie.currentTime-11.25)<.03',35)
   def frame():
    return page.evaluate('[movie.currentSrc,movie.currentTime,movie.paused]')
   origin=frame()
   version=os.environ.get('CLOUD_FILM_VERSION','rig1')
   assert 'sanctuary.mp4?v='+version in origin[0],origin
   assert page.evaluate('movie.videoWidth===1920 && movie.videoHeight===1080')
   assert page.is_visible('#nodes') and page.locator('.stop[aria-current=step]').inner_text().startswith('断桥')
   page.screenshot(path=str(shots/'sanctuary.png'))
   page.click('#nodes .branch')
   assert '白翼' in page.inner_text('#thread')
   page.click('#watch');until('trialFilm.currentTime>.1')
   assert page.evaluate("version=>trialFilm.currentSrc.includes('whitewing.mp4?v='+version) && trialFilm.videoWidth===1920",version)
   until('game.dataset.mode==="actions"')
   assert frame()==origin
   page.click('[data-key="lamp"]')
   page.wait_for_selector('#relic[open]')
   assert page.is_visible('#artifact')
   until("artifact.width>0 && artifact.getContext('webgl2')!==null")
   page.mouse.move(685,435);page.mouse.down();page.mouse.move(858,475,steps=6);page.mouse.up()
   page.screenshot(path=str(shots/'relic.png'))
   page.click('#keep')
   until('game.dataset.mode==="trial"')
   until('game.dataset.mode==="actions"')
   assert frame()==origin
   for target in ['hero']:
    page.click('[data-key="'+target+'"]')
    until('game.dataset.mode==="trial"')
    until('game.dataset.mode==="actions"')
    assert frame()==origin
   page.click('#compose');page.fill('#act','让飞象接住他');page.click('#send')
   until('game.dataset.mode==="trial"')
   if '--live-text' in sys.argv:
    assert page.inner_text('#change')=='AI 预演',page.inner_text('#change')
    print('Live text: server director response reached the trial',flush=True)
   page.click('#returnTrial')
   assert frame()==origin
   page.click('#journal')
   assert page.locator('#events button').count()==3
   page.keyboard.press('Escape')
   page.click('#pose');page.click('#hat')
   page.mouse.click(740,280)
   page.click('[data-lens=pov]')
   page.mouse.move(1160,525);page.mouse.down();page.mouse.move(780,350,steps=7);page.mouse.up()
   pan=page.get_attribute('#stage','data-pan')
   assert pan and pan!='0,0'
   page.wait_for_timeout(620)
   page.screenshot(path=str(shots/'sky-pov.png'))
   with page.expect_download() as dl:page.click('#shutter')
   dl.value.save_as(shots/'sky-photo.png')
   until('game.dataset.mode==="actions"')
   assert frame()==origin
   page.click('#fork')
   assert 'AnyFast' not in page.inner_text('body') and not page.is_visible('#modelTip')
   assert '断桥' in page.inner_text('#guide')
   page.fill('#scene','用红巾借风')
   if base.startswith('https:'):
    page.click('#createVid');page.wait_for_selector('#confirm[open]');page.click('#cancel')
   page.keyboard.press('Escape')
   page.click('#studio');assert page.input_value('#scene')=='用红巾借风'
   page.keyboard.press('Escape')
   for w,h,name in [(390,844,'sky-mobile'),(844,390,'sky-wide')]:
    page.set_viewport_size(dict(width=w,height=h));page.wait_for_timeout(500)
    page.screenshot(path=str(shots/(name+'.png')))
   page.set_viewport_size(dict(width=1440,height=900))
   page.click('.stop [data-step="theft"]')
   until('movie.currentTime<3.5 && movie.paused && game.dataset.mode==="actions"')
   page.click('.stop [data-step="bridge"]')
   until('movie.currentTime===11.25 && movie.paused && game.dataset.mode==="actions"')
   page.click('#continue')
   until('movie.currentTime>11.5 && !movie.paused')
   until('movie.ended && game.dataset.mode==="ending"',22)
   assert not renders and not errors,(renders,errors)
   print('Cloud City PASS',b.version,base,origin,'three trials, framing, drafts, ending; no render;', 'live text' if '--live-text' in sys.argv else 'simulated text')
   b.close();sys.exit(0)
  until("document.querySelector('#movie').currentSrc.includes('forge')")
  until("document.querySelector('#movie').paused",14)
  if '--hd' in sys.argv:assert page.evaluate("movie.videoWidth===1920 && movie.videoHeight===1080")
  def snap(name):
   page.wait_for_timeout(850)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   pixels=page.screenshot(path=str(shots/(name+'.png')),full_page=True)
   if name in ['interact','desktop','hold']:
    from PIL import Image, ImageStat
    import io
    stat=ImageStat.Stat(Image.open(io.BytesIO(pixels)).convert('L'))
    assert stat.mean[0]>14 and stat.stddev[0]>15, (name,stat.mean,stat.stddev)
  if '--pause' in sys.argv:
   page.mouse.click(625,115)
   assert page.locator('#more').count() and page.locator('#pose').count(), 'missing pause tools'
   assert not page.is_visible('#replay')
   page.wait_for_selector('#railToggle')
   if not page.is_visible('#nodes'):page.click('#railToggle')
   assert page.locator('#nodes [aria-current=step]').count()==1
   page.click('#railToggle');assert not page.is_visible('#nodes')
   page.click('#more');page.wait_for_selector('#replay')
   page.click('#compose')
   assert page.is_disabled('#send')
   page.fill('#act','让火星倒流，别惊动他')
   page.click('#foldPrompt')
   page.click('#studio')
   original=page.input_value('#scene')
   page.fill('#scene','炉火里的一顶帽子')
   page.click('#library summary')
   snap('studio')
   page.reload();until("movie.currentSrc.includes('forge') && movie.currentTime>.15")
   page.mouse.click(145,155);page.wait_for_selector('#replay')
   assert not page.is_visible('#nodes')
   page.click('#railToggle')
   start_time=page.evaluate("movie.currentTime")
   page.click('#studio')
   assert page.input_value('#scene')=='炉火里的一顶帽子'
   assert not page.is_visible('#sampleVideo')
   page.click('#library summary');page.click('#restoreScene')
   assert page.input_value('#scene')==original
   page.keyboard.press('Escape')
   page.click('#compose')
   assert page.input_value('#act')=='让火星倒流，别惊动他'
   page.click('#foldPrompt');page.click('#more')
   page.click('#pose');page.wait_for_selector('#viewfinder')
   assert not page.is_visible('#actions') and not page.is_visible('#transcript')
   page.click('#hat')
   page.mouse.move(700,300);page.mouse.down();page.mouse.move(755,330,steps=5);page.mouse.up()
   snap('hat')
   page.click('[data-lens="pov"]')
   page.mouse.move(1150,480);page.mouse.down();page.mouse.move(830,390,steps=6);page.mouse.up()
   pan=page.get_attribute('#stage','data-pan')
   assert pan and pan!='0,0'
   page.mouse.move(450,400,steps=4)
   assert page.get_attribute('#stage','data-pan')==pan
   snap('pov')
   assert page.get_attribute('#hat','aria-pressed')=='true'
   page.click('[data-lens="close"]')
   page.mouse.move(700,355,steps=4)
   with page.expect_download() as download:page.click('#shutter')
   saved=shots/'photo.png';download.value.save_as(saved)
   from PIL import Image, ImageStat
   photo=Image.open(saved)
   assert photo.format=='PNG' and ImageStat.Stat(photo.convert('L')).stddev[0]>15
   assert page.evaluate('movie.paused && movie.currentTime')==start_time
   page.set_viewport_size(dict(width=390,height=844));snap('phone-camera')
   page.set_viewport_size(dict(width=844,height=390));snap('wide-camera')
   page.set_viewport_size(dict(width=1440,height=900))
   page.click('#poseBack');page.wait_for_selector('#actions')
   page.click('#pose')
   assert page.get_attribute('[data-lens="close"]','aria-pressed')=='true'
   assert page.get_attribute('#hat','aria-pressed')=='true'
   assert page.evaluate('movie.paused && movie.currentTime')==start_time
   page.click('#poseResume')
   until("movie.currentSrc.includes('forge') && !movie.paused && movie.currentTime>"+str(start_time+.08))
   assert page.evaluate("JSON.parse(localStorage.getItem('bound.v4.story')||'[]').length")<=1
   print('Chrome photo PASS',photo.size,'resumed forge at',start_time,flush=True)
   until('movie.ended',15)
   if '--threads' in sys.argv:
    def archive(route):
     route.fulfill(json={'branches':[dict(id='a'*32,asset='art/'+'a'*32+'.mp4',kind='video',status='ready',label='银色飞蛾引路',to='forest',frame=dict(src='media/forge.mp4',time=1.3),**{'from':'forge'})]})
    page.route('**/api/branches',archive)
    page.route('**/art/*.mp4',lambda r:r.fulfill(path=str(root/'dist/media/paper.mp4'),content_type='video/mp4'))
    page.reload()
    until("movie.currentSrc.includes('forge') && movie.currentTime>.1")
    page.mouse.click(650,180)
    page.wait_for_selector('#nodes .branch')
    snap('threads')
    assert '银色飞蛾' in page.inner_text('#nodes')
    page.click('#nodes .branch');page.click('#follow')
    until("movie.currentSrc.includes('art/') && !movie.paused")
    until("movie.currentSrc.includes('forest.mp4') && !movie.paused")
    assert '银色飞蛾' in page.evaluate("JSON.parse(localStorage.getItem('bound.v4.story')).at(-1).memories.at(-1)")
    page.mouse.click(650,180);page.click('#journal');page.click('#reset');page.click('#yes')
    until("movie.currentSrc.includes('forge') && movie.ended",22)
    print('Branch replay fixture PASS (no model call)',flush=True)
  page.wait_for_timeout(3400)
  snap('desktop')
  for w,h,name in [(390,844,'mobile'),(844,390,'landscape'),(375,812,'small')]:
   page.set_viewport_size(dict(width=w,height=h));snap(name)
  page.set_viewport_size(dict(width=1440,height=900))
  def reveal():
   if not page.locator('#actions').is_visible():
    page.mouse.click(145,155)
   page.wait_for_selector('#actions')
  def clean():
   assert page.locator('header,h1,#prompt:visible,#actions:visible,.point:visible').count()==0
   assert page.evaluate("document.querySelector('#movie').offsetHeight>=innerHeight-1")
  clean()
  reveal();snap('interact')
  assert page.evaluate("document.querySelector('#game').dataset.depth==='3d'")
  frozen=page.evaluate('movie.currentTime')
  page.mouse.move(700,360,steps=5);page.wait_for_timeout(400)
  assert page.evaluate('movie.paused && movie.currentTime')==frozen
  page.click('#compose');page.wait_for_selector('#act')
  snap('typing')
  if '--ui' in sys.argv:page.wait_for_timeout(7000)
  page.keyboard.press('Escape')
  if '--ui' in sys.argv:
   until("document.querySelector('#transcript').hidden",9)
   reveal();page.click('#map');snap('worlds');page.keyboard.press('Escape')
   page.click('#journal');snap('journal');page.keyboard.press('Escape')
   page.click('#studio');snap('studio')
   assert '。。' not in page.input_value('#scene')
   page.keyboard.press('Escape')
   page.keyboard.press('Escape')
   print('Chrome UI screenshots:', b.version)
   b.close()
   sys.exit(0)
  clean()
  def point(id):
   reveal()
   page.locator('[data-key="'+id+'"]').first.click()
   page.wait_for_timeout(400)
  reveal();page.click('#flight')
  until("movie.currentSrc.includes('leap') && movie.currentTime>.2",15)
  page.wait_for_timeout(800);reveal()
  held=page.evaluate('movie.currentTime')
  if '--hd' in sys.argv:assert page.evaluate("movie.videoWidth===1920 && movie.videoHeight===1080")
  page.wait_for_timeout(550)
  assert page.evaluate('movie.paused && movie.currentTime')==held
  snap('hold')
  assert not page.locator('.point:visible').count()
  assert page.locator('#continue').is_visible()
  def glowing():
   return page.evaluate("""() => {
     const ctx=air.getContext('2d'), data=ctx.getImageData(0,0,air.width,air.height).data
     let pixels=0,hash=0
     for(let i=3;i<data.length;i+=4) if(data[i]){pixels++;hash+=i*data[i]}
     return [pixels,hash]
   }""")
  if '--pause' in sys.argv:
   page.click('#pose');page.click('#hat');page.click('[data-lens="wide"]')
   page.keyboard.press('Escape')
   assert page.is_visible('#actions') and page.evaluate('movie.currentTime')==held
  spark=glowing();page.wait_for_timeout(500)
  assert spark[0]>100 and spark[1]!=glowing()[1] and page.evaluate('movie.currentTime')==held
  page.click('#continue')
  until('!movie.paused && movie.currentTime>'+str(held+.1))
  if '--film' in sys.argv:
   for key in ['glide','soar','city']:
    until("movie.currentSrc.includes('"+key+"') && movie.currentTime>.1",20)
    snap(key)
    if '--hd' in sys.argv and key!='city':assert page.evaluate("movie.videoWidth===1920 && movie.videoHeight===1080")
  reveal();page.click('#back')
  until("movie.currentSrc.includes('forge') && movie.readyState>=2")
  point('chain')
  assert page.evaluate("movie.paused && movie.currentSrc.includes('forge')")
  assert '铜哨' in page.locator('#line').inner_text()
  if '--live' in sys.argv:
   def act(text):
    clean();page.keyboard.press('Enter');page.fill('#act',text);page.press('#act','Enter')
    until("document.querySelector('#act').disabled===false && document.querySelector('#act').value===''",55)
    print('AI:',page.inner_text('#line'),page.locator('#source').inner_text(),flush=True)
    assert '自由续写' in page.locator('#source').inner_text()
   act('让天空下雨，把火星倒过来，用一张旧车票折一只叫阿七的纸鹤交给你，请记住它的名字。')
   snap('rain')
   assert page.evaluate("game.dataset.weather==='rain' && game.dataset.flow==='reverse'")
  point('forest')
  until("movie.currentSrc.includes('forest') && movie.readyState>=2",24)
  point('stone')
  assert '苔' in page.inner_text('#line')
  if '--live' in sys.argv:
   act('刚才我送你的纸鹤叫什么名字？请在回答中复述它的名字。')
   assert '阿七' in page.inner_text('#line')
  page.reload();page.wait_for_selector('#act',state='attached')
  until("document.title.startsWith('越界') && movie.readyState>=2")
  assert '森林' in page.inner_text('#place')
  point('city')
  until("movie.currentSrc.includes('city') && movie.readyState>=2",24)
  point('bell')
  assert '双重奏' in page.inner_text('#ending')
  snap('ending')
  reveal();page.click('#back');until("movie.currentSrc.includes('city') && movie.readyState>=2",14);point('dragon');point('ride')
  assert '云上来客' in page.inner_text('#ending')
  reveal();page.click('#again')
  reveal();page.click('#journal');page.wait_for_selector('#log[open]')
  page.keyboard.press('Escape')
  if '--sample' in sys.argv:
   reveal();page.click('#studio')
   if '--live' in sys.argv:
    page.click('#createVid')
    page.wait_for_selector('#confirm[open]')
    assert '1080P' in page.inner_text('#question') and '当前停住' in page.inner_text('#detail')
    page.click('#cancel')
    page.click('#createImg')
    assert '4K' in page.inner_text('#question')
    page.click('#cancel')
    assert not renders
    print('Generation confirmations checked, no requests sent')
   page.click('#sampleVideo')
   until("document.querySelector('#movie').currentSrc.includes('paper') && document.querySelector('#movie').currentTime>0.1")
   snap('generated');clean()
  assert not renders
  assert not errors,errors
  print('CDP PASS',b.version,base)
  b.close()
finally:
 proc.terminate()
 try:proc.wait(timeout=5)
 except subprocess.TimeoutExpired:proc.kill()
 if pathlib.Path(profile).parent==pathlib.Path(tempfile.gettempdir()) and pathlib.Path(profile).name.startswith('boundary-cdp-'):shutil.rmtree(profile,ignore_errors=True)
