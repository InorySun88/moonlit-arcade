(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EclipseKatanaIds=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function id(value){return typeof value==='string'?value.replace(/knife(?=[A-Z_-])|(?<=_)knife\b/g,'katana').replace(/Knife(?=[A-Z])/g,'Katana').replace(/^knife$/,'katana'):value;}
function normalize(value){if(typeof value==='string')return id(value);if(Array.isArray(value))return value.map(normalize);if(!value||typeof value!=='object')return value;const out={};for(const [key,v]of Object.entries(value)){const canonical=id(key);if(canonical!==key&&Object.hasOwn(value,canonical))continue;Object.defineProperty(out,canonical,{value:key==='changeLog'||key==='history'?v:normalize(v),enumerable:true,writable:true,configurable:true});}return out;}
return {id,normalize};
});
