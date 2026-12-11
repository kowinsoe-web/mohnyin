import { describe, expect, it } from "vitest";
import { autoMapping, parseCsv, prepareImport, type ImportKind } from "./csv-import";

function prepare(kind: ImportKind, text: string) {
  const csv = parseCsv(text);
  return prepareImport(kind, csv, autoMapping(kind, csv.headers));
}
describe("CSV bulk import", () => {
  it("parses UTF-8 BOM, quoted commas and multiline Burmese text", () => {
    expect(parseCsv('\uFEFFtitle,body\r\nမိုးညှင်း,"စာသား,တစ်\nနှစ်"').rows).toEqual([["မိုးညှင်း", "စာသား,တစ်\nနှစ်"]]);
  });
  it("maps chosen columns while excluding IDs, owners and receipt secrets", () => {
    const csv = parseCsv("old_title,old_body,id,user_id,guest_access_hash\nOld,Content,hijack,owner,secret");
    expect(prepareImport("posts", csv, { title: "old_title", body: "old_body", id: "id", user_id: "user_id", guest_access_hash: "guest_access_hash" }).rows).toEqual([{ title: "Old", body: "Content", is_visible: true }]);
  });
  it("requires the target content fields before importing", () => {
    expect(prepare("posts", "title,body\nOld,").errors[0].row).toBe(2);
  });
  it("preserves explicit visibility and original dates", () => {
    expect(prepare("posts", "title,body,is_visible,created_at\nOld,Content,false,2020-01-02").rows[0]).toEqual({ title: "Old", body: "Content", is_visible: false, created_at: "2020-01-02T00:00:00.000Z" });
  });
  it("rejects malformed flags, dates and unsafe URLs", () => {
    for (const [key, value] of [["is_visible", "maybe"], ["created_at", "yesterday"], ["image_url", "javascript:alert(1)"]]) expect(prepare("posts", `title,body,${key}\nOld,Content,${value}`).errors).toHaveLength(1);
  });
  it("defaults estates to pending and rejects negative prices or invalid status", () => {
    expect(prepare("estate_listings", "title,property_type,phone\nHome,အိမ်,0912345").rows[0].status).toBe("pending");
    expect(prepare("estate_listings", "title,property_type,phone,price,status\nHome,အိမ်,0912345,-1,private").errors).toHaveLength(1);
  });
  it("applies travel category, contact and description validation", () => {
    const base = "town,name,category,description,phone\nမိုးကောင်း,Guide,Hotel,Description,";
    expect(prepare("travel_posts", base + "091234567").errors).toEqual([]);
    expect(prepare("travel_posts", base + "abc").errors).toHaveLength(1);
  });
  it("preserves valid announcement styles and rejects oversized messages", () => {
    expect(prepare("notice_letters", "title,body,style\nNotice,Content,marquee").errors).toEqual([]);
    expect(prepare("notice_letters", `title,body\nNotice,${"a".repeat(301)}`).errors).toHaveLength(1);
  });
  it("reports exact duplicate rows rather than inserting them silently", () => {
    expect(prepare("posts", "title,body\nOld,Content\nOld,Content").errors[0].row).toBe(3);
  });
  it("rejects ambiguous headers and malformed row widths", () => {
    expect(() => parseCsv("title,title\nA,B")).toThrow();
    expect(() => parseCsv("title,body\nA,B,C")).toThrow();
  });
});