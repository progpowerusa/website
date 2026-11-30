import cloudinary from "../../src/_data/cloudinary.js";
import { imageHtml, cloudinaryUrl } from "./cloudinary.js";
export default function (config, assetUrl) {
  config.addShortcode('cloudinaryImage', (id, alt, options={}) => imageHtml(cloudinary.cloudName,id,alt,{
    ...options,
    fallback: options.fallback===false ? false : options.fallback || assetUrl('svg/image-fallback.svg')
  }));
  config.addFilter('cloudinarySocial', id => cloudinaryUrl(cloudinary.cloudName,id,1200,630,{social:true}));
}
