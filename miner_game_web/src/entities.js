import {TILE_SIZE, WORLD_WIDTH, LADDER_X, PICKAXES, canMine, getDrops} from './rules.js';

export class Player{
  constructor(x,y){
    this.x = x; // in tiles
    this.y = y; // in tiles
    this.pixelX = x*TILE_SIZE;
    this.pixelY = y*TILE_SIZE;
    this.vx = 0; this.vy = 0;
    this.onLadder = true;
    this.facing = 1;
    this.coins = 0;
    this.pickTier = "basic";
    this.pickDur = PICKAXES[this.pickTier].durability;
    this.lastSwingAt = 0;
    this.inventory = {}; // item -> count
  }
  addItem(item, count=1){
    if(!item) return;
    const cur = Object.values(this.inventory).reduce((a,b)=>a+b,0);
    if(cur>=20) return; // simple stack limit (20 total items)
    this.inventory[item]=(this.inventory[item]||0)+count;
  }
  hasMats(mats){
    return Object.entries(mats).every(([k,v])=>(this.inventory[k]||0)>=v);
  }
  consumeMats(mats){
    for(const [k,v] of Object.entries(mats)){
      this.inventory[k]-=v;
      if(this.inventory[k]<=0) delete this.inventory[k];
    }
  }
}

export function tryMine(world, player, now){
  const tier = PICKAXES[player.pickTier];
  const cd = tier.cooldown*1000;
  if(now - player.lastSwingAt < cd) return {ok:false, reason:"cooldown"};
  if(player.pickDur<=0 && player.pickTier!=="super") return {ok:false, reason:"broken"};

  // target tile in front (left/right) or down if on ladder
  let tx = player.x + (player.onLadder?0:player.facing);
  let ty = player.y + (player.onLadder?1:0);
  tx = Math.max(0, Math.min(WORLD_WIDTH-1, tx));
  const tile = world.getTile(tx, ty);
  if(!canMine(tile, player.pickTier)) return {ok:false, reason:"hard"};

  // break it
  world.setTile(tx, ty, "empty");
  // ladder auto-extend if tile was under ladder
  if(tx===world.ladderX && ty===world.ladderDepth+1){
    world.ladderDepth++;
  }
  // durability
  if(player.pickTier!=="super"){
    player.pickDur = Math.max(0, player.pickDur-1);
  }
  // drop
  const drop = getDrops(tile);
  const mult = PICKAXES[player.pickTier].dropsMult||1;
  if(drop){
    for(let i=0;i<mult;i++) player.addItem(drop,1);
  }
  player.lastSwingAt = now;
  return {ok:true, tile, drop};
}
