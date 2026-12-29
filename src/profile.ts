import { problems, includedDetails, type Fields } from "./domain";
const key = "taaruf.sender.v1";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function load(storage?: Store): Fields | undefined {
  try {
    const f = JSON.parse((storage ?? localStorage).getItem(key) || "null");
    if (f && !problems(f).length) return f;
  } catch {
    return;
  }
}
export function forget(storage?: Store) {
  (storage ?? localStorage).removeItem(key);
}
export function remember(f: Fields, opt: boolean, storage?: Store) {
  if (!opt) {
    if (load(storage)) forget(storage);
    return;
  }
  if (problems(f).length) throw Error("Check your details.");
  (storage ?? localStorage).setItem(
    key,
    JSON.stringify({
      ...f,
      details: f.details?.filter((d) => d.include === true),
    }),
  );
}
export function introduction(f: Fields) {
  return [
    "Hello, I’m " + f.name + ".",
    [f.title, f.company].filter(Boolean).join(" · "),
    f.services,
    ...f.phones.map(
      (p) => p.label + " · " + p.value + (p.ext ? " ext. " + p.ext : ""),
    ),
    f.email,
    f.website,
    f.address,
    ...includedDetails(f),
  ]
    .filter(Boolean)
    .join("\n");
}
