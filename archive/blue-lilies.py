# lily halftone: the same mark grows until the marks merge into solid blue
import sys
from playwright.sync_api import sync_playwright
import re
svg=open('img/lily.svg').read(); w=float(re.search(r'viewBox="0 0 ([\d.]+)',svg)[1]); d=re.search(r' d="([^"]+)',svg)[1]
def art(W,H,pitch,C,x0,x1):
    o=[]; ph=pitch*1.16; r=0; y=-ph*1.5
    while y<H+ph*2:
        x=-pitch*2+(pitch/2 if r%2 else 0)
        while x<W+pitch*2:
            t=max(0,min(1,(x/W-x0)/(x1-x0))); s=pitch*(.17+2.45*t**1.75)/w
            o.append((s,f'<use href="#l" transform="translate({x-w*s/2:.1f} {y-100*s:.1f}) scale({s:.4f})"/>')); x+=pitch
        y+=ph/2; r+=1
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block"><defs><path id="l" fill-rule="evenodd" d="{d}"/></defs><g fill="{C}">{"".join(a for _,a in o)}</g></svg>'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,W,H,pi,x0,x1 in (('blue-wide',2880,640,84,.0,1.02),('blue-small',900,520,60,-.05,1.02)):
        g=b.new_page(viewport={'width':W,'height':H}); g.set_content(f'<style>*{{margin:0;background:transparent}}</style>{art(W,H,pi,sys.argv[1],x0,x1)}'); g.screenshot(path=f'archive/{n}.png',omit_background=True)
    b.close()
