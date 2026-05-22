import { describe, expect, it } from "vitest";
import {
  calculateAdherenceStreak,
  DOSE_GRACE_MINUTES,
  isOverdueDose,
} from "@/lib/services/medication";

describe("calculateAdherenceStreak", () => {
  it("counts consecutive perfect adherence days ending today", () => {
    expect(
      calculateAdherenceStreak(
        [
          { date: "2026-05-18", total: 2, taken: 2 },
          { date: "2026-05-19", total: 1, taken: 1 },
          { date: "2026-05-20", total: 3, taken: 3 },
          { date: "2026-05-21", total: 2, taken: 2 },
        ],
        new Date("2026-05-21T12:00:00"),
      ),
    ).toMatchObject({
      currentStreak: 4,
      longestStreak: 4,
    });
  });

  it("resets current streak when a dose was missed today", () => {
    expect(
      calculateAdherenceStreak(
        [
          { date: "2026-05-19", total: 1, taken: 1 },
          { date: "2026-05-20", total: 2, taken: 2 },
          { date: "2026-05-21", total: 2, taken: 1 },
        ],
        new Date("2026-05-21T12:00:00"),
      ),
    ).toMatchObject({
      currentStreak: 0,
      longestStreak: 2,
    });
  });

  it("marks pending doses as overdue only after scheduled time", () => {
    const now = new Date("2026-05-21T09:00:00");
    expect(
      isOverdueDose(
        { status: "PENDING", scheduledFor: new Date("2026-05-21T08:30:00") },
        now,
      ),
    ).toBe(true);
    expect(
      isOverdueDose(
        { status: "PENDING", scheduledFor: new Date("2026-05-21T10:00:00") },
        now,
      ),
    ).toBe(false);
    expect(DOSE_GRACE_MINUTES).toBeGreaterThan(0);
  });

  it("ignores days without scheduled medicines", () => {
    expect(
      calculateAdherenceStreak(
        [
          { date: "2026-05-19", total: 0, taken: 0 },
          { date: "2026-05-20", total: 2, taken: 2 },
          { date: "2026-05-21", total: 0, taken: 0 },
        ],
        new Date("2026-05-21T12:00:00"),
      ),
    ).toMatchObject({
      currentStreak: 0,
      longestStreak: 1,
    });
  });
});
