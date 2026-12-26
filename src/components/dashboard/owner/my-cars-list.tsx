"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CarFront,
  CircleAlertIcon,
  Fuel,
  MapPin,
  PlusIcon,
  SearchX,
  Settings2,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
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
import {
  CAR_PLACEHOLDER_IMAGE,
  fuelTypeLabels,
  getSafeCarImageSrc,
  transmissionLabels,
  type ApiCar,
  type MyCarsResponse,
  type UpdateCarAvailabilityPayload,
  type UpdateCarAvailabilityResponse,
} from "@/lib/cars"
import { getTokenFromClient } from "@/lib/getTokenFromClient"
import { formatCurrency, formatRentalDate } from "@/lib/rentals"
import { carRoutes, routes } from "@/lib/routes"

type ApprovalFilter = "ALL" | "APPROVED" | "PENDING" | "REJECTED"

const APPROVAL_FILTERS: { value: ApprovalFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "APPROVED", label: "Approved" },
  { value: "PENDING", label: "Pending" },
  { value: "REJECTED", label: "Rejected" },
]

function getApprovalMeta(status: string) {
  switch (status.toUpperCase()) {
    case "APPROVED":
      return { label: "Approved", variant: "default" as const }
    case "PENDING":
      return { label: "Pending", variant: "secondary" as const }
    case "REJECTED":
      return { label: "Rejected", variant: "destructive" as const }
    default:
      return { label: status || "Unknown", variant: "outline" as const }
  }
}

type ActionError = {
  message: string
  requiresSignIn: boolean
}

export function MyCarsList({ initialCars }: { initialCars: ApiCar[] }) {
  const [cars, setCars] = useState<ApiCar[]>(initialCars)
  const [activeStatus, setActiveStatus] = useState<ApprovalFilter>("ALL")
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<ActionError | null>(null)

  const statusCounts = cars.reduce<Record<string, number>>((counts, car) => {
    const status = car.status.toUpperCase()
    counts[status] = (counts[status] ?? 0) + 1
    return counts
  }, {})

  const filteredCars =
    activeStatus === "ALL"
      ? cars
      : cars.filter((car) => car.status.toUpperCase() === activeStatus)

  const activeFilterLabel =
    APPROVAL_FILTERS.find((filter) => filter.value === activeStatus)?.label ??
    ""

  const refreshCars = async (token: string): Promise<boolean> => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL
      if (!apiUrl) return false

      const response = await fetch(`${apiUrl}/api/cars/my-cars`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })

      if (!response.ok) return false

      const result = (await response.json()) as MyCarsResponse | null

      if (result?.success && Array.isArray(result.data)) {
        setCars(result.data)
        return true
      }

      return false
    } catch {
      // Keep the current list if refreshing fails.
      return false
    }
  }

  const handleToggleAvailability = async (car: ApiCar) => {
    const nextIsActive = !car.isActive

    setActionError(null)
    setUpdatingId(car._id)

    try {
      const token = await getTokenFromClient()
      const apiUrl = process.env.NEXT_PUBLIC_API_URL

      if (!apiUrl) {
        throw new Error("API URL is not configured.")
      }

      const payload: UpdateCarAvailabilityPayload = { isActive: nextIsActive }

      const response = await fetch(
        `${apiUrl}/api/cars/${car._id}/availability`,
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
        .catch(() => null)) as UpdateCarAvailabilityResponse | null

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
            : "Failed to update car availability."

        setActionError({ message: apiMessage, requiresSignIn: false })
        toast.error(apiMessage)

        // The car may have changed elsewhere; sync with the API.
        if ([400, 404, 409].includes(response.status)) {
          await refreshCars(token)
        }
        return
      }

      // Reload the list so the car data stays in sync with the server.
      const refreshed = await refreshCars(token)

      if (!refreshed) {
        setCars((current) =>
          current.map((item) =>
            item._id === car._id
              ? {
                  ...item,
                  ...(result.data ?? {}),
                  isActive: result.data?.isActive ?? nextIsActive,
                }
              : item
          )
        )
      }

      toast.success(
        result.message || "Car availability updated successfully."
      )
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."

      setActionError({ message, requiresSignIn: false })
      toast.error(message)
    } finally {
      setUpdatingId(null)
    }
  }

  if (cars.length === 0) {
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CarFront aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No cars listed yet</EmptyTitle>
          <EmptyDescription>
            Add your first car to start receiving rental requests from renters.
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter cars by approval status"
        >
          {APPROVAL_FILTERS.map((filter) => {
            const count =
              filter.value === "ALL"
                ? cars.length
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

        <Link
          href={`${routes.ownerDashboard}/add-car`}
          className={buttonVariants({ size: "sm" })}
        >
          <PlusIcon aria-hidden="true" />
          Add car
        </Link>
      </div>

      {actionError ? (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Could not update car availability</AlertTitle>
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

      {filteredCars.length === 0 ? (
        <Empty className="border bg-background">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              No {activeFilterLabel.toLowerCase()} cars
            </EmptyTitle>
            <EmptyDescription>
              You don&apos;t have any cars with this approval status.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveStatus("ALL")}
            >
              Show all cars
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredCars.map((car) => (
            <OwnerCarCard
              key={car._id}
              car={car}
              isUpdating={updatingId === car._id}
              toggleDisabled={updatingId !== null}
              onToggleAvailability={handleToggleAvailability}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function OwnerCarCard({
  car,
  isUpdating,
  toggleDisabled,
  onToggleAvailability,
}: {
  car: ApiCar
  isUpdating: boolean
  toggleDisabled: boolean
  onToggleAvailability: (car: ApiCar) => Promise<void>
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  const title =
    [car.brand, car.model].filter(Boolean).join(" ") || "Untitled car"
  const approvalStatus = car.status.toUpperCase()
  const approval = getApprovalMeta(car.status)
  const isPubliclyVisible = approvalStatus === "APPROVED" && car.isActive

  const imageSrc = getSafeCarImageSrc(car.images?.[0])
  const displaySrc = failedSrc === imageSrc ? CAR_PLACEHOLDER_IMAGE : imageSrc

  const handleImageError = () => {
    // Only swap to the placeholder once; never loop if it also fails.
    if (displaySrc !== CAR_PLACEHOLDER_IMAGE) {
      setFailedSrc(imageSrc)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:aspect-[4/3] sm:w-36">
            <Image
              src={displaySrc}
              alt={title}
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
                  {title}
                  {car.year ? (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      {car.year}
                    </span>
                  ) : null}
                </CardTitle>

                <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {car.pickupLocation || "Location not set"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users className="size-3.5" aria-hidden="true" />
                    {car.seats} {car.seats === 1 ? "seat" : "seats"}
                  </span>
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={approval.variant}>{approval.label}</Badge>
                <Badge variant={car.isActive ? "outline" : "ghost"}>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      car.isActive
                        ? "bg-emerald-500"
                        : "bg-muted-foreground/60"
                    )}
                    aria-hidden="true"
                  />
                  {car.isActive ? "Available" : "Unavailable"}
                </Badge>
              </div>
            </div>

            {approvalStatus === "PENDING" ? (
              <p className="text-sm text-muted-foreground">
                Awaiting admin approval. This car is not visible to renters
                yet.
              </p>
            ) : approvalStatus === "REJECTED" ? (
              <p className="text-sm text-muted-foreground">
                This car was not approved and is not visible to renters.
              </p>
            ) : !car.isActive ? (
              <p className="text-sm text-muted-foreground">
                Hidden from public listings while marked unavailable.
              </p>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <dl className="grid gap-4 rounded-xl border bg-muted/40 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Daily rate</dt>
            <dd className="mt-1 font-heading text-base font-semibold">
              {formatCurrency(car.dailyRate)}
            </dd>
            <dd className="text-xs text-muted-foreground">per day</dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Category</dt>
            <dd className="mt-1 text-sm font-medium">{car.category}</dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Transmission</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium">
              <Settings2
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              {transmissionLabels[car.transmission] ?? car.transmission}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Fuel type</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium">
              <Fuel
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              {fuelTypeLabels[car.fuelType] ?? car.fuelType}
            </dd>
          </div>
        </dl>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Listed on {formatRentalDate(car.createdAt)}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {isPubliclyVisible ? (
            <Link
              href={carRoutes.details(car._id)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View listing
            </Link>
          ) : null}

          <Button
            type="button"
            variant={car.isActive ? "outline" : "default"}
            size="sm"
            disabled={toggleDisabled}
            onClick={() => onToggleAvailability(car)}
          >
            {isUpdating
              ? "Updating..."
              : car.isActive
                ? "Mark unavailable"
                : "Mark available"}
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}
