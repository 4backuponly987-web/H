
(() => {
'use strict';
const $=id=>document.getElementById(id), SIZE=8;
let board=Array.from({length:SIZE},()=>Array(SIZE).fill(0));
let score=0,best=Number(localStorage.getItem('blockGridBest')||0);
let pieces=[],selectedPiece=null,dragging=null,ghost=null,gameEnded=false,comboChain=0,colorToggle=1;

const SHAPES=[
[[1]],[[1,1]],[[1],[1]],[[1,1,1]],[[1],[1],[1]],[[1,1,1,1]],[[1],[1],[1],[1]],
[[1,1],[1,1]],[[1,1,1],[1,0,0]],[[1,1,1],[0,0,1]],[[1,0],[1,0],[1,1]],[[0,1],[0,1],[1,1]],
[[1,1],[1,0]],[[1,1],[0,1]],[[1,0],[1,1]],[[0,1],[1,1]],[[1,1,1],[0,1,0]],[[1,0],[1,1],[1,0]],
[[0,1,0],[1,1,1]],[[0,1],[1,1],[0,1]],[[1,1,1],[1,1,1]],[[1,1],[1,1],[1,1]]
];

const clone=s=>s.map(r=>r.slice());
function randomShape(){const r=Math.random();const pool=r<.3?SHAPES.slice(0,7):r<.85?SHAPES.slice(7,20):SHAPES.slice(20);return clone(pool[Math.floor(Math.random()*pool.length)])}
function cells(shape){const a=[];shape.forEach((row,y)=>row.forEach((v,x)=>{if(v)a.push([x,y])}));return a}
const w=s=>Math.max(...s.map(r=>r.length)), h=s=>s.length;

function buildBoard(){const el=$('board');el.innerHTML='';for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const c=document.createElement('div');c.className='cell';c.dataset.x=x;c.dataset.y=y;c.addEventListener('click',()=>boardTap(x,y));el.appendChild(c)}}
function renderBoard(){
  document.querySelectorAll('.cell').forEach(c=>{
    const x=+c.dataset.x,y=+c.dataset.y,val=board[y][x];
    c.className='cell'+(val?(' filled color'+val):'');
  });
}
function renderStats(){$('score').textContent=score.toLocaleString();$('best').textContent=best.toLocaleString()}
function pieceNode(shape,color=1,cellSize=22){
  const g=document.createElement('div');
  g.className='piece-grid';
  g.style.gridTemplateColumns=`repeat(${w(shape)},${cellSize}px)`;
  g.style.gridTemplateRows=`repeat(${h(shape)},${cellSize}px)`;
  for(let y=0;y<h(shape);y++)for(let x=0;x<w(shape);x++){
    const d=document.createElement('div');
    if(shape[y]?.[x])d.className='block color'+color;
    else{
      d.className='empty-block';
      d.style.width=d.style.height=cellSize+'px';
    }
    g.appendChild(d);
  }
  return g;
}
function renderTray(){const tray=$('tray');tray.innerHTML='';pieces.forEach((p,i)=>{const s=document.createElement('div');s.className='piece-slot'+(p.used?' used':'')+(selectedPiece===i?' selected':'');if(!p.used)s.appendChild(pieceNode(p.shape,p.color));s.addEventListener('click',()=>{if(!dragging)selectPiece(i)});s.addEventListener('pointerdown',e=>pointerDown(e,i));tray.appendChild(s)})}
function newTray(){
  pieces=[0,1,2].map(()=>{
    const color=colorToggle;
    colorToggle=colorToggle===1?2:1;
    return {shape:randomShape(),used:false,color};
  });
  selectedPiece=null;
  renderTray();
  if(!anyMove())endGame();
}
function selectPiece(i){if(gameEnded||pieces[i].used)return;selectedPiece=selectedPiece===i?null:i;renderTray();$('message').textContent=selectedPiece===null?'Choose a piece.':'Tap the board to place it.'}
function canPlace(shape,bx,by){for(const [dx,dy] of cells(shape)){const x=bx+dx,y=by+dy;if(x<0||x>=SIZE||y<0||y>=SIZE||board[y][x])return false}return true}
function place(i,bx,by){if(gameEnded||pieces[i].used||!canPlace(pieces[i].shape,bx,by))return false;const cs=cells(pieces[i].shape);cs.forEach(([dx,dy])=>board[by+dy][bx+dx]=pieces[i].color);score+=cs.length*10;pieces[i].used=true;selectedPiece=null;clearLines();renderBoard();renderTray();renderStats();if(pieces.every(p=>p.used))newTray();else if(!anyMove())endGame();return true}
function boardTap(x,y){if(selectedPiece===null||gameEnded)return;const p=pieces[selectedPiece];if(!canPlace(p.shape,x,y)){preview(p.shape,x,y,false,p.color);$('message').textContent='That piece does not fit there.';setTimeout(clearPreview,350);return}place(selectedPiece,x,y)}
function clearLines(){const rows=[],cols=[];for(let y=0;y<SIZE;y++)if(board[y].every(Boolean))rows.push(y);for(let x=0;x<SIZE;x++)if(board.every(r=>r[x]))cols.push(x);const n=rows.length+cols.length;if(!n){comboChain=0;$('combo').textContent='';$('message').textContent='Nice. Keep going.';return}comboChain++;const set=new Set();rows.forEach(y=>{for(let x=0;x<SIZE;x++)set.add(`${x},${y}`)});cols.forEach(x=>{for(let y=0;y<SIZE;y++)set.add(`${x},${y}`)});const bonus=n*100+(n>1?(n-1)*75:0)+(comboChain>1?(comboChain-1)*50:0);score+=bonus;set.forEach(k=>{const [x,y]=k.split(',').map(Number);board[y][x]=0});$('message').textContent=`Cleared ${n} line${n===1?'':'s'}! +${bonus}`;$('combo').textContent=(n>1||comboChain>1)?`COMBO ×${Math.max(n,comboChain)} 🔥`:''}
function anyMove(){return pieces.some(p=>{if(p.used)return false;for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(canPlace(p.shape,x,y))return true;return false})}
function endGame(){gameEnded=true;if(score>best){best=score;localStorage.setItem('blockGridBest',String(best))}renderStats();$('finalScore').textContent=`Score ${score.toLocaleString()} • Best ${best.toLocaleString()}`;$('gameOver').classList.remove('hidden')}
function restart(){board=Array.from({length:SIZE},()=>Array(SIZE).fill(0));score=0;comboChain=0;gameEnded=false;selectedPiece=null;colorToggle=1;$('gameOver').classList.add('hidden');$('combo').textContent='';$('message').textContent='Place all three pieces to get a new set.';renderBoard();renderStats();newTray()}

function clearPreview(){
  document.querySelectorAll('.cell.preview,.cell.invalid,.cell.line-ready').forEach(c=>c.classList.remove('preview','invalid','line-ready','color1','color2'));
  renderBoard();
}
function predictedClears(shape,bx,by){
  const temp=board.map(r=>r.slice());
  for(const [dx,dy] of cells(shape)){
    const x=bx+dx,y=by+dy;
    if(x>=0&&x<SIZE&&y>=0&&y<SIZE)temp[y][x]=-1;
  }
  const rows=[],cols=[];
  for(let y=0;y<SIZE;y++)if(temp[y].every(Boolean))rows.push(y);
  for(let x=0;x<SIZE;x++)if(temp.every(r=>r[x]))cols.push(x);
  return {rows,cols};
}
function preview(shape,bx,by,ok,color=1){
  clearPreview();
  for(const [dx,dy] of cells(shape)){
    const x=bx+dx,y=by+dy;
    const c=document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
    if(c){
      c.classList.add(ok?'preview':'invalid');
      if(ok)c.classList.add('color'+color);
    }
  }
  if(ok){
    const clears=predictedClears(shape,bx,by);
    clears.rows.forEach(y=>{
      for(let x=0;x<SIZE;x++){
        const c=document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
        if(c)c.classList.add('line-ready');
      }
    });
    clears.cols.forEach(x=>{
      for(let y=0;y<SIZE;y++){
        const c=document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
        if(c)c.classList.add('line-ready');
      }
    });
    const n=clears.rows.length+clears.cols.length;
    if(n>0)$('message').textContent=n===1?'Release to clear a line!':'Release to clear '+n+' lines!';
  }
}
function boardPos(clientX,clientY,shape){const r=$('board').getBoundingClientRect();if(clientX<r.left||clientX>r.right||clientY<r.top||clientY>r.bottom)return null;const gap=5,pad=8,cw=(r.width-pad*2-gap*7)/8,ch=(r.height-pad*2-gap*7)/8;let x=Math.floor((clientX-r.left-pad)/(cw+gap));let y=Math.floor((clientY-r.top-pad)/(ch+gap));return{x,y}}
function boardCellSize(){
  const r=$('board').getBoundingClientRect();
  const gap=window.innerWidth<=520?4:5;
  const pad=window.innerWidth<=520?6:8;
  return (r.width-pad*2-gap*7)/8;
}
function makeGhost(shape,color){
  const g=document.createElement('div');
  g.className='drag-ghost';
  const size=boardCellSize();
  g.style.setProperty('--ghost-cell',size+'px');
  g.appendChild(pieceNode(shape,color,size));
  document.body.appendChild(g);
  return g;
}
function pointerDown(e,i){if(gameEnded||pieces[i].used)return;e.preventDefault();dragging={i,id:e.pointerId};selectedPiece=i;renderTray();ghost=makeGhost(pieces[i].shape,pieces[i].color);ghost.style.left=e.clientX+'px';ghost.style.top=(e.clientY-72)+'px';window.addEventListener('pointermove',pointerMove,{passive:false});window.addEventListener('pointerup',pointerUp,{passive:false});window.addEventListener('pointercancel',pointerUp,{passive:false})}
function pointerMove(e){if(!dragging||e.pointerId!==dragging.id)return;e.preventDefault();ghost.style.left=e.clientX+'px';ghost.style.top=(e.clientY-72)+'px';const p=pieces[dragging.i],pos=boardPos(e.clientX,e.clientY-72,p.shape);clearPreview();if(pos)preview(p.shape,pos.x,pos.y,canPlace(p.shape,pos.x,pos.y),p.color)}
function pointerUp(e){if(!dragging||e.pointerId!==dragging.id)return;e.preventDefault();const i=dragging.i,p=pieces[i],pos=boardPos(e.clientX,e.clientY-72,p.shape);if(pos&&canPlace(p.shape,pos.x,pos.y))place(i,pos.x,pos.y);else renderTray();clearPreview();if(ghost){ghost.remove();ghost=null}dragging=null;window.removeEventListener('pointermove',pointerMove);window.removeEventListener('pointerup',pointerUp);window.removeEventListener('pointercancel',pointerUp)}

$('restart').addEventListener('click',restart);$('again').addEventListener('click',restart);
buildBoard();renderStats();restart();

async function setupOffline(){const state=$('offlineState');if(!('serviceWorker'in navigator)){state.textContent='Unavailable';return}try{state.textContent='Preparing…';const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});await navigator.serviceWorker.ready;if(reg.waiting)reg.waiting.postMessage('SKIP_WAITING');await new Promise(r=>setTimeout(r,1200));const req=['./index.html','./style.css','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];let ok=true;for(const p of req){const hit=await caches.match(new URL(p,location.href).href,{ignoreSearch:true});if(!hit){ok=false;break}}if(ok){state.textContent='Ready ✓';state.style.color='#18c37e';$('message').textContent='Offline Ready ✓ — you can add this to your Home Screen.'}else{state.textContent='Retrying…';if(!sessionStorage.getItem('blockGridOfflineReload')){sessionStorage.setItem('blockGridOfflineReload','1');setTimeout(()=>location.reload(),700)}else state.textContent='Not ready'}}catch(e){state.textContent='Not ready';console.error(e)}}
window.addEventListener('load',setupOffline);
})();
