import { describe, expect, test } from "bun:test";
import { createMemoryHistory } from "@tanstack/history";
import {
  canPopTrackedDrawerEntry,
  decideProductCloseMode,
  decideProductOpenMode,
} from "../src/lib/productHistory";

describe("ProductDrawer browser history (Issue #1: system Back button)", () => {
  test("pushes history when opening a project from the list, replaces when stepping between projects", () => {
    expect(
      decideProductOpenMode({
        slug: "opencode",
        currentPathSlug: null,
        currentEffectiveSlug: null,
      }),
    ).toEqual({ kind: "query-push", slug: "opencode" });

    expect(
      decideProductOpenMode({
        slug: "darkline",
        currentPathSlug: null,
        currentEffectiveSlug: "opencode",
      }),
    ).toEqual({ kind: "query-replace", slug: "darkline" });

    expect(
      decideProductOpenMode({
        slug: "hex",
        currentPathSlug: "opencode",
        currentEffectiveSlug: "opencode",
      }),
    ).toEqual({ kind: "path-replace", slug: "hex" });
  });

  test("only allows history.back() close when still on the exact pushed drawer entry", () => {
    expect(
      canPopTrackedDrawerEntry({
        pushedFromIndex: 0,
        currentHistoryIndex: 1,
        pushedPathname: "/",
        currentPathname: "/",
      }),
    ).toBe(true);

    // Push has not committed yet (same index) -> do NOT pop out of app
    expect(
      canPopTrackedDrawerEntry({
        pushedFromIndex: 0,
        currentHistoryIndex: 0,
        pushedPathname: "/",
        currentPathname: "/",
      }),
    ).toBe(false);

    // Navigated to a different route -> do NOT pop blindly
    expect(
      canPopTrackedDrawerEntry({
        pushedFromIndex: 0,
        currentHistoryIndex: 1,
        pushedPathname: "/",
        currentPathname: "/feed",
      }),
    ).toBe(false);

    // Deep-linked directly to /?item=opencode (no tracked origin) -> replace
    expect(
      decideProductCloseMode({
        currentPathSlug: null,
        canPopDrawerHistory: false,
      }),
    ).toEqual({ kind: "query-replace" });

    // Opened from list -> pop cleanly via history.back()
    expect(
      decideProductCloseMode({
        currentPathSlug: null,
        canPopDrawerHistory: true,
      }),
    ).toEqual({ kind: "history-back" });

    // Deep-linked /p/opencode -> navigate to /
    expect(
      decideProductCloseMode({
        currentPathSlug: "opencode",
        canPopDrawerHistory: false,
      }),
    ).toEqual({ kind: "path-to-index" });
  });

  test("simulated navigation flow with TanStack MemoryHistory returns to filtered list on Back", () => {
    const history = createMemoryHistory({
      initialEntries: ["/?cat=Native+Apps"],
    });

    const getSlug = () =>
      new URL(history.location.href, "https://anomaly.minpeter.com").searchParams.get(
        "item",
      );

    let origin: { index: number; pathname: string } | null = null;

    const open = (slug: string) => {
      const mode = decideProductOpenMode({
        slug,
        currentPathSlug: null,
        currentEffectiveSlug: getSlug(),
      });
      const url = new URL(history.location.href, "https://anomaly.minpeter.com");
      url.searchParams.set("item", mode.slug);
      const nextHref = `${url.pathname}${url.search}`;

      if (mode.kind === "query-push") {
        origin = {
          index: history.location.state.__TSR_index,
          pathname: history.location.pathname,
        };
        history.push(nextHref);
      } else {
        history.replace(nextHref);
      }
    };

    const close = () => {
      const canPop = canPopTrackedDrawerEntry({
        pushedFromIndex: origin?.index ?? null,
        currentHistoryIndex: history.location.state.__TSR_index,
        pushedPathname: origin?.pathname ?? null,
        currentPathname: history.location.pathname,
      });
      const mode = decideProductCloseMode({
        currentPathSlug: null,
        canPopDrawerHistory: canPop,
      });
      origin = null;
      if (mode.kind === "history-back") {
        history.back();
      } else {
        const url = new URL(history.location.href, "https://anomaly.minpeter.com");
        url.searchParams.delete("item");
        history.replace(`${url.pathname}${url.search}`);
      }
    };

    // 1. Open Darkline from filtered list -> pushes history entry
    open("darkline");
    expect(history.location.href).toBe("/?cat=Native+Apps&item=darkline");
    expect(history.location.state.__TSR_index).toBe(1);

    // 2. Step inside drawer to Hex -> replaces so Back still returns straight to list
    open("hex");
    expect(history.location.href).toBe("/?cat=Native+Apps&item=hex");
    expect(history.location.state.__TSR_index).toBe(1);

    // 3. System Back button -> returns to filtered project list without leaving app!
    history.back();
    expect(history.location.href).toBe("/?cat=Native+Apps");
    expect(getSlug()).toBeNull();
    expect(history.location.state.__TSR_index).toBe(0);

    // 4. Open again, then close via X button -> pops cleanly back to index 0
    open("rune");
    expect(history.location.state.__TSR_index).toBe(1);
    close();
    expect(history.location.href).toBe("/?cat=Native+Apps");
    expect(history.location.state.__TSR_index).toBe(0);
  });
});
