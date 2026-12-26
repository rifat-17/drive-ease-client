import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"
import { cn } from "cn"

import { RentalRequestForm } from "@/components/rentals/rental-request-form"
import { buttonVariants } from "@/components/ui/button"
import { requireRole } from "@/lib/auth-guard"
import { mapApiCar, type ApiCar } from "@/lib/cars"
import { carRoutes } from "@/lib/routes"

type Props = {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = {
  title: "Request Rental | DriveEase",
  description: "Send a rental request for your chosen car.",
}

const API_URL = process.env.NEXT_PUBLIC_API_URL

async function getCarForRequest(id: string) {
  if (!API_URL) {
    throw new Error("API URL is not configured.")
  }

  const response = await fetch(
    `${API_URL}/api/cars/${encodeURIComponent(id)}`,
    { cache: "no-store" }
  )

  // Invalid IDs return 400 and unavailable cars return 404.
  if (response.status === 400 || response.status === 404) {
    return null
  }

  if (!response.ok) {
    throw new Error("Failed to fetch car details.")
  }

  const result = await response.json()

  if (!result.success || !result.data) {
    return null
  }

  return mapApiCar(result.data as ApiCar)
}

export default async function RentalRequestPage({ params }: Props) {
  const { id } = await params

  // Only authenticated renters can request a rental.
  await requireRole("RENTER")

  const car = await getCarForRequest(id)

  if (!car) {
    notFound()
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={carRoutes.details(car.id)}
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "-ml-2.5 text-muted-foreground"
        )}
      >
        <ArrowLeftIcon aria-hidden="true" />
        Back to car details
      </Link>

      <header className="mt-4 max-w-2xl">
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Request rental
        </h1>
        <p className="mt-2 text-muted-foreground">
          Choose your rental dates and send a request to the owner. The owner
          will review it and accept or reject your request.
        </p>
      </header>

      <div className="mt-8">
        <RentalRequestForm car={car} />
      </div>
    </main>
  )
}
