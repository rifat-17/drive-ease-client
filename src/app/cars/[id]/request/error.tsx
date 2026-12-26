"use client"

import { useEffect } from "react"
import Link from "next/link"
import { RotateCcwIcon } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { routes } from "@/lib/routes"

export default function RentalRequestError({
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
    <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Unable to load this car</CardTitle>
          <CardDescription>
            We couldn&apos;t load the rental request page. The service may be
            temporarily unavailable.
          </CardDescription>
        </CardHeader>

        <CardFooter className="flex flex-wrap justify-end gap-2">
          <Link
            href={routes.cars}
            className={buttonVariants({ variant: "outline" })}
          >
            Browse cars
          </Link>
          <Button type="button" onClick={() => reset()}>
            <RotateCcwIcon aria-hidden="true" />
            Try again
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}
