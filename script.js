"use strict";
const $=id=>document.getElementById(id);
const canvas=$("game"),ctx=canvas.getContext("2d");
const N=20,CELL=canvas.width/N;
let snake,dir,queue,food,score,timer=null,playing=false,paused=false,over=false;
let best=Number(localStorage.getItem("neonSnakeBest")||0);
$("best").textContent=best;

function placeFood(){
  while(true){
    const f={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)};
    if(!snake.some(s=>s.x===f.x&&s.y===f.y)){food=f;return;}
  }
}
function reset(){
  snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}];
  dir={x:1,y:0};queue=[];score=0;over=false;paused=false;
  placeFood();updateHud();draw();
}
function updateHud(){
  $("score").textContent=score;
  $("best").textContent=best;
  $("length").textContent=snake.length;
  $("speedLabel").textContent=$("speed").selectedOptions[0].textContent;
}
function draw(){
  ctx.fillStyle="#050807";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="rgba(120,160,140,.08)";ctx.lineWidth=1;
  for(let i=1;i<N;i++){ctx.beginPath();ctx.moveTo(i*CELL,0);ctx.lineTo(i*CELL,canvas.height);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,i*CELL);ctx.lineTo(canvas.width,i*CELL);ctx.stroke();}
  // food orb
  const fx=food.x*CELL+CELL/2,fy=food.y*CELL+CELL/2;
  const g=ctx.createRadialGradient(fx,fy,1,fx,fy,CELL*.7);
  g.addColorStop(0,"#fff");g.addColorStop(.4,"#ff4d6d");g.addColorStop(1,"rgba(255,77,109,0)");
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(fx,fy,CELL*.7,0,Math.PI*2);ctx.fill();
  // snake
  snake.forEach((s,i)=>{
    const t=i/Math.max(1,snake.length-1);
    ctx.fillStyle=i===0?"#a7ffd2":`rgb(${Math.round(57-30*t)},${Math.round(255-90*t)},${Math.round(154+60*t)})`;
    const pad=i===0?1:2,r=6;
    ctx.beginPath();ctx.roundRect(s.x*CELL+pad,s.y*CELL+pad,CELL-pad*2,CELL-pad*2,r);ctx.fill();
  });
  // eyes
  const h=snake[0],ex=h.x*CELL+CELL/2,ey=h.y*CELL+CELL/2;
  ctx.fillStyle="#04140a";
  [[-4,-4],[4,-4]].forEach(o=>{ctx.beginPath();ctx.arc(ex+o[0]+dir.x*3,ey+o[1]+dir.y*3,2.2,0,Math.PI*2);ctx.fill();});
}
function step(){
  if(queue.length){const d=queue.shift();if(!(d.x===-dir.x&&d.y===-dir.y))dir=d;}
  const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
  const eats=head.x===food.x&&head.y===food.y;
  const body=eats?snake:snake.slice(0,-1);
  if(head.x<0||head.y<0||head.x>=N||head.y>=N||body.some(s=>s.x===head.x&&s.y===head.y)){return gameOver();}
  snake.unshift(head);
  if(eats){score+=10;if(score>best){best=score;localStorage.setItem("neonSnakeBest",best);}placeFood();}
  else snake.pop();
  updateHud();draw();
}
function startLoop(){clearInterval(timer);timer=setInterval(step,Number($("speed").value));}
function start(){
  if(over||!playing)reset();
  playing=true;paused=false;$("pauseBtn").textContent="❚❚ Pause";
  $("overlay").classList.add("hidden");startLoop();
}
function gameOver(){
  over=true;playing=false;clearInterval(timer);
  $("overlayTitle").textContent="Game Over";
  $("overlayText").textContent=`Score ${score} · Length ${snake.length} · Best ${best}. ${score>=best&&score>0?"New best — champion run!":"One more run?"}`;
  $("overlayBtn").textContent="↻ Play Again";
  $("overlay").classList.remove("hidden");draw();
}
function togglePause(){
  if(!playing)return;
  paused=!paused;
  if(paused){clearInterval(timer);$("pauseBtn").textContent="▶ Resume";
    $("overlayTitle").textContent="Paused";$("overlayText").textContent="Take a breath. Your snake is waiting.";
    $("overlayBtn").textContent="▶ Resume";$("overlay").classList.remove("hidden");}
  else start();
}
function setDir(x,y){
  const last=queue.length?queue[queue.length-1]:dir;
  if(last.x===-x&&last.y===-y)return;
  if(last.x===x&&last.y===y)return;
  if(queue.length<3)queue.push({x,y});
  if(!playing&&!over)start();
}
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
document.querySelectorAll("[data-dir]").forEach(b=>{
  b.addEventListener("click",()=>{const d=DIRS[b.dataset.dir];setDir(d[0],d[1]);});
});
document.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  const map={arrowup:"up",w:"up",arrowdown:"down",s:"down",arrowleft:"left",a:"left",arrowright:"right",d:"right"};
  if(map[k]){e.preventDefault();const d=DIRS[map[k]];setDir(d[0],d[1]);}
  else if(e.key===" "){e.preventDefault();playing?togglePause():start();}
  else if(e.key==="Enter"){over||!playing?start():null;}
});
let tx=0,ty=0;
canvas.addEventListener("touchstart",e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY;},{passive:true});
canvas.addEventListener("touchend",e=>{
  const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
  if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
  if(Math.abs(dx)>Math.abs(dy))setDir(dx>0?1:-1,0);else setDir(0,dy>0?1:-1);
},{passive:true});
$("overlayBtn").addEventListener("click",()=>paused?togglePause():start());
$("pauseBtn").addEventListener("click",togglePause);
$("restartBtn").addEventListener("click",()=>{reset();start();});
$("speed").addEventListener("change",()=>{updateHud();if(playing&&!paused)startLoop();});
reset();
