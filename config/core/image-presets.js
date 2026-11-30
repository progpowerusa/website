// Dimensions are configurable; these are neutral testable defaults, not final design crops.
export const imagePresets = Object.freeze({
  artist: {width:1600,height:900,widths:[320,480,640,960,1280,1600],sizes:'(min-width: 900px) 800px, 100vw',quality:'auto:good',eager:true},
  thumbnail: {width:640,height:360,widths:[160,320,480,640],sizes:'(min-width: 768px) 320px, 50vw',quality:'auto:eco'},
  news: {width:1200,height:675,widths:[320,480,640,960,1200],sizes:'(min-width: 900px) 800px, 100vw',quality:'auto:good'},
  hero: {width:1920,height:1080,widths:[480,640,960,1280,1600,1920],sizes:'100vw',quality:'auto:good',eager:true}
});
export function imageOptions(options={}) {
  if(!options || typeof options!=='object' || Array.isArray(options)) throw new Error('Image options must be an object');
  if(options.preset && !Object.hasOwn(imagePresets,options.preset)) throw new Error(`Unknown image preset: ${options.preset}`);
  const preset=options.preset?imagePresets[options.preset]:{};
  return {...preset,...Object.fromEntries(Object.entries(options).filter(([,v])=>v!==undefined&&v!==null))};
}
