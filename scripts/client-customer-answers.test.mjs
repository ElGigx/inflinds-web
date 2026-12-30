import assert from "node:assert/strict";
import { test } from "node:test";
import { customerAnswers } from "../src/lib/client/work-parts.ts";

test("capture fields come labelled and in order, without tracking keys", () => {
  const rows = customerAnswers({ form_data: { channel: "web", channel_detail: "form", service_slug: "one", utm_source: "x", attachments_count: 2, message: "Texto", measurements: "Ancho 2,00 m", place: "Centro", service: "Trabajo de prueba" } });
  assert.deepEqual(rows, [
    ["Tipo de trabajo", "Trabajo de prueba"],
    ["Barrio o municipio", "Centro"],
    ["Medidas", "Ancho 2,00 m"],
    ["Descripción", "Texto"],
    ["Archivos adjuntos", "2"],
  ]);
});

test("unknown fields come from the data itself", () => {
  const rows = customerAnswers({ form_data: null, custom_fields: { invented_field: "Uno", several_values: ["A", "B"], empty_value: "", nested: { a: 1 } } });
  assert.deepEqual(rows, [["Invented field", "Uno"], ["Several values", "A, B"]]);
});
