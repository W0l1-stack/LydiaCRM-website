/* One continuous opening shot. Every pose derives from actual document scroll.
   Camera units are fractions of the stage width. The lens and dock use CSS pixels. */
(function(){
'use strict';
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;
const fade=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
const desktop={
 // centre X/Y, face width, depth, pitch, yaw, roll, tint, stacking order, fan X/Y
 dispatch: [.744,.465,.379,-.29,  6,-22,  3,.45,1, .045,-.01],
 invoice:  [.710,.217,.430,-.18,  8,-16,  7,.30,2, .067,-.074],
 quote:    [.285,.224,.436,-.17, 11,-20,-10,.26,3,-.061,-.068],
 job:      [.715,.750,.433,-.12,  7,-21,  5,.24,4, .068, .065],
 inbox:    [.240,.749,.440,-.08,  8,-23,-10,.17,5,-.039, .034],
 dashboard:[.475,.488,.746, .05,  7,-16, -5,  0,6, .194,-.195]
};
const portrait={
 quote:    [.765,.467,.314,-.18, 6,-19,10,.26,2,.026,-.053],
 inbox:    [.239,.537,.319,-.09, 6, 17,-9,.13,5,-.016,.08],
 dashboard:[.501,.493,.384, .04, 6,-12,-4,  0,6,.206,-.174]
};
const screens=phone=>phone?portrait:desktop;
const ratio=phone=>phone?585/1266:1.6;
function pose(name,t,stage,target,px=0,py=0,seconds=0){
 const {phone,x:left,y:top,w:W,h:H}=stage;
 const [u,v,size,d,rx,ry,rz,tint,order,fx,fy]=screens(phone)[name];
 const primary=name==='dashboard', incoming=name==='inbox';
 const fan=fade(0,.405,t), back=fade(.35,.86,t), forward=fade(.36,1,t);
 const layer=(order-3.5)/2.5, hover=1-fade(0,.33,t), phase=order*1.96;
 // The pointer moves each plane relative to its distance from the lens.
 const dx=hover*(px*layer*.014 + Math.sin(seconds*.62+phase)*.003);
 const dy=hover*(py*layer*.012 + Math.sin(seconds*.84+phase)*.008);
 let x=left+W*(u+dx+fx*fan), y=top+H*(v+dy+fy*fan);
 let pitch=rx+hover*(-py*3.4+Math.sin(phase+seconds*.51)*.62);
 let yaw=ry+hover*(px*4.8+Math.cos(phase+seconds*.46)*.9);
 let roll=rz+hover*(px*.64+Math.sin(phase+seconds*.7)*.48);
 let z=W*d, w=W*size, shade=tint, shell=1, alpha=1;
 if(incoming){
   // A side pass clears the dashboard before the inbox takes the front position.
   const flatten=fade(.39,.982,t), arc=Math.sin(Math.PI*forward);
   x=mix(x,target.x,forward)-arc*W*(phone ? .018 : .03);
   y=mix(y,target.y,forward)-arc*H*(phone ? .081 : .107);
   w=mix(w*(1-.091*fan),target.w,forward);
   z=W*mix(d+.095*fan,0,forward)+W*.10*arc;
   pitch=(pitch+5*fan)*(1-flatten);
   yaw=(yaw+(phone?8:-9)*fan)*(1-flatten);
   roll=(roll-3*fan)*(1-flatten);
   shade*=1-fade(.12,.52,t);
   shell=1-fade(.71,.996,t)
 }else{
   // Fold into the same gallery slot, retaining the individual layers until occluded.
   const close=fade(primary ? .395 : .32,primary ? .87 : .81,t);
   x=mix(x,target.x+(u-.5)*target.w*.25,close);
   y=mix(y,target.y+(v-.5)*target.w*.16,close);
   w=mix(w*(1-(primary ? .39 : .13)*fan),target.w*.73,close);
   z-=W*((primary ? .28 : .09)*fan+.18*back);
   yaw=(yaw+(primary?-20:fx*95)*fan)*(1-back);
   pitch=(pitch+(primary?10:fy*60)*fan)*(1-back);
   roll=(roll+(primary?11:fx*55)*fan)*(1-back);
   shade=Math.min(.61,tint+fan*(primary ? .32 : .08));
   alpha=1-fade(primary ? .575 : .47,primary ? .825 : .765,t);
   shell=1-fade(.47,.805,t)
 }
 return {x,y,w,z,pitch,yaw,roll,shade,shell,alpha,glint:shell*(.09+.048*hover*px),order:incoming&&t>.40?7:order}
}
function transform(p,basis,aspect,lens){
 const k=p.w/basis*(1-p.z/lens);
 const f=n=>+n.toFixed(5);
 return 'translate3d('+f(p.x-basis/2)+'px,'+f(p.y-basis/aspect/2)+'px,0) perspective('+f(lens)+'px) translateZ('+f(p.z)+'px) rotateZ('+f(p.roll)+'deg) rotateY('+f(p.yaw)+'deg) rotateX('+f(p.pitch)+'deg) scale3d('+[f(k),f(k),f(k)].join(',')+')'
}
if(typeof document==='undefined'){
 if(typeof module!=='undefined')module.exports={pose,transform,screens,ratio,fade};
 return
}
const hero=document.getElementById('opening'), gallery=document.getElementById('gallery');
const rig=document.getElementById('screenRig'), bounds=document.getElementById('stageBounds');
if(!hero||!gallery||!rig||!bounds)return;
const portraitMedia=matchMedia('(max-width: 1024px) and (orientation: portrait)');
const pointerMedia=matchMedia('(hover: hover) and (pointer: fine)');
const captures={
 inbox:'inbox-desktop',quote:'desktop-06-quote-q0001',job:'desktop-09-job-j0001',
 dispatch:'desktop-10-dispatch',invoice:'desktop-19-invoice-inv0001'
};
const findShot=key=>gallery.querySelector('[data-capture="'+captures[key]+'"] .fixed-shot');
const inbox=findShot('inbox');
if(!inbox)return;
const boards={dashboard:rig.querySelector('[data-screen="dashboard"]')};
const slot=inbox.cloneNode(true);
slot.style.visibility='hidden';
slot.setAttribute('aria-hidden','true');
slot.querySelector('img').alt='';
let airborne=false, copy;
function createBoard(key){
 const image=findShot(key).cloneNode(true);
 const tag=image.querySelector('img');
 tag.alt='';tag.loading='eager';tag.fetchPriority=key==='inbox'?'high':'low';
 const pane=boards.dashboard.cloneNode(true);
 pane.dataset.screen=key;
 pane.querySelector('picture').replaceWith(image);
 if(key==='inbox')copy=image;
 boards[key]=pane;
 rig.append(pane)
}
function build(phone){
 const wanted=screens(phone);
 for(const key of Object.keys(boards))if(!wanted[key]){
   boards[key].remove();delete boards[key]
 }
 for(const key of Object.keys(wanted))if(!boards[key])createBoard(key);
 rig.classList.add('staged')
}
// The placeholder contributes the identical grid dimensions. Moving the original
// picture back into its figure restores the real alt text and untouched full frame.
function lift(){
 if(airborne)return;
 inbox.replaceWith(slot);copy.replaceWith(inbox);airborne=true;
 rig.classList.remove('at-rest');rig.classList.add('moving');
 hero.classList.add('is-flying')
}
function land(){
 if(!airborne)return;
 inbox.replaceWith(copy);slot.replaceWith(inbox);airborne=false;
 rig.classList.remove('moving');
 hero.classList.remove('is-flying');hero.removeAttribute('data-away');
 hero.style.removeProperty('--cue');gallery.style.removeProperty('--arrival')
}
let stage,target,start,stop,aspect,lens,flight=false,raf=0,last=0;
let cursorX=0,cursorY=0,px=0,py=0,dirty=false;
const basis={};
function measure(){
 const box=(airborne?slot:inbox).querySelector('img').getBoundingClientRect();
 // The portrait screenshot uses contain inside a flexible frame. Its visible
 // centre stays in the middle, while its width can be smaller than the grid cell.
 return {x:box.left+box.width/2,y:box.top+box.height/2+Math.min(0,window.scrollY-stop),
         w:Math.min(box.width,box.height*aspect)}
}
function sizeBoards(){
 for(const [key,board] of Object.entries(boards)){
   const style=board.style;
   const w=basis[key]=key==='inbox'?target.w:stage.w*screens(stage.phone)[key][2];
   style.width=w+'px';style.height=w/aspect+'px';
   const rim=Math.max(3,w*(stage.phone ? .039 : .0105));
   style.setProperty('--rim',rim+'px');
   style.setProperty('--depth',rim*1.36+'px');
   style.setProperty('--corner',(stage.phone?rim*3.15:rim*2.17)+'px')
 }
}
function draw(t,frame,seconds){
 for(const [name,board] of Object.entries(boards)){
   const state=pose(name,t,frame,target,px,py,seconds);
   const style=board.style;
   if(board.hidden!==(state.alpha<=.001))board.hidden=state.alpha<=.001;
   if(board.hidden)continue;
   style.zIndex=state.order;
   style.opacity=state.alpha.toFixed(4);
   style.transform=transform(state,basis[name],aspect,lens);
   style.setProperty('--shell',state.shell.toFixed(4));
   style.setProperty('--shade',state.shade.toFixed(4));
   style.setProperty('--gleam',state.glint.toFixed(4))
 }
}
function request(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function invalidate(){
 if(!flight||(!airborne&&window.scrollY>=stop-.5))return;
 dirty=true;request()
}
function tick(now){
 raf=0;
 if(!flight||document.hidden)return;
 const scroll=Math.max(0,window.scrollY);
 if(scroll>=stop-.5){
   land();rig.classList.add('at-rest');return
 }
 // Static reading and the rest of the page require no animation frames.
 const t=clamp((scroll-start)/(stop-start));
 const drift=t<.33&&!document.body.classList.contains('modal-active')&&!navigator.connection?.saveData;
 if(!dirty&&drift&&now-last<31){request();return}
 if(dirty&&(!airborne||t>.55))target=measure();
 dirty=false;last=now;
 lift();
 px+=(cursorX-px)*.13;py+=(cursorY-py)*.13;
 const frame=scroll<start?{...stage,y:stage.y+start-scroll}:stage;
 draw(t,frame,now*.001);
 hero.style.setProperty('--sky',(1-fade(.39,.9,t)).toFixed(4));
 hero.style.setProperty('--rise',(-Math.min(stop-start,stage.h*1.22)*.49*fade(0,.66,t)).toFixed(2)+'px');
 hero.style.setProperty('--cue',(1-fade(0,.19,t)).toFixed(4));
 hero.toggleAttribute('data-away',t>.20);
 gallery.style.setProperty('--arrival',fade(.70,.99,t).toFixed(4));
 if(drift)request()
}
function layout({heading,span,pinned,flowing,paused}){
 cancelAnimationFrame(raf);raf=0;
 const phone=portraitMedia.matches, r=bounds.getBoundingClientRect(), y=window.scrollY;
 stop=gallery.getBoundingClientRect().top+y-heading;
 start=phone?Math.min(stop*.54,Math.max(0,r.bottom+y-span+14)):
   Math.max(0,stop-Math.min(395,Math.max(245,span*.36)));
 aspect=ratio(phone);lens=Math.max(360,r.width*1.66);
 flight=!paused&&(pinned||flowing)&&stop>start+120;
 target=measure();
 if(target.w<1||!Number.isFinite(target.y))flight=false;
 if(!flight){
   land();rig.classList.remove('at-rest');
   target={w:r.width*.65,x:0,y:0};
   px=py=0
 }
 stage={phone,x:flight?r.left:0,y:flight?r.top+y-start:0,w:r.width,h:r.height};
 build(phone);sizeBoards();
 if(!flight){draw(0,stage,0);return}
 dirty=true;tick(performance.now())
}
window.lydiaOpening={layout};
window.addEventListener('scroll',invalidate,{passive:true});
window.addEventListener('pageshow',invalidate);
document.addEventListener('visibilitychange',invalidate);
document.addEventListener('pointermove',e=>{
 if(!flight||!airborne||e.pointerType==='touch'||!pointerMedia.matches)return;
 cursorX=clamp(e.clientX/innerWidth)*2-1;cursorY=clamp(e.clientY/innerHeight)*2-1
},{passive:true});
document.addEventListener('pointerleave',()=>{cursorX=cursorY=0});
new MutationObserver(invalidate).observe(document.body,{attributes:true,attributeFilter:['class']});
})();
