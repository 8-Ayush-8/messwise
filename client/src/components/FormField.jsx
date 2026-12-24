// A labelled input. Extra props (type, value, required...) go to the input.
export default function FormField({ label, ...inputProps }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...inputProps} />
    </label>
  );
}
