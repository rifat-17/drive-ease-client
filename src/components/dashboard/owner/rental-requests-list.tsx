"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CircleAlertIcon,
  ClipboardList,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
  type OwnerRental,
  type OwnerRentalsResponse,
  type RentalStatus,
  type UpdateRentalStatusPayload,
  type UpdateRentalStatusResponse,
} from "@/lib/rentals"
import { routes } from "@/lib/routes"

type StatusFilter = "ALL" | RentalStatus
type MutationAction = UpdateRentalStatusPayload["status"]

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

type PendingMutation = {
  id: string
  action: MutationAction
}

export function RentalRequestsList({
  initialRentals,
}: {
  initialRentals: OwnerRental[]
}) {
  const [rentals, setRentals] = useState<OwnerRental[]>(initialRentals)
  const [activeStatus, setActiveStatus] = useState<StatusFilter>("ALL")
  const [mutation, setMutation] = useState<PendingMutation | null>(null)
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

  const refreshRentals = async (token: string): Promise<boolean> => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL
      if (!apiUrl) return false

      const response = await fetch(`${apiUrl}/api/rentals/owner`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })

      if (!response.ok) return false

      const result = (await response.json()) as OwnerRentalsResponse | null

      if (result?.success && Array.isArray(result.data)) {
        setRentals(result.data)
        return true
      }

      return false
    } catch {
      // Keep the current list if refreshing fails.
      return false
    }
  }

  const handleUpdateStatus = async (
    rental: OwnerRental,
    status: MutationAction
  ) => {
    setActionError(null)
    setMutation({ id: rental._id, action: status })

    try {
      const token = await getTokenFromClient()
      const apiUrl = process.env.NEXT_PUBLIC_API_URL

      if (!apiUrl) {
        throw new Error("API URL is not configured.")
      }

      const payload: UpdateRentalStatusPayload = { status }

      const response = await fetch(
        `${apiUrl}/api/rentals/${rental._id}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      )

      const result = (await response
        .json()
        .catch(() => null)) as UpdateRentalStatusResponse | null

      if (!response.ok || !result?.success) {
        if (response.status === 401) {
          const authMessage =
            "Your session has expired. Please sign in again."

          setActionError({ message: authMessage, requiresSignIn: true })
          toast.error(authMessage)
          return
        }

        const fallbackMessage =
          status === "ACCEPTED"
            ? "Failed to accept rental request."
            : "Failed to reject rental request."

        const apiMessage =
          typeof result?.message === "string" && result.message.trim()
            ? result.message
            : fallbackMessage

        setActionError({ message: apiMessage, requiresSignIn: false })
        toast.error(apiMessage)

        // The request may have changed elsewhere; sync with the API.
        if ([400, 404, 409].includes(response.status)) {
          await refreshRentals(token)
        }
        return
      }

      // Reload the list so car, renter, and status data stay in sync.
      const refreshed = await refreshRentals(token)

      if (!refreshed) {
        setRentals((current) =>
          current.map((item) =>
            item._id === rental._id ? { ...item, status } : item
          )
        )
      }

      toast.success(
        result.message ||
          `Rental request ${status.toLowerCase()} successfully.`
      )
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."

      setActionError({ message, requiresSignIn: false })
      toast.error(message)
    } finally {
      setMutation(null)
    }
  }

  if (rentals.length === 0) {
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardList aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No rental requests yet</EmptyTitle>
          <EmptyDescription>
            Incoming requests for your cars will appear here so you can accept
            or reject them.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link
            href={`${routes.ownerDashboard}/add-car`}
            className={buttonVariants({ size: "sm" })}
          >
            Add a car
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
        aria-label="Filter rental requests by status"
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
          <AlertTitle>Could not update rental request</AlertTitle>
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
              No {activeFilterLabel.toLowerCase()} requests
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
              Show all requests
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredRentals.map((rental) => (
            <RentalRequestCard
              key={rental._id}
              rental={rental}
              mutation={
                mutation?.id === rental._id ? mutation.action : null
              }
              actionsDisabled={mutation !== null}
              onUpdateStatus={handleUpdateStatus}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function RentalRequestCard({
  rental,
  mutation,
  actionsDisabled,
  onUpdateStatus,
}: {
  rental: OwnerRental
  mutation: MutationAction | null
  actionsDisabled: boolean
  onUpdateStatus: (
    rental: OwnerRental,
    status: MutationAction
  ) => Promise<void>
}) {
  const [dialogAction, setDialogAction] = useState<MutationAction | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  const carName =
    [rental.car?.brand, rental.car?.model].filter(Boolean).join(" ") ||
    "Car unavailable"
  const renterName =
    rental.renter?.name || rental.renter?.email || "Renter"
  const renterEmail = rental.renter?.email
  const status = getStatusMeta(rental.status)
  // The API only allows owners to accept or reject pending requests.
  const isPending = rental.status === "PENDING"
  const isAccepting = mutation === "ACCEPTED"
  const isRejecting = mutation === "REJECTED"
  const isMutating = isAccepting || isRejecting

  const imageSrc = getSafeCarImageSrc(rental.car?.images?.[0])
  const displaySrc = failedSrc === imageSrc ? CAR_PLACEHOLDER_IMAGE : imageSrc

  const handleImageError = () => {
    // Only swap to the placeholder once; never loop if it also fails.
    if (displaySrc !== CAR_PLACEHOLDER_IMAGE) {
      setFailedSrc(imageSrc)
    }
  }

  const handleDialogOpenChange = (open: boolean) => {
    if (!isMutating) {
      setDialogAction(open ? dialogAction : null)
    }
  }

  const handleConfirm = async () => {
    if (!dialogAction) return

    await onUpdateStatus(rental, dialogAction)
    setDialogAction(null)
  }

  const daysLabel = `${rental.totalDays} ${
    rental.totalDays === 1 ? "day" : "days"
  }`

  const pickupLabel = formatRentalDate(rental.pickupDate)
  const returnLabel = formatRentalDate(rental.returnDate)
  const pickupTimeLabel = rental.pickupTime || "—"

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

                {rental.car?.pickupLocation ? (
                  <CardDescription className="mt-1 flex items-center gap-1.5">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {rental.car.pickupLocation}
                  </CardDescription>
                ) : null}
              </div>

              <Badge variant={status.variant}>{status.label}</Badge>
            </div>

            <div className="mt-1 flex items-center gap-2.5">
              <Avatar size="sm">
                {rental.renter?.image ? (
                  <AvatarImage src={rental.renter.image} alt={renterName} />
                ) : null}
                <AvatarFallback>
                  <UserRound className="size-3.5" aria-hidden="true" />
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{renterName}</p>
                {renterEmail && renterEmail !== renterName ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {renterEmail}
                  </p>
                ) : null}
              </div>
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
            <dd className="mt-1 text-sm font-medium">{pickupLabel}</dd>
            <dd className="text-xs text-muted-foreground">
              {pickupTimeLabel}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Return</dt>
            <dd className="mt-1 text-sm font-medium">{returnLabel}</dd>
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

        {isPending ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={actionsDisabled}
                onClick={() => setDialogAction("REJECTED")}
              >
                {isRejecting ? "Rejecting..." : "Reject"}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={actionsDisabled}
                onClick={() => setDialogAction("ACCEPTED")}
              >
                {isAccepting ? "Accepting..." : "Accept"}
              </Button>
            </div>

            <AlertDialog
              open={dialogAction !== null}
              onOpenChange={handleDialogOpenChange}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {dialogAction === "REJECTED"
                      ? "Reject this rental request?"
                      : "Accept this rental request?"}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {dialogAction === "REJECTED"
                      ? `Reject ${renterName}'s request for the ${carName} from ${pickupLabel} to ${returnLabel}? This action cannot be undone.`
                      : `Accept ${renterName}'s request for the ${carName} from ${pickupLabel} to ${returnLabel} with pickup at ${pickupTimeLabel}? If the car already has an accepted rental for these dates, the request cannot be accepted.`}
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                  <AlertDialogCancel type="button" disabled={isMutating}>
                    Keep request
                  </AlertDialogCancel>
                  <AlertDialogAction
                    type="button"
                    variant={
                      dialogAction === "REJECTED" ? "destructive" : "default"
                    }
                    disabled={isMutating}
                    onClick={handleConfirm}
                  >
                    {isAccepting
                      ? "Accepting..."
                      : isRejecting
                        ? "Rejecting..."
                        : dialogAction === "REJECTED"
                          ? "Reject request"
                          : "Accept request"}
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
