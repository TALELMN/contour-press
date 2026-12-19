import { contours } from './contours.js';
import { plate, width, height } from './plate.js';
import { settings, defaults, ranges, palettes } from './settings.js';
import { terrain, forms } from './terrain.js';

const $ = selector => document.querySelector(selector);
const panel = $('#panel');
const paper = $('#paper');
const stage = $('#stage');
let state = settings(location.search);
let geometry, field, fieldKey, lastLevels, current;
let timer;

for (const [key,{name}] of Object.entries(forms)) $('#form').add(new Option(name,key));
for (const [key,[name,ink,accent,stock]] of Object.entries(palettes)) {
  const label = document.createElement('label');
  label.title = name;
  label.style.backgroundColor = stock;
  label.innerHTML = `<input type="radio" aria-label="${name}" name="palette" value="${key}">
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M0 0h32L0 32Z" fill="${ink}"/><path d="M32 0v32H0Z" fill="${accent}"/></svg>`;
  $('.samples').append(label);
}
for (const [name,[min,max]] of Object.entries(ranges)) {
  panel.elements[name].min = min;
  panel.elements[name].max = max;
}

function announce(text) {
  $('#message').textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => { $('#message').textContent = ''; },2400);
}

function refreshControls() {
  for (const [key,value] of Object.entries(state)) panel.elements[key].value = String(value);
  for (const slider of panel.querySelectorAll('input[type=range]')) {
    const text = slider.id==='levels' ? slider.value : slider.value+'%';
    const percent = (slider.value-slider.min)/(slider.max-slider.min)*100;
    slider.parentElement.style.setProperty('--amount',percent+'%');
    slider.setAttribute('aria-valuetext',text);
    slider.parentElement.querySelector('span').textContent = text;
  }
  $('#elevation').disabled = state.view==='plan';
  $('#color-name').textContent = palettes[state.palette][0];
}

function draw() {
  const key = [state.seed,state.form,state.roughness].join('/');
  if (key!==fieldKey) {
    field = terrain(state);
    fieldKey = key;
    geometry = null;
  }
  if (!geometry || lastLevels!==state.levels) {
    geometry = contours(field,state.levels);
    lastLevels = state.levels;
  }
  current = plate(geometry,state);
  paper.innerHTML = current.xml;
  $('#info').textContent = current.lineCount.toLocaleString('en')+' paths  /  '+state.levels+' levels';
}
let frame;
function update(next) {
  state = next;
  history.replaceState(null,'','?'+new URLSearchParams(state));
  refreshControls();
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
}

panel.addEventListener('input', event => {
  const input = event.target;
  if (input.id==='seed') return;
  update({...state,[input.name]: input.type==='range' ? +input.value : input.value});
});
$('#seed').addEventListener('change',()=>{
  if ($('#seed').checkValidity()) update({...state,seed:+$('#seed').value});
  else {
    $('#seed').value = state.seed;
    announce('Enter a whole number from 1 to 999999');
  }
});
panel.addEventListener('submit',event=>{
  event.preventDefault();
  $('#seed').blur();
});
panel.addEventListener('reset',event=>{
  event.preventDefault();
  fit();
  update({...defaults});
});
$('#shuffle').addEventListener('click',()=>update({...state,seed:1+Math.floor(Math.random()*999999)}));
$('#copy').addEventListener('click',async()=>{
  const url = new URL(location.href);
  url.search = new URLSearchParams(state);
  try {
    await navigator.clipboard.writeText(url.href);
    announce('Print link copied');
  } catch {
    $('dialog input').value=url.href;
    $('dialog').showModal();
    $('dialog input').select();
  }
});

// Zoom is local to the viewer. Neither the URL nor the downloaded art changes.
let zoom = 1, px = 0, py = 0, drag;
function transform() {
  const limitX = Math.max(0,(zoom*paper.offsetWidth-stage.clientWidth)/2);
  const limitY = Math.max(0,(zoom*paper.offsetHeight-stage.clientHeight)/2);
  px = Math.max(-limitX,Math.min(limitX,px));
  py = Math.max(-limitY,Math.min(limitY,py));
  paper.style.transform = 'translate('+px+'px,'+py+'px) scale('+zoom+')';
  stage.classList.toggle('movable',zoom>1);
  $('#less').disabled = zoom===1;
  $('#more').disabled = zoom===4;
  $('#fit').textContent = (zoom*100)+'%';
  $('#fit').setAttribute('aria-label', (zoom*100)+'% zoom, fit artwork');
  if (zoom>1) {
    stage.tabIndex=0;
    stage.setAttribute('aria-label','Drag or use the arrow keys to pan. Press Escape to fit.');
    stage.setAttribute('role','group');
  } else {
    stage.removeAttribute('tabindex');
    stage.removeAttribute('role');
    stage.removeAttribute('aria-label');
  }
}
function fit() { zoom=1; transform(); }
$('#less').onclick = ()=>{ zoom=Math.max(1,zoom-.5); transform(); };
$('#more').onclick = ()=>{ zoom=Math.min(4,zoom+.5); transform(); };
$('#fit').onclick = fit;
stage.addEventListener('pointerdown',e=>{
  if(zoom===1 || !e.isPrimary) return;
  stage.setPointerCapture(e.pointerId);
  drag = {id:e.pointerId,x:e.clientX-px,y:e.clientY-py};
});
stage.addEventListener('pointermove',e=>{
  if (drag?.id!==e.pointerId) return;
  px=e.clientX-drag.x; py=e.clientY-drag.y; transform();
});
stage.addEventListener('lostpointercapture',()=>{ drag=null; });
stage.addEventListener('keydown',e=>{
  if(e.key==='Escape') return fit();
  const delta = {ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];
  if(!delta) return;
  e.preventDefault();
  px+=delta[0]; py+=delta[1]; transform();
});
new ResizeObserver(transform).observe(stage);

const menu = $('#save');
document.addEventListener('click',e=>{ if(!menu.contains(e.target)) menu.open=false; });
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.open) { menu.open=false; menu.querySelector('summary').focus(); }
});
menu.addEventListener('focusout',e=>{ if (!menu.contains(e.relatedTarget)) menu.open=false; });

function download(blob,filename) {
  const a = document.createElement('a');
  a.download = filename;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

async function png(svg) {
  const source = new Image();
  source.src = URL.createObjectURL(svg);
  try {
    await source.decode();
    const canvas = document.createElement('canvas');
    canvas.width=width*3; canvas.height=height*3;
    canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject()));
  } finally { URL.revokeObjectURL(source.src); }
}
menu.querySelectorAll('button').forEach(button=>button.addEventListener('click', async()=>{
  menu.open=false;
  menu.querySelector('summary').focus();
  cancelAnimationFrame(frame);
  draw();
  if(button.id==='print') return window.print();
  const file = new Blob([current.xml],{type:'image/svg+xml;charset=utf-8'});
  const name = 'contour-'+state.form+'-'+state.seed+'-'+state.view;
  try {
    if(button.id==='svg') download(file,name+'.svg');
    else download(await png(file),name+'.png');
  } catch { announce('Could not render PNG. Try SVG instead.'); }
}));

refreshControls();
draw();
transform();
