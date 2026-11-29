import cloudinary from "../src/_data/cloudinary.js";
import { imageHtml, cloudinaryUrl } from "./cloudinary.js";
export default function (config) {
  config.addShortcode("cloudinaryImage", (id, alt, options) => imageHtml(cloudinary.cloudName,id,alt,options));
  config.addFilter("cloudinarySocial", id => cloudinaryUrl(cloudinary.cloudName,id,1200,630,{social:true}));
}
