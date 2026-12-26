"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CarFront,
  CircleAlertIcon,
  MapPin,
  SearchX,
  UserRound,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { CAR_PLACEHOLDER_IMAGE, getSafeCarImageSrc } from "@/lib/cars"
import { getTokenFromClient } from "@/lib/getTokenFromClient"
import {
  formatCurrency,
  formatRentalDate,
  type CancelRentalResponse,
  type MyRental,
  type MyRentalsResponse,
  type RentalStatus,
} from "@/lib/rentals"
import { routes } from "@/lib/routes"

type StatusFilter = "ALL" | RentalStatus

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
]

function getStatusMeta(status: string) {
  switch (status) {
    case "PENDING":
      return { label: "Pending", variant: "secondary" as const }
    case "ACCEPTED":
      return { label: "Accepted", variant: "default" as const }
    case "COMPLETED":
      return { label: "Completed", variant: "outline" as const }
    case "REJECTED":
      return { label: "Rejected", variant: "destructive" as const }
    case "CANCELLED":
      return { label: "Cancelled", variant: "ghost" as const }
    default:
      return { label: status, variant: "outline" as const }
  }
}

type ActionError = {
  message: string
  requiresSignIn: boolean
}

export function MyRentalsList({
  initialRentals,
}: {
  initialRentals: MyRental[]
}) {
  const [rentals, setRentals] = useState<MyRental[]>(initialRentals)
  const [activeStatus, setActiveStatus] = useState<StatusFilter>("ALL")
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<ActionError | null>(null)

  const statusCounts = rentals.reduce<Record<string, number>>(
    (counts, rental) => {
      counts[rental.status] = (counts[rental.status] ?? 0) + 1
      return counts
    },
    {}
  )

  const filteredRentals =
    activeStatus === "ALL"
      ? rentals
      : rentals.filter((rental) => rental.status === activeStatus)

  const activeFilterLabel =
    STATUS_FILTERS.find((filter) => filter.value === activeStatus)?.label ?? ""

  const refreshRentals = async (token: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL
      if (!apiUrl) return

      const response = await fetch(`${apiUrl}/api/rentals/my-rentals`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) return

      const result = (await response.json()) as MyRentalsResponse | null

      if (result?.success && Array.isArray(result.data)) {
        setRentals(result.data)
      }
    } catch {
      // Keep the current list if refreshing fails.
    }
  }

  const handleCancelRental = async (rental: MyRental) => {
    setActionError(null)
    setCancellingId(rental._id)

    try {
      const token = await getTokenFromClient()
      const apiUrl = process.env.NEXT_PUBLIC_API_URL

      if (!apiUrl) {
        throw new Error("API URL is not configured.")
      }

      const response = await fetch(
        `${apiUrl}/api/rentals/${rental._id}/cancel`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      const result = (await response
        .json()
        .catch(() => null)) as CancelRentalResponse | null

      if (!response.ok || !result?.success) {
        if (response.status === 401) {
          const authMessage =
            "Your session has expired. Please sign in again."

          setActionError({ message: authMessage, requiresSignIn: true })
          toast.error(authMessage)
          return
        }

        const apiMessage =
          typeof result?.message === "string" && result.message.trim()
            ? result.message
            : "Failed to cancel rental request."

        setActionError({ message: apiMessage, requiresSignIn: false })
        toast.error(apiMessage)

        // The request may have changed elsewhere; sync with the API.
        if ([400, 404, 409].includes(response.status)) {
          await refreshRentals(token)
        }
        return
      }

      setRentals((current) =>
        current.map((item) =>
          item._id === rental._id ? { ...item, status: "CANCELLED" } : item
        )
      )

      toast.success(result.message || "Rental cancelled successfully.")
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."

      setActionError({ message, requiresSignIn: false })
      toast.error(message)
    } finally {
      setCancellingId(null)
    }
  }

  if (rentals.length === 0) {
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CarFront aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No rental requests yet</EmptyTitle>
          <EmptyDescription>
            When you request a car, it will show up here with its status and
            pricing.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href={routes.cars} className={buttonVariants({ size: "sm" })}>
            Browse cars
          </Link>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter rentals by status"
      >
        {STATUS_FILTERS.map((filter) => {
          const count =
            filter.value === "ALL"
              ? rentals.length
              : (statusCounts[filter.value] ?? 0)
          const isActive = activeStatus === filter.value

          return (
            <Button
              key={filter.value}
              type="button"
              size="sm"
              variant={isActive ? "default" : "outline"}
              aria-pressed={isActive}
              onClick={() => setActiveStatus(filter.value)}
            >
              {filter.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs",
                  isActive
                    ? "bg-primary-foreground/20"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {count}
              </span>
            </Button>
          )
        })}
      </div>

      {actionError ? (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Could not cancel rental request</AlertTitle>
          <AlertDescription>
            <p>{actionError.message}</p>
            {actionError.requiresSignIn ? (
              <p>
                <Link href={routes.signIn}>Sign in again</Link>
              </p>
            ) : null}
          </AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setActionError(null)}
            >
              Dismiss
            </Button>
          </AlertAction>
        </Alert>
      ) : null}

      {filteredRentals.length === 0 ? (
        <Empty className="border bg-background">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              No {activeFilterLabel.toLowerCase()} rentals
            </EmptyTitle>
            <EmptyDescription>
              You don&apos;t have any rental requests with this status.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveStatus("ALL")}
            >
              Show all rentals
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredRentals.map((rental) => (
            <RentalCard
              key={rental._id}
              rental={rental}
              isCancelling={cancellingId === rental._id}
              cancelDisabled={cancellingId !== null}
              onCancel={handleCancelRental}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function RentalCard({
  rental,
  isCancelling,
  cancelDisabled,
  onCancel,
}: {
  rental: MyRental
  isCancelling: boolean
  cancelDisabled: boolean
  onCancel: (rental: MyRental) => Promise<void>
}) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  const carName =
    [rental.car?.brand, rental.car?.model].filter(Boolean).join(" ") ||
    "Car unavailable"
  const ownerName = rental.owner?.name || rental.owner?.email
  const status = getStatusMeta(rental.status)
  // The API only allows renters to cancel pending requests.
  const canCancel = rental.status === "PENDING"

  const imageSrc = getSafeCarImageSrc(rental.car?.images?.[0])
  const displaySrc = failedSrc === imageSrc ? CAR_PLACEHOLDER_IMAGE : imageSrc

  const handleImageError = () => {
    // Only swap to the placeholder once; never loop if it also fails.
    if (displaySrc !== CAR_PLACEHOLDER_IMAGE) {
      setFailedSrc(imageSrc)
    }
  }

  const handleDialogOpenChange = (open: boolean) => {
    if (!isCancelling) {
      setDialogOpen(open)
    }
  }

  const handleConfirmCancel = async () => {
    await onCancel(rental)
    setDialogOpen(false)
  }

  const daysLabel = `${rental.totalDays} ${
    rental.totalDays === 1 ? "day" : "days"
  }`

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:aspect-[4/3] sm:w-36">
            <Image
              src={displaySrc}
              alt={carName}
              fill
              sizes="(min-width: 640px) 144px, 100vw"
              className="object-cover"
              onError={handleImageError}
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="text-lg">
                  {carName}
                  {rental.car?.year ? (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      {rental.car.year}
                    </span>
                  ) : null}
                </CardTitle>

                <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {rental.car?.pickupLocation ? (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {rental.car.pickupLocation}
                    </span>
                  ) : null}

                  {ownerName ? (
                    <span className="flex items-center gap-1.5">
                      <UserRound className="size-3.5" aria-hidden="true" />
                      Owner: {ownerName}
                    </span>
                  ) : null}
                </CardDescription>
              </div>

              <Badge variant={status.variant}>{status.label}</Badge>
            </div>

            {rental.message?.trim() ? (
              <p className="text-sm break-words text-muted-foreground">
                <span className="font-medium text-foreground">Message:</span>{" "}
                {rental.message}
              </p>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <dl className="grid gap-4 rounded-xl border bg-muted/40 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Pickup</dt>
            <dd className="mt-1 text-sm font-medium">
              {formatRentalDate(rental.pickupDate)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {rental.pickupTime || "—"}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Return</dt>
            <dd className="mt-1 text-sm font-medium">
              {formatRentalDate(rental.returnDate)}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Duration</dt>
            <dd className="mt-1 text-sm font-medium">{daysLabel}</dd>
            <dd className="text-xs text-muted-foreground">
              {formatCurrency(rental.dailyRate)} / day
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Total price</dt>
            <dd className="mt-1 font-heading text-base font-semibold">
              {formatCurrency(rental.totalPrice)}
            </dd>
          </div>
        </dl>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Requested on {formatRentalDate(rental.createdAt)}
        </p>

        {canCancel ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={cancelDisabled}
              onClick={() => setDialogOpen(true)}
            >
              Cancel request
            </Button>

            <AlertDialog
              open={dialogOpen}
              onOpenChange={handleDialogOpenChange}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Cancel this rental request?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This cancels your pending request for the {carName} from{" "}
                    {formatRentalDate(rental.pickupDate)} to{" "}
                    {formatRentalDate(rental.returnDate)}. This action cannot
                    be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                  <AlertDialogCancel type="button" disabled={isCancelling}>
                    Keep request
                  </AlertDialogCancel>
                  <AlertDialogAction
                    type="button"
                    variant="destructive"
                    disabled={isCancelling}
                    onClick={handleConfirmCancel}
                  >
                    {isCancelling ? "Cancelling..." : "Cancel request"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : null}
      </CardFooter>
    </Card>
  )
}
