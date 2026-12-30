// Adapted from Magic UI (https://github.com/magicuidesign/magicui), MIT. See ./LICENSE.md.
// The spark layers of Magic UI's Shimmer Button, split out so they can sit inside a link.
export function Shimmer() {
  return (
    <>
      <span aria-hidden className="absolute inset-0 -z-20 overflow-visible blur-[2px] [container-type:size] motion-reduce:hidden">
        <span className="animate-shimmer-slide absolute inset-0 block aspect-square h-[100cqh]">
          <span className="animate-spin-around absolute -inset-full block [background:conic-gradient(from_225deg,transparent_0,#fff6e6_90deg,transparent_90deg)]" />
        </span>
      </span>
      <span aria-hidden className="absolute inset-0.5 -z-10 rounded-[inherit] bg-accent shadow-[inset_0_-8px_10px_#ffffff1f]" />
    </>
  );
}
