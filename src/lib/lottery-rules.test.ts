import { describe, expect, it } from "vitest";
import { checkTicket, parseLottery, validateLotteryText } from "./lottery-rules";

const ADMIN_TEXT = `သိန်း၅၀၀
န၁၂၃၄၅၆
သိန်း၁၀၀
က ၆၅၄၃၂၁
ခ-၁၁၁၂၂၂`;

describe("lottery checker", () => {
  const index = parseLottery(ADMIN_TEXT);

  it("န၁၂၃၄၅၆ wins သိန်း၅၀၀", () => {
    expect(checkTicket(index, "န၁၂၃၄၅၆")).toEqual({ status: "win", ticket: "န123456", prizes: ["သိန်း၅၀၀"] });
  });

  it("numbers under the next prize line get that prize", () => {
    expect(checkTicket(index, "ခ၁၁၁၂၂၂")).toMatchObject({ status: "win", prizes: ["သိန်း၁၀၀"] });
  });

  it("accepts spaces and English digits in the search", () => {
    expect(checkTicket(index, " က 654321 ")).toMatchObject({ status: "win", prizes: ["သိန်း၁၀၀"] });
  });

  it("a different number does not win", () => {
    expect(checkTicket(index, "န၁၂၃၄၅၇").status).toBe("lose");
  });

  it("a different letter does not win", () => {
    expect(checkTicket(index, "က၁၂၃၄၅၆").status).toBe("lose");
  });

  it("digits without the letter do not win", () => {
    expect(checkTicket(index, "၁၂၃၄၅၆")).toEqual({ status: "lose", ticket: "123456", missingLetter: true });
  });

  it("an incomplete number asks to type again", () => {
    expect(checkTicket(index, "န၁၂၃").status).toBe("invalid");
  });

  it("counts prizes and numbers for Admin", () => {
    expect(index.prizeCount).toBe(2);
    expect(index.ticketCount).toBe(3);
  });

  it("Admin text may be up to 20000 characters", () => {
    expect(validateLotteryText("က".repeat(20000)).length).toBe(20000);
    expect(() => validateLotteryText("က".repeat(20001))).toThrow();
  });
});
