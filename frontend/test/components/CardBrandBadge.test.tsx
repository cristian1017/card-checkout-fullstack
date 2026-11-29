import { render, screen } from "@testing-library/react";
import { CardBrandBadge } from "../../src/components/CardBrandBadge";

describe("CardBrandBadge", () => {
  it("renders nothing when the brand is missing", () => {
    const { container } = render(<CardBrandBadge />);

    expect(container.firstChild).toBeNull();
  });

  it("renders the Visa badge", () => {
    render(<CardBrandBadge brand="VISA" />);

    expect(screen.getByLabelText("VISA")).toHaveTextContent("VISA");
    expect(screen.queryByLabelText("MasterCard")).toBeNull();
  });

  it("renders the MasterCard badge", () => {
    render(<CardBrandBadge brand="MASTERCARD" />);

    expect(screen.getByLabelText("MasterCard")).toHaveTextContent("MasterCard");
    expect(screen.getByText("MasterCard")).toBeVisible();
    expect(screen.queryByLabelText("VISA")).toBeNull();
  });

  it("renders nothing for a null brand", () => {
    const { container } = render(<CardBrandBadge brand={null} />);

    expect(container.firstChild).toBeNull();
  });
});
