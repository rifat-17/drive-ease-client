
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { mapApiCar, type ApiCar } from "@/lib/cars"
import { carRoutes } from "@/lib/routes"

type Props = {
  params: Promise<{ id: string }>
}

const API_URL = process.env.NEXT_PUBLIC_API_URL

async function getCarById(id: string) {
  if (!API_URL) {
    throw new Error("API URL is not configured.")
  }

  const response = await fetch(`${API_URL}/api/cars/${id}`, {
    cache: "no-store",
  })

  if (response.status === 404) {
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const car = await getCarById(id)

  return {
    title: car ? `${car.brand} ${car.model} | DriveEase` : "Car Not Found | DriveEase",
    description: car?.description ?? "Explore available rental cars on DriveEase.",
  }
}

export default async function CarDetailsPage({ params }: Props) {
  const { id } = await params
  const car = await getCarById(id)

  if (!car) {
    notFound()
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-2xl bg-muted">
            <img
              src={car.image}
              alt={`${car.brand} ${car.model}`}
              className="h-[350px] w-full object-cover sm:h-[450px]"
            />
          </div>
        </div>

        <div className="flex flex-col">
          <p className="text-sm font-medium text-muted-foreground">
            {car.category}
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {car.brand} {car.model}
          </h1>

          <p className="mt-2 text-muted-foreground">{car.year}</p>

          <p className="mt-6 text-3xl font-bold">
            ৳{car.dailyRate.toLocaleString("en-BD")}
            <span className="ml-2 text-base font-normal text-muted-foreground">
              / day
            </span>
          </p>

          <p className="mt-6 leading-7 text-muted-foreground">
            {car.description}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Location</p>
              <p className="mt-1 font-medium">{car.location}</p>
            </div>

            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Transmission</p>
              <p className="mt-1 font-medium capitalize">
                {car.transmission}
              </p>
            </div>

            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Fuel type</p>
              <p className="mt-1 font-medium capitalize">{car.fuelType}</p>
            </div>

            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Seats</p>
              <p className="mt-1 font-medium">{car.seats} passengers</p>
            </div>
          </div>

          <div className="mt-8">
            <Link
              href={carRoutes.request(car.id)}
              className="block w-full rounded-xl bg-primary px-6 py-3 text-center font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Book this car
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
