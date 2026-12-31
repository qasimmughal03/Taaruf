import { useState } from "react";
import { getCountries, getCountryCallingCode } from "libphonenumber-js/max";
import { Plus, Trash2 } from "lucide-react";
import {
  problems,
  numberInfo,
  type Fields,
  type Phone,
  type Detail,
} from "@taaruf/shared/domain";
const names = new Intl.DisplayNames(["en"], { type: "region" });
const countries = getCountries().sort((a, b) =>
  names.of(a)!.localeCompare(names.of(b)!),
);
export function Editor({
  fields: f,
  onChange,
  badge,
  compact = false,
  mine = false,
}: {
  fields: Fields;
  compact?: boolean;
  badge?: { number: string; edit: (number: string) => void };
  onChange: (f: Fields) => void;
  mine?: boolean;
}) {
  const [collapseExtra] = useState(() => compact && !f.address && !f.website);
  const change = (patch: Partial<Fields>) => onChange({ ...f, ...patch });
  function phone(i: number, partial: Partial<Phone>) {
    change({
      phones: f.phones.map((p, j) => (i === j ? { ...p, ...partial } : p)),
    });
  }
  function field(
    key: Exclude<keyof Fields, "phones" | "country" | "details">,
    label: string,
  ) {
    const props = {
      value: f[key],
      dir: "auto",
      onChange: (e: { target: { value: string } }) =>
        change({ [key]: e.target.value }),
    };
    return (
      <label>
        {label}
        {key === "address" || key === "services" ? (
          <textarea {...props} />
        ) : (
          <input {...props} />
        )}
      </label>
    );
  }
  const main = (
    <>
      {problems(f).map((p) => (
        <p className="warn" key={p}>
          {p}
        </p>
      ))}
      {field("name", "Name or display label")}
      {badge && (
        <>
          {field("title", "Job title")}
          {field("company", "Company")}
          <label>
            Employee number
            <input
              autoComplete="off"
              value={badge.number}
              onChange={(e) => badge.edit(e.target.value)}
            />
          </label>
          <small>
            The employee number stays in this review. It won’t be saved, shared
            or exported.
          </small>
        </>
      )}
    </>
  );
  const contacts = (
    <>
      <label>
        Local numbers use
        <select
          value={f.country}
          onChange={(e) =>
            change({ country: e.target.value as Fields["country"] })
          }
        >
          {countries.map((c) => (
            <option key={c} value={c}>
              {names.of(c)} (+{getCountryCallingCode(c)})
            </option>
          ))}
        </select>
      </label>
      {f.phones.map((p, i) => (
        <div key={i} className="phone">
          <label className="wide">
            Phone {i + 1}
            <input
              type="tel"
              value={p.value}
              onChange={(e) => phone(i, { value: e.target.value })}
            />
          </label>
          <small className="wide">
            {numberInfo(p.value, f.country)?.formatInternational() ||
              "Check this number"}
          </small>
          <label>
            Type
            <select
              value={p.label}
              onChange={(e) =>
                phone(i, { label: e.target.value as Phone["label"] })
              }
            >
              {["Mobile", "Work", "Fax", "Other"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Extension
            <input
              inputMode="numeric"
              value={p.ext}
              onChange={(e) => phone(i, { ext: e.target.value })}
            />
          </label>
          <button
            aria-label="Remove phone"
            onClick={() =>
              change({ phones: f.phones.filter((_, j) => i !== j) })
            }
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          change({
            phones: [...f.phones, { value: "", ext: "", label: "Other" }],
          })
        }
      >
        <Plus />
        Add phone
      </button>
      {field("email", "Email")}
      {!badge && field("company", "Company")}
      {!badge && field("title", "Job title")}
      {collapseExtra ? (
        <details className="extra">
          <summary>Website and address</summary>
          {field("website", "Website or catalogue")}
          {field("address", "Address")}
        </details>
      ) : (
        <>
          {field("website", "Website or catalogue")}
          {field("address", "Address")}
        </>
      )}
      {mine && field("services", "Services")}
    </>
  );
  return (
    <div className={compact ? "editor compact" : "editor"}>
      {main}
      {badge && (
        <Details
          entries={f.details ?? []}
          mine={mine}
          update={(details) => change({ details })}
        />
      )}
      {badge ? (
        <details className="extra">
          <summary>Add contact details</summary>
          <div className="editor">{contacts}</div>
        </details>
      ) : (
        contacts
      )}
      {!badge && (
        <Details
          entries={f.details ?? []}
          mine={mine}
          update={(details) => change({ details })}
        />
      )}
    </div>
  );
}

function Details({
  entries,
  update,
  mine,
}: {
  entries: Detail[];
  update: (entries: Detail[]) => void;
  mine: boolean;
}) {
  function edit(i: number, patch: Partial<Detail>) {
    update(
      entries.map((item, j) =>
        i === j ? { ...item, ...patch, uncertain: false } : item,
      ),
    );
  }
  return (
    <section className="details-editor" aria-label="Additional fields">
      {!!entries.length && (
        <>
          <h3>Additional fields</h3>
          <small>
            {mine
              ? "Only selected fields go into your introduction, saved profile and contact notes."
              : "Only selected fields go into the downloaded contact’s notes."}
          </small>
        </>
      )}
      {entries.map(({ label, value, include, uncertain }, i) => (
        <div className="detail-entry" key={i}>
          <label>
            Field label
            <input
              dir="auto"
              autoComplete="off"
              placeholder="Name this detail"
              value={label}
              onChange={(e) => edit(i, { label: e.target.value })}
            />
          </label>
          <button
            aria-label={"Remove field " + (i + 1)}
            onClick={() => update(entries.filter((_, j) => j !== i))}
          >
            <Trash2 />
          </button>
          <label>
            Value
            <input
              aria-label={
                label ? "Value for " + label : "Field value " + (i + 1)
              }
              autoComplete="off"
              dir="auto"
              value={value}
              onChange={(e) => edit(i, { value: e.target.value })}
            />
          </label>
          {uncertain && <small>Check this pairing against the photo.</small>}
          <label className="row">
            <input
              type="checkbox"
              checked={!!include}
              onChange={(e) => edit(i, { include: e.target.checked })}
            />
            {mine ? "Include on my card" : "Include in contact notes"}
          </label>
        </div>
      ))}
      <button onClick={() => update([...entries, { label: "", value: "" }])}>
        <Plus />
        Add field
      </button>
    </section>
  );
}
