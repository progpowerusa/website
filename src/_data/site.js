import { launchAllowed } from "../../config/core/seo.js";
const settings = {
  name: "ProgPower USA",
  title: "ProgPower USA | Progressive and Power Metal Festival",
  description: "ProgPower USA is a progressive and power metal festival in Atlanta, Georgia.",
  url: "https://progpowerusa.com", // Confirm preferred canonical hostname before launch.
  language: "en-US",
  locale: "en_US",
  socialImage: "", // Absolute URL or root-relative path to a real 1200x630 image.
  socialImageAlt: "",
  logo: "", // Public URL of the official logo, if available.
  sameAs: [], // Verified official social profiles only.
  launchReady: false
};
export default function () {
  return { ...settings, indexable: launchAllowed(settings) };
}
