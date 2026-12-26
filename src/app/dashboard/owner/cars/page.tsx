import type { Metadata } from "next"

import { DashboardPageHeader } from "@/components/dashboard/dashboard-page-header"
import { MyCarsList } from "@/components/dashboard/owner/my-cars-list"
import { serverApi } from "@/lib/apis"
import type { ApiCar, MyCarsResponse } from "@/lib/cars"

export const metadata: Metadata = {
  title: "My Cars | DriveEase",
  description: "Manage your listed cars, approval status, and availability.",
}

export default async function OwnerCarsPage() {
  const response: MyCarsResponse = await serverApi("/api/cars/my-cars")

  const cars: ApiCar[] = Array.isArray(response.data) ? response.data : []

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="My Cars"
        description="Manage your listed cars, approval status, and availability."
      />

      <MyCarsList initialCars={cars} />
    </div>
  )
}
