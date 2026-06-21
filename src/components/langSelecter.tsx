import { languages } from "../data/lang";

interface Props {
  value: string;
  onChange: (
    language: string
  ) => void;
}

export default function LanguageSelector({
  value,
  onChange,
}: Props) {
  return (
    <select
      value={value}
      onChange={(e) =>
        onChange(e.target.value)
      }
    >
      {Object.keys(languages).map(
        (lang) => (
          <option
            key={lang}
            value={lang}
          >
            {lang}
          </option>
        )
      )}
    </select>
  );
}