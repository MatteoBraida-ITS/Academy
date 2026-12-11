import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function SelectSemplice({
  opzioni,
  value,
  onValueChange,
  placeholder = "Seleziona...",
  id,
  className = "w-full",
  required = false,
  disabled = false,
  voceVuota,
}) {
  const voci = voceVuota
    ? [{ value: null, label: voceVuota }, ...opzioni]
    : opzioni;

  return (
    <Select
      items={voci}
      value={value}
      onValueChange={onValueChange}
      required={required}
      disabled={disabled}
    >
      <SelectTrigger id={id} className={className}>
        <SelectValue placeholder={voceVuota ?? placeholder} />
      </SelectTrigger>
      <SelectContent className="p-1">
        {voci.map((o) => (
          <SelectItem key={o.value ?? "vuota"} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export default SelectSemplice;
