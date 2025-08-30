import {TILE_SIZE, WORLD_WIDTH, LADDER_X, CHUNK_HEIGHT, START_LADDER_DEPTH, FINAL_CHEST_LAYER, PRICES, PICKAXES, REPAIRS, UPGRADE_COSTS, pickBlockTypeAtDepth} from './rules.js';
import {Player, tryMine} from './entities.js';
import {saveGame, loadGame} from './save.js';

export class World{
  constructor(){
    this.tiles = new Map(); // key "x,y" -> type
    this.width = WORLD_WIDTH;
    this.ladderX = LADDER_X;
    this.ladderDepth = START_LADDER_DEPTH;
    this.chestCollected = false;
  }
  key(x,y){return x+','+y}
  getTile(x,y){
    // surface y==0 is air
    if(y<=0) return "air";
    const k=this.key(x,y);
    if(this.tiles.has(k)) return this.tiles.get(k);
    // generate new tile
    let t = "stone";
    if(x===this.ladderX && y<=this.ladderDepth) t="ladder";
    else if(x===this.ladderX && y===FINAL_CHEST_LAYER && !this.chestCollected) t="chest";
    else t = pickBlockTypeAtDepth(y);
    this.tiles.set(k,t);
    return t;
  }
  setTile(x,y,t){
    this.tiles.set(this.key(x,y), t);
  }
}

export class Game{
  constructor(canvas){
    this.c = canvas.getContext('2d');
    this.canvas = canvas;
    this.scale = 2; // render scale
    this.offsetY = 0; // camera vertical offset in pixels
    this.world = new World();
    this.player = new Player(LADDER_X, 0);
    this.mode = "menu"; // menu, playing, paused
    this.menuIndex = 0;
    this.message = "";
    this.images = this.loadImages();
    this.bindInputs();
    this.lastTime = performance.now();
    requestAnimationFrame(this.frame);
  }

  loadImages(){
    const names = ["miner","tileset","ladder","npc_shop","npc_smith","menu_bg","chest"];
    const imgs = {};
    for(const n of names){
      const img = new Image();
      img.src = `assets/${n}.png`;
      img.onerror = ()=>{}; // fallback to simple shapes when missing
      imgs[n]=img;
    }
    return imgs;
  }

  bindInputs(){
    this.keys = new Set();
    addEventListener('keydown', e=>{
      if(e.repeat) return;
      if(this.mode==="menu"){
        if(e.key==="ArrowUp") this.menuIndex = (this.menuIndex+2)%3;
        if(e.key==="ArrowDown") this.menuIndex = (this.menuIndex+1)%3;
        if(e.key==="Enter"){
          if(this.menuIndex===0){ this.newGame(); }
          if(this.menuIndex===1){ const s=loadGame(); if(s) this.loadState(s); }
          if(this.menuIndex===2){ /* quit noop in browser */ }
        }
        return;
      }
      if(e.key==="Escape" || e.key.toLowerCase()==="p"){
        this.mode = (this.mode==="paused")?"playing":"paused";
        return;
      }
      this.keys.add(e.key);
      if(e.key===" "){
        if(this.mode==="playing"){
          const res = tryMine(this.world, this.player, performance.now());
          if(res.ok && res.tile==="chest"){
            this.world.chestCollected = true;
            this.player.pickTier = "super";
            this.player.pickDur = Infinity;
            this.message = "You obtained the SUPER PICKAXE!";
          }else if(!res.ok){
            if(res.reason==="hard") this.message = "Pickaxe too weak.";
            if(res.reason==="cooldown") this.message = "Swing cooling down.";
            if(res.reason==="broken") this.message = "Pickaxe is broken! Repair it.";
          }else{
            this.message = res.drop?`+1 ${res.drop}`:"";
          }
        }
      }
      if(this.mode==="paused"){
        if(e.key.toLowerCase()==="s"){
          const ok = saveGame(this.serialize());
          this.message = ok?"Game Saved":"Save failed";
        }
        if(e.key.toLowerCase()==="l"){
          const s = loadGame(); if(s) this.loadState(s);
        }
      }
    });
    addEventListener('keyup', e=>this.keys.delete(e.key));
  }

  newGame(){
    this.world = new World();
    this.player = new Player(LADDER_X, 0);
    this.player.coins = 0;
    this.mode = "playing";
    this.message = "Mine with SPACE. Pause with ESC.";
  }

  serialize(){
    return {
      player:{
        x:this.player.x, y:this.player.y, coins:this.player.coins,
        pickTier:this.player.pickTier, pickDur:this.player.pickDur,
        inventory:this.player.inventory
      },
      world:{
        ladderDepth:this.world.ladderDepth,
        chestCollected:this.world.chestCollected,
        tiles:[...this.world.tiles.entries()]
      }
    };
  }

  loadState(state){
    this.world = new World();
    this.world.ladderDepth = state.world.ladderDepth;
    this.world.chestCollected = state.world.chestCollected;
    this.world.tiles = new Map(state.world.tiles);
    this.player = new Player(state.player.x, state.player.y);
    this.player.coins = state.player.coins;
    this.player.pickTier = state.player.pickTier;
    this.player.pickDur = state.player.pickDur;
    this.player.inventory = state.player.inventory||{};
    this.mode = "playing";
    this.message = "Loaded.";
  }

  update(dt){
    if(this.mode!=="playing") return;
    // movement
    const speed = 6*dt; // tiles per second scaled by dt
    // Ladder check
    this.player.onLadder = (this.player.x===this.world.ladderX);
    if(this.keys.has("ArrowLeft")){ this.player.x = Math.max(0, this.player.x-1); this.player.facing=-1; }
    if(this.keys.has("ArrowRight")){ this.player.x = Math.min(WORLD_WIDTH-1, this.player.x+1); this.player.facing=1; }
    if(this.player.onLadder){
      if(this.keys.has("ArrowUp")){ this.player.y = Math.max(0, this.player.y-1); }
      if(this.keys.has("ArrowDown")){
        // only go down if ladder extends
        if(this.player.y < this.world.ladderDepth) this.player.y += 1;
      }
    }
    // camera follows player
    const target = (this.player.y*TILE_SIZE*this.scale) - this.canvas.height*0.4;
    this.offsetY += (target - this.offsetY)*0.1;
  }

  draw(){
    const ctx = this.c;
    const s = this.scale;
    ctx.clearRect(0,0,this.canvas.width,this.canvas.height);

    if(this.mode==="menu"){
      this.drawMenu(ctx);
      return;
    }

    // visible tiles range
    const topY = Math.max(0, Math.floor((this.offsetY)/(TILE_SIZE*s)) - 2);
    const bottomY = topY + Math.ceil(this.canvas.height/(TILE_SIZE*s)) + 4;

    for(let y=topY; y<bottomY; y++){
      for(let x=0;x<WORLD_WIDTH;x++){
        let t = this.world.getTile(x,y);
        this.drawTile(ctx, x, y, t);
      }
    }

    // draw NPCs at surface near ladder
    this.drawNPCs(ctx);

    // draw player
    this.drawPlayer(ctx);

    // UI
    this.drawHUD(ctx);

    if(this.mode==="paused"){
      this.drawPause(ctx);
    }
  }

  drawMenu(ctx){
    const w=this.canvas.width,h=this.canvas.height;
    // background
    ctx.fillStyle="#1f1b16"; ctx.fillRect(0,0,w,h);
    // title
    ctx.fillStyle="#f3d38a"; ctx.font="64px monospace"; ctx.textAlign="center";
    ctx.fillText("MINER'S QUEST", w/2, h/2-80);
    ctx.font="24px monospace"; ctx.fillStyle="#e7c067";
    const items=["START NEW GAME","LOAD GAME","QUIT"];
    items.forEach((t,i)=>{
      const y=h/2+ i*36;
      ctx.fillStyle = (i===this.menuIndex) ? "#ffffff" : "#c9b37a";
      ctx.fillText(t, w/2, y);
    });
    ctx.textAlign="left";
  }

  drawTile(ctx,x,y,t){
    const s=this.scale;
    const px = x*TILE_SIZE*s;
    const py = y*TILE_SIZE*s - this.offsetY;
    // colors per tile if no images
    const colors = {
      air: null,
      dirt: "#5b3d26",
      stone: "#3b3b3f",
      coal: "#2f2f33",
      iron: "#7a4d3a",
      gold: "#9f7f28",
      diamond: "#2aa1b2",
      ladder: "#7b5531",
      chest: "#6b3e12",
      empty: "#1b1b1d",
    };
    const col = colors[t] ?? "#2a2a2a";
    if(t!=="air"){
      ctx.fillStyle=col; ctx.fillRect(px,py,TILE_SIZE*s,TILE_SIZE*s);
      // simple decorations
      if(t==="ladder"){
        ctx.fillStyle="#3b2a18";
        for(let i=0;i<3;i++){
          ctx.fillRect(px+4*s, py+i*10*s, 24*s, 3*s);
        }
      }
      if(t==="chest"){
        ctx.fillStyle="#d7b26a"; ctx.fillRect(px+8*s, py+14*s, 16*s, 4*s);
      }
    }
  }

  drawNPCs(ctx){
    const s=this.scale;
    const y = - this.offsetY; // surface y=0
    // Shop left of ladder
    const shopX = (this.world.ladderX-2)*TILE_SIZE*s;
    const smithX = (this.world.ladderX+2)*TILE_SIZE*s;
    // stands
    ctx.fillStyle="#6c4a2a";
    ctx.fillRect(shopX, y, TILE_SIZE*s, TILE_SIZE*s);
    ctx.fillRect(smithX, y, TILE_SIZE*s, TILE_SIZE*s);
    // labels
    ctx.fillStyle="#fff"; ctx.font="12px monospace"; ctx.textAlign="center";
    ctx.fillText("SHOP", shopX+TILE_SIZE*s/2, y-6);
    ctx.fillText("SMITH", smithX+TILE_SIZE*s/2, y-6);
    ctx.textAlign="left";
    // interaction prompts
    const px = this.player.x, py=this.player.y;
    if(py===0 && Math.abs(px-(this.world.ladderX-2))<=1){
      this.drawBubble("Press E to SELL", shopX+TILE_SIZE*s/2, y-14);
      if(this.keys && this.keys.has('e')) this.sellAll();
    }
    if(py===0 && Math.abs(px-(this.world.ladderX+2))<=1){
      this.drawBubble("U:UPGRADE  R:REPAIR", smithX+TILE_SIZE*s/2, y-14);
      if(this.keys && this.keys.has('u')) this.tryUpgrade();
      if(this.keys && this.keys.has('r')) this.tryRepair();
    }
  }

  drawBubble(text,cx,cy){
    const ctx=this.c;
    ctx.save();
    ctx.textAlign="center"; ctx.font="12px monospace";
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle="rgba(0,0,0,.6)";
    ctx.fillRect(cx-w/2, cy-16, w, 18);
    ctx.fillStyle="#fff"; ctx.fillText(text, cx, cy-3);
    ctx.restore();
  }

  sellAll(){
    let gained = 0;
    for(const [item,count] of Object.entries(this.player.inventory)){
      const price = PRICES[item]??0;
      gained += price*count;
    }
    this.player.inventory = {};
    this.player.coins += gained;
    this.message = `Sold items for ${gained} coins.`;
  }

  tryUpgrade(){
    const order = ["basic","copper","iron","steel","diamond","super"];
    const idx = order.indexOf(this.player.pickTier);
    if(idx<0 || idx>=order.length-2){ this.message="No upgrades available."; return; }
    const next = order[idx+1];
    const cost = (UPGRADE_COSTS[next]||Infinity);
    if(this.player.coins>=cost){
      this.player.coins -= cost;
      this.player.pickTier = next;
      this.player.pickDur = PICKAXES[next].durability;
      this.message = `Upgraded to ${PICKAXES[next].name} Pickaxe!`;
    }else{
      this.message = "Not enough coins.";
    }
  }

  tryRepair(){
    const tier = this.player.pickTier;
    if(tier==="super"){ this.message="Super pickaxe needs no repair."; return; }
    const cfg = REPAIRS[tier];
    if(!cfg){ this.message="Cannot repair."; return; }
    if(this.player.coins < cfg.coins){ this.message="Not enough coins."; return; }
    if(!this.player.hasMats(cfg.mats)){ this.message="Missing materials."; return; }
    this.player.coins -= cfg.coins;
    this.player.consumeMats(cfg.mats);
    this.player.pickDur = PICKAXES[tier].durability;
    this.message = "Pickaxe repaired.";
  }

  drawPlayer(ctx){
    const s=this.scale;
    const px = this.player.x*TILE_SIZE*s;
    const py = this.player.y*TILE_SIZE*s - this.offsetY;
    ctx.fillStyle="#c46b3b"; // boots
    ctx.fillRect(px+10*s, py+22*s, 12*s, 10*s);
    ctx.fillStyle="#2f5f9f"; // overalls
    ctx.fillRect(px+8*s, py+8*s, 16*s, 16*s);
    ctx.fillStyle="#d09b36"; // helmet
    ctx.fillRect(px+6*s, py+2*s, 20*s, 8*s);
  }

  drawHUD(ctx){
    const w=this.canvas.width;
    ctx.fillStyle="rgba(0,0,0,.4)";
    ctx.fillRect(0,0,w,26);
    ctx.fillStyle="#fff"; ctx.font="14px monospace";
    ctx.fillText(`Depth: ${this.player.y}  Coins: ${this.player.coins}  Pick: ${this.player.pickTier.toUpperCase()} (${isFinite(this.player.pickDur)?this.player.pickDur:"∞"})`, 8, 18);
    if(this.message){
      ctx.textAlign="right"; ctx.fillText(this.message, w-8, 18); ctx.textAlign="left";
    }
  }

  drawPause(ctx){
    const w=this.canvas.width,h=this.canvas.height;
    ctx.fillStyle="rgba(0,0,0,.6)";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#fff"; ctx.font="24px monospace"; ctx.textAlign="center";
    ctx.fillText("PAUSED", w/2, h/2-20);
    ctx.font="16px monospace";
    ctx.fillText("S: Save   L: Load   ESC: Resume", w/2, h/2+10);
    ctx.textAlign="left";
  }

  frame = (t)=>{
    const dt = Math.min(1/15,(t-this.lastTime)/1000);
    this.lastTime = t;
    this.update(dt);
    this.draw();
    requestAnimationFrame(this.frame);
  }
}
