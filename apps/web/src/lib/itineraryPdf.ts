import type { ItineraryDayPlan } from "@/types/travel";

// A small, dependency-free PDF export for the itinerary text shown in the planner.
export function downloadItineraryPdf(days: ItineraryDayPlan[]): void {
  if (!days.length) return;
  const ascii = (value: string) => value.normalize("NFKD").replace(/[^\x20-\x7e]/g, "?");
  const wrap = (value: string, width = 85): string[] => {
    const words = ascii(value).split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      if ((line + " " + word).trim().length > width && line) { lines.push(line); line = ""; }
      line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
    return lines;
  };
  const lines = ["LANKA TRIP STUDIO - YOUR ITINERARY", "", ...days.flatMap((day) => [
    `DAY ${day.dayNumber} - ${day.date} - ${day.city}`,
    ...wrap(day.title), ...wrap(day.description),
    ...(day.places.length ? ["Places: " + day.places.map((place) => ascii(place.name)).join(", ")].flatMap((item) => wrap(item)) : []),
    ...(day.suggestedActivities.length ? ["Activities: " + day.suggestedActivities.map(ascii).join(", ")].flatMap((item) => wrap(item)) : []),
    "",
  ])];
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += 58) pages.push(lines.slice(i, i + 58));
  const objects: string[] = ["", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  const pageRefs: number[] = [];
  for (const pageLines of pages) {
    const content = `BT /F1 10 Tf 45 790 Td 13 TL ${pageLines.map((line, index) =>
      `${index ? "T* " : ""}(${line.replace(/([\\()])/g, "\\$1")}) Tj`).join("\n")} ET`;
    const contentId = objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const pageId = objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageRefs.push(pageId);
  }
  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageRefs.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageRefs.length} >>`;
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `Sri-Lanka-itinerary-${days[0].date}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
