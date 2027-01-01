// When a dead live video and a new one of the same channel are clearly the same camera.
import { expect, it } from "vitest";
import { findNewVideo } from "../tools/youtube-state.js";

const film = { name: "Wellington", spot: "The harbor, New Zealand" };
const title = "LIVE | Wellington Waterfront | Harbour & City Views - 12/03/2026";
const make = (id, words) => ({ id, snippet: { title: words } });
const SAME = make("new", "Wellington Waterfront | Harbour & City Views (24/7 LIVE) 2027");

it("finds the same title with another date", () => {
  expect(findNewVideo({ film, title }, [make("news", "News of the day"), SAME])).toBe("new");
});

it("does not guess", () => {
  expect(findNewVideo({ film, title }, [])).toBeNull();
  expect(findNewVideo({ film, title }, [make("a", "Wellington Airport")])).toBeNull();
  // Two streams with one title.
  expect(findNewVideo({ film, title }, [SAME, { ...SAME, id: "two" }])).toBeNull();
  // The title does not say our place.
  expect(findNewVideo({ film: { name: "Napier", spot: "The beach" }, title }, [SAME])).toBeNull();
  // Nothing but signs: every title of the channel would fit.
  expect(findNewVideo({ film, title: "LIVE 24/7" }, [make("a", "Live cam")])).toBeNull();
});
