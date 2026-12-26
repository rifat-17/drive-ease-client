import { Skeleton } from "@/components/ui/skeleton"

export default function RentalRequestLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton className="h-7 w-36" />

      <div className="mt-4 flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="order-2 h-[480px] rounded-xl lg:order-1" />
        <Skeleton className="order-1 h-[380px] rounded-xl lg:order-2" />
      </div>
    </div>
  )
}
