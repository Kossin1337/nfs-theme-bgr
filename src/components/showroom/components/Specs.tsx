import { useEffect, useMemo, useState } from "react";

import type { Car } from "../../../data/fleet";
import { useCountUp } from "../../../hooks/useCountUp";
import DriveIcon from "./DriveIcon";
import { sheetOf, SPECS_NOTE, type SpecRow } from "./specSheet";
import Stat from "./Stat";

import "./Specs.scss";

/** A measurement that counts to its value like the headline figures; screen readers get the finished text. */
const Figure = ({ row, awake }: { row: SpecRow & { figure: NonNullable<SpecRow["figure"]> }; awake: boolean }) => {
  const { amount, decimals, unit } = row.figure;
  const ref = useCountUp<HTMLSpanElement>(awake ? amount : 0, decimals);
  return (
    <>
      <span aria-hidden="true">
        <span ref={ref} /> {unit}
      </span>
      <span className="visually-hidden">{row.value}</span>
    </>
  );
};

const Row = ({ row, awake }: { row: SpecRow; awake: boolean }) => {
  const { label, spoken, value, figure, drive } = row;
  return (
    <div className="spec-row">
      <dt>
        {spoken ? (
          <>
            <span aria-hidden="true">{label}</span>
            <span className="visually-hidden">{spoken}</span>
          </>
        ) : (
          label
        )}
      </dt>
      <dd>
        {drive && <DriveIcon drive={drive} />}
        {figure ? <Figure row={{ ...row, figure }} awake={awake} /> : value}
      </dd>
    </div>
  );
};

/** The full spec sheet: three more bars against the fleet, then the plain facts in groups. */
const Specs = ({ car }: { car: Car }) => {
  const { bars, groups } = useMemo(() => sheetOf(car), [car]);
  // Shown a frame after it is opened, so numbers and bars run up from nought as the first three did.
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setAwake(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      {bars.length > 0 && (
        <dl className="car-stats">
          {bars.map(({ metric, label, value, unit, level }) => (
            <Stat key={metric} label={label} value={value} unit={unit} level={level} awake={awake} />
          ))}
        </dl>
      )}
      <div className="spec-groups">
        {groups.map(({ title, rows }) => (
          <section className="spec-group" key={title}>
            <h4>{title}</h4>
            <dl>
              {rows.map((row) => (
                <Row key={row.label} row={row} awake={awake} />
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="specs-note">{SPECS_NOTE}</p>
    </>
  );
};

export default Specs;
