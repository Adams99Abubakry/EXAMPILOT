const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
module.exports = async function roster(centre, students) {
  const doc = await PDFDocument.create(),
    font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold),
    title = await doc.embedFont(StandardFonts.TimesRomanBold);
  const green = rgb(0.04, 0.24, 0.19),
    cream = rgb(0.94, 0.97, 0.95),
    gold = rgb(0.92, 0.78, 0.49),
    white = rgb(1, 1, 1);
  const pages = Math.max(1, Math.ceil(students.length / 12));
  const stamp = new Date().toLocaleDateString("en-GB", {
    timeZone: "Africa/Lagos",
  });
  for (let n = 0; n < pages; n++) {
    const page = doc.addPage([842, 595]);
    const box = (y, height, color) =>
      page.drawRectangle({ x: 26, y, width: 790, height, color });
    const line = (value, x, y, width, size = 10, f = font, color = green) => {
      const text = String(value || "")
        .normalize("NFKD")
        .replace(/\p{Mark}/gu, "")
        .replace(/[^ -~]/g, "?");
      page.drawText(text, {
        x,
        y,
        font: f,
        color,
        size: Math.min(
          size,
          (width * size) / (f.widthOfTextAtSize(text, size) || 1),
        ),
      });
    };
    box(488, 82, green);
    line("EXAM PILOT    /    CBT CENTRE", 40, 546, 300, 10, bold, gold);
    line("Registered students", 40, 509, 360, 26, title, white);
    line(centre.name, 420, 536, 375, 15, bold, white);
    line(
      students.length + " registered   |   " + stamp,
      420,
      510,
      350,
      11,
      font,
      white,
    );
    [
      "NO.",
      "STUDENT / JAMB REG.",
      "EMAIL / PHONE",
      "GENDER / GROUP",
      "REGISTERED SUBJECTS",
    ].forEach((v, i) => line(v, [40, 78, 259, 465, 569][i], 465, 98, 9, bold));
    students.slice(n * 12, n * 12 + 12).forEach((s, i) => {
      const y = 441 - i * 34;
      if (i % 2 === 0) box(y - 17, 34, cream);
      line(String(n * 12 + i + 1), 40, y, 34);
      [
        [s.name, s.login],
        [s.email, s.phone],
        [s.gender, s.batch],
        [s.subjects.slice(0, 2).join(" / "), s.subjects.slice(2).join(" / ")],
      ].forEach(([a, b], j) => {
        let x = [78, 259, 465, 569][j],
          w = [172, 198, 96, 235][j];
        line(a, x, y, w, 10, j === 0 ? bold : font);
        line(b, x, y - 12, w, 9);
      });
    });
    box(40, 1, gold);
    line("Confidential student record   /   Centre use only", 40, 23, 400, 9);
    line(n + 1 + " / " + pages, 750, 23, 60, 9, bold);
  }
  return Buffer.from(await doc.save());
};
