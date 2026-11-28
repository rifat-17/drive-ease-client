
export const uploadCarImages = async (images: File[]): Promise<string[]> => {
  const uploadedImages = await Promise.all(
    images.map(async (image) => {
      const formData = new FormData()
      formData.append("file", image)

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (!response.ok || !data.url) {
        throw new Error(data.error || `Failed to upload ${image.name}.`)
      }

      return data.url as string
    })
  )

  return uploadedImages
}
