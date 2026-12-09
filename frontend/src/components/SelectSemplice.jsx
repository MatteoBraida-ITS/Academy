import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Select di shadcn già pronta: basta passare le opzioni come { value, label }.
// value = null mostra il placeholder (utile per "Tutte le categorie" nei filtri).
//
//   <SelectSemplice
//     id="categoria"
//     opzioni={categorie.map((c) => ({ value: c.categoria_id, label: c.nome }))}
//     value={categoria}
//     onValueChange={setCategoria}
//     placeholder="Tutte le categorie"
//   />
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
