// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { getFocusableElements, trapModalTabFocus } from "./focusTrap";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("modal focusTrap", () => {
  it("includes disclosure summaries while excluding controls in closed details and hidden sections", () => {
    const dialog = document.createElement("div");
    dialog.innerHTML = '<button>Close</button><input aria-label="Search"><details><summary>Examples</summary><button>Example</button><details><summary>Nested</summary><input></details></details><details><summary>Local file</summary><input type="file"></details><div hidden><button>Hidden</button></div>';
    document.body.appendChild(dialog);
    const close = dialog.querySelector("button")!, search = dialog.querySelector("input")!;
    const details = dialog.querySelectorAll("details"), examples = details[0].querySelector("summary")!, localFile = details[2].querySelector("summary")!;
    expect(getFocusableElements(dialog)).toEqual([close, search, examples, localFile]);
    close.focus();
    const backward = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, cancelable: true });
    trapModalTabFocus(backward, dialog);
    expect(backward.defaultPrevented).toBe(true); expect(document.activeElement).toBe(localFile);
    const forward = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
    trapModalTabFocus(forward, dialog);
    expect(forward.defaultPrevented).toBe(true); expect(document.activeElement).toBe(close);
    details[0].open = true;
    expect(getFocusableElements(dialog)).toEqual([close, search, examples, details[0].querySelector("button"), details[1].querySelector("summary"), localFile]);
  });

  it("wraps Tab from last focusable to first and Shift+Tab from first to last", () => {
    const dialog = document.createElement("div");
    dialog.tabIndex = -1;
    const btnFirst = document.createElement("button");
    btnFirst.textContent = "First";
    const inputMid = document.createElement("input");
    const btnDisabled = document.createElement("button");
    btnDisabled.disabled = true;
    const btnLast = document.createElement("button");
    btnLast.textContent = "Last";

    dialog.append(btnFirst, inputMid, btnDisabled, btnLast);
    document.body.appendChild(dialog);

    const focusables = getFocusableElements(dialog);
    expect(focusables).toEqual([btnFirst, inputMid, btnLast]);

    btnLast.focus();
    const tabForward = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
    trapModalTabFocus(tabForward, dialog);
    expect(tabForward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(btnFirst);

    const tabBackward = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      cancelable: true,
    });
    trapModalTabFocus(tabBackward, dialog);
    expect(tabBackward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(btnLast);
  });
});
