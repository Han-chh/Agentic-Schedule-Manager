import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Button, EmptyState, Input, ToastProvider, useToast } from "../../apps/web/src/components/ui";

function ToastHarness() {
  const { showToast } = useToast();
  return (
    <Button onClick={() => showToast({ type: "success", title: "Saved" })}>Show toast</Button>
  );
}

describe("design system components", () => {
  it("renders button and input primitives", () => {
    render(
      <>
        <Button>Save</Button>
        <Input label="Title" placeholder="Focus block" />
      </>
    );

    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
  });

  it("renders empty states with accessible copy", () => {
    render(<EmptyState title="No events" description="Create the first event later." />);

    expect(screen.getByText("No events")).toBeInTheDocument();
    expect(screen.getByText("Create the first event later.")).toBeInTheDocument();
  });

  it("shows toast messages from the provider", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    await user.click(screen.getByRole("button", { name: "Show toast" }));

    expect(screen.getByText("Saved")).toBeInTheDocument();
  });
});
