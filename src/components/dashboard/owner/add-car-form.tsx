
"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

import {
  carCategories,
  fuelTypeLabels,
  transmissionLabels,
} from "@/lib/cars"

import { getTokenFromClient } from "@/lib/getTokenFromClient"
import { uploadCarImages } from "@/lib/upload-car-images"

import { CarImagesField } from "./car-images-field"

function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {children}
    </section>
  )
}

export function AddCarForm() {
  const [images, setImages] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const router = useRouter()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    // Keep a reference to the form before async operations.
    const form = event.currentTarget
    const formData = new FormData(form)

    if (images.length === 0) {
      toast.error("Please upload at least one car image.")
      return
    }

    try {
      setIsSubmitting(true)

      // Step 1: Upload images to ImgBB
      const imageUrls = await uploadCarImages(images)

      // Step 2: Get authentication token
      const token = await getTokenFromClient()

      // Step 3: Prepare car information
      const carData = {
        brand: String(formData.get("brand") || "").trim(),
        model: String(formData.get("model") || "").trim(),
        year: Number(formData.get("year")),
        category: formData.get("category"),
        description: String(formData.get("description") || "").trim(),
        dailyRate: Number(formData.get("dailyRate")),
        pickupLocation: String(formData.get("pickupLocation") || "").trim(),
        transmission: formData.get("transmission"),
        fuelType: formData.get("fuelType"),
        seats: Number(formData.get("seats")),
        images: imageUrls,
      }

      // Step 4: Send car information to Express API
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/cars`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(carData),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || "Failed to add car.")
      }

      toast.success("Car submitted successfully for approval!")

      // Step 5: Reset form
      form.reset()
      setImages([])

      // Step 6: Redirect to My Cars
      router.push("/dashboard/owner/my-cars")
      router.refresh()
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong."

      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="max-w-3xl">
      <form onSubmit={handleSubmit}>
        <CardContent className="flex flex-col gap-8">
          <FormSection
            title="Car details"
            description="Basic information about the car."
          >
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="car-brand">Brand</FieldLabel>
                <Input
                  id="car-brand"
                  name="brand"
                  placeholder="Toyota"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="car-model">Model</FieldLabel>
                <Input
                  id="car-model"
                  name="model"
                  placeholder="Corolla"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="car-year">Year</FieldLabel>
                <Input
                  id="car-year"
                  name="year"
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={2100}
                  placeholder="2022"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="car-category">Category</FieldLabel>
                <NativeSelect
                  id="car-category"
                  name="category"
                  defaultValue=""
                  required
                  className="w-full"
                >
                  <NativeSelectOption value="" disabled>
                    Select a category
                  </NativeSelectOption>

                  {carCategories.map((category) => (
                    <NativeSelectOption key={category} value={category}>
                      {category}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="car-description">
                  Description
                </FieldLabel>
                <Textarea
                  id="car-description"
                  name="description"
                  rows={4}
                  required
                  placeholder="Describe the car, its condition, and any features renters should know about."
                />
              </Field>
            </FieldGroup>
          </FormSection>

          <FormSection
            title="Rental details"
            description="How the car is rented and what it costs."
          >
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="car-rate">
                  Daily rate (৳)
                </FieldLabel>
                <Input
                  id="car-rate"
                  name="dailyRate"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="1000"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="car-pickup-location">
                  Pickup location
                </FieldLabel>
                <Input
                  id="car-pickup-location"
                  name="pickupLocation"
                  placeholder="Dhaka"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="car-transmission">
                  Transmission
                </FieldLabel>
                <NativeSelect
                  id="car-transmission"
                  name="transmission"
                  defaultValue=""
                  required
                  className="w-full"
                >
                  <NativeSelectOption value="" disabled>
                    Select a transmission
                  </NativeSelectOption>

                  {Object.entries(transmissionLabels).map(
                    ([value, label]) => (
                      <NativeSelectOption key={value} value={value}>
                        {label}
                      </NativeSelectOption>
                    )
                  )}
                </NativeSelect>
              </Field>

              <Field>
                <FieldLabel htmlFor="car-fuel">
                  Fuel type
                </FieldLabel>
                <NativeSelect
                  id="car-fuel"
                  name="fuelType"
                  defaultValue=""
                  required
                  className="w-full"
                >
                  <NativeSelectOption value="" disabled>
                    Select a fuel type
                  </NativeSelectOption>

                  {Object.entries(fuelTypeLabels).map(
                    ([value, label]) => (
                      <NativeSelectOption key={value} value={value}>
                        {label}
                      </NativeSelectOption>
                    )
                  )}
                </NativeSelect>
              </Field>

              <Field>
                <FieldLabel htmlFor="car-seats">
                  Seats
                </FieldLabel>
                <Input
                  id="car-seats"
                  name="seats"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={12}
                  placeholder="5"
                  required
                />
              </Field>
            </FieldGroup>
          </FormSection>

          <FormSection
            title="Photos"
            description="Upload one or more photos of the car."
          >
            <CarImagesField
              images={images}
              onImagesChange={setImages}
            />
          </FormSection>
        </CardContent>

        <CardFooter className="justify-end gap-2">
          <Link
            href="/dashboard/owner/my-cars"
            className={buttonVariants({ variant: "outline" })}
          >
            Cancel
          </Link>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Add car"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
