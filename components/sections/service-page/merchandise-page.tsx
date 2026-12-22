"use client"

import Image from "next/image"
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react"
import { isAxiosError } from "axios"
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react"
import apiClient from "@/lib/api/axios"
import { useTranslatedData } from "@/lib/i18n/translate-data"

const SIZES = ["XS", "S", "M", "L", "XL"] as const
const NAVY_BLUE = "Navy Blue" as const

type Size = (typeof SIZES)[number]
type ProductId = "hoodie" | "t-shirt"
type Product = {
  id: ProductId
  name: string
  description: string
  price: string
  images: readonly {
    src: string
    alt: string
  }[]
}
type ProductSelection = {
  selected: boolean
  size: Size
  quantity: string
}
type Selections = Record<ProductId, ProductSelection>
type CustomerDetails = {
  customerName: string
  customerEmail: string
  customerPhone: string
  message: string
}
type FormErrors = Record<string, string>

const PRODUCTS: readonly Product[] = [
  {
    id: "hoodie",
    name: "Cloud Nexus Hoodie",
    description:
      "Warm, comfortable hoodie with premium fabric and the Cloud Nexus logo.",
    price: "₹999.99",
    images: [
      {
        src: "/images/merchandise/Hoddy-front.png",
        alt: "Navy Cloud Nexus hoodie, front view",
      },
      {
        src: "/images/merchandise/Hoddy-back.jpeg",
        alt: "Navy Cloud Nexus hoodie, back view with personalized name",
      },
      {
        src: "/images/merchandise/Hoddy-feature.jpeg",
        alt: "Cloud Nexus hoodie front, back, and logo detail",
      },
    ],
  },
  {
    id: "t-shirt",
    name: "Cloud Nexus T-Shirt",
    description:
      "A classic, breathable T-shirt with the Cloud Nexus logo for everyday wear.",
    price: "₹599.99",
    images: [
      {
        src: "/images/merchandise/T-shirt-front.png",
        alt: "Navy Cloud Nexus T-shirt, front view",
      },
      {
        src: "/images/merchandise/T-shirt-back.jpeg",
        alt: "Navy Cloud Nexus T-shirt, back view",
      },
      {
        src: "/images/merchandise/T-shirt-feature.jpeg",
        alt: "Cloud Nexus T-shirt front, back, and logo detail",
      },
    ],
  },
]

const INITIAL_SELECTIONS: Selections = {
  hoodie: { selected: true, size: "M", quantity: "1" },
  "t-shirt": { selected: true, size: "L", quantity: "1" },
}

const INITIAL_CUSTOMER_DETAILS: CustomerDetails = {
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  message: "",
}

const MERCHANDISE_TEXT = {
  collectionEyebrow: "Official Space Collection",
  heroTitleLead: "Explore the",
  heroTitleHighlight: "Cloud Nexus Merchandise",
  heroDescription:
    "Discover our exclusive Cloud Nexus hoodies and T-shirts, designed for comfort and everyday style.",
  exploreProducts: "Explore Products",
  enquireNow: "Enquire Now",
  productsHeading: "Our Merchandise",
  productsDescription:
    "Explore our collection and enquire about one or both products.",
  hoodieName: "Cloud Nexus Hoodie",
  hoodieDescription:
    "Warm, comfortable hoodie with premium fabric and the Cloud Nexus logo.",
  tShirtName: "Cloud Nexus T-Shirt",
  tShirtDescription:
    "A classic, breathable T-shirt with the Cloud Nexus logo for everyday wear.",
  hoodieFrontAlt: "Navy Cloud Nexus hoodie, front view",
  hoodieBackAlt: "Navy Cloud Nexus hoodie, back view with personalized name",
  hoodieFeatureAlt: "Cloud Nexus hoodie front, back, and logo detail",
  tShirtFrontAlt: "Navy Cloud Nexus T-shirt, front view",
  tShirtBackAlt: "Navy Cloud Nexus T-shirt, back view",
  tShirtFeatureAlt: "Cloud Nexus T-shirt front, back, and logo detail",
  galleryShowImage: "Show {product} image {index}",
  decreaseQuantity: "Decrease quantity",
  increaseQuantity: "Increase quantity",
  colorLabel: "Color",
  navyBlue: "Navy Blue",
  sizeLabel: "Size",
  quantityLabel: "Quantity",
  cardSizeAria: "{product} card size",
  enquirySizeAria: "{product} size",
  cardQuantityAria: "{product} card quantity",
  enquiryQuantityAria: "{product} enquiry quantity",
  includeProductAria: "Include {product} in enquiry",
  productColorAria: "{product} color",
  addToEnquiry: "Add to Enquiry",
  viewDetails: "View Details",
  closeDetails: "Close product details",
  availableSizes: "Available sizes: {sizes}",
  enquiryEyebrow: "Product Enquiry",
  enquiryHeading: "Send a Merchandise Enquiry",
  enquiryDescription:
    "Select one or both products, add your requirements, and our team will get back to you shortly.",
  premiumQuality: "Premium Quality",
  bulkOrderSupport: "Bulk Order Support",
  quickResponse: "Quick Response",
  selectProducts: "Select Products",
  selectedOne: "{count} product selected for enquiry.",
  selectedMany: "{count} products selected for enquiry.",
  yourDetails: "Your Details",
  fullName: "Full Name",
  emailAddress: "Email Address",
  phoneNumber: "Phone Number",
  message: "Message",
  fullNamePlaceholder: "Enter your full name",
  emailPlaceholder: "you@example.com",
  phonePlaceholder: "+91 98765 43210",
  messagePlaceholder:
    "Tell us what you need, such as a bulk order or customization.",
  submitEnquiry: "Submit Enquiry",
  submittingEnquiry: "Submitting enquiry...",
  validationName: "Enter your name (2–100 characters).",
  validationEmail: "Enter a valid email address (maximum 254 characters).",
  validationPhone: "Enter a valid Indian mobile number.",
  validationMessage: "Message must be between 10 and 1,000 characters.",
  validationProducts: "Select at least one product.",
  validationSize: "Choose an available size.",
  validationQuantity: "Quantity must be between 1 and 100.",
  successMessage:
    "Your enquiry has been submitted successfully. Our team will contact you shortly.",
  submitUnconfirmed:
    "We couldn't confirm your submission. Your details have been kept; please try again.",
  submitFailure:
    "We couldn't submit your enquiry. Please review the form and try again.",
  connectionFailure:
    "We couldn't confirm your enquiry because of a connection problem. Your details have been kept; please try again.",
  apiValidationMessage: "Please correct the invalid enquiry fields.",
  apiNameValidation: "Name must be between 2 and 100 characters.",
  apiBodyRequired: "A JSON request body is required",
  apiProductCount: "Select one or both available products.",
  apiInvalidProduct: "Each product selection must be valid.",
  apiDuplicateProduct: "Select each product no more than once.",
  apiProductSize: "Choose an available size for each selected product.",
  apiProductColor: "Product color must be Navy Blue.",
  apiProductQuantity: "Product quantities must be whole numbers from 1 to 100.",
} as const

type MerchandiseText = typeof MERCHANDISE_TEXT

const MESSAGE_TRANSLATION_KEYS: Record<string, keyof MerchandiseText> = {
  [MERCHANDISE_TEXT.validationName]: "validationName",
  [MERCHANDISE_TEXT.validationEmail]: "validationEmail",
  [MERCHANDISE_TEXT.validationPhone]: "validationPhone",
  [MERCHANDISE_TEXT.validationMessage]: "validationMessage",
  [MERCHANDISE_TEXT.validationProducts]: "validationProducts",
  [MERCHANDISE_TEXT.validationSize]: "validationSize",
  [MERCHANDISE_TEXT.validationQuantity]: "validationQuantity",
  [MERCHANDISE_TEXT.submitUnconfirmed]: "submitUnconfirmed",
  [MERCHANDISE_TEXT.submitFailure]: "submitFailure",
  [MERCHANDISE_TEXT.connectionFailure]: "connectionFailure",
  [MERCHANDISE_TEXT.apiValidationMessage]: "apiValidationMessage",
  [MERCHANDISE_TEXT.apiNameValidation]: "apiNameValidation",
  [MERCHANDISE_TEXT.apiBodyRequired]: "apiBodyRequired",
  [MERCHANDISE_TEXT.apiProductCount]: "apiProductCount",
  [MERCHANDISE_TEXT.apiInvalidProduct]: "apiInvalidProduct",
  [MERCHANDISE_TEXT.apiDuplicateProduct]: "apiDuplicateProduct",
  [MERCHANDISE_TEXT.apiProductSize]: "apiProductSize",
  [MERCHANDISE_TEXT.apiProductColor]: "apiProductColor",
  [MERCHANDISE_TEXT.apiProductQuantity]: "apiProductQuantity",
}

type ApiValidationError = {
  message?: string
  error?: string
  errors?: Record<string, string>
}

function formatText(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    key in values ? String(values[key]) : placeholder
  )
}

function localizeProducts(text: MerchandiseText): Product[] {
  return PRODUCTS.map((product) => {
    const isHoodie = product.id === "hoodie"
    const imageAlts = isHoodie
      ? [text.hoodieFrontAlt, text.hoodieBackAlt, text.hoodieFeatureAlt]
      : [text.tShirtFrontAlt, text.tShirtBackAlt, text.tShirtFeatureAlt]

    return {
      ...product,
      name: isHoodie ? text.hoodieName : text.tShirtName,
      description: isHoodie ? text.hoodieDescription : text.tShirtDescription,
      images: product.images.map((image, index) => ({
        ...image,
        alt: imageAlts[index] ?? image.alt,
      })),
    }
  })
}

function translateApiMessage(message: string, text: MerchandiseText): string {
  const translationKey = MESSAGE_TRANSLATION_KEYS[message]
  return translationKey ? text[translationKey] : message
}

function isSize(value: string): value is Size {
  return SIZES.some((size) => size === value)
}

function isValidIndianPhone(value: string): boolean {
  const compact = value.trim().replace(/[\s()-]/g, "")
  return /^(?:\+91)?[6-9]\d{9}$/.test(compact)
}

function ProductGallery({
  product,
  selectedImage,
  onSelectImage,
  text,
}: {
  product: Product
  selectedImage: number
  onSelectImage: (index: number) => void
  text: MerchandiseText
}) {
  const image = product.images[selectedImage]

  return (
    <div className="grid min-w-0 grid-cols-[3.25rem_minmax(0,1fr)] gap-3">
      <div className="flex flex-col gap-2">
        {product.images.map((item, index) => (
          <button
            key={item.src}
            type="button"
            aria-label={formatText(text.galleryShowImage, {
              product: product.name,
              index: index + 1,
            })}
            aria-pressed={selectedImage === index}
            onClick={() => onSelectImage(index)}
            className={`relative aspect-square w-full overflow-hidden rounded-xl border-2 bg-white transition focus-visible:ring-2 focus-visible:ring-[#6DC0EC] focus-visible:outline-none ${
              selectedImage === index
                ? "border-[#6DC0EC]"
                : "border-transparent hover:border-[#6DC0EC]/50"
            }`}
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              sizes="64px"
              className="object-contain p-1 mix-blend-multiply"
            />
          </button>
        ))}
      </div>
      <div className="relative aspect-square min-w-0 overflow-hidden rounded-2xl bg-[#f5f5f2]">
        <Image
          data-testid={`gallery-main-${product.id}`}
          src={image.src}
          alt={image.alt}
          fill
          sizes="(max-width: 768px) 80vw, 32vw"
          className="object-contain p-3 mix-blend-multiply sm:p-5"
        />
      </div>
    </div>
  )
}

function QuantityControl({
  id,
  label,
  value,
  onChange,
  error,
  describedBy,
  text,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  describedBy?: string
  text: MerchandiseText
}) {
  const adjust = (delta: number) => {
    const current = Number(value)
    const quantity = Number.isInteger(current) ? current : 1
    onChange(String(Math.min(100, Math.max(1, quantity + delta))))
  }

  return (
    <div>
      <div className="flex h-10 items-center overflow-hidden rounded-lg border border-black/15 bg-white dark:border-white/15 dark:bg-[#1a1a1a]">
        <button
          type="button"
          aria-label={text.decreaseQuantity}
          onClick={() => adjust(-1)}
          className="grid h-full w-10 place-items-center text-black/60 transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#6DC0EC] focus-visible:outline-none focus-visible:ring-inset dark:text-white/60 dark:hover:bg-white/5"
        >
          <Minus size={15} />
        </button>
        <input
          id={id}
          type="number"
          min={1}
          max={100}
          step={1}
          required
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? describedBy : undefined}
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-center text-sm font-semibold outline-none focus:ring-0"
        />
        <button
          type="button"
          aria-label={text.increaseQuantity}
          onClick={() => adjust(1)}
          className="grid h-full w-10 place-items-center text-black/60 transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#6DC0EC] focus-visible:outline-none focus-visible:ring-inset dark:text-white/60 dark:hover:bg-white/5"
        >
          <Plus size={15} />
        </button>
      </div>
      {error && (
        <p
          id={describedBy}
          className="mt-1 text-xs text-red-600 dark:text-red-400"
        >
          {translateApiMessage(error, text)}
        </p>
      )}
    </div>
  )
}

function ProductCard({
  product,
  selection,
  sizeError,
  quantityError,
  onUpdateSelection,
  onAddToEnquiry,
  onViewDetails,
  text,
}: {
  product: Product
  selection: ProductSelection
  sizeError?: string
  quantityError?: string
  onUpdateSelection: (
    productId: ProductId,
    changes: Partial<ProductSelection>
  ) => void
  onAddToEnquiry: (productId: ProductId) => void
  onViewDetails: (product: Product) => void
  text: MerchandiseText
}) {
  const [selectedImage, setSelectedImage] = useState(0)
  const quantityErrorId = `card-${product.id}-quantity-error`

  return (
    <article className="grid min-w-0 gap-5 rounded-3xl border border-black/10 bg-[#fbfbfa] p-4 shadow-sm transition-colors sm:p-5 lg:grid-cols-[1.05fr_0.95fr] dark:border-white/10 dark:bg-[#111]">
      <ProductGallery
        product={product}
        selectedImage={selectedImage}
        onSelectImage={setSelectedImage}
        text={text}
      />
      <div className="flex min-w-0 flex-col">
        <h3 className="text-xl font-bold tracking-tight text-[#171717] sm:text-2xl dark:text-white">
          {product.name}
        </h3>
        <p className="mt-2 text-sm leading-6 text-black/60 dark:text-white/60">
          {product.description}
        </p>
        <p className="mt-3 text-2xl font-black text-[#171717] dark:text-white">
          {product.price}
        </p>
        <p className="mt-3 text-sm font-semibold text-black/70 dark:text-white/70">
          {text.colorLabel} <span className="font-normal">{text.navyBlue}</span>
        </p>

        <label
          htmlFor={`card-${product.id}-size`}
          className="mt-4 text-sm font-semibold text-black/70 dark:text-white/70"
        >
          {text.sizeLabel}
        </label>
        <select
          id={`card-${product.id}-size`}
          value={selection.size}
          onChange={(event) => {
            const value = event.target.value
            if (isSize(value)) onUpdateSelection(product.id, { size: value })
          }}
          aria-label={formatText(text.cardSizeAria, {
            product: product.name,
          })}
          aria-invalid={Boolean(sizeError)}
          aria-describedby={
            sizeError ? `${product.id}-card-size-error` : undefined
          }
          className="mt-1 h-10 rounded-lg border border-black/15 bg-white px-3 text-sm transition outline-none focus:border-[#6DC0EC] focus:ring-2 focus:ring-[#6DC0EC]/20 dark:border-white/15 dark:bg-[#1a1a1a] dark:text-white"
        >
          {SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        {sizeError && (
          <p
            id={`${product.id}-card-size-error`}
            className="mt-1 text-xs text-red-600 dark:text-red-400"
          >
            {translateApiMessage(sizeError, text)}
          </p>
        )}

        <label
          htmlFor={`card-${product.id}-quantity`}
          className="mt-3 mb-1 text-sm font-semibold text-black/70 dark:text-white/70"
        >
          {text.quantityLabel}
        </label>
        <QuantityControl
          id={`card-${product.id}-quantity`}
          label={formatText(text.cardQuantityAria, {
            product: product.name,
          })}
          value={selection.quantity}
          onChange={(quantity) => onUpdateSelection(product.id, { quantity })}
          error={quantityError}
          describedBy={quantityErrorId}
          text={text}
        />

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <button
            type="button"
            onClick={() => onAddToEnquiry(product.id)}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6DC0EC] focus-visible:ring-2 focus-visible:ring-[#6DC0EC] focus-visible:ring-offset-2 focus-visible:outline-none dark:bg-white dark:text-black dark:hover:bg-[#6DC0EC]"
          >
            <ShoppingBag size={16} />
            {text.addToEnquiry}
          </button>
          <button
            type="button"
            onClick={() => onViewDetails(product)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-black/20 px-4 py-2 text-sm font-semibold text-black transition hover:border-[#6DC0EC] hover:text-[#006b8f] focus-visible:ring-2 focus-visible:ring-[#6DC0EC] focus-visible:ring-offset-2 focus-visible:outline-none dark:border-white/20 dark:text-white dark:hover:text-[#6DC0EC]"
          >
            {text.viewDetails}
          </button>
        </div>
      </div>
    </article>
  )
}

function ProductDetailsModal({
  product,
  onClose,
  text,
}: {
  product: Product
  onClose: () => void
  text: MerchandiseText
}) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus()

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
        return
      }

      if (event.key !== "Tab" || !dialogRef.current) return
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href]"
        )
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [onClose])

  const [selectedImage, setSelectedImage] = useState(0)

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`details-${product.id}-title`}
        className="relative my-auto grid w-full max-w-4xl gap-6 rounded-3xl bg-white p-5 text-[#171717] shadow-2xl transition-colors sm:p-8 md:grid-cols-2 dark:bg-[#111] dark:text-white"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={text.closeDetails}
          className="absolute top-4 right-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white text-black shadow focus-visible:ring-2 focus-visible:ring-[#6DC0EC] focus-visible:outline-none dark:bg-[#242424] dark:text-white"
        >
          <X size={20} />
        </button>
        <ProductGallery
          product={product}
          selectedImage={selectedImage}
          onSelectImage={setSelectedImage}
          text={text}
        />
        <div className="flex flex-col justify-center pr-8">
          <h2
            id={`details-${product.id}-title`}
            className="text-2xl font-black text-[#171717] sm:text-3xl dark:text-white"
          >
            {product.name}
          </h2>
          <p className="mt-3 leading-7 text-black/65 dark:text-white/65">
            {product.description}
          </p>
          <p className="mt-5 text-2xl font-black">{product.price}</p>
          <p className="mt-3 text-sm text-black/70 dark:text-white/70">
            {text.colorLabel}:{" "}
            <span className="font-semibold">{text.navyBlue}</span>
          </p>
          <p className="mt-2 text-sm text-black/70 dark:text-white/70">
            {formatText(text.availableSizes, { sizes: SIZES.join(", ") })}
          </p>
        </div>
      </div>
    </div>
  )
}

function validateForm(
  details: CustomerDetails,
  selections: Selections
): FormErrors {
  const errors: FormErrors = {}
  const name = details.customerName.trim()
  const email = details.customerEmail.trim()
  const phone = details.customerPhone.trim()
  const message = details.message.trim()

  if (name.length < 2 || name.length > 100) {
    errors.customerName = MERCHANDISE_TEXT.validationName
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.customerEmail = MERCHANDISE_TEXT.validationEmail
  }
  if (!isValidIndianPhone(phone)) {
    errors.customerPhone = MERCHANDISE_TEXT.validationPhone
  }
  if (message.length < 10 || message.length > 1000) {
    errors.message = MERCHANDISE_TEXT.validationMessage
  }

  const selectedProducts = Object.entries(selections).filter(
    ([, selection]) => selection.selected
  )
  if (selectedProducts.length === 0) {
    errors.products = MERCHANDISE_TEXT.validationProducts
  }

  for (const [productId, selection] of selectedProducts) {
    if (!isSize(selection.size)) {
      errors[`${productId}.size`] = MERCHANDISE_TEXT.validationSize
    }

    const quantity = Number(selection.quantity)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      errors[`${productId}.quantity`] = MERCHANDISE_TEXT.validationQuantity
    }
  }

  return errors
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView?.({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  })
}

export default function MerchandisePage() {
  const text = useTranslatedData(MERCHANDISE_TEXT)
  const products = localizeProducts(text)
  const [selections, setSelections] = useState<Selections>(INITIAL_SELECTIONS)
  const [details, setDetails] = useState<CustomerDetails>(
    INITIAL_CUSTOMER_DETAILS
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null)
  const submittingRef = useRef(false)

  const updateSelection = useCallback(
    (productId: ProductId, changes: Partial<ProductSelection>) => {
      setSelections((current) => ({
        ...current,
        [productId]: { ...current[productId], ...changes },
      }))
      setErrors((current) => {
        const next = { ...current }
        delete next.products
        if (changes.size !== undefined) delete next[`${productId}.size`]
        if (changes.quantity !== undefined) {
          delete next[`${productId}.quantity`]
        }
        return next
      })
      setSubmitError("")
      setSuccessMessage(false)
    },
    []
  )

  const closeDetails = useCallback(() => setDetailsProduct(null), [])

  const addToEnquiry = useCallback(
    (productId: ProductId) => {
      updateSelection(productId, { selected: true })
      scrollToSection("enquiry")
    },
    [updateSelection]
  )

  const updateCustomerField = <K extends keyof CustomerDetails>(
    field: K,
    value: CustomerDetails[K]
  ) => {
    setDetails((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setSubmitError("")
    setSuccessMessage(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current) return

    setSuccessMessage(false)
    setSubmitError("")
    const validationErrors = validateForm(details, selections)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    submittingRef.current = true
    setIsSubmitting(true)

    const payload = {
      customerName: details.customerName.trim(),
      customerEmail: details.customerEmail.trim(),
      customerPhone: details.customerPhone.trim(),
      message: details.message.trim(),
      products: PRODUCTS.filter(
        (product) => selections[product.id].selected
      ).map((product) => ({
        productId: product.id,
        size: selections[product.id].size,
        color: NAVY_BLUE,
        quantity: Number(selections[product.id].quantity),
      })),
    }

    try {
      const response = await apiClient.post<{
        success?: boolean
        message?: string
      }>("/api/product-enquiry", payload)

      if (response.data?.success !== true) {
        setSubmitError(MERCHANDISE_TEXT.submitUnconfirmed)
        return
      }

      setSuccessMessage(true)
      setDetails(INITIAL_CUSTOMER_DETAILS)
      setSelections({
        hoodie: { selected: false, size: "M", quantity: "1" },
        "t-shirt": { selected: false, size: "L", quantity: "1" },
      })
      setErrors({})
    } catch (error) {
      if (isAxiosError<ApiValidationError>(error) && error.response) {
        const apiErrors = error.response.data?.errors
        if (apiErrors) {
          setErrors((current) => ({
            ...current,
            ...Object.fromEntries(
              Object.entries(apiErrors).map(([field, message]) => [
                field,
                message,
              ])
            ),
          }))
        }
        const apiMessage =
          error.response.data?.message ?? error.response.data?.error
        setSubmitError(apiMessage ?? MERCHANDISE_TEXT.submitFailure)
      } else {
        setSubmitError(MERCHANDISE_TEXT.connectionFailure)
      }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const selectedCount = Object.values(selections).filter(
    (selection) => selection.selected
  ).length

  return (
    <div className="min-h-screen bg-white text-[#171717] transition-colors dark:bg-black dark:text-white">
      <div className="mx-auto max-w-7xl px-4 pt-16 pb-14 sm:px-6 lg:px-8">
        <section
          aria-labelledby="merchandise-heading"
          className="relative overflow-hidden rounded-3xl bg-[#e8f9ff] transition-colors dark:bg-[#121212]"
        >
          <div className="grid min-h-[330px] items-center gap-2 md:grid-cols-[1.05fr_0.95fr]">
            <div className="relative z-10 px-6 py-9 sm:px-10 lg:px-12 lg:py-12">
              <p className="text-xs font-bold tracking-[0.24em] text-[#00749d] uppercase dark:text-[#6dc0ec]">
                {text.collectionEyebrow}
              </p>
              <h1
                id="merchandise-heading"
                className="mt-4 max-w-2xl text-4xl leading-[1.08] font-black tracking-tight sm:text-5xl"
              >
                {text.heroTitleLead}{" "}
                <span className="text-[#36addb]">
                  {text.heroTitleHighlight}
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-black/65 sm:text-base dark:text-white/65">
                {text.heroDescription}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#products"
                  onClick={(event) => {
                    event.preventDefault()
                    scrollToSection("products")
                  }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#39b3dc] px-5 py-3 text-sm font-bold text-[#102d39] transition hover:bg-[#2299c5] focus-visible:ring-2 focus-visible:ring-[#168ac0] focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  {text.exploreProducts} <ArrowDown size={16} />
                </a>
                <a
                  href="#enquiry"
                  onClick={(event) => {
                    event.preventDefault()
                    scrollToSection("enquiry")
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#39b3dc] bg-white/70 px-5 py-3 text-sm font-bold text-[#006b8f] transition hover:bg-white focus-visible:ring-2 focus-visible:ring-[#168ac0] focus-visible:ring-offset-2 focus-visible:outline-none dark:bg-white/5 dark:text-[#6dc0ec] dark:hover:bg-white/10"
                >
                  {text.enquireNow}
                </a>
              </div>
            </div>

            <div className="relative min-h-[230px] self-stretch overflow-hidden bg-[#e8f9ff] md:min-h-[300px]">
              {/* Cyan decorative background */}
              <div className="absolute -right-10 -bottom-28 h-[360px] w-[110%] rounded-tl-[100%] bg-[#8dddf4]" />

              {/* Product Images */}
              <div className="absolute inset-x-4 bottom-0 z-10 flex h-[92%] items-end justify-center gap-1">
                {/* Hoodie */}
                <div className="relative h-full w-[55%]">
                  <Image
                    src={products[0].images[0].src}
                    alt={products[0].images[0].alt}
                    fill
                    sizes="(max-width: 1280px) 30vw, 380px"
                    className="object-contain object-bottom"
                    priority
                  />
                </div>

                {/* T-Shirt */}
                <div className="relative h-[86%] w-[44%]">
                  <Image
                    src={products[1].images[0].src}
                    alt={products[1].images[0].alt}
                    fill
                    sizes="(max-width: 1280px) 25vw, 300px"
                    className="object-contain object-bottom"
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="products" className="scroll-mt-24 pt-8 sm:pt-10">
          <div className="mb-5">
            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
              {text.productsHeading}
            </h2>
            <p className="mt-1 text-sm text-black/60 sm:text-base dark:text-white/60">
              {text.productsDescription}
            </p>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                selection={selections[product.id]}
                sizeError={errors[`${product.id}.size`]}
                quantityError={errors[`${product.id}.quantity`]}
                onUpdateSelection={updateSelection}
                onAddToEnquiry={addToEnquiry}
                onViewDetails={setDetailsProduct}
                text={text}
              />
            ))}
          </div>
        </section>

        <section id="enquiry" className="scroll-mt-24 pt-8 sm:pt-10">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid overflow-hidden rounded-3xl border border-black/10 bg-white shadow-sm transition-colors lg:grid-cols-[0.78fr_1.2fr_1fr] dark:border-white/10 dark:bg-[#111]"
          >
            <div className="bg-[#39b3dc] px-6 py-7 text-[#102d39] sm:px-8">
              <p className="text-xs font-bold tracking-[0.22em] text-[#102d39] uppercase">
                {text.enquiryEyebrow}
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-black">
                {text.enquiryHeading}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#102d39]">
                {text.enquiryDescription}
              </p>
              <ul className="mt-7 grid grid-cols-3 gap-3 border-t border-black/20 pt-5 text-center text-xs font-semibold sm:text-sm lg:grid-cols-1 lg:text-left">
                <li className="flex flex-col items-center gap-2 sm:flex-row lg:items-start">
                  <CheckCircle2 size={19} aria-hidden="true" />
                  {text.premiumQuality}
                </li>
                <li className="flex flex-col items-center gap-2 sm:flex-row lg:items-start">
                  <Truck size={19} aria-hidden="true" />
                  {text.bulkOrderSupport}
                </li>
                <li className="flex flex-col items-center gap-2 sm:flex-row lg:items-start">
                  <ArrowRight size={19} aria-hidden="true" />
                  {text.quickResponse}
                </li>
              </ul>
            </div>

            <fieldset className="min-w-0 border-b border-black/10 px-5 py-6 sm:px-7 lg:border-r lg:border-b-0 dark:border-white/10">
              <legend className="mb-4 text-base font-bold">
                {text.selectProducts}
                <span className="ml-1 text-red-600" aria-hidden="true">
                  *
                </span>
              </legend>
              <div className="space-y-4">
                {products.map((product) => {
                  const selection = selections[product.id]
                  const sizeError = errors[`${product.id}.size`]
                  const quantityError = errors[`${product.id}.quantity`]

                  return (
                    <div
                      key={product.id}
                      className="rounded-2xl border border-black/10 p-3 dark:border-white/10"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          id={`include-${product.id}`}
                          type="checkbox"
                          checked={selection.selected}
                          onChange={(event) =>
                            updateSelection(product.id, {
                              selected: event.target.checked,
                            })
                          }
                          aria-label={formatText(text.includeProductAria, {
                            product: product.name,
                          })}
                          aria-invalid={Boolean(errors.products)}
                          aria-describedby={
                            errors.products ? "products-error" : undefined
                          }
                          className="mt-1 h-4 w-4 accent-[#219fd4] focus-visible:ring-2 focus-visible:ring-[#168ac0] focus-visible:ring-offset-2 focus-visible:outline-none"
                        />
                        <div className="relative h-16 w-14 flex-none overflow-hidden rounded-lg bg-[#f5f5f2]">
                          <Image
                            src={product.images[0].src}
                            alt={product.images[0].alt}
                            fill
                            sizes="56px"
                            className="object-contain p-1 mix-blend-multiply"
                          />
                        </div>
                        <label
                          htmlFor={`include-${product.id}`}
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="block text-sm font-bold">
                            {product.name}
                          </span>
                          <span className="mt-1 block text-xs text-black/60 dark:text-white/60">
                            {product.price}
                          </span>
                        </label>
                        <span className="rounded-full bg-[#f2faff] px-2 py-1 text-[11px] font-semibold text-[#006b8f] dark:bg-[#102d39] dark:text-[#8dddf4]">
                          {text.navyBlue}
                        </span>
                      </div>

                      <div
                        className={`mt-3 grid grid-cols-2 gap-3 ${
                          selection.selected ? "" : "opacity-50"
                        }`}
                      >
                        <label className="text-xs font-semibold text-black/65 dark:text-white/65">
                          {text.sizeLabel}
                          <select
                            value={selection.size}
                            disabled={!selection.selected}
                            onChange={(event) => {
                              const value = event.target.value
                              if (isSize(value)) {
                                updateSelection(product.id, { size: value })
                              }
                            }}
                            aria-label={formatText(text.enquirySizeAria, {
                              product: product.name,
                            })}
                            aria-invalid={Boolean(sizeError)}
                            aria-describedby={
                              sizeError ? `${product.id}-size-error` : undefined
                            }
                            className="mt-1 h-10 w-full rounded-lg border border-black/15 bg-white px-3 text-sm font-normal text-[#171717] outline-none focus:border-[#6DC0EC] focus:ring-2 focus:ring-[#6DC0EC]/20 disabled:cursor-not-allowed dark:border-white/15 dark:bg-[#1a1a1a] dark:text-white"
                          >
                            {SIZES.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                          {sizeError && (
                            <span
                              id={`${product.id}-size-error`}
                              className="mt-1 block text-xs text-red-600 dark:text-red-400"
                            >
                              {translateApiMessage(sizeError, text)}
                            </span>
                          )}
                        </label>
                        <label className="text-xs font-semibold text-black/65 dark:text-white/65">
                          {text.colorLabel}
                          <input
                            value={text.navyBlue}
                            readOnly
                            aria-label={formatText(text.productColorAria, {
                              product: product.name,
                            })}
                            className="mt-1 h-10 w-full rounded-lg border border-black/15 bg-[#f8f8f7] px-3 text-sm font-normal text-[#171717] dark:border-white/15 dark:bg-[#1a1a1a] dark:text-white"
                          />
                        </label>
                        <div className="col-span-2">
                          <label
                            htmlFor={`enquiry-${product.id}-quantity`}
                            className="mb-1 block text-xs font-semibold text-black/65 dark:text-white/65"
                          >
                            {text.quantityLabel}
                          </label>
                          <QuantityControl
                            id={`enquiry-${product.id}-quantity`}
                            label={formatText(text.enquiryQuantityAria, {
                              product: product.name,
                            })}
                            value={selection.quantity}
                            onChange={(quantity) =>
                              updateSelection(product.id, { quantity })
                            }
                            error={
                              selection.selected ? quantityError : undefined
                            }
                            describedBy={`${product.id}-quantity-error`}
                            text={text}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="sr-only" aria-live="polite">
                {formatText(
                  selectedCount === 1 ? text.selectedOne : text.selectedMany,
                  { count: selectedCount }
                )}
              </p>
              {errors.products && (
                <p
                  id="products-error"
                  role="alert"
                  className="mt-3 text-sm text-red-600 dark:text-red-400"
                >
                  {translateApiMessage(errors.products, text)}
                </p>
              )}
            </fieldset>

            <div className="min-w-0 px-5 py-6 sm:px-7">
              <h3 className="mb-4 text-base font-bold">{text.yourDetails}</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-black/70 dark:text-white/70">
                  {text.fullName} <span className="text-red-600">*</span>
                  <input
                    type="text"
                    autoComplete="name"
                    maxLength={100}
                    required
                    value={details.customerName}
                    onChange={(event) =>
                      updateCustomerField("customerName", event.target.value)
                    }
                    aria-invalid={Boolean(errors.customerName)}
                    aria-describedby={
                      errors.customerName ? "customerName-error" : undefined
                    }
                    className={`mt-1 h-11 w-full rounded-lg border bg-white px-3 text-sm font-normal text-[#171717] outline-none focus:ring-2 focus:ring-[#6DC0EC]/20 dark:bg-[#1a1a1a] dark:text-white ${
                      errors.customerName
                        ? "border-red-500 dark:border-red-400"
                        : "border-black/15 focus:border-[#6DC0EC] dark:border-white/15"
                    }`}
                    placeholder={text.fullNamePlaceholder}
                  />
                  {errors.customerName && (
                    <span
                      id="customerName-error"
                      className="mt-1 block text-xs text-red-600 dark:text-red-400"
                    >
                      {translateApiMessage(errors.customerName, text)}
                    </span>
                  )}
                </label>
                <label className="text-xs font-semibold text-black/70 dark:text-white/70">
                  {text.emailAddress} <span className="text-red-600">*</span>
                  <input
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    required
                    value={details.customerEmail}
                    onChange={(event) =>
                      updateCustomerField("customerEmail", event.target.value)
                    }
                    aria-invalid={Boolean(errors.customerEmail)}
                    aria-describedby={
                      errors.customerEmail ? "customerEmail-error" : undefined
                    }
                    className={`mt-1 h-11 w-full rounded-lg border bg-white px-3 text-sm font-normal text-[#171717] outline-none focus:ring-2 focus:ring-[#6DC0EC]/20 dark:bg-[#1a1a1a] dark:text-white ${
                      errors.customerEmail
                        ? "border-red-500 dark:border-red-400"
                        : "border-black/15 focus:border-[#6DC0EC] dark:border-white/15"
                    }`}
                    placeholder={text.emailPlaceholder}
                  />
                  {errors.customerEmail && (
                    <span
                      id="customerEmail-error"
                      className="mt-1 block text-xs text-red-600 dark:text-red-400"
                    >
                      {translateApiMessage(errors.customerEmail, text)}
                    </span>
                  )}
                </label>
                <label className="text-xs font-semibold text-black/70 dark:text-white/70">
                  {text.phoneNumber} <span className="text-red-600">*</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    maxLength={20}
                    required
                    value={details.customerPhone}
                    onChange={(event) =>
                      updateCustomerField("customerPhone", event.target.value)
                    }
                    aria-invalid={Boolean(errors.customerPhone)}
                    aria-describedby={
                      errors.customerPhone ? "customerPhone-error" : undefined
                    }
                    className={`mt-1 h-11 w-full rounded-lg border bg-white px-3 text-sm font-normal text-[#171717] outline-none focus:ring-2 focus:ring-[#6DC0EC]/20 dark:bg-[#1a1a1a] dark:text-white ${
                      errors.customerPhone
                        ? "border-red-500 dark:border-red-400"
                        : "border-black/15 focus:border-[#6DC0EC] dark:border-white/15"
                    }`}
                    placeholder={text.phonePlaceholder}
                  />
                  {errors.customerPhone && (
                    <span
                      id="customerPhone-error"
                      className="mt-1 block text-xs text-red-600 dark:text-red-400"
                    >
                      {translateApiMessage(errors.customerPhone, text)}
                    </span>
                  )}
                </label>
                <label className="text-xs font-semibold text-black/70 sm:col-span-2 dark:text-white/70">
                  {text.message} <span className="text-red-600">*</span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    required
                    value={details.message}
                    onChange={(event) =>
                      updateCustomerField("message", event.target.value)
                    }
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? "message-error" : undefined
                    }
                    className={`mt-1 w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm font-normal text-[#171717] outline-none focus:ring-2 focus:ring-[#6DC0EC]/20 dark:bg-[#1a1a1a] dark:text-white ${
                      errors.message
                        ? "border-red-500 dark:border-red-400"
                        : "border-black/15 focus:border-[#6DC0EC] dark:border-white/15"
                    }`}
                    placeholder={text.messagePlaceholder}
                  />
                  {errors.message && (
                    <span
                      id="message-error"
                      className="mt-1 block text-xs text-red-600 dark:text-red-400"
                    >
                      {translateApiMessage(errors.message, text)}
                    </span>
                  )}
                </label>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-4 text-sm text-red-700 dark:text-red-400"
                >
                  {translateApiMessage(submitError, text)}
                </p>
              )}
              {successMessage && (
                <p
                  role="status"
                  className="mt-4 flex items-start gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400"
                >
                  <CheckCircle2 size={18} className="mt-0.5 flex-none" />
                  {text.successMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#39b3dc] px-5 py-3 text-sm font-bold text-[#102d39] transition hover:bg-[#2299c5] focus-visible:ring-2 focus-visible:ring-[#168ac0] focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={17} />
                {isSubmitting ? text.submittingEnquiry : text.submitEnquiry}
              </button>
            </div>
          </form>
        </section>
      </div>

      {detailsProduct && (
        <ProductDetailsModal
          product={detailsProduct}
          onClose={closeDetails}
          text={text}
        />
      )}
    </div>
  )
}
