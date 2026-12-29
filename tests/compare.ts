import { reader, contactScore } from "@taaruf/ocr";
import { paddle } from "@taaruf/ocr/paddle";
import { numberInfo } from "@taaruf/shared/domain";

function input(crop: Blob) {
  return { photo: crop, crop, turn: 0, box: { x: 0, y: 0, w: 1, h: 1 } };
}
Object.assign(window, {
  async compare(model: string, files: string[]) {
    const start = performance.now();
    const engine =
      model === "Tesseract"
        ? await reader(() => {}).then((r) => ({
            close: r.close,
            read: async (blob: Blob, badge: boolean) => {
              const src = input(blob);
              let first = await r.read(src, undefined, badge, badge);
              if (
                !contactScore(first) ||
                (first.confidence ?? 0) < 55 ||
                (badge && contactScore(first) < 5)
              ) {
                const next = await r.read(src, undefined, !badge, badge);
                if (
                  contactScore(next) > contactScore(first) ||
                  (contactScore(next) === contactScore(first) &&
                    (next.confidence ?? 0) > (first.confidence ?? 0))
                )
                  first = next;
              }
              return first;
            },
          }))
        : await paddle(model).then((r) => ({
            close: r.close,
            read: (blob: Blob, badge: boolean) => r.read(input(blob), badge),
          }));
    const ready = performance.now();
    const results = [];
    try {
      for (const file of files) {
        const blob = await (await fetch(file)).blob();
        const t = performance.now();
        const c = await engine.read(blob, file.includes("badge"));
        results.push({
          name: c.fields.name,
          title: c.fields.title,
          employeeNumber: c.employeeNumber,
          email: c.fields.email,
          phones: c.fields.phones.map(
            (p) => numberInfo(p.value, "PK")?.number ?? p.value,
          ),
          ms: Math.round(performance.now() - t),
        });
      }
      return { model, load: Math.round(ready - start), results };
    } finally {
      await engine.close();
    }
  },
});
