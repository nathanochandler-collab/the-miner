// --- Game Rulebook (wired into code) ---
export const TILE_SIZE = 32;             // px per tile
export const WORLD_WIDTH = 9;            // tiles (odd number; ladder in center)
export const LADDER_X = Math.floor(WORLD_WIDTH/2);
export const CHUNK_HEIGHT = 32;          // generate world in chunks to simulate "infinite"
export const START_LADDER_DEPTH = 1;     // initially 1 tile down
export const FINAL_CHEST_LAYER = 100;    // guaranteed super pickaxe chest
export const INVENTORY_LIMIT = 20;       // max item stacks (simple count)
export const START_COINS = 0;

// Pickaxe tiers and stats
export const PICKAXES = {
  basic:   {name:"Basic",   cooldown:1.0,  durability:50,  requirement:0, dropsMult:1,  canMine:["dirt","stone","coal"]},
  copper:  {name:"Copper",  cooldown:0.8,  durability:100, requirement:0, dropsMult:1,  canMine:["dirt","stone","coal","iron"]},
  iron:    {name:"Iron",    cooldown:0.6,  durability:150, requirement:0, dropsMult:1,  canMine:["dirt","stone","coal","iron","gold"]},
  steel:   {name:"Steel",   cooldown:0.4,  durability:200, requirement:0, dropsMult:1,  canMine:["dirt","stone","coal","iron","gold","diamond"]},
  diamond: {name:"Diamond", cooldown:0.25, durability:300, requirement:0, dropsMult:2,  canMine:["dirt","stone","coal","iron","gold","diamond"]},
  super:   {name:"SUPER",   cooldown:0.15, durability:Infinity, requirement:0, dropsMult:2, canMine:["dirt","stone","coal","iron","gold","diamond","bedrock"]}
};

// Repair costs (coins + materials)
export const REPAIRS = {
  basic:   {coins:10, mats:{}},
  copper:  {coins:20, mats:{coal:2}},
  iron:    {coins:30, mats:{iron:2}},
  steel:   {coins:40, mats:{gold:1}},
  diamond: {coins:50, mats:{diamond:1}},
};

// Upgrade shop costs
export const UPGRADE_COSTS = {
  copper: 20,
  iron: 50,
  steel: 100,
  diamond: 200
};

// Shop sell prices
export const PRICES = {
  dirt:0, worm:1, rock:1, coal:5, iron:12, gold:25, diamond:60
};

// Drop tables by block type
export function getDrops(blockType, rng=Math.random){
  const roll = rng()*100;
  // returns item key or null
  if(blockType==="dirt"){
    if(roll<80) return "dirt";
    if(roll<95) return "rock";
    return "worm";
  }
  if(blockType==="stone"){
    if(roll<85) return "rock";
    if(roll<95) return "coal";
    return null;
  }
  if(blockType==="coal"){
    if(roll<70) return "coal";
    if(roll<90) return "rock";
    return null;
  }
  if(blockType==="iron"){
    if(roll<60) return "iron";
    if(roll<90) return "rock";
    return null;
  }
  if(blockType==="gold"){
    if(roll<50) return "gold";
    if(roll<80) return "rock";
    return null;
  }
  if(blockType==="diamond"){
    if(roll<30) return "diamond";
    if(roll<80) return "rock";
    return null;
  }
  return null;
}

// Ore hardness / requirement: which pickaxe tiers can mine which
export function canMine(blockType, pickTier){
  if(blockType==="empty"||blockType==="bedrock"||blockType==="ladder"||blockType==="chest") return false;
  const tier = PICKAXES[pickTier];
  return tier.canMine.includes(blockType);
}

// Depth-based generation probabilities
export function pickBlockTypeAtDepth(y){
  if(y<=0) return "air";
  // Progression bands
  if(y<=20){ // early
    return weighted({dirt:0.4, stone:0.55, coal:0.05});
  }else if(y<=40){
    return weighted({dirt:0.2, stone:0.6, coal:0.15, iron:0.05});
  }else if(y<=70){
    return weighted({dirt:0.1, stone:0.55, coal:0.15, iron:0.15, gold:0.05});
  }else if(y<FINAL_CHEST_LAYER){
    return weighted({dirt:0.05, stone:0.45, coal:0.2, iron:0.2, gold:0.07, diamond:0.03});
  }else if(y===FINAL_CHEST_LAYER){
    return "chest";
  }else{
    // after reward, keep decent ores
    return weighted({stone:0.5, coal:0.2, iron:0.15, gold:0.1, diamond:0.05});
  }
}

function weighted(map){
  const r = Math.random();
  let acc=0;
  for(const [k,v] of Object.entries(map)){
    acc+=v;
    if(r<=acc) return k;
  }
  return Object.keys(map).at(-1);
}
