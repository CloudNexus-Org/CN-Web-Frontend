import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import apiClient from "@/lib/api/axios"
import { LanguageSwitcher } from "@/components/navbar/language-switcher"
import { I18nProvider } from "@/lib/i18n/context"
import MerchandisePage from "../merchandise-page"

jest.mock("@/lib/api/axios", () => ({
  __esModule: true,
  default: { post: jest.fn() },
}))

const postEnquiry = jest.mocked(apiClient.post)

function renderMerchandisePage(withLanguageSwitcher = false) {
  return render(
    <I18nProvider>
      {withLanguageSwitcher && <LanguageSwitcher />}
      <MerchandisePage />
    </I18nProvider>
  )
}

function fillCustomerDetails() {
  fireEvent.change(screen.getByLabelText(/Full Name/), {
    target: { value: "Rahul Sharma" },
  })
  fireEvent.change(screen.getByLabelText(/Email Address/), {
    target: { value: "rahul@example.com" },
  })
  fireEvent.change(screen.getByLabelText(/Phone Number/), {
    target: { value: "+91 98765 43210" },
  })
  fireEvent.change(screen.getByLabelText(/Message/), {
    target: { value: "I would like to enquire about the merchandise." },
  })
}

describe("MerchandisePage", () => {
  beforeEach(() => {
    postEnquiry.mockReset()
    localStorage.clear()
  })

  it("renders both products and switches the hoodie gallery image", async () => {
    const user = userEvent.setup()
    renderMerchandisePage()

    expect(
      screen.getByRole("heading", { name: "Cloud Nexus Hoodie" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Cloud Nexus T-Shirt" })
    ).toBeInTheDocument()
    expect(screen.getByTestId("gallery-main-hoodie")).toHaveAttribute(
      "alt",
      "Navy Cloud Nexus hoodie, front view"
    )

    await user.click(
      screen.getByRole("button", {
        name: "Show Cloud Nexus Hoodie image 2",
      })
    )

    expect(screen.getByTestId("gallery-main-hoodie")).toHaveAttribute(
      "alt",
      "Navy Cloud Nexus hoodie, back view with personalized name"
    )
    expect(screen.getByLabelText("Cloud Nexus Hoodie color")).toHaveValue(
      "Navy Blue"
    )
    expect(screen.getByLabelText("Cloud Nexus T-Shirt color")).toHaveValue(
      "Navy Blue"
    )
    await user.click(
      screen.getByRole("button", {
        name: "Show Cloud Nexus T-Shirt image 3",
      })
    )
    expect(screen.getByTestId("gallery-main-t-shirt")).toHaveAttribute(
      "alt",
      "Cloud Nexus T-shirt front, back, and logo detail"
    )
    expect(
      screen.getByRole("button", {
        name: "Show Cloud Nexus T-Shirt image 3",
      })
    ).toHaveAttribute("aria-pressed", "true")
  })

  it("submits both independently configured products with the backend DTO", async () => {
    const user = userEvent.setup()
    postEnquiry.mockResolvedValue({
      data: { success: true, message: "Product enquiry sent successfully" },
    } as never)
    renderMerchandisePage()

    fillCustomerDetails()
    await user.selectOptions(
      screen.getByLabelText("Cloud Nexus Hoodie size"),
      "XL"
    )
    await user.selectOptions(
      screen.getByLabelText("Cloud Nexus T-Shirt size"),
      "S"
    )
    fireEvent.change(
      screen.getByLabelText("Cloud Nexus Hoodie enquiry quantity"),
      { target: { value: "2" } }
    )
    fireEvent.change(
      screen.getByLabelText("Cloud Nexus T-Shirt enquiry quantity"),
      { target: { value: "3" } }
    )
    await user.click(screen.getByRole("button", { name: "Submit Enquiry" }))

    await screen.findByRole("status")
    expect(postEnquiry).toHaveBeenCalledWith("/api/product-enquiry", {
      customerName: "Rahul Sharma",
      customerEmail: "rahul@example.com",
      customerPhone: "+91 98765 43210",
      message: "I would like to enquire about the merchandise.",
      products: [
        {
          productId: "hoodie",
          size: "XL",
          color: "Navy Blue",
          quantity: 2,
        },
        {
          productId: "t-shirt",
          size: "S",
          color: "Navy Blue",
          quantity: 3,
        },
      ],
    })
    expect(
      screen.getByText(
        "Your enquiry has been submitted successfully. Our team will contact you shortly."
      )
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("")
    expect(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus Hoodie in enquiry",
      })
    ).not.toBeChecked()
  })

  it("adds a card selection to the enquiry without duplicating products", async () => {
    const user = userEvent.setup()
    renderMerchandisePage()
    await user.click(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus Hoodie in enquiry",
      })
    )
    await user.click(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus T-Shirt in enquiry",
      })
    )
    await user.selectOptions(
      screen.getByLabelText("Cloud Nexus T-Shirt card size"),
      "XL"
    )
    fireEvent.change(
      screen.getByLabelText("Cloud Nexus T-Shirt card quantity"),
      { target: { value: "4" } }
    )

    await user.click(
      screen.getAllByRole("button", { name: "Add to Enquiry" })[1]
    )

    expect(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus T-Shirt in enquiry",
      })
    ).toBeChecked()
    expect(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus Hoodie in enquiry",
      })
    ).not.toBeChecked()
    expect(screen.getByLabelText("Cloud Nexus T-Shirt size")).toHaveValue("XL")
    expect(
      screen.getByLabelText("Cloud Nexus T-Shirt enquiry quantity")
    ).toHaveValue(4)
  })

  it("submits only the product that remains selected", async () => {
    const user = userEvent.setup()
    postEnquiry.mockResolvedValue({
      data: { success: true },
    } as never)
    renderMerchandisePage()
    fillCustomerDetails()
    await user.click(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus T-Shirt in enquiry",
      })
    )
    await user.click(screen.getByRole("button", { name: "Submit Enquiry" }))

    await screen.findByRole("status")
    const payload = postEnquiry.mock.calls[0][1] as {
      products: { productId: string; color: string }[]
    }
    expect(payload.products).toEqual([
      { productId: "hoodie", size: "M", color: "Navy Blue", quantity: 1 },
    ])
  })

  it("validates required details and product selection before calling the API", async () => {
    const user = userEvent.setup()
    renderMerchandisePage()

    await user.click(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus Hoodie in enquiry",
      })
    )
    await user.click(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus T-Shirt in enquiry",
      })
    )
    await user.click(screen.getByRole("button", { name: "Submit Enquiry" }))

    expect(
      screen.getByText("Enter your name (2–100 characters).")
    ).toBeInTheDocument()
    expect(screen.getByText("Select at least one product.")).toBeInTheDocument()
    expect(postEnquiry).not.toHaveBeenCalled()
  })

  it("shows all customer and quantity validation errors before submit", async () => {
    const user = userEvent.setup()
    renderMerchandisePage()
    fillCustomerDetails()
    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "A" },
    })
    fireEvent.change(screen.getByLabelText(/Email Address/), {
      target: { value: "invalid" },
    })
    fireEvent.change(screen.getByLabelText(/Phone Number/), {
      target: { value: "1234567890" },
    })
    fireEvent.change(screen.getByLabelText(/Message/), {
      target: { value: "Short" },
    })
    fireEvent.change(
      screen.getByLabelText("Cloud Nexus Hoodie enquiry quantity"),
      { target: { value: "101" } }
    )
    await user.click(screen.getByRole("button", { name: "Submit Enquiry" }))

    expect(
      screen.getByText("Enter your name (2–100 characters).")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Enter a valid email address (maximum 254 characters).")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Enter a valid Indian mobile number.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Message must be between 10 and 1,000 characters.")
    ).toBeInTheDocument()
    expect(
      screen.getAllByText("Quantity must be between 1 and 100.")
    ).toHaveLength(2)
    expect(postEnquiry).not.toHaveBeenCalled()
  })

  it("keeps entered details and shows backend validation errors", async () => {
    postEnquiry.mockRejectedValue({
      isAxiosError: true,
      response: {
        data: {
          message: "Please correct the invalid enquiry fields.",
          errors: {
            customerName: "Name must be between 2 and 100 characters.",
          },
        },
      },
    })
    renderMerchandisePage()
    fillCustomerDetails()
    await userEvent.click(
      screen.getByRole("button", { name: "Submit Enquiry" })
    )

    await waitFor(() => {
      expect(
        screen.getByText("Please correct the invalid enquiry fields.")
      ).toBeInTheDocument()
    })
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Rahul Sharma")
    expect(
      screen.getByText("Name must be between 2 and 100 characters.")
    ).toBeInTheDocument()
  })

  it("translates backend errors and updates them when the language changes", async () => {
    const user = userEvent.setup()
    postEnquiry.mockRejectedValue({
      isAxiosError: true,
      response: {
        data: {
          message: "Please correct the invalid enquiry fields.",
          errors: {
            customerName: "Name must be between 2 and 100 characters.",
            products: "Product quantities must be whole numbers from 1 to 100.",
          },
        },
      },
    })
    renderMerchandisePage(true)
    fillCustomerDetails()
    await user.click(
      screen.getByRole("checkbox", {
        name: "Include Cloud Nexus Hoodie in enquiry",
      })
    )
    await user.click(screen.getByRole("button", { name: "Select language" }))
    await user.click(await screen.findByText("Español"))
    await user.click(screen.getByRole("button", { name: "Enviar consulta" }))

    expect(
      await screen.findByText("Corrige los campos no válidos de la consulta.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("El nombre debe tener entre 2 y 100 caracteres.")
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "Las cantidades de los productos deben ser números enteros del 1 al 100."
      )
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Select language" }))
    await user.click(await screen.findByText("Français"))
    expect(
      await screen.findByText(
        "Les quantités doivent être des nombres entiers compris entre 1 et 100."
      )
    ).toBeInTheDocument()
  })

  it("preserves customer data when the request cannot be confirmed", async () => {
    postEnquiry.mockRejectedValue(new Error("Network timeout"))
    renderMerchandisePage()
    fillCustomerDetails()
    await userEvent.click(
      screen.getByRole("button", { name: "Submit Enquiry" })
    )

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't confirm your enquiry because of a connection problem."
    )
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Rahul Sharma")
  })

  it("prevents duplicate submissions while the request is pending", async () => {
    let resolveRequest:
      | ((response: { data: { success: boolean } }) => void)
      | undefined
    postEnquiry.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve
        }) as never
    )
    renderMerchandisePage()
    fillCustomerDetails()
    const submitButton = screen.getByRole("button", {
      name: "Submit Enquiry",
    })
    const form = submitButton.closest("form")
    if (!form) throw new Error("Submit button must be inside the enquiry form")

    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(postEnquiry).toHaveBeenCalledTimes(1)
    expect(submitButton).toBeDisabled()

    resolveRequest?.({ data: { success: true } })
    await screen.findByRole("status")
  })

  it("opens product details and closes the accessible dialog with Escape", async () => {
    const user = userEvent.setup()
    renderMerchandisePage()
    await user.click(screen.getAllByRole("button", { name: "View Details" })[0])

    expect(
      screen.getByRole("dialog", { name: "Cloud Nexus Hoodie" })
    ).toBeInTheDocument()
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it.each([
    [
      "हिन्दी",
      "हमारे मर्चेंडाइज़",
      "पूछताछ भेजें",
      "Cloud Nexus हुडी",
      "अपना नाम दर्ज करें (2–100 अक्षर)।",
    ],
    [
      "Français",
      "Nos produits dérivés",
      "Envoyer la demande",
      "Sweat à capuche Cloud Nexus",
      "Saisissez un nom de 2 à 100 caractères.",
    ],
    [
      "Español",
      "Nuestros productos",
      "Enviar consulta",
      "Sudadera con capucha Cloud Nexus",
      "Introduce un nombre de entre 2 y 100 caracteres.",
    ],
    [
      "中文",
      "周边商品",
      "提交咨询",
      "Cloud Nexus 连帽衫",
      "请输入姓名（2–100 个字符）。",
    ],
  ])(
    "translates merchandise content to %s",
    async (
      language: string,
      heading: string,
      submitLabel: string,
      productName: string,
      validationMessage: string
    ) => {
      const user = userEvent.setup()
      renderMerchandisePage(true)

      await screen.findByRole("heading", { name: "Our Merchandise" })
      await user.click(screen.getByRole("button", { name: "Select language" }))
      await user.click(await screen.findByText(language))

      expect(
        await screen.findByRole("heading", { name: heading })
      ).toBeInTheDocument()
      expect(
        screen.getByRole("button", { name: submitLabel })
      ).toBeInTheDocument()
      expect(
        screen.getByRole("heading", { name: productName })
      ).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: submitLabel }))
      expect(screen.getByText(validationMessage)).toBeInTheDocument()

      await user.click(screen.getByRole("button", { name: "Select language" }))
      await user.click(await screen.findByRole("menuitem", { name: /English/ }))
      expect(
        await screen.findByText("Enter your name (2–100 characters).")
      ).toBeInTheDocument()
    }
  )
})
