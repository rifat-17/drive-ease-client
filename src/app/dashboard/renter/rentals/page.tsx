import type { Metadata } from "next"

import { DashboardPageHeader } from "@/components/dashboard/dashboard-page-header"
import { MyRentalsList } from "@/components/dashboard/renter/my-rentals-list"
import { serverApi } from "@/lib/apis"
import type { MyRental, MyRentalsResponse } from "@/lib/rentals"

export const metadata: Metadata = {
  title: "My Rentals | DriveEase",
  description: "Track your rental requests, upcoming trips, and rental history.",
}

export default async function MyRentalsPage() {
  const response: MyRentalsResponse = await serverApi(
    "/api/rentals/my-rentals"
  )

  const rentals: MyRental[] = Array.isArray(response.data) ? response.data : []

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="My Rentals"
        description="Track your rental requests, upcoming trips, and rental history."
      />

      <MyRentalsList initialRentals={rentals} />
    </div>
  )
}
