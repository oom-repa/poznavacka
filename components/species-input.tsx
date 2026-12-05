/** Pole pro název druhu s našeptávačem nad už uloženými druhy (a volným textem). */
export function SpeciesInputs({
  names,
  nameCs,
  nameLat,
  onChange,
}: {
  names: { nameCs: string; nameLat: string }[];
  nameCs: string;
  nameLat: string;
  onChange?: (nameCs: string, nameLat: string) => void;
}) {
  const controlled = Boolean(onChange);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label>
        <span className="label">Český název</span>
        <input
          name="name_cs"
          list="species-names"
          required
          className="input"
          {...(controlled
            ? {
                value: nameCs,
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  const known = names.find((n) => n.nameCs === e.target.value);
                  onChange!(e.target.value, known ? known.nameLat : nameLat);
                },
              }
            : { defaultValue: nameCs })}
        />
      </label>
      <label>
        <span className="label">Latinský název</span>
        <input
          name="name_lat"
          className="input italic"
          {...(controlled
            ? { value: nameLat, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange!(nameCs, e.target.value) }
            : { defaultValue: nameLat })}
        />
      </label>
      <datalist id="species-names">
        {names.map((n) => (
          <option key={n.nameCs} value={n.nameCs}>
            {n.nameLat}
          </option>
        ))}
      </datalist>
    </div>
  );
}
