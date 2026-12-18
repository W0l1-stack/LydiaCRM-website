(function(){
'use strict';
const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const {steps,wheel,captions,docbase}=JSON.parse($('#contentJSON').textContent);
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const mod=(x,n)=>(x%n+n)%n;
const write=(s,t)=>{$(s).textContent=t};
const announce=t=>write('#status',t);
const icon=(el,key)=>$('use',el).setAttribute('href','#i-'+key);
const doc=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const hover=matchMedia('(hover:hover) and (pointer:fine)');
const narrow=matchMedia('(max-width:760px)');
const burger=$('.burger'),menu=$('#menu'),navToggles=$$('.nav-toggle');
let paused=reduced.matches;
const hdr=()=>Math.ceil($('header').getBoundingClientRect().height);
function reveal(el){
 if(paused)return;
 el.classList.remove('reveal');void el.offsetWidth;el.classList.add('reveal')
}
function setNav(expanded){
 menu.classList.toggle('open',expanded);burger.setAttribute('aria-expanded',expanded);
 burger.setAttribute('aria-label',expanded?'Close menu':'Open menu');
 if(!expanded)drop(null)
}
function drop(which){
 for(const b of navToggles){
   b.setAttribute('aria-expanded',b===which);
   document.getElementById(b.getAttribute('aria-controls')).hidden=b!==which
 }
}
burger.onclick=()=>setNav(!menu.classList.contains('open'));
let exitTimer;
for(const btn of navToggles){
 const item=btn.parentNode;
 btn.onclick=()=>{clearTimeout(exitTimer);drop(btn.getAttribute('aria-expanded')==='true'?null:btn)};
 item.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse'||innerWidth<=970)return;
   clearTimeout(exitTimer);exitTimer=setTimeout(()=>drop(btn),195);
 });
 item.addEventListener('pointerleave',()=>{
   clearTimeout(exitTimer);
   if(innerWidth>970)exitTimer=setTimeout(()=>{if(!item.contains(document.activeElement))drop(null)},145)
 });
 item.addEventListener('focusout',e=>{if(!item.contains(e.relatedTarget))drop(null)});
 btn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();drop(btn);$('a',item).focus()}})
}
document.addEventListener('focusin',e=>{
 if(!e.target.closest('header')&&menu.classList.contains('open'))setNav(false)
});
document.addEventListener('click',e=>{
 if(!e.target.closest('.menu-block')){clearTimeout(exitTimer);drop(null)}
 if(e.target.closest('a')||!e.target.closest('header')){clearTimeout(exitTimer);setNav(false)}
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('dialog[open]'))return;
 const btn=navToggles.find(b=>b.getAttribute('aria-expanded')==='true');
 if(btn){drop(null);btn.focus()}else if(menu.classList.contains('open')){setNav(false);burger.focus()}
});
matchMedia('(max-width:970px)').addEventListener('change',()=>setNav(false));

/* The document supplies the only chapter clock. No wheel, touch, timer or
   hover handlers select features. Short windows get a normal reading flow. */
const gallery=$('#gallery'),features=$$('.feature',gallery);
const page=$('#pageNo'),ink=$('#readingProgress'),cue=$('.scroll-cue');
const groups=features.map(el=>({el,pair:$$('.still',el),art:$('.feature-object img',el),pass:$('.photo-pass',el)}));
const portraitGallery=matchMedia('(max-width: 1024px) and (orientation: portrait)');
let distance=0,frame=0,heading=0,span=0,pinned=false,flowing=false,activeChapter=-1,strip=0,travel=0;
const two=x=>String(x).padStart(2,'0');
const ease=x=>(x=clamp(x),x*x*(3-2*x));
function setVisible(el,yes){
 if(el.inert===yes)el.inert=!yes;
 if(el.getAttribute('aria-hidden')!==String(!yes))el.setAttribute('aria-hidden',!yes)
}
function captureIndex(progress,count=2,portrait=false){return portrait||count<2?0:Number(progress>=.5)}
function drawChapter(index,p,tilt=p){
 const {pair,art}=groups[index];
 for(const [j,still] of pair.entries())setVisible(still,j===captureIndex(p,pair.length,portraitGallery.matches));
 art.style.transform=paused?'none':'translateY('+((.5-tilt)*11).toFixed(2)+'px) rotate('+((tilt-.5)*10).toFixed(2)+'deg)'
}
function markChapter(n,progress){
 if(activeChapter!==n){
   page.textContent=two(n+1);
   activeChapter=n;
   groups.forEach(({el},i)=>{
     if(pinned)setVisible(el,i===n);
     if(i===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')
   })
 }
 ink.style.transform='scaleX('+(progress/groups.length).toFixed(5)+')';
 cue.classList.toggle('last',progress>groups.length-.18)
}
function readPortrait(){
 const line=heading+strip;
 const rows=groups.map(({el,pass})=>[el.getBoundingClientRect(),pass.getBoundingClientRect().top]);
 let next=0;
 rows.forEach(([r,y],i)=>{
   if(r.top<=line+12)next=i;
   // Set offscreen pairs on first entry, then touch the visible ones only.
   if(activeChapter!==-1&&(r.bottom<0||r.top>span+32))return;
   drawChapter(i,clamp((line-y)/travel),clamp((span-r.top)/(span-line)))
 });
 const box=rows[next][0];
 markChapter(next,next+clamp((line-box.top)/box.height))
}
function readPosition(){
 frame=0;
 const r=gallery.getBoundingClientRect();
 if(activeChapter>=0&&(r.bottom<0||r.top>span+48))return;
 if(flowing){readPortrait();return}
 if(!pinned)return;
 const progress=clamp((heading-r.top)/distance,0,groups.length);
 const n=Math.min(groups.length-1,Math.floor(progress));
 markChapter(n,progress);
 drawChapter(n,clamp(progress-n))
}
function queueRead(){if(!frame&&(pinned||flowing))frame=requestAnimationFrame(readPosition)}
function resetReader(){
 for(const {el,pair,art} of groups){
   for(const node of [el,...pair,art]){
     node.removeAttribute('style');node.removeAttribute('aria-hidden');
     node.removeAttribute('inert');node.removeAttribute('aria-current')
   }
 }
 activeChapter=-1
}
function setupStory(){
 heading=hdr();
 // Stable small viewport height keeps address-bar changes from consuming a step.
 span=Math.round($('.height-guide',gallery).getBoundingClientRect().height)||innerHeight;
 const h=span-heading;
 distance=Math.max(455,Math.round(span*.72));
 gallery.style.setProperty('--top',heading+'px');
 gallery.style.setProperty('--space',h+'px');
 gallery.style.setProperty('--journey',distance*groups.length+'px');
 const wasFlowing=flowing,wasPinned=pinned;
 flowing=!paused&&portraitGallery.matches&&h>=410;
 travel=Math.max(78,Math.round(span*.13));
 gallery.style.setProperty('--travel',travel+'px');
 gallery.classList.toggle('mobile-flow',flowing);
 strip=flowing?$('.gallery-bar',gallery).offsetHeight:0;
 pinned=!paused&&!portraitGallery.matches&&!narrow.matches&&h>=475;
 gallery.classList.toggle('pinned',pinned);
 if(pinned){
   const box=$('.features',gallery).getBoundingClientRect();
   for(const el of features){
     const title=$('.feature-copy',el),shot=$('.demonstration',el),links=$('.feature-resources',el);
     if(links.getBoundingClientRect().bottom>box.bottom+3||title.getBoundingClientRect().top<box.top-3||
        title.scrollWidth>title.clientWidth+2||shot.offsetHeight<214){pinned=false;break}
   }
   gallery.classList.toggle('pinned',pinned)
 }
 if(wasPinned!==pinned||wasFlowing!==flowing)resetReader();
 if(pinned||flowing)readPosition();
 setupWheel();
 window.lydiaOpening?.layout({heading,span,pinned,flowing,paused})
}
function stageLink(i){
 const el=features[i];
 const y=pinned?gallery.getBoundingClientRect().top+distance*(i+.22):el.getBoundingClientRect().top-strip;
 window.scrollTo({top:Math.max(0,scrollY+y-heading),behavior:'instant'});
 readPosition();
 el.setAttribute('tabindex','-1');el.focus({preventScroll:true})
}

addEventListener('scroll',queueRead,{passive:true});
addEventListener('pageshow',queueRead);
gallery.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||!pinned)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   const dir=e.key==='ArrowDown'?1:-1;
   if(activeChapter+dir>=0&&activeChapter+dir<features.length){
     e.preventDefault();stageLink(activeChapter+dir)
   }
 }
});
$('.skip',gallery).addEventListener('click',()=>{
 $('#how').setAttribute('tabindex','-1');$('#how').focus({preventScroll:true})
});

function keySelect(el,read,set,len,focus){
 el.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return;
   const index=read();
   const n={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:len-1}[e.key];
   if(n==null)return;
   e.preventDefault();const next=mod(n,len);set(next);
   if(focus&&e.target!==el)focus[next].focus({preventScroll:true})
 })
}

/* The dial tracks cumulative rotation so the last-to-first transition stays short. */
const dial=$('.dial'),stops=$$('.orb'),feature=$('#wheelDetails');
let current=0,turn=0,targetTurn=0,raf=0,drag=null,dragClick=false;
const stepAngle=2*Math.PI/stops.length;
function setDial(pos){
 turn=pos;
 for(let i=0;i<stops.length;i++){
   const angle=(i-pos)*stepAngle;
   stops[i].style.left=50+41*Math.sin(angle)+'%';stops[i].style.top=50-41*Math.cos(angle)+'%'
 }
 dial.style.setProperty('--angle',(-360*pos/stops.length)+'deg')
}
function spin(){
 raf=0;if(drag)return;
 if(paused||Math.abs(turn-targetTurn)<.002){setDial(targetTurn);return}
 setDial(turn+(targetTurn-turn)*.143);raf=requestAnimationFrame(spin)
}
function wheelCopy(n){
 const record=wheel[n];write('#dialPosition',record[0]+' · '+(n+1)+' of '+wheel.length);write('#featureName',record[0]);write('#featureTitle',record[2]);write('#featureCopy',record[3]);
 write('#featureLink span',record[4]);$('#featureLink').href=docbase+'docs.html#'+record[5];
 stops.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));reveal(feature)
}
/* The document moves the dial. No scroll interception, touch trap or timer. */
const explore=$('#how'),wheelWrap=$('.wheel-wrap',explore);
let wheelTop=0,stride=0,wheelFrame=0,lastProgress=-1;
function wheelProgress(distance,unit,total){
 return clamp(distance/unit,0,total-1)
}
function nearestTurn(position,destination,count){
 return position+mod(destination-position+count/2,count)-count/2
}
function stopAt(index,manual=true){
 current=mod(index,stops.length);
 targetTurn=nearestTurn(turn,current,stops.length);
 if(manual){
   announce(wheel[current][2]);
   // Keep the next normal scroll in sync after a tap, drag or keyboard selection.
   if(stride){
     const dy=explore.getBoundingClientRect().top-wheelTop+current*stride;
     if(Math.abs(dy)>1)window.scrollTo({top:scrollY+dy,behavior:'instant'});
     lastProgress=current
   }
 }
 wheelCopy(current);
 if(!raf)spin()
}
function readWheel(){
 wheelFrame=0;
 if(drag||!stride)return;
 const progress=wheelProgress(wheelTop-explore.getBoundingClientRect().top,stride,stops.length);
 const selected=Math.round(progress);
 if(selected===current&&Math.abs(lastProgress-progress)<.0001)return;
 const previous=lastProgress;
 lastProgress=progress;
 if(selected!==current){current=selected;wheelCopy(current)}
 // Move from the very first pixel. The nearest icon owns the copy until the midpoint.
 if(paused||previous<0)targetTurn=nearestTurn(turn,paused?selected:progress,stops.length);
 else targetTurn+=progress-previous;
 if(paused)setDial(targetTurn);
 else if(!raf)spin()
}
function queueWheel(){if(!wheelFrame)wheelFrame=requestAnimationFrame(readWheel)}
function setupWheel(){
 const available=span-heading;
 const phone=portraitGallery.matches||narrow.matches;
 if(paused||available<410){
   stride=0;lastProgress=-1;
   explore.classList.remove('wheel-scroll');
   feature.style.removeProperty('min-height');
   return;
 }
 // A short, native-scroll runway. Buttons, drag and keyboard still select stops.
 stride=phone?Math.max(170,Math.min(235,Math.round(span*.27))):
   Math.max(220,Math.min(325,Math.round(span*.36)));
 explore.style.setProperty('--wheel-space',available+'px');
 explore.style.setProperty('--wheel-run',stride*(stops.length-1)+'px');
 explore.classList.add('wheel-scroll');
 explore.classList.toggle('small-wheel',dial.offsetWidth<500);
 // Reserve the tallest copy before pinning, so the hub stays put as the words change.
 const fields=[$('#featureName'),$('#featureTitle'),$('#featureCopy'),$('#featureLink span')];
 const values=fields.map(el=>el.textContent);
 feature.style.removeProperty('min-height');
 let needed=0;
 for(const row of wheel){
   fields.forEach((node,i)=>node.textContent=row[[0,2,3,4][i]]);
   needed=Math.max(needed,feature.offsetHeight)
 }
 fields.forEach((node,i)=>node.textContent=values[i]);
 feature.style.minHeight=needed+'px';
 const height=Math.max(available,wheelWrap.offsetHeight);
 // Very short screens can read down to the last line before the wheel sticks.
 wheelTop=heading-(height-available);
 explore.style.setProperty('--wheel-h',height+'px');
 explore.style.setProperty('--wheel-top',wheelTop+'px');
 lastProgress=-1;
 readWheel()
}
addEventListener('scroll',queueWheel,{passive:true});
addEventListener('pageshow',queueWheel);

setDial(0);
$('#prevFeature').onclick=()=>stopAt(current-1);
$('#nextFeature').onclick=()=>stopAt(current+1);
keySelect($('.dial-actions'),()=>current,stopAt,stops.length,null);
stops.forEach((b,i)=>{
 b.addEventListener('click',e=>{if(!dragClick||e.detail===0)stopAt(i)});
});
keySelect(dial,()=>current,stopAt,stops.length,stops);
function angleOf(e){
 const r=dial.getBoundingClientRect();
 return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)
}
dial.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,a:angleOf(e),speed:0,time:performance.now(),moved:false,id:e.pointerId};
});
dial.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
   drag.moved=true;dial.setPointerCapture(e.pointerId);dial.classList.add('drag')
 }
 if(!drag.moved)return;
 let a=angleOf(e),dt=performance.now()-drag.time;
 const dx=clamp(-Math.atan2(Math.sin(a-drag.a),Math.cos(a-drag.a))/stepAngle,-.7,.7);
 drag.a=a;drag.speed=dx/Math.max(9,dt);drag.time=performance.now();
 if(!paused)setDial(turn+dx);
});
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;dial.classList.remove('drag');
 if(d.moved){
   dragClick=true;setTimeout(()=>dragClick=false,240);
   const velocity=performance.now()-d.time<110?clamp(d.speed*62,-.48,.48):0;
   stopAt(paused?current+(e.clientX<d.x?1:-1):Math.round(turn+velocity))
 }else if(!raf&&targetTurn!==turn)spin()
}
dial.addEventListener('pointerup',release);
dial.addEventListener('pointercancel',e=>{drag=null;dial.classList.remove('drag');lastProgress=-1;queueWheel()});


const sculpture=$('.assembly'),shell=$('.assembly-view');
let active=false,request=0;
function positionArt(){
 request=0;if(paused||!active)return;
 const rect=sculpture.getBoundingClientRect();
 const open=clamp((innerHeight-rect.top)/(rect.height*.74));
 shell.style.setProperty('--settle',(1-open).toFixed(3));
}
function updateArt(){
 if(active&&!paused&&!request)request=requestAnimationFrame(positionArt)
}
function resetArt(){
 shell.style.removeProperty('--mx');shell.style.removeProperty('--my')
}
new IntersectionObserver(([item])=>{
 active=item.isIntersecting;sculpture.classList.toggle('idle',!active);
 updateArt()
}).observe(sculpture);
sculpture.addEventListener('pointermove',e=>{
 if(paused||!active||e.pointerType==='touch')return;
 const box=sculpture.getBoundingClientRect();
 shell.style.setProperty('--mx',clamp((e.clientX-box.left)/box.width-.5,-.5,.5));
 shell.style.setProperty('--my',clamp((e.clientY-box.top)/box.height-.5,-.5,.5))
},{passive:true});
sculpture.addEventListener('pointerleave',resetArt);
sculpture.addEventListener('pointercancel',resetArt);
window.addEventListener('scroll',updateArt,{passive:true});
window.addEventListener('resize',updateArt,{passive:true});
/* A pointer hint follows the wheel without blocking its targets.
   Coarse pointers and keyboard users get a stationary instruction. */
const tip=$('.dial-cursor');
$('.hub').addEventListener('click',e=>{
 if(!dragClick||e.detail===0)stopAt(current+1)
});
dial.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||paused)return;
 const r=dial.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const control=e.target.closest('.orb,.hub');
 const w=tip.offsetWidth||110,h=tip.offsetHeight||34;
 let tx=x+18,ty=y+22;
 if(control){
   const box=control.getBoundingClientRect();
   const above=box.top-r.top-h-10,below=box.bottom-r.top+10;
   ty=box.top+box.height/2>r.top+r.height*.61?above:below;
   tx=x-w/2
 }else if(ty+h>r.height)ty=y-h-16;
 tip.style.transform='translate3d('+clamp(tx,-4,r.width-w+4)+'px,'+ty+'px,0)'
},{passive:true});
const stations=$$('.satellite'),arcs=$$('#segments path'),spark=$('#spark'),runner=$('#runner'),bridge=$('#bridge');
const foot=$('#footer'),logoFlow=$('.moving-brand');
const replica=$('img',logoFlow).cloneNode(true);
replica.alt='';replica.setAttribute('aria-hidden','true');logoFlow.append(replica);
let journeyTick=0,jtime=0,stamp0=0,jvisible=false,resting=false,footVisible=false,jstage=-1,previousFrame=-1;
const stageDuration=4300;
function resetRoute(i){
 if(jstage===i)return;
 jstage=i;
 stations.forEach((node,k)=>{
   node.setAttribute('aria-pressed',k===i);
   arcs[k].classList.toggle('passed',k<i)
 });
 const node=stations[i];
 write('#routeNote',node.dataset.explain);write('#routeNumber',two(i+1)+' / 06');
 if(!paused)reveal($('#routeNote'));
 runner.setAttribute('d',arcs[i].getAttribute('d'));
 const a=(-150+i*60)*degRad;
 bridge.setAttribute('d','M'+(500+423*Math.cos(a))+' '+(396+310*Math.sin(a))+' Q 500 320 500 394')
}
const degRad=Math.PI/180;
function renderRoute(){
 const point=jtime/stageDuration,i=Math.floor(point)%stations.length;
 resetRoute(i);
 const t=ease((point%1-.51)/.49);
 if(t===previousFrame&&t===0)return;
 previousFrame=t;
 const a=(-150+(i+t)*60)*degRad;
 spark.setAttribute('transform','translate('+(500+423*Math.cos(a)).toFixed(2)+' '+(396+310*Math.sin(a)).toFixed(2)+')');
 runner.setAttribute('stroke-dashoffset',(19-119*t).toFixed(2));
 runner.style.opacity=spark.style.opacity=Math.min(1,8*t,(1-t)*9);
}
function canCycle(){return jvisible&&!resting&&!paused&&!document.hidden&&!document.body.classList.contains('modal-active')}
function follow(t){
 journeyTick=0;
 if(!canCycle()){stamp0=0;return}
 if(!stamp0)stamp0=t;
 if(t-stamp0>29){
   jtime=(jtime+Math.min(88,t-stamp0))%(stageDuration*6);
   stamp0=t;renderRoute()
 }
 journeyTick=requestAnimationFrame(follow)
}
function updateFlow(){
 if(canCycle()&&!journeyTick){stamp0=0;journeyTick=requestAnimationFrame(follow)}
 foot.classList.toggle('running',footVisible&&!document.hidden&&!paused&&!document.body.classList.contains('modal-active'));

}
function inspectStop(i,hold=false){
 resting=hold;jtime=i*stageDuration;
 previousFrame=-1;renderRoute();updateFlow()
}
stations.forEach((node,i)=>{
 node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')inspectStop(i,true)});
 node.addEventListener('pointerleave',()=>{resting=false;updateFlow()});
 node.addEventListener('focus',()=>{if(node.matches(':focus-visible'))inspectStop(i,true)});
 node.addEventListener('blur',()=>{resting=false;updateFlow()});
 node.addEventListener('click',e=>inspectStop(i,e.detail===0||(hover.matches&&node.matches(':hover'))))
});
keySelect($('.satellites'),()=>jstage,i=>inspectStop(i,true),6,stations);
new IntersectionObserver(([e])=>{jvisible=e.isIntersecting;updateFlow()},{threshold:.12}).observe(sculpture);
new IntersectionObserver(([e])=>{footVisible=e.isIntersecting;updateFlow()},{threshold:0}).observe(foot);
new MutationObserver(updateFlow).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',updateFlow);
let gloss=0,glow=0;
foot.addEventListener('pointermove',e=>{
 if(paused||e.pointerType==='touch')return;
 const r=foot.getBoundingClientRect();
 gloss=(e.clientX-r.left)/r.width*100;
 if(!glow)glow=requestAnimationFrame(()=>{glow=0;foot.style.setProperty('--beam',gloss.toFixed(2)+'%')})
},{passive:true});
foot.addEventListener('pointerleave',()=>foot.style.removeProperty('--beam'));
renderRoute();

function respectMotionPreference(val){
 paused=val;doc.classList.toggle('paused',val);doc.classList.toggle('allow-motion',!val);
 if(val){setDial(targetTurn);resetArt();shell.style.removeProperty("--settle")}else updateArt()
 setupStory();updateFlow()
}
reduced.addEventListener('change',()=>respectMotionPreference(reduced.matches));

let resizeTimer;
window.addEventListener('resize',()=>{
 clearTimeout(resizeTimer);resizeTimer=setTimeout(setupStory,120)
},{passive:true});
respectMotionPreference(paused);
document.fonts.ready.then(setupStory);
// Role selection and stills are native HTML. Only the separate recording uses a player.
$$('.role-play').forEach(b=>b.onclick=()=>play(+b.dataset.watch,b,+b.dataset.cue,1));
/* No video src exists until a visitor starts a clip. */
const film=$('#cinema'),movie=$('#movie'),cc=$('#cc');
const source=['./media/field-workflow/first-email-to-draft.mp4','./media/field-workflow/request-to-draft-desktop-narrated-v1.mp4'];
let trigger=null,loaded=-1,ccOn=true,nowChapter=-1,playSerial=0;
for(const box of $$('dialog')){
 $('.close',box).onclick=()=>box.close();
 box.addEventListener('click',e=>{
   const r=box.getBoundingClientRect();
   if(e.target===box&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))box.close()
 });
 box.addEventListener('close',()=>{
   document.body.classList.remove('modal-active');
   if(box===film){
     playSerial++;movie.pause();movie.removeAttribute('src');movie.load();loaded=-1;nowChapter=-1;movie.onloadedmetadata=null
   }
   trigger?.focus({preventScroll:true});trigger=null
 })
}
/* Both recordings use their native aspect ratio. The timeline, narration
   controls and optional captions occupy their own rows outside the video. */
const pl=$('#playback'),timeline=$('#seek'),formats=$('#version'),sound=$('#sound'),player=$('.theatre');
const mobileStarts=[0,14.5,29.292,36.833,55.833,69.333];
const times=[mobileStarts,steps.map(step=>step[7])];
const stamp=t=>Math.floor(t/60)+':'+two(Math.floor(t%60));
const rates=[1,.75,.5,1.25,1.5];
let rate=1,reason=0;
let preferred=null;
movie.controls=false;
function showTranscript(val){
 $('#transcript').hidden=!val;
 $('#readTranscript').setAttribute('aria-expanded',val);
 if(val){$('#transcript').scrollTop=0;$('#transcript button').focus()}
}
$('#readTranscript').onclick=()=>showTranscript($('#transcript').hidden);
$('#transcript button').onclick=()=>{showTranscript(false);$('#readTranscript').focus()};
film.addEventListener('cancel',e=>{
 if(!$('#transcript').hidden){e.preventDefault();showTranscript(false);$('#readTranscript').focus()}
});
function syncCaptions(){
 if(loaded<0)return;
 const time=movie.currentTime||0;
 const entry=captions[loaded].find(c=>time>=c[0]&&time<c[1]);
 write('#captions',entry?entry[2]:'');
 timeline.value=String(time);timeline.setAttribute('aria-valuetext',stamp(time));
 write('#elapsed',stamp(time));
 if(Number.isFinite(movie.duration)){
   timeline.max=movie.duration;
   write('#runningTime',stamp(movie.duration))
 }
 let stage=loaded;
 for(let i=1;i<steps.length;i++)if(times[loaded][i]<=time+.025)stage=i;
 if(nowChapter!==stage){
   nowChapter=stage;write('#filmTitle','Cleaning demo · '+steps[stage][3])
 }
}
function setTransport(){
 const pausedNow=movie.paused||movie.ended;
 icon(pl,pausedNow?'play':'pause');
 pl.setAttribute('aria-label',pausedNow?'Play':'Pause');
 icon(sound,movie.muted?'silent':'sound');
 sound.setAttribute('aria-label',movie.muted?'Unmute narration':'Mute narration')
}
function togglePlay(){
 if(movie.paused)movie.play().catch(()=>{});else movie.pause()
}
timeline.oninput=()=>{if(Number.isFinite(movie.duration))movie.currentTime=+timeline.value;syncCaptions()};
sound.onclick=()=>{movie.muted=!movie.muted;setTransport()};
pl.onclick=movie.onclick=togglePlay;
movie.addEventListener('play',setTransport);movie.addEventListener('pause',setTransport);
movie.addEventListener('volumechange',setTransport);
movie.addEventListener('timeupdate',syncCaptions);movie.addEventListener('seeked',syncCaptions);
movie.addEventListener('error',()=>{if(movie.hasAttribute('src'))$('#movieErr').hidden=false});
cc.onclick=()=>{ccOn=!ccOn;cc.setAttribute('aria-pressed',ccOn);$('#captions').hidden=!ccOn};
$('#speed').onclick=()=>{
 rate=rates[(rates.indexOf(rate)+1)%rates.length];
 movie.defaultPlaybackRate=movie.playbackRate=rate;
 write('#speed',rate+'×');
 $('#speed').setAttribute('aria-label','Playback speed, '+rate+' times. Click to change.')
};
function fullVideo(){
 if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}
 if(player.requestFullscreen){player.requestFullscreen().catch(()=>movie.webkitEnterFullscreen?.())}
 else movie.webkitEnterFullscreen?.()
}
$('#fullVideo').hidden=!(player.requestFullscreen&&document.fullscreenEnabled)&&!movie.webkitEnterFullscreen;
$('#fullVideo').onclick=fullVideo;
document.addEventListener('fullscreenchange',()=>{
 const action=document.fullscreenElement?'Exit full screen':'Full screen';
 $('#fullVideo').title=action;$('#fullVideo').setAttribute('aria-label',action)
});
film.addEventListener('keydown',e=>{
 if(e.target.closest('select,input')||!$('#transcript').hidden)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();movie.currentTime=clamp(movie.currentTime+(e.key==='ArrowLeft'?-5:5),0,movie.duration||0)
 }
 if(e.key===' '&&!e.target.closest('button')){e.preventDefault();togglePlay()}
});
function play(n,from,startAt,format){
 reason=n;
 const clip=format??(n===0?0:startAt!=null?1:preferred??(narrow.matches?0:1));
 const t=startAt??times[clip][n],serial=++playSerial;
 if(!film.open){trigger=from;document.body.classList.add('modal-active');film.showModal()}
 showTranscript(false);
 loaded=clip;formats.value=String(clip);nowChapter=-1;
 $('#movieErr').hidden=true;
 sound.hidden=!clip;
 movie.classList.toggle('phone-movie',!clip);
 write('#filmTitle','Cleaning demo · '+steps[clip?Math.max(1,n):n][3]);
 write('#transcript p',captions[clip].map(c=>stamp(c[0])+'   '+c[2]).join('\n\n'));
 write('#captions','');write('#elapsed',stamp(t));write('#runningTime',clip?'0:50':'1:19');
 timeline.max=clip?50.2:79.25;timeline.value=t;
 movie.onloadedmetadata=()=>{
   if(serial!==playSerial||!film.open)return;
   movie.onloadedmetadata=null;movie.currentTime=t;movie.playbackRate=rate;syncCaptions();
   movie.play().catch(()=>{setTransport()})
 };
 movie.src=source[clip];movie.load();movie.play().catch(()=>{});
}
formats.onchange=()=>{
 preferred=+formats.value;
 const next=nowChapter>=0?nowChapter:reason;
 play(next,trigger,undefined,preferred)
};
$$('[data-film]').forEach(b=>b.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 const n=+b.dataset.film;
 if(b.matches('.playbtn'))play(0,b,undefined,preferred??(narrow.matches?0:1));
 else play(n===0&&!narrow.matches&&preferred!==0?1:n,b)
});
})();
