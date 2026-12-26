"use client"

import { useEffect } from "react"
import Link from "next/link"
import { RotateCcwIcon } from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/dashboard-page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { routes } from "@/lib/routes"

export default function RentalRequestsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div>
      <DashboardPageHeader
        title="Rental Requests"
        description="Review incoming rental requests for your cars and accept or reject pending ones."
      />

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Unable to load rental requests</CardTitle>
          <CardDescription>
            We couldn&apos;t load the rental requests for your cars. The service
            may be temporarily unavailable.
          </CardDescription>
        </CardHeader>

        <CardFooter className="flex flex-wrap justify-end gap-2">
          <Link
            href={routes.ownerDashboard}
            className={buttonVariants({ variant: "outline" })}
          >
            Back to overview
          </Link>
          <Button type="button" onClick={() => reset()}>
            <RotateCcwIcon aria-hidden="true" />
            Try again
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
