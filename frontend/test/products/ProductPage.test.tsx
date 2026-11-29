import { fireEvent, render, screen, within } from "@testing-library/react";
import { ProductPage } from "../../src/features/products/ProductPage";
import type { ProductItem } from "../../src/interfaces/product";
import { formatCopFromCents } from "../../src/utils/formatCurrency";

const products: ProductItem[] = [
  {
    id: "zulu",
    name: "Zulu",
    description: "Producto sin inventario",
    priceInCents: 120000,
    stock: 0,
    imageUrl: "/zulu.jpg",
  },
  {
    id: "alpha",
    name: "Ábaco",
    description: "Producto con inventario",
    priceInCents: 100000,
    stock: 3,
    imageUrl: "/abaco.jpg",
  },
  {
    id: "beta",
    name: "Beta",
    description: "Última unidad",
    priceInCents: 250000,
    stock: 1,
    imageUrl: "/beta.jpg",
  },
];

const defaultProps = {
  products: [],
  quantitiesByProductId: {},
  onQuantityChange: jest.fn(),
  onPayWithCreditCard: jest.fn(),
};

describe("ProductPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders loading skeletons while products load", () => {
    const { container } = render(
      <ProductPage {...defaultProps} isLoading products={products} />,
    );

    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(2);
    expect(screen.queryByLabelText("Catálogo de productos")).toBeNull();
  });

  it("shows a loading error message instead of the catalogue", () => {
    render(
      <ProductPage {...defaultProps} errorMessage="No fue posible cargar el catálogo" />,
    );

    expect(screen.getByText("No fue posible cargar el catálogo")).toBeVisible();
    expect(screen.queryByLabelText("Catálogo de productos")).toBeNull();
  });

  it("shows the empty catalogue message", () => {
    render(<ProductPage {...defaultProps} />);

    expect(
      screen.getByText("No hay productos disponibles en este momento."),
    ).toBeVisible();
  });

  it("sorts products in Spanish without mutating the input and renders their actions", () => {
    const onQuantityChange = jest.fn();
    const onPayWithCreditCard = jest.fn();

    render(
      <ProductPage
        {...defaultProps}
        products={products}
        quantitiesByProductId={{ alpha: 99 }}
        onQuantityChange={onQuantityChange}
        onPayWithCreditCard={onPayWithCreditCard}
      />,
    );

    const catalog = screen.getByRole("region", {
      name: "Catálogo de productos",
    });
    const headings = within(catalog)
      .getAllByRole("heading", { level: 1 })
      .map((heading) => heading.textContent);

    expect(headings).toEqual(["Ábaco", "Beta", "Zulu"]);
    expect(products.map((product) => product.name)).toEqual([
      "Zulu",
      "Ábaco",
      "Beta",
    ]);

    const images = within(catalog).getAllByRole("img");
    expect(images[0]).toHaveAttribute("loading", "eager");
    expect(images[1]).toHaveAttribute("loading", "lazy");

    const abacoCard = within(catalog).getByRole("heading", { name: "Ábaco" })
      .closest("article");
    expect(abacoCard).not.toBeNull();
    const formattedPrice = formatCopFromCents(products[1].priceInCents);
    expect(
      within(abacoCard as HTMLElement).getByText(
        (_, element) =>
          element?.tagName === "SPAN" &&
          element.textContent === formattedPrice,
      ),
    ).toBeVisible();
    const quantitySelect = within(abacoCard as HTMLElement).getByRole("combobox");
    expect(quantitySelect).toHaveValue("3");
    expect(within(quantitySelect).getAllByRole("option")).toHaveLength(3);

    fireEvent.change(quantitySelect, { target: { value: "2" } });
    expect(onQuantityChange).toHaveBeenCalledWith("alpha", 2);

    const buyButtons = within(catalog).getAllByRole("button", {
      name: "Pay with credit card",
    });
    fireEvent.click(buyButtons[0]);
    expect(onPayWithCreditCard).toHaveBeenCalledWith(products[1]);

    expect(
      within(catalog).getByText("3 disponibles"),
    ).toBeVisible();
    expect(
      within(catalog).getByText("1 disponibles"),
    ).toBeVisible();
    expect(within(catalog).getByText("Agotado")).toBeVisible();

    const singleStockCard = within(catalog).getByRole("heading", { name: "Beta" })
      .closest("article");
    expect(within(singleStockCard as HTMLElement).queryByRole("combobox"))
      .toBeNull();

    const outOfStockButton = within(catalog).getByRole("button", {
      name: "Sin stock disponible",
    });
    expect(outOfStockButton).toBeDisabled();
    expect(onPayWithCreditCard).not.toHaveBeenCalledWith(products[0]);
  });
});
