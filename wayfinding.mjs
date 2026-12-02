import {routes,initialView,moveView,projectFloorPoint} from './wayfinding-data.mjs';
const $=id=>document.getElementById(id);
const canvas=$('wayfinding-canvas');
const diagram=$('wayfinding-diagram');
const stage=$('wayfinding-stage');
const tools=$('wayfinding-view-tools');
const status=$('wayfinding-mode');
const labels=$('map-3d-labels');
const choices=[...$('wayfinding-stops').querySelectorAll('button[data-stop]')];
let selected='reception';
let view={...initialView};
let renderer=null;
let useDiagram=false;
let loading=false;
let frame=0;
let dragging=null;

function viewStatus(message){
 status.textContent=message;
}
function updateLegends(){
 const rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 for(const badge of labels.querySelectorAll('[data-model-label]')){
   const key=badge.dataset.modelLabel;
   const point=key==='entry'?[0,2.12]:routes[key].point;
   const xy=projectFloorPoint([point[0],key==='entry'?.13:.25,point[1]],view,rect.width/rect.height);
   badge.style.left=`${Math.min(93,Math.max(7,xy.left))}%`;
   badge.style.top=`${Math.min(92,Math.max(12,xy.top))}%`;
   badge.dataset.chosen=String(key===selected);
 }
}
function paint(){
 if(!renderer||useDiagram||frame)return;
 frame=requestAnimationFrame(()=>{
   frame=0;
   if(!renderer||useDiagram)return;
   renderer.draw(view);updateLegends();
   canvas.dataset.draws=String((Number(canvas.dataset.draws)||0)+1);
   canvas.dataset.yaw=String(view.yaw);
   canvas.dataset.tilt=String(view.tilt);
 });
}
function activateRoute(id){
 if(!Object.hasOwn(routes,id))return;
 selected=id;
 for(const badge of labels.querySelectorAll('[data-model-label]'))badge.dataset.chosen=String(badge.dataset.modelLabel===id);
 const route=routes[id];
 for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.stop===id));
 $('map-route-title').textContent=route.title;
 const nodes=route.steps.map(step=>Object.assign(document.createElement('li'),{textContent:step}));
 $('map-route-steps').replaceChildren(...nodes);
 const points=route.diagram.map(point=>point.join(',')).join(' ');
 $('wayfinding-route-line').setAttribute('points',points);
 const [endX,endY]=route.diagram.at(-1);
 $('wayfinding-route-end').setAttribute('cx',String(endX));
 $('wayfinding-route-end').setAttribute('cy',String(endY));
 if(renderer){renderer.setRoute(route);paint()}
}
function updateMode(){
 const visible=!!renderer&&!useDiagram;
 canvas.hidden=!visible;labels.hidden=!visible;diagram.hidden=visible;
 tools.hidden=!renderer;
 for(const id of ['map-left','map-right','map-reset'])$(id).disabled=!visible;
 $('map-toggle').setAttribute('aria-pressed',String(useDiagram));
 $('map-toggle').textContent=useDiagram?'Show 3D model':'Show overhead diagram';
 viewStatus(visible?'3D model · drag horizontally, use arrow keys or choose a view control.':'Overhead diagram · every destination includes written steps.');
 stage.dataset.mode=visible?'3d':'diagram';
 if(visible)paint();
}
async function start(){
 if(loading||renderer)return;
 loading=true;
 try{
   const {createFloorRenderer}=await import('./wayfinding-3d.mjs');
   renderer=createFloorRenderer(canvas);renderer.setRoute(routes[selected]);
 }catch{
   renderer=null;
 }finally{
   loading=false;
   updateMode();
 }
}
function rotate(yaw,tilt=0){
 if(!renderer||useDiagram)return;
 view=moveView(view,yaw,tilt);
 paint();
}
$('wayfinding-stops').hidden=false;
for(const button of choices)button.addEventListener('click',()=>activateRoute(button.dataset.stop));
$('map-left').addEventListener('click',()=>rotate(-.29));
$('map-right').addEventListener('click',()=>rotate(.29));
$('map-reset').addEventListener('click',()=>{view={...initialView};paint()});
$('map-toggle').addEventListener('click',()=>{useDiagram=!useDiagram;updateMode()});
canvas.addEventListener('keydown',event=>{
 const change={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,.10],ArrowDown:[0,-.10]}[event.key];
 if(!change)return;
 event.preventDefault();rotate(...change);
});
canvas.addEventListener('pointerdown',event=>{
 if(event.pointerType==='mouse'&&event.button!==0)return;
 dragging={id:event.pointerId,x:event.clientX};
 canvas.setPointerCapture(event.pointerId);canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove',event=>{
 if(!dragging||dragging.id!==event.pointerId||event.clientX===dragging.x)return;
 const dx=event.clientX-dragging.x;dragging.x=event.clientX;
 rotate(dx*.010);
});
function endDrag(event){
 if(dragging?.id===event.pointerId){dragging=null;canvas.classList.remove('dragging')}
}
canvas.addEventListener('pointerup',endDrag);
canvas.addEventListener('pointercancel',endDrag);
canvas.addEventListener('lostpointercapture',endDrag);
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault();
 renderer=null;updateMode();viewStatus('The 3D renderer is unavailable. Use the overhead diagram and written route.');
});
canvas.addEventListener('webglcontextrestored',()=>void start());
if('ResizeObserver' in globalThis)new ResizeObserver(paint).observe(stage);
else globalThis.addEventListener('resize',paint,{passive:true});
if('IntersectionObserver' in globalThis){
 const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();void start()}
 },{rootMargin:'260px'});
 observer.observe(stage);
}else void start();
