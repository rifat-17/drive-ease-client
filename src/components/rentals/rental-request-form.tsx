"use client"

import { useState, type FormEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import {
  CalendarIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  Fuel,
  MapPin,
  Settings2,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

import {
  CAR_PLACEHOLDER_IMAGE,
  fuelTypeLabels,
  getSafeCarImageSrc,
  transmissionLabels,
  type Car,
} from "@/lib/cars"
import { getTokenFromClient } from "@/lib/getTokenFromClient"
import {
  calculateRentalDays,
  formatCurrency,
  getMinimumPickupDate,
  isPickupTimeValid,
  toDateValue,
  type CreateRentalPayload,
  type RentalRequest,
} from "@/lib/rentals"
import { carRoutes, routes } from "@/lib/routes"

type SubmitError = {
  message: string
  requiresSignIn: boolean
}

type SubmittedRental = {
  pickupLabel: string
  returnLabel: string
  pickupTime: string
  totalDays: number
  totalPrice: number
  status: string
}

type RentalApiResult = {
  success?: boolean
  message?: string
  data?: RentalRequest
}

const MESSAGE_MAX_LENGTH = 500

export function RentalRequestForm({ car }: { car: Car }) {
  const [range, setRange] = useState<DateRange | undefined>(undefined)
  const [pickupTime, setPickupTime] = useState("10:00")
  const [message, setMessage] = useState("")
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [minPickupDate] = useState(getMinimumPickupDate)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<SubmitError | null>(null)
  const [submittedRental, setSubmittedRental] =
    useState<SubmittedRental | null>(null)

  const imageSrc = getSafeCarImageSrc(car.image)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const displaySrc = failedSrc === imageSrc ? CAR_PLACEHOLDER_IMAGE : imageSrc

  const handleImageError = () => {
    // Only swap to the placeholder once; never loop if it also fails.
    if (displaySrc !== CAR_PLACEHOLDER_IMAGE) {
      setFailedSrc(imageSrc)
    }
  }

  const minPickupDateValue = toDateValue(minPickupDate)
  const pickupDate = range?.from ? toDateValue(range.from) : ""
  const returnDate = range?.to ? toDateValue(range.to) : ""
  const totalDays =
    pickupDate && returnDate ? calculateRentalDays(pickupDate, returnDate) : 0
  const totalPrice = totalDays > 0 ? totalDays * car.dailyRate : 0

  const handleRangeSelect = (nextRange: DateRange | undefined) => {
    setFormError(null)

    if (!nextRange?.from) {
      setRange(undefined)
      return
    }

    // A rental must cover at least one day, so the return date has to be
    // strictly after the pickup date.
    if (nextRange.to && nextRange.to.getTime() <= nextRange.from.getTime()) {
      setRange({ from: nextRange.from, to: undefined })
      return
    }

    setRange(nextRange)

    if (nextRange.to) {
      setCalendarOpen(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting) return

    setFormError(null)
    setSubmitError(null)

    const start = range?.from
    const end = range?.to

    if (!start || !end) {
      setFormError("Select both a pickup date and a return date.")
      return
    }

    const submittedPickupDate = toDateValue(start)
    const submittedReturnDate = toDateValue(end)
    const submittedDays = calculateRentalDays(
      submittedPickupDate,
      submittedReturnDate
    )

    if (submittedPickupDate < minPickupDateValue) {
      setFormError("Pickup date cannot be in the past.")
      return
    }

    if (submittedDays < 1) {
      setFormError("Return date must be after the pickup date.")
      return
    }

    if (!isPickupTimeValid(pickupTime)) {
      setFormError("Enter a valid pickup time (HH:mm).")
      return
    }

    const payload: CreateRentalPayload = {
      carId: car.id,
      pickupDate: submittedPickupDate,
      returnDate: submittedReturnDate,
      pickupTime,
      message: message.trim(),
    }

    const snapshot = {
      pickupLabel: format(start, "EEE, MMM d, yyyy"),
      returnLabel: format(end, "EEE, MMM d, yyyy"),
      pickupTime,
      totalDays: submittedDays,
      totalPrice: submittedDays * car.dailyRate,
    }

    try {
      setIsSubmitting(true)

      const token = await getTokenFromClient()
      const apiUrl = process.env.NEXT_PUBLIC_API_URL

      if (!apiUrl) {
        throw new Error("API URL is not configured.")
      }

      const response = await fetch(`${apiUrl}/api/rentals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const result = (await response
        .json()
        .catch(() => null)) as RentalApiResult | null

      if (!response.ok || !result?.success) {
        if (response.status === 401) {
          const authMessage =
            "Your session has expired. Please sign in again."

          setSubmitError({ message: authMessage, requiresSignIn: true })
          toast.error(authMessage)
          return
        }

        const apiMessage =
          typeof result?.message === "string" && result.message.trim()
            ? result.message
            : "Failed to submit rental request."

        setSubmitError({ message: apiMessage, requiresSignIn: false })
        toast.error(apiMessage)
        return
      }

      const rental = result.data

      setSubmittedRental({
        pickupLabel: snapshot.pickupLabel,
        returnLabel: snapshot.returnLabel,
        pickupTime: rental?.pickupTime ?? snapshot.pickupTime,
        totalDays: rental?.totalDays ?? snapshot.totalDays,
        totalPrice: rental?.totalPrice ?? snapshot.totalPrice,
        status: rental?.status ?? "PENDING",
      })

      toast.success(
        result.message || "Rental request submitted successfully."
      )

      setRange(undefined)
      setMessage("")
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."

      setSubmitError({ message: errorMessage, requiresSignIn: false })
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submittedRental) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardHeader className="items-center text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CircleCheckIcon className="size-6" aria-hidden="true" />
          </div>
          <CardTitle className="mt-2 text-xl">
            Rental request submitted
          </CardTitle>
          <CardDescription>
            Your request was sent to the owner. It stays pending until the
            owner accepts or rejects it.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <dl className="flex flex-col gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Car</dt>
              <dd className="text-right font-medium">
                {car.brand} {car.model}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Pickup</dt>
              <dd className="text-right font-medium">
                {submittedRental.pickupLabel} at {submittedRental.pickupTime}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Return</dt>
              <dd className="text-right font-medium">
                {submittedRental.returnLabel}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Duration</dt>
              <dd className="text-right font-medium">
                {submittedRental.totalDays}{" "}
                {submittedRental.totalDays === 1 ? "day" : "days"}
              </dd>
            </div>

            <Separator />

            <div className="flex items-center justify-between gap-4 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatCurrency(submittedRental.totalPrice)}</dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <Badge variant="secondary">
                  {submittedRental.status === "PENDING"
                    ? "Pending"
                    : submittedRental.status}
                </Badge>
              </dd>
            </div>
          </dl>
        </CardContent>

        <CardFooter className="flex flex-wrap justify-center gap-2">
          <Link
            href={carRoutes.details(car.id)}
            className={buttonVariants({ variant: "outline" })}
          >
            Back to car details
          </Link>
          <Link
            href={routes.cars}
            className={buttonVariants({ variant: "outline" })}
          >
            Browse more cars
          </Link>
          <Link href={routes.renterDashboard} className={buttonVariants()}>
            Go to dashboard
          </Link>
        </CardFooter>
      </Card>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="order-2 lg:order-1">
        <form onSubmit={handleSubmit} noValidate>
          <CardHeader>
            <CardTitle>Rental details</CardTitle>
            <CardDescription>
              Pick your rental dates and pickup time, then send the request to
              the owner.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-6">
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field
                className="sm:col-span-2"
                data-invalid={Boolean(formError) || undefined}
              >
                <FieldLabel htmlFor="rental-dates">Rental dates</FieldLabel>

                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger
                    id="rental-dates"
                    type="button"
                    disabled={isSubmitting}
                    aria-invalid={formError ? true : undefined}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-auto min-h-10 w-full justify-between px-3 py-2 text-left font-normal"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <CalendarIcon
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {range?.from && range?.to
                          ? `${format(range.from, "MMM d, yyyy")} – ${format(range.to, "MMM d, yyyy")}`
                          : range?.from
                            ? `${format(range.from, "MMM d, yyyy")} – Select return date`
                            : "Select pickup and return dates"}
                      </span>
                    </span>
                    <ChevronDownIcon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </PopoverTrigger>

                  <PopoverContent align="start" className="w-auto p-0">
                    <Calendar
                      mode="range"
                      selected={range}
                      onSelect={handleRangeSelect}
                      disabled={{ before: minPickupDate }}
                      defaultMonth={range?.from ?? minPickupDate}
                      numberOfMonths={1}
                    />
                  </PopoverContent>
                </Popover>

                <FieldDescription>
                  Pick a pickup date first, then a return date. The return date
                  must be after the pickup date.
                </FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="pickup-time">Pickup time</FieldLabel>
                <Input
                  id="pickup-time"
                  name="pickupTime"
                  type="time"
                  value={pickupTime}
                  onChange={(event) => {
                    setPickupTime(event.target.value)
                    setFormError(null)
                  }}
                  disabled={isSubmitting}
                  required
                />
              </Field>

              {formError ? (
                <Field className="sm:col-span-2">
                  <FieldError>{formError}</FieldError>
                </Field>
              ) : null}

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="rental-message">
                  Message to owner (optional)
                </FieldLabel>
                <Textarea
                  id="rental-message"
                  name="message"
                  rows={4}
                  maxLength={MESSAGE_MAX_LENGTH}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  disabled={isSubmitting}
                  placeholder="Share anything the owner should know about your trip."
                />
                <FieldDescription>
                  {message.length}/{MESSAGE_MAX_LENGTH} characters
                </FieldDescription>
              </Field>
            </FieldGroup>

            <section
              aria-label="Price summary"
              className="rounded-xl border bg-muted/40 p-4"
            >
              <h2 className="font-heading text-sm font-medium">
                Price summary
              </h2>

              <dl className="mt-3 flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Daily rate</dt>
                  <dd>{formatCurrency(car.dailyRate)}</dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Rental days</dt>
                  <dd>
                    {totalDays > 0
                      ? `${totalDays} ${totalDays === 1 ? "day" : "days"}`
                      : "Select dates"}
                  </dd>
                </div>

                <Separator className="my-1" />

                <div className="flex items-center justify-between gap-4 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{totalDays > 0 ? formatCurrency(totalPrice) : "—"}</dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-muted-foreground">
                The final price is recalculated by the server from the
                car&apos;s daily rate when you submit.
              </p>
            </section>

            {submitError ? (
              <Alert variant="destructive">
                <CircleAlertIcon aria-hidden="true" />
                <AlertTitle>Could not submit rental request</AlertTitle>
                <AlertDescription>
                  <p>{submitError.message}</p>
                  {submitError.requiresSignIn ? (
                    <p>
                      <Link href={routes.signIn}>Sign in again</Link>
                    </p>
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}
          </CardContent>

          <CardFooter className="flex flex-wrap justify-end gap-2">
            <Link
              href={carRoutes.details(car.id)}
              className={buttonVariants({ variant: "outline" })}
            >
              Cancel
            </Link>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner />
                  Submitting...
                </>
              ) : (
                "Submit rental request"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <aside className="order-1 lg:sticky lg:top-24 lg:order-2 lg:self-start">
        <Card className="pt-0">
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            <Image
              src={displaySrc}
              alt={`${car.brand} ${car.model}`}
              fill
              sizes="(min-width: 1024px) 360px, 100vw"
              className="object-cover"
              onError={handleImageError}
            />
            <Badge variant="secondary" className="absolute top-3 left-3">
              {car.category}
            </Badge>
          </div>

          <CardHeader>
            <CardTitle className="text-lg">
              {car.brand} {car.model}
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{car.year}</span>
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden="true" />
                {car.location}
              </span>
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <Settings2 className="size-4" aria-hidden="true" />
                {transmissionLabels[car.transmission]}
              </li>
              <li className="flex items-center gap-1.5">
                <Fuel className="size-4" aria-hidden="true" />
                {fuelTypeLabels[car.fuelType]}
              </li>
              <li className="flex items-center gap-1.5">
                <Users className="size-4" aria-hidden="true" />
                {car.seats} seats
              </li>
            </ul>

            <Separator />

            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm text-muted-foreground">Daily rate</span>
              <span className="font-heading text-lg font-semibold">
                {formatCurrency(car.dailyRate)}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  / day
                </span>
              </span>
            </div>

            {car.description ? (
              <p className="text-sm leading-6 text-muted-foreground">
                {car.description}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}
