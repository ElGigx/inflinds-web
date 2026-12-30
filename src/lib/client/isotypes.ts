export const ISOTYPES = {
  "leads": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M120 136H392L296 264V376L216 336V264Z\"/></g>",
  "app-customers": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"212\" cy=\"196\" r=\"56\"/><path d=\"M112 384C112 316 156 288 212 288S312 316 312 384M308 144a54 54 0 0 1 0 104M344 296C384 308 404 340 404 384\"/></g>",
  "quotes": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M168 112H296L360 176V400H168Z\"/><path d=\"M296 112V176H360M216 264H312\"/></g><circle cx=\"232\" cy=\"332\" r=\"26\" style=\"fill:var(--isotype-dot,hsl(var(--human)));stroke:var(--isotype-dot,hsl(var(--human-line)));stroke-width:4\"/>",
  "certificates": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"256\" cy=\"196\" r=\"104\"/><path d=\"M196 282L172 412L256 372L340 412L316 282M216 196L244 224L300 168\"/></g>",
  "issuers": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M120 404V108H304V404M304 220H392V404M88 404H424M176 184h72M176 264h72M176 340h72\"/></g>",
  "projects": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M108 404H404M156 404V112H396M156 188L240 112M340 112V232M308 232H372V292H308Z\"/></g>",
  "receipts": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M140 100H372V412L314 376L256 412L198 376L140 412ZM196 188H316M196 260H316\"/></g>",
  "inbox": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M108 272L156 136H356L404 272V376H108ZM108 272H196a60 60 0 0 0 120 0H404\"/></g>",
  "tasks": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"132\" cy=\"148\" r=\"28\"/><circle cx=\"132\" cy=\"256\" r=\"28\"/><circle cx=\"132\" cy=\"364\" r=\"28\"/><path d=\"M212 148H404M212 256H404M212 364H404\"/></g>",
  "app-sales": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"100\" y=\"160\" width=\"312\" height=\"192\" rx=\"32\"/><circle cx=\"256\" cy=\"256\" r=\"38\"/><path d=\"M156 256h2M354 256h2\"/></g>",
  "app-documents": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M112 168V376a24 24 0 0 0 24 24H304M180 112H320L400 192V336H180ZM320 112V192H400\"/></g>",
  "app-agenda": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"116\" y=\"132\" width=\"280\" height=\"264\" rx=\"48\"/><path d=\"M196 92V156M316 92V156M116 220H396M180 292h40M292 292h40M180 344h40\"/></g>",
  "app-memberships": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"92\" y=\"140\" width=\"328\" height=\"232\" rx=\"36\"/><circle cx=\"184\" cy=\"232\" r=\"34\"/><path d=\"M132 316C140 280 228 280 236 316M280 224H368M280 288H344\"/></g>",
  "agent": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M128 152H304V320H212L156 368V320H128ZM376 108V188M336 148H416\"/></g>",
  "stock": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"28\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M100 108V404M412 108V404M100 252H412M100 376H412M148 252V172H228V252M276 376V296H364V376\"/></g>"
} as const;

export type Isotype = keyof typeof ISOTYPES;

export const PART_ISOTYPES: Record<string, Isotype> = {
  customers: "app-customers",
  quotes: "quotes",
  certificates: "certificates",
  companies: "issuers",
  work: "projects",
  requests: "tasks",
  payments: "receipts",
  chat: "inbox",
  inventory: "stock",
};

export const FOLDER_MARKS: Record<"sell" | "publish" | "run" | "assist" | "service", Isotype> = {
  sell: "app-sales",
  publish: "app-documents",
  run: "app-agenda",
  assist: "agent",
  service: "app-memberships",
};
