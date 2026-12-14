import type { Metadata } from "next"
import { CarBrowser } from "@/components/cars/car-browser"
import { mapApiCar, type ApiCar } from "@/lib/cars"

export const metadata: Metadata = {
  title: "Browse Cars | DriveEase",
  description: "Find the right car for your next trip.",
}

const API_URL = process.env.NEXT_PUBLIC_API_URL

async function getAvailableCars() {
  if (!API_URL) {
    throw new Error("API URL is not configured.")
  }

  const response = await fetch(`${API_URL}/api/cars?limit=50`, {
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error("Failed to fetch cars.")
  }

  const result = await response.json()

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch cars.")
  }

  return result.data.map((car: ApiCar) => mapApiCar(car))
}

export default async function BrowseCarsPage() {
  const cars = await getAvailableCars()

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Browse cars
        </h1>
        <p className="mt-2 text-muted-foreground">
          Find the right car for your next trip.
        </p>
      </header>

      <div className="mt-8">
        <CarBrowser cars={cars} />
      </div>
    </div>
  )
}