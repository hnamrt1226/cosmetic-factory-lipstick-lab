// Works out the maps of one mouth away from the screen, so opening the makeup table does not freeze the game.
import{photoField}from'./photo.js';
onmessage=e=>{const{c,px,s}=e.data,g=photoField(c,px,s);postMessage(g,[...new Set(Object.values(g).filter(v=>ArrayBuffer.isView(v)).map(v=>v.buffer))]);};
