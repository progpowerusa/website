import { inflateSync } from 'node:zlib';
import { photoInfoUrl } from './photo-metadata.js';

// A tiny, lossless Cloudinary sample, requested only in the local editor.
export function photoColorUrl(cloud, year, id, version) {
  return photoInfoUrl(cloud,year,id,version).replace('/image/upload/fl_getinfo/','/image/upload/w_1,h_1,e_blur:1400/f_png/');
}
// Decode exactly one PNG pixel; reject unexpected sizes or formats.
export function decodePhotoColor(bytes) {
  const b=Buffer.from(bytes);
  if(b.length>65536||b.length<33||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('Expected a tiny PNG sample.');
  let header,palette,alpha;const chunks=[];let ended=false;
  for(let offset=8;offset+12<=b.length;){
    const n=b.readUInt32BE(offset),type=b.toString('ascii',offset+4,offset+8),end=offset+12+n;
    if(end>b.length)throw new Error('Truncated PNG sample.');
    const data=b.subarray(offset+8,end-4);offset=end;
    if(type==='IHDR')header=data;
    else if(type==='PLTE')palette=data;
    else if(type==='tRNS')alpha=data;
    else if(type==='IDAT')chunks.push(data);
    else if(type==='IEND'){ended=true;break;}
  }
  if(!ended||!header||header.length!==13||header.readUInt32BE(0)!==1||header.readUInt32BE(4)!==1||header[10]!==0||header[11]!==0||header[12]>1)throw new Error('Expected a 1×1 PNG sample.');
  const depth=header[8],type=header[9],channels=({0:1,2:3,3:1,4:2,6:4})[type];
  if(!channels||!([0,3].includes(type)?[1,2,4,8,...(type===0?[16]:[])]:[8,16]).includes(depth))throw new Error('Unsupported PNG colour format.');
  const rowBytes=Math.ceil(depth*channels/8),row=inflateSync(Buffer.concat(chunks),{maxOutputLength:1+rowBytes});
  // All PNG filters predict zero for the first (and only) pixel.
  if(row.length!==rowBytes+1||row[0]>4)throw new Error('Invalid PNG sample data.');
  const values=Array.from({length:channels},(_,i)=>depth===16?row.readUInt16BE(1+2*i):depth===8?row[1+i]:row[1]>>(8-depth)&((1<<depth)-1));
  const scale=v=>Math.round(v*255/(2**depth-1));let rgb;
  if(type===3){const index=values[0];if(!palette||index*3+2>=palette.length||alpha?.[index]===0)throw new Error('PNG sample has no visible palette colour.');rgb=[...palette.subarray(index*3,index*3+3)];}
  else {
    if((type===4||type===6)&&values.at(-1)===0)throw new Error('PNG sample is transparent.');
    if(type===0&&alpha?.length===2&&values[0]===alpha.readUInt16BE(0))throw new Error('PNG sample is transparent.');
    if(type===2&&alpha?.length===6&&values.every((v,i)=>v===alpha.readUInt16BE(i*2)))throw new Error('PNG sample is transparent.');
    rgb=[0,4].includes(type)?Array(3).fill(scale(values[0])):values.slice(0,3).map(scale);
  }
  return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
}
export async function fetchPhotoColor(url,fetcher=globalThis.fetch){
  const response=await fetcher(url,{headers:{Accept:'image/png'},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw new Error(`Cloudinary colour request failed (${response.status}).`);
  if(!response.body)throw new Error('Missing PNG sample.');
  const reader=response.body.getReader(),chunks=[];let length=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>65536){await reader.cancel();throw new Error('PNG sample is too large.');}chunks.push(value);}}
  finally{reader.releaseLock();}
  return decodePhotoColor(Buffer.concat(chunks));
}
