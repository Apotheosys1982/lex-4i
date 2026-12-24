import React, { useEffect, useState } from "react";
import * as pdf from "pdfjs-dist/legacy/build/pdf.mjs";
import { compose } from "./evidence";
export default function Proof({ title, draft }) {
  const [page, select] = useState(1),
    [count, total] = useState(0),
    [image, show] = useState(""),
    [err, tell] = useState("");
  useEffect(() => {
    let live = true,
      task;
    (async () => {
      const bytes = await compose(title, draft);
      if (!live) return;
      task = pdf.getDocument({
        data: bytes,
        isEvalSupported: false,
        useWasm: false,
        useSystemFonts: true,
      });
      const doc = await task.promise;
      if (!live) return;
      total(doc.numPages);
      const p = await doc.getPage(page),
        canvas = document.createElement("canvas");
      const viewport = p.getViewport({ scale: 1.4 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await p.render({
        canvas,
        canvasContext: canvas.getContext("2d"),
        viewport,
      }).promise;
      if (live) show(canvas.toDataURL());
    })().catch(() => {
      if (live)
        tell(
          "Cannot render this draft. Check long words or characters outside the standard Latin fonts.",
        );
    });
    return () => {
      live = false;
      task?.destroy();
    };
  }, [draft, title, page]);
  return (
    <section>
      {err || (
        <>
          <button disabled={page === 1} onClick={() => select(page - 1)}>
            Previous
          </button>{" "}
          Page {page} of {count || "…"}{" "}
          <button disabled={page >= count} onClick={() => select(page + 1)}>
            Next
          </button>
          {image && (
            <img
              style={{ width: "100%" }}
              src={image}
              alt={"Draft PDF page " + page}
            />
          )}
        </>
      )}
    </section>
  );
}
