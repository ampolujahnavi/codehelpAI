import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import App from "../App";

vi.mock("../services/api", async () => {
  const actual = await vi.importActual("../services/api");
  return {
    ...actual,
    authApi: {
      ...actual.authApi,
      getProfile: vi.fn().mockRejectedValue(new Error("unauthenticated")),
    },
    analysisApi: {
      ...actual.analysisApi,
      getLanguages: vi.fn().mockResolvedValue({
        data: { languages: [], max_upload_size_bytes: 524288, ai_explanation_available: false },
      }),
    },
  };
});

describe("CodeGuard AI Frontend", () => {
  it("renders landing page hero and navigation", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText(/Analyze Code\. Detect Issues\. Understand Risks\./i)).toBeInTheDocument();
    expect(screen.getByText(/Supported Languages & Analyzers/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Login$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Register$/i })).toBeInTheDocument();
  });

  it("renders registration page form fields", () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Username/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Create Account/i })).toBeInTheDocument();
  });

  it("renders login page form fields", () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/Email or Username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign In/i })).toBeInTheDocument();
  });
});
