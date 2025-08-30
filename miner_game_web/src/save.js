// Save/Load using localStorage
const KEY = "miners_quest_save_v1";

export function saveGame(state){
  try{
    const data = JSON.stringify(state);
    localStorage.setItem(KEY, data);
    return true;
  }catch(e){
    console.error("Save failed", e);
    return false;
  }
}

export function loadGame(){
  try{
    const data = localStorage.getItem(KEY);
    if(!data) return null;
    return JSON.parse(data);
  }catch(e){
    console.error("Load failed", e);
    return null;
  }
}

export function clearSave(){
  localStorage.removeItem(KEY);
}
