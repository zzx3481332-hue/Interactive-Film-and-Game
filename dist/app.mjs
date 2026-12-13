if(new URLSearchParams(location.search).get('film')==='boundary')await import('./game.mjs')
else await import('./sanctuary.mjs')
