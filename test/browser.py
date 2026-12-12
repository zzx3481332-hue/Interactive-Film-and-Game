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
  page.goto(base,wait_until='domcontentloaded')
  if base.startswith('https:'):
   code=(root/'runtime'/'access.txt').read_text().strip()
   page.locator('#code').fill(code)
   page.locator('#unlock').click()
  page.wait_for_selector('#act',state='attached')
  until('document.querySelector("#movie").readyState>=2')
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
  spark=glowing();page.wait_for_timeout(500)
  assert spark[0]>100 and spark[1]!=glowing()[1] and page.evaluate('movie.currentTime')==held
  page.keyboard.press('Escape')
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
    assert 'GPT' in page.locator('#source').inner_text()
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
