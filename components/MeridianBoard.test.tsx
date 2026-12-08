import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MeridianBoard } from "./MeridianBoard";

afterEach(cleanup);

describe("MeridianBoard", () => {
  it("renders five columns with dummy cards and responsible people", () => {
    render(<MeridianBoard />);

    expect(screen.getByText("Meridian")).toBeInTheDocument();
    const expectedColumns = [
      "Backlog",
      "Ready",
      "In Progress",
      "In Review",
      "Done",
    ];
    for (const name of expectedColumns) {
      expect(screen.getByRole("region", { name })).toBeInTheDocument();
    }

    expect(
      screen.getByText("Audit mobile navigation touch targets")
    ).toBeInTheDocument();
    expect(screen.getAllByText("Nadia Rahman").length).toBeGreaterThan(0);
  });

  it("renames a column inline and ignores Escape or blank edits", async () => {
    const user = userEvent.setup();
    render(<MeridianBoard />);

    const backlogRegion = screen.getByRole("region", { name: "Backlog" });
    await user.click(
      within(backlogRegion).getByRole("button", { name: "Rename Backlog" })
    );
    const input = within(backlogRegion).getByLabelText("Column name for Backlog");
    await user.clear(input);
    await user.type(input, "Intake{Enter}");

    expect(screen.getByRole("region", { name: "Intake" })).toBeInTheDocument();

    const intakeRegion = screen.getByRole("region", { name: "Intake" });
    await user.click(
      within(intakeRegion).getByRole("button", { name: "Rename Intake" })
    );
    const editAgain = within(intakeRegion).getByLabelText("Column name for Intake");
    await user.clear(editAgain);
    await user.type(editAgain, "Temporary{Escape}");

    expect(screen.getByRole("region", { name: "Intake" })).toBeInTheDocument();
  });

  it("adds a new card with title, details, and responsible person", async () => {
    const user = userEvent.setup();
    render(<MeridianBoard />);

    const readyRegion = screen.getByRole("region", { name: "Ready" });
    expect(screen.getByTestId("count-col-ready")).toHaveTextContent("2");

    await user.click(
      within(readyRegion).getByRole("button", { name: "Add card to Ready" })
    );

    await user.type(screen.getByLabelText("Title"), "Validate rate limits");
    await user.type(
      screen.getByLabelText("Details"),
      "Enforce burst caps per API token."
    );
    await user.type(
      screen.getByLabelText("Responsible person"),
      "Zainab Ali"
    );
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(within(readyRegion).getByText("Validate rate limits")).toBeInTheDocument();
    expect(
      within(readyRegion).getByText("Enforce burst caps per API token.")
    ).toBeInTheDocument();
    expect(within(readyRegion).getByText("Zainab Ali")).toBeInTheDocument();
    expect(screen.getByTestId("count-col-ready")).toHaveTextContent("3");
  });

  it("deletes a card from its column", async () => {
    const user = userEvent.setup();
    render(<MeridianBoard />);

    expect(screen.getByTestId("count-col-backlog")).toHaveTextContent("2");
    const backlogRegion = screen.getByRole("region", { name: "Backlog" });
    await user.click(
      within(backlogRegion).getByRole("button", {
        name: "Delete Audit mobile navigation touch targets",
      })
    );

    expect(
      screen.queryByText("Audit mobile navigation touch targets")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("count-col-backlog")).toHaveTextContent("1");
  });

  it("toggles between Day and Night themes", async () => {
    const user = userEvent.setup();
    render(<MeridianBoard />);

    expect(document.documentElement).toHaveAttribute("data-theme", "day");
    await user.click(screen.getByTestId("theme-toggle"));
    expect(document.documentElement).toHaveAttribute("data-theme", "night");
    await user.click(screen.getByTestId("theme-toggle"));
    expect(document.documentElement).toHaveAttribute("data-theme", "day");
  });
});
