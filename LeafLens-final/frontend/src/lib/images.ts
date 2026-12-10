import heroSpecimen from "../assets/images/hero-specimen.jpg";
import leafHealthy from "../assets/images/leaf-healthy.png";
import spotsStrip from "../assets/images/spots-strip.jpg";
import viewerLeaf from "../assets/images/viewer-leaf.jpg";
import viewerMagnified from "../assets/images/viewer-magnified.jpg";
import cropLesion from "../assets/images/crop-lesion.jpg";
import cropLesion2 from "../assets/images/crop-lesion2.jpg";
import cropHeatmap from "../assets/images/crop-heatmap.jpg";
import cropGray from "../assets/images/crop-gray.jpg";
import leafWhole from "../assets/images/leaf-whole.jpg";
import showcase from "../assets/images/showcase.jpg";
import cta from "../assets/images/cta.jpg";

type Img = { src: string; width: number; height: number; alt: string };
const img = (src: string, width: number, height: number, alt: string): Img => ({ src, width, height, alt });

export const IMG = {
  hero: img(heroSpecimen, 600, 840, "A single leaf photographed in sunlight, with brown and yellow lesions spreading across its right half."),
  healthy: img(leafHealthy, 380, 490, "A healthy green leaf with clean veins and no visible lesions — the baseline reference."),
  strip: img(spotsStrip, 320, 600, "Close view of a leaf edge covered in dark brown disease spots ringed with yellow."),
  viewerLeaf: img(viewerLeaf, 650, 670, "A leaf with a cluster of brown lesions near its tip, used as the original image in the analysis view."),
  magnified: img(viewerMagnified, 475, 475, "Magnified view of the lesion region showing dark necrotic spots surrounded by yellowing tissue."),
  lesion: img(cropLesion, 230, 180, "Macro crop of a single dark lesion with a yellow halo."),
  lesion2: img(cropLesion2, 225, 185, "Macro crop of scattered small lesions on yellow-green leaf tissue."),
  heatmap: img(cropHeatmap, 148, 102, "False-colour heat map highlighting the most affected area of a leaf."),
  gray: img(cropGray, 148, 100, "Greyscale rendering of leaf texture with dark lesion spots."),
  whole: img(leafWhole, 630, 900, "A whole leaf, half healthy green and half marked with brown disease spots."),
  showcase: img(showcase, 1600, 900, "A leaf encircled by glass rings and a magnified lesion inset, set against soft green foliage."),
  cta: img(cta, 1600, 900, "A diseased leaf in backlight with three magnified lesion insets beside it."),
};
