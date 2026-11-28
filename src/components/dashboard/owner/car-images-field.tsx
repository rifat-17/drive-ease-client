
"use client"

import { ImagePlus, X } from "lucide-react"
import { useState } from "react"
import type { ChangeEvent } from "react"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

interface CarImagesFieldProps {
  images: File[]
  onImagesChange: (images: File[]) => void
}

export function CarImagesField({
  images,
  onImagesChange,
}: CarImagesFieldProps) {

  const [error, setError] = useState("")

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || [])

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ]

    const maxFileSize = 5 * 1024 * 1024

    const validFiles: File[] = []

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError("Only JPG, PNG, and WebP images are allowed.")
        continue
      }

      if (file.size > maxFileSize) {
        setError("Each image must be 5 MB or smaller.")
        continue
      }

      validFiles.push(file)
    }

    if (validFiles.length > 0) {
      onImagesChange([...images, ...validFiles])
      setError("")
    }

    event.target.value = ""
  }

  const handleRemoveImage = (index: number) => {
    const updatedImages = images.filter((_, i) => i !== index)
    onImagesChange(updatedImages)
  }

  return (
    <Field>
      <FieldLabel htmlFor="car-images">Car images</FieldLabel>

      <label
        htmlFor="car-images"
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 px-4 py-10 text-center transition-colors hover:bg-muted/50"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-background text-muted-foreground">
          <ImagePlus className="size-5" aria-hidden="true" />
        </span>

        <span className="text-sm font-medium">Upload images</span>

        <span className="text-xs text-muted-foreground">
          JPG, PNG or WebP, up to 5 MB each.
        </span>

        <Input
          id="car-images"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={handleImageChange}
        />
      </label>

      <FieldDescription>
        Select one or more photos of the exterior and interior.
      </FieldDescription>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <div
              key={`${image.name}-${index}`}
              className="relative overflow-hidden rounded-lg border"
            >
              <img
                src={URL.createObjectURL(image)}
                alt={`Car preview ${index + 1}`}
                className="h-32 w-full object-cover"
              />

              <button
                type="button"
                onClick={() => handleRemoveImage(index)}
                className="absolute right-2 top-2 rounded-full bg-background p-1 shadow"
                aria-label={`Remove image ${index + 1}`}
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Field>
  )
}
