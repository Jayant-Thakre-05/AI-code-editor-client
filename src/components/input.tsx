interface Props {
  value: string;
  onChange: (
    value: string
  ) => void;
}

export default function InputPanel({
  value,
  onChange,
}: Props) {
  return (
    <textarea
      rows={6}
      placeholder="Input (stdin)"
      value={value}
      onChange={(e) =>
        onChange(e.target.value)
      }
      style={{
        width: "100%",
      }}
    />
  );
}