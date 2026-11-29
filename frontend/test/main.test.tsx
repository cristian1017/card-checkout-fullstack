import { StrictMode, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "../src/App";
import { store } from "../src/app/store";

jest.mock("react-dom/client", () => ({
  createRoot: jest.fn(() => ({ render: jest.fn() })),
}));

jest.mock("../src/App", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("../src/app/store", () => ({
  store: { dispatch: jest.fn(), getState: jest.fn() },
}));

describe("main entry point", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    document.body.innerHTML = '<div id="root"></div>';
  });

  it("creates the root and renders App inside Redux Provider and StrictMode", async () => {
    await import("../src/main");

    const rootElement = document.getElementById("root");
    expect(createRoot).toHaveBeenCalledWith(rootElement);

    const render = jest.mocked(createRoot).mock.results[0].value
      .render as jest.Mock;
    expect(render).toHaveBeenCalledTimes(1);

    const strictMode = render.mock.calls[0][0] as ReactElement<{
      children: ReactElement;
    }>;
    expect(strictMode.type).toBe(StrictMode);

    const provider = strictMode.props.children as ReactElement<{
      store: typeof store;
      children: ReactElement;
    }>;
    expect(provider.type).toBe(Provider);
    expect(provider.props.store).toBe(store);

    const app = provider.props.children as ReactElement;
    expect(app.type).toBe(App);
  });
});
