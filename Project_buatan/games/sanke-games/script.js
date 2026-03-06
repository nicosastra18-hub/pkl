let players = [];
let currentPlayer = 0;
let playerCount = 1;
let snakes = {};
let ladders = {};
let rolling = false;

const board = document.getElementById("board");
const diceImg = document.getElementById("diceImg");
const turnInfo = document.getElementById("turnInfo");

function startGame(count){
  playerCount = count;
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("game").classList.remove("hidden");

  players = [];
  for(let i=0;i<count;i++){
    players.push({pos:0});
  }

  createBoard();
  randomMap();
  updateTurn();
}

function createBoard(){
  board.innerHTML="";
  for(let i=100;i>=1;i--){
    let cell=document.createElement("div");
    cell.classList.add("cell");
    cell.id="cell-"+i;
    cell.innerHTML=i;
    board.appendChild(cell);
  }
}

function randomMap(){
  snakes={};
  ladders={};

  for(let i=0;i<10;i++){
    let head=Math.floor(Math.random()*80)+20;
    let tail=Math.floor(Math.random()*(head-1))+1;
    snakes[head]=tail;
    document.getElementById("cell-"+head).innerHTML+=" 🐍";
  }

  for(let i=0;i<4;i++){
    let start=Math.floor(Math.random()*70)+1;
    let end=start+Math.floor(Math.random()*20)+10;
    if(end<=100){
      ladders[start]=end;
      document.getElementById("cell-"+start).innerHTML+=" 🪜";
    }
  }
}

function updateTurn(){
  turnInfo.innerText="Giliran Player "+(currentPlayer+1);
}

function rollDice(){
  if(rolling) return;
  rolling=true;

  let dice=Math.floor(Math.random()*6)+1;
  diceImg.src="img/dice ("+dice+").png";
  diceImg.style.transform="rotate(360deg)";

  moveStepByStep(dice);
}

function moveStepByStep(steps){
  let player=players[currentPlayer];

  let interval=setInterval(()=>{
    if(steps>0 && player.pos<100){
      player.pos++;
      renderPlayers();
      steps--;
    }else{
      clearInterval(interval);

      if(snakes[player.pos]) player.pos=snakes[player.pos];
      if(ladders[player.pos]) player.pos=ladders[player.pos];

      renderPlayers();

      if(player.pos===100){
        alert("🎉 Player "+(currentPlayer+1)+" Menang!");
        location.reload();
        return;
      }

      if(diceImg.src.includes("(6)")){
        rolling=false;
        return;
      }

      currentPlayer=(currentPlayer+1)%playerCount;
      updateTurn();
      rolling=false;
    }
  },300);
}

function renderPlayers(){
  document.querySelectorAll(".player").forEach(p=>p.remove());

  players.forEach((p,i)=>{
    if(p.pos>0){
      let dot=document.createElement("div");
      dot.classList.add("player","p"+(i+1));
      document.getElementById("cell-"+p.pos).appendChild(dot);
    }
  });
}