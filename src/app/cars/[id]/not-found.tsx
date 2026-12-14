
import Link from "next/link"

export default function CarNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="text-3xl font-bold">Car not found</h1>

      <p className="mt-3 text-muted-foreground">
        This car may no longer be available.
      </p>

      <Link
        href="/cars"
        className="mt-6 rounded-lg bg-primary px-5 py-3 text-primary-foreground"
      >
        Browse available cars
      </Link>
    </div>
  )
}
