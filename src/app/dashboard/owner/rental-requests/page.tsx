import type { Metadata } from "next"

import { DashboardPageHeader } from "@/components/dashboard/dashboard-page-header"
import { RentalRequestsList } from "@/components/dashboard/owner/rental-requests-list"
import { serverApi } from "@/lib/apis"
import type { OwnerRental, OwnerRentalsResponse } from "@/lib/rentals"

export const metadata: Metadata = {
  title: "Rental Requests | DriveEase",
  description:
    "Review incoming rental requests for your cars and accept or reject pending ones.",
}

export default async function OwnerRentalRequestsPage() {
  const response: OwnerRentalsResponse = await serverApi("/api/rentals/owner")

  const rentals: OwnerRental[] = Array.isArray(response.data)
    ? response.data
    : []

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Rental Requests"
        description="Review incoming rental requests for your cars and accept or reject pending ones."
      />

      <RentalRequestsList initialRentals={rentals} />
    </div>
  )
}
