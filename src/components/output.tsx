interface Props {
  output: string;
}

export default function OutputPanel({
  output,
}: Props) {
  return (
    <div>
      <h3>Output</h3>

      <pre
        style={{
          minHeight: "150px",
          padding: "1rem",
          background: "#111",
          color: "#fff",
        }}
      >
        {output}
      </pre>
    </div>
  );
}