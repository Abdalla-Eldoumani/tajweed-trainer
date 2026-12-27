import "@/components/mushaf/mushaf.css";

/** An empty page in its frame, as tall as the one that's coming. */
export default function MushafPageLoading() {
  return (
    <div aria-busy="true" className="pb-10 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-x-16">
      <div className="m-frame mt-[5.85rem] sm:mt-[6.35rem]">
        <div>
          <div className="aspect-[17/28.7] max-md:aspect-auto max-md:h-[91rem]" />
        </div>
      </div>
    </div>
  );
}
