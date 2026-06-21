import CodeMirror from "@uiw/react-codemirror";

interface Props {
  code: string;
  onChange: (
    value: string
  ) => void;
}

export default function CodeEditor({
  code,
  onChange,
}: Props) {
  return (
    <CodeMirror
      value={code}
      height="500px"
      onChange={(value) =>
        onChange(value)
      }
    />
  );
}