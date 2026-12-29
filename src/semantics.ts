import * as ort from "onnxruntime-web";
import { Tokenizer } from "@huggingface/tokenizers";

// These descriptions are comparison texts, never values written to a card.
// Printed labels bypass this classifier and are not limited to these concepts.
const concepts = {
  title: [
    "job title, occupation and profession",
    "senior business development specialist",
    "chief financial officer",
    "research scientist",
    "creative director",
    "regional marketing consultant",
    "individual contributor, team leader or executive",
  ],
  company: [
    "company, business or organization",
    "enterprise corporation limited",
    "manufacturing industries",
    "technology services firm",
    "association or institution",
  ],
  location: [
    "geographic location, city, province or country",
    "office street address and postal code",
    "headquarters and branch location",
  ],
  heading: [
    "field label or category",
    "department or division",
    "site, region, branch or office",
    "member identification number",
    "expiry date, issued on, valid until",
    "blood group",
    "contact information",
  ],
  other: [
    "a person's full name",
    "first name and last name",
    "a motto or slogan",
    "general information",
    "personal information",
  ],
};
export type Meaning = {
  kind: keyof typeof concepts;
  score: number;
  margin: number;
};
type Vector = Float32Array;
function dot(a: Vector, b: Vector) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}
export async function languageModel(base: string) {
  const json = async (file: string) => {
    const response = await fetch(base + file);
    if (!response.ok) throw Error("Tokenizer unavailable");
    return response.json();
  };
  const [definition, config] = await Promise.all([
    json("tokenizer.json"),
    json("tokenizer_config.json"),
  ]);
  const tokenizer = new Tokenizer(definition, config);
  const session = await ort.InferenceSession.create(base + "minilm.onnx", {
    executionProviders: ["wasm"],
  });
  async function encode(texts: string[]) {
    const tokens = texts.map((s) =>
      tokenizer.encode(s.slice(0, 200)).ids.slice(0, 32),
    );
    const dims = [tokens.length, Math.max(...tokens.map((t) => t.length))];
    const ids = new BigInt64Array(dims[0] * dims[1]);
    const mask = new BigInt64Array(ids.length);
    tokens.forEach((row, i) =>
      row.forEach((id, j) => {
        ids[i * dims[1] + j] = BigInt(id);
        mask[i * dims[1] + j] = 1n;
      }),
    );
    const input: Record<string, ort.Tensor> = {
      input_ids: new ort.Tensor("int64", ids, dims),
      attention_mask: new ort.Tensor("int64", mask, dims),
    };
    if (session.inputNames.includes("token_type_ids"))
      input.token_type_ids = new ort.Tensor(
        "int64",
        new BigInt64Array(ids.length),
        dims,
      );
    const outputs = await session.run(input);
    try {
      const tensor = outputs.last_hidden_state;
      const size = tensor.dims[2],
        values = tensor.data as Float32Array;
      return tokens.map((row, i) => {
        const v = new Float32Array(size);
        for (let j = 0; j < row.length; j++) {
          const offset = (i * dims[1] + j) * size;
          for (let k = 0; k < size; k++) v[k] += values[offset + k];
        }
        const norm = Math.sqrt(dot(v, v)) || 1;
        return v.map((n) => n / norm);
      });
    } finally {
      Object.values(outputs).forEach((t) => t.dispose());
    }
  }
  const keys = Object.keys(concepts) as Meaning["kind"][];
  const refs = keys.flatMap((kind) =>
    concepts[kind].map((text) => ({ kind, text })),
  );
  const centers = await encode(refs.map((r) => r.text));
  return async (texts: string[]) => {
    const guesses: Meaning[] = [];
    for (let start = 0; start < texts.length; start += 12) {
      for (const v of await encode(texts.slice(start, start + 12))) {
        const [a, b] = keys
          .map((kind) => ({
            kind,
            score: Math.max(
              ...centers.map((c, i) =>
                refs[i].kind === kind ? dot(c, v) : -1,
              ),
            ),
          }))
          .sort((a, b) => b.score - a.score);
        guesses.push({ ...a, margin: a.score - b.score });
      }
    }
    return guesses;
  };
}
