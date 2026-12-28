"""Checks the real game in Chrome. Needs Playwright and a server on port 8790.
Usage: python tools/test.py [saves|monkey|heroes|sim]   (each part stands alone, so they can run side by side)"""
import sys
from playwright.sync_api import sync_playwright
U = "http://localhost:8790/"; part = sys.argv[1]; bad = []
def ok(name, v, info=""): print(("ok   " if v else "FAIL ") + part + ": " + name, info); v or bad.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    def page(w=390, h=844, ctx=None):
        g = (ctx or b.new_context(viewport={"width": w, "height": h}, has_touch=True)).new_page(); g.on("pageerror", lambda e: ok("no page errors", False, str(e))); g.goto(U); g.wait_for_timeout(300); return g
    if part == "saves":
        g = page(); g.click("#play"); g.click("#modal .btn"); g.wait_for_timeout(300)
        g.evaluate("()=>{S.best=12;S.stage=12;S.lvl=9;S.gold=500;S.train=['mining'];S.rate={g:2,x:1};save()}")
        g.evaluate("()=>{const d=JSON.parse(localStorage.getItem(SAVE_KEY));d.t-=2*3600e3;ui.leaving=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d))}"); g.reload(); g.wait_for_timeout(300); g.click("#play"); g.wait_for_timeout(300)
        r = g.evaluate("()=>[S.gold,S.ore,S.skills.mining.l,document.querySelector('#modal h2').textContent]"); ok("2 hours away pays 60% of 2 gold a second", 8600 < r[0] < 9500, r); ok("training went on while away", r[1] > 1500 and r[2] > 5)
        g.click("#modal .btn"); g.evaluate("()=>{startRun('hollow',1)}"); g.evaluate("()=>{G.b.end(true)}"); g.wait_for_timeout(200); g.evaluate("()=>{S.run.hp=.5;save()}"); n = g.evaluate("()=>JSON.stringify(S.run.offer)"); g.reload(); g.wait_for_timeout(300); g.click("#play"); g.wait_for_timeout(700)
        ok("a dungeon continues after a reload", g.evaluate("()=>JSON.stringify(S.run.offer)") == n and g.is_visible("#sheet .pick")); g.click("#sheet .pick >> nth=0"); g.wait_for_timeout(200); ok("boon taken", g.evaluate("()=>S.run.boons.length") == 1); g.click("#sheet .door >> nth=0"); g.wait_for_timeout(200)
        ok("old saves gain new fields", g.evaluate("()=>mergeSave({v:1,gold:5,set:{sound:false}}).set.music===true")); ok("broken save does not crash", g.evaluate("()=>{localStorage.setItem(SAVE_KEY,'{oops');load();return true}"))
        ok("clock set back gives nothing", g.evaluate("()=>{const a=S.gold;S.t=Date.now()+9e6;comeBack();return S.gold===a}"))
    if part == "monkey":
        for w, h in ((390, 844), (1180, 820)):
            g = page(w, h); g.click("#play"); g.click("#modal .btn")
            g.evaluate("()=>{S.best=S.stage=26;S.lvl=20;S.gold=1e6;S.petals=900;S.ore=S.herb=S.fish=2000;S.dng={hollow:3,choir:1,maw:1};checkUnlocks();ui.queue=[];S.set.speed=2}")
            r = g.evaluate("""async()=>{const seen=new Set();let n=0;const end=performance.now()+20000;while(performance.now()<end){const l=[...document.querySelectorAll(ui.modal?'#modal [data-a]':!document.getElementById('sheet').hidden?'#sheet [data-a]':'#app [data-a]')].filter(e=>!e.disabled&&e.offsetParent&&!/^(reset|import|doimport|export)/.test(e.dataset.a));if(l.length){const e=l[Math.floor(Math.random()*l.length)];seen.add(e.dataset.a.split(':')[0]);e.click();n++}if(G.b&&Math.random()<.4)G.b.tap();if(G.b&&S.run&&Math.random()<.05)for(const f of G.b.live())G.b.hurtFoe(f,f.hp*.9,{});await new Promise(r=>setTimeout(r,12))}
              const nums=[S.gold,S.petals,S.ore,S.herb,S.fish,S.potions,S.xp];return [n,seen.size,S.cnt.runs,S.cnt.rooms,nums.every(x=>Number.isFinite(x)&&x>=0),nums]}""")
            ok(f"random play at {w}x{h} keeps every number valid", r[4], r)
    if part == "heroes":
        g = page(); g.click("#play"); g.click("#modal .btn")
        r = g.evaluate("""()=>{const out=[];HOOK.note=()=>{};for(const h in HEROES){S=newSave();S.hero=h;S.lvl=10;S.best=S.stage=8;let c=0;for(let k=0;k<20;k++){G.cds=null;startStage();const b=G.b;b.on=()=>{};for(let i=0;i<2400&&b.phase!=='over';i++)b.step(.05);c+=b.win?1:0;if(b.phase!=='over')c=-99}out.push(h+':'+c)}
          const miss=[];for(const id in BOONS){S=newSave();S.lvl=30;S.best=20;startRun('hollow',1);addBoon({id,rar:0,v:BOONS[id].v});const a=JSON.stringify(calcStats()),b=JSON.stringify(calcStats(S.run));if(a===b)miss.push(id);S.run=null}
          for(const E of EVENTS)for(const a of E.a){startRun('hollow',1);const t=a.fx(eventApi);if(typeof t!=='string'||!t)miss.push(E.title);S.run=null}return [out,miss]}""")
        ok("every hero finishes fights", all(int(x.split(":")[1]) > 0 for x in r[0]), r[0]); ok("every boon and event does something", not r[1], r[1])
        r = g.evaluate("""()=>{S=newSave();S.lvl=20;S.best=S.stage=10;G.cds=null;startStage();const b=G.b;b.on=()=>{};b.waves=[b.waves[1]];while(b.phase!=='fight')b.step(.05);const f=b.foes[0];f.wind=1;const hp=f.hp,a=b.tap();return [a,f.wind,f.stun>0,f.hp<hp]}"""); ok("parry stops the big hit", r == ["parry", 0, True, True], r)
    if part == "sim":
        g = page(); g.goto(U + "tools/sim.html"); print(g.evaluate("sim(1,{rows:10})+'\\n== 8 hours\\n'+sim(8,{rows:8,every:1200}).split('\\n').filter((l,i,a)=>i<9||i===a.length-1).join('\\n')+'\\n== casual\\n'+sim(2,{noBurst:1,every:2700,rows:6})"))
    b.close()
print(part, "FAILED" if bad else "passed"); sys.exit(bool(bad))
