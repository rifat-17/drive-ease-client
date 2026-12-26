// Types and helpers for the existing rentals API.

import { format } from "date-fns"

export type CreateRentalPayload = {
  carId: string
  pickupDate: string // YYYY-MM-DD
  returnDate: string // YYYY-MM-DD
  pickupTime: string // HH:mm
  message?: string
}

export type RentalRequest = {
  _id: string
  carId: string
  pickupDate: string
  returnDate: string
  pickupTime: string
  totalDays: number
  dailyRate: number
  totalPrice: number
  message?: string
  status: string
}

export type RentalStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED"

// Shape returned by GET /api/rentals/my-rentals.
export type MyRental = {
  _id: string
  carId: string
  renterId: string
  ownerId: string
  pickupDate: string
  returnDate: string
  pickupTime: string
  totalDays: number
  dailyRate: number
  totalPrice: number
  message?: string
  status: RentalStatus
  createdAt: string
  car?: {
    brand?: string
    model?: string
    year?: number
    images?: string[]
    pickupLocation?: string
  }
  owner?: {
    name?: string
    email?: string
  }
}

export type MyRentalsResponse = {
  success: boolean
  message?: string
  data: MyRental[]
}

export type CancelRentalResponse = {
  success: boolean
  message?: string
}

// Shape returned by GET /api/rentals/owner.
export type OwnerRental = {
  _id: string
  carId: string
  renterId: string
  ownerId: string
  pickupDate: string
  returnDate: string
  pickupTime: string
  totalDays: number
  dailyRate: number
  totalPrice: number
  message?: string
  status: RentalStatus
  createdAt: string
  car?: {
    brand?: string
    model?: string
    year?: number
    images?: string[]
    pickupLocation?: string
  }
  renter?: {
    name?: string
    email?: string
    image?: string
  }
}

export type OwnerRentalsResponse = {
  success: boolean
  message?: string
  data: OwnerRental[]
}

export type UpdateRentalStatusPayload = {
  status: "ACCEPTED" | "REJECTED"
}

export type UpdateRentalStatusResponse = {
  success: boolean
  message?: string
  data?: {
    _id: string
    status: RentalStatus
  }
}

const DAY_IN_MS = 24 * 60 * 60 * 1000

// The server compares the pickup date against today's UTC date.
export function getMinimumPickupDate(): Date {
  const now = new Date()
  return new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
}

// Formats a calendar date as YYYY-MM-DD without shifting time zones.
export function toDateValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function parseDateValue(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null

  const [year, month, day] = value.split("-").map(Number)
  const time = Date.UTC(year, month - 1, day)
  const date = new Date(time)

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }

  return time
}

// Whole calendar days between pickup and return, matching the server.
export function calculateRentalDays(
  pickupDate: string,
  returnDate: string
): number {
  const pickup = parseDateValue(pickupDate)
  const returning = parseDateValue(returnDate)

  if (pickup === null || returning === null) return 0

  return Math.round((returning - pickup) / DAY_IN_MS)
}

export function isPickupTimeValid(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`
}

// API dates are UTC midnights; format the calendar date without timezone shifts.
export function formatRentalDate(value: string | undefined | null): string {
  if (!value) return "—"

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return "—"

  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  )

  if (Number.isNaN(date.getTime())) return "—"

  return format(date, "EEE, MMM d, yyyy")
}
