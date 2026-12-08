// Destination backgrounds live in public/hero so the first slide can be
// preloaded from index.html before React mounts. Each slug ships at three
// widths; `width` is the native width of the largest file.
export function heroImage(slug, width) {
  return {
    src: `/hero/${slug}-${width}.avif`,
    srcSet: [
      `/hero/${slug}-640.avif 640w`,
      `/hero/${slug}-1080.avif 1080w`,
      `/hero/${slug}-${width}.avif ${width}w`,
    ].join(", "),
  };
}
