import { useOutletContext } from "react-router";
import { RUOLI } from "@/lib/ruoli";
import HomeReferente from "@/components/HomeReferente";
import HomeDipendente from "@/components/HomeDipendente";

function Home() {
  const utente = useOutletContext();

  return utente.ruolo === RUOLI.ADMIN ? (
    <HomeReferente utente={utente} />
  ) : (
    <HomeDipendente utente={utente} />
  );
}
export default Home;
