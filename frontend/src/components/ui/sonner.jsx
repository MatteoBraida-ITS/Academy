import { useEffect, useState } from "react"
import { Toaster as Sonner } from "sonner"

// Contenitore dei messaggi a comparsa (toast). Va messo una sola volta, in main.jsx.
// Nei componenti:  import { toast } from "sonner";
//                  toast.success("Corso creato");   toast.error("Messaggio");
//
// Segue il tema dell'app osservando la classe "dark" su <html>.
function Toaster(props) {
  const [scuro, setScuro] = useState(() =>
    document.documentElement.classList.contains("dark"),
  )

  useEffect(() => {
    const osservatore = new MutationObserver(() =>
      setScuro(document.documentElement.classList.contains("dark")),
    )
    osservatore.observe(document.documentElement, { attributes: true })
    return () => osservatore.disconnect()
  }, [])

  return (
    <Sonner
      theme={scuro ? "dark" : "light"}
      position="top-center"
      richColors
      closeButton
      {...props}
    />
  )
}

export { Toaster }
