export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat" className="flex-1 px-5 py-7 lg:px-12 lg:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="h-10 w-64 animate-pulse rounded-full bg-tile" />
        <div className="mt-6 h-48 animate-pulse rounded-3xl bg-tile" />
      </div>
    </div>
  );
}
